# W522-06 XLSX: 값 없는 자체 닫힘 행(<row r="3" ht="22"/>)이 있어도 다음 행 번호(원래 줄 번호)가 맞는지
import asyncio,io,os,re,subprocess,time,base64
from openpyxl import Workbook
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8872;U=f'http://localhost:{PORT}/'
async def main():
    bad=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:300]))
        if not c:bad.append(m)
    wb=Workbook();ws=wb.active;ws.append(['이름','부서','입사일'])
    for i in range(2,13):
        if i!=3:ws.cell(row=i,column=1,value=f'직원{i}');ws.cell(row=i,column=2,value='' if i==12 else '인사팀');ws.cell(row=i,column=3,value='2027-01-04')
    ws.row_dimensions[3].height=22;bio=io.BytesIO();wb.save(bio);b64=base64.b64encode(bio.getvalue()).decode()
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            br=await p.chromium.launch();cx=await br.new_context();await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page()
            await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(U);await pg.wait_for_function("window.__mkp",timeout=120000)
            r=await pg.evaluate("async b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const R=await window.__mkp.xlsx(u.buffer);return R.map(x=>[x.ln,x[0],x[1]])}",b64)
            last=r[-1] if r else None
            chk(len(r)==11 and all(x[0]!=3 for x in r) and last[0]==12 and last[1]=='직원12' and last[2]=='','W522-06 높이만 지정한 빈 3행 뒤에도 12행이 12행으로',r)
            await br.close()
    finally:srv.kill()
    print('\n== shot170:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
