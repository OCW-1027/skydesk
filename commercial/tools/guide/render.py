"""도움말 제작 도구 ② 영상 — rec.py가 남긴 장면 기록을 음성 · 자막 · 움직이는 커서가 있는 영상으로.
python3 render.py <화면> [ko|en] [still 초 …]"""
import hashlib, json, math, os, re, subprocess, sys, wave
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from rec import OUT
W, H, FPS, CAP = 1920, 1080, 30, 88
UH = H - CAP; SPD = 1.03; VOICE = 'F2'
FB, FM = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
NAVY = (22, 35, 49); BLUE = (23, 73, 143)
font = lambda p, s: ImageFont.truetype(p, s, index=1)
SINO = '영일이삼사오육칠팔구'
def small(n):
    o = ''
    for u, m in ((1000, '천'), (100, '백'), (10, '십')):
        q = n // u; o += ('' if q == 1 else SINO[q]) + m if q else ''; n %= u
    return o + (SINO[n] if n else '')
def kint(n):
    n = int(n)
    if not n: return '영'
    o = ''
    for u, m in ((10 ** 8, '억'), (10 ** 4, '만')):
        if n >= u: q = n // u; o += ('' if q == 1 and m == '만' else small(q)) + m; n %= u
    return o + (small(n) if n else '')
NAT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯', '열여섯', '열일곱', '열여덟', '열아홉', '스무']
ABC = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', '에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 제트'.split()))
WORD = {'Liberaura Works': '스카이데스크 웍스', 'Liberaura': '스카이데스크', 'Garrula': '가룰라', 'E-HR': '이에이치알', 'OKR': '오케이알', 'Enter': '엔터', 'Esc': '이에스씨', 'Shift': '시프트', 'Ctrl': '컨트롤', 'Alt': '알트', 'English': '잉글리시', 'Excel': '엑셀', 'Google': '구글', 'YouTube': '유튜브', 'Instagram': '인스타그램', 'SNS': '에스엔에스', 'km': '킬로미터', 'kg': '킬로그램', 'KRW': '원', 'JPY': '엔'}
JA = (('標準報酬', '표준보수', 'standard remuneration'), ('賞与', '상여', 'bonus'), ('年末調整', '연말조정', 'year-end adjustment'))
SYM = {'ko': (('▲▼', '위아래 화살표'), ('▲', '위쪽 화살표'), ('▼', '아래쪽 화살표'), ('✕', '엑스 표시'), ('☆', '별표 '), ('★', '별표 '), ('○○', '아무개'), ('Δ', '델타 '), ('−', '마이너스 '), ('&', ' 앤 '), ('@를', '골뱅이를'), ('@', '골뱅이 ')),
       'en': (('▲▼', 'the up and down arrows'), ('▲', 'the up arrow'), ('▼', 'the down arrow'), ('✕', 'the X'), ('☆', 'the star '), ('★', 'the star '), ('Δ', 'delta '), ('−', 'minus '), ('÷', ' divided by '), ('→', ', then '), (' · ', ', '), ('·', ', '), ('&', ' and '), ('@', 'at '), ('~', ' to '), ('✓', 'the check mark'), ('○○', 'someone'))}
OKC = re.compile(r"[^가-힣A-Za-z0-9 .,?!:;%()'\"/+\-]")
def reading(t, lang):
    for a, k, e in JA: t = t.replace(a, k if lang == 'ko' else e)
    t = re.sub(r'(?<![\d ] )×(?! [\d(가-힣A-Za-z])', '엑스 표시' if lang == 'ko' else 'the X', t) if not re.search(r'\S × \S', t) else t
    if lang != 'ko': t = t.replace('×', ' times ')
    for a, b in SYM[lang]: t = t.replace(a, b)
    if lang != 'ko': return re.sub(r'\s+([.,?!])', r'\1', re.sub(r'\s{2,}', ' ', OKC.sub(' ', re.sub('[“”「」]', '', t.replace('Liberaura', 'Sky Desk').replace('’', "'"))))).strip()
    return re.sub(r'\s+([.,?!])', r'\1', re.sub(r'\s{2,}', ' ', OKC.sub(' ', reading_ko(t)))).strip()
