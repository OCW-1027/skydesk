# 시연용 가상 항공사(벨라에어) 스케줄 만들기 — 기재 한 대가 도는 순서(줄)로 적으면 시각 · 편명을 계산해 src/co_vela.js로 씀. 실제 항공사 스케줄 아님.
# 줄 끝 공항에서 밤을 보내면 다음 날 다른 줄의 첫 공항이 됨(제주 · 대구 · 청주 · 나리타 · 삿포로 · 간사이 · 후쿠오카 = 레이오버)
import json,os
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
Z=dict(NRT='Asia/Tokyo',KIX='Asia/Tokyo',FUK='Asia/Tokyo',CTS='Asia/Tokyo',OKA='Asia/Tokyo',TPE='Asia/Taipei',DAD='Asia/Ho_Chi_Minh',CXR='Asia/Ho_Chi_Minh',HKG='Asia/Hong_Kong',BKK='Asia/Bangkok',DPS='Asia/Makassar',SYD='Australia/Sydney',FCO='Europe/Rome')
tz=lambda a:ZoneInfo(Z.get(a,'Asia/Seoul'))
B={}   # 블록(분): 가는 편 / 오는 편
for r,a,b in [('GMP CJU',70,70),('PUS CJU',60,60),('GMP PUS',65,65),('TAE CJU',65,65),('CJJ CJU',70,70),('ICN NRT',145,165),('ICN KIX',115,125),('ICN FUK',85,95),('ICN CTS',170,195),('ICN OKA',145,150),('ICN TPE',165,150),('ICN DAD',295,265),('ICN CXR',315,290),('ICN HKG',235,210),
              ('PUS FUK',55,60),('PUS KIX',85,95),('PUS NRT',125,145),('PUS TPE',150,135),('PUS DAD',280,250),('PUS BKK',345,310),('ICN BKK',355,325),('ICN DPS',430,420),('ICN SYD',620,630),('ICN FCO',830,720)]:
    x,y=r.split();B[x,y]=a;B[y,x]=b
# 편명: 노선마다 왕복 번호(홀수 = 한국 출발, 제주 노선은 제주행이 홀수)
FN={'GMP CJU':101,'TAE CJU':151,'CJJ CJU':161,'PUS CJU':171,'GMP PUS':191,'ICN NRT':201,'ICN KIX':211,'ICN FUK':221,'ICN CTS':231,'ICN OKA':241,'PUS FUK':251,'PUS KIX':261,'PUS NRT':271,'ICN TPE':301,'PUS TPE':311,'ICN HKG':321,'ICN DAD':401,'ICN CXR':411,'PUS DAD':421,'ICN BKK':501,'PUS BKK':511,'ICN DPS':521,'ICN SYD':601,'ICN FCO':701}
# (기종, 요일, 'HHMM 출발공항 도착공항 …') — 공항 사이 [분]은 지상 시간을 따로 정할 때
LN=[('NB','D','0700 CJU GMP CJU GMP CJU GMP CJU GMP CJU'),                       # 제주 야간 주기
    ('NB','D','0750 GMP CJU GMP PUS GMP CJU GMP CJU TAE'),                       # 대구 야간 주기
    ('NB','D','0710 TAE CJU TAE CJU GMP CJU CJJ'),                               # 청주 야간 주기
    ('NB','D','0720 CJJ CJU CJJ CJU GMP CJU GMP'),
    ('NB','D','0740 ICN NRT ICN KIX ICN NRT'),                                   # 나리타 레이오버
    ('NB','D','0840 NRT ICN FUK ICN CTS'),                                       # 삿포로 레이오버
    ('NB','D','0900 CTS ICN TPE ICN'),
    ('NB','D','0930 ICN DAD ICN'),
    ('NB','D','1010 ICN OKA ICN [300] CXR ICN'),                                 # 나트랑 레이오버(심야 도착)
    ('NB','D','0850 ICN HKG ICN KIX'),                                           # 간사이 레이오버
    ('NB','D','0900 KIX ICN KIX ICN FUK ICN'),
    ('NB','D','0640 PUS CJU PUS CJU PUS CJU PUS CJU PUS'),
    ('NB','D','0720 PUS GMP PUS GMP PUS CJU PUS FUK'),                           # 후쿠오카 레이오버
    ('NB','D','0830 FUK PUS KIX PUS NRT PUS'),
    ('NB','D','0900 PUS TPE PUS [240] DAD [160] PUS'),                           # 다낭 레이오버, 김해 운항 제한(23 ~ 06시) 뒤 도착
    ('NB','D','0815 PUS BKK PUS'),
    ('A333','D','1810 ICN BKK'),('A333','D','0930 BKK ICN'),                     # 방콕 레이오버
    ('A333','D','1110 ICN KIX ICN [95] DPS [90] ICN'),                                # 발리 레이오버
    ('A332','D','2015 ICN SYD [120] ICN'),                                       # 시드니 장거리
    ('A332','135','1130 ICN FCO [110] ICN')]                                     # 로마 장거리(주 3회)
