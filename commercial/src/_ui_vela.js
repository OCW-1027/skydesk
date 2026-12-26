/* ═════════ 3.138.0 G6: 시연(벨라에어) 화면 표시 — 실제 항공사 공개 시간표로 움직이는 화면을 가상 항공사로 바꿔 보임(자료는 그대로)
   항공사 이름 → 벨라에어(영어 Vela Air) · 편명 TW → VL · 항공사 코드 TW / TWB → VL / VLA · 자사 기단 등록부호 HL → VL-
   시연 모드(SD_DEMO)에서만. 입력 칸 · 편집기 안의 글자는 바꾸지 않음 ═════════ */
{const w=document.getElementById('lgDemoW');if(w)w.hidden=!window.SD_DEMO_OK;}   /* 3.157.1: 공개 시연이 닫혀 있으면 단추를 보이지 않음 */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#lgDemo')&&window.SD_DEMO_OK){try{sessionStorage.setItem('sdVela','1');}catch(_){}location.reload();}});
(function(){const CO=typeof SD_CO!=='undefined'&&SD_CO?SD_CO:null;if(!window.SD_DEMO&&!CO)return;   /* 3.179.0: 회사 자료가 가상 항공사인 사이트(liberaura-works-vela)도 같은 바꿔 보임 */
  const en=typeof SDL!=='undefined'&&SDL.lang==='en',NM=en?'Vela Air':'벨라에어';
  let REG=null;const regs=()=>{if(REG)return REG;try{const T=typeof DB!=='undefined'&&DB&&DB.tails;if(!T)return new Set();REG=new Set(T.map(t=>t.id).filter(x=>/^HL\d{4}$/.test(x)));}catch(e){return new Set();}return REG;};
  const R=[[/트리니티\s?항공|티웨이\s?항공|트리니티/g,NM],[/Trinity Air(?:lines|ways)?|T'way Air|Trinity/g,'Vela Air'],[/\bTWB\b/g,'VLA'],[/\bTW(\s?\d{1,4}[A-Z]?)\b/g,'VL$1'],[/\bTW\b/g,'VL'],
    ...(CO&&!window.SD_DEMO?[]:[[/\bHL(\d{4})\b/g,(m,d)=>regs().size&&!regs().has(m)?m:'VL-'+d]])];
  const fix=s=>{if(!s||!/[트티TH]/.test(s))return null;let v=s;for(const [re,to] of R)v=v.replace(re,to);return v===s?null:v;};
  const SKIP='input,textarea,select,[contenteditable],script,style,.wkrich,.mgtx'+(CO&&!window.SD_DEMO?',#pSup,#pMkt':'');   /* 3.185.2: 가상 항공사 사이트의 시장 화면(공급 동향 · 시장 분석)은 실제 항공사 통계라 이름을 바꾸지 않음 */
  const node=n=>{if(n.nodeType===3){const e=n.parentElement;if(!e||e.closest(SKIP))return;const v=fix(n.data);if(v!=null)n.data=v;return;}
    if(n.nodeType!==1||n.closest(SKIP))return;
    for(const k of ['title','aria-label','placeholder']){const a=n.getAttribute&&n.getAttribute(k);const v=fix(a);if(v!=null)n.setAttribute(k,v);}
    const w=document.createTreeWalker(n,5,{acceptNode:c=>c.nodeType===1&&c.matches(SKIP)?2:1});
    for(let c;c=w.nextNode();){if(c.nodeType===3){const v=fix(c.data);if(v!=null)c.data=v;}else for(const k of ['title','aria-label']){const a=c.getAttribute(k),v=fix(a);if(v!=null)c.setAttribute(k,v);}}};
  window.__vela={fix};
  const go=()=>{node(document.body);if(window.SD_DEMO)document.title=(en?'Demo · ':'시연 · ')+document.title.replace(/^(시연|Demo) · /,'');
    const q=new Set();let on=0;const flush=()=>{on=0;const L=[...q];q.clear();L.forEach(n=>{if(n.isConnected)node(n);});};
    new MutationObserver(M=>{for(const m of M){if(m.type==='characterData')q.add(m.target);else if(m.type==='attributes')q.add(m.target);else m.addedNodes.forEach(n=>q.add(n));}if(!on){on=1;queueMicrotask(flush);}})
      .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label']});
    const abr=document.querySelector('.abr');if(abr&&!document.getElementById('demoChip')){const c=document.createElement('span');c.id='demoChip';c.className='demochip';c.setAttribute('data-noi18n','');
      if(!window.SD_DEMO){c.innerHTML=`<b>${en?'Demo':'시연'}</b><span class="dct">${en?'Vela Air (fictional)':'가상 항공사 벨라에어'}</span>`;abr.insertBefore(c,abr.firstChild);try{window.__hdrFit&&window.__hdrFit();}catch(e){}return;}
      c.innerHTML=`<b>${en?'Demo':'시연'}</b>${en?'<span class="dcname">Vela Air<span class="dct"> (fictional) · not saved</span></span>':'<span class="dct">가상 항공사 벨라에어 · 저장되지 않음</span>'}<button type="button">${en?'End demo':'시연 종료'}</button>`;
      c.querySelector('button').addEventListener('click',()=>window.__demo&&window.__demo.end());abr.insertBefore(c,abr.firstChild);
      /* 3.146.3 → 3.146.5(GPT B3.diff: 칩 실측 · 메뉴를 다음 줄로) → 3.146.6: 접는 일은 아래 「위 줄 맞춤」(시연 · 일반 공통)이 함 */
      try{window.__hdrFit&&window.__hdrFit();}catch(e){}}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
/* 3.146.6 위 줄 맞춤(시연 · 일반 공통): 오른쪽 단추 묶음(.abr)의 내용이 넘쳐 위 메뉴(#grps)를 가리면 차례로 접음
   ① 시연 칩 설명 ② 계정 옆 부서 이름 ③ 메뉴 짧은 이름(영어 화면) ④ 시연 칩 「시연」 글자 ⑤ 메뉴 단추 좌우 여백 ⑥ 여백 더 + 글자 13px ⑦ 그래도 가리면 메뉴를 다음 줄로(GPT B3.diff의 dc3 — 시연이 아니면 body.hfw)
   넓어지면 다시 폄(매번 다 편 상태에서 다시 잼 → 떨림 없음). 묶음 상자가 아니라 그 안 단추들의 실제 위치를 잼 — 내용이 넘치면 상자 밖 왼쪽으로 삐져나오기 때문 */
(function(){let T=0;const HF=['hf1','hf2','hf3','hf4','hfw'];
  const fit=()=>{const abr=document.querySelector('.abr'),nav=document.getElementById('grps'),B=document.body;if(!abr||!nav||!B)return;const chip=document.getElementById('demoChip');
    HF.forEach(k=>B.classList.remove(k));if(chip)chip.classList.remove('dc1','dc2','dc3');if(!nav.offsetParent||innerWidth<=760)return;
    const hit=()=>{let R=0,top=1e9,bot=-1e9;for(const e of nav.children){if(!e.offsetParent)continue;const r=e.getBoundingClientRect();if(r.right>R)R=r.right;if(r.top<top)top=r.top;if(r.bottom>bot)bot=r.bottom;}
      for(const e of abr.children){if(!e.offsetParent)continue;const a=e.getBoundingClientRect();if(a.top<bot&&top<a.bottom&&a.left<R+8)return true;}return false;};
    const steps=[()=>chip&&chip.classList.add('dc1'),()=>B.classList.add('hf1'),()=>B.classList.add('hf2'),()=>chip&&chip.classList.add('dc2'),()=>B.classList.add('hf3'),()=>B.classList.add('hf4'),()=>chip?chip.classList.add('dc3'):B.classList.add('hfw')];
    for(const st of steps){if(!hit())break;st();}};
  const later=()=>{if(T)return;T=requestAnimationFrame(()=>{T=0;try{fit();}catch(e){}});};window.__hdrFit=later;
  const start=()=>{const abr=document.querySelector('.abr'),nav=document.getElementById('grps');if(!abr||!nav)return;addEventListener('resize',later);
    try{const ro=new ResizeObserver(later);ro.observe(nav);ro.observe(document.body);new MutationObserver(later).observe(abr,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});new MutationObserver(later).observe(nav,{childList:true,subtree:true});}catch(e){}later();setTimeout(later,1500);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
