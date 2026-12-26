"""줄바꿈 · 칸 너비 점검 — python3 tools/wrap_audit.py [출력.json]
모든 화면 × 한 · 영 × 화면 너비에서 ① 낱말 · 숫자가 가운데에서 끊긴 곳 ② 줄 맨 앞의 가운뎃점 ③ 문단 마지막 줄에 한두 글자만 남은 곳 ④ 값이 다 보이지 않는 입력 칸을 모음"""
import json,sys,os,collections
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/wrap.json'
WS=[int(x) for x in os.environ.get('WS','390,820,1366').split(',')];LGS=os.environ.get('LGS','ko,en').split(',')
JS=r"""(root)=>{const R=[],el0=document.querySelector(root);if(!el0||!el0.offsetWidth)return R;
const vis=e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden';const path=e=>{const c=e.closest('td,th,p,li,h1,h2,h3,small,button,a,label,output,b,span,div');const t=e.closest('table');return (t?'table.'+t.className+' ':'')+(c?c.tagName.toLowerCase()+(c.className&&typeof c.className==='string'?'.'+c.className.trim().replace(/\s+/g,'.'):''):'');};
const w=document.createTreeWalker(el0,NodeFilter.SHOW_TEXT);let n;const rg=document.createRange();
while(n=w.nextNode()){const e=n.parentElement;if(!e||!n.data.trim()||e.closest('svg,script,style,[hidden],.vh')||!vis(e))continue;
 const s=n.data,re=/\S+/g;let m;while(m=re.exec(s)){const a=m.index,b=a+m[0].length;if(b-a<2){if(m[0]==='·'){rg.setStart(n,a);rg.setEnd(n,b);const r=rg.getClientRects()[0];if(r){const bl=e.closest('p,li,td,th,h1,h2,h3,div,small,label')||e,q=bl.getBoundingClientRect(),cs=getComputedStyle(bl);
     const first=r.left-q.left-parseFloat(cs.paddingLeft)<3&&cs.textAlign!=='center'&&cs.textAlign!=='right';if(first&&r.top-q.top>r.height*.8)R.push(['dot',path(e),s.slice(Math.max(0,a-14),b+14).trim()]);}}continue;}
   rg.setStart(n,a);rg.setEnd(n,b);const rs=[...rg.getClientRects()].filter(r=>r.width>.5);if(rs.length>1&&rs[rs.length-1].top-rs[0].top>rs[0].height*.6)R.push(['cut',path(e),m[0].slice(0,40)]);}}
for(const e of el0.querySelectorAll('p,li,h1,h2,h3,small,td,th,.lead')){if(!vis(e)||e.closest('svg,[hidden]')||e.querySelector('p,li,table,div,button,input,select,ul'))continue;const t=e.innerText.trim();if(t.length<8)continue;
 rg.selectNodeContents(e);const L=[];for(const r of rg.getClientRects()){if(r.width<.5)continue;const c=L.find(x=>Math.abs(x.y-(r.top+r.bottom)/2)<r.height*.6);if(c){c.l=Math.min(c.l,r.left);c.r=Math.max(c.r,r.right);}else L.push({y:(r.top+r.bottom)/2,l:r.left,r:r.right});}
 if(L.length>1){L.sort((a,b)=>a.y-b.y);const f=parseFloat(getComputedStyle(e).fontSize),z=L[L.length-1];if(z.r-z.l<f*2.1)R.push(['widow',path(e),'…'+t.slice(-24)]);}}
for(const i of el0.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),select')){if(!vis(i))continue;const cs=getComputedStyle(i),inn=i.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-(i.tagName==='SELECT'?16:i.type==='date'?20:0);
 const v=i.tagName==='SELECT'?(i.selectedOptions[0]||{}).text||'':(i.type==='date'?'2026. 12. 05.':i.value||i.placeholder);const c=window.__cv||(window.__cv=document.createElement('canvas').getContext('2d'));c.font=cs.font;const tw=c.measureText(v).width;if(tw>inn+1)R.push([i.value&&i.tagName!=='SELECT'?'input':i.tagName==='SELECT'?'select':'ph',path(i)+' '+i.tagName+'['+(i.name||i.id||i.dataset.k||i.dataset.act||'')+']',v+' '+Math.round(tw)+'>'+Math.round(inn)]);}
return R;}"""
tot=collections.OrderedDict();cnt=collections.Counter()
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
def add(k,lg,w,R):
    for a in R:
        key=(a[0],a[1],a[2]);cnt[(a[0],lg,w)]+=1;tot.setdefault(key,set()).add(f'{k}/{lg}/{w}')
