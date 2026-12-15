# 3.30.3: 항공포털 일자별 실적 → 시장 분석 월 자동 이어 붙이기(다 찬 달만) · 아시아나 → 대한항공 합쳐 보기 · 옛 OZ 기체 좌석(기번)
import asyncio,json
import os
if os.getenv('SD_EXTERNAL') != '1':
    print('SKIP: 외부 자료 필요 — 건너뜀')
    raise SystemExit(0)
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))   # 시험 파일 위치 기준(어디에 풀어도 실행)
MKW="(()=>{const M=__tw.f().MK();return !!M.d&&!M.busy;})()"
SPW="(()=>{const S=__tw.f().MSUP();return !!S.idx&&!S.busy&&!S.loadingW&&!!document.querySelector('#spRtT tr');})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[];R={};SUP={}
        for mrg in ['0','1']:
            pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script(f"window.__SD_NOLOGIN__=true;localStorage.setItem('sd-almrg','{mrg}')");await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
            await pg.evaluate("go('mkt')");await pg.wait_for_function(MKW,timeout=90000)
            # 3.30.4: 두 조건이 같은 실측 월 응답으로 비교되도록 — 실측 월 자료를 못 받은 쪽이 있으면 다시 받음(최대 3번)
            for _ in range(3):
                if not await pg.evaluate("__tw.f().MK().supErr||''"):break
                await pg.evaluate("(async()=>{const M=__tw.f().MK();M.d=null;M.supM=null;M.supErr='';await __tw.f().mkLoad();})()");await pg.wait_for_function(MKW,timeout=90000)
            SUP[mrg]=await pg.evaluate("(()=>{const M=__tw.f().MK(),D=M.d;let n=0;if(D.sm)for(let i=0;i<D.n;i++)if(D.sm[i])n++;return {err:M.supErr||'',sm:n,days:D.supDays};})()");await pg.wait_for_timeout(500)
            r=await pg.evaluate("""()=>{const MK=window.__tw.f().MK(),D=MK.d;const t={};for(let i=0;i<D.n;i++){if(D.ym[i]!==165&&D.ym[i]!==166)continue;const a=D.A[D.a[i]];if(!['KAL','AAR'].includes(a))continue;const k=a+'|'+D.ym[i];const v=t[k]||(t[k]=[0,0]);v[0]+=D.f[i];if(D.p[i]>0)v[1]+=D.p[i];}
              return {pubS:MK.pubS,t,chk:document.getElementById('mkMrg').checked,txt:document.body.innerText.includes('아시아나 → 대한항공 합쳐 보기')};}""")
            print('mk',mrg,json.dumps(r,ensure_ascii=False));R[mrg]=r
            if not r['pubS'] or r['pubS']['from']>'2026-11':bad.append('supa months not appended')
            if r['chk']!=(mrg=='1') or not r['txt']:bad.append('toggle ui '+mrg)
            await pg.evaluate("go('sup')");await pg.wait_for_function(SPW,timeout=90000);await pg.wait_for_timeout(1500)
            s=await pg.evaluate("""()=>{const F=window.__tw.f();const c={};for(const x of F.msupRecs()){if(['KE','OZ'].includes(x.al))c[x.al]=(c[x.al]||0)+x.f;}
              return {c,chk:document.getElementById('spMrg').checked,seat:[F.msupRegSeat('HL7625','KE','388')[0],F.msupRegSeat('HL7611','KE','388')[0],F.msupRegSeat('HL7625','OZ','388')[0]],ex:Object.keys(F.msupExReg()).length};}""")
            print('sup',mrg,s);R['s'+mrg]=s
            if s['seat']!=[495,407,495] or s['ex']<51:bad.append('ex-OZ seats '+json.dumps(s))
            if (mrg=='1' and 'OZ' in s['c']) or (mrg=='0' and 'OZ' not in s['c']):bad.append('sup merge '+mrg)
            await pg.close()
        print('실측 월 응답',json.dumps(SUP,ensure_ascii=False))
        if SUP['0']!=SUP['1'] or SUP['0']['err']:bad.append('두 조건의 실측 월 응답이 다름 '+json.dumps(SUP,ensure_ascii=False))
        # 합쳐 보기: KAL(합) = KAL + AAR(따로) — 2026-11(166, 자동 월 합계)과 2026-10(165, 내장)
        for ym in ['165','166']:
            a=R['0']['t'].get('KAL|'+ym,[0,0]);o=R['0']['t'].get('AAR|'+ym,[0,0]);m=R['1']['t'].get('KAL|'+ym,[0,0])
            if [a[0]+o[0],a[1]+o[1]]!=m or 'AAR|'+ym in R['1']['t']:bad.append('mk merge '+ym+' '+json.dumps([a,o,m]))
            if a[1]<=0:bad.append('no pax '+ym)
        if R['s1']['c'].get('KE',0)!=R['s0']['c'].get('KE',0)+R['s0']['c'].get('OZ',0):bad.append('sup sum')
        print('bad',bad);print('errs',E);await b.close()
        raise SystemExit(1 if bad or E else 0)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
