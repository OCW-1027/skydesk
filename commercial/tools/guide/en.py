"""영어판 촬영: python3 en.py <화면> — spec_<화면>.py의 한국어 글을 en/lit.json의 영어로 바꿔 그대로 실행.
en/lit.json = 말 · 넣는 글(정확히 같은 것) · en/data.json = 화면에 보이는 가상 자료"""
import ast, io, json, os, re, sys, tokenize
H = os.path.dirname(os.path.abspath(__file__)); g = sys.argv[1]; sys.path.insert(0, H)
DAT = json.load(open(H + '/en/data.json')); SEL = json.load(open(H + '/en/sel.json')); HT = re.compile(r'(has-text\("|text-is\("|text="?)([^"]+)')
def sel(s): return HT.sub(lambda m: m[1] + (SEL.get(m[2]) or LIT.get(m[2]) or DAT.get(m[2]) or m[2]), s)
LIT = json.load(open(H + '/en/lit.json')); K = re.compile('[가-힣]'); src = open(f'{H}/spec_{g}.py').read(); miss = []; o = []; end = (1, 0); lines = src.splitlines(True)
FM = getattr(tokenize, 'FSTRING_MIDDLE', -1); toks = list(tokenize.generate_tokens(io.StringIO(src).readline)); first = True; out = []; pos = 0
off = [0]
for l in lines: off.append(off[-1] + len(l))
at = lambda p: off[p[0] - 1] + p[1]
for t in toks:
    if t.type not in (tokenize.STRING, FM) or not K.search(t.string): continue
    a, b = at(t.start), at(t.end)
    if first: first = False; continue
    if t.type == FM: v = LIT.get(t.string); r = v.replace("'", "\\'") if v is not None else None
    else: s = ast.literal_eval(t.string); v = LIT.get(s) if s in LIT else sel(s) if HT.search(s) and sel(s) != s else None; r = repr(v) if v is not None else None
    if r is None: miss.append(t.string); continue
    out.append((a, b, r))
for a, b, r in reversed(out): src = src[:a] + r + src[b:]
if '--miss' in sys.argv: print(json.dumps(miss, ensure_ascii=False)); raise SystemExit
sys.argv = [f'spec_{g}.py', 'en']; exec(compile(src, f'spec_{g}.py(en)', 'exec'), {'__name__': '__main__', '__file__': f'{H}/spec_{g}.py'})
