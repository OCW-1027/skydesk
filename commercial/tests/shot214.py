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
        q=await A.evaluate("""()=>{const X=window.__sis,D=X.SIS.d,F=Object.assign(X.sisF0(),{from:D.CI.length?X.sisF0().to:0});F.from=F.to;
          const AA=X.sisAgAgg(F,F.from,F.to),ag=Object.keys(AA).sort((a,b)=>AA[b].pax-AA[a].pax)[0],Fa=Object.assign({},F,{ag:String(ag)}),R=X.sisRawRows(Fa,1e7),rp=R.reduce((a,x)=>a+x[20],0),rv=R.reduce((a,x)=>a+x[18]+x[19],0);
          const R0=X.sisRawRows(F,1e7),byF={};R0.forEach(x=>{const k=x[0]+' '+x[3];byF[k]=(byF[k]||0)+x[20];});const fl=X.sisAgg(F,(t,i)=>t==='f'?D.S[D.F.s[i]].k+' '+D.F.fn[i]:null,F.from,F.to);let bad=0;for(const k in fl)if(fl[k].pax!==(byF[k]||0))bad++;
          const rk=D.S[D.F.s[D.FI[F.from]]].rk,Fr=Object.assign({},Fa,{rts:[rk]}),kf=(t,i)=>t==='f'?D.S[D.F.s[i]].k+' '+D.F.fn[i]:null;kf.byF=1;const FA=X.sisAgg(Fr,kf,F.from,F.to),fp=Object.values(FA).reduce((a,x)=>a+x.pax,0),rr=X.sisRawRows(Fr,1e7).reduce((a,x)=>a+x[20],0);
          const F19=Object.assign({},X.sisF0(),{cmp:'19'}),C19=X.sisAgCmp(F19),tot19=Object.values(C19).reduce((a,x)=>a+x.pax,0);let man=0;for(let m=F19.from;m<=F19.to;m++){const p=X.sisAgAgg(F19,48+m%12,48+m%12);man+=Object.values(p).reduce((a,x)=>a+x.pax,0);}
          const yo=X.sisAgCmp(Object.assign({},X.sisF0(),{cmp:'yoy'})),y0=X.sisAgAgg(X.sisF0(),X.sisF0().from-12,X.sisF0().to-12),ys=o=>Object.values(o).reduce((a,x)=>a+x.pax,0);
          return {ag,agP:AA[ag].pax,rp,agR:AA[ag].fare+AA[ag].yq,rv,bad,nfl:Object.keys(fl).length,fp,rr,tot19,man,yo:ys(yo),y0:ys(y0)};}""")
        chk(q['agP']==q['rp'] and q['agR']==q['rv'] and q['bad']==0 and q['nfl']>50,'W541-04 여행사 합계 = 원자료(탑승객 · 매출) · 편별 탑승객 = 원자료 편 합계(한 달 모든 편)',q)
        chk(q['fp']>0 and q['fp']==q['rr'],'W541-05 여행사 + 노선 하나에서 편별 탑승객이 0이 아니고 원자료와 같음',q)
        p8=await A.evaluate("""()=>{const X=window.__sis,D=X.SIS.d,F0=X.sisF0(),m=F0.to,rk=D.S.find(x=>x.k==='ICN-NRT'||x.rk==='ICN-NRT')?.rk||D.S[D.F.s[D.FI[m]]].rk;const out={};
          for(const sale of ['','직판']){const F=Object.assign({},F0,{from:m,to:m,rts:[rk],sale,cmp:'plan'}),kf=(t,i)=>t==='f'?D.S[D.F.s[i]].k+' '+D.F.fn[i]:null;kf.byF=1;const uc=!!sale,fl=X.sisCmp(F,kf,uc),T=X.sisCmp(F,()=>'T',uc).T||{pax:0,fare:0};
            out[sale||'all']={flt:Math.round(Object.values(fl).reduce((a,x)=>a+x.pax,0)),tot:Math.round(T.pax),n:Object.keys(fl).length,frev:Math.round(Object.values(fl).reduce((a,x)=>a+x.fare,0)),trev:Math.round(T.fare)};}return out;}""")
        ok8=all(v['tot']>0 and abs(v['flt']-v['tot'])<=v['n'] and abs(v['frev']-v['trev'])<=max(10,v['trev']*1e-6) for v in p8.values())
        chk(ok8,'W542-08 계획 대비 편별: 판매 조건(직판)이 있어도 편별 계획 합계 = 요약 계획(여객 · 매출)',p8)
        chk(q['tot19']==q['man'] and q['tot19']>0 and q['yo']==q['y0'],'W541-06 여행사 2019년 대비는 각 달의 2019년 같은 달 · 전년은 12개월 앞',q)
        n=await A.evaluate("""async()=>{const {SRPT,sarNk}=window.__sar;if(!window.__sis.SIS.f)window.__sis.SIS.f=window.__sis.sisF0();SRPT.typ='mon';SRPT.m=window.__sis.SIS.d.CI.length?140:140;const k1=sarNk(),ta=document.createElement('textarea');ta.id='sarNote';ta.dataset.nk=k1;document.body.appendChild(ta);ta.value='11월 코멘트';ta.dispatchEvent(new Event('input',{bubbles:true}));SRPT.m=139;const k2=sarNk();await new Promise(r=>setTimeout(r,800));ta.remove();return {k1,k2,v1:(DB.sisNote||{})[k1]||'',v2:(DB.sisNote||{})[k2]||''};}""")
        chk(n['k1']!=n['k2'] and n['v1']=='11월 코멘트' and n['v2']=='','W541-07 코멘트는 입력한 보고서(달)에 저장 — 0.6초 안에 다른 달로 옮겨도',n)
        z=await A.evaluate("""()=>{const {SRPT,sarBody}=window.__sar,S=window.__sis.SIS,f0=S.f;const out={};for(const [reg,haul] of [['일본','장거리'],['유럽','단거리'],['','']]){S.f=Object.assign(window.__sis.sisF0(),{reg,haul});for(const t of ['mon','rt','ch','yr']){SRPT.typ=t;SRPT.m=S.d.CI.length?140:140;const h=sarBody();out[reg+haul+t]={nan:/NaN/.test(h),empty:/실적이 없습니다/.test(h)};}}S.f=f0;return out;}""")
        chk(all(not v['nan'] for v in z.values()) and z['일본장거리mon']['empty'] and z['유럽단거리yr']['empty'] and not z['mon']['empty'],'W541-09 실적 없는 범위(일본 장거리 · 유럽 단거리)는 「실적이 없습니다」, 어느 보고서에도 NaN 없음',z)
        chk(not E,'페이지 오류 없음',E)
        await b.close()
    print('\n== shot214: '+('모두 통과' if not bad else 'FAIL '+str(len(bad))),bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
