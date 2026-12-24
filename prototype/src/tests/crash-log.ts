import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

// In the cache folder, as the Log will be, so that it is in no backup of the phone.
const file = () => new File(Paths.cache, 'errors-that-nothing-caught.txt');

export const crashLog = { installed: false, tracksRejections: false, started: new Date().toISOString() };

function write(what: string, error: unknown) {
  const { name = 'Error', message = String(error), stack = '(no stack)' } = (error ?? {}) as Partial<Error>;
  // Synchronous, because the app may close as soon as the handler returns.
  file().writeSync(`${new Date().toISOString()} ${what}\n${name}: ${message}\n${stack}\n\n`, { append: true });
}

/** Writes each error that nothing catches to a file before the app closes. */
export function installCrashLog() {
  if (crashLog.installed || Platform.OS === 'web') return;
  crashLog.installed = true;
  const next = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    try {
      write(isFatal ? 'Fatal error' : 'Error', error);
    } finally {
      next(error, isFatal);
    }
  });
  // React Native tracks promise rejections only in development, and reports them without calling the global handler.
  const hermes = (globalThis as { HermesInternal?: { enablePromiseRejectionTracker?: (options: object) => void } }).HermesInternal;
  hermes?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id: number, reason: unknown) => {
      write('Promise rejection', reason);
      if (__DEV__) console.warn('A promise rejection that nothing catches:', reason);
    },
    onHandled: () => {},
  });
  crashLog.tracksRejections = Boolean(hermes?.enablePromiseRejectionTracker);
}

export function readCrashLog() {
  const log = file();
  return log.exists ? log.textSync() : '';
}

export function clearCrashLog() {
  const log = file();
  if (log.exists) log.delete();
}
