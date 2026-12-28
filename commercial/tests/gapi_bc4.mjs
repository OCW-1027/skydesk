// node tests/gapi_bc4.mjs — 3.197.0 영업 기록(메모 · 부정기편 · 단체 · 월 목표) 서버 저장: 종류 켜기 · 형식 · 금액 · 권한 · 담당 공항 · 편성 비교 일감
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
{ const a = await P('admin/bc/kind', { k: 'grp', on: true }); ck(a.s === 409 && n('bc_meta', "WHERE k='rec_on'") === 0, 'R01 전 직원에게 적용하기 전에는 종류를 켤 수 없음', a.j); }
await P('admin/bc/live', { on: true, empty: true });
const A = await user('worker1'); for (const [s, l] of [['ops', 3], ['com', 3], ['rev', 0]]) grant(A.id, s, l);

/* 1) 켜기 전 */
{ const a = await save([R('grp', 'G1', 0, GRP())], A.c), b = await save([R('grp', 'G1', 0, GRP(), { amt: '{"fare":100000}' })]);
  ck(a.s === 409 && a.j.kinds === 1 && a.j.rk === '' && b.s === 200, 'R02 켜지 않은 종류: 직원은 저장 거절(409 kinds), 메이커는 미리 등록 가능', [a.s, a.j, b.s, b.j]); }
{ const a = await P('admin/bc/kind', { k: 'grp', on: true }), b = await P('admin/bc/kind', { k: 'none', on: true }), c = await P('admin/bc/kind', { k: 'grp', on: true }, A.c), s = (await G('bc/state', A.c)).j, g = (await G('sync?ev=0&cv=')).j.bc;
  ck(a.s === 200 && a.j.rk === 'grp' && b.s === 400 && c.s === 403 && s.rk === 'grp' && s.cw === 1 && s.rr === 0 && s.mk === 0 && g.rk === 'grp', 'R03 메이커가 종류를 켬 · 상태와 동기화 신호에 표시 · 직원은 켤 수 없음', [a.j, b.s, c.s, s, g]);
  await P('admin/bc/kind', { k: 'chx', on: true }); await P('admin/bc/kind', { k: 'memo', on: true }); const d = await P('admin/bc/kind', { k: 'tgt', on: true }); ck(d.j.rk === 'chx,grp,memo,tgt' && n('audit', "WHERE act='bc_kind_on'") === 4, 'R04 네 종류 · 감사 기록', d.j); }

/* 2) 금액 */
const rowOf = async (c, k = 'G1', kind = 'grp') => (await P('bc/rows', { keys: [['rec', kind, k, '']] }, c)).j.rows[0];
{ const x = await rowOf(A.c), full = JSON.stringify((await G('bc/full', A.c)).j), pull = JSON.stringify((await G('bc/pull', A.c)).j), m = await rowOf(C);
  ck(!('amt' in x.d) && !full.includes('100000') && !pull.includes('100000') && m.d.amt === '{"fare":100000}', 'R05 매출 권한이 없는 직원에게는 금액이 어느 경로로도 전달되지 않음', [x, m]); }
{ const v = (await rowOf(C)).rv, a = await save([R('grp', 'G1', v, GRP({ s: 25 }))], A.c), m = await rowOf(C), b = await save([R('grp', 'G1', a.j.seq, GRP(), { amt: '{"fare":1}' })], A.c);
  ck(a.s === 200 && m.d.body.s === 25 && m.d.amt === '{"fare":100000}' && b.s === 403, 'R06 금액을 보내지 않고 다른 칸만 수정: 서버의 금액 유지 · 권한 없이 금액을 보내면 거절', [a.s, m.d, b.s]); }
{ const v = (await rowOf(C)).rv, q = seq(), T = [[GRP({ fare: 5 }), {}], [GRP({ irb: 5 }), {}], [GRP({ x: 'z' }), {}], [GRP(), { amt: '{"rev":1}' }], [GRP(), { amt: '{"fare":"1"}' }], [GRP(), { amt: '{}' }], [GRP(), { amt: '[1]' }], [GRP(), { scope: 'ops' }], [GRP(), { sk: 'a' }]], S = [];
  for (const [b, o] of T) S.push((await save([R('grp', 'G1', v, b, o)])).s); ck(S.every(s => s === 400) && seq() === q, 'R07 본문에 금액을 넣거나 금액 칸 · 읽기 범위가 틀리면 거절(쓰기 0)', S); }

