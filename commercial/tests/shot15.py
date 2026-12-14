import asyncio,subprocess,sys,re
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
def info(f):
    o=subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout
    return re.search(r'Pages:\s+(\d+)',o).group(1)+'p '+re.search(r'Page size:\s+(.*)',o).group(1).strip()
async def pdf(pg,f):
    await pg.pdf(path=f,prefer_css_page_size=True,print_background=True);return info(f)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[];cx=await b.new_context(viewport={'width':1440,'height':900});pg=await cx.new_page()
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        # 자료 조금 넣기(결항 · 지연 · 블록 · 전세 · 예약)
        await pg.evaluate("""(()=>{const t0=document.getElementById('dDate').value,a=dnum(t0),L=genLegs((a-1)*1440,(a+3)*1440).filter(l=>l.date===t0&&(l.from==='FUK'||l.to==='FUK'));
          L.slice(0,8).forEach((l,i)=>setBooked(l,{b:120+i*7},t0));
          const g=L[2];grpSave(grpNew({ty:'B',nm:'OO여행사',fn:g.fn,fr:g.from,to:g.to,f:g.date,t:g.date,dow:'1234567',s:20,ok:0,tl:30}));
          chxSave(chxNew({kind:'C',fn:'TW9901',fr:'FUK',to:'CJU',ef:t0,et:t0,dow:'1234567',dep:600,arr:690,ty:'NB',cn:'OO관광',cst:'Q',cs:180}));
          DB.memo=DB.memo||{};})()""")
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(500)
        # 1) 바차트
        await pg.click('#prBtn');await pg.wait_for_timeout(700)
        print('1) open',await pg.inner_text('#prState'),'| pages',await pg.evaluate("document.querySelectorAll('#prSheets .pp').length"),'| class',await pg.evaluate("document.body.className"))
        await pg.screenshot(path='/tmp/pr/1_preview.png')
        print('   pdf A4 day',await pdf(pg,'/tmp/pr/chart_a4.pdf'))
        ov=await pg.evaluate("""[...document.querySelectorAll('#prSheets .pp')].map(p=>{const c=p.querySelector('.pc'),f=p.querySelector('.ppf');return [Math.round(c.getBoundingClientRect().bottom-p.getBoundingClientRect().top),Math.round(f.getBoundingClientRect().top-p.getBoundingClientRect().top),Math.round(p.getBoundingClientRect().height)];})""");print('   chart bottom / footer top / page h',ov[:3])
        await pg.select_option('#prPaper','A3L');await pg.select_option('#prRh','f');await pg.wait_for_timeout(500)
        print('   A3 fit',await pg.inner_text('#prState'),await pdf(pg,'/tmp/pr/chart_a3.pdf'))
        await pg.select_option('#prDpp','0');await pg.select_option('#prRh','s');await pg.select_option('#prPaper','A4L');await pg.wait_for_timeout(500)
        print('   A4 all-days small',await pg.inner_text('#prState'),await pdf(pg,'/tmp/pr/chart_all.pdf'))
        await pg.select_option('#prDpp','1');await pg.select_option('#prRh','l');await pg.check('#prSkip');await pg.wait_for_timeout(500)
        print('   A4 large skip',await pg.inner_text('#prState'))
        await pg.select_option('#prDays','31');await pg.wait_for_timeout(1500);print('   31 days',await pg.inner_text('#prState'),'|',await pg.inner_text('#prMsg'))
        await pg.select_option('#prDays','1');await pg.select_option('#prRh','m');await pg.uncheck('#prSkip');await pg.wait_for_timeout(400)
        # 영업 보기
        await pg.click('#prClose');await pg.click('#segView button[data-v="sales"]');await pg.wait_for_timeout(300);await pg.keyboard.press('Control+p');await pg.wait_for_timeout(600)
        print('   sales view via Ctrl+P open',await pg.evaluate("!document.getElementById('prn').hidden"),await pg.evaluate("document.querySelector('#prSheets .pph .w')?.textContent"),await pdf(pg,'/tmp/pr/chart_sales.pdf'))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(200);print('   esc closed',await pg.evaluate("document.getElementById('prn').hidden"),'| chart restored bars',await pg.evaluate("document.querySelectorAll('#chart .bar').length"))
        await pg.click('#segView button[data-v="ops"]')
        # 2) 지점 운항표
        await pg.evaluate("go('stn')");await pg.select_option('#stSel','FUK');await pg.wait_for_timeout(300);await pg.click('#stPr');await pg.wait_for_timeout(600)
        print('2) stn',await pg.inner_text('#prState'),'| stn',await pg.input_value('#prStn'),await pg.input_value('#prDay'),'| rows',await pg.evaluate("document.querySelectorAll('#prSheets tbody tr').length"),'|',await pg.inner_text('#prSheets .psub'))
        print('   pdf',await pdf(pg,'/tmp/pr/stn_time.pdf'))
        await pg.select_option('#prFmt','turn');await pg.wait_for_timeout(400);print('   turn rows',await pg.evaluate("document.querySelectorAll('#prSheets tbody tr').length"),'|',await pg.inner_text('#prSheets .psub'),await pdf(pg,'/tmp/pr/stn_turn.pdf'))
        await pg.select_option('#prSPaper','A4P');await pg.select_option('#prSDays','3');await pg.select_option('#prStn','ICN');await pg.wait_for_timeout(600);print('   ICN 3d portrait',await pdf(pg,'/tmp/pr/stn_icn.pdf'),'| days',await pg.evaluate("document.querySelectorAll('#prSheets .pday').length"))
        await pg.uncheck('#prBk');await pg.uncheck('#prGrp');await pg.uncheck('#prCt');await pg.select_option('#prFmt','time');await pg.wait_for_timeout(400);print('   no bk/grp/ct cols',await pg.evaluate("document.querySelectorAll('#prSheets thead th').length"))
        await pg.check('#prBk');await pg.check('#prGrp');await pg.check('#prCt');await pg.select_option('#prSPaper','A4L');await pg.select_option('#prSDays','1');await pg.select_option('#prStn','FUK')
        await pg.click('#prClose')
        # 3) 영업 요약
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(600);await pg.click('#dsPr');await pg.wait_for_timeout(700)
        print('3) dash',await pg.inner_text('#prState'),'| svg',await pg.evaluate("document.querySelectorAll('#prSheets svg').length"),'| rows',await pg.evaluate("document.querySelectorAll('#prSheets .pg2 tbody tr').length"))
        fit=await pg.evaluate("""(()=>{const p=document.querySelector('#prSheets .pp'),r=p.getBoundingClientRect(),o=[];p.querySelectorAll('.pcd').forEach(c=>{o.push([c.scrollHeight,c.clientHeight]);});return {cards:o,foot:Math.round(p.querySelector('.ppf').getBoundingClientRect().bottom-r.top),h:Math.round(r.height)};})()""");print('   fit',fit)
        print('   pdf',await pdf(pg,'/tmp/pr/dash.pdf'))
        await pg.check('#prAll');await pg.check('#prRev');await pg.wait_for_timeout(500);print('   +table +rev',await pg.inner_text('#prState'),await pdf(pg,'/tmp/pr/dash_all.pdf'))
        await pg.uncheck('#prAll');await pg.uncheck('#prRev');await pg.wait_for_timeout(300)
        await pg.click('#prClose');await pg.wait_for_timeout(200);print('   back to dash',await pg.evaluate("!document.getElementById('dash').hidden"))
        # 4) 탭을 누르면 닫힘 · 설정 기억
        await pg.keyboard.press('Control+p');await pg.wait_for_timeout(400);print('4) ctrl+p in dash kind',await pg.evaluate("document.querySelector('#prKind [aria-pressed=true]').dataset.v"))
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(300);print('   tab closes',await pg.evaluate("document.getElementById('prn').hidden"),await pg.evaluate("document.body.classList.contains('pron')"),'| saved',await pg.evaluate("JSON.stringify(DB.ui.pr)"))
        # 5) 휴대폰
        m=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True);mp=await m.new_page();mp.on('pageerror',lambda e: errs.append('M '+str(e)))
        await mp.add_init_script('window.__SD_NOLOGIN__=true');await mp.goto(URL);await mp.wait_for_timeout(1500);await mp.evaluate("document.getElementById('prBtn').click()");await mp.wait_for_timeout(600);await mp.screenshot(path='/tmp/pr/m_preview.png')
        print('5) mobile scale',await mp.evaluate("document.getElementById('prSheets').style.transform"))
        await pg.evaluate("go('chart')");await pg.click('#prBtn');await pg.wait_for_timeout(400);await pg.click('#prGo');await pg.wait_for_timeout(1300);print('6) print click msg:',await pg.inner_text('#prMsg'));await pg.click('#helpBtn');await pg.wait_for_timeout(300);print('   help toc has 14-2',await pg.evaluate("[...document.querySelectorAll('#helpToc button')].some(b=>b.textContent.indexOf('14-2')===0)"),'| prn closed by help?',await pg.evaluate("document.getElementById('prn').hidden"))
        print('errs',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
