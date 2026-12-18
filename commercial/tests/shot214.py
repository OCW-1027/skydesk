# W540-14 · 15 · 16 영업정보시스템 계산(파일로 열기): 화면별 합계 일치 · 편명 × 판매 조건 교차 · 판매채널 전년 비교 · 긴 기간 비교
import asyncio,os,json
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));F='file://'+os.path.join(HERE,'..','dist','index.html')
async def main():
    bad=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();A=await b.new_page();E=[];A.on('pageerror',lambda e:E.append(str(e)))
        await A.add_init_script("window.__SD_NOLOGIN__=true");await A.goto(F);await A.wait_for_function("typeof DB!=='undefined'&&!!DB&&!!window.__sis",timeout=180000)
        r=await A.evaluate("""()=>{const X=window.__sis,S=X.SIS;S.d=X.sisBuild();const D=S.d,F0=X.sisF0(),F=Object.assign({},F0);
          const sum=(o)=>Object.values(o).reduce((a,x)=>({pax:a.pax+x.pax,fare:a.fare+x.fare,yq:a.yq+x.yq}),{pax:0,fare:0,yq:0});
          const A1=sum(X.sisAgg(F,()=>'T',F.from,F.to)),A2=sum(X.sisAgg(F,()=>'T',F.from,F.to,true)),R=X.sisRawRows(F,1e7),A3=R.reduce((a,x)=>({pax:a.pax+x[20],fare:a.fare+x[18],yq:a.yq+x[19]}),{pax:0,fare:0,yq:0});
          let badM=0;for(let m=0;m<D.CI.length-2&&m<200;m++){const Fm=Object.assign({},F,{from:m,to:m});const a=sum(X.sisAgg(Fm,()=>'T',m,m)),c=sum(X.sisAgg(Fm,()=>'T',m,m,true));if(a.pax!==c.pax||a.fare!==c.fare||a.yq!==c.yq)badM++;}
          const Fd=Object.assign({},F,{sale:'직판'}),P=X.sisPivot(Fd,{r:'fl',c:'y',k:'pax'}),Pc=sum(X.sisAgg(Fd,()=>'T',F.from,F.to,true)),Pl=X.sisPivot(Fd,{r:'fl',c:'y',k:'lf'});
          const Fy=Object.assign({},F,{cmp:'yoy'}),B=X.sisCmp(Fy,(t,i)=>t==='c'?X.SIS_CH[D.C.c[i]][1]+' · '+X.SIS_CH[D.C.c[i]][3]:null,true),nB=Object.keys(B).length;
          const Fa=Object.assign({},F,{cmp:'yoy',from:0,to:F.to}),BA=X.sisCmp(Fa,()=>'T'),nA=Object.keys(BA).length;
          return {A1,A2,A3,badM,pv:{rows:P.rows&&P.rows.length,T:P.T&&Math.round(P.T.pax),err:P.err||''},Pc:Math.round(Pc.pax),lfErr:!!Pl.err,nB,nA,ok:D.S.length};}""")
        chk(r['A1']==r['A2']==r['A3'],'W540-14 요약 · 판매채널 · 원자료 탑승객 · 운임 · 유류할증료 합계가 원 단위까지 같음',r)
        chk(r['badM']==0,'W540-14 달마다 편별(요약) = 판매채널 합계',r['badM'])
        chk(r['pv']['rows']>100 and r['pv']['T']==r['Pc'] and r['lfErr'],'W540-15 편명 × 직판: 0이 아니고 판매채널 직판 합계와 같음 · 탑승률은 안내',r)
        chk(r['nB']>5 and r['nA']==1,'W540-16 판매채널 전년 대비 값 있음 · 2015-01부터 전체 기간도 전년 비교 있음',r)
        chk(not E,'페이지 오류 없음',E)
        await b.close()
    print('\n== shot214: '+('모두 통과' if not bad else 'FAIL '+str(len(bad))),bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
