import asyncio,json,sys
print('SKIP: 로그인 하나로(3.50.0) 이전의 기기 계정 · 팀 공유 시험 — shot164 · 166 · 167이 대신함(E3, 3.51.7)');sys.exit(0)
from playwright.async_api import async_playwright
FAKE="""
window.__files={};
const mkFile=name=>({kind:'file',name,async getFile(){const f=window.__files[name];return {lastModified:f.lm,size:f.txt.length,async text(){return f.txt}}},async createWritable(){let buf='';return {async write(t){buf+=t},async close(){window.__files[name]={txt:buf,lm:Date.now()}}}}});
window.__dir={name:'팀공유',kind:'directory',async *values(){for(const n of Object.keys(window.__files))yield mkFile(n)},async getFileHandle(n,o){if(!window.__files[n]){if(!(o&&o.create))throw new Error('nf');window.__files[n]={txt:'',lm:Date.now()}}return mkFile(n)},async removeEntry(n){delete window.__files[n]},async queryPermission(){return 'granted'},async requestPermission(){return 'granted'}};
window.showDirectoryPicker=async()=>window.__dir;
"""
URL='file:///home/claude/barchart2/dist/index.html'
async def mk(b,errs,tag):
    cx=await b.new_context(viewport={'width':1600,'height':1000});await cx.add_init_script(FAKE);pg=await cx.new_page()
    pg.on('console',lambda m: errs.append(tag+' '+m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append(tag+' PAGEERR '+str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(1200);return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        A=await mk(b,errs,'A')
        print('A login shown(no accounts):',await A.evaluate("!document.getElementById('login').hidden"))
        # 대시보드(예시값)
        await A.evaluate("go('dash')");await A.wait_for_timeout(500)
        print('dash:',await A.inner_text('#dsState'));print('kpi:',(await A.inner_text('#dsK')).replace('\n',' ')[:330])
        await A.screenshot(path='/tmp/d_dash1.png',full_page=False)
        await A.select_option('#dsGrp','month');await A.select_option('#dsSpan','season');await A.wait_for_timeout(600)
        print('season:',await A.inner_text('#dsState'),'| rows',await A.locator('#dsTbl tr').count())
        await A.click('#dsTab button[data-v="tgt"]');await A.select_option('#tgStn','FUK');await A.wait_for_timeout(200)
        c=A.locator('#tgTbl input').first;await c.fill('90');await c.press('Tab');print('tgt:',await A.inner_text('#tgMsg'))
        await A.screenshot(path='/tmp/d_tgt.png')
        await A.evaluate("go('chart')")
        # 팀: 이름 → 폴더 → 관리자 등록 → 사용자 추가
        await A.evaluate("go('chart')");await A.click('#teamBtn');await A.click('#tmTab button[data-v="users"]');await A.fill('#usNm','본사 박팀장');await A.fill('#usDept','본사');await A.click('#usSave');await A.wait_for_timeout(400)
        ai=await A.inner_text('#usIss');print('admin iss:',ai.replace('\n',' ')[:150]);import re as _r0;APW=_r0.search(r'임시 비밀번호\s*(\S+)',ai).group(1);print('me A:',await A.inner_text('#meBtn'))
        await A.click('#tmTab button[data-v="link"]');await A.click('#hbPick');await A.wait_for_timeout(500)
        print('hub A:',await A.inner_text('#hbMsg'))
        await A.click('#tmTab button[data-v="users"]');await A.fill('#usNm','후쿠오카 김대리');await A.fill('#usDept','후쿠오카지점');await A.fill('#usStn','fuk');await A.click('#usSave');await A.wait_for_timeout(400)
        iss=await A.inner_text('#usIss');print('us2:',iss.replace('\n',' ')[:60],'|',await A.inner_text('#usCount'))
        import re as _re;LID=_re.search(r'ID\s*(SD\d+)',iss).group(1);TPW=_re.search(r'임시 비밀번호\s*(\S+)',iss).group(1)
        await A.screenshot(path='/tmp/d_users.png')
        await A.click('#tmClose')
        # A: 나리타 편에 예약·운임 입력
        await A.evaluate("go('entry')");await A.select_option('#enStn','NRT');await A.wait_for_timeout(300)
        c=A.locator('#enTbl input[data-c="0"]').first;await c.fill('77');await c.press('Enter')
        await A.select_option('#enItem','fr');await A.wait_for_timeout(200);c=A.locator('#enTbl input[data-c="0"]').first;await c.fill('182');await c.press('Enter');print('en A:',await A.inner_text('#enMsg'))
        await A.evaluate("go('chart')");await A.evaluate("document.getElementById('hbNow').click()");await A.wait_for_timeout(2200)
        fa=await A.evaluate("window.__files");print('files A:',sorted(fa.keys()))
        # B: 같은 폴더(파일 복사)
        B=await mk(b,errs,'B');await B.evaluate("f=>{window.__files=f}",fa)
        print('B view:',await B.evaluate("[...document.querySelectorAll('#login section')].filter(s=>!s.hidden).map(s=>s.id)"))
        await B.evaluate("go('chart')");await B.click('#teamBtn');await B.click('#tmTab button[data-v="link"]');await B.click('#hbPick');await B.wait_for_timeout(600);print('B accounts:',await B.inner_text('#lg_login .lgmsg'))
        await B.fill('#lgId',LID);await B.fill('#lgPw','0000');await B.click('#lgGo');await B.wait_for_timeout(300);print('wrong:',await B.inner_text('#lg_login .lgmsg'))
        await B.fill('#lgPw',TPW);await B.click('#lgGo');await B.wait_for_timeout(300);await B.fill('#lgChP1','kim12345');await B.fill('#lgChP2','kim12345');await B.click('#lgChGo');await B.wait_for_timeout(1500)
        print('hub B:',await B.inner_text('#hbMsg'));print('me B:',await B.inner_text('#meBtn'),'role',await B.evaluate("myRole()"))
        await B.evaluate("go('chart')");await B.click('#teamBtn')
        await B.screenshot(path="/tmp/d_teamB.png");await B.click('#tmTab button[data-v="users"]');print('B can edit users:',not await B.is_disabled('#usSave'));await B.click('#tmClose')
        print('B kpi rev:',(await B.inner_text('#kpis')).replace('\n',' ')[60:140])
        await B.evaluate("go('entry')");await B.wait_for_timeout(300)
        print('B ro:',await B.inner_text('#enRo'));print('B rev opt hidden:',await B.evaluate("[...document.querySelectorAll('#enItem option[data-rev]')].every(o=>o.disabled)"))
        await B.select_option('#enStn','NRT');await B.wait_for_timeout(200);c=B.locator('#enTbl input[data-c="0"]').first
        print('B NRT cell disabled:',await c.is_disabled(),'value from A:',await c.input_value(),'fresh:',await c.get_attribute('class'))
        await B.select_option('#enStn','FUK');await B.wait_for_timeout(200);c=B.locator('#enTbl input[data-c="0"]').first;await c.fill('93');await c.press('Enter')
        await B.wait_for_timeout(2500);fb=await B.evaluate("window.__files");print('files B:',sorted(fb.keys()))
        # A가 B 파일을 받음 (입력 창에서 다른 칸에 타이핑하던 중)
        await A.evaluate("go('entry')");await A.select_option('#enStn','FUK');await A.select_option('#enItem','b');await A.wait_for_timeout(200)
        c2=A.locator('#enTbl input[data-c="3"]').first;await c2.click();await c2.type('55')
        await A.evaluate("f=>{for(const k in f)if(!window.__files[k]||k.indexOf('김대리')>=0)window.__files[k]=f[k]}",fb)
        await A.evaluate("document.getElementById('hbNow').click()");await A.wait_for_timeout(800)
        c=A.locator('#enTbl input[data-c="0"]').first;print('A sees B:',await c.input_value(),await c.get_attribute('class'),'| typing kept:',await A.evaluate("document.activeElement.value"),'| state:',await A.inner_text('#enState'))
        await A.screenshot(path='/tmp/d_entry.png');await A.keyboard.press('Enter');await A.evaluate("go('chart')")
        await A.evaluate("go('chart')");await A.click('#teamBtn');await A.click('#tmTab button[data-v="recent"]');await A.wait_for_timeout(200);print('recent:',(await A.inner_text('#tmRecentList')).split('\n')[1:4])
        await A.click('#tmTab button[data-v="link"]');print('link:',await A.inner_text('#hbOn'));await A.screenshot(path='/tmp/d_team.png')
        # 팀 기준 스케줄
        await A.click('#msPub');await A.click('#cfmOk');await A.wait_for_timeout(400);print('master:',await A.inner_text('#msMsg'));await A.click('#tmClose')
        fa=await A.evaluate("window.__files");await B.evaluate("f=>{for(const k in f)window.__files[k]=f[k]}",fa);await B.evaluate("go('chart')");await B.evaluate("go('chart')");await B.click('#teamBtn');await B.evaluate("document.getElementById('hbNow').click()");await B.wait_for_timeout(800);print('B master:',await B.inner_text('#msMsg'));await B.click('#tmClose')
        # 대시보드: 넣은 자료
        await A.evaluate("go('dash')");await A.select_option('#dsSpan','30');await A.select_option('#dsGrp','route');await A.select_option('#dsStn','FUK');await A.wait_for_timeout(500)
        print('dash FUK:',await A.inner_text('#dsState'));await A.hover('#dsC1 .hit >> nth=3');await A.wait_for_timeout(150);print('tip:',(await A.inner_text('#dsTip')).replace('\n',' ')[:120])
        await A.screenshot(path='/tmp/d_dash2.png',full_page=False)
        await A.evaluate("document.getElementById('dsMain').scrollTo(0,900)");await A.wait_for_timeout(200);await A.screenshot(path='/tmp/d_dash3.png')
        await A.click('#dsTbl .sortb[data-s="lf"]');print('sorted first:',(await A.locator('#dsTbl tr').nth(2).inner_text()).replace('\t',' ')[:60])
        await A.evaluate("go('chart')")
        # 다시 열어도 유지되는지
        await A.reload();await A.wait_for_timeout(1500);print('reload login shown:',await A.evaluate("!document.getElementById('login').hidden"))
        await A.fill('#lgId','sd0001');await A.fill('#lgPw',APW);await A.click('#lgGo');await A.wait_for_timeout(300);await A.fill('#lgChP1','park9999');await A.fill('#lgChP2','park9999');await A.click('#lgChGo');await A.wait_for_timeout(1200)
        print('reload who:',await A.evaluate("document.getElementById('enWho').textContent"),'| teamSt:',await A.inner_text('#teamSt'))
        # 도움말
        await A.click('#helpBtn');print('help toc:',await A.locator('#helpToc button').count())
        print('errs:',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
