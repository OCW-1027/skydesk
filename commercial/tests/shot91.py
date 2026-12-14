# 3.34.0: 연계 현황 화면 — 7행 · 6열 · 안내 문구 · 상태(정상/데모/대기) · 가운데 정렬 · 휴대폰 가로 스크롤 없음 · 권한은 설정과 같음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
SYS=['예약 · 발권 시스템(PSS)','공항 수속 시스템(DCS)','운항 스케줄 · 슬롯','운항 현황(공항 발표)','운임 자료','시장 · 경쟁 자료(공개 통계 · 운임 조사)','인사 · 조직']
NOTE='가상 연계 현황입니다. 각 연계는 연결 키로 같은 자료에 이어집니다. 실제 도입 때는 이 키를 기준으로 회사 자료와 맞춥니다.'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        for w in (1500,390):
            pg=await b.new_page(viewport={'width':w,'height':900});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
            r=await pg.evaluate("""(()=>{const F=__tw.f();const at=Date.now()-3600e3;DB.far=DB.far||{};DB.far['__t']={u:at,by:'A'};go('itg');const T=document.querySelector('#pItg table.itgT'),rows=[...T.querySelectorAll('tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.replace(/\\s+/g,' ').trim()));
              const th=[...T.querySelectorAll('thead th')].map(x=>x.textContent),al=[...T.querySelectorAll('th,td')].every(x=>getComputedStyle(x).textAlign==='center');
              const pgVis=!document.getElementById('pItg').hidden,tab=document.getElementById('tabItg'),bg=getComputedStyle(document.querySelector('#pItg .form')).backgroundColor;
              const sw=document.documentElement.scrollWidth,iw=window.innerWidth,note=document.querySelector('#pItg .itgnote').textContent;
              delete DB.far['__t'];return {rows,th,al,pgVis,tab:!!tab&&tab.dataset.g,bg,sw,iw,note,can:[F.canPage?1:0]};})()""")
            await pg.screenshot(path=f'/tmp/itg{w}.png',full_page=False,clip={'x':0,'y':0,'width':w,'height':900})
            if w==1500:
                chk(r['pgVis'] and r['tab']=='ref','데스크톱: 「기준 정보 → 연계 현황」 화면 열림',r)
                chk(r['th']==['연계 대상','자료','연결 키','수신 주기','최근 수신','상태'],'열 6개(Revenue와 같은 열)',r['th'])
                chk([x[0] for x in r['rows']]==SYS,'행 7개(Commercial이 쓰는 자료)',[x[0] for x in r['rows']])
                far=[x for x in r['rows'] if x[0]=='운임 자료'][0]
                chk(far[5]=='정상' and re.match(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}',far[4]),'갱신 기록이 있는 자료 → 최근 수신 시각 · 「정상」',far)
                chk(any(x[5]=='데모' and x[4]=='—' for x in r['rows']),'갱신 기록이 없는 자료 → 「데모」',r['rows'])
                mk=[x for x in r['rows'] if x[0].startswith('시장')][0]
                chk(mk[5] in ('대기','정상'),'외부 수신 자료(공개 통계) → 받기 전 「대기」 또는 받은 뒤 「정상」',mk)
                chk(r['note']==NOTE,'표 아래 안내 문구',r['note'])
                chk(r['al'],'표 항목 칸 가운데 정렬')
                chk(r['bg'] in ('rgb(255, 255, 255)','rgba(0, 0, 0, 0)'),'흰 바탕',r['bg'])
                chk('예약번호 · 항공권 번호 · 판매처 코드' in r['rows'][0][2] and r['rows'][1][2]=='편명 · 탑승일','연결 키(PSS · DCS)',r['rows'][:2])
                perm=await pg.evaluate("(()=>{const F=__tw.f();return typeof canPage==='function'?[canPage('itg')===canPage('cfg')]:['n/a'];})()")
                chk(perm[0] in (True,'n/a'),'권한은 설정과 같음',perm)
            else:
                chk(r['sw']<=r['iw'],'휴대폰(390): 가로 스크롤 없음',[r['sw'],r['iw']])
                chk(len(r['rows'])==7 and r['al'],'휴대폰: 7행 카드 · 가운데 정렬',len(r['rows']))
            await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot91' if not E and not bad else 'FAIL shot91')
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
