# 근무표 휴대폰(3.25.3): 탭마다 화면 전체가 옆으로 넓어지지 않는지(빈 상태 · 직원 1명 · 예시 자료)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        for dev in ['Galaxy S9+','iPhone 13']:
            m=await b.new_context(**p.devices[dev]);pg=await m.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
            await pg.evaluate("go('sft')");await pg.wait_for_timeout(300)
            for state in ['empty','one','sample']:
                if state=='one':
                    await pg.click('#sfTab button[data-v="emp"]');await pg.wait_for_timeout(200);await pg.click('#sfEmpAdd');await pg.wait_for_timeout(200);await pg.click('#sfTab button[data-v="ros"]');await pg.wait_for_timeout(300)
                if state=='sample':
                    await m.close();m=await b.new_context(**p.devices[dev]);pg=await m.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
                    await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500);await pg.evaluate("go('sft')");await pg.wait_for_timeout(300);await pg.click('#sfSample');await pg.wait_for_timeout(500)
                for t in ['ros','req','emp','pat','need','rule']:
                    await pg.click(f'#sfTab button[data-v="{t}"]');await pg.wait_for_timeout(250)
                    w=await pg.evaluate("[document.documentElement.scrollWidth,document.documentElement.clientWidth]")
                    if w[0]>w[1]+1:print(dev,state,t,'OVERFLOW',w)
                    if state=='sample' and dev=='Galaxy S9+':await pg.screenshot(path=f'/tmp/mw_{t}.png')
            await m.close()
        print('done errs',E);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
