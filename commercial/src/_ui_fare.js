/* ═════════ 운임 비교 (v3.4) ═════════
   외부 사이트(스카이스캐너 · Google 항공권 · 네이버 항공권 · 카약)를 노선 · 날짜로 바로 열고,
   조회한 운임을 기록(DB.far, 팀 공유)해 자사 · 타사를 비교한다. 실시간 자동 수집은 하지 않는다. */
const FR={fr:'ICN',to:'NRT',d:'',n:7,rd:'',cur:'KRW',q:'',edit:null};
const FSRC=['스카이스캐너','Google 항공권','네이버 항공권','카약','항공사 홈페이지','여행사','기타'];
const frOwn=()=>{const p=DB.pats.find(x=>/^[A-Z0-9]{2}\d/.test(x.fn||''));return p?p.fn.slice(0,2):'TW';};
const frLt=(m,c)=>ntHM(((m+sOff(c,m))%1440+1440)%1440);
const frCan=()=>myRole()!=='V';
const frYmd=s=>s.replace(/-/g,'');
const frNum=v=>{const s=String(v==null?'':v).replace(/[,\s₩¥$원엔円]/g,'');if(!s)return null;const n=+s;return isFinite(n)&&n>0?n:null;};
const frFmt=(n,c)=>n==null?'–':(c==='USD'?n.toLocaleString(undefined,{maximumFractionDigits:2}):Math.round(n).toLocaleString())+' '+(c||'');
/* Google 항공권 검색 조건(tfs) — 구간 · 날짜 · 성인 1 · 일반석 · 편도/왕복을 protobuf로 만들어 base64 */
function gfTfs(fr,to,d,rd){const vi=n=>{const o=[];while(n>127){o.push(n&127|128);n>>>=7;}o.push(n);return o;},str=s=>{const b=[...new TextEncoder().encode(s)];return vi(b.length).concat(b);},
    fld=(f,bytes)=>vi(f<<3|2).concat(vi(bytes.length),bytes),sf=(f,s)=>vi(f<<3|2).concat(str(s)),en=(f,n)=>vi(f<<3).concat(vi(n)),
    leg=(a,b,dt)=>fld(3,sf(2,dt).concat(fld(13,sf(2,a)),fld(14,sf(2,b))));
  const B=leg(fr,to,d).concat(rd?leg(to,fr,rd):[],fld(8,[1]),en(9,1),en(19,rd?1:2));return btoa(String.fromCharCode(...B));}
function frLinks(fr,to,d,rd){const f=fr.toLowerCase(),t=to.toLowerCase(),y=frYmd(d),ry=rd?frYmd(rd):'',dom=isKR(fr)&&isKR(to);
  const sk=h=>`https://www.${h}/transport/flights/${f}/${t}/${y.slice(2)}/${ry?ry.slice(2)+'/':''}?adultsv2=1&cabinclass=economy&rtn=${ry?1:0}`;
  return [['스카이스캐너(한국)',sk('skyscanner.co.kr')],['스카이스캐너(일본)',sk('skyscanner.jp')],
    ['Google 항공권',`https://www.google.com/travel/flights/search?tfs=${encodeURIComponent(gfTfs(fr,to,d,rd))}&hl=ko&curr=${FR.cur||"KRW"}`],
    ['네이버 항공권',`https://flight.naver.com/flights/${dom?'domestic':'international'}/${fr}-${to}-${y}${ry?`/${to}-${fr}-${ry}`:''}?adult=1&fareType=${dom?'YC':'Y'}`],
    ['카약',`https://www.kayak.co.kr/flights/${fr}-${to}/${d}${rd?'/'+rd:''}?sort=price_a`]];}
const frRecs=()=>{plnInit();return Object.values(DB.far).filter(x=>x&&x.id&&!x.del);};
function frLegs(d0,n){return genLegs((dnum(d0)-1)*1440,(dnum(d0)+n+1)*1440).filter(l=>l.from===FR.fr&&l.to===FR.to&&l.date>=d0&&dnum(l.date)<dnum(d0)+n&&l.kind!=='F');}
function fareOpen(l){plnInit();if(l){FR.fr=l.from;FR.to=l.to;FR.d=l.date;FR.tab='one';}if(!FR.d)FR.d=today();$('frFr').value=FR.fr;$('frTo').value=FR.to;$('frD').value=FR.d;$('frN').value=String(FR.n);$('frRd').value=FR.rd;$('frCur').value=FR.cur;
  if(!$('frfSrc').options.length)$('frfSrc').innerHTML=FSRC.map(s=>`<option>${s}</option>`).join('');frForm(null);frTabSet(FR.tab||'sv');}
function frRender(){const ok=/^[A-Z]{3}$/.test(FR.fr)&&/^[A-Z]{3}$/.test(FR.to)&&FR.fr!==FR.to&&!!FR.d;$('frBody').hidden=!ok;$('frMsg').textContent=ok?'':'출발 · 도착 공항 코드(3글자)와 출발일을 입력해 주세요.';if(!ok)return;
  const A=(typeof aptOf==='function'&&aptOf(FR.fr))||{nm:FR.fr},B=(typeof aptOf==='function'&&aptOf(FR.to))||{nm:FR.to};
  $('frTtl').textContent=`${FR.fr} ${A.nm} → ${FR.to} ${B.nm} · ${FR.d}${FR.rd?' ~ '+FR.rd+' 왕복':' 편도'}`;
  $('frLinks').innerHTML=frLinks(FR.fr,FR.to,FR.d,FR.rd).map(([n,u])=>`<a class="frlk" target="_blank" rel="noopener" href="${esc(u)}">${n}</a>`).join('');
  const own=frOwn(),L=frLegs(FR.d,1),rv=canRev();
  $('frOwn').innerHTML=L.length?`<table class="slt"><tr><th>편명</th><th>출발–도착(현지)</th><th>기종</th><th>예약률</th>${rv?'<th>평균운임(예약 입력)</th>':''}<th>상태</th><th></th></tr>${L.map(l=>{const r=enteredRec(l),t=l.tail&&tailById(l.tail),seat=t?t.seats:PSEAT[l.ty]||0,lf=r&&r.b!=null&&seat?Math.round(r.b/seat*100)+'%':'–';
      return `<tr><td class="c mono">${esc(l.fn)}</td><td class="c mono">${frLt(l.dep,l.from)}–${frLt(l.arr,l.to)}</td><td class="c">${esc(t?TYPES[t.type].name:PTY[l.ty]||l.ty)}</td><td class="c mono">${lf}</td>${rv?`<td class="c mono">${r&&r.fr!=null?Math.round(r.fr).toLocaleString()+' 원':'–'}</td>`:''}<td class="c">${l.cnl?'결항':l.kind&&l.kind!=='S'?KSHORT[l.kind]:'정기'}</td><td class="c">${frCan()?`<button class="btn sm" data-fo="${esc(l.fn)}|${l.dep}">이 편 운임 기록</button>`:''}</td></tr>`;}).join('')}</table>`:`<p class="msg">${FR.d}에 ${own} ${FR.fr}–${FR.to} 편이 스케줄에 없습니다.</p>`;
  frCmp();frList();}
