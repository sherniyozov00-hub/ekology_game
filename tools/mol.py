"""Sigir, tovuq, xo'roz: silliq shakllardan bitta to'r yasaydi. python3 tools/mol.py -> assets/mol.json, keyin node tools/mol.mjs
O'q: x — oldinga, y — chapga, z — tepaga. Rangi oq (1,1,1) joylarga o'yinda jun rangi va dog' tushadi."""
import json
import numpy as np
from skimage.measure import marching_cubes
A = np.array
def rot(ax=0, ay=0, az=0):
    c, s = np.cos, np.sin; X = A([[1, 0, 0], [0, c(ax), -s(ax)], [0, s(ax), c(ax)]]); Y = A([[c(ay), 0, s(ay)], [0, 1, 0], [-s(ay), 0, c(ay)]]); Z = A([[c(az), -s(az), 0], [s(az), c(az), 0], [0, 0, 1]]); return Z @ Y @ X
def ell(c, r, R=np.eye(3)):
    c, r = A(c, float), A(r, float)
    def f(P): q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / np.square(r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
    return f
def cone(a, b, ra, rb):
    a, b = A(a, float), A(b, float); d = b - a
    def f(P): t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return f
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def surface(parts, lo, hi, step, bump=None, soft=.012):
    """parts: (funksiya, silliqlik, rang)"""
    ax = [np.arange(l, h, step) for l, h in zip(lo, hi)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32); D = None
    for f, k, _ in parts: d = f(P); D = d if D is None else smin(D, d, k)
    if bump: D = D + bump(P)
    v, t, _, _ = marching_cubes(D, 0, spacing=(step,) * 3); v = v + A(lo); C = A([c for _, _, c in parts]); E = np.stack([f(v[:, None, :].astype(np.float32))[:, 0] for f, _, _ in parts], 1); w = np.exp(-np.maximum(E - E.min(1, keepdims=True), 0) / soft); w /= w.sum(1, keepdims=True); return v, t[:, ::-1], w @ C
def pack(v, t, c): return {'p': np.round(np.stack([-v[:, 1], v[:, 2], v[:, 0]], 1), 4).ravel().tolist(), 'i': t.ravel().tolist(), 'c': np.round(c, 3).ravel().tolist()}
out = {}
# ---------- Sog'in sigir ----------
W, PINK, HOOF, DARK = [1, 1, 1], [.62, .33, .27], [.05, .04, .032], [.02, .017, .015]
p = [(ell((.0, 0, .98), (.82, .34, .37)), .1, W), (ell((-.12, 0, .87), (.6, .36, .34)), .2, W), (ell((.5, 0, .98), (.34, .27, .41)), .2, W), (ell((.62, 0, .8), (.2, .2, .2)), .16, W),
     (ell((-.62, 0, 1.08), (.3, .27, .29)), .2, W), (cone((.55, 0, 1.31), (-.72, 0, 1.3), .07, .08), .16, W), (ell((.47, 0, 1.33), (.2, .1, .1)), .14, W),
     (cone((.66, 0, 1.13), (1.02, 0, 1.31), .245, .16), .18, W), (ell((.86, 0, .98), (.2, .045, .2), rot(ay=-.5)), .12, W)]
for s in (-1, 1):
    p += [(ell((-.5, s * .22, 1.27), (.1, .07, .06)), .12, W), (ell((-.86, s * .13, 1.2), (.06, .06, .06)), .12, W)]   # tos suyaklari
    # old oyoq: yelka, bilak, tizza, to'piq, tuyoq
    p += [(ell((.48, s * .19, .92), (.17, .1, .28)), .14, W), (cone((.49, s * .19, .78), (.5, s * .18, .45), .105, .062), .1, W), (ell((.505, s * .18, .42), (.066, .06, .075)), .05, W), (cone((.5, s * .18, .4), (.505, s * .18, .14), .046, .043), .04, W), (ell((.512, s * .18, .12), (.056, .052, .05)), .04, W), (cone((.52, s * .18, .055), (.535, s * .18, .02), .056, .066), .02, HOOF)]
    # orqa oyoq: son, boldir, tirsak, to'piq, tuyoq
    p += [(ell((-.6, s * .17, .88), (.24, .13, .33)), .16, W), (cone((-.6, s * .19, .68), (-.76, s * .18, .47), .115, .06), .12, W), (ell((-.765, s * .18, .455), (.062, .05, .075)), .05, W), (cone((-.76, s * .18, .43), (-.7, s * .18, .14), .048, .043), .04, W), (ell((-.69, s * .18, .12), (.056, .052, .05)), .04, W), (cone((-.68, s * .18, .055), (-.665, s * .18, .02), .056, .066), .02, HOOF)]
# yelin va emchaklar
p += [(ell((-.4, 0, .6), (.23, .19, .17)), .08, PINK)] + [(cone((x, s * .085, .46), (x, s * .09, .385), .024, .017), .03, PINK) for x in (-.47, -.32) for s in (-1, 1)]
p += [(cone((-.88, 0, 1.26), (-.99, 0, 1.0), .034, .026), .06, W), (cone((-.99, 0, 1.0), (-1.0, 0, .62), .025, .018), .03, W)]
# bosh: peshana, burun, jag', tumshuq
p += [(ell((1.13, 0, 1.4), (.15, .125, .13), rot(ay=.7)), .1, W), (cone((1.17, 0, 1.36), (1.42, 0, 1.12), .115, .082), .07, W), (ell((1.2, 0, 1.23), (.12, .09, .1), rot(ay=.8)), .08, W), (ell((1.455, 0, 1.085), (.075, .088, .07), rot(ay=.75)), .035, PINK)]
v, t, c = surface(p, [-1.12, -.5, -.06], [1.62, .5, 1.62], .024); print('sigir', len(t)); out['cow'] = pack(v, t, c)
# quloq, shox, ko'z, burun teshigi, dum popugi, qo'ng'iroqli tasma, quloq belgisi — dog' tushmaydigan alohida qism
q = []
for s in (-1, 1):
    q += [(ell((1.06, s * .225, 1.385), (.026, .125, .062), rot(ax=s * -.32, az=s * .3)), .01, [.07, .05, .04]), (ell((1.083, s * .23, 1.383), (.014, .092, .038), rot(ax=s * -.32, az=s * .3)), .004, [.5, .3, .25])]
    q += [(cone((1.07, s * .085, 1.5), (1.09, s * .165, 1.575), .03, .022), .02, [.5, .42, .3]), (cone((1.09, s * .165, 1.575), (1.14, s * .175, 1.655), .022, .007), .02, [.16, .13, .1])]
    q += [(ell((1.225, s * .108, 1.375), (.03, .022, .026)), .004, DARK), (ell((1.505, s * .042, 1.1), (.02, .018, .014)), .004, [.1, .05, .045])]
q += [(ell((-1.0, 0, .52), (.042, .042, .13)), .03, [.09, .07, .06])]
q += [(ell((1.02, .315, 1.36), (.008, .036, .036)), .002, [.9, .62, .03]), (ell((1.02, -.315, 1.36), (.008, .036, .036)), .002, [.9, .62, .03])]
v, t, c = surface(q, [-1.1, -.42, .36], [1.58, .42, 1.7], .0165, soft=.006); print('sigir mayda', len(t)); out['cow_skin'] = pack(v, t, c)
# ---------- Tovuq va xo'roz: uch barobar katta yasaladi, o'yinda kichraytiriladi ----------
def bird(cock):
    Y, RED = [.85, .47, .05], [.72, .02, .015]; k = 1.12 if cock else 1; b = [(ell((0, 0, .74), (.5, .33, .33), rot(ay=-.12)), .1, W), (ell((.24, 0, .72), (.31, .29, .33)), .16, W), (ell((-.3, 0, .84), (.3, .24, .24), rot(ay=.4)), .16, W), (cone((.3, 0, .92), (.46, 0, 1.24 * k), .22, .12), .16, W), (ell((.5, 0, 1.33 * k), (.14, .12, .13)), .07, W)]
    if cock: b += [(ell((-.6 - i * .07, y, 1.12 + z), (.36, .045, .1), rot(ay=.95 - i * .28)), .05, [.025, .06, .05]) for i, (y, z) in enumerate(((0, .12), (.05, .06), (-.05, .03), (0, -.06)))]
    else: b += [(ell((-.58, y, 1.02), (.27, .05, .12), rot(ay=.85)), .06, [.93, .9, .86]) for y in (-.05, .05)]
    for s in (-1, 1): b += [(ell((-.05, s * .29, .77), (.36, .07, .2), rot(ay=.12, az=s * .08)), .025, [.86, .84, .8]), (ell((.02, s * .13, .46), (.12, .09, .15)), .08, W)]
    v, t, c = surface(b, [-1.15, -.45, .28], [.75, .45, 1.8], .03, soft=.02)
    h = [(cone((.6, 0, 1.33 * k), (.74, 0, 1.29 * k), .05, .012), .01, Y), (ell((.6, 0, 1.18 * k), (.045, .04, .075 * k)), .01, RED)] + [(ell((.5 - i * .065, 0, 1.47 * k + (.03 if i == 1 else 0) - i * .006), (.055, .024, .085 * (1.35 if cock else .8)), rot(ay=-.25 * i)), .02, RED) for i in range(-1, 3)]
    for s in (-1, 1):
        h += [(ell((.555, s * .105, 1.36 * k), (.028, .02, .028)), .002, DARK), (cone((.02, s * .14, .42), (.0, s * .14, .05), .034, .026), .01, Y), (cone((0, s * .14, .035), (-.12, s * .14, .02), .024, .014), .01, Y)] + [(cone((0, s * .14, .035), (.17, s * (.14 + a), .02), .024, .014), .01, Y) for a in (-.075, 0, .075)]
    v2, t2, c2 = surface(h, [-.2, -.3, -.02], [.8, .3, 1.95], .0175, soft=.006); return pack(v, t, c), pack(v2, t2, c2), len(t), len(t2)
out['hen'], out['hen_skin'], a, b = bird(False); print('tovuq', a, b); out['cock'], out['cock_skin'], a, b = bird(True); print("xo'roz", a, b)
json.dump(out, open('assets/mol.json', 'w'))
