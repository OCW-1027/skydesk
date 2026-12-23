/* ══════════ 그룹웨어 · 계약(3.46.0) — 서버 ctr/*(표 판 16) ══════════
   목록: 처리할 계약 · 내 계약 · 참여 계약 · 계약 대장 · 만료 임박. 상세: 계약 정보 · 처리 순서 · 본문 · 첨부 · 내용 지문(대조) · 처리 기록.
   처리: 검토(완료 · 반려) · 서명(지문 확인 + 비밀번호 + 이름) · 열람 확인. 작성자: 등록 · 수정 · 발송 · 삭제 · 재작성. 관리: 무효 · 종료 처리. 서명 완료본(PDF).
   등록 · 수정은 창이 아닌 화면(실수로 닫히지 않음). 드롭다운 없이 칩 · 단추 */
Object.assign(TX.ko,{'ct.ttl':'계약','ct.new':'계약 등록','ct.b.todo':'처리할 계약','ct.b.mine':'내 계약','ct.b.part':'참여 계약','ct.b.all':'계약 대장','ct.b.exp':'만료 임박',
  'ct.st.draft':'작성 중','ct.st.run':'진행 중','ct.st.done':'체결 완료','ct.st.rej':'반려','ct.st.void':'무효','ct.k.rev':'검토','ct.k.sign':'서명','ct.k.view':'열람',
  'ct.f.ttl':'계약명','ct.f.kind':'계약 종류','ct.f.party':'계약 상대방','ct.f.amt':'계약 금액','ct.f.ccy':'통화','ct.f.sd':'계약 시작일','ct.f.ed':'계약 종료일','ct.f.auto':'자동 연장','ct.f.notice':'해지 통보 기한(종료일 전, 일)',
  'ct.f.body':'계약 본문','ct.f.steps':'처리 순서','ct.f.cc':'참조','ct.f.files':'첨부 파일','ct.f.no':'계약 번호','ct.f.by':'작성자','ct.f.period':'계약 기간','ct.f.hash':'내용 지문(SHA-256)',
  'ct.addStep':'처리자 추가','ct.addCc':'참조자 추가','ct.pick':'사용자 선택','ct.save':'임시 보관','ct.send':'발송','ct.edit':'수정','ct.del':'삭제','ct.list':'목록',
  'ct.ok.rev':'검토 완료','ct.ok.sign':'서명하기','ct.ok.view':'열람 확인','ct.rej':'반려','ct.void':'무효 처리','ct.redo':'재작성','ct.end':'종료 처리','ct.verify':'지문 대조','ct.print':'서명 완료본(PDF)','ct.pr.go':'인쇄 · PDF 저장','ct.pr.all':'내부 검토 · 열람 단계 포함','ct.pr.g':'계약서와 서명 확인서를 한 문서로 만듭니다. 인쇄 창의 대상에서 「PDF로 저장」을 선택하면 파일로 저장되며, 상대방에게 보낼 수 있습니다. 첨부 파일은 따로 보내 주세요.','ct.pr.bad':'저장된 계약 내용이 서명한 내용과 일치하지 않아 완료본을 만들지 않았습니다. 관리자에게 문의해 주세요.',
  'ct.q':'계약명 · 상대방 · 계약 번호 검색','ct.empty':'해당 계약이 없습니다.','ct.none':'—','ct.auto1':'자동 연장','ct.auto0':'연장 없음','ct.days':'{0}일 전 통보',
  'ct.sendQ':'계약을 발송하시겠습니까? 발송 후에는 내용을 수정할 수 없으며, 내용 지문이 확정됩니다.','ct.delQ':'작성 중인 계약을 삭제하시겠습니까?','ct.redoQ':'계약을 재작성하시겠습니까? 판이 올라가고 처리 순서가 처음부터 다시 시작됩니다.',
  'ct.okQ':'이 계약의 {0}을(를) 완료하시겠습니까?','ct.reason':'사유','ct.endD':'종료일','ct.signT':'전자서명',
  'ct.pw':'비밀번호','ct.sg.re':'서명 다시 입력','ct.sg.agree':'계약 내용과 첨부 파일을 확인했으며, 이 계약에 전자적 방법으로 서명하는 데 동의합니다.','ct.sg.pw':'비밀번호를 입력해 주세요.','ct.sg.go':'서명 완료','ct.sg.done':'서명되었습니다.','ct.saved':'저장되었습니다.','ct.sent':'발송되었습니다.','ct.done':'처리되었습니다.','ct.same1':'대조 결과: 발송 시 확정된 지문과 현재 내용이 일치합니다.','ct.same0':'대조 결과: 지문이 일치하지 않습니다. 관리자에게 문의하십시오.',
  'ct.log':'처리 기록','ct.need':'서명자를 1명 이상 지정해 주세요.','ct.blocked':'현재 처리자가 퇴사 또는 조회 전용 계정입니다. 무효 처리 후 재작성해 주세요.','ct.endInfo':'종료 처리됨: {0} · {1}','ct.sig':'서명 정보','ct.rev':'{0}판',
  'ct.cert':'계약 체결 완료 확인서','ct.now':'처리 중','ct.ki.sale':'매매','ct.ki.svc':'용역','ct.ki.sup':'공급','ct.ki.lease':'임대차','ct.ki.nda':'비밀유지','ct.ki.mou':'업무 제휴','ct.ki.agent':'대리점','ct.ki.etc':'기타',
  'ct.stAll':'전체','ct.upl':'업로드','ct.n':'{0}건','ct.prog':'{0}/{1}단계',
  'ct.k.ext':'외부 서명','ct.x.add':'외부 서명자 추가','ct.x.ttl':'외부 서명자','ct.x.nm':'이름','ct.x.org':'소속(회사 · 직함)','ct.x.email':'전자우편(선택)','ct.x.nmNeed':'외부 서명자의 이름을 입력해 주세요.',
  'ct.x.g':'회사 밖 상대방은 계정 없이 서명합니다. 차례가 되면 서명 링크와 확인 코드를 발급해 전달합니다.','ct.x.link':'서명 링크 발급','ct.x.relink':'서명 링크 재발급','ct.x.revoke':'링크 회수','ct.x.revokeQ':'발급한 서명 링크를 회수하시겠습니까? 회수한 링크는 더 이상 열리지 않습니다.',
  'ct.x.days':'유효 기간(일)','ct.x.issue':'발급','ct.x.reQ':'이미 발급된 링크가 있습니다. 재발급하면 이전 링크와 확인 코드는 사용할 수 없습니다.','ct.x.url':'서명 링크','ct.x.code':'확인 코드','ct.x.copy':'복사','ct.x.copied':'복사되었습니다.','ct.x.nocopy':'복사하지 못했습니다. 직접 선택해 복사해 주세요.',
  'ct.x.how':'링크와 확인 코드는 서로 다른 경로로 전달해 주세요(예: 링크는 전자우편, 확인 코드는 전화 · 문자). 이 창을 닫으면 다시 볼 수 없으며, 필요하면 재발급할 수 있습니다.','ct.x.until':'유효 기간: {0}까지','ct.x.msg':'상대방에게 보낼 안내문','ct.x.msgG':'확인 코드는 안내문에 들어 있지 않습니다. 전화나 문자로 따로 알려 주세요.','ct.x.msgC':'안내문 복사','ct.x.l.ko':'한국어','ct.x.l.en':'영어','ct.x.l.ja':'일본어','ct.x.close':'닫기',
  'ct.x.demo':'시연 모드에서는 서명 화면이 열리지 않습니다(실제 서버에서만 동작).','ct.x.on':'링크 발급됨 · {0}까지','ct.x.off':'링크 미발급','ct.x.wait':'외부 서명 대기','ct.x.ok':'외부 서명 완료','ct.x.rej':'외부 서명 거절','ct.x.sig':'링크 · 확인 코드 확인',
  'ct.x.turn':'외부 서명 차례입니다. 서명 링크를 발급해 상대방에게 전달해 주세요.','ct.d.sign':'서명 완료','ct.d.rev':'검토 완료','ct.d.view':'열람 확인','ct.d.rej':'반려','ct.d.pw':'비밀번호 확인','ct.d.fp':'지문',
  'ct.l.x_link':'외부 서명 링크 발급','ct.l.x_revoke':'외부 서명 링크 회수','ct.l.x_open':'외부 상대방 열람','ct.l.x_fail':'외부 확인 코드 오류','ct.l.x_file':'외부 상대방 첨부 내려받기','ct.l.ext_ok':'외부 서명 완료','ct.l.ext_rej':'외부 서명 거절','ct.p.how':'확인 방법','ct.p.pw':'비밀번호','ct.p.link':'링크 · 확인 코드'});
