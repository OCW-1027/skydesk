// 판 10: 근무 기록 · 달 마감 · 휴가 결재 연결 — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_wk.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_wk_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null, FAIL = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } if (FAIL && FAIL.n > 0 && FAIL.re.test(this.sql)) { FAIL.n--; throw new Error('시험용 실패'); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();   // 묶음은 한 번에 하나씩(D1의 batch처럼 서로 끼어들지 않음)
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); ck(st === 200 && j.me.mk === 1, '첫 관리자 = 메이커', [st, j.me && j.me.mk]);
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.lid = lid; return U; }
MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
/* 조직: 영업본부(본부장 H) — 영업기획팀(팀장 T · 직원 E1 · E2), 운항본부 — 객실팀(직원 C1). 재무팀(급여 담당 P1 · P2), 관리자 AD · AD2 */
const AD = await mkUser('ad', '시스템 관리자', '경영지원팀', 'A'), AD2 = await mkUser('ad2', '둘째 관리자', '경영지원팀', 'A'), H = await mkUser('h', '영업본부장', '영업본부'), Tm = await mkUser('t', '영업기획팀장', '영업기획팀'), E1 = await mkUser('e1', '직원 1', '영업기획팀'), E2 = await mkUser('e2', '직원 2', '영업기획팀'), C1 = await mkUser('c1', '객실 직원', '객실팀'), P1 = await mkUser('p1', '급여 책임자', '재무팀'), P2 = await mkUser('p2', '급여 담당', '재무팀'), V1 = await mkUser('v1', '조회 전용', '재무팀', 'V');
const t0 = Date.now(); for (const [nm, hq, head] of [['영업본부', '영업본부', H.id], ['영업기획팀', '영업본부', Tm.id], ['운항본부', '운항본부', ''], ['객실팀', '운항본부', ''], ['재무팀', '경영본부', ''], ['경영지원팀', '경영본부', '']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,?,0,?) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head`).run(nm, hq, head, t0);
for (const [U, hq] of [[H, '영업본부'], [Tm, '영업본부'], [E1, '영업본부'], [E2, '영업본부'], [C1, '운항본부'], [P1, '경영본부'], [P2, '경영본부'], [V1, '경영본부'], [AD, '경영본부'], [AD2, '경영본부'], [MK, '경영본부']]) sq.prepare(`UPDATE users SET hq=? WHERE id=?`).run(hq, U.id);
const row = U => sq.prepare(`SELECT * FROM users WHERE id=?`).get(U.id), G = (U, sys) => T.aclOf(GDB, row(U), sys), can = async (U, sys, need, tu) => T.aclCan(await G(U, sys), row(U), need, tu ? row(tu) : null);
const me = async U => (await call(U, 'GET', 'acl/me'))[1], aud = a => sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act=?`).get(a).n;

