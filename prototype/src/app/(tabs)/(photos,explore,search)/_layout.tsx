import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { knobs } from '@/proto/knobs';
import { useTheme } from '@/theme';

export const unstable_settings = {
  photos: { anchor: 'index' },
  explore: { anchor: 'explore' },
  search: { anchor: 'search' },
};

export default function TabStack() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const band = knobs.use((k) => k.tabbar) === 'band' && Platform.OS === 'ios';
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
      {/* iOS 26 draws the tab bar from whatever is behind it and ignores its color props, so photos show through it. */}
      {band && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 72, backgroundColor: theme.page }} />}
    </View>
  );
}
