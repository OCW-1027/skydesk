# 실제 등록부호 51대 + 옛 임시 번호 자동 변환
import asyncio
from playwright.async_api import async_playwright
SAVE="""(d)=>new Promise((res,rej)=>{const r=indexedDB.open('tw-barchart',1);r.onsuccess=()=>{const tx=r.result.transaction('kv','readwrite');tx.objectStore('kv').put(d,'db');tx.oncomplete=()=>res(1);tx.onerror=()=>rej(tx.error);};r.onerror=()=>rej(r.error);})"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':900});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        print('new',await pg.evaluate("[DB.tails.length,DB.tails.filter(t=>!t.known).length]"))
        d=await pg.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(DB));const back={};for(const [o,n] of Object.entries(REG_MAP)){const t=d.tails.find(x=>x.id===n);if(t){t.id=o;delete t.known;}back[n]=o;}
          d.tails=d.tails.filter(t=>!['HL8752','HL8769','HL8770'].includes(t.id));for(const k in d.inst){const s=d.inst[k];if(back[s.t])s.t=back[s.t];if(back[s.t0])s.t0=back[s.t0];}delete d.regFix;
          d.tails.find(t=>t.id==='738-26').user=1;return d;})()""")
        print('old',len(d['tails']),sum(1 for s in d['inst'].values() if s.get('t')=='738-05'))
        await pg.evaluate(f"(d)=>({SAVE})(d)",d)
        await pg.reload();await pg.wait_for_timeout(1800)
        print('migrated',await pg.evaluate("[DB.tails.length,DB.tails.filter(t=>!t.known).map(t=>t.id).join(','),DB.regFix,Object.values(DB.inst).filter(s=>s.t==='HL8070').length,Object.values(DB.inst).filter(s=>s.t==='738-05').length,DB.tails.filter(t=>t.type==='B38M').length]"))
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(600)
        print((await pg.inner_text('#kpis')).split('\n')[:2])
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
