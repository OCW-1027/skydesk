# 표의 숫자 항목 정렬 · 소수 자리 점검
import asyncio,sys,json
from playwright.async_api import async_playwright
JS=r"""()=>{const out=[];const NUM=/^[-+−]?[\d,]+(\.\d+)?\s*(%|%p|원|석|명|편|억|만|천|회|분|km|h|대)?$/;
document.querySelectorAll('table').forEach(t=>{if(!t.offsetParent)return;if(t.closest('#help,#prn,.helpbody'))return;const rows=[...t.rows];if(rows.length<2)return;
 const head=rows.find(r=>r.querySelector('th'));const hc=head?[...head.cells].map(c=>c.textContent.trim()):[];
 const cols={};rows.forEach(r=>{if(r.querySelector('th')&&!r.querySelector('td'))return;[...r.cells].forEach((c,i)=>{const x=c.textContent.trim();if(!x||x==='–'||x==='-')return;const o=cols[i]=cols[i]||{n:0,num:0,al:{},dec:{},ex:''};o.n++;
  if(NUM.test(x)&&!/^\d{2}-\d{2}$/.test(x)&&!/^\d{4}/.test(x)&&!/^\d{1,2}:\d\d/.test(x)){o.num++;const a=getComputedStyle(c).textAlign;o.al[a]=(o.al[a]||0)+1;const m=x.match(/\.(\d+)/);const d=m?m[1].length:0;o.dec[d]=(o.dec[d]||0)+1;if(!o.ex)o.ex=x;}});});
 for(const i in cols){const o=cols[i];if(o.num<3||o.num<o.n*0.7)continue;const als=Object.keys(o.al),decs=Object.keys(o.dec);
  if(als.some(a=>a!=='right'&&a!=='end')||decs.length>1)out.push({tbl:t.id||t.className||t.parentElement.id||t.closest('[id]').id,col:hc[i]||('#'+i),al:o.al,dec:o.dec,ex:o.ex});}});return out;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        for t in ['todo','dash','entry','fare','net','slot','mkt','chart','stn','live','sched','fleet','cfg']:
            await pg.evaluate(f"go('{t}')");await pg.wait_for_timeout(1500 if t=='mkt' else 700)
            SUB={'net':'ntTab','slot':'slTab','fare':'frTab','entry':'enTab','dash':'dsTab'}.get(t);vs=[None]
            if SUB: vs=await pg.evaluate(f"[...document.querySelectorAll('#{SUB} button')].map(b=>b.dataset.v)")
            seen=set()
            for v in vs:
                if v: await pg.click(f'#{SUB} button[data-v="{v}"]');await pg.wait_for_timeout(600)
                for r in await pg.evaluate(JS):
                    k=(r['tbl'],r['col'])
                    if k in seen:continue
                    seen.add(k);print(t,v or '',json.dumps(r,ensure_ascii=False))
        print('errs',E);await b.close()
asyncio.run(main())
