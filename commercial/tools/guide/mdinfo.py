"""도움말 글(src/guide)을 영상 말로 바꾸기 위해 읽음: 항목 · 그림 번호 설명 · 따라 하기 · 주의"""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP = [(r'아래 그림의 번호(대로| 순서대로) 채웁니다\.', '위에서부터 차례로 채웁니다.'), (r'아래는 [^.]*화면입니다\.', ''), (r'아래 「[^」]*」를 보세요\.', ''), (r'아래 표를 보세요\.', ''),
        (r'(Fill in|Complete)[^.]*(picture|numbers?|order)[^.]*\.', 'Fill it in from top to bottom.'), (r'The picture below[^.]*\.', ''), (r'See (the table|「[^」]*」|“[^”]*”) below\.', '')]   # 그림 · 표를 가리키는 말은 영상에서 뺌
def plain(t):
    for a, b in SKIP: t = re.sub(a, b, t)
    return t.replace('**', '').strip()
def sents(t, lim=78):
    """한 번에 보이는 자막 길이로 나눔. 아주 짧은 문장은 다음 문장과 붙임"""
    o = []
    for s in re.split(r'(?<=[.?!])\s+(?=[^)])', plain(t)):
        if o and len(o[-1]) + len(s) + 1 <= lim: o[-1] += ' ' + s
        else: o.append(s)
    return o
def load(gid, lang):
    T = open(f'{ROOT}/src/guide/{lang}/{gid}.md', encoding='utf8').read().split('\n## '); S = {}; F = {}
    for i, s in enumerate(T[1:]):
        a, *b = s.split('\n'); k, t = [x.strip() for x in a.split('|')][:2]
        if k == 'qa': continue
        c = S[k] = {'n': i + 1, 't': t, 'intro': '', 'pre': []}; cur = None; j = 0; nofig = not any(x.startswith('@fig ') for x in b)   # 그림이 없는 항목은 설명 글을 모두 읽음
        while j < len(b):
            l = b[j].strip(); j += 1
            if l.startswith('@fig '): cur = F[l[5:].strip()] = {'k': k, 'mk': [], 'post': []}
            elif re.match(r'\d+\) ', l) and cur is not None: cur['mk'].append(l.split(') ', 1)[1])
            elif re.match(r'\d+\. ', l): (c['pre'] if cur is None else cur['post']).append(('st', l.split('. ', 1)[0], l.split('. ', 1)[1]))
            elif l.startswith('@warn ') : (c['pre'] if cur is None else cur['post']).append(('warn', '', l[6:]))
            elif l == '@tbl':
                while j < len(b) and '|' in b[j]: j += 1
            elif l and not l.startswith(('@', '#')) and cur is None and not c['pre'] and (not c['intro'] or nofig): c['intro'] = (c['intro'] + ' ' + l).strip()
    return S, F
