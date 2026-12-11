import re,html,json
from html.parser import HTMLParser
import sys
SRC=sys.argv[1] if len(sys.argv)>1 else '/home/claude/barchart2/src/'
HAN=re.compile(r'[가-힣]')
rows_ui=[];rows_help=[]
# ── 1) 화면 HTML ──
body=open(SRC+'body.html',encoding='utf-8').read()
cut=body.index('<div class="help" id="help"')
ui_html,help_html=body[:cut],body[cut:]
help_end=help_html.find('<div class="help" id="dash"')
SCR={'appbar':'맨 위 줄','pgChart':'바차트','drawer':'바차트 · 오른쪽 패널','pView':'바차트 · 내 바차트','optPop':'바차트 · 보기 설정','pStn':'지점 현황','pSched':'스케줄','pFleet':'기재','pgCfg':'설정','pCfg':'설정 · 점검 기준','pData':'설정 · 저장 · 백업','entry':'예약 입력','enXl':'예약 입력 · 엑셀 · 파일 · 집계','enLed':'예약 입력 · 관리대장','dash':'영업 대시보드','dsTgt':'영업 대시보드 · 월 목표','team':'팀 공유','tmUsers':'팀 공유 · 사용자','cfm':'확인 창','prn':'인쇄','siForm':'스케줄 · 붙여 넣어 가져오기','altDlg':'대체편 찾기','histDlg':'변경 이력','rvForm':'팀 공유 · 매출 암호 잠금','gdlg':'블록 · 인센티브 창','pNet':'노선망 · 공항 정보','pFare':'운임 비교','pLive':'실시간 운항','pSlot':'슬롯 관리','gpForm':'팀 공유 · 사용자'}
class P(HTMLParser):
    def __init__(s,out,scr0):
        super().__init__(convert_charrefs=True);s.out=out;s.st=[];s.scr0=scr0
    def screen(s):
        for t,a in reversed(s.st):
            if a.get('id') in SCR:return SCR[a['id']]
        return s.scr0
    def kind(s):
        for t,a in reversed(s.st):
            if t=='button':return '단추'
            if t=='option':return '선택지'
            if t in('h1','h2','h3','h4','summary'):return '제목'
            if t=='th':return '표 머리'
            if t=='label' or (t=='span' and s.st and len(s.st)>1 and s.st[-2][1].get('class','').startswith('fld')):return '칸 이름'
            if 'msg' in a.get('class','') or t in('p','li','dd','dt'):return '안내'
        return '글자'
    def handle_starttag(s,t,attrs):
        a=dict(attrs)
        for k,kn in (('placeholder','입력 칸 예시'),('title','마우스를 올리면 나오는 설명'),('data-q','확인 창 문구')):
            v=a.get(k)
            if v and HAN.search(v):
                s.st.append((t,a));s.out.append((s.screen(),kn,html.unescape(v),s.getpos()[0]));s.st.pop()
        if t in('input','br','img','meta','link','hr','col'):return
        s.st.append((t,a))
    def handle_endtag(s,t):
        for i in range(len(s.st)-1,-1,-1):
            if s.st[i][0]==t:del s.st[i:];break
    def handle_data(s,d):
        d=' '.join(d.split())
        if d and HAN.search(d):s.out.append((s.screen(),s.kind(),d,s.getpos()[0]))
o=[];P(o,'바차트').feed(ui_html)
o2=[];P(o2,'').feed(help_html[help_end:])   # 대시보드 · 팀 · 확인 창 등 (도움말 뒤에 있는 창)
for scr,k,t,ln in o+o2:rows_ui.append(dict(scr=scr or '기타 창',kind=k,text=t,ref=f'body {ln}'))
# ── 2) 도움말: 장 · 문단 단위 ──
class H(HTMLParser):
    def __init__(s):super().__init__(convert_charrefs=True);s.sec='';s.cur=None;s.buf=[];s.depth=0;s.out=[]
    def handle_starttag(s,t,a):
        if t in('h2','h3','p','li','dt','dd','tr') and s.cur is None:s.cur=t;s.buf=[];s.depth=0
        elif s.cur and t==s.cur:s.depth+=1
        if s.cur=='tr' and t in('td','th') and s.buf:s.buf.append(' | ')
    def handle_endtag(s,t):
        if s.cur and t==s.cur:
            if s.depth:s.depth-=1;return
            txt=' '.join(''.join(s.buf).split())
            if txt and HAN.search(txt):
                if s.cur=='h2':s.sec=txt
                s.out.append((s.sec,{'h2':'장 제목','h3':'소제목','p':'문단','li':'항목','dt':'질문','dd':'답','tr':'표 한 줄'}[s.cur],txt))
            s.cur=None
    def handle_data(s,d):
        if s.cur:s.buf.append(d)
