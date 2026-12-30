"""Ekinlar rasmini yasaydi (src/nature/e_*.webp): tools/ekin.html batafsil 3D o'simlikni soyasi bilan chizadi, bu yerda ular bitta varaqqa yig'iladi.
  python3 tools/ekin.py            — hammasi
  python3 tools/ekin.py bugdoy …   — faqat aytilganlari"""
import base64, functools, http.server, os, sys, threading
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/src/nature'
# Varaq: [qism, x, y, eni, bo'yi]. O'yindagi joyi src/ekin.ts da ham shu
SHEET = {
    'bugdoy': (512, 512, [('a', 0, 0, 256, 256), ('b', 256, 0, 256, 256), ('t', 0, 256, 256, 256)]),
    'beda': (512, 512, [('a', 0, 0, 256, 160), ('b', 256, 0, 256, 160), ('t', 0, 256, 256, 256)]),
    'paxta': (512, 512, [('a', 0, 0, 256, 236), ('b', 256, 0, 256, 236), ('t', 0, 256, 256, 256), ('k', 256, 256, 128, 128)]),
    'makka': (768, 512, [('a', 0, 0, 256, 512), ('b', 256, 0, 256, 512), ('t', 512, 0, 256, 256)]),
    'kungaboqar': (768, 512, [('a', 0, 0, 256, 388), ('b', 256, 0, 256, 388), ('t', 512, 0, 256, 256), ('o', 512, 256, 256, 256), ('q', 0, 388, 124, 124)]),
    'kartoshka': (512, 256, [('a', 0, 0, 256, 256), ('f', 256, 0, 128, 128)]),
    'pomidor': (512, 256, [('a', 0, 0, 256, 256), ('f', 256, 0, 128, 128), ('w', 384, 0, 64, 64)]),
    'sabzi': (512, 256, [('a', 0, 0, 128, 256), ('b', 128, 0, 128, 256), ('k', 256, 0, 64, 64)]),
    'piyoz': (512, 256, [('a', 0, 0, 256, 256), ('b', 256, 0, 256, 256)]),
    'gul': (512, 512, [('a', 0, 0, 256, 256), ('b', 256, 0, 256, 256), ('g', 0, 256, 128, 128), ('h', 128, 256, 128, 128)]),
    'tarvuz': (512, 256, [('a', 0, 0, 256, 256), ('b', 256, 0, 256, 256)]),
    'qovun': (512, 256, [('a', 0, 0, 256, 256), ('b', 256, 0, 256, 256)]),
    'karam': (512, 256, [('a', 0, 0, 256, 256), ('c', 256, 0, 256, 256)]),
    'nihol': (512, 256, [('a', 0, 0, 256, 256), ('w', 256, 0, 64, 64)]),
    'nish': (256, 128, [('a', 0, 0, 128, 128), ('g', 128, 0, 128, 128)]),
}
K = 3   # shuncha marta katta chiziladi, keyin kichraytiriladi: chetlari silliq chiqadi
def down(raw, w, h):
    a = np.frombuffer(raw, np.uint8).reshape(h * K, w * K, 4).astype(np.float32); al = a[..., 3:] / 255; pm = np.concatenate([a[..., :3] * al, al * 255], -1).reshape(h, K, w, K, 4).mean((1, 3)); al = pm[..., 3:] / 255
    return np.concatenate([np.where(al > 0, pm[..., :3] / np.maximum(al, 1e-4), 0), al * 255], -1)
def bleed(im, n=24):
    """Shaffof joylarni qo'shni barg rangi bilan to'ldiradi: kichraytirilganda cheti qoraymaydi"""
    a = im.copy(); known = a[..., 3] > 40; rgb = np.where(known[..., None], a[..., :3], 0)
    for _ in range(n):
        s = np.zeros_like(rgb); c = np.zeros(known.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): k = np.roll(known, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * k[..., None]; c += k
        new = ~known & (c > 0); rgb[new] = s[new] / c[new][:, None]; known |= new
    if known.any(): rgb[~known] = rgb[known].mean(0)
    a[..., :3] = rgb; return a
if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for crop in sys.argv[1:] or SHEET:
            W, H, parts = SHEET[crop]; sheet = np.zeros((H, W, 4), np.float32); g = b.new_page(); g.on('pageerror', lambda e: print('XATO', e)); g.on('console', lambda m: print(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); g.goto(f'http://127.0.0.1:{srv.server_port}/tools/ekin.html'); g.wait_for_function('window.ready', timeout=60000); g.set_default_timeout(600000)
            for name, x, y, w, h in parts: sheet[y:y + h, x:x + w] = bleed(down(base64.b64decode(g.evaluate('([c,n,w,h])=>job(c,n,w,h)', [crop, name, w * K, h * K])), w, h))
            g.close(); im = Image.fromarray(np.clip(sheet, 0, 255).astype('uint8'), 'RGBA'); f = f'{OUT}/e_{crop}.webp'; im.save(f, 'WEBP', quality=84, method=6, alpha_quality=90); print(crop, im.size, os.path.getsize(f) // 1024, 'KB', flush=True)
        b.close()
