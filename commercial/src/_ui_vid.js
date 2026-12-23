/* ── 도움말 영상: 업무별 짧은 영상 14편(3.37.6, 2026-12-10). 도움말에서 바로 보기 ── */
// 영상 편 ↔ 도움말 장(여러 장). 파일은 배포 사이트 assets/help/ 에 두고 주소로 재생(PC 파일판도 인터넷이 되면 재생)
const VCH=[['1',"시작하기",["h-start", "h-screen", "h-todo"]],['2',"바차트 보기",["h-time", "h-bar"]],['3',"편 옮겨 보기 · 마이 바차트",["h-move", "h-view"]],['4',"AOG 대응안",["h-aog"]],['5',"예약 입력",["h-sales"]],['6',"영업 대시보드",["h-dash"]],['7',"단체 · 인센티브 · 운임 비교",["h-gpl", "h-fare"]],['8',"노선망 · 공항 정보 · 슬롯 관리",["h-net", "h-slot"]],['9',"시장 분석 · 공급 동향",["h-mkt", "h-sup"]],['10',"실시간 운항",["h-live"]],['11',"지점 현황 · 보고 · 성과 · 정기 업무",["h-stn", "h-srp", "h-skp", "h-rtk"]],['12',"근무표",["h-sft"]],['13',"경영 지표 · 사업계획 대비 실적",["h-mgk", "h-mgb"]],['14',"기준 정보 · 팀 공유 · 관리자",["h-sched", "h-fleet", "h-cfgd", "h-share", "h-itg", "h-adm"]]];
// 3.37.6: 예전 장별 사용법 영상(구글 드라이브 v1.0, 3.29 화면)은 PC 「SkyDesk_사용법」 폴더에 그대로 둠
/* 3.159.1: 사이트에서 열면 그 사이트의 영상을 씀(주소가 바뀌어도 그대로). 파일로 열 때만 정해진 주소 */
const VBASE=(typeof location!=='undefined'&&location.protocol==='https:'&&/(^|\.)skydesk-[a-z]+\.pages\.dev$/.test(location.hostname)?location.origin:'https://skydesk-commercial.pages.dev')+'/assets/help/',VID0=Object.fromEntries(VCH.map(([k])=>[k,VBASE+'sdc_help_'+String(k).padStart(2,'0')+'.mp4']));
const vidMap=()=>Object.assign({},VID0);
function vidParse(u){u=String(u||'').trim();let m=/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/.exec(u)||/[?&]id=([\w-]{20,})/.exec(u);
  if(m)return {kind:'drive',id:m[1],embed:`https://drive.google.com/file/d/${m[1]}/preview`,open:`https://drive.google.com/file/d/${m[1]}/view`,dl:`https://drive.google.com/uc?export=download&id=${m[1]}`};
  m=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(u);
  if(m)return {kind:'yt',id:m[1],embed:`https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`,open:`https://www.youtube.com/watch?v=${m[1]}`,dl:''};
  if(/^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(u))return {kind:'file',embed:u,open:u,dl:u};return null;}
