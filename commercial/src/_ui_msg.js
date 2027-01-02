/* ═════════ 3.38.0: 업무 연락(사내 메신저 1단계 시연) ═════════
   채널: 자동(전사 공지 · 운항 상황 · 부서 · 공항 — 조직도에서 계산) + 개별(공개 · 초대만) + 1:1 대화
   자료 DB.msg = {ppl:조직도 사람, ch:개별 채널, ps:글, rx:확인 표시} — 기록마다 u(시각) · w(마지막으로 쓴 사람). 팀 공유 폴더 「연락_이름_기기.json」으로 합침(나중 저장 우선)
   시연 자료(demo:1)는 이 기기에만 두고 공유 폴더로 보내지 않음. 읽은 시각은 이 기기(DB.ui.msgRd) */
const MSG={c:'',th:'',mob:'list',q:'',hl:'',org:null,bot:[]};
const MGPAL=['#0d5f8a','#177a55','#8a5a12','#5d4bb0','#a33b62','#2f6f73','#56692a','#7a4f30','#3b5b92','#8c3d2f'];
function msgD(){if(!isObj(DB.msg))DB.msg={};const M=DB.msg;['ppl','ch','ps','rx'].forEach(k=>{if(!isObj(M[k]))M[k]={};});return M;}
const msgNow=()=>Date.now(),msgW=()=>u().me||'',msgId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const msgStn=s=>String(s||'').split(/[,\s/]+/).map(x=>x.trim().toUpperCase()).filter(Boolean);
/* 사람 목록: 조직도(ppl) + 조직도에 없는 로그인 계정 */
function msgLinkMe(){if(GS.on)return;const M=msgD(),E=M.ppl.ME,x=meUser();if(!M.demo||!E||E.del)return;const nm=u().me||(x&&x.nm)||'';if(x&&E.uid!==x.id){E.uid=x.id;E.nm=x.nm;}else if(!x&&nm&&E.nm!==nm)E.nm=nm;}   // 시연 자료의 「나」를 지금 로그인한 사람에 연결
function msgPeople(){if(GS.on)return gPeople();msgLinkMe();const M=msgD(),out=[],link=new Set(),nm=new Set();
  for(const id in M.ppl){const p=M.ppl[id];if(p.del)continue;out.push({id,nm:p.nm,dept:p.dept||'미지정',stn:p.stn||'',ttl:p.ttl||'',uid:p.uid||'',demo:p.demo});if(p.uid)link.add(p.uid);nm.add(p.nm);}
  const A=DB.adm;if(A&&A.on)for(const k in A.users){const x=A.users[k];if(x.del||link.has(k)||nm.has(x.nm))continue;out.push({id:'u:'+k,nm:x.nm,dept:x.dept||'미지정',stn:x.stn||'',ttl:ROLE[x.role]||'',uid:k});}
  return out;}
function msgMe(P){if(GS.on)return gMe();P=P||msgPeople();const x=meUser();let m=x&&P.find(p=>p.uid===x.id);if(!m&&u().me)m=P.find(p=>p.nm===u().me);
  return m||{id:'me:'+(u().me||'나'),nm:u().me||'나',dept:(x&&x.dept)||'미지정',stn:(x&&x.stn)||'',ttl:'',self:1};}
const msgAdm=()=>GS.on?!!(GS.me&&GS.me.role==='A'):myRole()==='A';
/* 채널 목록(보이는 것만) */
function msgChans(){if(GS.on)return gChans();const M=msgD(),P=msgPeople(),me=msgMe(P),all=P.map(p=>p.id),out=[],adm=msgAdm();if(!all.includes(me.id))all.push(me.id);
  out.push({id:'all',nm:'전사 공지',k:'all',mem:all,ro:!adm,auto:1},{id:'ops',nm:'운항 상황',k:'ops',mem:all,auto:1});
  const D={},S={};P.concat(me.self?[me]:[]).forEach(p=>{(D[p.dept]=D[p.dept]||[]).push(p.id);msgStn(p.stn).forEach(c=>(S[c]=S[c]||[]).push(p.id));});
  Object.keys(D).sort((a,b)=>a.localeCompare(b,'ko')).forEach(d=>out.push({id:'d:'+d,nm:d,k:'dept',mem:D[d],auto:1}));
  Object.keys(S).sort().forEach(c=>out.push({id:'s:'+c,nm:c+' '+((DB.stn[c]||{}).n||''),k:'stn',mem:S[c],auto:1}));
  for(const id in M.ch){const c=M.ch[id];if(c.del)continue;out.push(Object.assign({},c,{mem:(c.mem||[]).slice()}));}
  return out.map(c=>Object.assign(c,{in:c.mem.includes(me.id)})).filter(c=>c.in||c.k==='pub'||(adm&&(c.k==='dept'||c.k==='stn')));}
function msgCh(id){return msgChans().find(c=>c.id===id);}
function msgCname(c,me){if(!c)return '';if(c.k==='dm'){const P=msgPeople(),o=c.mem.filter(x=>x!==me.id).map(id=>{const p=P.find(x=>x.id===id);return p?p.nm:'';}).filter(Boolean);return msgIsSelf(c,me)?'나에게 보내기':o.join(', ')||me.nm;}return c.nm;}
const msgPre=c=>c.k==='dm'?(c.mem&&c.mem.length===1?'📝 ':''):c.k==='priv'?'🔒 ':c.k==='apv'?'🔔 ':'# ';
function msgPosts(cid){if(GS.on)return gPosts(cid);const M=msgD();return Object.values(M.ps).filter(p=>!p.del&&p.c===cid).sort((a,b)=>a.t-b.t);}
function msgRd(){if(!isObj(u().msgRd))u().msgRd={};return u().msgRd;}
function msgUnread(c,me){if(GS.on)return GS.un[c.id]||0;const r=msgRd()[c.id]||0;let n=0;for(const p of msgPosts(c.id))if(p.t>r&&p.by!==me.id)n++;return n;}
function msgBadge(){const b=$('msgN');if(!b)return;let n=0;try{const me=msgMe();for(const c of msgChans())if(c.in&&!(GS.on&&gMuted(c.id)))n+=msgUnread(c,me);}catch(e){}const was=b.hidden;b.textContent=n>99?'99+':n;b.hidden=!n;if(was!==b.hidden)try{navSync();}catch(e){}}
/* 글 · 시스템 글 · 카드 */
function msgPut(o){const M=msgD(),id=o.id||msgId('m'),t=msgNow();M.ps[id]=Object.assign({id,p:'',cd:null,t,u:t,w:msgW()},o,{id});return M.ps[id];}
function msgSend(cid,x,par,inp,q){if(GS.on){const c=msgCh(cid);if(!c||(c.ro&&!par))return null;return gSend(cid,x,par,inp,q);}if(POP){noticeMsg('이 기기 단독 모드에서는 새 창에서 글을 보낼 수 없습니다 — 원래 창에서 보내 주세요.',1);return null;}   /* 3.44.0 */x=String(x||'').trim();if(!x)return null;const me=msgMe(),c=msgCh(cid);if(!c||(c.ro&&!par)){return null;}
  if(!c.in&&c.k==='pub')msgJoin(cid,me);const p=msgPut(Object.assign({c:cid,by:me.id,nm:me.nm,x:x.slice(0,4000),p:par||''},q?{q:{id:q}}:{}));msgRd()[cid]=p.t;dirty();return p;}
function msgSys(cid,x,cd,o){return msgPut(Object.assign({c:cid,by:'sys',nm:'Liberaura',x,cd:cd||null},o||{}));}
function msgJoin(cid,me){if(GS.on){gChAct(cid,'join');return;}const M=msgD(),c=M.ch[cid];if(!c)return;c.mem=c.mem||[];if(!c.mem.includes(me.id)){c.mem.push(me.id);c.u=msgNow();c.w=msgW();msgSys(cid,`${me.nm}님이 채널에 참여했습니다.`);}}
/* 확인 표시 */
function msgRx(pid){return msgRe(pid,'ok');}
/* 반응(확인 · 기본 이모지 · 회사 이모지). 서버: 글의 re, 서버 없이: DB.msg.rx 「글|사람」(확인) · 「글|사람|이모지」 */
const MGEMO=['👍','✅','👀','🙏','🎉','❤️','😂','😮','😢','🔥','💯','👏','🙇','🆗','⏰','📌','🚀'];
function msgRe(pid,k){if(GS.on)return gRe(pid,k);const M=msgD(),out=[];for(const key in M.rx){const r=M.rx[key],a=key.split('|');if(!r.del&&a[0]===pid&&(a[2]||'ok')===k)out.push(a[1]);}return out;}
function msgReKeys(pid){if(GS.on){const p=GS.msgs[pid];return p?Object.keys(p.re||{}).filter(k=>k!=='ok'&&(p.re[k]||[]).length):[];}const M=msgD(),o=[];for(const key in M.rx){const a=key.split('|');if(!M.rx[key].del&&a[0]===pid&&a[2]&&!o.includes(a[2]))o.push(a[2]);}return o;}
function msgReact(pid,k){if(GS.on)return gReact(pid,k);if(k==='ok')return msgRxToggle(pid);const M=msgD(),me=msgMe(),key=pid+'|'+me.id+'|'+k,r=M.rx[key],t=msgNow();if(r&&!r.del){r.del=1;r.u=t;r.w=msgW();}else M.rx[key]={u:t,w:msgW()};dirty();msgRender();}
const msgEmoHtml=k=>{if(k.indexOf('a:')===0)return gxaT(k.slice(2));if(k.indexOf('c:')===0){const e=GS.emoji.find(x=>'c:'+x.id===k);return e?`<img class="gemj" src="${esc(e.img)}" alt=":${esc(e.nm)}:" title=":${esc(e.nm)}:">`:'';}return esc(k);};
/* 내 글 수정 · 지우기(서버 없이도) */
function msgEditDo(pid,x){if(GS.on){const ed=$('mgEd');if(ed&&ed._pk)gTrack(ed);return gEdit(pid,x,ed&&ed._pk?ed._pick:null);}const p=msgD().ps[pid],me=msgMe();if(!p||p.by!==me.id)return Promise.resolve(false);if(gTick(p.x)!==gTick(x.trim()))p.ed=1;p.x=x.trim().slice(0,4000);p.u=msgNow();p.w=msgW();dirty();return Promise.resolve(true);}
function msgDelDo(pid){if(GS.on)return gDel(pid);const p=msgD().ps[pid],me=msgMe();if(!p||p.by!==me.id)return;p.del=1;p.u=msgNow();p.w=msgW();dirty();msgRender();}
function msgRxToggle(pid){if(GS.on)return gReact(pid,'ok');const M=msgD(),me=msgMe(),k=pid+'|'+me.id,r=M.rx[k],t=msgNow();if(r&&!r.del){r.del=1;r.u=t;r.w=msgW();}else M.rx[k]={u:t,w:msgW()};dirty();}
/* ── 업무 시스템 연동 카드: AOG · 결항 · 시각 변경 → 「운항 상황」 + 관련 공항 채널 ── */
function msgCardTo(stns,x,cd,key){if(GS.on)return gCard(stns,cd,key);if(gSrv())return;const C=msgChans().map(c=>c.id),ids=['ops'].concat([...new Set(stns)].map(s=>'s:'+s).filter(id=>C.includes(id)));
  const M=msgD(),now=msgNow();let first=null;
  for(const cid of ids){let p=key&&Object.values(M.ps).find(q=>!q.del&&q.c===cid&&q.cd&&q.cd.key===key&&q.w===msgW()&&now-q.t<180000);   // 3분 안에 같은 편을 다시 변경하면 그 카드를 수정
    if(p){p.x=x;p.cd=Object.assign({key},cd);p.u=now;}else p=msgSys(cid,x,Object.assign({key},cd));if(!first)first=p;}
  dirty();msgBadge();if(!$('pgMsg').hidden)msgRender();msgBotFollow(first,cd);return first;}
