import SegmentedControl from '@expo/ui/community/segmented-control';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Brand } from '@/brand';
import { getList, libraries } from '@/data/library';
import { PhotoGrid } from '@/grid/photo-grid';
import { knobs } from '@/proto/knobs';
import { useTheme } from '@/theme';

export default function Search() {
  const theme = useTheme();
  const version = libraries.use((l) => l.version);
  const [mode, setMode] = useState(0);
  const [text, setText] = useState('');
  const inHeader = knobs.use((k) => k.search) === 'header';
  const placeholder = mode ? 'Describe a photo' : 'Name, person, place…';
  const controls = (
    <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', padding: 12, gap: 12 }}>
      <SegmentedControl values={['Keywords', 'Describe']} selectedIndex={mode} appearance={theme.scheme} style={{ height: 36 }}
        onChange={(e) => setMode(e.nativeEvent.selectedSegmentIndex)} />
      {!inHeader && (
        <TextInput placeholder={placeholder} placeholderTextColor={theme.dim} returnKeyType="search" clearButtonMode="while-editing"
          autoCapitalize="none" autoCorrect={false} defaultValue={text} onSubmitEditing={(e) => setText(e.nativeEvent.text.trim())}
          style={{ height: 44, paddingHorizontal: 12, borderRadius: 10, fontSize: 17, color: theme.text, backgroundColor: theme.raised }} />
      )}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: theme.page }}>
      <Stack.Screen options={{
        title: 'Search',
        headerTitleAlign: 'left',
        headerTitle: () => <Brand />,
        headerSearchBarOptions: !inHeader ? undefined : {
          placeholder, hideWhenScrolling: false,
          onSearchButtonPress: (e) => setText(e.nativeEvent.text.trim()), onCancelButtonPress: () => setText(''), onClose: () => setText(''),
        },
      }} />
      {text ? (
        <>
          {controls}
          <PhotoGrid key={version} list={getList('search', text)} />
        </>
      ) : (
        // Above the middle, so that the keyboard doesn't cover the field on a phone.
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: '30%' }}>
          {controls}
          <Text style={{ color: theme.dim, textAlign: 'center', paddingHorizontal: 40 }}>Type any words. The results are made up.</Text>
        </View>
      )}
    </View>
  );
}
