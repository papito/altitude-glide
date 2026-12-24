// PROTOTYPE. Turns the Pexels sample photos into the images Altitude would make for Glide.
import { execFile } from 'node:child_process';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const source = process.argv[2] ?? path.join(os.homedir(), 'projects/altitude-doc-images/images');
const out = path.resolve(import.meta.dirname, '../samples');
for (const dir of ['grid', 'full', 'face', 'video']) await mkdir(path.join(out, dir), { recursive: true });

const files = (await readdir(source, { recursive: true })).filter((f) => f.endsWith('.jpg')).sort();
sharp.concurrency(1);
const shapes = new Array(files.length);
const queue = files.map((file, n) => ({ file, n }));

async function worker() {
  for (let job; (job = queue.shift()); ) {
    const input = path.join(source, job.file);
    // Enlarged on purpose, unlike Altitude: the phone has to decode images of the real size.
    const full = await sharp(input).rotate()
      .resize({ width: 1440, height: 1440, fit: 'outside' })
      .jpeg({ quality: 80 }).toFile(path.join(out, 'full', `${job.n}.jpg`));
    await sharp(input).rotate()
      .resize({ width: 360, height: 360, fit: 'outside' })
      .webp({ quality: 80 }).toFile(path.join(out, 'grid', `${job.n}.webp`));
    if (/^people\/\d/.test(job.file)) {
      await sharp(input).rotate()
        .resize({ width: 360, height: 360, fit: 'cover', position: sharp.strategy.attention })
        .webp({ quality: 80 }).toFile(path.join(out, 'face', `${job.n}.webp`));
    }
    shapes[job.n] = [full.width, full.height];
  }
}
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 2) }, worker));

const run = promisify(execFile);
const landscape = shapes.flatMap(([w, h], n) => (w > h ? [n] : [])).filter((_, i) => i % 40 === 0).slice(0, 3);
await Promise.all(landscape.map((n) => run('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', path.join(out, 'full', `${n}.jpg`),
  '-vf', "scale=2560:-2,zoompan=z='min(zoom+0.0015,1.4)':d=240:s=1280x720:fps=30,format=yuv420p",
  '-t', '8', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', path.join(out, 'video', `${n}.mp4`)])));

const faces = files.flatMap((f, n) => (/^people\/\d/.test(f) ? [n] : []));
await writeFile(path.resolve(import.meta.dirname, '../src/data/samples.json'), JSON.stringify({ shapes, faces, videos: landscape }));
console.log(`${files.length} photos, ${faces.length} faces, ${landscape.length} videos`);
