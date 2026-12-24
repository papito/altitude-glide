import { MenuView } from '@expo/ui/community/menu';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, type HostInstance, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, ReduceMotion, interpolate, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { labelOf, moveFocus, useReducedMotion, useScreenReader } from '@/a11y';
import { type Asset, formatDay, formatTime, library, source } from '@/data/library';
import type { Rect } from '@/grid/layout';
import { knobs } from '@/proto/knobs';
import { Details, DetailsSheet, PeopleRow, placeOf } from './details';
import { type Entry, closeViewer, viewers } from './viewer-store';

const SPACE = 16;
const MAX_ZOOM = 6;
// Left to itself, Reanimated jumps to the end of an animation when the phone asks for less motion, so a fade would pop.
const FADE = { duration: 220, reduceMotion: ReduceMotion.Never };

/** With less motion, whatever would have flown to its place fades in there instead. */
function fadeIn(fade: SharedValue<number>) {
  'worklet';
  fade.set(0);
  fade.set(withTiming(1, FADE));
}

export function ViewerHost() {
  const { stack, hidden } = viewers.use((v) => v);
  const top = stack.at(-1);
  if (!top || hidden) return null;
  return <Viewer key={top.id} entry={top} />;
}

type Axis = 'none' | 'undecided' | 'page' | 'dismiss' | 'details' | 'move';

