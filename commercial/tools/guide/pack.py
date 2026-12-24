"""도움말 제작 도구 ④ — 찍은 그림을 webp로, 영상 · 표지 · 시각표와 함께 guide_media/<언어>/<화면>/ 에 모음. python3 pack.py <화면> [ko|en]"""
import glob, json, os, shutil, sys
from PIL import Image
from rec import OUT, ROOT
gid, lang = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'ko'; s, d = f'{OUT}/{gid}/{lang}', f'{ROOT}/guide_media/{lang}/{gid}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d); F = {}
for f in sorted(glob.glob(s + '/fig/*.png')):
    n = os.path.basename(f)[:-4]; i = Image.open(f).convert('RGB'); i.thumbnail((860, 1600) if n.endswith('_m') else (1500, 1500), Image.LANCZOS); i.save(f'{d}/{n}.webp', quality=80, method=6); F[n] = [i.width, i.height]
json.dump(F, open(d + '/figs.json', 'w'))
for a, b in ((f'{gid}_{lang}.mp4', 'video.mp4'), ('poster.webp', 'poster.webp'), ('times.json', 'times.json')):
    if os.path.exists(f'{s}/{a}'): shutil.copy(f'{s}/{a}', f'{d}/{b}')
print(gid, lang, len(F), '그림', round(sum(os.path.getsize(x) for x in glob.glob(d + '/*')) / 1e6, 2), 'MB')
