// 판 14: 문서 공간(묶음 권한 · 쪽 · 판 기록 · 공개 · 동시 편집 충돌 · 확인 · 조회/다운로드 기록 · 찾기) — 서버 시험(Node 22+). 실행: node tests/gapi_doc.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_doc_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function raw(S, m, p, body, hdr) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; } return r;
}
async function call(S, m, p, body) { const r = await raw(S, m, p, body); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.nm = nm; return U; }
/* 사람: 문서 관리자 DA(doc 4) · 편집 담당 DE(doc 3) · 운항팀 O1 · O2(묶음의 수정하는 부서) · 객실팀 C1(읽는 부서) · 영업 S1(권한 없음) · 조회 전용 V1(운항팀) */
const DA = await mkUser('da', '문서 관리자', '경영지원팀'), DE = await mkUser('de', '편집 담당', '경영지원팀'), O1 = await mkUser('o1', '운항 하나', '운항팀'), O2 = await mkUser('o2', '운항 둘', '운항팀'), C1 = await mkUser('c1', '객실 하나', '객실팀'), S1 = await mkUser('s1', '영업 하나', '영업기획팀'), V1 = await mkUser('v1', '조회 전용', '운항팀', 'V');
for (const nm of ['경영지원팀', '운항팀', '객실팀', '영업기획팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '본부', Date.now());
for (const [lvl, U] of [[4, DA], [3, DE]]) { [st] = await call(MK, 'POST', 'acl', { sys: 'doc', lvl, wk: 'u', who: U.id, scope: 'all' }); if (st !== 200) throw new Error('acl'); }
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, pgr = id => sq.prepare(`SELECT * FROM doc_pages WHERE id=?`).get(id), aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a), RB = s => ({ b: [{ t: 'h1', x: [s] }, { t: 'p', x: ['본문 ' + s, ['강조', 'b']] }] });
const get = (U, p) => call(U, 'GET', p), post = (U, p, b) => call(U, 'POST', p, b), b64 = s => Buffer.from(s).toString('base64');

/* 1. 묶음 · 권한 */
[st, j] = await get(S1, 'doc/spaces'); const [, jc] = await get(MK, 'cfg'), [s1] = await post(DE, 'doc/spaces', { nm: '운항 교범', kind: 'manual' }), [s2, j2] = await post(DA, 'doc/spaces', { nm: '운항 교범', kind: 'manual', read: { depts: ['객실팀'] }, write: { depts: ['운항팀'] }, ord: 5 }), SP = j2.id, [s3] = await post(DA, 'doc/spaces', { nm: '운항 교범' }), [s4] = await post(DA, 'doc/spaces', { nm: '' });
ck(jc.ver === 44 && st === 200 && j.rows.length === 3 && j.rows.every(r => r.can.write === 0 && r.read === undefined) && j.can.admin === 0 && s1 === 404 && s2 === 200 && s3 === 400 && s4 === 400, '표 판 23 · 기본 묶음 3개(누구나 읽기) · 묶음 만들기는 문서 관리자(doc 4)만 · 같은 이름 · 빈 이름은 400', [jc.ver, j.rows && j.rows.length, s1, s2, s3, s4]);
{ const see = async U => (await get(U, 'doc/spaces'))[1].rows.find(r => r.id === SP), a = await see(O1), c = await see(C1), s = await see(S1), v = await see(V1), e = await see(DE), d = await see(DA);
  ck(a.can.write === 1 && c && c.can.write === 0 && !s && v && v.can.write === 0 && e.can.write === 1 && d.read.depts[0] === '객실팀', '묶음 권한: 수정하는 부서(운항팀) · 읽는 부서(객실팀) · 그 밖의 부서에는 보이지 않음 · 조회 전용은 수정하는 부서여도 읽기만 · doc 3은 모든 묶음을 수정', [a, c, !!s, v]); }

/* 2. 쪽 만들기 · 공개 전에는 읽는 사람에게 없음 */
[st, j] = await post(O1, 'doc/pages', { space: SP, ttl: '제1장 총칙', body: RB('총칙'), ack: 1, tags: '총칙 운항' }); const P1 = j.id, [s5] = await post(C1, 'doc/pages', { space: SP, ttl: 'x', body: RB('x') }), [s6] = await post(O1, 'doc/pages', { space: SP, ttl: '', body: RB('x') }), [s7] = await post(O1, 'doc/pages', { space: SP, ttl: 'x', body: { b: [{ t: 'script' }] } }), [s8] = await post(V1, 'doc/pages', { space: SP, ttl: 'x', body: RB('x') }), [s9] = await post(S1, 'doc/pages', { space: SP, ttl: 'x', body: RB('x') });
const [s10] = await get(C1, 'doc/pages/' + P1), [, j11] = await get(C1, 'doc/pages?space=' + SP), [, j12] = await get(O2, 'doc/pages?space=' + SP), [s13] = await get(S1, 'doc/pages?space=' + SP);
ck(st === 200 && j.rev === 1 && s5 === 404 && s6 === 400 && s7 === 400 && s8 === 404 && s9 === 404 && s10 === 404 && j11.rows.length === 0 && j12.rows.length === 1 && j12.rows[0].st === 'draft' && s13 === 404, '새 쪽은 작성 중 — 읽는 부서에는 아직 없음(목록 · 열기 모두) · 읽는 부서 · 조회 전용 · 권한 없는 부서는 만들 수 없음 · 틀린 본문은 400', [st, s5, s6, s7, s8, s9, s10, s13]);

/* 3. 저장 · 동시 편집 충돌 */
[st, j] = await post(O1, 'doc/pages/' + P1, { rev: 1, ttl: '제1장 총칙', body: RB('총칙 2판') }); const [s14, j14] = await post(O2, 'doc/pages/' + P1, { rev: 1, ttl: '제1장 총칙(둘)', body: RB('둘의 수정') }), [s15] = await post(O2, 'doc/pages/' + P1, { ttl: 'x', body: RB('x') }), [s16, j16] = await post(O2, 'doc/pages/' + P1, { rev: 2, ttl: '제1장 총칙', body: RB('합친 3판') });
ck(st === 200 && j.rev === 2 && s14 === 409 && j14.cur.rev === 2 && j14.cur.byNm === '운항 하나' && j14.cur.body.b[0].x[0] === '총칙 2판' && s15 === 400 && s16 === 200 && j16.rev === 3 && n1(`SELECT COUNT(*) n FROM doc_vers WHERE page=?`, P1) === 3 && pgr(P1).rev === 3, '동시 편집: 같은 판에서 시작한 두 저장 가운데 늦은 쪽은 409 + 최신 내용(누가 · 무엇을) → 합쳐서 다시 저장 · 판 번호 없이 저장은 400 · 저장마다 판 기록', [st, s14, j14.cur && j14.cur.rev, s15, s16]);
{ const r = await Promise.all([post(O1, 'doc/pages/' + P1, { rev: 3, ttl: '제1장 총칙', body: RB('동시에 A') }), post(O2, 'doc/pages/' + P1, { rev: 3, ttl: '제1장 총칙', body: RB('동시에 B') })]), okN = r.filter(x => x[0] === 200).length, cf = r.filter(x => x[0] === 409).length;
  ck(okN === 1 && cf === 1 && pgr(P1).rev === 4 && n1(`SELECT COUNT(*) n FROM doc_vers WHERE page=?`, P1) === 4 && n1(`SELECT COUNT(*) n FROM cr_guard`) === 0, '정확히 동시에 온 두 저장도 하나만 들어감(쓰는 묶음 안에서 판을 다시 확인)', r.map(x => x[0])); }
[st, j] = await post(O1, `doc/pages/${P1}/edit`, {}); const [, j17] = await post(O2, `doc/pages/${P1}/edit`, {}), [s18] = await post(C1, `doc/pages/${P1}/edit`, {}); await post(O1, `doc/pages/${P1}/edit`, { off: 1 }); const [, j19] = await post(O2, `doc/pages/${P1}/edit`, {});
ck(st === 200 && j.editing.length === 0 && j17.editing.length === 1 && j17.editing[0].nm === '운항 하나' && s18 === 404 && j19.editing.length === 0, '「수정하는 중」 표시: 다른 사람이 수정하는 중이면 이름이 보임 · 그만두면 사라짐 · 읽는 사람은 사용할 수 없음');

/* 4. 공개 → 읽는 사람은 공개된 판만 */
const [s20] = await post(O1, `doc/pages/${P1}/pub`, { rev: 3, note: '제정' }), [s21] = await post(C1, `doc/pages/${P1}/pub`, { rev: 4, note: '제정' }); [st, j] = await post(O1, `doc/pages/${P1}/pub`, { rev: 4 }); const pubTxt = pgr(P1).body;
await post(O2, 'doc/pages/' + P1, { rev: 4, ttl: '제1장 총칙(개정 준비)', body: RB('아직 공개 안 한 5판') }); const [s22, j22] = await get(C1, 'doc/pages/' + P1), [, j23] = await get(O1, 'doc/pages/' + P1), [, j24] = await get(O1, `doc/pages/${P1}?pub=1`), [, j25] = await get(C1, 'doc/pages?space=' + SP);
ck(s20 === 409 && s21 === 404 && st === 200 && j.pubRev === 4 && s22 === 200 && j22.page.rev === 4 && JSON.stringify(j22.page.body) === pubTxt && j22.page.ttl === '제1장 총칙' && j22.work === 0 && j22.can.write === 0 && j22.editing.length === 0 && j23.page.rev === 5 && j23.work === 1 && j24.page.rev === 4 && j25.rows.length === 1 && j25.rows[0].ttl === '제1장 총칙' && j25.rows[0].rev === 4, '공개: 지금 판을 공개(옛 판 번호로는 409) → 읽는 사람은 공개된 판만 보고, 그 뒤 수정한 작업본은 보이지 않음(목록의 제목도 공개된 것)', [s20, s21, st, s22, j22.page && j22.page.rev, j23.page.rev]);
const [s26] = await post(O2, `doc/pages/${P1}/pub`, { rev: 5 }), [s27] = await post(O2, `doc/pages/${P1}/pub`, { rev: 5, note: '용어 정비' }), [, j28] = await get(C1, `doc/pages/${P1}/vers`), [, j29] = await get(O1, `doc/pages/${P1}/vers`), [s30] = await get(C1, `doc/pages/${P1}/vers/3`), [s31, j31] = await get(C1, `doc/pages/${P1}/vers/4`), [s32] = await get(O1, `doc/pages/${P1}/vers/3`);
ck(s26 === 400 && s27 === 200 && j28.rows.length === 2 && j28.rows[0].note === '용어 정비' && j28.rows[0].cur === 1 && j28.rows[1].note === '제정' && j29.rows.length === 5 && s30 === 404 && s31 === 200 && j31.note === '제정' && s32 === 200 && aud('doc_pub') === 2, '교범 · 사규는 개정 사유가 있어야 공개 · 개정 현황: 읽는 사람에게는 공개됐던 판과 사유만, 수정하는 사람에게는 모든 판', [s26, s27, j28.rows.length, j29.rows.length, s30, s31, s32]);

/* 5. 확인(읽음) · 조회 기록 · 할 일 */
[, j] = await get(C1, 'gw/todo'); const [, j33] = await get(S1, 'gw/todo'), [, j34] = await get(C1, 'doc/pages/' + P1), [s35] = await post(C1, `doc/pages/${P1}/ack`), [, j36] = await get(C1, 'gw/todo'), [, j37] = await get(C1, 'doc/pages/' + P1);
await post(O1, 'doc/pages/' + P1, { rev: 5, ttl: '제1장 총칙', body: RB('6판') }); await post(O1, `doc/pages/${P1}/pub`, { rev: 6, note: '절차 변경' }); const [, j38] = await get(C1, 'gw/todo'), [s39, j39] = await get(O1, `doc/pages/${P1}/reads`), [s40] = await get(C1, `doc/pages/${P1}/reads`);
ck(j.doc === 1 && j33.doc === 0 && j34.can.ack === 1 && s35 === 200 && j36.doc === 0 && j37.can.ack === 0 && j37.page.myAck === 5 && j38.doc === 1 && s39 === 200 && j39.reads.find(r => r.uid === C1.id).ackRev === 5 && j39.acked === 0 && j39.pubRev === 6 && s40 === 404, '「확인 필요」 쪽: 읽을 수 있는 사람의 할 일에 뜸 → 확인하면 빠짐 → 개정되면 다시 뜸 · 수정하는 사람은 누가 어느 판을 보고 확인했는지 봄(읽는 사람은 404)', [j.doc, j33.doc, s35, j36.doc, j38.doc, s39, s40]);

/* 6. 첨부 · 다운로드 금지 · 다운로드 기록 */
const up = async (U, nm) => (await post(U, 'gw/files', { nm, b64: b64('내용 ' + nm) }))[1].id, f1 = await up(O1, '교범.pdf'), f2 = await up(C1, '남의것.pdf');
[st, j] = await post(O1, `doc/pages/${P1}/files`, { files: [f1] }); const [s41] = await post(O1, `doc/pages/${P1}/files`, { files: [f2] }), [s42] = await post(C1, `doc/pages/${P1}/files`, { files: [f2] });
const d1 = await raw(C1, 'GET', 'gw/files/' + f1), d2 = await raw(S1, 'GET', 'gw/files/' + f1), [s43, j43] = await post(C1, `doc/pages/${P1}/dl/${f1}`), [s44] = await post(S1, `doc/pages/${P1}/dl/${f1}`);
await post(O1, 'doc/pages/' + P1, { rev: 6, ttl: '제1장 총칙', body: RB('6판'), dl: 0 }); const d3 = await raw(C1, 'GET', 'gw/files/' + f1), [s45] = await post(C1, `doc/pages/${P1}/dl/${f1}`), d4 = await raw(O2, 'GET', 'gw/files/' + f1), [, j46] = await get(O1, `doc/pages/${P1}/reads`), [s47] = await post(C1, `gw/files/${f1}/del`), [s48] = await post(O1, `doc/pages/${P1}/files/${f1}/del`), d5 = await raw(O1, 'GET', 'gw/files/' + f1);
ck(st === 200 && j.files.length === 1 && s41 === 409 && s42 === 404 && d1.status === 200 && Buffer.from(await d1.arrayBuffer()).toString() === '내용 교범.pdf' && d2.status === 404 && s43 === 200 && j43.url === 'gw/files/' + f1 && s44 === 404 && d3.status === 404 && s45 === 403 && d4.status === 200 && j46.dls.length === 1 && j46.dls[0].nm === '객실 하나' && s47 === 404 && s48 === 200 && d5.status === 404 && aud('doc_file_get') === 2,
  '첨부: 수정하는 사람이 자기가 업로드한 파일을 붙임 · 읽는 사람은 다운로드가 허용된 쪽만 · 「다운로드 금지」를 켜면 읽는 사람은 404(수정하는 사람은 가능) · 누가 받았는지 기록 · 뗀 파일은 더 내주지 않음', [st, s41, s42, d1.status, d2.status, s43, s44, d3.status, s45, d4.status, s47, s48, d5.status]);

/* 7. 찾기 · 되돌리기 · 폐지 · 지우기 · 아랫쪽 */
[, j] = await post(O1, 'doc/pages', { space: SP, parent: P1, ttl: '1.1 목적', body: RB('연료 정책 본문') }); const P2 = j.id; await post(O1, `doc/pages/${P2}/pub`, { rev: 1 }); const [, j49] = await post(DE, 'doc/pages', { space: 'ds_rule', ttl: '취업 규칙', body: RB('연료와 무관') }), P3 = j49.id;
[st, j] = await get(C1, 'doc/search?q=' + encodeURIComponent('연료')); const [, j50] = await get(S1, 'doc/search?q=' + encodeURIComponent('연료')), [s51] = await get(C1, 'doc/search?q=x'), [, j52] = await get(C1, 'doc/search?q=' + encodeURIComponent('총칙'));
ck(st === 200 && j.rows.length === 1 && j.rows[0].id === P2 && j50.rows.length === 0 && s51 === 400 && j52.rows[0].id === P1 && j52.rows[0].inTitle === 1, '찾기: 내가 읽을 수 있는 묶음의 공개된 판에서만(작성 중인 쪽 · 권한 없는 묶음은 나오지 않음) · 제목에 있는 것이 먼저', [st, j.rows.length, j50.rows.length, s51]);
[st, j] = await post(O1, `doc/pages/${P1}/restore`, { rev: pgr(P1).rev, from: 4 }); const [s53] = await post(O1, 'doc/pages/' + P1, { rev: pgr(P1).rev, ttl: 'x', body: RB('x'), parent: P2 }), [s54] = await post(O1, `doc/pages/${P1}/del`), [s55] = await post(O1, `doc/pages/${P2}/del`), [s56] = await post(O1, `doc/pages/${P1}/old`, { note: '통합' }), [s57, j57] = await get(C1, 'doc/pages/' + P1), [s58] = await post(C1, `doc/pages/${P1}/ack`), [s59] = await post(O1, `doc/pages/${P1}/live`), [s60] = await post(DA, `doc/pages/${P2}/del`), [s61] = await get(C1, 'doc/pages/' + P2), [s62] = await post(DE, `doc/pages/${P3}/del`), [s63] = await post(DA, `doc/spaces/${SP}/del`);
ck(st === 200 && JSON.parse(pgr(P1).body).b[0].x[0] === '동시에 ' + (JSON.parse(sq.prepare(`SELECT body FROM doc_vers WHERE page=? AND rev=4`).get(P1).body).b[0].x[0].slice(-1)) && s53 === 400 && s54 === 403 && s55 === 403 && s56 === 200 && s57 === 200 && j57.page.st === 'old' && s58 === 409 && s59 === 200 && s60 === 200 && s61 === 404 && s62 === 200 && s63 === 409,
  '옛 판으로 되돌리기(새 판으로 쌓임) · 자기 아랫쪽 밑으로는 못 옮김 · 공개된 적 있는 쪽은 문서 관리자만 지움(대신 폐지 — 폐지된 쪽도 읽을 수는 있고 확인 대상은 아님) · 작성 중인 쪽은 수정하는 사람이 지움 · 쪽이 남은 묶음은 못 지움', [st, s53, s54, s55, s56, s57, s58, s59, s60, s61, s62, s63]);
/* 판 18 · B7: 보관함 — 작성 중 → 공개(확인 필요) → 확인 → 폐지 */
{ const [, n] = await post(O1, 'doc/pages', { space: SP, ttl: '제9장 보관함 시험', body: RB('보관함'), ack: 1 }), P9 = n.id, [, d1] = await get(O1, 'doc/box?k=draft'), [, d2] = await get(C1, 'doc/box?k=draft');
  await post(O1, `doc/pages/${P9}/pub`, { rev: 1, note: '제정' }); const [, a1] = await get(C1, 'doc/box?k=ack'), [, d3] = await get(O1, 'doc/box?k=draft'); await post(C1, `doc/pages/${P9}/ack`, { rev: 1 }); const [, a2] = await get(C1, 'doc/box?k=ack');
  await post(O1, `doc/pages/${P9}/old`, { note: '통합' }); const [, o1] = await get(C1, 'doc/box?k=old'), [, o2] = await get(S1, 'doc/box?k=old');
  ck(d1.rows.some(x => x.id === P9) && !d2.rows.length && a1.rows.some(x => x.id === P9) && !d3.rows.some(x => x.id === P9) && !a2.rows.some(x => x.id === P9) && o1.rows.some(x => x.id === P9) && !o2.rows.some(x => x.id === P9),
    '보관함: 작성 중(사용할 수 있는 분류만) → 공개되면 「확인 필요」 → 확인하면 빠짐 → 폐지 문서(읽을 수 있는 분류만)', [d1.rows.length, d2.rows.length, a1.rows.length, a2.rows.length, o1.rows.length, o2.rows.length]); }
console.log(`\n== gapi_doc: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