const msgFl=l=>`${l.fn} ${l.from}→${l.to} ${l.date.slice(5).replace('-','/')} ${hm(l.dep,sOff(l.from,l.dep)).replace(/^(\d\d)/,'$1:')}`;
function msgLeg(a,l){if(!l||!l.fn)return;const pax=(()=>{try{return aogPax(l).b||0;}catch(e){return 0;}})(),by=msgW()||'담당자';
  if(a==='cnl'){const on=!l.cnl;msgCardTo([l.from,l.to],on?'결항 처리':'결항 취소',{k:on?'cnl':'ok',ttl:on?'결항 처리':'결항 취소 — 다시 운항',ln:[msgFl(l),`기재 ${l.tail&&l.tail!=='TRAY'?l.tail:'미배정'}`+(on&&pax?` · 예약 ${pax}명 — 재예약 · 안내 필요`:''),`처리 ${by}`],go:l.id},'leg:'+l.id);return;}
  const m=/^d(-?\d+)$/.exec(a);if(m){const d=+m[1],n=Object.assign({},l,{dep:l.dep+d}),tot=l.dep+d-l.dep0;
    msgCardTo([l.from,l.to],'출발 시각 변경',{k:'dly',ttl:'출발 시각 변경',ln:[`${l.fn} ${l.from}→${l.to} ${l.date.slice(5).replace('-','/')}`,`출발 ${hm(l.dep,sOff(l.from,l.dep)).replace(/^(\d\d)/,'$1:')} → ${hm(n.dep,sOff(l.from,n.dep)).replace(/^(\d\d)/,'$1:')}`+(tot?` (계획 대비 ${tot>0?'+':''}${tot}분)`:' (계획 시각)'),`처리 ${by}`],go:l.id},'leg:'+l.id);}}
function msgAog(R,k,n){if(!R||!n)return;const p=R.P.find(x=>x.k===k);if(!p)return;let c=0,d=0,s=0;p.rows.forEach(x=>{if(x.act==='cnl')c++;else if(x.act==='dly')d++;else if(x.act==='swap')s++;});
  const f=t=>{const z=new Date(t*60000);return `${pad(z.getMonth()+1)}/${pad(z.getDate())} ${pad(z.getHours())}:${pad(z.getMinutes())}`;},st=(R.T&&R.T.st)||'',first=p.rows[0]&&p.rows[0].l;
  const stns=[st].concat(p.rows.map(x=>x.l.from));
  msgCardTo(stns,'AOG 대응안 적용',{k:'aog',ttl:`AOG · ${R.tid} — ${p.name}`,ln:[`운항 불가 ${f(R.s)} ~ ${f(R.e)}${st?` · ${st}에 멈춤`:''}`,`대상 ${p.rows.length}편 — `+[s&&`다른 기재 ${s}`,d&&`지연 ${d}`,c&&`결항 ${c}`].filter(Boolean).join(' · '),`처리 ${msgW()||'담당자'}`],go:first?first.id:''},'aog:'+R.tid+':'+R.s);}
/* 시연 자료가 있을 때: 카드에 가상 직원이 답글 · 확인 — 흐름을 보여 주기 위함 */
function msgBotFollow(p,cd){const M=msgD();if(!M.demo||!p||!cd)return;const P=msgPeople().filter(x=>x.demo),pick=d=>P.find(x=>x.dept===d);
  const occ=pick('운항통제실'),stn=P.find(x=>msgStn(x.stn).some(s=>(cd.ln[0]||'').includes(s))&&/지점/.test(x.dept));
  const say={aog:'확인했습니다. 대체 운항 기준으로 승무원 · 지상 조업 재배정 진행하겠습니다.',cnl:'결항 확인했습니다. 승객 재예약 · 안내 문자 발송 시작합니다.',dly:'시각 변경 확인했습니다. 카운터 · 게이트 안내 변경하겠습니다.',ok:'다시 운항 확인했습니다.'}[cd.k]||'확인했습니다.';
  const who=cd.k==='aog'?occ:(stn||occ);if(!who)return;
  MSG.bot.push(setTimeout(()=>{msgPut({c:p.c,by:who.id,nm:who.nm,x:say,p:p.id,demo:1});(stn||occ)&&(M.rx[p.id+'|'+(stn||occ).id]={u:msgNow(),w:'',demo:1});dirty();msgBadge();if(!$('pgMsg').hidden)msgRender();},3500));}
/* ── 시연 자료 ── */
const MSGDEMO=[['P01','정하늘','영업기획팀','','팀장'],['P02','이서준','영업기획팀','','대리'],['P03','박지민','영업기획팀','','사원'],['P04','최민호','운항통제실','','통제실장'],['P05','한유진','운항통제실','','운항관리사'],['P06','오태양','운항통제실','','운항관리사'],
  ['P07','강도현','정비통제팀','','팀장'],['P08','윤가람','정비통제팀','','정비사'],['P09','김하은','인천공항지점','ICN','지점장'],['P10','서지우','인천공항지점','ICN','대리'],['P11','문채원','김포공항지점','GMP','지점장'],['P12','백승현','부산지점','PUS','지점장'],
  ['P13','장예린','제주지점','CJU','지점장'],['P14','노준혁','도쿄지점','NRT','지점장'],['P15','임소율','도쿄지점','NRT','대리'],['P16','홍시우','오사카지점','KIX','지점장'],['P17','신다온','후쿠오카지점','FUK','지점장'],['P18','류나래','인사팀','','과장']];
function msgSeed(){if(GS.on){if(msgAdm())gApi('POST','admin/seed').then(()=>{GS.cv='';GS.loaded={};GS.msgs={};GS.ev=0;gSync();});return;}const M=msgD(),t0=msgNow(),D=864e5,at=(d,h,m)=>{const z=new Date(t0-d*D);z.setHours(h,m,0,0);return Math.min(z.getTime(),t0-60000);};
  MSG.bot.forEach(clearTimeout);MSG.bot=[];const N=msgD();['ppl','ch','ps','rx'].forEach(k=>{for(const id in N[k])if(N[k][id].demo)delete N[k][id];});N.demo=1;   // 직접 쓴 기록은 남김
  MSGDEMO.forEach(([id,nm,dept,stn,ttl])=>N.ppl[id]={nm,dept,stn,ttl,u:1,w:'',demo:1});
  const x=meUser(),me={nm:u().me||(x&&x.nm)||'나'};N.ppl.ME={nm:me.nm,dept:'영업기획팀',stn:'',ttl:(x&&ROLE[x.role])||'',uid:x?x.id:'',u:1,w:'',demo:1};
  const ch=(id,nm,k,mem,topic)=>N.ch[id]={id,nm,k,mem,topic,by:'P02',u:1,w:'',demo:1};
  ch('c1','노선-일본','pub',['P01','P02','P03','P14','P15','P16','P17','ME'],'일본 노선 수요 · 증편 · 프로모션 협의');
  ch('c2','동계-스케줄','pub',['P01','P02','P04','P05','ME'],'동계 시즌 스케줄 변경 · 기재 운용');
  ch('c3','연말 프로모션 TF','priv',['P01','P02','P03','ME'],'12월 프로모션 준비(비공개)');
  ch('dm:ME:P04','','dm',['ME','P04']);
  let n=0;const post=(c,by,t,x,o)=>{const id='d'+(++n);N.ps[id]=Object.assign({id,c,by,nm:by==='sys'?'Liberaura':N.ppl[by].nm,t,x,p:'',cd:null,u:1,w:'',demo:1},o||{});return id;};
  post('all','P18',at(1,9,0),'[공지] 1월 1일부로 조직이 일부 변경됩니다. 변경된 조직도는 업무 연락에 자동으로 반영되며, 부서 · 공항 채널 인원도 함께 옮겨집니다.');
  post('all','P01',at(0,8,30),'동계 성수기 특별 운항 기간(12/20 ~ 1/5) 동안 각 지점 근무 협조 부탁드립니다. 지점별 인력 계획은 이번 주 금요일까지 공유해 주세요.');
  post('ops','P05',at(0,7,40),'제주(CJU) 오후 강풍 예보 — 15시 ~ 18시 측풍 기준 근접 가능성이 있습니다. 해당 시간대 편은 지연 · 결항 대비 부탁드립니다.');
  const r1=post('ops','P13',at(0,7,52),'제주지점 확인했습니다. 대체 편 좌석 미리 확인해 두겠습니다.');
  post('ops','P04',at(0,8,5),'AOG · 결항 · 시각 변경은 바차트에서 처리하면 이 채널과 해당 공항 채널에 카드로 자동으로 올라옵니다. 카드에서 바로 바차트로 이동할 수 있습니다.');
  post('d:영업기획팀','P02',at(1,17,20),'12월 3주차 예약률 정리했습니다 — 일본 노선 82% · 동남아 76% · 국내선 88%. 내일 오전 회의 때 같이 보시죠.');
  post('d:영업기획팀','P01',at(1,17,45),'고맙습니다. 동남아는 1월 첫 주 프로모션 효과까지 같이 봐 주세요.');
  post('d:영업기획팀','P03',at(0,9,10),'단체 문의 2건 들어왔습니다(1월 오사카 45명 · 2월 후쿠오카 30명). 단체 · 인센티브 화면에 등록해 두었습니다.');
  const t1=post('c1','P17',at(1,15,5),'후쿠오카 1월 주말 수요가 강합니다. 토 · 일 증편 가능한지 검토 부탁드립니다.');
  post('c1','P02',at(1,15,30),'슬롯 · 기재 여유 확인해 보겠습니다.',{p:t1});post('c1','P04',at(1,16,2),'주말 오후 기재 한 대 여유가 있습니다. 동계 스케줄 채널에 올려 주세요.',{p:t1});
  post('c1','P16',at(0,10,12),'오사카 1월 단체 45명 건, 날짜 확정되면 지점에서 카운터 인원 맞추겠습니다.');
  post('c2','P05',at(1,11,0),'동계 스케줄 변경안 1차 — 1월 2주차부터 김포 – 제주 오전 편 15분 앞당김 검토 중입니다.');
  post('c3','P01',at(1,18,0),'연말 프로모션 문구 초안 공유합니다. 금요일까지 의견 주세요.');
  post('s:NRT','P14',at(0,6,50),'NRT 카운터 오픈 시각이 내일부터 출발 3시간 전으로 변경됩니다. 공항 안내 문구는 변경해 두었습니다.');
  post('s:ICN','P09',at(0,6,20),'인천 오전 출발 편 탑승구 변경 2건 있습니다. 상세 내용은 지점 현황에 올렸습니다.');
  post('dm:ME:P04','P04',at(0,9,40),'오늘 오후 AOG 대응안 시뮬레이션 결과 공유 가능하시겠습니까? 동계 스케줄 회의 때 같이 보면 좋겠습니다.');
  N.rx[r1+'|P04']={u:1,w:'',demo:1};N.rx[t1+'|P01']={u:1,w:'',demo:1};
  const R=msgRd();for(const k of Object.keys(R))delete R[k];['all','d:영업기획팀','c2','c3'].forEach(c=>R[c]=at(0,9,15));
  MSG.c='ops';MSG.th='';dirty();}
