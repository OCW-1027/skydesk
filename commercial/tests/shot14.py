import asyncio,json
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[];cx=await b.new_context(viewport={'width':1440,'height':900},permissions=['clipboard-read','clipboard-write']);pg=await cx.new_page()
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        await pg.evaluate("go('entry')");await pg.select_option('#enStn','FUK');await pg.wait_for_timeout(300)
        cell=pg.locator('#enTbl input[data-r="0"][data-c="2"]')
        await cell.fill('80');await cell.press('Enter');await pg.wait_for_timeout(200)
        k=await cell.get_attribute('data-k');b0=await pg.evaluate(f"enteredRec({{id:'{k}'}}).b")
        await cell.fill('+5');await cell.press('Enter');await pg.wait_for_timeout(200)
        print('1) 80 →',b0,'| +5 shows',await cell.input_value(),'b',await pg.evaluate(f"enteredRec({{id:'{k}'}}).b"))
        await cell.fill('-10');await cell.press('Enter');await pg.wait_for_timeout(200);print('   -10 shows',await cell.input_value())
        await cell.fill('abc');await cell.press('Enter');await pg.wait_for_timeout(200);print('2) bad shows',await cell.input_value(),'|',await pg.inner_text('#enMsg'))
        # 3) 붙여 넣기
        await pg.evaluate("""(()=>{const el=document.querySelector('#enTbl input[data-r="1"][data-c="0"]');el.focus();const dt=new DataTransfer();dt.setData('text/plain','70\\t71\\t72\\r\\n60\\t\\t62\\r\\n');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));})()""")
        await pg.wait_for_timeout(200)
        g=await pg.evaluate("""[1,2].map(r=>[0,1,2].map(c=>{const e=document.querySelector(`#enTbl input[data-r="${r}"][data-c="${c}"]`);return e?e.value:'·';}))""")
        print('3) paste grid',g,'|',await pg.inner_text('#enMsg'))
        # 4) 요일별
        await pg.fill('#enDow input[data-w="1"]','50');await pg.fill('#enDow input[data-w="6"]','90');await pg.click('#enDowBtn');await pg.wait_for_timeout(300)
        print('4) dow',await pg.inner_text('#enMsg'))
        mon=await pg.evaluate("""(()=>{const out=[];document.querySelectorAll('#enTbl input[data-k]').forEach(e=>{const d=e.dataset.k.split('|')[1];const w=((Math.round(Date.UTC(...d.split('-').map((x,i)=>i==1?x-1:+x))/864e5)+3)%7+7)%7+1;if(w===1||w===6)out.push(w+':'+e.value);});return [...new Set(out)];})()""")
        print('   mon/sat values',mon)
        # 5) 전부 +1
        e1=pg.locator('#enTbl input[data-r="3"][data-c="0"]');await e1.fill('');await e1.press('Enter');await e1.fill('+3');await e1.press('Enter');await pg.wait_for_timeout(200);print('   +3 on empty →',repr(await e1.input_value()),await pg.inner_text('#enMsg'))
        await pg.fill('#enAll','+1');await pg.click('#enAllBtn');await pg.wait_for_timeout(300);print('5) all',await pg.inner_text('#enMsg'),'| mon now',await pg.evaluate("""[...document.querySelectorAll('#enTbl input[data-k]')].slice(0,6).map(e=>e.value)"""))
        # 6) 복사
        await pg.click('#enCopy');await pg.wait_for_timeout(300);t=await pg.evaluate("navigator.clipboard.readText()");print('6) copy',repr(t[:160]),'| lines',len(t.split('\n')))
        # 7) 노선 검색
        await pg.select_option('#enStn','');await pg.fill('#enQ','FUK-ICN');await pg.wait_for_timeout(300);print('7) route rows',await pg.evaluate("[...document.querySelectorAll('#enTbl tr td.k1')].map(x=>x.textContent)"))
        await pg.fill('#enQ','');
        # 8) 입력 현황
        await pg.click('#enTab button[data-v="st"]');await pg.wait_for_timeout(500)
        print('8) status',await pg.inner_text('#isMsg'),'| rows',await pg.evaluate("document.querySelectorAll('#isTbl tr').length-1"),'| who',await pg.evaluate("[...document.querySelectorAll('#isWho tr')].slice(1).map(r=>r.innerText.replace(/\\t/g,' | '))"))
        await pg.locator('#enSt').screenshot(path='/tmp/s14_status.png')
        await pg.check('#isLow');await pg.wait_for_timeout(300);print('   low only rows',await pg.evaluate("document.querySelectorAll('#isTbl tr').length-1"))
        await pg.uncheck('#isLow');await pg.select_option('#isStn','FUK');await pg.wait_for_timeout(300)
        await pg.locator('#isTbl button.wk:not([disabled])').first.click();await pg.wait_for_timeout(300)
        print('   jump →',await pg.input_value('#enQ'),await pg.input_value('#enStart'),await pg.input_value('#enEnd'),'| in visible',await pg.evaluate("!document.getElementById('enIn').hidden"),'rows',await pg.evaluate("[...new Set([...document.querySelectorAll('#enTbl td.k1')].map(x=>x.textContent))]"))
        # 9) 오늘 할 일: 자료 심기
        seed=await pg.evaluate("""(()=>{const t0=document.getElementById('enStart').value;const a=dnum(t0),L=genLegs((a-1)*1440,(a+20)*1440).filter(l=>!l.cnl&&l.kind==='S'&&l.date>=t0);const f=L.filter(l=>l.from==='FUK'||l.to==='FUK');
          const now=Date.now(),day=864e5,s=x=>seatsOf(x);
          // 급락
          const d1=f[2];DB.sales[d1.id]={[dstr(a-10)]:{b:Math.round(s(d1)*.8),u:now-10*day,by:'김'},[dstr(a-1)]:{b:Math.round(s(d1)*.6),u:now-day,by:'김'}};
          // 목표 미달
          const d2=f[4];DB.sales[d2.id]={[dstr(a-1)]:{b:Math.round(s(d2)*.4),tg:85,u:now-day,by:'이'}};
          // 오래된 입력
          const d3=f[6];DB.sales[d3.id]={[dstr(a-12)]:{b:100,u:now-12*day,by:'박'}};
          // 노네임
          const d4=f[1];grpSave(grpNew({ty:'B',nm:'OO여행사 블록',fn:d4.fn,fr:d4.from,to:d4.to,f:d4.date,t:d4.date,dow:'1234567',s:20,ok:0,tl:30}));
          // 협의 중 전세
          chxSave(chxNew({kind:'C',fn:'TW9901',fr:'ICN',to:'CTS',ef:dstr(a+5),et:dstr(a+9),dow:'1234567',dep:600,arr:780,ty:'NB',cn:'OO관광',cst:'Q'}));
          for(const k in DB.sales)stouch(k,Object.keys(DB.sales[k])[0],false);
          return [d1.id,d2.id,d3.id,d4.id];})()""")
        print('9) seeded',seed)
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(600)
        print('   head',await pg.inner_text('#tdDate'),'| cards',await pg.evaluate("[...document.querySelectorAll('.tcard h3')].map(h=>h.innerText.replace(/\\n/g,' '))"),'| badge',await pg.inner_text('#todoN'))
        await pg.select_option('#tdStn','FUK');await pg.wait_for_timeout(300);print('   FUK cards',await pg.evaluate("[...document.querySelectorAll('.tcard h3')].map(h=>h.innerText.replace(/\\n/g,' '))"))
        await pg.screenshot(path='/tmp/s14_todo.png',full_page=True)
        await pg.evaluate("document.querySelector('#tdGrid [data-more]')&&document.querySelector('#tdGrid [data-more]').textContent.includes('나머지')&&document.querySelector('#tdGrid [data-more]').click()");await pg.wait_for_timeout(200);await pg.locator('#tdGrid [data-te]').first.click();await pg.wait_for_timeout(400);print('   입력 →',await pg.input_value('#enQ'),await pg.input_value('#enStart'),'entry open',await pg.evaluate("!document.getElementById('entry').hidden"))
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(300);await pg.evaluate("document.querySelector('#tdGrid [data-more]')&&document.querySelector('#tdGrid [data-more]').textContent.includes('나머지')&&document.querySelector('#tdGrid [data-more]').click()");await pg.wait_for_timeout(200);await pg.locator('#tdGrid [data-tg]').first.click();await pg.wait_for_timeout(300);print('   블록 창 open',await pg.evaluate("!document.getElementById('gdlg').hidden"))
        await pg.keyboard.press('Escape');await pg.evaluate("document.getElementById('gdlg').hidden=true");await pg.select_option('#tdStn','');await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('#tdGrid [data-more]')&&document.querySelector('#tdGrid [data-more]').textContent.includes('나머지')&&document.querySelector('#tdGrid [data-more]').click()");await pg.wait_for_timeout(200);await pg.locator('#tdGrid [data-tv]').first.click();await pg.wait_for_timeout(500);print('   바차트 →',await pg.evaluate("!document.getElementById('pgChart').hidden"))
        await pg.evaluate("go('todo')");await pg.select_option('#tdStn','');await pg.wait_for_timeout(200);await pg.locator('#tdGrid [data-ts]').first.click();await pg.wait_for_timeout(400);print('   스케줄 수정 →',await pg.evaluate("!document.getElementById('pSched').hidden"),await pg.inner_text('#cxEditing'))
        # 10) 처음 화면 설정
        await pg.evaluate("go('todo')");await pg.check('#tdFirst');await pg.wait_for_timeout(1500);await pg.reload();await pg.wait_for_timeout(1800)
        print('10) open first todo',await pg.evaluate("!document.getElementById('pTodo').hidden"),'| badge',await pg.inner_text('#todoN'))
        # 11) 휴대폰
        m=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True);mp=await m.new_page();mp.on('pageerror',lambda e: errs.append('M '+str(e)))
        await mp.add_init_script('window.__SD_NOLOGIN__=true');await mp.goto(URL);await mp.wait_for_timeout(1500);await mp.evaluate("go('todo')");await mp.wait_for_timeout(400);await mp.screenshot(path='/tmp/s14_m_todo.png')
        await mp.evaluate("go('entry')");await mp.wait_for_timeout(300);await mp.click('#enCond');await mp.wait_for_timeout(200);await mp.screenshot(path='/tmp/s14_m_entry.png')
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
