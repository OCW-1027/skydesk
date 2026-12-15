# 대체편 찾기: 실시간으로 보기에서 지연 편(TW101 11/29) — 계획 기준 시각 차이, 기본 인원, 누적 칸
import os as _o,sys as _s
if not _o.path.exists('/tmp/ld/live.json'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/ld/live.json)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
TXT=open('/tmp/ld/live.json',encoding='utf-8').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1600,'height':950});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        HTML=open('/home/claude/barchart2/dist/index.html',encoding='utf-8').read()
        await pg.route('https://skydesk-commercial.pages.dev/**',lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=HTML))
        await pg.route('https://raw.githubusercontent.com/**',lambda r:r.fulfill(status=200,content_type='text/plain; charset=utf-8',body=TXT,headers={'Access-Control-Allow-Origin':'*'}))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('https://skydesk-commercial.pages.dev/');await pg.wait_for_timeout(3500)
        await pg.evaluate("go('chart')");await pg.fill('#dDate','2026-11-29');await pg.dispatch_event('#dDate','change');await pg.select_option('#dDays','3');await pg.wait_for_timeout(800)
        for mode in ['2','1','0']:
            await pg.select_option('#lvMode2',mode);await pg.wait_for_timeout(600)
            ids=await pg.evaluate("[...document.querySelectorAll('.bar[data-id^=\"TW101|\"]')].map(b=>b.dataset.id)")
            if mode=='2':print(ids)
            tid=[i for i in ids if '2026-11-29' in i or '20261129' in i]
            await pg.click(f'.bar[data-id="{tid[0]}"]')
            await pg.wait_for_timeout(300);await pg.click('[data-act="alt"]');await pg.wait_for_timeout(400)
            print('mode',mode,'|',(await pg.inner_text('#altBox .msg')),'| need',await pg.input_value('#altNeed'))
            print(await pg.inner_text('.altsum'))
            print((await pg.inner_text('.altt')).replace('\t',' ')[:700])
            if mode=='2':await pg.locator('#altBox').screenshot(path='/tmp/alt.jpg',type='jpeg',quality=75)
            await pg.click('#altClose');await pg.wait_for_timeout(200)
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
