/* ══════════ 3.197.0 A6 — 영업 기록을 서버에서 함께 사용(메모 · 부정기편 · 단체/블록 대장 · 월 목표) ══════════
   _ui_bclive.js 엔진 위에 올림. 회사가 켠 종류(bc_meta rec_on)만 서버와 맞추고, 켜지 않은 종류는 전처럼 기기마다 저장.
   ① 서버 확정본(BCL.srv)에는 읽을 수 있는 종류의 행을 늘 담아 두고, 화면 자료(DB.memo · chx · grp · tgt)와 맞추는 것은 켜진 종류(BCL.rk)만.
   ② 금액(부정기 계약 금액 · 단체 운임과 지원금 · 목표 매출)은 본문과 나눠 금액 칸(amt)으로 보냄. 매출 권한이 없으면 서버가 주지 않고, 화면에도 남기지 않으며, 다른 칸만 수정해도 서버의 금액은 그대로 남음.
   ③ 지운 기록은 화면 자료에 표시(메모 m:'' · 목표 빈 기록 · 단체와 부정기편 del:1)로 남김 → 자료에서 그냥 없어진 것은 삭제로 보지 않고 서버 값으로 다시 채움.
   ④ 다른 사람과 같은 기록을 변경: 서로 다른 칸이면 합치고, 같은 칸(또는 편 · 날짜처럼 묶인 칸)이면 선택 대기.
   ⑤ 처음 켜기는 메이커가 종류마다. 이 기기의 기록을 먼저 올린 뒤 켜고, 다른 기기에만 있던 기록은 그 기기에 보관 */
/* 3.199.0: 기획 자료 · 운임 조사 · 판매 분석 · 시장 분석 설정 · 운송 기록 · 조직과 예산 · 설정값. 기록 한 건 = 한 행이고 모양이 모두 같아 표 하나로 정함(s 읽기 범위 · b 화면에서 함께 켜는 묶음).
   기기마다 두는 것: 슬롯 등급 목록 붙여넣기(slt _iata, 너무 큼) · 근무표(급여 · 개인 자료) · 홈 조치 기록(범위가 섞임) · 실시간 자동 누적 · 접속과 보안 기록(서버에 따로 있음) */
const RKG={apx:['ops','pln'],rts:['ops','pln'],rng:['ops','pln'],slt:['ops','pln'],far:['com','far'],fst:['com','far'],fsv:['com','far'],agy:['com','sal'],rpm:['com','sal'],cst:['rev','sal'],rsc:['com','mkc'],mka:['com','mkc'],mkr:['com','mkc'],mkp:['com','mkc'],
  sop:['stn','trn'],opx:['stn','trn'],dsr:['stn','trn'],irr:['stn','trn'],srp:['stn','trn'],rtk:['ops','trn'],rtd:['stn','trn'],org:['rev','mgt'],bdg:['rev','mgt'],stc:['ops','stc']},RKGA=Object.keys(RKG),recG=k=>Object.hasOwn(RKG,k);
const RKMK={mka:'al',mkr:'rt',mkp:'pubAdd'},recS=k=>RKMK[k]?mkCfgDB()[RKMK[k]]||(mkCfgDB()[RKMK[k]]={}):DB[k]||(DB[k]={}),recClr=k=>{if(RKMK[k])mkCfgDB()[RKMK[k]]={};else{const o=DB[k]||{};DB[k]={};for(const id in o)if(recSkip(k,id))DB[k][id]=o[id];}};
const recSkip=(k,id)=>k==='slt'&&id==='_iata';
/* 읽기 범위: 설정값은 키마다 다름(계정 · 경영 기준 · 월 마감 = 수입관리, 지점 통화 = 운송) — 서버의 bcScopeOf와 같아야 함 */
const recSc=(kind,k)=>kind==='stc'&&k!=null?(/^(acct|mgt|mcl\|.*)$/.test(k)?'rev':/^cur\|/.test(k)?'stn':'ops'):recG(kind)?RKG[kind][0]:RKSC[kind];
const recScR=s=>s==='com'?!!BCL.pm.cr:s==='rev'?!!BCL.pm.rr:true,recScW=s=>s==='com'?!!BCL.pm.cw:s==='rev'?!!BCL.pm.rw:s==='stn'?!!BCL.pm.sw||!BCL.ro:!BCL.ro;
const RKS=['memo','chx','grp','tgt',...RKGA],RKA=['memo','chx','grp','tgt','bkg',...RKGA],RKM={...Object.fromEntries(RKGA.map(k=>[k,k==='agy'?['rev']:[]])),bkg:['fr','rev','anc'],memo:[],chx:['camt'],grp:['fare','irb'],tgt:['rev']},RKX=['u','by','e','x','xv','xp'],RKSC={memo:'ops',chx:'ops',grp:'com',tgt:'com',bkg:'com'};   // bkg(예약 기록)는 건수가 많아 _ui_bcbk.js에서 따로 맞춤
const RKU={memo:[],tgt:[],slt:[['sn','ap','ad','fn','od','tm','ot','dow','ef','et']],far:[['fr','to','d','cr','fn','tm','p','cur','tr','bag']],agy:[['ym','ag','cd','rt','pax']],opx:[['atd','md']],rtk:[['cyc','dow','dom','mon','dt','from','stn']],org:[['to','nx']],rts:[['fr','to']],irr:[['st','d','fn','tm']],chx:[['fn','fr','to','dep','arr','ef','et','dow','ty','kind','fp','fcc','stn']],grp:[['fn','fr','to','f','t','dow','r','rfn','rfr','rto','rt','pid','leg','tl','dn'],['st','ok']]};   // 함께 바뀌어야 뜻이 맞는 칸
const recNm=k=>k==='memo'?tL('편 메모','Flight notes'):k==='chx'?tL('부정기 · 전세 · 페리','Non-scheduled, charter and ferry'):k==='grp'?tL('단체 · 좌석 블록','Groups and seat blocks'):k==='bkg'?tL('예약 기록','Bookings'):recG(k)?(REC_GN()[k]||k):tL('월 목표','Monthly targets');
const REC_GN=()=>({apx:tL('공항 운영 정보','Airport information'),rts:tL('검토 노선','Routes under review'),rng:tL('항속거리','Range settings'),slt:tL('슬롯','Slots'),far:tL('운임 기록','Fare records'),fst:tL('남은 좌석 조사','Seats left survey'),fsv:tL('운임 조사 설정','Fare survey settings'),agy:tL('여행사 실적','Agency results'),rpm:tL('영업 보고 메모','Sales report notes'),cst:tL('노선 비용','Route costs'),rsc:tL('항공사 좌석 입력','Airline seat entries'),mka:tL('항공사별 공급석 추정','Seat estimates by airline'),mkr:tL('노선별 공급석 추정','Seat estimates by route'),mkp:tL('공개 자료 추가 월','Added public data months'),
  sop:tL('지연 코드','Delay codes'),opx:tL('운항 실적 입력','Flight result entries'),dsr:tL('일일 판매 보고','Daily sales report'),irr:tL('비정상 보고','Irregularity reports'),srp:tL('지점 보고 메모','Station report notes'),rtk:tL('정기 업무','Recurring tasks'),rtd:tL('정기 업무 완료','Completed recurring tasks'),org:tL('조직','Organization units'),bdg:tL('목표 · 예산 · 실적','Targets, budgets and results'),stc:tL('설정값','Settings')});
