/* ── 3.205.0 입장 코드(권한 관리 → 운영) — 상담 상대에게 줄 코드의 발급 · 사용 중지 · 삭제와 안내문. 코드는 발급한 때 한 번만 표시(서버에는 지문만 저장) ── */
const GT={L:null,now:0,f:{co:'',sys:'works',days:14},nw:null,lang:'',msg:'',busy:0,open:''};
const GT_SYS={works:['Works','Works'],revenue:['Revenue','Revenue'],all:['Works · Revenue','Works and Revenue']};
const gtD=(t,l)=>new Intl.DateTimeFormat(l||(SDL.lang==='en'?'en-GB':'ko-KR'),{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(t));
const gtUrl=s=>location.origin+(s==='revenue'?'/revenue/':'/');
const gtL=()=>GT.lang||(SDL.lang==='en'?'en':'ko'),gtFic=(l,N)=>!/vela|localhost/.test(location.hostname)&&N.sys!=='revenue'?'':l==='ja'?'画面のデータはすべて架空のものです。':l==='en'?' All data shown is fictional.':' 화면의 자료는 모두 가상 자료입니다.';   /* 시연 사이트일 때만 */
function gtNote(N,l){const u=N.sys==='all'?[gtUrl('works'),gtUrl('revenue')]:[gtUrl(N.sys)],nm=N.sys==='revenue'?'Liberaura Revenue':N.sys==='all'?'Liberaura Works · Revenue':'Liberaura Works',z=Intl.DateTimeFormat().resolvedOptions().timeZone||'',ad=u.join('\n'),x=gtD(N.exp,l==='ja'?'ja-JP':l==='en'?'en-GB':'ko-KR')+(z?` (${z})`:'');
  return l==='ja'?`${N.co} ご担当者様\n\n${nm} のデモサイトをご案内いたします。\n\nアドレス: ${ad}\n入場コード: ${N.code}\n有効期限: ${x}\n\nアドレスを開き、入場コードを入力すると画面が表示されます。${gtFic(l,N)}\nコードは貴社内でのみご使用ください。\nお問い合わせ: contact@ac-note.com`
   :l==='en'?`Dear ${N.co} team,\n\nHere is your access to the ${nm} demo site.\n\nAddress: ${ad}\nAccess code: ${N.code}\nValid until: ${x}\n\nOpen the address and enter the access code.${gtFic(l,N)}\nPlease use the code only within your company.\nContact: contact@ac-note.com`
   :`${N.co} 담당자님께\n\n${nm} 시연 사이트를 안내해 드립니다.\n\n주소: ${ad}\n입장 코드: ${N.code}\n유효 기간: ${x}까지\n\n주소를 열고 입장 코드를 입력하면 화면이 표시됩니다.${gtFic(l,N)}\n코드는 귀사 안에서만 사용해 주세요.\n문의: contact@ac-note.com`;}
async function gtLoad(){const r=await gApi('GET','admin/gate');if(r.ok){GT.L=r.codes||[];GT.now=r.now||Date.now();}else{GT.L=GT.L||[];GT.msg=r.err||tL('불러오지 못했습니다.','Could not load.');}}
async function acGateDraw(){const el=$('acMain');if(!el)return;$('acTtl').textContent=tL('권한 관리 — 입장 코드','Access Control — Access codes');$('acBar').innerHTML='';
  if(!GT.L){el.innerHTML=`<p class="msg">${tL('불러오는 중입니다…','Loading…')}</p>`;await gtLoad();if(AC.view!=='gate')return;}
  const F=GT.f,N=GT.nw,t=Date.now(),st=c=>c.off?['off',tL('사용 중지','Turned off')]:c.exp<=t?['exp',tL('기한 경과','Expired')]:['on',tL('사용 중','Active')];
  el.innerHTML=`<p class="msg">${tL('이 사이트는 로그인한 직원과 입장 코드를 입력한 상담 상대에게만 열립니다. 코드를 발급해 안내문과 함께 전달하세요. 사용을 중지하면 1분 안에 적용됩니다.','This site opens only for signed-in staff and for prospects who enter an access code. Issue a code and send it with the notice below. Turning a code off takes effect within a minute.')}</p>
  ${N?`<div class="scard" id="gtNew"><h4>${esc(N.co)} ${tL('입장 코드','access code')}</h4><p class="gtcode mono">${esc(N.code)}</p><p class="msg">${tL('코드는 이 화면에서만 확인할 수 있습니다. 다른 화면으로 이동하기 전에 안내문을 복사해 주세요.','The code is shown only here. Copy the notice before you leave this screen.')}</p>
   <div class="sfr">${[['ko','한국어'],['ja','日本語'],['en','English']].map(([k,v])=>`<button class="sch${gtL()===k?' on':''}" data-gt="lang" data-v="${k}" data-noi18n>${v}</button>`).join('')}</div>
   <textarea id="gtNote" class="gtnote" rows="12" readonly data-noi18n aria-label="${tL('안내문','Notice')}">${esc(gtNote(N,gtL()))}</textarea><div class="sfr"><button class="btn pri" data-gt="copy">${tL('안내문 복사','Copy notice')}</button><button class="btn" data-gt="copyc">${tL('코드만 복사','Copy code only')}</button></div></div>`:''}
  <div class="scard"><h4>${tL('입장 코드 발급','Issue an access code')}</h4>
   <div class="sfr"><span class="lb">${tL('회사 이름','Company')}</span><input id="gtCo" class="sisq" style="flex:1;max-width:420px" maxlength="60" value="${esc(F.co)}"></div>
   <div class="sfr"><span class="lb">${tL('시스템','System')}</span>${Object.entries(GT_SYS).map(([k,v])=>`<button class="sch${F.sys===k?' on':''}" data-gt="sys" data-v="${k}">${tL(v[0],v[1])}</button>`).join('')}</div>
   <div class="sfr"><span class="lb">${tL('유효 기간','Valid for')}</span>${[7,14,30].map(d=>`<button class="sch${+F.days===d?' on':''}" data-gt="days" data-v="${d}">${tL(d+'일',d+' days')}</button>`).join('')}<input id="gtDays" class="sisq" type="number" min="1" max="90" style="width:84px" value="${esc(String(F.days))}" aria-label="${tL('유효 기간(일)','Valid for (days)')}"><span class="msg">${tL('1 ~ 90일','1 to 90 days')}</span></div>
   <div class="sfr"><button class="btn pri" data-gt="new">${tL('발급','Issue')}</button>${GT.msg?`<span class="msg" role="status">${esc(GT.msg)}</span>`:''}</div></div>
  <div class="scard"><h4>${tL(`발급한 코드 ${GT.L.length}건`,`Issued codes: ${GT.L.length}`)}</h4>${GT.L.length?`<div class="gtl">${GT.L.map(c=>{const s=st(c);return `<div class="gtr"><div class="gtm"><b data-noi18n>${esc(c.co)}</b><span class="gts ${s[0]}">${s[1]}</span><span class="msg">${tL(GT_SYS[c.sys]?GT_SYS[c.sys][0]:'',GT_SYS[c.sys]?GT_SYS[c.sys][1]:'')}</span></div>
    <div class="msg">${tL(`유효 기간 ${gtD(c.exp)}까지`,`Valid until ${gtD(c.exp)}`)} · ${c.n?tL(`입장 ${c.n}회, 최근 ${gtD(c.last)}`,`${c.n} ${c.n===1?'entry':'entries'}, last ${gtD(c.last)}`):tL('입장 기록 없음','No entries yet')}</div>
    <div class="gta">${c.log&&c.log.length?`<button class="btn" data-gt="log" data-v="${c.id}" aria-expanded="${GT.open===c.id}">${tL('입장 기록','Entry log')}</button>`:''}${s[0]==='exp'?'':`<button class="btn" data-gt="${c.off?'on':'off'}" data-v="${c.id}">${c.off?tL('사용 재개','Turn on'):tL('사용 중지','Turn off')}</button>`}<button class="btn" data-gt="del" data-v="${c.id}">${tL('삭제','Delete')}</button></div>
    ${GT.open===c.id?`<div class="msg gtlog">${c.log.map(x=>`<span>${gtD(x)}</span>`).join('')}</div>`:''}</div>`;}).join('')}</div>`:`<p class="msg">${tL('발급한 코드가 없습니다.','No codes have been issued.')}</p>`}</div>`;}
document.addEventListener('input',e=>{if(e.target.id==='gtCo')GT.f.co=e.target.value;if(e.target.id==='gtDays'){GT.f.days=e.target.value;document.querySelectorAll('[data-gt=days]').forEach(b=>b.classList.toggle('on',b.dataset.v===e.target.value));}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-gt]');if(!b||!$('pAcl')||$('pAcl').hidden||GT.busy)return;const k=b.dataset.gt,v=b.dataset.v,F=GT.f;GT.msg='';
  if(k==='sys'||k==='days'){F[k]=k==='days'?+v:v;return acGateDraw();}
  if(k==='lang'){GT.lang=v;return acGateDraw();}
  if(k==='log'){GT.open=GT.open===v?'':v;return acGateDraw();}
  if(k==='copy'||k==='copyc'){const x=k==='copy'?gtNote(GT.nw,gtL()):GT.nw.code;try{await navigator.clipboard.writeText(x);b.textContent=tL('복사했습니다','Copied');}catch(_){const n=$('gtNote');n.focus();n.select();b.textContent=tL('선택된 글을 복사해 주세요','Copy the selected text');}return;}
  GT.busy=1;try{
    if(k==='new'){const d=Number(F.days);if(!F.co.trim()){GT.msg=tL('회사 이름을 입력해 주세요.','Enter the company name.');return;}if(!Number.isInteger(d)||d<1||d>90){GT.msg=tL('유효 기간은 1 ~ 90일로 입력해 주세요.','Enter 1 to 90 days.');return;}
      const r=await gApi('POST','admin/gate/new',{co:F.co.trim(),sys:F.sys,days:d});if(!r.ok){GT.msg=r.err||tL('발급하지 못했습니다.','Could not issue the code.');return;}GT.nw={co:F.co.trim(),sys:F.sys,code:r.code,exp:r.exp};F.co='';await gtLoad();return;}
    const c=(GT.L||[]).find(x=>x.id===v);if(!c)return;
    if(k==='off'&&!await ask(tL(`${c.co} 입장 코드의 사용을 중지하시겠습니까? 이 코드로 입장한 기기도 화면을 다시 열 수 없습니다.`,`Turn off the access code for ${c.co}? Devices that entered with it will no longer open the site.`)))return;
    if(k==='del'&&!await ask(tL(`${c.co} 입장 코드와 입장 기록을 삭제하시겠습니까?`,`Delete the access code and entry log for ${c.co}?`)))return;
    const r=await gApi('POST','admin/gate/'+k,{id:v});if(!r.ok)GT.msg=r.err||tL('처리하지 못했습니다.','Could not complete the action.');else if(k==='del'&&GT.open===v)GT.open='';await gtLoad();
  }finally{GT.busy=0;if(AC.view==='gate')acGateDraw();}});
