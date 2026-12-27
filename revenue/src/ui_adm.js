/* SkyDesk Revenue — 화면 ⑤(v0.5): 관리 — 계정 관리 · 역할 · 권한 · 메뉴 관리 · 권한 점검 · 접속 · 변경 이력
   원칙: 사용자에게는 권한을 직접 주지 않고 역할을 지정한다(역할 기반 접근 통제). 계정 · 권한을 관리하는 역할은 업무 처리 권한을 갖지 않는다(직무 분리).
   모든 관리 처리는 변경 전 · 후 값과 함께 변경 이력(S.cfg.alog)에 남긴다. 설정은 이 브라우저에만 저장한다(데모). */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,AGS,dstr}=RV;
const {$,esc,N,tbl,segSel,A,P,ACT,T}=U;
P.ad={scope:'hq',role:'팀장',mod:'home',log:'chg'};
const cfg=()=>A.S.cfg,canE=()=>U.me().unit==null&&U.lv('adm')>=2,pad=n=>String(n).padStart(2,'0');
const STN={on:['사용','ok'],lock:['잠금','amb'],off:['사용 중지','']},LV=['없음','조회','처리'],DORM=90;
const stPill=s=>`<span class="pill ${STN[s][1]}">${STN[s][0]}</span>`;
const clean=(v,n)=>String(v||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,n||20);
const fmtT=t=>{const d=new Date(t);return `${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
const hash=s=>{let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;};
const jo=(w,p)=>U.josa(w,p).slice(w.length);   // 조사만 반환(「」 뒤에 붙일 때)
const mgrT=ag=>AG[ag].id==='CTR'?'센터장':AG[ag].id==='HQT'?'파트장':'지점장';
const users=()=>Object.values(U.USERS),hqUsers=()=>users().filter(u=>u.unit==null);
const nm0=k=>{for(const m of U.MENU0){if(m.k===k)return m.nm;const x=m.it.find(y=>y[0]===k);if(x)return x[1];}return k;},nmE=k=>cfg().menu.nm[k]||nm0(k);
const PDESC={home:'조회 전용 영역',in:'탑승 자료 수신 반영 · 보류 판매 자료 반영',dsr:'판매 보고 승인 · 반려 · 제출 요청 · 과부족 처리',sale:'조회 전용 영역',flown:'조회 전용 영역',audit:'ADM 발행 · 소명 처리 · 철회 · 내부 시정 요청',
  settle:'정산 차액 처리(손익 · 상계 · 확인 요청)',acct:'월 마감 · 마감 취소',rep:'조회 전용 영역',rules:'조회 전용 영역',fare:'운임 기안 · 승인 번호 양식 등록 · 조건 변경 · 등록 취소(결재는 「영업 팀장」 역할)',adm:'계정 · 역할 · 메뉴 변경',sys:'조회 전용 영역'};

/* 관리 처리 공통: 설정 변경 → 변경 이력 기록 → 사용자 목록 갱신. 업무 장부와 무관하므로 장부는 다시 계산하지 않음 */
function admDo(label,fn,logs){const c=cfg(),now=Date.now();fn(c);for(const l of logs||[])c.alog.push(Object.assign({t:now,u:A.S.me},l));if(c.alog.length>300)c.alog.splice(0,c.alog.length-300);
  (A.S.log=A.S.log||[]).push({t:now,m:label,u:A.S.me});if(A.S.log.length>300)A.S.log.shift();A.S.v++;U.syncUsers();A.undo=null;U.saveS();if(!$('#sheet').hidden)U.sheetX();U.render();U.toast(label);}
/* 최근 접속: 이 브라우저의 사용자 전환 기록이 있으면 그 시각, 없으면 가상 값(장기 미접속 · 잠금 계정 포함) */
function lastAcc(u){const a=cfg().acc;for(let k=a.length-1;k>=0;k--)if(a[k].u===u.id)return {t:a[k].t,days:0};
  if(!u.base)return null;const T0=A.D.T,d=u.id==='u6'?T0-127:u.id==='u8'?T0-9:T0-1-(hash(u.id)%3);return {day:d,days:T0-d};}
const accTxt=u=>{if(u.id===A.S.me)return '<span class="pill blu">접속 중</span>';const a=lastAcc(u);return a?(a.t?fmtT(a.t):dstr(a.day)):'<span class="mut">기록 없음</span>';};
const dormant=u=>{if(u.st!=='on'||u.id===A.S.me)return false;const a=lastAcc(u);return !!a&&a.days>DORM;};
/* 「관리」 처리 권한이 있는 사용 중 계정이 남는지(잠금 방지) */
const admLeft=(list,perm)=>list.some(u=>u.unit==null&&u.st==='on'&&(perm||U.permOf)(u.role).adm===2);
/* 직무 분리 충돌: 역할 × 규칙. 예외 승인(보완 통제 기재)한 건은 충돌에서 제외 */
function sodList(){const out=[];for(const role of U.roles())for(const r of U.sodOf(role)){const us=hqUsers().filter(u=>u.role===role&&u.st!=='off'),x=cfg().sodx[r.id+'|'+role];out.push({r,role,us,x});}return out;}
const acctFlags=()=>{const out=[];for(const u of users()){if(u.st==='lock')out.push({u,k:'lock'});else if(dormant(u))out.push({u,k:'dorm'});}return out;};
U.admIssues=()=>sodList().filter(x=>!x.x&&x.us.length).length+acctFlags().length;

/* ── 계정 관리 ── */
function vUser(){const E=canE(),all=users(),c={on:0,lock:0,off:0};all.forEach(u=>c[u.st]++);const hq=P.ad.scope!=='unit',me=U.me();
  const nmC=u=>`<b>${esc(u.nm)}</b>${u.id===me.id?' <span class="pill blu">현재 사용자</span>':''}`,ed=u=>E?`<button type="button" class="btn sm g" data-act="adUser" data-id="${u.id}">수정</button>`:'—';
  const rows=hq?hqUsers().map(u=>({cls:u.st==='off'?'dim':'',c:[{raw:`<td class="hd nw" data-l="사용자 ID">${u.uid}</td>`},nmC(u),U.deptTag(u.dept),esc(u.title),esc(u.role),stPill(u.st),accTxt(u),ed(u)]}))
    :AGS.BRL.flatMap(ag=>U.unitUsers(ag).sort((a,b)=>(a.role==='부서장')-(b.role==='부서장')).map(u=>({cls:u.st==='off'?'dim':'',c:[{raw:`<td class="hd nw" data-l="판매 부서"><span class="sm mut">${RV.ccOfAg(ag)}</span> <b>${esc(AG[ag].nm)}</b></td>`},u.uid,nmC(u),esc(u.role),stPill(u.st),accTxt(u),ed(u)]})));
  return `${U.sumBar([['전체 계정',N(all.length)+'개','본사 '+hqUsers().length+' · 판매 부서 '+(all.length-hqUsers().length)],['사용',N(c.on)+'개'],['잠금',N(c.lock)+'개',c.lock?'해제 필요 여부 확인':''],['사용 중지',N(c.off)+'개','퇴직 · 전출']])}
    <div class="bar">${segSel('ad.scope',[['hq','본사',hqUsers().length],['unit','판매 부서',all.length-hqUsers().length]],hq?'hq':'unit')}${E?`<span class="sp"></span><button type="button" class="btn" data-act="adUser"${hq?'':' data-unit="1"'}>${hq?'본사 계정 추가':'판매 부서 계정 추가'}</button>`:''}</div>
    ${hq?tbl([{h:'사용자 ID',cls:'nw'},{h:'이름'},{h:'부서',a:'c'},{h:'직책 · 담당',a:'c'},{h:'역할',a:'c',cls:'nw'},{h:'상태',a:'c'},{h:'최근 접속',a:'c',cls:'nw'},{h:'관리',a:'c'}],rows):tbl([{h:'판매 부서'},{h:'사용자 ID',cls:'nw'},{h:'이름'},{h:'역할',a:'c'},{h:'상태',a:'c'},{h:'최근 접속',a:'c',cls:'nw'},{h:'관리',a:'c'}],rows)}
    <ul class="sm mut lgd"><li>계정은 삭제하지 않습니다. 퇴직 · 전출한 사용자는 「사용 중지」로 전환해 처리 이력의 사용자 정보를 보존합니다.</li><li>잠금 = 일시적으로 접속을 제한한 상태(비밀번호 오류 누적 · 장기 휴가 등), 사용 중지 = 사용을 종료한 계정.</li>
      <li>권한은 계정에 직접 부여하지 않고 ${T('역할')}로 부여합니다. 역할의 권한은 <a href="#/ad-role">역할 · 권한</a>에서 정합니다.</li><li>가상 사용자입니다. 처음 화면에서 시연 계정을 선택해 시작하며 비밀번호는 없습니다. 화면 오른쪽 위 이름을 선택하면 사용자를 전환하거나 로그아웃합니다. 최근 접속은 이 브라우저의 전환 기록과 가상 값입니다.</li></ul>`;}
ACT.adUser=d=>{const isNew=!d.id,u=isNew?{nm:'',dept:'',title:'',role:d.unit?'판매 담당':'조회',st:'on',unit:d.unit?AGS.BRL[0]:null}:U.USERS[d.id],unit=u.unit!=null,self=!isNew&&u.id===A.S.me,fix=!isNew&&u.base&&unit;
  const sel=(n,opts,cur,dis)=>`<select name="${n}"${dis?' disabled':''}>${opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
  U.sheet(`<h2 id="sheetT">${isNew?(unit?'판매 부서 계정 추가':'본사 계정 추가'):'계정 수정'}</h2>${isNew?'':`<p class="sm mut">사용자 ID ${u.uid}</p>`}
    <form id="adF" data-id="${isNew?'':u.id}" data-unit="${unit?1:''}" data-b="${isNew?'':esc(JSON.stringify({nm:u.nm,dept:u.dept,title:u.title,role:u.role,st:u.st,unit:u.unit}))}" novalidate><div class="dsf">
      <label class="fld2"><span>이름</span><div><input name="nm" value="${esc(u.nm)}" maxlength="20" autocomplete="off"></div></label>
      ${unit?`<label class="fld2"><span>판매 부서</span><div>${sel('unit',AGS.BRL.map(ag=>[ag,AG[ag].nm]),u.unit,fix)}</div></label><label class="fld2"><span>역할</span><div>${sel('role',[['판매 담당','판매 담당'],['부서장','부서장']],u.role,fix)}</div></label>`
        :`<label class="fld2"><span>부서</span><div><input name="dept" value="${esc(u.dept)}" maxlength="20" autocomplete="off"></div></label><label class="fld2"><span>직책 · 담당</span><div><input name="title" value="${esc(u.title)}" maxlength="20" autocomplete="off"></div></label>
          <label class="fld2"><span>역할</span><div>${sel('role',U.roles().map(r=>[r,r]),u.role,self)}</div></label>`}
      ${isNew?'':`<label class="fld2"><span>상태</span><div>${sel('st',[['on','사용'],['lock','잠금'],['off','사용 중지']],u.st,self)}</div></label>`}</div>
      <p class="ferr" role="alert" hidden></p>
      ${self?'<p class="sm mut">자신의 역할과 상태는 변경할 수 없습니다. 다른 시스템 관리자가 변경해야 합니다.</p>':''}${fix?'<p class="sm mut">판매 부서의 기본 결재선 계정(판매 담당 · 부서장)은 소속과 역할을 변경할 수 없습니다.</p>':''}
      <div class="bar act"><button type="submit" class="btn">저장</button>${isNew?'':`<button type="button" class="btn g" data-act="adPw" data-id="${u.id}">비밀번호 초기화</button>`}</div></form>`);};
ACT.adPw=d=>{const u=U.USERS[d.id];admDo(`${u.nm} 계정의 비밀번호 초기화를 기록했습니다.`,()=>{},[{k:'계정',tg:u.uid+' '+u.nm,b:'—',a:'비밀번호 초기화(데모: 기록만 남김)'}]);};
function saveUser(id,nu,old){const c=cfg();if(old&&old.base)c.us[id]=Object.assign({},c.us[id]||{},nu);else if(old){const k=c.add.findIndex(x=>x.id===id);c.add[k]=Object.assign({},c.add[k],nu);}
  else{const n=++c.seq;c.add.push(Object.assign({id:'x'+n,uid:'rv-n'+pad(n)},nu));}}
/* 상태 · 역할 변경 시 확인: 자기 자신 변경 금지, 관리 처리 권한 계정 유지 */
function guardUser(id,nu){const old=U.USERS[id];if(id===A.S.me&&((nu.role&&nu.role!==old.role)||(nu.st&&nu.st!==old.st)))return '자신의 역할과 상태는 변경할 수 없습니다.';
  if(!admLeft(users().map(u=>u.id===id?Object.assign({},u,nu):u)))return '「관리」 처리 권한이 있는 사용 중 계정이 한 개 이상 있어야 합니다.';return '';}
ACT.adSt=d=>{const u=U.USERS[d.id],g=guardUser(u.id,{st:d.st});if(g){U.toast(g);return;}
  admDo(`${u.nm} 계정을 「${STN[d.st][0]}」 상태로 변경했습니다.`,()=>saveUser(u.id,{st:d.st},u),[{k:'계정',tg:u.uid+' '+u.nm,b:'상태 '+STN[u.st][0],a:'상태 '+STN[d.st][0]}]);};

/* ── 역할 · 권한 ── */
const SYM=['<span class="pm n" title="없음">–</span>','<span class="pm v" title="조회">○</span>','<span class="pm p" title="처리">●</span>'];
function vRole(){const E=canE(),roles=U.roles();if(!roles.includes(P.ad.role))P.ad.role=roles[0];const role=P.ad.role,p=U.permOf(role),cus=cfg().roles.includes(role),nu=hqUsers().filter(u=>u.role===role),sod=U.sodOf(role);
  const cell=m=>{const mx=U.PROC[m.k]?2:1;if(!E)return `<span class="pill ${p[m.k]===2?'ok':p[m.k]===1?'':'red'}">${LV[p[m.k]]}</span>`;
    return `<select data-perm="${m.k}" data-role="${esc(role)}" aria-label="${esc(nmE(m.k))} 권한">${[0,1,2].filter(v=>v<=mx).map(v=>`<option value="${v}"${p[m.k]===v?' selected':''}>${LV[v]}</option>`).join('')}</select>`;};
  return `<div class="bar">${segSel('ad.role',roles.map(r=>[r,r,hqUsers().filter(u=>u.role===r&&u.st!=='off').length]),role)}${E?`<span class="sp"></span><button type="button" class="btn g" data-act="adRoleAdd">역할 추가</button>`:''}</div>
    <section><h2>${esc(role)} <span class="sm mut">사용자 ${nu.length}명${nu.length?' — '+nu.map(u=>esc(u.nm)).join(' · '):''}</span></h2>
      ${sod.length?`<p class="note warn"><b>${T('직무 분리')} 충돌 ${sod.length}건</b> ${sod.map(r=>r.nm).join(' / ')} — <a href="#/ad-chk">권한 점검</a>에서 확인합니다.</p>`:''}
      ${tbl([{h:'업무 영역',w:'24%'},{h:'권한',a:'c',w:'22%'},{h:'「처리」 권한의 업무 범위'}],U.MENU0.map(m=>[`<b>${esc(nmE(m.k))}</b>`,cell(m),`<span class="${U.PROC[m.k]?'':'mut'}">${PDESC[m.k]}</span>`]),{cls:'plain'})}
      ${E&&cus?`<div class="bar"><button type="button" class="btn sm q" data-act="adRoleDel" data-role="${esc(role)}"${nu.length?' disabled title="이 역할을 사용하는 계정이 있습니다"':''}>역할 삭제</button></div>`:''}
      <p class="sm mut">없음 = 메뉴에 표시하지 않고 주소로도 열 수 없음 · 조회 = 화면 조회만 가능(처리 단추 사용 불가) · 처리 = 조회와 처리 가능. 변경하면 이 역할의 모든 사용자에게 바로 적용됩니다.</p></section>
    <section><h2>전체 역할 권한표 <span class="sm mut">● 처리 · ○ 조회 · – 없음</span></h2>
      ${tbl([{h:'업무 영역',cls:'nw'}].concat(roles.map(r=>({h:esc(r).replace(' ','<br>'),a:'c'}))),U.MENU0.map(m=>[`<b>${esc(nmE(m.k))}</b>`].concat(roles.map(r=>SYM[U.permOf(r)[m.k]]))),{cls:'fit pmx'})}
      <p class="sm mut">판매 부서 역할(판매 담당 · 부서장)은 「판매 보고」의 자기 부서 화면과 도움말만 사용하도록 고정되어 있습니다 — 판매 담당은 작성 · 상신, 부서장은 결재.</p></section>`;}
ACT.adRoleAdd=()=>U.sheet(`<h2 id="sheetT">역할 추가</h2><form id="adRF" novalidate><div class="dsf"><label class="fld2 w"><span>역할 이름</span><div><input name="nm" maxlength="12" autocomplete="off"></div><small>추가한 역할은 모든 업무 영역 「조회」(관리는 「없음」)로 시작합니다. 권한을 조정한 뒤 계정에 지정합니다.</small></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">추가</button></div></form>`);
ACT.adRoleDel=d=>{const role=d.role;if(!cfg().roles.includes(role)||hqUsers().some(u=>u.role===role))return;P.ad.role='팀장';admDo(`「${role}」 역할을 삭제했습니다.`,c=>{c.roles=c.roles.filter(r=>r!==role);delete c.perm[role];},[{k:'역할',tg:role,b:'사용',a:'삭제'}]);};
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('select[data-perm]');if(!s)return;if(!canE()){U.render();return;}
  const role=s.dataset.role,mod=s.dataset.perm,nv=+s.value,ov=U.permOf(role)[mod];if(nv===ov)return;
  if(mod==='adm'&&nv<2&&!admLeft(users(),r=>r===role?{adm:nv}:U.permOf(r))){U.toast('「관리」 처리 권한이 있는 사용 중 계정이 한 개 이상 있어야 합니다.');U.render();return;}
  admDo(`${role} 역할의 「${nmE(mod)}」 권한을 「${LV[nv]}」${jo(LV[nv],'으로/로')} 변경했습니다.`,c=>{(c.perm[role]=c.perm[role]||{})[mod]=nv;},[{k:'역할',tg:role+' · '+nmE(mod),b:LV[ov],a:LV[nv]}]);});