/* 화면에서 함께 켜고 끄는 묶음 */
const REC_B=()=>[...['memo','chx','grp','tgt','bkg'].map(k=>[k,[k],recNm(k)]),...[['pln',tL('기획 자료(공항 정보 · 검토 노선 · 항속거리 · 슬롯)','Planning (airports, routes, range, slots)')],['far',tL('운임 조사','Fare survey')],['sal',tL('판매 분석(여행사 실적 · 보고 메모 · 노선 비용)','Sales analysis (agencies, notes, route costs)')],['mkc',tL('시장 분석 설정','Market analysis settings')],['trn',tL('운송 기록(지연 코드 · 판매 보고 · 비정상 보고 · 정기 업무)','Station records (delays, sales, irregularities, tasks)')],['mgt',tL('조직 · 목표 · 예산','Organization, targets and budgets')],['stc',tL('설정값(운송 지표 · 계정 · 월 마감 등)','Settings (station metrics, accounts, monthly close)')]].map(([b,n])=>[b,RKGA.filter(k=>RKG[k][1]===b),n])];
const recNms=L=>{const o=[],S=new Set(L);for(const [,ks,n] of REC_B()){const h=ks.filter(k=>S.has(k));if(!h.length)continue;if(h.length===ks.length)o.push(n);else o.push(...h.map(recNm));}return o.join(', ');};
const recList=v=>String(v||'').split(',').filter(k=>RKS.includes(k));
const recRd=k=>!!BCL.pm&&recScR(recSc(k));
const recAct=k=>BCL.rk.has(k)||BCL.up.has(k);
const recKey=key=>{const a=key.slice(4),i=a.indexOf('|');return [a.slice(0,i),a.slice(i+1)];};
const bclKey=x=>x.tb==='rec'?'rec|'+x.kind+'|'+x.k+(x.kind==='bkg'?'|'+x.sk:''):x.tb+'|'+x.k;
/* 엔진이 이 키를 화면 자료와 맞추는지 */
const bclAct=key=>!key.startsWith('rec|')||recAct(recKey(key)[0]);
/* 화면에서: 서버에서 함께 사용하는 종류인지 · 저장할 수 있는지 · 금액을 보거나 입력할 수 있는지 */
function recOn(k){return !!(typeof bclLive==='function'&&bclLive()&&BCL.rk.has(k));}
function recSt(){return !!(BCL.on&&BCL.pm&&bclOwner());}   // 자료를 다시 맞추는 중에도(ready 0) 지금 아는 권한으로 판단
function recShare(k){return typeof BCL!=='undefined'&&!!BCL.on&&(BCL.rk.has(k)||BCL.hid.has(k)||k==='bkg'&&!!BKG.hid);}   // 공유 폴더 · 공유 파일로 보내거나 받지 않는 종류
function recWr(kind,k){return kind==='stc'&&k==null?true:recScW(recSc(kind,k));}   // 설정값은 키마다 범위가 달라 키 없이 물으면 일단 참 — 보내기 직전에 줄의 범위로 다시 봄
function recCan(k,id){return !recSt()||(BCL.hid.has(k)||k==='bkg'&&BKG.hid?false:!BCL.rk.has(k)||recSkip(k,id)||recWr(k,id));}
/* 저장 함수(planSave · stPut · stDel · 시장 분석 설정)의 공통 확인: 서버에서 함께 쓰는 종류인데 저장 권한이 없으면 알리고 막음 */
let RECNT=0;function recDeny(k,id){const x=k==='mkc'?Object.keys(RKMK).find(q=>RKMK[q]===id):k;if(!recG(x)||recCan(x,k==='mkc'?null:id))return false;if(Date.now()-RECNT>3e3){RECNT=Date.now();noticeMsg(recNo(),1);}if(BCL.recCh){BCL.recCh.add(x);setTimeout(recPaint,0);}return true;}
function recRev(k){return canRev()&&(!recSt()||!BCL.rk.has(k)||!!BCL.pm.rr);}function recRevW(k){return canRev()&&(!recSt()||!BCL.rk.has(k)||!!BCL.pm.rw);}
function recNo(){return tL('이 기록을 저장할 권한이 없습니다. 권한은 관리자에게 요청해 주세요.','You do not have permission to save this record. Ask an administrator for access.');}
const recMm=()=>!!(BCL.pm&&BCL.pm.rr)&&!rvOn(),recMw=()=>recMm()&&!!BCL.pm.rw;
const recPick=(v,F)=>{const o={};for(const f of F)if(v&&v[f]!=null)o[f]=v[f];return o;};
/* 비교용 본문 [월, 본문, 금액]. 금액을 볼 수 없으면 0 */
const recC=(kind,ym,body,a)=>{const b=Object.assign({},body);delete b._u;delete b._by;if(kind==='memo'||kind==='sop'||kind==='opx')delete b.to;return mkcStable([ym||'',b,RKM[kind].length?a:{}]);};
const recSrvA=(key,srv)=>{const s=(srv||BCL.srv).get(key);if(!recMm())return 0;if(!s||s.del)return {};return JSON.parse(s.c)[2]||{};};
const recAmt=t=>{try{return t?JSON.parse(t):{};}catch(e){return {};}};
function recCore(r){const key=bclKey(r);return recC(r.kind,r.ym,r.body||{},!recMm()?0:r.amt!=null?recAmt(r.amt):recSrvA(key));}
function recNorm(x){const d=x.d||x,kind=x.key?x.key[1]:x.kind,k=x.key?x.key[2]:x.k,del=x.del?1:0;
  if(kind==='bkg'){const sk=x.key?x.key[3]:x.sk;if(typeof k!=='string'||typeof sk!=='string'||!Number.isInteger(x.rv)||!del&&!(d.body&&d.body.d))return null;return {key:'rec|bkg|'+k+'|'+sk,s:{bk:1,rv:x.rv,del,k,sk,body:d.body,amt:d.amt}};}
  if(!RKS.includes(kind)||typeof k!=='string'||!k||!Number.isInteger(x.rv))return null;const b=d.body||{};
  return {key:'rec|'+kind+'|'+k,s:{rv:x.rv,del,c:del?'':recC(kind,d.ym,b,!recMm()||d.amt===undefined?0:recAmt(d.amt)),m:[+b._u||0,String(b._by||'')]}};}
