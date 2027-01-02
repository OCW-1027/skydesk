/* v0.24.2 — 줄바꿈 다듬기(한 · 영). 글자는 그대로 두고 끊기는 자리만 정함
   ① 가운뎃점은 앞 낱말에 붙임(줄 맨 앞에 오지 않게) ② 한국어에서 괄호 · 낫표와 앞뒤 낱말 · 조사를 붙임(「보고(DSR)의」가 나뉘지 않게)
   점검: python3 tools/wrap_audit.py */
(()=>{
'use strict';
const RV=window.RV,U=window.UI;
const EN=RV.LANG==='en',NB='\u00a0',WJ='\u2060',HAN=/[가-힣]/;
const fx=s=>{s=s.replace(/ · /g,NB+'· ').replace(/−(?=[₩$€£¥฿\d])/g,'−'+WJ);if(!EN)s=s.replace(/([」)])(?=[가-힣])/g,'$1'+WJ).replace(/([가-힣A-Za-z0-9])\((?=\S)/g,'$1'+WJ+'(');return s;};
const SEL='p,li,dd,dt,small,h1,h2,h3,td,th,.lead,.note,.prob';
const DT=/^\s*(\d{4}-)?\d\d-\d\d( \([^)]{1,4}\))?(\s*~\s*(\d{4}-)?\d\d-\d\d)?\s*$/;
const one=t=>{const s=t.data;if(DT.test(s)&&t.parentElement&&t.parentElement.tagName==='TD'){t.parentElement.classList.add('dt1');return;}   /* 날짜 칸은 한 줄 */
  if(s.length<4||!(s.includes(' · ')||s.includes('−')||!EN&&/[」)(]/.test(s))||EN&&HAN.test(s))return;const e=t.parentElement;if(!e||!e.closest(SEL)||e.closest('script,style,textarea,svg,code,.lg-l,.lg-h'))return;const n=fx(s);if(n!==s)t.data=n;};
const node=n=>{if(n.nodeType===3)one(n);else if(n.nodeType===1){const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())one(t);}};
const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')one(m.target);else m.addedNodes.forEach(node);}});
for(const id of ['pg','sheet','login']){const el=document.getElementById(id);if(el){node(el);mo.observe(el,{childList:true,characterData:true,subtree:true});}}
U.plain=s=>String(s).replace(/\u00a0/g,' ').replace(/\u2060/g,'');   /* 화면 글자를 견주거나 옮길 때 */
document.addEventListener('copy',e=>{const s=String(getSelection());if(/[\u00a0\u2060]/.test(s)&&e.clipboardData&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')){e.clipboardData.setData('text/plain',U.plain(s));e.preventDefault();}});   /* 복사한 글에는 보통 빈칸으로 */
})();
