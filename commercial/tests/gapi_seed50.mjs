// node tests/gapi_seed50.mjs — 로컬 SQLite. batch 전체가 호출 한 번이다.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../server/garrula_api.js';
Date.now = () => Date.parse('2026-12-20T03:00:00Z');
const db = new DatabaseSync(':memory:');
const one = s => Object.values(db.prepare(s).get())[0];
let calls, stop, cut, last, cookie = '', hook;
function hit() { if (++calls > 50) throw Error('limit'); if (calls === stop) throw Error('cut'); }
const stmt = (sql, a = []) => ({
  sql, bind: (...v) => stmt(sql, v.map(x => x ?? null)),
  first() { hit(); return db.prepare(sql).get(...a) ?? null; },
  all() { hit(); return { results: db.prepare(sql).all(...a) }; },
  run(inner = false) { if (!inner) hit(); return { meta: db.prepare(sql).run(...a) }; }
});
const GDB = { prepare: stmt, async batch(list) {
  hit();
  const demo = list.some(s => s.sql.includes('DELETE FROM users WHERE demo=1'));
  if (demo) {
    last = list.map(s => s.sql);
    let packed = false;
    for (const s of last) {
      if (s.startsWith('UPDATE pd_rv SET k=-1')) packed = true;
      if (packed) assert.doesNotMatch(s,/FROM pd_rv/i);
      if (s.startsWith('UPDATE pd_rv SET k=1,')) packed = false;
    }
    assert.ok(!packed);
    hook?.();
  }
  db.exec('BEGIN');
  try {
    const out = list.map((s, i) => {
      if (demo && cut === i) throw Error('cut');
      return s.run(true);
    });
    if (demo && cut === list.length) throw Error('cut');
    db.exec('COMMIT'); return out;
  } catch (e) { db.exec('ROLLBACK'); throw e; }
} };
async function api(p, b = {}, status = 200) {
  calls = 0;
  const origin = 'https://test.invalid';
  const request = new Request(origin + '/api/g/' + p, {
    method: b ? 'POST' : 'GET', body: b ? JSON.stringify(b) : undefined,
    headers: { Origin: origin, 'X-G':'1', Cookie:cookie, 'Content-Type':'application/json' }
  });
  const r = await onRequest({ request, env:{ GDB }, waitUntil() {} });
  cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie;
  assert.equal(r.status, status, p);
  assert.ok(calls <= 45);
  return calls;
}
await api('setup', { lid:'localtest', nm:'가상담당', dept:'영업기획팀',
  pw:crypto.randomUUID()+crypto.randomUUID().toUpperCase() });
for (const n of [400,400,400,400,135])
  await api('crew/pool', {rows:[{job:'cc',rank:'CC',base:'ICN',n}]});
await api('pd/cfg', null);
db.exec("INSERT INTO apv_docs(id,ttl,by_uid) SELECT 'keep','test',id FROM users WHERE bot=0");
const counts = () => 'users hr_emp cr_crew cr_pairs wk_month wk_close pay_slips apv_docs doc_pages res_books ctr_docs mk_rows msgs trn_recs'
  .split(' ').map(t => t==='mk_rows' && !one("SELECT count(*) FROM sqlite_master WHERE name='mk_rows'") ? 0 : one('SELECT count(*) FROM '+t));
const state = () => [counts(), one("SELECT v FROM meta WHERE k='cv'"), one('SELECT sum(n) FROM apv_seq'),
  one('SELECT n FROM pd_rv WHERE k=1'), one('SELECT count(*) FROM audit'), one('SELECT min(id) FROM msgs')];
const add = 'admin/seed', del = 'admin/unseed';
const before = counts(), first = await api(add), expected = counts();
const check = () => {
  assert.deepEqual(counts(), expected);
  assert.equal(one('SELECT count(*) FROM users WHERE demo=1'),124);
  assert.equal(one('SELECT count(*) FROM users WHERE demo=2'),1735);
  assert.equal(one('SELECT count(*) FROM pay_slips'),124);
  assert.equal(one('SELECT count(*) FROM cr_crew WHERE uid IN (SELECT id FROM users WHERE demo=1)'),18);
  assert.equal(one("SELECT count(*) FROM apv_docs WHERE id='keep'"),1);
  assert.equal(one('SELECT count(*) FROM pd_rv WHERE k=-1'),0);
  assert.equal(one('SELECT n FROM pd_rv WHERE k=2'),0);
  assert.equal(one("SELECT count(*) FROM users WHERE bot=0 AND (dept<>'영업기획팀' OR hq<>'')"),0);
};
check();
const repeat = await api(add);
check();
console.log('ok   seed/replay', first, repeat, last.length);
const points = [0, ...['DELETE FROM users','INSERT INTO users','INSERT INTO msgs','INSERT INTO apv_docs',
  'INSERT INTO hr_emp','INSERT INTO cr_pairs','INSERT INTO wk_month','INSERT INTO pay_slips',
  'INSERT INTO doc_pages','INSERT INTO res_items','INSERT INTO ctr_docs','INSERT INTO trn_recs',
  'INSERT INTO mk_rows','INSERT INTO audit'].map(x => last.findIndex(s=>s.startsWith(x))), last.length];
async function interrupt(p, at, n) {
  const old = state();
  cut = at; stop = n;
  const log = console.error;
  console.error = (...a) => { if (!String(a[1]).includes('Error: cut')) log(...a); };
  try { await api(p, {}, 500); } finally { console.error = log; cut = stop = undefined; }
  assert.deepEqual(state(), old);
  await api(p);
  if (p === del) { assert.deepEqual(counts(), before); await api(add); }
  check();
}
for (const i of points) { assert.ok(i>=0); await interrupt(add, i); }
for (let i=1;i<=repeat;i++) await interrupt(add, undefined, i);
console.log('ok   rollback/retry', points.length, repeat);
onRequest._t.G.ok = 0;
console.log('ok   startup', await api(add));
check();
hook = () => db.exec('UPDATE apv_seq SET n=n+1');
await api(add, {}, 409); hook = null; check();
console.log('ok   sequence conflict');
const remove = await api(del), end = last.length;
assert.deepEqual(counts(), before);
await api(add);
for (const i of [0, Math.floor(end/2), end]) await interrupt(del,i);
for (let i=1;i<=remove;i++) await interrupt(del, undefined, i);
console.log('ok   unseed/retry', remove);
