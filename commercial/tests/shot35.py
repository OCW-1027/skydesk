# 도움말 개편: 묶음 목차 · 검색 · 그림 · 이 화면 열기 · 목차 이동 위치 · 휴대폰
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':900});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.click('#helpBtn');await pg.wait_for_timeout(500)
        print('figs',await pg.evaluate("[...document.querySelectorAll('#helpBody .hfig img')].filter(i=>i.complete&&i.naturalWidth>0).length"),'groups',await pg.evaluate("document.querySelectorAll('#helpToc .htg').length"))
        for sid in ['h-live','h-mkt','h-faq']:
            await pg.click(f'#helpToc [data-go="{sid}"]');await pg.wait_for_timeout(300)
            print(sid,await pg.evaluate(f"Math.round(document.getElementById('{sid}').getBoundingClientRect().top)"))
        await pg.fill('#helpQ','슬롯');await pg.wait_for_timeout(200);print('search',await pg.inner_text('#helpQn'));await pg.fill('#helpQ','')
        await pg.click('#h-slot [data-hopen]');await pg.wait_for_timeout(700);print('open slot',await pg.evaluate("!document.getElementById('pSlot').hidden&&document.getElementById('help').hidden"))
        await pg.close()
        pg=await b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#helpTocBtn');await pg.wait_for_timeout(200);await pg.click('#helpToc [data-go="h-bar"]');await pg.wait_for_timeout(300)
        print('mobile toc closed',await pg.evaluate("!document.getElementById('helpToc').classList.contains('open')"))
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
