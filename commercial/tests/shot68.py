# 4차 검수(GPT) 회귀: S4-01 직접 입력 우선 · S4-02 날짜 확인 제외 · S4-03 부대수입 0 · S4-04 정기 업무 다음 기한 · S4-05 비교 기간 예시 표시
import asyncio,json
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
JS=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),LV=__tw.LV,R={};DB.ui.sample=0;DB.live=DB.live||{};DB.live.cfg=Object.assign(DB.live.cfg||{},{src:'drive'});
const P=F.trPeriod('W',__tw.day(-7)),st='NRT',D=(F.trEv(P.a,P.b,st)[st]||[]).filter(e=>e.k==='D'&&!e.l.cnl).sort((a,b)=>a.l.dep-b.l.dep);
const row=id=>{const S=F.trAgg(st,P.a,P.b),x=S.rows.find(q=>q.l.id===id);return [S.known,x?x.dl:null];};
const l=D[0].l,id=l.id;
// S4-01: 직접 입력 5분 vs 실시간 −540분
F.opxPut(id,{atd:l.dep0+5,md:1});LV.recs[id]={id,atd:l.dep0-540,st:'DEP',stD:'DEP',acD:0};
R.s1=[row(id)[1],F.stTimes(l,'D').df];delete LV.recs[id];R.s1.push(row(id)[1]);
LV.recs[id]={id,atd:l.dep0-540,st:'DEP',stD:'DEP',acD:0};F.opxPut(id,{atd:null,md:null});R.s1.push(row(id)[1]);   // 수동값 삭제하면 실시간으로
// S4-02: 날짜 확인 시각 → 정시율 분모 제외, 쌓은 값이 있으면 그 값, 직접 입력이 있으면 그 값
LV.recs[id]={id,atd:l.dep0-540,st:'DEP',stD:'DEP',acD:0,tqD:1};
const T=F.stTimes(l,'D');R.s2=[row(id),T.q];
F.opdMerge({[l.date]:{[l.fn+'|'+l.from]:[7,null]}});R.s2.push(row(id));
F.opxPut(id,{atd:l.dep0+12,md:1});R.s2.push(row(id));F.opxPut(id,{atd:null,md:null});F.opdMerge({[l.date]:{[l.fn+'|'+l.from]:[null,null]}});
LV.recs[id]={id,atd:l.dep0-3,st:'DEP',stD:'DEP',acD:0};{const S=F.trAgg(st,P.a,P.b);R.s2.push([S.known,S.on15]);}   // 정상 조기 출발은 그대로 정시
delete LV.recs[id];
// S4-03: 부대수입 0
const mk=(nd,anc,pax,s)=>({dsr:{nd,anc},pax,smp:{dsr:s||0},otpG:null,mbr:null,self:null});const m=F.skpMetrics(mk(1,0,100),mk(1,10000,100));
R.s3=[m.anc,F.skpGrade('anc',m.anc),m.ancSt,F.skpMetrics(mk(0,0,100),mk(1,10000,100)).ancSt,F.skpMetrics(mk(1,500,100),mk(0,0,100)).ancSt,F.skpMetrics(mk(1,500,100),mk(1,0,100)).ancSt,F.skpMetrics(mk(1,0,100),mk(1,0,100)).anc,F.skpMetrics(mk(1,0,0),mk(1,10000,100)).ancSt,F.skpMetrics(mk(1,500,100),mk(1,1000,100,1)).ancSmp];
// S4-04: 매주 오늘 요일 업무, 시작 31일 전 → 지난 1건 + 7일 안 + 그 뒤 1건
const t0=F.dnum(__tw.day(0)),dow=((new Date(t0*864e5).getUTCDay()+6)%7)+1;DB.rtk.TQ4={id:'TQ4',nm:'4차 시험',cat:'기타',cyc:'W',dow,stn:st,from:F.dstr(t0-31)};
R.s4=F.rtkItems(st,30).filter(x=>x.t.id==='TQ4').map(x=>x.dd);DB.rtk.TQ4={id:'TQ4',nm:'4차 시험 매일',cat:'기타',cyc:'D',stn:st,from:F.dstr(t0-31)};R.s4d=F.rtkItems(st,30).filter(x=>x.t.id==='TQ4').map(x=>x.dd);delete DB.rtk.TQ4;
// S4-05: 비교 기간(S0)의 예시값 표시
const B=F.srpBuild(st,'W',__tw.day(-7));B.S.smp={ops:0,pax:0,dsr:0,irr:0};B.S0.smp={ops:0,pax:0,dsr:1,irr:0};const tx=F.srpText(B);
R.s5=[tx.includes('비교 기준(지난주)에 예시값 포함: DSR'),tx.includes('※ 예시값 포함:'),F.trSmpL(B.S0).join()];
return R;})()
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        R=await pg.evaluate(JS);print(json.dumps(R,ensure_ascii=False))
        if R['s1']!=[5,5,5,-540]:bad.append('S4-01 manual priority')
        if R['s2']!=[[0,None],1,[1,7],[1,12],[1,1]]:bad.append('S4-02 tq exclude')
        if R['s3']!=[-100,'D','ok','na','na0','p0',0,'pax0',True]:bad.append('S4-03 anc zero')
        if R['s4']!=[-7,0,7,14] or R['s4d']!=[0]:bad.append('S4-04 next due')
        if R['s5']!=[True,False,'DSR']:bad.append('S4-05 S0 sample')
        # 화면: 지점 현황에서 날짜 확인 표시 · 지점 보고 · 성과 화면 오류 없음
        await pg.evaluate("go('srp')");await pg.wait_for_timeout(300);await pg.evaluate("go('skp')");await pg.wait_for_timeout(400);await pg.evaluate("go('stn')");await pg.wait_for_timeout(400)
        if E:bad.append('page errors '+'; '.join(E[:3]))
        print('BAD',bad) if bad else print('PASS shot68')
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
