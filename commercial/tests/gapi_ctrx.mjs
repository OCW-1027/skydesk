import { SIGP } from './sig_png.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ctrx_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// E5(3.146.0): 회사 밖 상대방 서명 — 외부 서명 단계 · 1회용 링크 · 확인 코드 · 만료 · 회수 · 재발급 · 잠김 · 열람 세션 · 첨부 · 서명 · 거절 · 다시 쓰기 · 무효 · 알림 · 누출 없음. 실행: node tests/gapi_ctrx.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), LG = await mkUser('lg', '법무 담당', '법무팀'), A = await mkUser('ua', '영업 담당', '영업기획팀'), TL = await mkUser('tl', '영업팀장', '영업기획팀'), CEO = await mkUser('ceo', '대표', '대표이사실'), Z = await mkUser('uz', '남', '총무팀'), V = await mkUser('uv', '조회 전용', '재무팀', 'V');
const pwOf = lid => 'New-pass-' + lid + '-9';
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a), notes = (U, re) => sq.prepare(`SELECT card FROM msgs WHERE ch=? ORDER BY rowid`).all('a:' + U.id).map(r => JSON.parse(r.card || '{}')).filter(c => c.k === 'ctr' && (!re || re.test(c.ttl))), log = (id, act) => n1(`SELECT COUNT(*) n FROM ctr_log WHERE doc=? AND act=?`, id, act), row = id => sq.prepare(`SELECT * FROM ctr_docs WHERE id=?`).get(id), step = (id, no) => sq.prepare(`SELECT * FROM ctr_steps WHERE doc=? AND no=?`).get(id, no);
const b64 = s => Buffer.from(s).toString('base64'), up = async (U, nm, data) => (await call(U, 'POST', 'gw/files', { nm, b64: b64(data) }))[1].id;
[st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 38, 'X00 표 판 35 그대로(표를 늘리지 않음)', j.ver);
await call(MK, 'POST', 'acl', { sys: 'ctr', lvl: 3, wk: 'u', who: LG.id, scope: 'all' });
await call(MK, 'POST', 'cert/co', { co_nm: '(시험) 트라이얼에어', co_ceo: '대표', co_addr: '', co_tel: '' });
const BODY = { b: [{ t: 'h2', x: ['제1조(목적)'] }, { t: 'p', x: ['갑과 을은 지상 조업 업무에 관하여 다음과 같이 계약한다.', ['<script>alert(1)</script>', 'b']] }] };
const EXT = { kind: 'ext', nm: '다나카 유키', org: '(주)한빛에어서비스 대표이사', email: 'tanaka@example.com' };
const base = x => Object.assign({ ttl: '지상 조업 위탁 계약', kind: '용역', party: '(주)한빛에어서비스', amt: '120,000,000', ccy: 'KRW', sd: '2027-01-01', ed: '2027-12-31', auto: 1, notice: 60, body: BODY, steps: [{ kind: 'rev', uid: LG.id }, { kind: 'sign', uid: CEO.id }, EXT], cc: [Z.id] }, x || {});
const X = (act, body) => call(null, 'POST', 'xs/' + act, body), keyOf = p => p.split('#')[1];
/* ── 만들기: 값 검사 ── */
{ const bad = []; for (const x of [{ steps: [{ kind: 'ext', nm: '김', org: '' }] }, { steps: [{ kind: 'ext', nm: '홍길동', email: 'not-mail' }] }, { steps: [{ kind: 'ext', nm: '가나' }, { kind: 'ext', nm: '다라' }, { kind: 'ext', nm: '마바' }, { kind: 'ext', nm: '사아' }, { kind: 'ext', nm: '자차' }] }, { steps: [{ kind: 'sign', uid: 'x:aaaaaaaaaaaa' }] }, { cc: ['x:aaaaaaaaaaaa'], steps: [{ kind: 'sign', uid: 'nobody' }] }]) bad.push((await call(A, 'POST', 'ctr/docs', base(x)))[0]);
  ck(bad.every(s => s === 400), 'X01 외부 서명자: 이름 2자 미만 · 전자우편 형식 · 5명 · 직원 자리에 x: · 없는 사람 → 400', bad); }
