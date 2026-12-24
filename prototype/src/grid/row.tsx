import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type PhotoList, formatDay, formatLength, source, useLoaded } from '@/data/library';
import { probe } from '@/proto/probe';
import type { Theme } from '@/theme';
import { type Layout, type Row, aspect } from './layout';

type Props = { row: Row; layout: Layout; theme: Theme; triage: string; onOpen: (pos: number) => void };

export const PhotoRow = memo(function PhotoRow({ row, layout, theme, triage, onOpen }: Props) {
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
          ? <Cell key={i} pos={pos} box={box} row={row} list={list} fit={shape === 'fit'} theme={theme} triage={triage} onOpen={onOpen} />
          : <View key={i} style={[box, { backgroundColor: theme.raised }]} />;
      })}
    </View>
  );
});

type CellProps = { pos: number; box: { width: number; height: number }; row: Row; list: PhotoList; fit: boolean; theme: Theme; triage: string; onOpen: (pos: number) => void };

function Cell({ pos, box, row, list, fit, theme, triage, onOpen }: CellProps) {
  const asset = list.asset(pos);
  return (
    <Pressable style={[box, { backgroundColor: theme.raised }]} onPress={() => onOpen(pos)} accessibilityRole="imagebutton"
      accessibilityLabel={`${asset.kind === 'video' ? 'Video' : 'Photo'}, ${formatDay(asset.date)}${asset.triaged ? ', in Triage' : ''}`}>
      <Image source={source('grid', asset)} recyclingKey={`${asset.id}`} style={StyleSheet.absoluteFill} contentFit={fit ? 'contain' : 'cover'}
        cachePolicy="memory-disk" onDisplay={() => probe.imageShown(row)} />
      {asset.kind === 'video' && (
        <View style={styles.video}>
          <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={12} tintColor="#fff" />
          <Text style={styles.duration}>{formatLength(asset.ms)}</Text>
        </View>
      )}
      {asset.kind === 'animated' && <Text style={[styles.video, styles.duration]}>GIF</Text>}
      {asset.triaged && triage === 'dot' && <View style={[styles.dot, { backgroundColor: theme.accent }]} />}
      {asset.triaged && triage === 'label' && (
        <Text style={[styles.label, { backgroundColor: theme.accent, color: theme.onAccent }]}>TRIAGE</Text>
      )}
    </Pressable>
  );
}

export function DayHeader({ list, day, theme, height }: { list: PhotoList; day: number; theme: Theme; height: number }) {
  const { date, count } = list.days[day];
  return (
    <View style={[styles.day, { height, backgroundColor: theme.page }]} accessibilityRole="header">
      <Text style={{ color: theme.text, fontWeight: '600', fontSize: 15 }}>{formatDay(date)}</Text>
      <Text style={{ color: theme.dim, fontSize: 13 }}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  video: { position: 'absolute', right: 4, top: 4, flexDirection: 'row', alignItems: 'center', gap: 2 },
  duration: { color: '#fff', fontSize: 11, fontWeight: '600', textShadowColor: '#000a', textShadowRadius: 3 },
  dot: { position: 'absolute', left: 6, bottom: 6, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: '#0008' },
  label: { position: 'absolute', right: 4, bottom: 4, fontSize: 8, fontWeight: '700', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3, overflow: 'hidden' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
});
