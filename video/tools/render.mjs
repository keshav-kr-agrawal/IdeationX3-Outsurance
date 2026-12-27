// The film on a computer without a graphics card: frames as JPEG straight into ffmpeg, one part of the film in each process.
//   FPS=24 HEIGHT=720 node tools/render.mjs out/part0.mp4 0 28     (seconds; tools/parts.mjs runs several and joins them)
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { film, num } from './browser.mjs';
const [, , out, from, to] = process.argv, H = num(process.env.HEIGHT, 720), W = Math.round((H * 16) / 18) * 2, FPS = num(process.env.FPS, 24);
const { p, done } = await film({ w: 160, h: 90, args: ['--disable-accelerated-2d-canvas'], q: `cap=1&rs=${H / 1080}&hs=${H / 1080}${process.env.Q || ''}` });
const n0 = Math.round(num(from, 0) * FPS), n1 = Math.min(Math.round(num(to, 1e9) * FPS), await p.evaluate((f) => Math.floor(TL.total * f), FPS));
fs.mkdirSync(path.dirname(out), { recursive: true });
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-threads', '2', '-preset', process.env.PRESET || 'medium', '-crf', process.env.CRF || '17', '-pix_fmt', 'yuv420p', '-g', String(FPS * 2), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
await p.evaluate((W, H) => { const c = (window.OC = new OffscreenCanvas(W, H)), x = (window.OX = c.getContext('2d', { alpha: false })); x.imageSmoothingQuality = 'high'; }, W, H);
const t0 = Date.now();
for (let i = n0; i < n1; i++) {
  const s = await p.evaluate(async (t, W, H) => { F.frame(t); OX.drawImage(document.getElementById('gl'), 0, 0, W, H); OX.drawImage(document.getElementById('hud'), 0, 0, W, H); const b = new Uint8Array(await (await OC.convertToBlob({ type: 'image/jpeg', quality: 0.95 })).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }, i / FPS, W, H);
  if (!ff.stdin.write(Buffer.from(s, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if ((i - n0) % 10 === 9 && i - n0 < 40 || (i - n0) % 50 === 49) console.log(`${out} ${i - n0 + 1}/${n1 - n0} ${((Date.now() - t0) / (i - n0 + 1)).toFixed(0)} ms`);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await done(); console.log(`${out}: ${n1 - n0} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
