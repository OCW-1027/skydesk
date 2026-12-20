import asyncio, os, time, traceback
from urllib.parse import urlsplit

class Failure(Exception):
    pass

def chk(c,m,x=None):
    if not c:
        raise Failure(m)
    print('ok   '+m)

def run(main):
    t=time.monotonic()
    try:
        asyncio.run(main())
    except Exception as e:
        frames=traceback.extract_tb(e.__traceback__)
        f=next((x for x in reversed(frames) if os.path.basename(x.filename).startswith('shot')),frames[-1])
        where=f'{os.path.basename(f.filename)}:{f.lineno}'
        why=str(e) if isinstance(e,Failure) else type(e).__name__
        print(f'STEP_FAIL {where} {why} total_ms={int((time.monotonic()-t)*1000)}')
        raise SystemExit(1) from None

async def server(here,port):
    p=await asyncio.create_subprocess_exec('node',os.path.join(here,'gsrv.mjs'),
        env=dict(os.environ,PORT=str(port)),stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL)
    try:
        if (await asyncio.wait_for(p.stdout.readline(),15)).strip()!=f'garrula test server {port}'.encode():
            raise Failure('gsrv/start')
        return p
    except Exception:
        if p.returncode is None:p.terminate()
        await p.wait()
        raise

async def step(p,name,ready,action=None,path=None,method='POST'):
    t=time.monotonic()
    phase,status='request','-'
    def match(r):
        u=urlsplit(r.url)
        return r.request.method==method and u.path+('?'+u.query if u.query else '')=='/api/g/'+path
    try:
        if path:
            async with p.expect_response(match,timeout=30000) as pending:
                await (p.click(action) if isinstance(action,str) else action())
            r=await pending.value
            phase,status='response',r.status
            if await asyncio.wait_for(r.finished(),30) or not r.ok:
                raise Failure('http')
        phase='view'
        await p.wait_for_function(ready,timeout=30000)
    except Exception as e:
        raise Failure(f'{name}/{phase} http={status} ms={int((time.monotonic()-t)*1000)} {type(e).__name__}') from None

async def signin(p,i,pw,remote=True):
    await step(p,'form',"""document.querySelector('#login:not([hidden]):not(.lgpre) #lg_login:not([hidden])')
        && ('ontouchstart' in window || document.activeElement.id==='lgId')""")
    await p.fill('#lgId',i)
    await p.fill('#lgPw',pw)
    ready="document.getElementById('login').hidden && typeof meUser==='function' && !!meUser()?.id"
    if remote:
        await step(p,'login',ready+" && window.__g?.GS.on && window.__g.GS.cv && meUser().id==='G'+window.__g.GS.me?.id && window.__aclK && !window.__gApiN",'#lgGo','login')
    else:
        await p.click('#lgGo')
        await step(p,'local-login',ready)
