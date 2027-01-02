/* ── 시장 분석: 노선별 · 항공사별 월별 실적(공급석 · 탑승객 · 탑승률) ── */
// 자료: data_mkt.js(MKT_B64, gzip+base64). 공항 기준 출발+도착 합계 — 국내선은 양쪽 공항에 같은 편이 잡혀 한쪽만 집계합니다.
const MKC=(()=>{const R={};`KR 한국 국내|JP 일본 일본|CN 중국 중국|TW 대만 동북아|HK 홍콩 동북아|MO 마카오 동북아|MN 몽골 동북아|KP 북한 동북아|VN 베트남 동남아|PH 필리핀 동남아|TH 태국 동남아|SG 싱가포르 동남아|MY 말레이시아 동남아|ID 인도네시아 동남아|LA 라오스 동남아|KH 캄보디아 동남아|MM 미얀마 동남아|BN 브루나이 동남아|US 미국 미주|CA 캐나다 미주|MX 멕시코 미주|BR 브라질 미주|GU 괌 대양주|MP 사이판(북마리아나) 대양주|PW 팔라우 대양주|AU 호주 대양주|NZ 뉴질랜드 대양주|FJ 피지 대양주|NC 뉴칼레도니아 대양주|PF 프랑스령폴리네시아 대양주|NR 나우루 대양주|DE 독일 유럽|FR 프랑스 유럽|GB 영국 유럽|IT 이탈리아 유럽|NL 네덜란드 유럽|FI 핀란드 유럽|ES 스페인 유럽|CZ 체코 유럽|PL 폴란드 유럽|AT 오스트리아 유럽|CH 스위스 유럽|HU 헝가리 유럽|HR 크로아티아 유럽|NO 노르웨이 유럽|GR 그리스 유럽|PT 포르투갈 유럽|LV 라트비아 유럽|SK 슬로바키아 유럽|RS 세르비아 유럽|DK 덴마크 유럽|LU 룩셈부르크 유럽|BE 벨기에 유럽|TR 튀르키예 유럽|RU 러시아 CIS·중앙아|UZ 우즈베키스탄 CIS·중앙아|KZ 카자흐스탄 CIS·중앙아|KG 키르기스스탄 CIS·중앙아|TJ 타지키스탄 CIS·중앙아|GE 조지아 CIS·중앙아|AM 아르메니아 CIS·중앙아|UA 우크라이나 CIS·중앙아|AE 아랍에미리트 중동|QA 카타르 중동|SA 사우디아라비아 중동|IL 이스라엘 중동|LB 레바논 중동|JO 요르단 중동|IR 이란 중동|KW 쿠웨이트 중동|IN 인도 서남아|NP 네팔 서남아|LK 스리랑카 서남아|MV 몰디브 서남아|BD 방글라데시 서남아|PK 파키스탄 서남아|BT 부탄 서남아|ET 에티오피아 아프리카|KE 케냐 아프리카|EG 이집트 아프리카|UG 우간다 아프리카|MA 모로코 아프리카|SN 세네갈 아프리카|GH 가나 아프리카|DZ 알제리 아프리카|SD 수단 아프리카|NG 나이지리아 아프리카|MZ 모잠비크 아프리카|CM 카메룬 아프리카|BF 부르키나파소 아프리카|TN 튀니지 아프리카|CD 콩고민주공화국 아프리카|DJ 지부티 아프리카|SE 스웨덴 유럽|BG 불가리아 유럽|IS 아이슬란드 유럽|RO 루마니아 유럽|BY 벨라루스 CIS·중앙아|AZ 아제르바이잔 CIS·중앙아|TM 투르크메니스탄 CIS·중앙아|BH 바레인 중동|IQ 이라크 중동|AF 아프가니스탄 서남아|CO 콜롬비아 미주|VE 베네수엘라 미주|PE 페루 미주|PA 파나마 미주|CL 칠레 미주|EC 에콰도르 미주|GF 프랑스령기아나 미주`.split('|').forEach(s=>{const a=s.split(' ');R[a[0]]=[a[1],a[2]];});return R;})();
const MKREG=['국내','일본','중국','동북아','동남아','미주','대양주','유럽','CIS·중앙아','중동','서남아','아프리카','기타'];
// 자료에 있으나 공항 사전(OurAirports 현행)에 없는 옛 코드 · 도시 코드
const MKXA={ULN:['MN','울란바토르'],PNH:['KH','프놈펜'],REP:['KH','씨엠립'],TSE:['KZ','아스타나'],FRU:['KG','비슈케크'],HHA:['CN','창사(황화)'],SHP:['CN','친황다오'],OSA:['JP','오사카'],TYO:['JP','도쿄'],OKO:['JP','요코타'],NHA:['VN','나트랑'],SXF:['DE','베를린(쇤펠트)'],KBP:['UA','키이우'],DKR:['SN','다카르']};
const MKNM={SVO:'모스크바(셰레메티예보)',DTW:'디트로이트',CGO:'정저우',NGB:'닝보',MDG:'무단장',KWL:'구이린',SJW:'스자좡',MSP:'미니애폴리스',HFE:'허페이',KMI:'미야자키',YNZ:'옌청',ADD:'아디스아바바',WNZ:'원저우',NAN:'난디',IAH:'휴스턴',TXN:'황산',NNG:'난닝',MEX:'멕시코시티',FOC:'푸저우',LED:'상트페테르부르크',TFU:'청두(톈푸)',WUX:'우시',KHN:'난창',JMU:'자무쓰',KWE:'구이양',IKT:'이르쿠츠크',TYN:'타이위안',YTY:'양저우',OVB:'노보시비르스크',JJN:'취안저우',NTG:'난퉁',GRU:'상파울루',AXT:'아키타',XUZ:'쉬저우',VCA:'껀터',HET:'후허하오터',INC:'인촨',YKS:'야쿠츠크',NOU:'누메아',NBO:'나이로비',LHW:'란저우',SAI:'씨엠립(신공항)',CZX:'창저우',DSN:'어얼둬쓰',SWA:'제양(산터우)',YYC:'캘거리',NDG:'치치하얼',LYI:'린이',YIH:'이창',YUL:'몬트리올',KBV:'끄라비',YIW:'이우',LJG:'리장'};
// 항공사(ICAO) — 국적 FSC · 국적 LCC, 그 밖은 외항사. 이름은 확인된 곳만 적고 나머지는 코드로 표시
const MKAL={JYH:['9에어'],CTV:['시티링크'],UKL:['우크라이나 에어 얼라이언스'],KYE:['스카이리스 카고'],PLM:['풀만투르 항공'],RKH:['로열 크메르 항공'],ZAV:['제타비아'],RCF:['아에로플로트 카고'],HFM:['하이플라이 몰타'],TFL:['TUI 플라이 네덜란드'],MLT:['말레스 에어로'],HLF:['TUI 플라이 독일'],TTF:['러시아 국영 제224비행단'],TUP:['아비아스타-TU'],GAP:['에어 필리핀'],UIA:['유니항공'],KHV:['에어캄보디아'],KME:['캄보디아에어웨이즈'],CXJ:['신장항공(폐업)'],POT:['폴료트 항공'],TXC:['트랜스아비아익스포트'],MSI:['모토르 시치 항공'],JAF:['TUI 플라이 벨기에'],JAT:['얏 항공(폐업)'],VSP:['VASP(폐업)'],VAS:['ATRAN 카고'],AAV:['알리 항공(폐업)'],KAL:['대한항공','F'],XUM:['섬에어','L'],TAX:['타이에어아시아X'],APG:['필리핀에어아시아'],SWM:['스카이앙코르'],QNT:['카노트샤크'],MNG:['에어로몽골리아'],MFX:['마이프레이터'],RLH:['루이리항공'],RYL:['로열에어필리핀'],AAQ:['아시아애틀랜틱'],ABD:['에어애틀랜타'],ABG:['로열플라이트'],ABW:['에어브리지카고'],ACI:['에어칼린'],ACP:['아스트랄항공'],ADB:['안토노프항공'],AHK:['에어홍콩'],AIH:['에어인천'],AJT:['아메리젯'],ALK:['스리랑카항공'],AMT:['ATA항공'],AUI:['우크라이나항공'],AXM:['에어아시아'],AZG:['실크웨이웨스트'],AZQ:['실크웨이항공'],AZS:['아비아콘'],BOX:['에어로로직'],BTN:['부탄항공'],CDC:['룽에어'],CGZ:['구이저우항공'],CHB:['시부항공'],CJX:['장시항공'],CKK:['중국화물항공'],CKS:['칼리타항공'],CLX:['카고룩스'],CQN:['충칭항공'],CSS:['순펑항공'],CTJ:['톈진화물항공'],CUA:['중국연합항공'],CYZ:['중국우정항공'],DHK:['DHL항공'],EIA:['에버그린항공'],EZA:['이즈니스항공'],FDX:['페덱스'],FEA:['원동항공'],GEC:['루프트한자카고'],GTI:['아틀라스항공'],HBH:['허베이항공'],HFY:['하이플라이'],HGB:['그레이터베이'],HKC:['홍콩에어카고'],HXA:['화샤항공'],HYT:['위안퉁항공'],ICE:['아이슬란드항공'],ICL:['CAL카고'],ICV:['카고룩스이탈리아'],IRC:['이란아세만항공'],IRM:['마한항공'],JAA:['일본아시아항공'],KAC:['쿠웨이트항공'],KOR:['고려항공'],LNI:['라이온에어'],MAA:['마스에어'],MML:['훈누항공'],MPH:['마틴에어'],MSR:['이집트항공'],MXD:['바틱에어말레이시아'],NCA:['일본화물항공'],NCR:['내셔널에어카고'],OEA:['오리엔트타이'],OKA:['오케이항공'],PAC:['폴라에어카고'],PIA:['파키스탄항공'],RAM:['로열에어모로코'],RON:['나우루항공'],SEJ:['스파이스젯'],SHU:['오로라항공'],SKY:['스카이마크'],SLK:['실크에어'],SNJ:['솔라시드에어'],SOO:['서던에어'],SQC:['싱가포르카고'],SVR:['우랄항공'],SYL:['야쿠티아항공'],TNA:['부흥항공'],TOM:['TUI항공'],TUA:['투르크메니스탄항공'],TVS:['스마트윙스'],UBA:['미얀마국영항공'],UPS:['UPS항공'],VDA:['볼가드네프르'],VLK:['블라디보스토크항공'],WGN:['웨스턴글로벌'],WJA:['웨스트젯'],WOA:['월드항공'],YZR:['수파르나항공'],PTA:['파라타항공','L'],ASA:['알래스카항공'],SPQ:['썬푸꾸옥항공'],SAS:['스칸디나비아항공'],TVJ:['타이비엣젯'],SJX:['스타럭스항공'],CHH:['하이난항공'],SWR:['스위스항공'],VIR:['버진애틀랜틱'],VSV:['스캇항공'],TLM:['타이라이온에어'],AIQ:['타이에어아시아'],LKE:['럭키항공'],EPA:['둥하이항공'],AAR:['아시아나항공','F'],JJA:['제주항공','L'],JNA:['진에어','L'],ABL:['에어부산','L'],TWB:['트리니티항공','L'],ESR:['이스타항공','L'],ASV:['에어서울','L'],EOK:['에어로케이','L'],FGW:['플라이강원','L'],APZ:['에어프레미아','L'],HGG:['하이에어','L'],
  CES:['중국동방항공'],CSN:['중국남방항공'],CCA:['중국국제항공'],CSH:['상하이항공'],CSZ:['선전항공'],CQH:['춘추항공'],CDG:['산둥항공'],CXA:['샤먼항공'],CSC:['쓰촨항공'],DKH:['길상항공'],QDA:['칭다오항공'],CBJ:['베이징캐피털항공'],GCR:['톈진항공'],
  HVN:['베트남항공'],VJC:['비엣젯항공'],BAV:['뱀부항공'],PIC:['퍼시픽항공'],CPA:['캐세이퍼시픽'],HDA:['캐세이드래곤'],HKE:['홍콩익스프레스'],CRK:['홍콩항공'],AMU:['에어마카오'],CAL:['중화항공'],EVA:['에바항공'],TTW:['타이거에어 타이완'],MDA:['만다린항공'],
  THA:['타이항공'],PAL:['필리핀항공'],CEB:['세부퍼시픽'],SIA:['싱가포르항공'],TGW:['스쿠트'],MAS:['말레이시아항공'],XAX:['에어아시아X'],GIA:['가루다인도네시아'],LAO:['라오항공'],MMA:['미얀마국제항공'],RBA:['로열브루나이'],MGL:['MIAT 몽골항공'],
  JAL:['일본항공'],ANA:['전일본공수'],APJ:['피치항공'],SFJ:['스타플라이어'],JJP:['젯스타재팬'],TZP:['ZIPAIR'],AJX:['에어재팬'],
  DAL:['델타항공'],UAL:['유나이티드항공'],AAL:['아메리칸항공'],HAL:['하와이안항공'],ACA:['에어캐나다'],AMX:['아에로멕시코'],QFA:['콴타스'],JST:['젯스타'],ANZ:['에어뉴질랜드'],
  DLH:['루프트한자'],AFR:['에어프랑스'],KLM:['KLM 네덜란드항공'],BAW:['영국항공'],FIN:['핀에어'],LOT:['LOT 폴란드항공'],AZA:['알리탈리아'],CSA:['체코항공'],THY:['터키항공'],AFL:['아에로플로트'],SBI:['S7항공'],
  UAE:['에미레이트항공'],ETD:['에티하드항공'],QTR:['카타르항공'],SVA:['사우디아항공'],UZB:['우즈베키스탄항공'],KZR:['에어아스타나'],AIC:['에어인디아'],ETH:['에티오피아항공'],ELY:['엘알이스라엘항공']};
