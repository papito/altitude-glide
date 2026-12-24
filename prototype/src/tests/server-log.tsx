import { server } from './media';
import { Button, Buttons, Note, Section } from './parts';
import { describe, replace, stamp } from './report';

type Seen = { time: string; via: string; from: string; host: string | null; method: string; path: string; login: string; range: string | null; status: number | null };

export function WhatTheServerSaw() {
  const base = server.use((s) => s.base);
  const refresh = async () => {
    try {
      const seen: Seen[] = await (await fetch(`${base}/log`)).json();
      replace('What the server saw', [
        `${stamp()} from ${base}: ${seen.length} requests, newest first`,
        ...seen.reverse().map((s) =>
          `${stamp(new Date(s.time))} ${s.method} ${s.path} → ${s.status ?? 'no answer'}\n  login header: ${s.login}, Range: ${s.range ?? 'none'}\n  ${s.via}, Host ${s.host}, from ${s.from}`),
      ]);
    } catch (error) {
      replace('What the server saw', [`${stamp()} from ${base}: the list didn't load.\n  ${describe(error)}`]);
    }
  };
  return (
    <Section name="What the server saw">
      <Note>The requests that reached the stand-in server. Use the list to confirm that image, video and Range requests carried the login header.</Note>
      <Buttons>
        <Button title="Refresh" onPress={refresh} disabled={!base} />
      </Buttons>
    </Section>
  );
}
