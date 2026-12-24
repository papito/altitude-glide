// PROTOTYPE. Makes the images and videos that the stand-in server gives out under /media/ in the phone tests.
// Usage: npm run test-media. The file names are also in src/tests/media.ts: keep them in sync.
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const out = path.resolve(import.meta.dirname, '../phone-tests/media');
const at = (name) => path.join(out, name);
const ffmpeg = (...args) => execFileSync('/opt/homebrew/bin/ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
mkdirSync(out, { recursive: true });

for (let n = 1; n <= 12; n++) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360">
    <rect width="360" height="360" fill="hsl(${n * 30}, 60%, 45%)"/>
    <text x="180" y="230" font-family="Helvetica" font-size="150" font-weight="bold" fill="#fff" text-anchor="middle">${n}</text>
  </svg>`)).webp({ quality: 80 }).toFile(at(`grid-${String(n).padStart(2, '0')}.webp`));
}

// One-pixel lines turn to plain gray as soon as anything shrinks the image, which makes a soft zoom easy to see.
const [W, H, CELL] = [8660, 5774, 500];
const sizes = [5, 6, 8, 10, 12, 16];
const cells = [];
for (let row = 0; row * CELL < H; row++) {
  for (let column = 0; column * CELL < W; column++) {
    const [x, y] = [column * CELL, row * CELL];
    cells.push(`<use href="#cell" x="${x}" y="${y}"/><text x="${x + 12}" y="${y + 36}" font-size="28" font-weight="bold">Column ${column + 1}, row ${row + 1}</text>`);
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica">
  <defs>
    <pattern id="upright" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="2"/></pattern>
    <pattern id="level" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="1"/></pattern>
    <pattern id="checks" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1"/><rect x="1" y="1" width="1" height="1"/></pattern>
    <pattern id="wider" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="2" height="4"/></pattern>
    <g id="cell">
      <path d="M0 .5H${CELL}M.5 0V${CELL}" stroke="#000"/>
      ${['upright', 'level', 'checks', 'wider'].map((id, i) => `<rect x="${12 + i * 122}" y="52" width="110" height="110" fill="url(#${id})"/>`).join('')}
      ${Array.from({ length: 36 }, (_, i) => `<path d="M110 290L${110 + 95 * Math.cos(i * Math.PI / 18)} ${290 + 95 * Math.sin(i * Math.PI / 18)}" stroke="#000"/>`).join('')}
      ${[[200, 0, 0], [0, 150, 0], [0, 0, 220]].map(([r, g, b], i) => `<rect x="${12 + i * 68}" y="400" width="60" height="60" fill="rgb(${r},${g},${b})"/>`).join('')}
      ${sizes.map((size, i) => `<text x="225" y="${200 + sizes.slice(0, i + 1).reduce((sum, s) => sum + s + 8, 0)}" font-size="${size}">${size} px: Quick brown fox 0123456789</text>`).join('')}
    </g>
  </defs>
  <rect width="${W}" height="${H}" fill="#fff"/>
  ${cells.join('\n')}
  <rect x="${W / 2 - 1900}" y="970" width="3800" height="560" fill="#fff" stroke="#000" stroke-width="8"/>
  <text x="${W / 2}" y="1360" font-size="330" font-weight="bold" text-anchor="middle">50 megapixels, ${W} × ${H}</text>
</svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(at('50-megapixels.jpg'));

// The pattern carries a running time and frame number. It is drawn small and enlarged, so that they can be read on a phone.
const pattern = (seconds, rate) => ['-f', 'lavfi', '-i', `testsrc2=size=320x180:rate=${rate}:duration=${seconds}`];
const enlarged = ['-vf', 'scale=1280:720:flags=neighbor'];
const sound = ['-f', 'lavfi', '-i', 'sine=frequency=440:duration=10', '-af', 'volume=0.05', '-c:a', 'aac'];
// A key frame every second, and the index at the front, so that a player can seek without reading the whole file.
const seekable = ['-g', '30', '-movflags', '+faststart'];

ffmpeg(...pattern(3, 10), ...enlarged, at('animated.gif'));
ffmpeg(...pattern(10, 30), ...sound, ...enlarged, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', ...seekable, at('h264.mp4'));
ffmpeg('-i', at('h264.mp4'), '-c', 'copy', '-movflags', '+faststart', at('h264.mov'));
// The two that a phone may refuse: Apple's player opens no MKV, and wants HEVC tagged hvc1. Ten-bit HEVC depends on the Android phone.
ffmpeg('-i', at('h264.mp4'), '-c', 'copy', at('h264.mkv'));
ffmpeg(...pattern(10, 30), ...sound, ...enlarged, '-c:v', 'libx265', '-x265-params', 'log-level=error', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hev1', ...seekable,
  at('hevc-10-bit-hev1.mp4'));
writeFileSync(at('broken.mp4'), randomBytes(65536));

console.log(`Test media in ${out}`);
