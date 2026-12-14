from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path('/home/ubuntu/upload/file_00000000c02c820e9825c089874ecc35.png')
OUT = ROOT / 'assets' / 'enemies'
ATLAS_COPY = OUT / 'reference-atlas.png'

# Bounding boxes were chosen around each figure in the supplied 887x591 atlas.
# The top row contains common enemies; the lower row contains the five bosses.
BOXES = {
    'goblin': (0, 42, 142, 278),
    'skeleton': (132, 42, 285, 278),
    'spider': (270, 42, 432, 278),
    'orc': (415, 42, 594, 278),
    'demon': (560, 42, 748, 278),
    'knight': (718, 42, 887, 278),
    'lich': (0, 286, 190, 591),
    'spiderQueen': (165, 286, 370, 591),
    'warlord': (345, 286, 555, 591),
    'archdemon': (520, 286, 738, 591),
    'fallenKing': (710, 286, 887, 591),
}


def remove_black(im):
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            v = max(r, g, b)
            if v <= 8:
                a = 0
            elif v < 28:
                a = int((v - 8) / 20 * 255)
            else:
                a = 255
            px[x, y] = (r, g, b, a)
    bbox = im.getchannel('A').getbbox()
    return im.crop(bbox) if bbox else Image.new('RGBA', (1, 1), (0, 0, 0, 0))


def make_asset(source, box):
    crop = remove_black(source.crop(box))
    # Standard transparent canvas; Enemy.draw applies gameplay scale and shadow.
    max_w, max_h = 128, 128
    scale = min(max_w / crop.width, max_h / crop.height)
    crop = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))), Image.Resampling.NEAREST)
    canvas = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    canvas.alpha_composite(crop, ((160 - crop.width) // 2, 160 - crop.height - 8))
    return canvas


def main():
    source = Image.open(SOURCE).convert('RGB')
    OUT.mkdir(parents=True, exist_ok=True)
    source.save(ATLAS_COPY, optimize=True)
    for key, box in BOXES.items():
        target = OUT / f'{key}.png'
        make_asset(source, box).save(target, optimize=True)
        print(target.relative_to(ROOT))


if __name__ == '__main__':
    main()
