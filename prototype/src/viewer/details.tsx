import BottomSheet, { BottomSheetScrollView } from '@expo/ui/community/bottom-sheet';
import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Asset, type Item, type ListKind, formatDay, formatTime, library } from '@/data/library';
import { useOpenList } from '@/explore/lists';
import { useTheme } from '@/theme';
import { hideViewer } from './viewer-store';

export const placeOf = (l?: Item) => (l ? [l.group, l.name].filter(Boolean).join(' › ') : '');

function useOpenFromPhoto() {
  const open = useOpenList();
  return (kind: ListKind, id: string) => {
    hideViewer();
    open(kind, id, 'viewer');
  };
}

export function PeopleRow({ asset, size, names = true }: { asset: Asset; size: number; names?: boolean }) {
  const theme = useTheme();
  const openList = useOpenFromPhoto();
  const found = library().facts(asset).people;
  if (!found.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }} style={{ flexGrow: 0 }}>
      {found.map((p) => (
        <Pressable key={p.id} onPress={() => openList('person', p.id)} style={{ alignItems: 'center', gap: 4, width: size }} accessibilityRole="button" accessibilityLabel={p.name}>
          <Image source={p.cover} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.raised }} accessibilityIgnoresInvertColors />
          {names && <Text numberOfLines={1} style={{ color: theme.text, fontSize: 12 }}>{p.name}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Body({ asset }: { asset: Asset }) {
  const theme = useTheme();
  const openList = useOpenFromPhoto();
  const f = library().facts(asset);
  const row = (label: string, value: string, open?: () => void) => (
    <Pressable key={label + value} style={[styles.row, { borderColor: theme.raised }]} onPress={open} disabled={!open}>
      <Text style={{ color: theme.dim, width: 110, fontSize: 15 }}>{label}</Text>
      <Text style={{ color: open ? theme.accent : theme.text, flex: 1, fontSize: 15 }}>{value}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 14, paddingBottom: 48 }}>
      <Text style={{ color: theme.text, fontSize: 19, fontWeight: '700' }}>
        {formatDay(asset.date)}{asset.date !== null && ` · ${formatTime(asset.date)}`}
      </Text>
      {asset.triaged && <Text style={[styles.tag, { backgroundColor: theme.accent, color: theme.onAccent }]}>In Triage</Text>}
      <PeopleRow asset={asset} size={64} />
      <View>
        {f.locations.map((l, i) => row(i ? '' : 'Locations', placeOf(l), () => openList('location', l.id)))}
        {f.albums.map((x, i) => row(i ? '' : 'Albums', x.name, () => openList('album', x.id)))}
        {f.folder && row('Folder', f.folder.name, () => openList('folder', f.folder!.id))}
        {f.rows.map(([label, value]) => row(label, value))}
      </View>
    </View>
  );
}

export function Details({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.page }]}>
      <Pressable onPress={onClose} style={styles.handleArea} accessibilityRole="button" accessibilityLabel="Close details">
        <View style={[styles.handle, { backgroundColor: theme.dim }]} />
      </Pressable>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18 }}><Body asset={asset} /></ScrollView>
    </View>
  );
}

export function DetailsSheet({ asset, open, onClose }: { asset: Asset; open: boolean; onClose: () => void }) {
  const theme = useTheme();
  const ref = useRef<BottomSheet>(null);
  useEffect(() => {
    if (open) ref.current?.snapToIndex(0);
    else ref.current?.close();
  }, [open]);
  return (
    <BottomSheet ref={ref} index={-1} snapPoints={['50%', '92%']} enablePanDownToClose onClose={onClose} backgroundStyle={{ backgroundColor: theme.page }}>
      <BottomSheetScrollView style={{ padding: 18 }}><Body asset={asset} /></BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  handleArea: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 40, height: 5, borderRadius: 3, opacity: 0.6 },
  row: { flexDirection: 'row', paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, fontWeight: '600', overflow: 'hidden' },
});
