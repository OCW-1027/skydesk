/* ── 도움말: 묶음 목차 · 검색 · 장별 화면 그림(번호 설명) · 「이 화면 열기」 · 지금 읽는 장 표시 ── */
const HGRP=[['시작하기',['h-start','h-quick','h-screen','h-todo','h-mobile']],['바차트 · 운항',['h-time','h-bar','h-move','h-aog','h-view','h-live','h-print']],['운송',['h-stn','h-srp','h-skp','h-rtk','h-sft']],['경영',['h-mgk','h-mgb']],
  ['영업',['h-sales','h-dash','h-gpl','h-fare']],['기획',['h-net','h-slot','h-mkt','h-sup','h-kpi']],['기준 정보 · 관리',['h-sched','h-fleet','h-cfgd','h-itg','h-adm','h-msg','h-check','h-share','h-save']],['문제 해결',['h-faq']]];
const HOPEN={'h-msg':'msg','h-aog':'chart','h-adm':'adm','h-itg':'itg','h-screen':'chart','h-time':'chart','h-bar':'chart','h-move':'chart','h-view':'chart','h-print':'chart','h-sales':'entry','h-todo':'todo','h-dash':'dash','h-gpl':'gpl','h-stn':'stn','h-srp':'srp','h-skp':'skp','h-rtk':'rtk','h-mgk':'kpi','h-mgb':'bud','h-sft':'sft','h-sched':'sched','h-fleet':'fleet','h-live':'live','h-check':'cfg','h-cfgd':'cfg','h-save':'cfg','h-net':'net','h-slot':'slot','h-fare':'fare','h-mkt':'mkt','h-sup':'sup'};
const HSUM={'h-mgk':'ASK · RPK · 탑승률 · Yield · RASK · CASK · 손익분기 탑승률을 월 · 분기 · 연간, 지역 · 노선별로 전년 · 예산과 비교','h-mgb':'본부 · 실 · 지점 · 부서마다 계정별 예산 · 실적을 넣고(엑셀 붙여 넣기) 달성률 · 집행률 · 손익을 하위 조직 · 계정별로 보기','h-srp':'지점 현황에 쌓인 자료로 주간 · 월간 보고서를 자동 작성 · 인쇄 · 복사','h-skp':'지상 원인 정시율 · 수하물 사고율 · 셀프 체크인 · 부대수입으로 지점을 채점하고 등급 기준을 정하는 방법','h-rtk':'되풀이되는 지점 업무의 기한 · 완료 · 알림과 달력','h-sft':'교대 근무표를 패턴 · 요청 · 나라별 근무 기준으로 짜고(자동 초안 포함) 점검 · 집계 · 확정',   // 장 첫머리 「이 장에서」 한 줄
  'h-start':'SkyDesk가 무엇을 하는 프로그램인지, 어떤 자료로 움직이는지','h-quick':'처음 열었을 때 5분 안에 해 볼 순서','h-screen':'메뉴 · 탭 · 요약 칸 · 도구 모음 · 오른쪽 패널의 위치와 역할',
  'h-time':'보는 기간 · 시간대(UTC/현지)와 확대 · 축소','h-bar':'바의 색 · 꼬리표 · 띠 · 숫자가 뜻하는 것','h-move':'바를 끌어 시각 · 기재를 바꿔 보는 시뮬레이션','h-aog':'기재 한 대가 운항할 수 없을 때 다른 기재 투입 · 지연 · 결항 3안을 승객 · 매출 영향으로 비교','h-msg':'사내 메신저 시연 — 조직도로 만드는 부서 · 공항 채널, 결항 · AOG 카드, 조직 개편 자동 이동','h-adm':'계정 · 접속 현황 · 보안 기록 · 공지 · 시스템을 한 화면에서(관리자만)','h-itg':'SkyDesk 자료의 원천 시스템 · 연결 키 · 최근 수신(가상 연계)','h-view':'담당 노선 · 기재만 골라 저장하는 나만의 보기',
  'h-sales':'예약 · 목표 · 블록/인센티브를 날짜별로 입력하는 방법','h-todo':'영업 · 운송 · 기획을 한 화면에 모은 첫 화면과 아침 브리핑','h-dash':'기간 · 노선별 영업 성과 · 예약 추이 · 최종 탑승률 예측 · 노쇼와 초과 예약','h-gpl':'인센티브 · 단체 · 블록을 문의부터 발권까지 단계 · 기한으로 관리','h-share':'여러 사람이 같은 자료를 쓰는 방법과 권한',
  'h-stn':'지점 하루의 출도착(계획 · 예상 · 실제) · 지연 코드 · DSR · 비정상 보고와 일일 보고 복사','h-sched':'시즌 · 편 · 취항지 · 부정기/전세 관리','h-fleet':'기재 목록과 정비 · 예비 블록','h-live':'공항 자료로 지연 · 결항 · 실제 기재를 보고, 지난 편 실적을 남기는 방법',
  'h-check':'점검 항목(지상시간 · 겹침 · 좌석 등)과 기준 바꾸기','h-cfgd':'공통 · 영업 · 기획 · 운항 · 운송 — 부서별 기준(관리자) · 운송 지표 · 정기 업무 등록','h-print':'바차트 · 운항표 · 영업 요약을 인쇄하거나 PDF로','h-save':'자동 저장 · 백업 · 복원 · 휴지통','h-net':'지구본 노선망 · 공항 정보 · 노선 검토 · 항속거리',
  'h-slot':'공항 슬롯 대장 · 사용률 · 스케줄 대조 · 조정 일정','h-fare':'경쟁사 운임을 매주 같은 조건으로 조사 · 기록','h-kpi':'화면 숫자의 정의 · 계산 · 출처 · 갱신 주기, 사내 입력과 공공 자료 · 추정값 구분','h-sup':'항공포털 날짜별 실적(2006-12 ~ 어제) + 실시간 수집 · 12주 · 1년 · 전년 비교 · 탑승률 · 자료 대조 · 경쟁사 증편 알림 · CSV','h-mkt':'2013년 ~ 지난달 노선 · 항공사별 실적, 수요 지표(방일객 · 환율), 노선 검토서','h-faq':'자주 막히는 곳과 해결 방법','h-mobile':'휴대폰 · 태블릿에서 쓸 때 달라지는 점'};