/* 화면의 기록 한 건 → 올릴 행(없거나 지운 표시면 null) */
function recRow(kind,k,srv){const v=recS(kind)[k];if(!v||typeof v!=='object')return null;let body={},ym='';const F=RKM[kind],key='rec|'+kind+'|'+k;
  if(recG(kind)){if(v.del||recSkip(kind,k))return null;for(const f in v)if(f!=='u'&&f!=='by'&&f!=='del'&&!F.includes(f)&&v[f]!==undefined)body[f]=v[f];
    if(kind==='sop'||kind==='opx'){const a=k.split('|');body.to=a.length===3&&bcsTo(a[0],a[2],a[1])||'';}
    const r={tb:'rec',kind,k,sk:'',ym:'',scope:recSc(kind,k),body:Object.assign(body,{_u:+v.u||0,_by:String(v.by||'')})};if(F.length&&recMw()){const a=recPick(v,F);r.amt=Object.keys(a).length?JSON.stringify(a):'';}return r;}
  if(kind==='memo'){if(!v.m)return null;const a=k.split('|'),fr=a.pop(),d=a.pop();if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return null;body={m:String(v.m),to:bcsTo(a.join('|'),fr,d)||''};ym=d.slice(0,7);}
  else if(kind==='tgt'){body=recPick(v,['lf','pax']);ym=k.split('|')[1]||'';if(!Object.keys(body).length&&!(recMw()&&v.rev!=null)){const s=(srv||BCL.srv).get(key);if(recMw()||!s||s.del)return null;}}   // 금액을 다룰 수 없는 계정: 서버에 금액이 남아 있을 수 있어 삭제가 아니라 빈 본문으로
  else{for(const f in v)if(!F.includes(f)&&!RKX.includes(f)&&v[f]!==undefined)body[f]=v[f];ym=String((kind==='chx'?v.ef:v.f)||'').slice(0,7);}
  if(!/^\d{4}-\d{2}$/.test(ym))ym='';const r={tb:'rec',kind,k,sk:'',ym,scope:RKSC[kind],body:Object.assign(body,{_u:+v.u||0,_by:String(v.by||'')})};
  if(F.length&&recMw()){const a=recPick(v,F);r.amt=Object.keys(a).length?JSON.stringify(a):'';}return r;}
/* 묶음이 많아 건수도 많음 → 저장 시각과 기록 자체가 그대로면 앞서 만든 행을 다시 씀(금액 칸이 있는 종류 제외) */
const RECC=new WeakMap();
function recLocal(M,srv){for(const kind of RKS){if(!recAct(kind))continue;const S=recS(kind),G=recG(kind)&&!RKM[kind].length&&kind!=='stc'&&kind!=='sop'&&kind!=='opx';for(const k in S){const v=S[k];if(G){const h=v&&typeof v==='object'&&RECC.get(v);if(!recScR(recSc(kind,k)))continue;if(h&&h.u===v.u&&h.k===k&&!v.del){M.set(h.key,h.x);continue;}
        const y=recRow(kind,k,srv);if(!y)continue;const r=JSON.parse(JSON.stringify(y)),key=bclKey(r),x={r,c:recC(kind,'',r.body,{})};if(v.u)RECC.set(v,{u:v.u,k,key,x});M.set(key,x);continue;}
      if(recG(kind)&&!recScR(recSc(kind,k)))continue;const x=recRow(kind,k,srv);if(!x)continue;const r=JSON.parse(JSON.stringify(x)),key=bclKey(r);
      M.set(key,{r,c:recC(kind,r.ym,r.body,!recMm()?0:r.amt!=null?recAmt(r.amt):recSrvA(key,srv))});}}return M;}
/* 부정기편이 쓰는 공항이 이 기기에 없으면 기록에 든 공항 정보로 표시용(tmp)만 넣음 — 스케줄 · 기재 기준의 변경으로 보지 않음 */
function recStn(){for(const k in DB.chx||{}){const x=DB.chx[k];if(x&&!x.del)for(const c in x.stn||{})if(!DB.stn[c]&&x.stn[c])DB.stn[c]=Object.assign({},x.stn[c],{tmp:1});}}
function recPut(key,s){const [kind,k]=recKey(key),S=recS(kind),cur=S[k];BCL.recCh.add(kind);const at=t=>Math.max(+t||0,cur&&cur.u?cur.u+1:0)||Date.now();   // 이 기기의 다른 창이 저장한 옛 값보다 늘 뒤
  if(s.del){if(!cur)return 0;const u=at(Date.now());S[k]=kind==='memo'?{m:'',u,by:cur.by||''}:kind==='tgt'?{u,by:cur.by||''}:Object.assign({},cur,{del:1,u});if(kind==='grp')GRPCLK=Math.max(GRPCLK,u);return 1;}
  const [,body,a]=JSON.parse(s.c),m=s.m||[0,''];if(body.del&&!cur&&m[0]<Date.now()-90*864e5)return 0;   // 휴지통에서도 지난 기록
  const o=Object.assign({},body,a||{});if(cur&&rvOn())for(const f of RKM[kind].concat(['x','xv','xp','e']))if(cur[f]!=null)o[f]=cur[f];   // 매출 암호 잠금을 쓰는 동안의 금액은 이 기기 값 그대로
  o.u=at(m[0]);if(m[1])o.by=m[1];if(kind==='sop'||kind==='opx')delete o.to;S[k]=o;if(kind==='grp')GRPCLK=Math.max(GRPCLK,o.u);if(kind==='chx')recStn();return 1;}
/* 서버로 보낼 차이. L에 없는 서버 행: 지운 표시가 있으면 삭제, 그냥 없으면 보내지 않음(recHeal이 다시 채움) */
function recDiff(L,out,skip){for(const [key,s] of BCL.srv){if(s.del||!key.startsWith('rec|')||L.has(key)||skip(key))continue;const [kind,k]=recKey(key);if(!recAct(kind)||!(k in recS(kind))||kind==='chx'||kind==='grp')continue;
    out.push({tb:'rec',kind,k,sk:'',ym:JSON.parse(s.c)[0],scope:recSc(kind,k),rv:s.rv,del:1});}}
