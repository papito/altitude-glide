import { Link } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme';

const chevron = 'M22 62 L50 34 L78 62';
/** Three ways to make an app icon of Altitude's brand: the nav's chevron and its gradient, or the website's triangle. */
const icons = [
  { name: 'Gradient on dark', back: '#1c1d20', line: 'url(#g)' }, { name: 'White on gradient', back: 'url(#g)', line: '#fff' }, { name: 'Website’s triangle', back: '#1f2328', line: null },
];

export default function Account() {
  const theme = useTheme();
  const row = (label: string, value: string) => (
    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13 }}>
      <Text style={{ color: theme.text, fontSize: 16 }}>{label}</Text>
      <Text style={{ color: theme.dim, fontSize: 16 }}>{value}</Text>
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ padding: 18, gap: 4 }}>
      {row('Account', 'sample')}
      {row('Server address', 'http://nas:8080')}
      {row('Connection', 'Not encrypted')}
      {row('Cached photos', '212 MB')}
      {/* The link replaces this screen: iOS would open the new screen underneath a modal that stays open. */}
      <Link href="/tests" replace style={{ color: theme.accent, fontSize: 16, paddingVertical: 13 }}>Phone tests (prototype)</Link>
      <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700', marginTop: 24 }}>App icon ideas</Text>
      <View style={{ flexDirection: 'row', gap: 20, marginTop: 10 }}>
        {icons.map(({ name, back, line }) => (
          <View key={name} style={{ width: 84, alignItems: 'center', gap: 6 }}>
            <Svg width={64} height={64} viewBox="0 0 100 100">
              <Defs><LinearGradient id="g" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#005bff" /><Stop offset="1" stopColor="#3bcfce" /></LinearGradient></Defs>
              <Rect width={100} height={100} rx={23} fill={back} />
              {line ? <Path d={chevron} stroke={line} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : <Path d="M50 25 L81 75 H19 Z" fill="#fff" />}
            </Svg>
            <Text style={{ color: theme.dim, fontSize: 11, textAlign: 'center' }}>{name}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