/* 3) 형식 — 화면에 그대로 쓰이는 칸 */
{ const v = (await rowOf(C)).rv, q = seq(), T = [R('grp', 'G1', v, GRP({ fr: '<b>' })), R('grp', 'G1', v, GRP({ fn: 'VL"1' })), R('grp', 'G1', v, GRP({ s: '20' })), R('grp', 'G1', v, GRP({ ov: { '2027-01-10': { s: '<i>' } } })), R('grp', 'G1', v, GRP({ ov: { 'x"': { s: 1 } } })), R('grp', 'G1', v, GRP({ dow: '8' })), R('grp', 'G1', v, GRP({ st: "a'b" })), R('grp', 'G 1"', 0, GRP()),
    R('chx', 'X1', 0, CHX({ dep: 'a' })), R('chx', 'X1', 0, CHX({ kind: 'S' })), R('chx', 'X1', 0, CHX({ to: '' })), R('chx', 'X1', 0, CHX({ stn: { CJJ: { n: '<b>' } } })), R('memo', 'VL201|2027-01-10', 0, { m: 'a' }), R('memo', 'VL201|2027-01-10|ICN', 0, {}), R('memo', 'VL"|2027-01-10|ICN', 0, { m: 'a' }), R('tgt', 'ICN-NRT|2027-01', 0, { lf: 80 }), R('tgt', 'ICN–NRT|2027-01', 0, { lf: '80' }), R('tgt', 'ICN–NRT|2027-01', 0, { lf: 80, rev: 5 }), R('sales', 'F1', 0, {}, { scope: 'com' })], S = [];
  for (const r of T) S.push((await save([r])).s); ck(S.every(s => s === 400) && seq() === q, 'R08 형식이 틀린 기록은 거절(쓰기 0)', S); }
{ const a = await save([R('chx', 'X1', 0, CHX(), { amt: '{"camt":3000000}' }), R('memo', 'VL201|2027-01-10|ICN', 0, { m: '<메모> & "따옴표"', to: 'NRT', _u: 1, _by: '가상' }), R('tgt', 'ICN–NRT|2027-01', 0, { lf: 82.5, pax: 3000 }, { amt: '{"rev":9000000}' })]);
  ck(a.s === 200 && a.st.calls <= 50 && (await rowOf(A.c, 'X1', 'chx')).d.body.cn === '가상 & 여행' && !('amt' in (await rowOf(A.c, 'X1', 'chx')).d), 'R09 네 종류 저장 · 자유롭게 쓰는 칸은 그대로 · 부정기편 계약 금액도 매출 권한만', [a.s, a.j, a.st.calls]); }
{ const v = (await rowOf(C, 'ICN–NRT|2027-01', 'tgt')).rv, a = await save([R('tgt', 'ICN–NRT|2027-01', v, undefined, { del: 1 })], A.c), b = await save([R('tgt', 'ICN–NRT|2027-01', v, {})], A.c), m = await rowOf(C, 'ICN–NRT|2027-01', 'tgt');
  ck(a.s === 403 && b.s === 200 && m.d.amt === '{"rev":9000000}', 'R10 금액이 든 기록은 권한 없이 삭제할 수 없고, 다른 칸을 비워도 금액은 남음', [a.s, b.s, m]); }

/* 4) 편성 비교 일감: 부정기편만 */
{ db.exec("UPDATE bc_cmp SET st='done'"); const w = () => n('bc_cmp', "WHERE st='wait'"); await save([R('memo', 'VL202|2027-01-10|ICN', 0, { m: 'a' })]); const a = w(), v = (await rowOf(C, 'X1', 'chx')).rv; const b = await save([R('chx', 'X1', v, CHX({ dep: 610 }))]); ck(a === 0 && b.s === 200 && w() === 1 && one(db, "SELECT id FROM bc_cmp WHERE st='wait'") === '*', 'R11 부정기편이 바뀌면 전체 다시 비교, 메모는 비교 없음', [a, b.s, w()]); }

