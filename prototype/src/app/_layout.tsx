import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useMine } from '@/proto/mine';
import { Switcher } from '@/proto/switcher';
import { session, useInside } from '@/session/session';
import { installCrashLog } from '@/tests/crash-log';
import { useTheme } from '@/theme';
import { ViewerHost } from '@/viewer/viewer';
import { viewers } from '@/viewer/viewer-store';

installCrashLog();

export const unstable_settings = { anchor: '(tabs)' };

export default function Root() {
  const theme = useTheme();
  useMine();
  const inside = useInside();
  const toLogin = session.use((s) => s.address !== null || s.loggedOut);
  const viewing = viewers.use((v) => v.stack.length > 0 && !v.hidden);
  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = { ...base.colors, primary: theme.accent, background: theme.page, card: theme.page, text: theme.text, border: theme.raised };
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={{ ...base, colors }}>
        {/* Asset detail is an overlay, so nothing hides the screens behind it from a screen reader by itself.
            Not collapsable: otherwise the native view would be made and removed each time `aria-hidden` changes, and
            every screen would move with it. */}
        <View style={{ flex: 1 }} collapsable={false} aria-hidden={viewing}>
          <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
            <Stack.Protected guard={inside} redirectTo={toLogin ? 'login' : 'address'}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="account" options={{ presentation: 'modal', headerShown: false }} />
              <Stack.Screen name="over/all/[kind]" />
              <Stack.Screen name="over/list/[kind]/[id]" />
              <Stack.Screen name="tests/index" />
            </Stack.Protected>
            <Stack.Protected guard={!inside}>
              <Stack.Screen name="address" />
              <Stack.Screen name="plain-http" />
              <Stack.Screen name="cant-reach" />
              <Stack.Screen name="login" />
            </Stack.Protected>
            <Stack.Screen name="report" options={{ presentation: 'modal' }} />
          </Stack>
        </View>
        <ViewerHost />
        <Switcher />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
