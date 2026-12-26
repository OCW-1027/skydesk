# (옛 shot213 → 218) W540-35 · 38 · 39 홍보 · 마케팅 화면 계산(파일로 열기): 통화별 최저 운임 · 최근 기간 · NPS 정확한 전달
import asyncio,os,json
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));F='file://'+os.path.join(HERE,'..','dist','index.html')
async def main():
    bad=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();A=await b.new_page();E=[];A.on('pageerror',lambda e:E.append(str(e)))
        await A.add_init_script("window.__SD_NOLOGIN__=1");await A.goto(F);await A.wait_for_function("typeof DB!=='undefined'&&!!DB&&!!window.__prm",timeout=180000)
        r=await A.evaluate("""()=>{const {PRM,prmNpsL,prmPrevYm,prmVocHtml,prmCampHtml,prmTd,prmAdd}=window.__prm;const td=prmTd(),ym=td.slice(0,7),pm=prmPrevYm(ym),pp=prmPrevYm(pm),z=()=>Array(11).fill(0);
          const c=(a,b)=>{const x=z();x[10]=a;x[0]=b;return x;};
          PRM.nps=[{ym:pp,c:c(0,10),id:'a'},{ym:ym,c:c(10,0),id:'b'},{ym:ym,c:c(0,10),id:'c'}];const N=prmNpsL(),last=N[N.length-1],prev=N.find(x=>x.ym===prmPrevYm(last.ym));
          PRM.nps=[{ym:pm,c:c(0,10),id:'d'},{ym:ym,c:c(10,0),id:'e'}];const N2=prmNpsL(),l2=N2[N2.length-1],p2=N2.find(x=>x.ym===prmPrevYm(l2.ym));
          PRM.camp=[];PRM.cont=[];PRM.bud=[];PRM.exp=[];PRM.ptn=[];PRM.pp=[];PRM.clip=[];PRM.cut=[];PRM.cnt={};PRM.esum={};PRM.lv=3;PRM.yr=+td.slice(0,4);
          PRM.voc=[0,1,29,30,-1].map((n,i)=>({id:'v'+i,d:prmAdd(td,-n),ty:'comp',cat:'bag',ch:'call',st:'open',body:'x'}));PRM.nps=[];
          const vh=prmVocHtml(),m=/최근 30일 (\\d+)건/.exec(vh);
          PRM.camp=[{id:'k',nm:'캠',ck:'sale',st:'run',sd0:td,sd1:td,fares:[{cls:'a',amt:30000,cur:'KRW',ow:1},{cls:'b',amt:10000,cur:'JPY',ow:1},{cls:'c',amt:9000,cur:'JPY',ow:0}],rts:[],ch:[]}];PRM.tab='camp';
          const ch=prmCampHtml();
          return {merge:last&&last.v,src:last&&last.src,prev:prev?prev.v:null,v2:l2.v,p2:p2&&p2.v,voc:m&&+m[1],low:/30,000원/.test(ch)&&/10,000엔/.test(ch)&&/9,000엔 \\(왕복\\)/.test(ch)};}""")
        chk(r['merge']==0 and '합산' in r['src'] and r['prev'] is None and r['v2']==100 and r['p2']==-100,'W540-39 NPS: 같은 달 두 조사 합산(+100 · −100 → 0) · 전달 없으면 비교 없음 · 정확한 전달과 비교',r)
        chk(r['voc']==3,'W540-38 고객의 소리 최근 30일 = 오늘 + 직전 29일(30일 전 · 내일 제외)',r)
        chk(r['low'],'W540-35 캠페인 최저 운임: 원 · 엔 · 왕복을 따로 표시',r)
        q=await A.evaluate("""()=>{const {payReBox,payNAdj}=window.__pay2,{myGsMark}=window.__my;
          const re={nen:{re:1,diff:128800,prev:{ref:264100,sh:0},sdif:-135300,adj:0}},h=payReBox(re);
          const L=myGsMark([{kind:'nen',ym:'2026-12',seq:1,openT:1,res:{nen:{}}},{kind:'nen',ym:'2026-12',seq:2,openT:5,res:{nen:{re:1}}},{kind:'reg',ym:'2026-11',seq:1,openT:3,res:{}}]);
          return {h:/128,800/.test(h)&&/264,100/.test(h)&&/추가 徴収 135,300/.test(h),old:L[0].gsOld||'',now:!!L[1].gsNow,reg:!L[2].gsOld&&!L[2].gsNow,adjOld:payNAdj({re:1,adj:-135300}),adjNew:payNAdj({re:1,adj:0,sdif:-135300}),adjPlain:payNAdj({adj:5000})};}""")
        chk(q['h'],'W540-10 再年末調整 명세: ① 연간 128,800 還付 · ② 앞선 還付 264,100 · ③ 이번 추가 徴収 135,300을 따로',q)
        chk('再年末調整' in q['old'] and q['now'] and q['reg'],'W540-11 같은 해 앞선 年末調整은 「정정 전」 · 마지막 공개가 최종',q)
        chk(q['adjOld']==0 and q['adjNew']==0 and q['adjPlain']==5000,'W540-09 옛 再年末調整 자료의 차액을 所得金額調整控除로 출력하지 않음',q)
        g9=await A.evaluate("""()=>{const {ncGsBody}=window.__pay2,mk=nen=>({uid:'u1',nm:'가상',res:{nen:Object.assign({gross:5000000,wh:100000,k1:3560000,d:{basic:480000}},nen)},inp:{decl:{}}}),cell=h=>{const d=document.createElement('div');d.innerHTML=h;const th=[...d.querySelectorAll('th,td')].find(e=>e.textContent.trim()==='所得金額調整控除額');if(!th)return null;const tr=th.closest('tr'),i=[...tr.children].indexOf(th),nx=tr.nextElementSibling;return nx&&nx.children[i]?nx.children[i].textContent.trim():null;};
          let o={},n={},p={};try{o=cell(ncGsBody(mk({re:1,adj:-135300}),2026,0,{},{}))}catch(e){o='ERR '+e.message}try{n=cell(ncGsBody(mk({adj:0}),2026,0,{},{}))}catch(e){n='ERR '+e.message}try{p=cell(ncGsBody(mk({adj:15000}),2026,0,{},{}))}catch(e){p='ERR '+e.message}return {o,n,p};}""")
        chk(g9['o']=='0' and g9['n']=='' and g9['p']=='15,000','W540-09 옛 再年末調整 자료: 源泉徴収票 所得金額調整控除額 칸에 0(빈칸 아님) · 보통은 빈칸 · 금액은 그대로',g9)
        P2=await b.new_page(viewport={'width':390,'height':844});await P2.add_init_script("window.__SD_NOLOGIN__=true");await P2.goto(F);await P2.wait_for_function("typeof DB!=='undefined'&&!!DB&&!!window.__prm",timeout=180000)
        w=await P2.evaluate("""()=>{const {PRM,prmPxHtml,prmTd}=window.__prm,td=prmTd(),L='x'.repeat(60);PRM.camp=[];PRM.exp=[];PRM.pxr=7;PRM.lv=3;PRM.pxc={key:'',org:[]};
          PRM.px={rows:[{d:td,p:'/'+L,src:'very-long-source-'+L,med:'medium-'+L,camp:'code_'+L,pv:5,ses:3,cv:1,amt:1000}],demo:0,on:1};const box=document.createElement('div');box.className='prmw';box.style.width='374px';box.innerHTML=prmPxHtml();document.body.appendChild(box);
          const mx=Math.max(...[...box.querySelectorAll('table')].map(t=>t.getBoundingClientRect().width));return {mx,doc:document.documentElement.scrollWidth};}""")
        chk(w['mx']<=380,'W540-48 휴대폰 방문 분석: 긴 캠페인 코드 · 유입 경로도 표가 화면 폭 안',w)
        g=await A.evaluate("""()=>{const {PRM,prmWebHtml,prmTd,prmAdd}=window.__prm,td=prmTd();PRM.pxr=7;PRM.exp=[{id:'e1',bud:'b',camp:'c1',d:prmAdd(td,-17),amt:70000}];PRM.px={rows:[{d:td,p:'/',src:'naver',med:'cpc',camp:'fall',pv:5,ses:3,cv:1,amt:70000}],demo:0,on:1};const h0=prmWebHtml({id:'c1',code:'fall'});PRM.exp.push({id:'e2',bud:'b',camp:'c1',d:prmAdd(td,-2),amt:35000});const h1=prmWebHtml({id:'c1',code:'fall'});return {h0,h1};}""")
        chk('집행 없음' in g['h0'] and '광고비 대비' in g['h0'] and '배' not in g['h0'].split('광고비 대비')[1][:12] and '2.0배' in g['h1'],'W541-08 캠페인 상세 광고비 대비: 기간 밖 집행은 빼고(없으면 계산 안 함) · 기간 안 3.5만 → 2.0배',g)
        sc=await A.evaluate("""()=>{const {PRM,prmNewsHtml}=window.__prm,o={news:PRM.news,nms:PRM.nms,nmc:PRM.nmc,nym:PRM.nym,nd:PRM.nd,ns:PRM.ns,clip:PRM.clip,ny:PRM.ny};const mk=(id,d,ttl)=>({id,nid:'n'+id,d,ttl,link:'https://example.com/'+id,src:'Ex',nk:'ind',al:[],lang:'ko'});
          Object.assign(PRM,{news:{u:'2026-12-18T00:00Z',items:[]},nms:[{ym:'2026-11',n:1}],nmc:{'2026-11':{items:[]}},ny:'2026',nym:'2026-11',nd:'2026-11-30',ns:1,clip:[mk('c1','2026-12-18','DEC18'),mk('c2','2026-11-30','NOV30'),mk('c3','2026-11-29','NOV29')]});const h1=prmNewsHtml();PRM.nd='';const h2=prmNewsHtml();Object.assign(PRM,o);
          return {d:[h1.includes('NOV30'),h1.includes('NOV29'),h1.includes('DEC18')],m:[h2.includes('NOV30'),h2.includes('NOV29'),h2.includes('DEC18')]};}""")
        chk(sc['d']==[True,False,False] and sc['m']==[True,True,False],'W541-10 스크랩 보기도 선택한 일자(11/30) · 달(11월) 기사만',sc)
        gp=await A.evaluate("""()=>{const {ncGroup}=window.__pay2,mk=(nm,g)=>({uid:nm,nm,res:{nen:{gross:g}}}),ad=a=>({addr:a});
          const S=[mk('가',100000),mk('나',100000),mk('다',100000),mk('라',100000),mk('마',100000),mk('바',100000),mk('사',100000),mk('아',100000)],P=['東京都府中市宮西町','府中市寿町','広島県府中市府川町','群馬県佐波郡玉村町','群馬県玉村町','群馬県架空郡玉村町','東京都三宅島三宅村','東京都八丈島八丈町'].map(ad);
          const {G,GN,GK}=ncGroup(S,P);return GK.map(k=>[GN[k].nm,G[k].length,G[k].reduce((a,s)=>a+s.res.nen.gross,0)]);}""")
        names=[r[0] for r in gp];tm=[r for r in gp if r[0]=='群馬県佐波郡玉村町']
        chk(len(tm)==1 and tm[0][1]==2 and tm[0][2]==200000 and ['東京都府中市',1,100000] in gp and ['広島県府中市',1,100000] in gp and ['東京都三宅村',1,100000] in gp and ['東京都八丈町',1,100000] in gp
            and sum(1 for n in names if n.startswith('(확인 필요') and '府中市' in n)==1 and sum(1 for n in names if n.startswith('(시구정촌을 찾지 못함') and '架空郡' in n)==1 and names[-1].startswith('('),
            'W543-02 ~ 04 給与支払報告書 총괄표: 玉村町 2명 합산 · 府中市(도 없음)와 架空郡은 직원별 확인 줄 · 三宅島 · 八丈島 인식',gp)
        g3=await A.evaluate("""()=>{const {ncGroup}=window.__pay2,S=[{uid:'u1',nm:'田中',res:{nen:{gross:100000}}},{uid:'u2',nm:'田中',res:{nen:{gross:100000}}},{uid:'u3',nm:'佐藤',res:{nen:{gross:100000}}},{uid:'u4',nm:'佐藤',res:{nen:{gross:100000}}}],P=[{addr:''},{addr:''},{addr:'府中市1'},{addr:'府中市1'}];
          const {G,GN,GK}=ncGroup(S,P);return GK.map(k=>[GN[k].nm,G[k].length]);}""")
        chk(len(g3)==4 and all(n==1 for _,n in g3) and any('受給者番号 1' in t for t,_ in g3) and any('受給者番号 2' in t for t,_ in g3),'W544-03 동명이인 · 같은 주소의 확인 필요 줄은 직원마다 1줄(受給者番号로 구별)',g3)
        chk(not E,'페이지 오류 없음',E)
        await b.close()
    print('\n== shot218: '+('모두 통과' if not bad else 'FAIL '+str(len(bad))),bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
