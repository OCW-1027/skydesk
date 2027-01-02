# GPT 1차 검수 재현값 회귀 시험(3.26.3): 왕복 단체 · 고쇼 노쇼 · 휴게 커버 · 5인 미만 · 법정휴일 · S27 최소 횟수 · 슬롯 기간 대조 · 자정 넘김 · 공급 90% · 캐시
import asyncio,json
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
JS=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),R={},ok=(k,v)=>{R[k]=v;};
// ── S1-01 왕복 단체
const p=F.grpNew({ty:'G',nm:'왕복시험',fn:'TW201',fr:'ICN',to:'NRT',f:'2027-01-10',t:'2027-01-31',dow:'1234567',s:32,ok:0,rfn:'TW202',rfr:'NRT',rto:'ICN',r:'2027-01-14'});F.grpSave(p);const c=F.grpRt(p);
ok('rt_child',!!c&&c.pid===p.id&&p.rt===c.id&&c.f==='2027-01-14'&&c.t==='2027-02-04');
F.grpSetDate(c,'2027-01-20',{s:20},false);ok('rt_child_day_to_parent',(p.ov['2027-01-16']||{}).s===20);
F.grpSetDate(p,'2027-01-11',{s:24},false);ok('rt_parent_day_to_child',(c.ov['2027-01-15']||{}).s===24);
F.grpSetDate(p,p.f,{s:20},true);ok('rt_all_seats',c.s===20&&p.s===20&&(c.ov['2027-01-15']||{}).s==null);
F.grpSetDate(p,p.f,{ok:1},true);ok('rt_all_ok',c.ok===1);
F.grpDropDate(p,'2027-01-12');ok('rt_drop_day',(c.ov['2027-01-16']||{}).x===1);
c.s=18;F.grpRtUp(c);ok('rt_child_edit_up',p.s===18&&p.r===c.f);
F.grpDel(c);ok('rt_del_child_both',!!p.del&&!!c.del);
F.restoreTrash('grp',p.id);ok('rt_restore_both',!p.del&&!c.del);
const q=F.grpNew({ty:'G',nm:'왕복하루',fn:'TW201',fr:'ICN',to:'NRT',f:'2027-02-01',t:'2027-02-01',s:10,rfn:'TW202',rfr:'NRT',rto:'ICN',r:'2027-02-05'});F.grpSave(q);const qc=F.grpRt(q);
F.grpDropDate(qc,'2027-02-05');ok('rt_single_drop_both',!!q.del&&!!qc.del);
const orph=F.grpNew({ty:'G',nm:'짝 없음',fn:'TW202',fr:'NRT',to:'ICN',f:'2027-03-01',t:'2027-03-01',s:5,pid:'GNOPE',u:Date.now()+5000});
const lone=F.grpNew({ty:'G',nm:'오는 편 없어짐',fn:'TW201',fr:'ICN',to:'NRT',f:'2027-03-02',t:'2027-03-02',s:6,rfn:'TW202',rfr:'NRT',rto:'ICN',r:'2027-03-06',rt:'GGONE',u:Date.now()+5000});
F.mergeShare({grp:{[orph.id]:orph,[lone.id]:lone}});ok('rt_merge_orphan_del',!!DB.grp[orph.id].del);const ln=DB.grp[lone.id],lk=ln&&DB.grp[ln.rt];ok('rt_merge_recreate',!!lk&&lk.pid===lone.id&&!lk.del);
// ── S1-02 고쇼
ok('ns_100_95_5',Math.round((1-F.rmBd({nb:100,fl:95,gs:5})/100)*1000)/1000);ok('ns_no_negative',F.rmBd({nb:100,fl:105,gs:0}));
const d0=F.dnum(__tw.day(0));ok('ns_rate',F.rmNsOf({'X|Y':[{dd:d0-5,fl:95,gs:5,nb:100},{dd:d0-6,fl:110,gs:0,nb:100}]},30)['X|Y'].ns);
// ── S1-03 휴게 커버
F.plnInit();const KR=F.sfSetDefault('KR'),P={X9:{c:'X9',k:'W',s:'09:00',e:'18:00',b:60,bs:'12:00'},Y9:{c:'Y9',k:'W',s:'09:00',e:'18:00',b:60,bs:''}};
const x=F.sfPatCalc(P.X9,KR);ok('brk_w',x.w);const PT=F.sfaPT({X9:P.X9},KR);ok('brk_auto_12',[PT[0].st.includes(23),PT[0].st.includes(24),PT[0].st.includes(25),PT[0].st.includes(26)]);
const h=[];for(let i=0;i<24;i++)h.push(i===12?1:0);const H={};for(let w=1;w<=8;w++)H[w]=h.slice();F.planSave('sft','need|ZZZ',{h:H});
F.planSave('sft','ros|2027-01|ZZZ',{a:{Z1:{1:'X9',2:'Y9'}},lk:{}});const emp={id:'Z1',stn:'ZZZ',nm:'감독1',sk:['감독']};
const cv=F.sfCover([emp],'2027-01',KR,P,new Set(),'ZZZ');ok('brk_cover_need',cv.v.filter(v=>v.d===1).map(v=>v.k+':'+v.msg));ok('brk_cover_day2',cv.v.filter(v=>v.d===2).map(v=>v.k));ok('brk_bu',cv.v.some(v=>v.k==='bu'));
// ── S1-04 5인 미만
const P2={T10:{c:'T10',k:'W',s:'08:00',e:'19:00',b:60,bs:'12:00'},휴:{c:'휴',k:'O'}};const a={};for(let d=7;d<=12;d++)a[d]='T10';a[13]='휴';F.planSave('sft','ros|2026-12|ZZZ',{a:{Z2:a},lk:{}});
const e2={id:'Z2',stn:'ZZZ',nm:'직원2',wage:10000};const K0=F.sfSetDefault('KR'),K1=F.sfSetDefault('KR');K1.r.small={v:1};const K2=JSON.parse(JSON.stringify(K1));K2.r.wkCo={m:'W',v:52};
const ks=S=>F.sfEval(e2,'2026-12',S,P2,new Set()).v.map(v=>v.k).filter(k=>k==='wk52'||k==='wkCo'||k==='brk'||k==='rest');
ok('small_off',ks(K0));ok('small_on',ks(K1));ok('small_company',ks(K2));
// ── S1-05 법정휴일(일본, 일요일 지정)
const P3={D8:{c:'D8',k:'W',s:'09:00',e:'18:00',b:60,bs:'12:00'},휴:{c:'휴',k:'O'}};const b3={};for(let d=6;d<=11;d++)b3[d]='D8';b3[12]='휴';F.planSave('sft','ros|2026-12|ZZJ',{a:{Z3:b3},lk:{}});
const e3={id:'Z3',stn:'ZZJ',nm:'직원3',wage:1000};const J0=F.sfSetDefault('JP'),J1=F.sfSetDefault('JP');J1.r.lhd={v:7};
const t0=F.sfEval(e3,'2026-12',J0,P3,new Set()).tot,t1=F.sfEval(e3,'2026-12',J1,P3,new Set()).tot;ok('jp_none',[t0.hw,t0.ot,t0.pay]);ok('jp_sun',[t1.hw,t1.ot,t1.pay]);
const b4={};for(let d=6;d<=12;d++)b4[d]='D8';F.planSave('sft','ros|2026-12|ZZJ',{a:{Z3:b4},lk:{}});const v4=F.sfEval(e3,'2026-12',J0,P3,new Set());ok('jp_est',[v4.tot.hwEst||0,v4.v.some(v=>v.k==='lhdE')]);
// ── S1-06 S27 최소 횟수
ok('slot_std',[F.sltMinStd('S26'),F.sltMinStd('W26'),F.sltMinStd('S27'),F.sltMinStd('W27'),F.sltMinStd('S28')]);
if(!DB.seasons.find(s=>s.id==='S27'))DB.seasons.push({id:'S27',from:'2027-03-28',to:'2027-10-30'});
const sx={sn:'S27',fn:'TW9',ad:'D',ap:'ICN',dow:'1',ef:'2027-03-29',et:'2027-05-03',tm:600};const us=F.sltUse(sx,{},d0,F.sltMin('S27').v,.8);ok('slot_s27_6',[us[0].tot,us[0].ser,us[0].v,F.sltMin('S27').src]);
// ── R1-02 슬롯 기간 대조
const W=DB.seasons.find(s=>s.id==='W26');ok('w26',!!W);
DB.pats.push({id:'PZ1',sn:'W26',fn:'TW1',fr:'ICN',to:'NRT',dep:600,arr:740,dow:'1234567',ef:'2027-01-01',et:'2027-01-31',ty:'B738'});
F.planSave('slt','SZTEST',{id:'SZTEST',sn:'W26',ap:'ICN',ad:'D',fn:'TW1',tm:600,dow:'1234567',ef:'2026-12-01',et:'2026-12-31',st:'K'});
const rc=F.sltRecon('W26','ICN');const m1=rc.miss.filter(y=>y.fn==='TW1'),x1=rc.extra.filter(y=>y.x.fn==='TW1');ok('slot_recon',[m1.map(y=>y.ef+'~'+y.et+'/'+y.n),x1.map(y=>y.f+'~'+y.t+'/'+y.n),rc.diff.filter(y=>y.x.fn==='TW1').length]);
DB.pats.pop();
// ── R1-05 자정 넘김
const bd=F.dnum('2026-12-01'),sch=F.lvT('2350',bd);ok('live_0030',F.lvNear('0030',sch,bd)-sch);ok('live_full12',F.lvNear('202612020030',sch,bd)-sch);const s2=F.lvT('0010',bd);ok('live_early',F.lvNear('2355',s2,bd)-s2);
// ── R1-04 공급 90% 날짜 기준
const A=F.msupAcc();for(let i=0;i<100;i++)F.msupAdd(A,{d:'2026-11-01',f:1,c:0,s:180,p:150,A:1,t:{},al:'TW',key:'ICN-NRT',dom:0,io:'D'});for(let k=2;k<=10;k++)F.msupAdd(A,{d:'2026-11-'+String(k).padStart(2,'0'),f:1,c:0,s:180,p:null,A:0,t:{},al:'TW',key:'ICN-NRT',dom:0,io:'D'});ok('sup_days',F.msupOkA(A));
const B=F.msupAcc();for(let k=1;k<=10;k++)F.msupAdd(B,{d:'2026-11-'+String(k).padStart(2,'0'),f:1,c:0,s:180,p:150,A:1,t:{},al:'TW',key:'ICN-NRT',dom:0,io:'D'});ok('sup_full',F.msupOkA(B));
// ── R1-03 캐시
const P1=F.rmPool(),P1b=F.rmPool();const v0=F.dbVer();F.mergeShare({});const P2b=F.rmPool();ok('cache',[P1===P1b,F.dbVer()>v0,P1!==P2b]);
// ── 2차 S2-01 두 PC 반복 교환(자동 복구 수렴)
{const J=o=>JSON.parse(JSON.stringify(o)),save=DB.grp;
 const par={id:'GPX',ty:'G',nm:'수렴시험',fn:'TW201',fr:'ICN',to:'NRT',f:'2027-04-01',t:'2027-04-01',dow:'1234567',s:12,ok:0,rfn:'TW202',rfr:'NRT',rto:'ICN',r:'2027-04-05',rt:'MISSING',ov:{},u:100};
 let A={},B={};const run=(mine,inc)=>{DB.grp=mine;F.mergeShare({grp:inc});const out=DB.grp;return out;};
 A=run(A,{GPX:J(par)});B=run(B,{GPX:J(par)});const hist=[];
 for(let i=0;i<4;i++){const sa=J(A),sb=J(B);A=run(A,sb);B=run(B,sa);hist.push(JSON.stringify(A)===JSON.stringify(B));}
 const sa=J(A),sb=J(B);A=run(A,sb);B=run(B,sa);const stable=JSON.stringify(A)===JSON.stringify(sa)&&JSON.stringify(B)===JSON.stringify(sb);
 ok('s201_converge',[A.GPX.rt,B.GPX.rt,!A.GPXR.del,!B.GPXR.del,Object.keys(A).length,hist[hist.length-1],stable]);
 // 짝 공통 필드 충돌: 부모 32 · 자식 20 → 나중 저장 값으로
 const p2={id:'GPY',ty:'G',nm:'충돌',fn:'TW201',fr:'ICN',to:'NRT',f:'2027-04-10',t:'2027-04-10',dow:'1234567',s:32,ok:0,rfn:'TW202',rfr:'NRT',rto:'ICN',r:'2027-04-12',rt:'GPYR',ov:{},u:200};
 const c2={id:'GPYR',ty:'G',nm:'충돌',fn:'TW202',fr:'NRT',to:'ICN',f:'2027-04-12',t:'2027-04-12',dow:'1234567',s:20,ok:0,pid:'GPY',leg:'R',ov:{},u:300};
 let X=run({},{GPY:J(p2),GPYR:J(c2)});ok('s201_field',[X.GPY.s,X.GPYR.s]);const sx=J(X);X=run(X,sx);ok('s201_field_stable',JSON.stringify(X)===JSON.stringify(sx));
 // 삭제 → 교환 → 복원 → 교환 반복: 변경되는 것이 없어야 함
 const ex=n=>{const r=[];for(let i=0;i<n;i++){const sa=J(A),sb=J(B);A=run(A,sb);B=run(B,sa);r.push(JSON.stringify(A)===JSON.stringify(B));}return r;};
 DB.grp=A;F.grpDel(A.GPX);A=DB.grp;ex(2);const delOk=!!A.GPX.del&&!!A.GPXR.del&&!!B.GPX.del&&!!B.GPXR.del;
 DB.grp=B;F.restoreTrash('grp','GPX');B=DB.grp;ex(3);const resOk=!A.GPX.del&&!A.GPXR.del&&!B.GPX.del&&!B.GPXR.del&&A.GPX.rt==='GPXR';
 const s1=J(A),s2=J(B);ex(3);ok('s201_delres',[delOk,resOk,JSON.stringify(A)===JSON.stringify(s1),JSON.stringify(B)===JSON.stringify(s2),JSON.stringify(A)===JSON.stringify(B)]);
 // 한쪽 삭제와 다른 쪽 좌석 수정이 엇갈림 → 수렴
 DB.grp=A;F.grpDel(A.GPX);A=DB.grp;DB.grp=B;F.grpSetDate(B.GPX,B.GPX.f,{s:9},true);B=DB.grp;ex(4);const t1=J(A),t2=J(B);ex(2);
 ok('s201_race',[JSON.stringify(A)===JSON.stringify(B),JSON.stringify(A)===JSON.stringify(t1),JSON.stringify(B)===JSON.stringify(t2),!!A.GPX.del===!!A.GPXR.del]);
 DB.grp=save;F.mergeShare({});}