function frCmp(){const own=frOwn(),n=FR.n,rv=canRev(),R=frRecs().filter(x=>x.fr===FR.fr&&x.to===FR.to&&(FR.rd?x.tr==='R':x.tr!=='R')),rows=[];let ex=0;
  for(let i=0;i<n;i++){const d=dstr(dnum(FR.d)+i),xs=R.filter(x=>x.d===d),use=xs.filter(x=>x.cur===FR.cur);ex+=xs.length-use.length;
    const mine=use.filter(x=>x.cr===own),oth=use.filter(x=>x.cr!==own).sort((a,b)=>a.p-b.p),om=mine.length?Math.min(...mine.map(x=>x.p)):null,m0=oth[0]||null,md=oth.length?(oth.length%2?oth[(oth.length-1)/2].p:(oth[oth.length/2-1].p+oth[oth.length/2].p)/2):null;
    const L=frLegs(d,1),fs=L.map(l=>enteredRec(l)).filter(r=>r&&r.fr!=null),af=rv&&FR.cur==='KRW'&&fs.length?fs.reduce((s,r)=>s+r.fr,0)/fs.length:null,ck=xs.map(x=>x.ck||'').sort().pop()||'';
    const df=om!=null&&m0?om-m0.p:null;rows.push({d,L,om,m0,md,af,df,pct:df!=null?df/m0.p*100:null,cnt:xs.length,ck,oc:new Set(oth.map(x=>x.cr)).size});}
  const W='일월화수목금토';
  $('frCmp').innerHTML=`<table class="slt"><tr><th>출발일</th><th>자사 편</th><th>자사 최저(기록)</th>${rv&&FR.cur==='KRW'?'<th>자사 평균운임(예약 입력)</th>':''}<th>타사 최저</th><th>타사 중앙값</th><th>타사 수</th><th>차이(자사 − 타사 최저)</th><th>기록</th><th>최근 조회일</th></tr>${rows.map(r=>`<tr${r.d===FR.d?' class="on"':''}><td class="c mono">${r.d.slice(5)} (${W[new Date(r.d+'T00:00:00Z').getUTCDay()]})</td><td class="c mono">${r.L.length?r.L.map(l=>esc(l.fn)).join(' '):'–'}</td><td class="c mono">${frFmt(r.om,FR.cur)}</td>${rv&&FR.cur==='KRW'?`<td class="c mono">${r.af==null?'–':Math.round(r.af).toLocaleString()+' 원'}</td>`:''}<td class="c mono">${r.m0?frFmt(r.m0.p,FR.cur)+`<small class="alt">${esc(r.m0.cr)}${r.m0.fn?' '+esc(r.m0.fn):''}</small>`:'–'}</td><td class="c mono">${frFmt(r.md,FR.cur)}</td><td class="c mono">${r.oc||'–'}</td><td class="c mono">${r.df==null?'–':`<b class="${r.df>0?'ngc':'okc'}">${r.df>0?'+':'−'}${frFmt(Math.abs(r.df),'')}</b> <small>(${r.pct>0?'+':''}${r.pct.toFixed(1)}%)</small>`}</td><td class="c mono">${r.cnt||'–'}</td><td class="c mono">${r.ck?r.ck.slice(5):'–'}</td></tr>`).join('')}</table>
  <p class="msg">${esc(FR.cur)} 기록만 비교합니다${ex?` (다른 통화 ${ex}건 제외 — 위 「통화」를 변경하면 볼 수 있습니다)`:''}. 「자사」는 항공사 코드 ${esc(own)}인 기록입니다. 차이가 +이면 자사가 높고(빨강), −이면 낮습니다(초록). 판매 사이트의 표시 가격은 수하물 · 수수료 조건이 달라 항공사 직판가와 다를 수 있으니 「수하물」 · 「출처」를 함께 확인하세요.${rv&&FR.cur==='KRW'?' 평균운임(예약 입력)은 예약 입력 창에 입력한 그 날 자사 편의 평균운임(실제 판매 평균)입니다.':''}</p>`;}
function frList(){const own=frOwn(),q=FR.q.toUpperCase(),xs=frRecs().filter(x=>x.fr===FR.fr&&x.to===FR.to&&x.d>=FR.d&&dnum(x.d)<dnum(FR.d)+FR.n&&(!q||(x.cr+' '+(x.fn||'')+' '+(x.src||'')+' '+(x.memo||'')).toUpperCase().includes(q))).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.p-b.p),can=frCan();
  $('frCount').textContent=`${xs.length}건`;
  $('frTbl').innerHTML='<tr><th>출발일</th><th>항공사</th><th>편명</th><th>출발</th><th>운임</th><th>여정</th><th>수하물</th><th>출처</th><th>조회일</th><th>메모</th><th>입력자</th><th></th></tr>'+(xs.map(x=>`<tr class="${x.cr===own?'own':''}${x.id===FR.edit?' on':''}"><td class="c mono">${x.d.slice(5)}</td><td class="c mono"><b>${esc(x.cr)}</b></td><td class="c mono">${esc(x.fn||'')}</td><td class="c mono">${x.tm!=null?ntHM(x.tm):'–'}</td><td class="c mono">${frFmt(x.p,x.cur)}</td><td class="c">${x.tr==='R'?'왕복':'편도'}</td><td class="c">${x.bag==='Y'?'포함':x.bag==='N'?'미포함':'–'}</td><td class="c">${esc(x.src||'')}</td><td class="c mono">${esc((x.ck||'').slice(5))}</td><td class="l">${esc(x.memo||'')}</td><td class="c">${esc(x.by||'')}</td><td class="c">${can?`<button class="btn sm" data-fe="${x.id}">수정</button> <button class="btn sm danger" data-fd="${x.id}">삭제</button>`:''}</td></tr>`).join('')||'<tr><td colspan="12" class="c">이 노선 · 기간에 기록한 운임이 없습니다. 위 링크로 조회한 후 아래 칸에 입력하거나, 엑셀에서 붙여넣으세요.</td></tr>');}
