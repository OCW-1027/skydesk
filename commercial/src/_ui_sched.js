/* ── 스케줄 내보내기 · 붙여 넣어 가져오기 ── */
const si={D:null,P:null,t:null};
const patTxt=p=>`${mmToClock(p.dep)}–${mmToClock(p.arr)} · ${dowTxt(p.dow)} · ${PTY[p.ty]||p.ty}${p.ef||p.et?` · ${p.ef||'처음'} ~ ${p.et||'끝'}`:''}`;
function siSeason(){const sn=$('snSel').value,s=DB.seasons.find(x=>x.id===sn);return {sn,s};}
function siRender(){const {sn,s}=siSeason(),out=$('siOut'),m=$('siMsg'),txt=$('siTxt').value;$('siTarget').textContent=s?`${sn} (${s.from} ~ ${s.to}) · 지금 ${DB.pats.filter(p=>p.sn===sn).length}줄`:'시즌을 먼저 선택하세요';
  si.D=null;$('siApply').disabled=true;if(!txt.trim()){out.innerHTML='';m.textContent='';return;}if(!s){m.textContent='작업할 시즌을 먼저 선택하세요.';return;}
  const P=si.P=schParse(txt);if(!P.rows.length){out.innerHTML='';m.textContent='인식할 수 있는 줄이 없습니다.';return;}
  const D=si.D=schDiff(sn,P,$('siMode').value),n=D.chg.length+D.add.length+D.del.length;
  const box=(cls,t,v)=>`<span class="sichip ${cls}"><b>${v}</b>${t}</span>`;
  const sec=(ttl,cls,rows,head,row,more)=>rows.length?`<details class="sisec ${cls}" ${rows.length<=40?'open':''}><summary>${ttl} <b>${rows.length}</b>${more||''}</summary><div class="tscroll"><table class="sit"><tr>${head}</tr>${rows.map(row).join('')}</table></div></details>`:'';
  const fl=x=>`<td class="c mono"><b>${esc(x.fn)}</b></td><td class="c mono">${x.fr}–${x.to}</td>`;
  out.innerHTML=`<div class="sichips">${box('chg','변경되는 편',D.chg.length)}${box('add','신규 편',D.add.length)}${box('del',D.mode==='all'?'삭제되는 편':'삭제되는 편(이 방식에서는 삭제하지 않음)',D.mode==='all'?D.del.length:0)}${box('same','그대로',D.same.length)}${D.bad.length?box('bad','인식하지 못한 줄',D.bad.length):''}${D.dup.length?box('dup','같은 줄 겹침(하나만 씀)',D.dup.length):''}${D.newApt.length?box('apt','새로 추가할 공항 '+D.newApt.join(' · '),D.newApt.length):''}</div>
    <div class="msg">${P.head?'첫 줄을 제목 행으로 인식했습니다(열 순서: '+Object.entries(P.map).sort((a,b)=>a[1]-b[1]).map(([k])=>({fn:'편명',fr:'출발지',to:'도착지',dep:'출발',arr:'도착',dow:'요일',ty:'기종',ef:'적용 시작',et:'적용 종료'})[k]).join(' · ')+').':'제목 행이 없어 내보내기 양식 순서(편명 · 출발지 · 도착지 · 출발 · 도착 · 요일 · 기종 · 적용 시작 · 적용 종료)로 읽었습니다.'} 시각은 모두 현지 시각이며, 편명 · 구간이 같은 편끼리 비교합니다.</div>
    ${sec('인식하지 못한 줄 — 수정한 뒤 다시 붙여 넣으세요','bad',D.bad,'<th>줄</th><th>내용</th><th>이유</th>',r=>`<tr><td class="c">${r.ln}</td><td class="l mono">${esc(r.raw.slice(0,90))}</td><td class="l">${r.err.map(esc).join('<br>')}</td></tr>`)}
    ${sec('변경되는 편','chg',D.chg,'<th>편명</th><th>구간</th><th>변경 항목</th><th>현재</th><th>변경 후</th>',x=>`<tr>${fl(x.p)}<td class="l">${x.f.map(f=>`${f.k} <span class="neg">${esc(f.a)}</span> → <b>${esc(f.b)}</b>`).join('<br>')}</td><td class="l mono">${patTxt(x.p)}</td><td class="l mono">${patTxt(x.r)}</td></tr>`)}
    ${sec('신규 편','add',D.add,'<th>편명</th><th>구간</th><th>시각 · 요일 · 기종 · 기간</th><th>참고</th>',x=>`<tr>${fl(x.r)}<td class="l mono">${patTxt(x.r)}</td><td class="l">${x.r.note.map(esc).join('<br>')}</td></tr>`)}
    ${D.mode==='all'?sec('삭제되는 편 — 붙여 넣은 표에 없어 이 시즌에서 삭제합니다','del',D.del,'<th>편명</th><th>구간</th><th>지금 스케줄</th>',x=>`<tr>${fl(x.p)}<td class="l mono">${patTxt(x.p)}</td></tr>`):''}`;
  const warn=D.mode==='all'&&D.del.length&&D.del.length>=Math.max(10,DB.pats.filter(p=>p.sn===sn).length*.3);
  m.textContent=!n?(D.bad.length?'반영할 내용이 없습니다. 인식하지 못한 줄을 수정해 주세요.':'현재 스케줄과 동일합니다. 반영할 내용이 없습니다.'):`${sn} 시즌에 변경되는 편 ${D.chg.length} · 신규 편 ${D.add.length}${D.mode==='all'?` · 삭제되는 편 ${D.del.length}`:''}을 반영할 수 있습니다.`+(D.bad.length?` 인식하지 못한 ${D.bad.length}줄은 제외하고 반영합니다.`:'')+(warn?' ※ 삭제되는 편이 많습니다. 일부만 붙여 넣었다면 방식을 「추가 · 수정만」으로 변경하세요.':'');
  $('siApply').disabled=!n||!canAdminSched();$('siApply').title=!canAdminSched()?'스케줄 관리 권한이 필요합니다':!n?'반영할 변경이 없습니다':'';}
