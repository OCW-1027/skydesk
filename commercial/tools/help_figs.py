"""도움말 그림 만들기: dist/index.html 을 실제로 열어 장마다 화면을 찍고, 설명할 곳에 번호 · 테두리를 그려
src/data_help.js(HELPFIG={장: {img: data:image/webp;base64, cap: [번호별 설명]}})로 넣는다.
사용: python3 tools/help_figs.py   (build.py 를 먼저 한 번 돌려 dist 를 만든 뒤)  © ac-note.com
"""
import asyncio, base64, io, json, os
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'index.html')
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
OR = (232, 116, 26)   # 주황
UNION = """(sels)=>{const R=[];for(const s of sels){const e=document.querySelector(s);if(!e)continue;const r=e.getBoundingClientRect();if(r.width&&r.height)R.push(r);}
  if(!R.length)return null;const x=Math.min(...R.map(r=>r.x)),y=Math.min(...R.map(r=>r.y));return [x,y,Math.max(...R.map(r=>r.right))-x,Math.max(...R.map(r=>r.bottom))-y];}"""

# 장 → (준비 동작, 설명 [선택자(여러 개면 묶음), 설명], 잘라 낼 범위: None=화면 전체 · 'marks'=표시한 곳 둘레)
FIGS = [
 ('h-screen', ["go('chart')"], [
   (['#grps'], '메뉴 4개 — 영업 · 기획 · 운항 · 기준 정보'),
   (['#tabs'], '고른 메뉴의 화면(탭)'),
   (['.abr'], '실시간 상태 · 자동 저장 · 팀 공유 · 도움말 · 전체 화면'),
   (['#kpis'], '요약 칸 — 기재 · 편 · 공급석 · 예약 · 매출 · 점검 결과'),
   (['#pgChart .tools'], '도구 모음 — 기간 · 확대 · 보기 · 실시간 · 현지 시각'),
   (['#chart'], '바차트 — 한 줄이 기재 한 대, 바 하나가 한 편'),
   (['#drawer'], '오른쪽 패널 — 선택 상세 · 점검 결과 · 마이 바차트')], None),
 ('h-time', ["go('chart')"], [
   (['#dPrev', '#dDays'], '기간 — 시작일 · 하루씩 이동 · 오늘 · 일수'),
   (['.zmg'], '확대 − ＋ · 맞춤(Ctrl+휠도 가능)'),
   (['#tzSel'], '현지 시각 — 아래 파란 줄의 지점'),
   (['.axis'], '시간 축 — 위 UTC, 아래 고른 지점 현지 시각')], (0, 60, 1440, 360)),
 ('h-bar', ["go('chart')", "document.getElementById('lvMode2').value='1';document.getElementById('lvMode2').dispatchEvent(new Event('change'))"], [
   (['.bar.c-mid'], '바 — 색은 거리(국내 · 단거리 · 중거리 · 장거리), 안에 편명 · 구간 · 시각'),
   (['.gap'], '바 사이 숫자 — 지상시간(빨강이면 최소 시간 부족)'),
   (['.lvs'], '실시간 색 띠 — 정시 · 지연 · 결항'),
   (['#legend'], '범례 — 모든 기호의 뜻, 끝의 「바 읽는 법 ?」')], 'marks'),
 ('h-view', ["go('chart')", "document.querySelector('#dwTab button[data-v=\"view\"]').click()"], [
   (['#drawer'], '마이 바차트 — 기재 · 노선을 골라 이름 붙여 저장'),
   (['#viewSel'], '저장한 보기 불러오기')], (0, 60, 1440, 840)),
 ('h-sales', ["go('entry')"], [
   (['#enTab'], '예약 입력 · 블록/인센티브 · 입력 현황 · 엑셀/파일'),
   (['#enIn .cond'], '조건 — 공항 · 기종 · 편명 · 기간 · 입력 항목'),
   (['#enTbl'], '날짜별 칸에 숫자 입력(Enter = 아래 칸)')], None),
 ('h-todo', ["go('todo')", 'WAIT5000'], [
   (['#hmKpi'], '현황 띠 — 오늘 운항 · 정시율 · 지연 · 14일 예약률 · 기상 위험 · 확인 필요'),
   (['#tdGrid'], '확인 필요 — 긴급 → 주의 → 참고 순, 줄마다 처리 단추'),
   (['#hmSide'], '다음 3시간 출발 · 다가오는 일정 · 시장 · 수요 · 공항 기상'),
   (['#hmBrief'], '아침 브리핑(복사 · 인쇄)')], None),
 ('h-dash', ["go('dash')"], [
   (['#dsTab'], '현황 · 예약 추이 · 탑승률 예측 · 노쇼 · 초과 예약 · 여행사 · 수익성 · 보고서 · 월 목표'),
   (['#dsK'], '기간 요약 지표 14개')], None),
 ('h-gpl', ["go('gpl')", 'WAIT800'], [
   (['#gpSt'], '단계 — 진행 중 · 문의 · 견적 · 확정 · 명단 · 발권 · 취소'),
   (['#gpKpi'], '요약 — 진행 · 확정 이상 · 예상 매출 · 기한 · 인센티브'),
   (['#gpFun'], '진행 단계별 건수 · 좌석(누르면 그 단계만)'),
   (['#gpTbl'], '목록 — 단계 바로 변경 · 다음 기한 · 인센티브 조건')], None),
 ('h-live', ["go('live')"], [
   (['#lvSrc'], '받는 방법 — 배포 사이트는 「웹 주소(자동 수집)」'),
   (['#lvK'], '요약 — 정시율 · 지연 · 결항 · 기재 변경 · 연결 영향'),
   (['#lvFlt'], '필터'),
   (['#lvTbl'], '계획 대비 표 — 계획/실시간 시각 · 상태 · 등록부호 · 연결 영향')], None),
 ('h-stn', ["go('stn')"], [
   (['#stSel'], '지점 · 날짜'),
   (['#stChart'], '시간대별 승객(진한 막대 출발)'),
   (['#stWx'], '공항 기상(METAR · TAF) · 위험 판정'),
   (['#stTbl'], '편별 기재 · 예약 · 연결편 · 카운터 시각')], None),
 ('h-fare', ["go('fare')"], [
   (['#frTab'], '주간 조사 · 개별 조회'),
   (['#svGrid'], '노선별 조사표 — 경쟁사 최저 운임을 매주 같은 조건으로')], None),
 ('h-net', ["go('net')"], [
   (['#ntMode'], '지도 — 운항 노선 · 도달 범위 · 슬롯 등급'),
   (['.netmap'], '지구본(끌어서 회전 · 휠로 확대)'),
   (['#ntTab'], '공항 정보 · 노선 검토 · 항속거리')], None),
 ('h-slot', ["go('slot')"], [
   (['#slSn', '#slAp'], '시즌 · 공항'),
   (['#slTab'], '슬롯 대장 · 사용률 · 스케줄 대조 · 조정 일정 · 공항 등급'),
   (['#slForm'], '슬롯 등록 · 수정')], None),
 ('h-mkt', ["go('mkt')", 'WAIT1500'], [
   (['#pMkt .mktools'], '조건 — 기간 · 비교 · 국제/국내 · 공항 · 지역 · 국가 · 도시 · 항공사'),
   (['.kpis.mkk'], '요약 지표와 증감'),
   (['#mkTr'], '월별 추이(탑승객 · 공급석 · 비교 기간) · 탑승률')], None),
 ('h-sched', ["go('sched')"], [
   (['#snSel'], '작업할 시즌'),
   (['#pSched .forms > .form:nth-child(2)'], '편 추가 · 수정(복편 함께)'),
   (['#apTbl'], '취항지 목록')], None),
 ('h-fleet', ["go('fleet')"], [
   (['#flTbl'], '기재 목록 — 등록부호 · 기종 · 좌석 · 베이스 · 도입/반납'),
   (['#aReg'], '기재 추가 · 수정')], None),
 ('h-check', ["go('cfg')"], [
   (['#cfgRows'], '점검 항목 — 켜고 끄기, 기준 시간 · 좌석 등')], None),
]

