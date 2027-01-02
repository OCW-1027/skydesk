/* 시장 분석 — 2024년 9월 이후 이어 가기
   ① 공개 자료 가져오기: 인천공항 「항공사별 노선별 운송실적」 CSV · 항공정보포털 상세조회 엑셀(xlsx/CSV/복사)
      → 항공사 × 노선 × 월의 운항 · 탑승객을 받아, 기본 자료가 끝난 다음 달부터 「추정」 구간으로 붙임
   ② 공급석 추정표(CFG): 편당 공급석 = 수동(노선) > 수동(항공사 · 모든 노선) > 노선 실적 > 수동(항공사) > 항공사 평균
      노선 실적 · 항공사 평균은 기본 자료 마지막 12개월로 자동 계산.  © ac-note.com */
const MKE_N={1:'노선 실적',2:'항공사 평균',3:'수동 입력',4:'근거 없음',5:'실측 운항',6:'실측(일수 환산)',7:'실측 반영',8:'같은 도착지',9:'소형기 평균',10:'기재 패턴'};
// 2글자(IATA) 항공사 → 3글자(ICAO). 자료에 3글자가 없을 때만 씀
const MKIATA={KE:'KAL',OZ:'AAR','7C':'JJA',LJ:'JNA',BX:'ABL',TW:'TWB',ZE:'ESR',RS:'ASV',YP:'APZ',RF:'EOK','4V':'FGW',KJ:'AIH',NH:'ANA',JL:'JAL',MM:'APJ',GK:'JJP',BC:'SKY',
  CA:'CCA',MU:'CES',CZ:'CSN',HO:'DKH',SC:'CDG',ZH:'CSZ','3U':'CSC',MF:'CXA',FM:'CSH',HU:'CHH','9C':'CQH',CX:'CPA',UO:'HKE',HX:'CRK',NX:'AMU',CI:'CAL',BR:'EVA',IT:'TTW',JX:'SJX',
  VN:'HVN',VJ:'VJC',QH:'BAV',PR:'PAL','5J':'CEB',Z2:'APG',TG:'THA',TR:'TGW',SQ:'SIA',MH:'MAS',AK:'AXM',D7:'XAX',GA:'GIA',OD:'MXD',KC:'KZR',OM:'MGL',HY:'UZB',SU:'AFL',
  DL:'DAL',UA:'UAL',AA:'AAL',AC:'ACA',HA:'HAL',AS:'ASA',AF:'AFR',KL:'KLM',LH:'DLH',BA:'BAW',AY:'FIN',LO:'LOT',TK:'THY',EK:'UAE',QR:'QTR',EY:'ETD',ET:'ETH',QF:'QFA',NZ:'ANZ',
  FX:'FDX','5X':'UPS',PO:'PAC',CK:'CKK',GTI:'GTI'};
const MKP={dlg:null,raw:null,cols:[],map:null,src:'',prev:null};

/* ---------- 파일 읽기: CSV(UTF-8 · EUC-KR) · 탭 · xlsx ---------- */
function mkpDecode(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf).replace(/^﻿/,'');}catch(e){try{return new TextDecoder('euc-kr').decode(buf);}catch(e2){return new TextDecoder().decode(buf);}}}
function mkpCsv(txt){const sep=(txt.split('\n',5).join('\n').match(/\t/g)||[]).length>(txt.split('\n',5).join('\n').match(/,/g)||[]).length/2?'\t':',';
  const out=[];let row=[],cur='',q=false,ln=1,lnN=1;for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else{if(c==='\n')lnN++;cur+=c;}continue;}
    if(c==='"'){q=true;continue;}if(c===sep){row.push(cur);cur='';continue;}
    if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(cur);cur='';if(row.some(x=>x.trim()!==''))out.push(Object.assign(row,{ln}));row=[];ln=lnN+1;lnN++;continue;}cur+=c;}
  row.push(cur);if(row.some(x=>x.trim()!==''))out.push(Object.assign(row,{ln}));return out;}   /* W519-05: 각 줄에 원래 행 번호(ln) */