function msgUnseed(){if(GS.on){if(msgAdm())gApi('POST','admin/unseed').then(()=>{GS.cv='';GS.loaded={};GS.msgs={};GS.ev=0;gSync();});return;}MSG.bot.forEach(clearTimeout);MSG.bot=[];const M=msgD();delete M.demo;['ppl','ch','ps','rx'].forEach(k=>{for(const id in M[k])if(M[k][id].demo)delete M[k][id];});MSG.c='';MSG.th='';dirty();}
/* ── 팀 공유 폴더 ── */
function msgOut(me){if(gSrv())return null;const M=msgD(),o={type:'tw-hub-msg',ver:1,by:me,ppl:{},ch:{},ps:{},rx:{}};let n=0,h=0;
  ['ppl','ch','ps','rx'].forEach(k=>{for(const id in M[k]){const r=M[k][id];if(r.demo||r.w!==me)continue;o[k][id]=r;n++;h=(h+(r.u||0)%2147483647)%2147483647;}});o.n=n;o.h=h;return n?o:null;}
function msgMerge(o){const M=msgD();let n=0;['ppl','ch','ps','rx'].forEach(k=>{const X=o[k]||{};for(const id in X){const a=M[k][id],b=X[id];if(!isObj(b))continue;if(!a||(b.u||0)>(a.u||0)){M[k][id]=b;n++;}}});return n;}
function msgOnMerge(){msgBadge();if(!$('pgMsg').hidden)msgRender();}
/* ── 화면 ── */
const msgAv=(p,id)=>{const nm=(p&&p.nm)||'?',i=[...String(id||nm)].reduce((s,c)=>s+c.charCodeAt(0),0),t=id==='sys'?'LB':nm.length>=3?nm.slice(1,3):nm.slice(-2);return `<span class="mgav" style="background:${id==='sys'?'#17212d':MGPAL[i%MGPAL.length]}" aria-hidden="true">${esc(t)}${gxImg(id)}${gPresDot(id)}</span>`;};
const msgTm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes());};
const msgDay=t=>{const d=new Date(t),z=new Date(),y=new Date(z.getTime()-864e5),s=x=>x.toDateString();return s(d)===s(z)?'오늘':s(d)===s(y)?'어제':`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} (${'일월화수목금토'[d.getDay()]})`;};
/* 3.40.0: 주소 → 링크, 드라이브 · 원드라이브 · SharePoint 등은 자료 카드. 관리자가 허용 주소를 정했으면 그 밖의 주소는 글자로만 */
const MGFP=[[/(^|\.)drive\.google\.com$/,'Google 드라이브','📁'],[/(^|\.)docs\.google\.com$/,'Google 문서','📄'],[/(^|\.)onedrive\.live\.com$|(^|\.)1drv\.ms$/,'OneDrive','☁️'],[/(^|\.)sharepoint\.com$/,'SharePoint','🗂️'],[/(^|\.)dropbox\.com$/,'Dropbox','📦'],[/(^|\.)box\.com$/,'Box','📦']];
function msgUrlOk(h){const L=GS.on&&GS.links?GS.links.split(','):[];return !L.length||L.some(d=>h===d||h.endsWith('.'+d));}
function msgLinkInfo(u){try{const x=new URL(u);if(x.protocol!=='https:')return null;const h=x.hostname.toLowerCase(),f=MGFP.find(z=>z[0].test(h));return {h,ok:msgUrlOk(h),fp:f?{nm:f[1],ic:f[2]}:null};}catch(e){return null;}}
const msgTx=x=>{const cards=[];let h=esc(x).replace(/https:\/\/[^\s<>"']+/g,m=>{const raw=m.replace(/&amp;/g,'&').replace(/[.,)\]]+$/,''),tail=m.slice(esc(raw).length),i=msgLinkInfo(raw);if(!i)return m;if(!i.ok)return `${esc(raw)} <small class="mged">(허용되지 않은 주소)</small>${tail}`;
  if(i.fp&&cards.length<3)cards.push(`<a class="mgfile" href="${esc(raw)}" target="_blank" rel="noopener noreferrer"><span class="mgfi">${i.fp.ic}</span><span><b>${esc(i.fp.nm)} 자료</b><small>${esc(i.h)}</small></span><span class="mgfo">열기</span></a>`);
  return `<a href="${esc(raw)}" target="_blank" rel="noopener noreferrer">${esc(raw.length>70?raw.slice(0,67)+'…':raw)}</a>${tail}`;});
  return h.replace(/\n/g,'<br>')+(cards.length?`<div class="mgfiles">${cards.join('')}</div>`:'');};
function msgPostHtml(p,P,me,prev,inTh){const who=P.find(x=>x.id===p.by)||(p.by===me.id?me:null),rx=msgRx(p.id),mine=rx.includes(me.id),reps=inTh?[]:msgPosts(p.c).filter(q=>q.p===p.id);
  const cont=prev&&prev.by===p.by&&!p.cd&&!prev.cd&&p.t-prev.t<300000&&msgDay(prev.t)===msgDay(p.t)&&!p.ed&&!prev.ed;
  const ttl=who?[who.ttl,who.dept].filter(Boolean).join(' · '):p.by==='sys'?'업무 시스템':'';
  const cd=p.cd&&p.cd.k==='apv'?apvCardHtml(p.cd):p.cd?`<div class="mgcard k-${p.cd.k||'x'}"><div class="mgct"${p.cd.k==='hr'?' data-noi18n':''}>${esc(p.cd.k==='hr'?obCard(p.cd.ttl||''):p.cd.ttl||'')}</div><ul${p.cd.k==='hr'?' data-noi18n':''}>${(p.cd.ln||[]).map(x=>`<li>${esc(p.cd.k==='hr'?obCard(x):x)}</li>`).join('')}</ul>${p.cd.go?`<button class="btn sm" data-act="go" data-go="${esc(p.cd.go)}">바차트에서 보기</button>`:''}${p.cd.op&&p.cd.op.id?`<button class="btn sm" data-act="op" data-pg="${esc(p.cd.op.pg)}" data-id="${esc(p.cd.op.id)}">${p.cd.op.pg==='ct'?'계약 열기':p.cd.op.pg==='mt'?tL('회의 열기','Open meeting'):p.cd.op.pg==='wl'?tL('일지 열기','Open entry'):p.cd.op.pg==='aud'?tL('점검 열기','Open audit'):p.cd.op.pg==='at'?tL('근태 열기','Open attendance'):p.cd.op.pg==='eln'?tL('강좌 열기','Open course'):p.cd.op.pg==='tsc'?tL('교육 일정 열기','Open sessions'):p.cd.op.pg==='qlf'?tL('자격 열기','Open qualification'):p.cd.op.pg==='ob'?tL('할 일 열기','Open tasks'):p.cd.op.pg==='hm'?tL('인사 카드 열기','Open HR card'):p.cd.op.pg==='hd'?tL('인계 열기','Open handover'):'예약 열기'}</button>`:''}</div>`:'';
  const nmOf=L=>L.map(id=>{const q=P.find(x=>x.id===id)||(id===me.id?me:null);return q?q.nm:'';}).filter(Boolean).join(', ');
  const own=p.by===me.id&&!p.cd&&!p.pend&&p.by!=='sys',pinned=GS.on&&gPinsOf(p.c).includes(p.id),saved=GS.on&&GS.saved.has(p.id),ment=GS.on?gMent(p):msgMentLocal(p,me,P);
  const ech=msgReKeys(p.id).map(k=>{const L=msgRe(p.id,k),h=msgEmoHtml(k);return h&&L.length?`<button class="mgchip${L.includes(me.id)?' on':''}" data-act="emo" data-k="${esc(k)}" title="${esc(nmOf(L))}">${h} ${L.length}</button>`:'';}).join('');
  const prof=p.by&&p.by!=='sys'?` data-act="prof" data-u="${esc(p.by)}"`:'',body=MSG.edit===p.id?`<div class="mgedit"><textarea id="mgEd" rows="2">${esc(p.x||'')}</textarea><div class="mgdf"><span class="msg">Enter 저장 · Esc 취소</span><button class="btn sm" data-act="edx">취소</button><button class="btn sm pri" data-act="edsave">저장</button></div></div>`:p.x&&!p.cd?`<div class="mgtx${!p.q&&gxJumbo(p.x)?' jumbo':''}">${gxQ(p)}${gxTxt(msgBody(p,me,P))}</div>${p.ed?'<div class="mged2">수정됨</div>':''}${p.pend?'<div class="mged2">보내는 중…</div>':''}`:'';
  const flags=(pinned?'<span class="mgflag">📌 고정</span>':'')+(saved?'<span class="mgflag">🔖 저장</span>':'');
  return `<div class="mgp${cont?' cont':''}${p.by===me.id?' own':''}${MSG.hl===p.id?' hl':''}${p.pend?' pend':''}${ment&&p.by!==me.id?' ment':''}${MSG.act===p.id?' act':''}" data-id="${esc(p.id)}">${cont?'<span class="mgav0"></span>':`<span class="mgavb"${prof}>${msgAv(who||{nm:p.nm},p.by)}</span>`}<div class="mgpb">${flags?`<div class="mgflags">${flags}</div>`:''}${cont?'':`<div class="mgph"><b${prof}>${esc(who?who.nm:p.nm||'')}</b>${gStHtml(p.by)}${ttl?`<span class="mgttl">${esc(ttl)}</span>`:''}<time>${msgTm(p.t)}</time></div>`}${body}${cd}
    <div class="mgpf">${rx.length?`<button class="mgchip ok${mine?' on':''}" data-act="ok" title="${esc(nmOf(rx))}">✓ ${tL('확인','Seen')} ${rx.length}</button>`:''}${ech}${ech&&!p.pend?`<button class="mgchip add" data-act="pick" aria-label="${tL('반응 추가','Add reaction')}">${gxI('addre',17)}</button>`:''}${reps.length?gxRep(reps):''}</div>${p.pend||p.by==='sys'&&!p.cd?'':`<span class="mgacts">${gxQuick().map(k=>`<button class="q" data-act="emo" data-k="${esc(k)}">${msgEmoHtml(k)}</button>`).join('')}<button class="q" data-act="pick" title="${tL('이모지 더 보기','More emoji')}" aria-label="${tL('이모지 더 보기','More emoji')}">${gxI('addre')}</button><i></i>${rx.length?'':`<button data-act="ok" title="${tL('확인으로 표시','Mark as seen')}">${tL('확인','Seen')}</button>`}<button data-act="qt">${tL('인용','Quote')}</button>${inTh||(/^d[0-9a-f]|^dm:/.test(p.c)&&!reps.length)?'':`<button data-act="th">${tL('답글','Reply')}</button>`}${own?`<button data-act="edit">${tL('수정','Edit')}</button>`:''}<button class="q" data-act="more" title="${tL('더 보기','More')}" aria-label="${tL('더 보기','More')}">${gxI('more')}</button></span>`}</div></div>`;}
