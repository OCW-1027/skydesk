import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)));pg.on('console',lambda m:E.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        # 오늘 인천 출발 · 도착 자사 편으로 공항 API 비슷한 응답 만들기
        fake=await pg.evaluate("""(()=>{const t=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),L=genLegs((dnum(t)-1)*1440,(dnum(t)+1)*1440).filter(l=>l.date===t&&(l.from==='ICN'||l.to==='ICN')&&!l.cnl).slice(0,12);
          const loc=(m,ap)=>{const v=m+sOff(ap,m),d=dstr(Math.floor(v/1440)).replace(/-/g,''),x=((v%1440)+1440)%1440;return d+String(Math.floor(x/60)).padStart(2,'0')+String(x%60).padStart(2,'0');};
          const dep=[],arr=[];L.forEach((l,i)=>{const delay=[0,35,0,90,0,0,20,0,0,0,0,0][i]||0,cn=i===4;
            if(l.from==='ICN')dep.push({fid:'X'+i,airline:'트리니티',flightId:l.fn.replace(/^TW/,'TW '),scheduleDatetime:loc(l.dep0,'ICN'),estimatedDatetime:delay?loc(l.dep0+delay,'ICN'):'',remark:cn?'결항':delay?'지연':'',airportCode:l.to,gatenumber:'2'+i,aircraftRegNo:i===6?'HL9999':(l.tail||''),aircraftSubtype:'B738'});
            else arr.push({fid:'Y'+i,flightId:l.fn,scheduleDatetime:loc(l.arr0,'ICN'),estimatedDatetime:delay?loc(l.arr0+delay,'ICN'):'',remark:cn?'결항':'',airportCode:l.from});});
          return {t,n:L.length,dep:{response:{header:{resultCode:'00'},body:{items:dep,totalCount:dep.length}}},arr:{response:{body:{items:{item:arr}}}}};})()""")
        print('fake legs',fake['n'],'dep',len(fake['dep']['response']['body']['items']),'arr',len(fake['arr']['response']['body']['items']['item']))
        await pg.evaluate("""f=>{const of=window.fetch;window.fetch=async(u,o)=>{u=String(u);if(u.indexOf('script.google.com')>=0){const p=decodeURIComponent(u.split('path=')[1]||'');const d=p.indexOf('Departures')>=0?f.dep:p.indexOf('Arrivals')>=0?f.arr:{response:{body:{items:[]}}};
           return new Response(JSON.stringify(p.indexOf('searchDate='+f.t.replace(/-/g,''))>=0?d:{response:{body:{items:[]}}}),{status:200});}return of(u,o);};}""",fake)
        await pg.evaluate("go('live')");await pg.wait_for_timeout(300)
        await pg.select_option('#lvSrc','gas');await pg.wait_for_timeout(600);print('no url msg:',await pg.inner_text('#lvMsg'))
        await pg.fill('#lvGas','https://script.google.com/macros/s/TEST/exec');await pg.dispatch_event('#lvGas','change');await pg.wait_for_timeout(200)
        await pg.click('#lvGo');await pg.wait_for_timeout(1500)
        print('msg:',await pg.inner_text('#lvMsg'))
        print('raw:',await pg.inner_text('#lvRaw'))
        print('K:',(await pg.inner_text('#lvK')).replace('\n',' '))
        print('diag:',(await pg.inner_text('#lvDiag')).split('\n')[0])
        rows=await pg.evaluate("[...document.querySelectorAll('#lvTbl tr')].slice(1,6).map(r=>r.innerText.replace(/\\s+/g,' ')).join('\\n')");print(rows)
        await pg.click('#lvFlt button[data-f="dly"]');await pg.wait_for_timeout(200);print('dly rows',await pg.evaluate("document.querySelectorAll('#lvTbl tr').length-1"))
        await pg.screenshot(path='/tmp/rw/lv_gas.png',full_page=True)
        # 계획에 반영
        btn=await pg.query_selector('[data-lvap]')
        if btn:
            await btn.click();await pg.wait_for_timeout(200);print('ask:',await pg.inner_text('#cfmMsg'));await pg.click('#cfmOk');await pg.wait_for_timeout(500);print('after apply msg ok')
        # 붙여 넣기
        await pg.select_option('#lvSrc','paste');await pg.wait_for_timeout(300)
        tsv='편명\t목적지\t예정\t변경\t현황\nTW 287\tKMJ\t07:50\t08:40\t지연\nTW301\tKIX\t07:55\t\t출발'
        await pg.fill('#lvTxt',tsv);await pg.click('#lvPGo');await pg.wait_for_timeout(800);print('paste:',await pg.inner_text('#lvPMsg'),'|',await pg.inner_text('#lvMsg'))
        # 바차트 전환 · 끌기 막기
        await pg.select_option('#lvSrc','demo');await pg.wait_for_timeout(800)
        await pg.evaluate("go('chart')");await pg.select_option('#lvMode2','2');await pg.wait_for_timeout(600)
        bar=await pg.query_selector('.bar[data-id]');bb=await bar.bounding_box()
        before=await pg.evaluate("JSON.stringify(DB.inst).length")
        await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+10);await pg.mouse.down();await pg.mouse.move(bb['x']+bb['width']/2+120,bb['y']+10,steps=6);await pg.mouse.up();await pg.wait_for_timeout(300)
        print('drag blocked:',before==await pg.evaluate("JSON.stringify(DB.inst).length"))
        await pg.select_option('#lvMode2','0');await pg.wait_for_timeout(300);print('chip hidden:',await pg.evaluate("document.getElementById('lvChip').hidden"))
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