[st, j] = await call(A, 'POST', 'ctr/docs', base()); const ID = j.id; ck(st === 200 && ID, 'X02 외부 서명 단계가 든 계약 등록', j);
{ const s3 = step(ID, 3), x = JSON.parse(s3.sig); ck(s3.kind === 'ext' && /^x:[0-9a-f]{12}$/.test(s3.uid) && x.nm === '다나카 유키' && x.org === EXT.org && x.email === EXT.email && !x.th, 'X03 단계: kind ext · uid x:… · sig에 이름 · 소속 · 전자우편(링크 없음)', s3);
  [st, j] = await call(A, 'GET', 'ctr/docs/' + ID); const e = j.steps[2]; ck(e.kind === 'ext' && e.ext.nm === '다나카 유키' && e.ext.link === 0 && e.sig === null && j.who[e.uid].ext === 1 && j.who[e.uid].nm === '다나카 유키' && j.can.ext === 0, 'X04 상세: 외부 서명자 정보 · 링크 없음 · 발급 불가(작성 중)', [e, j.can]);
  // 수정해 저장해도 uid 유지
  [st, j] = await call(A, 'POST', 'ctr/docs/' + ID, Object.assign(base({ steps: [{ kind: 'rev', uid: LG.id }, { kind: 'sign', uid: CEO.id }, Object.assign({}, EXT, { uid: s3.uid })] }), { rev: 1 })); ck(st === 200 && step(ID, 3).uid === s3.uid, 'X05 수정 저장: 외부 단계 uid 유지', [st, j]); }