/* @이름 강조(나를 부르면 진하게) */
function msgAt(h,P,me,ment,tq){if(h.indexOf('@')<0)return h;const G=msgGroups(P),gn={},my=msgMyGroups(me),MT=ment==null?null:String(ment).split(','),pn=new Set(P.map(p=>p.nm).filter(Boolean));G.forEach(g=>(gn[g.nm]=gn[g.nm]||[]).push(g.tok));
  const names=[...pn].concat(Object.keys(gn).filter(n=>!pn.has(n))).map(n=>[n,esc(n)]).sort((a,b)=>b[1].length-a[1].length);let out='',k=0,i=-1;   /* 3.42.3(S38-02): 띄어쓰기 있는 이름도 전체를 한 언급으로 — gAtList와 같은 시작 · 끝 경계 */
  while((i=h.indexOf('@',i+1))>=0){if(i>0&&!/[\s>(]/.test(h[i-1]))continue;if(h.lastIndexOf('<',i)>h.lastIndexOf('>',i)||h.lastIndexOf('<a ',i)>h.lastIndexOf('</a>',i))continue;   /* 태그 속성 · 링크 안의 @는 건드리지 않음 */const rest=h.slice(i+1);let html='',len=0;
    if(/^채널(?=$|[\s<.,!?)])/.test(rest)){html='<span class="mgat all">@채널</span>';len=3;}
    else{const hit=names.find(([n,e])=>rest.startsWith(e)&&GAT_SUF.test(rest.slice(e.length)));if(hit){const [n,e]=hit,g=!!gn[n]&&!pn.has(n),t=tq?tq.map[n+'#'+((tq.cnt[n]=(tq.cnt[n]||0)+1)-1)]:'',mine=t?(t===me.id||my.includes(t)):MT?(n===me.nm&&MT.includes(me.id))||(g&&gn[n].some(t=>my.includes(t)&&MT.includes(t))):(n===me.nm||g&&gn[n].some(t=>my.includes(t)));html=`<span class="mgat${g?' grp':''}${mine?' me':''}">@${e}</span>`;len=1+e.length;}}
    if(html){out+=h.slice(k,i)+html;k=i+len;i=k-1;}}
  return out+h.slice(k);}
/* 반응 선택 · ⋯ 메뉴(작은 떠 있는 창) */
function msgPop(anchor,html,wire){let pop=$('mgPop');if(!pop){pop=document.createElement('div');pop.id='mgPop';pop.className='mgpop';document.body.appendChild(pop);document.addEventListener('pointerdown',e=>{const q=$('mgPop');if(q&&!q.hidden&&!q.contains(e.target)&&!e.target.closest('[data-act="pick"],[data-act="more"]'))q.hidden=true;},true);document.addEventListener('keydown',e=>{if(e.key==='Escape'){const q=$('mgPop');if(q)q.hidden=true;}});}
  pop.innerHTML=html;pop.hidden=false;const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;pop.style.left=Math.max(6,Math.min(innerWidth-w-6,r.right-w))+'px';pop.style.top=(r.top-h-6>6?r.top-h-6:Math.min(innerHeight-h-6,r.bottom+6))+'px';wire(pop);}
function msgMorePop(anchor,pid){const p=GS.on?GS.msgs[pid]:msgD().ps[pid],me=msgMe();if(!p)return;const own=p.by===me.id&&!p.cd&&p.by!=='sys',pin=GS.on&&gPinsOf(p.c).includes(pid),sv=GS.on&&GS.saved.has(pid);
  msgPop(anchor,`<div class="mgmenu">${own?'<button data-m="edit">✏️ 수정</button><button data-m="del">🗑️ 삭제</button>':''}${GS.on?`<button data-m="pin">📌 ${pin?'고정 해제':'채널 위에 고정'}</button><button data-m="save">🔖 ${sv?'저장 취소':'나중에 보기 저장'}</button>`:''}<button data-m="copy">📋 글 복사</button></div>`,pop=>{
    pop.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>{pop.hidden=true;const m=b.dataset.m;
      if(m==='edit'){MSG.edit=pid;msgRender();}else if(m==='del')ask('이 메시지를 삭제하시겠습니까? 삭제하면 되돌릴 수 없습니다.').then(ok=>{if(ok)msgDelDo(pid);});
      else if(m==='pin')gPin(pid);else if(m==='save')gSave(pid);else if(m==='copy'){try{navigator.clipboard.writeText(p.x||(p.cd?[p.cd.ttl].concat(p.cd.ln||[]).join('\n'):''));noticeMsg('복사했습니다.');}catch(e){}}}));});}
/* @ 누르면 사람 선택(채널 멤버 먼저 · @채널) */
function msgAtWire(inp){let box=null,list=[],sel=0;const close=()=>{if(box)box.hidden=true;list=[];};
  const cur=()=>{const v=inp.value.slice(0,inp.selectionStart),m=/(^|[\s(])@([^\s@]{0,20})$/.exec(v);return m?{q:m[2],at:v.length-m[2].length-1}:null;};
  const show=()=>{const c=cur();if(!c){close();return;}const P=msgPeople(),me=msgMe(P),ch=msgCh(MSG.c),mem=ch?ch.mem:[],q=c.q.toLowerCase();
    list=P.filter(p=>p.id!==me.id&&(!q||p.nm.toLowerCase().indexOf(q)>=0||(p.dept||'').toLowerCase().indexOf(q)>=0)).sort((a,b)=>(mem.includes(b.id)-mem.includes(a.id))||a.nm.localeCompare(b.nm,'ko')).slice(0,8);
    list=list.slice(0,6);if(ch&&ch.k!=='dm'){list=list.concat(msgGroups(P).filter(g=>!q||g.nm.toLowerCase().indexOf(q)>=0).sort((a,b)=>(q&&b.nm.toLowerCase().indexOf(q)===0)-(q&&a.nm.toLowerCase().indexOf(q)===0)||'hdp'.indexOf(a.k)-'hdp'.indexOf(b.k)||a.nm.localeCompare(b.nm,'ko')).slice(0,q?5:3).map(g=>({id:'g:'+g.tok,nm:g.nm,dept:GKN[g.k]+(g.k==='p'&&g.dept?' · '+g.dept:'')+' · '+tL(g.n+'명 전원에게 알림','notify all '+g.n+' members'),grp:1})));}if(ch&&!ch.auto&&ch.k!=='dm'||ch&&ch.auto&&ch.k!=='all'){if('채널'.indexOf(q)===0)list.unshift({id:'*',nm:'채널',dept:'이 채널 전원에게 알림'});}
    if(!list.length){close();return;}sel=Math.min(sel,list.length-1);
    if(!box){box=document.createElement('div');box.className='mgatl';inp.parentElement.appendChild(box);box.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();pick(+b.dataset.i);}});}
    box.innerHTML=list.map((p,i)=>`<button type="button" data-i="${i}" class="${i===sel?'on':''}">${p.id==='*'?'<span class="mgav" style="background:#56692a">@</span>':p.grp?'<span class="mgav gav">👥</span>':msgAv(p,p.id)}<b>${esc(p.nm)}</b><small>${esc(p.id==='*'||p.grp?p.dept:[p.ttl,p.part,p.dept].filter(Boolean).join(' · '))}${p.id!=='*'&&!p.grp&&!mem.includes(p.id)&&ch&&!ch.auto?' · 채널 밖':''}</small></button>`).join('');box.hidden=false;};
  const pick=i=>{const c=cur(),p=list[i];if(!c||!p)return;gTrack(inp);const v=inp.value,a=v.slice(0,c.at),b=v.slice(inp.selectionStart),ins='@'+p.nm+' ';inp.value=a+ins+b;gTrack(inp);if(p.id!=='*')(inp._pick=Array.isArray(inp._pick)?inp._pick:[]).push({at:c.at,nm:p.nm,id:p.grp?p.id.slice(2):p.id});   /* S38-01: 선택한 것을 이 @ 자리에 묶음 */const pos=(a+ins).length;inp.setSelectionRange(pos,pos);close();inp.dispatchEvent(new Event('input'));inp.focus();};
  gTrackWire(inp);inp.addEventListener('input',()=>{gTrack(inp);sel=0;show();});inp.addEventListener('click',show);inp.addEventListener('blur',()=>setTimeout(close,150));
  inp.addEventListener('keydown',e=>{if(!box||box.hidden||!list.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:list.length-1))%list.length;show();}else if((e.key==='Enter'||e.key==='Tab')&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();pick(sel);}else if(e.key==='Escape'){e.preventDefault();close();}},true);}