function helpBuild(){const body=$('helpBody');if(!body||body.dataset.built)return;body.dataset.built='1';
  try{helpTblTag(body);}catch(e){}
  // 장 번호: 원문 번호는 지우고 목차(묶음) 순서대로 1, 2, 3 … 다시 매김
  const ord=HGRP.flatMap(g=>g[1]);
  // 본문도 목차 순서대로 다시 놓음(원문 순서와 무관하게 스크롤 순서 = 목차 순서)
  {const rk=id=>{const k=ord.indexOf(id);return k<0?999:k;};[...body.children].filter(x=>x.tagName==='SECTION').map((x,i)=>[x,i]).sort((p,q)=>rk(p[0].id)-rk(q[0].id)||p[1]-q[1]).forEach(p=>body.appendChild(p[0]));}
  body.querySelectorAll('section').forEach(sec=>{const h2=sec.querySelector('h2');if(!h2)return;
    const m=/^\s*([\d]+(?:-\d+)?)\.\s*(.*)$/.exec(h2.firstChild&&h2.firstChild.nodeType===3?h2.firstChild.textContent:'');
    if(m)h2.firstChild.textContent=m[2];const k=ord.indexOf(sec.id);if(k>=0){const no=String(k+1);h2.insertAdjacentHTML('afterbegin',`<span class="hno">${no}</span>`);sec.dataset.no=no;}
    const head=document.createElement('div');head.className='hhead';sec.insertBefore(head,h2);head.appendChild(h2);
    const act=document.createElement('div');act.className='hact';
    if(HOPEN[sec.id])act.insertAdjacentHTML('beforeend',`<button class="btn sm" data-hopen="${HOPEN[sec.id]}">이 화면 열기 →</button>`);
    if(sec.id==='h-share')act.insertAdjacentHTML('beforeend','<button class="btn sm" data-hteam="1">팀 공유 창 열기 →</button>');
    head.appendChild(act);
    if(HSUM[sec.id])head.insertAdjacentHTML('afterend',`<p class="hsum"><b>이 장에서</b> ${esc(HSUM[sec.id])}</p>`);

    // 팁 · 예시 상자 표시
    sec.querySelectorAll('.ex').forEach(x=>{const f=x.firstElementChild;if(f&&f.tagName==='B'&&/^예시/.test(f.textContent)&&x.textContent.trim().startsWith(f.textContent)){x.classList.add('eg');const nx=f.nextSibling;f.remove();if(nx&&nx.nodeType===3)nx.textContent=nx.textContent.replace(/^\s*[—-]\s*/,'');}});
    // FAQ: 질문을 눌러 펼치기
    if(sec.id==='h-faq')sec.querySelectorAll('dt').forEach(dt=>dt.classList.add('hq'));});
  // 묶음 목차
  const secs=[...body.querySelectorAll('section')],used=new Set();let h='<div class="htsearch"><input type="search" id="helpQ" placeholder="도움말 검색 (예: 지연, 슬롯, 엑셀)" aria-label="도움말 검색"><span class="msg" id="helpQn"></span></div>';
  const btn=s=>{used.add(s.id);const h2=s.querySelector('h2'),t=h2?[...h2.childNodes].filter(n=>!(n.classList&&(n.classList.contains('hvid')||n.classList.contains('hno')))).map(n=>n.textContent).join('').trim():s.id;return `<button data-go="${s.id}"><span class="tno">${esc(s.dataset.no||'')}</span>${esc(t)}</button>`;};
  for(const [g,ids] of HGRP){const ss=ids.map(id=>secs.find(s=>s.id===id)).filter(Boolean);if(!ss.length)continue;h+=`<div class="htg"><div class="htgl">${g}</div>${ss.map(btn).join('')}</div>`;}
  const rest=secs.filter(s=>!used.has(s.id));if(rest.length)h+=`<div class="htg"><div class="htgl">기타</div>${rest.map(btn).join('')}</div>`;
  $('helpToc').innerHTML=h;
  $('helpToc').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const s=$(b.dataset.go);if(s){s.hidden=false;s.scrollIntoView({block:'start'});s.classList.remove('hflash');void s.offsetWidth;s.classList.add('hflash');}if(window.innerWidth<=760)$('helpToc').classList.remove('open');});
  $('helpQ').addEventListener('input',e=>helpSearch(e.target.value));
  body.addEventListener('click',e=>{const hj=e.target.closest('[data-hj]');if(hj){e.preventDefault();const b=$('helpToc').querySelector(`[data-go="${hj.dataset.hj}"]`);if(b)b.click();return;}if(e.target.closest('[data-tour]')){$('help').hidden=true;document.body.classList.remove('modal');tourStart();return;}const o=e.target.closest('[data-hopen]');if(o){$('help').hidden=true;document.body.classList.remove('modal');go(o.dataset.hopen);return;}
    if(e.target.closest('[data-hteam]')){$('help').hidden=true;$('teamBtn').click();return;}
    const z=e.target.closest('.hzoom');if(z){const im=z.querySelector('img');helpZoom(im.src,im.alt);return;}
    const q=e.target.closest('dt.hq');if(q)q.classList.toggle('open');});
  // 지금 읽는 장
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{for(const en of es)if(en.isIntersecting){$('helpToc').querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===en.target.id));}},{root:body,rootMargin:'-10% 0px -80% 0px'});secs.forEach(s=>io.observe(s));}
  // 그림은 도움말을 열 때 채움(처음 화면을 가볍게)
  $('helpTocBtn').addEventListener('click',()=>$('helpToc').classList.toggle('open'));
  $('helpTop').addEventListener('click',()=>body.scrollTo({top:0,behavior:'smooth'}));
  body.addEventListener('scroll',()=>{$('helpTop').hidden=body.scrollTop<600;},{passive:true});}