Object.assign(TX.en,{'ct.ttl':'Contracts','ct.new':'New contract','ct.b.todo':'To process','ct.b.mine':'My contracts','ct.b.part':'Involved','ct.b.all':'Register','ct.b.exp':'Expiring',
  'ct.st.draft':'Draft','ct.st.run':'In progress','ct.st.done':'Executed','ct.st.rej':'Rejected','ct.st.void':'Void','ct.k.rev':'Review','ct.k.sign':'Sign','ct.k.view':'View',
  'ct.f.ttl':'Title','ct.f.kind':'Type','ct.f.party':'Counterparty','ct.f.amt':'Amount','ct.f.ccy':'Currency','ct.f.sd':'Start','ct.f.ed':'End','ct.f.auto':'Auto-renew','ct.f.notice':'Notice period (days before end)',
  'ct.f.body':'Contract text','ct.f.steps':'Routing','ct.f.cc':'CC','ct.f.files':'Attachments','ct.f.no':'Contract no.','ct.f.by':'Drafter','ct.f.period':'Term','ct.f.hash':'Content fingerprint (SHA-256)',
  'ct.addStep':'Add step','ct.addCc':'Add CC','ct.pick':'Select users','ct.save':'Save draft','ct.send':'Send','ct.edit':'Edit','ct.del':'Delete','ct.list':'List',
  'ct.ok.rev':'Approve review','ct.ok.sign':'Sign','ct.ok.view':'Acknowledge','ct.rej':'Reject','ct.void':'Void','ct.redo':'Revise','ct.end':'Record end','ct.verify':'Verify','ct.print':'Signed copy (PDF)','ct.pr.go':'Print or save as PDF','ct.pr.all':'Include internal review steps','ct.pr.g':'Combines the contract and the signature record in one document. Choose "Save as PDF" as the print destination to save a file you can send to the counterparty. Send attachments separately.','ct.pr.bad':'The stored contract does not match what was signed, so no copy was created. Contact an administrator.',
  'ct.q':'Search title, counterparty or number','ct.empty':'No contracts.','ct.none':'—','ct.auto1':'Auto-renew','ct.auto0':'No renewal','ct.days':'{0} days notice',
  'ct.sendQ':'Send this contract? It can no longer be edited and its fingerprint is fixed.','ct.delQ':'Delete this draft?','ct.redoQ':'Revise this contract? The revision goes up and routing restarts.',
  'ct.okQ':'Complete the {0} step?','ct.reason':'Reason','ct.endD':'End date','ct.signT':'E-signature',
  'ct.pw':'Password','ct.sg.re':'Change signature','ct.sg.agree':'I have reviewed the contract and attachments, and I agree to sign this contract electronically.','ct.sg.pw':'Enter your password.','ct.sg.go':'Finish','ct.sg.done':'Signed.','ct.saved':'Saved.','ct.sent':'Sent.','ct.done':'Done.','ct.same1':'Verified: the current content matches the fingerprint fixed at sending.','ct.same0':'Mismatch: the fingerprint does not match. Contact an administrator.',
  'ct.log':'History','ct.need':'Add at least one signer.','ct.blocked':'The current handler has left or is view-only. Void and revise the contract.','ct.endInfo':'Ended: {0} · {1}','ct.sig':'Signature','ct.rev':'Rev. {0}',
  'ct.cert':'Contract execution certificate','ct.now':'In progress','ct.ki.sale':'Sale','ct.ki.svc':'Services','ct.ki.sup':'Supply','ct.ki.lease':'Lease','ct.ki.nda':'NDA','ct.ki.mou':'Partnership','ct.ki.agent':'Agency','ct.ki.etc':'Other',
  'ct.stAll':'All','ct.upl':'Upload','ct.n':'{0}','ct.prog':'Step {0}/{1}',
  'ct.k.ext':'External sign','ct.x.add':'Add external signer','ct.x.ttl':'External signer','ct.x.nm':'Name','ct.x.org':'Organization (company, title)','ct.x.email':'Email (optional)','ct.x.nmNeed':'Enter the external signer\'s name.',
  'ct.x.g':'An external party signs without an account. When their turn comes, issue a signing link and a verification code and deliver them.','ct.x.link':'Issue signing link','ct.x.relink':'Reissue signing link','ct.x.revoke':'Revoke link','ct.x.revokeQ':'Revoke the issued signing link? A revoked link can no longer be opened.',
  'ct.x.days':'Valid for (days)','ct.x.issue':'Issue','ct.x.reQ':'A link has already been issued. Reissuing invalidates the previous link and code.','ct.x.url':'Signing link','ct.x.code':'Verification code','ct.x.copy':'Copy','ct.x.copied':'Copied.','ct.x.nocopy':'Could not copy. Select the text and copy it manually.',
  'ct.x.how':'Deliver the link and the code through different channels (for example, the link by email and the code by phone or text). They cannot be shown again after this window closes; reissue if needed.','ct.x.until':'Valid until {0}','ct.x.msg':'Message to the counterparty','ct.x.msgG':'The verification code is not included. Share it separately by phone or text.','ct.x.msgC':'Copy message','ct.x.l.ko':'Korean','ct.x.l.en':'English','ct.x.l.ja':'Japanese','ct.x.close':'Close',
  'ct.x.demo':'The signing page does not open in demo mode (it works on the real server only).','ct.x.on':'Link issued · until {0}','ct.x.off':'No link issued','ct.x.wait':'Awaiting external signature','ct.x.ok':'Signed externally','ct.x.rej':'Declined by external party','ct.x.sig':'Link and code verified',
  'ct.x.turn':'It is the external signer\'s turn. Issue a signing link and deliver it to the counterparty.','ct.d.sign':'Signed','ct.d.rev':'Reviewed','ct.d.view':'Acknowledged','ct.d.rej':'Rejected','ct.d.pw':'Password verified','ct.d.fp':'Fingerprint',
  'ct.l.x_link':'External link issued','ct.l.x_revoke':'External link revoked','ct.l.x_open':'Opened by external party','ct.l.x_fail':'External code error','ct.l.x_file':'Attachment downloaded by external party','ct.l.ext_ok':'Signed externally','ct.l.ext_rej':'Declined by external party','ct.p.how':'Verification','ct.p.pw':'Password','ct.p.link':'Link and code'});
