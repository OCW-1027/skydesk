# 3.16.4: 예시값 긍정 분포 확인 — 보고서 신호 · 전년 대비 · 수익성 음수 개수
import asyncio,re,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await (await b.new_context(viewport={'width':1440,'height':3000})).new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2500)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(1500)
        await pg.evaluate("(document.querySelector('[data-sxv=rpt]')||[...document.querySelectorAll('#dash button')].find(b=>b.textContent.trim()==='보고서')).click()");await pg.wait_for_timeout(2500)
        H=await pg.evaluate("document.getElementById('rpView').innerHTML");T=await pg.inner_text('#rpView')
        print('signals g/w/b:',H.count('s-g'),H.count('s-w'),H.count('s-b'))
        neg=re.findall(r'[−-]\d+(?:\.\d+)?(?:%p|%)',T);pos=re.findall(r'\+\d+(?:\.\d+)?(?:%p|%)',T)
        print('report neg/pos pct:',len(neg),len(pos),neg[:12])
        i=T.find('판매 보강');print('weak:',T[i:i+260].replace('\n',' | '))
        await pg.locator('#rpView').screenshot(path='/tmp/rw/rp51.png')
        # 수익성
        ok=await pg.evaluate("(()=>{const b=document.querySelector('[data-v=prof]');if(b){b.click();return 1}return 0})()");await pg.wait_for_timeout(2000)
        if ok:
            t=await pg.inner_text('#pfBody');n=re.findall(r'[−-]\d[\d,]*',t);print('profit negatives:',len(n),n[:8])
        # 여행사
        ok=await pg.evaluate("(()=>{const b=document.querySelector('[data-v=agy]');if(b){b.click();return 1}return 0})()");await pg.wait_for_timeout(2000)
        if ok:
            t=await pg.inner_text('#pSales') if await pg.locator('#pSales').count() else await pg.inner_text('body')
            n=re.findall(r'[−-]\d+(?:\.\d+)?%',t);print('agency neg%:',len(n),n[:10])
        print('errors',E[:3])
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
