"""A6 stage 2. Two isolated devices, a second window, offline and lost reply."""
import json, os, secrets, subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright

PORT = 8856
U = f'http://localhost:{PORT}/'
H = {'Origin': U[:-1], 'X-G': '1'}
HERE = Path(__file__).resolve().parent

def run(browser):
    A, B = [browser.new_context(service_workers='block') for _ in range(2)]
    login = dict(lid='testmaker', pw=secrets.token_hex(15)+'Aa1!')
    for context, action, data in [(A,'setup',dict(login,nm='가상메이커',dept='가상지점')), (B,'login',login)]:
        context.route('**/*',lambda r: r.continue_() if r.request.url.startswith(U) else r.abort())
        reply = context.request.post(U+'api/g/'+action,headers=H,data=data)
        assert reply.ok, (action,reply.status)
    assert A.request.post(U+'api/g/admin/bc/on',headers=H,data={}).ok
    def new(context):
        p=context.new_page()
        p.on('dialog',lambda d:d.accept())
        p.goto(U)
        p.wait_for_function("window.__g?.GS?.me?.mk && typeof go==='function'")
        p.evaluate("go('cfg')")
        p.locator('#bcsUp').wait_for()
        return p
    def fill(p,n,dt=5):
        p.evaluate("""([n,dt])=>{DB.inst={};DB.blocks=[];
          for(let i=0;i<n;i++)setI('VL'+(1000+i)+'|2027-01-10|ICN',{dt:i?i:dt});}""",[n,dt])
    def act(p,cmp=False):
        return p.evaluate("""async cmp=>{
          document.querySelector(cmp?'#bcsCmp':'#bcsUp').click();
          for(let i=0;document.querySelector('#bcsBox[aria-busy]');i++){if(i>1500)throw Error("A6 timeout");await new Promise(r=>setTimeout(r,20));}
          return document.querySelector('#bcsMsg').textContent;
        }""",cmp)
    def seq():
        return A.request.get(U+'api/g/admin/bc').json()['seq']
    def check(v,txt):
        assert v,txt
        print('ok  ',txt)
    a,b=new(A),new(B)
    fill(a,23)
    saves=[]
    def lose(route):
        saves.append(route.request.post_data_json['rid'])
        if len(saves)==2:
            assert route.fetch().ok
            route.abort()
        else: route.continue_()
    a.route('**/bc/save',lose)
    before=a.evaluate('JSON.stringify([DB.inst,DB.blocks])')
    act(a)
    check(seq()==2 and len(saves)==2,'lost reply after 20 rows')
    act(a)
    check(seq()==3 and len(set(saves))==3,'only remaining three rows committed')
    check(before==a.evaluate('JSON.stringify([DB.inst,DB.blocks])'),'local rows unchanged')
    pulls=[]
    a.on('request',lambda r:pulls.append(parse_qs(urlsplit(r.url).query)) if '/bc/pull?' in r.url else None)
    act(a,True)
    check(pulls[-1].get('seq')==['3'] and 'end' not in pulls[-1],'new interval starts at acknowledged cursor')
    fill(b,23,20)
    act(b)
    check(seq()==3,'different device cannot overwrite without comparison')
    act(b,True)
    fill(a,23,10)
    act(a,True);act(a)
    check(seq()==4,'first writer')
    act(b)
    check(seq()==4,'old comparison invalid after remote edit')
    c=new(A);fill(c,23,15)
    a.locator('#tabLock').wait_for()
    check(True,'original tab locked after second window opens')
    seen=[]
    c.on('request',lambda r:seen.append(parse_qs(urlsplit(r.url).query)) if '/bc/pull?' in r.url else None)
    act(c,True)
    check(seen[-1].get('seq')==['4'],'second window resumes shared index')
    act(c)
    check(seq()==5,'confirmed edit in second window')
    B.set_offline(True)
    act(b,True)
    B.set_offline(False)
    check(seq()==5,'offline comparison writes nothing')
    fill(b,23,15)
    msg=act(b,True)
    check('같음 23' in msg or 'same 23' in msg,'both devices converge after reconnect')
    fill(c,1001,15)
    act(c)
    seen.clear()
    msg=act(c,True)
    check(seq()==103 and len(seen)==1 and seen[0].get('seq')==['103']
          and ('1,001' in msg or '1001' in msg),'1,001 rows, one incremental pull')
    # Window A loses ownership after the server accepted its first batch.
    wait=[]
    def pause(route):
        r=route.fetch()
        assert r.ok
        wait.append((route,r))
    fill(c,1024,15)
    c.route('**/bc/save',pause)
    c.locator('#bcsUp').click()
    def held(p):
        for _ in range(300):
            if wait:return wait.pop()
            p.wait_for_timeout(50)
        raise AssertionError('missing first server acknowledgement')
    route,ack=held(c)
    d=new(A)
    c.locator('#tabLock').wait_for()
    route.fulfill(response=ack)
    c.wait_for_function('!document.querySelector("#bcsBox[aria-busy]")')
    check(seq()==104 and not wait,'locked tab stops before the next batch')
    fill(d,1024,15)
    d.route('**/bc/save',pause)
    d.locator('#bcsUp').click()
    held(d)[0].abort()
    d.close()
    check(seq()==105,'window closed after server commit')
    e=new(A)
    fill(e,1024,15)
    act(e)
    msg=act(e,True)
    check(seq()==106 and ('1,024' in msg or '1024' in msg),'new window resumes without duplicates')
    A.close();B.close()

if __name__=='__main__':
    env={k:v for k,v in os.environ.items() if not k.startswith('G_')}
    server=subprocess.Popen(['node',str(HERE/'gsrv.mjs')],env=dict(env,PORT=str(PORT),SD_COMPANY='local-test'),stdout=subprocess.PIPE)
    try:
        assert server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            run(browser)
            browser.close()
    finally:
        server.terminate()
        server.wait()