const canAdminSched=()=>{const A=DB.adm;if(!A||!A.on)return true;const x=meUser();return !!(x&&x.role==='A');};
async function siApply(){const D=si.D,m=$('siMsg');if(!D)return;if(!canAdminSched()){m.textContent='스케줄 변경은 관리자만 할 수 있습니다.';return;}
  const q=`${D.sn} 시즌 스케줄을 변경하시겠습니까?\n변경되는 편 ${D.chg.length} · 신규 편 ${D.add.length}${D.mode==='all'?` · 삭제되는 편 ${D.del.length}`:''}${D.newApt.length?` · 새 공항 ${D.newApt.join(', ')}`:''}\n변경 전 스케줄은 「설정 → 휴지통」에 전체가 보관되어 복원할 수 있습니다.`;
  if(!(await ask(q)))return;const R=schApply(D);dirty();fillSelects();renderPats();fillPickers();refresh();
  $('siTxt').value='';siRender();m.textContent=`반영했습니다 — 변경된 편 ${R.chg} · 신규 편 ${R.add} · 삭제된 편 ${R.del}${R.apt?` · 새 공항 ${R.apt}`:''}. 되돌리려면 「설정 → 휴지통」에서 「${D.sn} 시즌 스케줄 — 붙여 넣기 전」을 복원하세요.`;}
