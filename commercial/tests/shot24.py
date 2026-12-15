# 실제 수집 파일(인천공항 응답) + 한국공항공사 응답 모양으로 「받은 자료 확인」 확인
import os as _o,sys as _s
if not _o.path.exists('/tmp/real/real.json'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/real/real.json)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio,json
from playwright.async_api import async_playwright
TXT=open('/tmp/real/real.json',encoding='utf-8').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("t=>{const h={name:'실시간수집',getFileHandle:async n=>({getFile:async()=>new File([t],n)})};window.showDirectoryPicker=async()=>h;}",TXT)
        await pg.evaluate("go('live')");await pg.select_option('#lvSrc','hub');await pg.wait_for_timeout(300)
        for code in ['7C','RS']:
            await pg.fill('#lvCode',code);await pg.dispatch_event('#lvCode','change')
            await pg.click('#lvDirPick');await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelector('#lvPrev').closest('details').open=true")
            print(code,'msg:',await pg.inner_text('#lvMsg'))
            print(' prevN:',await pg.inner_text('#lvPrevN'))
            print(' '+await pg.evaluate("[...document.querySelectorAll('#lvPrev tr')].slice(0,6).map(r=>r.innerText.replace(/\\s+/g,' ')).join('\\n ')"))
        print('raw:',(await pg.inner_text('#lvRaw'))[:400].replace('\n',' / '))
        print('diag:',(await pg.inner_text('#lvDiag'))[:500])
        print('errs',E);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
