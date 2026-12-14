# 도구 모음 확대 · 축소 버튼, Ctrl+휠, 일수 변경 시 맞춤 복귀
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500);await pg.evaluate("go('chart')");await pg.wait_for_timeout(500)
        v=lambda:pg.inner_text('#zmVal')
        print('start',await v(),await pg.get_attribute('#zmFit','class'))
        await pg.select_option('#dDays','3');await pg.wait_for_timeout(300);print('3days fit',await v())
        for i in range(3):await pg.click('#zmIn')
        await pg.wait_for_timeout(300);print('after +x3',await v(),'scrollLeft',await pg.evaluate("document.getElementById('chart').scrollLeft"),await pg.get_attribute('#zmFit','class'))
        await pg.screenshot(path='/tmp/zm1.jpg',type='jpeg',quality=80,clip={'x':0,'y':0,'width':1500,'height':520})
        await pg.click('#zmOut');await pg.wait_for_timeout(200);print('after -',await v())
        box=await pg.locator('#chart').bounding_box()
        await pg.mouse.move(box['x']+700,box['y']+100);await pg.keyboard.down('Control');await pg.mouse.wheel(0,-100);await pg.keyboard.up('Control');await pg.wait_for_timeout(200)
        print('ctrl+wheel in',await v())
        await pg.click('#zmFit');await pg.wait_for_timeout(200);print('fit',await v())
        await pg.click('#zmIn');await pg.select_option('#dDays','7');await pg.wait_for_timeout(300);print('7days → fit again',await v(),await pg.get_attribute('#zmFit','class'))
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
