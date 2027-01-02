import io,sys
sys.path.insert(0,'tools')
import fz_css
r=lambda f:open('src/'+f,encoding='utf-8').read()
import base64,os
LGIMG='data:image/webp;base64,'+base64.b64encode(open('src/login_bg.webp','rb').read()).decode()
import re as _re
import json as _js,glob as _gl
BUILD=_re.search(r'빌드 (\d+\.\d+\.\d+)',r('body.html')).group(1)
def BODY(web):
  b=r('body.html')
  if web: return b.replace('src="__LGIMG__"','data-src="/assets/login_bg.webp?v='+BUILD+'"')
  return b.replace('__LGIMG__',LGIMG)
def MKT(web):
  t=r('data_mkt.js')
  if not web: return t
  return '\n'.join(l for l in t.split('\n') if not l.startswith('const MKT_B64'))
def page(web):
  return f'''<!DOCTYPE html>
<!-- Liberaura Works · © 2026 ac-note.com. All rights reserved. -->
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#0f1f3d"><link rel="apple-touch-icon" href="/assets/icon-192.png?v=lb"><meta name="apple-mobile-web-app-capable" content="yes">
<title>Liberaura Works</title>
<meta name="author" content="ac-note.com">
<meta name="copyright" content="© 2026 ac-note.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
{r('style.css')}{r('garrula.css')}{r('sign/sigpad.css')}{fz_css.make(r('style.css')+r('garrula.css'))}</style>
</head>
<body>
{BODY(web)}
<script>
window.SD_BUILD='{BUILD}';
{r('_demo.js')}
{r('_cursor.js')}
{r('login_common.js')}
{r('data.js')}
{r('co_vela.js')}
{r('data_geo.js')}
{r('data_iata.js')}
{MKT(web)}
{'' if web else r('data_pub.js')}
{r('data_dem.js')}
{r('data_dly.js')}
{r('core.js')}
{r('ui.js').replace('/*@@MGMT@@*/',r('_ui_mgmt.js')+'\n'+r('_ui_admin.js')+'\n'+r('_ui_lang.js')).replace('/*@@TEAM@@*/',r('_ui_team.js')+'\n'+r('_ui_auth.js')+'\n'+r('_ui_usview.js')).replace('/*@@PRINT@@*/',r('_ui_print.js')).replace('/*@@SCHED@@*/',r('_ui_sched.js')+'\n'+r('_ui_aog.js')).replace('/*@@LOCK@@*/',r('_ui_lock.js')).replace('/*@@NET@@*/',r('_ui_net.js')).replace('/*@@SLOT@@*/',r('_ui_slot.js')+'\n'+r('_ui_shift.js')+'\n'+r('_ui_shift_auto.js')).replace('/*@@FARE@@*/',r('_ui_fare.js')).replace('/*@@SALES@@*/',r('_ui_sales.js')+'\n'+r('_ui_rm.js')).replace('/*@@LIVE@@*/',r('_ui_live.js')+'\n'+r('_ui_adsb.js')+'\n'+r('_ui_stn.js')+'\n'+r('_ui_trans.js')+'\n'+r('_ui_flow.js')+'\n'+r('_ui_trans2.js')+'\n'+r('_ui_cfg2.js')+'\n'+r('_ui_mgt.js')).replace('/*@@MKT@@*/',r('_ui_mkt.js')+'\n'+r('_ui_mkpub.js')+'\n'+r('_ui_mksup.js')+'\n'+r('_ui_trust.js')).replace('/*@@GRL@@*/',r('_ui_gxset.js')+'\n'+r('_ui_garrula.js')+'\n'+r('_ui_gx.js')+'\n'+r('_ui_apv.js')+'\n'+r('_ui_work.js')+'\n'+r('_ui_editor.js')+'\n'+r('_ui_req.js')+'\n'+r('_ui_apvline.js')+'\n'+r('_ui_fm.js')+'\n'+r('_ui_gw.js')+'\n'+r('_ui_gdoc.js')+'\n'+r('_ui_res.js')+'\n'+r('sign/sigpad.js')+'\n'+r('_ui_ctr.js')+'\n'+r('_ui_hs.js')+'\n'+r('_ui_sl.js')+'\n'+r('_ui_mt.js')+'\n'+r('_ui_acl.js')+'\n'+r('_ui_gate.js')+'\n'+r('_ui_brd.js')+'\n'+r('_ui_sv.js')+'\n'+r('_ui_my.js')+'\n'+r('clock_rules.js')+'\n'+r('ics.js')+'\n'+r('_ui_cal.js')+'\n'+r('data_aud.js')+'\n'+r('_ui_aud.js')+'\n'+r('_ui_wlog.js')+'\n'+r('_ui_att.js')+'\n'+r('_ui_clock.js')+'\n'+r('_ui_hrm.js')+'\n'+r('_ui_ob.js')+'\n'+r('_ui_hrro.js')+'\n'+r('_ui_okr.js')+'\n'+r('_ui_self.js')+'\n'+r('_ui_hrrec.js')+'\n'+r('_ui_trn.js')+'\n'+r('data_edu.js')+'\n'+r('_ui_edu.js')+'\n'+r('crew_rules.js')+'\n'+r('crew_auto.js')+'\n'+r('_ui_crw.js')+'\n'+r('_ui_crw2.js')+'\n'+r('_ui_crwtm.js')+'\n'+r('_ui_crwap.js')+'\n'+r('_ui_crwoc.js')+'\n'+r('_ui_crwrq.js')+'\n'+r('_ui_crwled.js')+'\n'+r('_ui_crwpr.js')+'\n'+r('_ui_crwws.js')+'\n'+r('_ui_crwhm.js')+'\n'+r('_ui_crwau.js')+'\n'+r('pay_rules.js')+'\n'+r('pay_rules_jp.js')+'\n'+r('_ui_pay.js')+'\n'+r('jp_city.js')+'\n'+r('_ui_pay2.js')+'\n'+r('_ui_pbbulk.js')+'\n'+r('pd_rules.js')+'\n'+r('_ui_pd.js')+'\n'+r('_ui_msg.js')+'\n'+r('_ui_push.js')+'\n'+r('_ui_sis.js')+'\n'+r('_ui_sisrpt.js')+'\n'+r('_ui_sispf.js')+'\n'+r('_ui_sisfc.js')+'\n'+r('_ui_prm.js')+'\n'+r('_ui_hist.js')+'\n'+r('_ui_i18n.js').replace('/*@@EN2@@*/',r('_ui_i18n_en.js')+'\n'+r('_ui_i18n_msg.js'))+'\n'+r('_ui_vela.js')+'\n'+r('_ui_bcsrv.js')+'\n'+r('_ui_bclive.js')+'\n'+r('_ui_bcbase.js')+'\n'+r('_ui_bcrec.js')+'\n'+r('_ui_bcbk.js')).replace('/*@@HELP@@*/',r('_ui_help.js')+'\n'+r('_ui_guide.js')+'\n'+r('_ui_follow.js')).replace('/*@@TOUR@@*/',r('_ui_tour.js')+'\n'+r('_ui_home.js')+'\n'+r('_ui_hx.js')+'\n'+r('_ui_hmdeco.js')+'\n'+r('_ui_plan.js'))}
</script>
</body>
</html>
'''
import os,shutil
os.makedirs('dist/web/assets',exist_ok=True)
html=page(False)
open('dist/index.html','w',encoding='utf-8').write(html)
open('dist/web/index.html','w',encoding='utf-8').write(page(True))
# 3.87.0 D6 4-2: Garrula 단독 앱(/garrula/) — 같은 원본 · 같은 로그인, 메신저 · 결재 · 조직도만 보이고 이 기기의 Liberaura 자료는 저장하지 않음. 큰 자료(도움말 · 공시 · 영상 미리보기 · 시장)는 싣지 않음
def gpage():
  t=page(True)
  for o,n in [('<title>Liberaura Works</title>','<title>Garrula</title>'),
    ('<link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#0f1f3d"><link rel="apple-touch-icon" href="/assets/icon-192.png?v=lb">','<link rel="manifest" href="/garrula/app.webmanifest"><meta name="theme-color" content="#0b5d57"><link rel="apple-touch-icon" href="/garrula/icon-192.png"><meta name="apple-mobile-web-app-title" content="Garrula">'),
    ("window.SD_BUILD='","window.SD_APP='g';window.SD_BUILD='"),('<body>','<body class="app-g">'),
    ('<div class="lgbn">Liberaura <span>Works</span></div><div class="lgbs">항공사 업무 시스템 — 영업 · 운항 · 운송 · 그룹웨어 · E-HR</div>','<div class="lgbn">Garrula</div><div class="lgbs">업무 메신저 · 결재 — Liberaura Works 계정으로 로그인합니다</div>'),
    ('<b>Liberaura<span class="bsub">Works</span></b>','<b>Garrula</b>'),('<button data-g="wk">그룹웨어</button>','<button data-g="wk">결재 · 조직도</button>')]:
    assert t.count(o)>=1,o; t=t.replace(o,n,1)
  return t
