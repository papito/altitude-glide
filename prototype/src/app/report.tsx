import { Stack } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { useTheme } from '@/theme';

/** PROTOTYPE. Only a placeholder for where "Report a problem" leads. */
export default function Report() {
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ padding: 18, gap: 12 }}>
      <Stack.Screen options={{ title: 'Report a problem' }} />
      <Text style={{ color: theme.text, fontSize: 16, lineHeight: 22 }}>
        This screen isn’t part of the prototype. In Glide it will show the Log, with “Share log”, “Report on GitHub” and “Clear log”.
      </Text>
    </ScrollView>
  );
}
