/* ── 도움말 열기 · 그림 크게 보기(3.173.0: 예전 도움말 글 · 그림 · 영상 14편은 지움. 글은 src/guide, 만드는 도구는 tools/guide) ── */
function helpOpen(id,k){return guideOpen(id||curPage(),k);}
function helpZoom(src,alt){let z=$('hzbox');if(!z){z=document.createElement('div');z.id='hzbox';z.className='hzbox';z.innerHTML='<img alt=""><button class="btn pri">닫기</button>';document.body.appendChild(z);z.addEventListener('click',()=>z.hidden=true);}
  z.querySelector('img').src=src;z.querySelector('img').alt=alt;z.hidden=false;}