// 항공사 이름 표시: 긴 이름은 줄임(…) + 마우스를 올리면 전체 이름(빌드 3.17.2)
const alNm=c=>(MKAL[c]||[''])[0]||'';const alNmH=c=>{const n=alNm(c);return n?`<span class="aln" title="${esc(c+' '+n)}">${esc(n)}</span>`:'';};
const MKGN={F:'국적 FSC',L:'국적 LCC',X:'외항사'},MKGC={F:'#257de0',L:'#f47230',X:'#00b894'};
const MK={d:null,busy:false,err:'',f:null,route:null,sort:'p',dir:-1,dim:'cty',q:'',lim:30,srcMode:(()=>{try{return localStorage.getItem('skd.mkSrc')==='pub'?'pub':'file';}catch(e){return 'file';}})()};   /* 3.43.0: 자료 기준 — file = 실적 파일(실측 공급석), pub = 겹치는 달을 항공포털 실적 + 공급석 추정으로(이전 방식) */
/* 3.43.2(S41-01): 받는 중(MK.busy)에 다른 곳에서 MK.d를 비우면(자료 기준 · 합쳐 보기 · 설정 바뀜) 표시해 두고, 받기가 끝나면 마지막 상태로 다시 계산 */
{let _d=null;Object.defineProperty(MK,'d',{get(){return _d;},set(v){if(v==null&&MK.busy)MK.stale=true;_d=v;},enumerable:true,configurable:true});}
const mkFmt=n=>n==null||!isFinite(n)?'–':Math.round(n).toLocaleString();
const mkM=n=>!isFinite(n)?'–':Math.abs(n)>=1e6?(n/1e6).toFixed(n>=1e7?1:2)+tL('백만','M'):Math.abs(n)>=1e4?tL((n/1e4).toFixed(1)+'만',(n/1e3).toFixed(1)+'K'):Math.round(n).toLocaleString();
const mkPct=(a,b)=>b>0?a/b:NaN;
const mkYm=i=>`${2013+Math.floor(i/12)}-${pad(i%12+1)}`;
const mkYmI=s=>{const m=/^(\d{4})-(\d{2})$/.exec(s||'');return m?(+m[1]-2013)*12+ +m[2]-1:-1;};
const mkDelta=(a,b)=>!(b>0)||!isFinite(a)?'':((a/b-1)*100);
const mkDTxt=(v,pp)=>{if(v===''||!isFinite(v))return '<span class="mkd">–</span>';const z=Math.abs(v)<0.05;return `<span class="mkd ${z?'':v>0?'pos':'neg'}">${z?'':v>0?'+':'−'}${Math.abs(v).toFixed(1)}${pp?'%p':'%'}</span>`;};   // 0.0은 부호 없이
let MKGA=null;function mkGeo(c){if(!MKGA){MKGA={};(GEO.apt||'').split('\n').forEach(l=>{const f=l.split('\t');if(f.length>4)MKGA[f[0]]=[f[4],f[3]];});}
  const k=APT[c],g=MKGA[c],x=MKXA[c];return {cty:g?g[0]:x?x[0]:'',nm:k?k[0]:MKNM[c]||(x?x[1]:g?g[1]:c)};}

/* 내장 공개 실적: 항공포털 일자별 통계(노선) 2024-09~ — 월별 항공사 × 노선 운항 · 여객(같은 달 · 공항은 가져온 자료가 우선) */
let MKPUB=null;async function mkPubBuiltin(){if(MKPUB)return MKPUB;try{await needJs('data_pub',()=>typeof MKPUB_B64!=='undefined');}catch(e){return null;}if(typeof MKPUB_B64==='undefined'||!MKPUB_B64)return null;const bin=Uint8Array.from(atob(MKPUB_B64),c=>c.charCodeAt(0));return MKPUB=JSON.parse(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text());}
/* 3.30.4: supa(항공포털 일자별, 공항 × 방향 × 항공사 × 상대 공항 [운항, 여객]) → 내장 공개 실적과 같은 월 줄 [한국 공항, 상대 공항, 항공사 ICAO, 월번호, 운항, 여객편, 여객] (출발 + 도착) */
/* 3.31.3(S15-01): 자동 월 합계를 달별로 보관(MK.pubSC) — 다시 받다가 실패한 달(또는 목록)은 마지막으로 받은 그 달 자료를 그대로 쓰고(stale) 1분 뒤 다시 받음. 같은 달은 한 번만 */
const mkScCp=r=>r.map(x=>x.slice());
async function mkSupaRows(after){const C=MK.pubSC||(MK.pubSC={}),I=await msupAIdx();
  if(!I||!I.months){const nx=m=>{let y=+m.slice(0,4),k=+m.slice(5,7)+1;if(k>12){y++;k=1;}return y+'-'+String(k).padStart(2,'0');},ks=Object.keys(C).filter(m=>!after||m>after).sort(),o=[];let f='',t='',want=after?nx(after):(ks[0]||'');for(const m of ks){if(m!==want)break;o.push(...mkScCp(C[m]));if(!f)f=m;t=m;want=nx(m);}return o.length?{rows:o,from:f,to:t,upd:'',hold:[],stale:['목록']}:null;}   /* 3.43.3(S42-03): 목록을 받지 못하면 after 바로 다음 달부터 이어지는 보관분만(첫 달이 빠지면 쓰지 않음) */
  const last=I.to||'';const out=[],hold=[],stale=[],est=[],PA=((DB&&DB.mkCfg&&DB.mkCfg.pubAdd)||{}),paOn=m=>!!PA[m]&&!PA[m].del;let from='',to='';
  /* 3.31.4(S16-01): 새 응답을 그 달 실적으로 사용할 수 없으면(받지 못함 · 날짜 부족 · 목록에 없음 · 여객 값 없음) 마지막 완결 자료가 있을 때 그것을 쓰고 다음 달로 */
  const useC=m=>{if(!C[m])return false;out.push(...mkScCp(C[m]));stale.push(m);if(!from)from=m;to=m;return true;};
  const dimOf=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),nxt=m=>{let y=+m.slice(0,4),k=+m.slice(5,7)+1;if(k>12){y++;k=1;}return y+'-'+String(k).padStart(2,'0');},has=new Set(I.months);
  /* 3.30.5(S7-02): 내장 끝 다음 달부터 「다 찬 달」까지 달력 순서로 — 수집 목록(index.months)에 없는 달도 빈칸으로 보고 그 달과 뒤 달을 보류(none:1) */
  const ms=[];for(let m=after?nxt(after):(I.months.slice().sort()[0]||'');m&&last>=m+'-'+String(dimOf(m)).padStart(2,'0')&&ms.length<600;m=nxt(m))ms.push(m);
  for(const m of ms){if(!has.has(m)){if(useC(m))continue;hold.push({m,have:0,need:dimOf(m),none:1});break;}/* 3.31.0: 제한 시간(월 45초) · 형식 검사(공급 동향과 같은 msupAVal) — 받지 못했거나 모양이 틀린 달은 「받지 못해 보류」 */
    const j=await msupFetchTx(SUPA_BASE+m+'.json?t='+Math.floor(Date.now()/3600e3),'m').then(r=>r.ok?msupAVal(m,JSON.parse(r.text.replace(/^\ufeff/,''))):null).catch(()=>null);if(!j){if(useC(m))continue;hold.push({m,have:0,need:dimOf(m),fail:1});break;}
    /* 3.30.4(S6-02): 월 파일에 그 달의 모든 날짜가 들어 있어야 월 실적으로 붙임 — index의 끝 날짜만 보면 중간에 빠진 날이 있어도 한 달로 합쳐짐. 빠진 달과 그 뒤 달은 보류(달이 건너뛰지 않게) */
    const need=dimOf(m);let have=0;for(let d=1;d<=need;d++)if(j.days[m+'-'+String(d).padStart(2,'0')])have++;if(have<need){if(useC(m))continue;if(!(have>0&&paOn(m))){hold.push({m,have,need});break;}}   // 3.32.0: 사용자가 「한 달로 환산해 추가」한 달(DB.mkCfg.pubAdd)은 완결 보관본이 없을 때만 있는 날 합계 × 월 일수 ÷ 있는 날 수로 붙임(추정 · 보관하지 않음)
    const ym=(+m.slice(0,4)-2013)*12+(+m.slice(5,7))-1,A=new Map();
    for(const d in j.days){if(d.slice(0,7)!==m)continue;const day=j.days[d];for(const sk in day){const ap=sk.split('|')[0];for(const rk in day[sk]){const v=day[sk][rk];if(!(v.length>1&&v[1]>0))continue;const [al,oth]=rk.split('|'),k=ap+'|'+oth+'|'+msupIc(al),z=A.get(k)||[ap,oth,msupIc(al),ym,0,0,0];z[4]+=v[0];z[5]+=v[0];z[6]+=v[1];A.set(k,z);}}}
    if(A.size){const R=[...A.values()];if(have<need){const f=need/have;for(const z of R){z[4]=Math.round(z[4]*f);z[5]=Math.round(z[5]*f);z[6]=Math.round(z[6]*f);}est.push({m,have,need});}else C[m]=mkScCp(R);out.push(...R);if(!from)from=m;to=m;}else if(!useC(m)){hold.push({m,have,need,zero:1});break;}}   // 3.31.5(S17-01): 여객 값 없는 달도 보관 자료가 없으면 보류 · 뒤 달을 붙이지 않음
  return {rows:out,from,to,upd:I.upd||'',hold,stale,est};}
/* 3.32.0: 보류한 달 직접 추가 · 취소 — 저장(DB.mkCfg.pubAdd) 후 시장 분석 자료를 다시 만듦 */
async function mkPubAddSet(m,v){srvNeed('mkc','pubAdd');const C=mkCfgDB(),P=C.pubAdd||(C.pubAdd={}),st={u:mkcU(P[m]),by:DB.ui.me||undefined};if(v)P[m]=Object.assign({},v,st);else if(P[m]&&!P[m].del)P[m]=Object.assign({del:1},st);dirty();MK.d=null;MK.lfR=null;await mkLoad();}   // 3.33.0: u · by · 지움 표시(팀 공유)
/* 3.33.0: 시장 분석 설정 지문 — 팀 공유로 바뀌면 화면을 열 때 다시 계산(보류 월 추가가 바뀌면 자료부터, 좌석만 바뀌면 공급석 추정만) */
/* 3.33.2(S22-02): 보류 월 · 좌석 지문을 따로 된 값으로 — 기종 메모의 문자(#)와 섞이지 않게 */
function mkCfgSig(){const C=(DB&&DB.mkCfg)||{},pa={};for(const m in C.pubAdd||{}){const r=C.pubAdd[m];if(r&&!r.del)pa[m]=1;}let a='';try{a=JSON.stringify([C.al||{},C.rt||{}]);}catch(e){}return {pa:JSON.stringify(Object.keys(pa).sort()),seat:a};}
/* 3.33.1(S21-03): 보류 월 설정(자료에 적용) · 좌석(공급석 추정에 적용)의 적용 상태를 따로 — 좌석만 저장해도 받은 보류 월 설정은 다음 진입 때 자료부터 다시 */
function mkCfgCheck(){const g=mkCfgSig(),pa=g.pa,se=g.seat;if(MK.cfgPa==null)return;if(pa!==MK.cfgPa){MK.d=null;MK.lfR=null;return;}if(se!==MK.cfgSeat){MK.cfgSeat=se;if(MK.d){mkSeatEst(MK.d);MK.lfR=null;}}}
/* 3.30.4(S6-04): 합치기 전 항공사 번호를 D.a0에 보존 — 좌석 설정 · 추정(mkSeatEst · 좌석 설정 창 · 되짚기)은 원래 항공사 기준, 화면 집계만 합친 항공사 */
const mkAo=(D,i)=>D.A[(D.a0||D.a)[i]];
/* 3.30.4(S6-07): 탑승률 찾기 카드의 노선 목록 — 노선 상세 선택(MK.route)을 뺀 조건으로 따로 집계 */
function mkLfBuild(F,inR,cset){const D=MK.d,rt={},rtC={},rtAA={};
  for(let i=0;i<D.n;i++){const y=D.ym[i],cur=inR(y),cmp=cset.has(y);if((!cur&&!cmp)||!mkPass(i,F,'route'))continue;const rk=mkRk(i),ac=D.aInf[D.a[i]].c;
    if(cur){mkAdd(rt[rk]||(rt[rk]=mkAcc()),i);const za=rtAA[rk]||(rtAA[rk]={});mkAdd(za[ac]||(za[ac]=mkAcc()),i);}if(cmp)mkAdd(rtC[rk]||(rtC[rk]=mkAcc()),i);}
  return Object.keys(rt).filter(k=>rt[k].f>0).map(k=>{const x=rt[k],c=rtC[k]||mkAcc(),dd=mkDI(k.split('-')[1]),za=rtAA[k]||{},ak=Object.keys(za).sort((u,v)=>(mkPx(za[v])||0)-(mkPx(za[u])||0));
    return {k,nm:dd.nm,sub:dd.ctyN,lf:mkLf(x)*100,dlf:isFinite(mkLf(x))&&isFinite(mkLf(c))?(mkLf(x)-mkLf(c))*100:NaN,p:mkPx(x),own:ak.some(mkOwn),q:mkLfQ(x),als:ak.map(a=>[a,(MKAL[a]||[''])[0],mkLf(za[a])*100,mkPx(za[a]),mkLfQ(za[a])])};});}
function mkMrgApply(D){if(!D)return;if(!D.a0)D.a0=D.a.slice();for(const m of AL_MRG){const fi=D.A.indexOf(m.fi);if(fi<0)continue;let ti=D.A.indexOf(m.ti);if(ti<0){ti=D.A.length;D.A.push(m.ti);D.aInf&&D.aInf.push({c:m.ti,nm:(MKAL[m.ti]||[m.ti])[0],g:(MKAL[m.ti]||[])[1]||'X'});}
  for(let i=0;i<D.n;i++)if(D.a[i]===fi)D.a[i]=ti;}D.mrg=1;}
