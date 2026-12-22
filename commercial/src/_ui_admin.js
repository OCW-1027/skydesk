/* ═════════ 3.37.0: 관리자 페이지(서버 없음 · 1단계) ═════════
   - 접속 현황 DB.ses[uid|기기] = {id, uid, nm, lid, dev, os, br, scr, lang, tz, bld, first, last, n} — 로그인 · 앱 열기 · 10분마다(바뀐 때만) 기록, 팀 공유(PLN)
   - 공지 DB.ntc[id] = {id, t, lv('i' 안내 | 'w' 주의), from, to(YYYY-MM-DD), off, del} — 팀 공유, 로그인한 사람 모두에게 맨 위 띠로
   - 오류 기록은 이 기기만(localStorage 'sdErr', 최근 50건) — 팀 공유로 보내지 않음
   - IP 주소는 서버가 없어 모으지 않음(2단계 서버형에서 가능) */
const ADM={tab:'ov',aq:'',at:''};
function admBr(ua){const t=[['Edg','Edge'],['EdgA','Edge'],['EdgiOS','Edge'],['OPR','Opera'],['Firefox','Firefox'],['FxiOS','Firefox'],['CriOS','Chrome'],['Chrome','Chrome']];   // 3.37.1: Edge · Opera를 Chrome보다 먼저
  for(const [k,n] of t){const m=ua.match(new RegExp(k+'\\/(\\d+)'));if(m)return n+' '+m[1];}const v=ua.match(/Version\/(\d+)/);return v&&/Safari/.test(ua)?'Safari '+v[1]:'기타';}
function admDev(){const ua=navigator.userAgent||'';const os=/Windows NT 10/.test(ua)?'Windows 10/11':/Windows/.test(ua)?'Windows':/iPhone|iPad|iPod/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Mac OS X/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'기타';
  const br=admBr(ua);
  let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
  return {os,br,scr:(screen&&screen.width?screen.width+'×'+screen.height:''),lang:navigator.language||'',tz};}
/* 접속 기록 — force(로그인)면 바로, 아니면 10분 넘게 지났거나 기기 정보가 바뀐 때만 */
function sesTouch(force){try{if(!DB||!DB.adm||!DB.adm.on||!loggedIn())return;const x=meUser();if(!x)return;if(!u().dev)u().dev=Math.random().toString(36).slice(2,6).padEnd(4,'0');plnInit();
  const k=x.id+'|'+u().dev,o=DB.ses[k],d=admDev(),now=Date.now(),same=o&&!o.del&&o.os===d.os&&o.br===d.br&&o.scr===d.scr&&o.bld===SD_BUILD;
  if(!force&&same&&now-(o.last||0)<600000)return;
  planSave('ses',k,Object.assign({id:k,uid:x.id,nm:x.nm,lid:x.lid||'',dev:u().dev,bld:SD_BUILD,first:(o&&o.first)||now,last:now,n:((o&&o.n)||0)+(force?1:0)},d));dirty();}catch(e){}}