function frForm(x,pre){FR.edit=x?x.id:null;FR.tok=x?recTok('far',x.id):'';const v=(id,val)=>$(id).value=val==null?'':val;$('frfEditing').textContent=i18nMsgL(x?`— ${x.cr} ${x.fn||''} 수정 중`:'');
  v('frfD',x?x.d:(pre&&pre.d)||FR.d);v('frfCr',x?x.cr:(pre&&pre.cr)||'');v('frfFn',x?x.fn:(pre&&pre.fn)||'');v('frfTm',x&&x.tm!=null?ntHM(x.tm):pre&&pre.tm!=null?ntHM(pre.tm):'');v('frfP',x?x.p:'');v('frfCur',x?x.cur:FR.cur);v('frfBag',x?x.bag:'');v('frfTr',x?x.tr:(FR.rd?'R':'O'));v('frfSrc',x?x.src:FSRC[0]);v('frfCk',x?x.ck:today());v('frfMemo',x?x.memo:'');}
function frSave(){const m=$('frfMsg');if(!frCan())return;const d=pDate($('frfD').value),cr=$('frfCr').value.trim().toUpperCase(),fn=$('frfFn').value.trim().toUpperCase().replace(/\s+/g,''),tm=$('frfTm').value.trim()?pClock($('frfTm').value):null,p=frNum($('frfP').value);
  if(!d){m.textContent='출발일을 입력해 주세요.';return;}if(!/^[A-Z0-9]{2,3}$/.test(cr)){m.textContent='항공사 코드(2글자, 예: KE · OZ · 7C)를 입력해 주세요.';return;}if(p==null){m.textContent='운임을 숫자로 입력해 주세요.';return;}
  if(recStale('far',FR.edit,FR.tok)){m.textContent=recStaleT();return;}
  const old=FR.edit&&DB.far[FR.edit],id=old?old.id:'F'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  planSave('far',id,{id,fr:FR.fr,to:FR.to,d,cr,fn:fn&&/^\d/.test(fn)?cr+fn:fn,tm,p,cur:$('frfCur').value,bag:$('frfBag').value,tr:$('frfTr').value,src:$('frfSrc').value,ck:pDate($('frfCk').value)||today(),memo:$('frfMemo').value.trim()});
  dirty();m.textContent=`${cr} ${fn} ${frFmt(p,$('frfCur').value)} 운임을 저장했습니다.`;const keep={d,cr:'',fn:''};frForm(null,keep);frRender();}
const FRH={d:/^(출발일|날짜|DATE|DEP\.?DATE)$/,cr:/^(항공사|CARRIER|AIRLINE)$/,fn:/^(편명|FLIGHT|FLT)$/,tm:/^(시각|출발|출발시각|TIME|DEP)$/,p:/^(운임|가격|요금|PRICE|FARE)$/,cur:/^(통화|CUR|CURRENCY)$/,bag:/^(수하물|BAG|BAGGAGE)$/,tr:/^(여정|구분|TRIP)$/,src:/^(출처|SOURCE|사이트)$/,ck:/^(조회일|확인일|CHECKED)$/,memo:/^(메모|비고|REMARK)$/};
function frImport(){const m=$('frImpMsg'),rows=tsvRows($('frTxt').value).filter(r=>r.some(Boolean));if(!rows.length){m.textContent='붙여넣은 내용이 없습니다.';return;}
  const hd=rows[0].map(c=>c.toUpperCase().replace(/[\s·()]/g,'')),mp={};hd.forEach((c,i)=>{for(const k in FRH)if(FRH[k].test(c)&&mp[k]==null)mp[k]=i;});let map=mp;if(mp.d!=null&&mp.p!=null)rows.shift();else map={d:0,cr:1,fn:2,tm:3,p:4,cur:5,bag:6,src:7,memo:8};
  let n=0;const bad=[];rows.forEach((r,i)=>{const g=k=>map[k]==null?'':(r[map[k]]||''),d=pDate(g('d')),cr=g('cr').toUpperCase(),p=frNum(g('p'));if(!d||!/^[A-Z0-9]{2,3}$/.test(cr)||p==null){bad.push(i+1);return;}
    const cu=g('cur').toUpperCase(),bg=g('bag'),id='F'+Date.now().toString(36)+i.toString(36)+Math.random().toString(36).slice(2,4);
    planSave('far',id,{id,fr:FR.fr,to:FR.to,d,cr,fn:(f=>f&&/^\d/.test(f)?cr+f:f)(g('fn').toUpperCase().replace(/\s+/g,'')),tm:g('tm')?pClock(g('tm')):null,p,cur:['KRW','JPY','USD'].includes(cu)?cu:FR.cur,bag:/^(Y|O|포함|있음|INCL)/i.test(bg)?'Y':/^(N|X|미포함|없음|EXCL)/i.test(bg)?'N':'',tr:/왕복|R/i.test(g('tr'))?'R':'O',src:g('src')||'기타',ck:pDate(g('ck'))||today(),memo:g('memo')});n++;});
  dirty();m.textContent=`${FR.fr}–${FR.to} 노선에 ${n}건을 등록했습니다.`+(bad.length?` 출발일 · 항공사 · 운임을 인식하지 못한 줄: ${bad.slice(0,8).join(', ')}번째${bad.length>8?' 외':''}.`:'');frRender();}
function fareInit(){const pg=$('pFare');if(!pg)return;svInit();
  const up=()=>{FR.fr=$('frFr').value.trim().toUpperCase();FR.to=$('frTo').value.trim().toUpperCase();FR.d=$('frD').value;FR.n=+$('frN').value||7;FR.rd=$('frRd').value;FR.cur=$('frCur').value;frRender();};
  ['frFr','frTo','frD','frN','frRd','frCur'].forEach(id=>$(id).addEventListener('change',up));
  $('frSwap').addEventListener('click',()=>{[FR.fr,FR.to]=[FR.to,FR.fr];$('frFr').value=FR.fr;$('frTo').value=FR.to;frRender();});
  $('frPrev').addEventListener('click',()=>{FR.d=dstr(dnum(FR.d)-1);$('frD').value=FR.d;frRender();});$('frNext').addEventListener('click',()=>{FR.d=dstr(dnum(FR.d)+1);$('frD').value=FR.d;frRender();});
  $('frfSave').addEventListener('click',frSave);$('frfNew').addEventListener('click',()=>{frForm(null);$('frfMsg').textContent='';frList();});
  $('frPaste').addEventListener('click',()=>{$('frImpBox').hidden=!$('frImpBox').hidden;});$('frImp').addEventListener('click',frImport);
  $('frTpl').addEventListener('click',async()=>{const ok=await clip('출발일\t항공사\t편명\t출발\t운임\t통화\t수하물\t출처\t메모\n'+FR.d+'\tKE\tKE701\t09:00\t289000\tKRW\t포함\t네이버 항공권\t\n'+FR.d+'\t7C\t7C1101\t07:30\t165000\tKRW\t미포함\t스카이스캐너\t');$('frImpMsg').textContent=ok===false?'이 화면에서는 복사 기능을 사용할 수 없습니다.':'빈 양식(제목 행 + 예시 두 행)을 복사했습니다. 엑셀에 붙여넣어 작성한 후 표 전체를 복사해 붙여넣으세요.';});
  $('frQ').addEventListener('input',e=>{FR.q=e.target.value.trim();frList();});
  pg.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.fo){const [fn,dep]=t.dataset.fo.split('|');frForm(null,{d:FR.d,cr:frOwn(),fn,tm:(v=>((v+sOff(FR.fr,v))%1440+1440)%1440)(+dep)});$('frfP').focus();}
    else if(t.dataset.fe){frForm(DB.far[t.dataset.fe]);frList();$('frForm').scrollIntoView({block:'nearest'});}
    else if(t.dataset.fd){const x=DB.far[t.dataset.fd];if(x&&await ask(`${x.d} ${x.cr} ${x.fn||''} ${frFmt(x.p,x.cur)} 기록을 삭제하시겠습니까?`)){planSave('far',x.id,Object.assign({},x,{del:1}));dirty();frRender();}}});}
