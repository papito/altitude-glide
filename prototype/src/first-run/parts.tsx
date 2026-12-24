import { router, Stack } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, type TextInputInstance, type TextInputProps, useWindowDimensions, View } from 'react-native';
import { Brand } from '@/brand';
import { useTheme } from '@/theme';

/** The brand as on the tabs, or the screen's own title inside the account sheet. */
export function Header({ title, changing }: { title: string; changing: boolean }) {
  return <Stack.Screen options={{ title, headerShadowVisible: false, ...(!changing && { headerTitleAlign: 'left', headerTitle: () => <Brand /> }) }} />;
}

export function Heading({ children }: { children: string }) {
  const theme = useTheme();
  return <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 22, fontWeight: '700' }}>{children}</Text>;
}

export function Para({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <Text style={{ color: theme.text, fontSize: 16, lineHeight: 22 }}>{children}</Text>;
}

/** A column in the middle of the screen, at most 560 points wide as the search field is, so that it doesn't span a tablet. */
export function Form({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  return (
    // Above the middle, so that the keyboard doesn't cover the fields, and clear of the prototype's switcher bar.
    <ScrollView style={{ backgroundColor: theme.page }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: Math.max(170, width * 0.3) }}>
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  );
}

export function Field({ label, ref, ...input }: TextInputProps & { label: string; ref?: Ref<TextInputInstance> }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.dim, fontSize: 14 }}>{label}</Text>
      <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={theme.dim} autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing" {...input}
        style={{ minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, fontSize: 17, color: theme.text, backgroundColor: theme.raised }} />
    </View>
  );
}

export function Action({ title, onPress, plain, busy, disabled }: { title: string; onPress: () => void; plain?: boolean; busy?: boolean; disabled?: boolean }) {
  const theme = useTheme();
  const color = plain ? theme.text : theme.onAccent;
  return (
    <Pressable onPress={onPress} disabled={disabled || busy} accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }}
      style={({ pressed }) => ({
        minHeight: 44, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: plain ? theme.raised : theme.accent, opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}>
      {busy && <ActivityIndicator color={color} />}
      <Text style={{ color, fontSize: 17, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}

export function TextLink({ title, onPress }: { title: string; onPress: () => void }) {
  const theme = useTheme();
  return <Text onPress={onPress} accessibilityRole="link" style={{ color: theme.accent, fontSize: 16, paddingVertical: 8 }}>{title}</Text>;
}

/** What went wrong, read out by a screen reader as it appears. */
export function Problem({ title, children }: { title: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ gap: 4 }}>
      <Text style={{ color: theme.error, fontSize: 16, fontWeight: '600' }}>{title}</Text>
      {children !== undefined && <Text style={{ color: theme.text, fontSize: 15 }}>{children}</Text>}
    </View>
  );
}

export function ReportLink() {
  return (
    <View style={{ alignItems: 'center' }}>
      <TextLink title="Report a problem" onPress={() => router.push('/report')} />
    </View>
  );
}
