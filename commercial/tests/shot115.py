# 3.43.0: 시장 분석 — 실적 파일(2013-01~2026-11) 기본 · 자료 기준(실적 파일/항공포털) · 항공포털과 비교 · 실측 월 중복 없음
import asyncio,re,os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
BAD=[];OK=[]
def ck(c,m):
    print(('ok   ' if c else 'FAIL ')+m);(OK if c else BAD).append(m)
async def ready(pg):
    await pg.wait_for_function("(()=>{const M=__tw.f().MK();return !!M.d&&!M.busy;})()",timeout=300000);await pg.wait_for_timeout(800)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        for vw in [(1440,1000),(390,844)]:
            pg=await b.new_page(viewport={'width':vw[0],'height':vw[1]});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true')
            await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
            await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
            await pg.evaluate("localStorage.removeItem('skd.mkSrc')")
            await pg.evaluate("go('mkt')");await ready(pg)
            tag=f'[{vw[0]}]'
            v=await pg.evaluate("""(()=>{const F=__tw.f(),M=F.MK(),D=M.d,c=new Map();let dup=0,mx=-1,lfBad=0;
              for(let i=0;i<D.n;i++){const k=D.o[i]+'|'+D.d[i]+'|'+(D.a0||D.a)[i]+'|'+D.ym[i];   /* W540-28 원자료 고유성은 통합 전 항공사 코드로 */if(c.has(k))dup++;else c.set(k,1);}
              const ym=s=>(+s.slice(0,4)-2013)*12+(+s.slice(5,7)-1);return {mode:M.srcMode,base:D.baseMx,want:ym('2026-11'),cut:D.cut,dup,src:document.getElementById('mkSrc').textContent.slice(0,120),
                pressed:[...document.querySelectorAll('#mkSrcMode button')].map(b=>b.dataset.v+':'+b.getAttribute('aria-pressed')).join(','),n:D.n};})()""")
            print(tag,v)
            ck(v['mode']=='file' and v['base']==v['want'] and v['cut'] is None,tag+' 기본 = 실적 파일, 기본 자료 끝 달 2026-11')
            ck(v['dup']==0,tag+' 같은 노선 · 항공사 · 달 줄 중복 없음(실측 월이 2026-11에 겹쳐 붙지 않음)')
            ck('file:true' in v['pressed'] and 'pub:false' in v['pressed'],tag+' 자료 기준 단추 표시(실적 파일 눌림)')
            # 비교 창
            await pg.evaluate("document.getElementById('mkCmpBtn').click()");await pg.wait_for_selector('#mkxDlg .mkxt',timeout=120000)
            a=await pg.evaluate("""(()=>{const A=__tw.f().mkCmpAgg(),T=A.T;return {m0:A.m0,m1:A.m1,ff:T.ff,fp:T.fp,pf:T.pf,pp:T.pp,sS:T.sS,sE:T.sE,rows:A.rows.length,tr:document.querySelectorAll('#mkxDlg tbody tr').length,h:document.querySelector('#mkxT').textContent};})()""")
            print(tag,a)
            ck(a['m0']==v['want']-26 and a['m1']>=a['m0']+20,tag+' 비교 기간 2024-09 ~ 두 자료 끝 달')
            ck(a['ff']>0 and a['fp']>0 and a['pf']>0 and a['pp']>0 and a['sS']>0 and a['sE']>0,tag+' 운항 · 탑승객 · 공급석(실측/추정) 모두 값 있음')
            ck(0.8<a['pp']/a['pf']<1.25 and 0.8<a['fp']/a['ff']<1.25,tag+f" 두 자료 합계 근접(탑승객 {a['pp']/a['pf']:.3f}, 운항 {a['fp']/a['ff']:.3f})")
            ck(a['tr']>=20,tag+' 월별 표 줄 표시')
            # 묶음 · 정렬 · 찾기
            for lv in ['a','r','ar']:
                await pg.evaluate(f"document.querySelector('#mkxDlg .seg[data-g=lv] button[data-v={lv}]').click()");await pg.wait_for_timeout(400)
                n=await pg.evaluate("document.querySelectorAll('#mkxDlg tbody tr').length");ck(n>=20,tag+f' 묶음 {lv} 표시({n}줄)')
            await pg.evaluate("document.querySelector('#mkxDlg .seg[data-g=sort] button[data-v=s]').click()");await pg.wait_for_timeout(400)
            await pg.fill('#mkxQ','KAL');await pg.wait_for_timeout(900)
            q=await pg.evaluate("[...document.querySelectorAll('#mkxDlg tbody tr td.l')].slice(0,30).map(t=>t.title)")
            ck(len(q)>0 and all('KAL' in x for x in q),tag+f' 찾기 KAL → {len(q)}줄 모두 KAL')
            ov=await pg.evaluate("(()=>{const b=document.querySelector('#mkxDlg .gbox').getBoundingClientRect();return {l:b.left,r:b.right,w:innerWidth,sw:document.documentElement.scrollWidth};})()")
            ck(ov['l']>=0 and ov['r']<=ov['w']+1 and ov['sw']<=ov['w']+1,tag+f' 창이 화면 안({ov})')
            try: await pg.screenshot(path=os.path.join(HERE,f'shot115_{vw[0]}.png'),timeout=15000)
            except Exception as e: print('캡처 생략',e)
            await pg.evaluate("document.querySelector('#mkxDlg [data-x=close]').click()")
            # 항공포털 기준으로 바꾸기
            await pg.evaluate("document.querySelector('#mkSrcMode button[data-v=pub]').click()");await pg.wait_for_timeout(500);await ready(pg)
            w=await pg.evaluate("""(()=>{const M=__tw.f().MK(),D=M.d;return {mode:M.srcMode,base:D.baseMx,cut:D.cut,ls:localStorage.getItem('skd.mkSrc'),src:document.getElementById('mkSrc').textContent.slice(0,60),mx:D.mx};})()""")
            print(tag,w)
            ck(w['mode']=='pub' and w['base']==v['want']-27 and w['cut']==v['want']-27 and w['ls']=='pub' and w['src'].startswith('항공포털 기준'),tag+' 항공포털 기준: 기본 자료 2024-08까지 + 이후 항공포털 · 추정, 저장 · 표시')
            ck(w['mx']>=v['want']-1,tag+' 항공포털 기준도 최근 달까지 이어짐')
            await pg.evaluate("document.querySelector('#mkSrcMode button[data-v=file]').click()");await pg.wait_for_timeout(500);await ready(pg)
            z=await pg.evaluate("__tw.f().MK().d.baseMx")
            ck(z==v['want'],tag+' 실적 파일로 되돌림')
            await pg.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    print(f'\n== shot115: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