function msgFeedHtml(list,P,me,inTh,day0){let h='',prev=null,day=day0||'';for(const p of list){const d=msgDay(p.t);if(d!==day){h+=`<div class="mgday"><span>${d}</span></div>`;day=d;prev=null;}h+=msgPostHtml(p,P,me,prev,inTh);prev=p;}return h;}
function msgRender(){const box=$('mgBox');if(!box)return;if(gGate())return;if(GS.on&&!GS.chans.length){$('mgSide').innerHTML='';$('mgHead').innerHTML='<div class="mgtt"><b>Garrula</b><span>불러오는 중…</span></div>';$('mgFeed').innerHTML='<p class="mgempty">불러오는 중…</p>';return;}   /* 첫 동기화 전 */const M=msgD(),P=msgPeople(),me=msgMe(P),C=msgChans();GS.lme=GS.on?'':me.id;
  if(!C.find(c=>c.id===MSG.c))MSG.c=(C.find(c=>c.id==='ops')||C[0]).id;const c=C.find(x=>x.id===MSG.c);
  box.dataset.v=MSG.mob;$('mgDemo').hidden=!(GS.on?GS.demo:M.demo);$('mgDemo').classList.toggle('srv',GS.on);
  {const S=$('mgSide'),y=S.scrollTop;S.innerHTML=msgSideHtml(C,me);S.scrollTop=y;}$('mgMe').innerHTML=msgMeHtml(me);$('mgBack').hidden=!(GS.local&&GS.cfg&&GS.cfg.on);
  const q=MSG.q.trim();let head,feed;{const mb=$('mgQuick');mb.hidden=false;mb.querySelectorAll('.gsrv').forEach(b=>b.hidden=!GS.on);if(!mb.dataset.w){mb.dataset.w=1;[['vment','at'],['vsaved','save'],['look','look']].forEach(([a,k])=>mb.querySelector(`[data-act="${a}"]`).insertAdjacentHTML('afterbegin',gxI(k,18)));}{const n=GS.on?C.reduce((a,c)=>a+(c.in&&msgUnread(c,me)?Math.min(c.mn||0,msgUnread(c,me)):0),0):0,v=mb.querySelector('[data-act="vment"]');let e=v.querySelector('em');if(!e){e=document.createElement('em');e.className='mgur';v.appendChild(e);}e.textContent=n>99?'99+':n||'';e.hidden=!n;}mb.querySelector('[data-act="status"]').innerHTML=(gStOf(me.id)?gStHtml(me.id):gxI('st',18))+'<span>'+tL('상태','Status')+'</span>';mb.querySelectorAll('[data-act]').forEach(b=>b.classList.toggle('on',b.dataset.act==='v'+MSG.view));}
  if(MSG.view==='apv'&&GS.on&&!q){head=apvHeadHtml();feed=apvFeedHtml();}
  else if(MSG.view&&GS.on&&!q){const V=GS.view||{},L=V.msgs,tt=MSG.view==='ment'?tL('멘션','Mentions'):MSG.view==='saved'?'🔖 나중에 보기':'📌 '+esc(msgPre(c)+msgCname(c,me))+' 고정 메시지';
    head=`<button class="mgback" data-act="back" aria-label="뒤로">←</button><div class="mgtt"><b>${tt}</b><span>${L?L.length+'건 · 누르면 해당 글로 이동':'불러오는 중…'}</span></div><button class="mgx" data-act="vx" aria-label="닫기">✕</button>`;
    feed=!L?'<p class="mgempty">불러오는 중…</p>':L.length?L.map(p=>{const x=C.find(y=>y.id===p.c)||{nm:'',k:'pub',mem:[]};return `<div class="mgsr" data-act="jump" data-c="${esc(p.c)}" data-pid="${esc(p.id)}"><div class="mgsrh">${esc((x.k==='dm'?'DM · ':'')+msgCname(x,me))} · ${msgDay(p.t)} ${msgTm(p.t)}</div>${msgPostHtml(p,P,me,null,1)}</div>`;}).join(''):`<p class="mgempty">${MSG.view==='ment'?'아직 나를 멘션한 글이 없습니다. 글에서 @이름으로 멘션하면 여기에 표시됩니다.':MSG.view==='saved'?'저장한 글이 없습니다. 글의 ⋯ → 「나중에 보기 저장」.':'고정한 글이 없습니다. 글의 ⋯ → 「채널 위에 고정」.'}</p>`;}
  else if(q){const fd=gxFind(q),R=(GS.on?Object.values(GS.msgs):Object.values(M.ps)).filter(p=>!p.del&&C.some(x=>x.id===p.c&&(x.in||x.k==='pub'))&&((p.x||'')+' '+(p.cd?(p.cd.ttl||'')+' '+(p.cd.ln||[]).join(' '):'')).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.t-a.t).slice(0,60);
    head=`<button class="mgback" data-act="back" aria-label="채널 목록">←</button><div class="mgtt"><b>검색 「${esc(q)}」</b><span>${R.length}건</span></div>`;
    feed=fd+(R.length&&fd?`<div class="gfd"><h5>${tL('글','Messages')}</h5></div>`:'')+(R.length?R.map(p=>{const x=C.find(y=>y.id===p.c);return `<div class="mgsr" data-act="jump" data-c="${esc(p.c)}" data-pid="${esc(p.id)}"><div class="mgsrh">${esc((x.k==='dm'?'DM · ':'')+msgCname(x,me))} · ${msgDay(p.t)} ${msgTm(p.t)}</div>${msgPostHtml(p,P,me,null,1)}</div>`;}).join(''):fd?'':'<p class="mgempty">찾는 글이 없습니다.</p>');}
  else{const self=msgIsSelf(c,me),all=msgPosts(c.id).filter(p=>!p.p),sf=self?MSG.sf||'':'',top=sf==='todo'?all.filter(p=>/^\s*\[[ xX]\]/m.test(p.x||'')):sf==='link'?all.filter(p=>/https:\/\//.test(p.x||'')):all;
    const info=self?'본인 전용 공간 — 메모 · 할 일 · 링크 · 자료 주소를 보관합니다':c.auto?(c.k==='apv'?'결재 요청 · 결과가 여기로 옵니다 — 본인만 열람':c.k==='all'?'회사 전체 · 관리자만 글쓰기':c.k==='ops'?'AOG · 결항 · 시각 변경 카드가 자동으로 올라옵니다':c.k==='hq'?'조직도의 본부로 자동 구성':c.k==='dept'?'조직도의 부서로 자동 구성':c.k==='part'?'조직도의 파트로 자동 구성':'조직도의 담당 공항으로 자동 구성'):(c.topic||(c.k==='dm'?(c.mem.length===2?'DM · '+(o=>[o.ttl,o.dept].filter(Boolean).join(' · ')||gPresTxt(o.id).replace(/^\S+ |\(.*\)/g,''))(P.find(x=>x.id===c.mem.find(y=>y!==me.id))||{}):tL('여러 명 DM','Group DM')):c.k==='priv'?'초대한 직원만':'공개 채널'));
    const pn=GS.on?gPinsOf(c.id).length:0;
    head=gxHead(c,me,info,pn,self);
    feed=top.length?msgFeedHtml(top,P,me,0):`<p class="mgempty">${self?(sf?'해당하는 글이 없습니다.':'메모 · 할 일 · 링크를 보관하세요. 줄 앞에 「[ ]」를 입력하면 체크 칸이 됩니다.'):c.k==='dm'?'첫 메시지를 보내 보세요.':'아직 글이 없습니다. 첫 글을 남겨 보세요.'}</p>`;
    if(self){const left=all.reduce((n,p)=>n+(String(p.x||'').match(/^\s*\[ \]/gm)||[]).length,0),bt=(v,t)=>`<button data-act="sf" data-v="${v}" aria-pressed="${sf===v}">${t}</button>`;feed=`<div class="gsfb">${bt('','전체')}${bt('todo','☐ 할 일'+(left?` <b>${left}</b>`:''))}${bt('link','🔗 링크')}${GS.on?'<button data-act="vsaved">🔖 저장한 글</button><button data-act="vment">＠ 나를 멘션한 글</button>':''}<button data-act="addtodo">＋ 할 일 칸</button></div>`+feed;}
    if(GS.on&&!GS.loaded[c.id]){gHist(c.id);if(!top.length)feed='<p class="mgempty">불러오는 중…</p>';}
    if(!(MSG.mob==='list'&&matchMedia('(max-width:760px)').matches))if(GS.on){if(GS.loaded[c.id]===2&&document.visibilityState==='visible')gRead(c.id);}else{const L=msgPosts(c.id);msgRd()[c.id]=Math.max(msgRd()[c.id]||0,L.length?L[L.length-1].t:0);}}
  const F=$('mgFeed'),apvw=MSG.view==='apv'&&GS.on&&!q,fk=apvw?'apv:'+AP.box:q||MSG.view?'?':c.id,chg=F.dataset.c!==fk,stick=F.scrollHeight-F.scrollTop-F.clientHeight<80||chg,keep=F.scrollTop;$('mgHead').innerHTML=head;F.innerHTML=feed;F.dataset.c=fk;F.classList.toggle('dm',!q&&!(MSG.view&&GS.on)&&c.k==='dm'&&!msgIsSelf(c,me));gxQtRender();{const sd=$('mgSide').querySelector('.gdms');if(sd&&GS.dmX)sd.scrollLeft=GS.dmX;if(sd)sd.addEventListener('scroll',()=>{GS.dmX=sd.scrollLeft;},{passive:true});}
  const ro=!q&&c.ro,comp=$('mgComp');comp.hidden=!!q||!!(MSG.view&&GS.on)||c.k==='apv';   /* 3차: 결재함 · 결재 알림에는 글쓰기 칸 없음 */$('mgIn').disabled=!!ro;$('mgSend').disabled=!!ro;$('mgIn').placeholder=(x=>(typeof i18nT==='function'&&SDL.lang==='en'&&i18nT(x))||x)(ro?(c.k==='apv'?'결재 알림은 읽기 전용입니다 — 카드의 단추로 처리합니다':'전사 공지는 관리자만 글을 등록할 수 있습니다'):c&&msgIsSelf(c,me)?'나에게 메모 · 할 일은 줄 앞에 [ ]':c.k==='dm'?tL('메시지 보내기','Write a message'):innerWidth<=760?tL('메시지 보내기','Write a message'):tL(`${msgCname(c,me)}에 메시지 보내기`,`Message ${msgCname(c,me)}`));
  if(MSG.hl){const el=F.querySelector('.mgp.hl');if(el)el.scrollIntoView({block:'center'});}else F.scrollTop=apvw?(chg?0:keep):stick?F.scrollHeight:keep;   /* 3차: 결재함은 위에서부터 */const ed=$('mgEd');if(ed&&!ed._pk){ed._pk=1;ed._prev=ed.value;ed._pick=GS.on?gPicksFromMsg(GS.msgs[MSG.edit]):[];gTrackWire(ed);ed.addEventListener('input',()=>gTrack(ed));}if(ed&&document.activeElement!==ed){ed.focus();ed.setSelectionRange(ed.value.length,ed.value.length);}
  msgThRender(P,me);msgBadge();}
function msgThRender(P,me){const T=$('mgTh'),M=msgD(),p=MSG.th&&(GS.on?GS.msgs[MSG.th]:M.ps[MSG.th]);T.hidden=!p;$('mgBox').classList.toggle('th',!!p);if(!p)return;
  const reps=msgPosts(p.c).filter(q=>q.p===p.id);
  $('mgThFeed').innerHTML=msgPostHtml(p,P,me,null,1)+`<div class="mgday"><span>답글 ${reps.length}개</span></div>`+msgFeedHtml(reps,P,me,1,msgDay(p.t));
  $('mgThFeed').scrollTop=$('mgThFeed').scrollHeight;}
function msgOpen(){if(!$('pgMsg'))return;const M=msgD();if(!gSrv()&&!M.demo&&!Object.keys(M.ps).length&&!Object.keys(M.ppl).length&&!msgReal())msgSeed();msgRender();}
const msgReal=()=>!!(DB.adm&&DB.adm.on&&Object.values(DB.adm.users||{}).filter(x=>!x.del).length>1);   // 계정이 둘 이상 = 실제로 쓰는 중 → 시연 자료를 자동으로 넣지 않음
/* ── 대화상자 ── */
function msgDlg(t,html,wire){$('mgDlg').classList.remove('gdock');$('mgDt').textContent=i18nMsgL(t);$('mgDc').innerHTML=html;$('mgDlg').hidden=false;if(wire)wire($('mgDc'));}
function msgDlgX(){$('mgDlg').hidden=true;}
/* 사람 선택(3.51.1 다시 디자인 — 사장님 12/14 「이쁘지 않다」): 검색 · 선택한 사람 칩 · 부서 묶음(인원 · 모두 선택) · 이름+직책 줄 · 오른쪽 둥근 고름 표시.
   어느 창에 들어가도 모양이 같도록 입력 상자 공통 규칙(.rqfld input 등)의 영향을 받지 않게 .mgpw 안에서 따로 정함. 쓰는 곳: 메시지 채널 · 1:1 · 초대, 권한 개인 추가, 계약 · 설문 · 게시판 대상 */
function msgPick(P,me,sel,multi){const D={};P.filter(p=>p.id!==me.id).forEach(p=>(D[p.dept||'소속 없음']=D[p.dept||'소속 없음']||[]).push(p));
  return `<div class="mgpw${multi?' multi':''}"><div class="mgpsrch">${gwIc('search')}<input class="mgpq" type="search" placeholder="이름 · 부서 · 직책 검색" aria-label="직원 검색"></div>
    ${multi?`<div class="mgpsel"><span class="mgpn">선택한 사람 <b>0</b>명</span><div class="mgpchips"></div><button type="button" class="mgpclr" hidden>모두 해제</button></div>`:''}
    <div class="mgpick">${Object.keys(D).sort((a,b)=>a.localeCompare(b,'ko')).map(d=>`<div class="mgpd"><span>${esc(d)}</span><small>${D[d].length}명</small>${multi?`<button type="button" class="mgpall">모두 선택</button>`:''}</div>`+D[d].map(p=>`<label class="mgpp" data-s="${esc((p.nm+' '+p.dept+' '+p.ttl).toLowerCase())}" data-nm="${esc(p.nm)}"><input type="${multi?'checkbox':'radio'}" name="mgpk" value="${esc(p.id)}"${sel.includes(p.id)?' checked':''}>${msgAv(p,p.id)}<span class="mgpt"><b>${esc(p.nm)}</b><small>${esc([p.ttl,p.stn].filter(Boolean).join(' · '))}</small></span></label>`).join('')).join('')}<p class="mgpnone" hidden>검색 결과가 없습니다.</p></div></div>`;}
function msgPickWire(el){const w=el.querySelector('.mgpw')||el,q=w.querySelector('.mgpq'),rows=()=>[...w.querySelectorAll('.mgpp')];
  const grp=d=>{const r=[];let n=d.nextElementSibling;while(n&&n.classList.contains('mgpp')){r.push(n);n=n.nextElementSibling;}return r;};
  const sync=()=>{rows().forEach(x=>x.classList.toggle('on',x.querySelector('input').checked));
    w.querySelectorAll('.mgpd').forEach(d=>{const r=grp(d).filter(x=>!x.hidden),b=d.querySelector('.mgpall');if(b)b.textContent=r.length&&r.every(x=>x.classList.contains('on'))?'모두 해제':'모두 선택';});
    const S=w.querySelector('.mgpsel');if(!S)return;const on=rows().filter(x=>x.classList.contains('on'));S.querySelector('.mgpn b').textContent=on.length;S.querySelector('.mgpclr').hidden=!on.length;
    S.querySelector('.mgpchips').innerHTML=on.slice(0,30).map(x=>`<button type="button" class="mgpc" data-id="${esc(x.querySelector('input').value)}" aria-label="${esc(x.dataset.nm)} 제외">${esc(x.dataset.nm)}<i aria-hidden="true">×</i></button>`).join('')+(on.length>30?`<small>외 ${on.length-30}명</small>`:'');};
  if(q)q.addEventListener('input',()=>{const v=q.value.trim().toLowerCase();rows().forEach(x=>x.hidden=!!v&&!x.dataset.s.includes(v));let any=false;w.querySelectorAll('.mgpd').forEach(d=>{const s=grp(d).some(x=>!x.hidden);d.hidden=!s;if(s)any=true;});const n=w.querySelector('.mgpnone');if(n)n.hidden=any;sync();});
  w.addEventListener('change',e=>{if(e.target.name==='mgpk')sync();});
  w.addEventListener('click',e=>{const a=e.target.closest('.mgpall');if(a){const r=grp(a.closest('.mgpd')).filter(x=>!x.hidden),on=!r.every(x=>x.classList.contains('on'));r.forEach(x=>{x.querySelector('input').checked=on;});sync();return;}
    const c=e.target.closest('.mgpc');if(c){const i=w.querySelector(`input[name=mgpk][value="${CSS.escape(c.dataset.id)}"]`);if(i)i.checked=false;sync();return;}
    if(e.target.closest('.mgpclr')){rows().forEach(x=>{x.querySelector('input').checked=false;});sync();}});
  sync();}
function msgNewDlg(){const P=msgPeople(),me=msgMe(P);
  msgDlg('채널 만들기',`<label class="fld"><span>채널 이름</span><input id="mgNm" maxlength="40" placeholder="예: 동계-성수기-대응"></label><label class="fld"><span>설명(선택)</span><input id="mgTp" maxlength="80"></label>
    <div class="seg" id="mgKd"><button data-v="pub" aria-pressed="true">공개 — 누구나 참여</button><button data-v="priv" aria-pressed="false">초대한 직원만</button></div><h4>참여 직원</h4>${msgPick(P,me,[],1)}<div class="mgdf"><span class="msg" id="mgDm"></span><button class="btn pri" id="mgMk">만들기</button></div>`,el=>{msgPickWire(el);
    el.querySelectorAll('#mgKd button').forEach(b=>b.addEventListener('click',()=>el.querySelectorAll('#mgKd button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))));
    el.querySelector('#mgMk').addEventListener('click',async()=>{const nm=el.querySelector('#mgNm').value.trim().replace(/^#/,'');if(!nm){el.querySelector('#mgDm').textContent='채널 이름을 입력해 주세요.';return;}
      if(GS.on){const err=await gNewCh(nm,el.querySelector('#mgKd [aria-pressed="true"]').dataset.v,el.querySelector('#mgTp').value.trim(),[...el.querySelectorAll('input[name=mgpk]:checked')].map(x=>x.value));if(err){el.querySelector('#mgDm').textContent=err;return;}msgDlgX();return;}
      if(msgChans().some(c=>(c.k==='pub'||c.k==='priv')&&c.nm===nm)){el.querySelector('#mgDm').textContent='같은 이름의 채널이 있습니다.';return;}
      const k=el.querySelector('#mgKd [aria-pressed="true"]').dataset.v,mem=[me.id].concat([...el.querySelectorAll('input[name=mgpk]:checked')].map(x=>x.value)),id=msgId('c'),t=msgNow();
      msgD().ch[id]={id,nm,k,mem,topic:el.querySelector('#mgTp').value.trim(),by:me.id,u:t,w:msgW()};msgSys(id,`${me.nm}님이 ${k==='priv'?'비공개 ':''}채널을 만들었습니다${mem.length>1?` — ${mem.length}명`:''}.`);
      MSG.c=id;MSG.th='';MSG.mob='chat';msgDlgX();dirty();msgRender();});});}
function msgOpenDm(o){gxOrgX();if(GS.on){msgDlgX();return gOpenDm([o]);}const me=msgMe(),ids=[me.id,o].sort(),id='dm:'+ids.join(':'),M=msgD();
  if(!M.ch[id]||M.ch[id].del){const t=msgNow();M.ch[id]={id,nm:'',k:'dm',mem:ids,by:me.id,u:t,w:msgW()};dirty();}MSG.c=id;MSG.th='';MSG.mob='chat';msgDlgX();msgRender();}
function msgDmDlg(){const P=msgPeople(),me=msgMe(P);msgDlg(tL('새 DM','New DM'),msgPick(P,me,[],0),el=>{msgPickWire(el);el.querySelectorAll('input[name=mgpk]').forEach(r=>r.addEventListener('change',()=>msgOpenDm(r.value)));});}
function msgProfDlg(uid){const P=msgPeople(),me=msgMe(P),p=P.find(x=>x.id===uid)||(uid===me.id?me:null);if(!p)return;const mine=p.id===me.id;
  const st=gStOf(p.id);msgDlg('프로필',`<div class="mgprof">${msgAv(p,p.id)}<div><b>${esc(p.nm)}</b>${st?`<span class="gstb">${st.ic} ${esc(st.nm)}${st.txt?' — '+esc(st.txt):''}</span>`:''}<span>${esc([p.ttl,p.hq,p.dept,p.part,p.stn].filter(Boolean).join(' · '))}${p.head?' · 부서장':''}</span><span class="msg">${gPresTxt(p.id)}</span>${p.email||p.tel||p.mob?`<span class="msg">${esc([p.email,p.tel,p.mob].filter(Boolean).join(' · '))}</span>`:''}</div></div>${mine?`<div class="mgdf">${GS.on?`<button class="btn" id="mgPph">${tL('사진 변경','Change photo')}</button>`:''}<button class="btn" id="mgPst">상태 변경</button><button class="btn" id="mgPlk">꾸미기</button><button class="btn pri" id="mgPself">내 메모</button></div>`:`<div class="mgdf"><button class="btn pri" id="mgPdm">메시지 보내기</button></div>`}`,el=>{const b=el.querySelector('#mgPdm');if(b)b.addEventListener('click',()=>msgOpenDm(p.id));const on=(id,f)=>{const x=el.querySelector(id);if(x)x.addEventListener('click',f);};on('#mgPph',gxPhotoDlg);on('#mgPst',gStatusDlg);on('#mgPlk',gLookDlg);on('#mgPself',msgSelf);});}
function msgBrowseDlg(){const P=msgPeople(),me=msgMe(P),C=msgChans().filter(c=>c.k==='pub');
  msgDlg('공개 채널 둘러보기',C.length?C.map(c=>`<div class="mgbr"><div><b># ${esc(c.nm)}</b><small>${esc(c.topic||'')} · ${c.mem.length}명</small></div>${c.in?'<span class="msg">참여 중</span>':`<button class="btn sm" data-j="${esc(c.id)}">참여</button>`}<button class="btn sm" data-o="${esc(c.id)}">보기</button></div>`).join(''):'<p class="msg">공개 채널이 없습니다.</p>',el=>{
    el.querySelectorAll('[data-j]').forEach(b=>b.addEventListener('click',()=>{msgJoin(b.dataset.j,me);dirty();MSG.c=b.dataset.j;MSG.mob='chat';msgDlgX();msgRender();}));
    el.querySelectorAll('[data-o]').forEach(b=>b.addEventListener('click',()=>{MSG.c=b.dataset.o;MSG.mob='chat';msgDlgX();msgRender();}));});}
function msgMemDlg(){const P=msgPeople(),me=msgMe(P),c=msgCh(MSG.c);if(!c)return;const cus=!c.auto&&c.k!=='dm',M=msgD();
  if(GS.on)setTimeout(()=>{const dc=$('mgDc');if(!dc||dc.querySelector('#gMu'))return;const d=document.createElement('label');d.className='chk';d.innerHTML=`<input type="checkbox" id="gMu"${gMuted(c.id)?' checked':''}> 이 채널 알림 끄기(나를 멘션한 글만 알림 · 안 읽은 메시지 합계에서 제외)`;dc.insertBefore(d,dc.firstChild.nextSibling);d.querySelector('input').addEventListener('change',e=>{gMute(c.id,e.target.checked);});},0);
  const row=id=>{const p=P.find(x=>x.id===id)||(id===me.id?me:null);return p?`<div class="mgpp">${msgAv(p,p.id)}<span><b>${esc(p.nm)}</b> <small>${esc([p.ttl,p.dept,p.stn].filter(Boolean).join(' · '))}</small></span></div>`:'';};
  msgDlg(`${msgPre(c)}${msgCname(c,me)} — ${c.mem.length}명`,`<p class="msg">${c.auto?'조직도의 부서 · 담당 공항으로 자동 구성됩니다. 조직도를 업로드하면 인원이 자동으로 옮겨집니다.':c.k==='dm'?'DM':c.k==='priv'?'초대한 직원만 볼 수 있습니다.':'누구나 참여할 수 있는 공개 채널입니다.'}</p><div class="mgpick">${c.mem.map(row).join('')}</div>
    ${cus&&c.in?`<div class="mgdf"><button class="btn" id="mgLeave">채널 나가기</button><button class="btn pri" id="mgInv">초대</button></div>`:cus&&c.k==='pub'?`<div class="mgdf"><button class="btn pri" id="mgJn">참여</button></div>`:''}`,el=>{
    const L=el.querySelector('#mgLeave');if(L)L.addEventListener('click',()=>{if(GS.on){msgDlgX();MSG.c='ops';MSG.mob='list';gChAct(c.id,'leave');return;}const x=M.ch[c.id];x.mem=x.mem.filter(i=>i!==me.id);x.u=msgNow();x.w=msgW();msgSys(c.id,`${me.nm}님이 채널을 나갔습니다.`);MSG.c='ops';MSG.mob='list';msgDlgX();dirty();msgRender();});
    const J=el.querySelector('#mgJn');if(J)J.addEventListener('click',()=>{msgJoin(c.id,me);dirty();msgDlgX();msgRender();});
    const I=el.querySelector('#mgInv');if(I)I.addEventListener('click',()=>{msgDlg('초대',msgPick(P.filter(p=>!c.mem.includes(p.id)),me,[],1)+'<div class="mgdf"><button class="btn pri" id="mgInvGo">초대하기</button></div>',e2=>{msgPickWire(e2);e2.querySelector('#mgInvGo').addEventListener('click',()=>{const ids=[...e2.querySelectorAll('input[name=mgpk]:checked')].map(x=>x.value);if(!ids.length)return;if(GS.on){msgDlgX();gChAct(c.id,'invite',{uids:ids});return;}const x=M.ch[c.id];x.mem=[...new Set(x.mem.concat(ids))];x.u=msgNow();x.w=msgW();
      msgSys(c.id,`${me.nm}님이 ${ids.map(i=>(P.find(p=>p.id===i)||{}).nm).join(', ')}님을 초대했습니다.`);msgDlgX();dirty();msgRender();});});});});}
/* ── 조직도: CSV(사번 · 이름 · 부서 · 공항 · 직책) 업로드 → 바뀔 내용 미리 보기 → 적용(부서 · 공항 채널 인원 자동 이동) ── */
function msgCsv(t){const rows=[];let r=[],f='',q=false;t=String(t).replace(/^﻿/,'');for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}else if(ch==='"')q=true;else if(ch===','){r.push(f);f='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';if(r.some(x=>x.trim()))rows.push(r);r=[];}else f+=ch;}r.push(f);if(r.some(x=>x.trim()))rows.push(r);return rows;}
function msgOrgRows(){const M=msgD();return Object.keys(M.ppl).filter(id=>!M.ppl[id].del).map(id=>{const p=M.ppl[id];return [id,p.nm,p.dept||'',p.stn||'',p.ttl||''];});}
function msgOrgCsvText(rows){return '﻿사번,이름,부서,공항,직책\n'+rows.map(r=>r.map(x=>/[",\n]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x).join(',')).join('\n')+'\n';}
function msgOrgDiff(rows){const M=msgD(),H=rows[0].map(x=>x.trim()),ix=k=>H.findIndex(h=>k.test(h)),has=ix(/이름/)>=0,c={id:ix(/사번|^id$/i),nm:has?ix(/이름/):1,dept:has?ix(/부서/):2,stn:has?ix(/공항|지점/):3,ttl:has?ix(/직책|직위/):4};
  const body=has?rows.slice(1):rows,seen=new Set(),D={move:[],add:[],out:[],same:0,err:[]};
  body.forEach((r,i)=>{const g=k=>c[k]>=0?String(r[c[k]]||'').trim():'';const nm=g('nm');if(!nm){D.err.push(i+(has?2:1));return;}const sid=g('id');
    let id=sid&&M.ppl[sid]&&!M.ppl[sid].del?sid:Object.keys(M.ppl).find(k=>!M.ppl[k].del&&M.ppl[k].nm===nm&&!seen.has(k));const n={nm,dept:g('dept')||'미지정',stn:msgStn(g('stn')).join(','),ttl:g('ttl')};
    if(id){seen.add(id);const o=M.ppl[id];if(o.dept!==n.dept||(o.stn||'')!==n.stn||(o.ttl||'')!==n.ttl)D.move.push({id,o,n});else D.same++;}else D.add.push({id:sid||msgId('p'),n});});
  for(const id in M.ppl)if(!M.ppl[id].del&&!seen.has(id)&&!M.ppl[id].uid)D.out.push({id,o:M.ppl[id]});return D;}
function msgOrgApply(D){const M=msgD(),t=msgNow(),w=msgW(),demo=!!M.demo;
  D.move.forEach(({id,o,n})=>{const od=o.dept;M.ppl[id]=Object.assign({},o,n,{u:t,w});if(od!==n.dept){msgSys('d:'+od,`조직 변경: ${n.nm}님이 ${n.dept}(으)로 이동했습니다.`,null,{demo:demo?1:undefined});msgSys('d:'+n.dept,`조직 변경: ${n.nm}${n.ttl?'('+n.ttl+')':''}님이 ${od}에서 합류했습니다.`,null,{demo:demo?1:undefined});}});
  D.add.forEach(({id,n})=>{M.ppl[id]=Object.assign({},n,{u:t,w},demo?{demo:1}:{});msgSys('d:'+n.dept,`조직 변경: ${n.nm}${n.ttl?'('+n.ttl+')':''}님이 새로 합류했습니다.`,null,{demo:demo?1:undefined});});
  D.out.forEach(({id,o})=>{M.ppl[id]=Object.assign({},o,{del:1,u:t,w});});
  msgSys('all',`조직도가 변경되었습니다 — 이동 ${D.move.length}명 · 신규 ${D.add.length}명 · 제외 ${D.out.length}명. 부서 · 공항 채널 인원이 자동으로 옮겨졌습니다.`,null,{demo:demo?1:undefined});
  M.org={u:t,w,n:D.move.length+D.add.length+D.out.length};dirty();}
function msgOrgDlg(){if(GS.on)return gxOrg();const M=msgD(),P=msgPeople(),adm=msgAdm(),D={};P.forEach(p=>(D[p.dept]=D[p.dept]||[]).push(p));
  const tbl=`<table class="mgorg"><tr><th>부서</th><th>공항</th><th>인원</th><th class="l">사람</th></tr>${Object.keys(D).sort((a,b)=>a.localeCompare(b,'ko')).map(d=>`<tr><td class="c">${esc(d)}</td><td class="c mono">${esc([...new Set(D[d].flatMap(p=>msgStn(p.stn)))].join(' ')||'–')}</td><td class="c">${D[d].length}</td><td class="l">${D[d].map(p=>esc(p.nm)+(p.ttl?`<small> ${esc(p.ttl)}</small>`:'')).join(', ')}</td></tr>`).join('')}</table>`;
  msgDlg('조직도',`<p class="msg">부서 · 담당 공항이 변경되면 부서 · 공항 채널 인원이 자동으로 옮겨집니다. 직접 만든 채널(공개 · 초대)은 그대로입니다.${M.org?` 마지막 변경: ${msgDay(M.org.u)} ${msgTm(M.org.u)} · ${esc(M.org.w||'')}`:''}</p>${tbl}
    ${adm?`<div class="mgdf mgorgb"><button class="btn" id="mgOx">양식 다운로드(CSV)</button><label class="btn pri">조직도 업로드(CSV)<input type="file" id="mgOf" accept=".csv,text/csv" hidden></label>${M.demo?'<button class="btn" id="mgOd">시연: 조직 개편 해 보기</button>':''}</div><div id="mgOp"></div>`:'<p class="msg">조직도 업로드는 관리자만 할 수 있습니다.</p>'}`,el=>{if(!adm)return;
    el.querySelector('#mgOx').addEventListener('click',()=>{const b=new Blob([msgOrgCsvText(msgOrgRows())],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=dlNm('조직도_양식.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);});
    const show=rows=>{const pv=el.querySelector('#mgOp');if(!rows||!rows.length){pv.innerHTML='<p class="msg">읽을 수 있는 행이 없습니다.</p>';return;}const d=MSG.org=msgOrgDiff(rows);
      const li=(xs,f)=>xs.length?`<ul>${xs.map(f).join('')}</ul>`:'<p class="msg">없음</p>';
      pv.innerHTML=`<div class="mgpv"><h4>변경될 내용</h4><p><b>이동 ${d.move.length}</b> · <b>신규 ${d.add.length}</b> · <b>제외 ${d.out.length}</b> · 그대로 ${d.same}${d.err.length?` · 이름이 없는 행 ${d.err.join(', ')}행(건너뜀)`:''}</p>
        <h5>이동</h5>${li(d.move,x=>`<li>${esc(x.n.nm)}: ${esc(x.o.dept)}${x.o.stn?' '+esc(x.o.stn):''} → <b>${esc(x.n.dept)}${x.n.stn?' '+esc(x.n.stn):''}</b>${x.o.ttl!==x.n.ttl?` · 직책 ${esc(x.o.ttl||'–')} → ${esc(x.n.ttl||'–')}`:''}</li>`)}
        <h5>신규</h5>${li(d.add,x=>`<li>${esc(x.n.nm)} — ${esc(x.n.dept)}${x.n.stn?' '+esc(x.n.stn):''}</li>`)}<h5>제외(조직도에 없음)</h5>${li(d.out,x=>`<li>${esc(x.o.nm)} — ${esc(x.o.dept)}</li>`)}
        <div class="mgdf"><button class="btn" id="mgOc">취소</button><button class="btn pri" id="mgOa"${d.move.length+d.add.length+d.out.length?'':' disabled'}>적용</button></div></div>`;
      pv.querySelector('#mgOc').addEventListener('click',()=>{pv.innerHTML='';MSG.org=null;});
      pv.querySelector('#mgOa').addEventListener('click',()=>{msgOrgApply(MSG.org);MSG.org=null;msgDlgX();msgRender();noticeMsg('조직도를 적용했습니다. 부서 · 공항 채널 인원이 변경되었습니다.');});
      pv.scrollIntoView({block:'nearest'});};
    el.querySelector('#mgOf').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;show(msgCsv(await f.text()));e.target.value='';});
    const od=el.querySelector('#mgOd');if(od)od.addEventListener('click',()=>{const R=msgOrgRows().map(r=>r.slice());const set=(id,dept,stn,ttl)=>{const r=R.find(x=>x[0]===id);if(r){r[2]=dept;r[3]=stn;if(ttl)r[4]=ttl;}};
      set('P03','도쿄지점','NRT','사원');set('P15','영업기획팀','','대리');R.push(['P19','조하람','오사카지점','KIX','사원']);show([['사번','이름','부서','공항','직책']].concat(R));});});}
/* ── 연결 ── */
function msgWire(){const pg=$('pgMsg');if(!pg)return;
  pg.addEventListener('click',e=>{const b=e.target.closest('[data-c],[data-act]');if(!b||!pg.contains(b))return;const a=b.dataset.act,P=b.closest('.mgp');if(a&&gxAct(a,b,e))return;
    if(a==='vapv'){apvOpen();return;}if(a==='apvnew'){if($('pRq')&&canPage('rq')){go('rq');return;}apvNewDlg();return;}if(a==='gowk'){GW.box=AP.box==='todo'?'apv':AP.box==='mine'?'mine':AP.box==='ref'?'ref':'done';GW.sel='';go('wk');return;}if(a==='apvdeleg'){apvDelegDlg();return;}if(a==='apvbox'){AP.box=b.dataset.v;AP.docs=null;msgRender();apvLoad();return;}
    /* 3.46.2 B9: 「+ 기안」은 기안 화면으로, 알림 카드 「열기」는 결재 화면에서(빠른 승인 · 반려는 메신저 그대로), 결재함 목록(apvq)은 메신저 안의 빠른 처리 창 */
    if(a==='apvq'){apvDocDlg(b.dataset.doc);return;}
    if(a==='op'){msgOpenTo(b.dataset.pg,b.dataset.id);return;}   /* 3.82.0 B9: 계약 · 자원 예약 알림 카드 「열기」 */
    if(a==='apvopen'){if($('pWk')&&canPage('wk')&&typeof gwDoc==='function'){const id=b.dataset.doc;GW.box='apv';GW.sel='';go('wk');setTimeout(()=>{try{gwDoc(id);}catch(_){}},350);return;}apvDocDlg(b.dataset.doc);return;}if(a==='apvrejq'){apvDocDlg(b.dataset.doc,1);return;}if(a==='apvokq'){apvQuickOk(b);return;}
    if(a==='self'){msgSelf();return;}if(a==='mepop'){msgMePop(b);return;}if(a==='srvback'){gBackSrv();return;}if(a==='look'){gLookDlg();return;}
    if(a==='sf'){MSG.sf=b.dataset.v||'';msgRender();return;}if(a==='addtodo'){const i=$('mgIn');i.value=(i.value?i.value.replace(/\s*$/,'\n'):'')+'[ ] ';i.dispatchEvent(new Event('input'));i.focus();return;}
    if(b.classList.contains('mgci')){MSG.view='';MSG.c=b.dataset.c;MSG.th='';MSG.hl='';MSG.q='';$('mgQ').value='';MSG.mob='chat';msgRender();return;}
    if(a==='back'){if(MSG.q){MSG.q='';$('mgQ').value='';}if(MSG.view){MSG.view='';if(gNarrow()){MSG.mob='list';}msgRender();return;}MSG.mob='list';msgRender();return;}
    if(a==='jump'){if(e.target.closest('.mgacts,.mgchip,a,[data-act="go"],.apcb'))return;MSG.view='';MSG.c=b.dataset.c;const p=GS.on?GS.msgs[b.dataset.pid]:msgD().ps[b.dataset.pid];MSG.hl=p&&p.p?p.p:b.dataset.pid;MSG.th=p&&p.p?p.p:'';MSG.q='';$('mgQ').value='';MSG.mob=MSG.th?'th':'chat';msgRender();return;}
    if(a==='new')return msgNewDlg();if(a==='dm')return msgDmDlg();if(a==='browse')return msgBrowseDlg();if(a==='mem')return msgMemDlg();if(a==='org')return msgOrgDlg();
    if(a==='demo'){msgSeed();msgRender();noticeMsg('시연 자료를 처음 상태로 되돌렸습니다.');return;}
    if(a==='undemo'){ask('시연 자료(가상 직원 · 대화)를 모두 삭제하시겠습니까? 직접 작성한 글 · 채널은 유지됩니다.').then(ok=>{if(ok){msgUnseed();msgRender();}});return;}
    if(a==='go'){gotoLeg(b.dataset.go);return;}
    if(a==='thx'){MSG.th='';MSG.mob='chat';msgRender();return;}
    if(a==='prof'){if(b.dataset.u===msgMe().id){msgSelf();return;}msgProfDlg(b.dataset.u);return;}   // 3.42: 내 이름 → 나에게 보내기
    if(a==='vment'||a==='vsaved'){gView(a.slice(1));return;}
    if(a==='vpins'){gView('pins');return;}
    if(a==='vx'){MSG.view='';msgRender();return;}
    if(a==='status'){gStatusDlg();return;}
    if(!P)return;const pid=P.dataset.id;
    if(a==='chk'){msgChk(pid,+b.dataset.ln);return;}
    if(a==='emo'){msgReact(pid,b.dataset.k);return;}
    if(a==='pick'){msgPickPop(b,pid);return;}
    if(a==='more'){msgMorePop(b,pid);return;}
    if(a==='edit'){MSG.edit=pid;msgRender();return;}
    if(a==='edx'){MSG.edit='';msgRender();return;}
    if(a==='edsave'){const v=$('mgEd').value;if(!v.trim())return;msgEditDo(pid,v).then(ok=>{if(ok){MSG.edit='';msgRender();}});return;}
    if(a==='ok'){msgRxToggle(pid);msgRender();return;}
    if(a==='th'){MSG.th=pid;MSG.hl='';MSG.mob='th';msgRender();setTimeout(()=>{const t=$('mgThIn');if(t&&matchMedia('(pointer:fine)').matches)t.focus();},50);return;}});
  const send=(inp,par)=>{const v=inp.value;if(!v.trim())return;const q=MSG.qt&&!!MSG.qth===!!par?MSG.qt:'',p=msgSend(MSG.c,v,par,inp,q);if(p){if(q)MSG.qt='';inp.value='';inp._pick=[];inp._prev='';inp.style.height='';MSG.hl='';msgRender();}};
  const key=(inp,par)=>inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();send(inp,par());}});
  const grow=inp=>inp.addEventListener('input',()=>{inp.style.height='';inp.style.height=Math.min(140,inp.scrollHeight)+'px';});
  msgAtWire($('mgIn'));msgAtWire($('mgThIn'));key($('mgIn'),()=>'');key($('mgThIn'),()=>MSG.th);grow($('mgIn'));grow($('mgThIn'));
  pg.addEventListener('keydown',e=>{if(e.target.id!=='mgEd')return;if(e.key==='Escape'){e.preventDefault();MSG.edit='';msgRender();}else if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();const v=e.target.value,pid=MSG.edit;if(!v.trim())return;msgEditDo(pid,v).then(ok=>{if(ok){MSG.edit='';msgRender();}});}});
  $('mgSend').addEventListener('click',()=>send($('mgIn'),''));$('mgThSend').addEventListener('click',()=>send($('mgThIn'),MSG.th));
  let qt=0;$('mgQ').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>{MSG.q=e.target.value;MSG.hl='';if(MSG.q.trim())MSG.mob='chat';msgRender();},200);});
  $('mgDlg').addEventListener('click',e=>{if(e.target===$('mgDlg')||e.target.closest('#mgDx'))msgDlgX();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('mgDlg').hidden)msgDlgX();});
  const ck=$('cfMsgOn');if(ck){ck.checked=!(DB.cfg&&DB.cfg.msgHide);ck.addEventListener('change',()=>{DB.cfg.msgHide=ck.checked?0:1;dirty();navSync();});}
  const sd=$('cfMsgSeed');if(sd)sd.addEventListener('click',()=>{msgSeed();noticeMsg('Garrula 시연판에 시연 자료를 등록했습니다.');msgBadge();});
  const cb=$('cfGBack');if(cb)cb.addEventListener('click',()=>{gBackSrv();go('msg');});const cl=$('cfGLook');if(cl)cl.addEventListener('click',()=>{go('msg');setTimeout(gLookDlg,50);});const co=$('cfGOpen');if(co)co.addEventListener('click',()=>go('msg'));gCfgInfo();
  /* AOG 대응안 적용 → 카드 */
  if(typeof aogApply==='function'){const f=aogApply;aogApply=function(k){const R=AOG.res,n=f.apply(this,arguments);try{msgAog(R,k,n);}catch(e){}return n;};}
  gWire();gxWire();
  window.__msg={seed:msgSeed,leg:msgLeg,aog:msgAog,out:msgOut,merge:msgMerge,chans:()=>msgChans(),people:()=>msgPeople(),me:()=>msgMe(),sel:id=>gotoLeg(id),legObj:id=>legs.find(l=>l.id===id),legs:()=>legs.filter(l=>!l.cnl&&l.tail&&l.tail!=='TRAY').map(l=>({id:l.id,fn:l.fn,from:l.from,to:l.to}))};   // 시험용
  msgBadge();}

/* 3.82.0 B9: 알림 카드의 계약 · 자원 예약 열기 — 그 화면으로 가서 해당 건을 엶(권한 없거나 지워졌으면 그 화면이 안내) */
function msgOpenTo(pg,id){if(window.SD_APP){try{window.open('/?op='+encodeURIComponent(pg)+'&id='+encodeURIComponent(id),'_blank','noopener');}catch(_){}return;}   // 3.87.0: 단독 앱 → Liberaura 화면에서 열기
  if(pg==='ct'){if(typeof canPage==='function'&&!canPage('ct')){noticeMsg('계약 화면을 사용할 수 없는 계정입니다.',1);return;}go('ct');setTimeout(()=>{try{ctDoc(id);}catch(_){}},350);return;}
  if(pg==='eln'||pg==='tsc'||pg==='qlf'){if(typeof canPage==='function'&&!canPage(pg))return;if(pg==='tsc'){ED.ts.v='ses';ED.ts.old=0;}else if(pg==='eln'){ED.el.v='list';ED.el.E=null;}else{ED.ql.v='my';ED.ql.E=null;}go(pg);if(pg!=='tsc')setTimeout(()=>{try{pg==='eln'?elDoc(id):qfOne(id);}catch(_){}},350);return;}   // 3.186.0
  if(pg==='mt'){if(typeof canPage==='function'&&!canPage('mt'))return;MTG.v='meet';MTG.M=null;MTG.dirty=0;go('mt');setTimeout(()=>{try{mtMeet(id);}catch(_){}},350);return;}   // 3.159.0 회의
  if(pg==='wl'){if(typeof canPage==='function'&&!canPage('wl'))return;WJ.v='log';WJ.D=WJ.E=WJ.T=null;WJ.dirty=0;go('wl');setTimeout(()=>{try{wjDoc(id);}catch(_){}},350);return;}   // 3.190.0 업무 일지 · 브리핑
  if(pg==='aud'){if(typeof canPage==='function'&&!canPage('aud'))return;QAX.v='list';QAX.D=null;QAX.R.clear();QAX.dirty=0;go('aud');setTimeout(()=>{try{qaDoc(id);}catch(_){}},350);return;}   // 3.189.0 수검 · 점검
  if(pg==='at'){if(typeof canPage==='function'&&!canPage('att'))return;AT.view=['cko','ckq','ckm'].includes(id)?id:'my';go('att');return;}   // 3.185.0 출퇴근 · 잔업
  if(pg==='ob'){obOpen(id);return;}   // 3.151.0 입사 · 퇴직 할 일
  if(pg==='hd'){hdOpen(id);return;}if(pg==='hm'){obToCard(id);return;}   // 3.152.0 퇴직 인계 · 퇴직 발령 초안
  if(pg==='sis'){if(typeof canPage==='function'&&!canPage('sis')){noticeMsg('영업 실적 분석 화면을 사용할 수 없는 계정입니다.',1);return;}sarOpenLink(id);return;}   // 3.100.0 공유한 영업 보고서 링크
  if(pg==='rs'){if(typeof canPage==='function'&&!canPage('rs')){noticeMsg('자원 예약 화면을 사용할 수 없는 계정입니다.',1);return;}go('rs');setTimeout(()=>{try{rsBk(id);}catch(_){}},350);}}