async function mkLoad(){
  if(MK.d||MK.busy)return;MK.busy=true;MK.stale=false;const mode=MK.srcMode;   /* 3.43.2(S41-01): 받는 중에 자료 기준을 변경하면 끝난 뒤 마지막 기준으로 다시 계산 */MK.err='';{const g=mkCfgSig();MK.cfgPa=g.pa;MK.cfgSeat=g.seat;}mkRender();
  try{
    if(typeof DecompressionStream==='undefined')throw new Error('이 브라우저는 압축 해제를 지원하지 않습니다. 최신 Chrome · Edge · Safari에서 열어 주세요.');
    await needJs('data_mkt',()=>typeof MKT_B64!=='undefined');
    const bin=Uint8Array.from(atob(MKT_B64),c=>c.charCodeAt(0));
    const txt=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    const J=JSON.parse(txt);let add=null,pub=null;try{add=await Store.get('mktAdd');}catch(e){}try{pub=await Store.get('mktPub');}catch(e){}
    try{const B=await mkPubBuiltin();if(B)pub={list:[{rows:B.rows,k:1,builtin:1,nm:B.src,at:B.made}].concat(pub&&pub.list||[])};MK.pubB=B?{from:B.from,to:B.to,src:B.src,n:B.rows.length}:null;}catch(e){console.error(e);}
    // 3.30.4: 내장 월 실적(2026-10까지) 뒤 달은 매일 받는 항공포털 일자별 실적(supa)을 월로 합쳐 자동으로 이어 붙임 — 한 달이 다 찬 달만(진행 중인 달은 실측 공급석과 날 수가 맞지 않아 제외)
    const cut=mode==='pub'&&MK.pubB?mkYmI(MK.pubB.from)-1:null,D0=mkBuild(J,add,cut);D0.cut=cut;D0.mode=mode;let pubF=null;   /* 3.43.2(S41-03): 기본 자료를 먼저 만들어 끝 달을 알고, 실적 파일 기준이면 그 뒤 달만 따로 이어 붙임 */
    try{const S=await mkSupaRows(MK.pubB&&MK.pubB.to);   // 3.31.1(S13-03): 화면의 8초 일괄 제한 대신 요청별 제한(목록 15초 · 월 45초) — 늦게라도 받은 달은 붙이고, 받지 못한 달만 보류
    MK.pubS=S&&S.rows.length?{from:S.from,to:S.to,n:S.rows.length}:null;MK.pubSHold=S&&S.hold&&S.hold.length?S.hold:null;MK.pubSStale=S&&S.stale&&S.stale.length?S.stale:null;MK.pubSEst=S&&S.est&&S.est.length?S.est:null;MK.pubSAt=Date.now();if(S&&S.rows.length&&!MK.pubSStale&&!(MK.pubSHold&&MK.pubSHold.some(h=>h.fail)))MK.pubSOk=MK.pubSAt;   // 3.35.3(S23-02): 시도 시각(pubSAt, 재시도 기준)과 따로 마지막 정상 수신 시각(pubSOk) — 연계 현황은 pubSOk
      const base0=pub&&pub.list?pub.list.slice():[];
      if(S&&S.rows.length){const L=pub&&pub.list||[],bi=L.findIndex(x=>x.builtin);L.splice(bi+1,0,{rows:S.rows,k:1,builtin:1,auto:1,nm:'항공포털 일자별 실적(자동 월 합계) '+S.from+' ~ '+S.to,at:S.upd});pub={list:L};}
      /* 3.43.2(S41-03): 실적 파일 기준 — 파일이 이미 채운 달(파일 끝 이하)은 항공포털 쪽 보류 · 「한 달로 환산」 대상이 아님. 항공포털 연속이 파일 끝 이하에서 멈췄으면 파일 끝 다음 달부터 따로 받음(비교 · 항공포털 기준은 위 S 그대로) */
      const fe=mkYm(D0.mx);if(cut==null&&MK.pubB&&fe>MK.pubB.to){const hb=MK.pubSHold&&MK.pubSHold[0]&&MK.pubSHold[0].m<=fe;if(hb||!S||!S.to||S.to<fe){const S2=await mkSupaRows(fe);
        MK.pubS=S2&&S2.rows.length?{from:S2.from,to:S2.to,n:S2.rows.length}:null;MK.pubSHold=S2&&S2.hold&&S2.hold.length?S2.hold:null;MK.pubSStale=S2&&S2.stale&&S2.stale.length?S2.stale:null;MK.pubSEst=S2&&S2.est&&S2.est.length?S2.est:null;
        const L2=base0.slice();if(S2&&S2.rows.length){const bi=L2.findIndex(x=>x.builtin);L2.splice(bi+1,0,{rows:S2.rows,k:1,builtin:1,auto:1,nm:'항공포털 일자별 실적(자동 월 합계) '+S2.from+' ~ '+S2.to,at:S2.upd});}pubF={list:L2};}
        else{if(MK.pubSHold)MK.pubSHold=MK.pubSHold.filter(h=>h.m>fe);if(MK.pubSHold&&!MK.pubSHold.length)MK.pubSHold=null;if(MK.pubSEst)MK.pubSEst=MK.pubSEst.filter(m=>(m.m||m)>fe);if(MK.pubSStale)MK.pubSStale=MK.pubSStale.filter(m=>m==='목록'||m>fe);if(MK.pubSStale&&!MK.pubSStale.length)MK.pubSStale=null;
          /* 3.43.3(S42-04): 안내 · 목록 이름은 파일 끝 뒤 실제로 붙는 항공포털 달만 */const R=S&&S.rows?S.rows.filter(z=>z[3]>D0.mx):[];let a=1e9,b=-1;for(const z of R){if(z[3]<a)a=z[3];if(z[3]>b)b=z[3];}
          MK.pubS=R.length?{from:mkYm(a),to:mkYm(b),n:R.length}:null;const L2=base0.slice();if(R.length){const bi=L2.findIndex(x=>x.builtin);L2.splice(bi+1,0,{rows:R,k:1,builtin:1,auto:1,nm:'항공포털 일자별 실적(자동 월 합계) '+mkYm(a)+' ~ '+mkYm(b),at:S.upd});}pubF={list:L2};}}
    }catch(e){MK.pubSErr=String(e&&e.message||e);}
    MK.J=J;MK.addRaw=add;MK.pubL=pub;MK.dCmp=null;   /* 3.43.0: 항공포털 기준이면 항공포털 첫 달부터 실적 파일 줄을 빼고 항공포털 실적 + 공급석 추정으로 · 비교는 항공포털 연속(pub) 그대로 */
    MK.lfR=null;MK.d=D0;mkPubAppend(D0,pubF||pub);
    try{if(!MK.supM||Date.now()-(MK.supAt||0)>15*60e3){const prev=MK.supM,nw=await mkSupFetch();   // 3.31.1(S13-03): 요청별 제한만 · 건너뛴 달이 있으면 1분 뒤 다시 받음
      /* 3.31.2(S14-01): 다시 받다가 실패한 달은 전에 받은 자료를 그대로 둠 */if(prev)for(const m in prev)if(!nw[m]&&MK.supSkip.includes(m)){nw[m]=prev[m];MK.supSkip=MK.supSkip.filter(x=>x!==m);}
      MK.supM=nw;MK.supAt=MK.supSkip&&MK.supSkip.length?Date.now()-14*60e3:Date.now();MK.supLF=0;MK.supErr='';
    }}catch(e){MK.supErr=String(e&&e.message||e);MK.supLF=Date.now();MK.supAt=Date.now()-14*60e3;}   // 3.31.3(S15-02): 목록을 받지 못해도 전에 받은 실측 월(MK.supM)로 계산 · 1분 뒤 화면 재진입 때 다시 받음
    /* 3.43.3(S42-01): 뒷처리는 이 조회가 만든 자료(D0)에 — 받는 중 다른 곳에서 MK.d를 비워도(null) 오류 없이 끝나고, 아래에서 마지막 상태로 다시 계산 */
    try{if(MK.supM)mkSupAppend(D0,MK.supM);else mkPaxMx(D0);}catch(e){MK.supErr=String(e&&e.message||e);try{mkPaxMx(D0);}catch(e2){}}
    if(alMrgOn())mkMrgApply(D0);   // 3.30.3: 아시아나(AAR) 줄을 대한항공(KAL)으로 — 좌석 추정은 항공사별로 끝난 뒤 합침
  }catch(e){MK.err=String(e.message||e);}
  MK.busy=false;if(!MK.err&&(MK.stale||!MK.d||MK.d.mode!==MK.srcMode)){MK.stale=false;MK.d=null;MK.lfR=null;MK.f=null;return mkLoad();}mkInitF();mkRender();}
// 기본 자료 + 붙여넣은 자료(같은 달은 붙여넣은 자료로 통째로 바꿈)를 열 배열로
function mkBuild(J,add,cut){
  const O=J.O.slice(),D=J.D.slice(),A=J.A.slice(),oi={},di={},ai={};O.forEach((x,i)=>oi[x]=i);D.forEach((x,i)=>di[x]=i);A.forEach((x,i)=>ai[x]=i);
  const idx=(arr,map,x)=>{if(map[x]==null){map[x]=arr.length;arr.push(x);}return map[x];};
  const rep=new Set(add&&add.rows?add.rows.map(r=>r[3]):[]);
  const N=J.f.length+(add&&add.rows?add.rows.length:0);
  const o=new Uint16Array(N),d=new Uint16Array(N),a=new Uint16Array(N),ym=new Int16Array(N),f=new Int32Array(N),s=new Int32Array(N),p=new Int32Array(N);let n=0,k=0;
  for(let q=0;q<J.ser.length;q+=4){let last=-1;for(let j=0;j<J.ser[q+3];j++,k++){const y=last+1+J.ym[k];last=y;if(rep.has(y)||(cut!=null&&y>cut))continue;o[n]=J.ser[q];d[n]=J.ser[q+1];a[n]=J.ser[q+2];ym[n]=y;f[n]=J.f[k];s[n]=J.s[k];p[n]=J.p[k];n++;}}
  if(add&&add.rows)for(const r of add.rows){o[n]=idx(O,oi,r[0]);d[n]=idx(D,di,r[1]);a[n]=idx(A,ai,r[2]);ym[n]=r[3];f[n]=r[4];s[n]=r[5];p[n]=r[6];n++;}
  // 차원 정보
  const oKr=O.map(c=>1),dInf=D.map(c=>{const g=mkGeo(c),cty=g.cty||'',cc=MKC[cty];return {c,nm:g.nm,cty,ctyN:cc?cc[0]:(cty||'미상'),reg:cty==='KR'?'국내':cc?cc[1]:'기타'};});
  const aInf=A.map(c=>{const x=MKAL[c];return {c,nm:x?x[0]:c,g:x&&x[1]?x[1]:'X'};});
  // 국내 노선은 두 공항에 같은 편이 잡히므로 출발 공항 코드가 더 작은 쪽만 씀
  const use=new Uint8Array(n);for(let i=0;i<n;i++){const di_=dInf[d[i]];use[i]=di_.reg==='국내'&&O[o[i]]>D[d[i]]?0:1;}
  let mx=0,mn=1e9;const dP=new Float64Array(D.length),cP={};for(let i=0;i<n;i++){if(ym[i]>mx)mx=ym[i];if(ym[i]<mn)mn=ym[i];if(use[i]&&p[i]>0){dP[d[i]]+=p[i];const c=dInf[d[i]].cty;cP[c]=(cP[c]||0)+p[i];}}
  // 국내선은 양쪽 공항 모두 도시 목록에 나오게
  {const dj={};D.forEach((c,j)=>dj[c]=j);for(let i=0;i<n;i++)if(use[i]&&p[i]>0&&dInf[d[i]].reg==='국내'){const j=dj[O[o[i]]];if(j!=null)dP[j]+=p[i];}}
  dInf.forEach((x,i)=>x.pax=dP[i]);
  return {O,D,A,dInf,aInf,o,d,a,ym,f,s,p,use,n,mx,mn,cP,add:add&&add.rows?{n:add.rows.length,months:[...rep].sort((x,y)=>x-y).map(mkYm),at:add.at}:null};}
function mkInitF(){if(!MK.d||MK.f)return;const mx=MK.d.paxMx||MK.d.mx;MK.f={from:mx-11,to:mx,cmp:'yoy',sc:'intl',org:'',reg:'',cty:'',ap:'',grp:'',al:''};}
// 조건에 맞는 줄 선택(기간은 따로)
function mkPass(i,F,ignore){const D=MK.d,di=D.dInf[D.d[i]];if(!D.use[i])return false;
  if(F.sc==='intl'&&di.reg==='국내')return false;if(F.sc==='dom'&&di.reg!=='국내')return false;
  if(F.org&&D.O[D.o[i]]!==F.org&&!(di.reg==='국내'&&D.D[D.d[i]]===F.org))return false;
  if(ignore!=='reg'&&F.reg&&di.reg!==F.reg)return false;if(ignore!=='reg'&&F.cty&&di.cty!==F.cty)return false;
  if(ignore!=='reg'&&F.ap&&D.D[D.d[i]]!==F.ap&&!(di.reg==='국내'&&D.O[D.o[i]]===F.ap))return false;
  const ai=D.aInf[D.a[i]];if(ignore!=='al'&&F.grp&&ai.g!==F.grp)return false;if(ignore!=='al'&&F.al&&ai.c!==F.al)return false;
  if(MK.route&&ignore!=='route'){const r=mkRk(i);if(r!==MK.route)return false;}
  return true;}
/* 도시 단위 묶기: 같은 도시의 여러 공항 · 공항 코드가 바뀐 곳(ULN→UBN, CTU→TFU, REP→SAI 등)을 하나로 */
const MKCITY=(()=>{const R={};`BJS 베이징:PEK PKX|TYO 도쿄:NRT HND|OSA 오사카:KIX ITM|SHA 상하이:PVG SHA|CTU 청두:CTU TFU|ULN 울란바토르:ULN UBN|REP 씨엠립:REP SAI|PNH 프놈펜:PNH KTI|TPE 타이베이:TPE TSA|BKK 방콕:BKK DMK|JKT 자카르타:CGK HLP|MOW 모스크바:SVO DME VKO|LON 런던:LHR LGW STN|PAR 파리:CDG ORY|NYC 뉴욕:JFK EWR LGA|WAS 워싱턴:IAD DCA|CHI 시카고:ORD MDW|DXB 두바이:DXB DWC|IST 이스탄불:IST SAW|KUL 쿠알라룸푸르:KUL SZB|SPK 삿포로:CTS OKD|MIL 밀라노:MXP LIN|ROM 로마:FCO CIA|HAN 하노이:HAN|YTO 토론토:YYZ YTZ`.split('|').forEach(x=>{const [h,l]=x.split(':'),[c,n]=h.split(' ');l.split(' ').forEach(a=>R[a]=[c,n]);});return R;})();
const mkOwn=c=>{try{const o=frOwn();return !!o&&((typeof MKIATA!=='undefined'&&MKIATA[o])===c||o===c);}catch(e){return false;}};
const mkCity=b=>MK.city&&MKCITY[b]?MKCITY[b][0]:b;
const mkRk=i=>{const D=MK.d,a=D.O[D.o[i]],b0=D.D[D.d[i]],dom=D.dInf[D.d[i]].reg==='국내',b=dom?b0:mkCity(b0);return dom&&a>b?b+'-'+a:a+'-'+b;};
/* 도착 쪽 코드 → 공항 정보(도시로 묶은 코드면 구성 공항 정보에 도시 이름) */
function mkDI(b){const D=MK.d,i=D.D.indexOf(b);if(i>=0&&!(MK.city&&MKCITY[b]&&MKCITY[b][0]!==b))return D.dInf[i];const m=Object.keys(MKCITY).filter(a=>MKCITY[a][0]===b&&D.D.indexOf(a)>=0);if(m.length){const x=D.dInf[D.D.indexOf(m[0])];return Object.assign({},x,{nm:MKCITY[m[0]][1]+' ('+m.join('·')+')'});}return i>=0?D.dInf[i]:{nm:b,ctyN:'',reg:''};}
const mkAcc=()=>({f:0,s:0,p:0,sp:0,ls:0});   // sp · ls = 공급석과 탑승객이 둘 다 있는 줄의 탑승객 · 공급석(탑승률 계산용)
function mkAdd(x,i){const D=MK.d,s=D.s[i],p=D.p[i];x.f+=D.f[i];if(s>=0){x.s+=s;if(p>=0){x.ls=(x.ls||0)+s;x.sp+=p;}if(D.e&&D.e[i])x.es=(x.es||0)+s;if(D.sm&&D.sm[i])x.ms=(x.ms||0)+s;}if(p>=0)x.p+=p;else x.pu=1;if(D.cp&&D.cp[i]===1&&p>0&&s>=0)x.cpp=(x.cpp||0)+p;if(D.cp&&D.cp[i]===2&&p>0&&s>=0)x.xpp=(x.xpp||0)+p;if(D.e&&(D.e[i]===2||D.e[i]===4||D.e[i]===8||D.e[i]===9)&&p>0&&s>=0)x.xpp=(x.xpp||0)+p;}   // 노선 실적 없이 항공사 평균 · 같은 도착지 · 소형기 평균으로 잡은 달도 「≈」
const mkLfQ=x=>!(x&&x.sp>0)?'':(x.cpp||0)/x.sp>=0.2?'c':(x.xpp||0)/x.sp>=0.2?'e':'';   // 3.30.2: 'e' = 실적 범위 밖으로 좌석을 늘려 잡은 달(기재 대형화 추정)이 20% 이상   // 3.30.1: 탑승객의 20% 넘게 「추정 좌석 < 탑승객」(97%로 맞춘 달)
const mkLf=x=>{const l=x.ls!=null?x.ls:x.s;return l>0?x.sp/l:NaN;};
const mkPx=x=>x.pu&&x.s>0&&(x.ls||0)/x.s<0.95?NaN:x.p;   // 탑승객이 빠진 달(실측만 있는 달)이 섞이면 탑승객 합계 · 증감은 –
// 비교 기간: 전년 · 2년 전 · 3년 전 같은 달 / 2019년 같은 달(코로나 이전)
const MKCMPN={yoy:['전년 같은 기간','전년'],y2:['2년 전 같은 기간','2년 전'],y3:['3년 전 같은 기간','3년 전'],'19':['2019년 같은 달','2019년']};
function mkCmpOf(y,F){if(F.cmp==='yoy')return y-12;if(F.cmp==='y2')return y-24;if(F.cmp==='y3')return y-36;const m=((y%12)+12)%12;return 6*12+m;}

