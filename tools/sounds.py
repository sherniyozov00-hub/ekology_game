"""CC0 yozuvlardan o'yin ovozlarini tayyorlaydi: python3 tools/sounds.py <ESC-50/audio> <mod-sounds/sounds>
Natija: src/sounds/*.mp3. O'zingiz yozgan ovozni shu papkaga xuddi shu nom bilan qo'ysangiz, o'yin uni ishlatadi."""
import os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
ESC, MOD = sys.argv[1:3]; OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'sounds'); R = 32000; T = tempfile.mkdtemp()
def load(p, clean=0):
    o = f'{T}/a.wav'; f = ['-af', f'afftdn=nr={clean}:nf=-38'] if clean else []
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, *f, '-ac', '1', '-ar', str(R), '-c:a', 'pcm_f32le', o], check=True); return wavfile.read(o)[1].astype(float)
def band(x, lo=0, hi=0):
    if lo: x = sosfiltfilt(butter(3, lo, 'high', fs=R, output='sos'), x)
    return sosfiltfilt(butter(3, hi, 'low', fs=R, output='sos'), x) if hi else x
def cut(x, a, b, i=.02, o=.12):
    y = x[int(a * R):int(b * R)].copy(); n, m = int(i * R), int(o * R); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 2; return y
def loop(x, a, b, fade=.09):
    """Eng o'xshash ikki nuqtani topib, bilinmaydigan aylanma qiladi"""
    x = x[int(a * R):int(b * R)]; n = int(fade * R); head = x[:int(.6 * R)]; best = (-9, 0, 0)
    for s in range(0, len(head) - n, 160):
        w = x[s:s + n]; w0 = w - w.mean()
        for e in range(max(s + int(1.4 * R), len(x) - int(1.1 * R)), len(x) - n, 40):
            v = x[e:e + n]; c = np.dot(w0, v) / (np.linalg.norm(w0) * np.linalg.norm(v) + 1e-9)
            if c > best[0]: best = (c, s, e)
    c, s, e = best; y = x[s:e].copy(); k = np.linspace(0, 1, n); y[:n] = x[s:s + n] * np.sqrt(k) + x[e:e + n] * np.sqrt(1 - k) if c < .5 else x[s:s + n] * k + x[e:e + n] * (1 - k)
    lev = np.sqrt(np.convolve(y ** 2, np.ones(4000) / 4000, 'same')); print(f'    aylanma {len(y)/R:.2f}s o\'xshashlik {c:.2f}'); return y / (lev / lev.mean()) ** .5
def save(name, x, rms, wrap=False):
    x = x - x.mean(); x = x * rms / np.sqrt((x ** 2).mean()); x = np.tanh(x * 1.1) / 1.1
    if wrap: x = np.concatenate([x, x[:int(.3 * R)]])   # mp3 boshidagi bo'shliq aylanmaga tushmasligi uchun: loopStart 0.1 s
    wavfile.write(f'{T}/o.wav', R, (np.clip(x, -1, 1) * 32767).astype(np.int16)); p = f'{OUT}/{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/o.wav', '-c:a', 'libmp3lame', '-q:a', '5', p], check=True); print(f'{name:9} {len(x)/R:.2f}s peak {abs(x).max():.2f} {os.path.getsize(p)//1024}KB')
    return len(x) / R
E = lambda n, **k: load(f'{ESC}/{n}.wav', **k)
M = lambda n, **k: load(f'{MOD}/sounds_{n}.ogg', **k)
save('idle', loop(band(E('3-128160-A-44'), 28), .1, 4.9), .15, True)
save('run', loop(band(E('5-243773-B-44'), 28), .1, 4.9), .16, True)
save('tyres', loop(band(E('3-117504-A-16'), 60, 2600), .1, 4.9), .13, True)
save('water', loop(band(E('4-182839-A-17'), 350), .3, 4.9), .12, True)
b = band(np.concatenate([E('4-223127-A-14') * 1.2, E('2-122616-A-14') * .5]), 1600); save('birds', loop(b, .05, 9.95), .06, True)
save('rain', loop(band(E('5-188655-A-10'), 220), .1, 4.9), .1, True); save('night', loop(band(E('4-202749-A-13'), 1400), .1, 4.9), .05, True); save('thunder', cut(band(E('3-144891-A-19'), 30), 0, 4.95, .05, 1.2), .16)
save('horn', cut(E('5-179868-A-43'), 0, .86, .005, .06), .22)
for i, (n, a, c) in enumerate([('2-182508-A-8', 2.35, 3.6), ('5-200329-A-8', 1.92, 3.3), ('1-121951-A-8', .65, 1.8)]): save(f'sheep{i+1}', cut(band(E(n, clean=14), 260), a, c), .15)
save('neigh', M('horse_neigh_02', clean=8), .15); save('snort1', M('horse_snort_01'), .12); save('snort2', M('horse_snort_02'), .12)
save('rooster', cut(band(E('5-200339-A-1'), 300), 1.25, 3.35), .16); save('hen', cut(band(E('4-197103-A-6'), 250), .1, 4.9, .1, .4), .1); save('cow', cut(E('3-163727-A-3'), 0, 2.15), .16)
save('dog', cut(E('3-180977-A-0'), 0, 2.35), .14); save('coin', M('coin'), .13); save('clang', M('node_dug_metal.1'), .2); save('hitch', M('node_step_metal.1'), .2); save('door', M('door_open'), .14)
# Gidravlika: yozuv topilmagani uchun sintez qilingan
n = int(.95 * R); t = np.arange(n) / R; f = 172 + 26 * np.minimum(1, t * 5) - 14 * t; ph = np.cumsum(f) / R * 2 * np.pi; w = sum(np.sin(ph * k + k) / k ** 1.1 for k in (1, 2, 3, 4, 6, 9)) + .5 * band(np.random.default_rng(2).normal(size=n), 900, 4200); save('lift', cut(band(w * (1 + .15 * np.sin(t * 2 * np.pi * 27)), 120, 3000), 0, .95, .06, .16), .13)
