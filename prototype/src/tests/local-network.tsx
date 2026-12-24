import * as Device from 'expo-device';
import { useEffect } from 'react';
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import { Button, Buttons, Note, Section } from './parts';
import { add, replace, stamp } from './report';

const PERMISSION = 'android.permission.ACCESS_LOCAL_NETWORK';
// Android has this permission from Android 17, which is API level 37.
const applies = Platform.OS === 'android' && (Device.platformApiLevel ?? 0) >= 37;
const answers = { granted: 'allowed', denied: 'refused', never_ask_again: 'refused, and Android won’t show the prompt again' };

const record = (line: string) => add('Local network permission', `${stamp()} ${line}`);
const read = async () => record(`State: ${(await PermissionsAndroid.check(PERMISSION)) ? 'allowed' : 'not allowed'}`);

async function ask() {
  const started = Date.now();
  const answer = await PermissionsAndroid.request(PERMISSION);
  record(`Asked, and answered after ${Date.now() - started} ms: ${answers[answer]}`);
  await read();
}

export function LocalNetworkPermission() {
  useEffect(() => {
    if (applies) void read();
    else replace('Local network permission', [Platform.OS === 'ios' ? 'iOS asks by itself, at the first request to a local address.' : 'This system has no local network permission to ask for. Android has one from Android 17, which is API level 37.']);
  }, []);
  return (
    <Section name="Local network permission">
      <Note>
        Glide will ask when the user taps Connect, whatever the address, and will try the address even after a refusal. “Ask” shows the same prompt. Refuse it,
        then check a local address in “Server address” below: its row shows what the phone reports. An answer within a few milliseconds means that no prompt
        appeared.
      </Note>
      <Buttons>
        <Button title="Ask" onPress={() => void ask()} disabled={!applies} />
        <Button title="Read the state again" onPress={() => void read()} disabled={!applies} />
        <Button title="Open the app’s settings" onPress={() => void Linking.openSettings()} disabled={Platform.OS === 'web'} />
      </Buttons>
    </Section>
  );
}
