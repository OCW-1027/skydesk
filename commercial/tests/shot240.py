# 3.146.1 모든 화면(한국어 · 영어, PC · 휴대폰) — 글자가 폭 0으로 눌려 세로로 서는 곳 · 가로 넘침이 없는지(시연 모드, 서버 없음)
import json,os,subprocess,time,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8860;URL=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node',ROOT+'/tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
T="acl adm att bd bud cert cfg chart crw ct dash fare fleet fm gd gpl hrm itg kpi live mkt msg my net og pay prm rq rs rtk sched sft sis skp slot srp stn sup sv todo trn wk".split()
scan="""()=>{const bad=[];for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.children.length)continue;const s=(e.textContent||'').trim();if(s.length<8)continue;const r=e.getBoundingClientRect();if(r.width<26&&r.height>110&&r.top<innerHeight*3)bad.push([e.tagName+'.'+String(e.className).slice(0,18)+'#'+e.id,Math.round(r.width),Math.round(r.height),s.slice(0,30)]);}return {bad:bad.slice(0,4),sw:document.documentElement.scrollWidth,iw:innerWidth}}"""
tot=0
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        for lang,w in (('en',1280),('en',390),('ko',1280)):
            c=b.new_context(viewport=dict(width=w,height=820),service_workers='block');c.add_init_script(f"localStorage.sdLang='{lang}'")
            c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL+'/') else r.abort())
            p=c.new_page();p.goto(URL+'/?demo=vela');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(2500)
            for t in T:
                try:
                    p.evaluate(f"go('{t}')");p.wait_for_timeout(1300);r=p.evaluate(scan)
                    if r['bad'] or r['sw']>r['iw']+1:tot+=1;print(lang,w,t,json.dumps(r,ensure_ascii=False)[:420])
                except Exception as e:tot+=1;print(lang,w,t,'ERR',type(e).__name__)
            if w==1280:
                # go()로 열리지 않는 창과 하위 탭도 실제 열기 단추로 확인한다.
                for name,cmd,selector in (
                    ('dash-pace',"go('dash');document.querySelector('#dsTab [data-v=pace]').click()",'#dash'),
                    ('entry-led',"go('entry');document.querySelector('#enTab [data-v=led]').click()",'#entry'),
                    ('team',"document.getElementById('teamBtn').click()",'#team'),
                    ('help',"document.getElementById('helpBtn').click()",'#help'),
                    ('print',"document.getElementById('prBtn').click()",'#prn')):
                    try:
                        p.evaluate("go('todo')")
                        p.evaluate('()=>{'+cmd+'}')
                        bar=p.locator(selector+' .helpbar').first
                        bar.wait_for(state='visible',timeout=5000)
                        for width in (1280,820,390):
                            p.set_viewport_size(dict(width=width,height=820))
                            p.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
                            r=bar.evaluate("""bar=>{
                                const kids=[...bar.children].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect());
                                return {wide:document.documentElement.scrollWidth>innerWidth+1,
                                    overlap:kids.some((a,i)=>kids.slice(i+1).some(b=>
                                        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1 &&
                                        Math.min(a.right,b.right)-Math.max(a.left,b.left)>1)),
                                    squeezed:[...bar.querySelectorAll('.msg,button,b')].some(e=>
                                        e.offsetHeight>75 && e.offsetWidth<26 && e.innerText.trim().length>3)};
                            }""")
                            if any(r.values()):tot+=1;print(lang,width,name,r)
                    except Exception as e:tot+=1;print(lang,name,'ERR',type(e).__name__)
                    finally:p.set_viewport_size(dict(width=1280,height=820))
            c.close()
        b.close()
finally:srv.terminate()
print(f'\n== shot240: {"OK" if not tot else str(tot)+" FAIL"}');sys.exit(1 if tot else 0)
