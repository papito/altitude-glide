import * as Haptics from 'expo-haptics';
import { useNavigation } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type HostInstance, type NativeScrollEvent, type NativeSyntheticEvent, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePinchGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { moveFocus } from '@/a11y';
import { type PhotoList, formatDay, formatMonth, loadDays } from '@/data/library';
import { knobs, turn, values } from '@/proto/knobs';
import { probe, stats } from '@/proto/probe';
import { createStore } from '@/store';
import { useTheme } from '@/theme';
import { openViewer } from '@/viewer/viewer-store';
import { CalendarJump } from './calendar-jump';
import { type Layout, type Row, buildLayout, dayAt, rectOf, rowAt } from './layout';
import { type EngineHandle, ListEngine } from './list-engine';
import { DayHeader, PhotoRow, type Targets, keep } from './row';
import { Scrubber } from './scrubber';
import { YearsMonths } from './years-months';

const BOTTOM = 140;

type Props = { list: PhotoList; top?: { height: number; element: ReactNode }; main?: boolean };

let run = 0;
/** Lets the "Run the test" button reach the grid on screen. */
export const activeGrid: { current: null | (() => Promise<void>) } = { current: null };

export function PhotoGrid({ list, top, main = false }: Props) {
  const theme = useTheme();
  const { engine, columns, gap, shape, dates, jump, triage } = knobs.use((k) => k);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Measured, because text of different sizes grows by different amounts when the phone's text size goes up.
  const [dayHeight, setDayHeight] = useState(0);
  const topHeight = top?.height ?? 0;
  const layout = useMemo(
    () => (size.width && dayHeight ? buildLayout(list, { width: size.width, columns: Number(columns), gap: Number(gap), shape, dayHeight, topHeight }) : null),
    [list, size.width, dayHeight, columns, gap, shape, topHeight],
  );

  const box = useRef<HostInstance>(null);
  const listRef = useRef<EngineHandle>(null);
  const at = useRef({ offset: 0, time: 0, timer: 0 as unknown as ReturnType<typeof setTimeout> });
  const offset = useSharedValue(0);
  const [here] = useState(() => createStore({ day: 0, moving: false }));
  const live = useRef({ layout, size });
  live.current = { layout, size };

  const load = useCallback(() => {
    const { layout: l, size: s } = live.current;
    if (!l) return;
    const { offset: y } = at.current;
    loadDays(list, dayAt(l, y - s.height), dayAt(l, y + 2 * s.height));
    here.set({ moving: false });
    stats.set({
      rows: l.rows.length, height: Math.round(l.height), offset: Math.round(y), day: formatDay(list.days[dayAt(l, y)].date),
      loadedDays: list.loaded.reduce((n, v) => n + (v === 2 ? 1 : 0), 0), days: list.days.length,
    });
  }, [here, list]);

  const moved = useCallback((y: number) => {
    const { layout: l, size: s } = live.current;
    if (!l) return;
    const now = performance.now();
    const speed = Math.abs(y - at.current.offset) / Math.max(1, now - at.current.time);
    at.current.offset = y;
    at.current.time = now;
    offset.set(y);
    const day = dayAt(l, y);
    if (day !== here.get().day || !here.get().moving) here.set({ day, moving: true });
    // Flying past at more than a few screens a second: ask only for where it stops.
    if (speed < s.height / 150) loadDays(list, dayAt(l, y - s.height / 2), dayAt(l, y + 1.5 * s.height));
    clearTimeout(at.current.timer);
    at.current.timer = setTimeout(load, 120);
  }, [here, list, load, offset]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => moved(Math.max(0, e.nativeEvent.contentOffset.y)), [moved]);

  const scrollTo = useCallback((y: number, animated = false) => {
    const { layout: l, size: s } = live.current;
    if (!l) return;
    const target = Math.max(0, Math.min(y, l.height + BOTTOM - s.height));
    listRef.current?.scrollTo(target, animated);
    if (!animated) moved(target);
  }, [moved]);
  const toDay = useCallback((day: number) => live.current.layout && scrollTo(live.current.layout.dayY[day]), [scrollTo]);

  const [targets] = useState<Targets>(() => new Map());
  // Waits for the row to be mounted, and for whatever was over the grid to be gone.
  const focusOn = useCallback((key: string, wait: number) => {
    let tries = 0;
    const go = () => {
      if (targets.has(key)) moveFocus(targets.get(key));
      else if (tries++ < 20) setTimeout(go, 100);
    };
    setTimeout(go, wait);
  }, [targets]);

  // The photo under the fingers stays there when the columns change.
  const anchor = useRef<{ pos: number; focal: number } | null>(null);
  const previous = useRef<Layout | null>(null);
  useLayoutEffect(() => {
    if (!layout) return;
    const old = previous.current;
    previous.current = layout;
    if (!old) return load();
    const { pos, focal } = anchor.current ?? { pos: old.rows[rowAt(old, at.current.offset)].start, focal: 0 };
    anchor.current = null;
    const y = at.current.offset === 0 && !focal ? 0 : rectOf(layout, pos).y - focal;
    scrollTo(y);
    const again = requestAnimationFrame(() => scrollTo(y));
    return () => cancelAnimationFrame(again);
  }, [layout, load, scrollTo]);

  const step = useCallback((by: number, focal: number) => {
    const all = values('columns');
    const now = all.findIndex((o) => o.value === knobs.get().columns);
    if (!all[now + by] || !live.current.layout) return;
    const l = live.current.layout;
    anchor.current = { pos: l.rows[rowAt(l, at.current.offset + focal)].start, focal };
    turn('columns', by);
    Haptics.selectionAsync().catch(() => {});
  }, []);
  const base = useSharedValue(1);
  const stretch = useSharedValue(1);
  // On Android a scroll started by the first finger would otherwise keep the pinch from ever starting.
  const scrollEnabled = useSharedValue(true);
  // A config made anew on each render gives a new gesture, and the list then gets a new scroll view that starts at the top.
  const scrollGesture = useNativeGesture(useMemo(() => ({ enabled: scrollEnabled }), [scrollEnabled]));
  const pinch = usePinchGesture({
    simultaneousWith: scrollGesture,
    onBegin: () => { 'worklet'; scrollEnabled.set(false); },
    onActivate: () => { 'worklet'; base.set(1); },
    onUpdate: (e) => {
      'worklet';
      const s = e.scale / base.get();
      stretch.set(1 + Math.max(-0.08, Math.min(0.08, (s - 1) / 4)));
      if (s < 1.35 && s > 0.74) return;
      base.set(e.scale);
      scheduleOnRN(step, s > 1 ? -1 : 1, e.focalY);
    },
    onFinalize: () => { 'worklet'; scrollEnabled.set(true); stretch.set(withTiming(1)); },
  });
  const stretched = useAnimatedStyle(() => ({ transform: [{ scale: stretch.get() }] }));

  // Expo's native tabs don't scroll a FlatList to the top by themselves.
  const navigation = useNavigation();
  useEffect(() => {
    const tabs = navigation.getParent();
    return tabs?.addListener('tabPress' as never, () => {
      if (!navigation.isFocused() || !tabs.isFocused()) return;
      const near = live.current.size.height * 2;
      if (at.current.offset > near) scrollTo(near);
      requestAnimationFrame(() => listRef.current?.scrollTo(0, true));
    });
  }, [navigation, scrollTo]);

  const onOpen = useCallback((pos: number) => {
    box.current?.measureInWindow((x, y) => {
      openViewer(list, pos, {
        rect: (p) => {
          const r = rectOf(live.current.layout!, p);
          return { ...r, x: r.x + x, y: r.y + y - at.current.offset };
        },
        reveal: (p) => {
          const { layout: l, size: s } = live.current;
          const r = rectOf(l!, p);
          const visible = r.y >= at.current.offset + l!.dayHeight && r.y + r.height <= at.current.offset + s.height - 90;
          if (!visible) scrollTo(r.y - s.height / 2 + r.height / 2);
        },
        focus: (p) => focusOn(`cell${p}`, 100),
      });
    });
  }, [focusOn, list, scrollTo]);

  const topElement = top?.element;
  const renderRow = useCallback((row: Row) => {
    if (row.kind === 'top') return <View style={{ height: row.height }}>{topElement}</View>;
    if (row.kind === 'day') return <DayHeader ref={keep(targets, `day${row.day}`)} day={list.days[row.day]} theme={theme} height={row.height} />;
    return <PhotoRow row={row} layout={layout!} theme={theme} triage={triage} onOpen={onOpen} targets={targets} />;
    // `theme` is a new object each time; the scheme and the page color tell its values apart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, list, onOpen, targets, theme.scheme, theme.page, topElement, triage]);

  useEffect(() => {
    activeGrid.current = async () => {
      const l = live.current.layout!;
      const photos = l.rows.filter((r) => r.kind === 'photos');
      // Every run starts with nothing loaded and jumps to places no earlier run has cached.
      list.loaded.fill(0);
      run++;
      const jumps = [];
      for (let i = 1; i <= 20; i++) {
        const row = photos[Math.floor(((i * 0.618 + run * 0.0137) % 1) * photos.length)];
        jumps.push(await probe.jump(row.y + row.height / 2, () => scrollTo(row.y - 200)));
        await new Promise((r) => setTimeout(r, 150));
      }
      const ok = jumps.filter((j) => j.row >= 0);
      const worst = (k: 'row' | 'image') => Math.round(Math.max(...ok.map((j) => j[k])));
      const middle = (k: 'row' | 'image') => Math.round(ok.map((j) => j[k]).sort((a, b) => a - b)[Math.floor(ok.length / 2)]);
      const result = `${knobs.get().engine} ${knobs.get().columns} cols: rows ${middle('row')} ms (worst ${worst('row')}), photos ${middle('image')} ms (worst ${worst('image')}), ${20 - ok.length} of 20 never came`;
      console.log(`[jump test] ${result}`);
      stats.set({ result });
    };
  }, [list, scrollTo]);

  const [calendar, setCalendar] = useState(false);
  const [level, setLevel] = useState<'years' | 'months' | 'all'>('all');
  const zooming = main && jump === 'zoom';

  return (
    <View ref={box} style={{ flex: 1, backgroundColor: theme.page, overflow: 'hidden' }} collapsable={false}
      onLayout={({ nativeEvent: { layout: l } }) => l.width > 0 && setSize({ width: l.width, height: l.height })}>
      <View style={styles.measure} aria-hidden pointerEvents="none" onLayout={({ nativeEvent: { layout: l } }) => l.height > 0 && setDayHeight(l.height)}>
        <DayHeader day={{ date: null, start: 0, count: 0 }} theme={theme} />
      </View>
      {layout && (
        <GestureDetector gesture={pinch}>
          <Animated.View style={[{ flex: 1 }, stretched]}>
            <ListEngine key={engine} ref={listRef} engine={engine} layout={layout} scrollGesture={scrollGesture} renderRow={renderRow} onScroll={onScroll} bottom={BOTTOM} />
          </Animated.View>
        </GestureDetector>
      )}
      {layout && list.dated && dates !== 'inline' && level === 'all' && (
        <DateOverlay here={here} layout={layout} offset={offset} pill={dates === 'pill'} onPress={jump === 'calendar' ? () => setCalendar(true) : undefined} />
      )}
      {layout && list.dated && jump === 'scrubber' && <Scrubber layout={layout} viewport={size.height} bottom={BOTTOM} offset={offset} here={here} scrollTo={scrollTo} />}
      {layout && list.dated && jump === 'calendar' && <CalendarJump list={list} open={calendar} onOpen={() => setCalendar(true)} onClose={() => setCalendar(false)} here={here}
        onPick={(day) => { toDay(day); focusOn(`day${day}`, 600); }} />}
      {zooming && <YearsMonths list={list} level={level} setLevel={setLevel} here={here} onPick={toDay} />}
    </View>
  );
}

export type Here = ReturnType<typeof createStore<{ day: number; moving: boolean }>>;

type OverlayProps = { here: Here; layout: Layout; offset: { get: () => number }; pill: boolean; onPress?: () => void };

function DateOverlay({ here, layout, offset, pill, onPress }: OverlayProps) {
  const theme = useTheme();
  const day = here.use((h) => h.day);
  const moving = here.use((h) => h.moving);
  const next = layout.dayY[day + 1] ?? Infinity;
  const first = layout.dayY[0];
  const style = useAnimatedStyle(() => ({
    opacity: offset.get() < first ? 0 : 1,
    transform: [{ translateY: pill ? 0 : Math.min(0, next - offset.get() - layout.dayHeight) }],
  }));
  if (pill) {
    return (
      <Animated.View pointerEvents="none" style={[styles.pill, style, { backgroundColor: theme.raised, opacity: moving ? 1 : 0.85 }]}>
        <Text style={{ color: theme.text, fontWeight: '600' }}>{formatMonth(layout.list.days[day].date)}</Text>
      </Animated.View>
    );
  }
  return (
    <Animated.View style={[styles.sticky, style]} onTouchEnd={onPress} aria-hidden>
      <DayHeader day={layout.list.days[day]} theme={theme} height={layout.dayHeight} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sticky: { position: 'absolute', top: 0, left: 0, right: 0 },
  measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
  pill: { position: 'absolute', top: 10, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18 },
});

Object.assign(globalThis, { activeGrid, stats });
