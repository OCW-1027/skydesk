# 휴대폰 폭에서 글자가 몇 자씩 꺾이는 좁은 칸 찾기(화면 · 도움말)
import asyncio,sys
from playwright.async_api import async_playwright
JS="""(tag)=>{const out=[],seen=new Set();document.querySelectorAll('td,th,.kpi,.fld,label,button,.card p,li,dd').forEach(c=>{if(!c.offsetParent||seen.size>400)return;const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.textContent.trim();if(t.length<5)continue;const rg=document.createRange();rg.selectNodeContents(n);const tops=new Set([...rg.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top)));const k=tops.size;if(k>=3&&t.length/k<6){const key=t.slice(0,20);if(seen.has(key))continue;seen.add(key);const tb=c.closest('table,[id]');out.push(c.tagName.toLowerCase()+' in '+(tb?(tb.id?'#'+tb.id:tb.className):'')+' | '+t.slice(0,22)+' | '+k+'줄 w'+Math.round(c.getBoundingClientRect().width));}}});return out.slice(0,25);}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pm=await b.new_page(viewport={'width':393,'height':850},device_scale_factor=2,is_mobile=True,has_touch=True)
        await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto('file:///home/claude/barchart2/dist/index.html#notour');await pm.wait_for_timeout(1500)
        for g in ['todo','dash','entry','fare','net','slot','mkt','sup','stn','live','sched','fleet','cfg']:
            await pm.evaluate(f"go('{g}')");await pm.wait_for_timeout(4000 if g=='sup' else 900)
            r=await pm.evaluate(JS,g)
            if r: print(g,len(r));[print('   ',x) for x in r]
        await pm.evaluate("go('todo')");await pm.evaluate("document.getElementById('helpBtn').click()");await pm.wait_for_timeout(1000)
        r=await pm.evaluate(JS,'help');print('help',len(r));[print('   ',x) for x in r]
        await pm.evaluate("[...document.querySelectorAll('#helpBody table')][1].scrollIntoView()");await pm.wait_for_timeout(300);await pm.screenshot(path='/tmp/rw/h1.png')
        await pm.evaluate("[...document.querySelectorAll('#helpBody table')].find(t=>t.classList.contains('hpair')).scrollIntoView()");await pm.wait_for_timeout(300);await pm.screenshot(path='/tmp/rw/h2.png')
        await pm.evaluate("[...document.querySelectorAll('#helpBody table')].find(t=>t.classList.contains('hlab')).scrollIntoView()");await pm.wait_for_timeout(300);await pm.screenshot(path='/tmp/rw/h3.png')
        await b.close()
asyncio.run(main())