/* ── 메뉴 관리 ── */
const AUD={unit:'판매 부서',mgr:'부서장',hq:'본사'};
function vMenu(){const E=canE(),c=cfg().menu,ord=U.menuOrd();if(!ord.includes(P.ad.mod))P.ad.mod=ord[0];const mk=P.ad.mod,m0=U.MENU0.find(m=>m.k===mk),io=U.itemOrd(mk);
  const mv=(k,i,n,mod)=>E?`<span class="mvb"><button type="button" class="mv" data-act="adMv" data-k="${k}" data-dir="-1"${mod?` data-mod="${mod}"`:''}${i===0?' disabled':''} aria-label="위로">▲</button><button type="button" class="mv" data-act="adMv" data-k="${k}" data-dir="1"${mod?` data-mod="${mod}"`:''}${i===n-1?' disabled':''} aria-label="아래로">▼</button></span>`:String(i+1);
  const tg=(k,fix)=>fix?'<span class="pill blu">필수</span>':E?`<button type="button" class="tg${c.off[k]?'':' on'}" data-act="adTog" data-k="${k}" aria-pressed="${!c.off[k]}">${c.off[k]?'미사용':'사용'}</button>`:`<span class="pill ${c.off[k]?'':'ok'}">${c.off[k]?'미사용':'사용'}</span>`;
  const nmC=k=>`<b>${esc(nmE(k))}</b>${c.nm[k]?` <span class="sm mut">기본 이름: ${nm0(k)}</span>`:''}`,rn=k=>E?`<button type="button" class="btn sm q" data-act="adNm" data-k="${k}">이름 변경</button>`:'—';
  const changed=c.mord||Object.keys(c.off).length||Object.keys(c.nm).length||Object.keys(c.iord).length;
  return `<section><h2>업무 영역 <span class="sm mut">${ord.filter(k=>!c.off[k]||U.FIXM[k]).length}개 사용 / 전체 ${ord.length}개</span></h2>
      ${tbl([{h:'순서',a:'c',w:'92px'},{h:'업무 영역'},{h:'화면',a:'c'},{h:'사용 여부',a:'c'},{h:'이름',a:'c'}],ord.map((k,i)=>{const m=U.MENU0.find(x=>x.k===k),on=m.it.filter(x=>!c.off[x[0]]||U.FIXI[x[0]]).length;return {cls:c.off[k]&&!U.FIXM[k]?'dim':'',c:[mv(k,i,ord.length),nmC(k),`${on} / ${m.it.length}`,tg(k,U.FIXM[k]),rn(k)]};}),{cls:'plain'})}</section>
    <section><h2>세부 화면</h2><div class="bar">${segSel('ad.mod',ord.map(k=>[k,esc(nmE(k))]),mk)}</div>
      ${tbl([{h:'순서',a:'c',w:'92px'},{h:'화면'},{h:'대상',a:'c'},{h:'사용 여부',a:'c'},{h:'이름',a:'c'}],io.map((k,i)=>{const x=m0.it.find(y=>y[0]===k);return {cls:c.off[k]&&!U.FIXI[k]?'dim':'',c:[mv(k,i,io.length,mk),nmC(k),AUD[x[3]]||'공통',tg(k,U.FIXI[k]),rn(k)]};}),{cls:'plain'})}
      ${E&&changed?'<div class="bar"><button type="button" class="btn q" data-act="adMenuReset">기본 구성으로 복원</button></div>':''}
      <ul class="sm mut lgd"><li>미사용으로 변경한 업무 영역과 화면은 모든 사용자의 메뉴에서 제외되며 주소로도 열 수 없습니다. 자료와 처리 내용은 그대로 유지됩니다.</li><li>「필수」 항목(관리 영역, 도움말, 문서 화면의 상위 화면)은 미사용으로 변경할 수 없습니다.</li><li>사용자별 메뉴는 이 화면에서 정한 구성에 <a href="#/ad-role">역할 · 권한</a>을 적용한 결과입니다.</li></ul></section>`;}
