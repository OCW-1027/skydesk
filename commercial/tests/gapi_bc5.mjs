// node tests/gapi_bc5.mjs — 3.199.0 기획 · 운임 조사 · 판매 분석 · 시장 분석 설정 · 운송 · 경영 기록과 설정값: 읽기 범위 · 형식 · 지점 직원의 저장 · 전체 받기
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../server/garrula_api.js';
let OK = 0; const BAD = [];
const ck = (c, m, x) => { if (c) { OK++; console.log('ok   ' + m); } else { BAD.push(m); console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
const one = (db, s) => { const r = db.prepare(s).get(); return r ? Object.values(r)[0] : undefined; };
let HOOK = null;
function d1(db) {
  const st = { calls: 0 }, hit = () => { if (++st.calls > 50) throw Error('D1 limit'); };
  const stmt = (sql, a = []) => ({ sql, args: a, bind: (...v) => stmt(sql, v.map(x => x ?? null)), first() { hit(); return db.prepare(sql).get(...a) ?? null; },
    all() { hit(); if (a.length > 100) throw Error('D1 bind limit'); return { results: db.prepare(sql).all(...a) }; }, run(inner) { if (!inner) hit(); return { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } });
  return { st, GDB: { prepare: stmt, batch(list) { hit(); if (HOOK) { const h = HOOK; HOOK = null; h(); } db.exec('BEGIN'); try { const out = list.map(x => x.run(true)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } } };
}
async function req(db, path, o = {}) { const { GDB, st } = d1(db), origin = 'https://test.invalid', body = o.body; if (onRequest._t && onRequest._t.G) Object.assign(onRequest._t.G, { ok: 0, wait: 0 });
  const r = await onRequest({ request: new Request(origin + '/api/g/' + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { Origin: origin, 'X-G': '1', Cookie: o.cookie || '', 'Content-Type': 'application/json' } }), env: { GDB, SD_COMPANY: 'co-a' }, waitUntil() { } });
  const j = await r.json().catch(() => ({})); return { j, st, s: r.status, cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; }
const db = new DatabaseSync(':memory:'), rnd = () => crypto.randomUUID() + 'Aa1!';
const C = (await req(db, 'setup', { body: { lid: 'localtest', nm: '가상메이커', dept: '운항관리팀', pw: rnd() } })).cookie;
const P = (p, body = {}, c = C) => req(db, p, { cookie: c, body }), G = (p, c = C) => req(db, p, { cookie: c });
const n = (t, w = '') => one(db, `SELECT COUNT(*) FROM ${t} ${w}`), seq = () => +one(db, "SELECT v FROM bc_meta WHERE k='seq'");
async function user(lid, stn = '') { const a = await P('admin/users', { lid, nm: '가상' + lid, dept: '영업팀', role: 'E', stn }), id = a.j.user ? a.j.user.id : a.j.id, l = await req(db, 'login', { body: { lid, pw: a.j.tmp } }), pw = rnd(); await P('pw', { old: a.j.tmp, pw }, l.cookie); return { id, c: (await req(db, 'login', { body: { lid, pw } })).cookie }; }
const grant = (id, sys, lvl) => { db.prepare("DELETE FROM acl WHERE sys=? AND wk='u' AND who=?").run(sys, id); if (lvl) db.prepare("INSERT INTO acl(id, sys, wk, who, lvl, scope, depts, t) VALUES(?,?,'u',?,?,'all','[]',1)").run(crypto.randomUUID(), sys, id, lvl); };
const SC = { memo: 'ops', chx: 'ops', grp: 'com', tgt: 'com' };
const R = (kind, k, rv, body, o = {}) => Object.assign({ tb: 'rec', kind, k, sk: '', ym: '2027-01', scope: SC[kind], rv, body }, o);
const GRP = (o = {}) => Object.assign({ id: 'G1', ty: 'G', nm: '가상 <단체>', fn: 'VL201', fr: 'ICN', to: 'NRT', f: '2027-01-10', t: '2027-01-10', dow: '1234567', s: 20, ok: 0, tl: null, memo: '', ov: { '2027-01-10': { s: 18, ok: 1 } }, st: 'cnf', _u: 1, _by: '가상' }, o);
const CHX = (o = {}) => Object.assign({ id: 'X1', sn: '*', kind: 'C', fn: 'VL901', fr: 'ICN', to: 'CJJ', dep: 600, arr: 720, dow: '1234567', ty: 'B738', ef: '2027-01-12', et: '2027-01-12', src: 'U', cn: '가상 & 여행', cs: 180, cst: 'F', memo: '', fp: '', fcc: 0, stn: { CJJ: { n: '청주', z: 'Asia/Seoul', kr: 1 } }, _u: 1, _by: '가상' }, o);
await P('admin/bc/on'); let rid = 0;
const save = async (rows, c = C, o = {}) => { const s = (await G('bc/state', c)).j; return P('bc/save', Object.assign({ rid: 'r' + ++rid, live: 1, gen: s.gen, acl: s.acl, rows }, o), c); };
{ const a = await P('admin/bc/kind', { k: 'dsr', on: true }); ck(a.s === 409 && n('bc_meta', "WHERE k='rec_on'") === 0, 'R01 전 직원에게 적용하기 전에는 종류를 켤 수 없음', a.j); }
await P('admin/bc/live', { on: true, empty: true });
const A = await user('worker1'); for (const [s, l] of [['ops', 3], ['com', 3], ['rev', 0]]) grant(A.id, s, l);


const K5 = { apx: 'ops', rts: 'ops', rng: 'ops', slt: 'ops', far: 'com', fst: 'com', fsv: 'com', agy: 'com', rpm: 'com', cst: 'rev', rsc: 'com', mka: 'com', mkr: 'com', mkp: 'com', sop: 'stn', opx: 'stn', dsr: 'stn', irr: 'stn', srp: 'stn', rtk: 'ops', rtd: 'stn', org: 'rev', bdg: 'rev', stc: 'ops' };
const Z = (kind, k, rv, body, o = {}) => Object.assign({ tb: 'rec', kind, k, sk: '', ym: '', scope: K5[kind], rv, body }, o);
const row = async (kind, k, c = C) => (await P('bc/rows', { keys: [['rec', kind, k, '']] }, c)).j.rows[0];
{ const a = await save([Z('slt', 'S1', 0, { id: 'S1', ap: 'NRT' })], A.c); ck(a.s === 409 && a.j.kinds === 1, 'S01 켜지 않은 종류는 직원 저장 거절', a.j); }
for (const k in K5) { const r = await P('admin/bc/kind', { k, on: true }); if (r.s !== 200) ck(false, '켜기 ' + k, r.j); }
{ const s = (await G('bc/state', A.c)).j; ck(s.rk.split(',').length === 24 && s.sw === 1 && s.w === 1 && s.rr === 0, 'S02 24종류를 켬 · 상태에 운송 저장 표시', s); }
const OKR = [Z('apx', 'NRT', 0, { f: { ops: { v: '06:00 ~ 23:00 <야간 제한> & "예외"', u: 5, by: '가상' } }, src: 'AIP', chk: '2027-01-01', _u: 1, _by: '가상' }), Z('slt', 'S1', 0, { id: 'S1', sn: 'W26', ap: 'NRT', ad: 'A', fn: 'VL201', od: 'ICN', tm: 680, ot: null, dow: '1234567', st: 'K', h: 1, memo: '<메모>' }),
  Z('far', 'F1', 0, { id: 'F1', fr: 'ICN', to: 'NRT', d: '2027-02-01', cr: 'XA', p: 150000, cur: 'KRW', memo: '' }), Z('agy', 'A1', 0, { id: 'A1', ym: '2027-01', ag: '가상 & 여행', rt: 'ICN–NRT', pax: 40 }, { amt: '{"rev":9200000}' }), Z('mkr', 'XA|ICN-NRT', 0, { t: '가상 기종', s: 189 }), Z('mkp', '2026-10', 0, { n: 3 }),
  Z('dsr', 'NRT|2027-01-10', 0, { v: { i1: [3, 45000], i2: ['', ''] }, cur: 'JPY', rm: '카드 <오류>' }), Z('rtk', 'T1', 0, { id: 'T1', nm: '주간 보고', stn: 'NRT', cyc: 'W', dow: 1 }), Z('rtk', 'T2', 0, { id: 'T2', nm: '전 지점', stn: '*', cyc: 'M', dom: 'L' }), Z('rtk', 'T3', 0, { id: 'T3', nm: '후쿠오카', stn: 'FUK', cyc: 'D' })];
{ const a = await save(OKR), b = await save([Z('bdg', 'O1|2027|b', 0, { v: { pr: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, null] } }), Z('org', 'O1', 0, { nm: 'R&D팀', nx: [{ id: 'O2', r: 1 }], ord: 1 }), Z('cst', 'ICN–NRT|2027-01', 0, { id: 'x', v: 777123 }), Z('stc', 'mcl|2027-01', 0, { c: 1, at: 5 }, { scope: 'rev' }), Z('stc', 'cur|NRT', 0, { v: 'JPY' }, { scope: 'stn' }), Z('stc', 'skp', 0, { v: { ot: 15, codes: '11-19,31-39', b: { otp: [99, 98, 97, 95] } } })]);
  ck(a.s === 200 && b.s === 200 && (await row('apx', 'NRT')).d.body.f.ops.v.includes('<야간'), 'S03 종류마다 저장 · 자유롭게 쓰는 칸은 그대로', [a.j, b.j]); }
{ const f = JSON.stringify((await G('bc/full', A.c)).j), p = JSON.stringify((await G('bc/pull', A.c)).j), m = (await G('bc/full')).j.rows.map(r => r.key[1]);
  ck(!/9200000|777123|R&D|mcl\|/.test(f + p) && f.includes('"apx"') && f.includes('"agy"') && f.includes('cur|NRT') && ['apx', 'agy', 'bdg', 'org', 'stc', 'slt'].every(k => m.includes(k)), 'S04 전체 받기에 모든 종류(예약 기록보다 앞선 이름 포함) · 수입관리 권한이 없으면 매출 · 비용 · 예산 · 월 마감은 전달되지 않음', [m.length, f.length]); }
{ let after = '', all = [], g = null; for (let i = 0; i < 60; i++) { const r = (await G('bc/full?lim=3' + (g ? `&gen=${g.gen}&end=${g.end}&acl=${encodeURIComponent(g.acl)}` + (after ? '&after=' + encodeURIComponent(after) : '') : ''))).j; if (!r.ok) { all = r; break; } g = g || r; all.push(...r.rows.map(x => x.key.join('|'))); if (r.done) break; after = r.after; }
  ck(Array.isArray(all) && all.length === n('bc_rec') && new Set(all).size === all.length, 'S05 나눠 받아도 빠지거나 겹치는 행이 없음', [all.length, n('bc_rec'), all]); }
{ const q = seq(), v = (await row('slt', 'S1')).rv, big = 'x'.repeat(4001), T = [Z('slt', 'S1', v, { fn: '<b>' }), Z('slt', 'S1', v, { memo: big }), Z('slt', 'S1', v, { del: 1 }), Z('slt', 'S1', v, { u: 1 }), Z('slt', 'S1', v, [1]), Z('slt', 'S1', v, { ap: 'NRT' }, { scope: 'com' }), Z('slt', '<x>', 0, { ap: 'NRT' }), Z('slt', 'S1', v, { a: { b: { c: { d: { e: { f: { g: { h: 1 } } } } } } } }),
    Z('agy', 'A2', 0, { rev: 5 }), Z('agy', 'A2', 0, {}, { amt: '{"p":1}' }), Z('dsr', 'NRT|x', 0, { v: {} }, { amt: '{"rev":1}' }), Z('bdg', 'O1|2027|a', 0, { v: { pr: [1, 2] } }), Z('bdg', 'O1|2027|a', 0, { v: { pr: Array(12).fill('1') } }), Z('stc', 'acct', 0, { v: [] }), Z('stc', 'mcl|2027-02', 0, { c: 1 }), Z('org', '__proto__', 0, { nm: 'a' }), Z('irr', 'R1', 0, { st: 'NRT', ct: 'a', 'x<y': 1 })], S = [];
  for (const r of T) S.push((await save([r])).s); const pr = await P('bc/save', JSON.parse('{"rid":"pp","rows":[{"tb":"rec","kind":"slt","k":"S9","sk":"","ym":"","scope":"ops","rv":0,"body":{"__proto__":{"a":1}}}]}')); ck(S.every(s => s === 400) && pr.s === 400 && seq() === q, 'S06 형식 · 범위 · 금액이 틀리면 거절(쓰기 0)', [S, pr.s]); }
{ const v = async (k, id) => (await row(k, id)).rv, a = await save([Z('bdg', 'O1|2027|a', 0, { v: {} })], A.c), b = await save([Z('stc', 'mcl|2027-02', 0, { c: 1 }, { scope: 'rev' })], A.c), c = await save([Z('agy', 'A1', await v('agy', 'A1'), { id: 'A1', ym: '2027-01', ag: '가상', rt: 'ICN–NRT', pax: 41 })], A.c), d = await save([Z('agy', 'A1', await v('agy', 'A1'), undefined, { del: 1 })], A.c), e = await save([Z('stc', 'hm', 0, { v: { off: ['dc'] } })], A.c);
  ck(a.s === 403 && b.s === 403 && c.s === 200 && (await row('agy', 'A1')).d.amt === '{"rev":9200000}' && d.s === 403 && e.s === 200, 'S07 수입관리 권한이 없는 직원: 예산 · 월 마감 저장 거절, 여행사 인원 수정은 매출 유지', [a.s, b.s, c.s, d.s, e.s]); }
/* 지점 직원: 운항 읽기 + 담당 공항 */
{ const B = await user('station1', 'NRT'); grant(B.id, 'ops', 2); const s = (await G('bc/state', B.c)).j, v = async (k, id) => (await row(k, id)).rv;
  const y = [Z('dsr', 'NRT|2027-01-11', 0, { v: {}, cur: 'JPY' }), Z('irr', 'R1', 0, { st: 'NRT', d: '2027-01-11', ty: '지연 · 결항', ct: '<내용>', act: '' }), Z('sop', 'VL201|2027-01-11|ICN', 0, { dc: [['93', 20]], rm: 'a', to: 'NRT' }), Z('opx', 'VL202|2027-01-11|NRT', 0, { atd: 5, md: 1, to: 'ICN' }), Z('srp', 'NRT|M|2027-01-01', 0, { req: '메모' }), Z('rtd', 'T1|2027-01-11', 0, { id: 'T1', d: '2027-01-11', at: 5 }), Z('rtd', 'T2|2027-01-31', 0, { id: 'T2', at: 5 }), Z('stc', 'cur|NRT', await v('stc', 'cur|NRT'), { v: 'KRW' }, { scope: 'stn' })];
  const no = [Z('dsr', 'FUK|2027-01-11', 0, { v: {} }), Z('irr', 'R2', 0, { st: 'FUK', ct: 'a' }), Z('sop', 'VL301|2027-01-11|ICN', 0, { dc: [], rm: 'a', to: 'FUK' }), Z('rtd', 'T3|2027-01-11', 0, { id: 'T3', at: 5 }), Z('rtd', 'T9|2027-01-11', 0, { id: 'T9', at: 5 }), Z('stc', 'cur|FUK', 0, { v: 'JPY' }, { scope: 'stn' }), Z('rtk', 'T1', await v('rtk', 'T1'), { id: 'T1', nm: 'x', stn: 'NRT', cyc: 'W' }), Z('slt', 'S1', await v('slt', 'S1'), { id: 'S1', ap: 'NRT' }), Z('stc', 'skp', await v('stc', 'skp'), { v: {} }), { tb: 'inst', k: 'VL201|2027-01-11|ICN', rv: 0, d1: '2027-01-11', stn: 'ICN', t0: '', body: { fr: 'ICN', to: 'NRT' } }], S = [], N = [];
  for (const r of y) S.push((await save([r], B.c)).s); for (const r of no) N.push((await save([r], B.c)).s);
  ck(s.w === 0 && s.sw === 1 && S.every(x => x === 200) && N.every(x => x === 403), 'S08 운항 읽기만 있는 지점 직원: 담당 공항의 운송 기록만 저장', [s, S, N]);
  const irr = await v('irr', 'R1'), m1 = await save([Z('irr', 'R1', irr, { st: 'FUK', ct: 'a' })], B.c), m2 = await save([Z('irr', 'R1', irr, undefined, { del: 1 })], B.c), al = await save(y.slice(0, 1).concat(Z('rtd', 'T1|2027-01-18', 0, { id: 'T1', at: 5 }), Z('rtd', 'T3|2027-01-18', 0, { id: 'T3', at: 5 })).map((r, i) => i ? r : Object.assign(r, { k: 'NRT|2027-01-12' })), B.c);
  ck(m1.s === 403 && m2.s === 200 && al.s === 403 && !n('bc_rec', "WHERE k='NRT|2027-01-12'"), 'S09 다른 지점으로 옮길 수 없고 본인 지점 기록은 삭제 가능 · 하나라도 안 되면 모두 저장하지 않음', [m1.s, m2.s, al.s]);
  const E1 = await user('viewer1'); grant(E1.id, 'ops', 2); const e = (await G('bc/state', E1.c)).j, x = await save([Z('dsr', 'NRT|2027-01-20', 0, { v: {} })], E1.c); ck(e.sw === 0 && x.s === 403 && !/\.s$/.test(e.acl) && /\.s$/.test(s.acl), 'S10 담당 공항이 없는 읽기 계정은 저장할 수 없음', [e, x.s]); }
{ const a = await save([Z('rtk', 'T1', (await row('rtk', 'T1')).rv, undefined, { del: 1 })]), L = Array.from({ length: 10 }, (_, i) => Z('rtd', 'T2|2027-02-' + String(i + 10), 0, { id: 'T2', at: 5 })), b = await save(L); ck(a.s === 200 && b.s === 200 && b.st.calls <= 50, 'S11 한 요청 10행 · 조회 50회 안', [a.s, b.s, b.st.calls]); }
console.log(`${OK}개 통과` + (BAD.length ? ` · 실패 ${BAD.length}: ${BAD.join(' / ')}` : '')); process.exit(BAD.length ? 1 : 0);
