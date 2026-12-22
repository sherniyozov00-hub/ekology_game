"""Ot (foydalanuvchi modeli, assets/black-horse.glb) va qo'yni silliq bitta to'rga aylantiradi: python3 tools/animals.py -> assets/animals.json
Qismlar yumshoq birlashadigan maydonga aylantiriladi, so'ng undan sirt olinadi."""
import json, re, struct, sys
import numpy as np
from skimage.measure import marching_cubes
def glb(p):
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; T = {5120: 'i1', 5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); x = np.frombuffer(b, T[a['componentType']], a['count'] * c, o).reshape(-1, c).astype(float); return x / 255 if a['componentType'] == 5121 and a.get('normalized') else x
    for m in j['meshes']:
        p = m['primitives'][0]; yield m['name'], acc(p['attributes']['POSITION']), acc(p['indices']).astype(int).reshape(-1, 3), acc(p['attributes']['COLOR_0'])[0][:3]
lin = lambda c: np.where(np.asarray(c) <= .04045, np.asarray(c) / 12.92, ((np.asarray(c) + .055) / 1.055) ** 2.4)
def ell(P, c, r, R=np.eye(3)):
    q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / np.square(r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def cone(P, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def fit(V):
    c = (V.min(0) + V.max(0)) / 2 if len(V) > 100 else V.mean(0); u, s, w = np.linalg.svd(V - V.mean(0), full_matrices=False); R = w.T; q = (V - c) @ R; return c, np.abs(q).max(0), R
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def surface(parts, lo, hi, step, bump=None):
    """parts: (funksiya, silliqlik, rang)"""
    ax = [np.arange(l, h, step) for l, h in zip(lo, hi)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32); D = None; best = None
    for i, (f, k, _) in enumerate(parts): d = f(P); best = d.copy() if D is None else best; D = d if D is None else smin(D, d, k)
    if bump: D = D + bump(P)
    v, t, _, _ = marching_cubes(D, 0, spacing=(step,) * 3); v = v + np.array(lo); C = np.array([c for _, _, c in parts]); E = np.stack([f(v[:, None, :].astype(np.float32))[:, 0] for f, _, _ in parts], 1); w = np.exp(-np.maximum(E - E.min(1, keepdims=True), 0) / .02); w /= w.sum(1, keepdims=True); return v, t[:, ::-1], w @ C
out = {}
# ---------- Ot ----------
parts, extra = [], []; COAT, HOOF, DARK = [1, 1, 1], [.1, .085, .07], [.12, .11, .1]; LEG = {'front_near': -.2, 'front_far': .2, 'hind_near': -.21, 'hind_far': .21}; MID = {}
src = list(glb('assets/black-horse.glb'))
for n, V, F, c in src:
    for k in LEG:
        if n.startswith(k): MID.setdefault(k, []).append(V[:, 1])
for n, V, F, c in src:
    base = re.sub(r'_\d+$', '', n)
    for k, y in LEG.items():
        if n.startswith(k): V = V.copy(); V[:, 1] += y - np.concatenate(MID[k]).mean() + (0 if 'upper' not in n else 0)
    if re.match('mane|forelock|tail|halter|eye_glint|nostril|eye_socket', n): extra.append((base, V, F, c)); continue
    q, r, R = fit(V)
    if re.search('upper|cannon|neck_core|face_bridge|^ear', n):
        t = (V - q) @ R[:, 0]; hi, lo_ = V[t > t.max() * .6], V[t < t.min() * .6]; a, b = hi.mean(0), lo_.mean(0); ra, rb = [np.linalg.norm((s - m) - ((s - m) @ R[:, 0])[:, None] * R[:, 0], axis=1).mean() for s, m in ((hi, a), (lo_, b))]
        parts.append((lambda P, a=a, b=b, ra=ra, rb=rb: cone(P, a, b, max(ra, .02), max(rb, .02)), .06 if 'cannon' in n or n.startswith('ear') else .08 if 'face' in n else .22, COAT)); print(n, a.round(2), b.round(2), round(ra, 2), round(rb, 2))
    else: parts.append((lambda P, q=q, r=r, R=R: ell(P, q, r, R), .05 if 'hoof' in n else .1 if re.search('knee|fetlock', n) else .06 if re.match('head|cheek|muzzle', n) else .2, HOOF if 'hoof' in n else COAT))
v, t, c = surface(parts, [-1.45, -.6, -.06], [2, .6, 3.35], .03); ex = {}
for b, V, F, col in extra: ex.setdefault(b, []).append((V, F, col))
print({k: (len(x), np.concatenate([a for a, _, _ in x]).min(0).round(2).tolist(), np.concatenate([a for a, _, _ in x]).max(0).round(2).tolist(), x[0][2].round(2).tolist()) for k, x in ex.items()}, 'ot', len(t))
def pack(v, t, c): return {'p': np.round(np.stack([-v[:, 1], v[:, 2], v[:, 0]], 1), 4).ravel().tolist(), 'i': t.ravel().tolist(), 'c': np.round(c, 3).ravel().tolist()}
out['horse'] = pack(v, t, c); hair = [], [], []; o = 0
for b, L in ex.items():
    for V, F, col in L:
        if b in ('eye_socket', 'eye_glint', 'nostril'): # mayda shar: 8 burchakli shakl yetadi
            q, r = (V.min(0) + V.max(0)) / 2, (V.max(0) - V.min(0)) / 2; V = q + r * np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]); F = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
        elif b in ('mane_strand', 'forelock', 'tail_strand'): m = V.mean(0); V = m + (V - m) * ([1.25, 2.2, 1.7] if b != 'tail_strand' else [1.5, 1.5, 1.25]) + ([-.04, 0, .05] if b != 'tail_strand' else [0, 0, -.03])
        elif b.startswith('halter'): V = V * [1, 1.06, 1] + [.012, 0, 0]
        hair[0].append(V); hair[1].append(F + o); hair[2].append(np.tile(lin(col), (len(V), 1))); o += len(V)
