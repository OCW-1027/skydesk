# 한국공항공사 공항 자동(스케줄) · 수집설정.json 쓰기 · 다른 항공사 코드 주의
import os as _o,sys as _s
if not _o.path.exists('/tmp/real/real.json'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/real/real.json)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio,json
from playwright.async_api import async_playwright
TXT=open('/tmp/real/real.json',encoding='utf-8').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("""t=>{window.__W={};const h={name:'실시간수집',queryPermission:async()=>'granted',requestPermission:async()=>'granted',
          getFileHandle:async(n,o)=>{if(n==='실시간_운항.json')return {getFile:async()=>new File([t],n)};if(o&&o.create)return {createWritable:async()=>{let buf='';return {write:async x=>{buf+=x},close:async()=>{window.__W[n]=buf}}}};throw new Error('nf');}};
          window.showDirectoryPicker=async()=>h;}""",TXT)
        await pg.evaluate("go('live')");await pg.select_option('#lvSrc','hub');await pg.wait_for_timeout(300)
        await pg.click('#lvDirPick');await pg.wait_for_timeout(1500)
        print('auto checked',await pg.is_checked('#lvKacAuto'),'| kac',await pg.input_value('#lvKac'),'| disabled',await pg.is_disabled('#lvKac'))
        print('note:',await pg.inner_text('#lvKacNote'))
        print('written:',await pg.evaluate("window.__W['수집설정.json']"))
        await pg.uncheck('#lvKacAuto');await pg.wait_for_timeout(300);await pg.fill('#lvKac','GMP,CJU');await pg.dispatch_event('#lvKac','change');await pg.wait_for_timeout(500)
        print('manual written:',json.loads(await pg.evaluate("window.__W['수집설정.json']"))['kac'])
        await pg.check('#lvKacAuto');await pg.wait_for_timeout(500)
        print('auto again:',json.loads(await pg.evaluate("window.__W['수집설정.json']"))['kac'])
        print('warn hidden(no code):',await pg.is_hidden('#lvCodeWarn'))
        await pg.fill('#lvCode','KE');await pg.dispatch_event('#lvCode','change');await pg.wait_for_timeout(400)
        print('warn:',await pg.inner_text('#lvCodeWarn'))
        await pg.fill('#lvCode','');await pg.dispatch_event('#lvCode','change');await pg.wait_for_timeout(300)
        print('warn hidden again:',await pg.is_hidden('#lvCodeWarn'),'| msg',(await pg.inner_text('#lvMsg'))[:140])
        ps=await pg.evaluate("(async()=>{let t='';navigator.clipboard.writeText=async x=>{t=x};document.getElementById('lvPsCopy').click();await new Promise(r=>setTimeout(r,200));return t})()")
        print('ps KAC:',[l for l in ps.split('\n') if l.startswith('$KAC')], '수집설정' in ps)
        await pg.screenshot(path='/tmp/rw/lv25.png')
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
