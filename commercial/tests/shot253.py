# 3.158.1 알림 모양: 완료 · 안내 · 새 메시지 · 확인 필요. 메뉴 아래 작은 띠, 화면을 덮지 않음
import os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8878;URL=f'http://localhost:{PORT}/';F=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:500]),flush=True)
    if not c:F.append(m)
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
M=[('SL-2026-0001로 기재되었습니다.',0,'ok'),('저장되었습니다.',0,'ok'),('Recorded as SL-2026-0001.',0,'ok'),('해당하는 기록이 없습니다.',0,'info'),('Garrula 로그인 화면으로 돌아왔습니다.',0,'info'),('💬 최민호: 내일 회의 자료를 올렸습니다.',0,'msg'),('🗂 [결재 요청] 인감 · 직인 사용 신청',0,'msg'),('저장하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요. 입력한 내용은 화면에 그대로 있습니다.',1,'warn')]
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h in ((1440,900),(390,844)):
        c=b.new_context(viewport={'width':w,'height':h});c.add_init_script('window.__SD_NOLOGIN__=true');c.route(re.compile(r'https://.*'),lambda r:r.abort());p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("typeof window.go==='function'",timeout=60000);p.wait_for_timeout(1500);p.evaluate("document.getElementById('login').hidden=true;go('todo')");p.wait_for_timeout(600)
        for i,(t,wn,k) in enumerate(M):
            p.evaluate("([t,w])=>noticeMsg(t,w)",[t,wn]) if p.evaluate("typeof noticeMsg==='function'") else p.evaluate("([t,w])=>window.__notice(t,w)",[t,wn]);p.wait_for_timeout(260)
            r=p.evaluate("()=>{const n=document.getElementById('toastBox'),r=n.getBoundingClientRect(),a=document.getElementById('appbar').getBoundingClientRect();return {c:n.className,l:r.left,r:r.right,t:r.top,h:r.height,ab:a.bottom,x:getComputedStyle(n.querySelector('.nx')).display,bg:getComputedStyle(n).backgroundColor,iw:innerWidth,tx:n.querySelector('.nt').textContent}}")
            chk('k-'+k in r['c'] and ' on' in r['c'] and r['l']>=8 and r['r']<=r['iw']-8 and r['ab']<=r['t']<=r['ab']+24 and r['h']<=(110 if wn else 66) and (r['x']!='none')==bool(wn),f'{w}: {k} — {t[:18]}',r)
            if i in (0,3,5,7):p.screenshot(path=f'/tmp/h1/n{w}_{i}.png',clip={'x':0,'y':0,'width':w,'height':330})
        p.click('#toastBox .nx');p.wait_for_timeout(300);chk(not p.evaluate("document.getElementById('toastBox').classList.contains('on')"),f'{w}: 닫기 단추')
        p.evaluate("window.__notice('저장되었습니다.')");p.wait_for_timeout(4200);chk(not p.evaluate("document.getElementById('toastBox').classList.contains('on')"),f'{w}: 완료 알림은 자동으로 닫힘');c.close()
    chk(not E,'화면 오류 없음',E[:3]);b.close()
finally:srv.terminate()
print('\n== shot253:','모두 통과' if not F else 'FAIL',F);sys.exit(int(bool(F)))
