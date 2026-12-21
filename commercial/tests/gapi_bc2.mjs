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
  ck(d.r.status === 403 && T.snap() === s0, 'S2-12 담당 편을 담당 밖으로 옮기기 → 403(바뀐 뒤도 검사)', [d.r.status]);
  T.db.exec(`UPDATE users SET stn='' WHERE id='${T.uid}'`); await T.save([I('F4', 0, { body: { fr: 'ICN', to: 'NRT' } })]); T.db.exec(`UPDATE users SET stn='GMP' WHERE id='${T.uid}'`);
  const e = await T.save([I('F4', one(T.db, "SELECT rv FROM bc_inst WHERE fid='F4'"), { body: { fr: 'GMP', to: 'CJU' } })]);
  ck(e.r.status === 403, 'S2-13 담당 밖 편을 담당 공항으로 옮기기 → 403(바뀌기 전도 검사)', [e.r.status]);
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
    pages++; got += p.j.rows.length; maxB = Math.max(maxB, JSON.stringify(p.j).length); ({ seq, ord, end, gen, acl } = p.j); if (p.j.done || pages > 20) break; }
  ck(got === 30 && pages >= 2 && maxB < 1100000, `S2-17 큰 행 30개(약 1.2MB) → ${pages}쪽으로 나눠 모두 받음 · 한 쪽 최대 ${maxB.toLocaleString()}자`, [got, pages, maxB]);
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
console.log(`\n== gapi_bc2: ${OK} ok / ${BAD.length} FAIL`, BAD);
process.exit(BAD.length ? 1 : 0);