ACT.adMv=d=>{const dir=+d.dir,o=d.mod?U.itemOrd(d.mod):U.menuOrd(),i=o.indexOf(d.k),j=i+dir;if(i<0||j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];
  admDo(`「${nmE(d.k)}」의 메뉴 순서를 변경했습니다.`,c=>{if(d.mod)c.menu.iord[d.mod]=o;else c.menu.mord=o;},[{k:'메뉴',tg:nmE(d.k),b:(i+1)+'번째',a:(j+1)+'번째'}]);};
ACT.adTog=d=>{const k=d.k;if(U.FIXM[k]||U.FIXI[k])return;const off=!cfg().menu.off[k];admDo(`「${nmE(k)}」 메뉴를 「${off?'미사용':'사용'}」으로 변경했습니다.`,c=>{if(off)c.menu.off[k]=1;else delete c.menu.off[k];},[{k:'메뉴',tg:nmE(k),b:off?'사용':'미사용',a:off?'미사용':'사용'}]);};
ACT.adNm=d=>U.sheet(`<h2 id="sheetT">메뉴 이름 변경</h2><form id="adMF" data-k="${d.k}" novalidate><div class="dsf"><label class="fld2 w"><span>표시 이름</span><div><input name="nm" value="${esc(nmE(d.k))}" maxlength="14" autocomplete="off"></div><small>기본 이름: ${nm0(d.k)}. 공란으로 저장하면 기본 이름으로 복원합니다.</small></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">저장</button></div></form>`);
ACT.adMenuReset=()=>admDo('메뉴를 기본 구성으로 복원했습니다.',c=>{c.menu=RV.newCfg().menu;},[{k:'메뉴',tg:'전체',b:'변경된 구성',a:'기본 구성'}]);