function Viewer({ entry }: { entry: Entry }) {
  const { list, behind } = entry;
  const { width: W, height: H } = useWindowDimensions();
  const details = knobs.use((k) => k.details);
  const stepping = knobs.use((k) => k.stepping);
  const reader = useScreenReader();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(entry.pos);
  const [wanted, setChrome] = useState(true);
  // A tap would otherwise take the buttons away from someone who can't see that they are gone.
  const chrome = wanted || reader;
  const [panelOpen, setPanelOpen] = useState(false);
  const photo = useRef<HostInstance>(null);
  const [original, setOriginal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [origin, setOrigin] = useState<Rect>(() => behind.rect(entry.pos));

  // A position in the list, not a scroll offset: 50,000 pages in one scroll view would be about 20 million points wide,
  // past what a 32-bit float can place exactly.
  const page = useSharedValue(entry.pos);
  const open = useSharedValue(entry.opened ? 1 : 0);
  const fade = useSharedValue(1);
  const panel = useSharedValue(0);
  const [dx, dy, scale, tx, ty] = [useSharedValue(0), useSharedValue(0), useSharedValue(1), useSharedValue(0), useSharedValue(0)];
  const [startPage, startScale, startX, startY, startPanel, focalX, focalY] =
    [useSharedValue(0), useSharedValue(1), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const axis = useSharedValue<Axis>('none');
  const under = details !== 'sheet';
  const last = list.count - 1;

  useEffect(() => {
    open.set(withTiming(1, { ...FADE, duration: 260 }));
    entry.opened = true;
    const arrived = setTimeout(() => moveFocus(photo.current), 300);
    return () => clearTimeout(arrived);
  }, [entry, open]);

  const asset = list.asset(current);
  const settle = useCallback((pos: number) => {
    entry.pos = pos;
    setCurrent(pos);
    setOriginal(false);
    setPlaying(false);
    behind.reveal(pos);
    setOrigin(behind.rect(pos));
    scale.set(1);
    tx.set(0);
    ty.set(0);
    const near = [pos + 1, pos - 1, pos + 2].filter((p) => p >= 0 && p <= last).map((p) => source('full', list.asset(p)));
    if (near.length) Image.prefetch(near.map((s) => s.uri), { cachePolicy: 'memory-disk', headers: near[0].headers });
  }, [behind, entry, last, list, scale, tx, ty]);
  useAnimatedReaction(() => Math.round(page.get()), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(settle, now);
  });

  const close = useCallback(() => {
    setChrome(false);
    setPlaying(false);
    behind.reveal(entry.pos);
    setOrigin(behind.rect(entry.pos));
    const gone = () => {
      closeViewer();
      behind.focus(entry.pos);
    };
    // With less motion the photo fades where the finger left it.
    if (!reduced) {
      [dx, dy, tx, ty, panel].forEach((v) => v.set(withTiming(0, FADE)));
      scale.set(withTiming(1, FADE));
    }
    open.set(withTiming(0, FADE, () => { 'worklet'; scheduleOnRN(gone); }));
  }, [behind, dx, dy, entry, open, panel, reduced, scale, tx, ty]);

  const showDetails = useCallback((show: boolean) => {
    if (knobs.get().details === 'sheet') return setSheet(show);
    setPanelOpen(show);
    if (!reduced) return panel.set(withSpring(show ? 1 : 0, { duration: 350, dampingRatio: 1 }));
    panel.set(show ? 1 : 0);
    fadeIn(fade);
  }, [fade, panel, reduced]);

  const step = (by: number) => {
    const to = Math.max(0, Math.min(last, Math.round(page.get()) + by));
    if (to === Math.round(page.get())) return;
    page.set(to);
    AccessibilityInfo.announceForAccessibility(labelOf(list.asset(to)));
  };

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (panel.get() > 0.5) showDetails(false);
      else close();
      return true;
    });
    return () => back.remove();
  }, [close, panel, showDetails]);

  const fit = fitted(asset, W, H);
  const clampMove = (animate: boolean) => {
    'worklet';
    const maxX = Math.max(0, (fit.width * scale.get() - W) / 2);
    const maxY = Math.max(0, (fit.height * scale.get() - H) / 2);
    const x = Math.max(-maxX, Math.min(maxX, tx.get()));
    const y = Math.max(-maxY, Math.min(maxY, ty.get()));
    tx.set(animate ? withTiming(x) : x);
    ty.set(animate ? withTiming(y) : y);
  };

  const pan = usePanGesture({
    minDistance: 8,
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      startPage.set(page.get());
      startX.set(tx.get());
      startY.set(ty.get());
      startPanel.set(panel.get());
      axis.set(scale.get() > 1.01 ? 'move' : 'undecided');
    },
    onUpdate: (e) => {
      'worklet';
      // The translation can still be zero in onActivate.
      if (axis.get() === 'undecided') {
        if (Math.abs(e.translationX) + Math.abs(e.translationY) < 2) return;
        if (Math.abs(e.translationX) > Math.abs(e.translationY)) axis.set('page');
        else axis.set(e.translationY > 0 && panel.get() < 0.5 ? 'dismiss' : 'details');
      }
      if (axis.get() === 'move') {
        tx.set(startX.get() + e.translationX);
        ty.set(startY.get() + e.translationY);
        clampMove(false);
      } else if (axis.get() === 'page') {
        const p = startPage.get() - e.translationX / (W + SPACE);
        page.set(p < 0 ? p / 3 : p > last ? last + (p - last) / 3 : p);
      } else if (axis.get() === 'dismiss') {
        dx.set(e.translationX);
        dy.set(e.translationY);
      } else if (axis.get() === 'details' && under) {
        panel.set(Math.max(0, Math.min(1.05, startPanel.get() - e.translationY / (H * 0.55))));
      }
    },
    onDeactivate: (e) => {
      'worklet';
      if (axis.get() === 'page') {
        const flick = Math.abs(e.velocityX) > 400 ? -Math.sign(e.velocityX) * 0.5 : 0;
        const from = Math.round(startPage.get());
        const to = Math.max(0, Math.min(last, Math.max(from - 1, Math.min(from + 1, Math.round(page.get() + flick)))));
        if (reduced) {
          page.set(to);
          fadeIn(fade);
        } else page.set(withSpring(to, { duration: 300, dampingRatio: 1 }));
      } else if (axis.get() === 'dismiss') {
        if (dy.get() > 90 || e.velocityY > 700) scheduleOnRN(close);
        else if (reduced) {
          dx.set(0);
          dy.set(0);
          fadeIn(fade);
        } else {
          dx.set(withSpring(0));
          dy.set(withSpring(0));
        }
      } else if (axis.get() === 'details') {
        const up = e.velocityY < -400 || (e.velocityY < 400 && (under ? panel.get() > 0.4 : e.translationY < -50));
        scheduleOnRN(showDetails, up);
      }
      axis.set('none');
    },
  });

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      startScale.set(scale.get());
      startX.set(tx.get());
      startY.set(ty.get());
      focalX.set(e.focalX - W / 2);
      focalY.set(e.focalY - H / 2);
      axis.set('none');
    },
    onUpdate: (e) => {
      'worklet';
      const next = Math.max(0.7, Math.min(MAX_ZOOM, startScale.get() * e.scale));
      const ratio = next / startScale.get();
      scale.set(next);
      tx.set(e.focalX - W / 2 - (focalX.get() - startX.get()) * ratio);
      ty.set(e.focalY - H / 2 - (focalY.get() - startY.get()) * ratio);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() < 1) {
        scale.set(withTiming(1));
        tx.set(withTiming(0));
        ty.set(withTiming(0));
        return;
      }
      clampMove(true);
      if (scale.get() > 1.3) scheduleOnRN(setOriginal, true);
    },
  });
  const twice = useTapGesture({
    numberOfTaps: 2,
    maxDelay: 220,
    maxDistance: 12,
    onActivate: (e) => {
      'worklet';
      const zoomed = scale.get() > 1.01;
      const to = zoomed ? 1 : 2.5;
      const limit = (size: number, screen: number) => Math.max(0, (size * to - screen) / 2);
      const x = (W / 2 - e.x) * (to - 1);
      const y = (H / 2 - e.y) * (to - 1);
      scale.set(withTiming(to));
      tx.set(withTiming(Math.max(-limit(fit.width, W), Math.min(limit(fit.width, W), x))));
      ty.set(withTiming(Math.max(-limit(fit.height, H), Math.min(limit(fit.height, H), y))));
      if (!zoomed) scheduleOnRN(setOriginal, true);
    },
  });
  const toggle = () => {
    if (panel.get() > 0.5) showDetails(false);
    else setChrome((c) => !c);
  };
  const tap = useTapGesture({ maxDistance: 12, onActivate: () => { 'worklet'; scheduleOnRN(toggle); } });
  const gestures = useSimultaneousGestures(pan, pinch, useExclusiveGestures(twice, tap));

  const backdrop = useAnimatedStyle(() => ({ opacity: open.get() * interpolate(dy.get(), [0, 300], [1, 0.2], 'clamp') }));
  const lifted = useAnimatedStyle(() => ({ opacity: fade.get(), transform: [{ translateY: -panel.get() * H * 0.3 }] }));
  const sheetStyle = useAnimatedStyle(() => ({ opacity: open.get() * fade.get(), transform: [{ translateY: H * (1 - 0.6 * panel.get()) }] }));
  const chromeStyle = useAnimatedStyle(() => ({ opacity: open.get() * interpolate(dy.get(), [0, 60], [1, 0], 'clamp') }));

  const pages = [current - 1, current, current + 1].filter((p) => p >= 0 && p <= last);
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={close}>
      <StatusBar style="light" hidden={!chrome} animated />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdrop]} />
      <GestureDetector gesture={gestures}>
        <Animated.View style={[StyleSheet.absoluteFill, lifted]} collapsable={false}>
          {pages.map((pos) => (
            <Page key={pos} pos={pos} asset={list.asset(pos)} page={page} screen={{ W, H }} active={pos === current} origin={origin}
              motion={{ open, dx, dy, scale, tx, ty }} original={original && pos === current} reduced={reduced} />
          ))}
          {/* The same view whichever photo shows, so that a screen reader stays on it from one photo to the next. */}
          <View ref={photo} style={{ position: 'absolute', left: fit.x, top: fit.y, width: fit.width, height: fit.height }} accessible accessibilityLabel={labelOf(asset)}
            accessibilityRole={stepping === 'swipe' ? 'adjustable' : 'image'}
            accessibilityActions={stepping === 'swipe' ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)} />
        </Animated.View>
      </GestureDetector>
      {asset.kind === 'video' && !playing && chrome && (
        <Pressable style={styles.play} onPress={() => setPlaying(true)} accessibilityRole="button" accessibilityLabel="Play">
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={34} tintColor="#fff" />
        </Pressable>
      )}
      {playing && <Player asset={asset} onClose={() => setPlaying(false)} />}
      {chrome && !playing && (
        <Animated.View style={[StyleSheet.absoluteFill, chromeStyle]} pointerEvents="box-none">
          <View style={[styles.top, { paddingTop: insets.top + 4 }]}>
            <Icon name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} label="Close" onPress={close} />
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.title}>{formatDay(asset.date)}</Text>
              {asset.date !== null && <Text style={styles.subtitle}>{formatTime(asset.date)}</Text>}
            </View>
            <View style={{ width: 48 }} />
          </View>
          {reader && stepping === 'buttons' && (
            <View style={styles.steps} pointerEvents="box-none">
              <Icon name={{ ios: 'arrow.left', android: 'chevron_left', web: 'chevron_left' }} label="Previous" onPress={current > 0 ? () => step(-1) : undefined} round />
              <Icon name={{ ios: 'arrow.right', android: 'chevron_right', web: 'chevron_right' }} label="Next" onPress={current < last ? () => step(1) : undefined} round />
            </View>
          )}
          <View style={[styles.bottom, { paddingBottom: insets.bottom + 8 }]}>
            {details === 'caption' && (
              <Pressable style={{ gap: 8, paddingHorizontal: 16 }} onPress={() => showDetails(true)}>
                <PeopleRow asset={asset} size={44} names={false} />
                <Text style={{ color: '#fff', fontSize: 15 }} numberOfLines={1}>{placeOf(library().facts(asset).locations[0])}</Text>
              </Pressable>
            )}
            <View style={styles.actions}>
              <ShareMenu icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} label="Share" size={library().facts(asset).size} />
              <Icon name={{ ios: 'info.circle', android: 'info', web: 'info' }} label="Details" onPress={() => showDetails(true)} />
              <ShareMenu icon={{ ios: 'square.and.arrow.down', android: 'download', web: 'download' }} label="Save" size={library().facts(asset).size} />
            </View>
          </View>
        </Animated.View>
      )}
      {under
        ? <Animated.View style={[styles.panel, { height: H * 0.6 }, sheetStyle]} aria-hidden={!panelOpen}><Details asset={asset} onClose={() => showDetails(false)} /></Animated.View>
        : <DetailsSheet asset={asset} open={sheet} onClose={() => setSheet(false)} />}
    </View>
  );
}