const CT={box:'todo',rows:null,q:'',st:'',view:'list',doc:null,ed:null,todoN:0,seq:0,xOn:D=>{const s=D.steps.find(z=>z.no===D.doc.cur);return !!(s&&s.ext&&s.ext.link);}};
const CT_KINDS=['sale','svc','sup','lease','nda','mou','agent','etc'],CT_CCY=['KRW','JPY','USD','EUR','CNY'];
const ctKindNm=k=>{const i=CT_KINDS.find(x=>tx('ct.ki.'+x)===k);return i?tx('ct.ki.'+i):k||'';};
const ctPill=st=>`<span class="gwpill p-${st==='done'?'done':st==='run'?'run':st==='rej'?'rej':st==='draft'?'tmp':'wd'}">${tx('ct.st.'+st)}</span>`;
const ctAmt=(a,c)=>{if(a===''||a==null)return tx('ct.none');const [i,f]=String(a).split('.');return `${i.replace(/\B(?=(\d{3})+(?!\d))/g,',')}${f?'.'+f:''} ${c||'KRW'}`;};
const ctPer=r=>r.sd||r.ed?`${r.sd||'…'} ~ ${r.ed||'…'}`:tx('ct.none');
const ctNm=id=>{const u=apvU(id)||(CT.doc&&CT.doc.who&&CT.doc.who[id]);return u?u.nm:'(알 수 없는 사용자)';};
const ctT=t=>{if(!t)return '';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;};
async function ctOpen(){const side=$('ctSide');if(!side)return;if(!GS.on){side.hidden=true;$('ctMain').innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-ct="login">${tx('gw.loginBtn')}</button></div>`;return;}
  side.hidden=false;if(CT.view==='list')ctLoad();else ctDraw();}
function ctSide(){const B=['todo','mine','part','all','exp'],ic={todo:'inbox',mine:'pen',part:'share',all:'book',exp:'clock'};
  $('ctSide').innerHTML=`<button class="btn pri gwnew" data-ct="new">${gwIc('plus')}<span>${tx('ct.new')}</span></button><nav class="gwnav">${B.map(b=>`<button data-ct="box" data-v="${b}" aria-current="${CT.view==='list'&&CT.box===b}">${gwIc(ic[b])}<span>${tx('ct.b.'+b)}</span>${b==='todo'&&CT.todoN?`<b class="gwcnt">${CT.todoN}</b>`:''}</button>`).join('')}</nav>`;}
async function ctLoad(){const k=++CT.seq;CT.view='list';CT.rows=null;ctSide();ctDraw();
  const qs=`box=${CT.box}${CT.q?'&q='+gE(CT.q):''}${CT.box==='all'&&CT.st?'&st='+CT.st:''}`;
  const [r,t]=await Promise.all([gApi('GET','ctr/list?'+qs),CT.box==='todo'?null:gApi('GET','ctr/list?box=todo')]);if(k!==CT.seq)return;
  CT.rows=r.ok?r.rows||[]:[];CT.err=r.ok?'':r.err||'';CT.todoN=CT.box==='todo'?CT.rows.length:t&&t.ok?(t.rows||[]).length:CT.todoN;ctSide();ctDraw();}
function ctDraw(){const el=$('ctMain');if(!el)return;if(CT.view==='doc')return ctDocDraw();if(CT.view==='edit')return ctEdDraw();
  $('ctTtl').textContent=tx('ct.b.'+CT.box);
  const bk=CT.box+'|'+CT.st;if(CT.barK!==bk||!$('ctQ'))$('ctBar').innerHTML=`<input class="gwq ctq" id="ctQ" type="search" placeholder="${esc(tx('ct.q'))}" value="${esc(CT.q)}" aria-label="${esc(tx('ct.q'))}">${CT.box==='all'?`<div class="wkchips">${['','run','done','rej','void'].map(s=>`<button class="wkpick" data-ct="st" data-v="${s}" aria-pressed="${CT.st===s}">${s?tx('ct.st.'+s):tx('ct.stAll')}</button>`).join('')}</div>`:''}`;CT.barK=bk;
  if(!CT.rows){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}
  if(CT.err){el.innerHTML=`<div class="gwempty"><p>${esc(CT.err)}</p></div>`;return;}
  el.innerHTML=CT.rows.length?`<p class="msg ctcnt">${tx('ct.n',CT.rows.length)}</p><div class="gwrows">${CT.rows.map(r=>`<div class="gwrow"><button class="gwrb ctrb" data-ct="open" data-id="${esc(r.id)}"><span class="gwrl">${ctPill(r.st)}</span>
    <span class="gwrm"><small>${esc(r.no||tx('ct.st.draft'))}${r.kind?' · '+esc(SDL.lang==='en'&&r.kind==='임대차'?'Lease':ctKindNm(r.kind)):''}</small><b>${esc(r.ttl)}</b><small>${esc(r.party)} · ${esc(ctAmt(r.amt,r.ccy))} · ${esc(ctPer(r))}</small></span>
    <span class="gwrr">${r.my?`<span class="gwtag r-acc">${tx('ct.k.'+r.my)}</span>`:r.st==='run'?`<small>${tx('ct.prog',r.cur,r.n)}</small>`:''}${CT.box==='exp'&&r.ed?`<small class="ctexp">~ ${esc(r.ed)}</small>`:''}</span></button></div>`).join('')}</div>`:`<div class="gwempty"><p>${tx('ct.empty')}</p></div>`;}
/* ── 상세 ── */
async function ctDoc(id){CT.view='doc';CT.doc=null;CT.vf=null;ctSide();ctDraw();const r=await gApi('GET','ctr/docs/'+gE(id));if(!r.ok){CT.view='list';noticeMsg(r.err||'계약을 열 수 없습니다.',1);ctLoad();return;}CT.doc=r;ctDraw();}
function ctSteps(D){const d=D.doc;return `<ol class="ctsteps">${D.steps.map(s=>{const w=D.who[s.uid]||{},cur=d.st==='run'&&s.no===d.cur&&s.st==='wait',sig=s.sig,x=s.kind==='ext'?s.ext||{}:null;
  const done=s.st==='ok'?tx(x?'ct.x.ok':'ct.d.'+s.kind):s.st==='rej'?tx(x?'ct.x.rej':'ct.d.rej'):'';
  return `<li class="s-${esc(s.st)}${cur?' cur':''}${x?' ext':''}"><span class="ctsn">${s.no}</span>${x?`<span class="gwav sm ctxav" aria-hidden="true">${gwIc('share')}</span>`:gwAv(s.uid,'sm')}<span class="ctsm"><b>${esc(x?x.nm:w.nm||ctNm(s.uid))}</b><small>${tx('ct.k.'+s.kind)}${x?(x.org?' · '+esc(x.org):''):(w.dept?' · '+esc(w.dept):'')}${w.gone?' · 퇴사/조회 전용':''}</small>
    ${s.t?`<small>${done} · ${ctT(s.t)}</small>`:cur?`<small class="ctnow">${x?tx('ct.x.wait'):tx('ct.now')}</small>`:''}
    ${x&&cur?`<small class="ctxl">${x.link?tx('ct.x.on',ctT(x.exp)):tx('ct.x.off')}</small>`:''}
    ${s.memo&&s.st==='rej'?`<q>${esc(s.memo)}</q>`:''}${sig?`<small class="ctsig">${tx('ct.sig')}: ${esc(sig.nm||'')} · ${tx(x?'ct.x.sig':'ct.d.pw')} · ${tx('ct.d.fp')} ${esc((s.hash||'').slice(0,12))}…</small>`:''}</span></li>`;}).join('')}</ol>`;}
function ctDocDraw(){const el=$('ctMain'),D=CT.doc;CT.barK='';$('ctBar').innerHTML=`<button class="btn" data-ct="back">${tx('ct.list')}</button>`;
  if(!D){$('ctTtl').textContent=tx('ct.ttl');el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}
  const d=D.doc,c=D.can,b=(k,lb,cls)=>`<button class="btn${cls?' '+cls:''}" data-ct="${k}">${lb}</button>`;$('ctTtl').textContent=d.no||tx('ct.st.draft');
  const acts=[c.edit?b('edit',tx('ct.edit')):'',c.send?b('send',tx('ct.send'),'pri'):'',c.del?b('del',tx('ct.del'),'warn'):'',c.act?b('ok',tx('ct.ok.'+c.act),'pri'):'',c.act&&c.act!=='view'?b('rej',tx('ct.rej'),'warn'):'',
    c.ext?b('xlink',tx(CT.xOn(D)?'ct.x.relink':'ct.x.link'),'pri'):'',c.ext&&CT.xOn(D)?b('xrevoke',tx('ct.x.revoke')):'',c.redo?b('redo',tx('ct.redo'),'pri'):'',c.void?b('void',tx('ct.void'),'warn'):'',c.end?b('end',tx('ct.end')):'',d.st!=='draft'?b('verify',tx('ct.verify')):'',d.st==='done'?b('print',tx('ct.print')):''].filter(Boolean).join('');
  const row=(k,v)=>`<tr><th>${tx(k)}</th><td>${v}</td></tr>`;
  el.innerHTML=`<article class="ctdoc"><header class="cthd">${ctPill(d.st)}<h3>${esc(d.ttl)}</h3><span class="msg">${tx('ct.rev',D.doc.rev||1)}</span></header>
    ${D.blocked?`<p class="ctwarn">${tx('ct.blocked')}</p>`:''}${c.ext&&!CT.xOn(D)?`<p class="ctinfo">${tx('ct.x.turn')}</p>`:''}${d.endMemo?`<p class="ctinfo">${tx('ct.endInfo',esc(d.endD||''),esc(d.endMemo))}</p>`:''}
    <div class="ctacts">${acts}</div>
    <div class="ctgrid"><table class="cttbl">${row('ct.f.no',esc(d.no||tx('ct.st.draft')))}${row('ct.f.kind',esc(ctKindNm(d.kind)||tx('ct.none')))}${row('ct.f.party',esc(d.party))}${row('ct.f.amt',esc(ctAmt(d.amt,d.ccy)))}
      ${row('ct.f.period',esc(ctPer(d)))}${row('ct.f.auto',`${d.auto?tx('ct.auto1'):tx('ct.auto0')}${d.notice?' · '+tx('ct.days',d.notice):''}`)}${row('ct.f.by',esc(ctNm(d.by||'')))}
      ${D.cc.length?row('ct.f.cc',D.cc.map(x=>esc(ctNm(x))).join(', ')):''}</table>
      <section class="ctside"><h4>${tx('ct.f.steps')}</h4>${ctSteps(D)}</section></div>
    ${d.hash?`<div class="cthash"><b>${tx('ct.f.hash')}</b><code>${esc(d.hash)}</code>${CT.vf?`<p class="${CT.vf.same?'ctok':'ctwarn'}">${tx(CT.vf.same?'ct.same1':'ct.same0')}</p>`:''}</div>`:''}
    <section class="ctbody ctpaper"><h2>${esc(d.ttl)}</h2><div class="wkrich">${wkRich(d.body)||`<p class="msg">${tx('ct.none')}</p>`}</div>${d.st==='draft'?'':ctSignHtml(D,CT_PR[SDL.lang==='en'?'en':'ko'],c.act==='sign')}</section>
    ${D.files.length?`<section><h4>${tx('ct.f.files')}</h4><div class="gwfiles">${D.files.map(f=>`<a class="appl" href="/api/g/gw/files/${esc(f.id)}" target="_blank" rel="noopener">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round(f.size/1024))} KB</small></a>`).join('')}</div></section>`:''}
    ${D.log?`<details class="ctlog"><summary>${tx('ct.log')} (${D.log.length})</summary><ul>${D.log.map(l=>`<li><small>${ctT(l.t)}</small> <b>${esc(l.nm||'')}</b> ${esc(ctLogNm(l.act))}${l.note?' · '+esc(l.note):''}</li>`).join('')}</ul></details>`:''}
  </article>`;}
const ctLogNm=a=>/^(x_|ext_)/.test(a)?tx('ct.l.'+a):({new:'등록',send:'발송',open:'열람',redo:'재작성',void:'무효 처리',end:'종료 처리',pw_fail:'비밀번호 오류',rev_ok:'검토 완료',rev_rej:'검토 반려',sign_ok:'서명 완료',sign_rej:'서명 반려',view_ok:'열람 확인'})[a]||a;
/* 처리 창(사유 · 서명) */
function ctAsk(title,html,go,lb){msgDlg(title,`<div class="ctdlg">${html}<p class="msg" id="ctDm" role="status"></p><div class="ctdlgb"><button class="btn" data-ctd="x">취소</button><button class="btn pri" data-ctd="go">${lb||'확인'}</button></div></div>`,
  el=>{el.querySelector('[data-ctd="x"]').onclick=()=>msgDlgX();const g=el.querySelector('[data-ctd="go"]');g.onclick=async()=>{g.disabled=true;const m=el.querySelector('#ctDm'),e=await go(el);g.disabled=false;if(e){m.textContent=e;return;}msgDlgX();};});}
async function ctPost(path,body,msg){const r=await gApi('POST','ctr/docs/'+gE(CT.doc.doc.id)+(path?'/'+path:''),body||{});if(!r.ok)return r.err||'처리하지 못했습니다.';noticeMsg(msg||tx('ct.done'));await ctDoc(CT.doc.doc.id);return '';}
async function ctAct(k){const D=CT.doc;if(!D)return;const d=D.doc;
  if(k==='back'){ctLoad();return;}
  if(k==='edit'){ctEdit(D);return;}
  if(k==='send'){if(!D.steps.some(s=>s.kind==='sign'||s.kind==='ext')){noticeMsg(tx('ct.need'),1);return;}if(!await ask(tx('ct.sendQ')))return;const e=await ctPost('send',{rev:d.rev},tx('ct.sent'));if(e)noticeMsg(e,1);return;}
  if(k==='del'){if(!await ask(tx('ct.delQ')))return;const r=await gApi('POST',`ctr/docs/${gE(d.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}noticeMsg('삭제되었습니다.');CT.box='mine';ctLoad();return;}
  if(k==='redo'){if(!await ask(tx('ct.redoQ')))return;const r=await gApi('POST',`ctr/docs/${gE(d.id)}/redo`,{});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}await ctDoc(d.id);if(CT.doc)ctEdit(CT.doc);return;}
  if(k==='xlink'){const on=CT.xOn(D);ctAsk(tx(on?'ct.x.relink':'ct.x.link'),`${on?`<p class="ctwarn">${tx('ct.x.reQ')}</p>`:''}<p>${tx('ct.x.g')}</p><label class="rqfld"><span class="rqlb">${tx('ct.x.days')}</span><input type="number" id="ctXd" min="1" max="30" value="7" inputmode="numeric"></label>`,
    async el=>{const r=await gApi('POST',`ctr/docs/${gE(d.id)}/ext`,{act:'link',days:parseInt(el.querySelector('#ctXd').value,10)||7});if(!r.ok)return r.err||'발급하지 못했습니다.';setTimeout(()=>ctXShow(r,d.ttl),0);ctDoc(d.id);return '';});return;}
  if(k==='xrevoke'){if(!await ask(tx('ct.x.revokeQ')))return;const r=await gApi('POST',`ctr/docs/${gE(d.id)}/ext`,{act:'revoke'});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(tx('ct.done'));ctDoc(d.id);return;}
  if(k==='verify'){const r=await gApi('GET',`ctr/docs/${gE(d.id)}/verify`);if(!r.ok){noticeMsg(r.err||'대조하지 못했습니다.',1);return;}CT.vf=r;ctDraw();return;}
  if(k==='print'){ctPrint(document.querySelector('#ctMain [data-ct="print"]'));return;}
  if(k==='ok'){const kd=D.can.act;
    if(kd==='sign'){ctSign(D);return;}
    if(!await ask(tx('ct.okQ',tx('ct.k.'+kd))))return;const e=await ctPost('act',{act:'ok',hash:d.hash},tx('ct.done'));if(e)noticeMsg(e,1);return;}
  if(k==='rej'||k==='void'){ctAsk(tx(k==='rej'?'ct.rej':'ct.void'),`<label class="rqfld rqw"><span class="rqlb">${tx('ct.reason')} <i class="apreq">필수</i></span><textarea id="ctMemo" rows="3" maxlength="300"></textarea></label>`,
    async el=>ctPost(k==='rej'?'act':'void',k==='rej'?{act:'rej',hash:d.hash,memo:el.querySelector('#ctMemo').value.trim()}:{memo:el.querySelector('#ctMemo').value.trim()}));return;}
  if(k==='end'){ctAsk(tx('ct.end'),`<label class="rqfld"><span class="rqlb">${tx('ct.endD')}</span><input type="date" id="ctEd" value="${esc(d.ed||'')}"></label><label class="rqfld rqw"><span class="rqlb">${tx('ct.reason')} <i class="apreq">필수</i></span><textarea id="ctMemo" rows="2" maxlength="300"></textarea></label>`,
    async el=>ctPost('end',{d:el.querySelector('#ctEd').value,memo:el.querySelector('#ctMemo').value.trim()}));return;}}
