import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { plural } from '@/a11y';
import { type PhotoList, monthName } from '@/data/library';
import { useTheme } from '@/theme';
import { type Month, monthsOf } from './months';
import type { Here } from './photo-grid';

type Props = { list: PhotoList; open: boolean; onOpen: () => void; onClose: () => void; onPick: (day: number) => void; here: Here };

export function CalendarJump({ list, open, onOpen, onClose, onPick, here }: Props) {
  const theme = useTheme();
  const years = useMemo(() => {
    const all: { year: number; months: Month[] }[] = [];
    monthsOf(list).forEach((m) => (all.at(-1)?.year === m.year ? all.at(-1)!.months.push(m) : all.push({ year: m.year, months: [m] })));
    return all;
  }, [list]);
  const most = Math.max(...years.flatMap(({ months }) => months.map((m) => m.count)));
  const undated = list.days.findIndex((d) => d.date === null);
  const current = list.days[here.get().day]?.date;
  const now = current ? new Date(current) : null;
  const pick = (day: number) => {
    onPick(day);
    onClose();
  };
  return (
    <>
      <Pressable style={[styles.button, { backgroundColor: theme.raised }]} onPress={onOpen} accessibilityRole="button" accessibilityLabel="Jump to a date">
        <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} size={24} tintColor={theme.accent} />
      </Pressable>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
        <View style={{ flex: 1, backgroundColor: theme.page }}>
          <View style={styles.bar}>
            <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>Jump to a date</Text>
            <Text accessibilityRole="button" style={{ color: theme.accent, fontSize: 17 }} onPress={onClose}>Close</Text>
          </View>
          <FlatList data={years} keyExtractor={({ year }) => `${year}`} contentContainerStyle={{ paddingBottom: 60 }}
            ListFooterComponent={undated < 0 ? undefined : (
              <Text accessibilityRole="button" accessibilityLabel={`No date, ${plural(list.days[undated].count, 'photo')}`} style={[styles.undated, { color: theme.accent }]}
                onPress={() => pick(undated)}>No date ({list.days[undated].count})</Text>
            )}
            renderItem={({ item: { year, months } }) => (
              <View style={{ padding: 16, gap: 8 }}>
                <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 20, fontWeight: '700' }}>{year}</Text>
                <View style={styles.months}>
                  {Array.from({ length: 12 }, (_, m) => {
                    const found = months.find((x) => x.month === m);
                    const here = now?.getUTCFullYear() === year && now.getUTCMonth() === m;
                    return (
                      <Pressable key={m} disabled={!found} onPress={() => pick(found!.day)} accessibilityRole="button" accessibilityState={{ selected: here }}
                        accessibilityLabel={`${monthName(m)} ${year}, ${found ? plural(found.count, 'photo') : 'no photos'}`}
                        style={[styles.month, { backgroundColor: theme.raised, opacity: found ? 1 : 0.35, borderColor: here ? theme.accent : 'transparent' }]}>
                        <Text maxFontSizeMultiplier={2} style={{ color: theme.text, fontWeight: '600' }}>{monthName(m).slice(0, 3)}</Text>
                        <Text maxFontSizeMultiplier={2} style={{ color: theme.dim, fontSize: 11 }}>{found?.count ?? ''}</Text>
                        <View style={{ height: 3, borderRadius: 2, backgroundColor: theme.accent, width: `${((found?.count ?? 0) / most) * 100}%` }} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', right: 16, bottom: 170, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px #0006' },
  bar: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, paddingTop: 24 },
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  month: { width: '23%', padding: 8, borderRadius: 10, borderWidth: 2, gap: 2 },
  undated: { padding: 16, fontSize: 16 },
});
