// PROTOTYPE. Serves the sample photos from the dev server, behind a login header as Altitude would, and the user's own
// Library, exported by tools/export-mine.mjs, behind a private code.
const { getDefaultConfig } = require('expo/metro-config');
const fs = require('node:fs');
const path = require('node:path');

const samples = path.join(__dirname, 'samples');
const mine = path.resolve(__dirname, '../my-library');
const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const config = getDefaultConfig(__dirname);

function sendFile(req, res, file, type = types[path.extname(file)]) {
  const { size } = fs.statSync(file);
  // iOS plays a video only from a server that answers range requests.
  const [, from, to] = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '') ?? [];
  const start = Number(from ?? 0);
  const end = to ? Math.min(Number(to), size - 1) : size - 1;
  res.writeHead(from ? 206 : 200, {
    'Content-Type': type,
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=31536000, immutable',
    ...(from && { 'Content-Range': `bytes ${start}-${end}/${size}` }),
  });
  fs.createReadStream(file, { start, end }).pipe(res);
}

async function sendOriginal(res, n) {
  const body = await require('sharp')(path.join(samples, 'full', `${n}.jpg`))
    .resize({ width: 3000, height: 3000, fit: 'outside' }).jpeg({ quality: 85 }).toBuffer();
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': body.length });
  res.end(body);
}

function sendMine(req, res, kind, name) {
  // A browser on this Mac can't send the header with an <img>, and is let in for testing.
  const local = /^(::1|(::ffff:)?127\.0\.0\.1)$/.test(req.socket.remoteAddress) && /^localhost:/.test(req.headers.host ?? '');
  const code = fs.existsSync(path.join(mine, 'code.txt')) && fs.readFileSync(path.join(mine, 'code.txt'), 'utf8');
  if (!code || (!local && req.headers.authorization !== `Bearer ${code}`)) return res.writeHead(401).end();
  if (kind === 'library.json') return sendFile(req, res, path.join(mine, 'library.json'), 'application/json');
  if (kind === 'original') {
    const found = JSON.parse(fs.readFileSync(path.join(mine, 'originals.json')))[name];
    return found && fs.existsSync(found.file) ? sendFile(req, res, found.file, found.mime) : res.writeHead(404).end();
  }
  const file = path.join(mine, kind, name);
  return fs.existsSync(file) ? sendFile(req, res, file) : res.writeHead(404).end();
}

config.server.enhanceMiddleware = (metro) => (req, res, next) => {
  const own = /^\/mine\/(?:(library\.json)|(grid|full|face|original)\/([0-9a-f-]+(?:\.(?:webp|jpg))?))(?:\?|$)/.exec(req.url);
  if (own) return sendMine(req, res, own[1] ?? own[2], own[3]);
  const [, kind, name] = /^\/photos\/(grid|full|face|video|original)\/(\d+\.\w+)/.exec(req.url) ?? [];
  if (!kind) return metro(req, res, next);
  // A browser's <img> can't send the header.
  const browser = /Mozilla/.test(req.headers['user-agent'] ?? '');
  if (!browser && req.headers.authorization !== 'Bearer prototype') {
    console.log(`401 without the login header: ${req.url}`);
    return res.writeHead(401).end();
  }
  if (kind === 'original') return sendOriginal(res, parseInt(name, 10)).catch(next);
  const file = path.join(samples, kind, name);
  return fs.existsSync(file) ? sendFile(req, res, file) : res.writeHead(404).end();
};

module.exports = config;