/* ── 권한 점검 ── */
function vChk(){const E=canE(),sl=sodList().filter(x=>x.us.length),open=sl.filter(x=>!x.x),af=acctFlags(),priv=hqUsers().filter(u=>u.st==='on'&&U.permOf(u.role).adm===2),rv=cfg().alog.filter(l=>l.k==='점검').slice(-1)[0],canR=U.me().unit==null&&U.lv('adm')>=1;
  return `${U.sumBar([['직무 분리 충돌',open.length+'건',sl.length-open.length?'예외 승인 '+(sl.length-open.length)+'건':'미조치 기준'],['확인 필요 계정',af.length+'개','잠금 · 장기 미접속'],['관리 권한 계정',priv.length+'개',priv.map(u=>esc(u.nm)).join(' · ')],['최근 점검',rv?fmtT(rv.t):'기록 없음',rv?esc(U.uOf(rv.u).nm):'']])}
    <section><h2>${T('직무 분리')} 점검</h2>
      ${tbl([{h:'분리 기준'},{h:'결과',a:'c',w:'150px'},{h:'사유'}],U.SOD.map(r=>{const hit=sl.filter(x=>x.r.id===r.id),op=hit.filter(x=>!x.x).length;return [`<b>${r.nm}</b>`,op?`<span class="pill red">충돌 ${op}건</span>`:hit.length?'<span class="pill amb">예외 승인</span>':'<span class="pill ok">이상 없음</span>',`<span class="sm">${r.why}</span>`];})
        .concat([['<b>판매 보고 작성 ↔ 결재 ↔ 승인</b>','<span class="pill ok">이상 없음</span>','<span class="sm">판매 담당 · 부서장 · 본사 수입관리로 처리자가 고정 분리되어 있습니다.</span>']]),{cls:'plain'})}
      ${sl.length?`<h3>충돌 내역</h3>${tbl([{h:'역할',cls:'nw'},{h:'분리 기준'},{h:'해당 계정'},{h:'상태',a:'c'},{h:'조치',a:'c'}],sl.map(x=>[`<b>${esc(x.role)}</b>`,x.r.nm,x.us.map(u=>esc(u.nm)).join(' · '),x.x?`<span class="pill amb">예외 승인</span><br><span class="sm mut">보완 통제: ${esc(x.x.why)}</span>`:'<span class="pill red">충돌</span>',
        `<button type="button" class="btn sm g" data-act="go" data-to="ad-role" data-set="ad.role=${esc(x.role)}">권한 조정</button>${E?(x.x?` <button type="button" class="btn sm q" data-act="adSodXc" data-k="${x.r.id}|${esc(x.role)}">예외 취소</button>`:` <button type="button" class="btn sm q" data-act="adSodX" data-k="${x.r.id}|${esc(x.role)}">예외 승인</button>`):''}`]),{cls:'plain'})}`:'<p class="done">직무 분리 충돌이 없습니다.</p>'}
      <p class="sm mut">충돌은 한 역할이 분리 기준의 양쪽 「처리」 권한을 함께 가진 경우입니다. 인원이 적어 분리할 수 없으면 보완 통제(예: 처리 이력의 정기 검토)를 기재해 예외로 승인합니다.</p></section>
    <section><h2>계정 점검</h2>${af.length?tbl([{h:'사용자 ID',cls:'nw'},{h:'이름'},{h:'부서 · 역할'},{h:'확인 사항'},{h:'조치',a:'c'}],af.map(x=>{const u=x.u,a=lastAcc(u);return [u.uid,`<b>${esc(u.nm)}</b>`,`${esc(u.dept)} · ${esc(u.role)}`,x.k==='lock'?'<span class="pill amb">잠금</span> 잠금 사유를 확인한 뒤 해제하거나 사용 중지로 전환':`<span class="pill red">장기 미접속</span> 최근 접속 ${dstr(a.day)} — ${a.days}일 경과(기준 ${DORM}일)`,
        E?(x.k==='lock'?`<button type="button" class="btn sm g" data-act="adSt" data-id="${u.id}" data-st="on">잠금 해제</button> `:'')+`<button type="button" class="btn sm q" data-act="adSt" data-id="${u.id}" data-st="off">사용 중지</button>`:'—'];}),{cls:'plain'}):'<p class="done">확인이 필요한 계정이 없습니다.</p>'}
      <p class="sm mut">장기 미접속 계정과 퇴직 · 전출자의 계정은 도용 위험이 있으므로 사용 중지로 전환합니다. 계정 목록은 <a href="#/ad-user">계정 관리</a>에서 확인합니다.</p></section>
    <section><h2>정기 점검 기록</h2><p>계정과 권한이 현재 담당 업무에 부합하는지 정기적으로(분기 1회 권장) 확인하고 결과를 기록합니다.</p>
      <div class="bar">${canR?`<button type="button" class="btn" data-act="adReview">점검 완료 기록</button>`:''}<a class="btn g" href="#/ad-log">변경 이력</a></div>
      ${tbl([{h:'점검 시각',a:'c',w:'150px'},{h:'점검자',w:'200px'},{h:'결과'}],cfg().alog.filter(l=>l.k==='점검').slice().reverse().slice(0,5).map(l=>{const u=U.uOf(l.u);return [fmtT(l.t),`${esc(u.nm)} <span class="sm mut">${esc(u.title)}</span>`,esc(l.a)];}),{cls:'plain',empty:'점검 기록이 없습니다.'})}</section>`;}
