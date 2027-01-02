// 3.95.0 D2 홍보 · 마케팅 — 서버 시험. 실행: node tests/gapi_mk.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_mk_' + process.pid + '.mjs'; const SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
const { onRequest } = await import(tmp), T = onRequest._t, T0 = T;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (/^\s*SELECT/i.test(this.sql)) return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })), meta: { changes: 0 } };   /* D1처럼 batch 안 SELECT도 결과를 돌려줌 */
    const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function raw(S, m, p, body, hdr) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; } return r;
}
async function call(S, m, p, body) { const r = await raw(S, m, p, body); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.nm = nm; return U; }

for (const nm of ['마케팅팀', '영업기획팀', '경영지원팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '본부', Date.now());
const MA = await mkUser('ma', '마케팅 팀장', '마케팅팀'), MW = await mkUser('mw', '마케팅 담당', '마케팅팀'), MV = await mkUser('mv', '영업 조회', '영업기획팀'), E1 = await mkUser('e1', '직원 하나', '경영지원팀');
for (const [lvl, U] of [[4, MA], [3, MW], [2, MV]]) { [st] = await call(MK, 'POST', 'acl', { sys: 'mkt', lvl, wk: 'u', who: U.id, scope: 'all' }); if (st !== 200) throw new Error('acl'); }
/* 권한 */
const [e0] = await call(E1, 'GET', 'mk/list?kind=camp'), [v0, vj] = await call(MV, 'GET', 'mk/list?kind=camp'), [v1] = await call(MV, 'POST', 'mk/save', { kind: 'camp', data: { nm: 'x', sd0: '2027-01-01', sd1: '2027-01-10' } }), [k0] = await call(MV, 'GET', 'mk/list?kind=zz');
ck(e0 === 404 && v0 === 200 && vj.lv === 2 && v1 === 403 && k0 === 400, '권한: 없음 404 · 조회(2) 목록만 · 저장 403 · 모르는 종류 400', [e0, v0, vj.lv, v1, k0]);
/* 캠페인 검사 */
const base = { nm: '겨울 일본 특가', ck: 'sale', sd0: '2027-01-05', sd1: '2027-01-20', td0: '2027-02-01', td1: '2027-03-31', rts: ['icn-nrt', 'ICN-KIX', 'ICN-KIX'], fares: [{ cls: '특가', amt: 89000, cur: 'KRW', ow: 1 }], seats: 5000, ch: ['web', 'app', 'zz'], code: 'JP_W27', bud: 30000000, gPax: 6000, gRev: 900000000, land: 'https://example.com/jp', memo: '' };
const bad = []; for (const x of [{ nm: '' }, { sd1: '2027-01-01' }, { td1: '' }, { rts: ['ICN_NRT'] }, { fares: [{ cls: '', amt: 1, cur: 'KRW' }] }, { fares: [{ cls: 'a', amt: -1, cur: 'KRW' }] }, { fares: [{ cls: 'a', amt: 1, cur: 'EUR' }] }, { seats: 1.5 }, { code: '한글' }, { land: 'javascript:alert(1)' }, { sd0: '2027-02-30' }])
  bad.push((await call(MW, 'POST', 'mk/save', { kind: 'camp', data: Object.assign({}, base, x) }))[0]);
const [s1, sj] = await call(MW, 'POST', 'mk/save', { kind: 'camp', data: base }), [, L1] = await call(MW, 'GET', 'mk/list?kind=camp'), c1 = L1.rows.find(x => x.id === sj.id);
ck(bad.every(v => v === 400) && s1 === 200 && c1 && c1.st === 'plan' && c1.rts.join() === 'ICN-NRT,ICN-KIX' && c1.ch.join() === 'web,app' && c1.byNm === '마케팅 담당', '캠페인: 이름 · 기간 순서 · 탑승 기간 짝 · 노선 형식 · 운임(구분 · 음수 · 통화) · 좌석 정수 · 코드 · 주소 · 없는 날짜 400 · 저장(대문자 · 중복 · 모르는 채널 정리)', [bad, s1, c1]);
const [u1] = await call(MW, 'POST', 'mk/save', { kind: 'camp', id: sj.id, u: c1.u, st: 'run', data: Object.assign({}, base, { nm: '겨울 일본 특가(연장)' }) }), [u2] = await call(MA, 'POST', 'mk/save', { kind: 'camp', id: sj.id, u: c1.u, data: base }), [, L2] = await call(MW, 'GET', 'mk/list?kind=camp'), c2 = L2.rows.find(x => x.id === sj.id);
const [d1] = await call(MW, 'POST', 'mk/del', { id: sj.id });
ck(u1 === 200 && u2 === 409 && c2.st === 'run' && c2.nm === '겨울 일본 특가(연장)' && d1 === 403, '캠페인 수정 · 상태 진행 중 · 같은 판(u)으로 두 번째 저장 409 · 진행 중 캠페인은 편집(3)이 못 지움', [u1, u2, c2.st, c2.nm, d1]);
/* 콘텐츠: 작성 → 결재 요청 → 승인 → 게시 */
const cb = { ttl: '겨울 특가 SNS', ck: 'sns', d: '2027-01-06', tm: '19:00', ch: ['ig', 'x'], lang: ['ko', 'ja'], body: '본문', camp: sj.id, link: '' };
const tb = []; for (const x of [{ ttl: '' }, { d: '' }, { tm: '25:00' }, { ch: [] }, { link: 'ftp://x' }]) tb.push((await call(MW, 'POST', 'mk/save', { kind: 'cont', data: Object.assign({}, cb, x) }))[0]);
const [t1, tj] = await call(MW, 'POST', 'mk/save', { kind: 'cont', data: cb }), id = tj.id, stc = async (U, s, x) => (await call(U, 'POST', 'mk/st', Object.assign({ id, st: s, u: (sq.prepare(`SELECT u FROM mk_rows WHERE id=?`).get(id) || {}).u }, x || {})));
const a = await stc(MW, 'ok'), r1 = await stc(MW, 'req'), [, Lx] = await call(MW, 'GET', 'mk/list?kind=cont'), cx = Lx.rows.find(x => x.id === id), [e1] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id, u: cx.u, data: cb });
const own = await stc(MW, 'ok'), rj0 = await stc(MA, 'rej'), rj = await stc(MA, 'rej', { why: '문구 확인' }), [, Ly] = await call(MW, 'GET', 'mk/list?kind=cont'), cy = Ly.rows.find(x => x.id === id);
ck(tb.every(v => v === 400) && t1 === 200 && a[0] === 409 && r1[0] === 200 && e1 === 409 && own[0] === 403 && rj0[0] === 400 && rj[0] === 200 && cy.st === 'rej' && cy.rejWhy === '문구 확인' && cy.okNm === '마케팅 팀장',
  '콘텐츠: 검사 400 · 작성 중에 승인 409 · 결재 요청 · 요청 중 수정 409 · 편집(3)은 승인 403 · 반려 사유 필수 · 반려 기록', [tb, t1, a, r1[0], e1, own, rj0, rj[0], cy.st, cy.rejWhy, cy.okNm]);
