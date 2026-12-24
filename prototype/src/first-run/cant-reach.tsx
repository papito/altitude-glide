import { type ReactNode, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { parse, session } from '@/session/session';
import { kindOf } from '@/tests/media';
import { useTheme } from '@/theme';
import { Form, Header, Heading, Para, ReportLink, TextLink } from './parts';

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
const neverLocal = ['the phone itself', 'public address', 'Tailscale address', 'Tailscale IPv6 address', 'Tailscale name'];

/** PROTOTYPE. The causes that fit the address which got no answer, and what the device itself said. */
export function CantReach({ changing = false }: { changing?: boolean }) {
  const theme = useTheme();
  const { typed, tried } = session.use((s) => s.unreachable);
  const [details, setDetails] = useState(false);
  const host = parse(typed)?.host ?? '';
  const cause = (text: string, more?: ReactNode) => (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Para>•</Para>
      <View style={{ flex: 1 }}>
        <Para>{text}</Para>
        {more}
      </View>
    </View>
  );
  return (
    <Form>
      <Header title="Server address" changing={changing} />
      <Heading>Can’t reach this server</Heading>
      <Text selectable style={{ color: theme.dim, fontSize: 16 }}>{typed}</Text>
      <Para>What to check:</Para>
      {cause('The server is running, the address is right, and this device is on the same network or VPN as the server.')}
      {!neverLocal.includes(kindOf(`http://${host}`)) && cause(
        'Glide is allowed to use the local network.',
        Platform.OS !== 'web' && <TextLink title="Open Settings" onPress={() => void Linking.openSettings()} />,
      )}
      {/^https:/i.test(typed) && cause(
        'This device trusts the server’s certificate. A self-signed certificate doesn’t work. Use one from a public certificate authority, or install the root certificate of your own certificate authority on this device.',
      )}
      {host === 'localhost' && cause('“localhost” means this device itself. Use the address of the computer that runs Altitude.')}
      {tried.length > 0 && <TextLink title={details ? 'Hide details' : 'Details'} onPress={() => setDetails(!details)} />}
      {details && <Text selectable style={{ color: theme.text, fontSize: 12, fontFamily: mono }}>{tried.map(({ address, text }) => `${address}\n  ${text}`).join('\n\n')}</Text>}
      <ReportLink />
    </Form>
  );
}
