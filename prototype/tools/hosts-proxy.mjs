// PROTOTYPE. A forward proxy that prints each host and port that a phone contacts. It passes HTTPS on without decrypting it.
// Usage: npm run hosts-proxy, then set the address it prints as the proxy of the phone's Wi-Fi. Ctrl-C prints a summary.
// It sees only what honors that setting, and it sees every app on the phone that does, not Glide alone.
import http from 'node:http';
import net from 'node:net';
import { pipeline } from 'node:stream';
import { hosts } from './addresses.mjs';

const PORT = 9020;
const counts = new Map();

function note(kind, host, port, from) {
  const target = `${host}:${port}`;
  counts.set(target, (counts.get(target) ?? 0) + 1);
  console.log(`${new Date().toTimeString().slice(0, 8)}  ${from?.replace(/^::ffff:/, '')}  ${kind.padEnd(7)}  ${target}${counts.get(target) === 1 ? '  (new)' : ''}`);
}

const proxy = http.createServer((req, res) => {
  if (!URL.canParse(req.url)) return res.writeHead(400).end('This is a proxy. Set it as the proxy of the phone\'s Wi-Fi.\n');
  const { hostname, port, pathname, search } = new URL(req.url);
  note('HTTP', hostname, port || 80, req.socket.remoteAddress);
  const onward = http.request({ host: hostname.replace(/^\[|\]$/g, ''), port: port || 80, method: req.method, path: pathname + search, headers: req.headers }, (answer) => {
    res.writeHead(answer.statusCode, answer.headers);
    pipeline(answer, res, () => {});
  });
  onward.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
  pipeline(req, onward, () => {});
});

proxy.on('connect', (req, socket, head) => {
  const [, hostname, port] = /^(.*):(\d+)$/.exec(req.url) ?? [];
  if (!port) return socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  note('CONNECT', hostname, port, socket.remoteAddress);
  const onward = net.connect(Number(port), hostname.replace(/^\[|\]$/g, ''), () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    onward.write(head);
    onward.pipe(socket);
    socket.pipe(onward);
  });
  onward.on('error', () => socket.destroy());
  socket.on('error', () => onward.destroy());
});

proxy.listen(PORT, () => {
  console.log(`In the phone's Wi-Fi settings, set a manual proxy: server ${hosts()[0]?.host ?? 'this Mac\'s address'}, port ${PORT}.`);
  console.log('Stop it after the test: while it runs, anyone on the network can use it.\n');
});

process.on('SIGINT', () => {
  console.log('\nContacted:');
  for (const [target, count] of [...counts].sort()) console.log(`  ${target}  ${count} time${count === 1 ? '' : 's'}`);
  process.exit();
});