/* 5) 권한 범위 · 담당 공항 */
{ grant(A.id, 'com', 0); const f = (await G('bc/full', A.c)).j, a = await save([R('grp', 'G2', 0, GRP({ id: 'G2' }))], A.c), s = (await G('bc/state', A.c)).j; ck(f.ok && !f.rows.some(r => r.key[1] === 'grp' || r.key[1] === 'tgt') && f.rows.some(r => r.key[1] === 'memo') && a.s === 403 && s.cr === 0, 'R12 영업 권한이 없으면 단체 · 목표를 받지도 저장하지도 못함', [f.rows && f.rows.map(r => r.key), a.s]); grant(A.id, 'com', 3); }
{ const B = await user('worker2', 'NRT'); for (const s of ['ops', 'com']) grant(B.id, s, 3); const v = (await rowOf(C)).rv;
  const a = await save([R('grp', 'G1', v, GRP({ s: 30 }))], B.c), b = await save([R('grp', 'G3', 0, GRP({ id: 'G3', to: 'FUK' }))], B.c), c = await save([R('grp', 'G1', a.j.seq, GRP({ fr: 'GMP', to: 'CJU' }))], B.c), x = (await rowOf(C, 'X1', 'chx')).rv, d = await save([R('chx', 'X1', x, CHX({ to: 'NRT' }))], B.c);
  const e = await save([R('memo', 'VL201|2027-01-11|NRT', 0, { m: 'a', to: 'ICN' })], B.c), f = await save([R('memo', 'VL201|2027-01-12|ICN', 0, { m: 'a', to: 'FUK' })], B.c), g = await save([R('tgt', 'ICN–NRT|2027-02', 0, { lf: 80 }, { ym: '2027-02' })], B.c), h = await save([R('tgt', 'FUK–ICN|2027-02', 0, { lf: 80 }, { ym: '2027-02' })], B.c);
  ck([a, e, g].every(r => r.s === 200) && [b, c, d, f, h].every(r => r.s === 403), 'R13 담당 공항 계정: 출발 또는 도착이 담당 공항인 기록만(변경하기 전 · 후 모두)', [a, b, c, d, e, f, g, h].map(r => r.s)); }

/* 6) 판 · 재전송 · 저장하는 사이 해제 */
{ const v = (await rowOf(C)).rv, a = await save([R('grp', 'G1', v - 1, GRP({ s: 1 }))], A.c), b = await save([R('grp', 'G1', v, GRP({ s: 41 }))], A.c, { rid: 'same' }), c = await save([R('grp', 'G1', v, GRP({ s: 41 }))], A.c, { rid: 'same' });
  ck(a.s === 409 && a.j.conflict[0].rv === v && !('amt' in a.j.conflict[0]) && b.s === 200 && c.j.again && c.j.seq === b.j.seq, 'R14 옛 판은 거절하고 최신 값(금액 제외) · 같은 요청은 한 번만', [a.j, b.s, c.j]); }
{ const v = (await rowOf(C)).rv, q = seq(); HOOK = () => db.exec("UPDATE bc_meta SET v='chx,memo,tgt' WHERE k='rec_on'"); const a = await save([R('grp', 'G1', v, GRP({ s: 50 }))], A.c); ck(a.s === 409 && a.j.kinds === 1 && !a.j.rk.includes('grp') && seq() === q, 'R15 저장하는 사이 종류가 해제되면 쓰지 않음', a.j); }
{ const a = await P('admin/bc/kind', { k: 'memo', on: false }); ck(a.j.rk === 'chx,tgt' && n('bc_rec', "WHERE kind='memo' AND del=0") > 0 && n('audit', "WHERE act='bc_kind_off'") === 1, 'R16 해제해도 서버 자료는 남음', a.j); }
console.log(`\n== gapi_bc4: ${OK} ok / ${BAD.length} FAIL`, BAD); if (BAD.length) process.exit(1);