/* 오류 기록(이 기기) */
function errLog(msg,src){try{const L=JSON.parse(localStorage.getItem('sdErr')||'[]');L.push({at:Date.now(),msg:String(msg||'').slice(0,300),src:String(src||'').slice(0,120),bld:SD_BUILD});while(L.length>50)L.shift();localStorage.setItem('sdErr',JSON.stringify(L));}catch(e){}}
function errList(){try{return JSON.parse(localStorage.getItem('sdErr')||'[]');}catch(e){return [];}}
/* 공지 */
function ntcActive(){plnInit();const t=today();return Object.values(DB.ntc||{}).filter(r=>r&&!r.del&&!r.off&&r.t&&(!r.from||r.from<=t)&&(!r.to||r.to>=t)).sort((a,b)=>(b.u||0)-(a.u||0));}
function ntcHid(){try{return JSON.parse(localStorage.getItem('sdNtcHide')||'[]');}catch(e){return [];}}
function ntcBar(){const el=$('ntcBar');if(!el)return;const on=!!(DB.adm&&DB.adm.on)&&(AUTH.ok||AUTH.test),hid=ntcHid(),L=on?ntcActive().filter(r=>hid.indexOf(r.id+':'+(r.u||0))<0):[];el.hidden=!L.length;
  el.innerHTML=L.map(r=>`<div class="ntc ${r.lv==='w'?'w':'i'}"><b>${r.lv==='w'?'주의':'공지'}</b><span>${esc(r.t)}</span><button class="ntcx" data-nx="${esc(r.id+':'+(r.u||0))}" aria-label="이 공지 닫기">닫기</button></div>`).join('');
  el.querySelectorAll('[data-nx]').forEach(b=>b.addEventListener('click',()=>{const h=ntcHid();h.push(b.dataset.nx);try{localStorage.setItem('sdNtcHide',JSON.stringify(h.slice(-200)));}catch(e){}ntcBar();}));}
