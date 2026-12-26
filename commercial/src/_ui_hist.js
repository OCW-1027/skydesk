/* ══════════ 3.51.1 화면 안 이동도 「뒤로」 기록에(사장님 12/14 — 승무원 스케줄 안에서 뒤로 누르면 바차트로 가 버림) ══════════
   화면(페이지) 이동은 histPush가 기록하고, 화면 안의 메뉴 · 상세 · 등록 화면 이동은 여기서 기록한다.
   SUBV[화면] = { get(): 지금 화면 안 위치를 나타내는 글(같으면 같은 위치), set(글): 그 위치로 되돌림 }.
   클릭 뒤 위치 글이 바뀌면 방문 기록을 한 칸 남긴다(sv). 뒤로 · 앞으로로 그 칸에 오면 set으로 되돌린다.
   새 화면을 만들면 여기에 한 줄 넣고, tests/shot168.py(뒤로 점검)에 그 화면을 넣는다. */
const SUBID={};
const subJ=o=>JSON.stringify(o);
const SUBV={
  crw:{get:()=>subJ({v:CW.view,sel:CW.view==='pd'?CW.sel:'',d0:CW.view==='pd'?CW.d0:0,give:CW.view==='give'?CW.give:''}),
    set:s=>{const o=JSON.parse(s);CW.view=o.v;if(o.v==='pd'){CW.sel=o.sel;CW.d0=o.d0;}if(o.v==='give')CW.give=o.give;CW.cand=null;CW.pos='';cwLoad();}},
  hrm:{get:()=>subJ({sel:HM.sel||'',join:!HM.sel&&!!HM.jn}),
    set:s=>{const o=JSON.parse(s);if(o.join){HM.jiss=null;hmJoin();return;}if(o.sel){HM.mv=null;hmCard(o.sel);return;}HM.sel='';HM.jn=null;const c=$('hmCard');if(c)c.innerHTML='<div class="gwempty"><p>왼쪽에서 직원을 선택하면 인사 카드와 발령을 관리할 수 있습니다.</p></div>';document.querySelectorAll('#hmRows .hmrow').forEach(b=>b.classList.remove('sel'));}},
  pay:{get:()=>subJ({v:PY.view,id:PY.view==='run'?SUBID.pay||'':''}),
    set:s=>{const o=JSON.parse(s);if(o.v==='run'&&o.id){pyRun(o.id);return;}PY.view=o.v;PY.cur=null;pyLoad();}},
  trn:{get:()=>subJ({v:TN.view,pu:TN.view==='pc'?TN.pu:'',c:TN.course||''}),
    set:s=>{const o=JSON.parse(s);TN.view=o.v;TN.pu=o.pu;TN.course=o.c;tnLoad();}},
  eln:{get:()=>subJ({v:ED.el.v,id:ED.el.v==='doc'&&ED.el.D?ED.el.D.el.id:ED.el.v==='who'&&ED.el.W?ED.el.W.el.id:''}),   // 시험 · 편집 중에는 뒤로 눌러도 목록으로(입력은 이어서 볼 수 있음)
    set:s=>{const o=JSON.parse(s);if(o.v==='doc'&&o.id){ED.el.v='';elDoc(o.id);return;}if(o.v==='who'&&o.id){elWho(o.id);return;}ED.el.v='list';elLoad();}},
  tsc:{get:()=>subJ({v:ED.ts.v}),set:s=>{const o=JSON.parse(s);ED.ts.v=o.v==='edit'&&!ED.ts.E?'ses':o.v;ED.ts.L?tsDraw():tsLoad();}},
  qlf:{get:()=>subJ({v:ED.ql.v,q:ED.ql.v==='q'?ED.ql.qid:'',id:ED.ql.v==='one'&&ED.ql.P?ED.ql.P.q.id:''}),set:s=>{const o=JSON.parse(s);if(o.v==='one'&&o.id){qfOne(o.id);return;}ED.ql.v=o.v==='edit'&&!ED.ql.E?'defs':o.v;if(o.q)ED.ql.qid=o.q;ED.ql.P=null;ED.ql.L?qfDraw():qfLoad();}},
  cert:{get:()=>subJ({v:CE.view,id:CE.view==='doc'?SUBID.cert||'':''}),
    set:s=>{const o=JSON.parse(s);if(o.v==='doc'&&o.id){ceDoc(o.id);return;}CE.view=o.v;CE.cur=null;ceLoad();}},
  bd:{get:()=>subJ({sel:BD.sel,v:BD.view,id:BD.view==='post'?SUBID.bd||'':BD.view==='edit'&&BD.ed?BD.ed.id||'':''}),
    set:async s=>{const o=JSON.parse(s);BD.sel=o.sel;   /* W511-04: 작성 화면도 복원(새 글 · 수정하던 글) */
      if(o.v==='edit'){if(o.id){await bdPost(o.id);if(BD.post)bdEdit(BD.post);}else{if(!BD.boards)await bdLoad();bdEdit(null);}return;}
      if(o.v==='post'&&o.id){bdPost(o.id);return;}BD.view=o.v==='res'?'list':o.v;BD.post=null;BD.ed=null;bdLoad();}},
  sv:{get:()=>subJ({b:SY.box,v:SY.view,id:SY.view==='doc'||SY.view==='res'?SUBID.sv||'':SY.view==='edit'&&SY.ed?SY.ed.id||'':''}),
    set:async s=>{const o=JSON.parse(s);SY.box=o.b;
      if(o.v==='edit'){if(o.id){await syDoc(o.id);if(SY.cur)syEdit(SY.cur);}else syEdit(null);return;}
      if((o.v==='doc'||o.v==='res')&&o.id){await syDoc(o.id);if(o.v==='res'&&SY.cur&&SY.cur.sv&&SY.cur.sv.id===o.id)syRes();return;}   /* W513-03: 결과 화면도 복원 */
      SY.view=o.v==='res'?'list':o.v;SY.cur=null;SY.ed=null;syLoad();}},
  ct:{get:()=>subJ({b:CT.box,v:CT.view,id:CT.view==='doc'?SUBID.ct||'':CT.view==='edit'&&CT.ed?CT.ed.id||'':''}),
    set:async s=>{const o=JSON.parse(s);CT.box=o.b;
      if(o.v==='edit'){if(o.id){await ctDoc(o.id);if(CT.doc)ctEdit(CT.doc);}else ctEdit(null);return;}
      if(o.v==='doc'&&o.id){ctDoc(o.id);return;}CT.view=o.v;CT.doc=null;CT.ed=null;ctLoad();}},
  rs:{get:()=>subJ({v:RS.view,sel:RS.sel||''}),
    set:s=>{const o=JSON.parse(s);RS.view=o.v;RS.sel=o.sel;rsLoad();}},
  gd:{get:()=>subJ({sp:GD.sp||'',box:GD.box||'',sel:GD.sel&&(gdWide()||($('gdPvM')&&!$('mgDlg').hidden))?GD.sel:''}),   // W511-05: 보관함(확인 필요 · 작성 중 · 폐지)도 따로
    set:async s=>{const o=JSON.parse(s);GD.sp=o.sp;const sel=o.sel;GD.sel='';if(o.box)await gdBox(o.box);else await gdLoad();if(sel)gdPage(sel);}},
  wk:{get:()=>subJ({b:GW.box,sel:GW.sel&&(gwWide()||($('gwPvM')&&!$('mgDlg').hidden))?GW.sel:''}),   // 휴대폰은 문서를 창으로 보여 줌 — 창이 닫혀 있으면 목록 위치
   
    set:s=>{const o=JSON.parse(s);GW.box=o.b;GW.sel='';GW.doc=null;try{gwSideSync();}catch(e){}Promise.resolve(gwLoad()).then(()=>{if(o.sel)gwDoc(o.sel);});}},
  rq:{get:()=>subJ({f:RQ.form&&RQ.st?RQ.form:''}),
    set:s=>{const o=JSON.parse(s);if(o.f){rqStart(o.f);return;}RQ.form='';RQ.st=null;rqPick();}},
  fm:{get:()=>subJ({v:FM.view,id:FM.view==='edit'&&FM.ed?FM.ed.id||'new':''}),
    set:s=>{const o=JSON.parse(s);if(o.v==='edit'){const f=(FM.rows||[]).find(x=>x.id===o.id);fmEdit(f||null);return;}FM.view='list';FM.ed=null;fmDraw();}},
  acl:{get:()=>subJ({sys:AC.sys,v:AC.view,u:AC.uid||''}),
    set:s=>{const o=JSON.parse(s);AC.sys=o.sys;AC.view=o.v;AC.uid=o.u;acDraw();}},
  og:{get:()=>subJ({sel:OG.sel||''}),
    set:s=>{const o=JSON.parse(s);if(o.sel)ogFocus(o.sel,'');else{OG.sel='';OG.hot='';ogList();}}}
};
/* 상세를 여는 함수가 받은 번호를 기억(화면 상태에는 번호가 남지 않는 곳) */
{const w=(f,pg)=>function(id){SUBID[pg]=id;return f.apply(this,arguments);};
  pyRun=w(pyRun,'pay');ceDoc=w(ceDoc,'cert');bdPost=w(bdPost,'bd');syDoc=w(syDoc,'sv');ctDoc=w(ctDoc,'ct');}
