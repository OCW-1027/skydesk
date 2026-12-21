/* ══════════ 3.143.0 D3 운항 → 실시간 운항 「자사기 위치」 ══════════
   스케줄상 지금 비행 중인 자사 편(바차트)을 공개 ADS-B(adsb.lol, 키 없음)에서 찾음: 배정된 기재는 등록부호, 없으면 ICAO 호출부호(항공사 코드 + 편 번호).
   서버(adsb)가 한 번에 30대까지 대신 조회하고 30초 캐시. 1분 자동 갱신은 이 화면을 보고 있을 때만 */
const ADS={busy:0,rows:null,at:0,err:'',T:0};
const ADS_ICAO={TW:'TWB','7C':'JJA',LJ:'JNA',BX:'ABL',RS:'ASV',ZE:'ESR',KE:'KAL',OZ:'AAR',YP:'APZ',RF:'EOK',VL:'VLA'};
function adsCs(fn){const m=/^([A-Z0-9]{2})(\d{1,4})[A-Z]?$/.exec(String(fn||'').toUpperCase());if(!m)return '';const p=ADS_ICAO[m[1]];return p?p+String(+m[2]):'';}
function adsAir(){const now=Math.floor(Date.now()/60000);return genLegs(now-1440,now+60).filter(l=>!l.cnl&&l.kind!=='F'&&l.dep<=now&&l.arr>=now&&!(lvMode()&&LV.recs[l.id]&&LV.recs[l.id].st==='CNL')).sort((a,b)=>a.dep-b.dep).slice(0,30);}
async function adsLoad(){if(ADS.busy)return;const m=$('lvPosMsg');
  if(window.SD_DEMO){ADS.err='시연에서는 실제 위치를 받지 않습니다.';adsDraw();return;}
  if(!(typeof lgSrv==='function'&&lgSrv())){ADS.err='서버에 연결된 사이트에서 씁니다.';adsDraw();return;}
  const L=adsAir();if(!L.length){ADS.rows=[];ADS.err='';ADS.at=Date.now();adsDraw();return;}
  const reg=[],cs=[],Q=L.map(l=>{const t=String(l.tail||'').toUpperCase().replace(/\s+/g,'');if(/^[A-Z0-9-]{3,10}$/.test(t)){reg.push(t);return {l,k:'r',q:t};}const c=adsCs(l.fn);if(c){cs.push(c);return {l,k:'c',q:c};}return {l,k:'',q:''};});
  ADS.busy=1;if(m)m.textContent='불러오는 중…';
  try{const r=await gApi('GET',`adsb?q=${encodeURIComponent([...new Set(reg)].join(','))}&c=${encodeURIComponent([...new Set(cs)].join(','))}`);
    if(!r.ok){ADS.err=r.err||'위치를 받지 못했습니다.';}else{const M={};(r.ac||[]).forEach(a=>{M[a.k+':'+a.q]=a;});ADS.rows=Q.map(x=>Object.assign({},x,{a:x.k?M[x.k+':'+x.q]||{none:1}:{none:1,nokey:1}}));ADS.err='';ADS.at=Date.now();}}
  catch(e){ADS.err='위치를 받지 못했습니다.';}finally{ADS.busy=0;}adsDraw();}
function adsDraw(){const tb=$('lvPosTbl'),mp=$('lvPosMap'),m=$('lvPosMsg');if(!tb)return;
  if(ADS.err){if(m)m.textContent=ADS.err;}else if(m)m.textContent=ADS.rows?`${ADS.rows.filter(x=>!x.a.none).length} / ${ADS.rows.length}대 수신 · ${new Date(ADS.at).toTimeString().slice(0,5)} 기준`:'';
  if(!ADS.rows){tb.innerHTML='';mp.innerHTML='';return;}
  if(!ADS.rows.length){tb.innerHTML='<tr><td class="c">지금 스케줄상 비행 중인 편이 없습니다.</td></tr>';mp.innerHTML='';return;}
  const hm2=(mi,ap)=>hm(mi,sOff(ap,mi)).replace(/^(\d\d)(\d\d)$/,'$1:$2');
  tb.innerHTML='<tr><th>편명</th><th>등록부호</th><th>구간</th><th>계획(현지)</th><th>상태</th><th>고도(ft)</th><th>속도(kt)</th><th>방향</th><th>위치</th><th>마지막 수신</th></tr>'+ADS.rows.map(({l,k,q,a})=>{const ok=!a.none;
    return `<tr><td class="c mono"><b>${esc(l.fn)}</b></td><td class="c mono">${esc(l.tail||'–')}${ok&&a.r&&l.tail&&a.r!==l.tail?` <small class="ngc" title="수신한 등록부호">${esc(a.r)}</small>`:''}</td><td class="c mono">${esc(l.from)}–${esc(l.to)}</td><td class="c mono nw">${hm2(l.dep,l.from)} → ${hm2(l.arr,l.to)}</td>
      <td class="c">${ok?(a.gnd?'<span class="msg">지상</span>':'<span class="okc">수신 중</span>'):a.nokey?'<span class="msg">찾을 값 없음</span>':'<span class="msg">수신 없음</span>'}</td><td class="c mono">${ok&&!a.gnd?a.alt.toLocaleString():'–'}</td><td class="c mono">${ok?a.gs:'–'}</td><td class="c mono">${ok?a.trk+'°':'–'}</td><td class="c mono nw">${ok?a.lat.toFixed(2)+', '+a.lon.toFixed(2):'–'}</td><td class="c mono">${ok?a.seen+'초 전':'–'}</td></tr>`;}).join('');
  mp.innerHTML=adsMap();}