# 3.146.0 E5: 회사 밖 상대방 계약 서명 화면(/sign/) — 본 화면과 따로(다른 사이트 자원 없음, 줄 안 스크립트 없음 → 엄격한 CSP)
os.makedirs('dist/sign',exist_ok=True)
for f in ('index.html','sign.css','sign.js','sigpad.js','sigpad.css'):shutil.copy('src/sign/'+f,'dist/sign/'+f)
# 3.155.0 서명 글씨(이름 서명 · 도장) — 필요할 때만 받음. 저장소에는 public/assets/sigfont에만 둠
if os.path.isdir('src/sigfont'):shutil.copytree('src/sigfont','dist/web/assets/sigfont',dirs_exist_ok=True)
os.makedirs('dist/garrula',exist_ok=True)
open('dist/garrula/index.html','w',encoding='utf-8').write(gpage())
for f in ('garrula.webmanifest','g-icon-192.png','g-icon-512.png'):
  shutil.copy('src/pwa/'+f,'dist/garrula/'+{'garrula.webmanifest':'app.webmanifest','g-icon-192.png':'icon-192.png','g-icon-512.png':'icon-512.png'}[f])
def asset(src,dst,keep=None):
  t=r(src)
  lines=[l for l in t.split('\n') if (keep is None or l.startswith(keep))]
  out='\n'.join(_re.sub(r'^const ([A-Za-z_0-9]+)=',r'window.\1=',l) for l in lines)
  open('dist/web/assets/'+dst,'w',encoding='utf-8').write(out)
