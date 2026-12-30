"""Tog' qoyasi uchun balandlik rasmi (src/nature/qoya.webp): pastga ketgan jilg'alar, ularning shoxlari, qirralar va yoriqlar. Chetlari ulanadi.
python3 tools/tog.py    Rasm oq-qora: balandlik. Nishabligini o'yin o'zi hisoblaydi (src/relief.ts)."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
N = 512; rng = np.random.default_rng(12); fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij'); Y, X = np.mgrid[0:N, 0:N] / N
def field(lo, hi, slope=1.0, sy=1.0):
    """Davriy tasodifiy maydon: lo…hi to'lqinlar; sy < 1 bo'lsa tik yo'nalishda cho'ziladi"""
    r = np.hypot(fx, fy / sy); f = np.where((r >= lo) & (r <= hi), np.maximum(r, 1e-6) ** -slope, 0); q = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * f).real; return q / q.std()
def warp(a, dx, dy): y, x = np.mgrid[0:N, 0:N].astype(float); return map_coordinates(a, [(y + dy) % N, (x + dx) % N], order=1, mode='grid-wrap')
def grad(h): return (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2
def gully(cells, dx, dy):
    """Nishab bo'ylab cho'zilgan yo'l-yo'l to'lqin: har katakning o'z o'rtasi bor, chegarada silliq aralashadi"""
    G = rng.uniform(0, 1, (cells, cells, 2)); px, py = X * cells, Y * cells; ix, iy = np.floor(px).astype(int), np.floor(py).astype(int); v = np.zeros((N, N)); W = np.zeros((N, N))
    for j in range(-2, 3):
        for i in range(-2, 3):
            cx, cy = ix + i, iy + j; g = G[cy % cells, cx % cells]; qx, qy = px - cx - g[..., 0], py - cy - g[..., 1]; w = np.exp(-(qx * qx + qy * qy) * 2.2); v += w * np.cos((qx * dx + qy * dy) * 2 * np.pi); W += w
    return v / W
q = warp(field(2, 6, 1, .6), field(2, 9) * 16, field(2, 9) * 16); ridge = 1 - np.sqrt(q * q + .006) * .8; base = ridge * .5 + field(2, 14, 1.8) * .16
h = base * .22; amp = .062
for cells in (7, 14, 28, 56, 112):
    gx, gy = grad(h); gy = gy + 2.1; L = np.hypot(gx, gy) + 1e-6; dx, dy = -gy / L, gx / L     # oqish yo'nalishiga ko'ndalang
    h = h + gully(cells, dx * 1.05, dy * 1.05) * amp; amp *= .47
H = h + field(30, 220, .7) * .0035 - np.maximum(0, 1 - np.abs(warp(field(10, 40, .6, 1.4), field(20, 60) * 2, field(20, 60) * 2)) * 6) * .012
H = gaussian_filter(H, .75, mode='wrap'); H = H - gaussian_filter(H, 70, mode='wrap') * .8; lo, hi = np.percentile(H, [.5, 99.5]); A = np.clip((H - lo) / (hi - lo), 0, 1)
Image.fromarray((A * 255).astype('uint8')).convert('RGB').save('src/nature/qoya.webp', 'WEBP', quality=88, method=6); print(os.path.getsize('src/nature/qoya.webp') // 1024, 'KB', A.mean(), A.std())
gx = np.roll(A, 1, 1) - np.roll(A, -1, 1); gy = np.roll(A, 1, 0) - np.roll(A, -1, 0); sh = np.clip(.5 + gx * 4 - gy * 2, 0, 1); Image.fromarray(np.concatenate([(A * 255).astype('uint8'), (sh * 255).astype('uint8')], 1)).save('/tmp/qoya.png')