/* 기록 칸들(번호 → 칸) — 화면 안 「목록」 단추로 바로 앞 칸과 같은 위치가 되면 새 칸을 쌓지 않고 뒤로 간 것으로 침 */
const HLOG={};
/* 화면에 막 들어왔을 때: 불러오기가 끝난 뒤의 위치로 그 칸을 수정해 둠(새 칸을 쌓지 않음) */
function histSubFix(i){try{const c=history.state||{};if(!c.sd||c.i!==i||c.ov)return;const a=SUBV[c.pg];if(!a||c.pg!==curPage())return;const sv=a.get();if(c.sv===sv)return;const st=Object.assign({},c,{sv});history.replaceState(st,'');HIST.cur=st;HLOG[st.i]=st;}catch(e){}}
function histSubTick(pg0){if(!HIST.on||HIST.pop)return;if(HIST.bk&&Date.now()-HIST.bk<2000)return;   /* W551-04: 방금 「목록으로 돌아감」(history.back)을 했으면 그 이동이 끝날 때까지 기다림 — 클릭 직후 · 0.9초 뒤 두 번 살피다 두 번 뒤로 가 홈까지 가던 문제 */try{if(ovOpen(1).some(e=>!(e.id==='mgDlg'&&e.querySelector('.gwpvm'))))return;   /* 창(확인 · 인쇄 · 입력 창 등)이 떠 있으면 기록을 건드리지 않음 — 뒤로가 그 창을 닫아 버리지 않게(휴대폰 문서 창만 예외) */
  const pg=curPage(),a=SUBV[pg];if(!a||pg!==pg0)return;const sv=a.get(),c=history.state||{};if(!c.sd||c.root||c.pg!==pg||c.ov)return;
    if(c.sv==null){const st=Object.assign({},c,{sv});history.replaceState(st,'');HIST.cur=st;HLOG[st.i]=st;return;}if(c.sv===sv)return;
    const p=c.prv!=null?HLOG[c.prv]:null;if(p&&p.pg===pg&&!p.ov&&p.sv===sv){delete HDRAFT[c.i];HIST.bk=Date.now();HIST.skip=1;history.back();return;}   /* 3.122.0: 화면은 이미 앞 기록과 같음 — 기록만 한 칸 물림(그사이 뜬 확인 창을 popstate가 닫지 않게) */   /* 「목록」 · 저장 뒤 돌아가기 = 작성 끝 → 보관한 내용 버림 */
    histDraftSave(c);
    const st={sd:1,pg,ov:'',sv,i:++HIST.n,prv:c.i};history.pushState(st,'');HIST.cur=st;HLOG[st.i]=st;}catch(e){}}