function recHeal(){let n=0;for(const [key,s] of BCL.srv){if(s.del||!key.startsWith('rec|'))continue;const [kind,k]=recKey(key);if(!BCL.rk.has(kind)||k in recS(kind))continue;n+=bclPut(key,s);}if(n){dbBump();bclPaint();clearTimeout(saveT);saveT=setTimeout(saveNow,300);}return n;}
/* 3방향 합치기. o = 앞서 알던 서버 값, l = 내 값, s = 새 서버 값(모두 비교용 본문) → 합친 본문 또는 null(같은 칸이 겹침) */
function recMerge(kind,o,l,s){if(!o||!l||!s)return null;const A=JSON.parse(o),B=JSON.parse(l),C=JSON.parse(s),eq=(x,y)=>mkcStable(x===undefined?null:x)===mkcStable(y===undefined?null:y);
  const mg=(a,b,c,U)=>{const r=Object.assign({},c),ks=[...new Set([...Object.keys(a),...Object.keys(b),...Object.keys(c)])],me=ks.filter(k=>!eq(a[k],b[k])),th=ks.filter(k=>!eq(a[k],c[k]));
    if(!recG(kind)&&(me.includes('del')&&th.some(k=>k!=='del')||th.includes('del')&&me.some(k=>k!=='del')))return null;
    for(const u of U||[])if(me.some(k=>u.includes(k))&&th.some(k=>u.includes(k))&&u.some(k=>!eq(b[k],c[k])))return null;
    for(const k of me){if(!th.includes(k)||eq(b[k],c[k])){if(b[k]===undefined)delete r[k];else r[k]=b[k];continue;}
      if(recG(kind)){const y=recDeep(kind,a[k],b[k],c[k]);if(y===undefined)return null;r[k]=y;continue;}
      if(k==='ov'&&PO(b[k])&&PO(c[k])){const x={},base=PO(a[k])?a[k]:{};for(const d of new Set([...Object.keys(base),...Object.keys(b[k]),...Object.keys(c[k])])){const y=mg(base[d]||{},b[k][d]||{},c[k][d]||{});if(!y)return null;if(Object.keys(y).length)x[d]=y;}r[k]=x;continue;}
      return null;}
    return r;};
  const body=mg(A[1],B[1],C[1],RKU[kind]);if(!body)return null;const a=PO(A[2])&&PO(B[2])&&PO(C[2])?mg(A[2],B[2],C[2]):C[2];if(a===null)return null;
  const ym=kind==='chx'?String(body.ef||'').slice(0,7):kind==='grp'?String(body.f||'').slice(0,7):C[0];return mkcStable([ym,body,a]);}
/* 묶음 안까지 칸 단위로: 예산의 달 · 판매 보고의 항목 · 공항 정보의 칸처럼 자리가 정해진 것만. 줄 목록(항속거리 구분 · 정기 항목 등)은 통째로 한 칸으로 봄 */
function recDeep(kind,a,b,c){const eq=(x,y)=>mkcStable(x===undefined?null:x)===mkcStable(y===undefined?null:y);if(eq(b,c))return c;if(eq(a,b))return c;if(eq(a,c))return b;
  if(PO(b)&&PO(c)){if('v' in b&&'u' in b&&'v' in c&&'u' in c)return eq(b.v,c.v)?c:undefined;const A=PO(a)?a:{},r={};for(const k of new Set([...Object.keys(A),...Object.keys(b),...Object.keys(c)])){const y=recDeep(kind,A[k],b[k],c[k]);if(y===undefined&&!(eq(A[k],b[k])&&c[k]===undefined)&&!(eq(A[k],c[k])&&b[k]===undefined)&&!(b[k]===undefined&&c[k]===undefined))return undefined;if(y!==undefined)r[k]=y;}return r;}
  if((kind==='bdg'||kind==='dsr')&&Array.isArray(b)&&Array.isArray(c)&&b.length===c.length){const A=Array.isArray(a)&&a.length===b.length?a:b.map(()=>kind==='bdg'?null:''),r=[];for(let i=0;i<b.length;i++){const y=recDeep(kind,A[i],b[i],c[i]);if(y===undefined)return undefined;r.push(y);}return r;}
  return undefined;}
/* 받은 서버 값 s(확정본에는 이미 넣음)와 보내지 않은 내 변경을 합친 화면용 값. 합칠 수 없으면 null */
function recTry(key,old,lc,s,L){if(!key.startsWith('rec|')||BCL.conf.has(key)||!old||old.del||s.del||!lc)return null;const c=recMerge(recKey(key)[0],old.c,lc,s.c);if(!c)return null;const b=L.get(key).r.body;return {rv:s.rv,del:0,c,m:[Date.now(),b._by||'']};}
/* 왕복 단체의 짝(가는 편 rt ↔ 오는 편 pid). 두 기록은 함께 보내고, 한쪽이 겹치면 두 기록을 함께 보류하고 함께 선택 */
function recPair(key){if(!key.startsWith('rec|grp|'))return '';const g=DB.grp[key.slice(8)],s=BCL.srv.get(key);let m=g&&(g.pid||g.rt);if(!m&&s&&!s.del){const b=JSON.parse(s.c)[1];m=b.pid||b.rt;}if(!m)return '';m='rec|grp|'+m;return m!==key&&(DB.grp[m.slice(8)]||BCL.srv.has(m))?m:'';}
const recOrd=r=>r.kind==='bkg'?'~|'+r.k+'|'+r.sk:r.kind+'|'+(r.kind==='grp'&&r.body&&r.body.pid?r.body.pid+'|1':r.k);
function recPaint(){const C=BCL.recCh;if(!C.size)return;BCL.recCh=new Set();grpTouch();try{recPage(C);}catch(e){try{console.error('recPage',e);}catch(x){}}try{if(C.has('chx')){fillPickers();if(!$('pSched').hidden)renderChx();}if(C.has('bkg')){fillRev();if(!$('entry').hidden&&!$('enIn').hidden)enKeep();if(!$('pStn').hidden)renderStn();}if(C.has('grp')){gpMoney();renderGpl();if(!$('entry').hidden&&!$('enLed').hidden)renderLed();if(!$('gdlg').hidden&&gd)renderG();}}catch(e){}}
/* 받은 기획 · 운송 · 경영 기록이 지금 화면에 쓰이면 다시 그림(입력 중인 공항 정보 창은 그대로 둠) */
function recPage(C){const h=(...k)=>k.some(x=>C.has(x)),t=popCur();if(h('rsc','mka','mkr','mkp')){supOnMerge();mkCfgCheck();}if(![...C].some(recG))return;
  /* 이 화면의 칸에 입력하는 중이면 다시 그리지 않음 — 아직 저장되지 않은 글자가 지워지므로, 그 칸을 벗어난 뒤에 그림 */
  {const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/^(checkbox|radio|button)$/.test(a.type)&&!a.closest('.gdlg,#mgDlg')){BCL.pgW=new Set([...(BCL.pgW||[]),...C]);if(!BCL.pgL){BCL.pgL=1;document.addEventListener('focusout',()=>{BCL.pgL=0;setTimeout(()=>{const w=BCL.pgW;BCL.pgW=null;if(w)try{recPage(w);}catch(e){try{console.error('recPage',e);}catch(x){}}},0);},{once:true});}return;}}
  try{todoBadge();rtkBadge();}catch(e){}
  if(t==='net'){if(!(NT.tab==='apt'&&NT.edit))ntPanel();ntRedraw();}else if(t==='slot')slRender();else if(t==='fare'){if(h('far'))frRender();if(h('far','fst','fsv'))svRender();}else if(t==='stn')renderStn();else if(t==='srp')srpRender();else if(t==='skp')skpRender();else if(t==='rtk')rtkRender();else if(t==='kpi')kpiRender();else if(t==='bud')budRender();
  else if(t==='todo')renderTodo();else if(t==='sup')supRender();else if(t==='mkt'){if(!MK.d)mkLoad();else mkRender();}else if(t==='cfg'&&h('stc','org','rtk'))cfgDeptShow();}