TURN={'d':40,'i':60};KR={'ICN','GMP','PUS','CJU','TAE','CJJ'}
def season(sn,ref):
    out=[];cnt={}
    for ty,dow,t in LN:
        w=t.split();cur=datetime(ref.year,ref.month,ref.day,int(w[0][:2]),int(w[0][2:]),tzinfo=tz(w[1])).astimezone(ZoneInfo('UTC'));day0=cur.astimezone(tz(w[1])).date();a=w[1];extra=None
        for x in w[2:]:
            if x[0]=='[':extra=int(x[1:-1]);continue
            if a!=w[1] or out and out[-1][8]==id(w):
                if out and out[-1][8]==id(w):cur=out[-1][7]+timedelta(minutes=extra if extra else TURN['d'] if a in KR and out[-1][1] in KR and x in KR else TURN['i'])
            extra=None
            # 5분 단위로 올림
            m=cur.minute%5
            if m:cur+=timedelta(minutes=5-m)
            arr=cur+timedelta(minutes=B[a,x]);dl=cur.astimezone(tz(a));al=arr.astimezone(tz(x));sh=(dl.date()-ref.date()).days
            key=f'{a} {x}' if f'{a} {x}' in FN else f'{x} {a}';fwd=key==f'{a} {x}';n=cnt.get((key,fwd),0);cnt[(key,fwd)]=n+1;fn=FN[key]+2*n+(0 if fwd else 1)
            d='D' if dow=='D' else ''.join(str((int(c)-1+sh)%7+1) for c in dow)
            out.append([fn,a,x,dl.strftime('%H%M'),al.strftime('%H%M'),''.join(sorted(d)) if d!='D' else d,ty,arr,id(w)]);a=x
    assert len({(r[0]) for r in out})==len(out),'편명 겹침'
    return [' '.join(map(str,r[:6]))+(' '+r[6] if r[6]!='NB' else '') for r in out]
W=season('W26',datetime(2027,1,11));S=season('S27',datetime(2027,7,12))
tails=[['VL-A33%d'%i,'A333','ICN'] for i in (1,2)]+[['VL-A32%d'%i,'A332','ICN'] for i in (1,2,3)]+[['VL-M%02d'%i,'B38M','ICN'] for i in range(1,8)]+[['VL-N%02d'%i,'B738',b] for i,b in enumerate(['GMP']*5+['PUS']*5,1)]
o={'id':'vela','nm':'벨라에어','en':'Vela Air','code':'VL','icao':'VLA','crew':{'bases':{'SEL':['ICN','GMP'],'PUS':['PUS']},'augTurnFt':10},'tails':tails,'W26':W,'S27':S}
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
open(R+'/src/co_vela.js','w').write('/* 시연용 가상 항공사 자료(벨라에어) — tools/co/gen_vela.py가 만듦. 직접 고치지 말 것. 실제 항공사 스케줄 · 등록부호 아님 */\nconst CO_VELA='+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(W),'편/일(로마 포함)',len(tails),'대');print('\n'.join(W))
