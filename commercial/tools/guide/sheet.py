"""찍은 그림을 한 장에 모아 눈으로 확인: python3 sheet.py <화면> [ko|en] → /tmp/k/sheet_<화면>_{pc,m}.png"""
import glob, os, sys
from PIL import Image, ImageDraw
from rec import OUT
g, l = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'ko'; F = sorted(glob.glob(f'{OUT}/{g}/{l}/fig/*.png'))
for k, w, n in (('pc', 700, 3), ('m', 300, 6)):
    C = [[] for _ in range(n)]; H = [0] * n
    for f in [x for x in F if x.endswith('_m.png') == (k == 'm')]:
        i = Image.open(f).convert('RGB'); s = min(1, w / i.width * (1 if i.width > w else 1)); i = i.resize((int(i.width * s), int(i.height * s)), Image.LANCZOS); c = H.index(min(H)); C[c].append((H[c], i, os.path.basename(f)[:-4])); H[c] += i.height + 26
    if not max(H): continue
    o = Image.new('RGB', (n * (w + 12), max(H)), '#889'); d = ImageDraw.Draw(o)
    for c, L in enumerate(C):
        for y, i, t in L: d.text((c * (w + 12) + 4, y + 6), t, fill='white'); o.paste(i, (c * (w + 12), y + 24))
    o.save(f'/tmp/k/sheet_{g}_{k}.png')