type Motion = Record<'open' | 'dx' | 'dy' | 'scale' | 'tx' | 'ty', SharedValue<number>>;
type PageProps = {
  pos: number; asset: Asset; page: SharedValue<number>; screen: { W: number; H: number }; active: boolean; origin: Rect; motion: Motion; original: boolean;
  reduced: boolean;
};

function Page({ pos, asset, page, screen: { W, H }, active, origin, motion, original, reduced }: PageProps) {
  const fit = fitted(asset, W, H);
  const { open, dx, dy, scale, tx, ty } = motion;
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: (pos - page.get()) * (W + SPACE) }] }));
  const box = useAnimatedStyle(() => {
    if (!active) return { left: fit.x, top: fit.y, width: fit.width, height: fit.height, opacity: 1, transform: [] };
    const o = open.get();
    const mix = (a: number, b: number) => (reduced ? b : a + (b - a) * o);
    const shrink = interpolate(dy.get(), [0, 400], [1, 0.6], 'clamp');
    return {
      left: mix(origin.x, fit.x), top: mix(origin.y, fit.y), width: mix(origin.width, fit.width), height: mix(origin.height, fit.height),
      opacity: reduced ? o : 1,
      transform: [{ translateX: tx.get() + dx.get() }, { translateY: ty.get() + dy.get() }, { scale: scale.get() * shrink }],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, place]} pointerEvents="none">
      <Animated.View style={[{ position: 'absolute', overflow: 'hidden' }, box]}>
        <Image source={source('full', asset)} placeholder={source('grid', asset)} placeholderContentFit="cover" contentFit="cover"
          style={StyleSheet.absoluteFill} cachePolicy="memory-disk" priority={active ? 'high' : 'normal'} transition={0} accessibilityIgnoresInvertColors />
        {original && asset.kind === 'photo' && asset.zoom && (
          // Without `allowDownscaling={false}`, expo-image shrinks the original to the unzoomed view.
          <Image source={source('original', asset)} contentFit="cover" style={StyleSheet.absoluteFill} allowDownscaling={false} cachePolicy="disk" transition={150}
            accessibilityIgnoresInvertColors />
        )}
      </Animated.View>
    </Animated.View>
  );
}

