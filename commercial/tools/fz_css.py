"""글자 크기 설정용 CSS 생성: style.css 안의 font-size(px)를 body.fz 아래에서 --fz 배율로 다시 적음.
바차트 안쪽(바 · 눈금 · 기재 줄)은 칸 높이가 고정이라 제외."""
import re
SKIP=re.compile(r'\.(bar|blk|ghost|gap|hcell|dcell|corner|vline|rhead|grow|tip|lvb|lvd|now|cline|tline)\b|#chart|#gantt|\.gantt|\.timeline|@page')
def blocks(css,i=0):
    out=[];n=len(css)
    while i<n:
        j=css.find('{',i)
        if j<0:break
        sel=css[i:j].strip()
        if sel.startswith('@media') or sel.startswith('@supports'):
            depth=1;k=j+1
            while depth:
                if css[k]=='{':depth+=1
                elif css[k]=='}':depth-=1
                k+=1
            out.append((sel,blocks(css[j+1:k-1])));i=k
        else:
            k=css.find('}',j);out.append((sel,css[j+1:k]));i=k+1
    return out
def pref(s):
    s=s.strip()
    if s.startswith(':root') or s.startswith('html') or s.startswith('@'):return None
    if s.startswith('body'):return 'body:is(.fz,.fzg)'+s[4:]
    return 'body:is(.fz,.fzg) '+s
def gen(bl):
    o=[]
    for sel,d in bl:
        if isinstance(d,list):
            if 'print' in sel:continue
            inner=gen(d)
            if inner:o.append(sel+'{'+inner+'}')
            continue
        sel=re.sub(r'/\*.*?\*/','',sel,flags=re.S).strip()
        m=re.search(r'font-size:\s*([\d.]+)(px)?\s*(!important)?\s*(;|$)',d)
        if not m or SKIP.search(sel):continue
        if not m.group(2) and float(m.group(1))!=0:continue
        ps=[p for p in (pref(x) for x in sel.split(',')) if p]
        if not ps:continue
        imp=' !important' if m.group(3) else ''
        v='0' if float(m.group(1))==0 else 'calc(%spx * var(--fz,1))'%m.group(1)
        o.append(','.join(ps)+'{font-size:%s%s}'%(v,imp))
    return ''.join(o)
def make(css):
    css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
    return '\n/* 글자 크기 설정(자동 생성) */\n'+gen(blocks(css))+'\n'
if __name__=='__main__':
    c=make(open('src/style.css',encoding='utf-8').read());print(len(c));print(c[:1500])
