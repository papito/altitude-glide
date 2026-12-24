import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useMine } from '@/proto/mine';
import { Switcher } from '@/proto/switcher';
import { useTheme } from '@/theme';
import { ViewerHost } from '@/viewer/viewer';

export default function Root() {
  const theme = useTheme();
  useMine();
  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = { ...base.colors, primary: theme.accent, background: theme.page, card: theme.page, text: theme.text, border: theme.raised };
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={{ ...base, colors }}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="account" options={{ title: 'Account', presentation: 'modal' }} />
        </Stack>
        <ViewerHost />
        <Switcher />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
