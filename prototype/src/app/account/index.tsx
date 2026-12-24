import Constants from 'expo-constants';
import { Link, router, Stack } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { logOut, refreshAccount, session } from '@/session/session';
import { useTheme } from '@/theme';

const chevron = 'M22 62 L50 34 L78 62';
/** Three ways to make an app icon of Altitude's brand: the nav's chevron and its gradient, or the website's triangle. */
const icons = [
  { name: 'Gradient on dark', back: '#1c1d20', line: 'url(#g)' }, { name: 'White on gradient', back: 'url(#g)', line: '#fff' }, { name: 'Website’s triangle', back: '#1f2328', line: null },
];

export default function Account() {
  const theme = useTheme();
  const { address, key, account } = session.use((s) => s);
  const [away, setAway] = useState(false);
  const [triaged, setTriaged] = useState(true);
  const [cached, setCached] = useState(212);

  useEffect(() => {
    void refreshAccount().then((answered) => setAway(!answered));
  }, [address, key]);

  const clear = () => {
    if (!away) return setCached(0);
    const title = 'The server can’t be reached';
    const warning = 'If you clear the cached photos now, nothing will show until the server is back.';
    // React Native's web version has no alert of its own.
    if (Platform.OS === 'web') return void (window.confirm(`${title}\n\n${warning}`) && setCached(0));
    Alert.alert(title, warning, [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => setCached(0) }]);
  };

  const dim = { color: theme.dim, fontSize: 16, flexShrink: 1, textAlign: 'right' } as const;
  const layout = { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, minHeight: 46, paddingVertical: 8 } as const;
  const row = (label: string, value: ReactNode, onPress?: () => void, color: string = onPress ? theme.accent : theme.text) => {
    const cells = (
      <>
        <Text style={{ color, fontSize: 16 }}>{label}</Text>
        {typeof value === 'string' ? <Text style={dim}>{value}</Text> : value}
      </>
    );
    // A row that does nothing is no button: inside one, a screen reader couldn't reach the switch.
    if (!onPress) return <View key={label} style={layout}>{cells}</View>;
    return <Pressable key={label} onPress={onPress} accessibilityRole="button" style={({ pressed }) => [layout, pressed && { opacity: 0.6 }]}>{cells}</Pressable>;
  };
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ padding: 18, gap: 4 }}>
      <Stack.Screen options={{
        title: 'Account',
        headerRight: () => <Text onPress={() => router.dismiss()} accessibilityRole="button" style={{ color: theme.accent, fontSize: 17, fontWeight: '600', paddingHorizontal: 8 }}>Done</Text>,
      }} />
      {!key && <Text style={{ color: theme.dim, fontSize: 14 }}>“First run” is set to “Skip”, so Glide has no login. To log in, set it to “Show” in the gear.</Text>}
      {row('Account', account?.name ?? 'None')}
      {row('Server address', (
        <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
          <Text selectable style={dim}>{address ?? 'None'}</Text>
          {address?.startsWith('http://') && <Text style={{ color: theme.warning, fontSize: 14 }}>Not encrypted</Text>}
        </View>
      ))}
      {row('Change the server address', null, () => router.push('/account/address'))}
      {!account?.isGuest && row('Show triaged items', <Switch value={triaged} onValueChange={setTriaged} trackColor={{ true: theme.accent }} accessibilityLabel="Show triaged items" />)}
      {row('Clear cached photos', `${cached} MB`, clear)}
      {row('Glide version', Constants.expoConfig?.version ?? 'Unknown')}
      {row('Altitude version', account?.serverVersion ?? 'Unknown')}
      {row('Report a problem', null, () => router.push('/report'))}
      {row('Log out', null, logOut, theme.error)}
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
