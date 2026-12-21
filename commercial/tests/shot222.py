import asyncio,json,os,re,subprocess,time,urllib.request,sys
from playwright.async_api import async_playwright
PORT=8922;U=f'http://localhost:{PORT}/'
async def run(LANG):
    srv=subprocess.Popen(['node',os.path.join(os.path.dirname(__file__),'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1440,'height':1000});await cx.add_init_script("window.__SD_NOLOGIN__=true")
            A=await cx.new_page();E=[];A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("typeof go==='function'",timeout=180000);await A.evaluate("go('sis')");await A.wait_for_timeout(2500)
            await A.click('[data-sv=rpt]')
            out={}
            await A.wait_for_timeout(1500)
            for t in ['mon','rt','ch','pl','yr']:
                await A.click(f'[data-srpt={t}]');await A.wait_for_timeout(1500)
                if LANG!='ko':
                    await A.click(f'[data-srlang={LANG}]');await A.wait_for_timeout(1500)
                txt=await A.evaluate("(()=>{const d=document.getElementById('sarDoc');if(!d)return [];const w=document.createTreeWalker(d,4),o=[];let n;while(n=w.nextNode()){const t=n.data.trim();if(/[가-힣]/.test(t))o.push(t);}return o})()")
                if not await A.evaluate("l=>document.querySelector('#sarDoc')?.lang===l && !!document.querySelector('#sarDoc .srmsg h4')",LANG): E.append(t+' lang/head')
                if LANG=='ja' and t=='rt' and any('전체 노선' in z for z in txt): E.append('rt scope')
                out[t]=txt
                await A.screenshot(path=f'/tmp/rpt_{LANG}_{t}.png',full_page=False)
            await b.close()
            return out,E
    finally: srv.terminate();srv.wait()
import re as _re
def ok_left(L,t):
    if not _re.search(r'\d',t) and len(t)<=12: return True  # 가상 여행사 이름
    if L=='en': return bool(_re.search(r'[A-Za-z]{4,}',t))
    return bool(_re.search(r'[ぁ-んァ-ン]|[一-龥]{2,}',t))
F=[]
for L in ['ko','en','ja']:
    out,E=asyncio.run(run(L))
    if E: F.append((L,'오류',E[:2]))
    if L=='ko':
        if sum(len(v) for v in out.values())<300: F.append(('ko','한국어 보고서가 비어 있음'))
    else:
        bad=[t for v in out.values() for t in v if not ok_left(L,t)]
        print(L,'남은 한국어',sum(len(v) for v in out.values()),'건 · 문제',len(bad))
        if bad: F.append((L,bad[:8]))
print('\n== shot222:', '모두 통과 []' if not F else F)

sys.exit(int(bool(F)))
