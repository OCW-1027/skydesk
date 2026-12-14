import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)));pg.on('console',lambda m:E.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        # 수집 스크립트 결과 파일 모양(인천 items 배열 · 한국공항공사 다른 항목 이름 · 오류 1건)을 OPFS 폴더에 넣고, 폴더 고르기를 흉내
        ok=await pg.evaluate("""(async()=>{const t=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),ymd=t.replace(/-/g,'');
          const o={upd:t+' 12:00',src:[
           {name:'인천공항 출발',ap:'ICN',io:'D',date:t,rows:[{airline:'제주항공',flightId:'7C1101',scheduleDatetime:ymd+'0800',estimatedDatetime:ymd+'0835',remark:'지연',airportCode:'NRT',gatenumber:'31',aircraftRegNo:'HL8000'},{airline:'대한항공',flightId:'KE701',scheduleDatetime:ymd+'0900',remark:'출발',airportCode:'NRT'}],err:null},
           {name:'GMP 출발(한국공항공사)',ap:'GMP',io:'D',date:t,rows:[{airFln:'7C 101',std:'0710',etd:'0725',rmkKor:'출발',arrivedKor:'제주',airport:'CJU',gate:'5'}],err:null},
           {name:'PUS 도착(한국공항공사)',ap:'PUS',io:'A',date:t,rows:[],err:'JSON이 아닌 응답: SERVICE_KEY_IS_NOT_REGISTERED_ERROR'}]};
          const txt=JSON.stringify(o);const h={name:'실시간수집',getFileHandle:async n=>{if(n!=='실시간_운항.json')throw new Error('nf');return {getFile:async()=>new File([txt],n)};}};
          window.showDirectoryPicker=async()=>h;return true;})()""")
        print('opfs',ok)
        await pg.evaluate("go('live')");await pg.wait_for_timeout(300)
        await pg.select_option('#lvSrc','hub');await pg.wait_for_timeout(700)
        print('before pick:',await pg.inner_text('#lvMsg'),'|',await pg.inner_text('#lvDirSt'))
        await pg.fill('#lvCode','7C');await pg.dispatch_event('#lvCode','change');await pg.wait_for_timeout(200)
        await pg.click('#lvDirPick');await pg.wait_for_timeout(1200)
        print('msg:',await pg.inner_text('#lvMsg'));print('dir:',await pg.inner_text('#lvDirSt'))
        await pg.evaluate("document.querySelector('#lvPrev').closest('details').open=true");await pg.wait_for_timeout(200)
        print('raw:',await pg.inner_text('#lvRaw'))
        print('prevN:',await pg.inner_text('#lvPrevN'))
        print(await pg.evaluate("[...document.querySelectorAll('#lvPrev tr')].map(r=>r.innerText.replace(/\\s+/g,' ')).join('\\n')"))
        print('diag:',(await pg.inner_text('#lvDiag')).split('\n')[0])
        await pg.screenshot(path='/tmp/rw/lv_dir.png',full_page=True)
        print('kac path:',await pg.input_value('#lvKacPath'))
        ps=await pg.evaluate("(async()=>{let t='';navigator.clipboard.writeText=async x=>{t=x};document.getElementById('lvPsCopy').click();await new Promise(r=>setTimeout(r,200));return t})()")
        print('ps head:',ps[:120].replace('\n',' | '),'| has key placeholder',('PUT_YOUR_SERVICE_KEY_HERE' in ps),'| KAC line',[l for l in ps.split('\n') if l.startswith('$KAC')])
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