// 편별 길이(초) — 목록 · 재생 카드에 표시
const vidNo=k=>k;
const VDUR={'1':167,'2':140,'3':73,'4':90,'5':116,'6':179,'7':152,'8':105,'9':161,'10':117,'11':157,'12':130,'13':153,'14':227};
const vidT=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`;};
// 휴대폰 · 태블릿(터치): 구글 드라이브 재생기를 창 안에 넣으면 이동 막대가 위에 붙고 첫 화면이 어둡게 나오므로, 표지 카드 → 드라이브(앱)에서 재생
const vidTouch=()=>{try{return matchMedia('(max-width:900px),(pointer:coarse)').matches;}catch(e){return false;}};
const VIDK=()=>VCH.map(x=>x[0]);
let VIDCUR=null;
function vidPoster(k){return '';}   // 3.37.6: 새 편은 표지 그림 없음(영상 첫 장면이 제목 화면)
function vidOpen(k){const M=vidMap();$('vid').hidden=false;histPush('vid');document.body.classList.add('modal');$('vid').classList.toggle('touch',vidTouch());vidList(k);vidPlay(k&&M[k]?k:Object.keys(M).find(x=>vidParse(M[x]))||null);
  needJs('data_vidp',()=>typeof VIDP!=='undefined').then(()=>{if(!$('vid').hidden&&VIDCUR!=null&&!$('vidBox').querySelector('iframe,video'))vidPlay(VIDCUR);}).catch(()=>{});}
function vidClose(){histOvOff('vid');$('vid').hidden=true;$('vidBox').innerHTML='';if($('help').hidden)document.body.classList.remove('modal');}
function vidList(cur){const M=vidMap();$('vidList').innerHTML=VCH.map(([k,t])=>{const ok=!!vidParse(M[k]);return `<button data-vk="${k}" class="${k===cur?'on':''}" ${ok?'':'disabled'}><span class="no">${k==='0'?'▶':k==='00'?'시작':vidNo(k)+'편'}</span><span class="vt">${esc(t)}${ok?'':' <small>링크 없음</small>'}</span>${VDUR[k]?`<span class="vd">${vidT(VDUR[k])}</span>`:''}</button>`;}).join('');}
function vidNext(k){const M=vidMap(),ks=VIDK();let i=ks.indexOf(k);if(k==='0')return null;for(i++;i<ks.length;i++)if(vidParse(M[ks[i]]))return ks[i];return null;}
function vidPlay(k,inline){const M=vidMap(),v=k!=null?vidParse(M[k]):null,box=$('vidBox');VIDCUR=k;document.querySelectorAll('#vidList button').forEach(b=>b.classList.toggle('on',b.dataset.vk===k));
  {const L=$('vidList'),on=L.querySelector('button.on');if(on){const lr=L.getBoundingClientRect(),br=on.getBoundingClientRect();if(br.top<lr.top)L.scrollTop-=lr.top-br.top;else if(br.bottom>lr.bottom)L.scrollTop+=br.bottom-lr.bottom;}}   /* 3.37.7(S32-03): 목록 안에서만 스크롤(재생 창을 밀지 않음) */
  const ch=VCH.find(x=>x[0]===k),ttl=ch?(k==='0'?'전체 영상':k==='00'?'시작 — '+ch[1]:vidNo(ch[0])+'편 '+ch[1]):'도움말 영상';$('vidTitle').textContent=ttl;
  const bar=$('vidBar');
  if(!v){box.classList.remove('drv','card');bar.innerHTML='';box.innerHTML=`<div class="vidnone"><p><b>아직 영상 링크가 등록되지 않았습니다.</b></p><p class="msg">PC에 있는 영상 파일은 「SkyDesk\\SkyDesk_사용법\\도움말영상」 폴더에서 직접 열 수 있습니다.</p></div>`;$('vidOpenA').hidden=true;$('vidDlA').hidden=true;return;}
  const nx=vidNext(k),nxc=nx?VCH.find(x=>x[0]===nx):null,touch=vidTouch()&&!inline&&v.kind!=='file';
  box.classList.toggle('card',touch);box.classList.toggle('drv',!touch&&v.kind==='drive');
  if(touch){const po=vidPoster(k),src=v.kind==='yt'?'유튜브':'구글 드라이브';
    box.innerHTML=`<a class="vidcard" href="${esc(v.open)}" target="_blank" rel="noopener" aria-label="${esc(ttl)} 재생 — ${src}에서 열림">${po?`<img src="${po}" alt="">`:`<span class="vidph">${esc(ttl)}</span>`}<span class="vidgo"><span class="vidpb">▶</span><span class="vidpt">재생${VDUR[k]?' · '+vidT(VDUR[k]):''}</span></span></a>`;
    bar.innerHTML=`<div class="vidnote">${tL(`누르면 ${src}${v.kind==='drive'?'(앱이 있으면 앱)':''}에서 크게 재생됩니다. 다 본 뒤 뒤로 가기를 누르면 이 목록으로 돌아옵니다.`,`Click to play full size in ${i18nMsgL(src)}${v.kind==='drive'?' (in the app if installed)':''}. Press Back afterwards to return to this list.`)}</div><div class="vidacts">${nx?`<button class="btn" data-vnext="${nx}">다음: ${nx==='00'?'시작':vidNo(nx)+'편'} ${esc(nxc[1])} ›</button>`:''}<button class="btn" data-vinline="${k}">이 창에서 재생</button>${v.dl?`<a class="btn" href="${esc(v.dl)}" target="_blank" rel="noopener">다운로드</a>`:''}</div>`;}
  else{box.innerHTML=v.kind==='file'?`<video src="${esc(v.embed)}" controls playsinline preload="metadata"${vidPoster(k)?` poster="${vidPoster(k)}"`:''}></video>`:`<iframe src="${esc(v.embed)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="도움말 영상"></iframe>`;
    bar.innerHTML=vidTouch()?`<div class="vidacts"><a class="btn" href="${esc(v.open)}" target="_blank" rel="noopener">${v.kind==='yt'?'유튜브에서 크게 보기':v.kind==='drive'?'드라이브에서 크게 보기':'새 창에서 보기'}</a>${nx?`<button class="btn" data-vnext="${nx}">다음: ${nx==='00'?'시작':vidNo(nx)+'편'} ›</button>`:''}</div>`:(nx?`<div class="vidacts"><button class="btn sm" data-vnext="${nx}">다음: ${nx==='00'?'시작':vidNo(nx)+'편'} ${esc(nxc[1])} ›</button></div>`:'');}
  {const D=$('vid'),bx=box.getBoundingClientRect(),dr=D.getBoundingClientRect();if(bx.top<dr.top||bx.top>dr.bottom-80)D.scrollTop+=bx.top-dr.top-8;}   /* 재생 창을 화면 안으로 */
  $('vidOpenA').href=v.open;$('vidOpenA').hidden=false;$('vidDlA').hidden=!v.dl;if(v.dl)$('vidDlA').href=v.dl;}