def reading_ko(t, lang='ko'):
    for a, b in WORD.items(): t = re.sub(r'(?<![A-Za-z])' + re.escape(a) + r'(?![A-Za-z])', b, t)
    for a, b in (('「', ''), ('」', ''), ('→', ', '), (' · ', ', '), ('·', ', '), ('%p', ' 퍼센트포인트'), ('%', ' 퍼센트'), ('×', ' 곱하기 '), ('÷', ' 나누기 '), ('+', ' 더하기 '), ('＋', ' 더하기 '), ('(', ', '), (')', ' '), ('✓', ''), ('▶', ''), ('★', '별표')): t = t.replace(a, b)
    t = re.sub(r'(\d),(?=\d{3})', r'\1', t); t = re.sub(r'(\d{4})-(\d\d)-(\d\d)', lambda m: f'{int(m[1])}년 {int(m[2])}월 {int(m[3])}일', t)
    t = re.sub(r'(\d{1,2}):(\d\d)', lambda m: (NAT[int(m[1])] if 0 < int(m[1]) < 13 else kint(m[1])) + ' 시' + (' ' + kint(m[2]) + ' 분' if int(m[2]) else ''), t); t = re.sub(r'(\d+)/(\d+)', r'\1에 \2', t) if 0 else t
    t = re.sub(r'(\d+) ?~ ?(\d+)', r'\1에서 \2', t); t = re.sub(r' ?~ ?', '에서 ', t).replace('/', ' ')
    t = re.sub(r'(\d+)\.(\d+)', lambda m: kint(m[1]) + ' 쩜 ' + ''.join(SINO[int(c)] for c in m[2]), t)
    t = re.sub(r'(\d+) ?(번째|개월|개|명|시간|시(?![가-힣])|곳|가지|장(?![가-힣]{2})|사람|칸|줄|달(?!러)|배|편|건|단계|살|쪽)', lambda m: (NAT[int(m[1])] if 0 < int(m[1]) <= 20 and m[2] not in ('개월', '단계', '배', '쪽') else kint(m[1])) + ' ' + m[2], t).replace('한 번째', '첫 번째')
    t = re.sub(r'(?<![A-Za-z])([A-Z]{2,5}|[A-Z])(?![a-z])', lambda m: ''.join(ABC[c] for c in m[1]), t); t = re.sub(r'\d+', lambda m: kint(m[0]), t); return re.sub(r'\s+([.,?!])', r'\1', re.sub(r'\s{2,}', ' ', re.sub(r'(, )+(?=[.,])', '', t))).strip()
_t = None
def tts(text, lang):
    global _t
    d = OUT + '/tts'; os.makedirs(d, exist_ok=True); r = reading(text, lang); f = f"{d}/{hashlib.md5(f'{VOICE}|{SPD}|{lang}|{r}'.encode()).hexdigest()[:16]}.wav"
    if not os.path.exists(f):
        if _t is None:
            from supertonic import TTS
            _t = TTS(model='supertonic-2'); _t.st = _t.get_voice_style(VOICE)
        w, _ = _t.synthesize(r, voice_style=_t.st, lang=lang, speed=SPD, total_steps=10); _t.save_audio(w, f + '.tmp.wav'); os.replace(f + '.tmp.wav', f)
    w = wave.open(f); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16); return a, sr
ease = lambda t: t * t * (3 - 2 * t)
def cursor():
    s = 4; im = Image.new('RGBA', (44 * s, 60 * s)); d = ImageDraw.Draw(im); P = [(6, 4), (6, 41), (15, 33), (21, 48), (28, 45), (22, 31), (34, 30)]
    d.polygon([(x * s, y * s) for x, y in P], fill=(20, 30, 45, 255)); d.line([(x * s, y * s) for x, y in P + [P[0]]], fill=(255, 255, 255, 255), width=3 * s, joint='curve')
    a = np.array(im.resize((44, 60), Image.LANCZOS)).astype(np.float32); return a[..., :3], a[..., 3:] / 255