/* 입력 창을 연 뒤에 다른 사람이 그 기록을 변경했는지: 열 때 recTok을 적어 두고 저장할 때 비교 */
function recTok(kind,id){const v=id&&recS(kind)[id];if(!v)return '';const o={};for(const f in v)if(!RKX.includes(f)&&v[f]!=null)o[f]=v[f];return mkcStable(o);}
function recStale(kind,id,tok){return !!(id&&recOn(kind)&&tok!==recTok(kind,id));}
const recStaleT=()=>tL('수정하는 동안 다른 사용자가 이 기록을 변경했습니다. 다시 열어 최신 내용을 확인한 후 저장해 주세요.','Another user changed this record while you were editing. Reopen it, check the latest content and save again.');
/* 매출 권한이 없어진 계정: 이 기기에 보관한 본인 변경에서도 금액과 금액 이력을 지움 */
const recRvK=k=>{const a=k.startsWith('rec|')?recKey(k):0;return !!a&&recSc(a[0],a[1])==='rev';};   // 비용 · 예산 · 월 마감은 기록 전체가 수입관리 자료
const recNoAmt=rows=>rows.filter(([k])=>!recRvK(k)).map(([k,r])=>{if(!r||r.amt===undefined)return [k,r];const o=Object.assign({},r);delete o.amt;return [k,o];});
/* 수입관리 권한이 없는 직원의 기기에만 있던 비용 · 예산 · 월 마감(함께 사용하기 전 자료): 화면에서는 없어지므로 따로 보관(loc). 목록에는 보이지 않고, 권한이 생기면 나타남 */
function recLoc(kinds){const o=[];if(BCL.pm.rr)return o;for(const k of kinds)if(recG(k))for(const id in recS(k)){if(recSc(k,id)!=='rev')continue;const r=recRow(k,id);if(r)o.push([bclKey(r),JSON.parse(JSON.stringify(r))]);}return o;}
async function recBakStrip(){const a=await bclKv('bak'),id=GS.me&&GS.me.id;if(!Array.isArray(a))return;let n=0;const has=R=>Array.isArray(R)&&R.some(([k,r])=>recRvK(k)||r&&r.amt!==undefined);
  for(const b of a)if(b.uid===id&&!b.loc)for(const f of ['rows','rows2'])if(has(b[f])){b[f]=recNoAmt(b[f]);n++;}if(n)await bclKv('bak',a);}
/* ── 켜진 종류 맞추기 ── 회사 설정이 바뀌었으면: 새로 켜진 종류는 이 기기에만 있던 기록을 보관하고 서버 자료로, 꺼진 종류는 그대로 이 기기 저장으로 */
async function recKinds(){const want=recList(BCL.rkS),add=want.filter(k=>recRd(k)&&!BCL.rk.has(k)),drop=[...BCL.rk].filter(k=>k!=='bkg'&&(!want.includes(k)||!recRd(k))),hid=want.filter(k=>!recRd(k));BCL.rkQ=0;
  if(!add.length&&!drop.length&&hid.length===BCL.hid.size&&hid.every(k=>BCL.hid.has(k)&&!Object.keys(recS(k)).some(id=>!recSkip(k,id))))return;
  const tok=BCL.tok;await bclIdle();if(tok!==BCL.tok)throw BCL_STALE;if(!bclSame())throw {swap:1};
  const mine=add.filter(k=>BCL.up.has(k)),take=add.filter(k=>!BCL.up.has(k)),old=new Set(BCL.rk),rows=[];
  for(const k of drop){BCL.rk.delete(k);for(const M of [BCL.conf,BCL.held])for(const x of [...M.keys()])if(x.startsWith('rec|'+k+'|'))M.delete(x);}
  for(const k of mine){BCL.rk.add(k);BCL.up.delete(k);}
  for(const k of take)BCL.rk.add(k);const ver=dbVer();
  const L=take.length?bclLocal():new Map();for(const [key,x] of L){if(!key.startsWith('rec|')||!take.includes(recKey(key)[0]))continue;const s=BCL.srv.get(key);if(!s||s.del||s.c!==x.c)rows.push([key,x.r]);}
  for(const k of hid)for(const id in recS(k)){const r=recRow(k,id);if(r)rows.push([bclKey(r),JSON.parse(JSON.stringify(r))]);}
  {const lo=recLoc([...take,...hid]);if(!BCL.pm.rr)rows.splice(0,rows.length,...recNoAmt(rows));if(lo.length&&!await bclBak({why:'kind',rows:lo,loc:1})){BCL.rk=old;BCL.rkQ=1;throw {dev:1,wait:600e3};}}
  if(rows.length&&!await bclBak({why:'kind',rows})){BCL.rk=old;BCL.rkQ=1;throw {dev:1,wait:600e3};}
  if(tok!==BCL.tok)throw BCL_STALE;if(rows.length&&!mine.length&&dbVer()!==ver){BCL.rk=old;BCL.rkQ=1;throw {swap:1};}   // 보관하는 사이에 입력함 → 바꾸지 않고 다시
  for(const k of take)recFill(k);for(const k of hid){recClr(k);BCL.recCh.add(k);BCL.putN++;}BCL.hid=new Set(hid);
  dbBump();BCL.n++;DB.bcl={n:BCL.n};BCL.rest=bclRestSig();await bclDevSave();await bclPersist();bclPaint();try{teamUI();}catch(e){}
  if(take.length)noticeMsg(tL(`${recNms(take)} 자료를 서버에서 함께 사용합니다.${rows.length?` 이 기기에만 있던 ${rows.length}건은 보관했습니다.`:''}`,`${recNms(take)}: now shared from the server.${rows.length?` ${rows.length} device-only records were kept aside.`:''}`),rows.length?1:0);
  if(drop.length)noticeMsg(tL(`${recNms(drop)} 자료는 다시 이 기기에 저장됩니다.`,`${recNms(drop)}: saved on this device again.`),1);}
/* 한 종류를 서버 자료로 채움: 서버에 없는 이 기기 기록은 빼고, 다른 것은 서버 값으로 */
function recFill(kind){const S=recS(kind);for(const k in S){if(recSkip(kind,k))continue;const s=BCL.srv.get('rec|'+kind+'|'+k);if(!s||s.del)delete S[k];}BCL.putN++;BCL.recCh.add(kind);
  for(const [key,s] of BCL.srv){if(s.del||!key.startsWith('rec|'+kind+'|'))continue;const k=recKey(key)[1],r=S[k]&&recRow(kind,k);if(r&&recCore(r)===s.c&&(rvOn()||mkcStable(recPick(S[k],RKM[kind]))===mkcStable(JSON.parse(s.c)[2]||{})))continue;recPut(key,s);}}   // 금액을 볼 수 없는 계정이면 화면에 남은 금액도 없앰