// ── 2차 S2-02 슬롯 구멍
{DB.pats.push({id:'PZ8',sn:'W26',fn:'TW8',fr:'ICN',to:'NRT',dep:600,arr:740,dow:'1',ef:'2027-01-04',et:'2027-01-18',ty:'B738'});
 F.planSave('slt','SZ8',{id:'SZ8',sn:'W26',ap:'ICN',ad:'D',fn:'TW8',tm:600,dow:'1',ef:'2027-01-11',et:'2027-01-11',st:'K'});
 const m=F.sltRecon('W26','ICN').miss.filter(y=>y.fn==='TW8');const all=[];for(const y of m){const x={sn:'W26',dow:y.dow,ef:y.ef,et:y.et};for(const d of F.sltDates(x))all.push(F.dstr(d));}
 ok('s202_gap',[m.length,all.sort()]);DB.pats.pop();DB.slt.SZ8.del=1;
 ok('seg_cont',F.sltSeg([F.dnum('2027-01-04'),F.dnum('2027-01-11'),F.dnum('2027-01-18')]).length);}
// ── 정책 보완
{const bad={c:'B1',k:'W',s:'09:00',e:'18:00',b:60,bs:'19:00'},x=F.sfPatCalc(bad,KR);ok('brk_invalid',[x.bu,x.bi]);
 F.planSave('sft','ros|2027-01|ZZZ',{a:{Z1:{3:'B1'}},lk:{}});const cv2=F.sfCover([emp],'2027-01',KR,{B1:bad},new Set(),'ZZZ');ok('brk_invalid_msg',[cv2.v.some(v=>v.k==='bi'),cv2.v.some(v=>v.k==='bu')]);
 const DBs=DB.slt._par;DB.slt._par={min:6};ok('slot_old',[F.sltMin('W26').v,F.sltMin('W26').old,F.sltMin('S27').v]);DB.slt._par=DBs;
 const rows=F.lvNorm({name:'t',ap:'ICN',io:'D',date:'2026-12-01',rows:[{flightId:'TW1',scheduleDateTime:'1000',estimatedDateTime:'0100'},{flightId:'TW3',scheduleDateTime:'2350',estimatedDateTime:'0030'}]});ok('live_tq',rows.map(r=>[r.fn,r.tq,r.est!=null?r.est-r.sch:null]));
 const b5={};for(let d=7;d<=13;d++)b5[d]='D8';F.planSave('sft','ros|2026-12|ZZJ',{a:{Z3:b5},lk:{}});const kr=F.sfEval(e3,'2026-12',F.sfSetDefault('KR'),P3,new Set()).v.find(v=>v.k==='lhdE');ok('kr_lhd_msg',!!kr&&kr.msg.indexOf('참고용')>=0);}