h=H();h.feed(help_html[:help_end])
for sec,k,t in h.out:rows_help.append(dict(scr=sec,kind=k,text=t))
# ── 3) 프로그램이 띄우는 문구(JS) ──
SFN=[(r'^(rv[A-Z]|renderRv)','팀 공유 · 매출 암호 잠금'),(r'^(openHist|closeHist|renderHist|histInit|hTime|hName|hVal|histOf|histPut|ovwNote)','변경 이력'),(r'^(si[A-Z]|patTxt|canAdminSched|sch[A-Z]|pClock|pDow|pType|pDate)','스케줄 · 붙여 넣어 가져오기'),(r'^(renderAlt|openAlt|closeAlt|altInit|altFlights)','대체편 찾기'),(r'^(renderKPI|renderIssues|renderDetail|act|reveal|render|barHTML|axis|renderLegend|drawer|fitHeight|onDown|onMove|onUp|onTail|syncControls|applyView|fillPickers|setBig|showPage|go|syncTabs|initShell)','바차트'),
 (r'^(renderEntry|en|openEntry|closeEntry|renderG|openG|closeG|renderLed|lg|renderSales|fillRev)','예약 입력'),
 (r'^(renderDash|renderTgt|colChart|rowChart|lineChart|tipOf|dsRange|dsKeyFn|gotoLeg|openDash|closeDash|dsTab)','영업 대시보드'),
 (r'^(team|hub|renderUsers|renderTeam|whoTxt|openTeam|closeTeam|tmTab|startTeam|masterIn|pinHash|recentHTML|afterMerge|initTeam)','팀 공유'),
 (r'^(renderPats|renderChx|cx|renderApt|parseZone|gotoDate|addSeason|initMgmt|zTxt)','스케줄'),
 (r'^(renderFleet|aClear|renameTail|dropTail|armBtn)','기재'),
 (r'^(renderStn)','지점 현황'),
 (r'^(renderCfg|renderDataState|renderTrash|runThin|bkDays|saveSplit)','설정'),
 (r'^(saveMsg|saveNow|loadDB|dirty)','맨 위 줄 · 저장 표시'),
 (r'^(pr[A-Z]|openPrn|closePrn|doPrint|initPrint|nowTxt|dTxt)','인쇄'),
 (r'^(validate)','점검 결과'),(r'^(ask|arm)','확인 창'),(r'^(init)','공통')]
def scr_of(fn,file):
    for pat,s in SFN:
        if re.match(pat,fn or ''):return s
    return '점검 결과 · 공통' if file=='core.js' else '공통'
def strings(src):
    i=0;n=len(src);fn='';prev=''
    while i<n:
        c=src[i]
        m=re.match(r'(?:async\s+)?function\s+([A-Za-z0-9_$]+)',src[i:i+60])
        if m and (i==0 or not re.match(r'[\w$]',src[i-1])):fn=m.group(1)
        if c=='/' and src[i+1:i+2]=='/':j=src.find('\n',i);i=n if j<0 else j;continue
        if c=='/' and src[i+1:i+2]=='*':j=src.find('*/',i+2);i=n if j<0 else j+2;continue
        if c=='/' and (prev in '(,=:[!&|?{};+-*%<>~^' or prev==''):
            j=i+1;inc=False
            while j<n:
                if src[j]=='\\':j+=2;continue
                if src[j]=='[':inc=True
                elif src[j]==']':inc=False
                elif src[j]=='/' and not inc:break
                elif src[j]=='\n':break
                j+=1
            i=j+1;prev='/';continue
        if c in '\'"`':
            txt,i=read_str(src,i);yield fn,txt,src[:i].count('\n')+1;prev='"';continue
        if not c.isspace():prev=c
        i+=1
def read_str(src,i):
    q=src[i];i+=1;out=[]
    while i<len(src):
        c=src[i]
        if c=='\\':out.append(src[i+1:i+2]);i+=2;continue
        if c==q:return ''.join(out),i+1
        if q=='`' and src.startswith('${',i):
            d=1;i+=2
            while i<len(src) and d:
                ch=src[i]
                if ch in '\'"`':_,i=read_str(src,i);continue
                if ch=='{':d+=1
                elif ch=='}':d-=1
                i+=1
            out.append('○');continue
        out.append(c);i+=1
    return ''.join(out),i
for f in ['ui.js','_ui_mgmt.js','_ui_team.js','_ui_print.js','_ui_sched.js','_ui_lock.js','_ui_net.js','_ui_slot.js','_ui_fare.js','_ui_sales.js','_ui_live.js','core.js']:
    import os
    if not os.path.exists(SRC+f):continue
    src=open(SRC+f,encoding='utf-8').read()
    for fn,txt,ln in strings(src):
        if not HAN.search(txt):continue
        segs=re.split(r'<[^>]+>',txt) if '<' in txt else [txt]
        for sg in segs:
            sg=' '.join(html.unescape(sg).split())
            if not sg or not HAN.search(sg):continue
            k='표 머리' if re.search(r'<th[^>]*>'+re.escape(sg[:6]),txt) else '단추' if re.search(r'<button[^>]*>'+re.escape(sg[:6]),txt) else '확인 창 문구' if '하시겠습니까' in sg else '안내 · 알림' if len(sg)>14 else '이름표'
            rows_ui.append(dict(scr=scr_of(fn,f),kind=k,text=sg,ref=f'{f.replace(".js","")} {ln}'))
# 중복 제거(같은 화면 · 같은 문구)
seen=set();uniq=[]
for r in rows_ui:
    key=(r['scr'],r['text'])
    if key in seen:continue
    seen.add(key);uniq.append(r)
ORD=['맨 위 줄','맨 위 줄 · 저장 표시','바차트','바차트 · 보기 설정','바차트 · 오른쪽 패널','바차트 · 내 바차트','점검 결과','점검 결과 · 공통','영업 대시보드','영업 대시보드 · 월 목표','예약 입력','예약 입력 · 관리대장','예약 입력 · 엑셀 · 파일 · 집계','블록 · 인센티브 창','스케줄','스케줄 · 붙여 넣어 가져오기','기재','대체편 찾기','지점 현황','설정','설정 · 점검 기준','설정 · 저장 · 백업','인쇄','변경 이력','팀 공유','팀 공유 · 사용자','팀 공유 · 매출 암호 잠금','확인 창','공통','기타 창']
uniq.sort(key=lambda r:(ORD.index(r['scr']) if r['scr'] in ORD else 99))
json.dump({'ui':uniq,'help':rows_help},open('rows.json','w',encoding='utf-8'),ensure_ascii=False)
from collections import Counter
print('화면 문구',len(uniq),'도움말',len(rows_help));print(Counter(r['scr'] for r in uniq).most_common())