ACT.adSodX=d=>U.sheet(`<h2 id="sheetT">직무 분리 예외 승인</h2><p class="sm mut">분리할 수 없는 사유와, 위험을 줄이기 위한 보완 통제를 기재합니다.</p><form id="adXF" data-k="${esc(d.k)}" novalidate><div class="dsf"><label class="fld2 w"><span>보완 통제</span><div><input name="why" maxlength="60" autocomplete="off" placeholder="예: 재무회계팀이 처리 이력을 월 1회 검토"></div></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">예외 승인</button></div></form>`);
ACT.adSodXc=d=>{const [rid,role]=d.k.split('|'),r=U.SOD.find(x=>x.id===rid);admDo(`${role} 역할의 직무 분리 예외를 취소했습니다.`,c=>{delete c.sodx[d.k];},[{k:'점검',tg:role+' · '+r.nm,b:'예외 승인',a:'예외 취소'}]);};
ACT.adReview=()=>{if(U.me().unit!=null||U.lv('adm')<1)return;const sl=sodList().filter(x=>x.us.length),af=acctFlags();
  admDo('권한 점검 완료를 기록했습니다.',()=>{},[{k:'점검',tg:'정기 점검',b:'—',a:`직무 분리 충돌 ${sl.filter(x=>!x.x).length}건(예외 승인 ${sl.filter(x=>x.x).length}건) · 확인 필요 계정 ${af.length}개`}]);};

