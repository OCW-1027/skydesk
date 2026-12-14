# 경영진용 한눈 요약 보고서
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':4200});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(600)
        await pg.click('#dsTab button[data-v="rpt"]');await pg.wait_for_timeout(700)
        print('heads:',await pg.evaluate("[...document.querySelectorAll('#rpView h3')].map(h=>h.textContent).join(' / ')"))
        print('msgs:',await pg.evaluate("document.querySelector('.rpmsg')?.innerText"))
        await pg.locator('#rpView').screenshot(path='/tmp/rw/rpn_w.png')
        await pg.select_option('#rpSc','reg');await pg.wait_for_timeout(400)
        print('reg chips:',await pg.evaluate("[...document.querySelectorAll('#rpPick .rpck')].map(x=>x.innerText).join(' | ')"))
        await pg.click('#rpPick .rpck >> nth=1');await pg.wait_for_timeout(400)
        print('sub:',await pg.inner_text('.rphead p'))
        await pg.screenshot(path='/tmp/rw/rpn_reg.png',full_page=True)
        await pg.select_option('#rpSc','rt');await pg.wait_for_timeout(400)
        await pg.click('#rpPick .rpgrp >> nth=0 >> .rpck >> nth=0');await pg.wait_for_timeout(400)
        print('sub rt:',await pg.inner_text('.rphead p'))
        await pg.screenshot(path='/tmp/rw/rpn_rt.png',full_page=False)
        await pg.select_option('#rpSc','all');await pg.wait_for_timeout(300)
        await pg.click('#rpView tr[data-rg] >> nth=0');await pg.wait_for_timeout(400);print('clicked reg ->',await pg.inner_text('.rphead p'))
        await pg.select_option('#rpSc','all');await pg.wait_for_timeout(300)
        print('mail:',await pg.evaluate("__tw.x.rpBuild().txt"))
        await pg.select_option('#rpK','M');await pg.wait_for_timeout(500);print('M heads:',await pg.evaluate("[...document.querySelectorAll('#rpView h3')].map(h=>h.textContent).join(' / ')"))
        await pg.locator('#rpView').screenshot(path='/tmp/rw/rpn_m.png')
        await pg.select_option('#rpK','W');await pg.wait_for_timeout(400)
        await pg.emulate_media(media='print');await pg.evaluate("document.body.classList.add('rpron')");await pg.pdf(path='/tmp/rw/rpn.pdf',format='A4',print_background=True,margin={'top':'12mm','bottom':'12mm','left':'12mm','right':'12mm'})
        await pg.evaluate("document.body.classList.remove('rpron')");await pg.emulate_media(media='screen')
        pm=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto('file:///home/claude/barchart2/dist/index.html#notour');await pm.wait_for_timeout(1500)
        await pm.evaluate("go('dash')");await pm.wait_for_timeout(500);await pm.evaluate("document.querySelector('#dsTab button[data-v=rpt]').click()");await pm.wait_for_timeout(600)
        ow=await pm.evaluate("[document.documentElement.scrollWidth,innerWidth]");print('mobile width',ow)
        await pm.locator('#rpView').screenshot(path='/tmp/rw/rpn_mob.png')
        print('errs',E)
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