/* ── 주간 운임 조사(v3.5): 정해 둔 노선 · 경쟁사 · 시점만 매주 같은 요일에 조사. 칸마다 링크, 최저 운임 숫자만 입력 ── */
const SV={wk:'',tr:'',tp:0,draft:null};
const svCfg=()=>{plnInit();const c=DB.fsv._cfg;return c&&!c.del?c:null;};
/* 예시(실제 조사 설정이 없고 「예시값 표시」가 켜져 있을 때만, 저장하지 않음) */
const svSmp=()=>!svCfg()&&!!DB.ui.sample;let _svs=null;
function svSample(){const cw=svWeekBase(1),key=cw+'|'+DB.pats.length+'|'+frOwn();if(_svs&&_svs.k===key)return _svs;const cnt={};
  for(const p of allPats()){if(!/^[A-Z]{3}$/.test(p.fr||'')||!/^[A-Z]{3}$/.test(p.to||'')||!isKR(p.fr))continue;const k=p.fr+'|'+p.to;cnt[k]=(cnt[k]||0)+String(p.dow||'').length;}
  const JP=/^(NRT|HND|KIX|FUK|NGO|CTS|OKA|KMJ|KOJ|TAK|HIJ|SDJ|KMI|OIT)$/,CN=/^(PEK|PKX|PVG|SHA|TAO|SHE|DLC|CAN|SZX|HGH|YNJ)$/,SEA=/^(BKK|SGN|HAN|DAD|CXR|PQC|MNL|CEB|SIN|KUL|DPS|CGK|TPE|KHH|HKG|MFM)$/;
  const srt=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).filter((k,i,a)=>a.findIndex(z=>z.split('|')[1]===k.split('|')[1])===i),dm=srt.filter(k=>isKR(k.split('|')[1])).slice(0,1),it=[];for(const re of [JP,SEA,CN,JP,SEA]){const k=srt.find(x=>re.test(x.split('|')[1])&&it.indexOf(x)<0);if(k)it.push(k);}
  const rts=dm.concat(it).concat(srt.filter(k=>!isKR(k.split('|')[1])&&it.indexOf(k)<0)).slice(0,5).map(k=>{const [fr,to]=k.split('|'),dom=isKR(to);
    return {fr,to,cr:dom?['KE','OZ','7C','LJ']:JP.test(to)?['KE','OZ','7C']:CN.test(to)?['KE','OZ','MU']:SEA.test(to)?['KE','VJ','7C']:['KE','OZ']};});
  const cfg={dow:1,pts:[7,30,60],cur:'KRW',rts,smp:1},own=frOwn(),recs=[];
  const base=to=>isKR(to)?72000:JP.test(to)?245000:CN.test(to)?265000:SEA.test(to)?330000:620000,cf=c=>c===own?.96:/^(KE|OZ|MU|JL|NH|CX|SQ|TG)$/.test(c)?1.28:.86,pf={7:1.22,30:1,60:.9};
  for(let i=0;i<13;i++){const w=dstr(dnum(cw)-7*i);for(const r of rts)for(const p of cfg.pts){const d=dstr(dnum(w)+p),m=+d.slice(5,7),sea=1+((m===12||m===1||m===7||m===8)?.12:(m===11||m===3)?-.06:0);
    for(const c of [own].concat(r.cr)){const h=hash(r.fr+r.to+c+w+p),v=base(r.to)*cf(c)*pf[p]*sea*(1+(i-6)*.004*(c===own?-1:1))*(.92+h*.16);recs.push({id:'SV'+recs.length,fr:r.fr,to:r.to,d,cr:c,p:Math.round(v/100)*100,cur:'KRW',sv:w,src:'예시',smp:1});}}}
  cfg.seat=1;const ls={},olc={};   // 예시: 경쟁사 예약률은 자사 예약률 근처(평균 약 4%p 낮게, 빌드 3.16.4)
  for(const x of recs){const r=rts.find(q=>q.fr===x.fr&&q.to===x.to),sp=cpSup(x.fr,x.to,x.cr,r).s,dd=dnum(x.d)-dnum(x.sv),h=hash('L'+x.id+x.sv),ok=(()=>{const k=x.fr+x.to+x.d;if(!(k in olc)){const v=cpOwnLf(x.fr,x.to,x.d);olc[k]=v==null?null:v/100;}return olc[k];})(),lf=Math.min(.98,Math.max(.12,ok!=null?ok-.04+(h-.5)*.1:.97-dd/95+(x.cr===own?-.03:0)+(h-.5)*.16));ls[fstK(x.sv,x.fr,x.to,x.d,x.cr)]={ls:Math.round(sp*(1-lf)),smp:1};}
  _svs={k:key,cfg,recs,ls};return _svs;}
const svC=()=>svCfg()||(svSmp()?svSample().cfg:null),svRecs=()=>svSmp()?svSample().recs:frRecs();
/* 경쟁사 남은 좌석(주간 조사) → 예약률 추정 */
const fstK=(wk,fr,to,d,cr)=>[wk,fr,to,d,cr].join('|');
function fstRec(wk,fr,to,d,cr){const k=fstK(wk,fr,to,d,cr);if(svSmp())return svSample().ls[k]||null;plnInit();const x=DB.fst[k];return x&&!x.del?x:null;}
const CP_DEF={KE:240,OZ:230,'7C':189,LJ:189,TW:189,BX:189,ZE:189,RS:189,RF:189,YP:330,VJ:220,VN:200,MU:200,CA:200,CZ:200,JL:190,NH:190,MM:180,GK:180,CX:280,SQ:280,TG:300,PR:200,'5J':180,VZ:189,FD:180};
function cpSup(fr,to,cr,r){const m=r&&r.sup&&r.sup[cr];if(m)return {s:m,e:'입력'};const kr=isKR(fr)?fr:to,fo=isKR(fr)?to:fr,rk=cr+'|'+kr+'-'+fo,C=DB.mkCfg||{},cm=(C.rt||{})[rk],am=(C.al||{})[cr];
  if(cm&&cm.s)return {s:+cm.s,e:'추정표'};if(am&&am.s)return {s:+am.s,e:'추정표'};const D=MK&&MK.d;if(D&&D.spfR){if(D.spfR[rk])return {s:Math.round(D.spfR[rk]),e:'노선 실적'};if(D.spfA[cr])return {s:Math.round(D.spfA[cr]),e:'항공사 평균'};}
  return {s:CP_DEF[cr]||189,e:'기본값'};}