/* ── 접속 · 변경 이력 ── */
function vLog(){const c=cfg(),isA=P.ad.log==='acc',al=c.alog.slice().reverse(),ac=c.acc.slice().reverse(),who=id=>{const u=U.uOf(id);return `${esc(u.nm)} <span class="sm mut">${esc(u.dept)} ${esc(u.title)}</span>`;};
  if(!isA)A.gridCsv=['Liberaura_Revenue_변경이력.csv',[['시각','처리자','구분','대상','변경 전','변경 후']].concat(al.map(l=>[new Date(l.t).toISOString(),U.uOf(l.u).nm,l.k,l.tg,l.b,l.a]))];
  return `<div class="bar">${segSel('ad.log',[['chg','변경 이력',al.length],['acc','접속 이력',ac.length]],isA?'acc':'chg')}${!isA&&al.length?'<span class="sp"></span><button type="button" class="btn g" data-act="gridCsv">CSV</button>':''}</div>
    ${isA?tbl([{h:'접속 시각',a:'c',w:'150px'},{h:'사용자'},{h:'사용자 ID',a:'c'}],ac.slice(0,P.gn).map(x=>[fmtT(x.t),who(x.u),U.uOf(x.u).uid||'—']),{cls:'plain',empty:'접속 기록이 없습니다. 화면 오른쪽 위에서 사용자를 전환하면 기록됩니다.'})+U.more(ac.length)
      :tbl([{h:'시각',a:'c',w:'120px'},{h:'처리자',w:'190px'},{h:'구분',a:'c',w:'70px'},{h:'대상'},{h:'변경 전'},{h:'변경 후'}],al.slice(0,P.gn).map(l=>[fmtT(l.t),who(l.u),l.k,esc(l.tg),esc(l.b),`<b>${esc(l.a)}</b>`]),{empty:'변경 이력이 없습니다. 계정 · 역할 · 메뉴를 변경하면 변경 전 · 후 값과 함께 기록됩니다.'})+U.more(al.length)}
    <p class="sm mut">이 브라우저에서 수행한 내역만 기록하며 데모 초기화 시 삭제됩니다. 실제 운영에서는 서버에 보관하고 관리자도 수정 · 삭제할 수 없어야 합니다. 업무 처리 내역은 <a href="#/sy-log">처리 이력</a>에서 확인합니다.</p>`;}