/* 3.31.2(S14-01): 시장 분석 화면에 다시 들어올 때, 받지 못한 실측 월 · 자동 월이 있고 1분이 지났으면 다시 받아 새로 만듦(받은 달은 유지) */
function mkRetryDue(){const t=Date.now();return !!MK.d&&!MK.busy&&((!!MK.supSkip&&MK.supSkip.length>0&&t-(MK.supAt||0)>15*60e3)||(!!MK.pubSHold&&MK.pubSHold.some(h=>h.fail)&&t-(MK.pubSAt||0)>60e3)||(!!MK.pubSStale&&t-(MK.pubSAt||0)>60e3)||(!!MK.supLF&&t-MK.supLF>60e3));}
function mkOpen(){if(mkRetryDue()){MK.d=null;MK.lfR=null;}mkCfgCheck();mkLoad();if(MK.d){mkInitF();mkRender();}if(!MSUP.idx&&!MSUP.busy)msupLoad(false).then(()=>{const s=document.querySelector('.mksupbn span');if(s&&MSUP.idx){const ds=msupDays();if(ds.length)s.textContent+=i18nMsgL(` · 자료 ${ds[0]} ~ ${ds[ds.length-1]} (${ds.length}일)`);}}).catch(()=>{});}
function mkRender(){
  const el=$('mkBody');if(!el||$('pMkt').hidden)return;
  if(MK.busy){el.innerHTML='<div class="card"><p class="msg">시장 자료를 여는 중입니다… (약 10만 행)</p></div>';return;}
  if(MK.err){el.innerHTML=`<div class="card"><p class="neg">${esc(MK.err)}</p></div>`;return;}
  if(!MK.d)return;const D=MK.d,F=MK.f;mkCtl();
  const inR=y=>y>=F.from&&y<=F.to;
  const T=mkAcc(),C=mkAcc(),byYm={},byYmC={},reg={},regC={},cty={},ctyC={},ap={},apC={},rt={},rtC={},al={},alC={},grpY={},rtAl={},rtAA={};
  const months=F.to-F.from+1;const cset=new Set();for(let y=F.from;y<=F.to;y++)cset.add(mkCmpOf(y,F));
  const W19=new Array(12).fill(0),r19ok=F.from>=84;if(r19ok)for(let y=F.from;y<=F.to;y++)W19[y%12]++;
  const T19={p:0,s:0},reg19={},cty19={},rt19={},al19={},addW=(o,k,i,w)=>{const z=o[k]||(o[k]={p:0,s:0});const p=D.p[i],s=D.s[i];if(p>0)z.p+=p*w;if(s>0)z.s+=s*w;};
  for(let i=0;i<D.n;i++){
    const y=D.ym[i];const cur=inR(y),cmp=cset.has(y);
    // 연도별 항공사 그룹 점유(기간 무관, 같은 달 범위)
    if(mkPass(i,F,'al')){const g=D.aInf[D.a[i]].g,yr=2013+Math.floor(y/12),mm=y%12,fm=months>=12?0:F.from%12,tm=months>=12?D.mx%12:F.to%12;const inM=fm<=tm?mm>=fm&&mm<=tm:mm>=fm||mm<=tm;if(inM){const z=grpY[yr]||(grpY[yr]={F:0,L:0,X:0});const pp=D.p[i];if(pp>0)z[g]+=pp;}}
    const w19=r19ok&&y>=72&&y<84?W19[y-72]:0;
    if(!cur&&!cmp&&!w19)continue;
    if(!mkPass(i,F))continue;
    if(w19){const di0=D.dInf[D.d[i]];const p=D.p[i],sv=D.s[i];if(p>0)T19.p+=p*w19;if(sv>0)T19.s+=sv*w19;addW(reg19,di0.reg,i,w19);addW(cty19,di0.cty,i,w19);addW(rt19,mkRk(i),i,w19);addW(al19,D.aInf[D.a[i]].c,i,w19);if(!cur&&!cmp)continue;}
    const di=D.dInf[D.d[i]],ai=D.aInf[D.a[i]],rk=mkRk(i);
    if(cur){mkAdd(T,i);mkAdd(byYm[y]||(byYm[y]=mkAcc()),i);mkAdd(reg[di.reg]||(reg[di.reg]=mkAcc()),i);mkAdd(cty[di.cty]||(cty[di.cty]=mkAcc()),i);mkAdd(ap[di.c]||(ap[di.c]=mkAcc()),i);mkAdd(rt[rk]||(rt[rk]=mkAcc()),i);mkAdd(al[ai.c]||(al[ai.c]=mkAcc()),i);
      const ra=rtAl[rk]||(rtAl[rk]={});const pp=D.p[i];if(pp>0)ra[ai.c]=(ra[ai.c]||0)+pp;const za=rtAA[rk]||(rtAA[rk]={});mkAdd(za[ai.c]||(za[ai.c]=mkAcc()),i);}
    if(cmp){mkAdd(C,i);mkAdd(byYmC[y]||(byYmC[y]=mkAcc()),i);mkAdd(regC[di.reg]||(regC[di.reg]=mkAcc()),i);mkAdd(ctyC[di.cty]||(ctyC[di.cty]=mkAcc()),i);mkAdd(apC[di.c]||(apC[di.c]=mkAcc()),i);mkAdd(rtC[rk]||(rtC[rk]=mkAcc()),i);mkAdd(alC[ai.c]||(alC[ai.c]=mkAcc()),i);}
  }
  const cmpN=(MKCMPN[F.cmp]||MKCMPN.yoy)[0];
  const nRt=Object.keys(rt).filter(k=>rt[k].f>0).length,nRtC=Object.keys(rtC).filter(k=>rtC[k].f>0).length;
  const kp=(lb,v,c,fmt,pp,note)=>`<div class="kpi"><span>${lb}</span><b>${fmt(v)}</b><small>${pp?mkDTxt(isFinite(v)&&isFinite(c)?(v-c)*100:'',1):mkDTxt(mkDelta(v,c))} <i>${note||cmpN}</i></small></div>`;
  let h=msupBanner()+`<div class="kpis mkk">${kp('운항(편)',T.f,C.f,mkFmt)}${kp('공급석',T.s,C.s,mkFmt)}${kp('탑승객',mkPx(T),mkPx(C),mkFmt)}${kp('탑승률',mkLf(T),mkLf(C),v=>isFinite(v)?(v*100).toFixed(1)+'%':'–',1)}${kp('편당 탑승객',mkPx(T)/T.f,mkPx(C)/C.f,v=>isFinite(v)?Math.round(v):'–')}${kp('운항 노선',nRt,nRtC,mkFmt)}</div>`;
  const fl=[F.org&&('한국 공항 '+F.org),F.reg,F.cty&&(MKC[F.cty]?MKC[F.cty][0]:F.cty),F.ap&&(F.ap+' '+((D.dInf[D.D.indexOf(F.ap)]||{}).nm||'')),F.grp&&MKGN[F.grp],F.al&&(F.al+' '+((MKAL[F.al]||[''])[0]))].filter(Boolean);
  h+=`<p class="msg mknote">${fl.length?'<b>'+esc(fl.join(' · '))+'</b> · ':''}${mkYm(F.from)} ~ ${mkYm(F.to)} (${months}개월) · 비교: ${cmpN}${MK.route?` · <b>노선 ${esc(MK.route)}</b> <button class="btn sm" id="mkRtX">노선 선택 해제</button>`:''} · 공항 기준 <b>출발+도착 합계</b>(국내선은 한쪽 공항만 집계) · 탑승률은 공급석이 있는 편만으로 계산</p>`;
  if(D.supFrom!=null&&F.to>=D.supFrom){const nk=[];for(let y=Math.max(F.from,D.supFrom);y<=F.to;y++)if(D.supDays[y]!=null&&!D.supPax.has(y))nk.push(mkYm(y));
    h+=`<p class="mkest mksm"><b>실측 포함</b> ${mkYm(Math.max(F.from,D.supFrom))} 이후 운항 · 공급석은 <b>실제 운항 편 · 기종(기번)</b>${tL('으로 계산한 값입니다(공급 동향 월별 묶음',' (monthly summary of capacity trends')}${Object.keys(D.supDays).filter(y=>+y>=F.from&&+y<=F.to).map(y=>{const d=D.supDays[y],dm=new Date(2013+Math.floor(y/12),y%12+1,0).getDate();return d<dm?tL(` · ${mkYm(+y)} ${d}일 자료를 한 달로 환산`,` · ${mkYm(+y)}: ${d} days scaled to a month`):'';}).join('')}). ${nk.length?`<span class="neg">탑승객 미입력 달: ${nk.join(', ')}</span> — 「공개 자료 → 공개 자료 가져오기」로 해당 월 항공포털 실적(항공포털 「한 번에 받기」 등)을 입력하면 노선 · 항공사별 <b>탑승률이 자동으로</b> 계산됩니다.`:tL('탑승객은 가져온 공개 실적, 탑승률 = 탑승객 ÷ 실측 공급석.','Passengers come from imported public data; load factor = passengers ÷ observed seats.')}</p>`;}
  if(D.estFrom!=null&&F.to>=D.estFrom)h+=`<p class="mkest"><b>추정 포함</b> ${mkYm(Math.max(F.from,D.estFrom))} 이후 운항 · 탑승객은 항공포털 실적(공식 통계)이고, <b>공급석은 편당 좌석 × 운항으로 낸 추정(대략치)</b>입니다 — 공급석 · 탑승률은 참고용(이 기간 공급석 중 추정 ${T.s?Math.round((T.es||0)/T.s*100):0}%).${(()=>{const g=[];for(let y=Math.max(F.from,D.estFrom);y<=F.to;y++)if(!D.estHas.has(y)&&!(D.supDays&&D.supDays[y]))g.push(mkYm(y));return g.length?` <span class="neg">자료 없는 달 ${g.length}개(${g.length>3?g[0]+' ~ '+g[g.length-1]:g.join(', ')}) — 합계에서 빠짐</span>`:'';})()} <button class="btn sm" id="mkEstCfg">공급석 추정표</button></p>`;
  // 월별 추이 + 탑승률
  h+=`<div id="mkLfW"></div><div class="card mkwide" id="mkRd" ${MK.route?'':'hidden'}></div>`;
  h+=`<div class="mkgrid"><div class="card mkwide"><h3>월별 추이 <small>탑승객 · 공급석 · ${cmpN} 탑승객(점선)</small></h3><div class="cv" id="mkTr"></div><div class="cv" id="mkLfc"></div><div class="lgd"><span><i class="sw"></i>탑승객</span><span><i class="sw" style="background:#b8c4d3"></i>공급석</span><span><i class="sw dash"></i>${cmpN} 탑승객</span><span><i class="sw" style="background:#0f2744"></i>탑승률</span></div></div>`;
  // 연도별
  h+=`<div class="card"><h3>연도별 탑승객 <small>해마다 ${months>=12?(D.mx%12===11?'1~12월':'1~'+(D.mx%12+1)+'월(최신 연도 자료가 있는 달)'):pad(F.from%12+1)+'~'+pad(F.to%12+1)+'월'} 기준 · 국적 FSC · LCC · 외항사</small></h3><div class="cv" id="mkYr"></div><div class="lgd">${['F','L','X'].map(g=>`<span><i class="sw" style="background:${MKGC[g]}"></i>${MKGN[g]}</span>`).join('')}</div></div>`;
  // 지역
  const regs=MKREG.filter(r=>reg[r]&&reg[r].f>0).sort((a,b)=>reg[b].p-reg[a].p);
  h+=`<div class="card"><h3>지역별 <small>탑승객 · 점유 · 탑승률 · 증감 — 누르면 해당 지역만 표시</small></h3><div class="mkhb">${regs.map(r=>{const x=reg[r],c=regC[r]||mkAcc();return `<button class="mkhr${F.reg===r?' on':''}" data-mkreg="${esc(r)}"><span class="l">${esc(r)}</span><span class="t"><i style="width:${(x.p/(reg[regs[0]].p||1)*100).toFixed(1)}%"></i></span><span class="v">${mkM(x.p)}</span><span class="v2">${(x.p/(T.p||1)*100).toFixed(1)}%</span><span class="v2">${isFinite(mkLf(x))?(mkLf(x)*100).toFixed(1)+'%':'–'}</span>${mkDTxt(mkDelta(x.p,c.p))}</button>`;}).join('')||'<p class="msg">자료 없음</p>'}</div><div class="mkhh"><span></span><span></span><span>탑승객</span><span>점유</span><span>탑승률</span><span>증감</span></div></div>`;
  // 순위: 국가 / 도착 공항 / 항공사
  const dimN={cty:'국가',ap:'공항',al:'항공사'},src=MK.dim==='cty'?[cty,ctyC]:MK.dim==='ap'?[ap,apC]:[al,alC];
  const rk=Object.keys(src[0]).filter(k=>src[0][k].p>0).sort((a,b)=>src[0][b].p-src[0][a].p).slice(0,15);
  const lab=k=>MK.dim==='cty'?(MKC[k]?MKC[k][0]:k||'미상'):MK.dim==='ap'?`<b class="mono">${k}</b> ${esc(D.dInf[D.D.indexOf(k)]?D.dInf[D.D.indexOf(k)].nm:'')}`:`<b class="mono">${k}</b> ${alNmH(k)}`;
  h+=`<div class="card"><h3>상위 15 <div class="seg" id="mkDim">${Object.keys(dimN).map(k=>`<button data-v="${k}" aria-pressed="${MK.dim===k}">${dimN[k]}</button>`).join('')}</div></h3><div class="mkhb">${rk.map(k=>{const x=src[0][k],c=src[1][k]||mkAcc();const g=MK.dim==='al'?(D.aInf[D.A.indexOf(k)]||{}).g:null;return `<button class="mkhr" ${MK.dim==='cty'?`data-mkcty="${esc(k)}"`:MK.dim==='al'?`data-mkal="${esc(k)}"`:`data-mkq="${esc(k)}"`}><span class="l">${lab(k)}</span><span class="t"><i style="width:${(x.p/(src[0][rk[0]].p||1)*100).toFixed(1)}%;${g?'background:'+MKGC[g]:''}"></i></span><span class="v">${mkM(x.p)}</span><span class="v2">${(x.p/(T.p||1)*100).toFixed(1)}%</span><span class="v2">${isFinite(mkLf(x))?(mkLf(x)*100).toFixed(1)+'%':'–'}</span>${mkDTxt(mkDelta(x.p,c.p))}</button>`;}).join('')||'<p class="msg">자료 없음</p>'}</div><div class="mkhh"><span></span><span></span><span>탑승객</span><span>점유</span><span>탑승률</span><span>증감</span></div></div>`;
  // 변화가 큰 노선(탑승객 증감 인원 기준)
  {const ch=Object.keys(rt).map(k=>{const x=rt[k],c=rtC[k]||mkAcc();return {k,d:x.p-c.p,x:x.p,c:c.p};}).filter(r=>r.x>0||r.c>0),up=ch.filter(r=>r.d>0).sort((a,b)=>b.d-a.d).slice(0,8),dn=ch.filter(r=>r.d<0).sort((a,b)=>a.d-b.d).slice(0,7),mx=Math.max(1,...up.map(r=>r.d),...dn.map(r=>-r.d));
   const ln=r=>{const b=r.k.split('-')[1],dd=mkDI(b);return `<button class="mkcr" data-mkrt2="${esc(r.k)}"><span class="l"><b class="mono">${esc(r.k)}</b> ${esc(dd.nm)}</span><span class="t"><i class="${r.d<0?'dn':''}" style="width:${(Math.abs(r.d)/mx*100).toFixed(1)}%"></i></span><span class="v">${r.d>0?'+':''}${mkM(r.d)}</span>${mkDTxt(r.c>0?(r.x/r.c-1)*100:'')}</button>`;};
   h+=`<div class="card"><h3>변화가 큰 노선 <small>${cmpN} 대비 탑승객 증감(명) · 누르면 해당 노선만 표시</small></h3><h4 class="mkh4">늘어난 노선</h4><div class="mkhb">${up.map(ln).join('')||'<p class="msg">없음</p>'}</div><h4 class="mkh4">줄어든 노선</h4><div class="mkhb">${dn.map(ln).join('')||'<p class="msg">없음</p>'}</div></div>`;}
  // 신규 취항 · 운항 중단(항공사 × 노선): 선택 기간 vs 바로 앞 12개월
  {const cur={},pre={},p0=F.from-12;for(let i=0;i<D.n;i++){const y=D.ym[i];if(y<p0||y>F.to||!mkPass(i,F,'route'))continue;const k=D.A[D.a[i]]+'|'+mkRk(i),pp=Math.max(0,D.p[i]),ff=D.f[i];const z=(y>=F.from?cur:pre);const v=z[k]||(z[k]={p:0,f:0,y0:y});v.p+=pp;v.f+=ff;if(y<v.y0)v.y0=y;}
   const nw=Object.keys(cur).filter(k=>!pre[k]&&cur[k].f>0).sort((a,b)=>cur[b].p-cur[a].p),ex=Object.keys(pre).filter(k=>!cur[k]&&pre[k].f>0).sort((a,b)=>pre[b].p-pre[a].p);
   const mxN=Math.max(1,...nw.slice(0,8).map(k=>cur[k].p)),mxE=Math.max(1,...ex.slice(0,7).map(k=>pre[k].p));
   const ln=(k,v,lab,mx)=>{const [a,r]=k.split('|'),b=r.split('-')[1],dd=mkDI(b);return `<button class="mkcr" data-mkrt2="${esc(r)}"><span class="l"><b class="mono">${esc(a)}</b> ${esc((MKAL[a]||[a])[0])} · <b class="mono">${esc(r)}</b> ${esc(dd.nm)}</span><span class="t"><i class="${lab?'':'dn'}" style="width:${(v.p/mx*100).toFixed(1)}%"></i></span><span class="v">${mkM(v.p)}</span><span class="mkd">${lab}</span></button>`;};
   h+=`<div class="card" id="mkNew"><h3>신규 취항 · 운항 재개 / 중단 <small>항공사 × 노선 · 선택 기간과 바로 앞 12개월 비교(앞 12개월에 운항이 없던 노선 = 신규 · 재개, 공항 코드가 변경된 곳은 양쪽에 잡힐 수 있음 → 「도시로 묶기」)</small></h3><h4 class="mkh4">신규 취항 · 재개 ${nw.length}개 <small>선택 기간 탑승객 · 첫 운항 달</small></h4><div class="mkhb">${nw.slice(0,8).map(k=>ln(k,cur[k],mkYm(cur[k].y0).slice(2).replace('-','.')+'~',mxN)).join('')||'<p class="msg">없음</p>'}</div><h4 class="mkh4">운항 중단 ${ex.length}개 <small>앞 12개월 탑승객</small></h4><div class="mkhb">${ex.slice(0,7).map(k=>ln(k,pre[k],'',mxE)).join('')||'<p class="msg">없음</p>'}</div></div>`;}
  // 회복률(2019년 같은 달 대비) — 비교를 「2019년 같은 달(코로나 이전)」로 선택했을 때만 표시(빌드 3.17.1)
  if(F.cmp==='19'){const rc=(x,z)=>z&&z.p>0?x/z.p*100:NaN,rcS=(x,z)=>z&&z.s>0?x/z.s*100:NaN,bar=v=>`<span class="mkrc"><i style="width:${isFinite(v)?Math.min(100,v/150*100).toFixed(1):0}%" class="${v>=100?'up':v>=80?'mid':'lo'}"></i><u></u></span>`,fv=v=>isFinite(v)?`<b class="${v>=100?'okc':v<80?'ngc':''}">${v.toFixed(0)}%</b>`:'–';
   let body;if(!r19ok)body=`<p class="msg">선택 기간에 2019년 이전 달이 들어 있어 계산하지 않습니다. 시작 달을 2020년 1월 이후로 선택하세요.</p>`;
   else{const rr=MKREG.filter(r=>reg[r]&&reg19[r]&&reg19[r].p>0).sort((a,b)=>reg19[b].p-reg19[a].p);
     const cs=Object.keys(cty19).filter(c=>c&&cty19[c].p>=1000*months).map(c=>({c,x:(cty[c]||mkAcc()).p,z:cty19[c]})),lag=cs.slice().sort((a,b)=>(b.z.p-b.x)-(a.z.p-a.x)).filter(o=>o.z.p>o.x).slice(0,6),gain=cs.slice().sort((a,b)=>(b.x-b.z.p)-(a.x-a.z.p)).filter(o=>o.x>o.z.p).slice(0,6),cN=c=>MKC[c]?MKC[c][0]:c;
     const li=o=>`<button class="mkcr" data-mkcty="${esc(o.c)}"><span class="l">${esc(cN(o.c))}</span>${bar(rc(o.x,o.z))}<span class="v">${fv(rc(o.x,o.z))}</span><span class="mkd">${o.x>=o.z.p?'+':'−'}${mkM(Math.abs(o.x-o.z.p))}</span></button>`;
     body=`<div class="kpis mkk"><div class="kpi"><span>탑승객 회복률</span><b>${fv(rc(T.p,T19))}</b><small>2019년 ${mkM(T19.p)} → ${mkM(T.p)}</small></div><div class="kpi"><span>공급석 회복률</span><b>${fv(rcS(T.s,T19))}</b><small>2019년 ${mkM(T19.s)} → ${mkM(T.s)}</small></div></div>
     <div class="mkhb">${rr.map(r=>`<button class="mkhr mkrcr" data-mkreg="${esc(r)}"><span class="l">${esc(r)}</span>${bar(rc(reg[r].p,reg19[r]))}<span class="v">${fv(rc(reg[r].p,reg19[r]))}</span><span class="v2">공급 ${fv(rcS(reg[r].s,reg19[r]))}</span></button>`).join('')}</div><div class="mkhh mkrch"><span></span><span>막대 끝 눈금 = 2019년(100%)</span><span>탑승객</span><span>공급석</span></div>
     <div class="mkrc2"><div><h4 class="mkh4">회복률 100% 미만 국가 <small>2019년보다 줄어든 탑승객</small></h4><div class="mkhb">${lag.map(li).join('')||'<p class="msg">없음</p>'}</div></div><div><h4 class="mkh4">2019년 수준 초과 국가 <small>늘어난 탑승객</small></h4><div class="mkhb">${gain.map(li).join('')||'<p class="msg">없음</p>'}</div></div></div>`;}
   h+=`<div class="card mkwide" id="mkRec"><h3>회복률 — 2019년 같은 달 대비 <small>선택 기간 탑승객 · 공급석 ÷ 2019년 같은 달 합계 · 100% = 코로나 이전 수준 · 누르면 그 지역 · 국가만 표시</small></h3>${body}</div>`;}
  // 공급 과잉 주의(공급 증가 > 여객 증가, 탑승률 하락)
  {const L=Object.keys(rt).map(k=>{const x=rt[k],c=rtC[k]||mkAcc();return {k,x,c,ds:c.s>0&&x.s>0?(x.s/c.s-1)*100:NaN,dp:c.p>0&&isFinite(mkPx(x))&&isFinite(mkPx(c))?(x.p/c.p-1)*100:NaN,dl:isFinite(mkLf(x))&&isFinite(mkLf(c))?(mkLf(x)-mkLf(c))*100:NaN};}).filter(o=>o.x.p>=1500*months&&o.c.p>=1500*months&&isFinite(o.ds)&&isFinite(o.dp)&&o.ds-o.dp>=10&&o.dl<=-3).sort((a,b)=>a.dl-b.dl).slice(0,10);
   h+=`<div class="card mkwide" id="mkOver"><h3>공급 과잉 주의 노선 <small>${cmpN} 대비 공급석 증가율이 탑승객 증가율보다 10%p 넘게 높고 탑승률이 3%p 넘게 떨어진 노선 · 운임 하락 위험 · 누르면 해당 노선만 표시${D.estFrom!=null&&F.to>=D.estFrom?' · 공급석 추정 구간은 참고':''}</small></h3>${L.length?`<div class="tscroll"><table class="mkovt"><tr><th>노선</th><th>도착 도시</th><th>공급석 증감</th><th>탑승객 증감</th><th>차이</th><th>탑승률</th><th>탑승률 변화</th><th>항공사 수</th></tr>${L.map(o=>{const b=o.k.split('-')[1],dd=mkDI(b),na=Object.keys(rtAl[o.k]||{}).length;return `<tr data-mkrt="${esc(o.k)}"><td class="c mono">${esc(o.k)}</td><td class="l">${esc(dd.nm)}</td><td>${mkDTxt(o.ds)}</td><td>${mkDTxt(o.dp)}</td><td class="ngc">+${(o.ds-o.dp).toFixed(1)}%p</td><td>${(mkLf(o.x)*100).toFixed(1)}%</td><td>${mkDTxt(o.dl,1)}</td><td>${na}</td></tr>`;}).join('')}</table></div>`:'<p class="msg">조건에 맞는 노선이 없습니다(선택 기간 · 범위 기준).</p>'}</div>`;}
  // 편당 공급석(기재 크기) 변화 — 항공사별
  {const A=Object.keys(al).filter(a=>al[a].f>0&&al[a].s>0&&alC[a]&&alC[a].f>0&&alC[a].s>0).sort((a,b)=>al[b].p-al[a].p).slice(0,12).map(a=>{const x=al[a],c=alC[a],g=x.s/x.f,gc=c.s/c.f;return {a,g,gc,d:(g/gc-1)*100,gi:(D.aInf[D.A.indexOf(a)]||{g:'X'}).g};});
   const mx=Math.max(1,...A.map(o=>Math.max(o.g,o.gc)));
   h+=`<div class="card" id="mkGauge"><h3>편당 공급석(기재 크기) <small>탑승객 상위 12개 항공사 · 선택 기간 vs ${cmpN} · 커지면 대형기 투입${D.estFrom!=null&&F.to>=D.estFrom?' · 공급석 추정 구간(2024-09 이후)은 기재 변경이 반영되지 않아 실제 변화보다 작게 표시됨':''}</small></h3><div class="mkhb">${A.map(o=>`<button class="mkhr mkgr" data-mkal="${esc(o.a)}"><span class="l"><span class="mono">${esc(o.a)}</span> ${alNmH(o.a)}</span><span class="t"><i style="width:${(o.g/mx*100).toFixed(1)}%;background:${MKGC[o.gi]}"></i><u style="left:${(o.gc/mx*100).toFixed(1)}%"></u></span><span class="v">${Math.round(o.g)}석</span>${mkDTxt(o.d)}</button>`).join('')||'<p class="msg">비교할 자료가 없습니다.</p>'}</div><div class="mkhh"><span></span><span>막대 = 지금 · 눈금 = ${cmpN}</span><span>편당</span><span>증감</span></div></div>`;}
  // 계절성(지역 × 월 탑승률 / 수요 지수)
  h+=`<div class="card mkwide"><h3>계절성 — 지역별 월 ${MK.hmv==='idx'?'수요 지수':'탑승률'} <div class="seg" id="mkHmv"><button data-v="lf" aria-pressed="${MK.hmv!=='idx'}">탑승률</button><button data-v="idx" aria-pressed="${MK.hmv==='idx'}">수요 지수</button></div> <small>${mkYm(F.from)} ~ ${mkYm(F.to)} · ${MK.hmv==='idx'?'월평균 탑승객 = 100, 100보다 크면 성수기(12개월 이상 선택하면 정확)':'진할수록 높음'} · 칸 위에 마우스를 올리면 탑승객</small></h3><div id="mkHm" class="mkhm"></div></div>`;
  h+=typeof demCard==='function'?demCard(F):'';
  // 노선 표
  h+=`<div class="card mkwide"><h3>노선별 실적 <small>노선을 누르면 해당 노선만 표시되고, 아래에 항공사별 상세가 표시됩니다 · 행 끝 「검토서」로 노선 검토서 작성</small><span class="mkfill"></span><button class="btn sm pri" id="mkRrPick">노선 검토서 작성</button><label class="fld mkq"><input type="text" id="mkQ" placeholder="공항 · 도시 · 국가" value="${esc(MK.q)}"></label><button class="btn sm" id="mkCsv">CSV 복사</button></h3><div class="tscroll mkrt"><table id="mkRtT"></table></div><div class="fields"><button class="btn sm" id="mkMore">더 보기</button><span class="msg" id="mkRtN"></span></div></div>`;
  h+=`</div>`;
  el.innerHTML=h;
  // 노선 표 자료
  MK.rows=Object.keys(rt).filter(k=>rt[k].f>0).map(k=>{const x=rt[k],c=rtC[k]||mkAcc(),[a,b]=k.split('-'),dd=mkDI(b),ra=rtAl[k]||{},ak=Object.keys(ra).sort((u,v)=>ra[v]-ra[u]);
    return {k,a,b,nm:dd.nm,cty:dd.ctyN,reg:dd.reg,f:x.f,s:x.s,p:mkPx(x),lf:mkLf(x),dp:isFinite(mkPx(x))&&isFinite(mkPx(c))?mkDelta(x.p,c.p):NaN,dlf:isFinite(mkLf(x))&&isFinite(mkLf(c))?(mkLf(x)-mkLf(c))*100:NaN,nal:ak.length,top:ak[0]||'',topS:ak[0]&&x.p>0?ra[ak[0]]/x.p:NaN,hhi:x.p>0?ak.reduce((t,a)=>t+Math.pow(ra[a]/x.p*100,2),0):NaN,rc:r19ok&&rt19[k]&&rt19[k].p>0?x.p/rt19[k].p*100:NaN};});
  {const key=JSON.stringify(F)+'|'+(MK.city?1:0)+'|'+(MK.dv||0)+'|'+(alMrgOn()?1:0);if(!MK.lfR||MK.lfK!==key){MK.lfR=mkLfBuild(F,inR,cset);MK.lfK=key;}   // 3.30.4(S6-07): 찾기 카드는 노선 선택과 무관하게 조건 전체 노선 — 조건 · 자료(좌석 설정 변경 등)가 바뀌면 다시 만듦
    const W=$('mkLfW');if(W){W.innerHTML=lfCard('mk',MK.lfR,MK.lq||'',MK.route,`${mkYm(F.from)} ~ ${mkYm(F.to)} (${months}개월) · 월별 실적`,'');
      lfWire('mk',MK.lfR,v=>{MK.lq=v;},MK.route,k=>{MK.route=k;mkRender();setTimeout(()=>{const d=$('mkLf');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);});}}
  mkRtTable();mkCharts(byYm,byYmC,grpY,reg,regs);mkWire();try{demWire();}catch(e){console.error(e);}
  if(MK.route)mkRouteDetail();}
function mkRtTable(){const t=$('mkRtT');if(!t)return;const q=MK.q.trim().toUpperCase();
  let R=MK.rows.filter(r=>!q||(r.k+' '+r.nm+' '+r.cty+' '+r.reg).toUpperCase().indexOf(q)>=0);
  const S=MK.sort,dr=MK.dir;R.sort((x,y)=>{const u=x[S],v=y[S];if(typeof u==='string')return dr*u.localeCompare(v);return dr*((isFinite(u)?u:-1e18)-(isFinite(v)?v:-1e18));});
  const H=[['k','노선'],['nm','도착 도시'],['cty','국가'],['reg','지역'],['lf','탑승률'],['dlf','탑승률 증감'],['p','탑승객'],['dp','탑승객 증감'],['f','운항'],['s','공급석'],['nal','항공사'],['hhi','집중도'],['top','1위 항공사']];
  t.innerHTML='<tr>'+H.map(([k,n])=>`<th><button class="sortb" data-mks="${k}">${n}${MK.sort===k?(MK.dir<0?' ▼':' ▲'):''}</button></th>`).join('')+'<th>검토서</th></tr>'+R.slice(0,MK.lim).map(r=>`<tr class="${MK.route===r.k?'on':''}" data-mkrt="${esc(r.k)}"><td class="mono">${esc(r.k)}</td><td class="l">${esc(r.nm)}</td><td class="c">${esc(r.cty)}</td><td class="c">${esc(r.reg)}</td><td class="lfv ${lfCls(r.lf*100)}"><b>${isFinite(r.lf)?(r.lf*100).toFixed(1)+'%':'–'}</b></td><td>${mkDTxt(r.dlf,1)}</td><td>${mkFmt(r.p)}</td><td>${mkDTxt(r.dp)}</td><td>${mkFmt(r.f)}</td><td>${mkFmt(r.s)}</td><td>${r.nal}</td><td>${mkHhi(r.hhi)}</td><td class="l"><span class="mono">${esc(r.top)}</span> ${alNmH(r.top)} ${isFinite(r.topS)?'<small>'+(r.topS*100).toFixed(0)+'%</small>':''}</td><td class="c"><button class="btn sm" data-rrk="${esc(r.k)}" title="이 노선의 검토서 작성">검토서</button></td></tr>`).join('');
  $('mkRtN').textContent=`${Math.min(MK.lim,R.length).toLocaleString()} / ${R.length.toLocaleString()}${tL('개 노선',' routes')}`;$('mkMore').hidden=R.length<=MK.lim;MK.view=R;}
// 시장 집중도(HHI, 탑승객 점유 기준): 2,500 넘으면 높음, 5,000 넘으면 독과점
const mkHhi=v=>!isFinite(v)?'–':`<span class="mkhhi ${v>=5000?'h3':v>=2500?'h2':'h1'}" title="${v>=5000?'독과점':v>=2500?'집중 높음':v>=1500?'보통':'경쟁'}">${Math.round(v).toLocaleString()}</span>`;
// ── 차트(SVG) ──
function mkSvgLine(el,xs,series,o){o=o||{};const W=Math.max(320,el.clientWidth||900),Hh=o.h||220,L=o.l||64,R=14,Tp=10,B=o.b==null?24:o.b,iw=W-L-R,ih=Hh-Tp-B;
  let mx=o.max!=null?o.max:0,mn=o.min!=null?o.min:0;if(o.max==null)series.forEach(s=>s.v.forEach(v=>{if(isFinite(v)&&v>mx)mx=v;}));if(!(mx>mn))mx=mn+1;mx=o.max!=null?mx:mx*1.06;
  const X=i=>L+(xs.length<=1?iw/2:i*iw/(xs.length-1)),Y=v=>Tp+ih-(v-mn)/(mx-mn)*ih;
  let s=`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img">`;
  if(o.est!=null&&o.est<xs.length){const ex=o.est<=0?L:X(o.est)-(xs.length>1?iw/(xs.length-1)/2:0);s+=`<rect class="estbg" x="${ex}" y="${Tp}" width="${W-R-ex}" height="${ih}"/><text class="estl" x="${ex+6}" y="${Tp+14}">추정 →</text>`;}
  for(let g=0;g<=4;g++){const v=mn+(mx-mn)*g/4;s+=`<line class="gr${g===0?' ax':''}" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="yl" x="${L-6}" y="${Y(v)+4}">${o.fy?o.fy(v):mkM(v)}</text>`;}
  const lw=Math.max(...xs.map(x=>String(x).length),1)*6.4+10,step=Math.max(1,Math.ceil(xs.length/12),Math.ceil(xs.length*lw/Math.max(1,iw))),lastOk=xs.length>1&&(xs.length-1)%step&&(X(xs.length-1)-X(Math.floor((xs.length-1)/step)*step))>=lw;if(B)xs.forEach((x,i)=>{if(i%step===0||i===xs.length-1&&lastOk)s+=`<text class="xl" x="${X(i)}" y="${Hh-6}">${x}</text>`;});
  series.forEach(se=>{let d='',pen=false;se.v.forEach((v,i)=>{if(!isFinite(v)){pen=false;return;}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true;});s+=`<path d="${d}" fill="none" stroke="${se.c}" stroke-width="${se.w||2}" ${se.dash?'stroke-dasharray="5 4"':''} stroke-linejoin="round"/>`;
    if(xs.length<=36&&!se.dash)se.v.forEach((v,i)=>{if(isFinite(v))s+=`<circle cx="${X(i)}" cy="${Y(v)}" r="2.6" fill="${se.c}" stroke="#fff" stroke-width="1"/>`;});});
  const bw=iw/Math.max(1,xs.length);xs.forEach((x,i)=>{s+=`<rect class="hit" x="${X(i)-bw/2}" y="${Tp}" width="${bw}" height="${ih}" data-i="${i}"/>`;});
  s+='</svg>';el.innerHTML=s;
  el.querySelectorAll('.hit').forEach(r=>{r.addEventListener('mousemove',e=>{const i=+r.dataset.i;mkTip(e,`<b>${xs[i]}</b>`+'<table>'+(o.tip?o.tip(i):series.map(se=>`<tr><td>${se.n}</td><td>${o.fy?o.fy(se.v[i]):mkFmt(se.v[i])}</td></tr>`).join(''))+'</table>');});r.addEventListener('mouseleave',mkTipX);});}
function mkTip(e,h){let t=$('mkTipB');if(!t){t=document.createElement('div');t.id='mkTipB';t.className='tipbox';document.body.appendChild(t);}t.innerHTML=h;t.hidden=false;const w=t.offsetWidth,hh=t.offsetHeight,x=e.clientX+14+w>innerWidth?e.clientX-w-14:e.clientX+14;t.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';t.style.top=Math.max(6,Math.min(innerHeight-hh-6,e.clientY+12))+'px';}   /* 3.43.1: 화면 밖으로 나가지 않게 */
let MKTCH=0;function mkTipX(){if(Date.now()-MKTCH<900)return;const t=$('mkTipB');if(t)t.hidden=true;}   /* 3.43.1: 누른 직후 브라우저가 보내는 mouseleave로는 닫지 않음(닫기는 스크롤 · 다른 곳 누르기) */
/* 3.43.1: 휴대폰에서 그래프를 누르면 뜨는 풍선(.tipbox)이 화면을 내려도 따라다니고 그래프 근처를 눌러야만 꺼지던 문제 — 화면을 움직이거나(스크롤 · 화면 돌림) 다른 곳을 누르면 닫음. 그래프를 누르면 그 뒤에 오는 mousemove로 다시 뜸 */
function tipTouch(){MKTCH=Date.now();tipAllX();}
function tipAllX(){document.querySelectorAll('.tipbox:not([hidden])').forEach(t=>{t.hidden=true;});}
try{window.addEventListener('scroll',tipAllX,{capture:true,passive:true});window.addEventListener('orientationchange',tipAllX,{passive:true});document.addEventListener('touchstart',tipTouch,{capture:true,passive:true});}catch(e){}
function mkCharts(byYm,byYmC,grpY,reg,regs){const F=MK.f;
  const xs=[],P=[],S=[],PC=[],LF=[],LFC=[];const gapM=y=>MK.d.estFrom!=null&&y>=MK.d.estFrom&&!MK.d.estHas.has(y);for(let y=F.from;y<=F.to;y++){const x=byYm[y]||mkAcc(),c=byYmC[mkCmpOf(y,F)]||null;xs.push(mkYm(y).slice(2).replace('-','.'));P.push(gapM(y)?NaN:x.p);S.push(x.s||NaN);PC.push(c?c.p:NaN);LF.push(mkLf(x)*100);LFC.push(c?mkLf(c)*100:NaN);}
  const cmpN=(MKCMPN[F.cmp]||MKCMPN.yoy)[1],est=MK.d.estFrom!=null?MK.d.estFrom-F.from:null;
  mkSvgLine($('mkTr'),xs,[{n:'공급석',v:S,c:'#b8c4d3'},{n:cmpN+' 탑승객',v:PC,c:'#257de0',dash:1,w:1.5},{n:'탑승객',v:P,c:'#257de0',w:2.4}],{h:230,b:0,tip:i=>`<tr><td>탑승객</td><td>${mkFmt(P[i])}</td></tr><tr><td>공급석</td><td>${mkFmt(S[i])}</td></tr><tr><td>탑승률</td><td>${isFinite(LF[i])?LF[i].toFixed(1)+'%':'–'}</td></tr><tr><td>${cmpN} 탑승객</td><td>${mkFmt(PC[i])}</td></tr><tr><td>증감</td><td>${isFinite(PC[i])&&PC[i]>0?((P[i]/PC[i]-1)*100).toFixed(1)+'%':'–'}</td></tr>${est!=null&&i>=est?'<tr><td colspan=2>공급석 · 탑승률 추정</td></tr>':''}`,est});
  const lv=LF.concat(LFC).filter(isFinite),lmn=lv.length?Math.max(0,Math.floor(Math.min(...lv)/10)*10):0,lmx=lv.length?Math.min(100,Math.ceil(Math.max(...lv)/10)*10):100;
  mkSvgLine($('mkLfc'),xs,[{n:cmpN+' 탑승률',v:LFC,c:'#0f2744',dash:1,w:1.3},{n:'탑승률',v:LF,c:'#0f2744',w:2}],{h:120,min:lmn,max:lmx===lmn?lmn+10:lmx,fy:v=>isFinite(v)?v.toFixed(0)+'%':'–',est});
  // 연도별 쌓은 막대
  const el=$('mkYr'),yrs=Object.keys(grpY).map(Number).sort((a,b)=>a-b);if(el&&yrs.length){const W=Math.max(320,el.clientWidth||600),Hh=240,L=56,R=10,Tp=10,B=24,iw=W-L-R,ih=Hh-Tp-B;let mx=0;yrs.forEach(y=>{const z=grpY[y];mx=Math.max(mx,z.F+z.L+z.X);});mx*=1.08;const bw=iw/yrs.length;
    let s=`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}">`;for(let g=0;g<=4;g++){const v=mx*g/4,yy=Tp+ih-v/mx*ih;s+=`<line class="gr${g===0?' ax':''}" x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}"/><text class="yl" x="${L-6}" y="${yy+4}">${mkM(v)}</text>`;}
    yrs.forEach((y,i)=>{const z=grpY[y],x=L+i*bw+bw*.16,w=bw*.68;let base=Tp+ih;['F','L','X'].forEach(g=>{const hh=z[g]/mx*ih;if(hh>0){s+=`<rect x="${x}" y="${base-hh}" width="${w}" height="${Math.max(0,hh-1.5)}" rx="2" fill="${MKGC[g]}"/>`;}base-=hh;});s+=`<text class="xl" x="${x+w/2}" y="${Hh-6}">${String(y).slice(2)}</text><rect class="hit" x="${L+i*bw}" y="${Tp}" width="${bw}" height="${ih}" data-y="${y}"/>`;});
    s+='</svg>';el.innerHTML=s;el.querySelectorAll('.hit').forEach(r=>{r.addEventListener('mousemove',e=>{const y=+r.dataset.y,z=grpY[y],t=z.F+z.L+z.X,z19=grpY[2019];mkTip(e,`<b>${y}년</b><table>${['F','L','X'].map(g=>`<tr><td>${MKGN[g]}</td><td>${mkFmt(z[g])} (${t?(z[g]/t*100).toFixed(1):0}%)</td></tr>`).join('')}<tr><td>합계</td><td>${mkFmt(t)}</td></tr>${z19&&y!==2019?`<tr><td>2019년 대비</td><td>${((t/(z19.F+z19.L+z19.X)-1)*100).toFixed(1)}%</td></tr>`:''}</table>`);});r.addEventListener('mouseleave',mkTipX);});}
  // 계절성 히트맵
  const hm=$('mkHm');if(hm){const D=MK.d,cell={},inR=y=>y>=F.from&&y<=F.to;for(let i=0;i<D.n;i++){const y=D.ym[i];if(!inR(y)||!mkPass(i,F,'reg'))continue;const r=D.dInf[D.d[i]].reg,m=y%12,k=r+'|'+m;mkAdd(cell[k]||(cell[k]=mkAcc()),i);}
    const rr=MKREG.filter(r=>[...Array(12).keys()].some(m=>cell[r+'|'+m]&&cell[r+'|'+m].s>0));
    const idx=MK.hmv==='idx',cnt={};for(let y=F.from;y<=F.to;y++)cnt[y%12]=(cnt[y%12]||0)+1;
    const avgP=r=>{let t=0,n=0;for(let m=0;m<12;m++){const x=cell[r+'|'+m];if(x&&cnt[m]){t+=x.p/cnt[m];n++;}}return n?t/n:NaN;};
    const val=(r,m)=>{const x=cell[r+'|'+m];if(!x)return NaN;if(!idx)return mkLf(x);const a=avgP(r);return a>0&&cnt[m]?(x.p/cnt[m])/a*100:NaN;};
    const col=v=>{if(!isFinite(v))return '#f4f6f9';const t=idx?Math.max(0,Math.min(1,(v-70)/60)):Math.max(0,Math.min(1,(v-.55)/.4));const l=95-t*55;return idx?`hsl(${v>=100?18:212},70%,${95-Math.min(1,Math.abs(v-100)/35)*50}%)`:`hsl(212,70%,${l}%)`;};
    const dark=v=>idx?Math.abs(v-100)>25:v>.8;
    hm.innerHTML=`<table><tr><th>지역</th>${[...Array(12).keys()].map(m=>`<th>${m+1}월</th>`).join('')}</tr>${rr.map(r=>`<tr><td class="l">${esc(r)}</td>${[...Array(12).keys()].map(m=>{const x=cell[r+'|'+m],v=val(r,m);return `<td style="background:${col(v)};color:${isFinite(v)&&dark(v)?'#fff':'#1c2733'}" data-tt="${esc(r)} ${m+1}월 · 탑승객 ${x?mkFmt(x.p):'–'} · 공급석 ${x?mkFmt(x.s):'–'}${x&&isFinite(mkLf(x))?' · 탑승률 '+(mkLf(x)*100).toFixed(1)+'%':''}">${isFinite(v)?(idx?v:v*100).toFixed(0):''}</td>`;}).join('')}</tr>`).join('')}</table>`;
    hm.querySelectorAll('td[data-tt]').forEach(td=>{td.addEventListener('mousemove',e=>mkTip(e,esc(td.dataset.tt)));td.addEventListener('mouseleave',mkTipX);});}}
// 노선 상세: 전체 기간 월별 + 항공사별
function mkRouteDetail(){const el=$('mkRd');if(!el)return;const D=MK.d,F=MK.f,k=MK.route;el.hidden=false;
  const all={},alT={},alC={},inR=y=>y>=F.from&&y<=F.to,cs=new Set();for(let y=F.from;y<=F.to;y++)cs.add(mkCmpOf(y,F));
  const alE={};for(let i=0;i<D.n;i++){if(!mkPass(i,F,'al'))continue;const y=D.ym[i];mkAdd(all[y]||(all[y]=mkAcc()),i);const a=D.A[D.a[i]];if(inR(y)){mkAdd(alT[a]||(alT[a]=mkAcc()),i);if(D.e&&D.e[i]){const z=alE[a]||(alE[a]={});z[D.e[i]]=(z[D.e[i]]||0)+D.pf[i];}}if(cs.has(y))mkAdd(alC[a]||(alC[a]=mkAcc()),i);}
  const eOf=a=>{const z=alE[a];if(!z)return '실적';const k=Object.keys(z).sort((u,v)=>z[v]-z[u])[0];return `<span class="mke e${k}">${MKE_N[k]}</span>`;};
  const [a,b]=k.split('-'),dd=mkDI(b);
  const ys=Object.keys(all).map(Number);const y0=Math.min(...ys),y1=D.mx;const xs=[],P=[],S=[];for(let y=y0;y<=y1;y++){xs.push(mkYm(y).slice(2).replace('-','.'));const x=all[y];P.push(x?x.p:0);S.push(x&&x.s?x.s:NaN);}
  const als=Object.keys(alT).sort((u,v)=>alT[v].p-alT[u].p),tp=als.reduce((s,x)=>s+alT[x].p,0),tsS=als.reduce((s,x)=>s+(alT[x].s||0),0),tpS=als.reduce((s,x)=>s+(alT[x].s>0?alT[x].sp:0),0);
  el.innerHTML=`<h3>노선 상세 — <span class="mono">${esc(k)}</span> ${esc(dd.nm)} <small>${esc(dd.ctyN)} · 전체 기간(${mkYm(y0)} ~ ${mkYm(y1)}) 월별, 항공사는 선택 기간</small><span class="mkfill"></span><button class="btn sm pri" id="mkRrBtn">노선 검토서</button> <button class="btn sm" id="mkRtX2">닫기</button></h3><div class="cv" id="mkRdC"></div>
  <div class="tscroll"><table><tr><th>항공사</th><th>구분</th><th>탑승률</th><th>탑승률 증감</th><th>탑승객</th><th>공급석</th><th>운항</th><th>여객 점유</th><th>공급 점유</th><th title="여객 점유 ÷ 공급 점유. 1보다 크면 공급 대비 잘 팔림">판매 효율</th><th>탑승객 증감</th><th>편당 공급석</th>${D.estFrom!=null&&F.to>=D.estFrom?'<th>공급석 근거</th>':''}</tr>${als.map(x=>{const t=alT[x],c=alC[x]||mkAcc(),ai=D.aInf[D.A.indexOf(x)]||{g:'X'};return `<tr><td class="l"><span class="mono">${esc(x)}</span> ${alNmH(x)}${mkOwn(x)?' <span class="mkown">자사</span>':''}</td><td class="c"><i class="mkdot" style="background:${MKGC[ai.g]}"></i>${MKGN[ai.g]}</td><td class="lfv ${lfCls(mkLf(t)*100)}"><b>${isFinite(mkLf(t))?(mkLf(t)*100).toFixed(1)+'%':'–'}</b></td><td>${isFinite(mkLf(t))&&isFinite(mkLf(c))?mkDTxt((mkLf(t)-mkLf(c))*100,1):'<span class="mkd">–</span>'}</td><td>${mkFmt(t.p)}</td><td>${mkFmt(t.s)}</td><td>${mkFmt(t.f)}</td><td>${tp?(t.p/tp*100).toFixed(1)+'%':'–'}</td><td>${tsS&&t.s?(t.s/tsS*100).toFixed(1)+'%':'–'}</td><td>${tsS&&t.s&&tpS?((t.sp/tpS)/(t.s/tsS)).toFixed(2):'–'}</td><td>${mkDTxt(mkDelta(t.p,c.p))}</td><td>${t.f&&t.s?Math.round(t.s/t.f):'–'}</td>${D.estFrom!=null&&F.to>=D.estFrom?`<td class="c">${eOf(x)} <button class="btn sm" data-mkcfg="${esc(x)}">수정</button></td>`:''}</tr>`;}).join('')}</table></div>`;
  mkSvgLine($('mkRdC'),xs,[{n:'공급석',v:S,c:'#b8c4d3'},{n:'탑승객',v:P,c:'#257de0',w:2}],{h:200,est:D.estFrom!=null?D.estFrom-y0:null});
  el.querySelectorAll('[data-mkcfg]').forEach(b=>b.onclick=()=>mkcOpen(b.dataset.mkcfg));
  $('mkRtX2').onclick=()=>{MK.route=null;mkRender();};}
function mkCtl(){const D=MK.d,F=MK.f;const opt=(v,t,s)=>`<option value="${esc(v)}"${s?' selected':''}>${esc(t)}</option>`;
  const ms=[];for(let y=D.mn;y<=D.mx;y++)ms.push(y);
  $('mkFrom').innerHTML=ms.map(y=>opt(y,mkYm(y),y===F.from)).join('');$('mkTo').innerHTML=ms.map(y=>opt(y,mkYm(y),y===F.to)).join('');
  $('mkOrg').innerHTML=opt('','한국 공항 전체',!F.org)+D.O.map(c=>opt(c,`${c} ${(APT[c]||STN0[c]||[c])[0]}`,F.org===c)).join('');
  $('mkReg').innerHTML=opt('','전체 지역',!F.reg)+MKREG.map(r=>opt(r,r,F.reg===r)).join('');
  const scOk=x=>F.sc==='all'||(F.sc==='dom'?x.reg==='국내':x.reg!=='국내');
  const cs=[...new Set(D.dInf.filter(x=>scOk(x)&&(!F.reg||x.reg===F.reg)).map(x=>x.cty))].filter(c=>c&&D.cP[c]>0);
  const rOf=c=>c==='KR'?'국내':MKC[c]?MKC[c][1]:'기타',cN=c=>MKC[c]?MKC[c][0]:c;
  $('mkCty').innerHTML=opt('','전체 국가',!F.cty)+MKREG.filter(r=>cs.some(c=>rOf(c)===r)).map(r=>`<optgroup label="${esc(r)}">${cs.filter(c=>rOf(c)===r).sort((a,b)=>D.cP[b]-D.cP[a]).map(c=>opt(c,cN(c),F.cty===c)).join('')}</optgroup>`).join('');
  // 도시(공항): 국가별 묶음 · 탑승객 많은 순, 지역 · 국가를 선택하면 그 안에서만
  const aps=D.dInf.filter(x=>x.pax>0&&scOk(x)&&(!F.reg||x.reg===F.reg)&&(!F.cty||x.cty===F.cty));
  const apC=[...new Set(aps.map(x=>x.cty))].sort((a,b)=>D.cP[b]-D.cP[a]);
  $('mkAp').innerHTML=opt('','전체 도시',!F.ap)+apC.map(c=>`<optgroup label="${esc(cN(c))}">${aps.filter(x=>x.cty===c).sort((a,b)=>b.pax-a.pax).map(x=>opt(x.c,`${x.c} ${x.nm}`,F.ap===x.c)).join('')}</optgroup>`).join('');
  $('mkGrp').innerHTML=opt('','전체 항공사',!F.grp)+['F','L','X'].map(g=>opt(g,MKGN[g],F.grp===g)).join('');
  const as=D.aInf.filter(x=>x.c&&(!F.grp||x.g===F.grp)).map(x=>x.c).sort();$('mkAl').innerHTML=opt('','항공사 선택',!F.al)+as.map(c=>opt(c,`${c} ${(MKAL[c]||[''])[0]}`,F.al===c)).join('');
  document.querySelectorAll('#mkSc button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===F.sc)));
  $('mkCmp').value=MKCMPN[F.cmp]?F.cmp:'yoy';{const ys=[],y0=Math.floor(D.mn/12),y1=Math.floor(D.mx/12),cur=F.from%12===0&&(F.to===F.from+11||F.to===D.mx&&Math.floor(F.to/12)===Math.floor(F.from/12))?Math.floor(F.from/12):-1;for(let y=y1;y>=y0;y--){const last=Math.min(D.mx,y*12+11)%12+1;ys.push(`<option value="${y}"${y===cur?' selected':''}>${2013+y}년${last<12?` (1~${last}월)`:''}</option>`);}$('mkYear').innerHTML=`<option value=""${cur<0?' selected':''}>연도 선택</option>`+ys.join('');}
  {const sb=$('mkSrcMode');if(sb)sb.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MK.srcMode)));}
  $('mkSrc').textContent=`${MK.srcMode==='pub'?'항공포털 기준 · ':''}자료: ${MKT_META.from} ~ ${mkYm(D.baseMx)}${D.add?` (붙여넣은 달 ${D.add.months.join(', ')})`:''}${D.estFrom!=null?` · 항공포털 실적 ${mkYm(D.estFrom)} ~ ${mkYm(D.supFrom!=null&&D.supFrom>D.estFrom?D.supFrom-1:D.mx)}(공급석은 추정)`:''}${D.supFrom!=null?` · 실측 운항 ${mkYm(D.supFrom)} ~ ${mkYm(D.mx)}`:''} · ${D.n.toLocaleString()}행`;}