/* 장별 화면 그림 — 그림 자료(data_help)는 도움말을 처음 열 때 받음 */
function helpFigs(){if(typeof HELPFIG==='undefined')return;$('helpBody').querySelectorAll('section').forEach(sec=>{const F=HELPFIG[sec.id];if(!F||sec.querySelector('.hfig'))return;const h2=sec.querySelector('h2');
    const fig=document.createElement('figure');fig.className='hfig';
    fig.innerHTML=`<button class="hzoom" title="크게 보기"><img alt="${esc(h2?h2.textContent:'')} 화면" data-src="${sec.id}" width="${F.w||1200}" height="${F.h||750}"></button><figcaption><ol>${F.cap.map((c,i)=>`<li><span class="hn">${i+1}</span>${esc(c)}</li>`).join('')}</ol></figcaption>`;
    const at=sec.querySelector('.hsum')||sec.querySelector('.hhead');if(at)at.after(fig);});}
function helpImgs(){if(typeof HELPFIG==='undefined')return;document.querySelectorAll('#helpBody img[data-src]').forEach(im=>{const F=HELPFIG[im.dataset.src];if(F){im.src=F.img;im.removeAttribute('data-src');}});}
function helpSearch(q){q=q.trim().toLowerCase();const secs=[...$('helpBody').querySelectorAll('section')];let n=0;
  secs.forEach(s=>{const hit=!q||s.textContent.toLowerCase().includes(q);s.hidden=!hit;if(hit&&q)n++;const b=$('helpToc').querySelector(`[data-go="${s.id}"]`);if(b)b.classList.toggle('dim',!hit);});
  $('helpQn').textContent=i18nMsgL(q?`${n}개 장`:'');if(q&&n){const f=secs.find(s=>!s.hidden);if(f)f.scrollIntoView({block:'start'});}}