const fid = await up(A, '계약서.pdf', '%PDF-1.4 external sign test ' + 'x'.repeat(300)); await call(A, 'POST', `ctr/docs/${ID}/files`, { files: [fid] });
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/send`, { rev: 1 }); const HASH = j.hash; ck(st === 200 && /^[0-9a-f]{64}$/.test(HASH), 'X06 발송', j);
{ const d = row(ID), S3 = sq.prepare(`SELECT * FROM ctr_steps WHERE doc=? ORDER BY no`).all(ID), fh = JSON.parse(d.files_h), want = await T.sha(T.ctrCanon(d, S3, fh)); ck(want === HASH && T.ctrCanon(d, S3, fh).includes('다나카 유키'), 'X07 지문에 외부 서명자 이름 · 소속이 들어감', [want === HASH]);
  // 외부 단계가 없는 계약의 지문 형식은 그대로(옛 계약 대조 유지)
  const c0 = T.ctrCanon(d, [{ no: 1, kind: 'sign', uid: 'u1' }], []); ck(c0.endsWith('[[1,"sign","u1"]]]'), 'X08 외부 단계 없는 계약: 지문 형식 그대로', c0.slice(-40)); }
/* 차례 전: 발급 불가 */
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/ext`, { act: 'link' }); ck(st === 409, 'X09 외부 서명 차례가 아니면 발급 409', [st, j]);
[st, j] = await call(LG, 'POST', `ctr/docs/${ID}/act`, { act: 'ok', hash: HASH }); ck(st === 200, 'X10 1단계 검토', j);
[st, j] = await call(CEO, 'POST', `ctr/docs/${ID}/act`, { act: 'ok', hash: HASH, pw: pwOf('ceo'), img: SIGP }); ck(st === 200 && j.st === 'run' && j.cur === 3, 'X11 2단계 내부 서명 → 3단계(외부)', j);
ck(notes(A, /외부 서명 차례/).length === 1 && sq.prepare(`SELECT COUNT(*) n FROM msgs WHERE ch LIKE 'a:x:%'`).get().n === 0, 'X12 다음이 외부 서명 → 올린 사람에게 알림 · 외부 uid로 가는 알림 0', notes(A).map(c => c.ttl));
[st, j] = await call(A, 'GET', 'ctr/docs/' + ID); ck(j.can.ext === 1 && j.can.act === '', 'X13 올린 사람: 링크 발급 가능', j.can);
[st, j] = await call(CEO, 'GET', 'ctr/docs/' + ID); ck(j.can.ext === 0, 'X14 다른 참여자: 발급 불가', j.can);
[st, j] = await call(CEO, 'POST', `ctr/docs/${ID}/ext`, { act: 'link' }); ck(st === 404, 'X15 참여자 발급 시도 404', st);
[st, j] = await call(Z, 'POST', `ctr/docs/${ID}/ext`, { act: 'link' }); ck(st === 404, 'X16 참조자 발급 시도 404', st);
/* 발급 */
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/ext`, { act: 'link', days: 3 }); const L1 = j; let K = keyOf(j.path || '#');
ck(st === 200 && /^\/sign\/#[A-Za-z0-9_]+\.3\.[A-Za-z0-9_-]{43}$/.test(j.path) && /^\d{6}$/.test(j.code) && Math.abs(j.exp - Date.now() - 3 * 864e5) < 5000, 'X17 발급: 링크 · 6자리 코드 · 만료 3일', [st, j.path && j.path.length, j.code]);
{ const raw3 = step(ID, 3).sig; ck(!raw3.includes(K.split('.')[2]) && !raw3.includes(L1.code) && /"th":"[0-9a-f]{64}"/.test(raw3) && /"ch":"[0-9a-f]{64}"/.test(raw3), 'X18 저장: 비밀값 · 코드 원문 없음(지문만)', raw3.slice(0, 60));
  ck(sq.prepare(`SELECT COUNT(*) n FROM ctr_log WHERE note LIKE ? OR note LIKE ?`).get('%' + K.split('.')[2] + '%', '%' + L1.code + '%').n === 0 && sq.prepare(`SELECT COUNT(*) n FROM audit WHERE tgt LIKE ?`).get('%' + K.split('.')[2] + '%').n === 0, 'X19 기록 · 감사 기록에 비밀값 · 코드 없음');
  [st, j] = await call(A, 'GET', 'ctr/docs/' + ID); const txt = JSON.stringify(j); ck(j.steps[2].ext.link === 1 && j.steps[2].ext.exp === L1.exp && !/"th"|"ch"|"vh"/.test(txt), 'X20 상세 응답: 링크 발급됨 · 지문값(th · ch · vh) 누출 없음', j.steps[2]); }
ck(log(ID, 'x_link') === 1 && aud('ctr_ext_link') === 1, 'X21 발급 기록 · 감사 기록');
/* 공개 경로: 형식 · 위조 방지 */
{ const r1 = await raw(null, 'POST', 'xs/open', { k: K, code: L1.code }, { 'X-G': '' }), r2 = await raw(null, 'POST', 'xs/open', { k: K, code: L1.code }, { Origin: 'https://evil.test' }), r3 = await raw(null, 'GET', 'xs/open');
  ck(r1.status === 403 && r2.status === 403 && r3.status === 401, 'X22 표시 머리글 없음 403 · 다른 출처 403 · GET은 로그인 필요 401', [r1.status, r2.status, r3.status]); }
{ const w = log(ID, 'x_fail'), bad = []; for (const k of ['', 'abc', ID + '.3.' + 'A'.repeat(43), ID + '.2.' + K.split('.')[2], 'nope.3.' + K.split('.')[2], ID + '.3.' + K.split('.')[2].slice(0, 42) + (K.endsWith('A') ? 'B' : 'A')]) bad.push((await X('open', { k, code: L1.code }))[0]);
  ck(bad.every(s => s === 404) && log(ID, 'x_fail') === w, 'X23 틀린 링크(형식 · 비밀값 · 단계 · 문서) → 404 · 쓰기 0', bad);
  [st, j] = await X('nope', { k: K }); ck(st === 404, 'X24 없는 동작 404', st); }
/* 확인 코드 */
[st, j] = await X('open', { k: K, code: '12' }); ck(st === 400 && j.c === 'fmt', 'X25 코드 형식', [st, j]);
{ const wrong = L1.code === '000000' ? '111111' : '000000'; [st, j] = await X('open', { k: K, code: wrong }); ck(st === 403 && j.c === 'code' && j.left === 4 && log(ID, 'x_fail') === 1, 'X26 틀린 코드 403 · 남은 횟수 4 · 기록 1', [st, j]); }
[st, j] = await X('open', { k: K, code: L1.code }); let OV = j;
ck(st === 200 && j.vk && j.doc.ttl === '지상 조업 위탁 계약' && j.doc.hash === HASH && j.doc.no && j.co === '(시험) 트라이얼에어' && j.me.nm === '다나카 유키' && j.me.no === 3 && j.files.length === 1 && j.files[0].nm === '계약서.pdf' && log(ID, 'x_fail') === 1 && log(ID, 'x_open') === 1, 'X27 맞는 코드: 계약 내용 · 첨부 목록 · 열람 세션 · 실패 기록은 늘지 않음', [st, j.co, j.me, j.files, j.doc.no, log(ID, 'x_fail'), log(ID, 'x_open')]);
{ const txt = JSON.stringify(OV); ck(OV.steps.length === 2 && OV.steps.every(s => s.kind !== 'rev') && OV.steps[0].nm === '대표' && OV.steps[0].st === 'ok' && !txt.includes(LG.id) && !txt.includes(CEO.id) && !txt.includes(Z.id) && !txt.includes('법무 담당') && !/"th"|"ch"|"vh"|"email"|"cc"|"log"/.test(txt), 'X28 공개 응답: 서명자만(검토자 · 참조 · 직원 id · 기록 · 전자우편 없음)', OV.steps); }
/* 첨부 */
[st, j] = await X('file', { k: K, vk: OV.vk, id: fid, no: 0 }); ck(st === 200 && Buffer.from(j.b64, 'base64').toString().startsWith('%PDF-1.4 external') && log(ID, 'x_file') === 1, 'X29 첨부 내려받기 + 기록', [st, j.nm]);
[st, j] = await X('file', { k: K, vk: 'A'.repeat(43), id: fid, no: 0 }); ck(st === 401 && j.c === 'view', 'X30 열람 세션이 다르면 401', [st, j]);
{ const other = await up(A, '다른파일.txt', 'secret other'); [st, j] = await X('file', { k: K, vk: OV.vk, id: other, no: 0 }); ck(st === 404, 'X31 이 계약의 첨부가 아닌 파일 404', st); [st, j] = await X('file', { k: K, vk: OV.vk, id: fid, no: 99 }); ck(st === 404, 'X32 없는 조각 404', st); }
/* 서명 검사 */
[st, j] = await X('sign', { k: K, vk: OV.vk, img: SIGP, hash: HASH }); ck(st === 400 && j.c === 'agree', 'X33 동의 없음', [st, j]);
[st, j] = await X('sign', { k: K, vk: OV.vk, img: 'bad', agree: 1, hash: HASH }); ck(st === 400 && j.c === 'sig', 'X34 서명 그림이 아님', [st, j]);
[st, j] = await X('sign', { k: K, vk: OV.vk, img: SIGP, agree: 1, hash: 'f'.repeat(64) }); ck(st === 409 && j.c === 'hash', 'X35 지문 다름', [st, j]);
[st, j] = await X('sign', { k: K, img: SIGP, agree: 1, hash: HASH }); ck(st === 401, 'X36 열람 세션 없이 서명 401', st);
const priorSigner = sq.prepare('SELECT nm,dept,ttl FROM users WHERE id=?').get(CEO.id);
sq.prepare("UPDATE users SET nm='변경 후',dept='변경 부서',ttl='변경 직책' WHERE id=?").run(CEO.id);
const [, snapshot] = await X('open', { k: K, code: L1.code });
{ const saved = JSON.parse(step(ID, 2).sig);
  ck(snapshot.steps[0].nm === saved.nm && snapshot.steps[0].org === [saved.dept, saved.ttl].filter(Boolean).join(' ') &&
    snapshot.steps[0].img === saved.img, 'Z01 서명 뒤 인사 변경에도 외부 열람본은 서명 당시 이름·소속·그림을 표시');
  sq.prepare('UPDATE users SET nm=?,dept=?,ttl=? WHERE id=?').run(priorSigner.nm,priorSigner.dept,priorSigner.ttl,CEO.id); }
/* 재발급 → 옛 링크 · 옛 세션 무효 */
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/ext`, { act: 'link' }); const L2 = j, K2 = keyOf(j.path); ck(st === 200 && K2 !== K && Math.abs(j.exp - Date.now() - 7 * 864e5) < 5000, 'X37 재발급(기본 7일)', st);
[st, j] = await X('open', { k: K, code: L1.code }); ck(st === 404, 'X38 옛 링크 404', st);
[st, j] = await X('sign', { k: K2, vk: OV.vk, img: SIGP, agree: 1, hash: HASH }); ck(st === 401, 'X39 옛 열람 세션으로 새 링크 서명 401', st);
/* 잠김: 동시에 20번 틀려도 기록은 5줄 · 그 뒤 맞는 코드도 잠김 */
{ const codes = []; for (let i = 0; codes.length < 20; i++) { const c = String(100000 + i * 37).slice(0, 6); if (c !== L2.code) codes.push(c); }
  const R = await Promise.all(codes.map(c => X('open', { k: K2, code: c }))), n403 = R.filter(r => r[0] === 403).length, n429 = R.filter(r => r[0] === 429).length, f = n1(`SELECT COUNT(*) n FROM ctr_log WHERE doc=? AND act='x_fail' AND t>=?`, ID, JSON.parse(step(ID, 3).sig).lt);
  ck(n403 === 5 && n429 === 15 && f === 5, 'X40 동시 20번 틀림: 5번만 시도됨 · 나머지 429 · 기록 5줄', [n403, n429, f]);
  [st, j] = await X('open', { k: K2, code: L2.code }); ck(st === 429 && j.c === 'lock', 'X41 잠긴 뒤에는 맞는 코드도 429', [st, j]); }