/* ── 메이커: 종류마다 시작 · 해제 ── how = mine(이 기기 자료로) · srv(서버에 있는 자료로) */
const RKB={busy:0,msg:''};
const recCnt=k=>{if(k==='bkg')return {l:salesCount().n,s:BKG.list?BKG.cnt||0:0};let l=0,s=0;for(const id in recS(k)){const r=recRow(k,id);if(r&&!r.body.del)l++;}for(const [key,x] of BCL.srv)if(!x.del&&key.startsWith('rec|'+k+'|')&&!JSON.parse(x.c)[1].del)s++;return {l,s};};
async function recSend(kind){if(kind==='bkg')return bkUp();   // 이 기기의 기록을 켜기 전에 올림 → 남은 것이 없으면 true
  const P='rec|'+kind+'|';for(const [key,s] of BCL.srv){if(s.del||!key.startsWith(P))continue;const k=recKey(key)[1];if(k in recS(kind))continue;   // 서버에만 있던 기록: 단체 · 부정기편은 휴지통으로, 메모 · 목표는 삭제
    if(kind==='grp'||kind==='chx'){if(JSON.parse(s.c)[1].del)continue;recPut(key,s);DB[kind][k].del=1;}else recS(kind)[k]=recG(kind)?{del:1,u:Date.now()}:kind==='memo'?{m:'',u:Date.now()}:{u:Date.now()};}
  BCL.up.add(kind);BCL.massOk=1;dbBump();clearTimeout(saveT);saveT=setTimeout(saveNow,50);const t0=Date.now();
  while(Date.now()-t0<600e3){await new Promise(r=>setTimeout(r,300));if(!bclLive()||!BCL.up.has(kind))return false;if([...BCL.held.keys(),...BCL.conf.keys()].some(k=>k.startsWith(P)))return false;
    if(!BCL.busy&&!BCL.out&&!saveT&&!SAVING){if(!bclDiff(bclLocal()).some(r=>r.tb==='rec'&&r.kind===kind))return true;if(BCL.off)return false;bclRun();}
    recDraw(tL(`${recNm(kind)} 자료를 등록하는 중입니다.`,`Registering: ${recNm(kind)}.`));}return false;}
async function recStart(kinds,how){if(RKB.busy||!bclLive())return;if(kinds.some(k=>RKM[k].length||recSc(k)==='rev'||k==='stc')&&(rvOn()||!BCL.pm.rw)){recDraw(rvOn()?tL('매출 암호 잠금을 사용하는 동안에는 금액이 있는 기록을 서버에서 함께 사용할 수 없습니다. 「팀 공유」에서 잠금을 해제한 후 다시 시작해 주세요.','Records with amounts cannot be shared from the server while the revenue password lock is on. Turn the lock off in “Team sharing” and start again.'):tL('매출 저장 권한이 필요합니다.','Permission to save revenue is required.'));return;}
  const C=REC_B().map(([id,ks,nm])=>{const h=ks.filter(k=>kinds.includes(k));return h.length?`${nm}${how==='srv'&&id==='bkg'?'':' '+h.reduce((a,k)=>a+recCnt(k)[how==='srv'?'s':'l'],0).toLocaleString()+tL('건','')}`:'';}).filter(Boolean).join(' · ');
  if(!await ask((how==='srv'?tL(`서버에 있는 자료(${C})로 시작하시겠습니까?`,`Start with the data on the server (${C})?`):tL(`이 기기의 자료(${C})를 서버에 등록하고 전 직원이 함께 사용하도록 하시겠습니까?`,`Register this device’s data (${C}) on the server and share it with everyone?`))+'\n'+tL('다른 기기에만 있는 기록은 그 기기에 보관됩니다.','Records found only on other devices are kept aside on those devices.')))return;
  RKB.busy=1;let msg='';recDraw();
  try{for(const k of kinds){if(how!=='srv'&&!await recSend(k)){const h=[...BCL.held].find(([x])=>x.startsWith('rec|'+k+'|'));msg=tL(`${recNm(k)} 자료를 모두 등록하지 못해 시작하지 않았습니다.`,`${recNm(k)}: not everything could be registered, so sharing was not started.`)+(h?' '+h[1]:'');BCL.up.delete(k);for(const M of [BCL.conf,BCL.held])for(const x of [...M.keys()])if(x.startsWith('rec|'+k+'|'))M.delete(x);await bclPersist();break;}
      const r=await gApi('POST','admin/bc/kind',{k,on:true});if(!r.ok){BCL.up.delete(k);msg=(SDL.lang!=='en'&&r.err)||tL('시작하지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not start. Please try again shortly.');break;}
      BCL.rkS=r.rk;BCL.rkQ=1;bclKick(20);for(let i=0;i<100&&!BCL.rk.has(k);i++)await new Promise(x=>setTimeout(x,200));}
    if(!msg)msg=tL('전 직원이 함께 사용하기 시작했습니다. 다른 직원의 화면에는 다음 동기화 때 반영됩니다.','Sharing has started. Other screens update at the next sync.');
  }catch(e){msg=tL('시작하지 못했습니다. 잠시 후 다시 시도해 주세요.','Could not start. Please try again shortly.');try{console.error('rec',e);}catch(x){}}
  finally{RKB.busy=0;bclKick(50);bclChip();recDraw(msg);}}
async function recStop(ks){const nm=recNms(ks);if(RKB.busy||!await ask(tL(`${nm} 자료의 서버 사용을 해제하시겠습니까? 이후 변경은 각 기기에만 저장됩니다. 서버에 있는 자료는 삭제하지 않습니다.`,`Stop sharing ${nm} from the server? Later changes are saved on each device only. The data on the server is not deleted.`)))return;
  RKB.busy=1;recDraw();let bad='';for(const k of ks){const r=await gApi('POST','admin/bc/kind',{k,on:false});if(!r.ok){bad=(SDL.lang!=='en'&&r.err)||tL('해제하지 못했습니다.','Could not stop sharing.');break;}BCL.rkS=r.rk;BCL.rkQ=1;}RKB.busy=0;if(!bad){bclKick(20);for(let i=0;i<50&&ks.some(k=>BCL.rk.has(k));i++)await new Promise(x=>setTimeout(x,200));}recDraw(bad);}
