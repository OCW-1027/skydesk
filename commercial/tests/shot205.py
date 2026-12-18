# 3.95.0 D2 홍보 · 마케팅: 한눈에 · 캠페인(목록 · 성과 · 새 캠페인) · 콘텐츠 일정(결재 요청 → 승인) · 휴대폰 넘침 · 권한 없는 직원 메뉴 숨김
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8898;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
import datetime as _dt
_T=_dt.datetime.utcnow()
NEWS=json.dumps({'ver':1,'u':_T.strftime('%Y-%m-%dT%H:%MZ'),'n':5,'items':[{'id':'n%d'%i,'t':(_T-_dt.timedelta(hours=5*i)).strftime('%Y-%m-%dT%H:%MZ'),'ttl':t,'link':'https://example.com/n%d'%i,'src':'시험일보','lang':l,'kind':k,'al':al,'q':'x'} for i,(t,l,k,al) in enumerate([('(시험) 가상항공 겨울 특가 시작','ko','promo',['제주항공']),('(시험) 가상항공 신규 취항','ko','route',['티웨이항공']),('(시험) 業界ニュース','ja','ind',[]),('(시험) 또 다른 특가','ko','promo',['제주항공','진에어']),('(시험) Airline news','en','ind',[])])]},ensure_ascii=False)
OVF="(()=>{const W=innerWidth;return {sw:document.documentElement.scrollWidth,mx:Math.max(0,...[...document.querySelectorAll('#prmBody *,#mgDlg:not([hidden]) *')].filter(e=>e.offsetParent!==null).map(e=>Math.round(e.getBoundingClientRect().right))),wrap:[...document.querySelectorAll('#prmBody button:not(.prmitem),#mgDlg:not([hidden]) button:not(.prmitem)')].filter(b=>b.offsetParent!==null&&b.getBoundingClientRect().height>44).map(b=>b.textContent.trim()).slice(0,5)}})()"
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,r,_=call('POST','admin/users',{'lid':'e9','nm':'일반 직원','dept':'영업기획팀','role':'E'},ck);_,_,c1=call('POST','login',{'lid':'e9','pw':r['tmp']});ec=c1.split(';')[0];call('POST','pw',{'old':r['tmp'],'pw':'New-pass-e9-9'},ec);_,_,c2=call('POST','login',{'lid':'e9','pw':'New-pass-e9-9'});ec=(c2 or c1).split(';')[0]
        s0,_,_=call('GET','mk/list?kind=camp',None,ec);chk(s0==404,'권한 없는 직원: 서버 404',s0)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.route(re.compile(r'https://raw\.githubusercontent\.com/OCW-1027/skydesk/news-data/.*'),lambda r:r.fulfill(status=200,content_type='application/json',body=NEWS));await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('prm')");await A.wait_for_selector('.prmsum',timeout=30000)
                r=await A.evaluate("({tab:!!document.querySelector('#tabPrm'),cards:document.querySelectorAll('.prmsum>div').length,run:document.querySelectorAll('.prmsum ~ .prmlist .prmitem, section .prmlist')[0]?document.querySelectorAll('.prmlist')[0].querySelectorAll('.prmitem').length:0,txt:document.getElementById('prmBody').innerText,sel:document.querySelectorAll('#prmBody select').length})")
                chk(r['tab'] and r['cards']==8 and r['run']>=2 and '진행 중 캠페인' in r['txt'] and '결재 대기' in r['txt'] and r['sel']==0,f'{dv}: 한눈에 — 카드 8개(예산 집행률 · 고객의 소리 · NPS · 만료 임박 제휴 포함) · 진행 중 캠페인 · 드롭다운 없음',{k:v for k,v in r.items() if k!='txt'})
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 한눈에 — 넘침 · 단추 줄바꿈 없음',m)
                await A.wait_for_timeout(1200);await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_sum.png'))
                wds=await A.evaluate("[...document.querySelectorAll('[data-pm=tab]')].map(()=>0).length")
                await A.click('[data-pm=tab][data-v=camp]');await A.wait_for_selector('tr[data-pm=camp]',timeout=10000)
                n=await A.evaluate("document.querySelectorAll('tr[data-pm=camp]').length");chk(n==(14 if dv=='PC' else 15),f'{dv}: 캠페인 목록 — 가상 14건(폰은 PC에서 만든 1건 더)',n)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2,f'{dv}: 캠페인 목록 — 넘침 없음',m)
                if dv=='PC':await A.screenshot(path=os.path.join(HERE,'shot205_camp.png'))
                await A.click("tr[data-pm=camp]:has-text('가을 일본 노선 특가')");await A.wait_for_selector('.prmperf',timeout=20000)
                pf=await A.evaluate("({rows:[...document.querySelectorAll('.prmperf tbody tr')].map(t=>t.innerText.replace(/\\s+/g,' ')),h:document.querySelector('.prmdet h4').textContent})")
                chk(len(pf['rows'])==4 and any('ICN-NRT' in x for x in pf['rows']) and '%' in pf['rows'][-1] and '전년' in pf['h'],f'{dv}: 캠페인 성과 — 노선 3개 + 합계, 전년 대비',pf)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 캠페인 상세 — 넘침 · 단추 줄바꿈 없음',m)
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_perf.png'))
                await A.click('#mgDx');await A.wait_for_timeout(200)
                if dv=='PC':
                    await A.click('[data-pm=cnew]');await A.wait_for_selector('#pmNm',timeout=5000)
                    await A.fill('#pmNm','화면 시험 캠페인');await A.fill('#pmS0','2027-03-01');await A.fill('#pmS1','2027-03-10');await A.fill('#pmRt','ICN-FUK, icn-cts')
                    await A.fill('#pmFr .prmfr >> nth=0 >> [data-f=amt]','79,000');await A.click('[data-pm=fradd]');await A.fill('#pmFr .prmfr >> nth=1 >> [data-f=cls]','왕복 묶음');await A.fill('#pmFr .prmfr >> nth=1 >> [data-f=amt]','150000');await A.click('[data-pm=chip][data-k=ow1][data-v="0"]');await A.click('[data-pm=chip][data-k=cur1][data-v=JPY]')
                    await A.click('[data-pm=chip][data-k=ch][data-v=ota]');await A.fill('#pmCd','TEST_27');await A.click('[data-pm=csave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=camp',None,ck);x=[c for c in L['rows'] if c['nm']=='화면 시험 캠페인']
                    chk(len(x)==1 and x[0]['rts']==['ICN-FUK','ICN-CTS'] and x[0]['fares'][1]=={'cls':'왕복 묶음','amt':150000,'cur':'JPY','ow':0} and 'ota' in x[0]['ch'] and x[0]['code']=='test_27','PC: 새 캠페인 — 노선 · 운임 2줄(쉼표 금액 · 엔 · 왕복) · 채널 · 코드 저장',x[0] if x else L['rows'][:1])
                await A.click('[data-pm=tab][data-v=cont]');await A.wait_for_selector('.prmday',timeout=10000)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 콘텐츠 일정 — 넘침 · 단추 줄바꿈 없음',m)
                if dv=='폰':await A.screenshot(path=os.path.join(HERE,'shot205_ph_cont.png'))
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot205_cont.png'))
                    await A.click("[data-pm=cont]:has-text('12월 뉴스레터')");await A.wait_for_selector('[data-pm=tst][data-v=ok]',timeout=5000);await A.click('[data-pm=tst][data-v=ok]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=cont',None,ck);x=[c for c in L['rows'] if '12월 뉴스레터' in c['ttl']]
                    chk(x and x[0]['st']=='ok' and x[0]['okNm']=='오창우','PC: 결재 요청된 뉴스레터 승인(가상 작성자 → 관리자)',x[0] if x else None)
                    await A.click('[data-pm=tnew]');await A.wait_for_selector('#pmTt',timeout=5000);await A.fill('#pmTt','화면 시험 SNS');await A.click('[data-pm=chip][data-k=tch][data-v=x]');await A.fill('#pmBy','시험 본문');await A.click('[data-pm=tsave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    await A.click("[data-pm=cont]:has-text('화면 시험 SNS')");await A.wait_for_selector('[data-pm=tst][data-v=req]',timeout=5000);ap=await A.evaluate("!!document.querySelector('[data-pm=tst][data-v=ok]')");await A.click('[data-pm=tst][data-v=req]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=cont',None,ck);x=[c for c in L['rows'] if c['ttl']=='화면 시험 SNS']
                    chk(x and x[0]['st']=='req' and x[0]['ch']==['ig','x'] and not ap,'PC: 새 SNS 콘텐츠(Instagram + X) 저장 → 결재 요청 · 작성 중엔 승인 단추 없음',x[0] if x else None)
                # 3.96.0 예산 · 제휴 · 고객의 소리
                await A.click('[data-pm=tab][data-v=bud]');await A.wait_for_selector('tr[data-pm=bud]',timeout=10000)
                r=await A.evaluate("({n:document.querySelectorAll('tr[data-pm=bud]').length,mon:document.querySelectorAll('.prmmon>div').length,sum:document.querySelector('.prmsum').innerText})")
                chk(r['n']==8 and r['mon']==12 and '집행률' in r['sum'],f'{dv}: 예산 — 항목 8 · 월별 집행 12칸 · 합계',r)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 예산 — 넘침 · 단추 줄바꿈 없음',m)
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_bud.png'))
                if dv=='PC':
                    await A.click('tr[data-pm=bud] >> nth=0');await A.wait_for_selector('[data-pm=enew][data-b]',timeout=5000);await A.click('[data-pm=enew][data-b]');await A.wait_for_selector('#pmEa',timeout=5000)
                    await A.fill('#pmEa','1,234,000');await A.fill('#pmEv','화면 시험 거래처');await A.click('[data-pm=esave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(600)
                    _,L,_=call('GET','mk/list?kind=exp',None,ck);x=[e for e in L['rows'] if e['vendor']=='화면 시험 거래처'];chk(x and x[0]['amt']==1234000,'PC: 예산 항목에서 집행 입력(쉼표 금액)',x[:1])
                await A.click('[data-pm=tab][data-v=ptn]');await A.wait_for_selector('tr[data-pm=ptn]',timeout=10000)
                r=await A.evaluate("({n:document.querySelectorAll('tr[data-pm=ptn]').length,dd:[...document.querySelectorAll('tr[data-pm=ptn] td[data-l=상태]')].map(t=>t.innerText.trim())})")
                chk(r['n']==8 and sum(1 for x in r['dd'] if '만료 D-' in x)==3,f'{dv}: 제휴 — 8곳 · 60일 안 만료 3곳 표시(가상 계약 끝 12/31 포함)',r)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 제휴 — 넘침 · 단추 줄바꿈 없음',m)
                if dv=='PC':
                    await A.click("tr[data-pm=ptn]:has-text('푸른여행사')");await A.wait_for_selector('#pmPn',timeout=5000);await A.fill('#pmPy','2027-01');await A.fill('#pmPn','321');await A.fill('#pmPa','98,000,000');await A.fill('#pmPf','6860000');await A.click('[data-pm=ppsave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(600)
                    _,L,_=call('GET','mk/list?kind=pp',None,ck);x=[e for e in L['rows'] if e['ym']=='2027-01'];chk(x and x[0]['n']==321 and x[0]['amt']==98000000,'PC: 제휴사 월 실적 입력',x[:1])
                await A.click('[data-pm=tab][data-v=voc]');await A.wait_for_selector('tr[data-pm=voc]',timeout=10000)
                r=await A.evaluate("({n:document.querySelectorAll('tr[data-pm=voc]').length,big:(document.querySelector('.prmbig')||{}).innerText||'',hb:document.querySelectorAll('.prmhb li').length,np:document.querySelectorAll('.prmnps>div').length})")
                chk(r['n']==(60 if dv=='PC' else 61) and re.search(r'^-?\d+',r['big']) and r['hb']>=3 and r['np']==12,f'{dv}: 고객의 소리 — 60건 · NPS 숫자 · 불만 분류 막대 · NPS 12개월',r)
                m=await A.evaluate(OVF);wd=await A.evaluate("[...document.querySelectorAll('#prmBody *')].filter(e=>e.offsetParent!==null&&e.getBoundingClientRect().right>innerWidth+2&&![...e.children].some(c=>c.getBoundingClientRect().right>innerWidth+2)&&!e.closest('.prmhd,.prmbar,.prmbox')).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)+' '+e.textContent.slice(0,30))");chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 고객의 소리 — 넘침 · 단추 줄바꿈 없음',[m,wd])
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_voc.png'))
                if dv=='PC':
                    await A.click('[data-pm=vnew]');await A.wait_for_selector('#pmVb',timeout=5000);await A.click('[data-pm=chip][data-k=vcat][data-v=bag]');await A.fill('#pmVr','icn-kix');await A.fill('#pmVb','화면 시험 수하물 지연');await A.click('[data-pm=vsave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(600)
                    await A.click("tr[data-pm=voc]:has-text('화면 시험 수하물')");await A.wait_for_selector('#pmVa',timeout=5000);await A.click('[data-pm=chip][data-k=vst][data-v=done]');await A.fill('#pmVa','수하물 배송 안내 완료');await A.click('[data-pm=vupd]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(600)
                    _,L,_=call('GET','mk/list?kind=voc',None,ck);x=[e for e in L['rows'] if e['body']=='화면 시험 수하물 지연'];chk(x and x[0]['cat']=='bag' and x[0]['rt']=='ICN-KIX' and x[0]['st']=='done' and x[0]['ans']=='수하물 배송 안내 완료','PC: 고객의 소리 등록(분류 · 노선) → 처리 완료 · 답변',x[:1])
                # 3.97.0 업계 동향 · 방문 분석
                await A.click('[data-pm=tab][data-v=news]');await A.wait_for_selector('.prmnews li',timeout=15000)
                r=await A.evaluate("({n:document.querySelectorAll('.prmnews li').length,al:[...document.querySelectorAll('.prmhb2 li')].map(l=>l.innerText.replace(/\\s+/g,' ')),tgt:[...document.querySelectorAll('.prmnews a')].every(a=>a.target==='_blank'&&/noopener/.test(a.rel))})")
                chk(r['n']==5 and r['al'] and '제주항공' in r['al'][0] and r['tgt'],f'{dv}: 업계 동향 — 기사 5건 · 항공사별 막대 · 새 창 링크',r)
                await A.click('[data-pm=chip][data-k=nk][data-v=promo]');await A.wait_for_timeout(300);n1=await A.evaluate("document.querySelectorAll('.prmnews li').length")
                await A.click('[data-pm=chip][data-k=nk][data-v=""]');await A.fill('#prmNq','신규');await A.wait_for_timeout(600);n2=await A.evaluate("document.querySelectorAll('.prmnews li').length")
                chk(n1==2 and n2==1,f'{dv}: 업계 동향 — 프로모션 거르기 · 제목 찾기',[n1,n2])
                await A.fill('#prmNq','');await A.wait_for_timeout(500)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2,f'{dv}: 업계 동향 — 넘침 없음',m)
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_news.png'))
                if dv=='PC':
                    await A.click('[data-pm=nclip] >> nth=0');await A.wait_for_timeout(1200);await A.click('[data-pm=chip][data-k=ns][data-v="1"]');await A.wait_for_timeout(400);n3=await A.evaluate("document.querySelectorAll('.prmnews li').length")
                    chk(n3==1,'PC: 기사 스크랩 → 「스크랩」에서 1건',n3)
                    await A.click('[data-pm=chip][data-k=ns][data-v="0"]')
                await A.click('[data-pm=tab][data-v=px]');await A.wait_for_selector('.prmdays',timeout=15000)
                r=await A.evaluate("({demo:document.getElementById('prmBody').innerText.includes('가상 자료(시연)'),days:document.querySelectorAll('.prmdays>div').length,ch:[...document.querySelectorAll('.prmtbl')][0].querySelectorAll('tbody tr').length,cp:document.getElementById('prmBody').innerText.includes('연말연시 동남아 얼리버드'),snip:!!document.querySelector('.prmcfg')})")
                chk(r['demo'] and r['days']==30 and r['ch']>=6 and r['cp'] and r['snip'],f'{dv}: 방문 분석 — 가상 표시 · 30일 막대 · 유입 경로 · 캠페인 코드 → 캠페인 이름 · 수집 설정',r)
                m=await A.evaluate(OVF);wd=await A.evaluate("[...document.querySelectorAll('#prmBody *')].filter(e=>e.offsetParent!==null&&e.getBoundingClientRect().right>innerWidth+2&&![...e.children].some(c=>c.getBoundingClientRect().right>innerWidth+2)).slice(0,6).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)+' '+e.textContent.slice(0,30))");wd2=await A.evaluate("[...document.querySelectorAll('#prmBody *')].filter(e=>e.offsetParent!==null).map(e=>[e.getBoundingClientRect().right,e]).filter(([w0,e])=>!e.closest('.prmhd')).sort((a,b)=>b[0]-a[0]).slice(0,4).map(([w0,e])=>e.tagName+'.'+e.className+' '+Math.round(w0)+' '+e.textContent.slice(0,40))");chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 방문 분석 — 넘침 · 단추 줄바꿈 없음',[m,wd2])
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_px.png'),full_page=False)
                if dv=='폰':   # W540-48(재확인): 긴 캠페인 코드 · 유입 주소에서도 390px 안
                    L=await A.evaluate("""()=>{const {PRM}=window.__prm,P=PRM.px,lc='winter_super_early_bird_southeast_asia_family_package_2027_extra_long_code',ls='newsletter.partner-travel-agency-with-a-very-long-domain-name.example.co.jp';P.rows=P.rows.concat([{d:P.rows[0].d,p:'/booking/very/long/landing/page/path/for/the/winter/super/early/bird/campaign',src:ls,med:'referral_partner_banner_medium_long',camp:lc,pv:900,ses:999999,cv:9,amt:900000}]);if(P.pages)P.pages.unshift({p:'/booking/very/long/landing/page/path/for/the/winter/super/early/bird/campaign',ses:900,pv:9000,cv:9,amt:900000});document.getElementById('prmBody').innerHTML=window.__prm.prmPxHtml();const t=document.getElementById('prmBody').textContent;return {has:t.includes(lc)&&t.includes(ls),a:t.includes(lc),b:t.includes(ls),sw:document.documentElement.scrollWidth};}""")
                    m2=await A.evaluate(OVF);await A.screenshot(path=os.path.join(HERE,'shot205_ph_pxlong.png'),full_page=False)
                    chk(L['has'] and L['sw']<=392 and m2['mx']<=392,'폰: 긴 캠페인 코드 · 유입 주소 · 페이지 주소도 390px 안에서 줄바꿈',[L,m2])
                if dv=='PC':
                    await A.click('.prmcfg summary');await A.fill('#pmPo','https://www.vela.example');await A.click('[data-pm=pxsave]');await A.wait_for_timeout(1500)
                    _,c,_=call('GET','mk/pxcfg',None,ck);await A.click('.prmcfg summary');sn=await A.evaluate("(document.querySelector('.prmsnip')||{}).value||''")
                    chk(c['key'] and c['org']==['https://www.vela.example'] and c['key'] in sn and '/api/g/px' in sn and 'sdTrack' in sn,'PC: 사이트 키 만들기 · 허용 주소 · 홈페이지 코드에 키와 주소',[c,sn[:80]])
                await cx.close()
            cx=await b.new_context(viewport={'width':1440,'height':900});A=await cx.new_page();await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','e9');await A.fill('#lgPw','New-pass-e9-9');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500)
            vis=await A.evaluate("(()=>{const t=document.getElementById('tabPrm');return !!t&&t.offsetParent!==null&&!t.hidden})()");chk(not vis,'권한 없는 직원: 홍보 · 마케팅 탭 숨김',vis)
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print(f"\n== shot205: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
