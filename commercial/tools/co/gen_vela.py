# 시연용 가상 항공사(벨라에어) 스케줄 만들기 — 기재 한 대가 도는 순서(줄)로 적으면 시각 · 편명을 계산해 src/co_vela.js로 씀. 실제 항공사 스케줄 아님.
# 줄 끝 공항에서 밤을 보내면 다음 날 다른 줄의 첫 공항이 됨(레이오버). 트리니티항공이 취항하는 국제선 도시는 쓰지 않음(사장님 12/25 21시 56분)
import json,os
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
Z=dict({c:'Asia/Tokyo' for c in 'SDJ HIJ TAK KOJ HKD KMQ MYJ OKJ TOY'.split()},PVG='Asia/Shanghai',DLC='Asia/Shanghai',XMN='Asia/Shanghai',MNL='Asia/Manila',HAN='Asia/Ho_Chi_Minh',CNX='Asia/Bangkok',KUL='Asia/Kuala_Lumpur',KTM='Asia/Kathmandu',PER='Australia/Perth',PRG='Europe/Prague',SEA='America/Los_Angeles')
tz=lambda a:ZoneInfo(Z.get(a,'Asia/Seoul'))
B={}   # 블록(분): 가는 편 / 오는 편
for r,a,b in [('GMP CJU',70,70),('PUS CJU',60,60),('GMP PUS',65,65),('RSU CJU',50,50),('USN CJU',65,65),
              ('ICN HIJ',95,105),('ICN TAK',100,110),('ICN SDJ',135,160),('ICN KOJ',95,105),('ICN HKD',155,175),('ICN KMQ',105,120),('ICN PVG',120,115),('ICN XMN',185,175),('ICN MNL',240,225),('ICN HAN',280,250),('ICN CNX',340,300),
              ('PUS MYJ',60,65),('PUS OKJ',65,75),('PUS TOY',95,110),('PUS DLC',110,105),('PUS HAN',270,240),('PUS KUL',370,350),('ICN KUL',400,380),('ICN KTM',440,380),('ICN PER',615,600),('ICN PRG',780,680),('ICN SEA',600,700)]:
    x,y=r.split();B[x,y]=a;B[y,x]=b
# 편명: 노선마다 왕복 번호(홀수 = 한국 출발, 제주 노선은 제주행이 홀수)
FN={'GMP CJU':101,'RSU CJU':151,'USN CJU':161,'PUS CJU':171,'GMP PUS':191,'ICN HIJ':201,'ICN TAK':211,'ICN SDJ':221,'ICN KOJ':231,'ICN HKD':241,'ICN KMQ':245,'PUS MYJ':251,'PUS OKJ':261,'PUS TOY':271,'ICN PVG':301,'ICN XMN':311,'PUS DLC':321,'ICN MNL':401,'ICN HAN':411,'PUS HAN':421,'ICN CNX':431,
    'ICN KUL':501,'PUS KUL':511,'ICN KTM':521,'ICN PER':601,'ICN PRG':701,'ICN SEA':801}
# (기종, 요일, 'HHMM 출발공항 도착공항 …') — 공항 사이 [분]은 지상 시간을 따로 정할 때
LN=[('NB','D','0700 CJU GMP CJU GMP CJU GMP CJU GMP CJU'),                       # 제주 야간 주기
    ('NB','D','0750 GMP CJU GMP PUS GMP CJU GMP CJU RSU'),                       # 여수 야간 주기
    ('NB','D','0710 RSU CJU RSU CJU GMP CJU USN'),                               # 울산 야간 주기
    ('NB','D','0720 USN CJU USN CJU GMP CJU GMP'),
    ('NB','D','0740 ICN HIJ ICN TAK ICN SDJ'),                                   # 센다이 레이오버
    ('NB','D','0840 SDJ ICN KOJ ICN HKD'),                                       # 하코다테 레이오버
    ('NB','D','0900 HKD ICN XMN ICN'),
    ('NB','D','0930 ICN HAN ICN'),
    ('NB','D','1010 ICN PVG ICN [300] CNX ICN'),                                 # 치앙마이 레이오버(심야 도착)
    ('NB','D','0850 ICN MNL ICN TAK'),                                           # 다카마쓰 레이오버
    ('NB','D','0900 TAK ICN HIJ ICN KMQ ICN'),
    ('NB','D','0640 PUS CJU PUS CJU PUS CJU PUS CJU PUS'),
    ('NB','D','0720 PUS GMP PUS GMP PUS CJU PUS MYJ'),                           # 마쓰야마 레이오버
    ('NB','D','0830 MYJ PUS OKJ PUS TOY PUS'),
    ('NB','D','0900 PUS DLC PUS [340] HAN [150] PUS'),                           # 김해 운항 제한(23 ~ 06시) 뒤 도착
    ('NB','D','0815 PUS KUL PUS'),                                               # 부산발 쿠알라룸푸르 레이오버
    ('A333','D','1830 ICN KUL'),('A333','D','0930 KUL ICN'),                     # 쿠알라룸푸르 레이오버
    ('A333','D','1110 ICN PVG ICN [95] KTM [90] ICN'),                           # 카트만두 레이오버
    ('A332','D','1950 ICN PER [90] ICN'),                                        # 퍼스 장거리
    ('A332','135','1130 ICN PRG [110] ICN'),                                     # 프라하 장거리(주 3회)
    ('A332','246','1730 ICN SEA [120] ICN')]                                     # 시애틀 장거리(주 3회)
TURN={'d':40,'i':60};KR={'ICN','GMP','PUS','CJU','RSU','USN'}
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
tails=[['VL-A33%d'%i,'A333','ICN'] for i in (1,2)]+[['VL-A32%d'%i,'A332','ICN'] for i in (1,2,3,4)]+[['VL-M%02d'%i,'B38M','ICN'] for i in range(1,8)]+[['VL-N%02d'%i,'B738',b] for i,b in enumerate(['GMP']*5+['PUS']*5,1)]
o={'id':'vela','nm':'벨라에어','en':'Vela Air','code':'VL','icao':'VLA','crew':{'bases':{'SEL':['ICN','GMP'],'PUS':['PUS']},'augTurnFt':10},'tails':tails,'W26':W,'S27':S}
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
open(R+'/src/co_vela.js','w').write('/* 시연용 가상 항공사 자료(벨라에어) — tools/co/gen_vela.py가 만듦. 직접 고치지 말 것. 실제 항공사 스케줄 · 등록부호 아님 */\nconst CO_VELA='+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(W),'편/일(로마 포함)',len(tails),'대');print('\n'.join(W))