async function mkpInflate(u8){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}
window.__mkp={xlsx:b=>mkpXlsx(b),csv:t=>mkpCsv(t)};   /* 시험용: 파일 읽기(원래 줄 번호) 확인 */
async function mkpXlsx(buf){const u=new Uint8Array(buf),dv=new DataView(buf);let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break;}}
  if(e<0)throw new Error('xlsx 파일을 읽지 못했습니다(압축 구조 없음). 옛 .xls 파일이면 엑셀에서 CSV로 저장하거나 표를 복사해 붙여넣어 주세요.');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const ent={};const td=new TextDecoder();
  for(let k=0;k<n;k++){const meth=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);ent[td.decode(u.subarray(p+46,p+46+nl))]={meth,cs,off};p+=46+nl+xl+cl;}
  const get=async nm=>{const x=ent[nm];if(!x)return null;const ln=dv.getUint16(x.off+26,true),le=dv.getUint16(x.off+28,true),st=x.off+30+ln+le,d=u.subarray(st,st+x.cs);return td.decode(x.meth===8?await mkpInflate(d):d);};
  const P=s=>new DOMParser().parseFromString(s,'application/xml');
  let sheet='xl/worksheets/sheet1.xml';try{const wb=P(await get('xl/workbook.xml')),rel=P(await get('xl/_rels/workbook.xml.rels'));const s1=wb.getElementsByTagName('sheet')[0];
    const rid=s1&&(s1.getAttribute('r:id')||s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));
    const r=[...rel.getElementsByTagName('Relationship')].find(x=>x.getAttribute('Id')===rid);if(r){let t=r.getAttribute('Target');t=t.replace(/^\//,'');sheet=t.startsWith('xl/')?t:'xl/'+t;}}catch(err){}
  const ss=[];const sx=await get('xl/sharedStrings.xml');if(sx){const d=P(sx);[...d.getElementsByTagName('si')].forEach(si=>ss.push([...si.getElementsByTagName('t')].map(t=>t.textContent).join('')));}
  const sh=await get(sheet);if(!sh)throw new Error('첫 번째 시트를 찾지 못했습니다.');
  const rows=[];const colN=s=>{let v=0;for(const ch of s.replace(/\d+/g,''))v=v*26+ch.charCodeAt(0)-64;return v-1;};
  // 큰 시트도 빠르게: 정규식으로 셀만 읽음
  const reRow=/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g,reC=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let m;
  while((m=reRow.exec(sh))){if(m[2]==null)continue;   /* W522-06: 값 없는 자체 닫힘 행(<row r="3" ht="22"/>)은 건너뜀 — 다음 행 번호를 먹지 않게 */const r=[],rn=+((/\br="(\d+)"/.exec(m[1])||[])[1]||0);let c;reC.lastIndex=0;while((c=reC.exec(m[2]))){const at=c[1],ref=(/r="([A-Z]+)\d*"/.exec(at)||[])[1],t=(/t="(\w+)"/.exec(at)||[])[1],body=c[2]||'';
      let v=(/<v>([\s\S]*?)<\/v>/.exec(body)||[])[1];if(t==='s')v=ss[+v];else if(t==='inlineStr')v=(body.match(/<t[^>]*>([\s\S]*?)<\/t>/g)||[]).map(x=>x.replace(/<[^>]+>/g,'')).join('');
      if(v==null)v='';v=String(v).replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
      const ci=ref?colN(ref):r.length;while(r.length<ci)r.push('');r[ci]=v;}
    if(r.some(x=>String(x).trim()!==''))rows.push(Object.assign(r.map(x=>String(x)),{ln:rn||rows.length+1}));}
  return rows;}

/* ---------- 열 알아보기 ---------- */
const mkpN=s=>String(s||'').replace(/[\s()\[\]·_\-./]/g,'').toLowerCase();
function mkpGuess(rows){let hi=0,best=-1;for(let i=0;i<Math.min(15,rows.length);i++){const sc=rows[i].filter(c=>/(년|월|항공사|공항|운항|여객|유임|승객|노선|출발|도착|기간)/.test(c)).length;if(sc>best){best=sc;hi=i;}}
  const H=rows[hi].map(x=>String(x).trim()),body=rows.slice(hi+1,hi+400),N=H.map(mkpN);
  const vals=j=>body.map(r=>String(r[j]||'').trim()).filter(Boolean);
  const share=(j,re)=>{const v=vals(j);return v.length?v.filter(x=>re.test(x)).length/v.length:0;};
  const num=j=>share(j,/^-?[\d,]+(\.\d+)?$/)>.8;
  const find=(re,ok)=>N.findIndex((n,j)=>re.test(n)&&(!ok||ok(j)));
  const M={hi,H,y:-1,m:-1,ym:-1,dep:-1,arr:-1,ap:-1,al:-1,kind:-1,io:-1,f:-1,pax:[]};
  M.y=find(/^(년도|연도|년|year)$/);if(M.y<0)M.y=find(/(년도|연도)/,j=>share(j,/^\d{2,4}(년)?$/)>.8);
  M.m=find(/^(월|month)$/);if(M.m<0)M.m=find(/^월/,j=>share(j,/^\d{1,2}(월)?$/)>.8);
  if(M.y<0||M.m<0)M.ym=find(/(년월|기간|일자|날짜|yyyymm|월별)/,j=>share(j,/^\d{4}\D{0,3}\d{1,2}/)>.6);
  M.dep=find(/(출발공항|출발지|출발공항코드)/);M.arr=find(/(도착공항|도착지|도착공항코드)/);
  // 상대 공항: 3글자 코드가 많은 열 우선
  const apC=N.map((n,j)=>/(공항|노선|도시|목적지)/.test(n)&&j!==M.dep&&j!==M.arr?j:-1).filter(j=>j>=0);
  const apS=j=>share(j,/^[A-Z]{3}$/)*10+(/공항/.test(N[j])?2:0)-(/^(노선|지역|국가)$/.test(N[j])?3:0);
  M.ap=apC.sort((a,b)=>apS(b)-apS(a))[0];if(M.ap==null)M.ap=-1;if(M.dep>=0&&M.arr>=0)M.ap=-1;
  const alC=N.map((n,j)=>/항공사|airline|carrier/.test(n)?j:-1).filter(j=>j>=0);
  M.al=alC.sort((a,b)=>(share(b,/^[A-Z]{3}$/)*2+share(b,/^[A-Z0-9]{2}$/))-(share(a,/^[A-Z]{3}$/)*2+share(a,/^[A-Z0-9]{2}$/)))[0];if(M.al==null)M.al=-1;
  M.kind=find(/(여객화물|화물구분|운송구분|여객구분)/);if(M.kind<0)M.kind=N.findIndex((n,j)=>share(j,/^(여객|화물)/)>.9);
  M.io=find(/(국제국내|국내국제|국제선국내선)/);if(M.io<0)M.io=N.findIndex((n,j)=>share(j,/^(국제|국내)/)>.9&&j!==M.kind);
  M.f=find(/^운항(편|횟수|편수)?$/,num);if(M.f<0)M.f=find(/운항/,num);
  const pc=N.map((n,j)=>/(유임|무임|환승|여객|승객|인원|passenger)/.test(n)&&num(j)&&j!==M.f?j:-1).filter(j=>j>=0);
  const pick=pc.filter(j=>/유임|무임/.test(N[j]));M.pax=pick.length?pick:pc.filter(j=>!/환승/.test(N[j])).slice(0,1);
  M.cand=pc;return M;}

/* ---------- 줄 → 항공사 × 노선 × 월 ---------- */
function mkpAlMap(){if(MKP.alN)return MKP.alN;const R={};Object.keys(MKAL).forEach(c=>{R[mkpN(MKAL[c][0]).replace(/항공$/,'')]=c;R[mkpN(MKAL[c][0])]=c;});return MKP.alN=R;}
function mkpApMap(){if(MKP.apN)return MKP.apN;const R={};const add=(nm,c)=>{if(!nm)return;const k=mkpN(nm);if(k&&!R[k])R[k]=c;const k2=mkpN(String(nm).replace(/\(.*?\)/g,''));if(k2&&!R[k2])R[k2]=c;};
  (GEO.apt||'').split('\n').forEach(l=>{const f=l.split('\t');if(f.length>4)add(f[4],f[0]);});Object.keys(MKNM).forEach(c=>add(MKNM[c],c));Object.keys(MKXA).forEach(c=>add(MKXA[c][1],c));
  Object.keys(APT).forEach(c=>add(APT[c][0],c));Object.keys(STN0).forEach(c=>add(STN0[c][0],c));return MKP.apN=R;}
function mkpParse(rows,M,opt){const kr=new Set((MK.d?MK.d.O:[]).concat(Object.keys(STN0).filter(c=>STN0[c][2]===1)));
  const isKr=c=>kr.has(c)||(mkGeo(c).cty==='KR');const alN=mkpAlMap(),apN=mkpApMap();
  const unAl={},unAp={},agg=new Map();let nRow=0,nSkip=0,months=new Set();
  const nv=v=>{const x=parseFloat(String(v||'').replace(/,/g,''));return isFinite(x)?x:0;};
  const apOf=v=>{v=String(v||'').trim();const u=v.toUpperCase();if(/^[A-Z]{3}$/.test(u))return u;const m=/\(([A-Z]{3})\)/.exec(u);if(m)return m[1];const k=apN[mkpN(v)]||apN[mkpN(v.replace(/\(.*?\)/g,''))];if(k)return k;if(v)unAp[v]=(unAp[v]||0)+1;return '';};
  const alOf=v=>{v=String(v||'').trim();const u=v.toUpperCase();if(/^[A-Z]{3}$/.test(u))return u;if(/^[A-Z0-9]{2}$/.test(u)&&MKIATA[u])return MKIATA[u];const k=alN[mkpN(v).replace(/\(주\)|주식회사/g,'')]||alN[mkpN(v).replace(/\(주\)|주식회사|항공$/g,'')];if(k)return k;if(v)unAl[v]=(unAl[v]||0)+1;return v?u.slice(0,12):'';};
  for(let i=M.hi+1;i<rows.length;i++){const r=rows[i];let y,m;
    if(M.ym>=0){const s=String(r[M.ym]||'');const mm=/(\d{4})\D{0,3}(\d{1,2})/.exec(s);if(!mm){nSkip++;continue;}y=+mm[1];m=+mm[2];}
    else{y=parseInt(String(r[M.y]||'').replace(/\D/g,''),10);m=parseInt(String(r[M.m]||'').replace(/\D/g,''),10);if(y<100)y+=2000;}
    if(!(y>=2013&&y<=2100&&m>=1&&m<=12)){nSkip++;continue;}
    if(M.io>=0&&opt.intlOnly&&/국내/.test(String(r[M.io])))continue;
    const cargo=M.kind>=0&&/화물/.test(String(r[M.kind]));
    const al=M.al>=0?alOf(r[M.al]):'';if(!al){nSkip++;continue;}
    let o='',d='';
    if(M.dep>=0&&M.arr>=0){const a=apOf(r[M.dep]),b=apOf(r[M.arr]);if(!a||!b){nSkip++;continue;}
      if(isKr(a)&&isKr(b)){o=a<b?a:b;d=a<b?b:a;}else if(isKr(a)){o=a;d=b;}else if(isKr(b)){o=b;d=a;}else{nSkip++;continue;}}
    else{const b=M.ap>=0?apOf(r[M.ap]):'';if(!b){nSkip++;continue;}const a=opt.kr;if(isKr(b)){if(b===a){nSkip++;continue;}o=a<b?a:b;d=a<b?b:a;}else{o=a;d=b;}}
    const ym=(y-2013)*12+m-1,f=M.f>=0?nv(r[M.f]):0,p=cargo?0:M.pax.reduce((s,j)=>s+nv(r[j]),0);
    const k=o+'|'+d+'|'+al+'|'+ym;let v=agg.get(k);if(!v){v=[o,d,al,ym,0,0,0];agg.set(k,v);}v[4]+=f;if(!cargo)v[5]+=f;v[6]+=p;nRow++;months.add(ym);}
  const out=[...agg.values()].map(v=>[v[0],v[1],v[2],v[3],Math.round(v[4]),Math.round(v[5]),Math.round(v[6])]);
  return {rows:out,nRow,nSkip,months:[...months].sort((a,b)=>a-b),unAl,unAp,orgs:[...new Set(out.map(r=>r[0]))].sort()};}

/* ---------- 겹치는 달 비교(정의 맞추기) ---------- */
function mkpOverlap(P){const D=MK.d;if(!D)return null;const bm=D.baseMx,om=new Set(P.months.filter(y=>y<=bm)),orgs=new Set(P.orgs);if(!om.size)return null;
  let bf=0,bp=0,pf=0,pp=0;const okR=new Set();P.rows.forEach(r=>{if(om.has(r[3])){pf+=r[4];pp+=r[6];okR.add(r[0]+'|'+r[1]);}});
  for(let i=0;i<D.pubAt;i++){if(!om.has(D.ym[i])||!orgs.has(D.O[D.o[i]]))continue;if(!okR.has(D.O[D.o[i]]+'|'+D.D[D.d[i]]))continue;bf+=D.f[i];if(D.p[i]>0)bp+=D.p[i];}
  return {months:[...om].sort((a,b)=>a-b),bf,bp,pf,pp,k:pp>0&&bp>0?bp/pp:1};}

/* ---------- 대화 상자 ---------- */
function mkpOpen(){let g=$('mkpDlg');if(!g){g=document.createElement('div');g.className='gdlg';g.id='mkpDlg';g.hidden=true;g.innerHTML='<div class="gbox mkpbox" role="dialog" aria-label="공개 자료 가져오기"></div>';document.body.appendChild(g);
    g.addEventListener('click',e=>{if(e.target===g)g.hidden=true;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!g.hidden){e.stopImmediatePropagation();g.hidden=true;}},true);}
  MKP.raw=null;MKP.map=null;MKP.prev=null;g.hidden=false;mkpDraw();}
