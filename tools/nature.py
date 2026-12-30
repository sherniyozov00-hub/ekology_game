"""Daraxt barglari va po'stlog'ining haqiqiy suratlaridan o'yin uchun ixcham rasmlar tayyorlaydi (src/nature/*.webp).
Manba: @dgreenheck/ez-tree paketi, MIT litsenziyasi (THIRD_PARTY.md ga qarang).
  npm pack @dgreenheck/ez-tree && tar xzf dgreenheck-ez-tree-*.tgz
  python3 tools/nature.py package"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1] + '/src/lib/assets', 'src/nature'; os.makedirs(OUT, exist_ok=True)

def spray(name):
    im = Image.open(f'{SRC}/leaves/{name}_color.png').convert('RGBA'); a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 60); return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
def tone(im, hue=None, sat=1, val=1, spread=0.35):
    """hue — yangi rang (0…1), o'z tusi qisman saqlanadi"""
    a = im.getchannel('A'); h, s, v = [np.asarray(c).astype(float) / 255 for c in im.convert('RGB').convert('HSV').split()]
    if hue is not None:
        leaf = s > 0.25; m = np.median(h[leaf & (np.asarray(a) > 128)]); h = np.where(leaf, (hue + (h - m) * spread) % 1, h)
    s = np.clip(s * sat, 0, 1); v = np.clip(v * val, 0, 1); o = Image.merge('HSV', [Image.fromarray((c * 255).astype('uint8')) for c in (h, s, v)]).convert('RGB'); o.putalpha(a); return o
