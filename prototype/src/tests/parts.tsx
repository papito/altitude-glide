import type { ReactNode } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { type SectionName, useLines } from './report';

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function Section({ name, children }: { name: SectionName; children?: ReactNode }) {
  const theme = useTheme();
  const lines = useLines(name);
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 20, fontWeight: '700' }}>{name}</Text>
      {children}
      {lines.length > 0 && <Text selectable style={{ color: theme.text, fontSize: 12, fontFamily: mono }}>{lines.join('\n')}</Text>}
    </View>
  );
}

export function Note({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <Text style={{ color: theme.dim, fontSize: 14 }}>{children}</Text>;
}

export function Buttons({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Button({ title, onPress, disabled, chosen }: { title: string; onPress: () => void; disabled?: boolean; chosen?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled, selected: chosen }}
      style={({ pressed }) => ({ backgroundColor: chosen ? theme.accent : theme.raised, opacity: disabled ? 0.4 : pressed ? 0.6 : 1, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8 })}>
      <Text style={{ color: chosen ? theme.onAccent : theme.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}
