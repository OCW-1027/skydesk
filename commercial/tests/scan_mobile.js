(()=>{const out=[],seen=new Set(),vw=innerWidth;
 const vis=el=>{const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none')return false;return !!el.offsetParent||cs.position==='fixed';};
 const path=el=>{let s=el.tagName.toLowerCase();if(el.id)return s+'#'+el.id;if(el.className&&typeof el.className==='string')s+='.'+el.className.trim().split(/\s+/).slice(0,2).join('.');const p=el.parentElement;return (p&&p.id?'#'+p.id+'>':(p&&p.parentElement&&p.parentElement.id?'#'+p.parentElement.id+'>…>':''))+s;};
 const root=[...document.querySelectorAll('#entry,#dash')].find(x=>!x.hidden)||document.querySelector('section.page:not([hidden])')||document.body;
 const scope=[...document.querySelectorAll('header, nav, .subnav')].filter(x=>!root.contains(x)),SC=scope.concat([root]);
 const add=(k,el,t)=>{const key=k+path(el)+t;if(seen.has(key))return;seen.add(key);out.push({k,p:path(el),t});};
 // 1 단어 중간 줄바꿈 · 짧은 라벨 줄바꿈
 const lines=el=>{const rg=document.createRange();const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let tops=[],mid=0,prevTop=null,prevCh='';let n;
   while(n=tw.nextNode()){const s=n.textContent;for(let i=0;i<s.length;i++){if(!s[i].trim()){prevCh=' ';continue;}rg.setStart(n,i);rg.setEnd(n,i+1);const r=rg.getClientRects()[0];if(!r)continue;const t=Math.round(r.top);
     if(prevTop!==null&&t>prevTop+3){tops.push(t);if(prevCh!==' '&&!/[·(\/,~\-–]/.test(prevCh)&&!/[()\s]/.test(s[i]))mid++;}prevTop=t;prevCh=s[i];}}
   return {n:tops.length+1,mid};};
 for(const sc of SC)for(const el of sc.querySelectorAll('button,th,label,.fld>span,a,summary,.kpi *,.kp *,legend,h3,h4,select,option')){
   if(!vis(el))continue;const tx=(el.innerText||'').trim();if(!tx||tx.length>28||tx.includes('\n'))continue;if(el.children.length>3)continue;
   const L=lines(el);if(L.n>1&&(L.mid||(tx.length<=10&&!(el.tagName==='TH'&&/[\s(]/.test(tx)&&L.n<=2))))add(L.mid?'단어중간줄바꿈':'짧은라벨줄바꿈',el,tx);}
 // 2 말줄임 · 잘림
 for(const sc of SC)for(const el of sc.querySelectorAll('*')){if(!vis(el)||el.children.length>2)continue;const cs=getComputedStyle(el);const tx=(el.innerText||'').trim();if(!tx)continue;
   if(cs.textOverflow==='ellipsis'&&el.scrollWidth>el.clientWidth+1)add('말줄임',el,tx.slice(0,40));
   else if(el.tagName!=='SELECT'&&(cs.overflowX==='hidden'||cs.overflow==='hidden')&&el.scrollWidth>el.clientWidth+2&&el.children.length===0)add('잘림',el,tx.slice(0,40));}
 // 3 화면 밖으로 넘침
 if(document.documentElement.scrollWidth>vw+1){for(const el of root.querySelectorAll('*')){const r=el.getBoundingClientRect();if(r.right>vw+2&&vis(el)){let p=el.parentElement,inScroll=false;while(p&&p!==document.body){const c=getComputedStyle(p);if(/auto|scroll|hidden/.test(c.overflowX)){inScroll=true;break;}p=p.parentElement;}if(!inScroll){add('화면넘침',el,(el.innerText||'').trim().slice(0,30)+' r='+Math.round(r.right));if(out.length>60)break;}}}}
 // 4 작은 스크롤 상자 · 안쪽 스크롤 함정
 for(const el of root.querySelectorAll('*')){if(!vis(el))continue;const cs=getComputedStyle(el);
   if(/auto|scroll/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+4&&el.clientHeight<160&&el.tagName!=='TEXTAREA'&&el.tagName!=='SELECT')add('작은세로스크롤',el,'h='+el.clientHeight+' sh='+el.scrollHeight);
   if(cs.overflowY==='hidden'&&el.scrollHeight>el.clientHeight+8&&el.clientHeight>30&&!/seg|tabs|chip/.test(el.className))add('세로잘림',el,'h='+el.clientHeight+' sh='+el.scrollHeight);}
 // 5 입력 칸이 좁아 값이 잘림
 for(const el of root.querySelectorAll('input[type=text],input:not([type]),input[type=number]')){if(!vis(el)||!el.value)continue;if(el.scrollWidth>el.clientWidth+2&&el.value.length<14)add('입력값잘림',el,el.value);}
 // 6 좁은 칸에서 글자가 세로로 쌓임(한 줄에 1~3글자)
 for(const el of root.querySelectorAll('span,td,b,i,small,div,p')){if(!vis(el)||el.children.length>1)continue;const tx=(el.innerText||'').trim();if(!tx||tx.length<3||tx.length>40||tx.includes('\n'))continue;const r=el.getBoundingClientRect(),lh=parseFloat(getComputedStyle(el).fontSize)*1.2;if(r.height>lh*2.6&&r.width<lh*3.2&&lines(el).n>=3)add('세로쌓임',el,tx.slice(0,20)+' w='+Math.round(r.width));}
 // 7 옆 스크롤이 생기는 표(참고 — 표 폭 > 상자 폭)
 const hs=[];for(const el of root.querySelectorAll('.tscroll,.tw,.twrap')){if(!vis(el))continue;const d=el.scrollWidth-el.clientWidth;if(d>6)hs.push((el.id||el.parentElement&&el.parentElement.id||path(el))+':'+d);}
 // 8 그림(svg) 축 글자 겹침 — 같은 높이 글자끼리 가로로 겹치면
 for(const sv of root.querySelectorAll('svg')){if(!vis(sv))continue;const R=[...sv.querySelectorAll('text')].map(t=>t.getBoundingClientRect()).filter(r=>r.width>0);const by={};R.forEach(r=>{const k=Math.round(r.top/3);(by[k]=by[k]||[]).push(r);});let hit=0;for(const k in by){const a=by[k].sort((x,y)=>x.left-y.left);for(let i=1;i<a.length;i++)if(a[i].left<a[i-1].right-2)hit++;}if(hit)add('그림글자겹침',sv,(sv.closest('[id]')||{}).id+' '+hit+'곳');}
 return {ov:document.documentElement.scrollWidth-vw,out,hs};})()