/* 양식 저장 */
document.addEventListener('submit',e=>{const f=e.target;if(!f.id||!/^ad(F|RF|MF|XF)$/.test(f.id))return;e.preventDefault();if(!canE()){U.toast('처리 권한이 없습니다.');return;}
  const v=k=>f.elements[k]?f.elements[k].value:'',err=m=>{const p=f.querySelector('.ferr');p.textContent=m;p.hidden=false;};
  if(f.id==='adF'){const id=f.dataset.id,old=id?U.USERS[id]:null,unit=!!f.dataset.unit,nm=clean(v('nm'));if(!nm)return err('이름을 입력해 주십시오.');let nu;
    if(unit){const ag=+v('unit'),role=v('role')==='부서장'?'부서장':'판매 담당';if(!AGS.BRL.includes(ag))return;nu={nm,unit:ag,dept:AG[ag].nm,role,title:role==='부서장'?mgrT(ag):'판매 담당'};}
    else{const dept=clean(v('dept')),title=clean(v('title')),role=v('role');if(!dept||!title)return err('부서와 직책 · 담당을 입력해 주십시오.');if(!U.roles().includes(role))return;nu={nm,dept,title,role};}
    nu.st=old?(STN[v('st')]?v('st'):old.st):'on';
    /* v0.11.2(GPT 16차 R16-02): 창을 열 때의 값(B)과 비교해 이 창에서 바꾼 항목만 최신 계정(old — 다른 탭 저장분 반영)에 적용.
       같은 항목을 다른 탭에서도 바꿨으면 저장하지 않고 다시 열도록 안내 */
    if(old){const B=JSON.parse(f.dataset.b||'null')||old,K=unit?['nm','unit','role','st']:['nm','dept','title','role','st'],same=(a,b)=>String(a==null?'':a)===String(b==null?'':b);
      const mine=K.filter(k=>!same(nu[k],B[k]));if(!mine.length){U.sheetX();return;}
      if(mine.some(k=>!same(old[k],B[k])&&!same(old[k],nu[k])))return err('다른 탭에서 이 계정의 같은 항목을 먼저 변경했습니다. 창을 닫고 다시 열어 최신 값에서 수정하십시오.');
      const pick={};for(const k of mine)pick[k]=nu[k];
      if(unit&&(pick.unit!=null||pick.role)){const ag=pick.unit!=null?pick.unit:old.unit,role=pick.role||old.role;pick.dept=AG[ag].nm;pick.title=role==='부서장'?mgrT(ag):'판매 담당';}
      nu=pick;}
    if(old){const g=guardUser(id,nu);if(g)return err(g);const F=[['nm','이름'],['dept','부서'],['title','직책'],['role','역할'],['st','상태']],ch=F.filter(x=>x[0] in nu&&nu[x[0]]!==old[x[0]]);if(!ch.length){U.sheetX();return;}
      const tx=(o,x)=>x[1]+' '+(x[0]==='st'?STN[o.st][0]:o[x[0]]);admDo(`${nu.nm||old.nm} 계정을 수정했습니다.`,()=>saveUser(id,nu,old),[{k:'계정',tg:old.uid+' '+old.nm,b:ch.map(x=>tx(old,x)).join(' · '),a:ch.map(x=>tx(nu,x)).join(' · ')}]);}
    else admDo(`${nm} 계정을 등록했습니다.`,()=>saveUser(null,nu,null),[{k:'계정',tg:nm,b:'—',a:`등록 — ${nu.dept} · ${nu.title} · ${nu.role}`}]);}
  else if(f.id==='adRF'){const nm=clean(v('nm'),12);if(!nm)return err('역할 이름을 입력해 주십시오.');if(U.roles().includes(nm)||nm==='판매 담당'||nm==='부서장')return err('이미 있는 역할 이름입니다.');if(cfg().roles.length>=6)return err('역할은 6개까지 추가할 수 있습니다.');
    P.ad.role=nm;admDo(`「${nm}」 역할을 추가했습니다.`,c=>{c.roles.push(nm);},[{k:'역할',tg:nm,b:'—',a:'추가(전 영역 조회)'}]);}
  else if(f.id==='adMF'){const k=f.dataset.k,nm=clean(v('nm'),14),ov=nmE(k),nv=nm&&nm!==nm0(k)?nm:'';if((nv||nm0(k))===ov){U.sheetX();return;}
    admDo(`메뉴 이름을 「${nv||nm0(k)}」${jo(nv||nm0(k),'으로/로')} 변경했습니다.`,c=>{if(nv)c.menu.nm[k]=nv;else delete c.menu.nm[k];},[{k:'메뉴',tg:nm0(k),b:'이름 '+ov,a:'이름 '+(nv||nm0(k))}]);}
  else if(f.id==='adXF'){const k=f.dataset.k,[rid,role]=k.split('|'),r=U.SOD.find(x=>x.id===rid),why=clean(v('why'),60);if(!r)return;if(!why)return err('보완 통제를 입력해 주십시오.');
    admDo(`${role} 역할의 직무 분리 예외를 승인했습니다.`,c=>{c.sodx[k]={why,t:Date.now(),u:A.S.me};},[{k:'점검',tg:role+' · '+r.nm,b:'충돌',a:'예외 승인 — '+why}]);}});

Object.assign(U.WR,{adUser:'adm',adPw:'adm',adSt:'adm',adRoleAdd:'adm',adRoleDel:'adm',adMv:'adm',adTog:'adm',adNm:'adm',adMenuReset:'adm',adSodX:'adm',adSodXc:'adm'});
U.ADM={vUser,vRole,vMenu,vChk,vLog};
})();