/* 회수 */
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/ext`, { act: 'revoke' }); ck(st === 200 && !/"th"/.test(step(ID, 3).sig) && log(ID, 'x_revoke') === 1, 'X42 회수: 링크 지문 삭제', [st, j]);
[st, j] = await call(A, 'POST', `ctr/docs/${ID}/ext`, { act: 'revoke' }); ck(st === 409, 'X43 발급된 링크가 없으면 회수 409', st);
/* 만료 */
[st, j] = await call(LG, 'POST', `ctr/docs/${ID}/ext`, { act: 'link', days: 1 }); const L3 = j, K3 = keyOf(j.path); ck(st === 200, 'X44 계약 관리자(ctr 3단계)도 발급', st);
{ const s3 = step(ID, 3), x = JSON.parse(s3.sig); x.exp = Date.now() - 1000; sq.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=3`).run(JSON.stringify(x), ID);
  [st, j] = await X('open', { k: K3, code: L3.code }); ck(st === 410 && j.c === 'exp', 'X45 만료된 링크 410', [st, j]); x.exp = Date.now() + 864e5; sq.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=3`).run(JSON.stringify(x), ID); }
/* 열람 세션 만료 */
[st, j] = await X('open', { k: K3, code: L3.code }); OV = j; ck(st === 200, 'X46 다시 열기', st);
{ const x = JSON.parse(step(ID, 3).sig), keep = x.vx; x.vx = Date.now() - 1; sq.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=3`).run(JSON.stringify(x), ID);
  [st, j] = await X('sign', { k: K3, vk: OV.vk, img: SIGP, agree: 1, hash: HASH }); ck(st === 401 && j.c === 'view', 'X47 열람 시간이 지나면 401', [st, j]); x.vx = keep; sq.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=3`).run(JSON.stringify(x), ID); }
/* 서명: 동시에 두 번 → 한 번만 */
{ const nA = notes(A, /계약 완료/).length, R = await Promise.all([X('sign', { k: K3, vk: OV.vk, img: SIGP, agree: 1, hash: HASH }), X('sign', { k: K3, vk: OV.vk, img: SIGP, agree: true, hash: HASH })]), ok = R.filter(r => r[0] === 200);
  ck(ok.length === 1 && ok[0][1].st === 'done' && R.some(r => r[0] === 409) && log(ID, 'ext_ok') === 1, 'X48 동시 서명: 한 번만 성공(다른 쪽 409) · 기록 1줄', R.map(r => [r[0], r[1].c || r[1].st]));
  const d = row(ID), s3 = step(ID, 3), sg = JSON.parse(s3.sig); ck(d.st === 'done' && d.done_t > 0 && s3.st === 'ok' && s3.hash === HASH && sg.how === 'link' && sg.nm === '다나카 유키', 'X49 계약 체결 완료 · 단계에 지문 · 서명 방식', [d.st, s3.st, sg.how]);
  ck(notes(A, /계약 완료/).length === nA + 1 && notes(CEO, /계약 완료/).length === 1 && notes(Z, /계약 완료/).length === 1 && sq.prepare(`SELECT COUNT(*) n FROM msgs WHERE ch LIKE 'a:x:%'`).get().n === 0 && aud('ctr_ext_ok') === 1, 'X50 완료 알림: 직원에게만 · 감사 기록', [notes(A).map(c => c.ttl)]); }
[st, j] = await call(A, 'GET', `ctr/docs/${ID}/verify`); ck(st === 200 && j.same === 1 && j.steps.length === 3 && j.steps.every(s => s.same === 1), 'X51 지문 대조: 일치(외부 서명 포함)', j);
[st, j] = await call(A, 'GET', 'ctr/docs/' + ID); { const e = j.steps[2], txt = JSON.stringify(j); ck(e.st === 'ok' && e.sig && e.sig.how === 'link' && e.sig.nm === '다나카 유키' && e.ext.link === 0 && !/"th"|"ch"|"vh"/.test(txt) && j.log.some(l => l.act === 'ext_ok' && l.nm === '다나카 유키'), 'X52 상세: 외부 서명 완료 표시 · 기록에 이름 · 누출 없음', e); }
/* 서명 뒤 같은 링크: 확인서만 */
[st, j] = await X('open', { k: K3, code: L3.code }); ck(st === 200 && j.done === 1 && j.st === 'ok' && j.doc.hash === HASH && !j.vk && !j.doc.body && !j.files, 'X53 서명 뒤 같은 링크: 확인서만(본문 · 첨부 · 세션 없음)', j);
[st, j] = await X('sign', { k: K3, vk: OV.vk, img: SIGP, agree: 1, hash: HASH }); ck(st === 409 && j.c === 'state', 'X54 다시 서명 409', [st, j]);
/* 변조 탐지 */
sq.prepare(`UPDATE ctr_steps SET sig=json_set(sig, '$.nm', '다른 사람') WHERE doc=? AND no=3`).run(ID); [st, j] = await call(A, 'GET', `ctr/docs/${ID}/verify`); ck(j.same === 0, 'X55 외부 서명자 이름을 변경하면 지문 불일치', j.same); sq.prepare(`UPDATE ctr_steps SET sig=json_set(sig, '$.nm', '다나카 유키') WHERE doc=? AND no=3`).run(ID);
{
  const [status, data] = await call(MK, 'GET', 'admin/export?t=ctr_steps');
  const rows = (data.rows || []).filter(r => r.doc === ID);
  ck(status === 200 && rows.length === 3 && rows.every(r => !('sig' in r) && r.st === 'ok' && r.hash === HASH),
    'Z02 업무용 내보내기는 단계 이력만 포함하고 서명 원본은 제외');
}
/* ── 거절 → 다시 쓰기 ── */
[st, j] = await call(A, 'POST', 'ctr/docs', base({ ttl: '비밀유지 계약', steps: [EXT, { kind: 'sign', uid: CEO.id }] })); const ID2 = j.id;
{ const nC = notes(CEO).length; [st, j] = await call(A, 'POST', `ctr/docs/${ID2}/send`, { rev: 1 }); ck(st === 200 && notes(CEO).length === nC && sq.prepare(`SELECT COUNT(*) n FROM msgs WHERE ch LIKE 'a:x:%'`).get().n === 0, 'X56 첫 단계가 외부 서명: 발송 알림이 외부 uid로 가지 않음', st); } const H2 = j.hash;
[st, j] = await call(A, 'POST', `ctr/docs/${ID2}/ext`, { act: 'link' }); const M1 = j, KM = keyOf(j.path); [st, j] = await X('open', { k: KM, code: M1.code }); const OM = j;
[st, j] = await X('rej', { k: KM, vk: OM.vk, memo: 'x', hash: H2 }); ck(st === 400 && j.c === 'memo', 'X57 거절 사유 필수', [st, j]);
[st, j] = await X('rej', { k: KM, vk: OM.vk, memo: '금액 조건 재협의가 필요합니다.', hash: H2 }); ck(st === 200 && j.st === 'rej' && row(ID2).st === 'rej' && step(ID2, 1).st === 'rej' && log(ID2, 'ext_rej') === 1 && notes(A, /외부 서명 거절/).length === 1, 'X58 거절 → 계약 반려 · 올린 사람에게 알림', [st, j]);
[st, j] = await X('open', { k: KM, code: M1.code }); ck(st === 200 && j.done === 1 && j.st === 'rej', 'X59 거절 뒤 같은 링크: 거절 확인만', j);
// 재작성 기록 저장이 중단되면 머리와 단계 모두 반려 판에 남아야 한다.
{
  const before = row(ID2), prev = step(ID2, 1);
  sq.exec(`CREATE TEMP TRIGGER fail_redo_log BEFORE INSERT ON ctr_log WHEN NEW.act='redo'
    BEGIN SELECT RAISE(ABORT, 'simulated write failure'); END`);
  let status;
  try { [status] = await call(A, 'POST', `ctr/docs/${ID2}/redo`, {}); }
  finally { sq.exec('DROP TRIGGER fail_redo_log'); }
  const after = row(ID2), cur = step(ID2, 1);
  ck(status === 500 && after.st === before.st && after.rev === before.rev &&
    after.hash === before.hash && cur.st === prev.st && cur.sig === prev.sig &&
    !log(ID2, 'redo'), 'X59a 재작성 실패 시 문서·단계·기록 원복');
}
[st, j] = await call(A, 'POST', `ctr/docs/${ID2}/redo`, {}); ck(st === 200 && j.rev === 2, 'X60 다시 쓰기', j);
{ const s1 = step(ID2, 1), x = JSON.parse(s1.sig); ck(s1.st === 'wait' && x.nm === '다나카 유키' && x.org === EXT.org && !x.th && !x.ch, 'X61 다시 쓰기: 외부 서명자 이름 · 소속 유지 · 링크 지문 삭제', s1.sig);
  [st, j] = await X('open', { k: KM, code: M1.code }); ck(st === 404, 'X62 다시 쓴 뒤 옛 링크 404', st); }
/* ── 무효 ── */
[st, j] = await call(A, 'GET', 'ctr/docs/' + ID2); [st, j] = await call(A, 'POST', 'ctr/docs/' + ID2, Object.assign(base({ ttl: '비밀유지 계약', steps: j.steps.map(s => s.kind === 'ext' ? { kind: 'ext', uid: s.uid, nm: s.ext.nm, org: s.ext.org, email: s.ext.email } : { kind: s.kind, uid: s.uid }) }), { rev: 2 })); ck(st === 200, 'X63 2판 저장', j);
[st, j] = await call(A, 'POST', `ctr/docs/${ID2}/send`, { rev: 2 }); const H3 = j.hash; [st, j] = await call(A, 'POST', `ctr/docs/${ID2}/ext`, { act: 'link' }); const N1 = j, KN = keyOf(j.path); [st, j] = await X('open', { k: KN, code: N1.code }); const ON = j; ck(st === 200 && ON.doc.rev === 2, 'X64 2판 발송 · 발급 · 열기', st);
[st, j] = await call(A, 'POST', `ctr/docs/${ID2}/void`, { memo: '조건 변경으로 무효' }); ck(st === 200 && sq.prepare(`SELECT COUNT(*) n FROM msgs WHERE ch LIKE 'a:x:%'`).get().n === 0, 'X65 무효 · 외부 uid 알림 0', st);
[st, j] = await X('sign', { k: KN, vk: ON.vk, img: SIGP, agree: 1, hash: H3 }); ck(st === 409 && j.c === 'state' && step(ID2, 1).st === 'wait', 'X66 무효된 계약: 서명 409', [st, j]);
[st, j] = await X('open', { k: KN, code: N1.code }); ck(st === 409 && j.c === 'state', 'X67 무효된 계약: 열기 409', [st, j]);
[st, j] = await call(A, 'POST', `ctr/docs/${ID2}/ext`, { act: 'link' }); ck(st === 409, 'X68 무효된 계약: 발급 409', st);
/* ── 외부 서명 다음에 내부 서명 · 조회 전용 ── */
[st, j] = await call(A, 'POST', 'ctr/docs', base({ ttl: '공급 계약', steps: [EXT, { kind: 'sign', uid: CEO.id }] })); const ID3 = j.id; [st, j] = await call(A, 'POST', `ctr/docs/${ID3}/send`, { rev: 1 }); const H4 = j.hash;
[st, j] = await call(V, 'POST', `ctr/docs/${ID3}/ext`, { act: 'link' }); ck(st === 404, 'X69 조회 전용 계정: 발급 404', st);
[st, j] = await call(A, 'POST', `ctr/docs/${ID3}/ext`, { act: 'link' }); const P1 = j, KP = keyOf(j.path); [st, j] = await X('open', { k: KP, code: P1.code }); const OP = j;
{ const nC = notes(CEO, /서명 요청/).length; [st, j] = await X('sign', { k: KP, vk: OP.vk, img: SIGP, agree: 1, hash: H4 }); ck(st === 200 && j.st === 'run' && row(ID3).cur === 2 && notes(CEO, /서명 요청/).length === nC + 1 && notes(A, /외부 서명 완료/).length === 1, 'X70 외부 서명 → 다음 내부 서명자 · 올린 사람에게 알림', [st, j]); }
[st, j] = await call(CEO, 'POST', `ctr/docs/${ID3}/act`, { act: 'ok', hash: H4, pw: pwOf('ceo'), img: SIGP }); ck(st === 200 && j.st === 'done', 'X71 내부 서명으로 체결 완료', j);
/* 서명자 요건: 외부 서명만 있어도 발송 가능, 서명 단계가 없으면 불가 */
[st, j] = await call(A, 'POST', 'ctr/docs', base({ ttl: '각서', steps: [{ kind: 'rev', uid: LG.id }] })); [st, j] = await call(A, 'POST', `ctr/docs/${j.id}/send`, { rev: 1 }); ck(st === 400, 'X72 서명 단계가 없으면 발송 400', st);
/* 발급 횟수 한도 */
[st, j] = await call(A, 'POST', 'ctr/docs', base({ ttl: '한도 시험', steps: [EXT] })); const ID4 = j.id; await call(A, 'POST', `ctr/docs/${ID4}/send`, { rev: 1 });
{ let last = 0; for (let i = 0; i < 21; i++) last = (await call(A, 'POST', `ctr/docs/${ID4}/ext`, { act: 'link' }))[0]; ck(last === 429 && log(ID4, 'x_link') === 20, 'X73 하루 발급 20번 한도', [last, log(ID4, 'x_link')]); }
/* 열기 횟수 한도(링크 하나당 40번) · 내려받기 기록 한도(100줄) */
[st, j] = await call(A, 'POST', 'ctr/docs', base({ ttl: '열기 한도 시험', steps: [EXT] })); const ID5 = j.id; const f5 = await up(A, 'a.txt', 'aaa'); await call(A, 'POST', `ctr/docs/${ID5}/files`, { files: [f5] }); await call(A, 'POST', `ctr/docs/${ID5}/send`, { rev: 1 }); [st, j] = await call(A, 'POST', `ctr/docs/${ID5}/ext`, { act: 'link' }); const Q1 = j, KQ = keyOf(j.path);
{ let last = 0, vk = ''; for (let i = 0; i < 41; i++) { [last, j] = await X('open', { k: KQ, code: Q1.code }); if (j.vk) vk = j.vk; } ck(last === 429 && j.c === 'lock' && log(ID5, 'x_open') === 40 && log(ID5, 'x_fail') === 0, 'X74 같은 링크 열기 40번 한도 · 실패 기록으로 세지 않음', [last, log(ID5, 'x_open')]);
  let ok = 0; for (let i = 0; i < 103; i++) ok += (await X('file', { k: KQ, vk, id: f5, no: 0 }))[0] === 200 ? 1 : 0; ck(ok === 103 && log(ID5, 'x_file') === 100, 'X75 내려받기 기록은 100줄까지(내려받기 자체는 계속됨)', [ok, log(ID5, 'x_file')]);
  [st, j] = await call(A, 'POST', `ctr/docs/${ID5}/ext`, { act: 'link' }); [st, j] = await X('open', { k: keyOf(j.path), code: j.code }); ck(st === 200 && j.vk, 'X76 재발급하면 한도가 새로 시작', st); }
console.log(`\n== gapi_ctrx: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
