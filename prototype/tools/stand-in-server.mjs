// PROTOTYPE. Stands in for Altitude in the phone tests and the first-run screens: the server information route, logging in
// and out, the account, media that need a login header, and a list of every request that arrived.
// Usage: npm run stand-in, after npm run test-media and npm run ca.
// STAND_IN_PORTS=9110,9543,9544,9111 npm run stand-in starts a second copy beside the first.
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { pipeline } from 'node:stream';
import qrcode from 'qrcode';
import { hosts, inUrl } from './addresses.mjs';

// Keep in sync with src/tests/media.ts.
const KEY = 'stand-in-key';
const [plain, privateCaPort, selfSignedPort, redirecting] = (process.env.STAND_IN_PORTS ?? '9010,9443,9444,9011').split(',').map(Number);
const PORTS = { plain, privateCa: privateCaPort, selfSigned: selfSignedPort, redirecting };
const LOGIN = { name: 'anna', password: 'glide' };
const modes = {
  ok: 'an Altitude server that works',
  'not-set-up': 'an Altitude server that isn’t set up',
  old: 'an Altitude server whose API level is too low',
  other: 'something that isn’t Altitude',
  silent: 'a server that never answers',
};
let mode = 'ok';
const sessions = new Set();
const wrongPasswords = new Map();

const root = path.resolve(import.meta.dirname, '../phone-tests');
const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska' };
const seen = [];

function note(entry) {
  const { via, from, host, method, path: asked, login, range, status } = entry;
  const now = new Date();
  console.log(`${now.toTimeString().slice(0, 8)}  ${from}  ${via}  Host ${host}  ${method} ${asked}  login header: ${login}${range ? `  Range ${range}` : ''}  → ${status}`);
  if (asked === '/log') return;
  seen.push({ time: now.toISOString(), ...entry });
  if (seen.length > 300) seen.shift();
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(body));
}

async function logIn(req, res) {
  let sent = '';
  for await (const chunk of req) sent += chunk;
  let body;
  try {
    body = JSON.parse(sent);
  } catch {
    return json(res, 400, { error: 'The body must be JSON.', code: 'invalid_request' });
  }
  const { login, password } = body;
  const name = String(login).trim().toLowerCase();
  const wrong = wrongPasswords.get(name) ?? { count: 0, until: 0 };
  const wait = Math.ceil((wrong.until - Date.now()) / 1000);
  if (wait > 0) return json(res, 429, { error: 'Too many wrong passwords. Try again later.', code: 'too_many_attempts', retryAfterSeconds: wait });
  if (name !== LOGIN.name || password !== LOGIN.password) {
    wrong.count++;
    if (wrong.count >= 5) wrong.until = Date.now() + Math.min(30 * 2 ** (wrong.count - 5), 900) * 1000;
    wrongPasswords.set(name, wrong);
    return json(res, 401, { error: 'Wrong email, username or password', code: 'login_failed' });
  }
  wrongPasswords.delete(name);
  const sessionKey = randomBytes(24).toString('base64url');
  sessions.add(sessionKey);
  json(res, 200, { sessionKey });
}

function control(query, res) {
  if (modes[query.get('mode')]) mode = query.get('mode');
  const ended = query.has('end-logins');
  if (ended) sessions.clear();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(`<!doctype html>
<meta name="viewport" content="width=device-width">
<title>Stand-in server</title>
<body style="font: 17px/1.6 system-ui; margin: 24px">
<p>The stand-in answers as <b>${modes[mode]}</b>.${ended ? ' Every login has ended.' : ''}</p>
<p>Make the stand-in answer as:</p>
<ul>${Object.entries(modes).map(([id, what]) => `<li><a href="/control?mode=${id}">${what}</a></li>`).join('')}</ul>
<p><a href="/control?end-logins">End every login</a></p>`);
}

function sendFile(req, res, file, type = types[path.extname(file)]) {
  const { size } = statSync(file);
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '') ?? [];
  const start = Number(from ?? 0);
  const end = to ? Math.min(Number(to), size - 1) : size - 1;
  if (start >= size) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
  res.writeHead(from ? 206 : 200, {
    'Content-Type': type,
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    ...(from && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
  });
  if (req.method === 'HEAD') return res.end();
  // A player drops most of its Range requests halfway. pipeline then closes the file, and pipe wouldn't.
  pipeline(createReadStream(file, { start, end }), res, () => {});
}

const sessionOf = (req) => [...sessions].find((key) => req.headers.authorization === `Bearer ${key}`);