const [e2] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id, u: cy.u, data: Object.assign({}, cb, { ttl: '겨울 특가 SNS(수정)' }) }), r2 = await stc(MW, 'req'), ok = await stc(MA, 'ok'), p0 = await stc(MW, 'pub', { link: 'javascript:x' }), p1 = await stc(MW, 'pub', { link: 'https://example.com/p/1' }), p2 = await stc(MW, 'draft');
const [, Lz] = await call(MV, 'GET', 'mk/list?kind=cont'), cz = Lz.rows.find(x => x.id === id), [dd] = await call(MW, 'POST', 'mk/del', { id }), [da] = await call(MA, 'POST', 'mk/del', { id });
ck(e2 === 200 && r2[0] === 200 && ok[0] === 200 && p0[0] === 400 && p1[0] === 200 && p2[0] === 409 && cz.st === 'pub' && cz.link === 'https://example.com/p/1' && cz.pubT > 0 && !cz.rejWhy && dd === 403 && da === 200,
  '반려 뒤 수정해 다시 요청 → 관리(4) 승인 → 게시(주소 검사) · 게시 뒤 되돌리기 409 · 게시된 것은 관리(4)만 지움', [e2, r2[0], ok[0], p0[0], p1[0], p2[0], cz.st, cz.link, dd, da]);
