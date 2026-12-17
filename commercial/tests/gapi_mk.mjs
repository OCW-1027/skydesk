// 3.95.0 D2 홍보 · 마케팅 — 서버 시험. 실행: node tests/gapi_mk.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_mk_' + process.pid + '.mjs'; const SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
const { onRequest } = await import(tmp), T = onRequest._t, T0 = T;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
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
ck(u1 === 200 && u2 === 409 && c2.st === 'run' && c2.nm === '겨울 일본 특가(연장)' && d1 === 403, '캠페인 고치기 · 상태 진행 중 · 같은 판(u)으로 두 번째 저장 409 · 진행 중 캠페인은 편집(3)이 못 지움', [u1, u2, c2.st, c2.nm, d1]);
/* 콘텐츠: 작성 → 결재 요청 → 승인 → 게시 */
const cb = { ttl: '겨울 특가 SNS', ck: 'sns', d: '2027-01-06', tm: '19:00', ch: ['ig', 'x'], lang: ['ko', 'ja'], body: '본문', camp: sj.id, link: '' };
const tb = []; for (const x of [{ ttl: '' }, { d: '' }, { tm: '25:00' }, { ch: [] }, { link: 'ftp://x' }]) tb.push((await call(MW, 'POST', 'mk/save', { kind: 'cont', data: Object.assign({}, cb, x) }))[0]);
const [t1, tj] = await call(MW, 'POST', 'mk/save', { kind: 'cont', data: cb }), id = tj.id, stc = async (U, s, x) => (await call(U, 'POST', 'mk/st', Object.assign({ id, st: s }, x || {})));
const a = await stc(MW, 'ok'), r1 = await stc(MW, 'req'), [, Lx] = await call(MW, 'GET', 'mk/list?kind=cont'), cx = Lx.rows.find(x => x.id === id), [e1] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id, u: cx.u, data: cb });
const own = await stc(MW, 'ok'), rj0 = await stc(MA, 'rej'), rj = await stc(MA, 'rej', { why: '문구 확인' }), [, Ly] = await call(MW, 'GET', 'mk/list?kind=cont'), cy = Ly.rows.find(x => x.id === id);
ck(tb.every(v => v === 400) && t1 === 200 && a[0] === 409 && r1[0] === 200 && e1 === 409 && own[0] === 403 && rj0[0] === 400 && rj[0] === 200 && cy.st === 'rej' && cy.rejWhy === '문구 확인' && cy.okNm === '마케팅 팀장',
  '콘텐츠: 검사 400 · 작성 중에 승인 409 · 결재 요청 · 요청 중 고치기 409 · 편집(3)은 승인 403 · 반려 사유 필수 · 반려 기록', [tb, t1, a, r1[0], e1, own, rj0, rj[0], cy.st, cy.rejWhy, cy.okNm]);
const [e2] = await call(MW, 'POST', 'mk/save', { kind: 'cont', id, u: cy.u, data: Object.assign({}, cb, { ttl: '겨울 특가 SNS(수정)' }) }), r2 = await stc(MW, 'req'), ok = await stc(MA, 'ok'), p0 = await stc(MW, 'pub', { link: 'javascript:x' }), p1 = await stc(MW, 'pub', { link: 'https://example.com/p/1' }), p2 = await stc(MW, 'draft');
const [, Lz] = await call(MV, 'GET', 'mk/list?kind=cont'), cz = Lz.rows.find(x => x.id === id), [dd] = await call(MW, 'POST', 'mk/del', { id }), [da] = await call(MA, 'POST', 'mk/del', { id });
ck(e2 === 200 && r2[0] === 200 && ok[0] === 200 && p0[0] === 400 && p1[0] === 200 && p2[0] === 409 && cz.st === 'pub' && cz.link === 'https://example.com/p/1' && cz.pubT > 0 && !cz.rejWhy && dd === 403 && da === 200,
  '반려 뒤 고쳐 다시 요청 → 관리(4) 승인 → 게시(주소 검사) · 게시 뒤 되돌리기 409 · 게시된 것은 관리(4)만 지움', [e2, r2[0], ok[0], p0[0], p1[0], p2[0], cz.st, cz.link, dd, da]);
const aud = sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act LIKE 'mk_%'`).get().n;
ck(aud >= 8, '감사 기록: 추가 · 고치기 · 상태 · 삭제', aud);
/* 시연 자료 */
const [sd] = await call(MK, 'POST', 'admin/seed', {}), [, Lc] = await call(MK, 'GET', 'mk/list?kind=camp'), [, Lt] = await call(MK, 'GET', 'mk/list?kind=cont'), dm = Lc.rows.filter(x => x.demo).length + Lt.rows.filter(x => x.demo).length;
const [us] = await call(MK, 'POST', 'admin/unseed', {}), left = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE demo=1`).get().n, mine = sq.prepare(`SELECT COUNT(*) n FROM mk_rows WHERE demo=0`).get().n;
ck(sd === 200 && dm === 13 && Lc.rows.some(x => x.st === 'run') && Lt.rows.some(x => x.st === 'req') && us === 200 && left === 0 && mine === 1, '시연: 가상 캠페인 6 · 콘텐츠 7 → 빼기로 모두 지움(직접 만든 캠페인은 남음)', [sd, dm, us, left, mine]);
console.log(`\n== gapi_mk: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