function cpOwnLf(fr,to,d){const t=dnum(d),L=sxLegs(t,t,'','').filter(l=>l.from===fr&&l.to===to);if(!L.length)return null;const V=aggV(dashAgg(L,()=>'a').tot);return V.lf;}
const svSupMap=s=>{const o={};String(s||'').toUpperCase().replace(/([A-Z0-9]{2,3})\s*[:= ]?\s*(\d{2,3})/g,(m,a,n)=>{o[a]=+n;return m;});return o;},svSupTxt=o=>Object.keys(o||{}).map(k=>k+' '+o[k]).join(', ');
function svLfCell(r,wk,d,crs){if(!svC()||!svC().seat)return '';const own=frOwn(),ol=cpOwnLf(r.fr,r.to,d),it=crs.slice(1).map(cr=>{const x=fstRec(wk,r.fr,r.to,d,cr);if(!x||x.ls==null)return null;const sp=x.sup||cpSup(r.fr,r.to,cr,r).s;return {cr,lf:Math.max(0,Math.min(100,(sp-x.ls)/sp*100))};}).filter(Boolean);
  return it.map(o=>`<span class="cplf${ol!=null&&o.lf>ol+10?' hi':ol!=null&&o.lf<ol-10?' lo':''}">${esc(o.cr)} ${Math.round(o.lf)}%</span>`).join(' ')+(ol!=null?` <span class="cplf own">${esc(own)} ${Math.round(ol)}%</span>`:'')||'–';}
/* 보고서용 요약: 최근 조사 주의 노선 · 경쟁사별 공급석 · 남은 좌석 · 예약률 추정 */
function cpSum(stn,days,inF){const c=svC();if(!c||!c.seat)return {rows:[],msgs:[]};const t0=dnum(today()),own=frOwn(),rows=[],msgs=[];
  for(const r of c.rts||[]){if(stn&&r.fr!==stn&&r.to!==stn)continue;if(inF&&!inF({from:r.fr,to:r.to}))continue;
    let wk=null;for(let i=0;i<Math.ceil(days/7)+1&&!wk;i++){const w=svWeek(dstr(t0-7*i));if((c.pts||[]).some(p=>(r.cr||[]).some(cr=>{const x=fstRec(w,r.fr,r.to,dstr(dnum(w)+p),cr);return x&&x.ls!=null;})))wk=w;}if(!wk)continue;
    const ol=[];for(const p of c.pts||[]){const v=cpOwnLf(r.fr,r.to,dstr(dnum(wk)+p));if(v!=null)ol.push(v);}const own2=ol.length?ol.reduce((a,b)=>a+b,0)/ol.length:null;
    for(const cr of r.cr||[]){let n=0,sup=0,left=0,fare=null;for(const p of c.pts||[]){const d=dstr(dnum(wk)+p),x=fstRec(wk,r.fr,r.to,d,cr);if(x&&x.ls!=null){const sp=x.sup||cpSup(r.fr,r.to,cr,r).s;n++;sup+=sp;left+=Math.min(sp,x.ls);}const f=svCellRec(wk,r.fr,r.to,d,cr);if(f&&f.p!=null&&(fare==null||f.p<fare))fare=f.p;}
      if(!n)continue;const lf=sup?(sup-left)/sup*100:null;rows.push({rk:r.fr+'–'+r.to,cr,n,sup,left,lf,own:own2,fare,cur:c.cur||'KRW',wk});}}
  rows.sort((a,b)=>(b.lf-(b.own||0))-(a.lf-(a.own||0)));const hi=rows.filter(o=>o.own!=null&&o.lf!=null&&o.lf>o.own+10);
  if(hi.length)msgs.push({s:'w',t:`경쟁사 예약률(남은 좌석 조사 추정)이 자사 대비 10%p 이상 높은 노선: ${hi.slice(0,3).map(o=>`<b>${esc(o.rk)}</b> ${esc(o.cr)} ${Math.round(o.lf)}%(자사 ${Math.round(o.own)}%)`).join(', ')} — 운임 · 판매 채널 점검 필요`});
  else if(rows.length)msgs.push({s:'g',t:`경쟁사 예약률 추정(조사 ${rows.length}건): 자사와 비슷하거나 낮음`});
  return {rows,msgs};}
function svWeekBase(dw){const t=dnum(today());return dstr(t-((isoDow(t)-dw+7)%7));}
const svCrs=s=>[...new Set(String(s||'').toUpperCase().split(/[\s,;/·]+/).filter(x=>/^[A-Z0-9]{2,3}$/.test(x)))];
function svWeek(d){const c=svC(),dw=c?+c.dow||1:1,t=dnum(d||today());return dstr(t-((isoDow(t)-dw+7)%7));}
function svCellRec(wk,fr,to,d,cr){for(const x of svRecs())if(x.sv===wk&&x.fr===fr&&x.to===to&&x.d===d&&x.cr===cr)return x;return null;}
function svStat(wk,real){const c=real?svCfg():svC();if(!c)return {tot:0,done:0,rts:[]};const own=frOwn();let tot=0,done=0;const rts=[];
  for(const r of c.rts||[]){let rt=0,rd=0;for(const p of c.pts||[]){const d=dstr(dnum(wk)+p);for(const cr of [own].concat(r.cr||[])){rt++;if(svCellRec(wk,r.fr,r.to,d,cr))rd++;}}tot+=rt;done+=rd;rts.push({r,tot:rt,done:rd});}return {tot,done,rts};}
