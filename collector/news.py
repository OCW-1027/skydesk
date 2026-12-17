# 업계 동향(타사 프로모션 · 신규 취항 · 업계 기사) 매일 수집 → news-data 브랜치 news/index.json
# 검색어마다 Google 뉴스 RSS를 읽어 제목 · 링크 · 언론사 · 발행 시각만 남김(기사 본문 · 이미지는 저장하지 않음)
# 사용: python collector/news.py <news 폴더> [RSS 파일(시험용, 여러 개)]
import json, os, sys, re, time, hashlib, datetime as dt, urllib.request, urllib.parse, email.utils, xml.etree.ElementTree as ET
OUT = sys.argv[1]; FIX = sys.argv[2:]
HERE = os.path.dirname(os.path.abspath(__file__)); C = json.load(open(os.path.join(HERE, 'news.json'), encoding='utf-8'))
HL = {'ko': ('ko', 'KR', 'KR:ko'), 'ja': ('ja', 'JP', 'JP:ja'), 'en': ('en-US', 'US', 'US:en')}
PROMO = re.compile(r'특가|할인|세일|프로모션|이벤트|얼리버드|쿠폰|セール|割引|キャンペーン|特価|sale|promo|discount|deal', re.I)
AVI = re.compile(r'항공사|항공권|항공편|공항|노선|취항|운항|LCC|저비용|여객기|airline|airport|flight|fares?\b|航空会社|航空券|空港|就航|運航|便', re.I)
NOISE = re.compile(r'우주항공|항공우주|방산|IndexBox|시장.{0,12}20\d\d년까지|드론|aerospace market|defen[cs]e', re.I)
ROUTE = re.compile(r'취항|신규 노선|노선 개설|증편|운항 재개|재운항|就航|新路線|増便|運航再開|new route|launch|resume', re.I)
def fetch(q, lang):
    hl, gl, ce = HL.get(lang, HL['ko']); u = 'https://news.google.com/rss/search?' + urllib.parse.urlencode({'q': q + ' when:3d', 'hl': hl, 'gl': gl, 'ceid': ce})
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (skydesk-news-bot)'}), timeout=30) as r: return r.read()
        except Exception as ex: err = str(ex)[:120]; time.sleep(3 * (i + 1))
    print('받지 못함:', q, err); return None
def parse(raw, q, lang):
    out = []
    try: root = ET.fromstring(raw)
    except Exception: return out
    for it in root.iter('item'):
        t = (it.findtext('title') or '').strip(); link = (it.findtext('link') or '').strip(); src = (it.findtext('source') or '').strip(); pd = it.findtext('pubDate') or ''
        if not t or not link.startswith('http'): continue
        if src and t.endswith(' - ' + src): t = t[: -len(' - ' + src)].strip()
        try: ts = email.utils.parsedate_to_datetime(pd).astimezone(dt.timezone.utc)
        except Exception: ts = dt.datetime.now(dt.timezone.utc)
        al = sorted({k for k, names in C['airlines'].items() if any(re.search(r'(?<![A-Za-z])' + re.escape(n) + r'(?![A-Za-z])', t, re.I) for n in names)})
        if NOISE.search(t + ' ' + src) or not (al or AVI.search(t)): continue   # 항공 여객 · 운임 · 노선과 무관한 기사(우주항공 · 소재 시장 보고서 등)는 뺌
        kind = 'promo' if PROMO.search(t) else 'route' if ROUTE.search(t) else 'ind'
        key = re.sub(r'\W+', '', t.lower())[:80]
        out.append({'id': hashlib.sha1(key.encode()).hexdigest()[:16], 't': ts.strftime('%Y-%m-%dT%H:%MZ'), 'ttl': t[:200], 'link': link[:600], 'src': src[:60], 'lang': lang, 'kind': kind, 'al': al, 'q': q})
    return out
def kst_ym(t):   # 기사 시각(UTC) → 한국 시각 연-월
    return (dt.datetime.strptime(t, '%Y-%m-%dT%H:%MZ') + dt.timedelta(hours=9)).strftime('%Y-%m')
def archive(L):
    """3.101.0 연도 · 월별 영구 보관: news/YYYY/YYYY-MM.json(그 달 기사 전부 — 지우지 않음) + news/months.json(달 목록 · 건수)"""
    G = {}
    for x in L: G.setdefault(kst_ym(x['t']), []).append(x)
    for ym, xs in G.items():
        d = os.path.join(OUT, ym[:4]); os.makedirs(d, exist_ok=True); fn = os.path.join(d, ym + '.json')
        by = {x['id']: x for x in (json.load(open(fn, encoding='utf-8')).get('items', []) if os.path.exists(fn) else [])}
        for x in xs: by.setdefault(x['id'], x)
        M = sorted(by.values(), key=lambda x: x['t'], reverse=True)
        json.dump({'ver': 1, 'ym': ym, 'n': len(M), 'items': M}, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ms = []
    for y in sorted(os.listdir(OUT)):
        if not re.fullmatch(r'\d{4}', y): continue
        for f in sorted(os.listdir(os.path.join(OUT, y))):
            m = re.fullmatch(r'(\d{4}-\d{2})\.json', f)
            if m: ms.append({'ym': m.group(1), 'n': json.load(open(os.path.join(OUT, y, f), encoding='utf-8')).get('n', 0)})
    json.dump({'ver': 1, 'u': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'months': sorted(ms, key=lambda x: x['ym'], reverse=True)}, open(os.path.join(OUT, 'months.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def main():
    os.makedirs(OUT, exist_ok=True); fn = os.path.join(OUT, 'index.json')
    old = json.load(open(fn, encoding='utf-8')).get('items', []) if os.path.exists(fn) else []
    items = []
    if FIX:
        for f in FIX: items += parse(open(f, 'rb').read(), 'fixture', 'ko')
    else:
        for x in C['queries']:
            raw = fetch(x['q'], x.get('lang', 'ko'))
            if raw: items += parse(raw, x['q'], x.get('lang', 'ko'))
            time.sleep(1.5)
    old = [x for x in old if not NOISE.search(x['ttl'] + ' ' + x.get('src', '')) and (x.get('al') or AVI.search(x['ttl']))]   # 규칙이 바뀌면 보관분도 다시 거름
    by = {x['id']: x for x in old}
    cut = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=C.get('keep_days', 60))).strftime('%Y-%m-%dT%H:%MZ')
    new = 0
    for x in items:
        if x['id'] in by or x['t'] < cut: continue   # W540-49: 보관 기간이 지난 기사는 새 기사로 세지 않음
        by[x['id']] = x; new += 1
    archive(list(by.values()))
    L = sorted([x for x in by.values() if x['t'] >= cut], key=lambda x: x['t'], reverse=True)[: C.get('max_items', 3000)]
    json.dump({'ver': 1, 'u': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'n': len(L), 'items': L}, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'새 기사 {new}건 · 보관 {len(L)}건')
main()
