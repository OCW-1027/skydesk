import os as _o,sys as _s
if not _o.path.exists('/tmp/iata/a.xlsx'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/iata/a.xlsx)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1600,'height':950});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        print('0 tag:',await pg.inner_text('#seasonTag'),'| foot:',(await pg.inner_text('#notice'))[-16:])
        await pg.evaluate("go('slot')");await pg.wait_for_timeout(400)
        # IATA 목록 붙여 넣기(형식 예)
        print('1 built-in:',await pg.evaluate("['NRT','FUK','ICN','CJU','GMP','KIX','PUS','HKG'].map(c=>c+' '+slotLv(c,'W26').v+'('+slotLv(c,'W26').src+')').join(' / ')+' | PUY W26 '+slotLv('PUY','W26').v+' S27 '+slotLv('PUY','S27').v+' W27 '+slotLv('PUY','W27').src"))
        import openpyxl
        ws=openpyxl.load_workbook('/tmp/iata/a.xlsx',data_only=True).active
        xq=lambda v:('"'+v.replace('"','""')+'"') if ('\n' in v or '\t' in v or '"' in v) else v
        tsv='\r\n'.join('\t'.join(xq('' if c is None else (c.strftime('%Y-%m-%d') if hasattr(c,'strftime') else str(c))) for c in r) for r in ws.iter_rows(values_only=True))
        tsv=tsv.replace('2026-11-06','2026-12-01').replace('ICN\t3\t3\t3','ICN\t3\t3\t2')
        await pg.click('#slTab button[data-v="apt"]');await pg.wait_for_timeout(300);print('  apt head:',(await pg.inner_text('#sl-apt h3')).replace('\n',' '))
        await pg.evaluate("t=>{document.getElementById('slLvTxt').value=t}",tsv);await pg.click('#slLvGo');await pg.wait_for_timeout(400);print('  import:',await pg.inner_text('#slLvMsg'),'| ICN S27',await pg.evaluate("slotLv('ICN','S27').v+' '+iataList().upd"))
        await pg.screenshot(path='/tmp/rw/sl_apt.png')
        await pg.click('#slLvReset');await pg.wait_for_timeout(200);await pg.click('#cfmOk');await pg.wait_for_timeout(300);print('  reset:',await pg.evaluate("iataList().upd+' ICN S27 '+slotLv('ICN','S27').v"))
        # 스케줄로 초안
        await pg.click('#slTab button[data-v="led"]');await pg.select_option('#slAp','NRT');await pg.click('#slGen');await pg.wait_for_timeout(300)
        print('2 gen:',await pg.inner_text('#slfMsg'),'|',await pg.inner_text('#slCount'))
        r=await pg.evaluate("sltRecs().filter(x=>x.ap==='NRT').slice(0,3).map(x=>x.ad+x.fn+' '+x.od+' '+x.tm+' '+x.dow+' '+x.st).join(' ; ')");print('  recs:',r)
        await pg.check('#slAll');await pg.select_option('#slBulkSt','K');await pg.click('#slBulk');await pg.wait_for_timeout(300);print('3 bulk:',await pg.inner_text('#slfMsg'),'|',await pg.inner_text('#slCount'))
        await pg.click('#slScrN');await pg.wait_for_timeout(200);t=await pg.input_value('#slOutTxt');print('4 SCR:\n'+'\n'.join(t.split('\n')[:7]));print('  note:',(await pg.inner_text('#slOutNote'))[:120])
        await pg.screenshot(path='/tmp/rw/sl1.png')
        # 결항 3회 → 사용률
        r=await pg.evaluate("""(()=>{const x=sltRecs().find(q=>q.ap==='NRT'&&q.ad==='D'),ds=sltDates(x).filter(d=>isoDow(d)===1).slice(2,6);for(const d of ds){const k=x.fn+'|'+dstr(d)+'|NRT';DB.inst[k]=Object.assign({},DB.inst[k],{c:1});}
          const ix=sltLegIndex(x.sn),u=sltUse(x,ix,dnum('2026-11-28'),5,.8).find(o=>o.w===1);return x.fn+' 월: tot '+u.tot+' cx '+u.cx+' proj '+Math.round(u.proj*100)+'% room '+u.room+' '+u.v;})()""");print('5 use(월요일 4회 결항):',r)
        await pg.click('#slTab button[data-v="use"]');await pg.wait_for_timeout(600);print('  use head:',(await pg.inner_text('#sl-use h3')).replace('\n',' ')[:120]);await pg.screenshot(path='/tmp/rw/sl2.png')
        # 인정일 → 회복
        r=await pg.evaluate("""(()=>{const x=sltRecs().find(q=>q.ap==='NRT'&&q.ad==='D'),ds=sltDates(x).filter(d=>isoDow(d)===1).slice(2,4).map(dstr);planSave('slt',x.id,Object.assign({},x,{jx:ds.join(', ')}));const u=sltUse(DB.slt[x.id],sltLegIndex(x.sn),dnum('2026-11-28'),5,.8).find(o=>o.w===1);return 'jx '+u.jx+' cx '+u.cx+' proj '+Math.round(u.proj*100)+'% '+u.v;})()""");print('  인정 2회:',r)
        # 대조: 슬롯 시각 변경 · 한 줄 삭제 · FUK(레벨 3, 슬롯 없음)
        r=await pg.evaluate("""(()=>{const xs=sltRecs().filter(q=>q.ap==='NRT');planSave('slt',xs[0].id,Object.assign({},xs[0],{tm:xs[0].tm+10}));planSave('slt',xs[1].id,Object.assign({},xs[1],{del:1}));planSave('slt','Sx1',{id:'Sx1',sn:xs[0].sn,ap:'NRT',ad:'D',fn:'TW999',od:'ICN',tm:600,dow:'135',ef:'',et:'',ty:'NB',st:'K',h:1});
          const R=sltRecon(xs[0].sn,'');return 'miss '+R.miss.length+' (NRT '+R.miss.filter(y=>y.ap==='NRT').length+', FUK '+R.miss.filter(y=>y.ap==='FUK').length+', CJU '+R.miss.filter(y=>y.ap==='CJU').length+') diff '+R.diff.length+' extra '+R.extra.map(y=>y.x.fn+':'+y.dow).join();})()""");print('6 recon:',r)
        await pg.select_option('#slAp','');await pg.click('#slTab button[data-v="chk"]');await pg.wait_for_timeout(500);await pg.screenshot(path='/tmp/rw/sl3.png')
        await pg.click('#slTab button[data-v="cal"]');await pg.wait_for_timeout(300);print('7 cal soon:',await pg.evaluate("[...document.querySelectorAll('#sl-cal td.soon')].map(t=>t.querySelector('input').dataset.sc+' '+t.innerText.trim()).join(' ; ')"));await pg.screenshot(path='/tmp/rw/sl4.png')
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(500);print('8 todo card:',await pg.evaluate("[...document.querySelectorAll('.tcard h3')].map(h=>h.innerText.replace(/\\n/g,' ')).filter(t=>t.indexOf('슬롯')>=0).join()"))
        # 붙여 넣기
        await pg.evaluate("go('slot')");await pg.click('#slTab button[data-v="led"]');await pg.click('#slPaste');await pg.fill('#slTxt',"공항\t구분\t편명\t상대공항\t시각\t요일\t시작\t종료\t기종\t상태\t역사적\t메모\nKIX\t도착\tTW301\tICN\t10:40\t매일\t\t\tB737\t배정\tY\tREF 123\nKIX\t출발\tTW302\tICN\t1150\t135\t2026-12-01\t2027-02-28\tA330-300\t신청\t\t\nKIX\t이상\tTW1\tICN\t99\t1\t\t\t\t\t\t")
        await pg.click('#slImp');await pg.wait_for_timeout(300);print('9 paste:',await pg.inner_text('#slImpMsg'))
        m=await b.new_page(viewport={'width':390,'height':800});await m.add_init_script('window.__SD_NOLOGIN__=true');await m.goto('file:///home/claude/barchart2/dist/index.html');await m.wait_for_timeout(1200);await m.evaluate("go('slot')");await m.wait_for_timeout(600);await m.screenshot(path='/tmp/rw/sl5.png')
        print('errs',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