function svRender(){const c=svC(),smp=svSmp(),can=frCan()&&!smp,own=frOwn(),cw=svWeek();
  const wks=[];for(let i=0;i<13;i++)wks.push(dstr(dnum(cw)-7*i));if(!SV.wk||wks.indexOf(SV.wk)<0)SV.wk=cw;
  $('svWk').innerHTML=wks.map((w,i)=>`<option value="${w}">${w} (${DOWK[isoDow(dnum(w))]})${i===0?' — 이번 주':''}</option>`).join('');$('svWk').value=SV.wk;$('svCfgBtn').hidden=!frCan();$('svSmpNote').hidden=!smp;
  if(!c){$('svGrid').innerHTML=`<div class="form wide"><p class="msg">조사할 노선이 아직 없습니다.${can?' 「조사 설정」에서 노선 · 경쟁사 · 조사 시점을 지정해 주세요. 「운항 노선 자동 입력」을 누르면 운항 편이 많은 노선부터 채워집니다.':' 입력 권한이 있는 직원이 「조사 설정」을 해야 합니다.'}</p></div>`;$('svProg').textContent='';$('svState').textContent='';svTrend();if(can&&$('svCfg').hidden)svCfgOpen();return;}
  const S=svStat(SV.wk);$('svProg').textContent=`${S.done} / ${S.tot}칸 입력${S.tot&&S.done>=S.tot?' — 완료':''}`;$('svState').textContent=`조사 요일 ${DOWK[+c.dow||1]}요일 · 시점 ${(c.pts||[]).map(p=>'D-'+p).join(' · ')} · ${c.cur||'KRW'}`;
  const W='일월화수목금토';
  $('svGrid').innerHTML=(c.rts||[]).map((r,ri)=>{const crs=[own].concat(r.cr||[]),A=(typeof aptOf==='function'&&aptOf(r.to))||{nm:r.to};
    return `<div class="form svcard"><h3>${esc(r.fr)}–${esc(r.to)} <small>${esc(A.nm)}</small></h3><div class="tscroll"><table class="slt svt"><tr><th>시점</th><th>출발일</th><th>바로 열기</th>${crs.map((cr,i)=>`<th>${i?esc(cr):esc(cr)+' (자사)'}${c.seat?'<br><small>운임 · 남은 좌석</small>':''}</th>`).join('')}<th>자사 − 타사 최저</th>${c.seat?'<th>예약률 추정</th>':''}</tr>${(c.pts||[]).map(p=>{const d=dstr(dnum(SV.wk)+p),vs=crs.map(cr=>{const x=svCellRec(SV.wk,r.fr,r.to,d,cr);return x?x.p:null;}),oth=vs.slice(1).filter(v=>v!=null),om=vs[0],mn=oth.length?Math.min(...oth):null,df=om!=null&&mn!=null?om-mn:null,cur=c.cur||'KRW';
      return `<tr><td class="c mono svp">D-${p}</td><td class="c mono svd">${d.slice(5)} (${W[new Date(d+'T00:00:00Z').getUTCDay()]})</td><td class="c nw">${frLinks(r.fr,r.to,d,'').map(([n,u],k)=>`<a class="svlk" tabindex="-1" target="_blank" rel="noopener" href="${esc(u)}" title="${n}">${['스카이','스카이(일)','구글','네이버','카약'][k]||n}</a>`).join('')}</td>${crs.map((cr,i)=>`<td class="c svc" data-l="${esc(cr)}${i?'':' '+tL('(자사)','(ours)')}"><input class="svin mono${vs[i]!=null&&mn!=null&&i>0&&vs[i]===mn?' min':''}" inputmode="numeric" data-sv="${ri}|${p}|${esc(cr)}" value="${vs[i]==null?'':Number(vs[i]).toLocaleString()}" ${can?'':`disabled title="${smp?'예시 화면입니다. 「조사 설정」을 저장하면 입력할 수 있습니다.':'입력 권한이 없습니다.'}"`} aria-label="${esc(r.fr+'-'+r.to+' '+d+' '+cr)} 최저 운임">${c.seat?(()=>{const x=fstRec(SV.wk,r.fr,r.to,d,cr);return `<input class="svls mono" inputmode="numeric" data-ls="${ri}|${p}|${esc(cr)}" value="${x&&x.ls!=null?x.ls:''}" placeholder="${i?'남은 석':'자사'}" ${can&&i?'':'disabled'} title="${i?'항공사 사이트에서 확인한 남은(판매 가능) 좌석 수 · 편당 좌석 '+cpSup(r.fr,r.to,cr,r).s+'석('+cpSup(r.fr,r.to,cr,r).e+') 기준으로 예약률을 추정합니다':'자사 예약률은 예약 입력 자료로 자동 계산합니다'}" aria-label="${esc(r.fr+'-'+r.to+' '+d+' '+cr)} 남은 좌석">`;})():''}</td>`).join('')}<td class="c mono svdf" data-l="${tL('자사 − 타사 최저','Ours − lowest competitor')}">${df==null?'–':`<b class="${df>0?'ngc':'okc'}">${df>0?'+':'−'}${frFmt(Math.abs(df),'')}</b> <small>(${df>0?'+':''}${(df/mn*100).toFixed(1)}%)</small>`}</td>${c.seat?`<td class="c svlf" data-l="${tL('예약률 추정','Est. load factor')}">${svLfCell(r,SV.wk,d,crs)}</td>`:''}</tr>`;}).join('')}</table></div></div>`;}).join('')+`<p class="msg">${tL(`칸에는 그 항공사의 <b>최저 운임(세금 · 유류할증료 포함, 성인 1명 · 편도 · ${esc(c.cur||'KRW')})</b>만 입력합니다. Tab 키로 다음 칸으로 이동하고, 입력하면 바로 저장되어 팀에 공유됩니다. 칸을 비우면 그 기록이 삭제됩니다. 초록 칸은 타사 최저입니다.`,`Enter only each airline’s <b>lowest fare (incl. taxes and fuel surcharge, 1 adult, one-way, ${esc(c.cur||'KRW')})</b>. Press Tab to move to the next cell; entries are saved and shared with the team immediately. Clearing a cell deletes that record. Green cells are the lowest competitor fare.`)}</p>`;
  svTrend();}
/* 칸 하나를 저장한 뒤 그 줄만 다시 계산(표 전체를 다시 그리지 않아 Tab 이동이 끊기지 않음) */
function svRow(tr){if(!tr)return;const ins=[...tr.querySelectorAll('.svin')],vs=ins.map(x=>frNum(x.value)),oth=vs.slice(1).filter(v=>v!=null),om=vs[0],mn=oth.length?Math.min(...oth):null,df=om!=null&&mn!=null?om-mn:null;
  ins.forEach((x,i)=>{x.classList.toggle('min',i>0&&vs[i]!=null&&vs[i]===mn);if(vs[i]!=null)x.value=Math.round(vs[i]).toLocaleString();});
  tr.querySelector('.svdf').innerHTML=df==null?'–':`<b class="${df>0?'ngc':'okc'}">${df>0?'+':'−'}${frFmt(Math.abs(df),'')}</b> <small>(${df>0?'+':''}${(df/mn*100).toFixed(1)}%)</small>`;
  const lc=tr.querySelector('.svlf'),i0=ins[0]&&ins[0].dataset.sv;if(lc&&i0){const c=svC(),[ri,p]=i0.split('|'),r=c&&c.rts[+ri];if(r)lc.innerHTML=svLfCell(r,SV.wk,dstr(dnum(SV.wk)+ +p),[frOwn()].concat(r.cr||[]));}
  const S=svStat(SV.wk);$('svProg').textContent=`${S.done} / ${S.tot}칸 입력${S.tot&&S.done>=S.tot?' — 완료':''}`;try{todoSoon();}catch(e){}}
