import SegmentedControl from '@expo/ui/community/segmented-control';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { type Item, topFolders, useLibrary } from '@/data/library';
import { knobs } from '@/proto/knobs';
import { useTheme } from '@/theme';
import { AlbumCard, FullList, type Kind, LineRow, PersonCard, itemsFor, kinds, useOpen, useOver } from './lists';

const useSeeAll = () => {
  const router = useRouter();
  const over = useOver();
  return (kind: Kind) => router.push({ pathname: over ? '/over/all/[kind]' : '/all/[kind]', params: { kind } });
};

/** A: everything on one page, a shelf each, folders as a plain list. */
export function Shelves() {
  const theme = useTheme();
  const seeAll = useSeeAll();
  const library = useLibrary();
  const { people, albums, locations } = library;
  const folders = topFolders(library);
  const shelf = (kind: Kind, title: string, children: ReactNode, sideways = true) => itemsFor(library, kind).length > 0 && (
    <View key={kind} style={{ gap: 10 }}>
      <Pressable style={styles.shelfTitle} onPress={() => seeAll(kind)}>
        <Text style={{ color: theme.text, fontSize: 20, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: theme.accent, fontSize: 15 }}>See all</Text>
      </Pressable>
      {sideways
        ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 16 }}>{children}</ScrollView>
        : children}
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ gap: 26, paddingTop: 14, paddingBottom: 160 }} contentInsetAdjustmentBehavior="automatic">
      {shelf('person', 'People', people.slice(0, 14).map((p) => <PersonCard key={p.id} item={p} size={76} />))}
      {shelf('album', 'Albums', albums.slice(0, 10).map((a) => <AlbumCard key={a.id} item={a} size={140} />))}
      {shelf('location', 'Locations', locations.slice(0, 10).map((l) => <LocationCard key={l.id} item={l} />))}
      {shelf('folder', 'Folders', folders.map((f) => <LineRow key={f.id} item={f} kind="folder" theme={theme} />), false)}
    </ScrollView>
  );
}

function LocationCard({ item }: { item: Item }) {
  const theme = useTheme();
  const open = useOpen('location');
  const below = knobs.use((k) => k.place) === 'below';
  return (
    <Pressable style={{ width: 200, gap: 4 }} onPress={() => open(item)} accessibilityRole="button">
      <View style={{ borderRadius: 10, overflow: 'hidden' }}>
        <Image source={item.cover} style={{ width: 200, height: 110, backgroundColor: theme.raised }} accessibilityIgnoresInvertColors />
        {!below && (
          <View style={styles.over}>
            <Text maxFontSizeMultiplier={2} numberOfLines={1} style={styles.overTitle}>{item.name}</Text>
            {item.group && <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: '#eee', fontSize: 12 }}>{item.group}</Text>}
          </View>
        )}
      </View>
      {below && <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.text, fontSize: 14, fontWeight: '500' }}>{item.name}</Text>}
      {below && item.group && <Text maxFontSizeMultiplier={2} numberOfLines={1} style={{ color: theme.dim, fontSize: 12 }}>{item.group}</Text>}
    </Pressable>
  );
}

/** B: one list at a time, whole, switched at the top like the web app's explorer tabs. */
export function Segments() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  return (
    <View style={{ flex: 1, backgroundColor: theme.page }}>
      <SegmentedControl values={kinds.map((k) => k.title)} selectedIndex={at} appearance={theme.scheme} style={{ height: 36, margin: 12 }}
        onChange={(e) => setAt(e.nativeEvent.selectedSegmentIndex)} />
      <FullList kind={kinds[at].kind} width={width} />
    </View>
  );
}

/** C: a front page of four doors, each with a taste of what is behind it. */
export function Index() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const seeAll = useSeeAll();
  const size = (width - 48) / 2;
  const tile = (size - 26) / 2;
  const library = useLibrary();
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={styles.index} contentInsetAdjustmentBehavior="automatic">
      {kinds.map(({ kind, title }) => (
        <Pressable key={kind} style={[styles.door, { width: size, backgroundColor: theme.raised }]} onPress={() => seeAll(kind)}>
          <View style={styles.preview}>
            {itemsFor(library, kind).slice(0, 4).map((item) => (
              <Image key={item.id} source={item.cover} style={{ width: tile, height: tile, borderRadius: kind === 'person' ? tile / 2 : 6 }} accessibilityIgnoresInvertColors />
            ))}
          </View>
          <Text style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
          <Text style={{ color: theme.dim }}>{itemsFor(library, kind).length}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shelfTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 16 },
  over: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  overTitle: { color: '#fff', fontWeight: '700', fontSize: 15 },
  index: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 16, paddingBottom: 160 },
  door: { borderRadius: 16, padding: 10, gap: 2 },
  preview: { minHeight: 120, flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
});