function helpZoom(src,alt){let z=$('hzbox');if(!z){z=document.createElement('div');z.id='hzbox';z.className='hzbox';z.innerHTML='<img alt=""><button class="btn pri">닫기</button>';document.body.appendChild(z);z.addEventListener('click',()=>z.hidden=true);}
  z.querySelector('img').src=src;z.querySelector('img').alt=alt;z.hidden=false;}
/* 3.163.0: 새 도움말이 먼저. 예전 장(h-…)을 가리키는 단추는 예전 도움말을 그대로 엶 */
function helpOpen(id){if(id&&/^h-/.test(id)){$('help').classList.remove('hgnew');return helpOpenOld(id);}return guideOpen(id||curPage());}
function helpOpenOld(id){helpBuild();$('help').hidden=false;try{const hb=$('helpBody'),ht=$('helpTop');if(hb&&ht)ht.hidden=hb.scrollTop<600;}catch(e){}histPush('help');helpFigs();helpImgs();needJs('data_help',()=>typeof HELPFIG!=='undefined').then(()=>{helpFigs();helpImgs();}).catch(()=>{});if(id){const s=$(id);if(s){s.hidden=false;setTimeout(()=>s.scrollIntoView({block:'start'}),30);}}}

/* 휴대폰에서 표를 카드처럼 쌓아 보이도록 표마다 모양을 표시(머리줄 이름 → data-th) */
function helpTblTag(root){root.querySelectorAll('table').forEach(t=>{const hr=t.rows[0];if(!hr)return;const H=[...hr.cells].map(c=>c.tagName==='TH'?c.textContent.trim():'');if(!H.some(Boolean))return;t.classList.add('hstk');hr.classList.add('hhd');
  const n=H.length,pair=n===4&&H[0]===H[2]&&H[1]===H[3];if(pair)t.classList.add('hpair');else if(n>=3)t.classList.add('hlab');
  [...t.rows].slice(1).forEach(r=>[...r.cells].forEach((c,i)=>{if(H[i])c.dataset.th=H[i];}));});}