/* 3.155.0 서명: 서명 입력 창 → 미리 보기 · 비밀번호 확인 → 저장. 저장된 서명은 본인만 불러옴 */
async function ctSign(D){const d=D.doc,m=await gApi('GET','ctr/sig');if(CT.doc!==D)return;let sv=m.ok&&m.sig&&ctImg(m.sig.img)?m.sig:null;const pad=()=>window.SigPad.open({lang:SDL.lang==='en'?'en':'ko',name:(GS.me||{}).nm||'',saved:sv,canKeep:true,onDelete:async()=>{const r=await gApi('POST','ctr/sig',{del:1});if(r.ok)sv=null;return r.ok;},onDone:conf});
  const conf=g=>{ctAsk(tx('ct.signT'),`<div class="ctsgpv">${ctImg(g.img)}</div><button type="button" class="btn sm" id="ctSgRe">${tx('ct.sg.re')}</button><p>${tx('ct.sg.agree')}</p>
      <label class="rqfld rqw"><span class="rqlb">${tx('ct.pw')}</span><input type="password" id="ctPw" autocomplete="current-password"></label>`,
      async el=>{const pw=el.querySelector('#ctPw').value;if(!pw)return tx('ct.sg.pw');return ctPost('act',{act:'ok',hash:d.hash,pw,img:g.img,m:g.m,keep:g.keep},tx('ct.sg.done'));},tx('ct.sg.go'));
    const b=$('ctSgRe');if(b)b.onclick=()=>{msgDlgX();pad();};const p=$('ctPw');if(p)p.focus();};pad();}