CUR = cursor()
def caption(t):
    if not re.search('[가-힣]', t): t = t.replace('「', '“').replace('」', '”')   # 영어 자막은 영어 따옴표
    im = Image.new('RGB', (W, CAP), (255, 255, 255)); d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 2], fill=(203, 211, 221)); s = 38; f = lambda q, s: d.textlength(q, font=font(FM, s))
    if f(t, 34) > W - 90:   # 긴 말은 두 줄
        ws = t.split(' '); k = min(range(1, len(ws)), key=lambda i: abs(f(' '.join(ws[:i]), 30) - f(' '.join(ws[i:]), 30))) if len(ws) > 1 else 1; P = [' '.join(ws[:k]), ' '.join(ws[k:])]; s = 31
        while max(f(p, s) for p in P) > W - 60: s -= 1
        for p, y in zip(P, (26, 64)): d.text((W // 2, y), p, font=font(FM, s), fill=NAVY, anchor='mm')
        return np.array(im)
    while f(t, s) > W - 90: s -= 1
    d.text((W // 2, CAP // 2 + 1), t, font=font(FM, s), fill=NAVY, anchor='mm'); return np.array(im)
def plate(n, t):
    s = 46; m = ImageDraw.Draw(Image.new('RGB', (9, 9))); w = int(m.textlength(t, font=font(FB, s))) + 190; im = Image.new('RGB', (min(w, W - 160), 120), NAVY); d = ImageDraw.Draw(im); d.rectangle([0, 0, 96, 120], fill=(232, 89, 12)); d.text((48, 60), str(n), font=font(FB, 54), fill=(255, 255, 255), anchor='mm'); d.text((136, 61), t, font=font(FB, s), fill=(255, 255, 255), anchor='lm'); return np.array(im)
def card(t, sub, foot):
    im = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(im); x = 210
    d.text((x, 330), 'Liberaura Works', font=font(FB, 34), fill=NAVY); d.rectangle([x, 392, W - x, 395], fill=NAVY)
    d.text((x, 440), t, font=font(FB, 108), fill=NAVY); d.text((x, 606), sub, font=font(FM, 42), fill=(61, 75, 92)); d.text((x, 930), foot, font=font(FM, 26), fill=(125, 139, 155)); return np.array(im)
def plan(J, lang):
    """장면마다 말 길이와 동작 길이를 맞춰 시각표를 만듦"""
    T = 0; out = []; caps = []; aud = []
    for sc in J['scenes']:
        sc['at'] = T; t = T + (.3 if sc.get('to') else .16)
        for s in sc['say']:
            a, sr = tts(s, lang); aud.append((t, a)); L = len(a) / sr; caps.append((t - .1, t + L + .25, '' if sc.get('mute') else s)); t += L + .2
        talk = t - T + .06; D = {'chap': 0, 'cur': .62, 'click': .26, 'cut': .1, 'type': .075, 'fade': .3, 'hl': .4, 'cam': .7, 'jump': 0}
        E = sc['ev']; dd = lambda e: D[e['how']] if e['k'] == 'still' else 0 if e.get('par') or e.get('now') else D[e['k']]; need = sum(dd(e) for e in E); beats = [i for i, e in enumerate(E) if e['k'] in ('cur', 'hl') and not e.get('now')]; tail = .7
        dur = max(talk, need + tail + .25 * len(beats)); slack = dur - need - tail; gap = slack / (len(beats) + 1) if beats else 0; u = T
        for i, e in enumerate(E):
            if i in beats or e.get('par') and i + 1 in beats: u += gap
            if i in beats and i and E[i - 1].get('par'): u -= gap
            d = dd(e); out.append((u, D['cam'] if e.get('par') else D[e['k']] if e.get('now') else d, e)); u += d
        T += dur
    return T, out, caps, aud, sr
class Film:
    def __init__(s, J, lang):
        s.J = J; s.T, s.ev, s.caps, s.aud, s.sr = plan(J, lang); s.k = J['dsf']; s.full = (0, 0, J['vw'], J['vh']); s.im = {}; s.cc = {}; s.pv = {}
    def img(s, f):
        if f not in s.im:
            if len(s.im) > 6: s.im.pop(next(iter(s.im)))
            s.im[f] = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
        return s.im[f]
    def rect(s, e):
        if not e.get('r'): return s.full
        x, y, w, h = e['r']; vw, vh = s.J['vw'], s.J['vh']; ph = s.ph; z = min(e.get('z', 1.7), vw / w, vh / h); z = max(1, z); ww, hh = vw / z, vh / z
        return (min(max(0, x + w / 2 - ww / 2), vw - ww), min(max(0, y + h / 2 - hh / 2), max(0, ph - hh)), ww, hh)
    def frame(s, t):
        a = b = None; mix = 1; cam0 = cam1 = s.full; cm = 1; cx = cx0 = s.J['vw'] * .62; cy = cy0 = s.J['vh'] * .6; rip = None; hl = None; ch = None; s.ph = s.J['vh']
        for u, d, e in s.ev:
            if u > t + 1e-6: break
            q = 1 if d <= 0 else min(1, (t - u) / d); k = e['k']
            if k == 'still': s.ph = e.get('vh', s.J['vh']); a, b, mix = b, e['f'], q if e['how'] == 'fade' else 1; hl = None if e['how'] != 'type' else hl
            elif k == 'cur': c = ease(q); x0, y0 = cx, cy; cx, cy = x0 + (e['x'] - x0) * c, y0 + (e['y'] - y0) * c
            elif k == 'jump': cx, cy = e['x'], e['y']
            elif k == 'click': rip = q if q < 1 or t - u < .45 else None; rip = min(1, (t - u) / .45) if t - u < .45 else None
            elif k == 'cam':
                p = [cam0[i] + (cam1[i] - cam0[i]) * ease(cm) for i in range(4)]; cam0, cam1, cm = tuple(p), s.rect(e), q
            elif k == 'hl': hl = (e['r'], ease(q)) if e['r'] else None
            elif k == 'chap': ch = (e['n'], e['t'], t - u) if t - u < 2.4 else None
        c = next((z for p, q, z in s.caps if p <= t < q), None)
        if c is None: c = next((z for p, q, z in reversed(s.caps) if q <= t), '')
        cam = tuple(cam0[i] + (cam1[i] - cam0[i]) * ease(cm) for i in range(4)); key = (a if mix < 1 else None, b, round(mix, 3), tuple(round(v, 2) for v in cam))
        if s.cc.get('k') != key:
            def cut(f):
                x, y, w, h = [v * s.k for v in cam]; I = s.img(f); M = np.float32([[W / w, 0, -x * W / w], [0, UH / h, -y * UH / h]])
                if cam == s.full and I.shape[0] == int(s.J['vh'] * s.k): return cv2.resize(I, (W, UH), interpolation=cv2.INTER_AREA)
                return cv2.warpAffine(I, M, (W, UH), flags=cv2.INTER_AREA if w > W else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            v = cut(b)
            if mix < 1 and a: v = cv2.addWeighted(cut(a), 1 - mix, v, mix, 0)
            s.cc = {'k': key, 'v': v}
        st = (key, round(cx, 1), round(cy, 1), hl and (tuple(hl[0]), round(hl[1], 2)), rip and round(rip, 3), c, ch and (ch[0], round(min(ch[2], .3), 3), round(max(ch[2], 2.0), 3)))
        if s.pv.get('k') == st: return s.pv['v']
        F = np.empty((H, W, 3), np.uint8); F[:UH] = s.cc['v']; sx, sy = W / cam[2], UH / cam[3]; X, Y = (cx - cam[0]) * sx, (cy - cam[1]) * sy
        if hl:
            r, q = hl; p = [int((r[0] - cam[0]) * sx), int((r[1] - cam[1]) * sy), int((r[0] + r[2] - cam[0]) * sx), int((r[1] + r[3] - cam[1]) * sy)]; o = F.copy(); cv2.rectangle(o, (p[0], p[1]), (p[2], p[3]), (232, 89, 12), 5, cv2.LINE_AA); F = cv2.addWeighted(o, q, F, 1 - q, 0)
        if rip is not None:
            o = F.copy(); cv2.circle(o, (int(X), int(Y)), int(12 + 34 * rip), (232, 89, 12), -1, cv2.LINE_AA); F = cv2.addWeighted(o, .42 * (1 - rip), F, 1 - .42 * (1 - rip), 0)
        x, y = int(X) - 6, int(Y) - 4; C, A = CUR; h, w = A.shape[:2]
        if 0 <= x < W and 0 <= y < UH: h, w = min(h, UH - y), min(w, W - x); F[y:y + h, x:x + w] = (F[y:y + h, x:x + w] * (1 - A[:h, :w]) + C[:h, :w] * A[:h, :w]).astype(np.uint8)
        if ch:
            P = plate(ch[0], ch[1]); q = min(1, ch[2] / .3) * min(1, max(0, (2.4 - ch[2]) / .4)); h, w = P.shape[:2]; Y0 = UH - h - 70; F[Y0:Y0 + h, 80:80 + w] = cv2.addWeighted(P, q, F[Y0:Y0 + h, 80:80 + w], 1 - q, 0)
        s.cp = getattr(s, 'cp', {})
        if c not in s.cp: s.cp[c] = caption(c) if c else np.full((CAP, W, 3), 255, np.uint8)
        F[UH:] = s.cp[c]; s.pv = {'k': st, 'v': F}; return F
def main():
    gid, lang = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'ko'; d = f'{OUT}/{gid}/{lang}'; J = json.load(open(d + '/scenes.json')); M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'titles.json')))[gid][lang]
    f = Film(J, lang); I0, I1 = 2.4, .8; C = card(M[0], M[1], {'ko': '화면의 회사 · 사람 · 숫자는 모두 가상 자료입니다.  © ac-note.com', 'en': 'All companies, people and figures shown are fictional.  © ac-note.com'}[lang])
    if len(sys.argv) > 3 and sys.argv[3] == 'still':
        for t in sys.argv[4:]: Image.fromarray(C if t == 'card' else f.frame(float(t))).save(f'/tmp/k/v_{gid}_{t}.png')
        print('T', round(f.T, 1)); return
    A = np.zeros(int((I0 + f.T + I1) * f.sr), np.float32)
    for t, a in f.aud: i = int((I0 + t) * f.sr); A[i:i + len(a)] += a[:len(A) - i]
    A = A * (.82 * 32767 / max(1, np.abs(A).max())); w = wave.open(d + '/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(f.sr); w.writeframes(A.astype(np.int16).tobytes()); w.close()
    o = f'{d}/{gid}_{lang}.mp4'; n = int((I0 + f.T + I1) * FPS)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', d + '/a.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-tune', 'animation', '-g', '300', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '48k', '-movflags', '+faststart', '-shortest', o + '.tmp.mp4'], stdin=subprocess.PIPE)
    for i in range(n):
        t = i / FPS
        if t < I0 - .3: F = C
        else:
            F = f.frame(min(max(0, t - I0), f.T - .001))
            if t < I0: q = (t - I0 + .3) / .3; F = cv2.addWeighted(C, 1 - q, F, q, 0)
        p.stdin.write(F.tobytes())
    p.stdin.close(); assert p.wait() == 0; os.replace(o + '.tmp.mp4', o); json.dump({'len': round(I0 + f.T + I1, 1), 'at': {z['to']: round(I0 + z['at'], 1) for z in J['scenes'] if z.get('to')}}, open(d + '/times.json', 'w')); Image.fromarray(f.frame(min(f.T - .1, 1.2))).resize((1280, 720), Image.LANCZOS).save(d + '/poster.webp', quality=80); print(o, round(I0 + f.T + I1, 1), 's', round(os.path.getsize(o) / 1e6, 1), 'MB')
if __name__ == '__main__': main()