function siInit(){
  $('pCopy').addEventListener('click',()=>{const {sn}=siSeason(),n=DB.pats.filter(p=>p.sn===sn).length,m=$('pMsg2');if(!n){m.textContent='이 시즌에는 편이 없습니다.';return;}
    clip(schTSV(sn)).then(()=>{m.textContent=`${sn} 시즌 ${n}줄을 복사했습니다. 엑셀 빈 시트의 A1 칸에 붙여 넣으세요. 수정한 뒤 표 전체를 복사해 아래 「붙여 넣기 가져오기」에 붙여 넣으면 됩니다.`;}).catch(()=>{m.textContent='이 화면에서는 복사 기능을 사용할 수 없습니다. 「CSV 파일로 저장」을 이용하거나 PC에 저장한 프로그램 파일로 열어 주세요.';});});
  $('pCsv').addEventListener('click',()=>{const {sn}=siSeason(),m=$('pMsg2');if(!DB.pats.some(p=>p.sn===sn)){m.textContent='이 시즌에는 편이 없습니다.';return;}
    try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([schCSV(sn)],{type:'text/csv'}));a.download=dlNm(`스케줄_${sn}_${today()}.csv`);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);m.textContent=`${a.download} 파일로 저장했습니다(엑셀에서 바로 열립니다).`;}catch(e){m.textContent='이 화면에서는 파일 저장 기능을 사용할 수 없습니다. 「표 복사(엑셀용)」를 이용하세요.';}});
  $('pImp').addEventListener('click',()=>{$('siForm').scrollIntoView({block:'start',behavior:'smooth'});setTimeout(()=>$('siTxt').focus(),300);});
  $('siTxt').addEventListener('input',()=>{clearTimeout(si.t);si.t=setTimeout(siRender,250);});
  $('siMode').addEventListener('change',siRender);$('snSel').addEventListener('change',siRender);
  $('siClr').addEventListener('click',()=>{$('siTxt').value='';siRender();});
  $('siApply').addEventListener('click',siApply);
  $('siTpl').addEventListener('click',()=>{clip(SCH_COLS.join('\t')+'\nTW201\tICN\tNRT\t09:00\t11:20\t매일\tB737\t\t\nTW202\tNRT\tICN\t12:30\t15:05\t1234567\tB737\t2026-12-01\t2027-01-31').then(()=>{$('pMsg2').textContent='빈 양식(제목 행 + 예시 두 줄)을 복사했습니다. 엑셀에 붙여 넣고 예시 줄을 삭제한 뒤 작성하세요.';}).catch(()=>{$('pMsg2').textContent='이 화면에서는 복사 기능을 사용할 수 없습니다.';});});
}

