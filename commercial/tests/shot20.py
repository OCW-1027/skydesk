import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1600,'height':950});pg=await ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        print('0 first page:',await pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.getAttribute('aria-selected')==='true').dataset.tab"),'| cfm text:',repr(await pg.inner_text('#cfmMsg')),'| cfm has 저작권:',await pg.evaluate("document.getElementById('cfm').innerText.includes('저작권')"))
        # 항속거리 점검
        print('1 gc ICN-NRT',await pg.evaluate("Math.round(gcKm('ICN','NRT'))"),'ICN-HNL',await pg.evaluate("Math.round(gcKm('ICN','HNL'))"))
        r=await pg.evaluate("""(()=>{const t=DB.tails.find(x=>!isWide(x.type));const l={from:'ICN',to:'HNL',arr0:600,dep0:0,dep:0,arr:600};const a=rngMsg(t,l,DB.cfg.range);
          planSave('rng',t.type,{r:[{nm:'만석 기준',km:5000}]});const b2=rngMsg(t,l,DB.cfg.range),c=rngMsg(t,{from:'ICN',to:'NRT',arr0:130,dep0:0},DB.cfg.range);
          planSave('rng','_p',{mg:10});const d=rngMsg(t,{from:'ICN',to:'SIN',arr0:380,dep0:0},DB.cfg.range);return [a,b2,c,d].join(' || ');})()""");print('  msgs:',r)
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);print('  cfg row:',await pg.evaluate("[...document.querySelectorAll('.cfgrow')].map(x=>x.innerText.replace(/\\n/g,' ')).find(t=>t.includes('항속'))"))
        print('  home opts:',await pg.evaluate("[...document.querySelectorAll('#homePg option')].map(o=>o.value).join(',')+' = '+document.getElementById('homePg').value"))
        await pg.select_option('#homePg','dash');await pg.wait_for_timeout(200)
        # 운임
        await pg.evaluate("DB.ui.start=new Date().toISOString().slice(0,10)");await pg.evaluate("go('chart')");await pg.wait_for_timeout(1500)
        lg=await pg.evaluate("(()=>{const B=[...document.querySelectorAll('.bar.leg[data-id]')].map(e=>e.dataset.id);return B.find(x=>x.endsWith('|ICN'))||B[0]||null;})()")
        print('2 leg:',lg)
        bar=await pg.query_selector(f'[data-id="{lg}"]') if lg else None
        if bar:
            await bar.click();await pg.wait_for_timeout(300)
        btn=await pg.query_selector('[data-act="fare"]');print('  fare btn:',bool(btn),'bar',bool(bar))
        if btn:await btn.click()
        else:await pg.evaluate("go('fare')")
        await pg.wait_for_timeout(500)
        print('  page:',await pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.getAttribute('aria-selected')==='true').dataset.tab"),'| ttl:',await pg.inner_text('#frTtl'))
        print('  links:',await pg.evaluate("[...document.querySelectorAll('#frLinks a')].map(a=>a.textContent+' '+a.href).join('\\n   ')"))
        print('  own:',(await pg.inner_text('#frOwn'))[:200].replace('\n',' | '))
        bs=await pg.query_selector('[data-fo]')
        if bs:
            await bs.click();await pg.fill('#frfP','245,000');await pg.click('#frfSave');await pg.wait_for_timeout(300);print('3 save own:',await pg.inner_text('#frfMsg'))
        d=await pg.input_value('#frD')
        await pg.fill('#frfCr','KE');await pg.fill('#frfFn','701');await pg.fill('#frfP','289000');await pg.select_option('#frfBag','Y');await pg.click('#frfSave');await pg.wait_for_timeout(200)
        await pg.fill('#frfCr','7c');await pg.fill('#frfP','165000');await pg.click('#frfSave');await pg.wait_for_timeout(200)
        await pg.fill('#frfCr','xx1');await pg.fill('#frfP','abc');await pg.click('#frfSave');print('  bad:',await pg.inner_text('#frfMsg'))
        await pg.click('#frPaste')
        y=await pg.evaluate("dstr(dnum(document.getElementById('frD').value)+1)")
        tsv=f"출발일\t항공사\t편명\t출발\t운임\t통화\t수하물\t출처\t메모\n{y}\tKE\tKE703\t13:00\t\"301,000\"\tKRW\t포함\t네이버 항공권\t\n{y}\tOZ\tOZ102\t10:00\t278000\tKRW\tN\t스카이스캐너\t특가\n{y}\tLJ\t\t\t19800\tJPY\t\t\t\n잘못된줄\t\t\t\t\t\t\t\t"
        await pg.fill('#frTxt',tsv);await pg.click('#frImp');await pg.wait_for_timeout(300);print('4 import:',await pg.inner_text('#frImpMsg'))
        print('5 cmp:\n',(await pg.inner_text('#frCmp'))[:900])
        print('  list:',await pg.inner_text('#frCount'))
        await pg.screenshot(path='/tmp/rw/fare1.png',full_page=True)
        await pg.click('[data-fd]');await pg.wait_for_timeout(200);print('6 del ask:',await pg.inner_text('#cfmMsg'));await pg.click('#cfmOk');await pg.wait_for_timeout(200);print('  after:',await pg.inner_text('#frCount'))
        print('  menu sal:',await pg.evaluate("[...document.querySelectorAll('#tabs button')].filter(b=>!b.hidden).map(b=>b.textContent.trim()).join(',')"))
        await pg.evaluate("saveNow&&saveNow()") if await pg.evaluate("typeof saveNow==='function'") else None
        await pg.wait_for_timeout(1200)
        pg2=await ctx.new_page();pg2.on('pageerror',lambda e:errs.append('p2 '+str(e)));await pg2.add_init_script('window.__SD_NOLOGIN__=true');await pg2.goto('file:///home/claude/barchart2/dist/index.html');await pg2.wait_for_timeout(1800)
        print('7 reopen first page:',await pg2.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.getAttribute('aria-selected')==='true').dataset.tab"),'| far kept:',await pg2.evaluate("Object.values(DB.far||{}).filter(x=>!x.del).length"))
        await pg2.screenshot(path='/tmp/rw/fare_home.png')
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
