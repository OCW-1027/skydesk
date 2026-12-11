import json,re
from collections import OrderedDict,Counter
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
d=json.load(open('rows.json',encoding='utf-8'))
old=json.load(open('rows_v26.json',encoding='utf-8'));OLD=set(r['text'] for r in old['ui'])|set(r['text'] for r in old['help'])
old7=json.load(open('rows_v27.json',encoding='utf-8'));OLD7=set(r['text'] for r in old7['ui'])|set(r['text'] for r in old7['help'])
old8=json.load(open('rows_v28.json',encoding='utf-8'));OLD8=set(r['text'] for r in old8['ui'])|set(r['text'] for r in old8['help'])
old9=json.load(open('rows_v29.json',encoding='utf-8'));OLD9=set(r['text'] for r in old9['ui'])|set(r['text'] for r in old9['help'])
old0=json.load(open('rows_v30.json',encoding='utf-8'));OLD0=set(r['text'] for r in old0['ui'])|set(r['text'] for r in old0['help'])
old1=json.load(open('rows_v31.json',encoding='utf-8'));OLD1=set(r['text'] for r in old1['ui'])|set(r['text'] for r in old1['help'])
old2=json.load(open('rows_v32.json',encoding='utf-8'));OLD2=set(r['text'] for r in old2['ui'])|set(r['text'] for r in old2['help'])
old3=json.load(open('rows_v33.json',encoding='utf-8'));OLD3=set(r['text'] for r in old3['ui'])|set(r['text'] for r in old3['help'])
old4=json.load(open('rows_v34.json',encoding='utf-8'));OLD4=set(r['text'] for r in old4['ui'])|set(r['text'] for r in old4['help'])
old5=json.load(open('rows_v35.json',encoding='utf-8'));OLD5=set(r['text'] for r in old5['ui'])|set(r['text'] for r in old5['help'])
NEW=lambda t:'v3.6' if t not in OLD5 else 'v3.5' if t not in OLD4 else 'v3.4' if t not in OLD3 else 'v3.3' if t not in OLD2 else 'v3.2' if t not in OLD1 else 'v3.1 검수' if t not in OLD0 else '' if t in OLD else 'v2.7' if t in OLD7 else 'v2.8' if t in OLD8 else 'v2.9' if t in OLD9 else 'v3.0'
# 화면 문구: 같은 문구는 한 줄로 묶기(한 번 고치면 모든 곳에 반영)
g=OrderedDict()
for r in d['ui']:
    t=r['text']
    if len(t)<2:continue
    scr=r['scr'].replace('점검 결과 · 공통','여러 화면 공통')
    if t not in g:g[t]={'scr':[],'kind':r['kind'],'ref':r['ref']}
    if scr not in g[t]['scr']:g[t]['scr'].append(scr)