/* 클릭 바로 뒤와 불러오기가 끝날 즈음 한 번 더 살핌(상세는 불러온 뒤에 위치가 정해지는 곳이 있음). 다른 화면으로 가는 클릭은 histPush가 맡음 */
document.addEventListener('click',e=>{if(!HIST.on||HIST.pop||!e.target.closest('section.page,#mgDlg'))return;const pg0=curPage();setTimeout(()=>histSubTick(pg0),0);setTimeout(()=>histSubTick(pg0),900);},true);
/* 뒤로 · 앞으로로 온 기록의 화면 안 위치로 되돌림 — ui.js의 popstate가 화면을 맞춘 뒤 부름 */
/* W513-02: 작성 화면(v=edit)을 떠날 때 쓰던 내용을 그 기록 칸에 잠시 보관 → 뒤로 · 앞으로로 돌아오면 다시 채움(저장 · 취소 뒤 다시 열면 새로) */
const HDRAFT={},isEd=sv=>{try{return JSON.parse(sv).v==='edit';}catch(e){return false;}};
const HSEC={sv:'pSy'},edFields=pg=>{const sec=document.getElementById(HSEC[pg]||'p'+pg[0].toUpperCase()+pg.slice(1));   /* W513-02: 설문 화면 영역은 pSy */return sec?[...sec.querySelectorAll('input:not([type=file]):not([type=search]):not([type=hidden]),textarea,select,[contenteditable=true]')].filter(x=>x.offsetParent||x.getClientRects().length):[];};
/* W514-04: 입력 칸 밖의 작성 상태(계약 참조자 · 서명 순서, 설문 질문 · 대상)는 화면마다 dget · dset로 함께 보관 */
const HDX={ct:{get:()=>{if(!CT.ed)return null;try{ctEdKeep();}catch(e){}return Object.assign({},CT.ed,{cc:[...CT.ed.cc],steps:CT.ed.steps.map(x=>Object.assign({},x))});},set:d=>{CT.ed=d;ctEdDraw();}},
  sv:{get:()=>{if(!SY.ed)return null;try{syEdKeep();}catch(e){}return JSON.parse(JSON.stringify(SY.ed));},set:d=>{SY.ed=d;syEdDraw();}}};
