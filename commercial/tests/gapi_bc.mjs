// node tests/gapi_bc.mjs — 판 34(바차트 서버 저장 1단계) · GPT 3.126.3 결과 4절 사례 01 ~ 04
// 로컬 SQLite. first/all/run 각 1회, batch 전체 1회로 세고 51번째를 거절한다.
import assert from 'node:assert/strict';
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
    run(inner) { if (!inner) hit(sql); const r = db.prepare(sql).run(...a); st.writes.push({ sql, a }); return { meta: { changes: r.changes } }; } });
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

/* 01 — 빈 DB · 판 33 · 판 34 문장 0 ~ 전체 중단 뒤 재요청: 요청마다 50회 이내, 자료 보존, 구조 확인 뒤에만 판 34 */
{
  const db = mem(), a = await req(db, 'cfg');
  ck(a.r.status === 200 && a.j.ver === 34 && ver(db) === '34' && a.st.calls <= 50, '01 빈 DB 첫 요청 → 판 34 · 50회 이내', [a.r.status, a.j.ver, ver(db), a.st.calls]);
  ck(names(db, 'table').join() === [...BC_T].sort().join() && names(db, 'index').join() === [...BC_I].sort().join(), '01 bc_* 표 12개 · 색인 8개', [names(db, 'table'), names(db, 'index')]);
  ck(one(db, 'SELECT COUNT(*) FROM bc_meta') === 0 && one(db, "SELECT COUNT(*) FROM sqlite_master WHERE name GLOB 'bc_*' AND sql LIKE '%WHERE%'") === 0, '01 1단계는 표만(bc_meta 비어 있음 · 부분 색인 없음)');
  // 판 33 DB(옛 서버 1 → 현재 서버로 판 33까지 만든 뒤 판을 33으로 되돌리고 bc_* 지움)
  const base = mem(); await req(base, 'cfg'); base.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'; INSERT INTO users(id,nm) VALUES('keep','보존')");
  const b = await req(base, 'cfg'), steady = (await req(base, 'cfg')).st.calls;   // 판 34가 된 뒤 같은 요청의 호출 수와 비교
  ck(b.j.ver === 34 && ver(base) === '34' && b.st.calls - steady <= 4 && b.st.calls <= 50 && one(base, "SELECT nm FROM users WHERE id='keep'") === '보존', `01 판 33 → 34 전용 경로: 이전 몫 ${b.st.calls - steady}회(4회 이내) · 전체 ${b.st.calls}회 · 기존 자료 보존`, [b.st.calls, steady, ver(base)]);
  // 판 34 문장 k개까지만 만든 상태(중단)에서 재요청 — 0 ~ 전체
  const { BC_N } = { BC_N: 20 }; let peak = 0, allOk = true;
  for (let k = 0; k <= BC_N; k++) {
    const d = mem(); await req(d, 'cfg'); const sqls = d.prepare(`SELECT sql FROM sqlite_master WHERE name GLOB 'bc_*' AND sql IS NOT NULL ORDER BY rowid`).all().map(r => r.sql);
    d.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'; INSERT INTO users(id,nm) VALUES('keep','보존')");
    for (const q of sqls.slice(0, k)) d.exec(q);
    const x = await req(d, 'cfg'); peak = Math.max(peak, x.st.calls);
    if (!(x.j.ver === 34 && ver(d) === '34' && names(d, 'table').length === 12 && names(d, 'index').length === 8 && one(d, "SELECT nm FROM users WHERE id='keep'") === '보존')) { allOk = false; console.log('  k', k, x.j, ver(d)); }
    d.close();
  }
  ck(allOk && peak <= 50, `01 판 34 문장 0 ~ ${BC_N}개 적용 뒤 중단 → 재요청마다 판 34 · 자료 보존 · 최대 ${peak}회`, peak);
  // 옛 서버(판 1)에서 시작해도 한 요청 안에 판 34(옛 이전은 한도 해제 — 판이 있는 DB의 일반 이전)
  const old = mem(); { const { GDB } = d1(old, { limit: Infinity }); await v1({ request: new Request('https://test.invalid/api/g/cfg'), env: { GDB } }); }
  const c = await req(old, 'cfg', { limit: Infinity });
  ck(c.j.ver === 34 && ver(old) === '34' && names(old, 'table').length === 12, '01 판 1 DB → 판 34(옛 이전 + 전용 경로)', [c.j.ver, ver(old)]);
}

