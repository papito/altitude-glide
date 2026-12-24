import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { session } from '@/session/session';
import { proceed } from './address-screen';
import { Action, Form, Header, Heading, Para } from './parts';

/** PROTOTYPE. The warning that an address gets once, before the password is typed. */
export function PlainHttp({ changing = false }: { changing?: boolean }) {
  const { address } = useLocalSearchParams<{ address: string }>();
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    session.set({ warned: [...session.get().warned, address] });
    setBusy(true);
    await proceed(address, changing, router.replace);
    setBusy(false);
  };
  return (
    <Form>
      <Header title="Server address" changing={changing} />
      <Heading>This connection isn’t encrypted</Heading>
      <Para>{address} uses plain HTTP.</Para>
      <Para>Others on the same network can read your password and your photos, unless a VPN protects the connection.</Para>
      <Para>On another network, a different device may have the same address. Glide would then send your login to that device.</Para>
      <Action title="Continue" onPress={accept} busy={busy} />
      <Action title="Go back" plain onPress={() => router.back()} disabled={busy} />
    </Form>
  );
}
