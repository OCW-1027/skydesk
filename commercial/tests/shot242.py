# 3.147.0 영어판 — 알림 · 확인 창 · 상태 글 · 서버 오류 문구 전수(코드에서 뽑아 실제 번역기로 대조) + 실제 화면 동작 + 직원이 쓴 제목은 그대로
#   준비: npm i --no-save acorn acorn-walk (또는 ACORN_DIR). 실행: python3 -u tests/shot242.py
import json,os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=int(os.environ.get('PORT','8875'));URL=f'http://localhost:{PORT}';J='/tmp/i18nmsg.json'
B_MAX=int(os.environ.get('B_MAX','10'))   # 화면 틀 속 글 남은 수 기준(3.148.0) — 늘면 실패, 줄이면 이 값을 낮춤
# 3.159.1: 294 = 290 + 회의록 인쇄 3개 언어 표의 한국어 칸(따로 영어 · 일본어가 있음)과 저장 값 비교용 글
# 3.161.0: 331 = 305 + 회의록 새 틀의 3개 언어 표 · 요약 문장(MT_PR · MT_KT · mtSay)의 한국어 칸 26(영어 · 일본어가 따로 있음)
# 3.162.0: 340 = 331 + 기안 기본 문안(TX.ko 'tpl.f_report' · 'tpl.f_minutes')의 한국어 칸 9(TX.en에 영어 문안이 따로 있음)
C_MAX=int(os.environ.get('C_MAX','363'))   # 3.205.0 360 → 363(상담 상대에게 보내는 한국어 안내문 본문).   3.195.0 한 · 영 쌍으로 적힌 지역 이름 · 회의 서명 문구가 늘어 340 → 360(영어 화면에는 영어로 나옴). 3.149.0 이어 붙이는 글(목록 값 · 조건 글)
bad=[];KO=re.compile('[가-힣]')
def chk(c,n,x=None):
    print(('ok   ' if c else 'FAIL ')+n,'' if c else json.dumps(x,ensure_ascii=False)[:900],flush=True)
    if not c:bad.append(n)
