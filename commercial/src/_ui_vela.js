/* ═════════ 3.138.0 G6: 시연(벨라에어) 화면 표시 — 실제 항공사 공개 시간표로 움직이는 화면을 가상 항공사로 바꿔 보임(자료는 그대로)
   항공사 이름 → 벨라에어(영어 Vela Air) · 편명 TW → VL · 항공사 코드 TW / TWB → VL / VLA · 자사 기단 등록부호 HL → VL-
   시연 모드(SD_DEMO)에서만. 입력 칸 · 편집기 안의 글자는 바꾸지 않음 ═════════ */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#lgDemo')){try{sessionStorage.setItem('sdVela','1');}catch(_){}location.reload();}});
(function(){if(!window.SD_DEMO)return;
  const en=typeof SDL!=='undefined'&&SDL.lang==='en',NM=en?'Vela Air':'벨라에어';
  let REG=null;const regs=()=>{if(REG)return REG;try{const T=typeof DB!=='undefined'&&DB&&DB.tails;if(!T)return new Set();REG=new Set(T.map(t=>t.id).filter(x=>/^HL\d{4}$/.test(x)));}catch(e){return new Set();}return REG;};
  const R=[[/트리니티\s?항공|티웨이\s?항공|트리니티/g,NM],[/Trinity Air(?:lines|ways)?|T'way Air|Trinity/g,'Vela Air'],[/\bTWB\b/g,'VLA'],[/\bTW(\s?\d{1,4}[A-Z]?)\b/g,'VL$1'],[/\bTW\b/g,'VL'],
    [/\bHL(\d{4})\b/g,(m,d)=>regs().size&&!regs().has(m)?m:'VL-'+d]];
  const fix=s=>{if(!s||!/[트티TH]/.test(s))return null;let v=s;for(const [re,to] of R)v=v.replace(re,to);return v===s?null:v;};
  const SKIP='input,textarea,select,[contenteditable],script,style,.wkrich,.mgtx';
  const node=n=>{if(n.nodeType===3){const e=n.parentElement;if(!e||e.closest(SKIP))return;const v=fix(n.data);if(v!=null)n.data=v;return;}
    if(n.nodeType!==1||n.closest(SKIP))return;
    for(const k of ['title','aria-label','placeholder']){const a=n.getAttribute&&n.getAttribute(k);const v=fix(a);if(v!=null)n.setAttribute(k,v);}
    const w=document.createTreeWalker(n,5,{acceptNode:c=>c.nodeType===1&&c.matches(SKIP)?2:1});
    for(let c;c=w.nextNode();){if(c.nodeType===3){const v=fix(c.data);if(v!=null)c.data=v;}else for(const k of ['title','aria-label']){const a=c.getAttribute(k),v=fix(a);if(v!=null)c.setAttribute(k,v);}}};
  window.__vela={fix};
  const go=()=>{node(document.body);document.title=(en?'Demo · ':'시연 · ')+document.title.replace(/^(시연|Demo) · /,'');
    const q=new Set();let on=0;const flush=()=>{on=0;const L=[...q];q.clear();L.forEach(n=>{if(n.isConnected)node(n);});};
    new MutationObserver(M=>{for(const m of M){if(m.type==='characterData')q.add(m.target);else if(m.type==='attributes')q.add(m.target);else m.addedNodes.forEach(n=>q.add(n));}if(!on){on=1;queueMicrotask(flush);}})
      .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label']});
    const abr=document.querySelector('.abr');if(abr&&!document.getElementById('demoChip')){const c=document.createElement('span');c.id='demoChip';c.className='demochip';c.setAttribute('data-noi18n','');
      c.innerHTML=`<b>${en?'Demo':'시연'}</b>${en?'<span class="dcname">Vela Air<span class="dct"> (fictional) · not saved</span></span>':'<span class="dct">가상 항공사 벨라에어 · 저장되지 않음</span>'}<button type="button">${en?'End demo':'시연 종료'}</button>`;
      c.querySelector('button').addEventListener('click',()=>window.__demo&&window.__demo.end());abr.insertBefore(c,abr.firstChild);
      /* 3.146.3: 위 메뉴를 가리지 않게 — 오른쪽 단추 묶음이 메뉴와 겹치면 설명을 접고, 그래도 겹치면 「시연」 글자도 접음(둘째 줄 오른쪽에 「시연 · 저장하지 않음」 표시가 따로 있음) */
      const nav=document.getElementById('grps');let fitT=0;
      const fit=()=>{
        c.classList.remove('dc1','dc2','dc3');
        if(!nav||!nav.offsetParent||innerWidth<=760)return;
        const hit=()=>{
          const a=c.getBoundingClientRect(),b=nav.getBoundingClientRect();
          return a.top<b.bottom&&b.top<a.bottom&&a.left<b.right+8;
        };
        for(const cls of ['dc1','dc2','dc3']){if(!hit())break;c.classList.add(cls);}
      };
      const later=()=>{if(fitT)return;fitT=requestAnimationFrame(()=>{fitT=0;fit();});};addEventListener('resize',later);try{const ro=new ResizeObserver(later);ro.observe(nav);[...abr.children].forEach(x=>{if(x!==c)ro.observe(x);});new MutationObserver(later).observe(abr,{childList:true});}catch(e){}later();setTimeout(later,1500);}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
