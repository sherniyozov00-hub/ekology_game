"""Tugma rasmlari va uzoqdagi daraxtlarning yon rasmini o'yinning o'zidan olib, src/pics.json ga yozadi.
Model, vosita yoki daraxt ko'rinishi o'zgarsa qayta ishga tushiriladi:
  npx vite build && npx vite preview --port 4199   (boshqa oynada)
  python3 tools/pics.py && npx vite build"""
import base64, io, json, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
def webp(url, size=None, q=86, a=92, k=1):
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
    if size: im = im.resize(size, Image.LANCZOS)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=a); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else '/usr/bin/google-chrome', args=ARGS); g = b.new_page(viewport={'width': 844, 'height': 390})
    g.goto('http://localhost:4199/#bake'); g.wait_for_function('window.G', timeout=170000); g.evaluate('G.icons')
    icon, side = g.evaluate('G.out'), g.evaluate("Object.fromEntries(Object.entries(G.forest.side).map(([k, c]) => [k, c.toDataURL()]))"); b.close()
assert not [k for k, v in icon.items() if v.startswith('data:image/svg')], 'hamma rasm olinmadi'
out = {'icon': {k: webp(v, (270, 225)) for k, v in icon.items()}, 'side': {k: webp(v, None, 62, 62, 0.6 if k.startswith('buta') else 0.85 if k.startswith('tol') else 1) for k, v in side.items()}}
json.dump(out, open('src/pics.json', 'w'), separators=(',', ':'))
print({k: (len(v), sum(map(len, v.values())) // 1024) for k, v in out.items()}, 'KB')