/* 02 — 생성 · 확인 조회 실패, 잘못된 색인 · 표 정의: 판을 올리지 않고 1분 뒤 재시도, 정상 재시작 때 불필요한 삭제 0 */
{
  const mk33 = async () => { const d = mem(); await req(d, 'cfg'); d.exec(BC_T.map(t => `DROP TABLE ${t};`).join('') + "UPDATE meta SET v='33' WHERE k='ver'"); return d; };
  { const d = await mk33(); const x = await req(d, 'cfg', { fail: sql => /CREATE TABLE IF NOT EXISTS bc_meta/.test(sql) });
    let tried = 0; const y = await req(d, 'cfg', { keepG: true, fail: sql => { if (/bc_meta/.test(sql)) tried++; return false; } }), wait = onRequest._t.G.wait;
    ck(ver(d) === '33' && names(d, 'table').length === 0 && wait > Date.now() + 50e3 && tried === 0, '02 생성 batch 실패 → 판 33 유지 · bc 표 0 · 1분 동안 다시 시도 안 함', [ver(d), names(d, 'table').length, tried]);
    const z = await req(d, 'cfg'); ck(ver(d) === '34' && names(d, 'table').length === 12, '02 1분 뒤 다시 → 판 34', ver(d)); }
  { const d = await mk33(); await req(d, 'cfg', { fail: sql => /FROM sqlite_master WHERE type IN \('table','index'\) AND \(name GLOB 'bc_\*'/.test(sql) });
    ck(ver(d) === '33' && names(d, 'table').length === 12, '02 구조 확인 조회 실패 → 표는 생겨도 판 33 유지', [ver(d), names(d, 'table').length]);
    const drops = []; await req(d, 'cfg', { fail: sql => { if (/DROP/i.test(sql)) drops.push(sql); return false; } });
    ck(ver(d) === '34' && drops.length === 0, '02 정상 재시작 → 판 34 · 지우는 문장 0', drops); }
  { const d = await mk33(); d.exec("CREATE TABLE bc_rec(kind TEXT NOT NULL CHECK(kind<>''), k TEXT NOT NULL CHECK(k<>''), sk TEXT NOT NULL DEFAULT '', rv INTEGER NOT NULL, ym TEXT NOT NULL DEFAULT '', scope TEXT NOT NULL CHECK(scope<>''), body TEXT NOT NULL, amt TEXT NOT NULL DEFAULT '', amt_v INTEGER NOT NULL DEFAULT 0, key_v INTEGER NOT NULL DEFAULT 0, edit_id TEXT NOT NULL DEFAULT '', del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, orig_by TEXT NOT NULL DEFAULT '', srv_t INTEGER NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(kind, k, sk)); CREATE INDEX bc_rec_ym ON bc_rec(ym, kind); CREATE INDEX bc_cmp_st ON bc_rec(kind) /* 다른 표 */;");
    await req(d, 'cfg'); const r1 = one(d, "SELECT sql FROM sqlite_master WHERE name='bc_rec_ym'"), r2 = one(d, "SELECT tbl_name FROM sqlite_master WHERE name='bc_cmp_st'");
    ck(ver(d) === '34' && /bc_rec\s*\(\s*kind\s*,\s*ym\s*\)/i.test(r1) && r2 === 'bc_cmp', '02 같은 이름 다른 색인(열 순서 · 다른 표)은 다시 만든 뒤 판 34', [ver(d), r1, r2]); }
  { const d = await mk33(); d.exec("CREATE TABLE bc_req(gen INTEGER NOT NULL, uid TEXT NOT NULL, rid TEXT NOT NULL, h TEXT NOT NULL, seq INTEGER, res TEXT NOT NULL, exp INTEGER NOT NULL, PRIMARY KEY(gen, uid, rid)); INSERT INTO bc_req VALUES(1,'u','r','h',1,'{}',9)");
    await req(d, 'cfg'); ck(ver(d) === '33' && one(d, 'SELECT COUNT(*) FROM bc_req') === 1, '02 표 정의가 다르면(CHECK 빠짐) 지우지 않고 판 33에서 멈춤(자료 보호)', [ver(d)]); }
  { const d = await mk33(); d.exec(`CREATE TABLE bc_inst(fid TEXT PRIMARY KEY NOT NULL CHECK(fid<>''), rv INTEGER NOT NULL, d0 TEXT NOT NULL DEFAULT '', d1 TEXT NOT NULL DEFAULT '', stn0 TEXT NOT NULL DEFAULT '', stn TEXT NOT NULL DEFAULT '', t0 TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, srv_t INTEGER NOT NULL, seq INTEGER NOT NULL); CREATE INDEX bc_inst_d ON bc_inst(d1, stn) /* 주석 */ WHERE del=0;`);
    await req(d, 'cfg'); const r = one(d, "SELECT sql FROM sqlite_master WHERE name='bc_inst_d'");
    ck(ver(d) === '34' && !/WHERE/i.test(r), '02 주석이 낀 부분 색인 bc_inst_d → 전체 색인으로 다시 만든 뒤 판 34', [ver(d), r]); }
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

console.log(`\n== gapi_bc: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