with sync_playwright() as p:
    b=p.chromium.launch(proxy={'server':px} if px else None)
    for lg in LGS:
        cx=b.new_context(ignore_https_errors=True);g=cx.new_page();g.goto(f'file://{ROOT}/dist/index.html?asof=2026-12-05&lang={lg}');g.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=90000);g.wait_for_timeout(1500)
        g.set_viewport_size({'width':1440,'height':900})
        def routes(u):   # 그 사용자의 메뉴에 있는 화면 전부
            g.evaluate("u=>{UI.ACT.setMe({id:u})}",u);g.wait_for_timeout(200);H=[]
            for m in g.evaluate("[...document.querySelectorAll('.mods a')].map(a=>a.getAttribute('href'))"):
                g.evaluate("h=>{location.hash=h}",m);g.wait_for_timeout(200);H+=[m]+g.evaluate("[...document.querySelectorAll('.subs a')].map(a=>a.getAttribute('href'))")
            return list(dict.fromkeys(h.replace('#/','') for h in H))
        keys=routes('u1');print(lg,len(keys),flush=True)
        dyn=g.evaluate("(()=>{const D=UI.A.D;let a=-1;for(let i=0;i<D.n&&a<0;i++)if(!D.old[i]&&D.vio[i]&RV.VIO.adc)a=i;return ['doc/'+a];})()")
        US=[('u1',keys+dyn)]+[(u,[k for k in routes(u) if u in('w5','m5') or k not in keys]) for u in('w5','m5','u7','u9')]
        if os.environ.get('ONLY'):US=[(u,[k for k in ks if k in os.environ['ONLY'].split(',')]) for u,ks in US]
        for w in WS:
            g.set_viewport_size({'width':w,'height':900})
            for u,ks in US:
                g.evaluate("u=>{UI.ACT.setMe({id:u})}",u)
                for k in ks:
                    g.evaluate("k=>{location.hash='#/'+k}",k);g.wait_for_timeout(230)
                    g.evaluate("document.querySelectorAll('#pg details').forEach(d=>d.open=true)")
                    add(u+':'+k,lg,w,g.evaluate(JS,'#pg'))
                    # 입력 창: 이 화면에서 창을 여는 단추를 하나씩
                    if u=='u1' and w==WS[0] or u in('w5','u7','u9'):
                        A=g.evaluate("[...new Set([...document.querySelectorAll('#pg [data-act]')].filter(e=>!e.disabled&&e.offsetWidth&&/New|Edit|Add|Iss|why|Fix|Req|Mk|Open|Det|Row|Pay|Rt/i.test(e.dataset.act)).map(e=>e.dataset.act))].slice(0,6)")
                        for a in A:
                            try:
                                g.evaluate("a=>{const e=document.querySelector('#pg [data-act=\"'+a+'\"]');if(e)e.click()}",a);g.wait_for_timeout(200)
                                if g.evaluate("!document.getElementById('sheet').hidden"):
                                    for w2 in WS:
                                        g.set_viewport_size({'width':w2,'height':900});g.wait_for_timeout(80);add(u+':'+k+'>'+a,lg,w2,g.evaluate(JS,'#sheet'))
                                    g.set_viewport_size({'width':w,'height':900})
                                g.keyboard.press('Escape');g.evaluate("k=>{if(location.hash!=='#/'+k)location.hash='#/'+k}",k);g.wait_for_timeout(120)
                            except Exception as e:print('!',k,a,str(e)[:90],flush=True)
        cx.close()
    b.close()
J=[[*k,len(v),sorted(v)[:4]] for k,v in tot.items()];json.dump(J,open(OUT,'w'),ensure_ascii=False,indent=0)
for t in ('cut','dot','widow','input','select','ph'):print(t,sum(v for k,v in cnt.items() if k[0]==t),'· 서로 다른 것',sum(1 for j in J if j[0]==t),{f'{k[1]}{k[2]}':v for k,v in cnt.items() if k[0]==t})
