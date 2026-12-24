// PROTOTYPE. Stands in for Altitude in the phone tests: the server information route, media that need a login header,
// and a list of every request that arrived.
// Usage: npm run stand-in, after npm run test-media and npm run ca.
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { pipeline } from 'node:stream';
import qrcode from 'qrcode';
import { hosts, inUrl } from './addresses.mjs';

// Keep in sync with src/tests/media.ts.
const KEY = 'stand-in-key';
const PORTS = { plain: 9010, privateCa: 9443, selfSigned: 9444 };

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
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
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

function answer(req, res) {
  const { pathname } = new URL(req.url, 'http://stand-in');
  if (pathname === '/api/v1/server') return json(res, 200, { product: 'Altitude', isSetUp: true, apiLevel: 0 });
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

function listen(via, port, tls) {
  const handler = (req, res) => {
    answer(req, res);
    const sent = req.headers.authorization;
    note({ via, from: from(req.socket), host: req.headers.host ?? null, method: req.method, path: req.url,
      login: sent === `Bearer ${KEY}` ? 'yes' : sent ? 'wrong key' : 'no', range: req.headers.range ?? null, status: res.statusCode });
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