function answer(req, res) {
  const { pathname, searchParams } = new URL(req.url, 'http://stand-in');
  // Lets a browser check the web build, which runs on another origin. Altitude sends none of this.
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.writeHead(204, { 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE' }).end();
  if (pathname === '/control') return control(searchParams, res);
  if (mode === 'silent') return;
  if (pathname === '/api/v1/server') {
    if (mode === 'other') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Sign in</title><p>A login page in front of Altitude.</p>');
    return json(res, 200, { product: 'Altitude', isSetUp: mode !== 'not-set-up', apiLevel: mode === 'old' ? 0 : 1 });
  }
  if (pathname === '/api/v1/session' && req.method === 'POST') return logIn(req, res);
  if (pathname === '/api/v1/session' || pathname === '/api/v1/account') {
    const key = sessionOf(req);
    if (!key) return json(res, 401, { error: 'Log in to see this.', code: 'session_ended' });
    if (pathname === '/api/v1/account') {
      const library = { id: '5d0e9a3c-6f0b-4c1e-9a53-2f1f6f0f7a11', name: 'Family Library' };
      return json(res, 200, { id: '0b7d1c52-8a3e-4f6d-b1c9-3e5a7d9f2c40', name: 'Anna', isGuest: false, libraries: [library], openLibraryId: library.id, serverVersion: '1.0.0' });
    }
    if (req.method !== 'DELETE') return json(res, 405, { error: 'This route has no such method.', code: 'unknown_route' });
    sessions.delete(key);
    return res.writeHead(204).end();
  }
  if (pathname === '/log') return json(res, 200, seen);
  const ca = path.join(root, 'ca/ca.crt');
  if (pathname === '/ca.crt' && existsSync(ca)) return sendFile(req, res, ca, 'application/x-x509-ca-cert');
  if (!pathname.startsWith('/media/')) return json(res, 404, { error: 'There is nothing at this address.', code: 'not_found' });
  if (req.headers.authorization !== `Bearer ${KEY}`) return json(res, 401, { error: 'Log in to see this.', code: 'session_ended' });
  const file = path.join(root, 'media', path.basename(pathname));
  if (!existsSync(file)) return json(res, 404, { error: 'There is no such file. Run npm run test-media.', code: 'not_found' });
  sendFile(req, res, file);
}

const from = (socket) => socket.remoteAddress?.replace(/^::ffff:/, '') ?? 'unknown';

function redirect(req, res) {
  const host = (req.headers.host ?? 'localhost').replace(/:\d+$/, '');
  res.writeHead(307, { Location: `http://${host}:${PORTS.plain}${req.url}`, 'Access-Control-Allow-Origin': '*' }).end();
}

function listen(via, port, tls, respond = answer) {
  const handler = async (req, res) => {
    const sent = req.headers.authorization;
    const login = sent === `Bearer ${KEY}` || sessionOf(req) ? 'yes' : sent ? 'wrong key' : 'no';
    await respond(req, res);
    note({ via, from: from(req.socket), host: req.headers.host ?? null, method: req.method, path: req.url,
      login, range: req.headers.range ?? null, status: res.headersSent ? res.statusCode : 'no answer' });
  };
  const server = tls ? https.createServer(tls, handler) : http.createServer(handler);
  // A phone that turns the certificate down never sends a request, so this is the only trace that it reached the port.
  // The socket is closed by then and has forgotten the phone's address, so it is kept from the moment of connecting.
  const peers = new WeakMap();
  server.on('connection', (socket) => peers.set(socket, from(socket)));
  server.on('tlsClientError', (error, socket) =>
    note({ via, from: peers.get(socket._parent) ?? 'unknown', host: null, method: 'TLS', path: `handshake failed: ${error.code ?? error.message}`, login: 'no', range: null, status: null }));
  server.listen(port);
}

const pair = (name) => {
  const at = (ext) => path.join(root, 'ca', `${name}.${ext}`);
  return existsSync(at('pem')) && { cert: readFileSync(at('pem')), key: readFileSync(at('key')) };
};
const [privateCa, selfSigned] = [pair('server'), pair('self-signed')];
listen('http', PORTS.plain);
listen('http, redirecting', PORTS.redirecting, null, redirect);
if (privateCa) listen('https, private CA', PORTS.privateCa, privateCa);
if (selfSigned) listen('https, self-signed', PORTS.selfSigned, selfSigned);

const found = hosts();
const width = Math.max(...found.map((h) => h.kind.length));
console.log('The stand-in for Altitude can be reached at:\n');
for (const { kind, host } of found) {
  const bases = [`http://${inUrl(host)}:${PORTS.plain}`, privateCa && `https://${inUrl(host)}:${PORTS.privateCa}`, selfSigned && `https://${inUrl(host)}:${PORTS.selfSigned}`];
  console.log(bases.filter(Boolean).map((base, i) => `  ${(i ? '' : kind).padEnd(width)}  ${base}`).join('\n'));
}
console.log(`\nPort ${PORTS.plain} is plain HTTP.${privateCa ? ` Port ${PORTS.privateCa} has the certificate that the private CA signed, and port ${PORTS.selfSigned} the self-signed one.` : ' There are no HTTPS ports: run npm run ca first.'}`);
if (!existsSync(path.join(root, 'media'))) console.log('There are no test media: run npm run test-media first.');
console.log(`
For the first-run screens:
  Log in with the username "${LOGIN.name}" and the password "${LOGIN.password}".
  Port ${PORTS.redirecting} redirects every request to port ${PORTS.plain}.
  To change how the stand-in answers, or to end every login, open http://localhost:${PORTS.plain}/control on this Mac.
  On the phone, put one of the addresses above in place of localhost.`);

const lan = found[0]?.host ?? 'localhost';
mkdirSync(root, { recursive: true });
if (privateCa) console.log(`\nTo install the private CA, open http://${lan}:${PORTS.plain}/ca.crt in the phone's browser.`);
const query = `tests?hosts=${encodeURIComponent(found.map((h) => h.host).join(','))}`;
const [expoGo, ownBuild] = [`exp://${lan}:8081/--/${query}`, `glide-prototype://${query}`];
await qrcode.toFile(path.join(root, 'qr-expo-go.png'), expoGo, { width: 480, margin: 3 });
await qrcode.toFile(path.join(root, 'qr-own-build.png'), ownBuild, { width: 480, margin: 3 });
console.log(`\nTo open Phone tests with these addresses filled in, scan the code below with the phone. The dev server (npm run prototype) must be running.
  ${expoGo}
The code is also in ${path.join(root, 'qr-expo-go.png')}. For a build of Glide's own, scan qr-own-build.png beside it:
  ${ownBuild}\n`);
console.log(await qrcode.toString(expoGo, { type: 'terminal', small: true }));
console.log('Every request is listed below.\n');
