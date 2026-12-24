import SegmentedControl from '@expo/ui/community/segmented-control';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { type PhotoList, monthName, source } from '@/data/library';
import { useTheme } from '@/theme';
import { type Month, monthsOf } from './months';
import type { Here } from './photo-grid';

type Level = 'years' | 'months' | 'all';
type Props = { list: PhotoList; level: Level; setLevel: (l: Level) => void; here: Here; onPick: (day: number) => void };
const levels: Level[] = ['years', 'months', 'all'];

export function YearsMonths({ list, level, setLevel, here, onPick }: Props) {
  const theme = useTheme();
  const months = useMemo(() => monthsOf(list), [list]);
  const years = useMemo(() => {
    const all: Month[] = [];
    months.forEach((m) => (all.at(-1)?.year === m.year ? (all.at(-1)!.count += m.count) : all.push({ ...m })));
    return all;
  }, [months]);
  const day = here.get().day;
  const data = level === 'years' ? years : months;
  const height = level === 'years' ? 210 : 300;
  const index = Math.max(0, data.findLastIndex((m) => m.day <= day));
  return (
    <>
      {level !== 'all' && (
        <FlatList key={level} data={data} style={[StyleSheet.absoluteFill, { backgroundColor: theme.page }]} contentContainerStyle={{ paddingBottom: 200 }}
          keyExtractor={(m) => `${m.year}-${m.month}`} initialScrollIndex={index} getItemLayout={(_, i) => ({ index: i, length: height, offset: height * i })}
          renderItem={({ item }) => (
            <Pressable style={{ height, padding: 8 }} onPress={() => (onPick(item.day), setLevel(level === 'years' ? 'months' : 'all'))}>
              <Image source={source('full', list.asset(item.start))} placeholder={source('grid', list.asset(item.start))} placeholderContentFit="cover" contentFit="cover" style={styles.card}
                accessibilityIgnoresInvertColors />
              <View style={styles.caption}>
                <Text style={styles.title}>{level === 'years' ? item.year : `${monthName(item.month)} ${item.year}`}</Text>
                <Text style={{ color: '#fff' }}>{item.count.toLocaleString('en-US')}</Text>
              </View>
            </Pressable>
          )} />
      )}
      <View style={[styles.control, { backgroundColor: theme.raised }]}>
        <SegmentedControl values={['Years', 'Months', 'All']} selectedIndex={levels.indexOf(level)} appearance={theme.scheme}
          onChange={(e) => setLevel(levels[e.nativeEvent.selectedSegmentIndex])} style={{ width: 250, height: 36 }} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 14 },
  caption: { position: 'absolute', left: 24, right: 24, top: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 24, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 8 },
  control: { position: 'absolute', bottom: 160, alignSelf: 'center', borderRadius: 14, padding: 4, boxShadow: '0 2px 8px #0006' },
});
