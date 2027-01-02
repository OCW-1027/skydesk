/* ── 3.88.0 D8 영업 실적 분석(영업정보시스템) — 노선 · 편 · 판매채널 · 판매지역별 실적, 전년 · 2019 · 계획 대비, 타사 탑승률 비교(시장 분석 자료), 보고서 만들기, 원자료(추출 형식) ──
   자료: 시연용 가상 실적. 지금 운항 스케줄(SCHED_W26)의 노선 · 편으로 2015-01 ~ 2026-11을 만듦(성수기 · 비수기, 2019 일본 불매, 코로나 국제선 중단 · 회복, 유류할증 흐름).
   실제 회사 자료가 아니며 숫자는 화면 시연용. 같은 원본이면 언제 열어도 같은 숫자(난수 씨앗 고정). 화면 이름은 사용자 입장에서 선택 쉽게(칩) · 표 · 그래프 · 다운로드 */
const SIS={d:null,v:'sum',f:null,q:'',rk:'',rep:null,rawN:300};
const SIS_Y0=2015,SIS_N=(2026-SIS_Y0)*12+11;   // 2015-01 ~ 2026-11 (월 번호 0 ~ 142)
const sisYm=i=>`${SIS_Y0+Math.floor(i/12)}-${pad(i%12+1)}`,sisYr=i=>SIS_Y0+Math.floor(i/12),sisMo=i=>i%12+1;
const SIS_KR=new Set(['ICN','GMP','CJU','PUS','TAE','CJJ','KWJ','RSU','USN','MWX','YNY','KPO','HIN','WJU','KUV']);
const sisH=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const sisR=(...k)=>(sisH(k.join('|'))%100000)/100000;   // 0 ~ 1 고정 난수
/* 성수기 · 비수기 지수(1 ~ 12월) */
const SIS_SEA={'국내':[.88,.93,.84,.95,.98,.9,1.03,1.09,.95,1.01,.93,.87],'일본':[1.03,.96,1.01,.93,.95,.89,.95,1.06,.92,1,.98,1.06],'중국':[.9,.96,.85,.95,1,.92,1.03,1.06,.95,1.01,.88,.85],
  '동북아':[1,1.06,.92,.95,.95,.9,1.01,1.05,.92,1.01,.93,.98],'동남아':[1.09,1.03,.9,.85,.84,.85,1.01,1.09,.88,.9,.93,1.06],'대양주':[1.08,1.02,.9,.86,.85,.86,1.02,1.08,.89,.92,.93,1.06],'유럽':[.84,.8,.86,.95,1.01,1.03,1.09,1.1,1.02,.98,.85,.88],'미주':[.86,.82,.88,.95,1,1.04,1.09,1.1,1.01,.97,.86,.9]};
Object.assign(SIS_SEA,{'서남아':[.96,.95,1,1,.94,.9,.95,1,.95,1.04,1.06,1.1],'중동':[1.02,1,1.02,.98,.92,.88,.92,.98,.98,1.04,1.06,1.08],'CIS·중앙아':[.84,.84,.9,1,1.05,1.06,1.1,1.1,1.05,1,.9,.9]});   // 3.98.0 지역 세분
const SIS_FUEL={2015:.3,2016:.1,2017:.2,2018:.45,2019:.4,2020:.15,2021:.3,2022:1,2023:.8,2024:.6,2025:.5,2026:.5};
/* 판매채널: [직간, 지역채널, 그룹, 채널, 판매지역그룹, 운임 계수, 2015 비중, 2026 비중] — 한국 판매 / 해외 판매 따로 */
const SIS_CHK=[['직판','한국직판','직판 online','IBE',1,.98,.12,.09],['직판','한국직판','직판 online','모바일(앱)',1,.97,.04,.27],['직판','한국직판','직판 online','모바일(웹)',1,.98,.08,.06],['직판','한국직판','직판 online','Meta(IBE)',1,.96,0,.03],['직판','한국직판','직판 online','Meta(모바일)',1,.96,0,.03],
  ['직판','한국직판','직판 offline','콜센터',1,1.05,.06,.02],['직판','한국직판','직판 offline','공항',1,1.15,.03,.01],['직판','한국직판','직판 offline','기타직판',1,1,.01,.01],
  ['간판','한국간판','간판 offline','BSP',1,1.04,.35,.17],['간판','한국간판','간판 offline','PSA(한국)',1,.86,.04,.03],['간판','한국간판','간판 offline','전세업체',1,.7,.05,.04],['간판','한국간판','간판 online','OTA(API)',1,.95,.1,.21],['간판','한국간판','간판 online','파트너쉽',1,.93,.02,.04]];
const SIS_CHF=[['직판','해외직판','직판 online','IBE',2,.98,.18,.14],['직판','해외직판','직판 online','모바일(앱)',2,.97,.03,.16],['직판','해외직판','직판 online','모바일(웹)',2,.98,.07,.08],['직판','해외직판','직판 offline','공항',2,1.12,.06,.03],
  ['간판','해외간판','간판 offline','BSP',2,1.05,.38,.24],['간판','해외간판','간판 offline','GSA',2,1,.12,.08],['간판','해외간판','간판 offline','PSA(해외)',2,.86,.06,.05],['간판','해외간판','간판 online','OTA(API)',2,.95,.1,.22]];
const SIS_CH=SIS_CHK.concat(SIS_CHF);   // 번호 0 ~ 12 한국 판매, 13 ~ 20 해외 판매
const SIS_FPOS={'일본':.5,'중국':.38,'동북아':.42,'동남아':.24,'대양주':.15,'유럽':.3,'미주':.35,'서남아':.35,'중동':.3,'CIS·중앙아':.4};   // 들어오는 편(해외 출발)의 해외 판매 비중
/* 3.98.0 가상 운항 이력 — 지금 운항표에 없는 과거 · 장거리 노선. [나가는 편, 들어오는 편, 출발, 도착, 요일, 시작 월 번호(2015-01 = 0), 끝(이 달부터 없음), 코로나 뒤 재개 월(0 = 재개 안 함), 계절 운항 월] */
const SIS_HIST=[['403','404','ICN','FRA','1357',0,62],['409','410','ICN','ZAG','36',40,58,null,[5,6,7,8,9,10]],['411','412','ICN','BUD','246',99],
  ['511','512','ICN','LAX','D',0],['515','516','ICN','HNL','D',5],['513','514','ICN','SFO','1357',17],['517','518','ICN','SEA','246',40,null,101],
  ['521','522','ICN','GUM','D',0],['523','524','ICN','SPN','D',0],['503','504','ICN','BNE','246',48,null,0],
  ['351','352','ICN','TAS','25',30],['353','354','ICN','ALA','36',54],['361','362','ICN','DEL','147',36,null,0]];
const SIS_ST={'ICN-CDG':3,'ICN-FCO':14,'ICN-BCN':27,'ICN-YVR':29,'ICN-SYD':22};   // 지금 운항 장거리 노선의 (가상) 첫 운항 월
const SIS_HAUL=['단거리','중거리','장거리'],sisHaul=km=>km<3000?'단거리':km<6000?'중거리':'장거리';   // 3,000km · 6,000km 기준
/* 3.98.0 가상 여행사(대리점) — [이름, 유형, 판매 국가('KR' · '*' 어디서나 · 나라 목록), 판매채널 번호, 기본 비중, 지역별 배수(_ = 그 밖), 해마다 성장, 2020 · 2021 배수, 시작 연도]. 이름 · 번호는 모두 가상 */
const SIS_AG=[['한빛투어','pkg','KR',[8,9],10,{'일본':1.1,'동남아':1.2,'유럽':1.3,'국내':.6},0,.4],['누리여행','pkg','KR',[8,9],8,{'동남아':1.3,'대양주':1.4,'국내':.6},0,.4],['푸른하늘여행사','pkg','KR',[8,9],5,{'유럽':1.7,'미주':1.3,'국내':.4},.01,.4],
  ['바다건너투어','spc','KR',[8,10],4,{'동남아':2.6,'_':.35}],['사쿠라트래블코리아','spc','KR',[8,9],4,{'일본':3.2,'_':.15}],['대륙여행사','spc','KR',[8,10],3,{'중국':3,'동북아':1.5,'CIS·중앙아':1.6,'_':.2}],
  ['한결비즈트래블','btm','KR',[8],5,{'미주':1.7,'유럽':1.6,'중국':1.3,'서남아':1.6},0,.6],['코리아코퍼릿트래블','btm','KR',[8],3,{'미주':1.5,'유럽':1.4,'CIS·중앙아':1.4},0,.6],
  ['별빛투어','con','KR',[10],6,{'동남아':1.5,'대양주':1.6}],['하늘길콘솔','con','KR',[8,10],3,{}],['트래블링크','ota','KR',[11],8,{},.06],['여행가자닷컴','ota','KR',[11],5,{},.09],
  ['월드트립','ota','*',[11,20],6,{},.1],['트립허브','ota','*',[11,20],3,{},.13,1,2016],['유로라인투어','spc','KR',[8,9],2,{'유럽':4.5,'_':.1}],['아메리카플러스','spc','KR',[8],2,{'미주':4.5,'대양주':1.4,'_':.1}],
  ['한빛카드 여행몰','ptn','KR',[12],5,{}],['한마음골프여행','con','KR',[10],2,{'동남아':2,'일본':1.5,'국내':1.6}],['기타 국내 여행사','etc','KR',[8,9,10,11,12],3,{}],
  ['ひかりトラベル','ovs',['JP'],[17,19],6,{}],['あさひ旅行社','ovs',['JP'],[17,19,20],4,{}],['华星国际旅行社','ovs',['CN'],[17,19],5,{}],['宝岛旅游','ovs',['TW','HK','MO'],[17,19],4,{}],
  ['Saigon Star Travel','ovs',['VN'],[17,19],4,{}],['Siam Sky Tours','ovs',['TH','SG','MY','ID','PH','KH','LA'],[17,19],3,{}],['EuroAsia Travel','ovs',['DE','FR','IT','ES','HR','HU','GB','NL'],[17,19],4,{}],
  ['Pacific Bridge Travel','ovs',['US','CA'],[17,19],4,{}],['Southern Cross Holidays','ovs',['AU','NZ','GU','MP'],[17,19],3,{}],['Silk Road Travel','ovs',['UZ','KZ','IN','RU'],[17,19],3,{}],
  ['Atlas Aviation GSA','gsa','*',[18],5,{}],['기타 해외 여행사','etc','*',[17,18,19,20],2,{}]];
const SIS_AGT={pkg:'패키지',btm:'상용(BTM)',ota:'온라인(OTA)',spc:'지역 전문',con:'콘솔 · 전세',ptn:'제휴',ovs:'해외 현지',gsa:'GSA',etc:'기타'};
const sisAgNo=j=>String(17300000+j*41057+(sisH('ag'+j)%997));   // 가상 대리점 번호(IATA 번호 형식만 흉내)
let SIS_AGC=new Map();
/* 여행사별 몫: 판매채널 · 소노선 · 연도 → {여행사 번호: 비율(합 1)} */
function sisAgW(ci,s,y){const k=ci*1e7+s*100+(y-2000);let r=SIS_AGC.get(k);if(r)return r;r={};const x=SIS.d.S[s],fo=ci>=13,W=[];let t=0;
  SIS_AG.forEach((a,j)=>{let w=0;const c=a[2];if(a[3].includes(ci)&&!(a[8]&&y<a[8])&&(c==='*'||(fo?Array.isArray(c)&&c.includes(x.cty):c==='KR'))){const f=a[5]||{};w=a[4]*(f[x.reg]!=null?f[x.reg]:f._!=null?f._:1)*Math.pow(1+(a[6]||0),y-SIS_Y0)*((y===2020||y===2021)?(a[7]!=null?a[7]:1):1)*(.85+.3*sisR('ag',j,ci,y));}W.push(w);t+=w;});
  if(t>0)W.forEach((w,j)=>{if(w>0)r[j]=w/t;});SIS_AGC.set(k,r);return r;}