function mkWire(){const F=MK.f,el=$('mkBody');
  el.querySelectorAll('[data-mkreg]').forEach(b=>b.onclick=()=>{F.reg=F.reg===b.dataset.mkreg?'':b.dataset.mkreg;F.cty='';F.ap='';MK.route=null;mkRender();});
  el.querySelectorAll('[data-mkcty]').forEach(b=>b.onclick=()=>{F.cty=F.cty===b.dataset.mkcty?'':b.dataset.mkcty;F.ap='';MK.route=null;mkRender();});
  el.querySelectorAll('[data-mkal]').forEach(b=>b.onclick=()=>{F.al=F.al===b.dataset.mkal?'':b.dataset.mkal;mkRender();});
  el.querySelectorAll('[data-mkq]').forEach(b=>b.onclick=()=>{F.ap=F.ap===b.dataset.mkq?'':b.dataset.mkq;MK.route=null;mkRender();});
  el.querySelectorAll('[data-mkrt2]').forEach(b=>b.onclick=()=>{MK.route=b.dataset.mkrt2;mkRender();setTimeout(()=>{const d=$('mkRd');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);});
  el.querySelectorAll('#mkDim button').forEach(b=>b.onclick=()=>{MK.dim=b.dataset.v;mkRender();});
  const x=$('mkRtX');if(x)x.onclick=()=>{MK.route=null;mkRender();};
  const ec=$('mkEstCfg');if(ec)ec.onclick=()=>mkcOpen();
  const gs=$('mkGoSup');if(gs)gs.onclick=()=>go('sup');
  el.querySelectorAll('#mkHmv button').forEach(b=>b.onclick=()=>{MK.hmv=b.dataset.v;mkRender();});
  el.querySelectorAll('#mkOver tr[data-mkrt]').forEach(r=>r.onclick=()=>{MK.route=r.dataset.mkrt;mkRender();setTimeout(()=>{const d=$('mkRd');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);});
  $('mkRtT').addEventListener('click',e=>{if(e.target.closest('[data-rrk]'))return;const s=e.target.closest('[data-mks]');if(s){const k=s.dataset.mks;if(MK.sort===k)MK.dir=-MK.dir;else{MK.sort=k;MK.dir=['k','nm','cty','reg','top'].includes(k)?1:-1;}mkRtTable();return;}
    const r=e.target.closest('[data-mkrt]');if(r){MK.route=MK.route===r.dataset.mkrt?null:r.dataset.mkrt;mkRender();if(MK.route)setTimeout(()=>{const d=$('mkRd');if(d)d.scrollIntoView({block:'start',behavior:'smooth'});},50);}});
  $('mkQ').addEventListener('input',e=>{MK.q=e.target.value;MK.lim=30;mkRtTable();});
  $('mkMore').onclick=()=>{MK.lim+=50;mkRtTable();};
  $('mkCsv').onclick=()=>{const R=MK.view||[];const t='노선\t도착 도시\t국가\t지역\t운항\t공급석\t탑승객\t탑승률\t탑승객 증감(%)\t항공사 수\t집중도(HHI)\t2019 대비(%)\t1위 항공사\n'+R.map(r=>[r.k,r.nm,r.cty,r.reg,r.f,r.s,r.p,isFinite(r.lf)?(r.lf*100).toFixed(1):'',r.dp===''?'':r.dp.toFixed(1),r.nal,isFinite(r.hhi)?Math.round(r.hhi):'',isFinite(r.rc)?r.rc.toFixed(1):'',r.top].join('\t')).join('\n');
    navigator.clipboard.writeText(t).then(()=>{$('mkRtN').textContent=`${R.length}개 노선을 복사했습니다. 엑셀에 붙여넣으세요.`;},()=>{$('mkRtN').textContent='복사하지 못했습니다.';});};}
function mkInit(){
  const set=(id,fn)=>$(id).addEventListener('change',e=>{if(!MK.f)return;fn(e.target.value);MK.lim=30;mkRender();});
  set('mkFrom',v=>{MK.f.from=+v;if(MK.f.to<MK.f.from)MK.f.to=MK.f.from;});set('mkTo',v=>{MK.f.to=+v;if(MK.f.from>MK.f.to)MK.f.from=MK.f.to;});
  set('mkOrg',v=>{MK.f.org=v;MK.route=null;});set('mkReg',v=>{MK.f.reg=v;MK.f.cty='';MK.f.ap='';MK.route=null;});set('mkCty',v=>{MK.f.cty=v;MK.f.ap='';MK.route=null;});set('mkAp',v=>{MK.f.ap=v;MK.route=null;});set('mkGrp',v=>{MK.f.grp=v;MK.f.al='';});set('mkAl',v=>MK.f.al=v);
  $('mkSc').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&MK.f){MK.f.sc=b.dataset.v;MK.f.reg='';MK.f.cty='';MK.f.ap='';MK.route=null;mkRender();}});
  $('mkCmp').addEventListener('change',e=>{if(MK.f){MK.f.cmp=e.target.value;mkRender();}});
  $('mkYear').addEventListener('change',e=>{const v=e.target.value;if(v===''||!MK.d||!MK.f)return;const y=+v*12;Object.assign(MK.f,{from:Math.max(MK.d.mn,y),to:Math.min(MK.d.mx,y+11)});mkRender();});
  $('mkCity').addEventListener('change',e=>{MK.city=e.target.checked;MK.route=null;MK.q='';if(MK.f)mkRender();});
  $('mkQuick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!MK.d)return;const mx=MK.d.mx,v=b.dataset.v;
    if(v==='12')Object.assign(MK.f,{from:mx-11,to:mx});else if(v==='ytd')Object.assign(MK.f,{from:mx-mx%12,to:mx});else if(v==='all')Object.assign(MK.f,{from:MK.d.mn,to:mx});mkRender();});
  {const c=$('mkMrg');if(c){c.checked=alMrgOn();c.onchange=async()=>{alMrgSet(c.checked);const m=$('spMrg');if(m)m.checked=c.checked;MK.d=null;MK.f=null;MK.lfR=null;MK.route=null;MSUP.rec=null;MSUP.lfR=null;MSUP.ver++;await mkLoad();};}}
  $('mkReset').onclick=()=>{if(!MK.d)return;MK.f=null;MK.route=null;MK.q='';mkInitF();mkRender();};
  $('mkAddBtn').onclick=mkPaste;$('mkPubBtn').onclick=async()=>{if(!MK.d)await mkLoad();mkpOpen();};$('mkCfgBtn').onclick=async()=>{if(!MK.d)await mkLoad();mkcOpen();};$('mkCmpBtn').onclick=async()=>{for(let k=0;k<3;k++){if(MK.d&&mkCfgSig().pa!==MK.cfgPa){MK.d=null;MK.lfR=null;MK.f=null;}if(!MK.d)await mkLoad();for(let i=0;i<1200&&(MK.busy||!MK.d)&&!MK.err;i++)await new Promise(r=>setTimeout(r,100));if(MK.err||!MK.d||mkCfgSig().pa===MK.cfgPa)break;}mkCmpOpen();};   /* 3.44.4(S44-05): 받는 중에 환산 달이 바뀌었으면 여는 직전에 다시 확인해 최신 설정으로 준비 */   /* 3.43.2: 비교 창 · 3.43.3(S42-02): 환산 달(팀 공유 포함)이 바뀌었으면 항공포털 월 목록부터 다시 받고, 준비된 뒤 엶 */$('mkSrcMode').querySelectorAll('button').forEach(b=>b.onclick=async()=>{const v=b.dataset.v==='pub'?'pub':'file';if(v===MK.srcMode)return;MK.srcMode=v;try{localStorage.setItem('skd.mkSrc',v);}catch(e){}MK.d=null;MK.lfR=null;MK.f=null;await mkLoad();});$('mkAddClr').onclick=async()=>{try{await Store.set('mktAdd',null);}catch(e){}MK.d=null;MK.f=null;$('mkAddMsg').textContent='붙여넣은 자료를 삭제했습니다. 기본 자료로 다시 엽니다.';mkLoad();};
  let rt=0;window.addEventListener('resize',()=>{if($('pMkt').hidden||!MK.d)return;clearTimeout(rt);rt=setTimeout(mkRender,200);});}