async function mkpStored(){try{return (await Store.get('mktPub'))||{list:[]};}catch(e){return {list:[]};}}
async function mkpDraw(){const box=document.querySelector('#mkpDlg .gbox');if(!box)return;const st=await mkpStored(),D=MK.d;
  const opt=(v,t,s)=>`<option value="${esc(String(v))}"${s?' selected':''}>${esc(t)}</option>`;
  const colSel=(id,v)=>`<select id="${id}">${opt(-1,'(없음)',v<0)}${(MKP.map?MKP.map.H:[]).map((h,j)=>opt(j,`${String.fromCharCode(65+(j%26))}${j>=26?Math.floor(j/26):''} · ${h||'(빈 제목)'}`,v===j)).join('')}</select>`;
  let h=`<div class="ghead"><b>공개 자료 가져오기 — ${D?mkYm(D.baseMx+1):'2024-09'} 이후 이어 붙이기</b><span class="hbtn"><button class="btn pri" id="mkpX">닫기</button></span></div><div class="mkpin">
  <p class="msg">기본 자료는 <b>${D?mkYm(D.baseMx):'2024-08'}</b>까지입니다. ${D&&D.cut==null&&MK.pubB?tL(`실적 파일 기준이라 내장 항공포털 실적(${MK.pubB.from} ~ ${MK.pubB.to})은 실적 파일과 겹쳐 「항공포털과 비교」에서 나란히 보고, 화면에는 실적 파일 끝 달 뒤 달만 이어 붙입니다`,`Because the actual file is used, the built-in Air Portal data (${MK.pubB.from} ~ ${MK.pubB.to}) overlaps it and is shown side by side in "Compare with air portal"; only months after the end of the actual file are added to the screens`):tL(`그 뒤 ${MK.pubB?MK.pubB.from+' ~ '+MK.pubB.to:'2024-09 ~ 2026-10'}은 항공포털 실적(운항 · 탑승객)이 프로그램에 들어 있고`,`Air Portal data (flights, passengers) for ${MK.pubB?MK.pubB.from+' ~ '+MK.pubB.to:'2024-09 ~ 2026-10'} is built in`)}${MK.pubS?tL(`, ${MK.pubS.from} ~ ${MK.pubS.to}는 매일 받는 항공포털 일자별 실적을 월로 합쳐 자동으로 이어 붙였습니다(다 찬 달만)`,`, and ${MK.pubS.from} ~ ${MK.pubS.to} was added automatically from daily Air Portal data (complete months only)`):''}${MK.pubSHold?` · <b>${MK.pubSHold.map(h=>h.m+(h.none?tL('은 수집 목록에 없어 보류',' on hold (not in the collection list)'):h.fail?tL('은 받지 못해 보류',' on hold (not received)'):h.zero?tL('은 여객 값이 없어 보류',' on hold (no passenger figures)'):tL('은 '+h.need+'일 중 '+h.have+'일만 수집되어 보류',' on hold ('+h.have+' of '+h.need+' days collected)'))).join(', ')}</b>(누락된 날짜가 수집되거나 다시 받으면 자동으로 반영됩니다)${MK.pubSHold.filter(h=>h.have>0&&!h.zero&&!h.none&&!h.fail).map(h=>` <button class="btn" data-pubadd="${esc(h.m)}" data-have="${h.have}" data-need="${h.need}" title="있는 날 합계 × ${h.need} ÷ ${h.have} — 추정. 그 달 자료가 모두 모이면 실제 자료로 자동으로 변경됩니다. 선택은 팀 공유 폴더로 함께 공유">${esc(h.m)} ${h.have}일 자료를 한 달로 환산해 추가</button>`).join('')}`:''}${MK.pubSEst?` · <b>${MK.pubSEst.map(e=>e.m+tL('은 '+e.need+'일 중 '+e.have+'일 자료를 한 달로 환산해 추가함(추정)',' added, scaling '+e.have+' of '+e.need+' days to a month (estimate)')).join(', ')}</b>(그 달 자료가 모두 모이면 실제 자료로 자동으로 변경됩니다)${MK.pubSEst.map(e=>` <button class="btn" data-pubdel="${esc(e.m)}">${esc(e.m)} 추가 취소</button>`).join('')}`:''}${(()=>{const S=MK.pubSStale||[],lf=S.includes('목록'),ms=S.filter(m=>m!=='목록'),used=lf&&!!MK.pubS;   /* 3.44.4(S44-06): 목록 실패와 보관 월 사용을 나눔 — 실제로 붙인 달이 없으면 「보관본으로 계산」 안내를 하지 않음 */
    return (ms.length||used?` · <b>${(used?['자동 월 목록']:[]).concat(ms).join(', ')}</b>은 다시 받지 못했거나 받은 자료가 한 달에 못 미쳐 전에 받은 완결 자료로 계산했습니다(1분 후 다시 받습니다)`:'')+(lf&&!used?' · 항공포털 자동 월 목록을 받지 못했습니다 — 현재 반영된 달은 없습니다(1분 후 다시 받습니다)':'');})()}${MK.supLF&&MK.supM?` · 실측 월 목록을 받지 못해 전에 받은 실측 월로 계산했습니다(1분 후 다시 받습니다)`:''}${MK.supSkip&&MK.supSkip.length?` · 실측 월 <b>${MK.supSkip.join(', ')}</b>은 받지 못했거나 형식이 맞지 않아 추정 공급석으로 계산했습니다`:''}, 여기서 더 가져온 자료는 같은 달 · 같은 한국 공항의 내장 자료보다 우선합니다. 공개 통계에 없는 <b>공급석은 「공급석 추정표」로 계산</b>해 「추정」으로 표시합니다.</p>
  <ol class="mkpsteps"><li><b>인천공항 자료</b>: 공공데이터포털에서 「인천국제공항공사_항공사별 노선별 운송실적」 CSV를 다운로드합니다(반기마다 갱신, 인천공항만).</li>
  <li><b>전국 공항</b>: 항공정보포털 → 항공통계 → 상세조회에서 항공사 · 노선(출발 · 도착 공항) · 월을 선택하고 운항 · 여객을 엑셀로 다운로드합니다.</li>
  <li>아래에 파일을 선택하거나(CSV · xlsx) 엑셀 표를 복사해 붙여넣은 후, 열을 확인하고 「가져오기」를 누릅니다. 같은 달 · 같은 한국 공항 자료는 새로 가져온 것으로 변경됩니다.</li></ol>
  <div class="fields"><label class="btn"><input type="file" id="mkpFile" accept=".csv,.txt,.tsv,.xlsx" hidden>파일 선택</label><span class="msg" id="mkpFn">${esc(MKP.src||'')}</span></div>
  <textarea id="mkpTxt" spellcheck="false" placeholder="또는 엑셀에서 제목 행까지 복사해 여기에 붙여넣기"></textarea><div class="fields"><button class="btn" id="mkpRead">붙여넣은 내용 확인</button><span class="msg" id="mkpMsg"></span></div>`;
  if(MKP.map){const M=MKP.map;
    h+=`<h4 class="mkh4">열 확인 <small>제목 줄: ${M.hi+1}번째 줄 · 자료 ${MKP.raw.length-M.hi-1}행</small></h4><div class="mkpmap">
    <label class="fld"><span>연도</span>${colSel('mkpY',M.y)}</label><label class="fld"><span>월</span>${colSel('mkpM',M.m)}</label><label class="fld"><span>연월(한 칸)</span>${colSel('mkpYm',M.ym)}</label>
    <label class="fld"><span>항공사</span>${colSel('mkpAl',M.al)}</label><label class="fld"><span>출발 공항</span>${colSel('mkpDep',M.dep)}</label><label class="fld"><span>도착 공항</span>${colSel('mkpArr',M.arr)}</label>
    <label class="fld"><span>상대 공항(한 칸)</span>${colSel('mkpAp',M.ap)}</label><label class="fld"><span>한국 공항(상대 공항만 있을 때)</span><select id="mkpKr">${(D?D.O:['ICN']).map(c=>opt(c,c+' '+((STN0[c]||APT[c]||[c])[0]),c===(MKP.kr||'ICN'))).join('')}</select></label>
    <label class="fld"><span>여객 · 화물 구분</span>${colSel('mkpKind',M.kind)}</label><label class="fld"><span>국제 · 국내 구분</span>${colSel('mkpIo',M.io)}</label><label class="fld"><span>운항(편)</span>${colSel('mkpF',M.f)}</label></div>
    <div class="fields"><span class="lb">탑승객으로 더할 열</span>${M.cand.map(j=>`<label class="chk"><input type="checkbox" class="mkpPax" value="${j}" ${M.pax.includes(j)?'checked':''}> ${esc(M.H[j])}</label>`).join('')||'<span class="neg">숫자로 된 여객 열을 찾지 못했습니다.</span>'}</div>
    <div class="fields"><label class="chk"><input type="checkbox" id="mkpIntl" ${MKP.intlOnly!==false?'checked':''}> 국제선만</label><button class="btn" id="mkpPrev">미리 보기</button></div>`;}
  if(MKP.prev){const P=MKP.prev,ov=mkpOverlap(P),bm=D?D.baseMx:0,newM=P.months.filter(y=>y>bm);
    h+=`<div class="mkpprev"><p><b>${P.rows.length.toLocaleString()}개</b>(항공사 × 노선 × 월) · 원자료 ${P.nRow.toLocaleString()}행 · 제외 ${P.nSkip.toLocaleString()}행 · 한국 공항 ${P.orgs.join(' · ')||'–'}</p>
    <p>기간 ${P.months.length?mkYm(P.months[0])+' ~ '+mkYm(P.months[P.months.length-1]):'–'} · <b>붙일 달 ${newM.length}개</b>${newM.length?' ('+mkYm(newM[0])+' ~ '+mkYm(newM[newM.length-1])+')':''}${P.months.length>newM.length?` · 기본 자료와 겹치는 달 ${P.months.length-newM.length}개는 반영하지 않고 비교에만 사용`:''}</p>`;
    if(ov)h+=`<p class="mkpov">겹치는 달(${mkYm(ov.months[0])} ~ ${mkYm(ov.months[ov.months.length-1])}) 같은 노선 비교: 운항 ${mkFmt(ov.pf)}편 / 기본 ${mkFmt(ov.bf)}편 (${ov.bf?((ov.pf/ov.bf-1)*100).toFixed(1):'–'}%), 탑승객 ${mkFmt(ov.pp)}명 / 기본 ${mkFmt(ov.bp)}명 (${ov.bp?((ov.pp/ov.bp-1)*100).toFixed(1):'–'}%)</p>
      <label class="chk"><input type="checkbox" id="mkpK" ${Math.abs(ov.k-1)>0.02?'checked':''}> 탑승객을 기본 자료 기준에 맞춤(× ${ov.k.toFixed(3)}) — 여객 정의(유임 · 무임 · 환승)가 달라 생기는 차이를 줄입니다</label>`;
    else h+=`<p class="msg">기본 자료와 겹치는 달이 없어 정의 비교는 못 했습니다. 기본 자료 기간(${D?mkYm(D.baseMx):'2026-11'}까지)과 겹치는 달이 함께 들어 있는 파일이면 자동으로 비교합니다.</p>`;
    const ua=Object.keys(P.unAl).sort((a,b)=>P.unAl[b]-P.unAl[a]),up=Object.keys(P.unAp).sort((a,b)=>P.unAp[b]-P.unAp[a]);
    if(ua.length)h+=`<p class="neg">인식하지 못한 항공사 ${ua.length}개(그대로 사용): ${esc(ua.slice(0,12).join(', '))}${ua.length>12?' …':''}</p>`;
    if(up.length)h+=`<p class="neg">인식하지 못한 공항 ${up.length}개(그 행은 제외): ${esc(up.slice(0,12).join(', '))}${up.length>12?' …':''}</p>`;
    h+=`<div class="fields"><button class="btn pri" id="mkpGo" ${newM.length?'':'disabled'}>가져오기</button></div></div>`;}
  h+=`<h4 class="mkh4">가져온 자료 <small>이 컴퓨터(브라우저)에 저장</small></h4>${st.list.length?`<table class="mkptbl"><tr><th>파일</th><th>기간</th><th>한국 공항</th><th>행</th><th>탑승객 보정</th><th></th></tr>${st.list.map((x,i)=>`<tr><td class="l">${esc(x.src)}</td><td>${x.months.length?mkYm(x.months[0])+' ~ '+mkYm(x.months[x.months.length-1]):''}</td><td>${esc(x.orgs.join(' · '))}</td><td>${x.rows.length.toLocaleString()}</td><td>${x.k&&x.k!==1?'× '+x.k.toFixed(3):'–'}</td><td><button class="btn sm" data-mkpdel="${i}">삭제</button></td></tr>`).join('')}</table>`:'<p class="msg">아직 없습니다.</p>'}</div>`;
  box.innerHTML=h;
  $('mkpX').onclick=()=>{$('mkpDlg').hidden=true;};
  box.querySelectorAll('[data-pubadd]').forEach(b=>b.onclick=async()=>{b.disabled=true;await mkPubAddSet(b.dataset.pubadd,{have:+b.dataset.have,need:+b.dataset.need,at:today()});mkpDraw();});
  box.querySelectorAll('[data-pubdel]').forEach(b=>b.onclick=async()=>{b.disabled=true;await mkPubAddSet(b.dataset.pubdel,null);mkpDraw();});
  $('mkpFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;MKP.src=f.name;$('mkpMsg').textContent='읽는 중…';try{const buf=await f.arrayBuffer();MKP.raw=/\.xlsx$/i.test(f.name)?await mkpXlsx(buf):mkpCsv(mkpDecode(buf));mkpAfterRead();}catch(err){$('mkpMsg').textContent=String(err.message||err);}};
  $('mkpRead').onclick=()=>{const t=$('mkpTxt').value;if(!t.trim()){$('mkpMsg').textContent='붙여넣은 내용이 없습니다.';return;}MKP.src='붙여넣기 '+new Date().toLocaleDateString();MKP.raw=mkpCsv(t);mkpAfterRead();};
  box.querySelectorAll('[data-mkpdel]').forEach(b=>b.onclick=async()=>{const s=await mkpStored();s.list.splice(+b.dataset.mkpdel,1);try{await Store.set('mktPub',s);}catch(e){}MK.d=null;MK.f=null;await mkLoad();mkpDraw();});
  if(MKP.map){const rd=id=>+$(id).value;
    $('mkpPrev').onclick=()=>{const M=MKP.map;Object.assign(M,{y:rd('mkpY'),m:rd('mkpM'),ym:rd('mkpYm'),al:rd('mkpAl'),dep:rd('mkpDep'),arr:rd('mkpArr'),ap:rd('mkpAp'),kind:rd('mkpKind'),io:rd('mkpIo'),f:rd('mkpF'),pax:[...box.querySelectorAll('.mkpPax:checked')].map(x=>+x.value)});
      MKP.kr=$('mkpKr').value;MKP.intlOnly=$('mkpIntl').checked;
      const miss=[(M.ym<0&&(M.y<0||M.m<0))&&'연도 · 월',M.al<0&&'항공사',(M.ap<0&&(M.dep<0||M.arr<0))&&'공항',M.f<0&&'운항',!M.pax.length&&'탑승객'].filter(Boolean);
      if(miss.length){$('mkpMsg').textContent=i18nMsgL('먼저 선택할 열: '+miss.join(', '));return;}
      MKP.prev=mkpParse(MKP.raw,M,{kr:MKP.kr,intlOnly:MKP.intlOnly});mkpDraw();};}
  const go=$('mkpGo');if(go)go.onclick=async()=>{const P=MKP.prev,ov=mkpOverlap(P),k=ov&&$('mkpK')&&$('mkpK').checked?ov.k:1;const s=await mkpStored();
    s.list.push({src:MKP.src||'자료',at:Date.now(),k,months:P.months,orgs:P.orgs,rows:P.rows});try{await Store.set('mktPub',s);}catch(e){$('mkpMsg').textContent='저장하지 못했습니다: '+e;return;}
    MKP.prev=null;MKP.map=null;MKP.raw=null;MK.d=null;MK.f=null;await mkLoad();mkpDraw();noticeMsg(`공개 자료를 붙였습니다. ${mkYm(MK.d.baseMx+1)} 이후는 「추정」으로 표시됩니다. 공급석 근거는 「공급석 추정표」에서 확인 · 수정하세요.`);};
  if(POP){box.querySelectorAll('[data-mkpdel],[data-pubadd],[data-pubdel],#mkpGo,#mkpFile,#mkpRead,#mkpTxt').forEach(b=>{b.disabled=true;});const n=document.createElement('p');n.className='msg';n.textContent='새 창에서는 공개 자료를 가져오거나 삭제할 수 없습니다 — 원래 창에서 해 주세요.';box.prepend(n);}}   // 3.44.4(S44-01)
function mkpAfterRead(){if(!MKP.raw||MKP.raw.length<2){$('mkpMsg').textContent='읽을 행이 없습니다.';return;}MKP.map=mkpGuess(MKP.raw);MKP.prev=null;mkpDraw();}

/* ---------- 공급석 추정표 ---------- */
function mkCfgDB(){return DB.mkCfg||(DB.mkCfg={al:{},rt:{}});}
function mkcOpen(al){let g=$('mkcDlg');if(!g){g=document.createElement('div');g.className='gdlg';g.id='mkcDlg';g.hidden=true;g.innerHTML='<div class="gbox mkpbox" role="dialog" aria-label="공급석 추정표"></div>';document.body.appendChild(g);
    g.addEventListener('click',e=>{if(e.target===g)mkcClose();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!g.hidden){e.stopImmediatePropagation();mkcClose();}},true);}
  MKP.cal=al||MKP.cal||'';g.hidden=false;mkcDraw();}