const SIS_BR={ICN:'서울',GMP:'서울',PUS:'부산',TAE:'대구',CJU:'제주',CJJ:'청주',KWJ:'광주'};
function sisGeo(c){try{const g=mkGeo(c),cc=MKC[g.cty||''];return {nm:g.nm||c,cty:g.cty||'',ctyN:cc?cc[0]:(g.cty||''),reg:g.cty==='KR'?'국내':cc?cc[1]:'기타'};}catch(e){return {nm:c,cty:'',ctyN:'',reg:'기타'};}}
function sisKm(a,b){try{const d=mgKm(a,b);if(d>0)return d;}catch(e){}return 1000;}
/* 자료 만들기 — S: 소노선(방향별), F: 편 줄(소노선 · 월 · 편), C: 판매 줄(소노선 · 월 · 채널) */
function sisBuild(){
  const src=typeof SCHED_W26==='string'?SCHED_W26:'',seg={};
  src.split(/[|\n]/).map(x=>x.trim()).filter(x=>/^\d/.test(x)).forEach(x=>{const [fn,o,d,,,dow,st]=x.split(/\s+/);if(!o||!d)return;const k=o+'-'+d;const sg=(seg[k]=seg[k]||{o,d,fl:[]}),dw=dow==='D'?'1234567':String(dow||''),ex=sg.fl.find(f=>f.fn===fn);if(ex){ex.dow=[...new Set((ex.dow+dw).split(''))].sort().join('');}else sg.fl.push({fn,dow:dw});});
  const H={};SIS_HIST.forEach(h=>{const dw=h[4]==='D'?'1234567':h[4];[[h[0],h[2],h[3]],[h[1],h[3],h[2]]].forEach(([fn,o,d])=>{const k=o+'-'+d;if(seg[k])return;seg[k]={o,d,fl:[{fn,dow:dw}]};H[k]=h;});});   // 3.98.0 가상 운항 이력
  const S=[],RT={};
  for(const k of Object.keys(seg)){const x=seg[k],kr=SIS_KR.has(x.o),dom=kr&&SIS_KR.has(x.d),fe=dom?null:kr?x.d:SIS_KR.has(x.d)?x.o:x.d,g=fe?sisGeo(fe):{reg:'국내',ctyN:'한국',cty:'KR',nm:''};
    const rk=dom?(x.o<x.d?x.o+'-'+x.d:x.d+'-'+x.o):SIS_KR.has(x.o)?x.o+'-'+x.d:SIS_KR.has(x.d)?x.d+'-'+x.o:(RT[x.d+'-'+x.o]?x.d+'-'+x.o:x.o+'-'+x.d);
    const reg=g.reg==='기타'||g.reg==='아프리카'?'동남아':g.reg,km=sisKm(x.o,x.d);   // 3.98.0 서남아 · 중동 · CIS · 중앙아를 따로 둠
    /* 운항 시작 월: 지역 · 출발 공항 · 고정 난수. 12월 신규(마카오 · 간사이–괌 · 고베)는 자료 기간 뒤라 없음 */
    const r0=sisR('st',rk),major=['ICN-NRT','ICN-KIX','ICN-FUK','GMP-CJU','CJU-GMP','CJJ-CJU','TAE-CJU','KWJ-CJU','ICN-TAO','ICN-BKK','ICN-DAD','ICN-TPE','ICN-CTS','ICN-OKA','PUS-FUK','PUS-KIX','TAE-KIX','TAE-FUK','TAE-NRT'].includes(rk);
    const base={'국내':0,'일본':0,'중국':12,'동북아':24,'동남아':12,'대양주':36,'유럽':112,'미주':120}[reg]||24;
    let st=major?(reg==='국내'||reg==='일본'?0:Math.floor(r0*12)):base+Math.floor(r0*(reg==='유럽'||reg==='미주'?14:72));if(['ICN-MFM','CJU-MFM','KIX-GUM','ICN-UKB'].includes(rk))st=999;if(rk==='GMP-PUS')st=96+Math.floor(r0*6);if(reg==='대양주'&&/SYD/.test(rk))st=126;if(SIS_ST[rk]!=null)st=SIS_ST[rk];const h=H[k];if(h)st=h[5];
    RT[rk]=1;S.push({k,o:x.o,d:x.d,rk,reg,ctyN:g.ctyN,cty:g.cty,haul:sisHaul(km),hist:!!h,end:h&&h[6]!=null?h[6]:null,res:h&&h[7]!=null?h[7]:null,sea:h&&h[8]?h[8]:null,fe,dom,out:!!(kr),km,st,fl:x.fl,seats:km>5200?347:189,lf0:dom?.86+sisR('lf',k)*.05:.76+sisR('lf',k)*.1});}
  S.sort((a,b)=>a.rk<b.rk?-1:a.rk>b.rk?1:a.out===b.out?0:a.out?-1:1);
  const F={s:[],m:[],fn:[],ops:[],seat:[],pax:[],rev:[],fare:[],yq:[],w:[]},C={s:[],m:[],c:[],pax:[],fare:[],yq:[]},dim=(y,m)=>new Date(y,m,0).getDate();
  for(let m=0;m<SIS_N;m++)S.forEach((x,si)=>{if(m<x.st)return;if(x.end!=null&&m>=x.end)return;if(x.res!=null&&m>=62&&(x.res===0||m<x.res))return;if(x.sea&&!x.sea.includes(sisMo(m)))return;{const y=sisYr(m),mo=sisMo(m),sea=(SIS_SEA[x.reg]||SIS_SEA['동남아'])[mo-1],intl=!x.dom;
      let opsF=1,lfF=1,frF=1;
      if(intl&&m>=62&&m<89){opsF=m<65?.35:.06;lfF=.55;}else if(intl&&m>=89&&m<96){opsF=.3+(m-89)*.1;lfF=.82;frF=1.25;}else if(intl&&m>=96&&m<108){frF=1.15;}   // 코로나: 2020-03 ~ 2022-05 국제선 거의 중단, 2022 하반기 회복 · 운임 강세
      if(!intl&&m>=62&&m<90){opsF=1.18;frF=.82;lfF=1.04;}
      if(x.reg==='일본'&&m>=55&&m<62){lfF*=.68;frF*=.8;opsF*=.75;}   // 2019-08 ~ 2020-02 일본 여행 감소
      const days=dim(y,mo),fl=[];let paxT=0,seatT=0;
      x.fl.forEach((f,fi)=>{if(m<x.st+fi*7)return;let n=0;for(let dd=1;dd<=days;dd++){const w=new Date(y,mo-1,dd).getDay()||7;if(f.dow.includes(String(w)))n++;}n=Math.round(n*opsF*(opsF<1&&fi>0?.5:1));if(n<1)return;
        const lf=Math.max(.22,Math.min(.97,x.lf0*sea*lfF*(1+(y-SIS_Y0)*.004)*(1+(sisR('n',x.k,m,fi)-.5)*.08)*(fi===0?1.02:.97))),seat=n*x.seats,pax=Math.round(seat*lf);fl.push([f.fn,n,seat,pax]);paxT+=pax;seatT+=seat;});
      if(!paxT)return;
      /* 운임(편도 · 1인): 거리 · 성수기 · 물가 · 시기, 유류할증 */
      const ar=(x.dom?30000+40*Math.pow(x.km,.9):60000+70*Math.pow(x.km,.97))*(.78+.45*(sea-.84)/.26)*Math.pow(1.025,y-SIS_Y0)*frF*(1+(sisR('fr',x.k,m)-.5)*.06),yq=x.dom?(m>=84?3300+Math.round(SIS_FUEL[y]*8000/100)*100:2200):Math.round((8000+6*x.km)*(SIS_FUEL[y]||.4)/100)*100;
      /* 판매채널 비중: 2015 → 2026 직선, 국내선은 해외 판매 없음 · OTA · 공항 조금 더 */
      const t=Math.min(1,(y-SIS_Y0+(mo-1)/12)/11.9),fpos=x.dom?0:x.out?(x.reg==='일본'?.28:.12):(SIS_FPOS[x.reg]||.3),W=[];let wk=0,wf=0;
      SIS_CH.forEach((c,ci)=>{let w=c[6]+(c[7]-c[6])*t;if(x.dom&&c[3]==='BSP')w*=.45;if(x.dom&&(c[3]==='OTA(API)'||c[3]==='공항'))w*=1.4;if((x.reg==='동남아'||x.reg==='대양주')&&c[3]==='전세업체')w*=2.2;if(c[3].startsWith('Meta')&&y<2019)w=0;w*=.85+sisR('w',x.k,ci,y)*.3;W.push(w);if(ci<13)wk+=w;else wf+=w;});
      let fT=0,yT=0;const cp=[];
      const CS=SIS_CH.map((c,ci)=>ci<13?(1-fpos)*W[ci]/wk:fpos?fpos*W[ci]/wf:0),CP=sisSplit(paxT,CS);   /* W540-14 나머지 보존 배분(합계 = 탑승객) */
      SIS_CH.forEach((c,ci)=>{const p=CP[ci];if(p<=0)return;const fa=Math.round(p*ar*c[5]),yy=Math.round(p*yq);cp.push([ci,p,fa,yy]);fT+=fa;yT+=yy;});
      const cpx=cp.reduce((a,r)=>a+r[1],0)||1;
      cp.forEach(r=>{C.s.push(si);C.m.push(m);C.c.push(r[0]);C.pax.push(r[1]);C.fare.push(r[2]);C.yq.push(r[3]);});
      /* W541-04: 편 실적 = 판매채널마다 편에 정수 배분한 칸(sisCell과 같은 계산)의 합 — 편별 · 채널 · 여행사 · 원자료가 같은 칸을 씀 */
      const FW=fl.map(r=>r[3]),FP=fl.map(()=>0),FF=fl.map(()=>0),FY=fl.map(()=>0);cp.forEach(r=>{const a1=sisSplit(r[1],FW),a2=sisSplit(r[2],FW),a3=sisSplit(r[3],FW);for(let q=0;q<fl.length;q++){FP[q]+=a1[q];FF[q]+=a2[q];FY[q]+=a3[q];}});fl.forEach((r,q)=>{F.s.push(si);F.m.push(m);F.fn.push(r[0]);F.ops.push(r[1]);F.seat.push(r[2]);F.pax.push(FP[q]);F.fare.push(FF[q]);F.yq.push(FY[q]);F.w.push(FW[q]);});}});
  const idx=A=>{const o=new Int32Array(SIS_N+2).fill(-1);for(let i=A.length-1;i>=0;i--)o[A[i]]=i;let nx=A.length;for(let m=SIS_N+1;m>=0;m--){if(o[m]<0)o[m]=nx;else nx=o[m];}return o;};
  const RTS=[...new Set(S.map(x=>x.rk))].sort();
  const FL={};F.s.forEach((s0,j)=>{const k=s0*1e4+F.m[j];(FL[k]=FL[k]||[]).push(j);});
  return {S,F,C,FL,FI:idx(F.m),CI:idx(C.m),RTS,reg:Object.fromEntries(S.map(x=>[x.rk,x.reg]))};}