// 엑셀에서 BD 시트 형식(연도 · 월 · 공항 · 코드 · 항공사 · 운항 · CFG · OBD) 줄을 복사해 붙여넣으면 그 달을 새 자료로 바꿈
async function mkPaste(){const txt=$('mkAddTxt').value.trim(),msg=$('mkAddMsg');if(!txt){msg.textContent='붙여넣은 내용이 없습니다.';return;}
  const rows=[],bad=[];txt.split(/\r?\n/).forEach((ln,i)=>{const c=ln.split(/\t|,/).map(x=>x.trim().replace(/^'|'$/g,''));if(c.length<8)return;let y=parseInt(c[0],10);const m=parseInt(c[1],10);if(!(y>=0)||!(m>=1&&m<=12)){if(i>0)bad.push(i+1);return;}if(y<100)y+=2000;const al=c[4].toUpperCase();if(!al||al==='소계')return;
    const n=v=>{const x=parseFloat(String(v).replace(/,/g,''));return isFinite(x)?Math.round(x):-1;};rows.push([c[2].toUpperCase(),c[3].toUpperCase(),al,(y-2013)*12+m-1,Math.max(0,n(c[5])),n(c[6]),n(c[7])]);});
  if(!rows.length){msg.textContent='읽을 수 있는 행이 없습니다. 열 순서(연도 · 월 · 공항 · 코드 · 항공사 · 운항 · CFG · OBD)를 확인해 주세요.';return;}
  let old=null;try{old=await Store.get('mktAdd');}catch(e){}const months=new Set(rows.map(r=>r[3]));const keep=old&&old.rows?old.rows.filter(r=>!months.has(r[3])):[];
  const all={rows:keep.concat(rows),at:Date.now()};try{await Store.set('mktAdd',all);}catch(e){msg.textContent='이 컴퓨터에 저장하지 못했습니다: '+e;return;}
  msg.textContent=`${rows.length.toLocaleString()}줄(${[...months].sort((a,b)=>a-b).map(mkYm).join(', ')})을 반영했습니다.${bad.length?' 읽지 못한 줄 '+bad.length+'개.':''}`;$('mkAddTxt').value='';MK.d=null;MK.f=null;mkLoad();}

