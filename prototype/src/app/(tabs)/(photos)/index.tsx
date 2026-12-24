import { MenuView } from '@expo/ui/community/menu';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getList, libraries, library as shownLibrary, showLibrary } from '@/data/library';
import { PhotoGrid } from '@/grid/photo-grid';
import { useTheme } from '@/theme';

export default function Photos() {
  const theme = useTheme();
  const router = useRouter();
  const { madeUp, mine, showing, version } = libraries.use((l) => l);
  const [sort, setSort] = useState('Newest first');
  return (
    <>
      <Stack.Screen options={{
        headerTitleAlign: 'left',
        headerTitle: () => (
          <MenuView title="Libraries" onPressAction={(e) => showLibrary(e.nativeEvent.event as typeof showing)}
            actions={(['mine', 'madeUp'] as const).filter((id) => id === 'madeUp' || mine).map((id) => ({ id, title: (id === 'mine' ? mine! : madeUp).name, state: id === showing ? 'on' : 'off' }))}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: theme.text, fontSize: 19, fontWeight: '700' }}>{shownLibrary().name}</Text>
              <SymbolView name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }} size={15} tintColor={theme.dim} />
            </View>
          </MenuView>
        ),
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 8 }}>
            <MenuView title="Sort" onPressAction={(e) => setSort(e.nativeEvent.event)}
              actions={['Newest first', 'Oldest first', 'Date Imported'].map((title) => ({ title, id: title, state: title === sort ? 'on' : 'off' }))}>
              <SymbolView name={{ ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' }} size={22} tintColor={theme.accent} />
            </MenuView>
            <Pressable onPress={() => router.push('/account')} accessibilityLabel="Account">
              <SymbolView name={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }} size={26} tintColor={theme.accent} />
            </Pressable>
          </View>
        ),
      }} />
      <PhotoGrid key={version} list={getList('library')} main />
    </>
  );
}
