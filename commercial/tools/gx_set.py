"""Garrula 공용 묶음(채널 아이콘 · 글꼴) 만들기 → src/_ui_gxset.js
Works와 Ground가 이 파일 하나를 그대로 함께 씀(고칠 때는 여기서 고치고 다시 만들어 양쪽에 같은 파일을 넣음).
아이콘 그림: Google Material Symbols Rounded(Apache License 2.0), npm @material-symbols/svg-400"""
import re,sys,json,os
SRC=sys.argv[1] if len(sys.argv)>1 else '/tmp/ms/package/rounded'
# 분야: 키 → (색, 한, 영, 일)
G=[('f','#17498f','운항','Flight operations','運航'),('p','#0a6fb8','여객','Passenger','旅客'),('r','#c4500c','램프 · 조업','Ramp and ground handling','ランプ・ハンドリング'),('c','#8a5608','화물','Cargo','貨物'),('m','#4a5a70','정비','Maintenance','整備'),('w','#087681','기상 · 노선','Weather and routes','気象・路線'),('s','#c9343a','안전 · 보안','Safety and security','安全・保安'),('b','#6846b4','영업 · 재무','Sales and finance','営業・財務'),('h','#18805a','사람 · 조직','People and teams','人・組織'),('o','#44546c','업무 공통','General','業務共通')]
I='''f|depart|flight_takeoff|출발|Departures|出発|운항 이륙 takeoff
f|arrive|flight_land|도착|Arrivals|到着|착륙 landing 지점 공항
f|plane|flight|항공기|Aircraft|航空機|비행기 기재 plane
f|ontime|schedule|정시 운항|On-time|定時運航|정시율 지연 시각 on time delay
f|airports|connecting_airports|연결편|Connections|接続便|환승 공항 transfer
f|control|radar|통제|Control|運航管理|레이다 관제 occ radar
f|tower|cell_tower|관제 · 교신|Radio|管制・無線|무선 atc radio
f|contrail|plane_contrails|비행 중|In flight|飛行中|항적 순항 cruise
f|crew|airlines|운항승무원|Flight crew|運航乗務員|기장 조종사 pilot captain
f|slot|calendar_clock|슬롯 · 시각|Slots and times|スロット|스케줄 slot time
p|ticket|airplane_ticket|탑승권|Boarding pass|搭乗券|항공권 발권 예약 ticket
p|checkin|id_card|체크인|Check-in|チェックイン|카운터 수속 counter
p|passport|passport|여권 · 비자|Passport and visa|旅券・ビザ|입국 출국 서류 passport
p|gate|door_front|탑승구|Gate|搭乗口|게이트 boarding gate
p|bag|luggage|수하물|Baggage|手荷物|짐 가방 baggage
p|carry|carry_on_bag|휴대 수하물|Cabin bag|機内持込|기내 carry on
p|cabin|airline_seat_recline_extra|객실|Cabin|客室|승무원 좌석 cabin seat
p|seat|flight_class|좌석 등급|Seat class|座席クラス|비즈니스 class
p|lounge|chair|라운지|Lounge|ラウンジ|lounge
p|care|accessible|이동 지원|Special assistance|お手伝い|휠체어 교통약자 wheelchair
p|child|child_care|유소아|Children|お子様|비동반 소아 um child
p|desk|concierge|고객 서비스|Customer service|お客様サービス|안내 서비스 고객 service
p|voice|support_agent|고객 상담|Customer support|お客様相談|콜센터 문의 call center
r|bus|airport_shuttle|램프 버스|Ramp bus|ランプバス|버스 셔틀 차량 bus
r|cart|trolley|수하물 카트|Baggage cart|手荷物カート|돌리 cart dolly
r|belt|conveyor_belt|벨트로더|Belt loader|ベルトローダー|상하역 belt loader
r|loader|forklift|탑재 장비|Loading equipment|搭載機材|로더 지게차 loader
r|gse|front_loader|지상 장비|GSE|GSE|장비 고장 대체 토잉 gse tug
r|stairs|stairs|스텝카|Passenger stairs|パッセンジャーステップ|계단 stairs
r|fuel|local_gas_station|급유|Fuel|給油|연료 fuel
r|power|bolt|지상 전원|Ground power|地上電源|gpu apu power
r|water|water_drop|급수 · 오수|Water and lavatory|給水・汚水|water lavatory
r|catering|restaurant|기내식|Catering|機内食|케이터링 식당 점심 catering meal
r|clean|cleaning_services|기내 청소|Cabin cleaning|機内清掃|미화 cleaning
r|deice|ac_unit|제방빙|De-icing|除雪氷|디아이싱 겨울 눈 deicing snow
r|marshal|front_hand|유도|Marshalling|マーシャリング|마샬링 marshalling
r|parking|local_parking|주기장|Parking stand|駐機場|스탠드 stand spot
c|cargo|package_2|화물|Cargo|貨物|cargo freight
c|uld|deployed_code|ULD|ULD|ULD|컨테이너 container
c|pallet|pallet|팔레트|Pallet|パレット|적재 pallet
c|weight|weight|탑재 관리|Weight and balance|搭載管理|중량 무게 load control balance
c|store|inventory_2|창고|Warehouse|上屋|보관 재고 warehouse
c|truck|local_shipping|운송|Trucking|輸送|트럭 배송 truck
c|dg|dangerous|위험물|Dangerous goods|危険物|dg dangerous
c|animal|pets|동물 운송|Live animals|動物輸送|반려동물 pet animal
m|fix|build|정비|Maintenance|整備|수리 mro repair
m|engineer|engineering|정비사|Engineers|整備士|기술 engineer
m|ladder|tools_ladder|점검|Inspection|点検|체크 inspection
m|part|settings|부품|Parts|部品|부속 parts
m|aog|construction|AOG|AOG|AOG|결함 고장 aog defect
m|oil|oil_barrel|유류 · 오일|Oil|オイル|oil
w|sun|partly_cloudy_day|기상|Weather|気象|날씨 weather
w|rain|thunderstorm|뇌우|Thunderstorm|雷雨|비 천둥 storm
w|wind|air|강풍|Wind|強風|측풍 바람 wind
w|typhoon|storm|태풍|Typhoon|台風|typhoon
w|snow|severe_cold|강설 · 저온|Snow and cold|降雪・低温|눈 snow cold
w|asia|globe_asia|국제선|International|国際線|아시아 노선 세계 international
w|japan|temple_buddhist|일본|Japan|日本|도쿄 오사카 후쿠오카 japan
w|resort|beach_access|휴양지|Leisure routes|リゾート路線|동남아 괌 휴가 beach
w|route|route|노선|Routes|路線|노선망 network route
w|map|map|지도|Map|地図|map
s|safety|health_and_safety|안전|Safety|安全|sms safety
s|guard|local_police|보안|Security|保安|경찰 검색 security
s|alert|emergency_home|비상|Emergency|緊急|긴급 사고 emergency
s|warn|warning|주의|Caution|注意|경고 warning
s|audit|verified_user|수검 · 감사|Audit|監査・受検|점검 인증 audit
s|check|checklist|점검표|Checklist|チェックリスト|확인 checklist
s|med|medical_services|의료|Medical|医療|응급 건강 medical
b|sales|trending_up|영업|Sales|営業|매출 실적 sales
b|chart|monitoring|실적|Performance|実績|지표 통계 kpi
b|fare|sell|운임|Fares|運賃|가격 요금 fare price
b|money|payments|재무|Finance|財務|회계 예산 자금 finance
b|receipt|receipt_long|정산 · 경비|Expenses|精算・経費|영수증 비용 expense
b|promo|campaign|홍보 · 공지|Announcements|広報・お知らせ|전사 마케팅 공지 announce marketing
b|photo|photo_camera|콘텐츠|Content|コンテンツ|사진 촬영 photo
b|event|celebration|행사 · 프로모션|Events|イベント|이벤트 프로모션 event
b|deal|handshake|제휴 · 거래처|Partners|提携・取引先|협력 고객사 조업사 partner
b|contract|contract|계약|Contracts|契約|법무 contract
b|law|gavel|법무|Legal|法務|규정 legal
h|team|groups|팀|Team|チーム|부서 본부 team
h|hr|badge|인사|HR|人事|채용 사원증 hr
h|train|school|교육|Training|教育|훈련 training
h|shift|calendar_month|근무표|Roster|勤務表|스케줄 일정 교대 roster
h|office|corporate_fare|본부 · 사무실|Office|本部・事務所|회사 지원 총무 office
h|station|location_on|지점|Station|支店|공항 station
h|hotel|hotel|숙소|Hotel|宿泊|호텔 체류 layover hotel
h|sports|sports_tennis|동호회|Clubs|サークル|운동 club sports
h|coffee|local_cafe|휴게|Break|休憩|커피 잡담 coffee
o|chat|forum|대화|Chat|会話|채널 chat
o|note|edit_note|메모|Notes|メモ|기록 note
o|folder|folder_open|자료|Files|資料|경영 전략 문서 files
o|approve|approval_delegation|결재|Approvals|決裁|기안 approval
o|bell|notifications|알림|Alerts|お知らせ|alert bell
o|it|computer|전산|IT|システム|시스템 정보 개발 it system
o|meet|meeting_room|회의|Meetings|会議|meeting
o|idea|lightbulb|제안|Ideas|提案|아이디어 idea
o|task|task_alt|할 일|Tasks|タスク|완료 task
o|flag|flag|목표|Goals|目標|okr goal
o|lock|lock|비공개|Private|非公開|private'''.split('\n')
# 이름으로 아이콘 정하기(위에서부터 먼저 맞는 것)
KW=[('제방빙|제설|디아이싱|de-?ic|除雪|除氷','deice'),('AOG','aog'),('장비|GSE|토잉|견인|機材','gse'),('벨트로더|상하역','belt'),('수검|감사|심사|audit|監査|受検','audit'),('회의|미팅|meeting|会議','meet'),('위험물|dangerous|危険物','dg'),('수하물|baggage|手荷物','bag'),('급유|연료|fuel|給油','fuel'),('기내식|케이터링|식당|점심|맛집|catering|機内食','catering'),('청소|미화|clean|清掃','clean'),('탑재|중량|load ?control|搭載','weight'),('화물|cargo|貨物','cargo'),('램프|ramp|ランプ','cart'),('정비|maint|整備','fix'),('승무|객실|cabin|crew|客室','cabin'),('일본|도쿄|나리타|하네다|오사카|간사이|후쿠오카|삿포로|japan|日本','japan'),('동남아|괌|사이판|휴양','resort'),('국제선|미주|유럽|international|国際','asia'),('노선|네트워크|route|路線','route'),('슬롯|slot','slot'),('근무표|교대|로스터|스케[줄쥴]|일정|roster|勤務|予定','shift'),('정시|지연|on-?time|delay|定時|遅延','ontime'),('기상|날씨|태풍|weather|気象','sun'),('프로모션|이벤트|행사|event|イベント','event'),('계약|contract|契約','contract'),('법무|규정|legal|法務','law'),('운임|요금|fare|運賃','fare'),('경비|정산|expense|精算|経費','receipt'),('회계|재무|예산|자금|finance|財務|経理','money'),('전산|IT|시스템|개발|정보|システム','it'),('교육|훈련|train|教育|訓練','train'),('채용|인사|HR|人事|採用','hr'),('홍보|마케팅|광고|marketing|広報','promo'),('콘텐츠|사진|영상|photo','photo'),('버스|차량|셔틀|bus','bus'),('안전|safety|安全','safety'),('보안|security|保安','guard'),('비상|사고|emergency|緊急','alert'),('고객사|거래처|제휴|조업사|협력|partner|取引先','deal'),('고객|서비스|민원|customer|お客様','desk'),('여객|체크인|카운터|passenger|旅客','checkin'),('라운지|lounge','lounge'),('영업|매출|sales|営業','sales'),('실적|지표|통계|KPI|実績','chart'),('동호회|운동|클럽|club','sports'),('운항|통제|상황|control|運航','control'),('경영|지원|총무|전략|기획|office|総務|経営','office'),('지점|공항|station|支店|空港','station')]
KIND={'all':'promo','ops':'depart','hq':'office','dept':'team','part':'team','stn':'arrive','priv':'chat','pub':'chat'}
# 글꼴: 분류 → (키, 이름 한·영·일, Google Fonts 이름, 크기 보정 px)
FG=[('clean','깔끔한 글꼴','Clean','すっきり'),('style','세련된 글꼴','Stylish','スタイリッシュ'),('serif','명조','Serif','明朝'),('hand','손글씨 · 귀여운 글꼴','Handwriting','手書き'),('jp','일본어 글꼴','Japanese','日本語書体')]
F=[('','clean','사이트 기본','Site default','サイト標準','',0),('noto','clean','노토 산스','Noto Sans','Noto Sans','Noto Sans KR:wght@400;700',0),('gothica','clean','고딕 A1','Gothic A1','Gothic A1','Gothic A1:wght@400;700',0),('asta','clean','아스타 산스','Asta Sans','Asta Sans','Asta Sans:wght@400;700',0),('nanum','clean','나눔고딕','Nanum Gothic','Nanum Gothic','Nanum Gothic:wght@400;700',0),('gowun','clean','고운돋움','Gowun Dodum','Gowun Dodum','Gowun Dodum',0),('sun','clean','해바라기','Sunflower','Sunflower','Sunflower:wght@500;700',0),
 ('orbit','style','오르빗','Orbit','Orbit','Orbit',0),('hahm','style','함렛','Hahmlet','Hahmlet','Hahmlet:wght@400;700',0),('stylish','style','스타일리시','Stylish','Stylish','Stylish',1),('gugi','style','구기','Gugi','Gugi','Gugi',-.5),('dohyeon','style','도현','Do Hyeon','Do Hyeon','Do Hyeon',1),('jua','style','주아','Jua','Jua','Jua',0),('grand','style','그란디플로라','Grandiflora One','Grandiflora One','Grandiflora One',.5),
 ('notos','serif','노토 세리프','Noto Serif','Noto Serif','Noto Serif KR:wght@400;700',0),('batang','serif','고운바탕','Gowun Batang','Gowun Batang','Gowun Batang:wght@400;700',0),('myeongjo','serif','나눔명조','Nanum Myeongjo','Nanum Myeongjo','Nanum Myeongjo:wght@400;700',0),('song','serif','송명','Song Myung','Song Myung','Song Myung',.5),('diph','serif','디필레이아','Diphylleia','Diphylleia','Diphylleia',.5),
 ('pen','hand','나눔펜','Nanum Pen','Nanum Pen','Nanum Pen Script',4),('gaegu','hand','개구','Gaegu','Gaegu','Gaegu:wght@400;700',2),('hi','hand','하이멜로디','Hi Melody','Hi Melody','Hi Melody',3),('gamja','hand','감자꽃','Gamja Flower','Gamja Flower','Gamja Flower',2.5),('poor','hand','푸어스토리','Poor Story','Poor Story','Poor Story',1.5),('dongle','hand','동글','Dongle','Dongle','Dongle:wght@400;700',8),('single','hand','싱글데이','Single Day','Single Day','Single Day',2),
 ('zenk','jp','젠 카쿠 고딕','Zen Kaku Gothic','Zen角ゴシック','Zen Kaku Gothic New:wght@400;700',0),('zenm','jp','젠 마루 고딕','Zen Maru Gothic','Zen丸ゴシック','Zen Maru Gothic:wght@400;700',0),('lseed','jp','라인 시드','LINE Seed','LINE Seed','LINE Seed JP:wght@400;700',0),('shippori','jp','십포리 명조','Shippori Mincho','しっぽり明朝','Shippori Mincho:wght@400;700',0),('klee','jp','클레','Klee','クレー','Klee One:wght@400;600',.5)]
