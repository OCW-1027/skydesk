# 도움말 사용법 영상 창
import sys as _s
print('SKIP: 옛 도움말 영상(iframe) 시험 — 지금은 video, shot104가 대신함(3.52.2)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route('https://drive.google.com/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<body style="background:#222;color:#fff;font:30px sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">Drive 미리보기 자리</body>'))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.click('#helpBtn');await pg.wait_for_timeout(300)
        print('marks',await pg.evaluate("document.querySelectorAll('#helpBody .hvid').length"),await pg.inner_text('#helpVid'))
        await pg.click('#helpVid');await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/v1.jpg',type='jpeg',quality=70)
        print('link box removed',await pg.locator('#vidSetT').count()==0)
        await pg.click('#vidList button[data-vk="1"]');await pg.wait_for_timeout(800)
        print('iframe',await pg.get_attribute('#vidBox iframe','src'),await pg.get_attribute('#vidDlA','href'))
        await pg.screenshot(path='/tmp/v2.jpg',type='jpeg',quality=70)
        await pg.click('#vidClose');await pg.wait_for_timeout(200)
        await pg.click('#h-bar .hvid');await pg.wait_for_timeout(500)
        print('ch2',await pg.inner_text('#vidTitle'),await pg.get_attribute('#vidBox iframe','src'))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(200)
        print('closed',await pg.evaluate("document.getElementById('vid').hidden"),'help still',await pg.evaluate("!document.getElementById('help').hidden"))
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
