# 3.35.3: GPT 23차 독립 검수(S23-01 · 02)
# S23-01 같은 시각 · 같은 직원의 기종 메모 Ea → FB(31진 해시가 같은 문자열)도 대장 서명이 변경됨 · 같은 내용이면 그대로 · 파일에는 서명 문자열을 쓰지 않음
# S23-02 성공 이력 없이 첫 자동 월 요청이 503이면 연계 현황 시장 · 경쟁 자료는 「대기」 유지, 정상 수신 뒤 「정상」
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
PREP="""window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));"""
JS=r"""(async()=>{const F=__tw.f(),M=F.MK(),o={};DB.ui.me='A';
  const L=()=>Object.values(F.hubFiles('A','d1')).find(x=>x.mkc),sig=x=>x.n+':'+x.mu+':'+(x.h||0)+(x.mkSig?'\u0003'+x.mkSig:'');
  /* S23-01 */
  DB.mkCfg={al:{KAL:{s:340,t:'Ea',u:1000,by:'A'}},rt:{}};const a=sig(L());const n=F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:340,t:'FB',u:1000,by:'A'}}});const b=L();
  o.s1={n,t:DB.mkCfg.al.KAL.t,h:[(L()&&0)||0],diff:sig(b)!==a,a,b:sig(b)};F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:340,t:'FB',u:1000,by:'A'}}});o.s1.same=sig(L())===sig(b);
  o.s1.file=!JSON.stringify(b).includes('mkSig');
  /* 같은 31진 해시인지(시험 입력이 충돌 사례인지) 확인 */
  o.s1.coll=F.mkcHash('al|KAL',{s:340,t:'Ea',u:1000,by:'A'})===F.mkcHash('al|KAL',{s:340,t:'FB',u:1000,by:'A'});
  /* S23-02 */
  const res=(st,bd)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(bd):''});window.__f0=window.__f0||window.fetch;
  const full=m=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,300]}};return d;};
  let X='fail';window.fetch=function(u){u=String(u);let m;if(u.includes('/supa/index.json'))return res(200,{from:'2026-11-01',to:'2026-11-30',months:['2026-11']});
    m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m)return X==='ok'?res(200,{days:full(m[1])}):res(503);return window.__f0.apply(this,arguments);};
  DB.cst={};DB.rpm={};M.pubSC={};M.pubSOk=0;M.pubSAt=0;M.d=null;M.lfR=null;
  const row=()=>F.itgRows().find(r=>/시장/.test(r.sys));
  o.s2={before:[row().at||0]};await F.mkLoad();for(let i=0;i<150&&(M.busy||!M.d);i++)await __sleep(100);
  o.s2.fail={pubS:M.pubS,hold:(M.pubSHold||[]).map(h=>[h.m,!!h.fail]),at:row().at||0,ok:M.pubSOk||0};
  go('itg');await __sleep(200);o.s2.failTxt=[...document.querySelectorAll('#itgBody tr')].map(t=>t.innerText).find(t=>/시장/.test(t))||'';
  X='ok';M.pubSC={};M.d=null;M.lfR=null;await F.mkLoad();for(let i=0;i<150&&(M.busy||!M.d);i++)await __sleep(100);
  o.s2.okAt=row().at||0;F.renderItg();await __sleep(100);o.s2.okTxt=[...document.querySelectorAll('#itgBody tr')].map(t=>t.innerText).find(t=>/시장/.test(t))||'';
  window.fetch=window.__f0;return o;})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        pg=await b.new_page(viewport={'width':1400,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        from _shot_fixture import freeze
        await freeze(pg, market=True)
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        await pg.evaluate(PREP);await pg.evaluate("go('mkt')");await pg.wait_for_function("!__tw.f().MK().busy&&!!__tw.f().MK().d",timeout=240000)
        o=await pg.evaluate(JS);print(json.dumps(o,ensure_ascii=False)[:1200])
        s=o['s1'];chk(s['coll'],'시험 입력(Ea · FB)이 31진 해시 충돌 사례',s['coll'])
        chk(s['n']==1 and s['t']=='FB','S23-01 같은 시각 · 같은 직원 동률 병합으로 FB 채택',s)
        chk(s['diff'],'S23-01 메모 Ea → FB면 대장 서명이 바뀜(파일 다시 씀)',s)
        chk(s['same'],'S23-01 같은 내용을 다시 받으면 서명 그대로',s)
        chk(s['file'],'S23-01 서명 문자열은 파일 내용에 들어가지 않음',s)
        t=o['s2'];f=t['fail']
        chk(f['pubS'] is None and any(h[1] for h in f['hold']),'S23-02 시험 조건: 11월 수신 실패로 보류',f)
        chk(not f['at'] and '대기' in t['failTxt'],'S23-02 실패 뒤에도 시장 · 경쟁 자료 「대기」(최근 수신 없음)',t)
        chk(t['okAt']>0 and '정상' in t['okTxt'],'S23-02 정상 수신 뒤 「정상」 + 시각',t)
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot94' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
