"""3.184.0 시각에 맞춰 흐르는 실적 · 공항별 승무원 현황 · 시연 순서(시연 회사). 자료는 shot268이 만든 DB를 복사해 씀"""
import asyncio,os,re,shutil,subprocess,time
from playwright.async_api import async_playwright
PORT=8971;U=f'http://localhost:{PORT}/';DB='/tmp/s271.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x)[:500] if x!='' and not c else ''));bad+=0 if c else 1
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',vp=(1400,950),lang='',q='?co=vela'):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();assert h.count('function floRefresh(){')==1;await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                await A.route(re.compile(r'^'+re.escape(U)+r'(\?.*)?$'),inj);E0=A.evaluate;A.ev=lambda x:E0('s=>__ev(s)',x)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                await A.goto(U+q);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            A=await lg('ocw','Garrula-2026')
            r=await A.ev("""(()=>{const t=dnum(today()),now=Date.now()/60000,L=genLegs((t-1)*1440,(t+2)*1440).filter(l=>!l.cnl),R=LV.recs;let o={n:L.length,rec:0,fut:0,bad:0,dep:0,arr:0,neg:0};
              for(const l of L){const x=R[l.id];if(!x)continue;o.rec++;if(x.atd!=null){o.dep++;if(x.atd>now)o.bad++;}if(x.ata!=null){o.arr++;if(x.ata>now||x.ata<=x.atd)o.bad++;}if(l.dep>now+180)o.fut++;}
              const S=[];for(let d=t-31;d<t;d++)for(const l of genLegs(d*1440,(d+1)*1440))if(!l.cnl&&l.dep>=d*1440&&l.dep<(d+1)*1440&&l.arr<now-300)S.push([l,opxAuto(l)]);
              const z=S.filter(x=>x[1]);o.m=S.length;o.mz=z.length;o.otp=Math.round(z.filter(([l,a])=>a.atd-l.dep<15).length/z.length*1000)/10;
              const by={};let br=0,re=0;S.sort((a,b)=>a[0].dep-b[0].dep).forEach(([l,a])=>{const x=floOf(l),p=by[x.l.tail];if(p&&p.l.to===l.from){if(a.atd<p.a.ata)br++;if(x.c.some(c=>c[0]==='93'))re++;}by[x.l.tail]={l,a};});o.br=br;o.re=re;const U=u();U.start=dstr(t-13);U.days=14;refresh();const V=genLegs((t-13)*1440,t*1440).filter(l=>!l.cnl&&l.dep<now),bt={};o.vn=V.length;o.vt=V.filter(l=>l.tail).length;o.vb=0;V.forEach(l=>{const a=opxAuto(l),p=bt[l.tail];if(p&&p.l.to===l.from&&a&&a.atd<p.a.ata){o.vb++;(o.vx=o.vx||[]).push([p.l.id,p.l.tail,p.a.atd-p.l.dep,p.a.ata-p.l.arr,l.id,l.dep-p.l.arr,a.atd-l.dep,floBlk(Math.floor(dnum(l.date)/7))[p.l.id]?1:0]);}if(a)bt[l.tail]={l,a};});U.start=dstr(t);U.days=3;refresh();
              o.opd=Object.keys(DB.opd).length;o.src=lvCfg().src;return o;})()""")
            print('    ',r);ck('지금까지의 편에만 실제 시각, 앞날 편에는 기록 없음',r['bad']==0 and r['fut']==0 and r['dep']>60 and r['arr']>60 and r['src']=='flow',r)
            ck('지난 31일 모든 편에 실적 · 정시율 80~92%',r['m']==r['mz'] and 80<=r['otp']<=92,r);ck('같은 기재의 다음 편이 이전 편 도착보다 먼저 떠나지 않음 · 연결 지연(93) 있음',r['vb']==0 and r['vt']>=r['vn']*.98 and r['re']>5,r);ck('실적을 저장하지 않음',r['opd']==0)
            r=await A.ev("""(()=>{const t=dnum(today()),L=genLegs((t-1)*1440,(t)*1440).filter(l=>l.tail),a=L.find(l=>L.some(x=>x.tail===l.tail&&x.dep>l.arr&&x.dep-l.arr<70&&x.from===l.to)),n=L.find(x=>x.tail===a.tail&&x.dep>a.arr);const b0=opxAuto(n).atd,k0=floOf(a).c;opxPut(a.id,{atd:a.dep+120});dirty();const b1=opxAuto(n).atd,y=opxAuto(a).atd-a.dep;opxPut(a.id,{atd:null});dirty();const b2=opxAuto(n).atd;return {a:a.fn,n:n.fn,b0:b0-n.dep,b1:b1-n.dep,b2:b2-n.dep,y};})()""")
            ck('실제 출발을 120분 늦게 넣으면 다음 편도 늦어지고, 지우면 돌아옴',r['y']==120 and r['b1']>r['b0']+40 and r['b2']==r['b0'],r)
            await A.ev("go('chart')");await A.wait_for_timeout(1500);n=await A.ev("document.querySelectorAll('#chart .lvs').length");ck('바차트에 실제 시각 띠',n>20,n);await A.screenshot(path=f'{SH}/271_chart.png')
            await A.ev("go('stn')");await A.wait_for_timeout(1200);await A.ev("(()=>{const s=document.getElementById('stSel');s.value='GMP';s.dispatchEvent(new Event('change',{bubbles:true}))})()");await A.wait_for_timeout(900);t=await A.inner_text('#pStn');ck('지점 현황에 출발 · 도착 상태와 지연 코드','도착' in t and ('정시' in t or '지연' in t));await A.screenshot(path=f'{SH}/271_stn.png')
            await A.ev("go('live')");await A.wait_for_timeout(1200);t=await A.inner_text('#pLive');ck('실시간 운항 화면에 시연 실적 안내','저장하지 않습니다' in t and '받지 못했습니다' not in t,t[:300]);await A.screenshot(path=f'{SH}/271_live.png')
            await A.ev("go('crw')");await A.wait_for_timeout(1500);await A.click('#cwSide [data-v="ap"]');await A.wait_for_selector('#cwMain .cwapg details',timeout=20000);await A.wait_for_timeout(600);await A.screenshot(path=f'{SH}/271_ap.png',full_page=True)
            J="""(T=>{const R=cwApCalc(T||cwNow()),F=Object.values(R.fly),A=Object.entries(R.ap),U={};let dup=0;const add=u=>{if(U[u.uid])dup++;U[u.uid]=1;};F.forEach(f=>f.L.forEach(x=>add(x.u)));A.forEach(([a,L])=>L.forEach(x=>add(x.u)));let bz=0,al=0;for(const k in R.base){const b=R.base[k];al+=b.all;if(b.all!==b.duty+b.lay+b.asb+b.hsb+b.away+b.off)bz++;}
              return {n:R.n,fl:F.length,small:F.filter(f=>f.L.length<4).map(f=>[f.g.fl,f.L.length]),lay:A.filter(([a,L])=>L.some(x=>x.k==='lay')).map(([a,L])=>a+L.length),dup,bz,al,base:R.base};})"""
            r=await A.ev(J+"(0)");print('    ',r);ck('사람마다 한 곳에만 있고 베이스 합계가 맞음',r['dup']==0 and r['bz']==0 and r['al']>=780,r);ck('체류 공항이 여러 곳',len(r['lay'])>=6,r['lay'])
            for h in(3,9,15,21):
                r=await A.ev(J+f"(cwStart(cwNow())+{h}*cwH)");ck(f'{h}시: 비행 중 편마다 승무원 4명 이상 · 중복 없음',r['dup']==0 and r['bz']==0 and not r['small'],[r['n'],r['fl'],r['small']]);print('    ',h,r['n'],r['fl'],'편',r['lay'])
            await A.click('[data-cw="apt"][data-v="3"]');await A.wait_for_timeout(1500);await A.locator('#cwMain .cwapg summary').first.click();await A.wait_for_selector('.cwapw button');w=await A.locator('.cwapw button').first.inner_text();await A.screenshot(path=f'{SH}/271_ap_open.png');await A.locator('.cwapw button').first.click();await A.wait_for_timeout(900);t=await A.inner_text('#cwTtl');ck('이름을 누르면 그 근무가 열림','페어링' in t,[w,t]);await A.click('#cwBar [data-cw="v"]');await A.wait_for_selector('#cwMain .cwapg',timeout=15000);ck('목록으로 돌아옴',True)
            r=await A.ev("(async()=>{if(!CW.cfg)CW.cfg=await gApi('GET','crew/cfg');const x=await cwAlScan(1);return x&&x.items.map(i=>i.kind+' '+i.info.ty0+' '+i.info.ty)})()");ck('바차트를 수정하지 않았으면 편성 필요 없음(같은 자격의 기종 차이는 올리지 않음)',r==[],r)
            # 실적 채우기: 어제 끝난 비행 근무
            r=await A.ev("""(()=>{const y=cwStart(cwNow())-cwDy,p=CW.apP.rows.find(p=>p.st==='open'&&p.kind==='flt'&&p.s>y&&p.e<cwNow()-6*cwH&&(p.legs||[]).length>1&&(p.crew||[]).some(c=>c.st==='pub'));if(!p)return null;CW.pairs=CW.apP.rows;CW.sel=p.id;CW.back='ap';CW.view='pd';cwDraw();return p.code})()""");ck('어제 끝난 근무 있음',bool(r),r)
            await A.click('[data-cw="actopen"]');await A.wait_for_selector('[data-cw="actbc"]',timeout=10000);await A.click('[data-cw="actbc"]');await A.wait_for_timeout(500);await A.locator('#cwAm').scroll_into_view_if_needed();await A.screenshot(path=f'{SH}/271_act.png');await A.click('[data-cw="actsave"]');await A.wait_for_timeout(2500);m=await A.ev("(document.getElementById('toastBox')||{}).innerText||''");ck('바차트 실제 시각으로 채워 저장','저장했습니다' in m,[m,await A.ev("(document.getElementById('cwAm')||{}).innerText||''")])
            await A.ev("helpOpen()");await A.click('.hghome');await A.wait_for_selector('.dgol li',timeout=15000);n=await A.locator('.dgol li').count();ck('도움말 첫 화면에 시연 순서 11단계',n==11,n);await A.screenshot(path=f'{SH}/271_dgo.png');await A.click('.dgol [data-v="ap"]');await A.wait_for_selector('#cwMain .cwapg',timeout=20000);ck('시연 순서에서 바로 화면이 열림',True)
            C=await lg('cabincrew');await C.ev("helpOpen()");await C.click('.hghome');await C.wait_for_selector('.dgol li',timeout=15000);n=await C.locator('.dgol [data-hg="dgo"]').count();t=await C.ev("[...document.querySelectorAll('.dgol li')].filter(x=>x.querySelector('button')).map(x=>x.querySelector('small').innerText)");ck('객실승무원에게는 할 수 있는 단계에만 단추',0<n<6 and not any(k in ' '.join(t) for k in('schedule','sysadmin')),t)
            M=await lg('schedule',vp=(390,844));await M.ev("CW.view='ap';go('crw')");await M.wait_for_selector('#cwMain .cwapg details',timeout=20000);await M.wait_for_timeout(600);w=await M.ev("[document.documentElement.scrollWidth,innerWidth,document.getElementById('cwMain').scrollWidth-document.getElementById('cwMain').clientWidth]");ck('휴대폰: 가로 넘침 없음',w[0]<=w[1] and w[2]<=1,w);await M.locator('#cwMain .cwapf summary').first.click();await M.screenshot(path=f'{SH}/271_ap_m.png',full_page=True);await M.locator('.cwapb').scroll_into_view_if_needed();await M.screenshot(path=f'{SH}/271_ap_m2.png')
            E=await lg('schedule',lang='en');await E.ev("CW.view='ap';go('crw')");await E.wait_for_selector('#cwMain .cwapg details',timeout=20000);await E.locator('#cwMain .cwapg summary').first.click();await E.wait_for_timeout(700);t=await E.ev("[document.getElementById('cwTtl').innerText,document.getElementById('cwSide').innerText,document.getElementById('cwMain').innerText].join('\\n')");nm=set(await E.ev('(CW.people||[]).map(p=>p.nm)'));k=[l for l in t.split('\n') if re.search('[가-힣]',l) and l.strip() not in nm];ck('영어 화면에 한국어 없음(사람 이름 제외)',not k,k[:12]);await E.screenshot(path=f'{SH}/271_ap_en.png')
            await E.ev("helpOpen()");await E.click('.hghome');await E.wait_for_selector('.dgol li',timeout=15000);t=await E.inner_text('.dgol');ck('영어 시연 순서에 한국어 없음',not re.search('[가-힣]',t),re.findall('[^\n]*[가-힣][^\n]*',t)[:5])
            ck('화면 오류 없음',not errs,errs[:5]);await b.close()
    finally:srv.terminate()
asyncio.run(main());print('==',f'shot271: 실패 {bad}' if bad else 'shot271: 모두 통과')
