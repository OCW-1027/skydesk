"""도움말 제작 도구 ③ 글 — src/guide/<언어>/<화면>.md → dist/web/assets/guide/<언어>/<화면>.js · index.js
그림 · 영상은 guide_media/<언어>/<화면>/ 에 있고 저장소에는 public/assets/guide 에만 둠.
쓰는 법: @fig 이름 · 「1) 」 그림 번호 · 「1. 」 따라 하기 · @tbl 표(칸은 |) · @tip @warn @ok 상자 · ### 작은 제목 · ?? 질문 · 「화면 글자」 · **강조**"""
import glob, html, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MED = ROOT + '/guide_media'
NOV = set(open(ROOT + '/tools/guide/novideo.txt').read().split()) if os.path.exists(ROOT + '/tools/guide/novideo.txt') else set()
def inl(t):
    t = html.escape(t, quote=False); t = re.sub(r'「([^」]+)」', r'<b class="hgk">\1</b>', t); return re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
def body(L, gid, lang, figs, err):
    o = []; i = 0; step = 0
    BOX = {'tip': ('알아 두기', 'Good to know'), 'warn': ('주의', 'Caution'), 'ok': ('이렇게 되면 맞습니다', 'You should see')}
    while i < len(L):
        l = L[i].rstrip(); i += 1
        if not l: continue
        if l.startswith('### '): o.append(f'<h3>{inl(l[4:])}</h3>'); step = 0
        elif l.startswith('@fig '):
            n = l[5:].strip(); f = figs.get(n)
            if not f: err.append(f'{gid}: 그림 {n} 없음'); continue
            m = figs.get(n + '_m'); o.append(f'<button class="hgfig" data-hgz{f" style='--w:{round(f[0] * .62)}px'" if f[0] < 1200 else ""}><picture>{f"""<source media="(max-width:700px)" data-s="{lang}/{gid}/{n}_m.webp" width="{m[0]}" height="{m[1]}">""" if m else ""}<img data-s="{lang}/{gid}/{n}.webp" width="{f[0]}" height="{f[1]}" alt="{{alt}}" loading="lazy"></picture></button>')
        elif re.match(r'\d+\) ', l):
            R = [l]
            while i < len(L) and re.match(r'\d+\) ', L[i]): R.append(L[i].rstrip()); i += 1
            o.append('<ol class="hgmk">' + ''.join(f'<li><i>{r.split(") ", 1)[0]}</i><span>{inl(r.split(") ", 1)[1])}</span></li>' for r in R) + '</ol>')
        elif re.match(r'\d+\. ', l):
            R = [l]
            while i < len(L) and re.match(r'\d+\. ', L[i]): R.append(L[i].rstrip()); i += 1
            s = int(l.split('.')[0]); o.append(f'<ol class="hgst" start="{s}" style="counter-reset:g {s - 1}">' + ''.join(f'<li>{inl(r.split(". ", 1)[1])}</li>' for r in R) + '</ol>')
        elif l == '@tbl':
            R = []
            while i < len(L) and '|' in L[i]: R.append(L[i].rstrip().split('|')); i += 1
            w = len(R[0]); bad = [r for r in R if len(r) != w]
            if bad: err.append(f'{gid}: 표 칸 수 {bad[0]}')
            o.append(f'<table class="hgt{" hgt3" if w > 2 else ""}"><thead><tr>' + ''.join(f'<th>{inl(c)}</th>' for c in R[0]) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td data-th="{html.escape(R[0][k])}">{inl(c)}</td>' for k, c in enumerate(r)) + '</tr>' for r in R[1:]) + '</tbody></table>')
        elif re.match(r'@(tip|warn|ok) ', l): k, t = l[1:].split(' ', 1); o.append(f'<p class="hgb {k}"><b>{BOX[k][lang == "en"]}</b>{inl(t)}</p>')
        elif l.startswith('?? '):
            a = []
            while i < len(L) and L[i].strip() and not L[i].startswith('?? '): a.append(L[i].rstrip()); i += 1
            o.append(f'<details class="hgq"><summary>{inl(l[3:])}</summary><p>{inl(" ".join(a))}</p></details>')
        elif l.startswith('@'): err.append(f'{gid}: 모르는 표시 {l}')
        else: o.append(f'<p>{inl(l)}</p>')
    return ''.join(o)
def main(dst):
    err = []
    for lang in sorted(os.listdir(ROOT + '/src/guide')):
        ix = {}; d = f'{dst}/{lang}'; os.makedirs(d, exist_ok=True)
        for f in sorted(glob.glob(f'{ROOT}/src/guide/{lang}/*.md')):
            gid = os.path.basename(f)[:-3]; T = open(f, encoding='utf8').read().split('\n## '); H = T[0].split('\n'); m = {'t': H[0][2:].strip()}
            for l in H[1:]:
                k = re.match(r'(\w+): (.*)', l)
                if k: m[k[1]] = k[2]
            md = f'{MED}/{lang}/{gid}'; figs = json.load(open(md + '/figs.json')) if os.path.exists(md + '/figs.json') else {}; tm = json.load(open(md + '/times.json')) if os.path.exists(md + '/times.json') and gid not in NOV else {}   # NOV = 새 영상을 아직 저장소(R2)에 올리지 못한 화면. 올린 뒤 novideo.txt에서 뺌
            LS = []; qa = ''; used = set()
            for s in T[1:]:
                a, *b = s.split('\n'); p = [x.strip() for x in a.split('|')]; h = body(b, gid, lang, figs, err).replace('{alt}', html.escape(p[1])); used |= set(re.findall(r'/([\w-]+)\.webp', h))
                if p[0] == 'qa': qa = h
                else: LS.append({'k': p[0], 't': p[1], 'm': int(p[2]), 'at': tm.get('at', {}).get(p[0]), 'h': h})
            un = [n for n in figs if n not in used and not n.endswith('_m')]
            if un: print(f'  {gid}: 쓰지 않은 그림 {un}')
            G = {'t': m['t'], 'lead': inl(m['lead']), 'who': inl(m.get('who', '')), 'before': inl(m.get('before', '')), 'goal': [inl(x.strip()) for x in m.get('goal', '').split('|') if x.strip()], 'len': tm.get('len', 0), 'L': LS, 'qa': qa}
            open(f'{d}/{gid}.js', 'w', encoding='utf8').write(f'(window.GUIDE=window.GUIDE||{{}})[{json.dumps(lang + "/" + gid)}]=' + json.dumps(G, ensure_ascii=False, separators=(',', ':')) + ';\n')
            pl = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h))).strip()
            ix[gid] = {'t': m['t'], 'lead': pl(inl(m['lead'])), 'len': tm.get('len', 0), 'L': [[x['k'], x['t'], x['m'], pl(x['h'])] for x in LS], 'q': pl(qa)}
        open(f'{d}/index.js', 'w', encoding='utf8').write(f'(window.GUIDEIX=window.GUIDEIX||{{}})[{json.dumps(lang)}]=' + json.dumps(ix, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('guide', lang, len(ix), '화면', sum(len(v['L']) for v in ix.values()), '강')
    if err: raise SystemExit('\n'.join(err))
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else ROOT + '/dist/web/assets/guide')