def path(n):
    p=os.path.join(SRC,n+'-fill.svg');s=open(p).read();d=re.findall(r' d="([^"]+)"',s);assert len(d)==1 and 'viewBox="0 -960 960 960"' in s,n;return d[0]
ic={};seen=set()
for l in I:
    g,k,n,ko,en,ja,q=l.split('|');assert k not in ic and re.fullmatch('[a-z]{2,10}',k),k;ic[k]=[g,ko,en,ja,q,path(n)]
for _,k in KW:assert k in ic,k
for k in KIND.values():assert k in ic,k
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
o='''/* ═════════ Garrula 공용 묶음 v1 — 채널 아이콘 · 글꼴(Works · Ground가 같은 파일을 그대로 씀) ═════════
   tools/gx_set.py로 만듦. 직접 고치지 않음. 아이콘 그림: Google Material Symbols Rounded, Apache License 2.0(https://www.apache.org/licenses/LICENSE-2.0)
   저장 값: 채널 아이콘은 a:<키>(예 a:depart), 글꼴은 GFN의 키. l = 0 한국어 · 1 영어 · 2 일본어 */
const GXSET_V=1;
const GXAG=%s;   /* 분야: 키, 색, 한 · 영 · 일 */
const GXA=%s;   /* 아이콘: 분야, 한 · 영 · 일, 찾는 말, 그림 */
const GXAK=%s,GXAW=%s.map(([r,k])=>[new RegExp(r,'i'),k]);   /* 채널 종류별 · 이름별 기본 아이콘(위에서부터 먼저 맞는 것) */
const GXAC1=Object.fromEntries(GXAG.map(g=>[g[0],g[1]]));
const gxaT=k=>{const a=GXA[k];return a?`<span class="gai" style="--c:${GXAC1[a[0]]}"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${a[5]}"/></svg></span>`:'';};
/* 채널에 맞는 아이콘 키: 종류(all · ops · stn)가 먼저, 다음은 이름, 없으면 종류별 기본 */
const gxaFor=(kind,name)=>{if(kind==='all'||kind==='ops'||kind==='stn')return GXAK[kind];const m=GXAW.find(x=>x[0].test(name||''));return m?m[1]:GXAK[kind]||'chat';};
const GFNG=%s;   /* 글꼴 분류: 키, 한 · 영 · 일 */
const GFN=%s;   /* 글꼴: 분류, 한 · 영 · 일, Google Fonts 이름, 크기 보정 px */
const gfnFam=k=>(GFN[k]&&GFN[k][4]||'').split(':')[0],gfnQ=k=>'family='+GFN[k][4].replace(/ /g,'+');
const gfnUrl=k=>'https://fonts.googleapis.com/css2?'+gfnQ(k)+'&display=swap';
/* 고르기 전에 글꼴 이름을 그 글꼴로 보여 줌: 이름에 쓴 글자만 받는 아주 작은 파일 */
const gfnPrevUrl=()=>{const K=Object.keys(GFN).filter(Boolean);return 'https://fonts.googleapis.com/css2?'+K.map(k=>'family='+gfnFam(k).replace(/ /g,'+')+(k==='sun'?':wght@500':'')).join('&')+'&text='+encodeURIComponent([...new Set(K.map(k=>GFN[k].slice(1,4).join('')).join(''))].sort().join(''))+'&display=swap';};
const GFZK={s:.9,m:1,l:1.13,xl:1.29};   /* 글자 크기: 대화 · 왼쪽 목록 · 머리글에 함께 적용하는 배율 */
'''%(J([list(g) for g in G]),J(ic).replace('],"','],\n"'),J(KIND),J([list(k) for k in KW]),J([list(f) for f in FG]),J({f[0]:[f[1],f[2],f[3],f[4],f[5],f[6]] for f in F}))
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','_ui_gxset.js');open(out,'w',encoding='utf-8').write(o);print(len(ic),'아이콘',len(F),'글꼴',len(o.encode()),'바이트')
