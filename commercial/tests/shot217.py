# (옛 shot212 → 217) 3.101.3 좌석 블록 대장(예약 입력) ↔ 단체 · 인센티브(영업) — 역할 안내 · 서로 오가기(같은 자료)
import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    bad=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:300]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        for W in (1440,390):
            pg=await b.new_page(viewport={'width':W,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1800)
            await pg.evaluate("go('gpl')");await pg.wait_for_timeout(500)
            ri=await pg.inner_text('#pGpl .roleinfo');chk('좌석 블록 대장' in ri and '진행 단계' in ri,f'{W}: 단체 · 인센티브 역할 안내')
            await pg.click('#gpNew');await pg.wait_for_timeout(200)
            fk=await pg.evaluate("[...document.querySelectorAll('#gpFn option')].map(o=>o.value).find(v=>v.endsWith('|ICN'))");await pg.select_option('#gpFn',fk);fn,fr=fk.split('|')
            d=await pg.evaluate(f"(()=>{{for(let x=20;x<80;x++){{const d=__tw.day(x);if(__tw.fnOp('{fn}','{fr}',d))return d;}}return ''}})()")
            await pg.fill('#gpNm','연동 시험 단체');await pg.select_option('#gpFTy','G');await pg.fill('#gpF',d);await pg.fill('#gpS','20');await pg.select_option('#gpFSt','cnf')
            await pg.select_option('#gpRFn','') if await pg.evaluate("[...document.querySelectorAll('#gpRFn option')].some(o=>o.value==='')") else None
            await pg.click('#gpFSave');await pg.wait_for_timeout(500)
            await pg.click('#gpTbl [data-gpled]');await pg.wait_for_timeout(600)
            q=await pg.input_value('#lgQ');vis=await pg.evaluate("!document.getElementById('enLed').hidden");chk(vis and q=='연동 시험 단체',f'{W}: 목록 「좌석」 → 좌석 블록 대장(그 건으로 찾기)',[vis,q])
            ri=await pg.inner_text('#enLed .roleinfo');tab=await pg.inner_text('#enTab');chk('좌석 블록 대장' in tab and '단체 · 인센티브' in ri and '관리대장' not in tab,f'{W}: 탭 이름 「좌석 블록 대장」 · 역할 안내',tab)
            st=await pg.inner_text('#lgTbl [data-lgp]');chk('확정' in st,f'{W}: 대장에 영업 단계 표시',st)
            await pg.click('#lgTbl [data-lgp]');await pg.wait_for_timeout(600)
            r=await pg.evaluate("({pg:!document.getElementById('pGpl').hidden,dlg:!document.getElementById('gpDlg').hidden,ent:document.getElementById('entry').hidden,nm:document.getElementById('gpNm').value})")
            chk(r['pg'] and r['dlg'] and r['ent'] and r['nm']=='연동 시험 단체',f'{W}: 영업 단계 → 단체 · 인센티브의 그 건 열기',r)
            if W==390:
                sw=await pg.evaluate("document.documentElement.scrollWidth");chk(sw<=391,'390: 가로 넘침 없음',sw)
            await pg.close()
        chk(not E,'화면 오류 없음',E);await b.close()
    print(f"\n== shot217: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