function svSetLs(inp){if(!frCan())return;const c=svCfg();if(!c)return;const [ri,p,cr]=inp.dataset.ls.split('|'),r=c.rts[+ri];if(!r)return;const d=dstr(dnum(SV.wk)+ +p),v=frNum(inp.value),k=fstK(SV.wk,r.fr,r.to,d,cr);plnInit();const x=DB.fst[k];
  if(v==null){if(x&&!x.del){planSave('fst',k,Object.assign({},x,{del:1}));dirty();}}else{planSave('fst',k,{id:k,sv:SV.wk,fr:r.fr,to:r.to,d,cr,ls:Math.max(0,Math.round(v)),ck:today()});dirty();inp.value=Math.max(0,Math.round(v));}}
function svSet(inp){if(!frCan())return;const c=svCfg();if(!c)return;const [ri,p,cr]=inp.dataset.sv.split('|'),r=c.rts[+ri];if(!r)return;const d=dstr(dnum(SV.wk)+ +p),v=frNum(inp.value),x=svCellRec(SV.wk,r.fr,r.to,d,cr);
  if(v==null){if(x){planSave('far',x.id,Object.assign({},x,{del:1}));dirty();}}
  else{const id=x?x.id:'F'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);planSave('far',id,Object.assign({},x||{},{id,fr:r.fr,to:r.to,d,cr,fn:x?x.fn:'',tm:null,p:Math.round(v),cur:c.cur||'KRW',bag:x?x.bag:'',tr:'O',src:'주간 조사',ck:today(),sv:SV.wk,memo:x?x.memo:''}));dirty();}}
function svTrend(){const c=svC(),el=$('svTc');if(!c||!(c.rts||[]).length){el.innerHTML='<p class="msg">조사 설정 후 기록이 쌓이면 표시됩니다.</p>';$('svTt').innerHTML='';$('svTr').innerHTML='';$('svTp').innerHTML='';return;}
  const rk=r=>r.fr+'-'+r.to;if(!SV.tr||!c.rts.some(r=>rk(r)===SV.tr))SV.tr=rk(c.rts[0]);if(!(c.pts||[]).includes(SV.tp))SV.tp=(c.pts||[30])[Math.min(1,(c.pts||[]).length-1)]||0;
  $('svTr').innerHTML=c.rts.map(r=>`<option value="${rk(r)}">${r.fr}–${r.to}</option>`).join('');$('svTr').value=SV.tr;$('svTp').innerHTML=(c.pts||[]).map(p=>`<option value="${p}">출발 ${p}일 전</option>`).join('');$('svTp').value=String(SV.tp);
  const r=c.rts.find(x=>rk(x)===SV.tr),own=frOwn(),cur=c.cur||'KRW',wks=[];for(let i=11;i>=0;i--)wks.push(dstr(dnum(svWeek())-7*i));
  const rows=wks.map(w=>{const d=dstr(dnum(w)+SV.tp),xs=svRecs().filter(x=>x.sv===w&&x.fr===r.fr&&x.to===r.to&&x.d===d&&x.cur===cur),o=xs.filter(x=>x.cr===own),t=xs.filter(x=>x.cr!==own).sort((a,b)=>a.p-b.p);return {w,own:o.length?o[0].p:null,oth:t.length?t[0].p:null,cr:t.length?t[0].cr:''};});
  const vals=rows.flatMap(x=>[x.own,x.oth]).filter(v=>v!=null);
  if(!vals.length){el.innerHTML='<p class="msg">이 노선 · 시점의 조사 기록이 아직 없습니다.</p>';$('svTt').innerHTML='';return;}
  const W2=Math.max(260,el.clientWidth),Hh=220,ml=70,mr=70,mt=12,mb=26,pw=W2-ml-mr,ph=Hh-mt-mb,lo=Math.min(...vals),hi=Math.max(...vals),pd=(hi-lo)*.15||hi*.1||1,y0=Math.max(0,lo-pd),y1=hi+pd,X=i=>ml+i/(rows.length-1)*pw,Y=v=>mt+ph-(v-y0)/(y1-y0)*ph;
  let g='';for(let k=0;k<=4;k++){const v=y0+(y1-y0)*k/4;g+=`<line x1="${ml}" x2="${W2-mr}" y1="${Y(v)}" y2="${Y(v)}" class="gr${k===0?' ax':''}"/><text x="${ml-6}" y="${Y(v)+4}" class="yl">${Math.round(v).toLocaleString()}</text>`;}
  rows.forEach((x,i)=>{if(i%2===0||i===rows.length-1)g+=`<text x="${X(i)}" y="${Hh-8}" class="xl">${x.w.slice(5)}</text>`;});
  const ln=(k,cls)=>{let d='',on=false;rows.forEach((x,i)=>{if(x[k]==null){on=false;return;}d+=(on?'L':'M')+X(i).toFixed(1)+','+Y(x[k]).toFixed(1);on=true;});return `<path class="${cls}" d="${d}"/>`+rows.map((x,i)=>x[k]==null?'':`<circle class="${cls}d" cx="${X(i)}" cy="${Y(x[k])}" r="3.5"/>`).join('');};
  const last=k=>{for(let i=rows.length-1;i>=0;i--)if(rows[i][k]!=null)return i;return -1;},lo2=last('own'),lt=last('oth');
  el.innerHTML=`<svg width="${W2}" height="${Hh}" role="img" aria-label="조사 주별 최저 운임 꺾은선">${g}${ln('oth','pcly')}${ln('own','pccu')}${lo2>=0?`<text class="pcl" x="${X(lo2)+7}" y="${Y(rows[lo2].own)+4}">자사</text>`:''}${lt>=0?`<text class="pcl" x="${X(lt)+7}" y="${Y(rows[lt].oth)+4}">타사 최저</text>`:''}</svg><div class="lgd"><span><i class="sw"></i>자사(${esc(own)})</span><span><i class="sw ly"></i>타사 최저</span></div>`;
  $('svTt').innerHTML=`<table class="slt"><tr><th>조사 주</th>${rows.map(x=>`<th>${x.w.slice(5)}</th>`).join('')}</tr><tr><td class="c">자사</td>${rows.map(x=>`<td class="c mono">${x.own==null?'–':x.own.toLocaleString()}</td>`).join('')}</tr><tr><td class="c">타사 최저</td>${rows.map(x=>`<td class="c mono">${x.oth==null?'–':x.oth.toLocaleString()}<small>${esc(x.cr)}</small></td>`).join('')}</tr></table>`;}