/* W541-04 · 05: 판매채널 한 줄(i) → 편 → 여행사 정수 배분표. 모든 화면 · 원자료 · CSV가 이 표를 씀(나머지 보존, 합계 일치) */
const SIS_CELL=new Map();
function sisCell(i){let r=SIS_CELL.get(i);if(r)return r;const D=SIS.d,s=D.C.s[i],m=D.C.m[i],L=D.FL[s*1e4+m]||[],W=L.map(j=>D.F.w[j]),P=sisSplit(D.C.pax[i],W),Fa=sisSplit(D.C.fare[i],W),Y=sisSplit(D.C.yq[i],W),ci=D.C.c[i];r=[];
  const AW=SIS_CH[ci][0]==='간판'?Object.entries(sisAgW(ci,s,sisYr(m))).map(([a,w])=>[+a,w]):null;
  L.forEach((j,q)=>{if(!AW){if(P[q]||Fa[q]||Y[q])r.push([j,-1,P[q],Fa[q],Y[q]]);return;}const w=AW.map(x=>x[1]),a1=sisSplit(P[q],w),a2=sisSplit(Fa[q],w),a3=sisSplit(Y[q],w);AW.forEach((x,k)=>{if(a1[k]||a2[k]||a3[k])r.push([j,x[0],a1[k],a2[k],a3[k]]);});});
  if(SIS_CELL.size>400000)SIS_CELL.clear();SIS_CELL.set(i,r);return r;}
/* 필터 */
function sisF0(){return {from:SIS_N-12,to:SIS_N-1,per:'l12',cmp:'yoy',reg:'',haul:'',ag:'',rts:[],dir:'',sale:'',grp:'',pos:'',by:'rt',sort:'rev'};}
function sisSegOk(x,F){if(F.reg&&x.reg!==F.reg)return false;if(F.haul&&x.haul!==F.haul)return false;if(F.rts.length&&!F.rts.includes(x.rk))return false;if(F.dir==='out'&&!x.out)return false;if(F.dir==='in'&&x.out)return false;return true;}
function sisChOk(ci,F){const c=SIS_CH[ci];if(F.sale&&c[0]!==F.sale)return false;if(F.grp&&c[2]!==F.grp)return false;if(F.pos==='kr'&&ci>=13)return false;if(F.pos==='ov'&&ci<13)return false;return true;}
const sisAgOn=F=>F.ag!==''&&F.ag!=null,sisChF=F=>!!(F.sale||F.grp||F.pos||sisAgOn(F));
const SISACC=()=>({ops:0,seat:0,pax:0,fare:0,yq:0,ask:0,rpk:0,pl:0});
/* 모으기: key(줄 번호 → 묶음 이름) · 기간 [a, b] · 월 이동(비교) */
function sisAgg(F,key,a,b,useCh){const D=SIS.d,o={},ok=D.S.map(x=>sisSegOk(x,F)),chf=sisChF(F);
  const get=k=>o[k]||(o[k]=SISACC());
  const ag=sisAgOn(F)?+F.ag:-1;
  if(useCh||chf){for(let i=D.CI[Math.max(0,a)];i<D.CI[Math.min(SIS_N,b+1)];i++){const s=D.C.s[i];if(!ok[s]||!sisChOk(D.C.c[i],F))continue;const km=D.S[s].km;
      if(ag>=0||key.byF){const k0=key.byF?null:key('c',i);if(!key.byF&&k0==null)continue;for(const e of sisCell(i)){if(ag>=0&&e[1]!==ag)continue;const k=key.byF?key('f',e[0]):k0;if(k==null)continue;const x=get(k);x.pax+=e[2];x.fare+=e[3];x.yq+=e[4];x.rpk+=e[2]*km;}continue;}   /* W541-04 · 05 여행사 · 편은 배분표로(정수) */
      const k=key('c',i);if(k==null)continue;const x=get(k);x.pax+=D.C.pax[i];x.fare+=D.C.fare[i];x.yq+=D.C.yq[i];x.rpk+=D.C.pax[i]*km;}
    if(!useCh)for(let i=D.FI[Math.max(0,a)];i<D.FI[Math.min(SIS_N,b+1)];i++){const s=D.F.s[i];if(!ok[s])continue;const k=key('f',i);if(k==null)continue;const x=get(k);x.ops+=D.F.ops[i];x.seat+=D.F.seat[i];x.ask+=D.F.seat[i]*D.S[s].km;}}
  else for(let i=D.FI[Math.max(0,a)];i<D.FI[Math.min(SIS_N,b+1)];i++){const s=D.F.s[i];if(!ok[s])continue;const k=key('f',i);if(k==null)continue;const x=get(k);x.ops+=D.F.ops[i];x.seat+=D.F.seat[i];x.pax+=D.F.pax[i];x.fare+=D.F.fare[i];x.yq+=D.F.yq[i];x.ask+=D.F.seat[i]*D.S[s].km;x.rpk+=D.F.pax[i]*D.S[s].km;}
  return o;}
/* 계획: 2024년부터 — 전년 같은 달 실적 × (1 + 노선별 3 ~ 9%) */
function sisPlanK(F,key,a,b,useCh){const D=SIS.d,o={},kp=(t,i)=>{const s=t==='c'?D.C.s[i]:D.F.s[i],m=t==='c'?D.C.m[i]:D.F.m[i],k=key(t,i,12);return k!=null&&sisYr(m+12)>=2024?k+'\u0001'+D.S[s].rk+'\u0001'+(m+12):null;};kp.byF=key.byF;const P=sisAgg(F,kp,a-12,b-12,useCh);   /* W542-08: 편별 계획도 전년 · 2019년 비교처럼 편×채널 셀 배분(byF) */
  for(const k in P){const [kk,rk,pm]=k.split('\u0001'),g=.995+sisR('pl',rk)*.05,aj=splAdj(rk,+pm),x=o[kk]||(o[kk]=SISACC()),p=P[k];['ops','seat','pax','fare','yq','ask','rpk'].forEach(f=>x[f]+=p[f]*(f==='ops'||f==='seat'||f==='ask'?1.02:aj?(f==='pax'||f==='rpk'?aj.p:aj.r):f==='pax'||f==='rpk'?1+(g-1)*.6:g));}   /* D8 4단계 ⑦: 올린 계획이 있는 노선 · 달은 그 값에 맞춤 */
  return o;}
function sisCmpRange(F){if(F.cmp==='yoy')return [F.from-12,F.to-12,12];if(F.cmp==='19'){const sh=F.from-(48+F.from%12);return [F.from-sh,F.to-sh,sh];}return null;}
function sisCmp(F,key,useCh){if(!F.cmp)return {};if(F.cmp==='plan')return sisPlanK(F,key,F.from,F.to,useCh);const r=sisCmpRange(F);if(!r||r[1]<0)return {};const sh=r[2];   /* W540-16 판매 분류 유지(useCh) · 비교 기간 앞부분이 자료보다 이르면 있는 달만 비교 */
  if(F.cmp==='19'){const o={};for(let m=F.from;m<=F.to;m++){const m0=48+m%12;const kk=(t,i)=>key(t,i,m-m0);kk.byF=key.byF;const p=sisAgg(F,kk,m0,m0,useCh);for(const k in p){const x=o[k]||(o[k]=SISACC());for(const f in p[k])x[f]+=p[k][f];}}return o;}
  const kk=(t,i)=>key(t,i,sh);kk.byF=key.byF;return sisAgg(F,kk,r[0],r[1],useCh);}
/* 지표 */
const SISM=[['pax','탑승객','명'],['seat','공급석','석'],['ops','운항편수','편'],['lf','탑승률','%'],['rev','여객매출','백만원'],['fare','운임 매출','백만원'],['yq','유류할증료','백만원'],['ar','평균 운임(A/R)','원'],['rpf','편당 매출','백만원'],['rask','좌석 km당 매출(RASK)','원']];
const sisV=(x,k)=>!x?NaN:k==='lf'?(x.seat>0?x.pax/x.seat*100:NaN):k==='rev'?x.fare+x.yq:k==='ar'?(x.pax>0?(x.fare+x.yq)/x.pax:NaN):k==='rpf'?(x.ops>0?(x.fare+x.yq)/x.ops:NaN):k==='rask'?(x.ask>0?(x.fare+x.yq)/x.ask:NaN):x[k];
const sisFmt=(k,v)=>!isFinite(v)?'–':k==='lf'?v.toFixed(1)+'%':['rev','fare','yq','rpf'].includes(k)?(v/1e6).toLocaleString(undefined,{maximumFractionDigits:v>=1e9?0:1}):k==='rask'?v.toFixed(1):Math.round(v).toLocaleString();
const sisDlt=(k,a,b)=>{if(!isFinite(a)||!isFinite(b))return '';if(k==='lf'){let d=a-b;if(Math.abs(d)<.05)d=0;return `<span class="${d>=0?'sup':'sdn'}">${d>=0?'+':''}${d.toFixed(1)}p</span>`;}if(!b)return '';let r=(a/b-1)*100;if(Math.abs(r)<.05)r=0;return `<span class="${r>=0?'sup':'sdn'}">${r>=0?'+':''}${r.toFixed(1)}%</span>`;};
const SISCMPN={yoy:'전년',19:'2019년',plan:'계획','':''};
const SISCOL=['#2563eb','#f59e0b','#10b981','#ef4444','#8b5cf6','#06b6d4','#84cc16','#ec4899','#64748b','#a16207'];
/* 열기 · 그리기 */
function sisOpen(){const el=$('sisBody');if(!el)return;if(!SIS.d){el.innerHTML='<p class="msg">실적 자료를 만드는 중…</p>';setTimeout(()=>{try{SIS.d=sisBuild();}catch(e){el.innerHTML='<p class="msg ngc">실적 자료를 생성하지 못했습니다: '+esc(e.message||e)+'</p>';return;}if(!SIS.f)SIS.f=sisF0();sisRender();},20);return;}if(!SIS.f)SIS.f=sisF0();sisRender();}
const sisChip=(attr,v,t,on)=>`<button class="sch${on?' on':''}" data-${attr}="${esc(v)}" aria-pressed="${on?'true':'false'}">${esc(t)}</button>`;
function sisPerTxt(F){return F.from===F.to?sisYm(F.from):`${sisYm(F.from)} ~ ${sisYm(F.to)}`;}
function sisRender(){const el=$('sisBody'),F=SIS.f,D=SIS.d;if(!el||!D)return;
  const V=[['sum','요약'],['rt','노선별'],['ch','판매채널'],['ag','여행사'],['pos','판매지역'],['fl','편별'],['mk','타사 비교'],['rpt','보고서'],['fc','운임 · 예약 시점'],['pf','수익성'],['pl','계획 입력'],['rep','직접 분석'],['raw','원자료']];
  const per=[['l12','최근 12개월'],['ytd','올해'],['ly','작년'],['l3m','최근 3개월'],['y19','2019년'],['c','직접 선택']];
  const RG=new Set(D.S.map(x=>x.reg)),regs=[''].concat(MKREG.filter(r=>RG.has(r)));
  const sel=F.rts.length?F.rts.map(r=>`<button class="sch on rtx" data-rtx="${esc(r)}" title="제외">${esc(r)} ✕</button>`).join(''):'';
  const q=SIS.q.trim().toUpperCase(),cand=q?D.RTS.filter(r=>r.includes(q)&&!F.rts.includes(r)).slice(0,10):[];
  el.innerHTML=`<div class="sisnote">시연용 <b>가상 실적</b>입니다(지금 운항 노선 · 편과 가상 운항 이력(장거리 포함)으로 만든 2015-01 ~ 2026-11 자료, 실제 회사 숫자 아님 · 여행사 이름도 가상). 타사 비교는 「시장 분석」의 공항 통계 실적입니다.</div>
  <div class="sisv seg" role="tablist">${V.map(([k,t])=>`<button data-sv="${k}" aria-pressed="${SIS.v===k}">${t}</button>`).join('')}</div>
  <div class="sisf">
    <div class="sfr"><span class="lb">기간</span>${per.map(([k,t])=>sisChip('sper',k,t,F.per===k)).join('')}${F.per==='c'?`<span class="sper2"><input type="month" id="sisFrom" min="${sisYm(0)}" max="${sisYm(SIS_N-1)}" value="${sisYm(F.from)}"> ~ <input type="month" id="sisTo" min="${sisYm(0)}" max="${sisYm(SIS_N-1)}" value="${sisYm(F.to)}"></span>`:`<span class="msg">${sisPerTxt(F)}</span>`}</div>
    <div class="sfr"><span class="lb">비교</span>${[['yoy','전년 같은 기간'],['19','2019년(코로나 전)'],['plan','계획'],['','없음']].map(([k,t])=>sisChip('scmp',k,t,F.cmp===k)).join('')}</div>
    <div class="sfr"><span class="lb">지역</span>${regs.map(r=>sisChip('sreg',r,r||'전체',F.reg===r)).join('')}</div>
    <div class="sfr"><span class="lb">거리</span>${[['','전체']].concat(SIS_HAUL.map(h=>[h,h+(h==='단거리'?'(3,000km 미만)':h==='중거리'?'(3,000 ~ 6,000km)':'(6,000km 이상)')])).map(([k,t])=>sisChip('shaul',k,t,F.haul===k)).join('')}${sisAgOn(F)?`<span class="sdv"></span><span class="lb">여행사</span><button class="sch on" data-sagx="1" title="제외">${esc(SIS_AG[+F.ag][0])} ✕</button>`:''}</div>
    <div class="sfr"><span class="lb">노선</span>${sel}<input id="sisQ" class="sisq" placeholder="노선 찾기(예: NRT, CJU)" value="${esc(SIS.q)}" autocomplete="off">${cand.map(r=>`<button class="sch" data-rta="${esc(r)}">+ ${esc(r)}</button>`).join('')}${F.rts.length?'<button class="sch" data-rtc="1">노선 모두 제외</button>':''}</div>
    <div class="sfr"><span class="lb">판매</span>${[['','전체'],['직판','직판'],['간판','간판']].map(([k,t])=>sisChip('ssale',k,t,F.sale===k)).join('')}<span class="sdv"></span>${[['','모든 채널'],['직판 online','직판 온라인'],['직판 offline','직판 오프라인'],['간판 offline','여행사(오프라인)'],['간판 online','여행사(온라인)']].map(([k,t])=>sisChip('sgrp',k,t,F.grp===k)).join('')}<span class="sdv"></span>${[['','국내외 판매'],['kr','한국 판매'],['ov','해외 판매']].map(([k,t])=>sisChip('spos',k,t,F.pos===k)).join('')}<span class="sdv"></span>${[['','왕복'],['out','가는 편'],['in','오는 편']].map(([k,t])=>sisChip('sdir',k,t,F.dir===k)).join('')}</div>
  </div><div id="sisV"></div>`;
  try{({sum:sisSum,rt:sisRt,ch:sisCh,ag:sisAg,pos:sisPos,fl:sisFl,mk:sisMk,rpt:sisRpt,rep:sisRep,raw:sisRaw,pf:sisPf,pl:sisPl,fc:sisFc})[SIS.v]();}catch(e){$('sisV').innerHTML='<p class="msg ngc">화면을 그리지 못했습니다: '+esc(e.message||e)+'</p>';console.error(e);}}
