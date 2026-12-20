// node tests/gapi_fresh.mjs. G_HISTORY가 있으면 1.mjs~32.mjs를 순서대로 거친다.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { onRequest } from '../server/garrula_api.js';
import { onRequest as v1 } from '../server/garrula_api_v1.js';

const mem = () => new DatabaseSync(':memory:');
const one = (db, s) => Object.values(db.prepare(s).get())[0];
const ver = db => Number(one(db, "SELECT v FROM meta WHERE k='ver'"));
async function cfg(db, api = onRequest, limit = 50) {
  let calls = 0, alters = 0, at = 0;
  const cuts = [0], writes = [];
  function hit() { if (++calls > limit) throw Error('D1 limit'); }
  function write({ sql, args }) {
    if (/^ALTER /i.test(sql)) alters++;
    const r = db.prepare(sql).run(...args);
    writes.push({ sql, args });
    if (/INTO meta.*'ver'/i.test(sql)) at = calls;
    return { meta: { changes: r.changes } };
  }
  const stmt = (sql, args = []) => ({
    sql, args, bind: (...a) => stmt(sql, a),
    first() { hit(); return db.prepare(sql).get(...args) ?? null; },
    all() { hit(); return { results: db.prepare(sql).all(...args) }; },
    run() { hit(); return write(this); }
  });
  const GDB = { prepare: stmt, batch(list) {
    hit(); db.exec('BEGIN');
    const start = writes.length;
    try {
      const out = list.map(write);
      db.exec('COMMIT'); cuts.push(writes.length); return out;
    } catch (e) { db.exec('ROLLBACK'); writes.length = start; throw e; }
  } };
  if (api._t?.G) Object.assign(api._t.G, { ok: 0, wait: 0 });
  const r = await api({ env: { GDB }, request: new Request('https://local.test/api/g/cfg') });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.ok(body.ok && calls <= limit);
  if (api === onRequest) {
    assert.equal(body.ver, 33); assert.equal(ver(db), 33);
    assert.equal(one(db, 'PRAGMA integrity_check'), 'ok');
  }
  return { calls, at, alters, cuts, writes };
}
function shape(db) {
  const all = s => db.prepare(s).all();
  const tables = all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  const cols = tables.map(({ name }) => [name, all("SELECT name,type,\"notnull\",dflt_value,pk,hidden FROM pragma_table_xinfo('"+name+"') ORDER BY name")]);
  const other = all("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE type IN ('index','trigger') ORDER BY type,name");
  return { cols, other };
}
const fresh = mem(), a = await cfg(fresh), ref = shape(fresh);
assert.equal(a.alters, 0); assert.ok(a.at && a.cuts.length > 1);
const sizes = db => ['apv_forms','brd_boards'].map(t => one(db,'SELECT COUNT(*) FROM '+t));
console.log('ok fresh',a.calls,a.at,a.alters,ref.cols.length,ref.cols.flatMap(x=>x[1]).length,ref.other.length,sizes(fresh));
for (const [i, end] of a.cuts.entries()) {
  const d = mem();
  for (const { sql, args } of a.writes.slice(0,end)) d.prepare(sql).run(...args);
  if (i) d.exec("INSERT INTO users(id,nm) VALUES('t','테스트'); INSERT INTO apv_forms(id,nm,spec) VALUES('f_leave','유지','{}') ON CONFLICT(id) DO UPDATE SET nm='유지'; INSERT INTO brd_boards(id,nm) VALUES('b_notice','유지') ON CONFLICT(id) DO UPDATE SET nm='유지'");
  const b = await cfg(d);
  assert.equal(b.alters,0); assert.deepEqual(shape(d),ref); assert.deepEqual(sizes(d),sizes(fresh));
  if (i) for (const [tb,id,nm] of [['users','t','테스트'],['apv_forms','f_leave','유지'],['brd_boards','b_notice','유지']])
    assert.equal(d.prepare('SELECT nm FROM '+tb+' WHERE id=?').get(id).nm,nm);
  console.log('ok cut',i,b.calls,b.at,b.alters); d.close();
}
const old = mem();
await cfg(old,v1,Infinity); assert.equal(ver(old),1);
old.exec("INSERT INTO users(id,nm) VALUES('t','테스트')");
if (process.env.G_HISTORY) for (let i=2;i<=32;i++) {
  const u = pathToFileURL(resolve(process.env.G_HISTORY,i+'.mjs'));
  await cfg(old,(await import(u)).onRequest,Infinity); assert.equal(ver(old),i);
}
await cfg(old,onRequest,Infinity); assert.deepEqual(shape(old),ref);
assert.equal(one(old,"SELECT nm FROM users WHERE id='t'"),'테스트');
console.log('ok upgrade',process.env.G_HISTORY?'1..33':'1 -> 33');
const partial = mem();
partial.exec("CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT); INSERT INTO meta VALUES('keep','yes')");
const c = await cfg(partial); assert.deepEqual(shape(partial),ref);
assert.equal(one(partial,"SELECT v FROM meta WHERE k='keep'"),'yes');
console.log('ok meta only',c.calls,c.at,c.alters);
// 구판의 첫 CREATE 묶음만 남고 ver가 없는 경우와 각 ADD COLUMN 직후.
const model = mem();
model.exec("CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT); INSERT INTO meta VALUES('ver','1')");
const prev = await cfg(model,onRequest,Infinity);
const adds = prev.writes.filter(w => /^ALTER TABLE .* ADD COLUMN /i.test(w.sql));
assert.equal(adds.length,49);
let peak = 0;
for (let n=0;n<=adds.length;n++) {
  const d = mem();
  for (const w of prev.writes.slice(0,prev.cuts[1]).concat(adds.slice(0,n))) d.prepare(w.sql).run(...w.args);
  d.exec("INSERT INTO users(id,nm) VALUES('u','가상')");
  const r = await cfg(d);
  assert.equal(r.alters,adds.length-n); assert.deepEqual(shape(d),ref);
  assert.equal(one(d,"SELECT nm FROM users WHERE id='u'"),'가상');
  peak = Math.max(peak,r.calls); d.close();
}
console.log('ok legacy cuts',adds.length+1,peak);
// 초기 판 6 위임 행이 있는 경우도 판 33의 sync가 읽을 수 있어야 한다.
const early = mem();
early.exec("CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT); INSERT INTO meta VALUES('ver','6'); CREATE TABLE apv_deleg(uid TEXT PRIMARY KEY,to_uid TEXT,from_t INTEGER,until_t INTEGER,u INTEGER); INSERT INTO apv_deleg VALUES('u','v',1,2,3)");
await cfg(early,onRequest,Infinity);
assert.deepEqual(shape(early),ref);
assert.equal(one(early,"SELECT g.ann FROM apv_deleg g WHERE uid='u' AND to_uid='v' AND u=3"),0);
console.log('ok early 6');
