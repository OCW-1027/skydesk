// 판 36(3.156.0) Garrula 인용 답글 · 프로필 사진 · 채널 이모지 · 내 목록 설정 — 서버 시험. 실행: node tests/gapi_g36.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_g36_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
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

MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
const A = await mkUser('a1', '직원 가', '영업기획팀'), B = await mkUser('b1', '직원 나', '영업기획팀'), V = await mkUser('v1', '조회자', '객실팀', 'V');
const ver = () => sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v, n = (q, ...a) => sq.prepare(q).get(...a).n, TB = `SELECT COUNT(*) n FROM sqlite_master WHERE name IN ('msg_q','u_photo','ch_ic')`;
/* 1. 판 올림 */
ck(ver() === '41' && n(TB) === 3, '새 DB → 판 36 · 표 3');
{ sq.exec(`DROP TABLE msg_q; DROP TABLE u_photo; DROP TABLE ch_ic; UPDATE meta SET v='35' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; let c = 0; const op = GDB.prepare; GDB.prepare = s => { c++; return op(s); }; await call(MK, 'GET', 'cfg'); GDB.prepare = op; ck(ver() === '41' && n(TB) === 3 && c <= 95, `판 35 → 36 이전(문장 ${c}개)`, ver()); }
{ sq.exec(`DROP TABLE msg_q; UPDATE meta SET v='35' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; const ob = GDB.batch; GDB.batch = l => l.some(s => /msg_q/.test(s.sql)) ? Promise.reject(new Error('injected')) : ob(l); await call(MK, 'GET', 'cfg'); GDB.batch = ob; ck(ver() === '35', '만들기 실패 → 판 35에 머묾'); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(ver() === '41' && n(TB) === 3, '다시 시도 → 판 36'); }
{ sq.exec(`DROP TABLE ch_ic; CREATE TABLE ch_ic(ch TEXT, zz TEXT); INSERT INTO ch_ic VALUES('x','y'); UPDATE meta SET v='35' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(ver() === '35' && n(`SELECT COUNT(*) n FROM ch_ic`) === 1, '정의가 다른 표 → 지우지 않고 판 35에 머묾'); sq.exec(`DROP TABLE ch_ic`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(ver() === '41', '정리 뒤 판 36'); }
// 판 35 → 36 기록 실패. 대기 중에는 완료로 알리지 않고 1분 뒤 원래 자료로 재개한다.
{
  sq.exec("UPDATE meta SET v='35' WHERE k='ver'");
  T.G.ok=0; T.G.wait=0;
  HOOK={re:/INSERT INTO meta.*'ver'/,fn:async()=>{throw Error('test only')}};
  const fail=await call(A,'GET','cfg'), wait=await call(A,'GET','sync?ev=0');
  ck(ver()==='35'&&fail[0]===200&&fail[1].ver===35&&wait[0]===503, '미완료 판 명시 · 동기화 유예');
  SKEW+=59000;
  ck((await call(A,'GET','cfg'))[1].ver===35&&ver()==='35','59초에는 대기');
  SKEW+=2000;
  ck((await call(A,'GET','cfg'))[1].ver===41&&ver()==='41'&&n(TB)===3,'61초에는 자동 재시도');
}
/* 2. 인용 */
const sync = async U => (await call(U, 'GET', 'sync?ev=0&cv='))[1], say = async (U, ch, x, o) => call(U, 'POST', 'msgs', Object.assign({ ch, x }, o || {}));
const cid = (await call(A, 'POST', 'chans', { nm: '노선 협의', kind: 'priv', mem: [B.id] }))[1].id, dm = (await call(A, 'POST', 'dm', { uids: [B.id] }))[1].id, dm2 = (await call(A, 'POST', 'dm', { uids: [V.id] }))[1].id;
const m1 = (await say(A, dm, '결과표를 오후 2시까지 보내 드리겠습니다.'))[1].msg; let r = await say(B, dm, 'B안 기준으로 부탁드립니다.', { q: m1.id }); const m2 = r[1].msg;
ck(r[0] === 200 && m2.q && m2.q.id === m1.id && m2.q.by === A.id && m2.q.x === m1.x, 'DM 인용 답글', r);
{ const h = (await call(A, 'GET', 'chans/' + dm + '/msgs'))[1].msgs, x = h.find(z => z.id === m2.id), y = h.find(z => z.id === m1.id); ck(x.q.x === m1.x && !('q' in y), '지난 글 읽기에 인용이 붙고, 인용 아닌 글에는 없음', [x, y]); }
{ const e0 = (await sync(A)).ev; const z = (await say(B, dm, '하나 더', { q: m1.id }))[1].msg; const s = (await call(A, 'GET', 'sync?ev=' + e0 + '&cv='))[1]; ck(s.msgs.find(q => q.id === z.id).q.id === m1.id, '동기화에도 인용이 붙음'); }
await call(A, 'PATCH', 'msgs/' + m1.id, { x: '결과표를 오후 3시까지 보내 드리겠습니다.' }); { const x = (await call(B, 'GET', 'chans/' + dm + '/msgs'))[1].msgs.find(z => z.id === m2.id); ck(/3시/.test(x.q.x), '인용한 글이 수정되면 수정한 내용으로'); }
await call(A, 'DELETE', 'msgs/' + m1.id); { const x = (await call(B, 'GET', 'chans/' + dm + '/msgs'))[1].msgs.find(z => z.id === m2.id); ck(x.q.del === 1 && x.q.x === '' && x.q.by === '', '인용한 글이 지워지면 내용 없이 「삭제된 글」', x.q); }
ck((await say(B, dm, '삭제된 글 인용', { q: m1.id }))[0] === 400, '삭제된 글은 인용할 수 없음');
const s1 = (await say(A, dm2, '비밀 이야기입니다'))[1].msg;
ck((await say(B, dm, '훔쳐보기', { q: s1.id }))[0] === 400 && (await say(A, cid, '다른 방 인용', { q: s1.id }))[0] === 400, '다른 대화방의 글은 인용할 수 없음(내용이 새지 않음)');
sq.prepare(`INSERT INTO msg_q(msg, ref) VALUES(?,?) ON CONFLICT(msg) DO UPDATE SET ref=excluded.ref`).run(m2.id, s1.id); { const x = (await call(B, 'GET', 'chans/' + dm + '/msgs'))[1].msgs.find(z => z.id === m2.id); ck(x.q.del === 1 && !x.q.x, '저장값이 다른 방 글을 가리켜도 내용을 내보내지 않음'); }
{ const p = (await say(A, cid, '원글'))[1].msg, a1 = await say(B, cid, '재전송 시험', { q: p.id, req: 'k1' }), a2 = await say(B, cid, '재전송 시험', { q: p.id, req: 'k1' }), a3 = await say(B, cid, '재전송 시험', { req: 'k1' }); ck(a1[1].msg.id === a2[1].msg.id && a2[1].msg.q.id === p.id && a3[0] !== 200 && n(`SELECT COUNT(*) n FROM msgs WHERE body='재전송 시험'`) === 1, '같은 글 다시 보내기는 한 건 · 인용이 다르면 거절', [a1, a2, a3]);
  await call(B, 'POST', 'msgs/' + a1[1].msg.id + '/save'); await call(B, 'POST', 'msgs/' + a1[1].msg.id + '/pin'); ck((await call(B, 'GET', 'saved'))[1].msgs[0].q.id === p.id && (await call(A, 'GET', 'chans/' + cid + '/pins'))[1].msgs[0].q.id === p.id, '저장 · 고정 목록에도 인용'); }
for (const q of [5, {}, [], 'x'.repeat(500)]) { const z = await say(B, cid, '이상한 인용 값', { q }); ck(z[0] === 400 || (z[0] === 200 && !z[1].msg.q), '이상한 인용 값 ' + JSON.stringify(q).slice(0, 12), z); }
/* 3. 사진 */
const b64 = a => Buffer.from(a).toString('base64'), JPG = 'data:image/jpeg;base64,' + b64([255, 216, 255, 224, ...Array(60).fill(7)]), PNG = 'data:image/png;base64,' + b64([137, 80, 78, 71, 13, 10, 26, 10, ...Array(40).fill(1)]), WEBP = 'data:image/webp;base64,' + b64([...Buffer.from('RIFF'), 1, 2, 3, 4, ...Buffer.from('WEBPVP8 '), ...Array(20).fill(3)]);
const raw = async (U, p, h) => onRequest({ request: new Request(O + '/api/g/' + p, { headers: Object.assign({ 'CF-Connecting-IP': '10.0.0.' + U.n }, U.ck ? { Cookie: U.ck } : {}, h || {}) }), env, waitUntil: () => { } });
for (const [k, v] of [['JPG', JPG], ['PNG', PNG], ['WEBP', WEBP]]) ck((await call(A, 'POST', 'me/photo', { img: v }))[0] === 200, '사진 등록 ' + k);
{ const u = (await sync(B)).users.find(x => x.id === A.id), s = await raw(B, 'photo/' + A.id + '?v=' + u.ph), buf = Buffer.from(await s.arrayBuffer()); ck(u.ph > 0 && s.status === 200 && s.headers.get('content-type') === 'image/webp' && b64(buf) === WEBP.split(',')[1] && /private/.test(s.headers.get('cache-control')) && s.headers.get('x-content-type-options') === 'nosniff', '다른 직원이 사진을 봄(형식 · 캐시 · nosniff)', [u.ph, s.status]); }
ck((await sync(A)).me.ph > 0 && !(await sync(A)).users.some(x => x.b64), '내 정보에 사진 판 · 목록에 사진 자료는 없음');
ck((await raw({ n: 77, ck: '' }, 'photo/' + A.id)).status === 401, '로그인하지 않으면 사진을 볼 수 없음'); ck((await raw(B, 'photo/none')).status === 404 && (await raw(B, 'photo/' + B.id)).status === 404, '없는 사람 · 사진 없는 사람 404');
for (const [k, v] of [['SVG', 'data:image/svg+xml;base64,' + b64(Buffer.from('<svg/>'))], ['HTML을 PNG라고', 'data:image/png;base64,' + b64(Buffer.from('<html><script>1</script></html>'))], ['JPG 내용을 PNG라고', JPG.replace('jpeg', 'png')], ['GIF', 'data:image/gif;base64,R0lGODlh'], ['너무 큰 것', 'data:image/jpeg;base64,/9j/' + 'A'.repeat(60000)], ['base64 아님', 'data:image/png;base64,iVBOR"onerror=1'], ['주소', 'https://a.b/c.png'], ['없음', undefined], ['숫자', 5]]) ck((await call(A, 'POST', 'me/photo', { img: v }))[0] === 400, '사진 거절: ' + k);
ck((await call(B, 'POST', 'photo/' + A.id + '/del'))[0] === 403 && (await call(MK, 'POST', 'photo/' + A.id + '/del'))[0] === 200 && !(await sync(B)).users.find(x => x.id === A.id).ph, '남의 사진 삭제는 관리자만');
await call(B, 'POST', 'me/photo', { img: PNG }); await call(B, 'POST', 'me/photo', { img: '' }); ck(n(`SELECT COUNT(*) n FROM u_photo`) === 0, '내 사진 삭제');
{ let c = 0; for (let i = 0; i < 25; i++) if ((await call(B, 'POST', 'me/photo', { img: PNG }))[0] === 429) c++; ck(c >= 5, '하루 20번까지', c); }
/* 4. 채널 이모지 */
const ic = (U, ch, v) => call(U, 'POST', 'chans/' + encodeURIComponent(ch) + '/icon', { ic: v });
for (const e of ['🗾', '✈️', '🇯🇵', '🧑‍✈️', '👩🏻‍💻', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '❤️‍🔥']) ck((await ic(A, cid, e))[0] === 200, '채널 이모지 ' + e); ck((await sync(B)).chans.find(c => c.id === cid).ic === '❤️‍🔥', '다른 멤버에게도 보임');
for (const e of ['a', '1', '#', '<b>', '✈️a', '\u200d', '\u{1f3fb}\u200d'.replace(/./, ''), '✈️'.repeat(20), 'c:e000000000000000000', ' ']) { const z = await ic(A, cid, e); ck(z[0] === 400 || !e.trim(), '이모지 아님 거절 ' + JSON.stringify(e).slice(0, 20), z); }
ck((await ic(V, cid, '🎉'))[0] === 404 && (await ic(A, dm, '🎉'))[0] === 400 && (await ic(A, 'all', '🎉'))[0] === 403 && (await ic(MK, 'all', '📣'))[0] === 200 && (await ic(MK, 'a:' + MK.id, '🎉'))[0] === 400, '권한: 비공개 밖 404 · DM 400 · 공통 채널은 관리자만 · 결재 알림 400');
{ const e = (await call(A, 'POST', 'emoji', { nm: '정시출발', img: PNG }))[1].id; ck((await ic(A, cid, 'c:' + e))[0] === 200, '회사 이모지를 채널 이모지로'); ck((await ic(A, cid, ''))[0] === 200 && (await sync(A)).chans.find(c => c.id === cid).ic === '', '삭제하면 기본으로'); }
ck((await ic(A, cid, '✈️🎉'))[0] === 400, '채널 그림 두 개는 거절');
ck((await call(A, 'POST', 'msgs/' + m2.id + '/react', { k: '👍👍' }))[0] === 400, '반응 두 개는 거절');
for (const e of ['a:depart', 'a:deice']) ck((await ic(A, cid, e))[0] === 200 && (await sync(B)).chans.find(c => c.id === cid).ic === e, '항공 아이콘 ' + e); for (const e of ['a:', 'a:x', 'a:DEPART', 'a:dep art', 'a:<b>', 'a:depart"x', 'a:' + 'z'.repeat(11), 'aa:depart', 'a:depart\n']) { const z = await ic(A, cid, e); ck(z[0] === 400 || e.trim() === 'a:depart', '아이콘 키가 아님 거절 ' + JSON.stringify(e), z); } await ic(A, cid, '');
for (const e of ['a:ab','a:abcdefghij']) ck((await ic(A,cid,e))[0]===200 && (await sync(B)).chans.find(c=>c.id===cid).ic===e,'항공 아이콘 길이 경계 '+e.length);
for (const e of ['a:ab3','a:ab-c']) ck((await ic(A,cid,e))[0]===400,'항공 아이콘은 소문자만 '+e);
await ic(A,cid,'');
/* 5. 내 목록 설정 */
r = await call(A, 'POST', 'gui', { v: { fav: [cid, cid, 'all', 5, '', 'x'.repeat(200)], col: 3, sort: 'nm', nw: 0, evil: 'x'.repeat(9000) } }); ck(JSON.stringify(r[1].v) === JSON.stringify({ fav: [cid, 'all'], col: 3, sort: 'nm', nw: 0 }) && JSON.stringify((await sync(A)).gui) === JSON.stringify(r[1].v) && !(await sync(B)).gui, '목록 설정: 정해진 항목만 · 나만', r);
ck((await call(A, 'POST', 'gui', { v: [] }))[0] === 400 && (await call(A, 'POST', 'gui', {}))[0] === 400, '이상한 설정 거절');
/* 6. 마지막 글 */
{ await say(B, cid, '마지막 글입니다'); const c = (await sync(A)).chans.find(x => x.id === cid); ck(c.lm.x === '마지막 글입니다' && c.lm.by === B.id && c.lt > 0, '채널 마지막 글 한 줄', c); const v = (await sync(V)).chans; ck(!v.some(x => x.id === cid) && !JSON.stringify(v).includes('마지막 글입니다'), '비공개 채널의 마지막 글은 멤버에게만'); }
{ const a0 = (await sync(A)).chans.find(x => x.id === cid).mn; await say(B, cid, '@직원 가 확인 부탁드립니다', { ment: [A.id] }); await say(B, cid, '@채널 모두 봐 주세요'); const a1 = (await sync(A)).chans.find(x => x.id === cid).mn, b1 = (await sync(B)).chans.find(x => x.id === cid).mn; await call(A, 'POST', 'chans/' + cid + '/read', { t: Date.now() + 5 }); ck(a1 === a0 + 2 && b1 === 0 && (await sync(A)).chans.find(x => x.id === cid).mn === 0, '안 읽은 멘션 수: 나 · @채널, 내가 쓴 것은 빼고, 읽으면 0', [a0, a1, b1]); }
// 전체 조회와 같은 커서로 실제 증분 경로도 확인한다.
{
  const step=async s=>(await call(A,'GET','sync?ev='+s.ev+'&cv='+encodeURIComponent(s.cv)))[1];
  const item=s=>(s.chans||s.changes||[]).find(c=>c.id===cid);
  const start=await sync(A);
  SKEW+=30;
  const msg=(await say(B,cid,'@직원 가 이번 일정',{ment:[A.id]}))[1].msg;
  const next=await step(start), c=item(next);
  ck(c?.mn===1&&c?.lm?.x===msg.x,'증분 조회에 멘션 수와 마지막 글');
  await call(B,'DELETE','msgs/'+msg.id);
  const after=await step(next), d=item(after);
  ck(d?.mn===0&&d?.lm?.x===item(start).lm?.x,'삭제 후 멘션과 이전 마지막 글 복원');
  const outside=await sync(V);
  ck(!outside.chans.some(x=>x.id===dm||x.id===cid),'비참여자 목록에 DM · 비공개 채널 없음');
}
/* 7. 내보내기 · 삭제 */
for (const t of ['u_photo', 'msg_q']) ck((await call(MK, 'GET', 'admin/export?t=' + t))[0] === 400, '회사 내보내기 제외 ' + t);
{ const has = n(`SELECT COUNT(*) n FROM u_photo WHERE uid=?`, B.id); const z = await call(MK, 'DELETE', 'admin/users/' + B.id); const z2 = z[0] === 200 ? z : await call(MK, 'POST', 'admin/users/' + B.id + '/del'); ck(has === 1 && n(`SELECT COUNT(*) n FROM users WHERE id=? AND del=1`, B.id) === 1 && n(`SELECT COUNT(*) n FROM u_photo WHERE uid=?`, B.id) === 0, '계정 삭제 때 사진도 삭제', [has, z, z2]); }
{ let c = 0; const op = GDB.prepare; GDB.prepare = s => { c++; return op(s); }; await call(A, 'GET', 'sync?ev=0&cv='); GDB.prepare = op; ck(c <= 50, `첫 동기화 문장 수 ${c}(50 이하)`, c); }
console.log(`\n${OKN}건 통과 · ${BAD.length}건 실패`, BAD); process.exit(BAD.length ? 1 : 0);