/* 요약: 지표 카드 · 월별 추이(올해 · 비교) · 노선 상위 */
function sisKpis(F){const T=sisAgg(F,()=> 'T',F.from,F.to)['T'],C=sisCmp(F,()=> 'T')['T'],nm=SISCMPN[F.cmp];
  return `<div class="siskp">${(sisAgOn(F)?[['pax','탑승객'],['rev','여객매출(백만원)'],['ar','평균 운임(원)']]:[['pax','탑승객'],['lf','탑승률'],['rev','여객매출(백만원)'],['ar','평균 운임(원)'],['ops','운항편수'],['rpf','편당 매출(백만원)']]).map(([k,t])=>`<div class="sk"><span>${t}</span><b>${sisFmt(k,sisV(T,k))}</b><small>${F.cmp&&C?`${nm} ${sisFmt(k,sisV(C,k))} ${sisDlt(k,sisV(T,k),sisV(C,k))}`:'&nbsp;'}</small></div>`).join('')}</div>${sisChF(F)?'<p class="msg">판매 조건을 선택하면 탑승률은 그 판매분 탑승객 ÷ 전체 공급석으로 계산합니다.</p>':''}`;}
function sisMonthly(F,k,el,h){const D=SIS.d,xs=[],cur=[],cmp=[];const A=sisAgg(F,(t,i)=>t==='c'?D.C.m[i]:D.F.m[i],F.from,F.to),B=sisCmp(F,(t,i,sh)=>(t==='c'?D.C.m[i]:D.F.m[i])+(sh||0));
  for(let m=F.from;m<=F.to;m++){xs.push(sisYm(m).slice(2).replace('-','.'));cur.push(sisV(A[m],k));cmp.push(F.cmp?sisV(B[m],k):NaN);}
  const s=[{n:sisPerTxt(F),v:cur,c:'#2563eb',w:2.4}];if(F.cmp)s.push({n:SISCMPN[F.cmp],v:cmp,c:'#94a3b8',dash:1});
  mkSvgLine(el,xs,s,{h:h||210,fy:v=>sisFmt(k,v),min:k==='lf'?0:undefined,max:k==='lf'?100:undefined});}
function sisSum(){const F=SIS.f,v=$('sisV');v.innerHTML=`${sisKpis(F)}<div class="sisg2"><div class="scard"><h4>월별 여객매출(백만원)</h4><div id="sisC1" class="schart"></div></div><div class="scard">${sisAgOn(F)?'<h4>월별 탑승객</h4>':'<h4>월별 탑승률</h4>'}<div id="sisC2" class="schart"></div></div></div>
  <div class="scard"><h4>노선별 실적 — 여객매출 상위 ${'10'}</h4>${sisTable(F,'rt',10,sisAgOn(F)?['pax','rev','ar']:undefined)}</div>`;sisMonthly(F,'rev',$('sisC1'));sisMonthly(F,sisAgOn(F)?'pax':'lf',$('sisC2'));sisTblWire(v);}
/* 묶음 표(노선 · 소노선 · 지역 · 채널 · 편 등) */
const SISBY={rt:['노선',(t,i,D)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].rk],haul:['거리',(t,i,D)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].haul],seg:['소노선(방향)',(t,i,D)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].k],reg:['지역',(t,i,D)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].reg],
  fl:['편명',(t,i,D)=>t==='f'?D.S[D.F.s[i]].k+' '+D.F.fn[i]:null],ch:['판매채널',(t,i,D)=>t==='c'?SIS_CH[D.C.c[i]][1]+' · '+SIS_CH[D.C.c[i]][3]:null],grp:['채널 그룹',(t,i,D)=>t==='c'?SIS_CH[D.C.c[i]][2]:null],
  sale:['직판 / 간판',(t,i,D)=>t==='c'?SIS_CH[D.C.c[i]][0]:null],pos:['판매지역',(t,i,D)=>t==='c'?(D.C.c[i]<13?'한국':D.S[D.C.s[i]].ctyN+'(해외)'):null],
  ag:['여행사',()=>null],agt:['여행사 유형',()=>null],
  y:['연도',(t,i,D)=>String(sisYr(t==='c'?D.C.m[i]:D.F.m[i]))],q:['분기',(t,i,D)=>{const m=t==='c'?D.C.m[i]:D.F.m[i];return sisYr(m)+' '+(Math.floor((sisMo(m)-1)/3)+1)+'분기';}],m:['월',(t,i,D)=>sisYm(t==='c'?D.C.m[i]:D.F.m[i])],mo:['월(연도 합산)',(t,i,D)=>pad(sisMo(t==='c'?D.C.m[i]:D.F.m[i]))+'월']};
const sisChDim=by=>['ch','grp','sale','pos','ag','agt'].includes(by);
/* D8 4단계 ②: 직접 분석의 여행사 · 여행사 유형 줄/칸 — 판매 줄을 배분표(sisCell)로 여행사마다 나눠 셈(직판은 「직판(여행사 없음)」) */
const sisAgDim=by=>by==='ag'||by==='agt',sisAgNm=(a,by)=>a<0?'직판(여행사 없음)':by==='ag'?SIS_AG[a][0]:(SIS_AGT[SIS_AG[a][1]]||SIS_AG[a][1]);
function sisAgPivotAgg(F,R){const D=SIS.d,o={},ok=D.S.map(x=>sisSegOk(x,F)),ag=sisAgOn(F)?+F.ag:-1,a=F.from,b=F.to;if(a<0)return o;
  const kf=(by,i,e)=>by?(sisAgDim(by)?sisAgNm(e[1],by):by==='fl'?D.S[D.F.s[e[0]]].k+' '+D.F.fn[e[0]]:SISBY[by][1]('c',i,D)):tL('계','Total');
  for(let i=D.CI[Math.max(0,a)];i<D.CI[Math.min(SIS_N,b+1)];i++){const s=D.C.s[i];if(!ok[s]||!sisChOk(D.C.c[i],F))continue;const km=D.S[s].km;
    for(const e of sisCell(i)){if(ag>=0&&e[1]!==ag)continue;const r=kf(R.r,i,e),c=kf(R.c,i,e);if(r==null||c==null)continue;const k=r+'\u0001'+c,x=o[k]||(o[k]=SISACC());x.pax+=e[2];x.fare+=e[3];x.yq+=e[4];x.rpk+=e[2]*km;}}
  return o;}
function sisTable(F,by,lim,cols){const D=SIS.d,fn=SISBY[by][1],ch=sisChDim(by);cols=cols||['pax','lf','rev','ar','rpf'];if(ch)cols=cols.filter(k=>!['lf','rpf','rask','ops','seat'].includes(k));
  const shift=(t,i,sh)=>{const m=(t==='c'?D.C.m[i]:D.F.m[i]);return ['y','q','m'].includes(by)?(by==='y'?String(sisYr(m+(sh||0))):by==='q'?sisYr(m+(sh||0))+' '+(Math.floor((sisMo(m+(sh||0))-1)/3)+1)+'분기':sisYm(m+(sh||0))):fn(t,i,D);};
  const kf=(t,i)=>fn(t,i,D),ks=(t,i,sh)=>shift(t,i,sh);if(by==='fl'){kf.byF=1;ks.byF=1;}   /* W541-05 편별 + 판매 조건(여행사 등)은 배분표로 편마다 */
  if(by==='fl'&&sisChF(F))cols=cols.filter(k=>!['lf','rpf','rask','seat'].includes(k));
  const A=sisAgg(F,kf,F.from,F.to,ch),B=F.cmp?sisCmp(F,ks,ch):{};
  if(ch){const Ft=sisAgg(F,()=>'T',F.from,F.to,true);A.__t=Ft.T;}
  let K=Object.keys(A).filter(k=>k!=='__t');const sk=F.sort&&cols.includes(F.sort)?F.sort:cols.includes('rev')?'rev':cols[0];
  K.sort(['y','q','m','mo'].includes(by)?(a,b)=>a<b?-1:1:(a,b)=>(sisV(A[b],sk)||0)-(sisV(A[a],sk)||0));const all=K.length;if(lim)K=K.slice(0,lim);
  const T=SISACC();Object.keys(A).filter(k=>k!=='__t').forEach(k=>{for(const f in T)T[f]+=A[k][f];});const tp=T.pax||1;
  const mn=k=>SISM.find(x=>x[0]===k);
  return `<div class="stw"><table class="stbl"><thead><tr><th>${SISBY[by][0]}</th>${cols.map(k=>`<th data-ssort="${k}" class="${sk===k?'on':''}">${mn(k)[1]}${['rev','fare','yq','rpf'].includes(k)?'<small>(백만원)</small>':''}</th>${F.cmp?`<th class="sc">${SISCMPN[F.cmp]} 대비</th>`:''}`).join('')}<th>탑승객 비중</th></tr></thead><tbody>
  ${K.map(k=>`<tr${by==='rt'?` data-srt="${esc(k)}"`:''}><td class="nm" data-l="${SISBY[by][0]}">${esc(k)}</td>${cols.map(c=>`<td data-l="${mn(c)[1]}">${sisFmt(c,sisV(A[k],c))}</td>${F.cmp?`<td class="sc" data-l="${SISCMPN[F.cmp]} 대비">${sisDlt(c,sisV(A[k],c),sisV(B[k],c))||'–'}</td>`:''}`).join('')}<td data-l="비중"><span class="sbar"><i style="width:${Math.min(100,(A[k].pax/tp*100)).toFixed(1)}%"></i></span>${(A[k].pax/tp*100).toFixed(1)}%</td></tr>`).join('')}
  </tbody><tfoot><tr><td class="nm">합계${lim&&all>lim?` <small>(${all}개 중 ${lim}개 표시)</small>`:''}</td>${cols.map(c=>`<td>${sisFmt(c,sisV(ch?T:T,c))}</td>${F.cmp?'<td class="sc"></td>':''}`).join('')}<td>100%</td></tr></tfoot></table></div>`;}