ui=[(v['scr'][0]+(f' 외 {len(v["scr"])-1}곳' if len(v['scr'])>1 else ''),v['kind'],t,v['ref'],' · '.join(v['scr'])) for t,v in g.items()]
hp=[(r['scr'],r['kind'],r['text']) for r in d['help']]
# 자주 쓰는 말
TERMS=['기재','등록부호','기종','편','편명','구간','노선','시즌','스케줄','부정기','전세기','예약','예약률','탑승률','좌석','노네임','블록','인센티브','관리대장','지점','공항','출발','도착','회항','대기자','운임','매출','부가 매출','목표','실적','점검','정비','예비','바차트','마이 바차트','노선망','항속거리','슬롯','대시보드','팀 공유','공유 폴더','기준 스케줄','권한','관리자','입력 담당','조회','비밀번호','암호','백업','복원','휴지통','입력','선택','삭제','수정','저장','도움말','설정','현지 시각','UTC']
alltxt=[t for t in g]+[r[2] for r in hp]
cnt=[(w,sum(len(re.findall(re.escape(w),t)) for t in alltxt)) for w in TERMS]
F='맑은 고딕'
NAV=PatternFill('solid',fgColor='0F2744');INP=PatternFill('solid',fgColor='FFF7D6');SUB=PatternFill('solid',fgColor='EEF2F8')
thin=Side(style='thin',color='C9D2DE');BD=Border(left=thin,right=thin,top=thin,bottom=thin)
H=Font(name=F,bold=True,color='FFFFFF',size=10);B=Font(name=F,size=10);G=Font(name=F,size=9,color='7A8699')
C=Alignment(horizontal='center',vertical='center',wrap_text=True);L=Alignment(horizontal='left',vertical='center',wrap_text=True)
wb=Workbook()
# ── 안내 ──
ws=wb.active;ws.title='안내'
ws.sheet_view.showGridLines=False
ws.column_dimensions['A'].width=3;ws.column_dimensions['B'].width=18;ws.column_dimensions['C'].width=90
ws['B2']='SkyDesk Commercial v3.6 — 문구 점검표';ws['B2'].font=Font(name=F,bold=True,size=15,color='0F2744')
ws['B3']='화면 · 알림 · 확인 창 · 도움말의 한국어 문구를 모두 정리했습니다. 수정할 곳만 표시해 주시면 한 번에 반영하겠습니다.';ws['B3'].font=B
info=[('작성일','2026-11-28 (v3.6 기준 · 이번에 추가 · 변경된 문구는 「새 문구」 칸에 「v3.6」(실시간 운항 · 주간 운임 조사 예시 · 사용 방법), 앞 회차는 「v3.5」(예약 추이 · 여행사 · 수익성 · 보고서) · 「v3.4」(운임 비교 · 항속거리) · 「v3.3」(슬롯 관리) · 「v3.2」, 문구 검수에서 수정한 문구는 「v3.1 검수」로 표시)'),
('시트','「화면 문구」 화면 · 단추 · 알림 · 확인 창 문구 (같은 문구는 한 줄로 정리했습니다. 한 번 수정하면 모든 곳에 반영됩니다)'),
('','「도움말」 도움말 장 · 문단 단위'),
('','「자주 쓰는 말」 여러 곳에 반복되는 용어와 나온 횟수 — 용어를 통일할 때 참고'),
('','「집계」 표시한 결과가 자동으로 세어집니다'),
('입력 칸','노란 칸 세 개만 입력하시면 됩니다: 판단 · 바꿀 문구 · 메모'),
('판단','그대로 / 수정 / 삭제 / 질문 중에서 선택합니다(칸을 누르면 목록이 표시됩니다). 비워 두면 「그대로」로 처리합니다.'),
('바꿀 문구','「수정」일 때 새 문구를 입력합니다. 문구 안의 ○ 표시는 프로그램이 숫자 · 이름을 채우는 자리이므로 그대로 두시면 됩니다.'),
('용어 통일','「자주 쓰는 말」 시트의 「바꿀 말」에 입력하면, 그 용어가 들어간 모든 문구를 일괄 변경합니다.'),
('새 문구','「v3.2」는 이번 회차(메뉴 그룹 · 노선망 · 화면 권한 · 이름 변경)에서 추가 · 변경된 문구, 「v3.1 검수」는 문구 검수에서 표현을 다듬은 문구입니다(필터로 해당 줄만 볼 수 있습니다). v2.7 ~ v3.0은 그 버전에서 추가된 뒤 이번에 바뀌지 않은 문구입니다.'),
('위치','맨 오른쪽 회색 글자는 프로그램 안의 위치입니다(수정 작업용). 보지 않으셔도 됩니다.')]
r=5
for k,v in info:
    ws.cell(r,2,k).font=Font(name=F,bold=True,size=10);ws.cell(r,2).alignment=C
    ws.cell(r,3,v).font=B;ws.cell(r,3).alignment=L;r+=1
r+=1;ws.cell(r,2,'적는 예').font=Font(name=F,bold=True,size=11,color='0F2744');r+=1
ex_h=['화면','현재 문구','판단','바꿀 문구','메모']
ex=['바차트','계획으로 되돌리기','수정','처음 배정으로 되돌리기','「계획」이 무슨 뜻인지 헷갈림']
ws.column_dimensions['D'].width=10;ws.column_dimensions['E'].width=26;ws.column_dimensions['F'].width=28
for i,(h,v) in enumerate(zip(ex_h,ex)):
    c=ws.cell(r,2+i,h);c.font=H;c.fill=NAV;c.alignment=C;c.border=BD
    c=ws.cell(r+1,2+i,v);c.font=B;c.alignment=C if i in(0,2) else L;c.border=BD
    if i>=2:c.fill=INP
# ── 공통 표 작성 ──
JD=['그대로','수정','삭제','질문']
def sheet(title,heads,widths,rows,inp_from,gray_cols=()):
    s=wb.create_sheet(title);s.freeze_panes='E2' if title!='자주 쓰는 말' else 'C2'
    for i,(h,w) in enumerate(zip(heads,widths),1):
        c=s.cell(1,i,h);c.font=H;c.fill=NAV;c.alignment=C;c.border=BD
        s.column_dimensions[c.column_letter].width=w
    s.row_dimensions[1].height=24
    for ri,row in enumerate(rows,2):
        for ci,v in enumerate(row,1):
            c=s.cell(ri,ci,v);c.border=BD
            if isinstance(v,str) and v.startswith('='):c.data_type='s'
            c.font=G if ci in gray_cols else B
            c.alignment=L if heads[ci-1] in('현재 문구','바꿀 문구','메모','위치','전체 화면','바꿀 말') else C
            if ci>=inp_from and ci<inp_from+3:c.fill=INP
    n=len(rows)+1
    s.auto_filter.ref=f'A1:{s.cell(1,len(heads)).column_letter}{n}'
    return s,n
