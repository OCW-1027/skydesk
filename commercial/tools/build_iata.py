# IATA WASG 부속 12.7 「Contact list for Level 2 and Level 3 Airports」 엑셀 → src/data_iata.js
import sys,re,json
from openpyxl import load_workbook
ws=load_workbook(sys.argv[1],data_only=True).active
rows=[[('' if c is None else str(c)).replace(' ',' ').strip() for c in r] for r in ws.iter_rows(values_only=True)]
hi=next(i for i,r in enumerate(rows) if any(re.fullmatch(r'airport\s*code',c,re.I) for c in r) and any(re.search(r'level',c,re.I) for c in r))
H=rows[hi];ci=next(i for i,c in enumerate(H) if re.fullmatch(r'airport\s*code',c,re.I))
lv=[(re.match(r'(N?[SW]\d\d)',c,re.I).group(1).upper(),i) for i,c in enumerate(H) if re.match(r'N?[SW]\d\d\s*level',c,re.I)]
f=lambda p:next((i for i,c in enumerate(H) if re.search(p,c,re.I)),None)
cm,cp,cw,cn,cc,ct=f('email'),f('portal'),f('website'),f(r'^notes?$'),f(r'^city'),f('country')
upd=''
for r in rows[:hi]:
    if any(re.search(r'last\s*updated',c,re.I) for c in r):
        for c in r:
            m=re.match(r'(\d{4})-(\d\d)-(\d\d)',c)
            if m:upd=m.group(0)
out=[];odd=[]
g=lambda r,i:'' if i is None or i>=len(r) or r[i]=='None' else re.sub(r'\s+',' ',r[i])
for r in rows[hi+1:]:
    codes=re.findall(r'\b[A-Z]{3}\b',(r[ci] if ci<len(r) else '').upper())
    if not codes:continue
    if len(r[ci])!=3:odd.append(r[ci])
    for code in codes:
        out.append('\t'.join([code]+[re.sub(r'\D','',g(r,i))[:1] for s,i in lv]+[g(r,cm),g(r,cp),g(r,cw),g(r,cn),g(r,cc),g(r,ct)]))
D={'upd':upd,'seasons':[s for s,i in lv],'rows':'\n'.join(out)}
open('src/data_iata.js','w',encoding='utf-8').write('/* 자동 생성(tools/build_iata.py). IATA WASG 부속 12.7 「Contact list for Level 2 and Level 3 Airports」 '+upd+' 갱신분. 시즌별 레벨 · SCR/SMA 이메일 · 포털 · 누리집 · 비고(원문) */\nconst IATA0='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print(upd,D['seasons'],len(out),'odd',odd,len(json.dumps(D,ensure_ascii=False)))
