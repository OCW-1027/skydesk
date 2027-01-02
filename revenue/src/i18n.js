/* SkyDesk Revenue — 화면 언어(v0.10.0): 한국어(원문) · English
   화면 함수는 한국어로 그린다. 영어를 고르면 그려진 화면의 글자(본문 · 단추 · 안내 · 툴팁 · 입력 안내)를 사전(src/i18n_en.js)으로 바꾼다.
   - 계산 · 저장 · 검사는 언어와 무관(같은 엔진). 사전에 없는 문구는 한국어 그대로 둔다(단계별 번역).
   - 사전 열쇠: 숫자를 #으로 바꾼 문구(예: 「전체 #건」 → 「All #」). 번역문의 #에 원문 숫자를 차례로 넣는다.
   - 언어 선택: 주소의 ?lang=en · ?lang=ko, 또는 상단 단추(이 브라우저에 기억). 고른 적이 없으면 첫 로그인 화면에서 고른 언어(sdGateL) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,LS='sdr-lang';
const qs=new URLSearchParams(location.search).get('lang');
let lang='ko';try{lang=qs==='en'||qs==='ko'?qs:((localStorage.getItem(LS)||localStorage.getItem('sdGateL'))==='en'?'en':'ko');if(qs)localStorage.setItem(LS,qs);}catch(e){if(qs==='en')lang='en';}
RV.LANG=lang;U.lang=()=>lang;
const EN=window.RV_EN||{},NM=window.RV_EN_NM||{},HAN=/[가-힣]/,NUM=/\d[\d,.]*/g,miss=new Set();U.i18nMiss=miss;
const SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:1,PRE:1};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DWE={'월':'Mon','화':'Tue','수':'Wed','목':'Thu','금':'Fri','토':'Sat','일':'Sun'},DWF={'월':'Monday','화':'Tuesday','수':'Wednesday','목':'Thursday','금':'Friday','토':'Saturday','일':'Sunday'};
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),NMRX=Object.keys(NM).length?new RegExp(Object.keys(NM).sort((a,b)=>b.length-a.length).map(esc).join('|'),'g'):null;
/* 금액 표기: 원 → ₩, 억 · 만 단위는 백만(M) · 십억(B) 단위로 */
const num=t=>Number(t.replace(/,/g,'').replace('−','-')),won=v=>{const a=Math.abs(v),sg=v<0?'−':'';if(a>=1e9){let t=(a/1e9).toFixed(a>=1e11?0:a>=1e10?1:2);if(t.indexOf('.')>=0)t=t.replace(/0+$/,'').replace(/\.$/,'');return sg+'₩'+t+'B';}/* 소수부의 끝자리 0만 지움(₩100B 유지, v0.10.3) */if(a>=1e6)return sg+'₩'+(a/1e6).toFixed(a>=1e8?0:1).replace(/\.0$/,'')+'M';return sg+'₩'+Math.round(a).toLocaleString('en-US');};
/* 자리(@)로 바꿀 것: 날짜 · 월 · 금액 · 요일 · 고유 이름 — 이 차례로 찾아 표시 문자로 두었다가, 마지막에 왼쪽부터 @로 바꾸고 값을 쌓는다 */
const SLOT=[[/(\d{4})년 (\d{1,2})월 (\d{1,2})일/g,(m,y,mo,d)=>MON[mo-1]+' '+d+', '+y],[/(\d{4})년 (\d{1,2})월/g,(m,y,mo)=>MON[mo-1]+' '+y],[/(?<![\d,.])(\d{1,2})월(?![가-힣])/g,(m,mo)=>MON[mo-1]||m],
  [/([−-]?\d[\d,]*(?:\.\d+)?)억 원/g,(m,n)=>won(num(n)*1e8)],[/([−-]?\d[\d,]*(?:\.\d+)?)만 원/g,(m,n)=>won(num(n)*1e4)],[/([−-]?\d[\d,]*(?:\.\d+)?)억(?![가-힣])/g,(m,n)=>won(num(n)*1e8)],
  [/([−-]?\d[\d,]*(?:\.\d+)?)원(?![가-힣])/g,(m,n)=>(n[0]==='−'||n[0]==='-'?'−':'')+'₩'+n.replace(/^[−-]/,'')],[/\((월|화|수|목|금|토|일)\)/g,(m,d)=>'('+DWE[d]+')'],[/(월|화|수|목|금|토|일)요일/g,(m,d)=>DWF[d]],
  [/(KRW|JPY|CNY|THB|USD|SGD|AUD|EUR|VND) ([−-]?\d[\d,.]*)/g,(m,c,n)=>c+' '+n],[/(?<![\d,.])([−-]?\d[\d,.]*) (KRW|JPY|CNY|THB|USD|SGD|AUD|EUR|VND)(?![A-Za-z])/g,(m,n,c)=>n+' '+c],[/「(Liberaura_Revenue_[^」]+)」/g,(m,f)=>'「'+f+'」'],[/(?<![A-Za-z])([A-Z])등급/g,(m,c)=>'Class '+c],[/(?<![가-힣A-Za-z])등급 ([A-Z](?: · [A-Z])*)(?![A-Za-z0-9])/g,(m,c)=>'Class '+c],[/(?<=예약 )([A-Z0-9]{6})(?![A-Z0-9])/g,m=>m]];
