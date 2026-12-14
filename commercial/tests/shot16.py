import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[];cx=await b.new_context(viewport={'width':1440,'height':900},permissions=['clipboard-read','clipboard-write'],accept_downloads=True);pg=await cx.new_page()
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        # 1) 내보내기
        await pg.evaluate("go('sched')");await pg.wait_for_timeout(300)
        await pg.click('#pCopy');await pg.wait_for_timeout(300);t=await pg.evaluate("navigator.clipboard.readText()");L=t.split('\n')
        print('1) copy lines',len(L),'|',L[0],'|',L[1],'|',await pg.inner_text('#pMsg2'))
        async with pg.expect_download() as d:
            await pg.click('#pCsv')
        dl=await d.value;path=await dl.path();raw=open(path,'rb').read();print('   csv',dl.suggested_filename,len(raw),'bom',raw[:3]==b'\xef\xbb\xbf',raw[3:40].decode('utf-8'))
        # 2) 같은 표를 붙이면 변화 없음
        await pg.fill('#siTxt',t);await pg.wait_for_timeout(500)
        print('2) same',await pg.inner_text('#siMsg'),'| apply disabled',await pg.is_disabled('#siApply'))
        # 3) 고쳐서 붙이기
        rows=L[1:];r=rows[0].split('\t');r[3]='10:05';r[5]='135';rows[0]='\t'.join(r);gone=rows.pop(1)
        rows+=['TW9001\tICN\tNRT\t07:00\t09:20\t매일\tB737\t2026-12-01\t','9003\tICN\tHAN\t8:00\t10:30\tx2x4x6x\tA330-300\t\t','TW9005\tICN\tZZZ\t25:00\t10:30\t9\tB999\t2026-13-01\t']
        txt='\n'.join([L[0]]+rows)
        await pg.fill('#siTxt',txt);await pg.wait_for_timeout(500)
        print('3) diff',await pg.inner_text('#siMsg'),'|',await pg.evaluate("[...document.querySelectorAll('.sichip')].map(c=>c.innerText.replace(/\\n/g,''))"))
        await pg.locator('#siForm').screenshot(path='/tmp/s16/si_all.png')
        await pg.select_option('#siMode','add');await pg.wait_for_timeout(300);print('   add-mode',await pg.inner_text('#siMsg'))
        await pg.select_option('#siMode','all');await pg.wait_for_timeout(300)
        n0=await pg.evaluate("DB.pats.filter(p=>p.sn==='W26').length")
        await pg.click('#siApply');await pg.wait_for_timeout(300);print('   confirm',(await pg.inner_text('#cfmMsg')).replace('\n',' / ')[:160])
        await pg.click('#cfmOk');await pg.wait_for_timeout(500)
        n1=await pg.evaluate("DB.pats.filter(p=>p.sn==='W26').length")
        print('   applied',n0,'->',n1,'|',await pg.inner_text('#siMsg'),'| HAN',await pg.evaluate("!!DB.stn.HAN"),'| row label',await pg.evaluate("[...document.querySelectorAll('#patTbl td')].filter(td=>td.textContent==='붙여 넣기').length"))
        # 바차트에 새 편 나옴
        print('   legs TW9001 on 12-01',await pg.evaluate("genLegs((dnum('2026-12-01')-1)*1440,(dnum('2026-12-01')+1)*1440).filter(l=>l.fn==='TW9001'&&l.date==='2026-12-01').length"),'| TW102 gone',await pg.evaluate("genLegs((dnum('2026-12-01')-1)*1440,(dnum('2026-12-03'))*1440).filter(l=>l.fn==='"+gone.split('\t')[0]+"').length"))
        # 4) 휴지통에서 되살리기
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300)
        lab=await pg.evaluate("[...document.querySelectorAll('#trTbl tr')].slice(1,3).map(r=>r.innerText.replace(/\\t/g,' | '))");print('4) trash',lab)
        await pg.locator('#trTbl button').first.click();await pg.wait_for_timeout(300)
        if not await pg.is_hidden('#cfm'):await pg.click('#cfmOk');await pg.wait_for_timeout(300)
        print('   restored',await pg.evaluate("DB.pats.filter(p=>p.sn==='W26').length"),'| TW9001',await pg.evaluate("DB.pats.some(p=>p.fn==='TW9001')"),'| trash now',await pg.evaluate("DB.trash.filter(t=>t.kind==='sched').map(t=>t.label)"))
        # 5) 영문 다른 순서 · 추가만
        await pg.evaluate("go('sched')");await pg.select_option('#siMode','add')
        await pg.fill('#siTxt','Flight\tDays\tFrom\tTo\tSTD\tSTA\tEqp\nTW9101\tD\tICN\tKIX\t0900\t1050\t737\nTW9102\t1-5\tKIX\tICN\t1200\t1400\t737\n');await pg.wait_for_timeout(500)
        print('5) en',await pg.inner_text('#siMsg'))
        await pg.click('#siApply');await pg.click('#cfmOk');await pg.wait_for_timeout(400);print('   dow',await pg.evaluate("DB.pats.filter(p=>p.fn.startsWith('TW910')).map(p=>p.fn+':'+p.dow+':'+p.dep)"))
        # 6) 권한: 관리자 아님
        await pg.evaluate("DB.adm={on:1,u:Date.now(),users:{a:{id:'a',nm:'관리',role:'A'},e:{id:'e',nm:'입력',role:'E'}}};DB.ui.me='입력'")
        await pg.fill('#siTxt','TW9201\tICN\tKIX\t09:00\t10:50\tD\tB737\t\t');await pg.wait_for_timeout(400);print('6) non-admin disabled',await pg.is_disabled('#siApply'))
        await pg.evaluate("DB.adm={on:0,users:{}};DB.ui.me=''");await pg.fill('#siTxt','');
        # 7) 대체편
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(500)
        lid=await pg.evaluate("(()=>{const ids=[...document.querySelectorAll('#chart .bar[data-id]')].map(e=>e.dataset.id),L=genLegs(dnum(__tw.day(-3))*1440,dnum(__tw.day(10))*1440),n={};L.forEach(l=>{const k=l.from+l.to;n[k]=(n[k]||0)+1;});return ids.find(id=>{const l=L.find(x=>x.id===id);return l&&l.from==='ICN'&&n[l.from+l.to]>=12;})||ids[0];})()")
        await pg.evaluate(f"document.querySelector('#chart .bar[data-id=\"{lid}\"]').scrollIntoView({{block:'center',inline:'center'}})")
        await pg.locator(f'#chart .bar[data-id="{lid}"]').click();await pg.wait_for_timeout(300)
        await pg.click('#detail [data-act="alt"]');await pg.wait_for_timeout(500)
        print('7) alt',lid,'|',await pg.inner_text('#altBox .altsum'),'| rows',await pg.evaluate("document.querySelectorAll('#altBox .altt tr').length-1"))
        await pg.screenshot(path='/tmp/s16/alt.png')
        await pg.fill('#altNeed','2000');await pg.press('#altNeed','Enter');await pg.wait_for_timeout(300);print('   need 2000',await pg.inner_text('#altBox .altsum'))
        await pg.select_option('#altDays','0');await pg.wait_for_timeout(300);print('   same day rows',await pg.evaluate("document.querySelectorAll('#altBox .altt tr').length-1"))
        await pg.check('#altCity');await pg.select_option('#altDays','1');await pg.wait_for_timeout(300);print('   city ±1 routes',await pg.evaluate("[...new Set([...document.querySelectorAll('#altBox .altt tr td:nth-child(4)')].map(t=>t.textContent))]"))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(200);print('   esc closed',await pg.is_hidden('#altDlg'),'| detail still',await pg.evaluate("!!document.querySelector('#detail [data-act=alt]')"))
        # 결항 편이면 기본값=예약
        await pg.click('#detail [data-act="cnl"]');await pg.wait_for_timeout(300);await pg.click('#detail [data-act="alt"]');await pg.wait_for_timeout(300)
        print('   cancelled need',await pg.input_value('#altNeed'),'| booked',await pg.evaluate(f"(salesRec(genLegs(dnum('{lid.split('|')[1]}')*1440-1440,dnum('{lid.split('|')[1]}')*1440+2880).find(l=>l.id==='{lid}'))||{{}}).b"))
        await pg.locator('#altBox [data-alv]').first.click();await pg.wait_for_timeout(500);print('   jump closes',await pg.is_hidden('#altDlg'))
        # 8) 휴대폰
        m=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True);mp=await m.new_page();mp.on('pageerror',lambda e: errs.append('M '+str(e)))
        await mp.add_init_script('window.__SD_NOLOGIN__=true');await mp.goto(URL);await mp.wait_for_timeout(1500);await mp.evaluate("go('sched')");await mp.wait_for_timeout(300)
        await mp.evaluate("document.getElementById('siTxt').value=document.getElementById('siTxt').placeholder?'TW9301\\tICN\\tNRT\\t09:00\\t11:20\\tD\\tB737\\t\\t':'';document.getElementById('siTxt').dispatchEvent(new Event('input'))");await mp.wait_for_timeout(500)
        await mp.evaluate("document.getElementById('siForm').scrollIntoView()");await mp.screenshot(path='/tmp/s16/m_si.png')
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
