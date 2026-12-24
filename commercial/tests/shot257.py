# 3.162.0: 노선 검토서 · 지점 일일 운항표 — 공통 틀 v2, 한 · 영
import asyncio,os,re,subprocess,sys
from playwright.async_api import async_playwright
OUT=os.environ.get('SHOT','/tmp/k');os.makedirs(OUT,exist_ok=True);BAD=[]
def ck(o,n,x=''):
    print('ok  ' if o else 'FAIL',n,'' if o else x)
    if not o:BAD.append(n)
KO=re.compile('[가-힣]')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for lang,vw in [('ko',1440),('en',1440),('ko',390),('en',390)]:
            cx=await b.new_context(viewport={'width':vw,'height':1000});pg=await cx.new_page();E=[]
            pg.on('pageerror',lambda e:E.append(str(e)))
            async def route(r):
                u=r.request.url.split('?')[0]
                if '/live-data/' in u:
                    f='/tmp/ctw/out/'+u.split('/live-data/')[1]
                    if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
                return await r.fulfill(status=404)
            await pg.route('**/raw.githubusercontent.com/**',route)
            await pg.add_init_script("window.__SD_NOLOGIN__=true;Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__clip=t}}});try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
            await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2500)
            await pg.evaluate("go('mkt')");await pg.wait_for_timeout(5000)
            t=f'{lang}{vw}'
            for k in ['ICN-NRT','GMP-CJU']:
                await pg.evaluate(f"(()=>{{const b=document.createElement('button');b.dataset.rrk='{k}';document.body.appendChild(b);b.click();b.remove();}})()");await pg.wait_for_timeout(500)
                x=await pg.inner_text('#rrBody');await pg.click('#rrCopy');await pg.wait_for_timeout(100);c=await pg.evaluate('window.__clip||""');ck(k in c and len(c)>300,f'{t} {k} 복사 글',c[:80])
                ck(k in x and await pg.evaluate("document.querySelectorAll('#rrBody h3').length")>=8,f'{t} {k} 절 8개 이상')
                ck('NaN' not in x and 'undefined' not in x and 'null' not in x,f'{t} {k} 빈 값 없음',re.findall(r'.{20}(?:NaN|undefined|null).{20}',x))
                if lang=='en':ck(not KO.search(x) and not KO.search(c),f'{t} {k} 한국어 없음',re.findall(r'[^\n]*[가-힣][^\n]*',x+c)[:6])
                ck(await pg.evaluate("(()=>{const e=document.getElementById('rrBody');return e.scrollWidth<=e.clientWidth+1})()"),f'{t} {k} 가로 넘침 없음')
                if k=='ICN-NRT':
                    await pg.click('#rrPrint');await pg.wait_for_timeout(300)
                    ck(await pg.evaluate("!document.getElementById('wkPrn').hidden"),f'{t} 미리보기')
                    await pg.evaluate("window.print=()=>{}");await pg.click('#rvPGo')
                    if vw==1440:
                        f=f'{OUT}/rr_{lang}.pdf';await pg.pdf(path=f,prefer_css_page_size=True,print_background=True);n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout).group(1));ck(n<=4,f'{t} 인쇄 4쪽 이하',n)
                    else: await pg.screenshot(path=f'{OUT}/rr_m_{lang}.png',full_page=False)
                    await pg.click('#rvPX')
            if vw==1440:
                await pg.click('#rrClose');await pg.evaluate("go('stn')");await pg.select_option('#stSel','CJU');await pg.wait_for_timeout(300);await pg.click('#stPr');await pg.wait_for_timeout(700)
                for fm in ['time','turn']:
                    await pg.select_option('#prFmt',fm);await pg.wait_for_timeout(500)
                    x=await pg.inner_text('#prSheets');ck(await pg.evaluate("document.querySelectorAll('#prSheets tbody tr').length")>3,f'{t} 운항표 {fm} 줄')
                    if lang=='en':ck(not KO.search(x),f'{t} 운항표 {fm} 한국어 없음',re.findall(r'[^\n]*[가-힣][^\n]*',x)[:6])
                    f=f'{OUT}/stn_{fm}_{lang}.pdf';await pg.pdf(path=f,prefer_css_page_size=True,print_background=True)
            ck(not E,f'{t} 화면 오류 없음',E[:3]);await cx.close()
        await b.close()
    print('== shot257:','모두 통과' if not BAD else f'{len(BAD)} 실패',BAD);sys.exit(1 if BAD else 0)
asyncio.run(main())
