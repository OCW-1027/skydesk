// Garrula 표 판 5(3.44.20) 자료 → 판 6(3.45.0 결재) → 판 7(3.46 웹 푸시) 올리기 시험. G_OLD6(3.45.7의 서버 파일)을 주면 판 6 자료 → 판 7도 확인. 실행: G_OLD=<3.44.20의 garrula_api.js 경로> node tests/gapi_apv_mig.mjs
//   옛 파일 만들기: git show 1de6459:commercial/server/garrula_api.js > /tmp/garrula_old.js
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OLD = process.env.G_OLD, NEW = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), VER = +/const VER = (\d+)/.exec(fs.readFileSync(NEW, 'utf8'))[1];   // W524-09: 지금 서버 판은 서버 파일에서
if (!OLD || !fs.existsSync(OLD)) { console.log('G_OLD(3.44.20의 garrula_api.js)가 필요합니다 — git show 1de6459:commercial/server/garrula_api.js > /tmp/garrula_old.js'); process.exit(2); }
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
const GDB = { prepare: s => new St(s), async batch(list) { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
const load = async (f, k) => { const t = `/tmp/garrula_mig_${process.pid}_${k}.mjs`; fs.writeFileSync(t, fs.readFileSync(f, 'utf8')); return (await import(t)).onRequest; };
const O = 'http://g.test'; let fn = await load(OLD, 'old'), ck0 = '';
async function call(m, p, body) { const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.1' }, ck0 ? { Cookie: ck0 } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await fn({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env: { GDB }, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) ck0 = 'gs=' + mm[1]; } let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j]; }
let OKN = 0; const BAD = []; const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 300))); if (c) OKN++; else BAD.push(m); };
let [st, j] = await call('POST', 'setup', { lid: 'admin', nm: '관리자', pw: 'Admin-pass-01', dept: '영업기획팀' }); ck(st === 200, '옛 서버(판 5): 첫 관리자');
await call('POST', 'admin/seed'); [st, j] = await call('POST', 'msgs', { ch: 'ops', x: '판 5에서 쓴 글' }); const mid = j.msg && j.msg.id;
[st, j] = await call('GET', 'cfg'); ck(j.ver === 5, '옛 서버 표 판 5', j);
[st, j] = await call('GET', 'sync?ev=0&cv='); const U0 = j.users.length, C0 = j.chans.map(c => c.id).sort().join(), M0 = sq.prepare(`SELECT COUNT(*) AS n FROM msgs`).get().n;
fn = await load(NEW, 'new');
[st, j] = await call('GET', 'cfg'); ck(j.ver === 32, '새 서버: 표 판 23', j);
{ const mk = sq.prepare(`SELECT lid FROM users WHERE mk=1`).all(), [, ja] = await call('GET', 'acl/me'); ck(mk.length === 1 && ja.ok && ja.mk === 1 && ja.acl.pay.lvl === 4, '판 8: 가장 먼저 만든 관리자가 메이커 · 권한 표 생김', [mk, ja.mk]); }
[st, j] = await call('GET', 'sync?ev=0&cv='); const C1 = j.chans.map(c => c.id).filter(x => x.slice(0, 2) !== 'a:').sort().join();
ck(st === 200 && j.users.length === U0 && C1 === C0 && j.chans.some(c => c.k === 'apv') && j.apv && j.apv.todo === 0, '로그인 유지 · 사용자 · 채널 그대로 + 결재 알림 채널 추가', [st, j.users && j.users.length, U0]);
ck(sq.prepare(`SELECT COUNT(*) AS n FROM msgs`).get().n === M0 && !!sq.prepare(`SELECT 1 AS x FROM msgs WHERE id=?`).get(mid), '글 그대로');
[st, j] = await call('GET', 'apv/forms'); ck(st === 200 && j.forms.length === 4, '기본 양식 4종 생김', j.forms && j.forms.length);
[st, j] = await call('POST', 'admin/forms', { id: 'f_leave', nm: '휴가 신청(고침)', spec: j.forms.find(f => f.id === 'f_leave').spec }); ck(st === 200, '양식 고치기');
sq.prepare(`UPDATE meta SET v='5' WHERE k='ver'`).run(); fn = await load(NEW, 'new2');
[st, j] = await call('GET', 'apv/forms'); ck(sq.prepare(`SELECT COUNT(*) AS n FROM users WHERE mk=1`).get().n === 1, '판 올리기를 다시 거쳐도 메이커는 한 명');
ck(j.forms.length === 4 && j.forms.some(f => f.nm === '휴가 신청(고침)'), '판 올리기를 다시 거쳐도 관리자가 고친 양식을 덮지 않음 · 겹쳐 생기지 않음', j.forms && j.forms.map(f => f.nm));
[st, j] = await call('POST', 'apv/docs', { form: 'f_leave', ttl: '판 6 첫 문서', body: { kind: '연차', from: '2027-01-05', to: '2027-01-05' } }); ck(st === 200 && j.doc.steps.length === 1, '옛 시연 자료(본부장 없음)에서도 기안 가능(부서장 1단계)', [st, j.err]);
[st, j] = await call('GET', 'push'); ck(st === 200 && j.on === 0 && Array.isArray(j.subs) && j.subs.length === 0 && sq.prepare(`SELECT COUNT(*) AS n FROM push_subs`).get().n === 0, '판 7: 푸시 표가 생기고(빈 채), 열쇠가 없어 꺼진 상태', [st, j.on]);
/* 판 6(3.45.7) 자료 → 판 7: 결재 문서 · 카드 · 위임이 그대로 */
if (process.env.G_OLD6 && fs.existsSync(process.env.G_OLD6)) {
  const sq2 = new DatabaseSync(':memory:'); class S2 extends St { bind(...a) { const x = new S2(this.sql, norm(a)); return x; } async first() { const r = sq2.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; } async all() { return { results: sq2.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; } async run() { const r = sq2.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
  const DB2 = { prepare: q => new S2(q), async batch(list) { sq2.exec('BEGIN'); try { const o = []; for (const q of list) o.push(await q.run()); sq2.exec('COMMIT'); return o; } catch (e) { sq2.exec('ROLLBACK'); throw e; } } }; let f2 = await load(process.env.G_OLD6, 'old6'), ck2 = '';
  const c2 = async (m, p, body) => { const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.2' }, ck2 ? { Cookie: ck2 } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }); const r = await f2({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env: { GDB: DB2 }, waitUntil: () => { } }); const sc = r.headers.get('Set-Cookie'); if (sc) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) ck2 = 'gs=' + mm[1]; } let o = {}; try { o = await r.json(); } catch (e) { } return [r.status, o]; };
  await c2('POST', 'setup', { lid: 'admin', nm: '관리자', pw: 'Admin-pass-01', dept: '영업기획팀' }); await c2('POST', 'admin/seed'); let [s6, j6] = await c2('GET', 'cfg'); const v6 = j6.ver;
  [s6, j6] = await c2('POST', 'apv/docs', { form: 'f_leave', ttl: '판 6 문서', body: { kind: '연차', from: '2027-01-05', to: '2027-01-05' } }); const d6 = j6.id, n6 = sq2.prepare(`SELECT COUNT(*) AS n FROM msgs`).get().n, a6 = sq2.prepare(`SELECT COUNT(*) AS n FROM apv_docs`).get().n;
  f2 = await load(NEW, 'new7'); [s6, j6] = await c2('GET', 'cfg'); const v7 = j6.ver; const [s7, j7] = await c2('GET', 'apv/docs/' + d6), [s8, j8] = await c2('GET', 'push');
  ck(v6 === 6 && v7 === VER && sq2.prepare(`SELECT COUNT(*) AS n FROM users WHERE mk=1`).get().n === 1 && s7 === 200 && j7.doc.ttl === '판 6 문서' && sq2.prepare(`SELECT COUNT(*) AS n FROM apv_docs`).get().n === a6 && sq2.prepare(`SELECT COUNT(*) AS n FROM msgs`).get().n >= n6 && s8 === 200 && j8.subs.length === 0, '판 6(3.45.7) 자료 → 판 10: 로그인 유지 · 결재 문서 · 글 그대로 + 푸시 표 · 메이커 한 명', [v6, v7, s7, s8]);
}
console.log(`\n== gapi_apv_mig: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
