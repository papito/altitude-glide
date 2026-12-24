import { Image } from 'expo-image';
import { useMemo, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { grid, login, server } from './media';
import { Button, Buttons, Note, Section } from './parts';
import { add, stamp } from './report';

export function LoginHeaderOnImages() {
  const theme = useTheme();
  const base = server.use((s) => s.base);
  const [header, setHeader] = useState(true);
  const [run, setRun] = useState<{ n: number; base: string; header: boolean }>();
  const [settled, setSettled] = useState(0);
  const outcomes = useRef<Record<string, string>>({});
  // Each run asks for the images under new addresses, so that no cache can answer in the server's place.
  const tiles = useMemo(
    () => run && grid.map((file) => ({ file, source: { uri: `${run.base}/media/${file}?run=${run.n}`, headers: run.header ? login : undefined } })),
    [run],
  );

  const load = () => {
    outcomes.current = {};
    setSettled(0);
    setRun({ n: (run?.n ?? 0) + 1, base, header });
  };
  const settle = (file: string, outcome: string) => {
    if (file in outcomes.current) return;
    outcomes.current[file] = outcome;
    const all = Object.values(outcomes.current);
    setSettled(all.length);
    if (!run || all.length < grid.length) return;
    const counts = new Map<string, number>();
    for (const one of all) counts.set(one, (counts.get(one) ?? 0) + 1);
    add('Login header on images', `${stamp()} ${run.header ? 'with' : 'without'} the login header, from ${run.base}\n${
      [...counts].map(([what, count]) => `  ${count} of ${grid.length}: ${what}`).join('\n')}\n`);
  };

  return (
    <Section name="Login header on images">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: theme.text, fontSize: 16 }}>Send the login header</Text>
        <Switch value={header} onValueChange={setHeader} accessibilityLabel="Send the login header" />
      </View>
      <Buttons>
        <Button title="Load the grid" onPress={load} disabled={!base} />
      </Buttons>
      {!base && <Note>Check a Server address first.</Note>}
      {tiles && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
            {tiles.map(({ file, source }) => (
              <Image key={source.uri} source={source} cachePolicy="none" accessibilityLabel={file}
                style={{ flexBasis: '24%', flexGrow: 1, aspectRatio: 1, backgroundColor: theme.raised }}
                onLoad={({ cacheType }) => settle(file, `loaded (cache: ${cacheType})`)} onError={({ error }) => settle(file, `failed: ${error.replace(source.uri, '(its address)')}`)} />
            ))}
          </View>
          {settled < grid.length && <Note>Waiting for {grid.length - settled} of {grid.length}…</Note>}
        </>
      )}
    </Section>
  );
}
