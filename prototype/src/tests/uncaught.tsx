import { useEffect } from 'react';
import { Platform } from 'react-native';
import { clearCrashLog, crashLog, readCrashLog } from './crash-log';
import { Button, Buttons, Note, Section } from './parts';
import { replace } from './report';

const onPhone = Platform.OS !== 'web';

function read() {
  replace('Errors that nothing catches', [
    `installCrashLog() was called: ${crashLog.installed ? 'yes' : 'no'}`,
    `Promise rejections are tracked: ${crashLog.tracksRejections ? 'yes' : 'no'}`,
    `This start of the app: ${crashLog.started}`,
    `The file holds:\n${(onPhone && readCrashLog()) || '(nothing)'}`,
  ]);
}

export function UncaughtErrors() {
  useEffect(read, []);
  // A rejection is reported as uncaught only after a delay, which can be two seconds.
  const thenRead = (act: () => void) => () => {
    setTimeout(read, 3000);
    act();
  };
  return (
    <Section name="Errors that nothing catches">
      <Note>
        Each button causes an error that should be written to a file before the app closes. Start the app again and come back here: the file’s content is below.
        An entry with a time before “This start of the app” was written before the app closed. Where the app stays open, as in Expo Go, the content appears here
        after three seconds.
      </Note>
      <Buttons>
        <Button title="Throw an error that nothing catches" onPress={thenRead(() => {
          throw new Error('Phone tests: thrown in a press handler');
        })} />
        <Button title="Throw one from a timer" onPress={thenRead(() => setTimeout(() => {
          throw new Error('Phone tests: thrown in a timer');
        }, 0))} />
        <Button title="Reject a promise that nothing catches" onPress={thenRead(() => void Promise.reject(new Error('Phone tests: a rejected promise')))} />
      </Buttons>
      <Buttons>
        <Button title="Read the file again" onPress={read} />
        <Button title="Clear" disabled={!onPhone} onPress={() => {
          clearCrashLog();
          read();
        }} />
      </Buttons>
    </Section>
  );
}
