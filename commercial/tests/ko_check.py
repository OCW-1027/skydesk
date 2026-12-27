# 한국어 문장 검사(빌드 때마다): ① 번역투 · 구어체 금지 표현(ko_words.txt) ② 받침과 맞지 않는 조사
# 새로 찾은 표현은 tests/ko_words.txt에 한 줄씩 더한다(정규식 → 권하는 표현)
import re,glob,sys,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
b=lambda c:(ord(c)-0xAC00)%28 if '가'<=c<='힣' else -1
E=r'(?=[\s.,)」·:;!?<\\\'"`]|$)';Q=r'(?:」|\*\*|</b>|’|”)?'
OKW=set('가을 마을 노을 결과 효과 경과 통과 초과 성과 과 와 사과 학과 외과 내과 치과 교과 부과 여과 투과 별로 날로 새로 바로 서로 따로 스스로 그대로 대로 제대로 실제로 처음으로 마음 어울 하루종일'.split())
R=[(re.compile(r'([가-힣]*)([가-힣])('+Q+')를'+E),lambda j:j>0),(re.compile(r'([가-힣]*)([가-힣])('+Q+')을'+E),lambda j:j==0),(re.compile(r'([가-힣]*)([가-힣])(」|\*\*|</b>)는'+E),lambda j:j>0),(re.compile(r'([가-힣]*)([가-힣])('+Q+')은'+E),lambda j:j==0),
 (re.compile(r'([가-힣]*)([가-힣])('+Q+')와'+E),lambda j:j>0),(re.compile(r'([가-힣]*)([가-힣])(」|\*\*|</b>)과'+E),lambda j:j==0),(re.compile(r'([가-힣]*)([가-힣])(」|\*\*|</b>)로'+E),lambda j:j not in(0,8)),(re.compile(r'([가-힣]*)([가-힣])('+Q+')으로'+E),lambda j:j in(0,8)),(re.compile(r'([가-힣]*)([가-힣])(」|\*\*|</b>)가'+E),lambda j:j>0),(re.compile(r'([가-힣]*)([가-힣])(」|\*\*|</b>)이'+E),lambda j:j==0)]
n=0
BAD=[(re.compile(a.strip()),b.strip()) for l in open('tests/ko_words.txt',encoding='utf-8') if '=>' in l and not l.startswith('#') for a,b in [l.rstrip('\n').split('=>')]]
CM=re.compile(r'/\*[\s\S]*?\*/|(?m:(?<![:\'"`\w])//[^\n]*$)|<!--[\s\S]*?-->')
nl=lambda m:re.sub(r'[^\n]',' ',m[0])
for f in glob.glob('src/*.js')+['src/body.html','server/garrula_api.js']+glob.glob('src/guide/ko/*.md'):
    seen=set();t=open(f,encoding='utf-8').read();t=t if f.endswith('.md') else CM.sub(nl,t)
    for i,l in enumerate(t.split('\n'),1):
        for q,w in BAD:
            for m in q.finditer(l):
                if re.search('[가-힣]',l):n+=1;print(f.split('/')[-1],i,'|',l[max(0,m.start()-20):m.end()+16].strip(),'→',w)
        for r,bad in R:
            for m in r.finditer(l):
                if not bad(b(m[2])):continue
                w=m[0].strip()
                if w in OKW or m[1]+m[2] in OKW or w in('모은','나은') or w.endswith('은') and l[max(0,m.start()-1):m.start()]=="'" and l[m.end():m.end()+1]=="'":continue
                c=l[max(0,m.start()-18):m.end()+14].replace('\n',' ')
                if c in seen:continue
                seen.add(c);n+=1;print(f.split('/')[-1],i,'|',c)
print('== 한국어 문장:','모두 통과' if not n else f'FAIL {n}');sys.exit(1 if n else 0)
