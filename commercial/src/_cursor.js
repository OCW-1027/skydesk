/* 3.98.0 누를 수 있는 곳은 손가락 커서(사장님 12/17 「커서가 안 바뀌어 선택이 안 되는 줄 알았다」).
   버튼 · 칩 · 링크는 CSS로, 요소에 직접 붙인 클릭(onclick · addEventListener('click'))과 클릭을 위임받는 줄 · 카드는 마우스를 올릴 때 찾아서 표시 */
(function(){try{const P=Element.prototype,ae=P.addEventListener;P.addEventListener=function(t,f,o){if(t==='click')try{this.__sdck=1;}catch(e){}return ae.call(this,t,f,o);};}catch(e){}
  const SEL='tr[data-srt],tr[data-sagr],tr[data-rg],tr[data-pm],tr[data-pd],tr[data-gd],tr[data-id],tr[data-hm],tr[data-v],td.sfc,.hmrow,.prmgo,.prmitem,.gp,.lghub,[data-go],[data-tn],[data-rrk],[data-opt]';
  document.addEventListener('mouseover',e=>{let el=e.target;for(let n=0;el&&el.nodeType===1&&n<8;n++,el=el.parentElement){if(el===document.body)return;if(el.__sdcp)return;
    if(/^(INPUT|TEXTAREA)$/.test(el.tagName)||el.isContentEditable)return;const sel=el.matches&&el.matches(SEL);if(sel||((el.onclick||el.__sdck)&&!/^(DIALOG|SECTION|MAIN|FORM|TABLE|TBODY|UL|NAV)$/.test(el.tagName)&&(r=>r.width*r.height<120000)(el.getBoundingClientRect()))){if(!el.disabled&&getComputedStyle(el).cursor==='auto'){el.style.cursor='pointer';}el.__sdcp=1;return;}}},true);})();
