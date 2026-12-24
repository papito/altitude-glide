import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { type Ref, memo, useEffect } from 'react';
import { type HostInstance, Pressable, StyleSheet, Text, View } from 'react-native';
import { labelOf, spokenDay } from '@/a11y';
import { type Day, type PhotoList, formatDay, formatLength, source, useLoaded } from '@/data/library';
import { probe } from '@/proto/probe';
import type { Theme } from '@/theme';
import { type Layout, type Row, aspect } from './layout';

/** The day headers and cells that are mounted, under keys like `day3` and `cell120`, so that a screen reader can be sent to one. */
export type Targets = Map<string, HostInstance>;
export const keep = (targets: Targets, key: string) => (node: HostInstance | null) => {
  if (node) targets.set(key, node);
  return () => void targets.delete(key);
};

type Props = { row: Row; layout: Layout; theme: Theme; triage: string; onOpen: (pos: number) => void; targets: Targets };

export const PhotoRow = memo(function PhotoRow({ row, layout, theme, triage, onOpen, targets }: Props) {
  const { list, shape, gap, cell } = layout;
  const loaded = useLoaded(list, row.day);
  useEffect(() => probe.mount(), []);
  useEffect(() => probe.rowShown(row), [row]);
  const height = row.height - gap;
  return (
    <View style={{ flexDirection: 'row', gap, height: row.height }}>
      {Array.from({ length: row.count }, (_, i) => {
        const pos = row.start + i;
        const box = { width: shape === 'justified' ? aspect(list, pos) * height : cell, height };
        return loaded
          ? <Cell key={i} pos={pos} box={box} row={row} list={list} fit={shape === 'fit'} theme={theme} triage={triage} onOpen={onOpen} targets={targets} />
          : <View key={i} style={[box, { backgroundColor: theme.raised }]} accessible accessibilityLabel="Still loading" />;
      })}
    </View>
  );
});

type CellProps = Omit<Props, 'layout'> & { pos: number; box: { width: number; height: number }; list: PhotoList; fit: boolean };

function Cell({ pos, box, row, list, fit, theme, triage, onOpen, targets }: CellProps) {
  const asset = list.asset(pos);
  return (
    <Pressable ref={keep(targets, `cell${pos}`)} style={[box, { backgroundColor: theme.raised }]} onPress={() => onOpen(pos)} accessibilityRole="imagebutton"
      accessibilityLabel={labelOf(asset, triage !== 'none')}>
      <Image source={source('grid', asset)} recyclingKey={`${asset.id}`} style={StyleSheet.absoluteFill} contentFit={fit ? 'contain' : 'cover'}
        cachePolicy="memory-disk" onDisplay={() => probe.imageShown(row)} accessibilityIgnoresInvertColors />
      {asset.kind === 'video' && (
        <View style={styles.video}>
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={12} tintColor="#fff" />
          <Text maxFontSizeMultiplier={2} style={styles.duration}>{formatLength(asset.ms)}</Text>
        </View>
      )}
      {asset.kind === 'animated' && <Text maxFontSizeMultiplier={2} style={[styles.video, styles.duration]}>GIF</Text>}
      {asset.triaged && triage === 'dot' && <View style={[styles.dot, { backgroundColor: theme.accent }]} />}
      {asset.triaged && triage === 'label' && (
        <Text maxFontSizeMultiplier={2} style={[styles.label, { backgroundColor: theme.accent, color: theme.onAccent }]}>TRIAGE</Text>
      )}
    </Pressable>
  );
}

type HeaderProps = { day: Day; theme: Theme; height?: number; ref?: Ref<HostInstance> };

/** Without a `height` it takes the height of its text, which is how the grid measures it. */
export function DayHeader({ day: { date, count }, theme, height, ref }: HeaderProps) {
  return (
    <View ref={ref} style={[styles.day, { height, backgroundColor: theme.page }]} accessible accessibilityRole="header"
      accessibilityLabel={spokenDay(date)}>
      <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.text, fontWeight: '600', fontSize: 15, flexShrink: 1 }}>{formatDay(date)}</Text>
      <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.dim, fontSize: 13 }}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  video: { position: 'absolute', right: 4, top: 4, flexDirection: 'row', alignItems: 'center', gap: 2 },
  duration: { color: '#fff', fontSize: 11, fontWeight: '600', textShadowColor: '#000a', textShadowRadius: 3 },
  dot: { position: 'absolute', left: 6, bottom: 6, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: '#0008' },
  label: { position: 'absolute', right: 4, bottom: 4, fontSize: 8, fontWeight: '700', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3, overflow: 'hidden' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, minHeight: 40 },
});