/* 상대방에게 보낼 안내문(3.150.5) — 담당자가 복사해 직접 보냄. 확인 코드는 넣지 않음(링크와 다른 경로로 전달) */
const CT_XMSG={ko:(n,t,u,e)=>`${n} 님, 안녕하세요.\n\n계약 「${t}」의 전자서명을 부탁드립니다. 아래 링크를 열고 확인 코드를 입력하시면 계약 내용을 확인한 뒤 서명하실 수 있습니다. 회원 가입은 필요하지 않습니다.\n\n서명 링크: ${u}\n유효 기간: ${e}까지\n\n확인 코드는 보안을 위해 전화나 문자로 따로 알려 드리겠습니다.\n\n감사합니다.`,
  en:(n,t,u,e)=>`Dear ${n},\n\nWe would like to ask for your electronic signature on the contract "${t}". Open the link below and enter the verification code to review the contract and sign. No account is needed.\n\nSigning link: ${u}\nValid until: ${e}\n\nFor security, we will share the verification code separately by phone or text message.\n\nThank you.`,
  ja:(n,t,u,e)=>`${n} 様\n\nお世話になっております。\n契約「${t}」の電子署名をお願いいたします。下記のリンクを開いて確認コードを入力していただくと、契約内容をご確認のうえ署名いただけます。会員登録は不要です。\n\n署名リンク: ${u}\n有効期限: ${e}まで\n\n確認コードは、安全のため電話またはSMSで別途お知らせいたします。\n\nよろしくお願いいたします。`};