function svCfgOpen(){const c=svCfg()||(svSmp()?JSON.parse(JSON.stringify(svSample().cfg)):null)||{dow:1,pts:[7,30,60],cur:'KRW',rts:[]};SV.draft=JSON.parse(JSON.stringify(c.rts||[]));$('svDow').value=String(c.dow||1);$('svPts').value=(c.pts||[]).join(', ');$('svCur').value=c.cur||'KRW';$('svSeat').checked=!!c.seat;$('svCfg').hidden=false;svCfgRows();if(!MK.d&&!MK.busy)mkLoad().then(()=>{if(!$('svCfg').hidden)svCfgRows();}).catch(()=>{});}
function svCfgRows(){$('svRts').innerHTML='<tr><th>순서</th><th>출발</th><th>도착</th><th>경쟁사(항공사 코드)</th><th>편당 좌석(선택)</th><th></th></tr>'+(SV.draft.map((r,i)=>`<tr><td class="c">${i+1}</td><td class="c"><input class="mono" maxlength="3" style="width:56px" data-sf="${i}|fr" value="${esc(r.fr||'')}"></td><td class="c"><input class="mono" maxlength="3" style="width:56px" data-sf="${i}|to" value="${esc(r.to||'')}"></td><td class="c"><input class="mono" style="width:200px" data-sf="${i}|cr" value="${esc((r.cr||[]).join(', '))}" placeholder="예: KE, OZ"></td><td class="c"><input class="mono" style="width:190px" data-sf="${i}|sup" value="${esc(svSupTxt(r.sup))}" placeholder="${esc((r.cr||[]).slice(0,3).map(cr=>cr+' '+cpSup(r.fr||'',r.to||'',cr,null).s).join(', ')||'예: KE 189, OZ 174')}" title="비워 두면 시장 분석 「공급석 추정표」 → 노선 실적 → 항공사 평균 → 기본값 순으로 사용합니다"></td><td class="c"><button class="btn sm" data-sm="${i}|-1" title="위로">▲</button> <button class="btn sm" data-sm="${i}|1" title="아래로">▼</button> <button class="btn sm danger" data-sx="${i}">삭제</button></td></tr>`).join('')||'<tr><td colspan="6" class="c">노선이 없습니다. 「노선 추가」 또는 「운항 노선 자동 입력」을 누르세요.</td></tr>');}
function svCfgSave(){const m=$('svCfgMsg');if(!frCan())return;$('svRts').querySelectorAll('[data-sf]').forEach(inp=>{const [i,k]=inp.dataset.sf.split('|'),r=SV.draft[+i];if(!r)return;r[k]=k==='cr'?svCrs(inp.value):k==='sup'?svSupMap(inp.value):inp.value.trim().toUpperCase();});
  const own=frOwn(),rts=SV.draft.filter(r=>/^[A-Z]{3}$/.test(r.fr)&&/^[A-Z]{3}$/.test(r.to)&&r.fr!==r.to).map(r=>{const o={fr:r.fr,to:r.to,cr:(r.cr||[]).filter(x=>x!==own).slice(0,6)};if(r.sup&&Object.keys(r.sup).length)o.sup=r.sup;return o;}),pts=[...new Set($('svPts').value.split(/[\s,;]+/).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=365))].sort((a,b)=>a-b).slice(0,6);
  if(!pts.length){m.textContent='조사 시점을 숫자로 입력해 주세요(예: 7, 30, 60).';return;}const bad=SV.draft.length-rts.length;
  planSave('fsv','_cfg',{id:'_cfg',dow:+$('svDow').value||1,pts,cur:$('svCur').value,rts,seat:$('svSeat').checked?1:0});dirty();m.textContent=`노선 ${rts.length}개 · 시점 ${pts.length}개를 저장했습니다.`+(bad?` 공항 코드가 올바르지 않은 ${bad}행은 제외했습니다.`:'');SV.draft=JSON.parse(JSON.stringify(rts));svCfgRows();if(rts.length)$('svCfg').hidden=true;svRender();$('svProg').textContent+=' · '+m.textContent;}
function svFill(){const cnt={};for(const p of allPats()){if(!/^[A-Z]{3}$/.test(p.fr||'')||!/^[A-Z]{3}$/.test(p.to||''))continue;const k=p.fr+'|'+p.to;cnt[k]=(cnt[k]||0)+String(p.dow||'').length;}
  const have=new Set(SV.draft.map(r=>r.fr+'|'+r.to)),top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).filter(k=>!have.has(k)&&(isKR(k.slice(0,3))||!have.has(k.slice(4)+'|'+k.slice(0,3)))).slice(0,Math.max(0,8-SV.draft.length));
  top.forEach(k=>SV.draft.push({fr:k.slice(0,3),to:k.slice(4),cr:[]}));svCfgRows();$('svCfgMsg').textContent=top.length?`운항 횟수가 많은 노선 ${top.length}개를 추가했습니다. 경쟁사를 입력하고 「저장」을 누르세요.`:'추가할 노선이 없습니다.';}
function frTabSet(v){FR.tab=v;$('frSv').hidden=v!=='sv';$('frOne').hidden=v!=='one';$('frTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));if(v==='sv')svRender();else frRender();}
function svInit(){$('frTab').addEventListener('click',e=>{const b=e.target.closest('button');if(b)frTabSet(b.dataset.v);});
  $('svWk').addEventListener('change',()=>{SV.wk=$('svWk').value;svRender();});$('svCfgBtn').addEventListener('click',()=>{if($('svCfg').hidden)svCfgOpen();else $('svCfg').hidden=true;});
  $('svGrid').addEventListener('change',e=>{const i=e.target.closest('.svin');if(i){svSet(i);svRow(i.closest('tr'));}const j=e.target.closest('.svls');if(j){svSetLs(j);svRow(j.closest('tr'));}});
  $('svAdd').addEventListener('click',()=>{svCfgSaveDraft();SV.draft.push({fr:'',to:'',cr:[]});svCfgRows();});$('svFill').addEventListener('click',()=>{svCfgSaveDraft();svFill();});$('svSave').addEventListener('click',svCfgSave);
  $('svRts').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;svCfgSaveDraft();if(b.dataset.sx!=null)SV.draft.splice(+b.dataset.sx,1);else if(b.dataset.sm){const [i,dd]=b.dataset.sm.split('|').map(Number),j=i+dd;if(j>=0&&j<SV.draft.length)[SV.draft[i],SV.draft[j]]=[SV.draft[j],SV.draft[i]];}svCfgRows();});
  $('svTr').addEventListener('change',()=>{SV.tr=$('svTr').value;svTrend();});$('svTp').addEventListener('change',()=>{SV.tp=+$('svTp').value;svTrend();});}
function svCfgSaveDraft(){$('svRts').querySelectorAll('[data-sf]').forEach(inp=>{const [i,k]=inp.dataset.sf.split('|'),r=SV.draft[+i];if(r)r[k]=k==='cr'?svCrs(inp.value):k==='sup'?svSupMap(inp.value):inp.value.trim().toUpperCase();});}