const AT='',MK0=0xE100;
const prep=(s,q)=>{const vals=[],mk=v=>{vals.push(v);return String.fromCharCode(MK0+vals.length-1);};let t=s.replace(/@/g,AT),bad=0;
  /* q: 「 」 안의 말을 먼저 옮겨 자리(@)로 — 메뉴 이름 등이 바뀌는 알림 문구(v0.10.4) */
  if(q)t=t.replace(/「([^「」]+)」/g,(m,x)=>{const y=HAN.test(x)?tr(x):x;if(y==null)bad=1;return mk('「'+(y==null?x:y.trim())+'」');});if(bad)return null;
  for(const [rx,f] of SLOT)t=t.replace(rx,(...a)=>mk(f(...a)));if(NMRX)t=t.replace(NMRX,m=>mk(NM[m]));
  const sl=[];t=t.replace(/[-]/g,c=>{sl.push(vals[c.charCodeAt(0)-MK0]);return '@';});return {t,sl};};
const cache=new Map();
/* v0.20.23(R61-02): 값이 정확히 1이면 바로 뒤의 복수 명사(앞에 꾸밈말 세 낱말까지)를 단수로 — 1 day · 1 unregistered number. 11 · 21 · 1.5 · 범위(0–1 days)는 그대로 */
const NPL='ADMs|ACMs|days|months|weeks|hours|yrs|times|tickets|sales(?! (?:[a-z-]+ )?(?:reports|rows|records|units|items|files))|flights|rows|items|coupons|results|batches|checks|records|columns|departments|divisions|digits|mismatches|cases|countries|reports|seats|roles|numbers|chargebacks|findings|disputes|corrections|users|conflicts|units|violations|exceptions|steps|vouchers|videos|approvals|differences|under-remittances|parties|entries|sellers|segments|files|periods|accounts|requests|documents';
const NPR=new RegExp('^((?: (?!(?:of|or|and|in|on|to|if|is|as|the|more|per|for|with|by|from|at)\\b)[A-Za-z][A-Za-z\\/-]*| \\/){0,4}? )('+NPL+')(?![\\w-])( (?:are|have|were|need)(?!\\w))?'),VRB={are:'is',have:'has',were:'was',need:'needs'};
const sg1=w=>/(?:parties|countries|entries)$/.test(w)?w.slice(0,-3)+'y':/(?:batches|mismatches)$/.test(w)?w.slice(0,-2):w.slice(0,-1);
/* v0.20.24: 한 문장에 1이 여러 번 나와도 앞에서부터 하나씩(이전: 두 번째 1 뒤에 안쪽 표시 문자가 남았음) */
const ONE=/(?:^|(?<![~–] )(?<![\w#.,\-–−~:\/]))1(?= [A-Za-z])/,sing=s=>{let o='',r=s,m;while((m=r.match(ONE))){const i=m.index+m[0].length;o+=r.slice(0,i);r=r.slice(i);const q=r.replace(NPR,(x,a,w,v)=>a+sg1(w)+(v?' '+VRB[v.trim()]:''));r=q===r?q.replace(/^ need(?= review)/,' needs'):q;}return o+r;};
/* 번역문의 # · @는 차례대로, #{n} · @{n}은 원문의 n번째 값(어순이 바뀔 때) */
/* v0.20.23: 다른 해의 날짜는 연도까지(2027-01-02), 올해 날짜는 월 · 일만(01-02) 보임 — 사전에 한쪽 모양만 있어도 찾도록 날짜를 한 모양(#-#)으로 맞춘 사전 */
const DNUM=/\d{4}-\d{2}(?=-\d{2}(?!\d))|\d[\d,.]*/g,DK=x=>x.split('#-#-#').join('#-#');let DEN=null;
const byDate=k=>{if(!DEN){DEN=new Map();for(const x of Object.keys(EN))if(x.indexOf('#-#')>=0&&!(x.indexOf('#-#-#')>=0&&/#\{/.test(EN[x]))){const y=DK(x);if(!DEN.has(y)||x===y)DEN.set(y,DK(EN[x]));}}return DEN.get(k);};
const one=(s,q)=>{const p=prep(s,q);if(!p)return null;const {t,sl}=p,k=t.replace(NUM,'#');let e=EN[k],nr=NUM;if(e==null&&/\d-\d\d/.test(t)){e=byDate(t.replace(DNUM,'#'));if(e!=null)nr=DNUM;}if(e==null){if(HAN.test(t))return null;e=k;}
  const ns=t.match(nr)||[];let n=0,a=0;return e.replace(/([#@])(?:\{(\d+)\})?/g,(x,c,q)=>c==='#'?(q?(ns[q-1]!=null?ns[q-1]:'#'):(ns[n++]!=null?ns[n-1]:'#')):(q?(sl[q-1]!=null?sl[q-1]:'@'):(sl[a++]!=null?sl[a-1]:'@'))).split(AT).join('@');};
const tr=raw=>{if(!raw||!HAN.test(raw))return null;if(cache.has(raw))return cache.get(raw);const m=raw.match(/^(\s*)([\s\S]*?)(\s*)$/),s=m[2];let r=one(s);
  if(r==null)for(const sep of [' · ',' — ',' / ',', ']){if(s.indexOf(sep)<0)continue;const ps=s.split(sep),t=ps.map(p=>HAN.test(p)?one(p):p);if(t.every(x=>x!=null)){r=t.join(sep);break;}}
  if(r==null&&s.indexOf('「')>=0)r=one(s,1);
  /* v0.20.23: 여러 문장이 이어진 글은 문장마다 옮김(거래 상세의 처리 이력 · 안내 — 문장 조합이 거래마다 다름). 「 」 · ( ) 안에서는 끊지 않음 */
  if(r==null){const cm=s.match(/^([^:「(]{1,20}): ([\s\S]+)$/);if(cm){const x=tr(cm[1])||(HAN.test(cm[1])?null:cm[1]),y=HAN.test(cm[2])?tr(cm[2]):cm[2];if(x!=null&&y!=null)r=x+': '+y;}}   /* 「이름: 값」 */
  if(r==null&&/\. \S/.test(s)){const ps=[];let d=0,b=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='「'||c==='(')d++;else if((c==='」'||c===')')&&d)d--;else if(c==='.'&&!d&&/[^\d]/.test(s[i-1]||'')&&(s[i+1]===' ')){ps.push(s.slice(b,i+1));b=i+2;}}if(b<s.length)ps.push(s.slice(b));
    if(ps.length>1){const t=ps.map(p=>HAN.test(p)?tr(p):p);if(t.every(x=>x!=null))r=t.join(' ');}}
  if(r==null&&s.length>2&&s[s.length-1]==='.'&&!/[다오]\.$/.test(s)){const c=tr(s.slice(0,-1));if(c!=null)r=c+'.';}   /* 끝 마침표만 다른 짧은 말 */
  if(r==null){const pm=s.match(/^(·\s+)?([\s\S]*?)(\s+·)?$/);if((pm[1]||pm[3])&&pm[2]&&pm[2]!==s){const c=tr(pm[2]);if(c!=null)r=(pm[1]||'')+c.trim()+(pm[3]||'');}}   /* 앞뒤에 걸린 「·」는 떼고 옮김(v0.10.4) */
  if(r==null){miss.add(prep(s).t.replace(NUM,'#'));if(cache.size<20000)cache.set(raw,null);return null;}const out=m[1]+sing(r)+m[3];if(cache.size<20000)cache.set(raw,out);return out;};
U.tr=s=>tr(s)||s;
/* v0.20.22(R60-03): 같은 한국어라도 단추(하는 일)와 상태(된 일)는 영어가 다름 — 사전의 「btn:문구」는 처리 단추, 「st:문구」는 상태 표시 · 상태 고르기 단추에서 먼저 찾음 */
const trn=n=>{const s=n.nodeValue;if(!s||!HAN.test(s))return null;const p=n.parentElement,b=p&&p.closest('button,a.btn'),c=b?(b.dataset.act==='set'?'st:':'btn:'):p&&p.closest('.pill,.stl')?'st:':'',k=s.trim();
  /* v0.20.24(R62-04): 「303편」은 편수(303 flights)와 편명(Flight 303)이 같은 말 — 편명을 적는 자리(data-flt)에서는 편명으로 */
  if(p&&p.closest('[data-flt]')){const f=k.match(/^(\d+(?: · \d+)*)편$/);if(f)return s.replace(k,()=>(f[1].indexOf('·')>=0?'Flights ':'Flight ')+f[1]);}
  if(c&&Object.prototype.hasOwnProperty.call(EN,c+k))return s.replace(k,()=>EN[c+k]);
  /* v0.23.4: 자리에 따라 영어가 다른 말 — 표 머리말(th:) · 단위(em:) · 권한(pm:) · 사용자 수(us:) */
  const x=p&&(p.closest('[data-perm],.pm')?'pm:':p.closest('[data-us]')?'us:':p.nodeName==='TH'?'th:':p.nodeName==='EM'?'em:':'');if(x){const e=EN[x+k.replace(NUM,'#')];if(e!=null){const v=k.match(NUM)||[];let i=0;return s.replace(k,()=>e.replace(/#/g,()=>v[i++]));}}
  return tr(s);};
const atr=(n,a,v)=>{const x=a==='data-l'?'th:':a==='title'&&n.classList.contains('pm')?'pm:':'';return x&&EN[x+v]!=null?EN[x+v]:tr(v);};
const ATTR=['placeholder','aria-label','title','data-tip','alt','data-l'];        // data-l: 휴대폰 폭에서 칸마다 보이는 표 머리말(v0.14.1)
const node=n=>{if(n.nodeType===3){const p=n.parentNode;if(!p||SKIP[p.nodeName]||p.closest&&p.closest('[data-noi18n]'))return;const r=trn(n);if(r!=null&&r!==n.nodeValue)n.nodeValue=r;return;}
  if(n.nodeType!==1||SKIP[n.nodeName]||n.hasAttribute('data-noi18n'))return;
  /* data-tr: 굵은 글자 등으로 나뉜 한 문장 — 문장 전체를 한 번에 옮김(영어 어순) */
  if(n.querySelectorAll)for(const e of [n,...n.querySelectorAll('[data-tr]')]){if(!e.hasAttribute||!e.hasAttribute('data-tr'))continue;const r=tr(e.textContent);if(r!=null)e.textContent=r;}
  for(const a of ATTR){const v=n.getAttribute(a);if(v&&HAN.test(v)){const r=atr(n,a,v);if(r!=null&&r!==v)n.setAttribute(a,r);}}
  if(n.nodeName==='INPUT'&&(n.type==='submit'||n.type==='button')&&HAN.test(n.value)){const r=tr(n.value);if(r!=null)n.value=r;}
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:x=>x.nodeType===1&&(SKIP[x.nodeName]||x.hasAttribute('data-noi18n'))?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  let x=w.nextNode();while(x){if(x.nodeType===3){const r=trn(x);if(r!=null&&r!==x.nodeValue)x.nodeValue=r;}else for(const a of ATTR){const v=x.getAttribute(a);if(v&&HAN.test(v)){const r=atr(x,a,v);if(r!=null&&r!==v)x.setAttribute(a,r);}}x=w.nextNode();}};
U.i18nApply=()=>{if(lang!=='en')return;node(document.body);const t=tr(document.title);if(t)document.title=t;};
/* 언어 전환 단추(상단) */
const btn=()=>{const hd=document.querySelector('header.top');if(!hd||hd.querySelector('.lang'))return;const b=document.createElement('button');b.type='button';b.className='lang';b.setAttribute('data-noi18n','');b.setAttribute('data-act','lang');b.innerHTML=lang==='en'?'<span class="lf">한국어</span><span class="ls">KO</span>':'<span class="lf">English</span><span class="ls">EN</span>';b.setAttribute('aria-label',lang==='en'?'한국어로 보기':'View in English');hd.appendChild(b);};
U.ACT.lang=()=>{const to=lang==='en'?'ko':'en';try{localStorage.setItem(LS,to);}catch(e){}const u=new URL(location.href);u.searchParams.set('lang',to);location.replace(u.toString());};
btn();
if(lang==='en'){document.documentElement.lang='en';document.documentElement.classList.add('en');U.i18nApply();
  /* CSV 다운로드: 영어 화면에서는 머리행 · 글자 칸 · 파일 이름도 영어로(v0.10.4). 업로드 양식(authExport 등)은 U.dl을 쓰지 않으므로 그대로 */
  {const dl=U.dl,fn=n=>{const m=n.match(/^(.*?)(\.[a-z]+)?$/i);return m[1].split('_').map(p=>HAN.test(p)?U.tr(p).replace(/[\s·\/]+/g,'-').replace(/[^\w.-]/g,''):p).join('_')+(m[2]||'');};
   U.dl=(name,rows)=>dl(fn(name),rows.map(r=>r.map(c=>typeof c==='string'&&HAN.test(c)?U.tr(c):c)));}
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList'){m.addedNodes.forEach(node);if(m.target.nodeType===1&&m.target.childNodes.length===1&&m.target.firstChild.nodeType===3)node(m.target.firstChild);}else if(m.type==='attributes')node(m.target);else if(m.type==='characterData')node(m.target);}})
    .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:ATTR,characterData:true});}
})();