function recDraw(note){const el=$('bclDlgR');if(!el||!BCL.pm)return;if(BCL.pm.mk&&BCL.pm.cr&&!BKG.list&&!BKG.lq&&bclLive()){BKG.lq=1;bkList().then(()=>recDraw(),()=>{}).finally(()=>{BKG.lq=0;});}if(note!==undefined)RKB.msg=note;if(!bclLive()&&!RKB.busy){el.innerHTML='';return;}const mk=!!BCL.pm.mk,dis=RKB.busy?' disabled':'',b=(k,t,x)=>`<button type="button" class="btn sm" data-rkb="${k}" data-k="${x}"${dis}>${t}</button>`;
  if(!mk&&!BCL.rk.size){el.innerHTML='';return;}
  /* 묶음마다 한 줄. 일부만 켜진 묶음(시작하다 끊긴 때)은 남은 종류를 시작하는 단추를 함께 보임 */
  const B=REC_B().map(([id,ks,nm])=>{const on=ks.filter(k=>BCL.rk.has(k)),off=ks.filter(k=>!BCL.rk.has(k)&&recRd(k)),N=Object.fromEntries(ks.map(k=>[k,recCnt(k)])),sum=(L,f)=>L.reduce((a,k)=>a+N[k][f],0);return {id,ks,nm,on,off,l:sum(ks,'l'),s:sum(off,'s')};}),one=B.filter(x=>x.off.length&&!x.s);
  el.innerHTML=`<h4>${tL('함께 사용하는 기록','Shared records')}</h4>${RKB.msg?`<p class="msg" role="status">${esc(RKB.msg)}</p>`:''}<ul class="bcldl">${mk&&one.length>1?`<li><p>${tL(`시작하지 않은 ${one.length}종류를 이 기기의 자료로 한 번에 시작할 수 있습니다.`,`You can start the remaining ${one.length} types at once with this device’s data.`)}</p><div class="bclbt">${b('mine',tL('모두 시작','Start all'),one.flatMap(x=>x.off).join(','))}</div></li>`:''}${B.filter(x=>mk||x.on.length).map(x=>{const all=x.on.length===x.ks.length,part=x.on.length&&!all&&mk,off=x.off.join(',');
    return `<li><p><b>${x.nm}</b> · ${part?tL(`일부만 서버에서 함께 사용 중(${x.on.length} / ${x.ks.length})`,`Partly shared (${x.on.length} of ${x.ks.length})`):x.on.length?tL(`서버에서 함께 사용 중 · ${x.l.toLocaleString()}건`,`Shared from the server · ${x.l.toLocaleString()}`):tL(`기기마다 저장 · 이 기기 ${x.l.toLocaleString()}건${x.s?x.id==='bkg'?' · 서버에 자료 있음':` · 서버 ${x.s}건`:''}`,`Saved on each device · ${x.l.toLocaleString()} here${x.s?x.id==='bkg'?' · data on the server':` · ${x.s} on the server`:''}`)}</p>${!mk?'':`<div class="bclbt">${x.off.length?x.s?b('srv',tL('서버 자료로 시작','Start with server data'),off)+b('mine',tL('이 기기 자료로 시작','Start with this device’s data'),off):b('mine',tL('서버에서 사용 시작','Start sharing'),off):''}${x.on.length?b('off',tL('서버 사용 해제','Stop sharing'),x.on.join(',')):''}</div>`}</li>`;}).join('')}</ul>`;}
async function recBtn(t){const ks=t.dataset.k.split(',').filter(k=>RKA.includes(k));if(!ks.length)return;if(t.dataset.rkb==='off')await recStop(ks);else await recStart(ks,t.dataset.rkb);}
/* ── 확인 필요 항목의 표시 ── */
const REC_F=()=>({m:tL('메모','Note'),nm:tL('이름','Name'),ty:tL('종류','Type'),fn:tL('편명','Flight'),fr:tL('출발','From'),to:tL('도착','To'),f:tL('시작일','Start date'),t:tL('종료일','End date'),ef:tL('시작일','Start date'),et:tL('종료일','End date'),dow:tL('요일','Days'),s:tL('좌석','Seats'),ok:tL('명단','Name list'),st:tL('단계','Stage'),ag:tL('거래처','Agency'),pic:tL('담당','Owner'),
  tl:tL('명단 마감(출발 전 일수)','Name list due (days before)'),dq:tL('견적 회신 기한','Quote due'),dp:tL('계약금 입금 기한','Deposit due'),dn:tL('명단 마감일','Name list due'),dt:tL('발권 기한','Ticketing due'),r:tL('오는 편 날짜','Return date'),rfn:tL('오는 편','Return flight'),rfr:tL('오는 편 출발','Return from'),rto:tL('오는 편 도착','Return to'),itg:tL('목표 인원','Target pax'),ifc:tL('무료 좌석 기준','Free seat rule'),tk:tL('발권 인원','Ticketed pax'),memo:tL('메모','Note'),ov:tL('날짜별 변경','Changes by date'),
  fare:tL('단체 운임(원)','Group fare (KRW)'),irb:tL('1인 지원금(원)','Incentive per pax (KRW)'),camt:tL('편당 계약 금액(원)','Contract amount per flight (KRW)'),dep:tL('출발 시각','Departure'),arr:tL('도착 시각','Arrival'),cn:tL('계약처','Client'),cs:tL('계약 좌석','Contract seats'),cst:tL('상태','Status'),kind:tL('구분','Category'),fp:tL('페리 목적','Ferry purpose'),fcc:tL('객실 편성','Cabin crew'),lf:tL('목표 탑승률(%)','Target load factor (%)'),pax:tL('목표 여객','Target pax'),rev:tL('목표 매출(원)','Target revenue (KRW)'),del:tL('삭제','Deleted')});
/* 기획 · 운송 · 경영 기록의 칸 이름(같은 칸 이름이 종류마다 다른 뜻이라 따로) */
const RECGF=()=>({sn:tL('시즌','Season'),ap:tL('공항','Airport'),ad:tL('구분','Arr/Dep'),fn:tL('편명','Flight'),od:tL('상대 공항','Other airport'),tm:tL('시각','Time'),ot:tL('조정안 시각','Offered time'),dow:tL('요일','Days'),ef:tL('시작일','Start date'),et:tL('종료일','End date'),st:tL('상태','Status'),h:tL('기득권','Historic'),rq:tL('신청일','Requested'),memo:tL('메모','Note'),src:tL('출처','Source'),chk:tL('확인일','Checked on'),pos:tL('위치','Position'),r:tL('구분별 거리','Ranges'),mg:tL('항로 여유율(%)','Route margin (%)'),
  spd:tL('속도','Speed'),add:tL('추가 시간(분)','Extra minutes'),fr:tL('출발','From'),to:tL('도착','To'),d:tL('날짜','Date'),cr:tL('항공사','Airline'),p:tL('운임','Fare'),cur:tL('통화','Currency'),bag:tL('수하물','Baggage'),tr:tL('여정','Trip'),ck:tL('조회일','Checked on'),ls:tL('남은 좌석','Seats left'),pts:tL('조사 시점','Survey points'),rts:tL('노선','Routes'),ym:tL('월','Month'),ag:tL('여행사','Agency'),cd:tL('코드','Code'),rt:tL('노선','Route'),pax:tL('인원','Pax'),rev:tL('매출(원)','Revenue (KRW)'),v:tL('값','Value'),t:tL('내용','Text'),s:tL('좌석','Seats'),all:tL('모든 노선','All routes'),
  dc:tL('지연 코드','Delay codes'),rm:tL('비고','Remarks'),atd:tL('실제 출발','Actual departure'),ata:tL('실제 도착','Actual arrival'),sc:tL('셀프 체크인','Self check-in'),ty:tL('종류','Type'),stt:tL('상태','Status'),ct:tL('내용','Details'),act:tL('조치','Action'),req:tL('메모','Note'),nm:tL('이름','Name'),cat:tL('구분','Category'),cyc:tL('주기','Frequency'),dom:tL('기준일','Day'),mon:tL('기준 월','Month'),dt:tL('날짜','Date'),lead:tL('알림(일 전)','Reminder (days before)'),who:tL('담당','Owner'),stn:tL('대상 지점','Station'),from:tL('적용 시작일','Applies from'),at:tL('처리 시각','Recorded at'),kd:tL('종류','Type'),par:tL('상위 조직','Parent unit'),ord:tL('순서','Order'),nx:tL('승계 조직','Successor units'),c:tL('마감','Closed'),smp:tL('예시','Sample')});