r=subprocess.run(['node',ROOT+'/tests/i18nmsg.mjs',J],capture_output=True,text=True);print(r.stdout.strip(),r.stderr.strip()[:300])
if r.returncode==3:print('== shot242: FAIL acorn 없음(건너뛰면 번역 누락을 놓침) — npm i --no-save acorn acorn-walk');sys.exit(1)
if r.returncode:print('== shot242: FAIL 문구 뽑기');sys.exit(1)
D=json.load(open(J,encoding='utf-8'))
srv=subprocess.Popen(['node',ROOT+'/tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
RUN="""M=>{const N=window.__i18n,H=/[가-힣]/;return M.map(o=>{const L=!/^\\.|Error|lgMsg|rvRun|teamUI|say|html|attr/.test(o.kind);for(const h of ['3','2027-01-05','KE123','Kim']){const s=o.t.replace(/\\u0001/g,()=>h);let v=null;try{v=L?N.i18nMsgL(s):N.i18nT(s)}catch(e){v='오류'}if(v!=null&&!H.test(v))return 1;}return 0;})}"""
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        def ctx(lang):
            c=b.new_context(viewport=dict(width=1440,height=900));p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)[:200]))
            if lang:c.add_init_script("try{if(!localStorage.getItem('sdLang'))localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
            p.goto(URL+'/?demo=vela');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(1200);return c,p,err
        c,p,err=ctx('en')
        r=p.evaluate(RUN,D['A']);L=[m for m,x in zip(D['A'],r) if not x];json.dump(L,open('/tmp/i18n_a.json','w'),ensure_ascii=False);chk(not L,f"알림 · 확인 · 상태 · 서버 오류 문구 {len(D['A'])}개: 영어 번역 없음 0",[(m['f'],m['l'],m['t'][:80]) for m in L[:12]])
        r=p.evaluate(RUN,D['B']);n=r.count(0);json.dump([m for m,x in zip(D['B'],r) if not x],open('/tmp/i18n_b.json','w'),ensure_ascii=False);chk(n<=B_MAX,f"화면 틀 속 글 {len(D['B'])}개 중 번역 없음 {n}(기준 {B_MAX} 이하 — 다음 판에서 줄임)",n)
        C=[m for m in D.get('C',[]) if m['f']!='login_common.js' and not (m['f']=='_ui_crw2.js' and m['t'].startswith(('운항승무원 ','객실승무원 ')))];r=p.evaluate(RUN.replace('window.__i18n.i18nT(','(x=>{const v=window.__i18n.i18nT(x);return v!=null&&!/[가-힣]/.test(v)?v:window.__i18n.i18nMsgL(x)})('),C);n=r.count(0);json.dump([m for m,x in zip(C,r) if not x],open('/tmp/i18n_c.json','w'),ensure_ascii=False);chk(n<=C_MAX,f"코드에서 이어 붙이는 글 {len(C)}개 중 번역 없음 {n}(기준 {C_MAX} 이하 — 시연 자료 포함)")
        T=lambda a:p.evaluate("A=>A.map(x=>window.__i18n.i18nT(x))",a);M=lambda a:p.evaluate("A=>A.map(x=>window.__i18n.i18nMsgL(x))",a)
        S=['1월 오사카 단체 45명 특가','탑승객 명단','서울점','급여 규정 수정','안전 교육 추가','인천 정비 일정 확인','김민수 저장됨','여름 휴가 신청','조업사 회의 안내 3건','부산 지점 회식 초대합니다'];r=T(S);chk(all(v is None or v==s for v,s in zip(r,S)),'직원이 쓴 짧은 제목은 화면에서 변경하지 않음',list(zip(S,r)))
        r=M(['표 붙여넣기: 12칸 저장 · 마감한 달 3칸은 제외(마감 해제 후 다시) · 조직이 없는 달(개편 전 · 후) 2칸은 제외 · 찾지 못한 이름 1개: 서울지점 외.','{0}'.replace('{0}','김민수')+'님의 발령을 등록했습니다.','이 문서\n승인하시겠습니까?',' · KE123 ICN–NRT 추가됨'])
        chk(r==['Table pasted: 12 cells saved · 3 cells in closed months skipped (reopen the month and retry) · 2 cells skipped for months when the unit did not exist · 1 names not found: Seoul Branch and more.','The personnel action for 김민수 was registered.','This document\nApprove?',' · KE123 ICN–NRT added'],'조합 문장 · 이름은 그대로 · 여러 줄 · 앞 빈칸 유지',r)
        ms=p.evaluate("(()=>{const A=[...Array(3000)].map((_,i)=>'가상 자료 제목 '+i+' 번 — 번역 없는 글');const t=performance.now();for(const a of A)window.__i18n.i18nT(a);return performance.now()-t})()");chk(ms<3000,f'번역 없는 글 3,000개 처리 {ms:.0f}ms(글 하나 1ms 아래)',ms)
        q=[];p.on('dialog',lambda d:(q.append(d.message),d.dismiss()));p.evaluate("confirm('현재 공지의 게시를 종료하시겠습니까?')");p.wait_for_timeout(200);chk(q==['Withdraw the notice now?'],'브라우저 기본 확인 창도 영어',q)
        p.evaluate("document.getElementById('trEmpty').click()");p.wait_for_timeout(400);m=p.evaluate("[document.getElementById('cfmMsg').textContent,document.getElementById('cfm').hidden]");chk(m[1] is False and not KO.search(m[0]) and 'trash' in m[0],'단추에 적힌 확인 문구(data-q) 영어 창',m);p.screenshot(path='/tmp/shot242_ask.png')
        p.keyboard.press('Escape');chk(not err,'영어 화면 오류 0',err);c.close()
        c,p,err=ctx(None);m=p.evaluate("window.__i18n.i18nMsgL('저장되었습니다.')");q=[];p.on('dialog',lambda d:(q.append(d.message),d.dismiss()));p.evaluate("confirm('현재 공지의 게시를 종료하시겠습니까?')");p.wait_for_timeout(200);p.evaluate("document.getElementById('trEmpty').click()");p.wait_for_timeout(300);t=p.text_content('#cfmMsg')
        chk(m=='저장되었습니다.' and q==['현재 공지의 게시를 종료하시겠습니까?'] and t.startswith('휴지통을 비우면') and not err,'한국어 화면은 그대로',[m,q,t,err]);c.close();b.close()
finally:srv.terminate()
print(f'\n== shot242: {"OK" if not bad else str(len(bad))+" FAIL"}',bad);sys.exit(1 if bad else 0)
