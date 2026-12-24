import { createStore } from '@/store';

// Keep the key and the ports in sync with tools/stand-in-server.mjs, and the file names with tools/make-test-media.mjs.
export const login = { Authorization: 'Bearer stand-in-key' };
const ports = [['http', 9010, 'Plain HTTP'], ['https', 9443, 'HTTPS, private CA'], ['https', 9444, 'HTTPS, self-signed']] as const;

export const basesOf = (host: string) =>
  ports.map(([scheme, port, what]) => ({ what, base: `${scheme}://${host.includes(':') ? `[${host}]` : host}:${port}` }));

/** The Server address that the last check used. The media tests load from it. */
export const server = createStore({ base: '' });

export const grid = Array.from({ length: 12 }, (_, i) => `grid-${String(i + 1).padStart(2, '0')}.webp`);
export const gif = 'animated.gif';
export const large = { file: '50-megapixels.jpg', width: 8660, height: 5774 };
export const videos = [
  { file: 'h264.mp4', what: 'H.264 in MP4', header: true },
  { file: 'h264.mov', what: 'H.264 in MOV', header: true },
  { file: 'h264.mkv', what: 'H.264 in MKV', header: true },
  { file: 'hevc-10-bit-hev1.mp4', what: '10-bit HEVC, tagged hev1', header: true },
  { file: 'broken.mp4', what: 'Broken file', header: true },
  { file: 'h264.mp4', what: 'H.264 in MP4, no login header', header: false },
];

/** The kinds of address that the Log tells apart. */
export function kindOf(base: string) {
  const host = /^\w+:\/\/(\[[^\]]*\]|[^:/]*)/.exec(base)?.[1] ?? '';
  if (/^(localhost|127\.)/.test(host)) return 'the phone itself';
  if (host.startsWith('[')) return /^\[fd7a:115c:a1e0:/i.test(host) ? 'Tailscale IPv6 address' : 'IPv6 address';
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)) return 'Tailscale address';
  if (/^(10|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\./.test(host)) return 'private address';
  if (/^[\d.]+$/.test(host)) return 'public address';
  if (host.endsWith('.ts.net')) return 'Tailscale name';
  if (host.endsWith('.local')) return '.local name';
  return host.includes('.') ? 'domain' : 'bare name';
}