def fan(im, n, W=512, H=512, spread=38, size=0.92, seed=1, base=0.03, dim=0.62):
    """Bir nechta novda pastki o'rtadan yelpig'ichdek ochiladi: orqadagilari to'qroq. Bitta karta zich barg to'pini beradi"""
    rnd = random.Random(seed); K = 2; o = Image.new('RGBA', (W * K, H * K)); L = H * K * size
    angs = [(i / max(1, n - 1) * 2 - 1) * spread for i in range(n)]; rnd.shuffle(angs)
    for i, g in enumerate(angs):
        k = L * rnd.uniform(0.8, 1) * (1 - abs(g) / 230) / im.height; s = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
        if rnd.random() < 0.5: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        f = dim + (1 - dim) * (i / max(1, n - 1)); r, gg, b, a = s.split(); s = Image.merge('RGBA', [c.point(lambda v: int(v * f)) for c in (r, gg, b)] + [a])
        R = Image.new('RGBA', (int(s.height * 2.2),) * 2); alpha = np.asarray(s)[-max(3, s.height // 40):, :, 3]; cols = np.where(alpha.max(0) > 40)[0]; foot = cols.mean() if len(cols) else s.width / 2
        R.alpha_composite(s, (int(R.width / 2 - foot), R.height // 2 - s.height)); R = R.rotate(-g, Image.BICUBIC); x, y = int(W * K / 2 - R.width / 2 + rnd.uniform(-0.05, 0.05) * W * K), int(H * K * (1 - base) - R.height / 2)
        t = Image.new('RGBA', o.size); t.paste(R, (x, y)); o = Image.alpha_composite(o, t)
    return o.resize((W, H), Image.LANCZOS)
def save(im, name, q=80): im.save(f'{OUT}/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=82); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')

oak, asp, ash, pine = spray('oak'), spray('aspen'), spray('ash'), spray('pine')
save(fan(tone(oak, 0.235, 0.86, 1.14), 4, seed=3, spread=46), 'chinor')
save(fan(tone(asp, 0.24, 0.7, 0.86, 0.5), 4, seed=5, spread=34), 'terak')
save(fan(tone(ash, 0.238, 0.78, 1.3), 5, seed=7, spread=50), 'orik')
save(fan(tone(pine, 0.265, 0.72, 1.02), 3, seed=2, spread=30, dim=0.7), 'archa')
save(fan(tone(oak, 0.25, 0.78, 1), 5, 384, 384, seed=11, spread=58), 'buta')
# Majnuntol novdasi: uzun ingichka barglar osilib turadi
leaf = tone(asp, 0.215, 0.62, 0.95, 0.4); rnd = random.Random(4); W, H = 256, 1024; o = Image.new('RGBA', (W * 2, H * 2))
def blade(L, w, c):
    K = 3; b = Image.new('RGBA', (int(w * K) + 4, int(L * K)));
    y, x = np.mgrid[0:b.height, 0:b.width]; t = y / b.height; half = np.sin(np.clip(t, 0, 1) ** 0.75 * math.pi) * b.width * 0.46 + 0.4; u = (x - b.width / 2) / np.maximum(half, 0.5); m = np.abs(u) < 1
    k = 0.86 + 0.2 * (u < 0) - 0.26 * np.exp(-(u * 5) ** 2) + 0.1 * np.sin(y * 0.55 + np.abs(u) * 5) * 0.4; arr = np.zeros((b.height, b.width, 4)); arr[..., :3] = np.array(c)[None, None] * k[..., None]; arr[..., 3] = m * 255
    return Image.fromarray(np.clip(arr, 0, 255).astype('uint8'), 'RGBA').resize((max(2, b.width // K * 1), max(2, b.height // K)), Image.LANCZOS)
from PIL import ImageDraw
for i in range(9):
    X, top, end = 40 + i * 54 + rnd.uniform(-14, 14), rnd.uniform(0, 160) * (i % 3), rnd.uniform(1250, 2030); pts = [(X + math.sin(t * 2.4 + i) * 20 * t, top + (end - top) * t) for t in [j / 50 for j in range(51)]]; f = 0.66 + 0.34 * (i * 5 % 9) / 8
    ImageDraw.Draw(o).line(pts, fill=(int(120 * f), int(112 * f), int(58 * f), 255), width=4)
    for x, y in pts[1:]:
        for s in (-1, 1):
            L = rnd.uniform(52, 92) * (1 - 0.35 * (y - top) / (end - top)); v = rnd.uniform(0.8, 1.15) * f; b = blade(L, rnd.uniform(10, 15), (158 * v, 182 * v, 84 * v)); R = Image.new('RGBA', (int(L * 2.2),) * 2); R.alpha_composite(b, (R.width // 2 - b.width // 2, R.height // 2)); R = R.rotate(s * rnd.uniform(14, 46), Image.BICUBIC); t = Image.new('RGBA', o.size); t.paste(R, (int(x - R.width / 2), int(y - R.height / 2 + rnd.uniform(-14, 14)))); o = Image.alpha_composite(o, t)
save(o.resize((W, H), Image.LANCZOS), 'tol')
# Po'stloq: rang va relyef
for name, src, sat, val in (('chinor', 'oak', 0.7, 0.95), ('terak', 'birch', 0.7, 1.0), ('archa', 'pine', 0.85, 0.85), ('orik', 'willow', 0.9, 0.7)):
    c = Image.open(f'{SRC}/bark/{src}_color_1k.jpg').convert('RGB'); a = np.asarray(c.convert('HSV')).astype(float); a[..., 1] *= sat; a[..., 2] *= val; c = Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'HSV').convert('RGB').resize((512, 512), Image.LANCZOS); save(c, 'b_' + name, 76)
    n = Image.open(f'{SRC}/bark/{src}_normal_1k.jpg').convert('RGB').resize((256, 256), Image.LANCZOS); save(n, 'n_' + name, 72)
# Yer: suratdan katta dog'lar olib tashlanadi (faqat mayda naqsh qoladi), shunda takrorlangani bilinmaydi. O'rtachasi 128
APP = sys.argv[1] + '/src/app/public'
def fine(path, name, n=512, blur=26, gain=1.0, q=74):
    a = np.asarray(Image.open(path).convert('RGB').resize((n, n), Image.LANCZOS)).astype(float) + 4; t = np.tile(a, (3, 3, 1)); im = Image.fromarray(np.clip(t, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur)); low = np.asarray(im).astype(float)[n:2 * n, n:2 * n] + 1e-3
    d = (a / low - 1) * gain + 1; g = d.mean(2, keepdims=True); d = g + (d - g) * 0.6; save(Image.fromarray(np.clip(d / d.mean((0, 1)) * 128, 0, 255).astype('uint8')), name, q)
fine(f'{APP}/grass.jpg', 'maysa', gain=0.8); fine(f'{APP}/dirt_color.jpg', 'tuproq', gain=1.0)
# O't tupi: 3 ta katak — zich past o't (2 xil) va baland, boshoqli tup. Kulrang, rangini o'yin joyiga qarab beradi
import io, json, struct
b = open(f'{APP}/grass.glb', 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); v = j['bufferViews'][j['images'][0]['bufferView']]; o0 = 28 + l + v.get('byteOffset', 0)
tuft = Image.open(io.BytesIO(b[o0:o0 + v['byteLength']])).convert('RGBA'); box = tuft.getchannel('A').point(lambda k: 255 if k > 40 else 0).getbbox(); tuft = tuft.crop(box); rnd = random.Random(8)
def bed(W, H, n, hi, wide):
    o = Image.new('RGBA', (W, H))
    for i in range(n):
        h = int(H * hi * rnd.uniform(0.72, 1)); w = int(h * tuft.width / tuft.height * wide * rnd.uniform(0.8, 1.2)); s = tuft.resize((w, h), Image.LANCZOS); s = s.transpose(Image.FLIP_LEFT_RIGHT) if rnd.random() < 0.5 else s; f = 0.6 + 0.4 * (i + 1) / n; r, g, bb, a = s.split(); s = Image.merge('RGBA', [c.point(lambda k: int(k * f)) for c in (r, g, bb)] + [a])
        t = Image.new('RGBA', o.size); x = int((i * 0.618 % 1) * (W - w)) if n > 1 else (W - w) // 2; t.paste(s, (x, H - h)); o = Image.alpha_composite(o, t)
    return o
A = Image.new('RGBA', (768, 256)); A.paste(bed(256, 256, 6, 0.72, 0.62), (0, 0)); A.paste(bed(256, 256, 7, 0.9, 0.5), (256, 0)); A.paste(bed(256, 256, 2, 0.98, 0.72), (512, 0))
r, g, bb, a = A.split(); y = np.linspace(1.08, 0.76, 256)[:, None]; L = np.clip((np.asarray(r).astype(float) * 0.75 + 74) * y, 0, 255).astype('uint8'); save(Image.merge('RGBA', [Image.fromarray(L)] * 3 + [a]), 'ot', 78)