# 화면 문구
rows=[(i,a,b,t,None,None,None,NEW(t),ref,allscr) for i,(a,b,t,ref,allscr) in enumerate(ui,1)]
s1,n1=sheet('화면 문구',['번호','화면','종류','현재 문구','판단','바꿀 문구','메모','새 문구','위치','전체 화면'],[6,20,12,58,9,40,26,11,12,30],rows,5,(9,10))
# 도움말
rows=[(i,a,b,t,None,None,None,NEW(t)) for i,(a,b,t) in enumerate(hp,1)]
s2,n2=sheet('도움말',['번호','장','종류','현재 문구','판단','바꿀 문구','메모','새 문구'],[6,24,9,80,9,50,26,11],rows,5)
for s,n in((s1,n1),(s2,n2)):
    dv=DataValidation(type='list',formula1='"'+','.join(JD)+'"',allow_blank=True,showDropDown=False)
    dv.error='그대로 / 수정 / 삭제 / 질문 중에서 선택해 주세요.';dv.errorTitle='판단';s.add_data_validation(dv);dv.add(f'E2:E{n}')
    # 판단에 따라 줄 색: 수정=연한 주황, 삭제=연한 빨강, 질문=연한 파랑
    for val,col in(('수정','FDE7CF'),('삭제','F9D5D5'),('질문','DCE8F7')):
        s.conditional_formatting.add(f'A2:D{n}',FormulaRule(formula=[f'$E2="{val}"'],fill=PatternFill('solid',fgColor=col)))
    for r in range(2,n+1):
        t=s.cell(r,4).value or ''
        s.row_dimensions[r].height=15 if len(t)<45 else 15*min(6,1+len(t)//45)
# 자주 쓰는 말
rows=[(i,w,c,None,None) for i,(w,c) in enumerate(sorted(cnt,key=lambda x:-x[1]),1) if c]
s3,n3=sheet('자주 쓰는 말',['번호','용어','나온 횟수','바꿀 말','메모'],[6,16,11,24,40],rows,4)
s3.cell(n3+2,2,'「바꿀 말」을 입력하면 그 용어가 들어간 문구를 모두 일괄 변경합니다. 비워 두면 변경하지 않습니다.').font=G
# ── 집계 ──
s4=wb.create_sheet('집계');s4.sheet_view.showGridLines=False
heads=['구분','전체','그대로','수정','삭제','질문','미확인']
for i,h in enumerate(heads,2):
    c=s4.cell(2,i,h);c.font=H;c.fill=NAV;c.alignment=C;c.border=BD;s4.column_dimensions[c.column_letter].width=12
s4.column_dimensions['A'].width=3;s4.column_dimensions['B'].width=14
for ri,(nm,n) in enumerate((('화면 문구',n1),('도움말',n2)),3):
    q=f"'{nm}'!"
    vals=[nm,f'=COUNTA({q}D2:D{n})',f'=COUNTIF({q}E2:E{n},"그대로")',f'=COUNTIF({q}E2:E{n},"수정")',f'=COUNTIF({q}E2:E{n},"삭제")',f'=COUNTIF({q}E2:E{n},"질문")',f'=COUNTBLANK({q}E2:E{n})']
    for ci,v in enumerate(vals,2):
        c=s4.cell(ri,ci,v);c.font=Font(name=F,size=10,color='008000') if ci>2 else Font(name=F,bold=True,size=10);c.alignment=C;c.border=BD;c.number_format='#,##0'
s4.cell(5,2,'합계').font=Font(name=F,bold=True,size=10)
for ci in range(3,9):
    L_=s4.cell(3,ci).column_letter;c=s4.cell(5,ci,f'=SUM({L_}3:{L_}4)');c.font=Font(name=F,bold=True,size=10);c.alignment=C;c.border=BD;c.number_format='#,##0'
s4.cell(5,2).alignment=C;s4.cell(5,2).border=BD
s4.cell(7,2,'「미확인」은 판단 칸이 비어 있는 줄입니다. 빈칸은 「그대로」로 처리합니다.').font=G
for s in wb.worksheets:
    s.sheet_properties.tabColor='0F2744' if s.title in('안내','집계') else '1D4F91'
wb.save('/mnt/user-data/outputs/SkyDesk_Commercial_문구점검표_v3.6.xlsx')
print(len(ui),len(hp),len(rows))