const aud = sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act LIKE 'mk_%'`).get().n;
ck(aud >= 8, '감사 기록: 추가 · 수정 · 상태 · 삭제', aud);
/* 3.96.0 예산 · 집행 · 제휴 · 실적 · 고객의 소리 · NPS */
{ const sv = async (U, kind, data, x) => call(U, 'POST', 'mk/save', Object.assign({ kind, data }, x || {}));
  const bb = []; for (const d of [{ yr: 1999, nm: 'a', plan: 1 }, { yr: 2027, nm: '', plan: 1 }, { yr: 2027, nm: 'a', plan: -1 }]) bb.push((await sv(MW, 'bud', d))[0]);
  const [b1, bj] = await sv(MW, 'bud', { yr: 2027, cat: 'online', nm: '검색 광고', plan: 100000000 }), [x0] = await sv(MW, 'exp', { bud: 'nope', d: '2027-01-10', amt: 1000 }), [x00] = await sv(MW, 'exp', { bud: bj.id, d: '2027-01-10', amt: 0 }), [x1, xj] = await sv(MW, 'exp', { bud: bj.id, d: '2027-01-10', amt: 2500000, vendor: '대행사' });
  const [bd] = await call(MW, 'POST', 'mk/del', { id: bj.id }), [xd] = await call(MW, 'POST', 'mk/del', { id: xj.id }), [bd2] = await call(MW, 'POST', 'mk/del', { id: bj.id });
  ck(bb.every(v => v === 400) && b1 === 200 && x0 === 404 && x00 === 400 && x1 === 200 && bd === 409 && xd === 200 && bd2 === 200, '예산: 연도 · 이름 · 금액 검사 · 없는 항목에 집행 404 · 0원 400 · 집행이 있으면 항목 삭제 409 → 집행 삭제한 후 200', [bb, b1, x0, x00, x1, bd, xd, bd2]);
  const pb = []; for (const d of [{ nm: '', d0: '2027-01-01', d1: '2027-12-31' }, { nm: 'a', d0: '2027-02-01', d1: '2027-01-01' }, { nm: 'a', d0: '2027-01-01', d1: '2027-12-31', rate: 120 }]) pb.push((await sv(MW, 'ptn', d))[0]);
  const [p1, pj] = await sv(MW, 'ptn', { ck: 'card', nm: '시험카드', d0: '2027-01-01', d1: '2027-12-31', rate: 3, terms: '10% 할인' }), [q1, qj] = await sv(MW, 'pp', { ptn: pj.id, ym: '2027-01', n: 120, amt: 36000000, fee: 1080000 }), [q2] = await sv(MW, 'pp', { ptn: pj.id, ym: '2027-01', n: 1 }), [q3] = await sv(MW, 'pp', { ptn: pj.id, ym: '2027-13', n: 1 }), [q4] = await sv(MW, 'pp', { ptn: pj.id, ym: '2027-02', n: 1.5 });
  const [, L] = await call(MW, 'GET', 'mk/list?kind=all'), pr = L.rows.find(x => x.id === pj.id), [q5] = await sv(MW, 'pp', { ptn: 'x', ym: '2027-02', n: 1 }), [q6] = await call(MW, 'POST', 'mk/save', { kind: 'pp', id: qj.id, u: L.rows.find(x => x.id === qj.id).u, data: { ptn: 'other', ym: '2027-01', n: 1 } }), [pd] = await call(MW, 'POST', 'mk/del', { id: pj.id });
  ck(pb.every(v => v === 400) && p1 === 200 && pr.st === 'act' && q1 === 200 && q2 === 409 && q3 === 400 && q4 === 400 && q5 === 404 && q6 === 400 && pd === 409 && L.rows.some(x => x.kind === 'bud') === false, '제휴: 이름 · 기간 순서 · 수수료율 검사 · 기본 유지 · 같은 달 실적 두 번 409 · 월 · 정수 검사 · 없는 제휴사 404 · 제휴사 바꾸기 400 · 실적 있으면 삭제 409 · 모든 종류 한 번에', [pb, p1, q1, q2, q3, q4, q5, q6, pd]);
  const vb = []; for (const d of [{ d: '', body: 'a' }, { d: '2027-01-02', body: '' }, { d: '2027-01-02', body: 'a', rt: 'ICN' }, { d: '2027-01-02', body: 'a', flt: '편명' }]) vb.push((await sv(MW, 'voc', d))[0]);
  const [v1, vj] = await sv(MW, 'voc', { d: '2027-01-02', ty: 'comp', cat: 'bag', ch: 'call', rt: 'icn-nrt', flt: 'tw301', body: '수하물 파손' }, { st: 'zz' }), [, L2] = await call(MW, 'GET', 'mk/list?kind=voc'), v0 = L2.rows.find(x => x.id === vj.id);
  const [v2] = await call(MW, 'POST', 'mk/save', { kind: 'voc', id: vj.id, u: v0.u, st: 'done', data: Object.assign({}, v0, { ans: '보상 안내', own: '고객지원팀' }) }), [, L3] = await call(MV, 'GET', 'mk/list?kind=voc'), v3 = L3.rows.find(x => x.id === vj.id);
  const nb = []; for (const c of [[1, 2], Array(11).fill(0), Array(11).fill(-1), Array(11).fill(1.5)]) nb.push((await sv(MW, 'nps', { ym: '2027-01', c }))[0]); const [n1] = await sv(MW, 'nps', { ym: '2027-01', c: [1, 0, 0, 2, 0, 3, 4, 10, 20, 30, 30] });
  ck(vb.every(v => v === 400) && v1 === 200 && v0.st === 'open' && v0.rt === 'ICN-NRT' && v0.flt === 'TW301' && v2 === 200 && v3.st === 'done' && v3.ans === '보상 안내' && nb.every(v => v === 400) && n1 === 200, '고객의 소리: 날짜 · 내용 · 노선 · 편명 검사 · 모르는 상태 → 접수 · 대문자 · 처리 완료 · 답변(조회자도 봄) · NPS 11칸 · 하나 이상 · 정수 검사', [vb, v1, v0.st, v2, v3.st, nb, n1]); }
/* 3.97.0 방문 집계 · 수집 설정 · 업계 동향 스크랩 */
{ const px = async (b, hdr) => { const r = await raw(null, 'POST', 'px', typeof b === 'string' ? b : JSON.stringify(b), Object.assign({ 'Content-Type': 'text/plain', Origin: 'https://www.vela.example', 'User-Agent': 'Mozilla/5.0' }, hdr || {})); return r.status; };
  const [c0] = await call(MW, 'POST', 'mk/pxcfg', { org: [] }), [c1, cj] = await call(MA, 'POST', 'mk/pxcfg', { org: ['https://www.vela.example/'] }), [c2] = await call(MA, 'POST', 'mk/pxcfg', { org: ['javascript:x'] }), [, g1] = await call(MV, 'GET', 'mk/pxcfg');
  ck(c0 === 403 && c1 === 200 && /^px[0-9a-f]{18}$/.test(cj.key) && cj.org[0] === 'https://www.vela.example' && c2 === 400 && g1.key === cj.key, '수집 설정: 관리(4)만 · 키 생성 · 주소 끝 / 정리 · 주소 형식 검사 · 조회(2)는 키 보기', [c0, c1, cj, c2, g1.key]);
  const K = cj.key, st = [];
  st.push(await px({ k: K, p: '/promo/sea?x=1', r: 'www.google.co.kr', n: 1 }));   // 검색
  st.push(await px({ k: K, p: '/booking', r: 'www.google.co.kr', n: 0 }));
  st.push(await px({ k: K, p: '/', r: '', us: 'Naver', um: 'CPC', uc: 'SEA_EARLY', n: 1 }));   // UTM
  st.push(await px({ k: K, p: '/booking/done', us: 'naver', um: 'cpc', uc: 'sea_early', ev: 'cv', v: 350000 }));   // 전환
  st.push(await px({ k: K, p: '/', r: 'l.instagram.com', n: 1 }));   // 인스타그램 링크 주소(하위 주소)도 SNS
  st.push(await px({ k: K, p: '/', r: 'news.example.co.kr', n: 1 }));   // 다른 사이트
  st.push(await px({ k: K, p: '/', r: 'instagram.com', n: 1 }));   // SNS
  st.push(await px({ k: K, p: '/member/123456/edit', r: '', n: 1 }));   // 숫자 묶음 → :n
  const ign = [await px({ k: 'wrong', p: '/' }), await px({ k: K, p: '/' }, { Origin: 'https://evil.example' }), await px({ k: K, p: '/' }, { 'User-Agent': 'Googlebot/2.1' }), await px('{bad json'), await px('x'.repeat(2000))];
  const rows = sq.prepare(`SELECT * FROM mk_px WHERE k=? ORDER BY p, src`).all(K), f = (p, src, med) => rows.find(x => x.p === p && x.src === src && x.med === med) || {};
  ck(st.every(v => v === 204) && ign.slice(0, 4).every(v => v === 204) && ign[4] === 413 && rows.length === 8 && f('/promo/sea', 'google', 'organic').ses === 1 && f('/booking', 'google', 'organic').pv === 1 && f('/', 'naver', 'cpc').camp === 'sea_early' && f('/booking/done', 'naver', 'cpc').cv === 1 && f('/booking/done', 'naver', 'cpc').amt === 350000 && f('/booking/done', 'naver', 'cpc').pv === 0 && f('/', 'instagram.com', 'social').ses === 1 && f('/', 'l.instagram.com', 'social').ses === 1 && f('/', 'news.example.co.kr', 'referral').ses === 1 && f('/member/:n/edit', '(direct)', 'direct').ses === 1,
    '방문 집계: 검색 · UTM(소문자) · 전환 금액 · SNS · 다른 사이트 · 숫자 주소 묶기 · 틀린 키 · 허용 안 된 주소 · 봇 · 깨진 요청은 무시(204) · 큰 요청 413', [st, ign, rows.map(x => [x.p, x.src, x.med, x.camp, x.pv, x.ses, x.cv])]);
  const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), [g0, gj] = await call(MV, 'GET', `mk/px?from=${d}&to=${d}`), [g2] = await call(MV, 'GET', `mk/px?from=2020-01-01&to=${d}`), [g3] = await call(E1, 'GET', `mk/px?from=${d}&to=${d}`);
  ck(g0 === 200 && gj.on === 1 && gj.rows.length === 6 && gj.pages.length === 5 && gj.tot.ses === rows.reduce((a2, x) => a2 + x.ses, 0) && gj.tot.amt === 350000 && gj.tot.n === 8 && !('k' in gj.rows[0]) && g2 === 400 && g3 === 404, '방문 조회: 조회(2) 이상 · 키는 돌려주지 않음 · 400일 넘는 기간 400 · 권한 없음 404', [g0, gj.rows.length, gj.pages, gj.tot, g2, g3]);
  const [k2, kj2] = await call(MA, 'POST', 'mk/pxcfg', { newKey: 1 }), s2 = await px({ k: K, p: '/' }), n2 = sq.prepare(`SELECT COUNT(*) n FROM mk_px`).get().n;
  ck(k2 === 200 && kj2.key !== K && s2 === 204 && n2 === 8, '새 키를 만들면 옛 키로 오는 방문은 무시', [k2, n2]);
  { const [, h1] = await call(MV, 'GET', `mk/px?from=${d}&to=${d}`), s5 = await px({ k: kj2.key, p: '/' }), [, h2] = await call(MV, 'GET', `mk/px?from=${d}&to=${d}`);
    ck(h1.tot.n === 8 && h1.tot.ses === gj.tot.ses && s5 === 204 && h2.tot.pv === gj.tot.pv + 1 && sq.prepare(`SELECT COUNT(DISTINCT k) n FROM mk_px`).get().n === 1, 'W540-31: 새 키를 만들어도 지난 통계가 그대로 보이고 새 키 방문이 같은 사이트 합계로 이어짐', [h1.tot, h2.tot]); }
  /* W540-30: 한 날에 많은 줄 → 합계는 한도 없이 서버 SQL */
  { const ins = sq.prepare(`INSERT INTO mk_px(d, k, p, src, med, camp, pv, ses, cv, amt) VALUES(?,?,?,?,?,?,?,?,?,?)`), SID = JSON.parse(sq.prepare(`SELECT v FROM settings WHERE k='mk_px'`).get().v).sid; sq.exec('BEGIN'); for (let i = 0; i < 3000; i++) ins.run('2026-01-05', SID, '/p' + i, 'src' + (i % 7), 'organic', '', 2, 1, 1, 10000); sq.exec('COMMIT');
    const [, h3] = await call(MV, 'GET', 'mk/px?from=2026-01-01&to=2026-01-31');
    ck(h3.tot.ses === 3000 && h3.tot.amt === 30000000 && h3.tot.n === 3000 && h3.rows.length === 7 && h3.pages.length === 200, 'W540-30: 3,000행 하루도 합계 정확(서버 합계) · 날짜×유입 7묶음 · 페이지 상위 200', [h3.tot, h3.rows.length, h3.pages.length]); }
  const [s1] = await call(MW, 'POST', 'mk/save', { kind: 'clip', data: { ttl: '가상 기사', link: 'https://example.com/n1', src: '가상일보', d: '2026-12-17', nk: 'promo', al: ['제주항공'], nid: 'abc' } }), [s3] = await call(MW, 'POST', 'mk/save', { kind: 'clip', data: { ttl: '가상', link: 'javascript:1', d: '2026-12-17' } }), [s4] = await call(MV, 'POST', 'mk/save', { kind: 'clip', data: { ttl: '가상', link: 'https://example.com', d: '2026-12-17' } });
  const [, Lc2] = await call(MV, 'GET', 'mk/list?kind=all'), cl = Lc2.rows.find(x => x.nid === 'abc');
  ck(s1 === 200 && s3 === 400 && s4 === 403 && cl && cl.kind === 'clip' && cl.nk === 'promo', '업계 동향 스크랩: 편집(3) 저장 · 주소 검사 · 조회(2)는 403 · 행 종류(clip)와 기사 구분(nk)이 섞이지 않음', [s1, s3, s4, cl]); }
/* 시연 자료 */
const [sd] = await call(MK, 'POST', 'admin/seed', {}), [, Lc] = await call(MK, 'GET', 'mk/list?kind=camp'), [, Lt] = await call(MK, 'GET', 'mk/list?kind=cont'), [, La] = await call(MK, 'GET', 'mk/list?kind=all'), dm = Lc.rows.filter(x => x.demo).length + Lt.rows.filter(x => x.demo).length, K = {}; La.rows.filter(x => x.demo).forEach(x => K[x.kind] = (K[x.kind] || 0) + 1);
const [us] = await call(MK, 'POST', 'admin/unseed', {}), left = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE demo=1`).get().n, mine = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE demo=0 AND kind='camp'`).get().n;
ck(sd === 200 && dm === 34 && Lc.rows.some(x => x.st === 'run') && Lt.rows.some(x => x.st === 'req') && K.bud === 8 && (K.exp || 0) >= (new Date(Date.now() + 9 * 3600e3).getUTCMonth() >= 3 ? 11 : 0) /* 집행은 올해 1월부터 오늘까지라 연초에는 없을 수 있음 */ && K.ptn === 8 && K.pp > 30 /* 제휴 기간이 끝난 곳이 있어 날짜에 따라 39 ~ 56건 */ && K.voc === 60 && K.nps === 12 && us === 200 && left === 0 && mine === 1, '시연: 가상 캠페인 14 · 콘텐츠 20 · 예산 8 · 집행 · 제휴 8 · 실적 · 고객의 소리 60 · NPS 12 → 빼기로 모두 지움(직접 만든 캠페인은 남음)', [sd, dm, K, us, left, mine]);
/* 3.97.2 마케팅 가상 자료만 넣기 — 자료가 하나도 없을 때만, 관리(4) 이상 */
{ const [e1] = await call(MK, 'POST', 'mk/seed', {});   /* 일반 자료(demo=0)가 남아 있으면 409 */
  sq.prepare(`DELETE FROM mk_rows`).run();
  const [e2] = await call(MW, 'POST', 'mk/seed', {}), [e3] = await call(MK, 'POST', 'mk/seed', {}), n3 = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE demo=1`).get().n, [e4] = await call(MK, 'POST', 'mk/seed', {});
  ck(e1 === 409 && e2 === 404 && e3 === 200 && n3 > 150 && e4 === 409, '마케팅 가상 자료 등록: 자료가 있으면 409 · 편집(3)은 불가 · 비었을 때만 넣음 · 두 번째는 409', [e1, e2, e3, n3, e4]); }
