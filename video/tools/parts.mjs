// Renders the film in short parts, several at a time, then joins them and adds the sound. For computers without a graphics card.
//   SOFT=1 node tools/parts.mjs out/film.mp4 4     (4 at once; FPS, HEIGHT, CRF and PRESET as in render.mjs)
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process';
const [, , out = 'out/film.mp4', jobs = 4] = process.argv, FPS = +(process.env.FPS || 24), N = +jobs * 2;
const total = JSON.parse(fs.readFileSync('build/timeline.json', 'utf8')).total, step = Math.ceil((total * FPS) / N) / FPS, dir = path.join(path.dirname(out), 'parts');
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const one = (i) => new Promise((ok) => spawn('node', ['tools/render.mjs', `${dir}/${i}.mp4`, i * step, (i + 1) * step], { stdio: 'inherit', env: { ...process.env, FPS: String(FPS) } }).on('close', ok));
const todo = Array.from({ length: N }, (_, i) => i);
await Promise.all(Array.from({ length: +jobs }, async () => { while (todo.length) { const i = todo.shift(); if (await one(i) && (await one(i))) { console.log(`part ${i} failed twice`); process.exit(1); } } }));
fs.writeFileSync(`${dir}/list.txt`, Array.from({ length: N }, (_, i) => `file ${i}.mp4\n`).join(''));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-i', 'build/mix.m4a', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', out]);
const got = +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', out]).toString(), want = Math.floor(total * FPS);
console.log(`${out}: ${got} frames of ${want}, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`); process.exit(got === want ? 0 : 1);
