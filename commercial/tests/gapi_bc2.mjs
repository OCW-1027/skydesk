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
    all() { hit(sql); if (a.length > 100) throw Error('D1 bind limit'); return { results: db.prepare(sql).all(...a) }; },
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

/* A6 2단계(3.144.0) — 메이커 켜기 · 끄기, 담당 공항, 이어 받기 바이트 분할 */
{ const db = mem(), s = await req(db, 'setup', { body: { lid: 'localtest', nm: '가상담당', dept: '영업기획팀', pw: crypto.randomUUID() + crypto.randomUUID().toUpperCase() } }), C = s.cookie;
  const adm = (p, env, body) => req(db, 'admin/bc' + p, { cookie: C, env, body });
  const a = await adm('', { SD_COMPANY: 'co-a' });
  ck(a.r.status === 200 && a.j.on === false && a.j.env === true && a.j.company === '', 'S2-01 처음 상태: 꺼짐 · 환경 값 있음 · 회사 ID 없음', a.j);
  const b = await adm('/on', {}, { x: 1 });
  ck(b.r.status === 503 && one(db, "SELECT COUNT(*) FROM bc_meta") === 0, 'S2-02 SD_COMPANY 없으면 켜지 않음(503 · 쓰기 0)', [b.r.status, b.j]);
  const c = await adm('/on', { SD_COMPANY: 'co-a' }, { x: 1 });
  ck(c.r.status === 200 && c.j.on && c.j.match && c.j.gen === 1 && c.j.seq === 0 && one(db, "SELECT COUNT(*) FROM audit WHERE act='bc_on'") === 1, 'S2-03 켜기 → 회사 ID · 세대 1 · 순번 0 · 감사 기록', c.j);
  const st = await req(db, 'bc/state', { cookie: C, env: { SD_COMPANY: 'co-a' } });
  ck(st.r.status === 200 && st.j.gen === 1, 'S2-04 켠 뒤 bc/state 200', st.j);
  db.exec("UPDATE bc_meta SET v='5' WHERE k='seq'"); const c2 = await adm('/on', { SD_COMPANY: 'co-a' }, { x: 1 });
  ck(c2.r.status === 200 && c2.j.seq === 5, 'S2-05 다시 켜도 순번 · 세대는 그대로', c2.j);
  const d = await adm('/on', { SD_COMPANY: 'co-b' }, { x: 1 });
  ck(d.r.status === 409 && one(db, "SELECT v FROM bc_meta WHERE k='company_id'") === 'co-a', 'S2-06 다른 회사 ID로는 켜지 않음(409)', [d.r.status, d.j]);
  const e = await adm('/off', { SD_COMPANY: 'co-a' }, { x: 1 }), f = await req(db, 'bc/state', { cookie: C, env: { SD_COMPANY: 'co-a' } });
  ck(e.j.on === false && f.r.status === 404, 'S2-07 끄기 → bc 경로 404', [e.j, f.r.status]);
  const uid = one(db, "SELECT id FROM users WHERE lid='localtest'"); db.exec(`UPDATE users SET mk=0 WHERE id='${uid}'`);
  const g = await adm('', { SD_COMPANY: 'co-a' });
  ck(g.r.status === 403, 'S2-08 메이커가 아니면 403', g.r.status);
}
{ const T = await bcEnv(); const ok = r => r.r.status === 200;
  T.db.exec(`UPDATE users SET role='E', stn='GMP' WHERE id='${T.uid}'`);
  const a = await T.save([I('F1', 0, { body: { fr: 'GMP', to: 'CJU' } })]);
  ck(ok(a), 'S2-09 담당 공항(GMP) 출발 편 저장', [a.r.status, a.j]);
  const b = await T.save([I('F2', 0, { body: { fr: 'CJU', to: 'GMP' } })]);
  ck(ok(b), 'S2-10 담당 공항 도착 편도 저장(출발 또는 도착)', [b.r.status, b.j]);
  const s0 = T.snap(), c = await T.save([I('F3', 0, { body: { fr: 'ICN', to: 'NRT' } })]);
  ck(c.r.status === 403 && T.snap() === s0, 'S2-11 담당 공항이 아닌 편 → 403 · 변화 0', [c.r.status, c.j]);
  const d = await T.save([I('F1', 1, { body: { fr: 'ICN', to: 'NRT' } })]);
  ck(d.r.status === 403 && T.snap() === s0, 'S2-12 담당 편을 담당 밖으로 옮기기 → 403(변경된 뒤도 검사)', [d.r.status]);
  T.db.exec(`UPDATE users SET stn='' WHERE id='${T.uid}'`); await T.save([I('F4', 0, { body: { fr: 'ICN', to: 'NRT' } })]); T.db.exec(`UPDATE users SET stn='GMP' WHERE id='${T.uid}'`);
  const e = await T.save([I('F4', one(T.db, "SELECT rv FROM bc_inst WHERE fid='F4'"), { body: { fr: 'GMP', to: 'CJU' } })]);
  ck(e.r.status === 403, 'S2-13 담당 밖 편을 담당 공항으로 옮기기 → 403(변경 전도 검사)', [e.r.status]);
  const f = await T.save([I('F1', 1, { del: 1 })]);
  ck(ok(f), 'S2-14 담당 편 지우기는 지우기 전 행으로 검사 → 저장', [f.r.status, f.j]);
  const g = await T.save([Bk('B1', 0, 100, 200)]);
  ck(g.r.status === 403, 'S2-15 담당 공항이 정해진 계정의 기재 블록 저장 → 403', g.r.status);
  T.db.exec(`UPDATE users SET role='A' WHERE id='${T.uid}'`); const h = await T.save([I('F5', 0, { body: { fr: 'ICN', to: 'NRT' } })]);
  ck(ok(h), 'S2-16 관리자는 담당 공항과 관계없이 저장', h.r.status);
}
{ const T = await bcEnv(); const big = 'x'.repeat(40000);
  for (let i = 0; i < 30; i++) { const r = await T.save([I('G' + i, 0, { body: { fr: 'ICN', to: 'NRT', pad: big } })]); if (r.r.status !== 200) { ck(false, 'S2-17 준비 저장', r.j); break; } }
  let seq = null, ord = null, end = null, gen = null, acl = null, pages = 0, got = 0, maxB = 0, cur = '';
  for (;;) { const q = seq == null ? 'lim=500' : `gen=${gen}&seq=${seq}&ord=${ord}&end=${end}&acl=${encodeURIComponent(acl)}&lim=500`, p = await T.pull(q);
    if (p.r.status !== 200) { ck(false, 'S2-17 이어 받기', p.j); break; }
    pages++; got += p.j.rows.length; maxB = Math.max(maxB, Buffer.byteLength(JSON.stringify(p.j))); ({ seq, ord, end, gen, acl } = p.j); if (p.j.done || pages > 20) break; }
  ck(got === 30 && pages >= 2 && maxB <= 900000, `S2-17 큰 행 30개(약 1.2MB) → ${pages}쪽으로 나눠 모두 받음 · 한 쪽 최대 ${maxB.toLocaleString()}바이트`, [got, pages, maxB]);
  const one1 = await T.pull('lim=1'); ck(one1.j.rows.length === 1 && one1.j.done === false, 'S2-18 lim=1이면 한 행 · 다음 쪽 있음', one1.j.done);
}
{
  const T=await bcEnv();
  T.db.prepare("UPDATE users SET role='E',stn=? WHERE id=?").run('gmp;icn',T.uid);
  const before=T.snap(),ok=I('local',0,{body:{fr:'gmp',to:'CJU'}}),out=I('out',0,{body:{fr:'NRT',to:'CJU'}});
  ck((await T.save([ok,out])).r.status===403&&before===T.snap(),'S2-19 담당 안팎 혼합은 전체 미반영');
  ck((await T.save([Rc('sales',0,{body:{fr:'CJU',to:'NRT'}})])).r.status===403&&before===T.snap(),'S2-20 범위 담당자의 rec 수입 보류');
  ck((await T.save([ok])).r.status===200,'S2-21 소문자와 복수 공항');
  T.db.prepare("UPDATE users SET mk=1 WHERE id=?").run(T.uid);
  const ctx=JSON.stringify(['co-a',T.uid,1]),prior=T.snap();
  const ctxSave=v=>req(T.db,'bc/save',{cookie:T.C,env:{SD_COMPANY:'co-a'},body:{ctx:v,rid:crypto.randomUUID(),rows:[out]}});
  const changed=[['co-b',T.uid,1],['co-a','other',1],['co-a',T.uid,2]];
  for(const x of changed)assert.equal((await ctxSave(JSON.stringify(x))).r.status,409);
  ck(T.snap()===prior&&(await ctxSave(ctx)).r.status===200,'S2-22 회사·계정·세대 변경 시 중단, 같은 작업만 계속');
}
{
  const T=await bcEnv();T.db.exec("UPDATE users SET role='E',stn=''");
  const put=T.db.prepare("INSERT INTO bc_log(gen,seq,ord,tb,k,rv,del,body,scope,scope0) VALUES(1,?,0,'rec',?,?,0,?,?,'')");
  for(let i=1;i<=4;i++)put.run(i,JSON.stringify(['rec','sales','R'+i,'']),i,JSON.stringify({body:JSON.stringify({txt:'가'.repeat(i===3?305000:1)})}),i<=2?'com':'ops');
  T.db.exec("UPDATE bc_meta SET v='4' WHERE k='seq'");T.grant('com',0);T.grant('rev',0);
  const next=async r=>(await T.pull('lim=2'+(r?'&'+new URLSearchParams({gen:r.gen,seq:r.seq,ord:r.ord,end:r.end,acl:r.acl}):''))).j;
  const a=await next(),b=await next(a),c=await next(b);
  ck(!a.done&&!a.rows.length&&a.seq===2,'S2-23 숨긴 두 행 뒤에도 전진');
  ck(!b.done&&b.rows.length===1&&b.seq===3&&c.done&&c.seq===4&&c.rows.length===1,'S2-24 큰 첫 행도 한 번만 전송');
}
// S3: 같은 판 동시 수정, 단절·재개, 세대·권한 변경. 같은 가상 DB 사용.
{
  const T=await bcEnv(), env={SD_COMPANY:'co-a'};
  T.db.prepare("UPDATE users SET mk=1 WHERE id=?").run(T.uid);
  const ctx=JSON.stringify(['co-a',T.uid,1]);
  const admin=()=>req(T.db,'admin/bc',{cookie:T.C,env});
  const acl=(await admin()).j.acl;
  const save=(rows,rid=crypto.randomUUID(),opt={})=>req(T.db,'bc/save',{cookie:T.C,env,body:{ctx,acl,rid,rows},...opt});
  const rid=crypto.randomUUID(), rows=[I('s3',0),I('s4',0)];
  const before=T.snap(),cut=await save(rows,rid,{failIn:sql=>sql.includes('INSERT INTO bc_log')});
  ck(!cut.r.ok&&before===T.snap(),'S3-T01 interruption rolls back');
  const a=await save(rows,rid),snap=T.snap(),again=await save(rows,rid);
  ck(a.r.ok&&again.j.again&&snap===T.snap(),'S3-T02 one commit for a lost reply');
  const v=a.j.seq, first=await T.pull('lim=1');
  const update=n=>save([I('s3',v,{body:{dt:n}})]);
  const both=await Promise.all([update(10),update(20)]);
  ck(both.map(x=>x.r.status).sort().join()==='200,409'&&T.n('bc_log')===3,'S3-T03 two clients, one writer');
  const q=(x,more={})=>new URLSearchParams({gen:x.gen,seq:x.seq,ord:x.ord,acl:x.acl,...more}).toString();
  const mid=await T.pull(q(first.j,{end:first.j.end})),next=await T.pull(q(mid.j));
  ck(mid.j.done&&mid.j.rows.length===1&&mid.j.ord===1&&next.j.rows.length===1&&next.j.seq===v+1,'S3-T04 fixed end, then delta');
  T.db.exec("UPDATE bc_meta SET v='4' WHERE k='acl_v'");
  const count=T.snap(),stale=await save([I('s5',0)]),stalePull=await T.pull(q(next.j));
  ck(stale.r.status===409&&stale.j.resync&&stalePull.j.resync&&count===T.snap(),'S3-T05 new ACL invalidates both');
  T.db.exec("UPDATE bc_meta SET v='2' WHERE k='gen'");
  ck((await save([I('s6',0)])).r.status===409&&count===T.snap(),'S3-T06 old context stopped');
  console.log('S3 calls (post, pulls, concurrent saves)',[a,mid,next,...both].map(x=>x.st.calls));
}
/* S4(3.145.0): 전체 받기(bc/full) · 행 조회(bc/rows) */
{
  const T = await bcEnv(), env = { SD_COMPANY: 'co-a' }, get = (path, o = {}) => req(T.db, path, Object.assign({ cookie: T.C, env }, o));
  const tblState = () => { const m = new Map();
    for (const x of T.db.prepare('SELECT fid, rv, del FROM bc_inst').all()) m.set('inst|' + x.fid, x.rv + ':' + x.del);
    for (const x of T.db.prepare('SELECT id, rv, del FROM bc_block').all()) m.set('block|' + x.id, x.rv + ':' + x.del);
    for (const x of T.db.prepare('SELECT kind, k, sk, rv, del FROM bc_rec').all()) m.set(['rec', x.kind, x.k, x.sk].join('|'), x.rv + ':' + x.del);
    return m; };
  const same = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
  /* 전체 받기 + 이어 받기로 기기 상태를 만듦. hook(쪽 번호)로 받는 도중 서버를 바꿈 */
  const sync = async (lim, hook) => { const S = new Map(); let r = null, pages = 0, maxB = 0, calls = 0;
    for (;;) { const q = r ? '&' + new URLSearchParams({ gen: r.gen, end: r.end, acl: r.acl, after: r.after }) : '';
      const x = await get('bc/full?lim=' + lim + q); calls = Math.max(calls, x.st.calls); if (x.r.status !== 200) return { err: x, S, pages };
      r = x.j; pages++; maxB = Math.max(maxB, Buffer.byteLength(JSON.stringify(r)));
      for (const w of r.rows) S.set(w.key.join('|'), w.rv + ':' + w.del);
      if (hook) await hook(pages); if (r.done) break; if (pages > 60) return { err: 'loop', S, pages }; }
    let c = { gen: r.gen, seq: r.seq, ord: r.ord, acl: r.acl }, end = null, pp = 0;
    for (;;) { const x = await T.pull(new URLSearchParams(Object.assign({ lim: 500 }, c, end == null ? {} : { end })).toString()); if (x.r.status !== 200) return { err: x, S, pages, full: r };
      for (const w of x.j.rows) { const k = w.key.join('|'); if (w.gone) S.delete(k); else S.set(k, w.rv + ':' + w.del); }
      c = { gen: x.j.gen, seq: x.j.seq, ord: x.j.ord, acl: x.j.acl }; end = x.j.end; if (x.j.done || ++pp > 20) break; }
    return { S, pages, maxB, full: r, calls }; };
  for (let i = 0; i < 25; i += 10) await T.save(Array.from({ length: Math.min(10, 25 - i) }, (_, j) => I('F' + String(i + j).padStart(2, '0'), 0)));
  await T.save([Bk('B1', 0, 100, 200), Bk('B2', 0, 300, 400)]); await T.save([Rc('R1', 0), Rc('R2', 0, { amt: 'enc:1', amt_v: 1, key_v: 1 }), Rc('R3', 0, { scope: 'ops' })]);
  await T.save([I('F03', one(T.db, "SELECT rv FROM bc_inst WHERE fid='F03'"), { del: 1 })]);
  const a = await sync(7);
  ck(!a.err && a.pages >= 5 && same(a.S, tblState()) && a.S.size === 30 && a.S.get('inst|F03').endsWith(':1'), `S4-01 전체 받기 7행씩 ${a.pages}쪽 → 편 25(지운 표식 1) · 블록 2 · 기록 3 = 표와 같음`, [a.err && a.err.j, a.pages, a.S.size]);
  { const pl = await T.pull('lim=5'), f1 = await get('bc/full?lim=5'), f3 = await get('bc/full?lim=500'); console.log('S4 calls (pull, full 1표, full 3표 끝까지)', [pl.st.calls, f1.st.calls, f3.st.calls]); }
  ck(a.full.seq === a.full.end && a.full.ord === 0 && a.calls <= 25, `S4-02 끝 순번 · 이어 받기 위치(ord) 포함 · 한 요청 D1 호출 ${a.calls}회`, [a.full.seq, a.full.ord, a.calls]);
  /* 받는 도중 저장: 아직 안 받은 편(F20) 수정 · 이미 받은 편(F00) 수정 · 새 편 추가 · 안 받은 편(F21) 삭제 */
  const rvOf = k => one(T.db, `SELECT rv FROM bc_inst WHERE fid='${k}'`);
  const b = await sync(5, async pg => { if (pg === 1) { await T.save([I('F20', rvOf('F20'), { body: { st: 'chg' } }), I('F00', rvOf('F00'), { body: { st: 'chg2' } }), I('F99', 0)]); await T.save([I('F21', rvOf('F21'), { del: 1 })]); } });
  ck(!b.err && same(b.S, tblState()) && b.S.size === 31, 'S4-03 받는 도중 수정 · 추가 · 삭제가 끼어도 전체 + 이어 받기 = 지금 표', [b.err && b.err.j, b.S.size]);
  const body1 = (await get('bc/full?lim=3')).j.rows.find(w => !w.del);
  ck(body1 && body1.d && body1.d.d1 === '2027-01-10' && body1.d.stn === 'ICN' && typeof body1.d.body === 'object', 'S4-04 행 내용(d)은 이어 받기와 같은 칸 이름 · 본문은 객체', body1);
  /* 권한 */
  T.grant('rev', 0); const noRev = await sync(500), recRow = (await get('bc/full?lim=500')).j.rows.find(w => w.tb === 'rec' && w.key[2] === 'R2');
  ck(!noRev.err && recRow && !('amt' in recRow.d), 'S4-05 매출 읽기 권한이 없으면 금액 항목 없이', recRow && recRow.d);
  T.grant('com', 0); const noCom = await sync(2);
  ck(!noCom.err && noCom.S.has('rec|sales|R3|2027-01-03') && !noCom.S.has('rec|sales|R1|2027-01-03') && noCom.S.size === 29, 'S4-06 영업 범위를 못 보면 그 기록만 빠지고(2행씩 받아도) 끝까지 전진', [noCom.err && noCom.err.j, noCom.S.size]);
  T.grant('ops', 0); const none = await get('bc/full'); ck(none.r.status === 403, 'S4-07 볼 권한이 하나도 없으면 403', none.r.status);
  ['ops', 'com', 'rev'].forEach(x => T.grant(x, 3));
  /* 고정 값이 변경되면 처음부터 */
  const p1 = (await get('bc/full?lim=5')).j, nx = more => get('bc/full?lim=5&' + new URLSearchParams(Object.assign({ gen: p1.gen, end: p1.end, acl: p1.acl, after: p1.after }, more)));
  ck((await nx({ after: '[9,"x"]' })).r.status === 400 && (await nx({ after: '[0]' })).r.status === 400 && (await nx({ after: 'x' })).r.status === 400, 'S4-08 위치 값이 틀리면 400');
  ck((await nx({ gen: 2 })).j.resync && (await nx({ acl: 'x' })).j.resync && (await nx({ end: p1.end + 99 })).j.resync, 'S4-09 세대 · 권한 표시 · 끝 순번이 맞지 않으면 409 resync');
  /* 변경 기록 정리 뒤(보존 하한) — 캐시 없는 기기는 이어 받기만으로는 못 받고, 전체 받기로는 받음 */
  const cut = one(T.db, "SELECT v FROM bc_meta WHERE k='seq'") - 2; T.db.exec(`DELETE FROM bc_log WHERE seq<=${cut}`); T.db.exec(`UPDATE bc_meta SET v='${cut}' WHERE k='min_cur'`);
  const old = await T.pull('lim=500'), c2 = await sync(6);
  ck(old.r.status === 409 && old.j.resync && !c2.err && same(c2.S, tblState()), 'S4-10 변경 기록을 정리한 뒤: 처음부터 이어 받기는 409, 전체 받기 + 이어 받기는 지금 표와 같음', [old.r.status, c2.err && c2.err.j]);
  const p2 = (await get('bc/full?lim=5')).j; T.db.exec(`UPDATE bc_meta SET v='${p2.end + 1}' WHERE k='min_cur'`); T.db.exec(`UPDATE bc_meta SET v='${p2.end + 1}' WHERE k='seq'`);
  const late = await get('bc/full?lim=5&' + new URLSearchParams({ gen: p2.gen, end: p2.end, acl: p2.acl, after: p2.after }));
  ck(late.r.status === 409 && late.j.resync, 'S4-11 받는 도중 보존 하한이 끝 순번을 넘으면 409 resync(처음부터)', late.r.status);
  /* 행 조회 */
  const rows = k => req(T.db, 'bc/rows', { cookie: T.C, env, body: { keys: k } });
  const r1 = await rows([['inst', 'F00'], ['inst', 'F03'], ['inst', 'none'], ['block', 'B1'], ['rec', 'sales', 'R2', '2027-01-03']]);
  ck(r1.r.status === 200 && r1.j.rows.length === 4 && r1.j.rows[0].d.body.st === 'chg2' && r1.j.rows[1].del === 1 && !r1.j.rows[1].d && r1.j.rows[3].d.amt === 'enc:1', 'S4-12 행 조회: 있는 행만 · 지운 행은 표식만 · 금액은 매출 권한자에게', r1.j);
  T.grant('rev', 0); T.grant('com', 0); const r2 = await rows([['rec', 'sales', 'R2', '2027-01-03'], ['rec', 'sales', 'R3', '2027-01-03']]);
  ck(r2.j.rows.length === 1 && r2.j.rows[0].key[2] === 'R3' && !('amt' in r2.j.rows[0].d), 'S4-13 행 조회도 읽기 범위 · 금액 규칙을 지킴', r2.j);
  ck((await rows(Array.from({ length: 51 }, (_, i) => ['inst', 'x' + i]))).r.status === 413 && (await rows([['inst']])).r.status === 400 && (await rows([['zzz', 'a']])).r.status === 400 && (await rows([])).r.status === 400, 'S4-14 행 조회 한도 51개 413 · 틀린 키 400');
  T.db.exec("UPDATE bc_meta SET v='0' WHERE k='on'"); ck((await get('bc/full')).r.status === 404 && (await rows([['inst', 'F00']])).r.status === 404, 'S4-15 기능을 끄면 두 경로 모두 404');
}
{ /* 큰 행: 한 쪽 크기 한도 */
  const T = await bcEnv(), big = 'x'.repeat(40000); for (let i = 0; i < 30; i++) await T.save([I('G' + String(i).padStart(2, '0'), 0, { body: { pad: big } })]);
  let r = null, pages = 0, got = 0, maxB = 0;
  for (;;) { const x = await req(T.db, 'bc/full?lim=500' + (r ? '&' + new URLSearchParams({ gen: r.gen, end: r.end, acl: r.acl, after: r.after }) : ''), { cookie: T.C, env: { SD_COMPANY: 'co-a' } }); r = x.j; pages++; got += (r.rows || []).length; maxB = Math.max(maxB, Buffer.byteLength(JSON.stringify(r))); if (r.done || pages > 20) break; }
  ck(got === 30 && pages >= 2 && maxB <= 900000, `S4-16 큰 행 30개(약 1.2MB) 전체 받기 → ${pages}쪽 · 한 쪽 최대 ${maxB.toLocaleString()}바이트`, [got, pages, maxB]);
}
// F3: 전체 응답 크기, 기록 정리와 같은 순번 중간 커서, 3열 키 50건
{
  const T=await bcEnv(), env={SD_COMPANY:'co-a'};
  const get=more=>req(T.db,'bc/full?'+new URLSearchParams(more),{cookie:T.C,env});
  const cursor=j=>new URLSearchParams({gen:j.gen,seq:j.seq,ord:j.ord,acl:j.acl}).toString();
  const zero=(await get({})).j;
  ck(zero.seq===0 && zero.ord===-1 && (await T.pull(cursor(zero))).j.done &&
    (await T.pull(cursor({...zero,ord:10}))).r.status===409, 'R4 empty cursor uses only -1');
  await T.save([I('i1',0),I('i2',0),I('i3',0)]);
  const mid=(await T.pull('lim=1')).j;
  T.db.exec("UPDATE bc_meta SET v='1' WHERE k='min_cur'");
  const live=(await T.pull(cursor(mid))).j;
  ck(live.rows?.length===2 && live.ord===2 && (await T.pull(cursor({...mid,ord:10}))).r.status===409,
    'R4 intact boundary: actual ord only');
  T.db.exec("UPDATE bc_meta SET v='0' WHERE k='min_cur'");
  T.db.exec('DELETE FROM bc_log');
  ck((await get({})).j.resync,'F3 gap above floor must stop');
  T.db.exec("UPDATE bc_meta SET v='1' WHERE k='min_cur'");
  ck((await T.pull(cursor(mid))).j.resync,'F3 pruned middle cursor cannot skip ord 1 and 2');
  const end=(await get({})).j;
  ck(end.seq===1&&end.ord===10&&(await T.pull(cursor(end))).j.done,'F3 pruned full cursor resumes');
  const keys=Array.from({length:50},(_,i)=>['rec','sales','R'+i,'2027-01-03']);
  for(let i=0;i<50;i+=10)await T.save(keys.slice(i,i+10).map(k=>Rc(k[2],0)));
  const read=await req(T.db,'bc/rows',{env,cookie:T.C,body:{keys}});
  ck(read.j.rows?.length===50,'F3 read 50 record keys');
  const next=(await T.pull(cursor(end))).j;
  ck(next.done && next.rows?.length===50 && next.rows[0].seq===2 && next.rows[0].ord===0 && next.ord===9,
    'R4 resume after pruned end includes first and last ord');
  T.grant('com',0);
  const hide=await get({lim:4});
  ck(hide.j.done&&hide.j.rows.length===3&&!hide.j.after,'F3 hidden record keys absent from cursor');
}
{
  const T=await bcEnv(), env={SD_COMPANY:'co-a'};
  for(let i=0;i<20;i++)assert.equal((await T.save([I(String(i).padStart(4,'0')+'편'.repeat(55),0,{body:{txt:'가'.repeat(14945)}})])).r.status,200);
  let q={},ok=true,keys=[],pages=0;
  while(pages++<5){
    const {j}=await req(T.db,'bc/full?'+new URLSearchParams(q),{cookie:T.C,env});
    ok=ok&&Buffer.byteLength(JSON.stringify(j))<=900000;
    keys.push(...j.rows.map(x=>x.key[1]));
    if(j.done)break;
    q={gen:j.gen,acl:j.acl,end:j.end,after:j.after};
  }
  ck(ok&&keys.length===20&&new Set(keys).size===20&&pages===2,'F3 UTF-8 response includes keys and envelope');
}
// 25행의 추정 합은 90만 미만. 실제 키와 응답까지 넣으면 마지막 순번 중간에서 잘린다.
{
  const T=await bcEnv(),env={SD_COMPANY:'co-a'};
  const line=(i,n)=>I(String(i).padStart(4,'0')+'편'.repeat(55),0,{body:{txt:'가'.repeat(n)}});
  for(let i=0;i<15;i++)assert.equal((await T.save([line(i,18600)])).r.status,200);
  assert.equal((await T.save(Array.from({length:10},(_,i)=>line(15+i,1795)))).r.status,200);
  for(const path of ['full','pull']){
    const read=q=>req(T.db,'bc/'+path+'?'+new URLSearchParams(q),{cookie:T.C,env});
    const a=(await read({lim:500})).j,{gen,end,acl}=a,w=a.rows.at(-1);
    const pos=path==='full'?{after:a.after}:{seq:a.seq,ord:a.ord};
    const aligned=path==='full'?a.after===JSON.stringify([0,w.key[1]]) && !('ord' in a) && !('seq' in a):
      a.seq===w.seq && a.ord===w.ord;
    const b=(await read({gen,end,acl,...pos})).j;
    ck(!a.done && aligned && a.rows.length===24 && b.done && b.rows.length===1 && b.seq===16 && b.ord===9 &&
       [a,b].every(j=>Buffer.byteLength(JSON.stringify(j))<=900000) &&
       new Set([...a.rows,...b.rows].map(x=>x.key[1])).size===25,'R4 '+path+' byte cut, exact cursor and final ord');
  }
}
console.log(`\n== gapi_bc2: ${OK} ok / ${BAD.length} FAIL`, BAD);
process.exit(BAD.length ? 1 : 0);
