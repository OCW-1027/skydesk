import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true')
        await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(5000)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(800)
        await pg.click('#dsTab button[data-v="fc"]');await pg.wait_for_timeout(3000)
        await pg.click('#fcAcc summary');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#fcBody');i=t.find('예측 정확도 —');print(t[i:i+500])
        j=t.find('목표 미달 예상 편');print(t[j:j+600])
        k=t.find('운임 · 재고 점검');print(t[k:k+500])
        await pg.screenshot(path='/tmp/f1.png',full_page=True)
        print('errs',E)
        await b.close()
asyncio.run(main())
