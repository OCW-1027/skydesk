# 운송(3.27.0): 편별 운항 실적 · 지점 보고 집계 · 지점 성과 등급 · 정기 업무 기한 · 자격 만료 연동
import asyncio,json
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
JS=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),R={};DB.ui.sample=0;
const P=F.trPeriod('W',__tw.day(-7)),st='NRT',D=(F.trEv(P.a,P.b,st)[st]||[]).filter(e=>e.k==='D'&&!e.l.cnl).sort((a,b)=>a.l.dep-b.l.dep);
R.nD=D.length;const dly=[0,4,14,15,20,6,30,8,-3,60],dc={3:[['32',15]],4:[['93',20]],5:[['18',6]],6:[['71',20],['32',10]],7:[['15',5]]};
dly.forEach((d,i)=>{const l=D[i].l;F.opxPut(l.id,{atd:l.dep+d});if(dc[i])F.stPut('sop',l.id,{dc:dc[i]});});
for(let i=0;i<4;i++){const l=D[i].l;DB.sales[l.id]={[l.date]:{b:100,fl:90,gsh:0,u:Date.now()}};}
F.opxPut(D[0].l.id,{sc:45});F.opxPut(D[1].l.id,{sc:54});F.opxPut(D[10].l.id,{st:'CNL'});
const dd=F.dstr(P.a+1);F.stPut('irr','T1',{st,d:dd,ty:'수하물 사고',ct:'가방 1개 미도착',stt:'진행 중'});F.stPut('irr','T2',{st,d:dd,ty:'수하물 사고',ct:'가방 파손',stt:'완료'});F.stPut('irr','T3',{st,d:F.dstr(P.b+1),ty:'수하물 사고',ct:'기간 밖',stt:'완료'});
F.stPut('dsr',st+'|'+dd,{v:{tk:[1,10000],bg:[2,20000]},cur:'JPY'});F.stPut('dsr',st+'|'+F.dstr(P.pa+1),{v:{bg:[1,10000]},cur:'JPY'});
const S=F.trAgg(st,P.a,P.b),seats=S.rows.slice(0,4).reduce((s,x)=>s+x.seats,0);
R.agg={known:S.known,on15:S.on15,lateG:S.lateG,need:S.need,otp15:S.otp15,otpG:S.otpG,pax:S.pax,lf:Math.round(S.lf*1000),lfExp:Math.round(360/seats*100000),nsr:S.nsr,self:S.self,bag:S.bag,mbr:Math.round(S.mbr*100),dsr:S.dsr.tot,anc:S.dsr.anc,smp:S.smp,cnlMore:S.cnl>=1};
R.cause=Object.values(S.cause).map(c=>[c.g,c.n,c.min,c.resp]).sort();
const C=F.skpCfg();R.grade=[F.skpGrade('otp',70,C),F.skpGrade('otp',99,C),F.skpGrade('otp',98.99,C),F.skpGrade('mbr',5.56,C),F.skpGrade('mbr',0.5,C),F.skpGrade('self',55,C),F.skpGrade('anc',-5,C),F.skpGrade('anc',null,C)];
const sc=F.skpScore({otp:70,mbr:5.56,self:55,anc:null},C);R.score=[sc.sc,sc.all];
// 자동 누적(날짜별) + 직접 입력 덮기
const lz=D[12].l;R.opd=[F.opdMerge({[lz.date]:{[lz.fn+'|'+lz.from]:[7,9]}}),F.opdMerge({[lz.date]:{[lz.fn+'|'+lz.from]:[7,9]}}),F.opxOf(lz).atd-lz.dep0,F.opxOf(lz).ata-lz.arr0];F.opxPut(lz.id,{atd:lz.dep0+30,md:1});R.opd.push(F.opxOf(lz).atd-lz.dep0,F.opxOf(lz).md);F.opxPut(lz.id,{atd:null,md:null});R.opd.push(F.opxOf(lz).atd-lz.dep0);F.opdMerge({[lz.date]:{[lz.fn+'|'+lz.from]:[null,null]}});
// 팀 공유 병합: 날짜 기록을 편 단위로 합침(나중 기록에 없는 편을 잃지 않음)
DB.opd['2030-01-01']={v:{'TW1|ICN':[1,1]},u:100,by:'A'};const m1=F.mergeShare({opd:{'2030-01-01':{v:{'TW2|ICN':[2,2]},u:200,by:'B'}}}),r1=DB.opd['2030-01-01'];
const m2=F.mergeShare({opd:{'2030-01-01':{v:{'TW2|ICN':[2,2]},u:200,by:'B'}}}),m3=F.mergeShare({opd:{'2030-01-01':{v:{'TW1|ICN':[9,9],'TW3|ICN':[3,3]},u:150,by:'C'}}}),r3=DB.opd['2030-01-01'];
DB.opd['2030-01-02']={v:{'TW1|ICN':[1,1]},u:100,by:'A'};const m4=F.mergeShare({opd:{'2030-01-02':{v:{'TW1|ICN':[5,5],'TW2|ICN':[2,2]},u:200,by:'B'}}}),r4=DB.opd['2030-01-02'];
R.union=[m1,Object.keys(r1.v).sort().join(),r1.u>200,m2,m3,Object.keys(r3.v).sort().join(),r3.v['TW1|ICN'][0],m4,r4.by,r4.u,r4.v['TW1|ICN'][0]];
R.resp=[...F.trRespSet({codes:'11-13, 31~32,41'})].sort().join(',');
const pr=(k,d)=>{const p=F.trPeriod(k,d);return [F.dstr(p.a),F.dstr(p.b),F.dstr(p.pa),F.dstr(p.nb),p.sub];};
R.per=[pr('W','2026-11-25'),pr('M','2027-02-10'),pr('Q','2026-11-05'),pr('H','2027-03-01'),F.trIsoWeek(F.dnum('2027-01-03')),F.trIsoWeek(F.dnum('2027-01-04'))];
const due=(t,a,b)=>F.rtkDue(t,F.dnum(a),F.dnum(b)).map(F.dstr);
R.due=[due({cyc:'W',dow:1},'2026-11-23','2026-12-06'),due({cyc:'M',dom:31},'2027-02-01','2027-02-28'),due({cyc:'M',dom:'L'},'2026-11-01','2026-11-30'),due({cyc:'Q',mon:1,dom:15},'2027-01-01','2027-12-31'),due({cyc:'H',mon:6,dom:15},'2027-01-01','2027-12-31'),due({cyc:'Y',mon:2,dom:1},'2026-01-01','2028-12-31'),due({cyc:'M',dom:5,from:'2026-12-01'},'2026-10-01','2027-01-31'),due({cyc:'1',dt:'2026-12-24'},'2026-12-01','2026-12-31'),due({cyc:'D'},'2026-12-01','2026-12-03')];
// 지점 보고: 본문 · 복사문 · CSV
const B=F.srpBuild(st,'W',__tw.day(-7)),txt=F.srpText(B),csv=F.srpCsv(B).split('\r\n');
R.rep={chk:B.chk,lf:B.lfLab,txtOtp:txt.includes('지상 원인 정시율: 70.0%'),txtNeed:B.chk.some(x=>x.includes('지연 코드 미입력 1편')),csvRows:csv.length-1,csvHead:csv[0].split(',').length,csv4:csv[4].split(',').slice(6,8)};
return R;})()
"""
JS2=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),R={},{SF,sfRos,sfEmps,sfRec,sfPut}=sfaDbg.x,ym=SF.ym,stn=SF.stn;
const e=sfEmps(stn,'').find(x=>x.dept==='램프 · 수하물'&&(x.sk||[]).includes('램프')),lim=ym+'-10',n0=F.dnum(ym+'-01');
sfPut('emp|'+e.id,Object.assign({},sfRec('emp|'+e.id),{sx:{'램프':lim}}));const a=sfRos(ym,stn).a[e.id],N=Object.keys(a).length;
let exp=0;for(const d in a)if(+d>10&&(a[d]==='R1'||a[d]==='R2'))exp++;
const st0=window.sfStats().c;R.before=[st0.skx||0,exp];
const r=sfaDbg.run({mode:'redo',fN:1,fE:1,fW:1,pO:1,pS:1,pri:'need',lvl:1},5),a2=sfRos(ym,stn).a[e.id];let after=0;for(const d in a2)if(+d>10&&(a2[d]==='R1'||a2[d]==='R2'))after++;
R.after=[window.sfStats().c.skx||0,after,r.after.B,r.hard];
// 출입증 만료: 모든 근무 막음
sfPut('emp|'+e.id,Object.assign({},sfRec('emp|'+e.id),{sx:{},ps:ym+'-20'}));let w=0;for(const d in a2)if(+d>20&&/^[A-Z]\d$/.test(a2[d]))w++;R.pass=[window.sfStats().c.skx||0,w];
const r2=sfaDbg.run({mode:'redo',fN:1,fE:1,fW:1,pO:1,pS:1,pri:'need',lvl:1},6),a3=sfRos(ym,stn).a[e.id];let w3=0;for(const d in a3)if(+d>20&&/^[A-Z]\d$/.test(a3[d]))w3++;R.pass2=[window.sfStats().c.skx||0,w3,r2.hard];
const Q=F.sfQualList(stn,400);R.qual=Q.map(x=>[x.what,x.n]).slice(0,4);R.qualHas=Q.some(x=>x.what==='공항 출입증'&&x.date===ym+'-20');
return R;})()
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        R=await pg.evaluate(JS);print(json.dumps(R,ensure_ascii=False))
        A=R['agg']
        if (A['known'],A['on15'],A['lateG'],A['need'])!=(10,6,3,1):bad.append('agg counts')
        if abs(A['otp15']-60)>1e-6 or abs(A['otpG']-70)>1e-6:bad.append('otp')
        if A['pax']!=360 or A['lf']!=A['lfExp'] or abs(A['nsr']-10)>1e-6 or abs(A['self']-55)>1e-6:bad.append('pax/self')
        if A['bag']!=2 or A['mbr']!=556 or A['dsr']!=30000 or A['anc']!=20000 or not A['cnlMore']:bad.append('bag/dsr/cnl')
        if any(A['smp'].values()):bad.append('sample flags must be off')
        if R['opd']!=[1,0,7,9,30,1,7]:bad.append('opd auto/manual')
        if R['union']!=[1,'TW1|ICN,TW2|ICN',True,0,1,'TW1|ICN,TW2|ICN,TW3|ICN',1,1,'B',200,5]:bad.append('opd union '+json.dumps(R['union']))
        if R['cause']!=[['?',1,60,0],['G',1,15,1],['R',1,20,0],['W',1,30,0]]:bad.append('cause')
        if R['grade']!=['D','S','A','D','S','B','C','']:bad.append('grade')
        if abs(R['score'][0]-65)>1e-6 or R['score'][1]!='C':bad.append('score')
        if R['resp']!='11,12,13,31,32,41':bad.append('resp set')
        if R['per']!=[['2026-11-23','2026-11-29','2026-11-16','2026-12-06','48주'],['2027-02-01','2027-02-28','2027-01-01','2027-03-31','02-01 ~ 02-28'],['2026-10-01','2026-12-31','2026-07-01','2027-03-31','10-01 ~ 12-31'],['2027-01-01','2027-06-30','2026-07-01','2027-12-31','01-01 ~ 06-30'],{'y':2026,'w':53},{'y':2027,'w':1}]:bad.append('period')
        if R['due']!=[['2026-11-23','2026-11-30'],['2027-02-28'],['2026-11-30'],['2027-01-15','2027-04-15','2027-07-15','2027-10-15'],['2027-06-15','2027-12-15'],['2026-02-01','2027-02-01','2028-02-01'],['2026-12-05','2027-01-05'],['2026-12-24'],['2026-12-01','2026-12-02','2026-12-03']]:bad.append('due')
        r=R['rep']
        if not r['txtOtp'] or not r['txtNeed'] or r['csvHead']!=17 or r['csv4'][0]!='15' or r['csv4'][1]!='32/15':bad.append('report')
        # 화면: 지점 보고 → 인쇄용 본문 · 메모 저장
        await pg.evaluate("go('srp')");await pg.wait_for_timeout(300);await pg.select_option('#srpStn','NRT');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#srpDoc');print('srp has 70.0',('70.0' in t),'need',('코드 미입력 1편' in t),'smp chip',('예시값 포함' in t))
        if '70.0' not in t or '예시값 포함' in t:bad.append('srp screen')
        await pg.fill('#srpReq','휠체어 사전 신청 확인');await pg.dispatch_event('#srpReq','change');await pg.wait_for_timeout(200)
        await pg.click('#srpK button[data-v="M"]');await pg.wait_for_timeout(300);await pg.click('#srpK button[data-v="W"]');await pg.wait_for_timeout(300)
        if await pg.input_value('#srpReq')!='휠체어 사전 신청 확인':bad.append('srp memo')
        await pg.click('#srpNx');await pg.wait_for_timeout(200);await pg.click('#srpPv');await pg.wait_for_timeout(200)
        # 지점 현황: 쌓아 둔 실제 시각 표시 + 직접 입력
        d0=await pg.evaluate("(()=>{const F=__tw.f(),P=F.trPeriod('W',__tw.day(-7)),D=(F.trEv(P.a,P.b,'NRT')['NRT']||[]).filter(e=>e.k==='D'&&!e.l.cnl).sort((a,b)=>a.l.dep-b.l.dep);return {day:F.dstr(D[4].d),id4:D[4].l.id,id8:D[8].l.id,start:F.dstr(P.a-1)};})()")
        await pg.click(f'#srpDoc tr[data-srday="{d0["day"]}"] >> nth=0');await pg.wait_for_timeout(600)
        if await pg.evaluate("document.getElementById('pStn').hidden") or await pg.input_value('#stSel')!='NRT' or await pg.input_value('#stDay')!=d0['day']:bad.append('srp → stn jump')
        opts=await pg.evaluate("[...document.getElementById('stDay').options].map(o=>o.value)")
        if d0['day'] in opts:
            await pg.select_option('#stDay',d0['day']);await pg.wait_for_timeout(300);await pg.click('#stView button[data-v="list"]');await pg.wait_for_timeout(300)
            row=await pg.evaluate(f"(()=>{{const b=document.querySelector('[data-stdc=\"{d0['id4']}\"]');return b?b.closest('tr').innerText:'';}})()");print('stn row',row.replace('\n',' ')[:140])
            if '+20분 지연' not in row:bad.append('stn hist time')
            await pg.click(f'[data-stdc="{d0["id4"]}"]');await pg.wait_for_timeout(200)
            cur=await pg.input_value('#stAtd');hh,mm=map(int,cur.split(':'));mm2=(mm+5)%60;hh2=(hh+(1 if mm+5>=60 else 0))%24
            await pg.fill('#stAtd',f'{hh2:02d}:{mm2:02d}');await pg.click('#stDcS');await pg.wait_for_timeout(300)
            x=await pg.evaluate(f"(()=>{{const F=__tw.f(),r=F.opxRec('{d0['id4']}'),P=F.trPeriod('W',__tw.day(-7)),S=F.trAgg('NRT',P.a,P.b);const x=S.rows.find(q=>q.l.id==='{d0['id4']}');return [r.md,x.dl];}})()");print('manual atd',x)
            if x!=[1,25]:bad.append('manual atd')
            await pg.click(f'[data-stpx="{d0["id4"]}"]');await pg.wait_for_timeout(200);await pg.fill('#stPsc','33');await pg.click('#stPxS');await pg.wait_for_timeout(300)
            if await pg.evaluate(f"__tw.f().opxRec('{d0['id4']}').sc")!=33:bad.append('self check-in input')
        else:bad.append('stn day not in window '+d0['day'])
        # 지점 성과: 화면 · 기준 저장
        await pg.evaluate("go('skp')");await pg.wait_for_timeout(500);n=await pg.locator('#skpDoc tr[data-skst]').count();print('skp rows',n)
        if n<1:bad.append('skp rows')
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="tra"]');await pg.wait_for_timeout(300)
        if not await pg.is_visible('#pCfgTra') or await pg.is_visible('#pData'):bad.append('cfg dept tab')
        o0=await pg.evaluate("(()=>{const F=__tw.f(),P=F.trPeriod('W',__tw.day(-7));return F.trAgg('NRT',P.a,P.b).otp15;})()")
        await pg.fill('#skpOt','5');await pg.fill('#skpTh','20');await pg.click('#skpSave');await pg.wait_for_timeout(400)
        o1=await pg.evaluate("(()=>{const F=__tw.f(),P=F.trPeriod('W',__tw.day(-7));return [F.otpMin(),F.trAgg('NRT',P.a,P.b).otp15];})()");print('otp D15',o0,'→ D5',o1)
        if o1[0]!=5 or not (o1[1]<o0):bad.append('ot cfg')
        await pg.evaluate("go('stn')");await pg.wait_for_timeout(400)
        if 'D5' not in await pg.evaluate("document.getElementById('pStn').innerText"):bad.append('stn D5 label')
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="tra"]');await pg.wait_for_timeout(300);await pg.fill('#skpOt','15');await pg.click('#skpSave');await pg.wait_for_timeout(300)
        g=await pg.evaluate("(()=>{const F=__tw.f(),P=F.trPeriod('W',__tw.day(-7)),S=F.trAgg('NRT',P.a,P.b);return [F.skpCfg().th,S.lateG];})()");print('th 20 →',g)
        if g!=[20,0]:bad.append('skp cfg')
        await pg.click('#skpReset');await pg.wait_for_timeout(200);await pg.click('#cfmOk');await pg.wait_for_timeout(300)
        if await pg.evaluate("__tw.f().skpCfg().th")!=5:bad.append('skp reset')
        # 정기 업무: 예시 묶음 → 할 일 → 완료 → 홈
        await pg.select_option('#cfgRtkStn','NRT');await pg.wait_for_timeout(200);await pg.click('#cfgRtk [data-rtsm]');await pg.wait_for_timeout(400)
        await pg.evaluate("go('rtk')");await pg.wait_for_timeout(300);await pg.select_option('#rtkStn','NRT');await pg.wait_for_timeout(300)
        if await pg.locator('#rtkV button[data-v="set"]').count():bad.append('rtk set view still on page')
        it=await pg.evaluate("(()=>{const I=__tw.f().rtkItems('NRT',30);return [I.length,I.filter(x=>x.dd<0).length,__tw.f().rtkAlerts('NRT').length];})()");print('rtk items/overdue/alerts',it)
        if it[0]<8 or it[1]<1:bad.append('rtk sample')
        od=it[1];await pg.click('#rtkBody [data-rtd] >> nth=0');await pg.wait_for_timeout(300)
        it2=await pg.evaluate("__tw.f().rtkItems('NRT',30).filter(x=>x.dd<0&&!x.done).length")
        if it2!=od-1:bad.append('rtk done')
        await pg.click('#rtkV button[data-v="cal"]');await pg.wait_for_timeout(300);c=await pg.locator('#rtkBody .rtkc[data-rtday]').count();await pg.click('#rtkBody .rtkc.today');await pg.wait_for_timeout(200)
        await pg.click('#rtkCfgBtn');await pg.wait_for_timeout(400);rows=await pg.locator('#cfgRtk tr[data-rt]').count();print('cal cells',c,'set rows',rows)
        if c<28 or rows!=12:bad.append('rtk views')
        await pg.select_option('#cfgRtk tr[data-rt] >> nth=0 >> select[data-f="cyc"]','Y');await pg.wait_for_timeout(300)
        await pg.uncheck('#cfgHmTra [data-hmon="rt"]');await pg.wait_for_timeout(300)
        if await pg.evaluate("__tw.f().hmItems(__tw.f().todoCalc(''),[]).filter(x=>x.c==='rt').length")!=0:bad.append('hm off')
        await pg.check('#cfgHmTra [data-hmon="rt"]');await pg.wait_for_timeout(300)
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(800);hn=await pg.evaluate("__tw.f().hmItems(__tw.f().todoCalc(''),[]).filter(x=>x.c==='rt').length")
        if hn<1:bad.append('home rt')
        # 근무표: 자격 만료
        await pg.evaluate("go('sft')");await pg.wait_for_timeout(300);await pg.click('#sfSample');await pg.wait_for_timeout(700)
        s0=await pg.evaluate("window.sfStats().c");print('sample stats',json.dumps(s0,ensure_ascii=False))
        if s0.get('skx'):bad.append('sample has skx')
        R2=await pg.evaluate(JS2);print(json.dumps(R2,ensure_ascii=False))
        if R2['before'][0]!=R2['before'][1] or R2['before'][0]<1:bad.append('skx eval')
        if R2['after'][:2]!=[0,0] or R2['after'][3]!=0:bad.append('skx auto')
        if R2['pass'][0]!=R2['pass'][1] or R2['pass'][0]<1 or R2['pass2'][:2]!=[0,0]:bad.append('pass expiry')
        if not R2['qualHas']:bad.append('qual list')
        await pg.click('#sfTab button[data-v="emp"]');await pg.wait_for_timeout(300);await pg.click('#sf-emp .sfsxb >> nth=0');await pg.wait_for_timeout(200)
        if await pg.locator('#sf-emp .sfsxr input[type=date]').count()<2:bad.append('emp expiry editor')
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(800);hq=await pg.evaluate("__tw.f().hmItems(__tw.f().todoCalc(''),[]).filter(x=>x.c==='ql').map(x=>x.t)");print('home ql',hq[:2])
        if len(hq)<1:bad.append('home ql')
        await pg.evaluate("go('rtk')");await pg.wait_for_timeout(300);await pg.select_option('#rtkStn',await pg.evaluate("sfaDbg.x.SF.stn"));await pg.wait_for_timeout(300);await pg.click('#rtkV button[data-v="todo"]');await pg.wait_for_timeout(300)
        if not await pg.is_visible('#rtkBody .rtkq'):bad.append('rtk qual box')
        # 휴대폰 폭: 넘침 없음
        await pg.close();pm=await b.new_page(viewport={'width':360,'height':780},has_touch=True,is_mobile=True);pm.on('pageerror',lambda e:E.append(str(e)))
        await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto(URL);await pm.wait_for_timeout(1500)
        for t in ('srp','skp','rtk'):
            await pm.evaluate(f"go('{t}')");await pm.wait_for_timeout(500);sw=await pm.evaluate('document.documentElement.scrollWidth')
            if sw>362:bad.append(f'mobile overflow {t} {sw}')
        await pm.evaluate("go('rtk')");await pm.wait_for_timeout(300);await pm.evaluate("__tw.f().rtkSample(document.getElementById('rtkStn').value)");await pm.evaluate("go('todo')");await pm.evaluate("go('rtk')");await pm.wait_for_timeout(300)
        for v in ('todo','cal'):
            await pm.click(f'#rtkV button[data-v="{v}"]');await pm.wait_for_timeout(300);sw=await pm.evaluate('document.documentElement.scrollWidth')
            if sw>362:bad.append(f'mobile overflow rtk {v} {sw}')
        for d in ('com','sal','pln','ops','tra'):
            await pm.evaluate("go('cfg')");await pm.evaluate(f"__tw.f().cfgDeptShow('{d}')");await pm.wait_for_timeout(300);sw=await pm.evaluate('document.documentElement.scrollWidth')
            if sw>362:bad.append(f'mobile overflow cfg {d} {sw}')
        print('BAD',bad,'errors',E[:3]);await b.close()
        if bad or E:raise SystemExit(1)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