function fitted(asset: Asset, W: number, H: number): Rect {
  const k = Math.min(W / asset.width, H / asset.height);
  const width = asset.width * k;
  const height = asset.height * k;
  return { x: (W - width) / 2, y: (H - height) / 2, width, height };
}

function Player({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const player = useVideoPlayer(source('original', asset), (p) => p.play());
  const insets = useSafeAreaInsets();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]}>
      <VideoView player={player} style={{ flex: 1 }} nativeControls contentFit="contain" accessibilityIgnoresInvertColors />
      <View style={{ position: 'absolute', top: insets.top + 4, left: 8 }}>
        <Icon name={{ ios: 'xmark', android: 'close', web: 'close' }} label="Stop" onPress={onClose} />
      </View>
    </View>
  );
}

function Icon({ name, label, onPress, round }: { name: SymbolViewProps['name']; label: string; onPress?: () => void; round?: boolean }) {
  return (
    <Pressable style={[styles.icon, round && styles.round]} onPress={onPress} disabled={!onPress} accessibilityLabel={label} accessibilityRole="button">
      <SymbolView name={name} size={24} tintColor="#fff" />
    </Pressable>
  );
}

function ShareMenu({ icon, label, size }: { icon: SymbolViewProps['name']; label: string; size: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <MenuView title={label} actions={[{ id: 'small', title: 'Smaller copy, without location' }, { id: 'original', title: `Original file, ${size}` }]}
      onPressAction={() => {
        Haptics.notificationAsync().catch(() => {});
        setDone(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(false), 1200);
      }}>
      <View style={styles.icon} accessible accessibilityLabel={label} accessibilityRole="button">
        <SymbolView name={done ? { ios: 'checkmark', android: 'check', web: 'check' } : icon} size={24} tintColor="#fff" />
      </View>
    </MenuView>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingBottom: 8, backgroundColor: '#0007' },
  title: { color: '#fff', fontSize: 16, fontWeight: '600' },
  subtitle: { color: '#ddd', fontSize: 12 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingTop: 10, gap: 6, backgroundColor: '#0007' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  round: { borderRadius: 24, backgroundColor: '#0008' },
  steps: { position: 'absolute', top: '50%', left: 8, right: 8, marginTop: -24, flexDirection: 'row', justifyContent: 'space-between' },
  play: { position: 'absolute', top: '50%', left: '50%', width: 76, height: 76, marginLeft: -38, marginTop: -38, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0008' },
  panel: { position: 'absolute', left: 0, right: 0, top: 0 },
});