const HR1 = await mkUser('hr1', '근태 담당', '경영지원팀'), HRM = await mkUser('hrm', '인사 팀장', '경영지원팀'), CS = await mkUser('cs', '승무원 스케줄 담당', '객실팀'); for (const U of [HR1, HRM]) sq.prepare(`UPDATE users SET hq='경영본부' WHERE id=?`).run(U.id); sq.prepare(`UPDATE users SET hq='운항본부' WHERE id=?`).run(CS.id);
for (const [sys, lvl, U] of [['att', 3, HR1], ['att', 4, HRM], ['crew', 3, CS]]) { [st] = await call(AD, 'POST', 'acl', { sys, lvl, wk: 'u', who: U.id, scope: 'all' }); if (st !== 200) throw new Error('acl ' + sys); }
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: P1.id, scope: 'all' });
const TZ = 9 * 3600e3, nowD = new Date(Date.now() + TZ), PY = nowD.getUTCMonth() === 0 ? nowD.getUTCFullYear() - 1 : nowD.getUTCFullYear(), PM = nowD.getUTCMonth() === 0 ? 12 : nowD.getUTCMonth(), ym1 = `${PY}-${String(PM).padStart(2, '0')}`, ym0 = nowD.toISOString().slice(0, 7);
const at = (d, h, mi) => Date.UTC(PY, PM - 1, d, h, mi || 0) - TZ, H1 = 3600e3;   // 지난달 d일 h시(회사 시각)
const put = (U, src, rows) => call(U, 'POST', 'wk/duties', { src, rows }), get = (U, q) => call(U, 'GET', 'wk/duties?' + q), dr = id => sq.prepare(`SELECT * FROM wk_duties WHERE id=?`).get(id), all = `from=${at(1, 0)}&to=${at(28, 0) + 10 * 864e5}`;
/* 1. 넣기 · 권한 */
const F1 = { uid: C1.id, kind: 'flt', s: at(3, 6), e: at(3, 15, 30), comp: 'C1F1', ccExtra: 1, acType: 'a333', st: 'pub', legs: [{ fl: 'VL101', dep: at(3, 7), arr: at(3, 9, 30), from: 'gmp', to: 'CJU' }, { fl: 'VL102', dep: at(3, 10, 30), arr: at(3, 13), from: 'CJU', to: 'GMP' }, { fl: 'VL900', dep: at(3, 13, 30), arr: at(3, 15), from: 'GMP', to: 'PUS', dh: 1 }] };
[st, j] = await put(CS, 'crew', [F1, { uid: C1.id, kind: 'asb', s: at(4, 6), e: at(4, 12) }]); const f1 = j.ids && j.ids[0], f2 = j.ids && j.ids[1];
ck(st === 200 && j.ids.length === 2 && dr(f1).ft === 5 * H1 && dr(f1).ym === ym1 && dr(f1).src === 'crew' && JSON.parse(dr(f1).legs)[0].from === 'GMP' && dr(f1).ac_type === 'A333' && dr(f1).cc_extra === 1, '승무원 스케줄 담당: 비행 근무 넣기 — 승무시간은 서버가 계산(편승 구간 제외 5:00)', [st, j, f1 && dr(f1).ft]);
[st, j] = await put(HR1, 'shift', [{ uid: E1.id, kind: 'sh', s: at(3, 9), e: at(3, 20), ot: 120, night: 0, hol: 0 }, { uid: E1.id, kind: 'sh', s: at(7, 22), e: at(8, 7), ot: 0, night: 480, hol: 540 }, { uid: E2.id, kind: 'sh', s: at(3, 9), e: at(3, 18) }]); const h1 = j.ids && j.ids[0];
ck(st === 200 && j.ids.length === 3 && dr(h1).ot === 120, '근태 담당: 교대 근무(연장 · 야간 · 휴일 분)', [st, j]);
const [s1, j1] = await put(CS, 'shift', [{ uid: E1.id, kind: 'sh', s: at(5, 9), e: at(5, 18) }]), [s2] = await put(HR1, 'crew', [F1]), [s3] = await put(E1, 'shift', [{ uid: E1.id, kind: 'sh', s: at(5, 9), e: at(5, 18) }]), [s4] = await put(Tm, 'shift', [{ uid: E1.id, kind: 'sh', s: at(5, 9), e: at(5, 18) }]), [s5] = await put(CS, 'apv', [F1]);
ck(s1 === 400 && j1.bad.length === 1 && s2 === 400 && s3 === 400 && s4 === 400 && s5 === 400 && sq.prepare(`SELECT COUNT(*) n FROM wk_duties`).get().n === 5, '권한 없는 쓰기는 400(스케줄 담당 → 교대 근무, 근태 담당 → 승무 근무, 본인 · 부서장, 결재 줄 직접 쓰기)', [s1, s2, s3, s4, s5]);
const bad = []; for (const x of [{ kind: 'zz' }, { s: at(3, 9), e: at(3, 8) }, { e: at(3, 9) + 50 * 864e5 }, { kind: 'gnd', legs: F1.legs }, { legs: [{ dep: at(3, 9), arr: at(3, 8), from: 'GMP', to: 'CJU' }] }, { legs: [{ dep: at(3, 7), arr: at(3, 9), from: 'G', to: 'CJU' }] }, { ot: -5 }, { kind: 'lv', days: 1 }, { st: 'x' }, { as: at(3, 9), ae: at(3, 8) }]) { const [s] = await put(CS, 'crew', [Object.assign({}, F1, x)]); if (s !== 400) bad.push([s, x]); }
ck(bad.length === 0 && sq.prepare(`SELECT COUNT(*) n FROM wk_duties`).get().n === 5, '오류 줄 10가지는 400 · 한 줄이라도 틀리면 아무것도 저장하지 않음', bad);
[st] = await put(CS, 'crew', [F1, Object.assign({}, F1, { kind: 'zz' })]); ck(st === 400 && sq.prepare(`SELECT COUNT(*) n FROM wk_duties`).get().n === 5, '묶음 중 하나가 틀리면 전체 거절');
/* 2. 읽기: 볼 수 있는 사람의 줄만 */
[st, j] = await get(E1, all); const [, jc] = await get(C1, all), [, jt] = await get(Tm, all), [, jh] = await get(HR1, all), [, js] = await get(CS, all), [s6] = await get(E1, all + '&uid=' + C1.id), [, ja] = await get(AD, all), [s7] = await get(E1, 'from=1&to=2&x=' ), [s8] = await get(HR1, `from=${at(1, 0)}&to=${at(1, 0) + 500 * 864e5}`);
ck(j.rows.length === 2 && jc.rows.length === 1 && jc.rows[0].st !== 'plan' && jt.rows.length === 3 && jh.rows.length === 5 && js.rows.length === 5 && s6 === 404 && ja.rows.length === 0 && s8 === 400, '읽기: 본인 2(승무원 본인은 짜는 중인 근무를 보지 못함 — 판 11) · 부서장은 자기 부서 3 · 근태/스케줄 담당 전부 · 남의 것 404 · 시스템 관리자는 없음', [j.rows.length, jc.rows.length, jt.rows.length, jh.rows.length, js.rows.length, s6, ja.rows.length, s8]);
/* 3. 수정 · 지우기: 자기 src의 줄만 */
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { id: f1, as: at(3, 6, 10), ae: at(3, 16), st: 'done', legs: F1.legs.map((l, i) => Object.assign({}, l, i < 2 ? { adep: l.dep + 600e3, aarr: l.arr + 1800e3 } : {})) })]);
ck(st === 200 && j.ids[0] === f1 && dr(f1).aft === 5 * H1 + 40 * 60e3 && dr(f1).as_t === at(3, 6, 10) && dr(f1).st === 'done' && sq.prepare(`SELECT COUNT(*) n FROM wk_duties`).get().n === 5, '실적 넣기(같은 줄 수정): 실적 승무시간 5:40', [st, j, dr(f1).aft]);
[st, j] = await put(HR1, 'shift', [{ id: f2, uid: C1.id, kind: 'sh', s: at(4, 6), e: at(4, 12) }]); const [s9, j9] = await call(HR1, 'POST', 'wk/duties/del', { src: 'shift', ids: [f2] }), [s10, j10] = await call(E1, 'POST', 'wk/duties/del', { src: 'shift', ids: [h1] });
ck(st === 200 && j.skipped.length === 1 && dr(f2).kind === 'asb' && s9 === 200 && j9.n === 0 && !!dr(f2) && s10 === 404 && !!dr(h1), '남의 src 줄은 수정 · 지우기 안 됨 · 권한 없는 지우기 404', [st, j.skipped, s9, j9, s10]);
[st, j] = await call(CS, 'POST', 'wk/duties/del', { src: 'crew', ids: [f2] }); ck(st === 200 && j.n === 1 && !dr(f2), '자기 src 줄 지우기');
/* 4. 휴가 결재 → 근무 기록 */
const lv = async (U, from, to, kind, ap) => { const [s, r] = await call(U, 'POST', 'apv/docs', { form: 'f_leave', ttl: '휴가', body: { kind: kind || '연차', from, to, why: '' }, line: [{ kind: 'apv', uids: [(ap || Tm).id] }] }); if (s !== 200) throw new Error('draft ' + JSON.stringify(r)); return r.id; }, WDS = (() => { const o = [], HD = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25']; for (let d = 1; d <= 31; d++) { const t = new Date(Date.UTC(PY, PM - 1, d)); if (t.getUTCMonth() !== PM - 1) break; if ([0, 6].includes(t.getUTCDay()) || HD.includes(t.toISOString().slice(5, 10))) continue; o.push(d); } return o; })(),
  /* 2027-01-01: 휴가는 일하는 날에만 신청할 수 있어, 실행하는 달에 따라 시험 날짜가 주말 · 공휴일이 되면 실패했음 — 그 달의 일하는 날로 바꿔 씀(10 · 11일과 25 · 26일은 이어지는 이틀) */
  PAIR = i => { while (WDS[i + 1] !== WDS[i] + 1) i++; return i; }, WP1 = PAIR(5), WP2 = PAIR(14), DMAP = { 10: WDS[WP1], 11: WDS[WP1 + 1], 12: WDS[WP1 + 2], 14: WDS[WP1 + 3], 15: WDS[WP1 + 4], 16: WDS[WP1 + 5], 20: WDS[WP1 + 6], 25: WDS[WP2], 26: WDS[WP2 + 1] }, dd = d => `${PY}-${String(PM).padStart(2, '0')}-${String(DMAP[d]).padStart(2, '0')}`, lrow = id => sq.prepare(`SELECT * FROM wk_duties WHERE src='apv' AND ref=?`).all(id);
let L1 = await lv(E1, dd(10), dd(11)); ck(lrow(L1).length === 0, '결재 전에는 휴가 줄 없음'); [st] = await call(Tm, 'POST', `apv/docs/${L1}/act`, { act: 'ok', memo: '' });
let r1 = lrow(L1); ck(st === 200 && r1.length === 1 && r1[0].uid === E1.id && r1[0].kind === 'lv' && r1[0].days === 2 && r1[0].s === at(DMAP[10], 0) && r1[0].e === at(DMAP[11] + 1, 0) && r1[0].ym === ym1 && r1[0].late === 0, '휴가 결재가 끝나면 휴가 줄이 생김(2일 · 회사 시각 자정 기준)', r1);
await call(E1, 'GET', 'apv/docs/' + L1); await call(Tm, 'GET', 'apv/docs/' + L1); ck(lrow(L1).length === 1, '문서를 다시 열어도 한 줄');
let L2 = await lv(E2, dd(12), dd(12), '반차(오후)'); await call(Tm, 'POST', `apv/docs/${L2}/act`, { act: 'ok', memo: '' }); ck(lrow(L2).length === 1 && lrow(L2)[0].days === 0.5, '반차는 0.5일', lrow(L2));
let L3 = await lv(E2, dd(14), dd(15)); await call(Tm, 'POST', `apv/docs/${L3}/act`, { act: 'rej', memo: '일정 겹침' }); let L4 = await lv(E2, dd(16), dd(16)); await call(E2, 'POST', `apv/docs/${L4}/withdraw`); ck(lrow(L3).length === 0 && lrow(L4).length === 0, '반려 · 회수된 휴가는 줄이 생기지 않음');
let L5 = await lv(E1, dd(20), dd(20)); FAIL = { re: /INSERT INTO wk_duties/, n: 1 }; [st] = await call(Tm, 'POST', `apv/docs/${L5}/act`, { act: 'ok', memo: '' }); FAIL = null; const miss = lrow(L5).length; await call(E1, 'GET', 'apv/docs/' + L5);
ck(st === 200 && miss === 0 && lrow(L5).length === 1, '완료 때 휴가 줄 넣기가 실패해도 결재는 완료 · 문서를 열면 줄이 생김', [st, miss, lrow(L5).length]);
[st] = await put(HR1, 'att', [{ uid: E1.id, kind: 'lv', s: at(22, 0), e: at(23, 0), days: 1, note: '대체 휴무' }]); ck(st === 200, '근태 담당은 휴가 줄을 직접 넣을 수 있음');
/* 5. 달 마감 */
const [c1] = await call(HR1, 'POST', 'wk/close', { ym: ym1 }), [c2] = await call(HRM, 'POST', 'wk/close', { ym: ym0 }), [c3] = await call(HRM, 'POST', 'wk/close', { ym: '2026-13' }), [c4, j4] = await call(HRM, 'GET', 'wk/month?ym=' + ym1);
ck(c1 === 404 && c2 === 400 && c3 === 400 && j4.closed === 0 && j4.rows.length === 0, '마감은 att 4만 · 끝나지 않은 달 · 틀린 달 400 · 마감 전 집계는 비어 있음', [c1, c2, c3]);
await put(HR1, 'shift', [{ uid: E2.id, kind: 'sh', s: at(5, 9), e: at(5, 18), st: 'cancel', ot: 999 }]);
[st, j] = await call(HRM, 'POST', 'wk/close', { ym: ym1 }); const [c5] = await call(HRM, 'POST', 'wk/close', { ym: ym1 }), mrow = U => sq.prepare(`SELECT * FROM wk_month WHERE uid=? AND ym=?`).get(U.id, ym1), mc = mrow(C1), me1 = mrow(E1), me2 = mrow(E2);
ck(st === 200 && j.n === 3 && c5 === 409 && mc.ft === 5 * H1 + 40 * 60e3 && mc.duty === at(3, 16) - at(3, 6, 10) && me1.duty === 11 * H1 + 9 * H1 && me1.ot === 120 && me1.night === 480 && me1.hol === 540 && me1.lv === 4 && me2.lv === 0.5 && me2.ot === 0 && me2.duty === 9 * H1, '마감: 사람별 집계(실적이 있으면 실적 · 취소 줄 제외 · 휴가 일수) · 두 번째 마감은 409', [st, j, c5, mc, me1, me2]);
/* 마감 뒤: 그달에는 쓰기 · 수정 · 지우기 · 옮겨 넣기가 들어가지 않음 */
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { s: at(20, 6), e: at(20, 9), legs: [] })]); const [s11, j11] = await put(CS, 'crew', [Object.assign({}, F1, { id: f1, note: '마감 뒤 수정' })]), [s12, j12] = await call(CS, 'POST', 'wk/duties/del', { src: 'crew', ids: [f1] });
const NEXT = at(28, 0) + 6 * 864e5, [s13, j13] = await put(CS, 'crew', [Object.assign({}, F1, { id: f1, s: NEXT, e: NEXT + 3 * H1, legs: [] })]);
ck(st === 200 && j.ids.length === 0 && j.skipped.length === 1 && j11.skipped.length === 1 && dr(f1).note === '' && j12.n === 0 && !!dr(f1) && j13.skipped.length === 1 && dr(f1).ym === ym1, '마감된 달: 새 줄 · 수정 · 지우기 · 다른 달로 옮기기 모두 들어가지 않음', [j, j11, j12, j13]);
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { s: NEXT, e: NEXT + 3 * H1, legs: [] })]); ck(st === 200 && j.ids.length === 1 && dr(j.ids[0]).ym === ym0, '열려 있는 달에는 들어감'); const n0 = j.ids[0];
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { id: n0, legs: [] })]); ck(j.skipped.length === 1 && dr(n0).ym === ym0, '열린 달의 줄을 마감된 달로 옮기는 것도 안 됨', j);
/* 마감 뒤 승인된 휴가: 줄은 생기되 late 표시, 집계는 그대로. 다시 열고 마감하면 반영 */
sq.prepare(`UPDATE depts SET head=? WHERE nm='객실팀'`).run(CS.id); let L6 = await lv(C1, dd(25), dd(26), '연차', CS); [st] = await call(CS, 'POST', `apv/docs/${L6}/act`, { act: 'ok', memo: '' }); [, j] = await call(HRM, 'GET', 'wk/month?ym=' + ym1); const [, je] = await call(E1, 'GET', 'wk/month?ym=' + ym1);
ck(st === 200 && lrow(L6).length === 1 && lrow(L6)[0].late === 1 && j.closed === 1 && j.late === 1 && j.rows.length === 3 && mrow(C1).lv === 0 && je.rows.length === 1 && je.rows[0].uid === E1.id && je.late === 0, '마감 뒤 승인된 휴가: 줄 + 늦게 들어옴 표시 · 집계는 그대로 · 직원은 자기 집계만', [lrow(L6), j.late, je.rows.length]);
const [, jp1] = await call(P1, 'GET', 'wk/month?ym=' + ym1), [, jtm] = await call(Tm, 'GET', 'wk/month?ym=' + ym1); ck(jp1.rows.length === 3 && jtm.rows.length === 2, '급여 담당은 전원 · 부서장은 자기 부서의 집계', [jp1.rows.length, jtm.rows.length]);
const [r0] = await call(HR1, 'POST', 'wk/reopen', { ym: ym1 }); [st] = await call(HRM, 'POST', 'wk/reopen', { ym: ym1 }); const [r2] = await call(HRM, 'POST', 'wk/reopen', { ym: ym1 }); ck(r0 === 404 && st === 200 && r2 === 409 && aud('wk_reopen') === 1, '다시 열기는 att 4만 · 기록 남음 · 이미 열린 달은 409', [r0, st, r2]);
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { id: f1, note: '다시 연 뒤 수정' })]); ck(j.ids.length === 1 && dr(f1).note === '다시 연 뒤 수정', '다시 열면 수정할 수 있음');
[st, j] = await call(HRM, 'POST', 'wk/close', { ym: ym1 }); ck(st === 200 && mrow(C1).lv === 2 && lrow(L6)[0].late === 0 && sq.prepare(`SELECT COUNT(*) n FROM wk_month WHERE ym=?`).get(ym1).n === 3, '다시 마감: 늦게 들어온 휴가가 집계에 들어가고 표시가 풀림 · 집계가 겹쳐 생기지 않음', [mrow(C1), lrow(L6)[0].late]);
/* 달 경계: 회사 시각으로 가름 */
[st, j] = await put(CS, 'crew', [Object.assign({}, F1, { s: Date.UTC(2027, 0, 31, 16, 0), e: Date.UTC(2027, 0, 31, 20, 0), legs: [] }), Object.assign({}, F1, { s: Date.UTC(2027, 0, 31, 14, 0), e: Date.UTC(2027, 0, 31, 20, 0), legs: [] })]); ck(st === 200 && dr(j.ids[0]).ym === '2027-02' && dr(j.ids[1]).ym === '2027-01', '달은 근무가 시작한 회사 시각의 달(UTC 1/31 16:00 = 2/1 01:00)', j.ids.map(i => dr(i).ym));
[st, j] = await call(HRM, 'GET', 'wk/close'); ck(st === 200 && j.rows.length === 1 && j.rows[0].ym === ym1 && j.rows[0].st === 'closed' && j.rows[0].n === 3, '마감 목록', j.rows);
[st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 44, '표 판 23', j.ver);
/* 3.76.0 근무표 → 근태(wk/shift): 사번으로 찾기 · 없는 사람 · 권한 없음 · 다시 보내면 통째로 바뀜 · 시각 검사 · 마감 집계에 연장 · 야간 · 휴일 · 마감 뒤 409 */
{ const ymS = '2026-10', SX = await mkUser('sx1', '공항 교대 직원', '경영지원팀'), at = (d, h) => Date.UTC(2026, 9, d, h) - 9 * 3600e3; sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, st, u) VALUES(?, 'K9001', '2020-01-01', 'on', 1) ON CONFLICT(uid) DO UPDATE SET eno='K9001'`).run(SX.id);
  const day = (d, o) => Object.assign({ c: 'A', k: 'W', s: at(d, 22), e: at(d + 1, 7), ot: 0, night: 420, hol: 0 }, o || {}), rowsOf = () => sq.prepare(`SELECT ot, night, hol, kind, ref, src, st FROM wk_duties WHERE uid=? AND src='shift' AND ym=?`).all(SX.id, ymS);
  const [s1, j1] = await call(HR1, 'POST', 'wk/shift', { ym: ymS, stn: 'NRT', rows: [{ no: 'K9001', nm: '다른 이름', days: [day(5), day(6, { ot: 60 }), day(12, { k: 'T', hol: 540, night: 0, s: at(12, 9), e: at(12, 18) })] }, { no: 'X0000', nm: '없는 사람', days: [] }] }), r1 = rowsOf();
  const [s2, j2] = await call(E1, 'POST', 'wk/shift', { ym: ymS, stn: 'NRT', rows: [{ no: 'K9001', days: [day(5)] }] });
  const [s3, j3] = await call(HR1, 'POST', 'wk/shift', { ym: ymS, stn: 'NRT', rows: [{ no: 'K9001', days: [day(20, { s: at(40, 1) })] }] }), [s4] = await call(HR1, 'POST', 'wk/shift', { ym: '2026-13', stn: 'NRT', rows: [{ no: 'K9001', days: [] }] });
  ck(s1 === 200 && j1.sent.length === 1 && j1.sent[0].n === 3 && j1.miss.join() === '없는 사람 (X0000)' && r1.length === 3 && r1.every(x => x.ref === 'sf:NRT' && x.st === 'pub') && r1.some(x => x.kind === 'trn' && x.hol === 540) && s2 === 200 && j2.deny.length === 1 && s3 === 200 && j3.bad.length === 1 && rowsOf().length === 3 && s4 === 400, '근무표 → 근태: 사번으로 찾음 · 없는 사람 · 근태 권한 없으면 건너뜀 · 달 밖 시각은 그 사람만 거절(기존 유지) · 잘못된 달 400', [s1, j1, r1.length, s2, j2, s3, j3, s4]);
  const [s5, j5] = await call(HR1, 'POST', 'wk/shift', { ym: ymS, stn: 'NRT', rows: [{ no: 'K9001', days: [day(5, { ot: 30 }), day(6)] }] }), r5 = rowsOf();
  const [c1] = await call(HRM, 'POST', 'wk/close', { ym: ymS }), mw = sq.prepare(`SELECT ot, night, hol, duty FROM wk_month WHERE uid=? AND ym=?`).get(SX.id, ymS), [s6, j6] = await call(HR1, 'POST', 'wk/shift', { ym: ymS, stn: 'NRT', rows: [{ no: 'K9001', days: [day(5)] }] });
  ck(s5 === 200 && r5.length === 2 && c1 === 200 && mw && mw.ot === 30 && mw.night === 840 && mw.hol === 0 && mw.duty === 2 * 9 * 3600e3 && s6 === 409 && /마감/.test(j6.err), '다시 보내면 그 지점 그달 근무가 통째로 바뀜 · 마감 집계(wk_month)에 연장 30분 · 야간 840분 · 근무 18시간 → 급여 · 마감 뒤 409', [r5.length, c1, mw, s6]); }
/* 3.203.0 사번 대조(Ground 요청): 사번이 다르면 이름이 같아도 들어가지 않음 · 사번 없는 빈 목록은 처리 안 함 · 사번이 맞는 빈 목록은 이전에 보낸 줄만 삭제 */
{ const ym = '2026-07', A = await mkUser('sy1', '동명 직원', '경영지원팀'), at = (d, h) => Date.UTC(2026, 6, d, h) - 9 * 3600e3, day = d => ({ c: 'A', k: 'W', s: at(d, 9), e: at(d, 18), ot: 0, night: 0, hol: 0 }), send = (rows, stn = 'NRT') => call(HR1, 'POST', 'wk/shift', { ym, stn, rows }), n = (src = 'shift') => sq.prepare(`SELECT COUNT(*) n FROM wk_duties WHERE uid=? AND ym=? AND src=?`).get(A.id, ym, src).n;
  sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, st, u) VALUES(?, 'K9100', '2020-01-01', 'on', 1) ON CONFLICT(uid) DO UPDATE SET eno='K9100'`).run(A.id); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, ref, st, ym, by_uid, t, u) VALUES('wdman', ?, 'sh', ?, ?, 'att', '', 'pub', ?, 'x', 1, 1)`).run(A.id, at(20, 9), at(20, 18), ym);
  const [a1, b1] = await send([{ no: 'K9999', nm: '동명 직원', days: [day(1)] }]), n1 = n(); ck(a1 === 200 && b1.miss.join() === '동명 직원 (K9999)' && !b1.sent.length && n1 === 0, '사번이 다르면 이름이 같은 직원의 근태에 들어가지 않음', [b1, n1]);
  const [, b2] = await send([{ nm: '동명 직원', days: [day(1), day(2)] }]), n2 = n(), [, b3] = await send([{ nm: '동명 직원', days: [] }]), n3 = n(), [, b4] = await send([{ no: 'K9100', nm: '동명 직원', days: [] }], 'KIX'), n4 = n();
  ck(b2.sent[0].n === 2 && n2 === 2 && b3.miss.join() === '동명 직원' && n3 === 2 && !b4.sent.length && !b4.miss.length && n4 === 2, '사번 없는 직원은 이름으로 찾음 · 빈 목록은 처리 안 함 · 다른 지점의 빈 목록은 아무것도 삭제하지 않음', [b2, b3, b4, n4]);
  const [, b5] = await send([{ no: 'K9100', nm: '동명 직원', days: [] }]); ck(b5.sent.length === 1 && b5.sent[0].del === 1 && n() === 0 && n('att') === 1, '사번이 맞는 빈 목록: 이전에 보낸 줄만 삭제 · 직접 넣은 줄은 남음', [b5, n(), n('att')]); }
console.log(`\n== gapi_wk: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
