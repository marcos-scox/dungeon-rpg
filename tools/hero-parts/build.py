"""Gera js/render/hero-parts.js: o mapa de pecas (cabelo, elmo, capa, peito, calcas, botas, pele) de cada heroi.

As folhas sao imagens prontas, sem camadas. Aqui cada pose recebe regioes (caixas x0,y0,x1,y1 ou poligonos)
e uma regra de cor; o resultado e um numero de peca por pixel, compactado em RLE.
Uso: python3 tools/hero-parts/build.py [pasta-de-previas]   (precisa de Pillow e numpy)
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
W, H = 76, 82
HAIR, HAT, CAPE, CHEST, LEGS, BOOTS, SKIN = range(1, 8)
from regions import REGIONS

def shape(regs):
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    for r in regs:
        if len(r) == 4 and not isinstance(r[0], tuple): d.rectangle(r, fill=1)
        else: d.polygon(r, fill=1, outline=1)
    return np.array(im)

def frame(px, spec, race):
    r, g, b, a = [px[..., i].astype(float) for i in range(4)]
    mx, mn = np.max(px[..., :3], 2).astype(float), np.min(px[..., :3], 2).astype(float)
    v, s = mx / 255, (mx - mn) / np.maximum(mx, 1)
    d = np.maximum(mx - mn, 1)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    solid = (a > 40) & (v > 0.13)
    warm = (h < 52) & (s > 0.36)
    rules = {
        'any': solid, 'cool': solid & ~(warm & (v > 0.35)), 'orange': solid & (h < 34) & (s > 0.62),
        'white': solid & (s < 0.36) & ~((race == 'elf') & (h < 50) & (s > 0.1)), 'mix': solid & ((s < 0.42) | ((h < 30) & (s > 0.62))),
        'dark': solid & (v < 0.52) & ~((s > 0.45) & (v > 0.3)),
    }
    skin = solid & ((h > 48) & (h < 100) & (s > 0.4) & (v > 0.42) if race == 'troll' else (h > 4) & (h < (46 if race == 'ogre' else 34)) & (s > 0.2) & (s < (0.72 if race == 'ogre' else 0.6)) & (v > 0.58))
    if 'arms' in spec: skin = skin | shape(spec['arms']) & solid & (h < 40) & (s < 0.62) & (v > 0.5)
    # so areas cheias contam como pele: fivelas e frisos finos ficam com a cor original
    near = lambda m: sum(np.roll(np.roll(m.astype(int), i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1))
    skin = skin & (near(skin & (near(skin) >= 6)) > 0)
    out = np.zeros((H, W), np.uint8); free = np.ones((H, W), bool)
    free &= ~shape(spec.get('weapon', []))
    def put(part, m):
        nonlocal free
        m = m & free; out[m] = part; free &= ~m
    face = shape(spec['face']) if 'face' in spec else np.zeros((H, W), bool)
    row = np.arange(H)[:, None] * np.ones((1, W)); brow = row >= (np.flatnonzero(face.any(1))[0] + 6 if face.any() else 99)
    put(SKIN, shape(spec.get('ears', [])) & solid & (((h < 45) | (h > 340)) & (s > 0.12) & (v > 0.35) if race != 'troll' else (h > 40) & (h < 130) & (v > 0.3)))
    if race == 'elf': free &= ~(face & solid & (h < 50) & (s > 0.04)) | False
    pale = face & solid & ~free
    put(HAIR, shape(spec.get('hair', [])) & rules[spec.get('hr', 'any')] & ~((skin | face & brow) & (spec.get('hr') == 'dark')))
    put(HAT, shape(spec.get('hat', [])) & rules[spec.get('hatr', 'cool')])
    put(CAPE, shape(spec.get('cape', [])) & rules[spec.get('cr', 'any')])
    free |= pale & (out == 0)
    put(SKIN, (face & solid & (v > 0.3) & (s > (0.04 if race == 'elf' else 0.15)) & ((h < 50) if race != 'troll' else (h > 40) & (h < 130))) | skin & (np.arange(H)[:, None] < spec['boot'] - 4))
    y = row; free &= ~face & (y >= 24); lit = v > 0.19   # olhos, chifres e fundo escuro ficam como estao
    put(BOOTS, solid & lit & (y >= spec['boot']))
    red = solid & ((h < 14) | (h > 340)) & (s > 0.6)
    cloth = rules['cool'] | red
    put(LEGS, cloth & lit & (y >= spec['belt'])); put(CHEST, cloth & (y < spec['belt']))
    # pontos soltos: um pixel cercado por outra peca passa a ser dela
    for _ in range(2):
        n = np.stack([np.roll(out, k, ax) for ax in (0, 1) for k in (1, -1)])
        for p in range(1, 8):
            c = (n == p).sum(0); out[(out != p) & (out > 0) & (c >= 3)] = p
    return out

def rle(m):
    # pares (peca, repeticoes) em base 36: letra a-h = peca 0-7, depois o tamanho
    f = m.ravel(); cut = np.flatnonzero(np.diff(f)) + 1; st = np.r_[0, cut]; ln = np.diff(np.r_[st, f.size])
    return ''.join('abcdefgh'[f[i]].upper() + (np.base_repr(n, 36).lower() if n > 1 else '') for i, n in zip(st, ln))

CLS = {'archer': 'archer', 'knight': 'warrior', 'mage': 'mage'}
COL = [None, (255, 60, 200), (255, 230, 0), (0, 200, 90), (40, 110, 255), (255, 110, 0), (150, 70, 220), (240, 240, 240)]
data = {}
for (race, cls), specs in REGIONS.items():
    im = np.array(Image.open(f'{ROOT}/assets/characters/{race}/{cls}.png').convert('RGBA'))
    full = np.concatenate([frame(im[:, i * W:(i + 1) * W], specs[i], race) for i in range(4)], 1)
    # referencia de brilho e cor tipica de cada peca (mostrada na tela quando a peca esta na cor original)
    lum = im[..., :3] @ np.array([0.3, 0.59, 0.11]); info = {}
    for p in range(1, 8):
        m = full == p
        if m.sum() < 24: full[m] = 0; continue
        L = lum[m]; ref = np.percentile(L, 78); near = m & (np.abs(lum - ref) < 28)
        info[p] = [int(round(max(ref, 30))), '#%02x%02x%02x' % tuple(int(x) for x in np.median(im[near][:, :3], 0))]
    data[f'{race}/{CLS[cls]}'] = [info, rle(full)]
    if len(sys.argv) > 1:
        o = im[..., :3].astype(float) * (im[..., 3:] / 255) + 110 * (1 - im[..., 3:] / 255); q = o.copy()
        for p in range(1, 8): m = full == p; q[m] = np.array(COL[p]) * (0.35 + 0.65 * (lum[m] / 255)[:, None])
        Image.fromarray(np.concatenate([o, q]).astype(np.uint8)).resize((304 * 5, 164 * 5), 0).save(f'{sys.argv[1]}/{race}_{cls}.png')
with open(f'{ROOT}/js/render/hero-parts.js', 'w') as f:
    f.write('/**\n * Mapa de pecas de cada heroi (gerado por tools/hero-parts/build.py; nao editar a mao).\n * Pecas: 1 cabelo, 2 elmo/capuz, 3 capa e ombros, 4 peito, 5 calcas/saia, 6 botas, 7 pele.\n * Cada entrada: [{ peca: [brilho de referencia, cor original] }, mapa em RLE].\n */\nexport const HERO_PARTS = {\n')
    for k, (i, m) in data.items(): f.write(f"  '{k}': [{json.dumps(i)}, '{m}'],\n")
    f.write('};\n')
print(os.path.getsize(f'{ROOT}/js/render/hero-parts.js') // 1024, 'KB', {k: sorted(v[0]) for k, v in data.items()})