// 도움말 각 장 제목 옆에 「▶ 영상」
function vidMarks(){const M=vidMap();document.querySelectorAll('#helpBody .hvid').forEach(e=>e.remove());
  VCH.forEach(([k,t,hs])=>{(Array.isArray(hs)?hs:[hs]).forEach(h=>{if(!h)return;const sec=$(h);if(!sec)return;const h2=sec.querySelector('h2');if(!h2)return;const ok=!!vidParse(M[k]);
    h2.insertAdjacentHTML('beforeend',` <button class="btn sm hvid${ok?'':' off'}" data-vk="${k}" title="${ok?'도움말 영상 '+vidNo(k)+'편 보기':'영상 링크가 아직 없습니다'}">▶ 영상 ${vidNo(k)}편</button>`);});});
  const n=VCH.filter(([k])=>vidParse(M[k])).length;$('helpVid').textContent=i18nMsgL(n?`▶ 도움말 영상 (${n}편)`:'▶ 도움말 영상');}
function vidInit(){
  $('helpVid').addEventListener('click',()=>vidOpen('1'));
  $('helpBody').addEventListener('click',e=>{const b=e.target.closest('.hvid');if(b){e.preventDefault();vidOpen(b.dataset.vk);}});
  $('vidList').addEventListener('click',e=>{const b=e.target.closest('[data-vk]');if(b&&!b.disabled)vidPlay(b.dataset.vk);});
  $('vidBar').addEventListener('click',e=>{const n=e.target.closest('[data-vnext]'),i=e.target.closest('[data-vinline]');if(n)vidPlay(n.dataset.vnext);else if(i)vidPlay(i.dataset.vinline,true);});
  $('vidClose').addEventListener('click',vidClose);$('vid').addEventListener('click',e=>{if(e.target.id==='vid')vidClose();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('vid').hidden){e.stopPropagation();vidClose();}},true);
  vidMarks();}