function sisTblWire(v){v.querySelectorAll('[data-ssort]').forEach(th=>th.onclick=()=>{SIS.f.sort=th.dataset.ssort;sisRender();});v.querySelectorAll('tr[data-srt]').forEach(tr=>tr.onclick=()=>{SIS.f.rts=[tr.dataset.srt];SIS.v='fl';sisRender();});}
function sisRt(){const F=SIS.f,v=$('sisV');v.innerHTML=`${sisKpis(F)}<div class="sfr"><span class="lb">묶기</span>${[['rt','노선(왕복)'],['seg','소노선(방향)'],['reg','지역'],['haul','거리']].map(([k,t])=>sisChip('sby',k,t,(F.by||'rt')===k)).join('')}<span class="msg">노선을 누르면 그 노선의 편별 실적으로 이동합니다. 제목을 누르면 그 순서로 정렬합니다.</span></div>
  <div class="scard">${sisTable(F,['rt','seg','reg','haul'].includes(F.by)?F.by:'rt',0,['pax','seat','lf','rev','ar','rpf','rask'])}</div>`;sisTblWire(v);}
/* 판매채널: 채널 그룹 비중 추이(쌓은 막대) · 채널 표 */
function sisStack(el,xs,ser){const W=Math.max(320,el.clientWidth||900),H=230,L=40,R=10,T=10,B=24,iw=W-L-R,ih=H-T-B,bw=iw/xs.length;let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
  for(let g=0;g<=4;g++){const y=T+ih-ih*g/4;s+=`<line class="gr${g?'':' ax'}" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text class="yl" x="${L-6}" y="${y+4}">${g*25}%</text>`;}
  const step=Math.max(1,Math.ceil(xs.length/12));xs.forEach((x,i)=>{let tot=ser.reduce((a,se)=>a+(se.v[i]||0),0)||1,y=T+ih;ser.forEach(se=>{const h=(se.v[i]||0)/tot*ih;if(h>0){y-=h;s+=`<rect x="${L+i*bw+1}" y="${y}" width="${Math.max(1,bw-2)}" height="${h}" fill="${se.c}"/>`;}});if(i%step===0)s+=`<text class="xl" x="${L+i*bw+bw/2}" y="${H-6}">${x}</text>`;
    s+=`<rect class="hit" x="${L+i*bw}" y="${T}" width="${bw}" height="${ih}" data-i="${i}"/>`;});
  s+='</svg>';el.innerHTML=s;el.querySelectorAll('.hit').forEach(r=>r.addEventListener('mousemove',e=>{const i=+r.dataset.i,tot=ser.reduce((a,se)=>a+(se.v[i]||0),0)||1;mkTip(e,`<b>${xs[i]}</b><table>${ser.map(se=>`<tr><td><i class="sdot" style="background:${se.c}"></i>${esc(se.n)}</td><td>${((se.v[i]||0)/tot*100).toFixed(1)}%</td></tr>`).join('')}</table>`);}));
  el.querySelectorAll('.hit').forEach(r=>r.addEventListener('mouseleave',mkTipX));}
function sisLegend(ser){return `<div class="sleg">${ser.map(se=>`<span><i class="sdot" style="background:${se.c}"></i>${esc(se.n)}</span>`).join('')}</div>`;}
function sisMix(F,dimFn,names,el,lg){const D=SIS.d,yr=F.to-F.from>=36,A=sisAgg(F,(t,i)=>{const m=D.C.m[i];return (yr?sisYr(m):m)+'\u0001'+dimFn(D.C.c[i],i);},F.from,F.to,true),xs=[],keys=[];
  for(let m=F.from;m<=F.to;m++){const k=yr?sisYr(m):m;if(!keys.includes(k)){keys.push(k);xs.push(yr?String(k):sisYm(m).slice(2).replace('-','.'));}}
  const ser=names.map((n,j)=>({n,c:SISCOL[j%SISCOL.length],v:keys.map(k=>(A[k+'\u0001'+n]||{}).pax||0)}));sisStack(el,xs,ser);lg.innerHTML=sisLegend(ser);}
function sisCh(){const F=SIS.f,v=$('sisV');v.innerHTML=`${sisKpis(F)}<div class="scard"><h4>판매채널 그룹 비중(탑승객) — ${F.to-F.from>=36?'연도별':'월별'}</h4><div id="sisC1" class="schart"></div><div id="sisL1"></div></div>
  <div class="scard"><h4>판매채널별 실적</h4>${sisTable(F,'ch',0,['pax','rev','fare','ar'])}</div><div class="scard"><h4>직판 / 간판</h4>${sisTable(F,'sale',0,['pax','rev','ar'])}</div>`;
  sisMix(F,ci=>SIS_CH[ci][2],['직판 online','직판 offline','간판 online','간판 offline'],$('sisC1'),$('sisL1'));}
/* 3.98.0 여행사: 간판 판매를 여행사(대리점) 단위로 — 순위 · 점유율 · 전년 대비 · 주력 지역 · 집중도, 여행사를 선택하면 노선 · 월별 */
function sisAgAgg(F,a,b){const D=SIS.d,o={},ok=D.S.map(x=>sisSegOk(x,F));if(a<0)return o;
  for(let i=D.CI[Math.max(0,a)];i<D.CI[Math.min(SIS_N,b+1)];i++){const s=D.C.s[i],ci=D.C.c[i];if(!ok[s]||SIS_CH[ci][0]!=='간판'||!sisChOk(ci,F))continue;const rg=D.S[s].reg;
    for(const e of sisCell(i)){if(e[1]<0)continue;const x=o[e[1]]||(o[e[1]]={pax:0,fare:0,yq:0,rg:{}});x.pax+=e[2];x.fare+=e[3];x.yq+=e[4];x.rg[rg]=(x.rg[rg]||0)+e[2];}}   /* W541-04 배분표 */
  return o;}
/* W541-06: 여행사별 비교 기간 — 전년은 12개월 앞, 2019년 대비는 각 달의 2019년 같은 달(일반 비교 sisCmp와 같은 규칙) */
function sisAgCmp(F){if(!F.cmp||F.cmp==='plan')return null;if(F.cmp==='19'){const o={};for(let m=F.from;m<=F.to;m++){const m0=48+m%12,p=sisAgAgg(F,m0,m0);for(const j in p){const x=o[j]||(o[j]={pax:0,fare:0,yq:0,rg:{}});x.pax+=p[j].pax;x.fare+=p[j].fare;x.yq+=p[j].yq;for(const g in p[j].rg)x.rg[g]=(x.rg[g]||0)+p[j].rg[g];}}return o;}const r=sisCmpRange(F);return r&&r[1]>=0?sisAgAgg(F,Math.max(0,r[0]),r[1]):null;}
function sisAg(){const F=SIS.f,v=$('sisV');
  if(sisAgOn(F)){const a=SIS_AG[+F.ag],A=sisAgAgg(F,F.from,F.to)[F.ag]||{pax:0,fare:0,yq:0,rg:{}},BC=sisAgCmp(F),B=BC?(BC[F.ag]||null):null,nm=SISCMPN[F.cmp];
    const kv=(t,k,x,y)=>`<div class="sk"><span>${t}</span><b>${sisFmt(k,sisV(x,k))}</b><small>${y?`${nm} ${sisFmt(k,sisV(y,k))} ${sisDlt(k,sisV(x,k),sisV(y,k))}`:''}</small></div>`;
    v.innerHTML=`<div class="scard"><h4>${esc(a[0])} <small class="mono">${sisAgNo(+F.ag)}</small> — ${SIS_AGT[a[1]]} · ${a[2]==='KR'?'한국 판매':a[2]==='*'?'한국 · 해외 판매':'해외 판매('+a[2].map(c=>MKC[c]?MKC[c][0]:c).join(' · ')+')'} <button class="sch" data-sagx="1">여행사 전체로</button></h4>
      <div class="siskp">${kv('탑승객','pax',A,B)}${kv('여객매출(백만원)','rev',A,B)}${kv('평균 운임(원)','ar',A,B)}</div></div>
      <div class="sisg2"><div class="scard"><h4>월별 탑승객</h4><div id="sisC1" class="schart"></div></div><div class="scard"><h4>지역별 탑승객</h4>${sisTable(F,'reg',0,['pax','rev','ar'])}</div></div>
      <div class="scard"><h4>노선별 실적(여객매출 상위 15)</h4>${sisTable(F,'rt',15,['pax','rev','ar'])}</div>`;sisMonthly(F,'pax',$('sisC1'));sisTblWire(v);return;}
  const A=sisAgAgg(F,F.from,F.to),B=sisAgCmp(F)||{},ty=SIS.agt||'',rv=x=>x?x.fare+x.yq:0,nm=SISCMPN[F.cmp];
  const all=Object.keys(A),tR=all.reduce((s,j)=>s+rv(A[j]),0)||1,tP=all.reduce((s,j)=>s+A[j].pax,0)||1,tB=Object.keys(B).reduce((s,j)=>s+rv(B[j]),0);
  const rs=all.map(j=>rv(A[j])).sort((x,y)=>y-x),top5=rs.slice(0,5).reduce((s,x)=>s+x,0)/tR*100,hhi=rs.reduce((s,x)=>s+Math.pow(x/tR*100,2),0),onl=all.filter(j=>SIS_AG[j][1]==='ota').reduce((s,j)=>s+rv(A[j]),0)/tR*100;
  let K=all.filter(j=>!ty||SIS_AG[j][1]===ty).sort((x,y)=>rv(A[y])-rv(A[x]));
  const tys=[...new Set(SIS_AG.map(a=>a[1]))];
  const top=(rg)=>Object.entries(rg).sort((x,y)=>y[1]-x[1]).slice(0,2).map(([k,n])=>`${k} ${Math.round(n/(Object.values(rg).reduce((s,x)=>s+x,0)||1)*100)}%`).join(' · ');
  v.innerHTML=`<div class="siskp"><div class="sk"><span>간판(여행사) 여객매출(백만원)</span><b>${sisFmt('rev',tR)}</b><small>${tB?`${nm} ${sisFmt('rev',tB)} ${sisDlt('rev',tR,tB)}`:''}</small></div><div class="sk"><span>거래 여행사</span><b>${all.length}곳</b><small>판매가 있는 여행사</small></div><div class="sk"><span>상위 5곳 비중</span><b>${top5.toFixed(1)}%</b><small>집중도 지수(HHI) ${Math.round(hhi).toLocaleString()}</small></div><div class="sk"><span>온라인 여행사(OTA) 비중</span><b>${onl.toFixed(1)}%</b><small>간판 여객매출 기준</small></div></div>
  <div class="scard"><h4>여행사 순위 — ${sisPerTxt(F)}</h4><div class="sfr"><span class="lb">유형</span>${[['','전체']].concat(tys.map(t=>[t,SIS_AGT[t]])).map(([k,t])=>sisChip('sagt',k,t,ty===k)).join('')}<span class="msg">여행사를 누르면 그 여행사의 노선 · 월별 실적으로 이동합니다.</span></div>
  <div class="stw"><table class="stbl"><thead><tr><th>순위</th><th>여행사</th><th>유형</th><th>판매</th><th>탑승객</th><th>여객매출<small>(백만원)</small></th>${F.cmp&&F.cmp!=='plan'?`<th class="sc">${nm} 대비</th>`:''}<th>점유율</th><th>평균 운임(원)</th><th>주력 지역</th></tr></thead><tbody>
  ${K.map((j,n)=>{const x=A[j],a=SIS_AG[j];return `<tr data-sagr="${j}"><td data-l="순위">${n+1}</td><td class="nm" data-l="여행사">${esc(a[0])} <small class="mono">${sisAgNo(+j)}</small></td><td data-l="유형">${SIS_AGT[a[1]]}</td><td data-l="판매">${a[2]==='KR'?'한국':a[2]==='*'?'한국 · 해외':'해외'}</td><td data-l="탑승객">${sisFmt('pax',x.pax)}</td><td data-l="여객매출">${sisFmt('rev',rv(x))}</td>${F.cmp&&F.cmp!=='plan'?`<td class="sc" data-l="${nm} 대비">${sisDlt('rev',rv(x),rv(B[j]))||'–'}</td>`:''}<td data-l="점유율"><span class="sbar"><i style="width:${Math.min(100,rv(x)/tR*100*3).toFixed(1)}%"></i></span>${(rv(x)/tR*100).toFixed(1)}%</td><td data-l="평균 운임">${sisFmt('ar',x.pax>0?rv(x)/x.pax:NaN)}</td><td data-l="주력 지역">${esc(top(x.rg))}</td></tr>`;}).join('')}
  </tbody></table></div>${F.cmp==='plan'?'<p class="msg">여행사별 계획은 없어 비교를 표시하지 않습니다.</p>':''}<p class="msg">여행사 이름 · 대리점 번호는 시연용 가상입니다. 간판 채널(BSP · PSA · 전세업체 · OTA · GSA · 파트너쉽) 판매만 여행사로 나눕니다.</p></div>`;
  v.querySelectorAll('tr[data-sagr]').forEach(tr=>tr.onclick=()=>{SIS.f.ag=tr.dataset.sagr;sisRender();});}