/* ── 3.30.0 노선 · 항공사별 탑승률 찾기(시장 분석 · 공급 동향 공통, 화면 맨 위) ──
   R = [{k 노선, nm 도시, sub, lf %, dlf %p, p 탑승객, own, als:[[코드, 이름, lf %, 탑승객]]}] — 노선을 선택해도 목록은 선택 전 전체 그대로 */
const lfPct=v=>isFinite(v)?v.toFixed(1)+'%':'–';
const lfCls=(v,q)=>!isFinite(v)?'':(v>100||q==='c')?'lfx':(v>=85?'lfh':v<60?'lfl':'lfm')+(q==='e'?' lfe':'');
// 3.30.1: q = '' 기종 · 실측 기준 · 'e' 기종 정보 없이 좌석 추정(≈) · 'c' 추정 좌석이 탑승객보다 적어 97%로 맞춘 달이 많음(좌석 확인)
const lfV=(v,q)=>isFinite(v)?(q==='e'?'≈':'')+lfPct(v):'–';
const lfT=q=>q==='e'?' · 좌석은 기종 정보 없이 추정(참고용)':q==='c'?' · 추정 공급석이 탑승객보다 적은 달이 많음 — 실제 좌석이 더 많아 실제 탑승률은 더 낮을 수 있음(좌석 확인)':'';
function lfMatch(R,q){const qs=String(q||'').trim().toUpperCase().split(/[\s,]+/).filter(Boolean);if(!qs.length)return R.slice();
  return R.filter(r=>{const t=(r.k+' '+r.k.split('-').reverse().join('-')+' '+r.nm+' '+(r.sub||'')+' '+r.als.map(a=>a[0]+' '+a[1]).join(' ')).toUpperCase();return qs.every(w=>t.indexOf(w)>=0);});}
