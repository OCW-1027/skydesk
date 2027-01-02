"""권한 관리 — 부서에 권한 추가 → 직원별 확인 → 부서별 메뉴 → 감사 기록 → 점검 공지 → 자료 내보내기"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(dept='정보시스템팀'); sv.call('POST', 'admin/seed', {}, ck); ko = lang == 'ko'
        for lid, nm, dep in (('h1', '윤새봄', '인사팀'), ('s1', '한지우', '영업기획팀')): u, _ = sv.user(ck, lid, nm, dep)
        for b in ({'sys': 'hr', 'lvl': 3, 'wk': 'd', 'who': '인사팀', 'scope': 'all', 'depts': []}, {'sys': 'com', 'lvl': 2, 'wk': 'h', 'who': '영업본부', 'scope': 'hq', 'depts': []}): r = sv.call('POST', 'acl', b, ck); assert r[0] == 200, r
        R = Rec('acl', lang); await R.open(sv, ck, 'acl', '#acSide [data-ac]'); p = R.pg; pg = '#pAcl .gwlay'; gm = '#pAcl .gwmain'
        async def side(v): await p.evaluate('scrollTo(0,0)'); await p.click(f'#acSide [data-ac="{"view" if v in ("aud", "mods", "user", "ntc", "exp", "req", "gate") else "sys"}"][data-v="{v}"]'); await p.wait_for_timeout(1000)
        await side('hr'); await R.scene('권한은 업무 시스템마다 따로 정합니다.', '왼쪽에서 시스템을 고릅니다.', to='rule'); await R.fig('sys', pg, ['#acSide [data-v="hr"]', '.acbase', '.acmainc .accard >> nth=1', '#acBar', '.acpv'], pad=6, maxh=620); await R.hl('#acSide .gwnav h4 >> nth=0', pad=2) if False else await R.hl('.acmainc .accard >> nth=1')
        await p.click('[data-ac="add"][data-v="h"]'); await p.wait_for_selector('#acTg'); await p.click('#acTg .wkpick[data-v="공항서비스본부"]'); await p.click('#acLv [data-v="2"]'); await p.click('#acSc [data-v="hq"]'); await p.wait_for_timeout(300); await R.fig('dlg', '#mgDc', ['#acTg', '#acLv', '#acSc', '[data-acd="go"]'], pad=6, maxh=720); await p.click('#mgDx'); await p.wait_for_timeout(400)
        await R.scene('부서에 주려면 부서 추가를 누르고, 단계와 범위를 고릅니다.', still=False, to='give'); await R.click('[data-ac="add"][data-v="d"]', until='#acTg', wait=500); await R.click('#acTg .wkpick[data-v="총무팀"]', wait=250); await R.click('#acLv [data-v="2"]', wait=250); await R.click('#acSc [data-v="all"]', wait=300); await R.click('[data-acd="go"]', wait=1600)
        await side('user'); await R.scene('직원 한 명이 어떤 권한을 왜 가졌는지 확인할 수 있습니다.', to='user'); await R.click('#acQ', wait=200); await p.fill('#acQ', '윤새봄'); await p.wait_for_timeout(500); await R.still(); await R.click('.acup >> nth=0', until='.acur .actbl', wait=500); await R.fig('user', gm, ['#acQ', '.acur .actbl tbody tr >> nth=3 >> td >> nth=1', '.acur .actbl tbody tr >> nth=3 >> td >> nth=2', '.acur [data-ac="addu"] >> nth=0'], pad=6, maxh=560)
        await side('mods'); await p.click('.modt .sub:has-text("국제영업팀")'); await p.wait_for_timeout(400); await R.scene('부서마다 필요한 메뉴만 보이게 할 수 있습니다.', to='menu'); await R.click('[data-mod="own"]', wait=500); await R.click('[data-mod="k"][data-v="bar"]' if await p.locator('[data-mod="k"][data-v="bar"]').count() else '[data-mod="gn"] >> nth=4', wait=400); await R.fig('mods', '#acMain .modw', ['.modt', '.modh .chk', '.modg >> nth=2', '.modgb >> nth=2', '[data-mod="save"]'], pad=8, maxh=640); await R.click('[data-mod="save"]', wait=1200)
        await side('aud'); await p.wait_for_selector('.audtbl'); await R.scene('업무 감사 기록에서는 누가 언제 무엇을 했는지 찾습니다.', to='log'); await R.click('[data-aud="k"][data-v="sys"]', until='.audtbl', wait=700); await R.fig('aud', gm, ['.audk', '.audf', '.audtbl tbody tr >> nth=0', '[data-aud="csv"]'], pad=6, maxh=460)
        await side('ntc'); d = datetime.datetime.now(datetime.UTC) + datetime.timedelta(hours=33); f = lambda x: x.strftime('%Y-%m-%dT%H:00'); await p.fill('#ntT', (f'{d.month}/{d.day} 02:00 ~ 04:00 시스템 점검' if ko else f'System maintenance {d.month}/{d.day} 02:00 - 04:00')); await p.fill('#ntB', '점검 중에는 결재와 근태 입력을 쓸 수 없습니다.' if ko else 'Approvals and attendance entry are unavailable during maintenance.'); t = d.replace(hour=4); await p.fill('#ntE', f(t)); await p.wait_for_timeout(300)
        await R.scene('시스템 점검은 모든 직원의 화면 맨 위에 알립니다.', to='ops'); await R.fig('ntc', gm, ['.sfr >> nth=0', '#ntT', '#ntB', '.sfr >> nth=3', '[data-ntc="post"]'], pad=6, maxh=420); await R.click('[data-ntc="post"]', until='#sysNtc', wait=900); await p.evaluate('scrollTo(0,0)'); await R.still(); await R.fig('band', '#sysNtc', ['b, .snk'], pad=10, maxh=160)
        await p.evaluate("()=>document.getElementById('sysNtc').remove()"); await side('exp'); await p.wait_for_selector('#acMain .stbl'); await R.fig('exp', gm, ['[data-exp="all"]', '[data-exp="csv"] >> nth=0'], pad=6, maxh=520)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
