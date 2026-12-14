# 3.46.0 문서 편집기 — 편집기 · HTML · 텍스트 보기 오가기, 서식 단추, 표 다루기, 붙여 넣기 정리, 기본 틀, 화면(PC · 휴대폰). 서버 없이(파일) 편집기만 띄워 봄
import asyncio, os, re, json
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); E=[]; R=[]
def chk(c,m,x=None):
    R.append(c); print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for vw in [(1280,860),(390,844)]:
            cx=await b.new_context(viewport={'width':vw[0],'height':vw[1]}); P=await cx.new_page(); P.on('pageerror',lambda e:E.append(str(e)))
            await P.route(re.compile(r'https://.*'),lambda r:r.abort()); await P.goto('file://'+os.path.join(HERE,'..','dist','index.html')); await P.wait_for_function("window.__sed&&typeof go==='function'",timeout=180000)
            await P.evaluate("""()=>{const L=document.getElementById('login');if(L)L.hidden=true;const d=document.createElement('div');d.id='T';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff;padding:12px;overflow:auto';d.innerHTML=__sed.sedHtml('body',null,'본문',{tpl:'pum'});document.body.appendChild(d);}""")
            ed='#T .sedarea'
            if vw[0]==1280:
                B=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b")
                chk(B[0]=={'t':'h2','x':['1. 품의 목적']} and [k['x'][0] for k in B if k['t']=='h2'][:4]==['1. 품의 목적','2. 추진 내용','3. 소요 예산','4. 기대 효과'],'기본 틀: 품의서 본문이 목적 · 추진 내용 · 예산 · 효과로 미리 채워짐',B[:3])
                # 글 쓰고 서식
                await P.click(ed); await P.keyboard.press('Control+End'); await P.keyboard.type('굵은 글'); await P.keyboard.down('Shift')
                for _ in range(4): await P.keyboard.press('ArrowLeft')
                await P.keyboard.up('Shift')
                for c in ['bold','strikeThrough','cR','hl','zL','aj']: await P.click(f'#T [data-ec="{c}"]')
                last=await P.evaluate("()=>{const b=__sed.sedBlocks(document.querySelector('#T .sedarea')).b;return b[b.length-1];}")
                mk=[x for x in last['x'] if isinstance(x,list)]
                chk(last.get('al')=='j' and mk and set(mk[-1][1])>=set('bsRYL'),'서식 단추: 굵게 · 취소선 · 빨강 · 형광 · 크게 · 양쪽 맞춤이 저장 덩어리에 들어감',last)
                # 표: 넣고 줄 · 칸 더하기, 머리글 끄기
                await P.click('#T [data-ec="tbl"]'); await P.click('#T .sedarea table td'); await P.wait_for_timeout(150); vis=await P.is_visible('#T .sedtt')
                for c in ['rb','cr','hd']: await P.click(f'#T [data-et="{c}"]')
                t=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b.find(k=>k.t==='tbl')")
                chk(vis and t and len(t['x'])==4 and len(t['x'][0])==4 and not t.get('hd'),'표: 칸에 들어가면 표 도구가 보이고, 줄 · 칸 더하기와 머리글 끄기가 됨',[vis,t and (len(t['x']),len(t['x'][0]),t.get('hd'))])
                # HTML 보기 → 고치기 → 편집기
                await P.click('#T [data-em="html"]'); src=await P.input_value('#T .sedsrc')
                await P.fill('#T .sedsrc','<h1 style="text-align:center">새 제목</h1><p>앞 <b>굵게</b> <script>alert(1)</script><img src=x onerror=alert(2)> <span style="color:#1d4ed8">파랑</span></p><ol><li>하나<ol><li>가</li></ol></li><li>둘</li></ol><table><tr><th>a</th><th>b</th></tr><tr><td>1</td><td>2</td></tr></table>')
                await P.click('#T [data-em="ed"]')
                B=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b"); html=await P.inner_html(ed)
                chk('<h2>' in src and B[0]=={'t':'h1','x':['새 제목'],'al':'c'} and B[2]['lv']==[0,1,0] and B[3]['hd']==1 and 'script' not in html and '<img' not in html and ['파랑','B'] in B[1]['x'],'HTML 보기: 원본이 보이고, 고친 HTML은 정해진 덩어리로 정리(스크립트 · 그림 버림, 색 · 목록 단계 · 표 머리글 유지)',[B,html[:300]])
                # 텍스트 보기 왕복
                await P.click('#T [data-em="txt"]'); txt=await P.input_value('#T .sedsrc')
                await P.fill('#T .sedsrc','# 큰 제목\n본문 한 줄\n- 가\n  - 나\n1. 하나\n2. 둘\n| 구분 | 값 |\n| --- | --- |\n| A | 1 |\n---\n    들여쓴 줄')
                await P.click('#T [data-em="ed"]'); B=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b")
                chk(txt.startswith('# 새 제목') and [k['t'] for k in B]==['h1','p','ul','ol','tbl','hr','p'] and B[2]['lv']==[0,1] and B[4]['hd']==1 and B[6]['ind']==2,'텍스트 보기: 마크다운 비슷한 글로 보이고 고친 글이 제목 · 목록 단계 · 표 · 구분선 · 들여쓰기로 돌아옴',[txt[:80],B])
                # 텍스트 보기에서 바로 값 읽기(보기 바꾸지 않고 저장할 때)
                await P.click('#T [data-em="txt"]'); await P.fill('#T .sedsrc','바로 저장'); B=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b")
                chk(B==[{'t':'p','x':['바로 저장']}],'텍스트 · HTML 보기에 있는 채로 저장해도 고친 내용이 읽힘',B)
                await P.click('#T [data-em="ed"]')
                # 붙여 넣기: 워드 비슷한 HTML
                await P.evaluate("""()=>{const ed=document.querySelector('#T .sedarea');ed.innerHTML='<p><br></p>';ed.focus();const dt=new DataTransfer();dt.setData('text/html','<html><head><style>p{}</style></head><body><!--StartFragment--><h2>회의 결과</h2><p style="margin-left:40px">들여쓴 <span style="font-weight:700">문단</span></p><ul><li>첫째</li><li>둘째</li></ul><table><tr><td>x</td><td>y</td></tr></table><p><img src="a.png">그림 뒤</p><script>alert(3)</script><!--EndFragment--></body></html>');dt.setData('text/plain','회의 결과');ed.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));}""")
                B=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b"); html=await P.inner_html(ed)
                chk([k['t'] for k in B][:4]==['h2','p','ul','tbl'] and B[1].get('ind')==1 and ['문단','b'] in B[1]['x'] and 'script' not in html and '<img' not in html,'붙여 넣기: 워드 · 웹의 제목 · 들여쓰기 · 굵게 · 목록 · 표를 살리고 그림 · 스크립트는 버림',B)
                # 기본 틀 다시 넣기(확인 창) → 아니오
                cnt=len(B); await P.click('#T [data-ec="tpl"]'); await P.wait_for_timeout(300)
                await P.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(x=>/취소|아니/.test(x.textContent)&&x.offsetParent);if(b)b.click();}"); await P.wait_for_timeout(200)
                n2=await P.evaluate("()=>__sed.sedBlocks(document.querySelector('#T .sedarea')).b.length"); chk(n2==cnt,'기본 틀 단추: 쓴 내용이 있으면 먼저 묻고, 취소하면 그대로',[cnt,n2])
                # 전체 화면
                await P.click('#T [data-ec="full"]'); full=await P.evaluate("()=>{const w=document.querySelector('#T .sed');const r=w.getBoundingClientRect();return [w.classList.contains('full'),Math.round(r.width),Math.round(r.height)]}")
                await P.keyboard.press('Escape'); off=await P.evaluate("()=>document.querySelector('#T .sed').classList.contains('full')")
                chk(full[0] and full[1]==1280 and not off,'전체 화면: 창 전체로 커지고 Esc로 닫힘',[full,off])
                await P.screenshot(path=os.path.join(HERE,'shot143_pc.png'))
            else:
                await P.wait_for_timeout(300)
                info=await P.evaluate("""()=>{const w=document.querySelector('#T .sed'),bad=[...w.querySelectorAll('button')].filter(b=>b.offsetParent&&b.scrollWidth>b.clientWidth+1).map(b=>b.textContent);return {sw:document.documentElement.scrollWidth,ww:w.scrollWidth,cw:w.clientWidth,bad,h:Math.round(w.querySelector('.sedbar').getBoundingClientRect().height)}}""")
                chk(info['ww']<=info['cw']+1 and not info['bad'],'휴대폰: 도구 줄이 여러 줄로 접히고 가로로 넘치지 않음 · 단추 글자 안 잘림',info)
                await P.screenshot(path=os.path.join(HERE,'shot143_m.png'))
            await cx.close()
        await b.close()
    chk(not E,'화면 오류 없음',E)
    print('== shot143:', '모두 통과' if all(R) else f'{R.count(False)} FAIL', E)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