function mkcClose(){$('mkcDlg').hidden=true;if(MKP.cdirty){MKP.cdirty=0;mkSeatEst(MK.d);mkRender();}}
function mkcDraw(){const box=document.querySelector('#mkcDlg .gbox'),D=MK.d;if(!box||!D)return;const C=mkCfgDB();
  // 추정 구간 항공사별 편수 · 근거별 편수
  const st={};for(let i=D.pubAt;i<D.n;i++){if(!D.use[i])continue;const a=mkAo(D,i),x=st[a]||(st[a]={f:0,e:{1:0,2:0,3:0,4:0}});x.f+=D.pf[i];x.e[D.e[i]]+=D.pf[i];}
  const als=Object.keys(st).sort((a,b)=>st[b].f-st[a].f);const has=als.length>0;
  let h=`<div class="ghead"><b>공급석 추정표</b><span class="hbtn"><button class="btn pri" id="mkcX">닫기</button></span></div><div class="mkpin">
  <p class="msg">공개 통계에는 공급석이 없어서 <b>편당 공급석 × 운항(여객기)</b>으로 계산합니다. 근거 순서: <b>노선 수동 값</b> → 항공사 수동 값(「모든 노선」 체크 시) → <b>노선 실적</b>(${mkYm(D.baseMx-11)} ~ ${mkYm(D.baseMx)} 같은 항공사 · 같은 노선의 편당 공급석) → 항공사 수동 값 → <b>항공사 평균</b>. 변경하면 팀 공유 자료에도 저장됩니다.</p>
  <p class="msg">기본 자료로 시험한 정확도(${mkYm(D.baseMx-7)} ~ ${mkYm(D.baseMx)}을 앞 12개월 실적으로 추정): ${mkcBack(D)}</p>`;
  if(!has)h+='<p class="neg">아직 가져온 공개 자료가 없습니다. 먼저 「공개 자료 가져오기」로 자료를 입력해 주세요. 표는 미리 채워 둘 수 있습니다.</p>';
  const list=has?als:Object.keys(D.spfA).sort((a,b)=>(D.alF[b]||0)-(D.alF[a]||0)).slice(0,60);
  h+=`<h4 class="mkh4">항공사 <small>편당 공급석 · 주력 기종</small></h4><div class="tscroll"><table class="mkptbl mkctbl"><tr><th>항공사</th><th>구분</th>${has?'<th>추정 구간 운항</th><th>근거(편수 비율)</th>':''}<th>실적 평균</th><th>주력 기종</th><th>좌석(편당)</th><th>모든 노선</th><th></th></tr>${list.map((a,ri)=>{const x=st[a],m=C.al[a]||{},ai=D.aInf[D.A.indexOf(a)]||{g:'X'};
    const pct=x?[1,3,2,4].filter(e=>x.e[e]>0).map(e=>`<span class="mke e${e}">${MKE_N[e]} ${(x.e[e]/x.f*100).toFixed(0)}%</span>`).join(' '):'';
    return `<tr><td class="l"><b class="mono">${esc(a)}</b> ${alNmH(a)}</td><td class="c"><i class="mkdot" style="background:${MKGC[ai.g]}"></i>${MKGN[ai.g]}</td>${has?`<td>${mkFmt(x.f)}</td><td class="l">${pct}</td>`:''}<td>${D.spfA[a]?Math.round(D.spfA[a]):'–'}</td>
      <td><input class="mkci" data-al="${esc(a)}" data-k="t" value="${esc(m.t||'')}" placeholder="${ri?'':'예: B737-8 189석'}"></td><td><input class="mkci n" type="number" min="0" data-al="${esc(a)}" data-k="s" value="${m.s||''}" placeholder="${D.spfA[a]?Math.round(D.spfA[a]):''}"></td>
      <td class="c"><input type="checkbox" class="mkci" data-al="${esc(a)}" data-k="all" ${m.all?'checked':''}></td><td><button class="btn sm" data-mkcal="${esc(a)}">노선별</button></td></tr>`;}).join('')}</table></div>`;
  const ca=MKP.cal;if(ca){const rts={};for(let i=D.pubAt;i<D.n;i++){if(!D.use[i]||mkAo(D,i)!==ca)continue;const k=D.O[D.o[i]]+'-'+D.D[D.d[i]],x=rts[k]||(rts[k]={f:0,e:D.e[i]});x.f+=D.pf[i];}
    Object.keys(D.spfR).forEach(k=>{const [a,r]=k.split('|');if(a===ca&&!rts[r])rts[r]={f:0,e:0};});
    const rk=Object.keys(rts).sort((u,v)=>rts[v].f-rts[u].f||u.localeCompare(v));
    h+=`<h4 class="mkh4">노선별 — <b class="mono">${esc(ca)}</b> ${alNmH(ca)} <small>노선 수동 값이 가장 먼저 적용됩니다(FSC는 노선 · 계절마다 기종이 달라 노선별 입력을 권장)</small> <button class="btn sm" id="mkcCal">닫기</button></h4>
    <div class="tscroll"><table class="mkptbl mkctbl"><tr><th>노선</th><th>도착 도시</th><th>추정 구간 운항</th><th>지금 근거</th><th>노선 실적</th><th>기종</th><th>좌석(편당)</th></tr>${rk.map(r=>{const k=ca+'|'+r,m=C.rt[k]||{},b=r.split('-')[1],x=rts[r];
      return `<tr><td class="l mono">${esc(r)}</td><td class="l">${esc((D.dInf[D.D.indexOf(b)]||{nm:b}).nm)}</td><td>${mkFmt(x.f)}</td><td>${x.e?`<span class="mke e${x.e}">${MKE_N[x.e]}</span>`:'–'}</td><td>${D.spfR[k]?Math.round(D.spfR[k]):'–'}</td>
      <td><input class="mkcr" data-rk="${esc(k)}" data-k="t" value="${esc(m.t||'')}"></td><td><input class="mkcr n" type="number" min="0" data-rk="${esc(k)}" data-k="s" value="${m.s||''}" placeholder="${D.spfR[k]?Math.round(D.spfR[k]):''}"></td></tr>`;}).join('')}</table></div>`;}
  h+='</div>';box.innerHTML=h;
  $('mkcX').onclick=mkcClose;const cc=$('mkcCal');if(cc)cc.onclick=()=>{MKP.cal='';mkcDraw();};
  box.querySelectorAll('[data-mkcal]').forEach(b=>b.onclick=()=>{MKP.cal=b.dataset.mkcal;mkcDraw();setTimeout(()=>{const t=box.querySelector('h4:last-of-type');if(t)t.scrollIntoView({block:'start'});},30);});
  /* 3.33.0: 저장할 때마다 u · by를 새로 — 팀 공유에서 새 값이 이김. 모두 비우면 지움 표시({del,u,by})로 남겨 다른 사람 화면에서도 지워짐 */
  const save=(obj,key,k,v)=>{srvNeed('mkc',obj===C.rt?'rt':'al');const p=obj[key],o=Object.assign({},p&&!p.del?p:{});delete o.u;delete o.by;delete o.del;if(k==='s'){const n=Math.round(+v);if(n>0)o.s=n;else delete o.s;}else if(k==='all'){if(v)o.all=1;else delete o.all;}else{if(String(v).trim())o.t=String(v).trim();else delete o.t;}
    const st={u:mkcU(p),by:DB.ui.me||undefined};if(Object.keys(o).length)obj[key]=Object.assign(o,st);else if(p&&!p.del)obj[key]=Object.assign({del:1},st);MKP.cdirty=1;MK.cfgSeat=mkCfgSig().seat;dirty();};   // 3.33.1(S21-03): 좌석 적용 상태만 기록 — 아직 적용 안 한 보류 월 설정은 그대로 남김
  box.querySelectorAll('.mkci').forEach(inp=>inp.addEventListener('change',()=>{save(C.al,inp.dataset.al,inp.dataset.k,inp.type==='checkbox'?inp.checked:inp.value);mkSeatEst(D);mkcDraw();}));
  box.querySelectorAll('.mkcr').forEach(inp=>inp.addEventListener('change',()=>{save(C.rt,inp.dataset.rk,inp.dataset.k,inp.value);mkSeatEst(D);mkcDraw();}));}