/* 간단한 위치 그림(경위도 평면): 구간은 출발 · 도착 공항 사이 선, 비행기는 받은 방향으로 */
function adsMap(){const R=ADS.rows.filter(x=>!x.a.none),src=R.length?R.map(x=>[x.a.lat,x.a.lon]):ADS.rows.map(x=>aptLL(x.l.from)).filter(Boolean);if(!src.length)return '';
  const ref=src[0][1],nl=lo=>lo-360*Math.round((lo-ref)/360);   /* 날짜 변경선 넘는 노선도 가까운 쪽으로 */
  let la0=Math.min(...src.map(p=>p[0])),la1=Math.max(...src.map(p=>p[0])),lo0=Math.min(...src.map(p=>nl(p[1]))),lo1=Math.max(...src.map(p=>nl(p[1])));
  const cl=(la0+la1)/2,cg=(lo0+lo1)/2,sl=Math.max(6,la1-la0+3),sg=Math.max(10,lo1-lo0+3);la0=cl-sl/2;la1=cl+sl/2;lo0=cg-sg/2;lo1=cg+sg/2;
  const W=900,H=Math.max(240,Math.min(380,Math.round(W*sl/(sg*Math.cos(cl*Math.PI/180))))),X=lo=>((nl(lo)-lo0)/(lo1-lo0)*W).toFixed(1),Y=la=>((la1-la)/(la1-la0)*H).toFixed(1),aps=new Set(),inb=p=>p[0]>=la0&&p[0]<=la1&&nl(p[1])>=lo0&&nl(p[1])<=lo1;
  const seg=ADS.rows.map(({l})=>{const f=aptLL(l.from),t=aptLL(l.to);if(!f||!t)return '';if(inb(f))aps.add(l.from);if(inb(t))aps.add(l.to);return `<line x1="${X(f[1])}" y1="${Y(f[0])}" x2="${X(t[1])}" y2="${Y(t[0])}" stroke="#c7d6f3" stroke-width="1.2" stroke-dasharray="4 4"/>`;}).join('');
  const ap=[...aps].map(c=>{const p=aptLL(c);return `<circle cx="${X(p[1])}" cy="${Y(p[0])}" r="3.5" fill="#fff" stroke="#5b6678" stroke-width="1.5"/><text x="${X(p[1])}" y="${(+Y(p[0])+15).toFixed(1)}" text-anchor="middle" class="adsap">${c}</text>`;}).join('');
  const pl=R.map(({l,a})=>`<g transform="translate(${X(a.lon)} ${Y(a.lat)}) rotate(${a.trk})"><path d="M0 -9 L2 -2 L9 2 L9 4 L2 2 L1.5 7 L4 9 L4 10 L0 9 L-4 10 L-4 9 L-1.5 7 L-2 2 L-9 4 L-9 2 L-2 -2 Z" fill="#1d5fd6"/></g><text x="${(+X(a.lon)+11).toFixed(1)}" y="${(+Y(a.lat)-6).toFixed(1)}" class="adsfn">${esc(l.fn)}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="자사기 위치 그림"><rect width="${W}" height="${H}" fill="#f4f8fc" rx="10"/>${seg}${ap}${pl}</svg>`;}
document.addEventListener('click',e=>{if(e.target.closest('#lvPosGo'))adsLoad();});
document.addEventListener('change',e=>{if(e.target.id!=='lvPosAuto')return;clearInterval(ADS.T);if(e.target.checked){adsLoad();ADS.T=setInterval(()=>{const pg=$('pLive');if(document.visibilityState==='visible'&&pg&&!pg.hidden)adsLoad();},60000);}});
