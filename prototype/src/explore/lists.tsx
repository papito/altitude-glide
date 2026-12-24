import { Image } from 'expo-image';
import { useRouter, useSegments } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { type Folder, type Item, type Library, type ListKind, topFolders, useLibrary } from '@/data/library';
import { knobs } from '@/proto/knobs';
import { type Theme, useTheme } from '@/theme';

export type Kind = 'folder' | 'album' | 'person' | 'location';
export const kinds: { kind: Kind; title: string }[] = [
  { kind: 'folder', title: 'Folders' }, { kind: 'album', title: 'Albums' }, { kind: 'person', title: 'People' }, { kind: 'location', title: 'Locations' },
];
export const itemsFor = (l: Library, kind: Kind): Item[] => ({ folder: topFolders(l), album: l.albums, person: l.people, location: l.locations })[kind];
const number = (n: number) => n.toLocaleString('en-US');

/** A screen that is already over the tabs opens the next one there too, whatever the option says. */
export function useOver() {
  const [first] = useSegments();
  return knobs.use((k) => k.results) === 'over' || first === 'over';
}

export function useOpenList() {
  const router = useRouter();
  const over = useOver();
  return (kind: ListKind, id: string, from?: 'viewer') =>
    router.push({ pathname: over ? '/over/list/[kind]/[id]' : '/list/[kind]/[id]', params: { kind, id, ...(from && { from }) } });
}

export function useOpen(kind: Kind) {
  const open = useOpenList();
  return (item: Item) => open(kind, item.id);
}

export function LineRow({ item, kind, theme }: { item: Item; kind: 'folder' | 'location'; theme: Theme }) {
  const open = useOpen(kind);
  const children = (item as Folder).children?.length ?? 0;
  return (
    <Pressable style={styles.line} onPress={() => open(item)} accessibilityRole="button">
      <SymbolView size={24} tintColor={theme.accent}
        name={kind === 'folder' ? { ios: 'folder.fill', android: 'folder', web: 'folder' } : { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontSize: 16 }}>{item.name}</Text>
        {children > 0 && <Text style={{ color: theme.dim, fontSize: 12 }}>{children === 1 ? '1 folder inside' : `${children} folders inside`}</Text>}
      </View>
      <Text style={{ color: theme.dim }}>{number(item.count)}</Text>
      <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={14} tintColor={theme.dim} />
    </Pressable>
  );
}

export function AlbumCard({ item, size }: { item: Item; size: number }) {
  const theme = useTheme();
  const open = useOpen('album');
  return (
    <Pressable style={{ width: size, gap: 4 }} onPress={() => open(item)} accessibilityRole="button">
      <Image source={item.cover} style={{ width: size, height: size, borderRadius: 10, backgroundColor: theme.raised }} accessibilityIgnoresInvertColors />
      <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.text, fontSize: 14, fontWeight: '500' }}>{item.name}</Text>
      <Text maxFontSizeMultiplier={2} style={{ color: theme.dim, fontSize: 12 }}>{number(item.count)}</Text>
    </Pressable>
  );
}

export function PersonCard({ item, size }: { item: Item; size: number }) {
  const theme = useTheme();
  const open = useOpen('person');
  return (
    <Pressable style={{ width: size, alignItems: 'center', gap: 4 }} onPress={() => open(item)} accessibilityRole="button" accessibilityLabel={item.name}>
      <Image source={item.cover} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.raised }} accessibilityIgnoresInvertColors />
      <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.text, fontSize: 13 }}>{item.name}</Text>
    </Pressable>
  );
}

/** The whole of one list, as "See all" opens it and as variant B shows it in place. */
export function FullList({ kind, width, top }: { kind: Kind; width: number; top?: ReactNode }) {
  const theme = useTheme();
  const columns = { folder: 1, location: 1, album: 2, person: 3 }[kind];
  const size = (width - 16 * (columns + 1)) / columns;
  const data = itemsFor(useLibrary(), kind);
  return (
    <FlatList key={kind} data={data} numColumns={columns} keyExtractor={(i) => i.id} style={{ flex: 1, backgroundColor: theme.page }}
      ListHeaderComponent={<>{top}</>} ListEmptyComponent={<Text style={{ color: theme.dim, textAlign: 'center', padding: 40 }}>Nothing here yet</Text>} contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: 160, gap: columns > 1 ? 16 : 0 }} columnWrapperStyle={columns > 1 ? { gap: 16, paddingHorizontal: 16 } : undefined}
      renderItem={({ item, index }) => {
        if (kind === 'album') return <AlbumCard item={item} size={size} />;
        if (kind === 'person') return <PersonCard item={item} size={size} />;
        const newGroup = kind === 'location' && item.group !== data[index - 1]?.group;
        return (
          <>
            {newGroup && <Text style={[styles.group, { color: theme.dim }]}>{item.group ?? 'No Category'}</Text>}
            <LineRow item={item} kind={kind} theme={theme} />
          </>
        );
      }} />
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, minHeight: 56 },
  group: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 4, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
});
