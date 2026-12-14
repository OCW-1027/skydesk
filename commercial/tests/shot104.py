# 3.37.6: 도움말 영상 14편 — 목록 · 장별 「▶ 영상 n편」 · 재생(<video> · 배포 주소) · 다음 편 · 휴대폰
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if not c:bad.append(m)
        for w,h,n in [(1400,900,'PC'),(390,844,'390px')]:
            cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.route(re.compile(r'https://(fonts|skydesk).*'),lambda r:r.abort())
            await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(800)
            await pg.evaluate("document.getElementById('helpBtn').click()");await pg.wait_for_timeout(500)
            r=await pg.evaluate("""(()=>({btn:document.getElementById('helpVid').innerText,marks:document.querySelectorAll('#helpBody .hvid').length,aog:(document.querySelector('#h-aog .hvid')||{}).innerText,adm:(document.querySelector('#h-adm .hvid')||{}).innerText}))()""")
            chk(r['btn']=='▶ 도움말 영상 (14편)' and r['marks']>=25 and r['aog']=='▶ 영상 4편' and r['adm']=='▶ 영상 14편',f'{n} 도움말 맨 위 단추 · 장별 「▶ 영상 n편」',r)
            await pg.evaluate("document.getElementById('helpVid').click()");await pg.wait_for_timeout(400)
            r=await pg.evaluate("""(()=>({n:document.querySelectorAll('#vidList button').length,t:document.getElementById('vidTitle').innerText,src:(document.querySelector('#vidBox video')||{}).getAttribute&&document.querySelector('#vidBox video').getAttribute('src'),nx:(document.querySelector('[data-vnext]')||{}).innerText,first:document.querySelector('#vidList button').innerText.replace(/\\s+/g,' ')}))()""")
            chk(r['n']==14 and r['t']=='1편 시작하기' and r['src']=='https://skydesk-commercial.pages.dev/assets/help/sdc_help_01.mp4' and '2편' in (r['nx'] or ''),f'{n} 목록 14편 · 1편 재생(<video> · 배포 주소) · 다음 2편',r)
            await pg.evaluate("document.querySelector('#vidList button[data-vk=\"4\"]').click()");await pg.wait_for_timeout(300)
            r=await pg.evaluate("[document.getElementById('vidTitle').innerText,document.querySelector('#vidBox video').getAttribute('src')]")
            chk(r==['4편 AOG 대응안','https://skydesk-commercial.pages.dev/assets/help/sdc_help_04.mp4'],f'{n} 4편 AOG 대응안 재생',r)
            if n=='390px':
                r=await pg.evaluate("(()=>{const a=[...document.querySelectorAll('#vidBar a')].map(x=>x.innerText);return a;})()")
                chk(any(t=='새 창에서 보기' for t in r) and not any('드라이브' in t for t in r),'S32-02 390px MP4 외부 열기 = 「새 창에서 보기」',r)
                await pg.evaluate("document.querySelector('#vidList button[data-vk=\"14\"]').click()");await pg.wait_for_timeout(400)
                t1=await pg.evaluate("document.querySelector('#vidBox').getBoundingClientRect().top")
                await pg.evaluate("document.getElementById('vidClose').click()");await pg.wait_for_timeout(200)
                await pg.evaluate("document.querySelector('#h-adm .hvid').click()");await pg.wait_for_timeout(500)
                t2=await pg.evaluate("[document.querySelector('#vidBox').getBoundingClientRect().top,document.getElementById('vidTitle').innerText]")
                chk(t1>=0 and t2[0]>=0 and t2[1]=='14편 기준 정보 · 팀 공유 · 관리자','S32-03 390px 14편(목록 · 관리자 장 단추) 재생 창 위쪽이 화면 안',[t1,t2])
            await cx.close()
        chk(not E,'페이지 오류 없음',E[:3])
        await b.close()
        print('결과:', '통과' if not bad else '실패 %d건'%len(bad), bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
