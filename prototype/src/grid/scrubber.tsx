import * as Haptics from 'expo-haptics';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { formatMonth } from '@/data/library';
import { useTheme } from '@/theme';
import { type Layout, dayAt } from './layout';
import type { Here } from './photo-grid';

const THUMB = 52;
const PAD = 8;
const TAB_BAR = 96;

type Props = { layout: Layout; viewport: number; bottom: number; offset: SharedValue<number>; here: Here; scrollTo: (y: number) => void };

export function Scrubber({ layout, viewport, bottom, offset, here, scrollTo }: Props) {
  const theme = useTheme();
  const moving = here.use((h) => h.moving);
  const [label, setLabel] = useState<string | null>(null);
  const lastLabel = useRef('');
  const track = viewport - THUMB - PAD - TAB_BAR;
  const max = layout.height + bottom - viewport;
  const finger = useSharedValue<number | null>(null);
  const start = useSharedValue(0);

  const years = useMemo(() => {
    const marks: { year: number; y: number }[] = [];
    layout.list.days.forEach(({ date }, d) => {
      const year = date === null ? 0 : new Date(date).getUTCFullYear();
      if (!year || marks.at(-1)?.year === year) return;
      const y = PAD + THUMB / 2 + (layout.dayY[d] / max) * track;
      if (!marks.length || y - marks[marks.length - 1].y > 20) marks.push({ year, y });
    });
    return marks;
  }, [layout, max, track]);

  const drag = (fraction: number) => {
    const y = fraction * max;
    scrollTo(y);
    const text = formatMonth(layout.list.days[dayAt(layout, y)].date);
    if (text === lastLabel.current) return;
    lastLabel.current = text;
    setLabel(text);
    Haptics.selectionAsync().catch(() => {});
  };
  const stop = () => {
    lastLabel.current = '';
    setLabel(null);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onActivate: () => { 'worklet'; start.set((offset.get() / max) * track); finger.set(start.get()); },
    onUpdate: (e) => {
      'worklet';
      const y = Math.max(0, Math.min(track, start.get() + e.translationY));
      finger.set(y);
      scheduleOnRN(drag, y / track);
    },
    onFinalize: () => { 'worklet'; finger.set(null); scheduleOnRN(stop); },
  });
  const shown = moving || label !== null;
  const thumb = useAnimatedStyle(() => ({
    opacity: shown ? withTiming(1, { duration: 120 }) : withDelay(1200, withTiming(0)),
    transform: [{ translateY: PAD + (finger.get() ?? (offset.get() / max) * track) }],
  }));

  if (max < viewport * 4) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {label !== null && years.map(({ year, y }) => (
        <Text key={year} style={[styles.year, { top: y - 9, color: theme.text, backgroundColor: theme.raised }]}>{year}</Text>
      ))}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.thumb, thumb]} accessibilityRole="adjustable" accessibilityLabel="Jump to a date">
          {label !== null && <Text style={[styles.bubble, { backgroundColor: theme.accent, color: theme.onAccent }]}>{label}</Text>}
          <View style={[styles.grip, { backgroundColor: theme.accent }]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { position: 'absolute', right: 0, top: 0, height: THUMB, minWidth: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 40 },
  grip: { width: 6, height: 44, borderRadius: 3, marginRight: 4 },
  bubble: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, fontWeight: '700', fontSize: 16, overflow: 'hidden' },
  year: { position: 'absolute', right: 18, fontSize: 11, fontWeight: '600', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 7, overflow: 'hidden' },
});
