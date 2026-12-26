#!/usr/bin/env python3
"""SkyDesk Revenue — 한 파일 HTML로 묶기: python3 build.py"""
import pathlib,re,sys
B='0.24.3'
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
(R/'dist').mkdir(exist_ok=True);(R/'dist'/'index.html').write_text(html,encoding='utf-8')
for n in ('app.webmanifest','icon-192.png','icon-512.png','login_bg.webp'):(R/'dist'/n).write_bytes((R/'pwa'/n).read_bytes())   # v0.23.3 휴대폰 설치 정보 · 아이콘
print('build',B,len(html.encode('utf-8'))//1024,'KB')