// 시험: 기본 자료 마지막 8개월을 그 앞 12개월 실적으로 추정했을 때 오차
function mkcBack(D){if(D._bt)return D._bt;const end=D.baseMx,t0=end-7,b0=t0-12;const R={},A={};
  for(let i=0;i<D.pubAt;i++){const y=D.ym[i];if(y<b0||y>=t0||D.s[i]<0||D.f[i]<=0)continue;const a=mkAo(D,i),k=a+'|'+D.O[D.o[i]]+'-'+D.D[D.d[i]];(R[k]||(R[k]=[0,0]));R[k][0]+=D.s[i];R[k][1]+=D.f[i];(A[a]||(A[a]=[0,0]));A[a][0]+=D.s[i];A[a][1]+=D.f[i];}
  const g={F:[0,0],L:[0,0],X:[0,0]};for(let i=0;i<D.pubAt;i++){const y=D.ym[i];if(y<t0||y>end||D.s[i]<0||!D.use[i]||D.dInf[D.d[i]].reg==='국내')continue;const a=mkAo(D,i),k=a+'|'+D.O[D.o[i]]+'-'+D.D[D.d[i]],r=R[k]||A[a];if(!r)continue;const gg=(D.aInf[(D.a0||D.a)[i]]||{g:'X'}).g;g[gg][0]+=D.s[i];g[gg][1]+=D.f[i]*r[0]/r[1];}
  const t=[0,0];['F','L','X'].forEach(k=>{t[0]+=g[k][0];t[1]+=g[k][1];});const pc=x=>x[0]?((x[1]/x[0]-1)*100).toFixed(1)+'%':'–';
  return D._bt=`전체 <b>${pc(t)}</b> · 국적 FSC ${pc(g.F)} · 국적 LCC <b>${pc(g.L)}</b> · 외항사 ${pc(g.X)} (공급석 합계 기준, 국제선)`;}

/* ---------- 기본 자료 뒤에 붙이기 · 공급석 계산 ---------- */
function mkPubAppend(D,pub){const C=DB&&DB.mkCfg||{al:{},rt:{}};D.baseMx=D.mx;D.pubAt=D.n;
  // 편당 공급석 실적(마지막 12개월)
  const spfR={},spfA={},spfD={},alF={},sR={},sA={},sD={};   // 3.30.1 spfD = 항공사 × 국제선 도착지(여러 한국 공항 합) — 노선 실적이 없을 때 항공사 전체 평균(대형기 섞임)보다 먼저
  for(let i=0;i<D.n;i++){const y=D.ym[i];if(y<D.baseMx-11||D.s[i]<0||D.f[i]<=0)continue;const a=D.A[D.a[i]],k=a+'|'+D.O[D.o[i]]+'-'+D.D[D.d[i]];
    (sR[k]||(sR[k]=[0,0]));sR[k][0]+=D.s[i];sR[k][1]+=D.f[i];if(D.dInf[D.d[i]].reg!=='국내'){(sA[a]||(sA[a]=[0,0]));sA[a][0]+=D.s[i];sA[a][1]+=D.f[i];const dk=a+'|'+D.D[D.d[i]];(sD[dk]||(sD[dk]=[0,0]));sD[dk][0]+=D.s[i];sD[dk][1]+=D.f[i];}alF[a]=(alF[a]||0)+D.f[i];}
  // 3.30.2: 노선별 최근 24개월 실적의 「편당 좌석 · 편당 탑승객」(기재 패턴) — 추정 달에 편당 탑승객이 비슷했던 달의 좌석을 가중 평균(mkSpfW)
  const spfH={};for(let i=0;i<D.n;i++){const y=D.ym[i];if(y<D.baseMx-23||y>D.baseMx||(D.e&&D.e[i])||!(D.s[i]>0&&D.f[i]>0&&D.p[i]>0))continue;const k=D.A[D.a[i]]+'|'+D.O[D.o[i]]+'-'+D.D[D.d[i]];(spfH[k]||(spfH[k]=[])).push([y,D.s[i]/D.f[i],D.p[i]/D.f[i]]);}D.spfH=spfH;
  Object.keys(sR).forEach(k=>spfR[k]=sR[k][0]/sR[k][1]);Object.keys(sA).forEach(k=>spfA[k]=sA[k][0]/sA[k][1]);Object.keys(sD).forEach(k=>spfD[k]=sD[k][0]/sD[k][1]);Object.assign(D,{spfR,spfA,spfD,alF});
  const rows=[];const seen=new Set();// 나중에 가져온 것이 우선: 같은 (달, 한국 공항)
  (pub&&pub.list||[]).slice().reverse().forEach(x=>{const own=new Set();x.rows.forEach(r=>{if(r[3]<=D.baseMx)return;const key=r[3]+'|'+r[0];if(seen.has(key))return;own.add(key);rows.push([r[0],r[1],r[2],r[3],r[4],r[5],Math.round(r[6]*(x.k||1))]);});own.forEach(k=>seen.add(k));});
  const N=D.n+rows.length,grow=(A,T)=>{const z=new T(N);z.set(A.subarray(0,D.n));return z;};
  D.o=grow(D.o,Uint16Array);D.d=grow(D.d,Uint16Array);D.a=grow(D.a,Uint16Array);D.ym=grow(D.ym,Int16Array);D.f=grow(D.f,Int32Array);D.s=grow(D.s,Int32Array);D.p=grow(D.p,Int32Array);D.use=grow(D.use,Uint8Array);
  D.e=new Uint8Array(N);D.pf=new Int32Array(N);
  const oi={},di={},ai={};D.O.forEach((x,i)=>oi[x]=i);D.D.forEach((x,i)=>di[x]=i);D.A.forEach((x,i)=>ai[x]=i);
  const idx=(arr,map,x,inf)=>{if(map[x]==null){map[x]=arr.length;arr.push(x);if(inf)inf(x);}return map[x];};
  const addD=c=>{const g=mkGeo(c),cty=g.cty||'',cc=MKC[cty];D.dInf.push({c,nm:g.nm,cty,ctyN:cc?cc[0]:(cty||'미상'),reg:cty==='KR'?'국내':cc?cc[1]:'기타',pax:0});},addA=c=>{const x=MKAL[c];D.aInf.push({c,nm:x?x[0]:c,g:x&&x[1]?x[1]:'X'});};
  let n=D.n;for(const r of rows){D.o[n]=idx(D.O,oi,r[0]);D.d[n]=idx(D.D,di,r[1],addD);D.a[n]=idx(D.A,ai,r[2],addA);D.ym[n]=r[3];D.f[n]=r[4];D.pf[n]=r[5];D.p[n]=r[6];
    const dd=D.dInf[D.d[n]];D.use[n]=dd.reg==='국내'&&r[0]>r[1]?0:1;if(r[3]>D.mx)D.mx=r[3];if(D.use[n]&&r[6]>0){dd.pax+=r[6];D.cP[dd.cty]=(D.cP[dd.cty]||0)+r[6];}n++;}
  D.n=n;D.estFrom=rows.length?D.baseMx+1:null;D.pubN=rows.length;D.estHas=new Set(rows.map(r=>r[3]));mkSeatEst(D,C);}
