# 3.29.4: 2026-12 신규 노선(인천 · 제주–마카오, 대구–간사이–괌, 인천–고베) · 지난 · 칭다오 시각 변경 · 기존 저장분 옮기기 · 스케줄에 없는 자사 편 · 공급 동향 신규
import asyncio,json
import os
from pathlib import Path
URL = os.getenv('SD_URL') or (Path(__file__).resolve().parents[1]/'dist/index.html').as_uri()
from playwright.async_api import async_playwright
JS=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),R={};
const L=genLegs(dnum('2026-11-29')*1440,dnum('2026-12-20')*1440),on=(fn,d)=>L.filter(l=>l.fn===fn&&l.date===d).map(l=>l.from+'-'+l.to+' '+hm(l.dep0,sOff(l.from,l.dep0)));
R.mfm=[on('TW641','2026-11-30'),on('TW641','2026-12-01'),on('TW642','2026-12-01'),on('TW642','2026-12-02'),on('TW649','2026-12-01'),on('TW649','2026-12-02'),on('TW650','2026-12-02')];
R.gum=[on('TW509','2026-12-02'),on('TW510','2026-12-02')];
R.ukb=[on('TW335','2026-12-17'),on('TW335','2026-12-18'),on('TW336','2026-12-18')];
R.tao=[on('TW607','2026-11-30'),on('TW607','2026-12-01'),on('TW607','2026-12-03'),on('TW607','2026-12-05'),on('TW605','2026-12-01'),on('TW606','2026-12-01'),genLegs(dnum('2026-11-24')*1440,dnum('2026-11-25')*1440).filter(l=>l.fn==='TW605').map(l=>l.from+'-'+l.to+' '+hm(l.dep0,sOff(l.from,l.dep0)))];
R.stn=['MFM','GUM','UKB'].map(c=>!!DB.stn[c]);
// 옛 저장분(3.29.3 이전 기본 스케줄)을 흉내 내어 옮기기
const d=JSON.parse(JSON.stringify(DB));delete d.schV;delete d.stn.MFM;
d.pats=d.pats.filter(p=>!(p.ef==='2026-12-01'||(p.ef==='2026-12-18'&&/TW33[56]/.test(p.fn))));d.pats.forEach(p=>{if(p.et==='2026-11-30')p.et='';});
const n0=d.pats.length;F.fillDefaults(d);const n1=d.pats.length;const ids=new Set(d.pats.map(p=>p.id));
F.fillDefaults(d);delete d.schV;F.fillDefaults(d);   // 두 번 돌려도 겹치지 않음
R.mig={n0,add:n1-n0,again:d.pats.length-n1,uniq:ids.size===n1,et:d.pats.filter(p=>p.et==='2026-11-30').length,mfm:!!d.stn.MFM,schV:d.schV};
R.fresh={n:DB.pats.length,new:F.defaultDB().pats.filter(p=>p.ef==='2026-12-01').length};
return R;})()
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        from _shot_fixture import freeze
        await freeze(pg)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
        R=await pg.evaluate(JS);print(json.dumps(R,ensure_ascii=False))
        if R['mfm']!=[[],['ICN-MFM 0650'],['MFM-ICN 2130'],['MFM-ICN 2020'],['CJU-MFM 1805'],['CJU-MFM 1635'],['MFM-CJU 1130']]:bad.append('mfm')
        if R['gum']!=[['TAE-KIX 0800','KIX-GUM 1050'],['GUM-KIX 1615','KIX-TAE 2010']]:bad.append('gum')
        if R['ukb']!=[[],['ICN-UKB 1410'],['UKB-ICN 1655']]:bad.append('ukb')
        if R['tao']!=[['ICN-TAO 1135'],['ICN-TAO 1035'],['ICN-TAO 1005'],['ICN-TAO 1135'],['ICN-TNA 1305'],['TNA-ICN 1520'],['ICN-TNA 0815']]:bad.append('tao/tna')
        if R['stn']!=[True,True,True]:bad.append('stn')
        m=R['mig']
        if m['add']!=R['fresh']['new']+2 or m['again']!=0 or not m['uniq'] or m['et']!=3 or not m['mfm'] or m['schV']!=1:bad.append('migrate '+json.dumps(m))
        # 스케줄에 없는 자사 편: 맞는 편(TW641)은 연결, 없는 편(TW7777 · TW9131)은 목록
        T=await pg.evaluate("""(()=>{const F=__tw.f(),t=__tw.day(0),b=dnum(t)*1440;
          const rows=[{fn:'TW641',ap:'ICN',io:'D',ot:'MFM',sch:b+410,st:'DEP',ty:'738',reg:'HL8737'},
            {fn:'TW7777',ap:'ICN',io:'D',ot:'MFM',sch:b+700,st:'',ty:'738',reg:''},{fn:'TW7777',ap:'ICN',io:'D',ot:'MFM',sch:b+1440+700,st:'',ty:'738',reg:''},
            {fn:'TW7778',ap:'ICN',io:'A',ot:'MFM',sch:b+1200,st:'',ty:'738',reg:''},{fn:'TW9131',ap:'ICN',io:'D',ot:'VTE',sch:b+1305,st:'',ty:'7M8',reg:''},
            {fn:'TW7779',ap:'ICN',io:'D',ot:'NRT',sch:b+800,st:'CNL',ty:'',reg:''}];
          const M=F.lvMatch(rows);__tw.LV.miss=M.mz;const G=F.lvMissGroups();
          return {hit:M.hit,miss:M.miss,mz:M.mz.length,g:G.map(g=>[g.fn,g.fr+'-'+g.to,g.dl.length,Object.keys(g.dep).join(','),Object.keys(g.arr).join(','),g.chg])};})()""")
        print(json.dumps(T,ensure_ascii=False))
        if T['hit']!=1 or T['mz']!=4 or [g[0] for g in T['g']]!=['TW7777','TW7778','TW9131'] or T['g'][0][2]!=2 or T['g'][0][3]!='11:40' or T['g'][1][4]!='20:00' or T['g'][2][5]!=True:bad.append('miss '+json.dumps(T))
        # 실시간 화면 표 + 「스케줄에 넣기」 → 편 추가 칸
        await pg.evaluate("(()=>{const D=__tw.DB();D.live=D.live||{};D.live.cfg=D.live.cfg||{};D.live.cfg.src='drive';})()")
        await pg.evaluate("go('live')");await pg.wait_for_timeout(500)
        await pg.evaluate("__tw.f().lvMissRender()")
        n=await pg.evaluate("(()=>{const e=document.getElementById('lvMiss');return e&&!e.hidden?e.querySelectorAll('tr').length:-1})()")
        print('miss rows',n)
        if n!=4:bad.append('lvMiss render %s'%n)
        await pg.evaluate("document.querySelector('[data-lvmadd=\"0\"]').click()");await pg.wait_for_timeout(700)
        f=await pg.evaluate("[document.getElementById('pFn').value,document.getElementById('pFr').value,document.getElementById('pTo').value,document.getElementById('pDep').value,document.getElementById('pArr').value,document.getElementById('pEf').value,[...document.querySelectorAll('#pDow input')].filter(c=>c.checked).length,!document.getElementById('pSched').hidden]")
        print('form',f)
        if f[0]!='TW7777' or f[1]!='ICN' or f[2]!='MFM' or f[3]!='11:40' or f[4]!='' or f[6]!=2 or not f[7]:bad.append('prefill '+json.dumps(f))
        # 홈 알림(실시간 켜짐일 때)
        h=await pg.evaluate("(()=>{const c=__tw.DB().live.cfg||{};return typeof c})()")
        # 공급 동향: 앞 기간에 없던 노선은 편수가 적어도 신규
        await pg.evaluate("""()=>{
          const F=__tw.f(),S=F.MSUP(),days=['2026-11-30','2026-12-01'];
          Object.assign(S,{idx:{days},at:Date.now(),sm:'live',cmp:'prev',days:'c',from:days[1],to:days[1]});
          for(const d of days) S.c[d]={at:Date.now(),o:{regs:{},src:{'ICN|D':{
            [d===days[0]?'TW|NRT':'TW|MFM']:[1,0,{'738':1},{}]}}}};
          go('sup');F.supRender();
        }""")
        await pg.locator('#spChg').wait_for()
        s=await pg.evaluate("[...document.querySelectorAll('#spChg tr')].filter(r=>/신규/.test(r.innerText)).map(r=>r.innerText.replace(/\\s+/g,' '))")
        print('sup new',s[:6])
        if not any('ICN-MFM' in x and '12-01~' in x for x in s):bad.append('sup new MFM')
        print('E',E);print('BAD',bad)
        print('PASS' if not bad and not E else 'FAIL')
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
