import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text } from 'react-native';
import { type Check, check, moveTo, session } from '@/session/session';
import { useTheme } from '@/theme';
import { Action, Field, Form, Header, Problem, ReportLink } from './parts';

/** Where an address leads once it has passed its checks and its warning. */
export async function proceed(address: string, changing: boolean, go: typeof router.push) {
  if (!changing) {
    session.set({ address });
    return go('/login');
  }
  if (await moveTo(address)) return router.dismissTo('/account');
  go({ pathname: '/account/login', params: { address } });
}

/** PROTOTYPE. `changing` is the same screen inside the account sheet, where the login is kept if the new address accepts it. */
export function AddressScreen({ changing = false }: { changing?: boolean }) {
  const theme = useTheme();
  const [typed, setTyped] = useState(session.get().address ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Check | null>(null);

  const connect = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const found = await check(typed);
      if (found.kind === 'unreachable') return router.push(changing ? '/account/cant-reach' : '/cant-reach');
      if (found.kind !== 'ok') return setProblem(found);
      if (found.address.startsWith('http://') && !session.get().warned.includes(found.address)) {
        return router.push({ pathname: changing ? '/account/plain-http' : '/plain-http', params: { address: found.address } });
      }
      await proceed(found.address, changing, router.push);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Form>
      <Header title="Server address" changing={changing} />
      <Field label="Server address" value={typed} onChangeText={setTyped} onSubmitEditing={connect} editable={!busy} placeholder="photos.example.com"
        inputMode="url" returnKeyType="go" />
      <Text style={{ color: theme.dim, fontSize: 14 }}>
        Your device may ask to let Glide find devices on your local network. Glide needs this to reach a server at home.
      </Text>
      <Action title={busy ? 'Connecting…' : 'Connect'} onPress={connect} busy={busy} disabled={!typed.trim()} />
      {problem?.kind === 'unreadable' && <Problem title="Glide can’t read this address">Type a name or an address, such as nas, 192.168.1.20:8080 or https://photos.example.com.</Problem>}
      {problem?.kind === 'not-altitude' && (
        <Problem title="This isn’t an Altitude server, or its version is too old for Glide">Glide can’t get past a login page in front of Altitude.</Problem>
      )}
      {problem?.kind === 'too-old' && <Problem title="This Altitude server is too old for Glide">Update Altitude, then connect again.</Problem>}
      {problem?.kind === 'not-set-up' && (
        <>
          <Problem title="This server isn’t set up yet">Whoever opens its address first becomes the Admin, so finish Setup now.</Problem>
          <Action title="Open in browser" plain onPress={() => void Linking.openURL(problem.address)} />
          <Action title="Try again" plain onPress={connect} />
        </>
      )}
      <ReportLink />
    </Form>
  );
}