asset('data_pub.js','data_pub.js')
asset('data_mkt.js','data_mkt.js',keep='const MKT_B64')
# 3.192.0 출근 허용 지역: 나라 · 행정구역 경계(필요할 때만 받음)
shutil.copytree('src/geo','dist/web/assets/geo',dirs_exist_ok=True)
# 3.163.0 도움말(강좌) 글 — 그림 · 영상은 guide_media(저장소에는 public/assets/guide)에서 따로 옮김
sys.path.insert(0,'tools/guide');import build_help
if os.path.isdir('src/guide') and os.path.isdir('guide_media'):build_help.main('dist/web/assets/guide')
shutil.copy('src/login_bg.webp','dist/web/assets/login_bg.webp')
# 3.138.0 G6 로그인 없이 시연: 브라우저 안 서버(sql.js · MIT 라이선스) + 같은 서버 코드(쿠키 머리글만 시연용 이름으로)
os.makedirs('dist/web/assets/demo',exist_ok=True)
for f in ('sql-wasm.js','sql-wasm.wasm'):shutil.copy('src/demo/'+f,'dist/web/assets/demo/'+f)
_srv=open('server/garrula_api.js',encoding='utf-8').read();assert _srv.count("'Set-Cookie'")==6,'Set-Cookie'
assert _srv.count('const SSO_DEMO_OFF = false;')==1,'SSO_DEMO_OFF';_srv=_srv.replace('const SSO_DEMO_OFF = false;','const SSO_DEMO_OFF = true;')   # 3.150.0 시연 서버 사본은 통합 로그인을 항상 끔
open('dist/web/assets/demo/srv.mjs','w',encoding='utf-8').write('/* Liberaura Works 시연용 서버 사본 — 브라우저 안에서만 실행. © 2026 ac-note.com */\n'+_srv.replace("'Set-Cookie'","'X-Demo-Cookie'"))
print(len(html), 'web', os.path.getsize('dist/web/index.html'), 'build', BUILD)
