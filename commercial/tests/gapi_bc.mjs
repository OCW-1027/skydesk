// node tests/gapi_bc.mjs — 판 34(바차트 서버 저장 1단계) · GPT 3.126.3 결과 4절 사례 01 ~ 14
// 로컬 SQLite. first/all/run 각 1회, batch 전체 1회로 세고 51번째를 거절한다.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { randomBytes, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../server/garrula_api.js';
import { onRequest as v1 } from '../server/garrula_api_v1.js';

let OK = 0; const BAD = [];
const ck = (c, m, x) => { if (c) { OK++; console.log('ok   ' + m); } else { BAD.push(m); console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const mem = () => new DatabaseSync(':memory:');
const one = (db, s) => { const r = db.prepare(s).get(); return r ? Object.values(r)[0] : undefined; };
const ver = db => one(db, "SELECT v FROM meta WHERE k='ver'");
const BC_T = ['bc_meta', 'bc_pub', 'bc_base', 'bc_inst', 'bc_block', 'bc_rec', 'bc_fid', 'bc_log', 'bc_req', 'bc_cmp', 'bc_cmp_done', 'bc_snap'];
const BC_I = ['bc_inst_d', 'bc_inst_d0', 'bc_block_ts', 'bc_rec_ym', 'bc_fid_r', 'bc_req_exp', 'bc_cmp_st', 'bc_cmp_rt'];
const names = (db, type) => db.prepare(`SELECT name FROM sqlite_master WHERE type=? AND name GLOB 'bc_*' AND name NOT GLOB 'sqlite_*' ORDER BY name`).all(type).map(r => r.name);

/* 모의 D1: fail(sql) → true면 그 문장에서 오류(배치는 통째로 원복) */
function d1(db, o = {}) {
  const st = { calls: 0, writes: [], cuts: [0] };
  const hit = sql => { if (++st.calls > (o.limit || 50)) throw Error('D1 limit'); if (o.fail && o.fail(sql, st)) throw Error('injected'); };
  const stmt = (sql, a = []) => ({ sql, args: a, bind: (...v) => stmt(sql, v.map(x => x ?? null)),
    first() { hit(sql); return db.prepare(sql).get(...a) ?? null; },
    all() { hit(sql); return { results: db.prepare(sql).all(...a) }; },
    run(inner) { if (!inner) hit(sql); if (/^\s*(SELECT|WITH)\b/i.test(sql)) return { results: db.prepare(sql).all(...a), meta: { changes: 0 } }; const r = db.prepare(sql).run(...a); st.writes.push({ sql, a }); return { meta: { changes: r.changes } }; } });
  const GDB = { prepare: stmt, batch(list) { hit(list.map(x => x.sql).join('\n')); db.exec('BEGIN'); const w0 = st.writes.length;
    try { const out = list.map(x => { if (o.failIn && o.failIn(x.sql, st)) throw Error('injected in batch'); return x.run(true); }); db.exec('COMMIT'); st.cuts.push(st.writes.length); return out; }
    catch (e) { db.exec('ROLLBACK'); st.writes.length = w0; throw e; } } };
  return { GDB, st };
}
async function req(db, path, o = {}) {
  const { GDB, st } = d1(db, o);
  if (onRequest._t && onRequest._t.G && !o.keepG) Object.assign(onRequest._t.G, { ok: 0, wait: 0 });
  const origin = 'https://test.invalid', body = o.body;
  const request = new Request(origin + '/api/g/' + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
    headers: { Origin: origin, 'X-G': '1', Cookie: o.cookie || '', 'Content-Type': 'application/json' } });
  const r = await onRequest({ request, env: Object.assign({ GDB }, o.env || {}), waitUntil() { } });
  const j = await r.json().catch(() => ({}));
  return { r, j, st, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
}

/* 01 — 빈 DB · 판 33 · 판 34 문장 0 ~ 전체 중단 뒤 재요청: 요청마다 50회 이내, 자료 보존, 구조 확인 후에만 판 34 */
{
  const db = mem(), a = await req(db, 'cfg');
  ck(a.r.status === 200 && a.j.ver === 44 && ver(db) === '44' && a.st.calls <= 50, '01 빈 DB 첫 요청 → 판 34 · 50회 이내', [a.r.status, a.j.ver, ver(db), a.st.calls]);
  ck(names(db, 'table').join() === [...BC_T].sort().join() && names(db, 'index').join() === [...BC_I].sort().join(), '01 bc_* 표 12개 · 색인 8개', [names(db, 'table'), names(db, 'index')]);
  ck(one(db, 'SELECT COUNT(*) FROM bc_meta') === 0 && one(db, "SELECT COUNT(*) FROM sqlite_master WHERE name GLOB 'bc_*' AND sql LIKE '%WHERE%'") === 0, '01 1단계는 표만(bc_meta 비어 있음 · 부분 색인 없음)');
  // 판 33 DB(옛 서버 1 → 현재 서버로 판 33까지 만든 후 판을 33으로 되돌리고 bc_* 지움)
  const base = mem(); await req(base, 'cfg'); base.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'; INSERT INTO users(id,nm) VALUES('keep','보존')");
  const b = await req(base, 'cfg'), steady = (await req(base, 'cfg')).st.calls;   // 판 34가 된 후 같은 요청의 호출 수와 비교
  ck(b.j.ver === 44 && ver(base) === '44' && b.st.calls - steady <= 14 && b.st.calls <= 50 && one(base, "SELECT nm FROM users WHERE id='keep'") === '보존', `01 판 33 → 34 전용 경로: 이전 몫 ${b.st.calls - steady}회(14회 이내 — 판 35 ~ 38 몫 포함) · 전체 ${b.st.calls}회 · 기존 자료 보존`, [b.st.calls, steady, ver(base)]);
  // 판 34 문장 k개까지만 만든 상태(중단)에서 재요청 — 0 ~ 전체
  const { BC_N } = { BC_N: 20 }; let peak = 0, allOk = true;
  for (let k = 0; k <= BC_N; k++) {
    const d = mem(); await req(d, 'cfg'); const sqls = d.prepare(`SELECT sql FROM sqlite_master WHERE name GLOB 'bc_*' AND sql IS NOT NULL ORDER BY rowid`).all().map(r => r.sql);
    d.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'; INSERT INTO users(id,nm) VALUES('keep','보존')");
    for (const q of sqls.slice(0, k)) d.exec(q);
    const x = await req(d, 'cfg'); peak = Math.max(peak, x.st.calls);
    if (!(x.j.ver === 44 && ver(d) === '44' && names(d, 'table').length === 12 && names(d, 'index').length === 8 && one(d, "SELECT nm FROM users WHERE id='keep'") === '보존')) { allOk = false; console.log('  k', k, x.j, ver(d)); }
    d.close();
  }
  ck(allOk && peak <= 50, `01 판 34 문장 0 ~ ${BC_N}개 적용 뒤 중단 → 재요청마다 판 34 · 자료 보존 · 최대 ${peak}회`, peak);
  // 옛 서버(판 1)에서 시작해도 한 요청 안에 판 34(호출 제한 적용)
  const old = mem(); { const { GDB } = d1(old, { limit: Infinity }); await v1({ request: new Request('https://test.invalid/api/g/cfg'), env: { GDB } }); }
  const c = await req(old, 'cfg');
  ck(c.st.calls <= 50 && c.j.ver === 44 && ver(old) === '44' && names(old, 'table').length === 12, '01 판 1 DB → 판 34(옛 이전 + 전용 경로)', [c.j.ver, ver(old)]);
}

/* 02 — 생성 · 확인 조회 실패, 잘못된 색인 · 표 정의: 판을 올리지 않고 1분 후 재시도, 정상 재시작 때 불필요한 삭제 0 */
{
  const mk33 = async () => { const d = mem(); await req(d, 'cfg'); d.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'"); return d; };
  { const d = await mk33(); const x = await req(d, 'cfg', { fail: sql => /CREATE TABLE IF NOT EXISTS bc_meta/.test(sql) });
    let tried = 0; const y = await req(d, 'cfg', { keepG: true, fail: sql => { if (/bc_meta/.test(sql)) tried++; return false; } }), wait = onRequest._t.G.wait;
    ck(ver(d) === '33' && names(d, 'table').length === 0 && wait > Date.now() + 50e3 && tried === 0, '02 생성 batch 실패 → 판 33 유지 · bc 표 0 · 1분 동안 다시 시도 안 함', [ver(d), names(d, 'table').length, tried]);
    const z = await req(d, 'cfg'); ck(ver(d) === '44' && names(d, 'table').length === 12, '02 1분 후 다시 → 판 34', ver(d)); }
  { const d = await mk33(); await req(d, 'cfg', { fail: sql => /FROM sqlite_master WHERE type IN \('table','index'\) AND \(name GLOB 'bc_\*'/.test(sql) });
    ck(ver(d) === '33' && names(d, 'table').length === 12, '02 구조 확인 조회 실패 → 표는 생겨도 판 33 유지', [ver(d), names(d, 'table').length]);
    const drops = []; await req(d, 'cfg', { fail: sql => { if (/\bDROP\s+(TABLE|INDEX)/i.test(sql)) drops.push(sql); return false; } });
    ck(ver(d) === '44' && drops.length === 0, '02 정상 재시작 → 판 34 · 지우는 문장 0', drops); }
  { const d = await mk33(); d.exec("CREATE TABLE bc_rec(kind TEXT NOT NULL CHECK(kind<>''), k TEXT NOT NULL CHECK(k<>''), sk TEXT NOT NULL DEFAULT '', rv INTEGER NOT NULL, ym TEXT NOT NULL DEFAULT '', scope TEXT NOT NULL CHECK(scope<>''), body TEXT NOT NULL, amt TEXT NOT NULL DEFAULT '', amt_v INTEGER NOT NULL DEFAULT 0, key_v INTEGER NOT NULL DEFAULT 0, edit_id TEXT NOT NULL DEFAULT '', del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, orig_by TEXT NOT NULL DEFAULT '', srv_t INTEGER NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(kind, k, sk)); CREATE INDEX bc_rec_ym ON bc_rec(ym, kind); CREATE INDEX bc_cmp_st ON bc_rec(kind) /* 다른 표 */;");
    await req(d, 'cfg'); const r1 = one(d, "SELECT sql FROM sqlite_master WHERE name='bc_rec_ym'"), r2 = one(d, "SELECT tbl_name FROM sqlite_master WHERE name='bc_cmp_st'");
    ck(ver(d) === '44' && /bc_rec\s*\(\s*kind\s*,\s*ym\s*\)/i.test(r1) && r2 === 'bc_cmp', '02 같은 이름 다른 색인(열 순서 · 다른 표)은 다시 만든 후 판 34', [ver(d), r1, r2]); }
  { const d = await mk33(); d.exec("CREATE TABLE bc_req(gen INTEGER NOT NULL, uid TEXT NOT NULL, rid TEXT NOT NULL, h TEXT NOT NULL, seq INTEGER, res TEXT NOT NULL, exp INTEGER NOT NULL, PRIMARY KEY(gen, uid, rid)); INSERT INTO bc_req VALUES(1,'u','r','h',1,'{}',9)");
    await req(d, 'cfg'); ck(ver(d) === '33' && one(d, 'SELECT COUNT(*) FROM bc_req') === 1, '02 표 정의가 다르면(CHECK 빠짐) 지우지 않고 판 33에서 멈춤(자료 보호)', [ver(d)]); }
  { const d = await mk33(); d.exec(`CREATE TABLE bc_inst(fid TEXT PRIMARY KEY NOT NULL CHECK(fid<>''), rv INTEGER NOT NULL, d0 TEXT NOT NULL DEFAULT '', d1 TEXT NOT NULL DEFAULT '', stn0 TEXT NOT NULL DEFAULT '', stn TEXT NOT NULL DEFAULT '', t0 TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, srv_t INTEGER NOT NULL, seq INTEGER NOT NULL); CREATE INDEX bc_inst_d ON bc_inst(d1, stn) /* 주석 */ WHERE del=0;`);
    await req(d, 'cfg'); const r = one(d, "SELECT sql FROM sqlite_master WHERE name='bc_inst_d'");
    ck(ver(d) === '44' && !/WHERE/i.test(r), '02 주석이 낀 부분 색인 bc_inst_d → 전체 색인으로 다시 만든 후 판 34', [ver(d), r]); }
}

/* 03 · 04 — 로그인한 관리자로: 기능 꺼짐 404 · 회사 불일치 503 · 내보내기 목록 · 직접 지정 */
{
  const db = mem(); const s = await req(db, 'setup', { body: { lid: 'localtest', nm: '가상담당', dept: '영업기획팀', pw: crypto.randomUUID() + crypto.randomUUID().toUpperCase() } });
  const C = s.cookie; ck(s.r.status === 200 && !!C, '준비: 첫 관리자 · 로그인', s.r.status);
  const st = async (env) => (await req(db, 'bc/state', { cookie: C, env })).r.status;
  ck(await st({ SD_COMPANY: 'co-a' }) === 404, '03 기능 꺼짐(bc_meta on 없음) → 404');
  db.exec("INSERT INTO bc_meta(k,v) VALUES('on','1')");
  const w0 = one(db, 'SELECT COUNT(*) FROM bc_meta');
  ck(await st({ SD_COMPANY: 'co-a' }) === 503, '03 켬 · 회사 ID(bc_meta) 누락 → 열지 않음 503');
  db.exec("INSERT INTO bc_meta(k,v) VALUES('company_id','co-a'),('gen','1'),('seq','0'),('base_v','0'),('acl_v','0'),('fmt','1')");
  ck(await st({ SD_COMPANY: 'co-b' }) === 503 && await st({}) === 503, '03 회사 ID 불일치 · 사이트 설정 없음 → 503');
  const ok = await req(db, 'bc/state', { cookie: C, env: { SD_COMPANY: 'co-a' } });
  ck(ok.r.status === 200 && ok.j.gen === 1 && ok.j.seq === 0 && ok.j.fmt === 1 && one(db, 'SELECT COUNT(*) FROM bc_meta') === w0 + 6, '03 켬 · 회사 ID 일치 → 상태 조회만(쓰기 0)', ok.j);
  ck((await req(db, 'bc/state', { env: { SD_COMPANY: 'co-a' } })).r.status === 401, '03 로그인 안 하면 401');
  db.exec("DELETE FROM bc_meta WHERE k='on'");
  // 04: 빈 표 · 자료 있는 표 모두
  const L1 = (await req(db, 'admin/export', { cookie: C })).j;
  db.exec("INSERT INTO bc_rec(kind,k,rv,scope,body,by_uid,srv_t,seq) VALUES('sales','F1',1,'all','{}','u',1,1); INSERT INTO bc_log(gen,seq,ord,tb,k,rv,body,scope) VALUES(1,1,0,'bc_rec','[]',1,'{}','all')");
  const L2 = (await req(db, 'admin/export', { cookie: C })).j;
  const hasBc = L => (L.tables || []).some(x => x.t.startsWith('bc_'));
  ck(L1.ok && L2.ok && !hasBc(L1) && !hasBc(L2) && (L2.tables || []).some(x => x.t === 'users'), '04 회사 내보내기 목록에 bc_* 없음(빈 표 · 자료 있는 표)', [(L2.tables || []).length]);
  let all400 = true; for (const t of BC_T) { const x = await req(db, 'admin/export?t=' + t, { cookie: C }); if (x.r.status !== 400) { all400 = false; console.log('  ', t, x.r.status); } }
  ck(all400, '04 bc_* 12개 표 직접 지정 → 모두 400(다른 거절과 같은 방식)');
}


/* 05 ~ 07 · 10 ~ 14 — 저장 · 영수증 · 원복 · 한도 · 금액 항목 · 범위 이동 · 블록 겹침 · 이어 받기(GPT 3.126.3 결과 4절) */
async function bcEnv() {
  const db = mem(); const s = await req(db, 'setup', { body: { lid: 'localtest', nm: '가상담당', dept: '영업기획팀', pw: crypto.randomUUID() + crypto.randomUUID().toUpperCase() } });
  db.exec("INSERT INTO bc_meta(k,v) VALUES('on','1'),('company_id','co-a'),('gen','1'),('seq','0'),('base_v','0'),('acl_v','0'),('fmt','1'),('min_cur','0')");
  const uid = one(db, "SELECT id FROM users WHERE lid='localtest'"), C = s.cookie; db.exec(`UPDATE users SET mk=0 WHERE id='${uid}'`);   // 메이커는 모든 권한이라 권한 시험은 일반 관리자로
  const grant = (sys, lvl) => { db.exec(`DELETE FROM acl WHERE sys='${sys}' AND who='${uid}'`); if (lvl) db.exec(`INSERT INTO acl(id,sys,lvl,wk,who,scope,depts) VALUES('${sys}-${uid}','${sys}',${lvl},'u','${uid}','all','')`); };
  ['ops', 'com', 'rev'].forEach(x => grant(x, 3));
  const save = (rows, rid = crypto.randomUUID(), o = {}) => req(db, 'bc/save', Object.assign({ cookie: C, env: { SD_COMPANY: 'co-a' }, body: { rid, rows } }, o));
  const pull = (qs, o = {}) => req(db, 'bc/pull' + (qs ? '?' + qs : ''), Object.assign({ cookie: C, env: { SD_COMPANY: 'co-a' } }, o));
  const n = (t, w = '') => one(db, `SELECT COUNT(*) FROM ${t} ${w}`);
  const snap = () => JSON.stringify(['bc_inst', 'bc_block', 'bc_rec', 'bc_log', 'bc_req', 'bc_cmp'].map(t => n(t)).concat([one(db, "SELECT v FROM bc_meta WHERE k='seq'"), n('audit', "WHERE act='bc_save'")]));
  return { db, uid, C, grant, save, pull, n, snap };
}
const I = (k, rv, o = {}) => Object.assign({ tb: 'inst', k, rv, d1: '2027-01-10', stn: 'ICN', t0: 'HL8001', body: { st: 'ok' } }, o);
const Rc = (k, rv, o = {}) => Object.assign({ tb: 'rec', kind: 'sales', k, sk: '2027-01-03', rv, ym: '2027-01', scope: 'com', body: { pax: 10 } }, o);
const Bk = (k, rv, s, e, o = {}) => Object.assign({ tb: 'block', k, rv, kind: 'mx', tail: 'HL8001', s, e, body: {} }, o);
{ /* 05 영수증 */
  const T = await bcEnv(), a = await T.save([I('F1', 0)], 'r1');
  ck(a.r.status === 200 && a.j.seq === 1 && a.j.rows[0].rv === 1 && a.st.calls <= 50, `05 첫 저장 → 순번 1 · 행 판 1 (${a.st.calls}회)`, [a.r.status, a.j]);
  const s0 = T.snap(), b = await T.save([I('F1', 0)], 'r1');
  ck(b.r.status === 200 && b.j.again && b.j.seq === 1 && T.snap() === s0, '05 응답 유실 뒤 같은 rid 재전송 → 같은 결과 · 중복 기록 0', [b.j, s0, T.snap()]);
  const c = await T.save([I('F1', 0, { stn: 'GMP' })], 'r1');
  ck(c.r.status === 409 && T.snap() === s0, '05 같은 rid · 다른 내용 → 409 · 변화 0', [c.r.status, c.j]);
  T.grant('ops', 2); const d = await T.save([I('F1', 0)], 'r1');
  ck(d.r.status === 403 && T.snap() === s0, '05 권한 회수 뒤 같은 rid → 영수증보다 권한 먼저(403)', d.r.status); T.grant('ops', 3);
  T.db.exec("UPDATE bc_req SET exp=1"); const e = await T.save([I('F1', 0)], 'r1');
  ck(e.r.status === 409 && e.j.conflict && e.j.conflict[0].rv === 1 && T.n('bc_inst') === 1 && T.n('bc_log') === 1, '05 영수증 만료 후 같은 rid → 새로 대조(판 0 ≠ 1 → 409 · 최신값) · 중복 0', [e.r.status, e.j]);
  const f = await T.save([I('F1', 1, { stn: 'GMP' })], 'r1');
  ck(f.r.status === 200 && f.j.seq === 2 && T.n('bc_req') === 1 && one(T.db, "SELECT seq FROM bc_req") === 2, '05 만료된 번호를 새 내용으로 다시 쓰면 영수증도 새것으로', [f.r.status, f.j]);
}
{ /* 06 원복 */
  const T = await bcEnv(); await T.save([I('F1', 0)]);
  const s0 = T.snap(), a = await T.save([I('F2', 0), I('F1', 0)]);
  ck(a.r.status === 409 && T.snap() === s0 && T.n('bc_inst', "WHERE fid='F2'") === 0, '06 둘째 행 판 충돌 → 409 · 첫 행 · 순번 · 기록 · 영수증 · 감사 · 비교 일감 모두 그대로', [a.r.status, s0, T.snap()]);
  const s1 = T.snap(); let hit = 0;
  const b = await T.save([I('F3', 0), I('F1', 1, { stn: 'GMP' })], undefined, { fail: sql => { if (!hit && /INSERT INTO bc_log/.test(sql)) { hit = 1; T.db.exec("UPDATE bc_inst SET rv=99 WHERE fid='F1'"); } return false; } });
  T.db.exec("UPDATE bc_inst SET rv=1 WHERE fid='F1'");
  ck(b.r.status === 409 && T.snap() === s1 && T.n('bc_inst', "WHERE fid='F3'") === 0, '06 검사 뒤 다른 저장이 끼어 조건부 갱신 0행 → 묶음 전체 원복 · 409', [b.r.status, b.j]);
  const c = await T.save([I('F4', 0, { d1: '2027-03-01' }), I('F1', 1)], undefined, { failIn: sql => /^INSERT INTO audit/.test(sql) });
  ck(c.r.status === 500 && T.snap() === s1 && T.n('bc_cmp', "WHERE ym='2027-03'") === 0, '06 마지막 감사 문장 실패 → 본표 · 순번 · 기록 · 영수증 · 비교 일감 모두 원복', [c.r.status, T.snap()]);
}
{ /* 07 한도 경계 */
  const T = await bcEnv();
  const ten = Array.from({ length: 10 }, (_, i) => Rc('L' + i, 0)), a = await T.save(ten);
  ck(a.r.status === 200 && T.n('bc_rec') === 10 && T.n('bc_log') === 10 && a.st.calls <= 50, `07 10행 → 저장(${a.st.calls}회)`, [a.r.status, a.j]);
  const s0 = T.snap(), b = await T.save(Array.from({ length: 11 }, (_, i) => Rc('M' + i, 0)));
  ck(b.r.status === 413 && T.snap() === s0, '07 11행 → 전부 거절', b.r.status);
  const sized = async (bytes, k) => { const rid = 'size-' + bytes; let pad = 'x'.repeat(100); const mk = () => ({ rid, rows: [Rc(k, 0, { body: pad })] });
    const len = () => new TextEncoder().encode(JSON.stringify(mk())).length; pad = 'x'.repeat(bytes - len() + 100); return { rid, rows: mk().rows, len: len() }; };
  const s60 = await sized(60000, 'B60'), s61 = await sized(60001, 'B61');
  const c = await T.save(s60.rows, s60.rid), d = await T.save(s61.rows, s61.rid);
  ck(s60.len === 60000 && s61.len === 60001 && c.r.status === 200 && d.r.status === 413 && T.n('bc_rec', "WHERE k='B61'") === 0, '07 요청 60,000바이트 저장 · 60,001바이트 거절', [s60.len, s61.len, c.r.status, d.r.status]);
  // 변경 기록 한 행: 금액 항목(이전 값 유지)+ 새 본문으로 64,000 / 64,001바이트
  await T.save([Rc('LG', 0, { amt: 'a'.repeat(15000), amt_v: 1, key_v: 1 })]);
  const logLen = (pad, rv) => new TextEncoder().encode(JSON.stringify({ kind: 'sales', k: 'LG', sk: '2027-01-03', rv, del: 0, ym: '2027-01', scope: 'com', body: JSON.stringify(pad), amt: 'a'.repeat(15000), amt_v: 1, key_v: 1, edit_id: '' })).length;
  const seqNow = () => +one(T.db, "SELECT v FROM bc_meta WHERE k='seq'"), lgRv = () => one(T.db, "SELECT rv FROM bc_rec WHERE k='LG'");
  const at = n => { const rv = seqNow() + 1; let p = 'y'.repeat(100); p = 'y'.repeat(100 + n - logLen(p, rv)); return p; };
  const p1 = at(64001), s2 = T.snap(), e = await T.save([Rc('LG', lgRv(), { body: p1 })]);
  const p0 = at(64000), f = await T.save([Rc('LG', lgRv(), { body: p0 })]);
  ck(e.r.status === 413 && f.r.status === 200 && one(T.db, `SELECT length(body) FROM bc_log WHERE seq=${f.j.seq}`) === 64000, '07 변경 기록 64,001바이트 거절(변화 0) · 64,000바이트 저장', [e.r.status, f.r.status, f.j]);
  const s3 = T.snap(), g = await T.save(Array.from({ length: 10 }, (_, i) => Rc('N' + i, 0)), undefined, { failIn: sql => /INSERT INTO bc_rec/.test(sql) && T.n('bc_rec', "WHERE k LIKE 'N%'") >= 9 });
  ck(g.r.status === 500 && T.snap() === s3 && T.n('bc_rec', "WHERE k LIKE 'N%'") === 0, '07 10행 중 마지막 줄 문장 실패 → 앞 9행까지 모두 원복', [g.r.status]);
}
{ /* 10 공란 · 삭제 · 금액 누락 · 키 대기 · 다른 기준일 */
  const T = await bcEnv(), row = k => T.db.prepare(`SELECT * FROM bc_rec WHERE k='S1' AND sk=?`).get(k);
  await T.save([Rc('S1', 0, { amt: 'ENC1', amt_v: 1, key_v: 1 }), Rc('S1', 0, { sk: '2027-01-04', amt: 'ENC2', amt_v: 1, key_v: 1 })]);
  await T.save([Rc('S1', 1, { body: {} })]);
  ck(row('2027-01-03').amt === 'ENC1' && row('2027-01-03').body === '{}' && row('2027-01-03').del === 0, '10 공란 본문 저장 · 보내지 않은 금액 항목은 그대로', row('2027-01-03'));
  const r2 = row('2027-01-03').rv, d = await T.save([Rc('S1', r2, { del: 1 })]);
  ck(d.r.status === 200 && row('2027-01-03').del === 1 && row('2027-01-03').amt === '' && row('2027-01-03').amt_v === 0, '10 명시 삭제 → 삭제 표식 · 금액 비움', row('2027-01-03'));
  const old = await T.save([Rc('S1', r2, { body: { pax: 99 }, amt: 'OLD', amt_v: 1 })]);
  ck(old.r.status === 409 && row('2027-01-03').del === 1, '10 삭제 전 판으로 늦게 온 저장 → 409 · 복원되지 않음', [old.r.status, row('2027-01-03')]);
  ck(row('2027-01-04').amt === 'ENC2' && row('2027-01-04').del === 0, '10 다른 기준일(하위 키) 행은 그대로', row('2027-01-04'));
  await T.save([Rc('S2', 0, { amt: '', amt_v: 0, key_v: 0 })]); const w = T.db.prepare(`SELECT * FROM bc_rec WHERE k='S2'`).get();
  ck(w.del === 0 && w.key_v === 0 && w.amt_v === 0, '10 키 대기(key_v 0) · 값 누락(amt_v 0)은 삭제(del)와 구별', w);
  T.grant('rev', 2); const na = await T.save([Rc('S3', 0, { amt: 'X', amt_v: 1 })]);
  ck(na.r.status === 403 && T.n('bc_rec', "WHERE k='S3'") === 0, '10 매출 쓰기 권한 없이 금액 항목 → 403', na.r.status);
  const nb = await T.save([Rc('S3', 0)]); ck(nb.r.status === 200, '10 같은 직원이 금액 항목 없이 → 저장', nb.r.status);
  T.grant('rev', 0); const pl = await T.pull();
  ck(pl.r.status === 200 && pl.j.rows.every(x => !('amt' in x.d)), '10 매출 읽기 권한이 없으면 이어 받기에서 금액 항목 뺌', pl.j.rows.slice(0, 2));
}
{ /* 11 기지 · 월 이동 · 범위 이동 · 첫 편 삭제 */
  const T = await bcEnv(); await T.save([I('F5', 0, { d1: '2027-01-31', stn: 'ICN' })]); T.db.exec('DELETE FROM bc_cmp');
  const a = await T.save([I('F5', 1, { d1: '2027-02-01', stn: 'GMP' })]), r = T.db.prepare(`SELECT * FROM bc_inst WHERE fid='F5'`).get(), cm = T.db.prepare(`SELECT id FROM bc_cmp ORDER BY id`).all().map(x => x.id);
  ck(a.r.status === 200 && r.d0 === '2027-01-31' && r.stn0 === 'ICN' && r.d1 === '2027-02-01' && r.stn === 'GMP' && cm.join() === '2027-01|ICN,2027-02|GMP', '11 A → B 기지 · 월 경계 이동: 이전 값 기록 · 두 달 · 두 기지 비교 일감만', [r, cm]);
  T.db.exec('DELETE FROM bc_cmp'); await T.save([I('F5', a.j.seq, { del: 1 })]);
  ck(T.db.prepare(`SELECT id FROM bc_cmp`).all().map(x => x.id).join() === '2027-02|GMP' && T.db.prepare(`SELECT del FROM bc_inst WHERE fid='F5'`).get().del === 1, '11 첫 편 삭제 → 그 달 · 그 기지 일감만', T.db.prepare(`SELECT * FROM bc_cmp`).all());
  await T.save([Rc('MV', 0, { scope: 'com' })]); const rv = T.db.prepare(`SELECT rv FROM bc_rec WHERE k='MV'`).get().rv, mv = await T.save([Rc('MV', rv, { scope: 'rev', body: { secret: 1 } })]), sq = mv.j.seq;
  const at = rows => rows.filter(x => x.seq === sq);
  T.grant('rev', 0); const p1 = at((await T.pull()).j.rows);
  ck(p1.length === 1 && p1[0].gone === 1 && p1[0].del === 1 && !p1[0].d, '11 범위 com → rev: 옛 범위(com만)는 「지움」 표식만 · 본문 0', p1);
  T.grant('rev', 3); T.grant('com', 0); const p2 = at((await T.pull()).j.rows);
  ck(p2.length === 1 && p2[0].d && p2[0].d.body.secret === 1, '11 새 범위(rev)는 본문', p2);
  T.grant('com', 3); const p3 = at((await T.pull()).j.rows);
  ck(p3.length === 1 && !p3[0].gone && p3[0].d.scope === 'rev', '11 둘 다 사용하는 직원은 최종 행 한 번', p3);
}
{ /* 12 블록 겹침 */
  const T = await bcEnv(), ok = x => x.r.status === 200;
  const a = await T.save([Bk('B1', 0, 100, 200)]), b = await T.save([Bk('B2', 0, 200, 300)]);
  ck(ok(a) && ok(b), '12 같은 기재 끝 = 다음 시작(인접) → 저장', [a.j, b.j]);
  const s0 = T.snap(), c = await T.save([Bk('B3', 0, 150, 250)]);
  ck(c.r.status === 409 && c.j.overlap && T.snap() === s0, '12 실제 겹침 → 409 · 변화 0', c.j);
  const d = await T.save([Bk('B1', a.j.seq, 100, 199)]); ck(ok(d), '12 자기 행 수정은 겹침에서 제외', d.j);
  const e = await T.save([Bk('B2', b.j.seq, 200, 300, { del: 1 })]), f = await T.save([Bk('B4', 0, 250, 350)]);
  ck(ok(e) && ok(f), '12 삭제한 블록은 겹침에서 제외', [e.j, f.j]);
  const s1 = T.snap(), g = await T.save([Bk('B5', 0, 400, 500), Bk('B6', 0, 450, 550)]);
  ck(g.r.status === 409 && T.snap() === s1, '12 한 요청 안 두 블록끼리 겹침 → 전체 거절', g.j);
  const h = await T.save([Bk('B7', 0, 150, 250, { tail: 'HL8002' })]); ck(ok(h), '12 다른 기재는 같은 시각이어도 저장', h.j);
}
{
  const T = await bcEnv(), blocks = (s,v) => [Bk('a',v,s,s+1),Bk('b',v,s+1,s+2)];
  await T.save(blocks(1,0));
  ck((await T.save(blocks(2,1))).r.status === 200,'12 두 블록을 동시에 이동');
  const p = await T.pull();
  for (const q of ['gen=1&seq=1&ord=0','gen=1&seq=9&ord=0&acl='+encodeURIComponent(p.j.acl)])
    ck((await T.pull(q)).j.resync, '14 커서 누락 또는 미래 순번');
  T.db.exec('CREATE TEMP TRIGGER z BEFORE INSERT ON bc_inst BEGIN SELECT RAISE(IGNORE); END');
  const pre = T.snap(), r = await T.save([I('u',0)]);
  ck(!r.r.ok && pre === T.snap(),'06 쓰기 0행 원복');
}
for (const n of [2,3]) {
  const T = await bcEnv(); let i=0;
  const r = await T.save([I('i',0),Rc('r',0),...Array.from({length:8},(_,j)=>Bk('b'+j,0,j,j+1))],undefined,{fail:q=>{
    if(q.includes('INSERT INTO bc_log') && i++<n) T.db.exec("UPDATE bc_meta SET v=v+1 WHERE k='seq'");
    return false;
  }});
  ck(i===3 && r.st.calls<=50 && r.r.status===(n===2?200:503) && T.n('bc_log')===(n===2?10:0),'06 경합 '+n);
}
{ /* 13 이어 받기 */
  const T = await bcEnv(); const ins = T.db.prepare(`INSERT INTO bc_log(gen,seq,ord,tb,k,rv,del,body,scope,scope0) VALUES(1,?,?,'rec',?,?,0,'{}',?, '')`);
  for (let i = 0; i < 201; i++) ins.run(1, i, JSON.stringify(['rec', 'sales', 'K' + i, '']), 1, 'com');   // 같은 순번 201행(한 거래가 여러 페이지로 갈리는 경우를 흉내)
  for (let i = 0; i < 501; i++) ins.run(2 + i, 0, JSON.stringify(['rec', 'sales', 'T' + i, '']), 2 + i, 'com');   // 같은 시각 501행(순번은 각각)
  for (let i = 0; i < 300; i++) ins.run(503, i, JSON.stringify(['rec', 'sales', 'H' + i, '']), 503, 'rev');   // 매출 범위만 300행
  ins.run(504, 0, JSON.stringify(['rec', 'sales', 'Z', '']), 504, 'com');
  T.db.exec("UPDATE bc_meta SET v='504' WHERE k='seq'"); T.grant('rev', 0);
  let p = await T.pull('lim=200'), seen = [], pages = 0, mid = false; const end = p.j.end;
  while (true) { pages++; seen.push(...p.j.rows.map(x => x.key[2])); if (p.j.done) break;
    if (!mid) { mid = true; await T.save([Rc('NEW', 0)]); }
    p = await T.pull(`lim=200&gen=${p.j.gen}&seq=${p.j.seq}&ord=${p.j.ord}&end=${end}&acl=${encodeURIComponent(p.j.acl)}`); }
  const want = [...Array.from({ length: 201 }, (_, i) => 'K' + i), ...Array.from({ length: 501 }, (_, i) => 'T' + i), 'Z'];
  ck(end === 504 && seen.join() === want.join() && new Set(seen).size === seen.length, `13 201행 같은 순번 · 501행 · 숨긴 300행만 있는 페이지 → 끝 순번 504까지 중복 · 누락 없이(${pages}쪽)`, [end, seen.length, pages]);
  ck(!seen.includes('NEW') && p.j.seq === 504, '13 받는 중에 생긴 새 저장(순번 505)은 다음 회차에만', [p.j.seq]);
  const nx = await T.pull(`lim=200&gen=1&seq=${p.j.seq}&ord=${p.j.ord}&acl=${encodeURIComponent(p.j.acl)}`);
  ck(nx.j.ok && nx.j.end === 505 && nx.j.rows.length === 1 && nx.j.rows[0].key[2] === 'NEW', '13 다음 회차에 새 저장 한 줄', nx.j);
}
{ /* 14 세대 · 권한 · 보존 하한 */
  const T = await bcEnv(); const ins = T.db.prepare(`INSERT INTO bc_log(gen,seq,ord,tb,k,rv,del,body,scope,scope0) VALUES(1,?,0,'rec',?,?,0,'{"body":"{}"}','com','')`);
  for (let i = 1; i <= 30; i++) ins.run(i, JSON.stringify(['rec', 'sales', 'G' + i, '']), i); T.db.exec("UPDATE bc_meta SET v='30' WHERE k='seq'");
  const p = await T.pull('lim=10'), nq = j => `lim=10&gen=${j.gen}&seq=${j.seq}&ord=${j.ord}&end=${j.end}&acl=${encodeURIComponent(j.acl)}`;
  T.db.exec("UPDATE bc_meta SET v='2' WHERE k='gen'"); const a = await T.pull(nq(p.j)); T.db.exec("UPDATE bc_meta SET v='1' WHERE k='gen'");
  ck(a.r.status === 409 && a.j.resync && !a.j.rows, '14 페이지 사이 복구 세대 변경됨 → 409 다시 받기 · 본문 0', a.j);
  T.grant('com', 0); const b = await T.pull(nq(p.j)); T.grant('com', 3);
  ck(b.r.status === 409 && b.j.resync && !b.j.rows, '14 페이지 사이 권한 변경됨 → 409 다시 받기 · 옛 범위 본문 0', b.j);
  T.db.exec("UPDATE bc_meta SET v='5' WHERE k='acl_v'"); const c = await T.pull(nq(p.j)); T.db.exec("UPDATE bc_meta SET v='0' WHERE k='acl_v'");
  ck(c.r.status === 409 && c.j.resync, '14 권한 변경 판(acl_v) 변경됨 → 409', c.j);
  T.db.exec("UPDATE bc_meta SET v='20' WHERE k='min_cur'"); const d = await T.pull(nq(p.j)), d2 = await T.pull(`gen=1&seq=5&ord=0`);
  ck(d.r.status === 409 && d2.r.status === 409 && d2.j.resync, '14 커서가 보존 하한(20) 아래 → 409 다시 받기', [d.j, d2.j]);
  T.db.exec("UPDATE bc_meta SET v='0' WHERE k='min_cur'"); const e = await T.pull(nq(p.j));
  ck(e.r.status === 200 && e.j.rows.length === 10 && e.j.rows[0].key[2] === 'G11', '14 변경된 것이 없으면 그대로 다음 페이지', e.j.rows.map(x => x.key[2]));
}

{ /* 08 · 09 기준 판 게시 */
  const T = await bcEnv(); T.grant('ops', 4);
  const H = u8 => createHash('sha256').update(u8).digest('hex');
  const make = (obj, part = 44000) => { const z = gzipSync(Buffer.from(JSON.stringify(obj))), parts = []; for (let o = 0; o < z.length; o += part) parts.push(z.subarray(o, o + part)); return { z, parts }; };
  const pub = (op, body) => req(T.db, 'bc/pub/' + op, { cookie: T.C, env: { SD_COMPANY: 'co-a' }, body });
  const start = (z, n, prev = 0) => pub('start', { prev_v: prev, n, bytes: z.length, hash: H(z) });
  const put = (id, i, u8, h) => pub('part', { id, i, hash: h || H(u8), body: Buffer.from(u8).toString('base64') });
  const bv = () => +one(T.db, "SELECT v FROM bc_meta WHERE k='base_v'");
  const big = { seasons: Array.from({ length: 4000 }, (_, i) => ({ id: 'S' + i, r: randomBytes(16).toString('hex') })) }, A = make(big);   // 압축해도 여러 조각
  ck(A.parts.length >= 2, `08 준비: 조각 ${A.parts.length}개 · ${A.z.length}바이트`);
  T.grant('ops', 3); const no = await start(A.z, A.parts.length); T.grant('ops', 4);
  ck(no.r.status === 403, '08 운항 관리 4단계가 아니면 게시 시작 403', no.r.status);
  const s = await start(A.z, A.parts.length), id = s.j.id;
  ck(s.r.status === 200 && !!id && s.j.part === 44000, '08 게시 시작', s.j);
  const over = await put(id, 0, randomBytes(45001));
  ck(over.r.status === 413 || over.r.status === 400, '08 조각 상한 45,000바이트 초과 거절', over.r.status);
  const badh = await put(id, 0, A.parts[0], 'f'.repeat(64)); ck(badh.r.status === 400, '08 조각 해시 오류 거절', badh.r.status);
  const outr = await put(id, A.parts.length, A.parts[0]); ck(outr.r.status === 400, '08 범위 밖 조각 번호 거절', outr.r.status);
  for (let i = A.parts.length - 1; i >= 1; i--) await put(id, i, A.parts[i]);   // 순서를 거꾸로(0번은 빠뜨림)
  const miss = await pub('done', { id });
  ck(miss.r.status === 409 && miss.j.miss && miss.j.miss[0] === 0 && bv() === 0, '08 조각 누락 → 완료 거절 · 지금 판 유지', miss.j);
  const p0 = await put(id, 0, A.parts[0]), again = await put(id, 0, A.parts[0]), diff = await put(id, 0, A.parts[1]);
  ck(p0.r.status === 200 && again.j.again && diff.r.status === 409, '08 같은 조각 재전송은 재응답 · 같은 번호 다른 내용은 409', [p0.j, again.j, diff.r.status]);
  // 다른 관리자(같은 이전 판)가 동시에 게시 — 09
  const B = make({ seasons: [{ id: 'other' }] }), s2 = await start(B.z, B.parts.length); for (let i = 0; i < B.parts.length; i++) await put(s2.j.id, i, B.parts[i]);
  const d1 = await pub('done', { id }), d2 = await pub('done', { id: s2.j.id });
  ck(d1.r.status === 200 && d1.j.base_v === 1 && d2.r.status === 409 && bv() === 1, '09 두 관리자가 같은 이전 판으로 게시 → 한 건만 완료 · 다른 건 409', [d1.j, d2.j]);
  const after = await put(id, 0, A.parts[0]); ck(after.r.status === 409, '09 완료된 게시의 조각 변경 거절', after.r.status);
  const meta = (await req(T.db, 'bc/base', { cookie: T.C, env: { SD_COMPANY: 'co-a' } })).j; let got = [];
  for (let i = 0; i < meta.n; i++) got.push(Buffer.from((await req(T.db, 'bc/base?i=' + i, { cookie: T.C, env: { SD_COMPANY: 'co-a' } })).j.body, 'base64'));
  ck(meta.base_v === 1 && H(Buffer.concat(got)) === H(A.z) && one(T.db, `SELECT COUNT(*) FROM bc_base WHERE pub='${id}'`) === A.parts.length, '09 받은 기준 판 = 먼저 완료한 게시 그대로(다른 게시 조각 섞임 0)', [meta, got.length]);
  const old = await start(A.z, A.parts.length, 0); ck(old.r.status === 409 && old.j.base_v === 1, '09 옛 이전 판(0)으로 새 게시 시작 → 409', old.j);
  // 전체 해시 · 압축 해제 크기
  const C1 = make({ x: 1 }), s3 = await pub('start', { prev_v: 1, n: 1, bytes: C1.z.length, hash: 'a'.repeat(64) }); await put(s3.j.id, 0, C1.parts[0]);
  const dh = await pub('done', { id: s3.j.id }); ck(dh.r.status === 409 && bv() === 1, '08 전체 해시가 시작 때와 다르면 완료 거절', dh.j);
  const bomb = gzipSync(Buffer.alloc(17 * 1024 * 1024)), s4 = await start(bomb, 1, 1); await put(s4.j.id, 0, bomb);
  const db4 = await pub('done', { id: s4.j.id }); ck(db4.r.status === 413 && bv() === 1, `08 압축 해제 크기 한도 초과(${bomb.length}바이트 → 17MB) 거절`, db4.j);
  const nz = randomBytes(1000), s5 = await start(nz, 1, 1); await put(s5.j.id, 0, nz); const d5 = await pub('done', { id: s5.j.id });
  ck(d5.r.status === 400 && bv() === 1, '08 gzip이 아니면 거절', d5.j);
  T.db.exec(`UPDATE bc_pub SET exp=1 WHERE id='${s5.j.id}'`); const ex = await put(s5.j.id, 0, nz); ck(ex.r.status === 410, '08 만료된 게시 → 410', ex.r.status);
}

console.log(`\n== gapi_bc: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