/* W540-29 · 32 · 33 · 34 · 43 · 44 · 45 */
{ const U = id => (sq.prepare(`SELECT u FROM mk_rows WHERE id=?`).get(id) || {}).u, wait = () => new Promise(r => setTimeout(r, 5));
  const [, c] = await call(MW, 'POST', 'mk/save', { kind: 'cont', data: { ttl: '본문 1', ck: 'pr', d: '2027-02-01', body: '본문 1' } }); await wait();
  const u0 = U(c.id), [e1] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id: c.id, u: u0, data: { ttl: '본문 4', ck: 'pr', d: '2027-02-01', body: '본문 4' } }), [q1, qj] = await call(MW, 'POST', 'mk/st', { id: c.id, st: 'req', u: u0 }), b4 = JSON.parse(sq.prepare(`SELECT data FROM mk_rows WHERE id=?`).get(c.id).data).body;
  const [nv] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id: c.id, data: { ttl: 'x', ck: 'pr', d: '2027-02-01' } });
  ck(e1 === 200 && q1 === 409 && /변경되었습니다/.test(qj.err) && b4 === '본문 4' && nv === 409, 'W540-32 · 43: 옛 판으로 결재 요청 409(수정한 본문 유지) · 판 없이 수정 409', [e1, q1, b4, nv]);
  await wait(); const [q2] = await call(MW, 'POST', 'mk/st', { id: c.id, st: 'req', u: U(c.id) }), seen = U(c.id); await wait();
  await call(MW, 'POST', 'mk/st', { id: c.id, st: 'draft', u: seen }); await wait(); await call(MW, 'POST', 'mk/save', { kind: 'cont', id: c.id, u: U(c.id), data: { ttl: '본문 3', ck: 'pr', d: '2027-02-01', body: '본문 3' } }); await wait(); await call(MW, 'POST', 'mk/st', { id: c.id, st: 'req', u: U(c.id) });
  const [a1, aj] = await call(MA, 'POST', 'mk/st', { id: c.id, st: 'ok', u: seen }), stNow = sq.prepare(`SELECT st FROM mk_rows WHERE id=?`).get(c.id).st, [a2] = await call(MA, 'POST', 'mk/st', { id: c.id, st: 'ok', u: U(c.id) });
  ck(q2 === 200 && a1 === 409 && /최신 본문/.test(aj.err) && stNow === 'req' && a2 === 200, 'W540-33: 승인자가 본 판과 다르면 승인 409 → 최신 판으로 다시 승인', [q2, a1, stNow, a2]);
  const [, bd] = await call(MW, 'POST', 'mk/save', { kind: 'bud', data: { yr: 2026, cat: 'online', nm: '검색 광고', plan: 1000000 } }), [x1, xj] = await call(MW, 'POST', 'mk/save', { kind: 'exp', data: { bud: bd.id, d: '2027-01-02', amt: 70000 } }), [x2] = await call(MW, 'POST', 'mk/save', { kind: 'exp', data: { bud: bd.id, d: '2026-12-28', amt: 70000 } });
  ck(x1 === 400 && /예산 연도/.test(xj.err) && x2 === 200, 'W540-34: 2026년 예산에 2027년 집행 400 · 해당 연도 집행은 200', [x1, xj.err, x2]);
  const [, pt] = await call(MW, 'POST', 'mk/save', { kind: 'ptn', data: { ck: 'card', nm: '가상 카드', d0: '2026-01-01', d1: '2027-12-31' } }), P2 = await Promise.all([call(MW, 'POST', 'mk/save', { kind: 'pp', data: { ptn: pt.id, ym: '2026-11', n: 3 } }), call(MW, 'POST', 'mk/save', { kind: 'pp', data: { ptn: pt.id, ym: '2026-11', n: 4 } })]), npp = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE kind='pp' AND json_extract(data, '$.ptn')=? AND d0='2026-11-01'`).get(pt.id).n;
  ck(P2.filter(x => x[0] === 200).length === 1 && npp === 1, 'W540-44: 같은 제휴사 · 같은 달 실적 동시 등록 → 하나만', [P2.map(x => x[0]), npp]);
  const [, b2] = await call(MW, 'POST', 'mk/save', { kind: 'bud', data: { yr: 2026, cat: 'sns', nm: '삭제 경합', plan: 10 } }), R3 = await Promise.all([call(MW, 'POST', 'mk/del', { id: b2.id }), call(MW, 'POST', 'mk/save', { kind: 'exp', data: { bud: b2.id, d: '2026-05-01', amt: 5 } })]), orphan = sq.prepare(`SELECT COUNT(*) n FROM mk_rows x WHERE kind='exp' AND NOT EXISTS (SELECT 1 FROM mk_rows b WHERE b.id=json_extract(x.data, '$.bud'))`).get().n;
  ck(orphan === 0, 'W540-45: 예산 삭제와 집행 등록이 겹쳐도 연결 끊긴 집행 없음', [R3.map(x => x[0]), orphan]);
  const [, L] = await call(MV, 'GET', 'mk/list?kind=all');
  ck(L.cnt && L.cnt.bud >= 1 && Array.isArray(L.cut) && L.lim === 2000 && L.esum && L.esum[bd.id] === 70000, 'W540-29: 전체 목록에 종류별 건수 · 잘린 종류 · 예산 집행 서버 합계', [L.cnt, L.cut, L.esum && L.esum[bd.id]]);
  { const x = sq.prepare(`SELECT id, data FROM mk_rows WHERE kind='exp' AND json_extract(data, '$.bud')=? LIMIT 1`).get(bd.id), dd = JSON.parse(x.data); dd.d = '2027-01-05'; dd.amt = 30000; sq.prepare(`INSERT INTO mk_rows(id, kind, st, data, by_uid, t, u, d0) SELECT 'oldmis1', kind, st, ?, by_uid, t, u, '2027-01-05' FROM mk_rows WHERE id=?`).run(JSON.stringify(dd), x.id);
    const [, L2] = await call(MV, 'GET', 'mk/list?kind=all'), e = (L2.eyr || []).find(z => z.id === 'oldmis1');
    ck(L2.esum[bd.id] === 70000 && e && e.yr === 2026 && e.amt === 30000 && e.d === '2027-01-05', 'W540-34: 예전에 연결된 다른 해 집행(2027년 3만원)은 2026년 예산 합계에서 빼고 확인 목록(eyr)에', [L2.esum[bd.id], L2.eyr]);
    sq.prepare(`DELETE FROM mk_rows WHERE id='oldmis1'`).run(); }
  const ins = sq.prepare(`INSERT INTO mk_rows(id, kind, d0, d1, st, data, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?)`); sq.exec('BEGIN'); for (let i = 0; i < 2100; i++) ins.run('vz' + i, 'voc', '2030-01-01', '2030-01-01', 'open', '{"body":"x"}', 'x', 1, 1); sq.exec('COMMIT');
  const [, L2] = await call(MV, 'GET', 'mk/list?kind=all'), nB = L2.rows.filter(x => x.kind === 'bud').length;
  ck(L2.cut.includes('voc') && L2.rows.filter(x => x.kind === 'voc').length === 2000 && nB === L2.cnt.bud && nB >= 1, 'W540-29: 고객의 소리 2,100건이 있어도 예산 등 다른 종류는 모두 보이고 잘림을 알림', [L2.cut, nB, L2.cnt]); }
/* W540-36 · 40 */
{ const cb2 = { nm: '가을 특가', ck: 'sale', sd0: '2027-09-01', sd1: '2027-09-30', code: 'Fall' }, [k1, j1] = await call(MW, 'POST', 'mk/save', { kind: 'camp', data: cb2 }), [k2, j2] = await call(MW, 'POST', 'mk/save', { kind: 'camp', data: Object.assign({}, cb2, { nm: '다른 가을', code: 'FALL' }) });
  const c1 = JSON.parse(sq.prepare(`SELECT data FROM mk_rows WHERE id=?`).get(j1.id).data), [k3] = await call(MW, 'POST', 'mk/save', { kind: 'camp', id: j1.id, u: sq.prepare(`SELECT u FROM mk_rows WHERE id=?`).get(j1.id).u, data: Object.assign({}, cb2, { nm: '가을 특가(수정)' }) });
  ck(k1 === 200 && c1.code === 'fall' && k2 === 409 && /다른 캠페인/.test(j2.err) && k3 === 200, 'W540-36: 캠페인 코드 소문자로 저장 · 대소문자만 다른 중복 409 · 자기 자신 수정은 200', [k1, c1.code, k2, k3]);
  const [l1, lj] = await call(MW, 'POST', 'mk/save', { kind: 'clip', data: { ttl: 'Example news', link: 'https://example.com/en1', src: 'Ex', d: '2026-12-17', nk: 'ind', nid: 'en1', lang: 'en', t: '2026-12-17T01:00Z' } }), cd = JSON.parse(sq.prepare(`SELECT data FROM mk_rows WHERE id=?`).get(lj.id).data);
  ck(l1 === 200 && cd.lang === 'en' && cd.t === '2026-12-17T01:00Z', 'W540-40: 스크랩에 원래 언어 · 발행 시각 저장', cd); }
console.log(`\n== gapi_mk: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