function sisPos(){const F=SIS.f,v=$('sisV'),D=SIS.d;v.innerHTML=`${sisKpis(F)}<div class="scard"><h4>판매지역 비중(탑승객) — 한국 판매 · 해외 판매</h4><div id="sisC1" class="schart"></div><div id="sisL1"></div></div><div class="scard"><h4>판매지역별 실적</h4>${sisTable(F,'pos',0,['pax','rev','ar'])}</div>`;
  sisMix(F,ci=>ci<13?'한국 판매':'해외 판매',['한국 판매','해외 판매'],$('sisC1'),$('sisL1'));}
/* 편별: 노선 하나를 선택하면 편 · 월 실적 */
function sisFl(){let F=SIS.f;const v=$('sisV');if(F.rts.length!==1){v.innerHTML=`<div class="scard"><p class="msg">위 「노선」에서 노선을 하나 선택하면 편별 실적이 표시됩니다(노선별 표에서 노선을 눌러도 됩니다).</p>${sisTable(F,'rt',15,['pax','lf','rev'])}</div>`;sisTblWire(v);return;}
  const rk=F.rts[0],S=SIS.d.S.filter(x=>x.rk===rk),cf=sisChF(F);   /* W541-05 판매 조건 · 여행사를 선택한 채로 편마다(배분표) — 공급(좌석 · 탑승률)은 판매 조건으로 나누지 않음 */
  v.innerHTML=`${sisKpis(F)}<div class="scard"><h4>${esc(rk)} — ${esc(S[0]?S[0].reg:'')} · 거리 ${Math.round(S[0]?S[0].km:0).toLocaleString()}km · ${S[0]&&S[0].seats===347?'A330(347석)':'B737(189석)'}</h4><div class="sisg2"><div><h5>월별 탑승객</h5><div id="sisC1" class="schart"></div></div><div><h5>${cf?'월별 여객매출':'월별 탑승률'}</h5><div id="sisC2" class="schart"></div></div></div></div>
  <div class="scard"><h4>편별 실적${cf?' <small>(선택한 판매 조건 · 여행사 몫 — 탑승률 · 좌석은 편 전체 기준이라 제외)</small>':''}</h4>${sisTable(F,'fl',0,['ops','seat','pax','lf','rev','ar','rpf'])}</div>`;sisMonthly(F,'pax',$('sisC1'));sisMonthly(F,cf?'rev':'lf',$('sisC2'));}
/* 타사 비교 — 시장 분석 자료(2013 ~ 최근, 공항 통계)의 같은 노선 항공사별 탑승률 · 점유율 */
function sisMk(){const F=SIS.f,v=$('sisV');const rk=F.rts.length===1?F.rts[0]:'';
  if(!rk){v.innerHTML=`<div class="scard"><p class="msg">위 「노선」에서 노선을 하나 선택하면, 같은 노선을 운항하는 다른 항공사의 탑승률 · 탑승객 점유율과 비교합니다(자료: 시장 분석 — 2013년부터 공항 통계).</p>${sisTable(F,'rt',15,['pax','lf','rev'])}</div>`;sisTblWire(v);return;}
  if(typeof MK==='undefined'){v.innerHTML='<p class="msg">시장 분석 자료를 사용할 수 없습니다.</p>';return;}
  if(!MK.d){v.innerHTML='<p class="msg">시장 분석 자료(타사 실적)를 불러오는 중…</p>';Promise.resolve(mkLoad()).then(()=>{if(SIS.v==='mk'&&MK.d)sisMk();else if(SIS.v==='mk')v.innerHTML=`<p class="msg ngc">시장 분석 자료를 불러오지 못했습니다${MK.err?': '+esc(MK.err):''}.</p>`;});return;}
  const D=MK.d,[a,b]=rk.split('-'),dom=SIS_KR.has(a)&&SIS_KR.has(b),f0=F.from+24,t0=F.to+24,al={},mon={},own=c=>{try{return mkOwn(c);}catch(e){return false;}};
  for(let i=0;i<D.n;i++){if(!D.use[i])continue;const o=D.O[D.o[i]],d=D.D[D.d[i]];const hit=dom?(o===a&&d===b)||(o===b&&d===a):o===a&&d===b;if(!hit)continue;const y=D.ym[i];if(y<f0||y>t0)continue;const ai=D.aInf[D.a[i]];if(own(ai.c))continue;
    const x=al[ai.c]||(al[ai.c]={nm:ai.nm,f:0,s:0,p:0,ls:0,sp:0});x.f+=D.f[i];if(D.s[i]>=0){x.s+=D.s[i];if(D.p[i]>=0){x.ls+=D.s[i];x.sp+=D.p[i];}}if(D.p[i]>0)x.p+=D.p[i];
    const mm=mon[y]||(mon[y]={});const z=mm[ai.c]||(mm[ai.c]={ls:0,sp:0});if(D.s[i]>=0&&D.p[i]>=0){z.ls+=D.s[i];z.sp+=D.p[i];}}
  const ME=sisAgg(Object.assign({},F,{rts:[rk],dir:'',sale:'',grp:'',pos:''}),(t,i)=>t==='f'?SIS.d.F.m[i]:null,F.from,F.to),meT=SISACC();for(const k in ME)for(const f in meT)meT[f]+=ME[k][f];
  const L=Object.entries(al).sort((x,y)=>y[1].p-x[1].p),mkP=L.reduce((s,[,x])=>s+x.p,0),tot=mkP+meT.pax,top=L.slice(0,4);
  const xs=[],sMe=[],sMk=[],sT=top.map(()=>[]);for(let m=F.from;m<=F.to;m++){xs.push(sisYm(m).slice(2).replace('-','.'));sMe.push(sisV(ME[m],'lf'));const mm=mon[m+24]||{};let ls=0,sp=0;for(const c in mm){ls+=mm[c].ls;sp+=mm[c].sp;}sMk.push(ls>0?sp/ls*100:NaN);top.forEach(([c],j)=>{const z=mm[c];sT[j].push(z&&z.ls>0?z.sp/z.ls*100:NaN);});}
  v.innerHTML=`<div class="scard"><h4>${esc(rk)} 탑승률 비교 — ${sisPerTxt(F)}</h4>${L.length?`<div id="sisC1" class="schart"></div><div id="sisL1"></div>`:'<p class="msg">시장 분석 자료에 이 노선을 운항하는 다른 항공사 실적이 없습니다(국내 공항이 없는 노선은 공항 통계에 없음).</p>'}</div>
  <div class="scard"><h4>항공사별 실적 · 탑승객 점유율</h4><div class="stw"><table class="stbl"><thead><tr><th>항공사</th><th>운항편수</th><th>공급석</th><th>탑승객</th><th>탑승률</th><th>점유율</th></tr></thead><tbody>
  <tr class="me"><td class="nm" data-l="항공사">우리 회사(가상 실적)</td><td data-l="운항편수">${sisFmt('ops',meT.ops)}</td><td data-l="공급석">${sisFmt('seat',meT.seat)}</td><td data-l="탑승객">${sisFmt('pax',meT.pax)}</td><td data-l="탑승률">${sisFmt('lf',sisV(meT,'lf'))}</td><td data-l="점유율"><span class="sbar"><i style="width:${tot?meT.pax/tot*100:0}%"></i></span>${tot?(meT.pax/tot*100).toFixed(1):'–'}%</td></tr>
  ${L.map(([c,x])=>`<tr><td class="nm" data-l="항공사">${esc(x.nm)} <small class="mono">${esc(c)}</small></td><td data-l="운항편수">${mkFmt(x.f)}</td><td data-l="공급석">${mkFmt(x.s)}</td><td data-l="탑승객">${mkFmt(x.p)}</td><td data-l="탑승률">${x.ls>0?(x.sp/x.ls*100).toFixed(1)+'%':'–'}</td><td data-l="점유율"><span class="sbar"><i style="width:${tot?x.p/tot*100:0}%"></i></span>${tot?(x.p/tot*100).toFixed(1):'–'}%</td></tr>`).join('')}
  </tbody></table></div><p class="msg">타사 숫자는 시장 분석(공항 통계, 출발 + 도착 합계)이고, 우리 회사 숫자는 시연용 가상 실적입니다. 우리 회사(실제 운항사) 실적은 타사 목록에서 제외했습니다.</p></div>`;
  if(L.length){const ser=[{n:'우리 회사',v:sMe,c:'#2563eb',w:2.6},{n:'타사 전체',v:sMk,c:'#475569',w:2,dash:1}].concat(top.map(([c,x],j)=>({n:x.nm,v:sT[j],c:SISCOL[(j+1)%SISCOL.length],w:1.4})));mkSvgLine($('sisC1'),xs,ser,{h:240,min:0,max:100,fy:v=>isFinite(v)?v.toFixed(0)+'%':'–'});$('sisL1').innerHTML=sisLegend(ser);}}