/* 3.30.2 기재 패턴 추정: 같은 노선 · 항공사의 최근 24개월 실적 달 중 편당 탑승객이 비슷한 달(로그 차 0.08 폭 가우스)과 최근 달(18개월 감쇠)에 무게를 둔 편당 좌석.
   예: 진에어 인천–방콕은 2023-09 ~ 2024-05 777(393석) · 2024-06 ~ 737(189석) → 12개월 평균 349석을 그대로 쓰면 탑승률 49%, 편당 탑승객 170명 달은 737 달 좌석을 씀.
   되짚기(2016 ~ 17 → 2019 · 2021 ~ 23 → 2023 ~ 24 실적을 숨기고 추정): 국적사 탑승률 오차(탑승객 가중, 97% 상한 포함) 4.6 → 3.4%p, 10%p 넘게 틀린 달 비중 15.8 → 7.0%(실적 범위 밖 늘림 포함) */
function mkSpfW(H,ppf,R1){mkSpfW.x=0;if(!H||H.length<4||!(ppf>0))return 0;let ws=0,wv=0;for(const r of H){const d=Math.abs(Math.log(r[2]/ppf)),w=Math.exp(-((d/0.08)**2))*Math.exp(-(R1-r[0])/18);ws+=w;wv+=w*r[1];}
  // 실적 달 어느 때보다 편당 탑승객이 5% 넘게 많으면(그 뒤 기재를 키움) 좌석을 그대로 쓰면 97%에 붙음 → 편당 탑승객이 가장 많던 3개 달의 탑승률이 이어진다고 보고 좌석을 늘림(x = 1, 화면 「≈」)
  const top=H.slice().sort((a,b)=>b[2]-a[2]).slice(0,3),mx=top[0][2];if(ppf>mx*1.05){const lf=top.reduce((x,r)=>x+r[2]/r[1],0)/top.length;if(lf>0.3&&lf<1.02){mkSpfW.x=1;return ppf/Math.min(lf,0.95);}}
  /* 가중치 「합」이 1e-6 이하일 때만 가장 가까운 달 하나 — 낱낱은 작아도 합이 살아 있으면 비슷한 정도대로 섞는 쪽이 한 달을 선택하는 것보다 안정적(3.30.4 S6-09 검토) */
  if(ws>1e-6)return wv/ws;let b=null;for(const r of H){const d=Math.abs(Math.log(r[2]/ppf));if(!b||d<b[0])b=[d,r[1]];}return b?b[1]:0;}
function mkSeatEst(D,C){if(!D)return;MK.dv=(MK.dv||0)+1;C=C||(DB&&DB.mkCfg)||{al:{},rt:{}};const ca=C.al||{},cr=C.rt||{};D._bt=null;if(!D.cp||D.cp.length<D.n)D.cp=new Uint8Array(D.n);
  for(let i=D.pubAt;i<D.n;i++){if(D.sm&&D.sm[i]){D.cp[i]=0;continue;}const a=mkAo(D,i),rk=a+'|'+D.O[D.o[i]]+'-'+D.D[D.d[i]],m=cr[rk],am=ca[a];let spf=0,e=4,xp=0;
    if(m&&m.s){spf=m.s;e=3;}else if(am&&am.s&&am.all){spf=am.s;e=3;}else if(D.spfR[rk]){spf=D.spfR[rk];e=1;const w=D.p[i]>0&&D.pf[i]>0?mkSpfW(D.spfH&&D.spfH[rk],D.p[i]/D.pf[i],D.baseMx):0;if(w){spf=w;e=10;xp=mkSpfW.x;}}else if(am&&am.s){spf=am.s;e=3;}else if(D.spfA[a]){spf=D.spfA[a];e=2;}
    // 3.30.1: 실측 편당 좌석(spfM)이 있으면 2024-08(실적 끝) → 실측 시작 달 사이를 직선으로 옮겨 감(기재 변경 반영 — 예: 2024년에 A330을 띄우던 노선이 지금은 737)
    if((e===2||e===4)&&D.O[D.o[i]]!=='ICN'&&D.spfMN&&D.spfMN[a]){spf=D.spfMN[a];e=9;}   // 3.30.1: 인천 밖 공항의 새 노선 = 그 항공사 소형기 실측 평균
    if(e===2||e===4){const dk=a+'|'+D.D[D.d[i]],v=(D.spfMD&&D.spfMD[dk])||(D.spfD&&D.spfD[dk]);if(v&&D.dInf[D.d[i]].reg!=='국내'){spf=v;e=8;}}   // 3.30.1: 같은 항공사 · 같은 도착지(실측 → 2024 실적)
    const sM=D.spfM&&D.spfM[rk];if(sM&&(e===1||e===2||e===4)&&D.supFrom>D.baseMx){const w=Math.max(0,Math.min(1,(D.ym[i]-D.baseMx)/(D.supFrom-D.baseMx)));spf=e===1?spf*(1-w)+sM*w:sM;e=7;}   // 3.30.2: 기재 패턴(e 10)이 있으면 그쪽 우선 — 실측 달은 탑승객이 아직 없어 계절별 기재 변경(겨울 777 등)을 못 봄
    D.e[i]=e;D.s[i]=spf>0&&D.pf[i]>0?Math.round(spf*D.pf[i]):(D.pf[i]>0?-1:-1);if(D.pf[i]<=0&&D.f[i]>0)D.s[i]=-1;
    D.cp[i]=xp?2:0;if(D.s[i]>0&&D.p[i]>D.s[i]*.97){D.s[i]=Math.round(D.p[i]/.97);D.cp[i]=1;}}}   // 3.30.1: 올려 잡은 줄 표시(cp) — 탑승률 찾기에서 「좌석 확인」   // 탑승객이 추정 좌석을 넘으면(기재 대형화 등) 좌석을 탑승객 ÷ 0.97로 올려 잡음(빌드 3.17.0)

/* ---------- 실측 월(공급 동향 월별 묶음 sup/m) 붙이기 ----------
   운항 · 공급석 = 실제 운항 편 · 기종 · 기번(자료 일수가 한 달보다 적으면 한 달로 환산), 탑승객 = 같은 달 공개 실적(가져온 경우)
   같은 달 · 노선 · 항공사의 공개 실적 줄이 있으면 그 줄의 공급석만 실측으로 변경하고, 없으면 탑승객 미입력(-1) 줄을 새로 붙임 */
/* 3.31.0: 실측 월 묶음 검사 — days는 그 달 날짜 목록, src[공항|방향][항공사|상대] = [운항(0 이상), 결항, {기종: 편}, {기번: 편}, …], regs는 객체. 어긋난 달은 건너뜀(그 달은 추정 공급석 유지) */
function mkSupChk(m,o){if(!isObj(o)||!Array.isArray(o.days)||!isObj(o.src)||(o.regs!=null&&!isObj(o.regs)))return false;if(o.days.some(d=>typeof d!=='string'||d.slice(0,7)!==m))return false;
  for(const sk in o.src){const x=o.src[sk];if(!isObj(x))return false;for(const rk in x){const z=x[rk];if(!Array.isArray(z)||!Number.isFinite(z[0])||z[0]<0||(z[2]!=null&&!isObj(z[2]))||(z[3]!=null&&!isObj(z[3])))return false;}}return true;}