/* ── 화면 ── */
function admUsers(){return Object.values((DB.adm||{}).users||{}).filter(Boolean);}
function admStat(x){return x.del?'삭제':x.tmp||!x.pin?'임시 비밀번호':'사용 중';}
/* 3.37.2(S28-02): uid 없는 옛 로그인 기록 — 끝의 「(로그인 ID)」가 있으면 ID로, 없으면 이름 완전 일치 */
function admOldWho(w,x){w=String(w||'');const m=/\(([^()]+)\)\s*$/.exec(w);if(m&&Object.values((DB.adm&&DB.adm.users)||{}).some(u=>u.lid===m[1]))return m[1]===x.lid;return w===x.nm;}   /* 3.37.4(S29-02): 끝의 「(로그인 ID)」가 실제 ID면 ID로만 판정 */
function admT(H,rows,cls){return `<table class="admT ${cls||''}"><thead><tr>${H.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map((c,i)=>`<td data-th="${H[i]}"><span>${c==null||c===''?'–':c}</span></td>`).join('')}</tr>`).join(''):`<tr><td colspan="${H.length}" class="admnone"><span>기록 없음</span></td></tr>`}</tbody></table>`;}
function admCSV(name,H,rows,raw){if(SDL.lang==='en')H=H.map(h=>i18nMsgL(h));const q=v=>{const s=raw?String(v==null?'':v):String(v==null?'':v).replace(/<[^>]+>/g,'').replace(/&(lt|gt|quot|#39|amp);/g,(_,e)=>({lt:'<',gt:'>',quot:'"','#39':"'",amp:'&'}[e]));   /* 3.81.1(W539-05): raw = 원문 그대로(감사 기록) *//* 3.37.1: 화면용 이스케이프를 원래 글자로 */return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+[H,...rows].map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=dlNm(name);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(e){}}
function admSesRows(){plnInit();return Object.values(DB.ses||{}).filter(r=>r&&!r.del).sort((a,b)=>(b.last||0)-(a.last||0));}
function admAud(){plnInit();return Object.values(DB.aud||{}).filter(r=>r&&!r.del).sort((a,b)=>(b.at||0)-(a.at||0));}
function admCnt(){plnInit();let s=0;for(const k in DB.sales)s+=Object.keys(DB.sales[k]||{}).length;const c={'예약 · 판매':s,'메모':Object.keys(DB.memo||{}).length,'단체':Object.keys(DB.grp||{}).length,'스케줄 편':(DB.pats||[]).length,'기재':(DB.tails||[]).length};
  const N={far:'운임',agy:'판매처',slt:'슬롯',rts:'노선',sop:'지연 코드',dsr:'판매 보고',irr:'비정상 보고',org:'조직',bdg:'예산',act:'할 일',aud:'보안 기록',ses:'접속 현황',ntc:'공지'};for(const k in N)c[N[k]]=Object.values(DB[k]||{}).filter(r=>r&&!r.del).length;return c;}
function renderAdm(){const box=$('admBody');if(!box)return;if(!canPage('adm')){box.innerHTML='<p class="msg">관리자만 볼 수 있습니다.</p>';return;}
  document.querySelectorAll('#admTab button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===ADM.tab?'true':'false'));
  const U=admUsers(),S=admSesRows(),A=admAud(),now=Date.now(),day0=new Date();day0.setHours(0,0,0,0);
  if(ADM.tab==='lg'){renderLangAdm(box);return;}   /* 3.141.0 G4 */
  if(ADM.tab==='ov'){const live=U.filter(x=>!x.del),tmp=live.filter(x=>x.tmp||!x.pin).length,todayN=new Set(S.filter(r=>r.last>=day0.getTime()).map(r=>r.uid)).size,wk=new Set(S.filter(r=>r.last>=now-7*864e5).map(r=>r.uid)).size,
      fail=A.filter(r=>r.t==='fail'&&r.at>=now-864e5).length,nt=ntcActive().length,er=errList().length;
    const card=(k,v,s,w)=>`<div class="admc${w?' w':''}"><span>${k}</span><b>${v}</b><small>${s||''}</small></div>`;
    box.innerHTML=`<div class="admcards">${card('계정',live.length+'개',`사용 중 ${live.length-tmp} · 임시 ${tmp} · 삭제 ${U.length-live.length}`)}${card('오늘 접속',todayN+'명',`최근 7일 ${wk}명`)}${card('로그인 실패(24시간)',fail+'건',fail?'보안 기록에서 확인':'',fail>=5)}${card('게시 중 공지',nt+'건','')}${card('빌드',SD_BUILD,'')}${card('저장 용량','<span id="admSto">확인 중</span>','이 기기 브라우저')}${card('팀 공유',typeof hub!=='undefined'&&hub?'연결됨':'연결 안 됨',typeof hub!=='undefined'&&hub?'접속 · 보안 기록이 함께 모임':'이 기기 기록만 보임')}${card('오류 기록',er+'건','이 기기 · 최근 50건',er>0)}</div>
      <p class="msg admnote">관리자 페이지는 서버 없이 이 프로그램 안의 기록(팀 공유 폴더로 모인 기록 포함)을 모아 보여 줍니다. <b>IP 주소는 서버가 없어 모으지 않습니다</b> — 필요하면 서버형(2단계)으로 확장합니다.</p>`;
    try{navigator.storage.estimate().then(e=>{const s=$('admSto');if(s)s.textContent=(e.usage/1048576).toFixed(1)+' MB';}).catch(()=>{const s=$('admSto');if(s)s.textContent='확인 불가';});}catch(e){const s=$('admSto');if(s)s.textContent='확인 불가';}
    return;}
  if(ADM.tab==='us'){const H=['ID','이름','부서','권한','상태','마지막 접속','기기','접속 기기 수','로그인(30일)'];const rows=U.sort((a,b)=>(a.del?1:0)-(b.del?1:0)||(a.lid||'').localeCompare(b.lid||'')).map(x=>{const ss=S.filter(r=>r.uid===x.id),l=ss[0],n=A.filter(r=>r.t==='login'&&r.at>=now-30*864e5&&(r.uid?r.uid===x.id:admOldWho(r.who,x))).length;   // 3.37.1: 계정 ID로(옛 기록은 이름 · ID 완전 일치)
      return [`<b class="mono">${esc(x.lid||'')}</b>`,esc(x.nm||''),esc(x.dept||''),ROLE[x.role]||x.role||'',`<span class="${x.del?'neg':''}">${admStat(x)}</span>`,l?tsTxt(l.last):'',l?esc(l.os+' · '+l.br):'',ss.length,n];});
    box.innerHTML=`<div class="admbar"><button class="btn pri" id="admUsGo">계정 발급 · 권한 변경</button><button class="btn" id="admUsCsv">CSV 다운로드</button></div>${admT(H,rows)}<p class="msg admnote">계정 발급 · 비밀번호 초기화 · 권한 · 담당 공항 · 사용 화면 변경은 「계정 발급 · 권한 변경」(팀 공유 → 사용자 · 권한)에서 합니다.</p>`;
    $('admUsGo').addEventListener('click',()=>openTeam('users'));$('admUsCsv').addEventListener('click',()=>admCSV(`SkyDesk_사용자_${today()}.csv`,H,rows));return;}
  if(ADM.tab==='ss'){const H=['마지막 접속','이름(ID)','기기 코드','OS','브라우저','화면','언어','시간대','빌드','로그인 횟수','처음 접속'];const rows=S.map(r=>[tsTxt(r.last),esc(r.nm+(r.lid?' ('+r.lid+')':'')),`<span class="mono">${esc(r.dev||'')}</span>`,esc(r.os||''),esc(r.br||''),esc(r.scr||''),esc(r.lang||''),esc(r.tz||''),`<span class="${r.bld!==SD_BUILD?'neg':''}">${esc(r.bld||'')}</span>`,r.n||0,tsTxt(r.first)]);
    box.innerHTML=`<div class="admbar"><button class="btn" id="admSsCsv">CSV 다운로드</button></div>${admT(H,rows)}<p class="msg admnote">로그인할 때와 프로그램을 쓰는 동안 10분마다(바뀐 때만) 기록합니다. 빌드가 지금과 다르면 빨간 글씨(옛 판을 쓰는 기기). IP 주소는 모으지 않습니다.</p>`;
    $('admSsCsv').addEventListener('click',()=>admCSV(`SkyDesk_접속현황_${today()}.csv`,H,rows));return;}
  if(ADM.tab==='au'){const q=ADM.aq.trim(),L=A.filter(r=>(!ADM.at||r.t===ADM.at)&&(!q||[r.who,r.det,r.by,r.os,r.br].join(' ').indexOf(q)>=0)).slice(0,300);
    const H=['시각','구분','대상','내용','처리한 사람','기기'];const rows=L.map(r=>[`<span class="mono">${tsTxt(r.at)}</span>`,`<span class="${r.t==='fail'?'neg':''}">${esc(AUDT[r.t]||r.t)}</span>`,esc(r.who||''),esc(r.det||''),esc(r.by||''),esc([r.os,r.br||r.ua,r.dev].filter(Boolean).join(' · '))]);
    box.innerHTML=`<div class="admbar"><select id="admAuT"><option value="">전체 구분</option>${Object.keys(AUDT).map(k=>`<option value="${k}"${ADM.at===k?' selected':''}>${AUDT[k]}</option>`).join('')}</select><input type="search" id="admAuQ" placeholder="이름 · 내용 검색" value="${esc(ADM.aq)}"><button class="btn" id="admAuCsv">CSV 다운로드</button><span class="msg">${L.length}건(최근 300건까지)</span></div>${admT(H,rows)}`;
    $('admAuT').addEventListener('change',e=>{ADM.at=e.target.value;renderAdm();});$('admAuQ').addEventListener('change',e=>{ADM.aq=e.target.value;renderAdm();});$('admAuCsv').addEventListener('click',()=>admCSV(`SkyDesk_보안기록_${today()}.csv`,H,rows));return;}
  if(ADM.tab==='nt'){plnInit();const L=Object.values(DB.ntc||{}).filter(r=>r&&!r.del).sort((a,b)=>(b.u||0)-(a.u||0)),act=new Set(ntcActive().map(r=>r.id));
    const H=['상태','구분','내용','기간','등록','관리'];const rows=L.map(r=>[act.has(r.id)?'<span class="admon">게시 중</span>':r.off?'끔':'기간 밖',r.lv==='w'?'주의':'안내',esc(r.t),`${esc(r.from||'')} ~ ${esc(r.to||'')}`,esc((r.by||'')+' '+tsTxt(r.u)),`<button class="btn sm" data-nt="${esc(r.id)}" data-a="tg">${r.off?'켜기':'끄기'}</button> <button class="btn sm danger" data-nt="${esc(r.id)}" data-a="del">삭제</button>`]);
    box.innerHTML=`<div class="form admnf"><h3>공지 등록</h3><div class="fields"><label class="fld wide"><span>내용</span><input type="text" id="admNtT" maxlength="200" placeholder="예: 12/15(월) 09:00 ~ 10:00 팀 공유 폴더 점검"></label><label class="fld"><span>구분</span><select id="admNtL"><option value="i">안내</option><option value="w">주의</option></select></label><label class="fld"><span>시작일</span><input type="date" id="admNtF" value="${today()}"></label><label class="fld"><span>종료일</span><input type="date" id="admNtE"></label><button class="btn pri" id="admNtGo">등록</button></div><div class="msg" id="admNtM"></div></div>${admT(H,rows)}<p class="msg admnote">게시 중인 공지는 로그인한 사람 모두의 화면 맨 위에 띠로 나옵니다(팀 공유 폴더로 함께 전달). 각자 「닫기」를 누르면 그 기기에서만 숨겨지고, 공지를 고치면 다시 나옵니다.</p>`;
    $('admNtGo').addEventListener('click',()=>{const t=$('admNtT').value.trim(),f=$('admNtF').value,e=$('admNtE').value,m=$('admNtM');if(!t){m.textContent='내용을 입력해 주세요.';return;}if(e&&f&&e<f){m.textContent='종료일이 시작일보다 빠릅니다.';return;}
      const id='N'+Date.now().toString(36);planSave('ntc',id,{id,t,lv:$('admNtL').value,from:f||'',to:e||''});dirty();ntcBar();renderAdm();});
    box.querySelectorAll('[data-nt]').forEach(b=>b.addEventListener('click',()=>{const r=DB.ntc[b.dataset.nt];if(!r)return;if(b.dataset.a==='del')planSave('ntc',r.id,Object.assign({},r,{del:1}));else planSave('ntc',r.id,Object.assign({},r,{off:r.off?0:1}));dirty();ntcBar();renderAdm();}));return;}
  if(ADM.tab==='sy'){const c=admCnt(),E=errList().slice().reverse();
    box.innerHTML=`<div class="admcards">${Object.keys(c).map(k=>`<div class="admc"><span>${k}</span><b>${c[k].toLocaleString()}</b></div>`).join('')}</div>
      <div class="admbar"><button class="btn" id="admBk">백업 · 복원(설정)</button><button class="btn" id="admErrClr"${E.length?'':' disabled'}>오류 기록 삭제</button></div>
      <h4 class="mkh4">오류 기록 <small class="msg">이 기기 · 최근 50건 · 팀 공유로 보내지 않음</small></h4>${admT(['시각','내용','위치','빌드'],E.map(r=>[`<span class="mono">${tsTxt(r.at)}</span>`,esc(r.msg),esc(r.src),esc(r.bld||'')]))}`;
    $('admBk').addEventListener('click',()=>go('cfg'));$('admErrClr').addEventListener('click',()=>{try{localStorage.removeItem('sdErr');}catch(e){}renderAdm();});return;}}
function admInit(){const t=$('admTab');if(t)t.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ADM.tab=b.dataset.v;renderAdm();}));
  window.addEventListener('error',e=>{errLog(e.message,(e.filename||'').split('/').pop()+':'+(e.lineno||''));});window.addEventListener('unhandledrejection',e=>{errLog('Promise: '+((e.reason&&(e.reason.message||e.reason))||''),'');});
  setInterval(()=>{if(document.visibilityState==='visible')sesTouch(false);},600000);}
