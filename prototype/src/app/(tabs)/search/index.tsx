import SegmentedControl from '@expo/ui/community/segmented-control';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { getList, libraries } from '@/data/library';
import { PhotoGrid } from '@/grid/photo-grid';
import { useTheme } from '@/theme';

export default function Search() {
  const theme = useTheme();
  const version = libraries.use((l) => l.version);
  const [mode, setMode] = useState(0);
  const [text, setText] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: theme.page }}>
      <Stack.Screen options={{
        title: 'Search',
        headerSearchBarOptions: {
          placeholder: mode ? 'Describe a photo' : 'Name, person, place…', hideWhenScrolling: false,
          onSearchButtonPress: (e) => setText(e.nativeEvent.text.trim()), onCancelButtonPress: () => setText(''), onClose: () => setText(''),
        },
      }} />
      <SegmentedControl values={['Keywords', 'Describe']} selectedIndex={mode} appearance={theme.scheme} style={{ height: 36, margin: 12 }}
        onChange={(e) => setMode(e.nativeEvent.selectedSegmentIndex)} />
      {text
        ? <PhotoGrid key={version} list={getList('search', text)} />
        : <Text style={{ color: theme.dim, textAlign: 'center', padding: 40 }}>Type any words. The results are made up.</Text>}
    </View>
  );
}
