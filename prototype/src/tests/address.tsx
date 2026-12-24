import { File, Paths } from 'expo-file-system';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Text, TextInput, View } from 'react-native';
import { asksForPhotoServer, photoServer, setPhotoServer } from '@/data/library';
import { useTheme } from '@/theme';
import { basesOf, kindOf, server } from './media';
import { Button, Buttons, Note, Section } from './parts';
import { add, describe, stamp } from './report';

const LIMIT = 10_000;
const remembered = () => new File(Paths.cache, 'phone-tests-hosts.txt');
const inLink = (url?: string | null) => decodeURIComponent(/[?&]hosts=([^&#]+)/.exec(url ?? '')?.[1] ?? '');

export function ServerAddress() {
  const theme = useTheme();
  const { hosts: inRoute } = useLocalSearchParams<{ hosts?: string }>();
  const [hosts, setHosts] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    void (async () => {
      const onPhone = Platform.OS !== 'web';
      // When the account screen opens this one, the route has no parameters, but the link that started the app may still carry the addresses.
      const list = inRoute || inLink(await Linking.getInitialURL().catch(() => null)) || (onPhone && remembered().exists ? remembered().textSync() : '');
      if (!list) return;
      setHosts(list.split(','));
      if (onPhone) remembered().writeSync(list);
      // The dev server that serves the photos runs on the same Mac as the stand-in server.
      if (asksForPhotoServer && !photoServer()) setPhotoServer(`${list.split(',')[0]}:8081`);
    })();
  }, [inRoute]);

  const check = async () => {
    const typed = address.trim();
    const base = (/^\w+:\/\//.test(typed) ? typed : `http://${typed}`).replace(/\/+$/, '');
    server.set({ base });
    const started = new Date();
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), LIMIT);
    setWaiting((n) => n + 1);
    let outcome: string;
    try {
      const answer = await fetch(`${base}/api/v1/server`, { signal: stop.signal });
      outcome = `HTTP ${answer.status}: ${(await answer.text()).slice(0, 300)}`;
    } catch (error) {
      outcome = `${stop.signal.aborted ? `No answer in ${LIMIT / 1000} seconds, so the test stopped the request. The phone` : 'The phone'} reported:\n    ${describe(error, '    ')}`;
    }
    clearTimeout(limit);
    setWaiting((n) => n - 1);
    add('Server address', `${base} (${kindOf(base)})\n  started ${stamp(started)}, took ${Date.now() - started.getTime()} ms\n  ${outcome}\n`);
  };

  return (
    <Section name="Server address">
      <Note>
        Each check asks the address for /api/v1/server and adds a row below. To test iOS’s local network prompt, check a local address on a fresh install, and
        leave the prompt open for a few seconds before you answer it.
      </Note>
      {hosts.length === 0 && <Note>No addresses were passed in. Scan the QR code that “npm run stand-in” prints, or type an address.</Note>}
      {hosts.map((host) => {
        const bases = basesOf(host);
        return (
          <View key={host} style={{ gap: 6 }}>
            <Text style={{ color: theme.text, fontSize: 14 }}>{host} ({kindOf(bases[0].base)})</Text>
            <Buttons>
              {bases.map(({ what, base }) => <Button key={base} title={what} chosen={address === base} onPress={() => setAddress(base)} />)}
            </Buttons>
          </View>
        );
      })}
      <TextInput value={address} onChangeText={setAddress} onSubmitEditing={check} placeholder="http://192.168.1.20:9010" placeholderTextColor={theme.dim}
        autoCapitalize="none" autoCorrect={false} keyboardType="url" accessibilityLabel="Server address"
        style={{ color: theme.text, fontSize: 16, borderWidth: 1, borderColor: theme.dim, borderRadius: 8, padding: 10 }} />
      <Buttons>
        <Button title="Check" onPress={check} disabled={!address.trim()} />
      </Buttons>
      {waiting > 0 && <Note>Waiting for {waiting === 1 ? 'an answer' : `${waiting} answers`}…</Note>}
    </Section>
  );
}