/* 보고서 만들기: 줄 · 칸 · 지표를 선택해 표 · 그래프, 다운로드 · 인쇄 · 저장 */
const SISREPD=[['rt','노선'],['seg','소노선'],['reg','지역'],['haul','거리'],['fl','편명'],['ch','판매채널'],['grp','채널 그룹'],['sale','직판/간판'],['pos','판매지역'],['ag','여행사'],['agt','여행사 유형'],['y','연도'],['q','분기'],['m','월'],['mo','월(연도 합산)']];
function sisRepDef(){return SIS.rep||(SIS.rep={r:'rt',c:'y',k:'pax',ch:'bar',ttl:''});}
/* W540-15: 편명 × 판매 조건 — 판매 줄(채널)을 같은 달 · 같은 소노선의 편에 탑승객 비율로 나눠 교차 집계(원자료와 같은 방식) */
function sisFlX(F,R){const D=SIS.d,o={},ok=D.S.map(x=>sisSegOk(x,F)),ag=sisAgOn(F)?+F.ag:-1,fr=SISBY[R.r][1],fc=R.c?SISBY[R.c][1]:null,lb=j=>D.S[D.F.s[j]].k+' '+D.F.fn[j];   /* W541-04 배분표로 */
  for(let i=D.CI[F.from];i<D.CI[F.to+1];i++){const s=D.C.s[i];if(!ok[s]||!sisChOk(D.C.c[i],F))continue;const km=D.S[s].km;
    for(const e of sisCell(i)){if(ag>=0&&e[1]!==ag)continue;const j=e[0],r=R.r==='fl'?lb(j):fr('c',i,D),c=R.c==='fl'?lb(j):fc?fc('c',i,D):tL('계','Total');if(r==null||c==null)continue;const x=o[r+'\u0001'+c]||(o[r+'\u0001'+c]=SISACC());x.pax+=e[2];x.fare+=e[3];x.yq+=e[4];x.rpk+=e[2]*km;}}
  return o;}
function sisPivot(F,R){const D=SIS.d,fr=SISBY[R.r][1],fc=R.c?SISBY[R.c][1]:null,ch=sisChDim(R.r)||(R.c&&sisChDim(R.c));if(ch&&['lf','rpf','rask','ops','seat'].includes(R.k))return {err:'판매채널 · 판매지역 · 여행사로 나누면 탑승률 · 편수 · 공급석은 계산하지 않습니다(판매 줄에는 공급이 없음). 탑승객 · 매출 · 평균 운임을 선택해 주세요.'};
  const flX=(R.r==='fl'||R.c==='fl')&&(ch||sisChF(F));if(flX&&['lf','rpf','rask','ops','seat'].includes(R.k))return {err:'편명을 판매 조건(직판 · 간판 · 채널 · 지역 · 여행사)과 함께 보면 탑승률 · 편수 · 공급석은 계산하지 않습니다(판매 줄에는 공급이 없음). 탑승객 · 매출 · 평균 운임을 선택해 주세요.'};
  const A=(sisAgDim(R.r)||sisAgDim(R.c))?sisAgPivotAgg(F,R):flX?sisFlX(F,R):sisAgg(F,(t,i)=>{const r=fr(t,i,D);if(r==null)return null;const c=fc?fc(t,i,D):tL('계','Total');return c==null?null:r+'\u0001'+c;},F.from,F.to,ch),rows=[],cols=[];
  for(const k in A){const [r,c]=k.split('\u0001');if(!rows.includes(r))rows.push(r);if(!cols.includes(c))cols.push(c);}
  const ord=['y','q','m','mo'];cols.sort((a,b)=>a<b?-1:1);const rt={};rows.forEach(r=>{const x=SISACC();cols.forEach(c=>{const y=A[r+'\u0001'+c];if(y)for(const f in x)x[f]+=y[f];});rt[r]=x;});
  rows.sort(ord.includes(R.r)?(a,b)=>a<b?-1:1:(a,b)=>(sisV(rt[b],R.k)||0)-(sisV(rt[a],R.k)||0));
  const ct={};cols.forEach(c=>{const x=SISACC();rows.forEach(r=>{const y=A[r+'\u0001'+c];if(y)for(const f in x)x[f]+=y[f];});ct[c]=x;});const T=SISACC();rows.forEach(r=>{for(const f in T)T[f]+=rt[r][f];});
  return {A,rows,cols,rt,ct,T};}
function sisRep(){const F=SIS.f,v=$('sisV'),R=sisRepDef(),saved=(DB.sisRep||[]).filter(x=>x&&!x.del);
  const P=sisPivot(F,R),mn=SISM.find(x=>x[0]===R.k);
  v.innerHTML=`<div class="scard srep"><h4>보고서 만들기</h4>
   <div class="sfr"><span class="lb">행</span>${SISREPD.map(([k,t])=>sisChip('srr',k,t,R.r===k)).join('')}</div>
   <div class="sfr"><span class="lb">칸</span>${[['','나누지 않음']].concat(SISREPD.filter(x=>['y','q','m','mo','sale','grp','pos','reg','agt'].includes(x[0]))).map(([k,t])=>sisChip('src',k,t,R.c===k)).join('')}</div>
   <div class="sfr"><span class="lb">지표</span>${SISM.map(([k,t])=>sisChip('srk',k,t,R.k===k)).join('')}</div>
   <div class="sfr"><span class="lb">그래프</span>${[['bar','막대'],['line','선'],['','그래프 없음']].map(([k,t])=>sisChip('srch',k,t,R.ch===k)).join('')}</div>
   <div class="sfr"><span class="lb">제목</span><input id="sisRT" class="sisq" placeholder="예: 일본 노선 월별 탑승객" value="${esc(R.ttl)}"><button class="btn" data-sra="csv">CSV 다운로드</button><button class="btn" data-sra="prn">인쇄 · PDF</button><button class="btn" data-sra="save">이 보고서 저장</button></div>
   ${saved.length?`<div class="sfr"><span class="lb">저장한 보고서</span>${saved.map(x=>`<span class="ssv"><button class="sch" data-srl="${esc(x.id)}">${esc(x.ttl||'제목 없음')}</button><button class="sch sx" data-srd="${esc(x.id)}" title="삭제" aria-label="${esc(x.ttl||'보고서')} 삭제">✕</button></span>`).join('')}</div>`:''}
  </div><div class="scard" id="sisRepOut">${P.err?`<p class="msg ngc">${esc(P.err)}</p>`:`<h4>${esc(R.ttl||`${SISREPD.find(x=>x[0]===R.r)[1]}별 ${mn[1]}`)} <small>${sisPerTxt(F)}${F.reg?' · '+esc(F.reg):''}${F.rts.length?' · '+esc(F.rts.join(', ')):''}${['rev','fare','yq','rpf'].includes(R.k)?' · 단위 백만원':''}</small></h4>
   ${R.ch?'<div id="sisC1" class="schart"></div><div id="sisL1"></div>':''}
   <div class="stw"><table class="stbl"><thead><tr><th>${SISREPD.find(x=>x[0]===R.r)[1]}</th>${P.cols.map(c=>`<th>${esc(c)}</th>`).join('')}${P.cols.length>1?'<th>합계</th>':''}</tr></thead><tbody>
   ${P.rows.slice(0,200).map(r=>`<tr><td class="nm">${esc(r)}</td>${P.cols.map(c=>`<td>${sisFmt(R.k,sisV(P.A[r+'\u0001'+c],R.k))}</td>`).join('')}${P.cols.length>1?`<td><b>${sisFmt(R.k,sisV(P.rt[r],R.k))}</b></td>`:''}</tr>`).join('')}</tbody>
   <tfoot><tr><td class="nm">합계${P.rows.length>200?` <small>(${P.rows.length}행 중 200행 표시 — 다운로드는 전체)</small>`:''}</td>${P.cols.map(c=>`<td>${sisFmt(R.k,sisV(P.ct[c],R.k))}</td>`).join('')}${P.cols.length>1?`<td><b>${sisFmt(R.k,sisV(P.T,R.k))}</b></td>`:''}</tr></tfoot></table></div>`}</div>`;
  if(P.err||!R.ch)return;const rowsC=P.rows.slice(0,8),xs=R.c?P.cols:rowsC;
  if(R.ch==='line'||(R.c&&R.ch==='bar')){const ser=(R.c?rowsC:[tL('계','Total')]).map((r,j)=>({n:r,c:SISCOL[j%SISCOL.length],v:(R.c?P.cols:rowsC).map(c=>sisV(R.c?P.A[r+'\u0001'+c]:P.A[c+'\u0001'+tL('계','Total')],R.k)),w:2}));
    if(R.ch==='line'||!R.c){mkSvgLine($('sisC1'),xs,ser,{h:230,fy:v=>sisFmt(R.k,v),min:0});$('sisL1').innerHTML=ser.length>1?sisLegend(ser):'';}else{sisBars($('sisC1'),P.cols,ser,R.k);$('sisL1').innerHTML=sisLegend(ser);}}
  else sisBars($('sisC1'),rowsC.concat(P.rows.length>8?[]:[]),[{n:mn[1],c:'#2563eb',v:rowsC.map(r=>sisV(P.rt[r],R.k))}],R.k);}
function sisBars(el,xs,ser,k){const W=Math.max(320,el.clientWidth||900),H=230,L=56,R=10,T=10,B=26,iw=W-L-R,ih=H-T-B,n=ser.length,gw=iw/Math.max(1,xs.length),bw=Math.max(2,(gw-6)/n);let mx=0;ser.forEach(s=>s.v.forEach(v=>{if(isFinite(v)&&v>mx)mx=v;}));mx=mx*1.08||1;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;for(let g=0;g<=4;g++){const y=T+ih-ih*g/4;s+=`<line class="gr${g?'':' ax'}" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text class="yl" x="${L-6}" y="${y+4}">${sisFmt(k,mx*g/4)}</text>`;}
  const step=Math.max(1,Math.ceil(xs.length*60/iw));xs.forEach((x,i)=>{ser.forEach((se,j)=>{const v=se.v[i];if(!isFinite(v)||v<=0)return;const h=v/mx*ih;s+=`<rect x="${L+i*gw+3+j*bw}" y="${T+ih-h}" width="${bw-1}" height="${h}" rx="2" fill="${se.c}"/>`;});if(i%step===0)s+=`<text class="xl" x="${L+i*gw+gw/2}" y="${H-8}">${esc(String(x).length>9?String(x).slice(0,8)+'…':x)}</text>`;s+=`<rect class="hit" x="${L+i*gw}" y="${T}" width="${gw}" height="${ih}" data-i="${i}"/>`;});
  s+='</svg>';el.innerHTML=s;el.querySelectorAll('.hit').forEach(r=>{r.addEventListener('mousemove',e=>{const i=+r.dataset.i;mkTip(e,`<b>${esc(xs[i])}</b><table>${ser.map(se=>`<tr><td><i class="sdot" style="background:${se.c}"></i>${esc(se.n)}</td><td>${sisFmt(k,se.v[i])}</td></tr>`).join('')}</table>`);});r.addEventListener('mouseleave',mkTipX);});}
