import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { login, server, videos } from './media';
import { Button, Buttons, Note, Section } from './parts';
import { add, describe, stamp } from './report';

const said = (what: string, payload?: unknown) => add('Video', `${stamp()} ${what}${payload === undefined ? '' : ` ${JSON.stringify(payload)}`}`);

// Assigning the time is the exact way to seek. seekBy may land elsewhere.
function seekTo(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

export function Video() {
  const base = server.use((s) => s.base);
  const [playing, setPlaying] = useState<{ n: number; base: string; video: (typeof videos)[number] }>();
  return (
    <Section name="Video">
      <Note>Each button loads one video in a new player. Everything that the player reports is listed below, word for word.</Note>
      <Buttons>
        {videos.map((video) => (
          <Button key={video.what} title={video.what} disabled={!base} chosen={playing?.video === video}
            onPress={() => setPlaying({ n: (playing?.n ?? 0) + 1, base, video })} />
        ))}
      </Buttons>
      {!base && <Note>Check a Server address first.</Note>}
      {playing && <Player key={playing.n} uri={`${playing.base}/media/${playing.video.file}`} {...playing.video} />}
    </Section>
  );
}

function Player({ uri, what, header }: { uri: string; what: string; header: boolean }) {
  const player = useVideoPlayer(null, (created) => {
    created.timeUpdateEventInterval = 0.25;
  });
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { currentTime } = useEvent(player, 'timeUpdate', { currentTime: 0, currentLiveTimestamp: null, currentOffsetFromLive: null, bufferedPosition: 0 });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  useEventListener(player, 'statusChange', (payload) => said('statusChange', payload));
  useEventListener(player, 'sourceLoad', ({ duration, availableVideoTracks, availableAudioTracks }) => said('sourceLoad', { duration, availableVideoTracks, availableAudioTracks }));
  useEventListener(player, 'videoTrackChange', (payload) => said('videoTrackChange', payload));
  useEventListener(player, 'playingChange', (payload) => said('playingChange', payload));
  useEventListener(player, 'playToEnd', () => said('playToEnd'));

  // The source is given only now, after the listeners above are in place, so that the first events aren't missed.
  useEffect(() => {
    let gone = false;
    add('Video', `\n${what}: ${uri}`);
    player.replaceAsync({ uri, headers: header ? login : undefined }).then(() => gone || player.play()).catch((error) => gone || said(`replaceAsync failed:\n  ${describe(error)}`));
    return () => {
      gone = true;
      clearTimeout(later.current);
    };
  }, [player, uri, what, header]);

  const seek = (name: string, at: (duration: number) => number) => {
    if (!(player.duration > 0)) return said(`seek to ${name}: the player gives no duration yet`);
    const to = at(player.duration);
    said(`seek to ${name}: asked for ${to.toFixed(2)} s`);
    seekTo(player, to);
    clearTimeout(later.current);
    later.current = setTimeout(() => said(`one second later: currentTime ${player.currentTime.toFixed(2)} s, status ${player.status}`), 1000);
  };

  return (
    <>
      <VideoView player={player} nativeControls contentFit="contain" style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }}
        onFirstFrameRender={() => said('onFirstFrameRender')} />
      <Note>Player status: {status}. Player time: {currentTime.toFixed(2)} s. Compare it with the time in the picture.</Note>
      <Buttons>
        <Button title="Seek to the start" onPress={() => seek('the start', () => 0)} />
        <Button title="Seek to the middle" onPress={() => seek('the middle', (duration) => duration / 2)} />
        <Button title="Seek near the end" onPress={() => seek('near the end', (duration) => duration - 1.5)} />
      </Buttons>
    </>
  );
}