function histDraftSave(st){try{if(!st||!st.sv||!isEd(st.sv))return;const X=HDX[st.pg];HDRAFT[st.i]={x:X?X.get():null,f:edFields(st.pg).map(x=>x.isContentEditable?{h:x.innerHTML}:x.type==='checkbox'||x.type==='radio'?{c:x.checked}:{v:x.value})};}catch(e){}}
function histDraftLoad(st){try{const D=HDRAFT[st.i];if(!D)return;const X=HDX[st.pg];if(X&&D.x)X.set(D.x);const F=edFields(st.pg);if(F.length!==D.f.length)return;F.forEach((x,k)=>{const d=D.f[k];if('h' in d)x.innerHTML=d.h;else if('c' in d)x.checked=d.c;else x.value=d.v;});}catch(e){}}
function histSubRestore(s){try{const a=SUBV[s.pg];if(!a||s.sv==null||s.pg!==curPage())return;if(a.get()!==s.sv){const r=a.set(s.sv);if(isEd(s.sv))Promise.resolve(r).then(()=>setTimeout(()=>histDraftLoad(s),60));}}catch(e){console.error(e);}}
/* ui.js(바깥)의 histPush · popstate가 쓰도록 내보냄(이 파일은 블록 안에 들어감) */
Object.assign(window,{SUBV,HLOG,histSubFix,histSubRestore,histSubTick,histDraftSave,__curPage:()=>curPage()});