const recTr=t=>SDL.lang==='en'&&i18nT(t)||t;   // 기본 계정 · 판매 보고 항목 이름은 영어 화면에서 번역
const recFn=(k,kind)=>{if(!recG(kind))return REC_F()[k]||k;const a=k.split('.'),G=RECGF();if(kind==='bdg'&&a.length===3){const x=accList().find(y=>y.id===a[1]);return recTr(x?x.nm:a[1])+' '+tL(`${+a[2]+1}월`,`month ${+a[2]+1}`);}
  if(kind==='dsr'&&a.length===3){const x=dsrItems().find(y=>y.id===a[1]);return recTr(x?x.nm:a[1])+' '+(a[2]==='0'?tL('건수','count'):tL('금액','amount'));}
  if(kind==='apx'&&a[0]==='f'){const x=APF.find(y=>y[0]===a[1]);return x?recTr(x[1]):a[1];}return [kind==='irr'&&a[0]==='st'?tL('지점','Station'):G[a[0]]||a[0],...a.slice(1)].join(' ');};
const REC_EN={B:'Block',I:'Incentive',G:'Group',X:'Non-scheduled',C:'Charter',F:'Ferry',inq:'Inquiry',quo:'Quote',cnf:'Confirmed',nam:'Name list',tkt:'Ticketed',cxl:'Cancelled'};
function recVal(kind,k,v){if(v===undefined||v===null||v==='')return '–';const en=SDL.lang==='en';
  if(recG(kind)){if(typeof v==='number')return v.toLocaleString();if(typeof v!=='object')return String(v);const L=x=>x&&typeof x==='object'?Object.values(x).map(L).filter(y=>y!=='').join(' '):x==null?'':String(x),t=(Array.isArray(v)?v:Object.entries(v)).map(L).join(', ');return t.length>160?t.slice(0,160)+'…':t||'–';}
  if(k==='dep'||k==='arr')return mmToClock(v);if(k==='ok')return v?'OK':tL('명단 없음','No name list');if(k==='del'||k==='fcc')return v?tL('예','Yes'):tL('아니요','No');if(k==='cst')return v==='Q'?tL('협의 중','Under discussion'):tL('확정','Confirmed');
  if(k==='st')return en?REC_EN[v]||v:GPN[v]||v;if(kind==='grp'&&k==='ty')return en?REC_EN[v]||v:GTY[v]||v;if(kind==='chx'&&k==='kind')return en?REC_EN[v]||v:KIND[v]||v;if(kind==='chx'&&k==='ty')return PTY[v]||v;if(kind==='chx'&&k==='fp')return en?v:FERP[v]||v;
  if(k==='ov')return tL(`${Object.keys(v).length}일`,`${Object.keys(v).length} days`);if(typeof v==='number')return num(v);return typeof v==='object'?mkcStable(v):String(v);}
/* 칸별 값(비교 표) — 화면에 뜻이 없는 연결 번호는 뺌 */
function recFlat(c,kind){if(recG(kind)){const [,b,a]=JSON.parse(c),o={},w=(x,p,d)=>{for(const k in x){const v=x[k],q=p?p+'.'+k:k;if(!p&&(k==='id'||k==='sv'))continue;if(kind==='apx'&&p&&PO(v)&&'v' in v&&'u' in v)o[q]=v.v;else if(PO(v)&&d<3||Array.isArray(v)&&(kind==='bdg'||kind==='dsr')&&p)w(v,q,d+1);else o[q]=v;}};w(Object.assign({},b,a||{}),'',0);return o;}
  const [,b,a]=JSON.parse(c),o=Object.assign({},b,a||{});for(const f of ['id','sn','src','stn','rt','pid','leg'])delete o[f];return o;}
function recLabel(key){if(key.startsWith('rec|bkg|'))return bkLabel(key);const [kind,k]=recKey(key),s=BCL.srv.get(key),v=recS(kind)[k]||(s&&!s.del?JSON.parse(s.c)[1]:{}),nm=`<b>${recNm(kind)}</b>`;
  if(recG(kind)){const w=recS(kind)[k]&&!recS(kind)[k].del?recS(kind)[k]:v||{},t={slt:[w.ap,w.fn,w.sn],rts:[(w.fr||'')+'–'+(w.to||'')],far:[(w.fr||'')+'–'+(w.to||''),w.d,w.cr],agy:[w.ym,w.ag],irr:[w.st,w.d,w.fn],rtk:[w.nm,w.stn],org:[w.nm]}[kind];
    if(kind==='bdg'){const a=k.split('|');return `${nm} · ${esc(orgNm(a[0]))} · ${esc(a[1]||'')}`;}if(kind==='rtd'){const i=k.lastIndexOf('|'),x=DB.rtk[k.slice(0,i)];return `${nm} · ${esc(x&&x.nm||'')} · ${esc(k.slice(i+1))}`;}
    return `${nm} · ${(t?t.filter(Boolean):k.split('|').filter(Boolean)).map(esc).join(' · ')}`;}
  if(kind==='memo')return `${nm} · ${k.split('|').map(esc).join(' · ')}`;if(kind==='tgt'){const a=k.split('|');return `${nm} · ${esc(a[0])} · ${esc(a[1]||'')}`;}
  return `${nm} · ${kind==='grp'?esc(v.nm||'')+' · ':''}${esc(v.fn||'')} · ${esc((kind==='chx'?v.ef:v.f)||'')}`;}
SRVRECF=recShare;SRVDENY=recDeny;
window.__rec={recOn,recCan,recKinds,recStart,recStop,recMerge,recRow,recCnt,recLocal,recTok,recNames:()=>[...RKA.map(recNm),...REC_B().map(x=>x[2]),...Object.values(RECGF()),...ACC0.map(x=>recFn('v.'+x.id+'.0','bdg')),...DSR0.map(x=>recFn('v.'+x.id+'.1','dsr')),...APF.map(x=>recFn('f.'+x[0],'apx'))]};