function lfRows(R,q,sel){const M=lfMatch(R,q).sort((a,b)=>(isFinite(b.p)?b.p:-1)-(isFinite(a.p)?a.p:-1)),L=M.slice(0,15);
  return {n:M.length,h:L.map(r=>`<tr data-lfrt="${esc(r.k)}" class="${sel===r.k?'on':''}"><td class="mono">${esc(r.k)}${r.own?' <span class="mkown">자사</span>':''}</td><td class="l">${esc(r.nm||'')}${r.sub?` <small>${esc(r.sub)}</small>`:''}</td><td class="lfv ${lfCls(r.lf,r.q)}"${r.q?` title="${esc(lfT(r.q).slice(3))}"`:''}><b>${lfV(r.lf,r.q)}</b>${r.q==='c'?'<small>좌석 확인</small>':''}${isFinite(r.dlf)?`<small>${r.dlf>0?'+':''}${r.dlf.toFixed(1)}%p</small>`:''}</td><td>${isFinite(r.p)?mkFmt(r.p):'–'}</td><td class="l lfas">${r.als.slice(0,8).map(a=>`<span class="lfa ${lfCls(a[2],a[4])}" title="${esc(a[0])}${isFinite(a[3])?' · 탑승객 '+mkFmt(a[3]):''}${esc(lfT(a[4]))}">${esc(a[1]||a[0])} <b>${lfV(a[2],a[4])}</b></span>`).join('')}${r.als.length>8?` <small>외 ${r.als.length-8}곳</small>`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="msg">맞는 노선이 없습니다.</td></tr>'};}
function lfCard(id,R,q,sel,per,pU){const x=lfRows(R,q,sel);const nTxt=n=>tL(`${n.toLocaleString()}개 노선${n>15?' · 탑승객 많은 15개 표시':''}`,`${n.toLocaleString()} routes${n>15?' · top 15 by passengers shown':''}`);
  return `<div class="card mkwide lff" id="${id}Lf"><h3>노선 · 항공사별 탑승률 <small>${esc(per)} · ${tL('자사 노선뿐 아니라 모든 노선 · 행을 누르면 바로 아래에 항공사별 상세','all routes, not only own · click a row for details by airline')}</small></h3>
  <div class="lffs"><input type="search" id="${id}LfQ" placeholder="노선 · 공항 · 도시 · 항공사 (예: NRT, 도쿄, ICN KIX, 7C)" value="${esc(q||'')}" aria-label="노선 탑승률 찾기"><span class="msg" id="${id}LfN">${nTxt(x.n)}</span>${sel?`<button class="btn sm" id="${id}LfX">노선 선택 해제</button>`:''}</div>
  <div class="tscroll"><table class="spt lfft"><thead><tr><th>노선</th><th>도착 도시</th><th>노선 탑승률<br><small>비교 대비</small></th><th>탑승객${esc(pU||'')}</th><th>항공사별 탑승률 (탑승객 많은 순)</th></tr></thead><tbody id="${id}LfB">${x.h}</tbody></table></div>
  <p class="msg">${id==='mk'&&MK.srcMode!=='pub'?tL('탑승률 85% 이상 초록 · 60% 미만 빨강 · 「–」 = 탑승객 자료 없음. 탑승률 = 탑승객 ÷ 공급석. 「실적 파일」이 있는 달은 실제 공급석으로 계산하고, 그 뒤 달은 추정한 공급석을 사용합니다.','85%+ green · below 60% red · “–” = no passenger data. Load factor = passengers ÷ seats. Months in the performance file use actual seats; later months use estimated seats.'):'탑승률 85% 이상 초록 · 60% 미만 빨강 · 회색 = 공급석 추정이 실제보다 적음(좌석 확인) · 「≈」 = 기종 정보 없이 좌석을 추정한 값(참고용) · 「–」 = 탑승객 자료 없음. 탑승률 = 탑승객(실적) ÷ 공급석(추정) — 공급석은 기종 · 좌석 배치로 잡은 추정이라 실제와 몇 %p 다를 수 있습니다.'}</p></div>`;}
function lfWire(id,R,setQ,sel,pick){const q=$(id+'LfQ');if(!q)return;const nTxt=n=>tL(`${n.toLocaleString()}개 노선${n>15?' · 탑승객 많은 15개 표시':''}`,`${n.toLocaleString()} routes${n>15?' · top 15 by passengers shown':''}`);
  q.addEventListener('input',()=>{setQ(q.value);const x=lfRows(R,q.value,sel);$(id+'LfB').innerHTML=x.h;$(id+'LfN').textContent=nTxt(x.n);});
  $(id+'LfB').addEventListener('click',e=>{const r=e.target.closest('[data-lfrt]');if(r)pick(r.dataset.lfrt===sel?null:r.dataset.lfrt);});const xb=$(id+'LfX');if(xb)xb.onclick=()=>pick(null);}