def draw(png, marks, crop, scale=1.0):
    im = Image.open(io.BytesIO(png)).convert('RGB'); W, H = im.size
    if crop == 'marks' and marks:
        x0 = min(b[0] for b in marks) - 40; y0 = min(b[1] for b in marks) - 40
        x1 = max(b[0] + b[2] for b in marks) + 40; y1 = max(b[1] + b[3] for b in marks) + 40
        crop = (max(0, x0), max(0, y0), min(W, x1) - max(0, x0), min(H, y1) - max(0, y0))
    ox = oy = 0
    if crop:
        ox, oy, cw, ch = [int(v) for v in crop]; im = im.crop((ox, oy, ox + cw, oy + ch))
    d = ImageDraw.Draw(im, 'RGBA'); f = ImageFont.truetype(FB, 22, index=1)
    for i, b in enumerate(marks):
        if not b: continue
        x, y, w, h = b[0] - ox, b[1] - oy, b[2], b[3]
        d.rounded_rectangle([x - 3, y - 3, x + w + 3, y + h + 3], radius=8, outline=OR + (255,), width=3)
        cx, cy, r = max(16, x + 2), max(16, y + 2), 15
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=OR + (255,), outline=(255, 255, 255, 255), width=2)
        t = str(i + 1); tw = d.textlength(t, font=f); d.text((cx - tw / 2, cy - 15), t, font=f, fill=(255, 255, 255))
    if im.width > 1200: im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=74, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode(), im.size

async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        await pg.goto(URL); await pg.wait_for_timeout(1800)
        for key, acts, items, crop in FIGS:
            for a in acts:
                if a.startswith('WAIT'): await pg.wait_for_timeout(int(a[4:])); continue
                await pg.evaluate(a); await pg.wait_for_timeout(500)
            await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(300)
            marks = [await pg.evaluate(UNION, sels) for sels, _ in items]
            png = await pg.screenshot()
            img, size = draw(png, marks, crop)
            out[key] = {'img': img, 'w': size[0], 'h': size[1], 'cap': [t for _, t in items], 'miss': [i + 1 for i, m in enumerate(marks) if not m]}
            print(key, size, len(img) // 1024, 'KB', 'miss', out[key]['miss'])
        await b.close()
    js = '/* 자동 생성(tools/help_figs.py) — 도움말 장별 화면 그림(번호 · 설명) */\nconst HELPFIG=' + json.dumps({k: {'img': v['img'], 'w': v['w'], 'h': v['h'], 'cap': v['cap']} for k, v in out.items()}, ensure_ascii=False) + ';\n'
    open(os.path.join(ROOT, 'src', 'data_help.js'), 'w', encoding='utf-8').write(js)
    print('total', len(js) // 1024, 'KB')

asyncio.run(main())
