import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { knobs } from '@/proto/knobs';
import { createStore } from '@/store';
import { describe } from '@/tests/report';

const LIMIT = 10_000;
const OLDEST_API_LEVEL = 1;

export type Account = { name: string; isGuest: boolean; serverVersion: string };
type Tried = { address: string; text: string };
export type Check = { kind: 'ok' | 'not-set-up' | 'too-old'; address: string } | { kind: 'not-altitude' | 'unreadable' | 'unreachable' };

/** PROTOTYPE. All of it is kept in memory only, so a reload starts over. */
export const session = createStore({
  address: null as string | null,
  key: null as string | null,
  login: '',
  account: null as Account | null,
  /** The plain HTTP addresses whose warning was accepted. */
  warned: [] as string[],
  loggedOut: false,
  /** A logout that never reached the server. */
  stillListed: false,
  unreachable: { typed: '', tried: [] as Tried[] },
});

/** Whether the tabs show, and not the address and login screens. */
export function useInside() {
  const loggedIn = session.use((s) => s.key !== null);
  return knobs.use((k) => k.firstRun) === 'skip' || loggedIn;
}

/** Every call to the server. The log says what was asked and how it went, never the host or what was sent. */
async function request(base: string, route: string, { method = 'GET', key, body }: { method?: string; key?: string | null; body?: object } = {}) {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), LIMIT);
  const started = Date.now();
  try {
    const answer = await fetch(base + route, {
      method,
      signal: stop.signal,
      headers: { ...(key && { Authorization: `Bearer ${key}` }), ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const sent = await answer.json().catch(() => null);
    console.debug(`[session] ${method} ${route}: ${answer.status}, ${Date.now() - started} ms`);
    return { ok: answer.ok, code: answer.ok ? null : ((sent?.code as string | undefined) ?? 'server_error'), body: sent, url: answer.url, text: '' };
  } catch (error) {
    console.debug(`[session] ${method} ${route}: no answer, ${Date.now() - started} ms`);
    return { ok: false, code: 'no_answer', body: null, url: '', text: stop.signal.aborted ? `No answer in ${LIMIT / 1000} seconds.` : describe(error) };
  } finally {
    clearTimeout(limit);
  }
}

/** The host of a typed address, and what Glide tries for it, most preferred first. */
export function parse(typed: string) {
  const [, scheme, host, port] = /^(?:(https?):\/\/)?(\[[^\]\s]+\]|[^\s:/?#@[\]]+)(?::(\d+))?(?:[/?#].*)?$/i.exec(typed.trim()) ?? [];
  if (!host) return null;
  const at = port ? `${host}:${port}` : host;
  const tries = scheme ? [`${scheme.toLowerCase()}://${at}`] : port ? [`https://${at}`, `http://${at}`] : [`https://${host}`, `http://${host}:8080`, `http://${host}`];
  return { host: host.toLowerCase(), tries };
}

export async function check(typed: string): Promise<Check> {
  const found = parse(typed);
  if (!found) return { kind: 'unreadable' };
  const unreachable = (tried: Tried[]): Check => {
    session.set({ unreachable: { typed: typed.trim(), tried } });
    return { kind: 'unreachable' };
  };
  if (found.host === 'localhost') return unreachable([]);
  const answers = found.tries.map((base) => request(base, '/api/v1/server'));
  const tried: Tried[] = [];
  let other = false;
  for (const [i, answering] of answers.entries()) {
    const answer = await answering;
    if (answer.code === 'no_answer') tried.push({ address: found.tries[i], text: answer.text });
    else if (!answer.ok || answer.body?.product !== 'Altitude') other = true;
    else {
      // The address after any redirect: iOS drops the login header when it follows one.
      const address = /^https?:\/\/[^/?#]+/i.exec(answer.url)?.[0] ?? found.tries[i];
      const kind = answer.body.apiLevel < OLDEST_API_LEVEL ? 'too-old' : answer.body.isSetUp ? 'ok' : 'not-set-up';
      console.info(`[session] address checked: ${kind}`);
      return { kind, address };
    }
  }
  console.info(`[session] address checked: ${other ? 'not Altitude' : 'no answer'}`);
  return other ? { kind: 'not-altitude' } : unreachable(tried);
}

export async function logIn(address: string, login: string, password: string) {
  const answer = await request(address, '/api/v1/session', {
    method: 'POST',
    body: { login, password, deviceModel: Device.modelName, appVersion: Constants.expoConfig?.version ?? null },
  });
  if (!answer.ok) return answer;
  const key: string = answer.body.sessionKey;
  const account = await request(address, '/api/v1/account', { key });
  console.info('[session] logged in');
  session.set({ address, key, login, account: account.ok ? account.body : null, stillListed: false });
  return answer;
}

/** Moves to a new address if the login that Glide holds is accepted there. */
export async function moveTo(address: string) {
  const answer = await request(address, '/api/v1/account', { key: session.get().key });
  if (!answer.ok) return false;
  console.info('[session] address changed, login kept');
  session.set({ address, account: answer.body });
  return true;
}

function leave() {
  session.set({ key: null, account: null, loggedOut: true, stillListed: false });
  knobs.set({ firstRun: 'show' });
}

export function logOut() {
  const { address, key } = session.get();
  console.info('[session] logged out');
  leave();
  if (!address || !key) return;
  void request(address, '/api/v1/session', { method: 'DELETE', key }).then((answer) => session.set({ stillListed: answer.code === 'no_answer' }));
}

/** Resolves with whether the server answered. A login that the server ended leads to the login screen. */
export async function refreshAccount() {
  const { address, key } = session.get();
  if (!address || !key) return true;
  const answer = await request(address, '/api/v1/account', { key });
  if (answer.ok) session.set({ account: answer.body });
  if (answer.code === 'session_ended') {
    console.info('[session] the server ended the login');
    leave();
  }
  return answer.code !== 'no_answer';
}
