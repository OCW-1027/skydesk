# 3.185.2: 공급 동향 탑승률 — 오늘이 들어간 기간에서도 표시 · 화물기 빼기(인천만, 탑승객이 앉을 편은 남김) · 소형 전세기 제외 · 가상 항공사 사이트 이름
import os,re,json,subprocess,time,datetime as dt
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8873;BAD=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
    if not c:BAD.append(m)
T=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=9)).date();D=lambda k:(T+dt.timedelta(days=k)).isoformat()
AP={'KE|NRT':[2,272],'KE|HKG':[6,900],'KE|LAX':[3,800],'TW|NRT':[2,440]};LV={'KE|NRT':[2,0,{'7M8':2}],'KE|HKG':[4,0,{'77W':4}],'KE|LAX':[1,0,{'388':1}],'TW|NRT':[2,0,{'332':2}]}
GA={'KE|HND':[6,1700],'KE|SFO':[1,1]};GL={'KE|HND':[3,0,{}]}
def port():return {'ICN|D':AP,'ICN|A':AP,'GMP|D':GA,'GMP|A':{'KE|HND':[6,1700]}}
def live(d):return {'upd':d+' 23:00','date':d,'src':{'ICN|D':LV,'ICN|A':LV,'GMP|D':GL,'GMP|A':GL},'names':{'KE':'대한항공','TW':'트리니티항공'},'regs':{}}
PD=[D(-k) for k in range(20,0,-1)];LD=[D(-k) for k in range(13,-1,-1)]
def answer(u):
    m=re.search(r'/supa/(\d{4}-\d{2})\.json',u)
    if m:return {'days':{d:port() for d in PD if d[:7]==m[1]}}
    if '/supa/index.json' in u:return {'ver':1,'from':PD[0],'to':PD[-1],'months':sorted({d[:7] for d in PD}),'upd':D(0)}
    if '/sup/m/' in u:return None
    if '/sup/index.json' in u:return {'days':LD,'upd':D(0)+' 16:00'}
    m=re.search(r'/sup/(\d{4}-\d{2}-\d{2})\.json',u)
    return live(m[1]) if m and m[1] in LD else None
READ="""()=>{const L=__tw.f().MSUP().lfR||[],g=k=>{const r=L.find(x=>x.k===k);return r?{lf:isFinite(r.lf)?Math.round(r.lf*10)/10:null,p:Math.round(r.p)}:null};
 return {nrt:g('ICN-NRT'),hkg:g('ICN-HKG'),lax:g('ICN-LAX'),hnd:g('GMP-HND'),sfo:g('GMP-SFO'),kp:document.querySelector('#spBody .kpis').innerText.replace(/\\s+/g,' '),tx:document.getElementById('spBody').innerText}}"""
def run(b,q0,lang='ko'):
    c=b.new_context(viewport={'width':1440,'height':900},timezone_id='Asia/Seoul');c.add_init_script("window.__SD_NOLOGIN__=true;try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang);q=c.new_page();er=[];q.on('pageerror',lambda e:er.append(str(e)))
    def rt(r):
        a=answer(r.request.url);r.fulfill(status=200 if a is not None else 404,body=json.dumps(a,ensure_ascii=False) if a is not None else '',headers={'access-control-allow-origin':'*','content-type':'application/json'})
    q.route(re.compile(r'https://.*'),rt);q.goto(f'http://localhost:{PORT}/'+q0);q.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000);q.wait_for_timeout(2000);q.evaluate("go('sup')");q.wait_for_timeout(3500)
    q.click("#spDays button[data-v='c']");q.wait_for_timeout(800)
    for i,v in (('spFrom',D(-6)),('spTo',D(0))):
        q.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change'))}",[i,v]);q.wait_for_timeout(1200)
    q.wait_for_timeout(1500);return q,er
srv=subprocess.Popen(['node',H+'/tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
try:
    with sync_playwright() as p:
        b=p.chromium.launch();q,er=run(b,'');v=q.evaluate(READ);tx=v.pop('tx')
        ck(v['nrt'] and v['nrt']['lf'] and 80<v['nrt']['lf']<100,'오늘이 들어간 7일: 인천–나리타 탑승률이 나옴',v)
        ck(v['nrt'] and v['nrt']['p']==(272+440)*2*7,'주간 탑승객은 여객이 있는 6일로 나눔',v['nrt'])
        ck('탑승률(추정)' in v['kp'] and '결항률' not in v['kp'],'위쪽 지표도 탑승객 · 탑승률로 나옴',v['kp'])
        ck('6일 기준' in tx and '90% 미만' not in tx,'며칠 기준인지 안내',tx[:900])
        ck(v['hnd'] and v['hnd']['lf'] and 60<v['hnd']['lf']<180,'김포–하네다: 실시간 편수가 적어도 공급석을 반으로 줄이지 않음',v['hnd'])
        ck(v['hkg'] and v['hkg']['lf'] and 75<v['hkg']['lf']<85,'인천–홍콩: 화물기 2편은 그대로 뺌(900명 ÷ 4편)',v['hkg'])
        ck(v['lax'] and v['lax']['lf'] and 90<v['lax']['lf']<=100,'인천–LA: 실시간 1편뿐이어도 탑승객 800명이 앉을 2편은 남김',v['lax'])
        ck(v['sfo'] is None or v['sfo']['lf'] is None,'1명 탄 소형 전세기는 탑승률을 내지 않음',v['sfo'])
        q.fill('#spLfQ','nrt');q.wait_for_timeout(400);ck('%' in q.inner_text('#spLfB'),'찾기 카드 NRT 줄에 탑승률',q.inner_text('#spLfB'))
        q.click("#spDays button[data-v='7']");q.wait_for_timeout(1500);w=q.evaluate(READ);ck(abs(w['nrt']['lf']-v['nrt']['lf'])<.2,'최근 7일과 같은 값',[v['nrt'],w['nrt']])
        ck(not er,'화면 오류 없음',er[:3])
        q,er=run(b,'?co=vela');z=q.evaluate(READ);tx=z.pop('tx')
        ck('트리니티항공' in tx and '벨라에어' not in tx,'가상 항공사 사이트: 시장 화면은 실제 항공사 이름 그대로')
        ck('0.0%' not in z['kp'].split('공급 점유')[-1] and '시장 자료에 없음' in z['kp'],'가상 항공사 자사 점유는 「–」',z['kp'])
        q,er=run(b,'','en');e=q.evaluate("()=>({n:[...document.querySelectorAll('#spBody .mknote')].map(x=>x.innerText).join(' '),c:document.querySelector('#spLf h3').innerText,k:document.querySelector('#spBody .kpis').innerText})")
        ck(not re.search('[가-힣]',e['n']+e['c']+e['k']),'영어 화면 안내에 한국어 없음',e);b.close()
finally:srv.terminate()
print('실패',len(BAD));raise SystemExit(1 if BAD else 0)