return R;})()
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];pg=await b.new_page(viewport={'width':1400,'height':900});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        R=await pg.evaluate(JS)
        for k,v in R.items():print(k,json.dumps(v,ensure_ascii=False))
        X={'rt_child':True,'rt_child_day_to_parent':True,'rt_parent_day_to_child':True,'rt_all_seats':True,'rt_all_ok':True,'rt_drop_day':True,'rt_child_edit_up':True,'rt_del_child_both':True,'rt_restore_both':True,'rt_single_drop_both':True,'rt_merge_orphan_del':True,'rt_merge_recreate':True,
           'ns_100_95_5':0.1,'ns_no_negative':100,'brk_w':480,'brk_auto_12':[True,False,False,True],'brk_bu':True,'small_off':['wk52'],'small_on':[],'small_company':['wkCo'],
           'jp_none':[0,480,10000],'jp_sun':[480,0,10800],'jp_est':[1,True],'slot_std':[5,5,7,5,7],'live_0030':40,'live_full12':40,'live_early':-15,'sup_days':False,'sup_full':True,'cache':[True,True,True],
           's201_converge':['GPXR','GPXR',True,True,2,True,True],'s201_field':[20,20],'s201_delres':[True,True,True,True,True],'s201_race':[True,True,True,True],'s201_field_stable':True,'s202_gap':[2,['2027-01-04','2027-01-18']],'seg_cont':1,
           'brk_invalid':[0,1],'brk_invalid_msg':[True,False],'slot_old':[5,6,7],'kr_lhd_msg':True}
        bad=[k for k,v in X.items() if R.get(k)!=v]
        if abs(R['ns_rate']-0.05)>1e-9:bad.append('ns_rate')
        if not any('12:00–13:00' in m for m in R['brk_cover_need']):bad.append('brk_cover_need')
        if R['brk_cover_day2']:bad.append('brk_cover_day2(휴게 미입력은 전 구간 인원)')
        if R['slot_s27_6'][:3]!=[6,False,'시리즈 아님']:bad.append('slot_s27_6')
        if R['slot_recon']!=[['2027-01-01~2027-01-31/31'],['2026-12-01~2026-12-31/31'],0]:bad.append('slot_recon')
        if R.get('live_tq')!=[['TW1',1,-540],['TW3',0,40]]:bad.append('live_tq')
        print('BAD',bad,'errors',E[:3])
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