out['horse_hair'] = pack(np.concatenate(hair[0]), np.concatenate(hair[1]), np.concatenate(hair[2])); print('yol va dum', len(np.concatenate(hair[1])))
# ---------- Qo'y: jun g'ovak-g'ovak, bosh va oyoqlar silliq ----------
W, S = [1, 1, 1], [.2, .16, .13]; w = [((0, 0, .72), (.56, .33, .34)), ((-.3, 0, .74), (.33, .32, .34)), ((.32, 0, .74), (.31, .3, .32)), ((.5, 0, .9), (.2, .2, .22)), ((.68, 0, 1.13), (.1, .13, .09))]
wool = [(lambda P, c=c, r=r: ell(P, np.array(c), np.array(r)), .14, W) for c, r in w]; wool.append((lambda P: cone(P, (-.6, 0, .82), (-.67, 0, .55), .07, .05), .08, W)); rg = np.random.default_rng(4); K = rg.uniform([-.8, -.5, .2], [.95, .5, 1.35], (420, 3))
def curl(P):
    s = P.reshape(-1, 3); d = np.full(len(s), 9.)
    for q in range(0, len(s), 60000): d[q:q + 60000] = np.sqrt(((s[q:q + 60000, None] - K[None]) ** 2).sum(-1).min(1))
    return (np.minimum(d, .11) * .42 - .025).reshape(P.shape[:-1])
v, t, c = surface(wool, [-.85, -.5, .25], [.95, .5, 1.35], .026, curl); q = np.sqrt(((v[:, None] - K[None]) ** 2).sum(-1).min(1)); c = c * (1.04 - np.minimum(q, .11) * 2.6)[:, None]; out['sheep'] = pack(v, t, c); print("qo'y juni", len(t))
b = [(lambda P: cone(P, (.62, 0, 1.0), (.93, 0, .86), .115, .075), .06, S), (lambda P: ell(P, np.array([.93, 0, .85]), np.array([.08, .07, .06])), .05, [.32, .25, .2])]
for s in (-1, 1): b.append((lambda P, s=s: cone(P, (.66, s * .1, 1.04), (.62, s * .27, .97), .045, .02), .03, S)); b.append((lambda P, s=s: ell(P, np.array([.77, s * .09, 1.0]), np.array([.022, .014, .022])), .005, [.02, .02, .02]))
for x in (-.36, .36):
    for s in (-1, 1): b += [(lambda P, x=x, s=s: cone(P, (x, s * .17, .6), (x - .01, s * .17, .09), .062, .036), .03, S), (lambda P, x=x, s=s: ell(P, np.array([x + .015, s * .17, .035]), np.array([.055, .042, .04])), .03, [.05, .045, .04])]
v, t, c = surface(b, [-.5, -.35, -.02], [1.08, .35, 1.2], .02); out['sheep_skin'] = pack(v, t, c); print("qo'y terisi", len(t))
json.dump(out, open('assets/animals.json', 'w'))
