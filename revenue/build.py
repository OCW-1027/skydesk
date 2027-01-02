#!/usr/bin/env python3
"""SkyDesk Revenue — 한 파일 HTML로 묶기: python3 build.py"""
import pathlib,re,sys
B='0.24.6'
R=pathlib.Path(__file__).parent;S=R/'src'
rd=lambda n:(S/n).read_text(encoding='utf-8')
import json
import subprocess
MJ=subprocess.run(['node',str(R/'tools'/'export_master.js'),B],capture_output=True,text=True,encoding='utf-8',check=True).stdout   # v0.12.0 공통 기준 자료(VELA AIR)
(R/'dist').mkdir(exist_ok=True);(R/'dist'/'vela_master.json').write_text(MJ,encoding='utf-8')
js='\n'.join((('RV.MASTER_JSON='+json.dumps(MJ)+';') if n=='__MJ__' else rd(n) if n!='i18n_en.json' else 'window.RV_EN=Object.assign(window.RV_EN||{},'+json.dumps(json.loads(rd(n)),ensure_ascii=False)+');') for n in ['ui_pop0.js','engine_gen.js','engine_calc.js','engine_feed.js','engine_bsp.js','engine_cc.js','engine_auth.js','engine_master.js','engine_mst.js','engine_ops.js','engine_x15.js','engine_x26.js','__MJ__','ui_core.js','ui_a.js','ui_b.js','ui_c.js','ui_dsr.js','ui_adm.js','ui_feed.js','ui_bsp.js','ui_auth.js','ui_fix.js','ui_cc.js','ui_x14.js','ui_x141.js','ui_x15.js','ui_x16.js','ui_x17.js','ui_x20.js','ui_x24.js','ui_x25.js','ui_x26.js','ui_shell.js','ui_tour.js','ui_x19.js','i18n_en.js','i18n_en.json','i18n.js','ui_x28.js','ui_x29.js'])+'\nUI.boot();\n'
html=f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Liberaura Revenue — 수입관리 재무 업무 관리</title>
<meta name="description" content="항공사 수입관리 데모 — 자료 수신 · 판매 보고 결재 · 심사 · 정산 · 마감을 한 흐름으로. 모든 자료는 가상입니다.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0b2540">
<link rel="manifest" href="app.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<style>
{rd('style.css')}</style>
</head>
<body>
{rd('body.html')}<script>
{js}</script>
</body>
</html>
'''.replace('__BUILD__',B)
assert '</script>' not in js
# v0.24.5: 한국어 번역투 · 구어 검사 — 화면에 나오는 글(주석 제외)에 tools/ko_words.txt의 표현이 있으면 멈춤
def ko_check():
    W=[l.split(' => ') for l in (R/'tools'/'ko_words.txt').read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')];bad=[]
    for f in sorted(S.glob('*.js'))+[S/'body.html',S/'i18n_en.json']:
        t=re.sub(r'/\*.*?\*/|<!--.*?-->',lambda m:re.sub(r'[^\n]',' ',m.group(0)),f.read_text(encoding='utf-8'),flags=re.S);t=re.sub(r'(?<![:\'"])//[^\n]*','',t) if f.suffix=='.js' else t
        for w,h in W:
            for m in re.finditer(w,t):bad.append(f"{f.name}:{t.count(chr(10),0,m.start())+1} 「{t[max(0,m.start()-14):m.end()+14]}」 → {h}".replace(chr(10),' '))
    return bad
_b=ko_check()
if _b:sys.exit('한국어 문장 기준에 맞지 않는 표현 '+str(len(_b))+'곳\n'+'\n'.join(_b[:60]))
# v0.24.6: 세 시스템의 공통 로그인 화면 원본(Works의 login_common.js)과 계정 선택 화면이 어긋나면 멈춤. 저장소 전체가 있을 때만 확인
LGC_CSS='66861f467380b5c3';_L=R.parent/'commercial'/'src'/'login_common.js'
if _L.exists():
    _c=json.loads(subprocess.run(['node','-e',"const L=new Function(require('fs').readFileSync(process.argv[1],'utf8')+';return LGC')();console.log(JSON.stringify({s:L.SYS.revenue,css:L.CSS,mark:L.page({sys:'revenue',nonce:'n'}).match(/<svg class=.lgmark.[^>]*>([^]*?)<.svg>/)[1]}))",str(_L)],capture_output=True,text=True,encoding='utf-8',check=True).stdout)
    import hashlib
    _e=[];_d=json.loads(rd('i18n_en.json'))
    if hashlib.sha256(_c['css'].encode()).hexdigest()[:16]!=LGC_CSS:_e.append('모양(CSS) — style.css의 .lg- 묶음을 맞춘 뒤 LGC_CSS를 새 값으로')
    if _c['mark'] not in rd('body.html'):_e.append('로고')
    for _k in ('sub','desc'):
        if _c['s'][_k]['ko'] not in rd('body.html') or _d.get(_c['s'][_k]['ko'])!=_c['s'][_k]['en']:_e.append('설명 '+_k)
    if _e:sys.exit('공통 로그인 화면 원본(commercial/src/login_common.js)이 바뀜: '+', '.join(_e))
(R/'dist').mkdir(exist_ok=True);(R/'dist'/'index.html').write_text(html,encoding='utf-8')
for n in ('app.webmanifest','icon-192.png','icon-512.png','login_bg.webp'):(R/'dist'/n).write_bytes((R/'pwa'/n).read_bytes())   # v0.23.3 휴대폰 설치 정보 · 아이콘
print('build',B,len(html.encode('utf-8'))//1024,'KB')