function sisRepCsv(){const F=SIS.f,R=sisRepDef(),P=sisPivot(F,R);if(P.err)return noticeMsg(P.err,1);const mn=SISM.find(x=>x[0]===R.k),raw=(k,v)=>!isFinite(v)?'':k==='lf'?v.toFixed(1):['rev','fare','yq','rpf'].includes(k)?(v/1e6).toFixed(1):k==='rask'?v.toFixed(2):Math.round(v);
  admCSV(`${(R.ttl||'영업실적_보고서').replace(/[\\/:*?"<>|\s]+/g,'_')}_${sisYm(F.from)}_${sisYm(F.to)}.csv`,[SISREPD.find(x=>x[0]===R.r)[1]+' / '+mn[1]+(['rev','fare','yq','rpf'].includes(R.k)?'(백만원)':'')].concat(P.cols,P.cols.length>1?['합계']:[]),P.rows.map(r=>[r].concat(P.cols.map(c=>raw(R.k,sisV(P.A[r+'\u0001'+c],R.k))),P.cols.length>1?[raw(R.k,sisV(P.rt[r],R.k))]:[])));}
function sisRepPrint(){const o=$('sisRepOut');if(!o)return;const w=window.open('','_blank');if(!w)return noticeMsg('새 창을 열 수 없습니다(팝업 차단을 풀어 주세요).',1);
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc((SIS.rep&&SIS.rep.ttl)||tL('영업 실적 보고서','Sales report'))}</title><style>body{font-family:'IBM Plex Sans KR',sans-serif;margin:24px;color:#0f172a}h4{margin:0 0 10px;font-size:18px}h4 small{display:block;font-size:12px;color:#64748b;font-weight:400;margin-top:4px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:right}th{background:#f1f5f9;text-align:center}td:first-child{text-align:left}svg{max-width:100%;height:auto}.gr{stroke:#e2e8f0}.ax{stroke:#94a3b8}.yl,.xl{font-size:10px;fill:#64748b}.yl{text-anchor:end}.xl{text-anchor:middle}.hit{fill:transparent}.sleg span{margin-right:12px;font-size:11px}.sdot{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}p.f{font-size:10px;color:#64748b;margin-top:14px}</style></head><body>${o.innerHTML}<p class="f">Liberaura Works · ${tL('영업 실적 분석 · 시연용 가상 실적','Sales analysis · fictional demo results')} · ${new Date().toLocaleString()}</p></body></html>`);w.document.close();setTimeout(()=>{try{w.print();}catch(e){}},400);}
/* 원자료: 영업정보시스템 추출과 같은 칸(소노선 · 운항년월 · 편 · 직간 · 채널 · 판매지역 · 지점 · 편수 · 공급석 · 매출 · 탑승객 · 편당 · A/R) */
/* W540-14 큰 나머지 배분: 정수 합계 tot을 가중치 W 비율로 나누되 합이 정확히 tot */
function sisSplit(tot,W){tot=Math.round(tot);const S=W.reduce((a,x)=>a+(x>0?x:0),0),o=W.map(()=>0);if(!(S>0)||!tot)return o;let used=0;const fr=W.map((x,i)=>{const v=(x>0?x:0)/S*tot,f=Math.floor(v);o[i]=f;used+=f;return [v-f,i];});fr.sort((a,b)=>b[0]-a[0]||a[1]-b[1]);for(let r=tot-used,q=0;r>0&&q<fr.length;r--,q++)o[fr[q][1]]++;return o;}
const SISRAWH=['소노선','운항년도','운항월','운항편','직판/간판','지역채널','판매채널그룹','판매채널','여행사','대리점번호','판매지역그룹','판매지역','판매국가','지점','운항편수','공급석','총매출','여객매출','여객매출(Fare)','여객매출(YQ)','탑승객','편당매출','편당매출(Fare)','편당매출(YQ)','A/R','A/R (Fare)','A/R (YQ)'];
function sisRawRows(F,lim){const D=SIS.d,out=[],ok=D.S.map(x=>sisSegOk(x,F)),ag0=sisAgOn(F)?+F.ag:-1;
  for(let i=D.CI[F.from];i<D.CI[F.to+1]&&out.length<lim;i++){const s=D.C.s[i],m=D.C.m[i],ci=D.C.c[i];if(!ok[s]||!sisChOk(ci,F))continue;const x=D.S[s],c=SIS_CH[ci],fo=ci>=13;
    const reg=fo?x.reg:'한국',cty=fo?x.ctyN:'한국',br=fo?(sisGeo(x.fe).nm||x.ctyN)+'지점':c[3].startsWith('Meta')||['IBE','모바일(앱)','모바일(웹)'].includes(c[3])?'직판파트':c[3]==='콜센터'?'고객센터':(SIS_BR[x.o]||SIS_BR[x.d]||'서울')+(c[3]==='공항'?'공항':'지점');
    for(const e of sisCell(i)){const [j,ag,p,fa,yq]=e;if(ag0>=0&&ag!==ag0)continue;const ops=D.F.ops[j];   /* W541-04 화면과 같은 배분표 */
      out.push([x.k,sisYr(m),pad(sisMo(m)),D.F.fn[j],c[0],c[1],c[2],c[3],ag<0?'':SIS_AG[ag][0],ag<0?'':sisAgNo(ag),fo?'해외':'한국',reg,cty,br,ops,D.F.seat[j],fa+yq,fa+yq,fa,yq,p,Math.round((fa+yq)/ops),Math.round(fa/ops),Math.round(yq/ops),p?Math.round((fa+yq)/p):0,p?Math.round(fa/p):0,p?Math.round(yq/p):0]);if(out.length>=lim)return out;}}
  return out;}
function sisRaw(){const F=SIS.f,v=$('sisV'),R=sisRawRows(F,SIS.rawN);
  v.innerHTML=`<div class="scard"><h4>원자료 — 영업정보시스템 추출 형식 <small>${sisPerTxt(F)} · ${R.length>=SIS.rawN?`앞 ${SIS.rawN.toLocaleString()}행`:R.length.toLocaleString()+'행'}</small></h4>
  <p class="msg">한 줄 = 소노선 · 운항월 · 편 · 판매채널 · 여행사(간판) · 판매지역. 운항편수 · 공급석은 그 편의 값(판매 줄마다 같은 값이 반복 — 추출 자료와 같음). 합계를 낼 때는 탑승객 · 매출만 더해 주세요.</p>
  <div class="sfr"><button class="btn" data-sraw="csv">CSV 다운로드(지금 조건 전체, 최대 20만 줄)</button>${R.length>=SIS.rawN?'<button class="btn" data-sraw="more">더 보기</button>':''}</div>
  <div class="stw sraw"><table class="stbl"><thead><tr>${SISRAWH.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr>${r.map((x,j)=>`<td${j<14?' class="nm"':''}>${typeof x==='number'&&j>=14?x.toLocaleString():esc(String(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;}
/* 단추 */
document.addEventListener('click',async e=>{const b=e.target.closest('#pSis button');if(!b)return;const F=SIS.f,d=b.dataset;if(!F)return;
  if(d.sv){SIS.v=d.sv;SIS.rawN=300;return sisRender();}
  if(d.sper){F.per=d.sper;const L=SIS_N-1,y=sisYr(L);if(d.sper==='l12'){F.from=L-11;F.to=L;}else if(d.sper==='ytd'){F.from=(y-SIS_Y0)*12;F.to=L;}else if(d.sper==='ly'){F.from=(y-1-SIS_Y0)*12;F.to=F.from+11;}else if(d.sper==='l3m'){F.from=L-2;F.to=L;}else if(d.sper==='y19'){F.from=48;F.to=59;}return sisRender();}
  if(d.scmp!=null){F.cmp=d.scmp;return sisRender();}if(d.sreg!=null){F.reg=d.sreg;return sisRender();}if(d.shaul!=null){F.haul=d.shaul;return sisRender();}if(d.sagx){F.ag='';return sisRender();}if(d.sagt!=null){SIS.agt=d.sagt;return sisRender();}if(d.sag!=null){F.ag=d.sag;return sisRender();}if(d.ssale!=null){F.sale=d.ssale;return sisRender();}if(d.sgrp!=null){F.grp=d.sgrp;return sisRender();}if(d.spos!=null){F.pos=d.spos;return sisRender();}if(d.sdir!=null){F.dir=d.sdir;return sisRender();}if(d.sby){F.by=d.sby;return sisRender();}
  if(d.rta){if(!F.rts.includes(d.rta))F.rts.push(d.rta);SIS.q='';return sisRender();}if(d.rtx){F.rts=F.rts.filter(x=>x!==d.rtx);return sisRender();}if(d.rtc){F.rts=[];return sisRender();}
  const R=sisRepDef();if(d.srr){R.r=d.srr;if(R.c===R.r)R.c='';return sisRender();}if(d.src!=null){R.c=d.src===R.r?'':d.src;return sisRender();}if(d.srk){R.k=d.srk;return sisRender();}if(d.srch!=null){R.ch=d.srch;return sisRender();}
  if(d.sra==='csv')return sisRepCsv();if(d.sra==='prn')return sisRepPrint();
  if(d.sra==='save'){const t=($('sisRT')&&$('sisRT').value.trim())||'';R.ttl=t;const L=DB.sisRep||(DB.sisRep=[]);L.push({id:'r'+Date.now().toString(36),ttl:t||`${SISREPD.find(x=>x[0]===R.r)[1]}별 ${SISM.find(x=>x[0]===R.k)[1]}`,r:R.r,c:R.c,k:R.k,ch:R.ch,f:JSON.parse(JSON.stringify(F)),t:Date.now(),by:(DB.ui&&DB.ui.me)||''});dirty();noticeMsg('보고서를 저장했습니다. 「저장한 보고서」에서 다시 열 수 있습니다.');return sisRender();}
  if(d.srl){const x=(DB.sisRep||[]).find(y=>y.id===d.srl);if(x){SIS.rep={r:x.r,c:x.c,k:x.k,ch:x.ch,ttl:x.ttl};SIS.f=Object.assign(sisF0(),x.f||{});}return sisRender();}
  if(d.srd){const x=(DB.sisRep||[]).find(y=>y.id===d.srd);if(x&&await ask(`「${x.ttl}」 보고서를 삭제하시겠습니까?`)){x.del=1;dirty();}return sisRender();}
  if(d.sraw==='more'){SIS.rawN+=1000;return sisRender();}
  if(d.sraw==='csv'){const R2=sisRawRows(F,200000);admCSV(`영업실적_원자료_${sisYm(F.from)}_${sisYm(F.to)}.csv`,SISRAWH,R2,true);return;}});
document.addEventListener('input',e=>{if(e.target.id==='sisQ'){SIS.q=e.target.value;const p=e.target.selectionStart;sisRender();const q=$('sisQ');if(q){q.focus();try{q.setSelectionRange(p,p);}catch(_){}}}else if(e.target.id==='sisRT'){sisRepDef().ttl=e.target.value;}});
document.addEventListener('change',e=>{if(e.target.id==='sisFrom'||e.target.id==='sisTo'){const F=SIS.f,a=(x=>{const m=/^(\d{4})-(\d{2})$/.exec(x||'');return m?(+m[1]-SIS_Y0)*12+ +m[2]-1:-1;});let f=a($('sisFrom').value),t=a($('sisTo').value);if(f<0||t<0)return;f=Math.max(0,Math.min(SIS_N-1,f));t=Math.max(0,Math.min(SIS_N-1,t));if(f>t)[f,t]=[t,f];F.from=f;F.to=t;sisRender();}});
document.addEventListener('keydown',e=>{if(e.target.id==='sisQ'&&e.key==='Enter'){const q=SIS.q.trim().toUpperCase(),D=SIS.d;if(!D||!q)return;const c=D.RTS.find(r=>r.includes(q)&&!SIS.f.rts.includes(r));if(c){SIS.f.rts.push(c);SIS.q='';sisRender();}}});

/* 시험용 손잡이 */
try{window.__sis={SIS,sisBuild,sisF0,sisAgg,sisPivot,sisRawRows,sisTable,sisCmp,sisSplit,SISBY,SIS_CH,sisAgAgg,sisAgCmp,sisCell,SIS_AG,sisPlanK};}catch(e){}