async function mkSupFetch(){const b=msupBase()+'m/',t=Math.floor(Date.now()/600000),r=await msupFetchTx(b+'index.json?t='+t,'i',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
  const I=JSON.parse(r.text.replace(/^\uFEFF/,'')),out={};if(!isObj(I)||!Array.isArray(I.months))throw new Error('목록 형식');MK.supSkip=[];   // 3.31.3: 목록이 틀리면 이전 건너뛴 달 목록을 그대로 둠
  await Promise.all(I.months.map(async m=>{try{const x=await msupFetchTx(b+m+'.json?t='+t,'m',{cache:'no-store'});if(!x.ok){MK.supSkip.push(m);return;}   // 3.31.1(S13-05): HTTP 실패도 건너뛴 달로 안내
    const o=JSON.parse(x.text.replace(/^\uFEFF/,''));if(mkSupChk(m,o))out[m]=o;else MK.supSkip.push(m);}catch(e){MK.supSkip.push(m);}}));MK.supSkip.sort();return out;}
function mkPaxMx(D){let m=0;for(let i=0;i<D.n;i++)if(D.p[i]>0&&D.ym[i]>m)m=D.ym[i];D.paxMx=m||D.mx;}
function mkSupAppend(D,M){if(!D)return;D.supDays={};D.supPax=new Set();D.supFrom=null;const rows=new Map();const TM={},TN={},FRI=new Set([...MSUP_FRT].map(msupIc));   // 3.30.1: 실측(기종 있는 인천 편) 편당 좌석 — 화물기를 같은 코드로 띄우는 항공사는 여객 편 기준이라 항공포털 편수(화물기 포함)에 바로 못 써서 뺌
  for(const mo in M||{}){const o=M[mo],ym=mkYmI(mo),days=(o.days||[]).length;if(ym<0||!days||ym<=D.baseMx)continue;   /* 3.43.0: 실적 파일이 있는 달은 실측 월로 겹쳐 붙이지 않음 */const dim=new Date(2013+Math.floor(ym/12),ym%12+1,0).getDate(),k=dim/Math.min(dim,days);D.supDays[ym]=days;
    const src=o.src||{},RG=o.regs||{},col=new Set(Object.keys(src).map(x=>x.split('|')[0]));
    for(const sk in src){const [ap,io]=sk.split('|');for(const rk in src[sk]){const [al,oth]=rk.split('|'),z=src[sk][rk],dom=isKR(oth);if(!z[0]||(dom&&!(io==='D'||!col.has(oth))))continue;
      const q=msupSeat(al,ap,oth,z[2],z[0],z[3],RG),O=dom?(ap<oth?ap:oth):ap,Dd=dom?(ap<oth?oth:ap):oth,a=msupIc(al),key=O+'|'+Dd+'|'+a+'|'+ym;
      const v=rows.get(key)||[O,Dd,a,ym,0,0,days<dim?6:5];v[4]+=z[0]*k;v[5]+=q.s*k;rows.set(key,v);
      if(q.e==='기종'&&!FRI.has(a)){const tk=a+'|'+O+'-'+Dd,t=TM[tk]||(TM[tk]=[0,0]);t[0]+=q.s;t[1]+=z[0];}if(q.e==='기종'&&Object.keys(z[2]||{}).every(t=>MSUP_NB.has(t))){const t=TN[a]||(TN[a]=[0,0]);t[0]+=q.s;t[1]+=z[0];}}}}
  /* 소형기 평균(TN → spfMN)은 화물기 운항 항공사도 포함 — 인천 밖 공항의 새 노선에만 쓰이고 그 공항에는 같은 코드 화물기가 사실상 없어 항공포털 편수가 부풀지 않음. 빼면 대형기가 섞인 항공사 전체 평균으로 넘어가 더 틀림(3.30.4 S6-11 검토) */
  D.spfM={};D.spfMD={};const TD={};for(const tk in TM){if(TM[tk][1]>=8)D.spfM[tk]=TM[tk][0]/TM[tk][1];const [a2,r2]=tk.split('|'),dd=r2.split('-')[1];if(!msupKR(dd)){const t=TD[a2+'|'+dd]||(TD[a2+'|'+dd]=[0,0]);t[0]+=TM[tk][0];t[1]+=TM[tk][1];}}for(const k in TD)if(TD[k][1]>=8)D.spfMD[k]=TD[k][0]/TD[k][1];D.spfMN={};for(const k in TN)if(TN[k][1]>=8)D.spfMN[k]=TN[k][0]/TN[k][1];
  const yms=Object.keys(D.supDays).map(Number);if(!yms.length){mkPaxMx(D);return;}D.supFrom=Math.min(...yms);
  const ex=new Map();for(let i=D.pubAt;i<D.n;i++)if(D.supDays[D.ym[i]]!=null)ex.set(D.O[D.o[i]]+'|'+D.D[D.d[i]]+'|'+D.A[D.a[i]]+'|'+D.ym[i],i);
  const add=[];D.sm=new Uint8Array(D.n+rows.size);
  for(const [key,v] of rows){const i=ex.get(key);if(i!=null){D.s[i]=Math.round(v[5]);D.e[i]=v[6];D.sm[i]=1;if(D.cp)D.cp[i]=0;if(D.p[i]>0)D.supPax.add(v[3]);}/* 3.30.4(S6-06): 실측 공급석으로 변경한 줄은 97% 상한 표시(cp)를 지움 */else add.push(v);}
  const N=D.n+add.length,grow=(A,T)=>{const z=new T(N);z.set(A.subarray(0,D.n));return z;};
  ['o','d','a'].forEach(k=>D[k]=grow(D[k],Uint16Array));D.ym=grow(D.ym,Int16Array);['f','s','p','pf'].forEach(k=>D[k]=grow(D[k],Int32Array));D.use=grow(D.use,Uint8Array);D.e=grow(D.e,Uint8Array);
  const oi={},di={},ai={};D.O.forEach((x,i)=>oi[x]=i);D.D.forEach((x,i)=>di[x]=i);D.A.forEach((x,i)=>ai[x]=i);
  const idx=(arr,map,x,inf)=>{if(map[x]==null){map[x]=arr.length;arr.push(x);if(inf)inf(x);}return map[x];};
  const addD=c=>{const g=mkGeo(c),cty=g.cty||'',cc=MKC[cty];D.dInf.push({c,nm:g.nm,cty,ctyN:cc?cc[0]:(cty||'미상'),reg:cty==='KR'?'국내':cc?cc[1]:'기타',pax:0});},addA=c=>{const x=MKAL[c];D.aInf.push({c,nm:x?x[0]:(msupAlN(c)||c),g:x&&x[1]?x[1]:msupGrp(c)||'X'});};
  let n=D.n;for(const v of add){D.o[n]=idx(D.O,oi,v[0]);D.d[n]=idx(D.D,di,v[1],addD);D.a[n]=idx(D.A,ai,v[2],addA);D.ym[n]=v[3];D.f[n]=Math.round(v[4]);D.pf[n]=D.f[n];D.s[n]=Math.round(v[5]);D.p[n]=-1;D.e[n]=v[6];D.sm[n]=1;D.use[n]=1;if(v[3]>D.mx)D.mx=v[3];n++;}
  D.n=n;mkPaxMx(D);mkSeatEst(D);}

/* ═════ 3.43.0: 실적 파일 ↔ 항공포털 비교 — 겹치는 달(항공포털 첫 달 ~ 실적 파일 끝 달)의 운항 · 탑승객, 공급석은 실측 ↔ 이전 방식 추정 ═════
   실적 파일: 노선 × 항공사 × 월 운항 · 공급석(CFG) · 탑승객(OBD). 항공포털: 일자별 통계 월 합계(운항 · 여객, 공급석 없음 → 공급석 추정표로 추정).
   두 자료 모두 공항 기준 출발 + 도착, 국내선은 한쪽만(use). 항공사는 합치기 전 코드.  © ac-note.com */
const MKX={lv:'m',sort:'sz',q:'',lim:100};
function mkCmpData(){const g=mkCfgSig(),key=g.seat+'|'+g.pa;if(MK.dCmp&&MK.dCmp.key===key)return MK.dCmp;if(!MK.J||!MK.pubB)return null;   /* 3.43.2(S41-02): 공급석 추정표 · 환산 달 설정이 바뀌면 다시 계산 */const cut=mkYmI(MK.pubB.from)-1,Df=mkBuild(MK.J,MK.addRaw,null),Dp=mkBuild(MK.J,MK.addRaw,cut);
  const sv=MK.dv;mkPubAppend(Dp,MK.pubL);Dp.nPub=Dp.n;MK.dv=sv;   /* 3.43.2(S41-04): 항공포털 쪽 공급석은 공급석 추정표만으로 낸 「순수 추정」 — 실측 월(운항 자료) 환산 좌석은 섞지 않음 */
  let fmx=-1;for(let i=0;i<Df.n;i++)if(Df.ym[i]>fmx)fmx=Df.ym[i];let pmx=-1;for(let i=Dp.pubAt;i<Dp.nPub;i++)if(Dp.p[i]>0&&Dp.ym[i]>pmx)pmx=Dp.ym[i];
  return MK.dCmp={Df,Dp,m0:cut+1,m1:Math.min(fmx,pmx),key};}
function mkCmpAgg(){const X=mkCmpData();if(!X)return null;const {Df,Dp,m0,m1}=X,lv=MKX.lv,R={},T={ff:0,fp:0,pf:0,pp:0,sf:0,se:0,pS:0,sS:0,pE:0,sE:0};
  const key=(D,i)=>{const o=D.O[D.o[i]],d=D.D[D.d[i]],a=D.A[(D.a0||D.a)[i]];return lv==='m'?String(D.ym[i]):lv==='a'?a:lv==='r'?o+'-'+d:a+' '+o+'-'+d;};
  const acc=k=>R[k]||(R[k]={k,ff:0,fp:0,pf:0,pp:0,sf:0,se:0,pS:0,sS:0,pE:0,sE:0});
  for(let i=0;i<Df.n;i++){const y=Df.ym[i];if(y<m0||y>m1||!Df.use[i])continue;const z=acc(key(Df,i));z.ff+=Df.f[i];T.ff+=Df.f[i];if(Df.p[i]>0){z.pf+=Df.p[i];T.pf+=Df.p[i];}if(Df.s[i]>0){z.sf+=Df.s[i];T.sf+=Df.s[i];if(Df.p[i]>0){z.pS+=Df.p[i];z.sS+=Df.s[i];T.pS+=Df.p[i];T.sS+=Df.s[i];}}}
  for(let i=Dp.pubAt;i<Dp.nPub;i++){const y=Dp.ym[i];if(y<m0||y>m1||!Dp.use[i])continue;const z=acc(key(Dp,i));z.fp+=Dp.f[i];T.fp+=Dp.f[i];if(Dp.p[i]>0){z.pp+=Dp.p[i];T.pp+=Dp.p[i];}if(Dp.s[i]>0){z.se+=Dp.s[i];T.se+=Dp.s[i];if(Dp.p[i]>0){z.pE+=Dp.p[i];z.sE+=Dp.s[i];T.pE+=Dp.p[i];T.sE+=Dp.s[i];}}}
  return {rows:Object.values(R),T,m0,m1};}
function mkCmpNm(k){const lv=MKX.lv;if(lv==='m')return mkYm(+k);const al=c=>(MKAL[c]||[c])[0],ap=c=>mkGeo(c).nm||c;if(lv==='a')return al(k);if(lv==='r'){const [o,d]=k.split('-');return ap(o)+' – '+ap(d);}const [a,r]=k.split(' '),[o,d]=r.split('-');return al(a)+' · '+ap(o)+' – '+ap(d);}
function mkCmpOpen(){let g=$('mkxDlg');if(!g){g=document.createElement('div');g.className='gdlg';g.id='mkxDlg';g.hidden=true;g.innerHTML='<div class="gbox mkpbox mkxbox" role="dialog" aria-modal="true" aria-labelledby="mkxT"></div>';document.body.appendChild(g);g.addEventListener('click',e=>{if(e.target===g)g.hidden=true;});}
  g.hidden=false;mkCmpDraw();}
function mkCmpDraw(){const box=document.querySelector('#mkxDlg .gbox');if(!box)return;const A=mkCmpAgg();
  if(!A){box.innerHTML='<div class="ghead"><b id="mkxT">항공포털과 비교</b><span class="hbtn"><button class="btn pri" data-x="close">닫기</button></span></div><div class="mkpin"><p class="msg">항공포털 실적을 받지 못해 비교할 수 없습니다. 잠시 후 다시 열어 주세요.</p></div>';box.querySelector('[data-x="close"]').onclick=()=>{$('mkxDlg').hidden=true;};return;}
  const {T,m0,m1}=A,pc=(a,b)=>b>0&&a>=0?(a/b-1)*100:NaN,lf=(p,s)=>s>0?p/s*100:NaN,dt=v=>isFinite(v)?mkDTxt(v):'<span class="mkd">–</span>',dpp=(a,b)=>isFinite(a)&&isFinite(b)?mkDTxt(a-b,1):'<span class="mkd">–</span>';
  const q=MKX.q.trim().toLowerCase();let rows=A.rows.filter(r=>r.ff>0||r.fp>0);if(q){const ws=q.split(/\s+/);rows=rows.filter(r=>{const t=(r.k+' '+mkCmpNm(r.k)).toLowerCase();return ws.every(w=>t.indexOf(w)>=0);});}
  const S={sz:r=>-(Math.max(r.pf,r.pp)||Math.max(r.ff,r.fp)),f:r=>-Math.abs(r.ff-r.fp),p:r=>-Math.abs(r.pf-r.pp),s:r=>-(r.sS>0&&r.sE>0?Math.abs(r.sS*(r.pE/(r.pS||1))-r.sE):0)}[MKX.sort]||(r=>0);
  if(MKX.lv==='m'&&MKX.sort==='sz')rows.sort((a,b)=>+a.k-+b.k);else rows.sort((a,b)=>S(a)-S(b));const tot=rows.length;rows=rows.slice(0,MKX.lim);
  const kp=(t,v,s)=>`<div class="kpi"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  const eS=pc(T.sE,T.sS*(T.pE/(T.pS||1)));
  const seg=(id,cur,items)=>`<span class="seg" data-g="${id}">${items.map(([v,t])=>`<button data-v="${v}" aria-pressed="${cur===v}">${t}</button>`).join('')}</span>`;
  box.innerHTML=`<div class="ghead"><b id="mkxT">항공포털과 비교 — ${mkYm(m0)} ~ ${mkYm(m1)}</b><span class="hbtn"><button class="btn pri" data-x="close">닫기</button></span></div><div class="mkpin">
  <p class="msg">같은 달을 <b>실적 파일</b>(운항 · 공급석 CFG · 탑승객 OBD)과 <b>항공포털</b>(일자별 통계 월 합계 — 운항 · 여객)로 나란히 비교합니다. 공급석은 항공포털에 없어서 <b>공급석 추정표만으로 추정한 값</b>(실측 월 운항 자료로 변경한 좌석은 섞지 않은 순수 추정)과 실적 파일 실측을 비교합니다. 둘 다 공항 기준 출발 + 도착, 국내선은 한쪽만입니다.</p>
  <div class="kpis mkk">${kp('운항(편)',mkM(T.ff)+' / '+mkM(T.fp),'실적 파일 / 항공포털 '+dt(pc(T.fp,T.ff)))}${kp('탑승객(명)',mkM(T.pf)+' / '+mkM(T.pp),'실적 파일 / 항공포털 '+dt(pc(T.pp,T.pf)))}${kp('공급석 추정 오차',isFinite(eS)?dt(eS):'–','순수 추정 ÷ 실측(같은 탑승객 기준)')}${kp('탑승률',(isFinite(lf(T.pS,T.sS))?lf(T.pS,T.sS).toFixed(1)+'%':'–')+' / '+(isFinite(lf(T.pE,T.sE))?lf(T.pE,T.sE).toFixed(1)+'%':'–'),'실측 / 추정 '+dpp(lf(T.pE,T.sE),lf(T.pS,T.sS)))}</div>
  <div class="fields mkxf"><span class="lb">묶음</span>${seg('lv',MKX.lv,[['m','월'],['a','항공사'],['r','노선'],['ar','항공사 × 노선']])}<span class="lb">정렬</span>${seg('sort',MKX.sort,[['sz','규모'],['f','운항 차이'],['p','탑승객 차이'],['s','공급석 오차']])}<input id="mkxQ" type="search" placeholder="항공사 · 공항 · 도시" value="${esc(MKX.q)}" aria-label="비교 표 찾기"></div>
  <div class="tblw"><table class="tbl mkxt"><thead><tr><th rowspan="2">${{m:'월',a:'항공사',r:'노선',ar:'항공사 · 노선'}[MKX.lv]}</th><th colspan="3">운항(편)</th><th colspan="3">탑승객(명)</th><th colspan="3">공급석</th><th colspan="2">탑승률</th></tr>
  <tr><th>파일</th><th>포털</th><th>차이</th><th>파일</th><th>포털</th><th>차이</th><th>실측</th><th>추정</th><th>오차</th><th>실측</th><th>추정</th></tr></thead><tbody>${rows.map(r=>{const e=r.sS>0&&r.sE>0?pc(r.sE,r.sS*(r.pE/(r.pS||1))):NaN;return `<tr><td class="l" title="${esc(r.k)}">${esc(mkCmpNm(r.k))}</td><td>${mkFmt(r.ff)}</td><td>${mkFmt(r.fp)}</td><td>${dt(pc(r.fp,r.ff))}</td><td>${mkFmt(r.pf)}</td><td>${mkFmt(r.pp)}</td><td>${dt(pc(r.pp,r.pf))}</td><td>${r.sf?mkFmt(r.sf):'–'}</td><td>${r.se?mkFmt(r.se):'–'}</td><td>${dt(e)}</td><td>${isFinite(lf(r.pS,r.sS))?lf(r.pS,r.sS).toFixed(1):'–'}</td><td>${isFinite(lf(r.pE,r.sE))?lf(r.pE,r.sE).toFixed(1):'–'}</td></tr>`;}).join('')}</tbody></table></div>
  <p class="msg">${tot>rows.length?`${tot.toLocaleString()}행 중 ${rows.length}행 · <button class="btn sm" data-x="more">더 보기</button> · `:''}차이 = 항공포털 ÷ 실적 파일 − 1. 공급석 오차 = 추정 ÷ (실측 × 포털 탑승객 ÷ 파일 탑승객) − 1(같은 행, 탑승객이 있는 행끼리). 운항은 두 자료 모두 화물기를 포함할 수 있습니다. 정렬의 차이 · 오차는 편수 · 명수 · 좌석 수 크기순입니다. 화면의 기본 자료는 위 「자료 기준」에서 실적 파일 · 항공포털 중 선택합니다.</p></div>`;
  box.querySelector('[data-x="close"]').onclick=()=>{$('mkxDlg').hidden=true;};const mo=box.querySelector('[data-x="more"]');if(mo)mo.onclick=()=>{MKX.lim+=200;mkCmpDraw();};
  box.querySelectorAll('.seg[data-g] button').forEach(b=>b.onclick=()=>{MKX[b.parentNode.dataset.g]=b.dataset.v;MKX.lim=100;mkCmpDraw();});
  const qi=box.querySelector('#mkxQ');qi.oninput=()=>{MKX.q=qi.value;MKX.lim=100;clearTimeout(MKX.t);MKX.t=setTimeout(()=>{const p=qi.selectionStart;mkCmpDraw();const n=document.getElementById('mkxQ');if(n){n.focus();n.setSelectionRange(p,p);}},250);};}
