"""How far the voice sits above everything else in the finished mix, line by line, in the band speech lives in (300 to 4000 Hz)."""
import json, re, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
chain = re.search(r"\[0\](.*?),asplit", open('audio/mix.py', encoding='utf8').read().replace("'\n         '", ''), re.S)[1]
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'build/voice.wav', '-af', chain, '-ac', '2', '-c:a', 'pcm_f32le', 'build/v.wav'], check=True)
T = json.load(open('build/timeline.json')); b = butter(3, (300, 4000), 'bp', fs=48000, output='sos'); v, p = (sf.read(f'build/{n}.wav')[0] for n in ('v', 'pre'))
n = min(len(v), len(p)); r = sosfilt(b, (p[:n] - v[:n]).mean(1)); v = sosfilt(b, v[:n].mean(1)); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
for l in T['lines']:
    a, e = int(l['t'] * 48000), int((l['t'] + l['d']) * 48000); print(f"{l['k']:6} voice above the rest by {db(v[a:e]) - db(r[a:e]):5.1f} dB")
