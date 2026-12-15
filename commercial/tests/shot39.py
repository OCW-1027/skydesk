# 공개 자료 가져오기 · 공급석 추정표
import os as _o,sys as _s
if not _o.path.exists('/tmp/mkt/icn_test.csv'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/mkt/icn_test.csv)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true;try{localStorage.setItem("skd.mkSrc","pub")}catch(e){}');   # 3.43.0: 2024-09 이후 가져오기는 「항공포털」 기준에서 확인(실적 파일 기준은 기본 자료가 2026-11까지라 새 달이 없음)
        await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(3000)
        await pg.click('#mkPubBtn');await pg.wait_for_timeout(500)
        await pg.set_input_files('#mkpFile','/tmp/mkt/icn_test.csv');await pg.wait_for_timeout(1500)
        print('map',await pg.evaluate("['mkpY','mkpM','mkpYm','mkpAl','mkpDep','mkpArr','mkpAp','mkpKind','mkpIo','mkpF'].map(i=>i+':'+document.getElementById(i).selectedOptions[0].textContent).join(' | ')"))
        print('pax',await pg.evaluate("[...document.querySelectorAll('.mkpPax')].map(x=>x.parentElement.textContent.trim()+(x.checked?'*':'')).join(', ')"))
        await pg.click('#mkpPrev');await pg.wait_for_timeout(1500)
        print('prev',await pg.evaluate("document.querySelector('.mkpprev').innerText"))
        await pg.screenshot(path='/tmp/mkp1.png')
        await pg.click('#mkpGo');await pg.wait_for_timeout(3500)
        await pg.click('#mkpX');await pg.wait_for_timeout(800)
        print('src',await pg.evaluate("document.getElementById('mkSrc').textContent"))
        print('est',await pg.evaluate("document.querySelector('.mkest')?.innerText"))
        print('kpi',await pg.evaluate("[...document.querySelectorAll('.mkk .kpi')].map(k=>k.innerText.replace(/\\n/g,' ')).join(' || ')"))
        await pg.screenshot(path='/tmp/mkp2.png',full_page=False)
        await pg.click('#mkEstCfg');await pg.wait_for_timeout(800)
        print('cfg rows',await pg.evaluate("document.querySelectorAll('#mkcDlg .mkctbl tr').length"),await pg.evaluate("document.querySelector('#mkcDlg .mkpin p:nth-of-type(2)').innerText"))
        await pg.screenshot(path='/tmp/mkp3.png')
        # 수동 값 입력: 첫 항공사 좌석
        await pg.fill('#mkcDlg input.mkci.n >> nth=0','200');await pg.dispatch_event('#mkcDlg input.mkci.n >> nth=0','change');await pg.wait_for_timeout(500)
        await pg.click('#mkcDlg [data-mkcal] >> nth=0');await pg.wait_for_timeout(500)
        print('rt rows',await pg.evaluate("document.querySelectorAll('#mkcDlg .mkctbl')[1].rows.length"))
        await pg.click('#mkcX');await pg.wait_for_timeout(800)
        print('kpi2',await pg.evaluate("[...document.querySelectorAll('.mkk .kpi')].slice(1,4).map(k=>k.innerText.replace(/\\n/g,' ')).join(' || ')"))
        # 노선 상세
        await pg.click('#mkRtT tr[data-mkrt] >> nth=0');await pg.wait_for_timeout(800)
        print('rd',await pg.evaluate("document.querySelector('#mkRd table tr:nth-child(2)')?.innerText"))
        await pg.screenshot(path='/tmp/mkp4.png')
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
