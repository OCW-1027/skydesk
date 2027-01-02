# 3.157.1 Ground 전달 4가지: 조직도 창을 연 채 조직도 화면으로 이동 · 첫 자료가 늦어도 화면이 다시 열림 · 창 입력 항목 테두리 · 휴대폰 글쓰기 안내 한 줄
import os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8877;URL=f'http://localhost:{PORT}/';F=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:500]),flush=True)
    if not c:F.append(m)
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def ctx(st=None,w=1440,h=900,slow=0,page=None):
        c=b.new_context(viewport={'width':w,'height':h},storage_state=st);c.route(re.compile(r'https://.*'),lambda r:r.abort());p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));n={'sync':0}
        if slow:
            def dl(r):
                n['sync']+=1
                if n['sync']==1:time.sleep(slow)
                r.continue_()
            p.route(re.compile(r'/api/g/sync'),dl)
        p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=60000)
        if st and not slow:p.wait_for_function(READY,timeout=120000);p.wait_for_timeout(1200)
        return c,p
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    c0,A=ctx();chk(api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'})['ok'],'준비');api(A,'POST','admin/seed',{});st=c0.storage_state();c0.close()
    # 1. 조직도 창 → 조직도 화면
    c,p=ctx(st);p.evaluate("go('msg')");p.wait_for_timeout(900);p.click('[data-act="org"]')
    p.wait_for_timeout(1200);chk(p.is_visible('#gOrgW #pOg'),'조직도가 창 안에 열림')
    p.evaluate("go('og')");p.wait_for_timeout(1200);r=p.evaluate("()=>{const g=document.getElementById('pOg'),w=document.getElementById('gOrgW');return {inW:w.contains(g),hid:w.hidden,vis:g.offsetParent!==null,modal:document.body.classList.contains('modal'),n:g.innerText.length}}")
    chk(not r['inW'] and r['hid'] and r['vis'] and not r['modal'] and r['n']>100,'창을 연 채 조직도 화면으로 옮기면 창이 닫히고 화면이 제자리에',r)
    # 3. 창 안 입력 항목
    p.evaluate("go('msg')");p.wait_for_timeout(800);p.locator('[data-act="new"]').first.click()
    p.wait_for_selector('#mgNm',state='visible',timeout=8000);r=p.evaluate("()=>{const s=getComputedStyle(document.getElementById('mgNm')),i=document.getElementById('mgNm').getBoundingClientRect(),d=document.querySelector('.mgdlg>*').getBoundingClientRect();return [s.borderTopWidth,s.borderTopStyle,s.borderTopLeftRadius,i.right<=d.right]}")
    chk(r==['1px','solid','9px',True],'채널 만들기 창의 입력 항목 테두리',r);p.screenshot(path='/tmp/s251_dlg.png');c.close()
    # 2. 첫 자료가 늦을 때
    for pg in ('wk','my'):
        c,p=ctx(st,slow=5);p.evaluate("t=>{window.__goN=0;const f=window.go;go(t)}",pg);p.wait_for_function("window.__g.GS.on",timeout=60000);p.evaluate("t=>go(t)",pg)
        p.wait_for_function("window.__g.GS.first===1",timeout=60000);p.wait_for_timeout(1500);t=p.inner_text('#pWk' if pg=='wk' else '#pMy')
        chk('Garrula 로그인' not in t and len(t)>40 and p.evaluate("window.__g.GS.reGo")=='',f'첫 자료가 5초 늦어도 {pg} 화면이 다시 열림',t[:200]);c.close()
    # 입력 중이면 다시 열지 않음
    c,p=ctx(st);p.evaluate("go('my')");p.wait_for_timeout(1200);r=p.evaluate("()=>{const e=document.getElementById('pMy');const i=document.createElement('input');i.id='tmpI';e.appendChild(i);i.focus();__g.GS.reGo='my';__g.reGo();return !!document.getElementById('tmpI')&&document.activeElement.id==='tmpI'&&__g.GS.reGo===''}");chk(r,'입력 중이면 화면을 다시 열지 않음');c.close()
    # 4. 휴대폰 글쓰기 칸
    c,p=ctx(st,w=390,h=844);p.evaluate("go('msg')");p.wait_for_timeout(900);p.locator('#mgSide .mgci').nth(3).click();p.wait_for_timeout(900)
    r=p.evaluate("()=>{const t=document.getElementById('mgIn');return [t.placeholder,getComputedStyle(t,'::placeholder').whiteSpace,document.documentElement.scrollWidth]}");chk(len(r[0])<=24 and r[1].startswith('nowrap') and r[2]<=391,'휴대폰 글쓰기 칸 안내 한 줄',r);p.mouse.move(5,5);p.wait_for_timeout(300);v=p.evaluate("[...document.querySelectorAll('#pgMsg .mgp .mgacts')].filter(x=>getComputedStyle(x).opacity!=='0').length");p.locator('#pgMsg .mgp').nth(1).hover();p.wait_for_timeout(300);h=p.evaluate("[...document.querySelectorAll('#pgMsg .mgp .mgacts')].filter(x=>getComputedStyle(x).opacity!=='0').map(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})");chk(v==0 and h==[True],'좁은 PC 창: 반응 막대는 마우스를 올린 글에만, 화면 안에',[v,h]);p.screenshot(path='/tmp/s251_m.png');c.close()
    chk(not E,'화면 오류 없음',E[:3]);b.close()
finally:srv.terminate()
print('\n== shot251:','모두 통과' if not F else 'FAIL',F);sys.exit(int(bool(F)))