/* 발급한 링크 · 확인 코드(한 번만 보임 — 서버에는 지문만 남음) */
function ctXShow(r,ttl){const url=location.origin+r.path,row=(k,v,id)=>`<div class="ctxrow"><span class="rqlb">${tx(k)}</span><code id="${id}">${esc(v)}</code><button class="btn sm" data-ctx="${id}">${tx('ct.x.copy')}</button></div>`;
  msgDlg(tx('ct.x.ttl')+' · '+r.nm,`<div class="ctdlg ctxdlg">${row('ct.x.url',url,'ctXu')}${row('ct.x.code',r.code,'ctXc')}<p class="msg">${tx('ct.x.until',ctT(r.exp))}</p><p class="ctinfo">${tx('ct.x.how')}</p><div class="ctxmsg"><span class="rqlb">${tx('ct.x.msg')}</span><div class="wkchips" id="ctXl">${['ko','en','ja'].map(l=>`<button type="button" class="wkpick" data-v="${l}" aria-pressed="false">${tx('ct.x.l.'+l)}</button>`).join('')}</div><textarea id="ctXt" readonly rows="12" aria-label="${tx('ct.x.msg')}"></textarea><div class="ctxmb"><small>${tx('ct.x.msgG')}</small><button class="btn sm" data-ctx="ctXt">${tx('ct.x.msgC')}</button></div></div>${window.SD_DEMO?`<p class="ctwarn">${tx('ct.x.demo')}</p>`:''}<p class="msg" id="ctXm" role="status"></p><div class="ctdlgb"><button class="btn pri" data-ctd="x">${tx('ct.x.close')}</button></div></div>`,
    el=>{el.querySelector('[data-ctd="x"]').onclick=()=>msgDlgX();
      const o=-new Date(r.exp).getTimezoneOffset(),z=`${ctT(r.exp)} (UTC${o<0?'-':'+'}${Math.floor(Math.abs(o)/60)}${o%60?':'+String(Math.abs(o)%60).padStart(2,'0'):''})`,set=l=>{el.querySelector('#ctXt').value=CT_XMSG[l](r.nm,ttl||'',url,z);el.querySelectorAll('#ctXl [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===l));};
      el.querySelectorAll('#ctXl [data-v]').forEach(b=>b.onclick=()=>set(b.dataset.v));set(SDL.lang==='en'?'en':'ko');
      el.querySelectorAll('[data-ctx]').forEach(b=>b.onclick=async()=>{const m=el.querySelector('#ctXm');try{const x=el.querySelector('#'+b.dataset.ctx);await navigator.clipboard.writeText(x.tagName==='TEXTAREA'?x.value:x.textContent);m.textContent=tx('ct.x.copied');}catch(e){m.textContent=tx('ct.x.nocopy');}});});}
/* 3.154.0 서명 완료본(계약서 + 서명 확인서) — 저장된 내용의 지문을 다시 대조한 뒤에만 엶. 상대방에게 보낼 수 있게 한 · 영 · 일, 내부 검토 · 열람 단계는 고를 때만 넣음 */
const CT_PR={
  ko:{doc:'계약서',no:'계약 번호',rev:'{0}판',kind:'계약 종류',co:'계약 당사자',party:'계약 상대방',amt:'계약 금액',term:'계약 기간',renew:'연장',a1:'자동 연장',a0:'연장 없음',days:'종료 {0}일 전 통보',body:'계약 본문',nobody:'본문은 첨부 파일로 제공됩니다.',files:'첨부 파일',fnm:'파일 이름',fsz:'크기',fh:'파일 지문(SHA-256)',fg:'첨부 파일은 이 문서에 들어 있지 않습니다. 따로 받은 파일의 지문이 아래 값과 같으면 계약에 첨부된 파일과 같은 파일입니다.',
    cert:'서명 확인서',ttl:'계약명',sent:'발송 일시',end:'서명 절차 완료',hash:'계약 내용 지문(SHA-256)',chk:'지문 대조',chkY:'일치({0} 대조)',step:'구분',who:'서명자',org:'소속',how:'본인 확인 방법',t:'처리 일시',m:'내용 지문',same:'일치',k:{rev:'검토',sign:'서명',view:'열람',ext:'서명(외부)'},pw:'로그인 · 비밀번호',link:'서명 링크 · 확인 코드',login:'로그인',
    stmt:'위 계약 내용에 동의하여 아래와 같이 서명합니다.',here:'여기에 서명',wait:'서명 전',rejd:'거절',at:'서명 일시',law:'이 확인서는 당사자가 합의한 전자서명의 기록입니다. 인증기관의 신원 확인이나 시점 확인(타임스탬프)은 포함하지 않습니다.',out:'출력',none:'—',ki:{}},
  en:{doc:'Contract',no:'Contract no.',rev:'Rev. {0}',kind:'Type',co:'Party',party:'Counterparty',amt:'Amount',term:'Term',renew:'Renewal',a1:'Renews automatically',a0:'No renewal',days:'{0} days notice before end',body:'Contract text',nobody:'The contract text is provided as an attachment.',files:'Attachments',fnm:'File name',fsz:'Size',fh:'File fingerprint (SHA-256)',fg:'Attachments are not included in this document. A file you received separately is the one attached to the contract if its fingerprint matches the value below.',
    cert:'Signature record',ttl:'Title',sent:'Sent',end:'Signing completed',hash:'Contract fingerprint (SHA-256)',chk:'Fingerprint check',chkY:'Match (checked {0})',step:'Step',who:'Signer',org:'Organization',how:'Identity check',t:'Date and time',m:'Contents',same:'Match',k:{rev:'Review',sign:'Signature',view:'Acknowledgement',ext:'Signature (external)'},pw:'Login and password',link:'Signing link and code',login:'Login',
    stmt:'The parties agree to the terms above and sign below.',here:'Sign here',wait:'Not signed',rejd:'Declined',at:'Signed at',law:'This is a record of electronic signatures agreed on by the parties. It does not include identity verification or a timestamp issued by a certification authority.',out:'Printed',none:'—',ki:{sale:'Sale',svc:'Services',sup:'Supply',lease:'Lease',nda:'NDA',mou:'Partnership',agent:'Agency',etc:'Other'}},
  ja:{doc:'契約書',no:'契約番号',rev:'第{0}版',kind:'契約種別',co:'契約当事者',party:'契約相手方',amt:'契約金額',term:'契約期間',renew:'更新',a1:'自動更新',a0:'更新なし',days:'終了{0}日前までに通知',body:'契約本文',nobody:'本文は添付ファイルで提供されます。',files:'添付ファイル',fnm:'ファイル名',fsz:'サイズ',fh:'ファイルのハッシュ値(SHA-256)',fg:'添付ファイルは本書に含まれていません。別途受け取ったファイルのハッシュ値が下記と一致すれば、契約に添付されたファイルと同一です。',
    cert:'署名確認書',ttl:'契約名',sent:'送信日時',end:'署名手続き完了',hash:'契約内容のハッシュ値(SHA-256)',chk:'ハッシュ値の照合',chkY:'一致({0} 照合)',step:'区分',who:'署名者',org:'所属',how:'本人確認の方法',t:'処理日時',m:'契約内容',same:'一致',k:{rev:'確認',sign:'署名',view:'閲覧',ext:'署名(社外)'},pw:'ログイン・パスワード',link:'署名リンク・確認コード',login:'ログイン',
    stmt:'上記の契約内容に同意し、以下のとおり署名します。',here:'ここに署名',wait:'未署名',rejd:'拒否',at:'署名日時',law:'本書は、当事者が合意した電子署名の記録です。認証局による本人確認およびタイムスタンプは含まれていません。',out:'出力',none:'—',ki:{sale:'売買',svc:'業務委託',sup:'供給',lease:'賃貸借',nda:'秘密保持',mou:'業務提携',agent:'代理店',etc:'その他'}}};
const ctTz=t=>{if(!t)return '—';const o=-new Date(t).getTimezoneOffset(),a=Math.abs(o);return `${ctT(t)} (UTC${o<0?'-':'+'}${Math.floor(a/60)}${a%60?':'+String(a%60).padStart(2,'0'):''})`;};
/* 3.155.0 계약서 아래쪽 서명란(상세 · 완료본 공통) — 서명 그림은 서버가 검사한 PNG만. live면 내 칸을 눌러 서명 */
const ctImg=b=>/^[A-Za-z0-9+/]+={0,2}$/.test(b||'')?`<img alt="" src="data:image/png;base64,${b}">`:'';
function ctSignHtml(D,T,live){const S=D.steps.filter(s=>s.kind==='sign'||s.kind==='ext');if(!S.length)return '';const pen='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/><path d="M14 7l3 3"/></svg>';
  return `<div class="sgb" data-noi18n><p class="sgb-i">${T.stmt}</p><div class="sgb-g">${S.map(s=>{const w=D.who[s.uid]||{},g=s.sig||{},x=s.kind==='ext',org=x?g.org||w.dept||'':[g.dept??w.dept,g.ttl??w.ttl].filter(Boolean).join(' '),nm=g.nm||w.nm||'',me=live&&s.st==='wait'&&s.no===D.doc.cur,im=s.st==='ok'?ctImg(g.img):'';
    return `<div class="sgb-c"><span class="sgb-o">${esc(org)}</span><span class="sgb-n">${esc(nm)}</span>${me?`<button type="button" class="sgb-s" data-ct="ok">${pen}<span>${T.here}</span></button>`:`<div class="sgb-s">${im||(s.st==='ok'?`<b>${esc(nm)}</b>`:s.st==='rej'?T.rejd:T.wait)}</div>`}<span class="sgb-d">${s.st==='ok'?T.at+' '+ctT(s.t):'&nbsp;'}</span></div>`;}).join('')}</div></div>`;}
function ctCopyHtml(D,V,co,lang,all){const T=CT_PR[lang],d=D.doc,f=(x,a)=>x.replace('{0}',a),row=(k,v)=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`,ki=CT_KINDS.find(x=>tx('ct.ki.'+x)===d.kind||TX.ko['ct.ki.'+x]===d.kind||TX.en['ct.ki.'+x]===d.kind),kind=ki&&T.ki[ki]||(ki?TX.ko['ct.ki.'+ki]:d.kind)||T.none,F=d.filesH||[],S=D.steps.filter(s=>all||s.kind==='sign'||s.kind==='ext'),last=Math.max(0,...D.steps.map(s=>s.t||0)),conm=lang==='ko'?co.co_nm:co.co_nm_en||co.co_nm;
  return `<div class="wkpaper ctcopy" lang="${lang}" data-noi18n><p class="ctcno">${T.no} ${esc(d.no)} · ${f(T.rev,d.rev||1)}</p><h1>${esc(d.ttl)}</h1>
    <table class="ctcm">${conm?row(T.co,esc(conm)):''}${row(T.party,esc(d.party))}${row(T.kind,esc(kind))}${row(T.amt,d.amt===''||d.amt==null?T.none:esc(ctAmt(d.amt,d.ccy)))}${row(T.term,d.sd||d.ed?esc(ctPer(d)):T.none)}${row(T.renew,(d.auto?T.a1:T.a0)+(d.notice?' · '+f(T.days,d.notice):''))}</table>
    <h2>${T.body}</h2><div class="wkdoc wkrich">${wkRich(d.body)||`<p>${T.nobody}</p>`}</div>
    ${F.length?`<h2>${T.files}</h2><p class="ctcg ctch">${T.fg}</p><table class="ctcf"><tr><th>${T.fnm}</th><th>${T.fsz}</th><th>${T.fh}</th></tr>${F.map(x=>`<tr><td>${esc(x.nm)}</td><td class="nw">${Math.max(1,Math.round(x.size/1024)).toLocaleString()} KB</td><td><code>${esc(x.sha||'')}</code></td></tr>`).join('')}</table>`:''}
    ${ctSignHtml(D,T,0)}
    <section class="ctcc"><h1>${T.cert}</h1><table class="ctcm">${row(T.no,`${esc(d.no)} · ${f(T.rev,d.rev||1)}`)}${row(T.ttl,esc(d.ttl))}${d.sentT?row(T.sent,ctTz(d.sentT)):''}${row(T.end,ctTz(d.doneT||last))}${row(T.hash,`<code>${esc(d.hash)}</code>`)}${row(T.chk,f(T.chkY,ctTz(V.at)))}</table>
      <table class="ctcs"><tr><th>${T.step}</th><th>${T.who}</th><th>${T.how}</th><th>${T.t}</th><th>${T.m}</th></tr>${S.map(s=>{const w=D.who[s.uid]||{},g=s.sig||{},org=s.kind==='ext'?g.org||w.dept||'':[g.dept??w.dept,g.ttl??w.ttl].filter(Boolean).join(' '),ok=(V.steps||[]).some(z=>z.no===s.no&&z.same);
        return `<tr><td>${T.k[s.kind]||''}</td><td><b>${esc(g.nm||w.nm||'')}</b>${org?`<br><small>${esc(org)}</small>`:''}</td><td>${s.kind==='ext'?T.link:s.kind==='sign'?T.pw:T.login}</td><td>${ctTz(s.t)}</td><td>${ok?T.same:T.none}</td></tr>`;}).join('')}</table>
      <p class="ctcg">${T.law}</p></section><p class="ctcp">${esc(d.no)} · SkyDesk Works · ${T.out} ${ctTz(V.at)}</p></div>`;}
async function ctPrint(b){const D=CT.doc;if(!D||D.doc.st!=='done')return;if(b)b.disabled=true;const [V,C]=await Promise.all([gApi('GET',`ctr/docs/${gE(D.doc.id)}/verify`),gApi('GET','cert/co')]);if(b)b.disabled=false;if(CT.doc!==D)return;
  if(!V.ok){noticeMsg(V.err||'대조하지 못했습니다.',1);return;}if(!V.same||(V.extra||[]).length||(V.files||[]).some(x=>!x.same)||(V.steps||[]).some(x=>!x.same)){CT.vf=Object.assign(V,{same:0});ctDraw();noticeMsg(tx('ct.pr.bad'),1);return;}
  V.at=Date.now();const co=C.ok?C.co||{}:{},O={lang:SDL.lang==='en'?'en':'ko',all:0};let w=$('wkPrn');if(!w){w=document.createElement('div');w.id='wkPrn';w.className='wkprn';document.body.appendChild(w);}const ti=document.title;
  const off=()=>{w.hidden=true;w.innerHTML='';document.body.classList.remove('wkprinting');document.title=ti;},nm=()=>`${CT_PR[O.lang].doc}_${D.doc.no}_${D.doc.ttl}`.replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,90);
  const draw=()=>{w.querySelector('#ctPrP').innerHTML=ctCopyHtml(D,V,co,O.lang,O.all);w.querySelectorAll('[data-prl]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.prl===O.lang)));};
  w.innerHTML=`<div class="wkpbar ctcbar"><b>${tx('ct.print')}</b><span class="wkchips">${['ko','en','ja'].map(l=>`<button type="button" class="wkpick sm" data-prl="${l}">${tx('ct.x.l.'+l)}</button>`).join('')}</span>${D.steps.some(s=>s.kind==='rev'||s.kind==='view')?`<label class="chk"><input type="checkbox" id="ctPrA"> ${tx('ct.pr.all')}</label>`:''}<span class="ctcb"><button class="btn pri" id="ctPrGo">${tx('ct.pr.go')}</button><button class="btn" id="ctPrX">${tx('ct.x.close')}</button></span><p class="msg">${tx('ct.pr.g')}</p></div><div id="ctPrP"></div>`;
  w.querySelectorAll('[data-prl]').forEach(x=>x.onclick=()=>{O.lang=x.dataset.prl;draw();});const a=w.querySelector('#ctPrA');if(a)a.onchange=()=>{O.all=a.checked?1:0;draw();};
  w.querySelector('#ctPrX').onclick=off;w.querySelector('#ctPrGo').onclick=()=>{document.title=nm();const back=()=>{document.title=ti;removeEventListener('afterprint',back);};addEventListener('afterprint',back);try{window.print();}catch(e){}};
  draw();w.hidden=false;w.scrollTop=0;document.body.classList.add('wkprinting');w.querySelector('#ctPrGo').focus();}
/* ── 등록 · 수정 화면 ── */
function ctEdit(D){try{gwFcfg(1);}catch(x){}const d=D?D.doc:null;CT.ed={id:d?d.id:'',rev:d?d.rev:0,ttl:d?d.ttl:'',kind:d?d.kind:tx('ct.ki.svc'),party:d?d.party:'',amt:d?d.amt:'',ccy:d?d.ccy:'KRW',sd:d?d.sd:'',ed:d?d.ed:'',auto:d?!!d.auto:false,notice:d?d.notice||0:0,
  body:d?d.body:null,steps:D?D.steps.map(s=>s.kind==='ext'?{kind:'ext',uid:s.uid,nm:(s.ext||{}).nm||'',org:(s.ext||{}).org||'',email:(s.ext||{}).email||''}:{kind:s.kind,uid:s.uid}):[],cc:D?D.cc.slice():[],files:D?D.files.slice():[],nf:[]};CT.view='edit';ctSide();ctDraw();}
function ctEdKeep(){const E=CT.ed,v=id=>{const x=$(id);return x?x.value:'';};if(!$('ctEt'))return;E.ttl=v('ctEt').trim();E.party=v('ctEp').trim();E.amt=v('ctEa').replace(/[,\s]/g,'');E.sd=v('ctEs');E.ed=v('ctEe');E.notice=parseInt(v('ctEn'),10)||0;E.auto=!!($('ctEau')||{}).checked;
  const ed=document.querySelector('#ctMain .sedarea');if(ed)E.body=sedBlocks(ed);}
function ctEdDraw(){const el=$('ctMain'),E=CT.ed;CT.barK='';$('ctTtl').textContent=E.id?tx('ct.edit'):tx('ct.new');$('ctBar').innerHTML=`<button class="btn" data-ct="cancel">${tx('ct.list')}</button>`;
  const chips=(k,L,cur,nm)=>`<div class="wkchips" data-cte="${k}">${L.map(x=>`<button type="button" class="wkpick" data-v="${esc(x)}" aria-pressed="${cur===(nm?nm(x):x)}">${esc(nm?nm(x):x)}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="ctform">
    <label class="rqfld rqw"><span class="rqlb">${tx('ct.f.ttl')} <i class="apreq">필수</i></span><input id="ctEt" maxlength="80" value="${esc(E.ttl)}"></label>
    <div class="rqfld rqw"><span class="rqlb">${tx('ct.f.kind')}</span>${chips('kind',CT_KINDS,E.kind,x=>tx('ct.ki.'+x))}</div>
    <label class="rqfld rqw"><span class="rqlb">${tx('ct.f.party')} <i class="apreq">필수</i></span><input id="ctEp" maxlength="80" value="${esc(E.party)}"></label>
    <div class="ctrow"><label class="rqfld"><span class="rqlb">${tx('ct.f.amt')}</span><input id="ctEa" inputmode="decimal" value="${esc(E.amt?String(E.amt).replace(/\B(?=(\d{3})+(?!\d))/g,','):'')}"></label><div class="rqfld"><span class="rqlb">${tx('ct.f.ccy')}</span>${chips('ccy',CT_CCY,E.ccy)}</div></div>
    <div class="ctrow"><label class="rqfld"><span class="rqlb">${tx('ct.f.sd')}</span><input type="date" id="ctEs" value="${esc(E.sd)}"></label><label class="rqfld"><span class="rqlb">${tx('ct.f.ed')}</span><input type="date" id="ctEe" value="${esc(E.ed)}"></label>
      <label class="rqfld"><span class="rqlb">${tx('ct.f.notice')}</span><input type="number" id="ctEn" min="0" max="365" value="${E.notice||0}"></label><label class="chk ctauto"><input type="checkbox" id="ctEau"${E.auto?' checked':''}>${tx('ct.f.auto')}</label></div>
    <div class="rqfld rqw"><span class="rqlb">${tx('ct.f.steps')} <i class="apreq">필수</i></span><ol class="ctesteps">${E.steps.map((s,i)=>`<li>${s.kind==='ext'?`<span class="gwav sm ctxav" aria-hidden="true">${gwIc('share')}</span><b>${esc(s.nm)}${s.org?` <small>${esc(s.org)}</small>`:''}</b><div class="wkchips"><span class="gwtag r-acc">${tx('ct.k.ext')}</span><button type="button" class="btn sm" data-ct="xedit" data-i="${i}">${tx('ct.edit')}</button></div>`:`${gwAv(s.uid,'sm')}<b>${esc(ctNm(s.uid))}</b><div class="wkchips">${['rev','sign','view'].map(k=>`<button type="button" class="wkpick" data-ct="sk" data-i="${i}" data-v="${k}" aria-pressed="${s.kind===k}">${tx('ct.k.'+k)}</button>`).join('')}</div>`}<span class="ctsp"></span><button type="button" class="btn sm" data-ct="sup" data-i="${i}" ${i?'':'disabled'} aria-label="위로">▲</button><button type="button" class="btn sm" data-ct="sdel" data-i="${i}">${tx('ct.del')}</button></li>`).join('')}</ol>
      <div class="ctadd"><button type="button" class="btn" data-ct="pick" data-v="step">${tx('ct.addStep')}</button><button type="button" class="btn" data-ct="xadd">${tx('ct.x.add')}</button></div></div>
    <div class="rqfld rqw"><span class="rqlb">${tx('ct.f.cc')}</span><div class="ctcc">${E.cc.map((x,i)=>`<span class="gwtag">${esc(ctNm(x))} <button type="button" class="ctx" data-ct="ccdel" data-i="${i}" aria-label="${tx('ct.del')}">×</button></span>`).join('')}<button type="button" class="btn sm" data-ct="pick" data-v="cc">${tx('ct.addCc')}</button></div></div>
    <div class="rqfld rqw">${sedHtml('ctbody',E.body&&E.body.b&&E.body.b.length?E.body:null,tx('ct.f.body'),{})}</div>
    <div class="rqfld rqw"><span class="rqlb">${tx('ct.f.files')} <small class="msg">최대 20개</small></span><div class="gwfiles">${E.files.concat(E.nf).map(f=>`<span class="appl">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round((f.size||0)/1024))} KB</small> <button type="button" class="ctx" data-ct="fdel" data-id="${esc(f.id)}" aria-label="${tx('ct.del')}">×</button></span>`).join('')}
      <label class="btn sm">${tx('ct.upl')}<input type="file" id="ctFile" multiple hidden></label></div></div>
    <p class="msg" id="ctEm" role="status"></p>
    <div class="ctacts"><button class="btn pri" data-ct="esave">${tx('ct.save')}</button></div></div>`;}
function ctPick(mode){ctEdKeep();const E=CT.ed,P=GS.users.filter(u=>(!u.bot||GS.demo)&&u.role!=='V'),sel=mode==='cc'?E.cc:[];
  msgDlg(tx('ct.pick'),`<div class="ctpick">${msgPick(P,{id:'\u0000'},sel,true)}<div class="ctdlgb"><button class="btn" data-ctd="x">취소</button><button class="btn pri" data-ctd="go">확인</button></div></div>`,el=>{msgPickWire(el);
    el.querySelector('[data-ctd="x"]').onclick=()=>msgDlgX();el.querySelector('[data-ctd="go"]').onclick=()=>{const ids=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);
      if(mode==='cc')E.cc=ids;else ids.forEach(id=>{if(!E.steps.some(s=>s.uid===id))E.steps.push({kind:'sign',uid:id});});msgDlgX();ctEdDraw();};});}
function ctXEdit(i){ctEdKeep();const E=CT.ed,s=i>=0?E.steps[i]:{nm:'',org:'',email:''};
  ctAsk(tx('ct.x.ttl'),`<p>${tx('ct.x.g')}</p><label class="rqfld rqw"><span class="rqlb">${tx('ct.x.nm')} <i class="apreq">필수</i></span><input id="ctXn" maxlength="40" value="${esc(s.nm)}"></label><label class="rqfld rqw"><span class="rqlb">${tx('ct.x.org')}</span><input id="ctXo" maxlength="80" value="${esc(s.org)}"></label><label class="rqfld rqw"><span class="rqlb">${tx('ct.x.email')}</span><input id="ctXe" type="email" maxlength="120" value="${esc(s.email)}"></label>`,
    async el=>{const nm=el.querySelector('#ctXn').value.trim().replace(/\s+/g,' '),org=el.querySelector('#ctXo').value.trim(),email=el.querySelector('#ctXe').value.trim();if(nm.length<2)return tx('ct.x.nmNeed');
      if(i>=0)Object.assign(E.steps[i],{nm,org,email});else{if(E.steps.length>=12)return '처리 순서는 12단계까지 정할 수 있습니다.';E.steps.push({kind:'ext',uid:'',nm,org,email});}setTimeout(ctEdDraw,0);return '';});}
async function ctUpload(files){ctEdKeep();const E=CT.ed,m=$('ctEm');const N=Math.min(20,(await gwFcfg()).n);for(const f of files){if(E.files.length+E.nf.length>=N){m.textContent=`첨부 파일은 최대 ${N}개까지 등록할 수 있습니다.`;break;}
  m.textContent=i18nMsgL(`「${f.name}」 업로드 중…`);const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gwUpB64(f,b64);
  if(!r.ok){m.textContent=r.err||`「${f.name}」을(를) 업로드하지 못했습니다.`;continue;}E.nf.push({id:r.id,nm:r.nm,size:r.size});m.textContent='';}ctEdDraw();}
async function ctSave(){ctEdKeep();const E=CT.ed,m=$('ctEm'),b=document.querySelector('[data-ct="esave"]');const body={ttl:E.ttl,kind:E.kind,party:E.party,amt:E.amt,ccy:E.ccy,sd:E.sd,ed:E.ed,auto:E.auto?1:0,notice:E.notice,body:E.body||{b:[]},steps:E.steps,cc:E.cc,rev:E.rev};
  if(!E.ttl){m.textContent='계약명을 입력해 주세요.';return;}if(!E.party){m.textContent='계약 상대방을 입력해 주세요.';return;}if(b)b.disabled=true;
  const r=await gApi('POST',E.id?'ctr/docs/'+gE(E.id):'ctr/docs',body);if(!r.ok){if(b)b.disabled=false;m.textContent=r.err||'저장하지 못했습니다.';return;}const id=E.id||r.id;E.id=id;
  if(E.nf.length){const f=await gApi('POST',`ctr/docs/${gE(id)}/files`,{files:E.nf.map(x=>x.id)});if(!f.ok){if(b)b.disabled=false;m.textContent=f.err||'첨부 파일을 등록하지 못했습니다.';return;}E.nf=[];}
  noticeMsg(tx('ct.saved'));CT.ed=null;await ctDoc(id);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ct]');if(!b||!$('pCt')||$('pCt').hidden&&!b.closest('#mgDlg'))return;const k=b.dataset.ct;
  if(k==='login'){go('msg');return;}
  if(k==='box'){CT.box=b.dataset.v;CT.st='';CT.view='list';ctLoad();return;}
  if(k==='st'){CT.st=b.dataset.v;ctLoad();return;}
  if(k==='open'){ctDoc(b.dataset.id);return;}
  if(k==='new'){ctEdit(null);return;}
  if(k==='cancel'){CT.ed=null;if(CT.doc&&CT.doc.doc&&CT.doc.doc.id){CT.view='doc';ctDraw();}else ctLoad();return;}
  if(k==='pick'){ctPick(b.dataset.v);return;}
  if(k==='xadd'){ctXEdit(-1);return;}
  if(k==='xedit'){ctXEdit(+b.dataset.i);return;}
  if(k==='sk'){ctEdKeep();CT.ed.steps[+b.dataset.i].kind=b.dataset.v;ctEdDraw();return;}
  if(k==='sup'){ctEdKeep();const i=+b.dataset.i,S=CT.ed.steps;if(i>0){[S[i-1],S[i]]=[S[i],S[i-1]];}ctEdDraw();return;}
  if(k==='sdel'){ctEdKeep();CT.ed.steps.splice(+b.dataset.i,1);ctEdDraw();return;}
  if(k==='ccdel'){ctEdKeep();CT.ed.cc.splice(+b.dataset.i,1);ctEdDraw();return;}
  if(k==='fdel'){ctEdKeep();const E=CT.ed,id=b.dataset.id;if(E.nf.some(f=>f.id===id)){E.nf=E.nf.filter(f=>f.id!==id);gApi('POST',`gw/files/${gE(id)}/del`,{});ctEdDraw();return;}
    const r=await gApi('POST',`ctr/docs/${gE(E.id)}/files/${gE(id)}/del`,{});if(r.ok)E.files=E.files.filter(f=>f.id!==id);else $('ctEm').textContent=r.err||'삭제하지 못했습니다.';ctEdDraw();return;}
  if(k==='esave'){ctSave();return;}
  ctAct(k);});
document.addEventListener('click',e=>{const c=e.target.closest('[data-cte] .wkpick');if(!c||!CT.ed)return;ctEdKeep();const k=c.closest('[data-cte]').dataset.cte;if(k==='kind')CT.ed.kind=tx('ct.ki.'+c.dataset.v);if(k==='ccy')CT.ed.ccy=c.dataset.v;ctEdDraw();});
document.addEventListener('change',e=>{if(e.target.id==='ctFile'&&e.target.files.length)ctUpload([...e.target.files]);});
document.addEventListener('input',e=>{if(e.target.id==='ctQ'){CT.q=e.target.value;clearTimeout(CT.qt);CT.qt=setTimeout(ctLoad,250);}});
window.__ct={CT,ctOpen,ctDoc};   // 시험용