/* ── 대체편 찾기 ── */
const al={l:null,days:2,city:0,need:null};
function openAlt(l){al.l=l;al.need=null;$('altDlg').hidden=false;renderAlt();}
function closeAlt(){$('altDlg').hidden=true;al.l=null;}
function renderAlt(){const l0=al.l;if(!l0)return;const d0=dnum(l0.date),L=genLegs((d0-al.days-2)*1440,(d0+al.days+3)*1440),now=Math.floor(Date.now()/60000);
  // 「실시간으로 보기」에서 넘어온 편은 시각이 실시간으로 옮겨져 있으므로, 계획 편을 기준으로 삼고 실시간 정보는 따로 씀
  const l=L.find(x=>x.id===l0.id)||l0,LVR=typeof LV!=='undefined'&&LV.recs&&lvMode()?LV.recs:{},lvOf=x=>LVR[x.id]||null;
  const lvInfo=x=>{const o=lvOf(x);if(!o)return null;const T=lvTimes(x,o),dl=lvDelay(o);return {o,dep:T.dep,dl,cnl:o.st==='CNL',dep1:o.st==='DEP'||o.st==='ARR'||o.atd!=null};};
  const i0=lvInfo(l),cnl0=l.cnl||(i0&&i0.cnl);
  const r0=salesRec(l),s0=seatsOf(l),b0=r0&&r0.b!=null?r0.b:0,bigDl=i0&&!i0.cnl&&i0.dl>=180;
  const def=cnl0?b0:b0>s0?b0-s0:bigDl?b0:0;if(al.need==null)al.need=def;
  const xs=altFlights(l,L,{days:al.days,city:al.city}).map(x=>{const v=lvInfo(x.l),lcnl=!!(v&&v.cnl);if(lcnl)x.left=0;return Object.assign(x,{lv:v,lcnl,gone:v?(v.dep1||(!v.cnl&&v.dep<now)):x.l.dep<now});})
    .sort((a,b)=>((a.gone||a.l.cnl||a.lcnl)-(b.gone||b.l.cnl||b.lcnl))||Math.abs(a.dt)-Math.abs(b.dt)||a.dt-b.dt);   // 탈 수 없는 편은 맨 뒤
  let cum=0,cov=-1,smp=r0&&r0.smp?1:0;xs.forEach((x,i)=>{if(x.smp)smp=1;x.off=x.gone||x.l.cnl||x.lcnl;if(!x.off&&x.left){cum+=x.left;}x.cum=x.off?null:cum;if(cov<0&&al.need>0&&cum>=al.need&&!x.off)cov=i;});
  const ck=(c,t)=>{const s=hm(t,sOff(c,t));return s.slice(0,2)+':'+s.slice(2);},dtT=m=>{const a=Math.abs(m),h=Math.floor(a/60),mi=a%60;return (m<0?'−':'+')+(h?h+'시간'+(mi?' '+mi+'분':''):mi+'분');};
  const st=x=>x.l.cnl||x.lcnl?`<span class="st-nn">결항${x.lcnl?'(실시간)':''}</span>`:x.gone?'<span class="msg">이미 출발</span>':x.lv&&Math.abs(x.lv.dl)>=otpMin()?`<span class="neg">실시간 ${x.lv.dl>0?'+':'−'}${dtT(x.lv.dl).slice(1)}</span>`:x.l.dep!==x.l.dep0?`<span class="neg">시각 변경 ${x.l.dep>x.l.dep0?'+':'−'}${Math.abs(x.l.dep-x.l.dep0)}분</span>`:x.l.kind==='C'?`<span class="kdtag kC">전세</span>${x.l.cst==='Q'?' 협의 중':''}`:x.l.kind==='X'?'<span class="kdtag kX">부정</span>':'';
  const t=l.tail&&tailById(l.tail),tot=xs.filter(x=>!x.off).reduce((a,x)=>a+(x.left||0),0),day0=xs.filter(x=>!x.off&&x.dd===0).reduce((a,x)=>a+(x.left||0),0);
  const sum=!al.need?'이동 인원을 입력하면 몇 편으로 수용할 수 있는지 계산합니다.':cov>=0?`<b class="st-ok">가까운 ${xs.slice(0,cov+1).filter(x=>!x.off&&x.left).length}편으로 ${al.need}명을 모두 수용할 수 있습니다.</b>`:`<b class="st-nn">${al.days?'전후 '+al.days+'일':'당일'} 잔여석을 모두 합쳐도 ${al.need-tot}명이 부족합니다.</b>${al.city?'':' 「같은 도시 다른 공항 포함」을 켜거나 기간을 늘려 보세요.'}`;
  $('altBox').innerHTML=`<div class="ghead"><b>대체편 조회 — ${esc(l.fn)} ${l.from}–${l.to} · ${l.date} ${DOWK[isoDow(d0)]} ${ck(l.from,l.dep0)} 출발</b><button class="btn pri" id="altClose">닫기</button></div>
    <div class="msg">이 편: ${t?esc(t.id)+' '+TYPES[t.type].name+' ':''}${s0}석 · 예약 ${r0&&r0.b!=null?b0+'명':'자료 없음'}${cnl0?' · <b class="st-nn">결항'+(!l.cnl?'(실시간)':'')+'</b>':''}${i0&&!i0.cnl&&Math.abs(i0.dl)>=otpMin()?` · <b class="neg">실시간 지연 ${dtT(i0.dl).slice(1)} (예상 출발 ${ck(l.from,i0.dep)}${Math.floor((i0.dep+sOff(l.from,i0.dep))/1440)!==Math.floor((l.dep+sOff(l.from,l.dep))/1440)?' 다음 날':''})</b>`:''}${b0>s0?` · <b class="st-nn">좌석보다 ${b0-s0}명 많음</b>`:''}</div>
    <div class="fields"><label class="fld"><span>검색 범위</span><select id="altDays"><option value="0">당일만</option><option value="1">전후 1일</option><option value="2">전후 2일</option><option value="3">전후 3일</option></select></label>
      <label class="fld"><span>이동 인원(명)</span><input type="number" id="altNeed" min="0" value="${al.need}" style="width:90px"></label>
      <label class="chk"><input type="checkbox" id="altCity" ${al.city?'checked':''}> 같은 도시 다른 공항 포함(인천 · 김포, 나리타 · 하네다 등)</label>
      <span class="msg">기본값: 결항 · 3시간 이상 지연이면 예약 전체, 예약이 좌석보다 많으면 초과 인원, 그 밖에는 0(직접 입력)</span></div>
    <div class="altsum">${sum} <span class="msg">당일 잔여석 ${day0.toLocaleString()}석 · 범위 안 잔여석 합계 ${tot.toLocaleString()}석 · ${xs.length}편</span></div>
    ${xs.length?`<div class="tscroll" style="max-height:52vh"><table class="altt"><tr><th>순서</th><th>날짜</th><th>편명</th><th>구간</th><th>출발 → 도착(현지)</th><th>시각 차이</th><th>기재 · 좌석</th><th>예약</th><th>잔여석</th><th>누적 잔여석</th><th>상태</th><th></th></tr>${xs.map((x,i)=>{const tl=x.l.tail&&tailById(x.l.tail);return `<tr class="${x.off?'off':''} ${cov>=0&&i<=cov&&!x.off&&x.left?'cov':''}"><td class="c">${i+1}</td><td class="c mono">${x.l.date.slice(5)} ${DOWK[isoDow(dnum(x.l.date))]}${x.dd?` <small>(${x.dd>0?'+':''}${x.dd}일)</small>`:''}</td><td class="c mono"><b>${esc(x.l.fn)}</b></td><td class="c mono">${x.l.from}–${x.l.to}</td><td class="c mono">${ck(x.l.from,x.l.dep)} → ${ck(x.l.to,x.l.arr)}</td><td class="c">${dtT(x.dt)}</td><td class="c">${tl?esc(tl.id)+' · ':''}${x.seats}석</td><td>${x.b==null?'–':x.b+(x.smp?' <small>예시</small>':'')}</td><td class="${x.left===0?'neg':''}"><b>${x.left==null?'–':x.left}</b></td><td>${x.cum==null?'–':x.cum}</td><td class="c">${st(x)}</td><td class="c"><button class="btn sm" data-alv="${esc(x.l.id)}">바차트</button></td></tr>`;}).join('')}</table></div>`:`<p class="msg">${al.days?'전후 '+al.days+'일':'당일'} 안에 같은 구간 편이 없습니다.${al.city?'':' 「같은 도시 다른 공항 포함」을 켜 보세요.'}</p>`}
    <div class="msg">이 편의 <b>계획 출발 시각</b>에 가까운 순으로 정렬하며(시각 차이도 계획 기준), 결항 · 이미 출발한 편은 맨 뒤에 표시합니다. 실시간 자료가 있으면 대체편의 결항 · 지연 · 출발 여부도 반영합니다. 잔여석 = 좌석 − 예약이며, 결항 · 이미 출발한 편은 누적에서 제외합니다(누적 칸 –). 블록 · 노네임 좌석은 예약에 포함된 것으로 봅니다.${smp?' <b class="neg">※ 예약 미입력 편은 예시값으로 계산했습니다.</b>':''}</div>`;
  $('altBox').querySelectorAll('table.altt').forEach(t=>tblCards(t));
  $('altDays').value=String(al.days);
  $('altClose').addEventListener('click',closeAlt);
  $('altDays').addEventListener('change',e=>{al.days=+e.target.value;renderAlt();});
  $('altCity').addEventListener('change',e=>{al.city=e.target.checked?1:0;renderAlt();});
  $('altNeed').addEventListener('change',e=>{al.need=Math.max(0,Math.round(+e.target.value||0));renderAlt();});
  $('altBox').querySelectorAll('[data-alv]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.alv;closeAlt();gotoLeg(id);}));}
function altInit(){$('altDlg').addEventListener('click',e=>{if(e.target===$('altDlg'))closeAlt();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('altDlg').hidden&&$('cfm').hidden){e.stopImmediatePropagation();closeAlt();}},true);}
