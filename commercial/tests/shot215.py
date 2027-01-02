# 12/18 페리 목적(사장님 — 항공기와 운항승무원만 이동): 부정기 · 전세 · 페리 등록에서 페리 목적 · 「객실승무원도 편성」 → 바차트 편 · 승무원 편성 계산에 전달
import asyncio
from playwright.async_api import async_playwright
async def main():
    bad=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:400]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        for W in (1440,390):
            pg=await b.new_page(viewport={'width':W,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1800)
            await pg.evaluate("go('sched');document.getElementById('cxForm').scrollIntoView()");await pg.wait_for_timeout(300)
            h0=await pg.evaluate("document.getElementById('cxFerW').hidden")
            await pg.select_option('#cxKind','F');await pg.wait_for_timeout(100)
            h1=await pg.evaluate("document.getElementById('cxFerW').hidden");chips=await pg.evaluate("[...document.querySelectorAll('#cxFp [data-cxfp]')].map(x=>x.textContent)")
            chk(h0 and not h1 and chips==['일반 페리','기재 이동(운용)','대체편 투입','정비 입고','정비 출고','시험 비행'],f'{W}: 구분 「페리」를 선택하면 페리 목적 칩 6개',[h0,h1,chips])
            await pg.click('#cxFp [data-cxfp=mxi]');fn='TW98'+('1' if W>1000 else '2')
            d=await pg.evaluate("(()=>{const d=new Date(Date.now()+20*864e5);return d.toISOString().slice(0,10);})()")
            await pg.fill('#cxFn',fn);await pg.evaluate("document.getElementById('cxFr').value='ICN';document.getElementById('cxTo').value='NRT'")
            await pg.fill('#cxDep','09:00');await pg.fill('#cxArr','11:30');await pg.fill('#cxF',d);await pg.fill('#cxT',d);await pg.click('#cxSave');await pg.wait_for_timeout(500)
            m=await pg.inner_text('#cxMsg');row=await pg.evaluate(f"[...document.querySelectorAll('#cxTbl tr')].map(r=>r.innerText).find(t=>t.includes('{fn}'))||''")
            chk('정비 입고' in m and '정비 입고' in row,f'{W}: 저장 안내 · 목록에 「페리 · 정비 입고」',[m,row[:120]])
            L=await pg.evaluate(f"(()=>{{const x=Object.values(DB.chx).find(c=>c.fn==='{fn}'&&!c.del);const g=genLegs(dnum(x.ef)*1440-1440,dnum(x.ef)*1440+2880).find(l=>l.fn==='{fn}'),L={{k:g.id,fn:g.fn,from:g.from,to:g.to,dep:g.dep*6e4,arr:g.arr*6e4,ty:'B738',seats:189,kind:g.kind,fp:g.fp,fcc:g.fcc}};const R=CREWA.pairGen([L],{{}},{{from:L.dep-864e5,to:L.dep+864e5,tz:{{}}}});return {{x:[x.fp,x.fcc],l:[L.kind,L.fp,L.fcc],need:R[0]&&R[0].need,pos:R[0]&&R[0].posOut}};}})()")
            chk(L['x']==['mxi',0] and L['l']==['F','mxi',0] and L['need']=={'CAP':1,'FO':1} and L['pos'] and L['pos']['kind']=='gnd',f'{W}: 바차트 편 · 승무원 편성 계산에 페리 목적 전달 → 기장 · 부기장만 · 돌아오는 편 없음',L)
            # W546-09 · 10: 같은 공항 시험 비행 · 10분 페리는 같은 날 10분 후 도착 / W546-06: 부정기 · 페리 등록이 자동 비교 기준값을 바꿈
            if W>1000:
                sg0=await pg.evaluate("__cwT.cwBcSig()")
                await pg.select_option('#cxKind','F');await pg.click('#cxFp [data-cxfp=tst]');await pg.fill('#cxFn','TW989');await pg.evaluate("document.getElementById('cxFr').value='ICN';document.getElementById('cxTo').value='ICN'")
                await pg.fill('#cxDep','10:00');await pg.fill('#cxArr','10:10');await pg.fill('#cxF',d);await pg.fill('#cxT',d);await pg.click('#cxSave');await pg.wait_for_timeout(400);m2=await pg.inner_text('#cxMsg')
                q=await pg.evaluate(f"(()=>{{const x=Object.values(DB.chx).find(c=>c.fn==='TW989'&&!c.del);if(!x)return null;const g=genLegs(dnum(x.ef)*1440-1440,dnum(x.ef)*1440+2880).find(l=>l.fn==='TW989');return [x.fp,g.from,g.to,g.arr-g.dep];}})()")
                sg1=await pg.evaluate("__cwT.cwBcSig()")
                chk(q==['tst','ICN','ICN',10] and '시험 비행' in m2 and sg0!=sg1,'W546-09 · 10 · 06 인천 → 인천 시험 비행 10분 등록(같은 날 10분) · 편 비교 기준값 변경됨',[q,m2,sg0==sg1])
            cl=await pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{W}: 가로 스크롤 없음')
            if W>1000:await pg.screenshot(path='/home/claude/barchart2/tests/shot215_cx.png',clip=await pg.evaluate("(()=>{const r=document.getElementById('cxForm').getBoundingClientRect();return {x:0,y:r.top+scrollY,width:1440,height:Math.min(700,r.height)};})()"))
            await pg.close()
        chk(not E,'화면 오류 없음',E[:3])
        await b.close()
    print('\n== shot215:',('모두 통과' if not bad else f'FAIL {bad}'))
    import sys;sys.exit(1 if bad else 0)
asyncio.run(main())
