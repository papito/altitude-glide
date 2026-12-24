import * as ExpoLinking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import { libraries, loadMine } from '@/data/library';
import { createStore } from '@/store';

const KEY = 'my-library-code';
export const mineStatus = createStore({ text: '' });

export async function openMine(code: string) {
  code = code.trim().toUpperCase();
  mineStatus.set({ text: 'Loading…' });
  const problem = await loadMine(code);
  const { mine } = libraries.get();
  mineStatus.set({ text: problem ?? `Showing ${mine!.name}, ${mine!.total.toLocaleString('en-US')} photos and videos` });
  console.log(`[my Library] ${mineStatus.get().text}`);
  if (!problem && Platform.OS !== 'web') await SecureStore.setItemAsync(KEY, code);
  return !problem;
}

const codeIn = (url?: string | null) => /[?&]code=(\w+)/.exec(url ?? '')?.[1];

/** The QR code carries the code, and the phone remembers it for the next start. */
export function useMine() {
  useEffect(() => {
    const heard = Linking.addEventListener('url', ({ url }) => {
      const code = codeIn(url);
      console.log(`[my Library] link while open: ${code ? 'has a code' : 'no code'}`);
      if (code) void openMine(code);
    });
    void (async () => {
      const found = {
        'React Native': codeIn(await Linking.getInitialURL().catch(() => null)),
        'expo-linking': codeIn(ExpoLinking.getLinkingURL()),
        saved: Platform.OS === 'web' ? undefined : ((await SecureStore.getItemAsync(KEY).catch(() => null)) ?? undefined),
      };
      console.log(`[my Library] code from: ${Object.entries(found).map(([from, code]) => `${from} ${code ? 'yes' : 'no'}`).join(', ')}`);
      const codes = new Set(Object.values(found).filter((c) => c !== undefined));
      for (const code of codes) if (await openMine(code)) return;
      if (!codes.size) mineStatus.set({ text: 'No code yet. Scan the QR code, or type the code here.' });
    })();
    return () => heard.remove();
  }, []);
}
