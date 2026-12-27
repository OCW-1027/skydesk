// 3.191.0 직원별 출근 허용 지역 · 외부 달력 표시 — 서버 시험. 실행: node tests/gapi_ar.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ar_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null, FAIL = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } if (FAIL && FAIL.n > 0 && FAIL.re.test(this.sql)) { FAIL.n--; throw new Error('시험용 실패'); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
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
/* 조직: 영업본부(본부장 H) — 영업기획팀(팀장 T · 직원 E1 · E2), 운항본부 — 객실팀(직원 C1). 재무팀(급여 담당 P1 · P2), 관리자 AD · AD2 */
const AD = await mkUser('ad', '시스템 관리자', '경영지원팀', 'A'), AD2 = await mkUser('ad2', '둘째 관리자', '경영지원팀', 'A'), H = await mkUser('h', '영업본부장', '영업본부'), Tm = await mkUser('t', '영업기획팀장', '영업기획팀'), E1 = await mkUser('e1', '직원 1', '영업기획팀'), E2 = await mkUser('e2', '직원 2', '영업기획팀'), C1 = await mkUser('c1', '객실 직원', '객실팀'), P1 = await mkUser('p1', '급여 책임자', '재무팀'), P2 = await mkUser('p2', '급여 담당', '재무팀'), V1 = await mkUser('v1', '조회 전용', '재무팀', 'V');
const t0 = Date.now(); for (const [nm, hq, head] of [['영업본부', '영업본부', H.id], ['영업기획팀', '영업본부', Tm.id], ['운항본부', '운항본부', ''], ['객실팀', '운항본부', ''], ['재무팀', '경영본부', ''], ['경영지원팀', '경영본부', '']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,?,0,?) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head`).run(nm, hq, head, t0);
for (const [U, hq] of [[H, '영업본부'], [Tm, '영업본부'], [E1, '영업본부'], [E2, '영업본부'], [C1, '운항본부'], [P1, '경영본부'], [P2, '경영본부'], [V1, '경영본부'], [AD, '경영본부'], [AD2, '경영본부'], [MK, '경영본부']]) sq.prepare(`UPDATE users SET hq=? WHERE id=?`).run(hq, U.id);

const HR1 = await mkUser('hr1', '근태 담당', '경영지원팀'), HRM = await mkUser('hrm', '인사 팀장', '경영지원팀'); for (const U of [HR1, HRM]) sq.prepare(`UPDATE users SET hq='경영본부' WHERE id=?`).run(U.id);
for (const [lvl, U] of [[3, HR1], [4, HRM]]) { [st] = await call(AD, 'POST', 'acl', { sys: 'att', lvl, wk: 'u', who: U.id, scope: 'all' }); if (st !== 200) throw new Error('acl'); }
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: P1.id, scope: 'all' });
const at = (d, hm) => Date.parse(`${d}T${hm}:00+09:00`), go = (d, hm) => { SKEW = at(d, hm) - _now(); sq.exec(`UPDATE sessions SET exp=${at(d, hm) + 9e9}, abs_exp=${at(d, hm) + 9e9}, u=${at(d, hm)}`); }, k1 = (U, d) => sq.prepare(`SELECT * FROM wk_clock WHERE uid=? AND d=?`).get(U.id, d), du = (U, d) => sq.prepare(`SELECT * FROM wk_duties WHERE uid=? AND src='clk' AND ref=?`).get(U.id, 'ck:' + d);
sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, job, st) VALUES(?,?,?,?,'on')`).run(C1.id, 'C001', '2020-01-01', 'cc'); for (const [U, n] of [[E1, 'A001'], [E2, 'A002'], [Tm, 'A003']]) sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, job, st) VALUES(?,?,?,?,'on')`).run(U.id, n, '2020-01-01', 'gen');
const n1 = (q, ...a) => sq.prepare(q).get(...a).n, cal = async (U, f, t) => (await call(U, 'GET', `cal?from=${f || '2027-01-01'}&to=${t || '2027-01-31'}`))[1], raw = async (p, m, S) => { const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m || 'GET', headers: S ? { Cookie: S.ck } : {} }), env, waitUntil: () => { } }); return [r.status, await r.text(), r.headers]; };
go('2027-01-12', '09:00');
/* ── 판 42 → 43 ── */
{ sq.exec(`DROP TABLE wk_area; DROP TABLE wk_areap; DROP TABLE cal_ext; UPDATE meta SET v='42' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(n1(`SELECT COUNT(*) n FROM sqlite_master WHERE name IN ('wk_area','wk_areap','wk_areap_u','cal_ext')`) === 4 && sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '43', '판 42 → 43 이전');
  sq.exec(`DROP TABLE cal_ext; CREATE TABLE cal_ext(uid TEXT); UPDATE meta SET v='42' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); const a = (await call(E1, 'GET', 'cal/ext'))[0], b = (await call(E1, 'GET', 'cal?from=2027-01-01&to=2027-01-31'))[0], c = (await call(E1, 'GET', 'wk/ck/me'))[0], d = (await call(HR1, 'GET', 'wk/ck/cfg'))[0]; ck(sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '42' && a === 503 && b === 200 && c === 200 && d === 200, '표 모양이 다르면 판을 올리지 않고 달력 · 출퇴근은 계속', [a, b, c, d]);
  sq.exec(`DROP TABLE cal_ext`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '43', '다시 시도하면 판 43'); }
/* ── 출근 허용 지역 ── */
const HQ = { lat: 37.5587, lng: 126.7945 }, NRT = { lat: 35.7720, lng: 140.3929, acc: 20 }, YOK = { lat: 35.4437, lng: 139.6380, acc: 20 }, KIX = { lat: 34.4320, lng: 135.2304, acc: 20 }, KANTO = { nm: '관동 지역', lat: 36.0, lng: 139.6, r: 130000 };
{ let g = (await call(HR1, 'GET', 'wk/ck/cfg'))[1].cfg; [st, j] = await call(HR1, 'POST', 'wk/ck/cfg', Object.assign({}, g, { on: 1, loc: 1 })); ck(st === 200, '위치 확인 사용', j); }
[st] = await call(HR1, 'POST', 'wk/ck/site', { nm: '본사', ...HQ, r: 300 }); ck(st === 200, '근무지 등록', st);
for (const [U, n] of [[E1, '직원'], [Tm, '팀장'], [P1, '급여 담당'], [V1, '조회 전용']]) { [st] = await call(U, 'POST', 'wk/ck/area', { ...KANTO, uids: [E1.id] }); ck(st === 404 || st === 403, `허용 지역은 전사 근태 담당만(${n})`, st); }
for (const [b, n] of [[{ ...KANTO, uids: [] }, '직원 없음'], [{ ...KANTO, nm: ' ', uids: [E1.id] }, '이름 없음'], [{ ...KANTO, r: 10, uids: [E1.id] }, '반경이 작음'], [{ ...KANTO, r: 2e6, uids: [E1.id] }, '반경이 큼'], [{ ...KANTO, lat: '36', uids: [E1.id] }, '위도가 글자'], [{ ...KANTO, lat: 91, uids: [E1.id] }, '위도 범위'], [{ ...KANTO, uids: [E1.id, 'zzz'] }, '없는 직원']]) { [st] = await call(HR1, 'POST', 'wk/ck/area', b); ck(st === 400, `입력 확인: ${n}`, st); }
[st, j] = await call(HR1, 'POST', 'wk/ck/area', { ...KANTO, uids: [E1.id, E1.id, Tm.id] }); const AR = j.id; ck(st === 200 && n1(`SELECT COUNT(*) n FROM wk_areap`) === 2, '허용 지역 등록(중복된 직원은 한 번)', [st, j]);
[, j] = await call(HR1, 'GET', 'wk/ck/cfg'); ck(j.areas.length === 1 && j.areas[0].uids.length === 2 && j.areas[0].rev === 1, '설정에 표시', j.areas);
[, j] = await call(E1, 'GET', 'wk/ck/me'); ck(j.sites === 2 && j.areas.join() === '관동 지역', '본인 화면에 본인 지역만', [j.sites, j.areas]); [, j] = await call(E2, 'GET', 'wk/ck/me'); ck(j.sites === 1 && j.areas.length === 0, '지정하지 않은 직원에게는 표시하지 않음', [j.sites, j.areas]);
for (const U of [E1, E2, Tm, H]) await call(U, 'POST', 'wk/ck/agree', { on: 1 });
[st, j] = await call(E1, 'POST', 'wk/ck/in', { loc: NRT }); ck(st === 200 && j.w === 'in' && j.s === '관동 지역', '나리타에서 출근 → 허용 지역 안', j); [st, j] = await call(E2, 'POST', 'wk/ck/in', { loc: NRT }); ck(st === 200 && j.w === 'out' && j.s === '본사' && j.m > 1e6, '지역이 없는 직원은 근무지 밖으로 기록(막지 않음) · 실제 거리', j);
[st, j] = await call(Tm, 'POST', 'wk/ck/in', { loc: KIX }); ck(st === 200 && j.w === 'out' && j.s === '관동 지역', '허용 지역 밖에서도 기록되고 가까운 곳을 표시', j);
[, j] = await call(E1, 'GET', 'wk/ck/me'); ck(j.rows[0].iw === 'in' && !j.rows[0].fl.includes('loc'), '지역 안이면 「근무지 밖」 표시 없음', j.rows[0]);
go('2027-01-12', '18:30'); [st, j] = await call(E1, 'POST', 'wk/ck/out', { loc: YOK }); ck(st === 200 && j.w === 'in' && j.s === '관동 지역', '요코하마에서 퇴근도 안', j); [st, j] = await call(Tm, 'POST', 'wk/ck/out', { loc: { ...HQ, acc: 10 } }); ck(j.w === 'in' && j.s === '본사', '근무지에 있으면 근무지 이름을 먼저', j);
ck(!/lat|139\.6|35\.7/.test(JSON.stringify(sq.prepare(`SELECT * FROM wk_clock`).all())), '좌표는 저장하지 않음');
[st] = await call(HR1, 'POST', 'wk/ck/area', { id: AR, rev: 9, ...KANTO, uids: [E1.id] }); ck(st === 409, '그사이 바뀐 지역은 덮어쓰지 않음', st); [st] = await call(HR1, 'POST', 'wk/ck/area', { id: AR, rev: 1, ...KANTO, nm: '관동', uids: [E2.id] }); ck(st === 200 && n1(`SELECT COUNT(*) n FROM wk_areap WHERE uid=?`, E1.id) === 0 && n1(`SELECT COUNT(*) n FROM wk_areap WHERE uid=?`, E2.id) === 1, '직원 변경', st);
[st] = await call(HR1, 'POST', 'wk/ck/area', { id: 'nope', rev: 1, ...KANTO, uids: [E1.id] }); ck(st === 404, '없는 지역', st);
{ const X = await mkUser('xx', '퇴사할 직원', '영업기획팀'); await call(HR1, 'POST', 'wk/ck/area', { ...KANTO, nm: '임시', uids: [X.id] }); [st] = await call(MK, 'POST', `admin/users/${X.id}/del`, {}); const d = sq.prepare(`SELECT del FROM users WHERE id=?`).get(X.id).del; ck(d === 1 && n1(`SELECT COUNT(*) n FROM wk_areap WHERE uid=?`, X.id) === 0, '계정을 삭제하면 지정도 삭제', [st, d]); }
[st] = await call(HR1, 'POST', 'wk/ck/area', { id: AR, rev: 2, del: 1 }); ck(st === 200 && n1(`SELECT COUNT(*) n FROM wk_areap WHERE area=?`, AR) === 0 && n1(`SELECT COUNT(*) n FROM audit WHERE act='ck_area'`) >= 3, '지역 삭제 · 기록', st);
/* ── 외부 달력 ── */
const ICS1 = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:내 구글 \r\n 달력\\, 업무\r\nBEGIN:VEVENT\r\nUID:g1\r\nDTSTART:20270112T010000Z\r\nDTEND:20270112T020000Z\r\nSUMMARY:구글 약속\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
const GU = 'https://calendar.google.com/calendar/ical/me%40example.com/private-abc123secret/basic.ics', REQ = []; let WEB = () => new Response(ICS1, { status: 200, headers: { 'Content-Type': 'text/calendar' } }); globalThis.fetch = async (u, o) => { REQ.push([String(u), o]); return WEB(String(u), o); };
const add = (U, url, nm) => call(U, 'POST', 'cal/ext', { op: 'add', url, nm });
for (const u of ['', 'abc', 'http://calendar.google.com/calendar/ical/a/private-b/basic.ics', 'https://calendar.google.com/calendar/embed?src=a', 'https://calendar.google.com/calendar/u/0?cid=abc', 'https://calendar.google.com.evil.test/calendar/ical/a/private-b/basic.ics', 'https://evil.test/calendar/ical/a/private-b/basic.ics', 'https://u:p@calendar.google.com/calendar/ical/a/private-b/basic.ics', 'https://calendar.google.com:8443/calendar/ical/a/private-b/basic.ics', 'https://127.0.0.1/a.ics', 'https://xicloud.com/published/2/a', 'https://outlook.live.com/mail/a.ics', 'file:///etc/passwd']) { [st] = await add(E1, u); ck(st === 400 && REQ.length === 0, '받지 않는 주소: ' + (u || '(빈 값)').slice(0, 60), st); }
[st] = await add(V1, GU); ck(st === 404, '조회 전용 계정은 연결할 수 없음', st);
[st, j] = await add(E1, '  ' + GU + '  '); const X1 = j.id; ck(st === 200 && j.rows.length === 1 && j.rows[0].nm === '내 구글 달력, 업무' && j.rows[0].src === 'g' && REQ.length === 1, '연결 · 이름은 달력 이름으로', [st, j]);
ck(!JSON.stringify(j).includes('secret') && !JSON.stringify(sq.prepare(`SELECT * FROM cal_ext`).all()).includes('secret') && !JSON.stringify(sq.prepare(`SELECT * FROM audit`).all()).includes('secret'), '주소는 응답 · 저장소 · 기록에 그대로 남지 않음');
[st] = await add(E1, GU + '#x'); ck(st === 409 && REQ.length === 1, '같은 달력은 한 번만', st);
{ const r = await raw('cal/ext/' + X1, 'GET', E1); ck(r[0] === 200 && r[1] === ICS1 && /no-store/.test(r[2].get('Cache-Control')) && REQ.at(-1)[0] === GU && REQ.at(-1)[1].redirect === 'manual', '본인은 달력 내용을 읽음 · 저장하지 않음', r[0]); }
{ const a = (await raw('cal/ext/' + X1, 'GET', E2))[0], b = (await raw('cal/ext/' + X1, 'GET', MK))[0], c = (await raw('cal/ext/' + X1, 'GET', null))[0], d = (await call(MK, 'POST', 'cal/ext', { op: 'del', id: X1 }))[0]; [, j] = await call(MK, 'GET', 'cal/ext'); ck(a === 404 && b === 404 && c === 401 && d === 404 && j.rows.length === 0, '다른 직원과 관리자도 볼 수 없고 해제할 수 없음', [a, b, c, d]); }
{ const r = (await cal(E1)).rows; ck(!r.some(x => x.t === '구글 약속') && n1(`SELECT COUNT(*) n FROM cal_ev`) === 0, '일정 내용은 저장소에 넣지 않음'); }
WEB = () => new Response('', { status: 404 }); { const r = await call(E1, 'GET', 'cal/ext/' + X1); ck(r[0] === 502 && /비공개 주소/.test(r[1].err), '닫힌 주소 안내', r); }
WEB = () => new Response('<html>login</html>', { status: 200 }); { const r = await call(E1, 'GET', 'cal/ext/' + X1); ck(r[0] === 502 && !JSON.stringify(r).includes('login'), '달력이 아닌 내용은 전달하지 않음', r); }
WEB = () => new Response('', { status: 302, headers: { Location: 'http://169.254.169.254/latest' } }); { const n = REQ.length, r = await call(E1, 'GET', 'cal/ext/' + X1); ck(r[0] === 502 && REQ.length === n + 1, '다른 곳으로 옮기는 주소는 따라가지 않음', [r, REQ.length - n]); }
WEB = u => /p52/.test(u) ? new Response(ICS1) : new Response('', { status: 301, headers: { Location: 'https://p52-caldav.icloud.com/published/2/tok' } }); [st, j] = await add(E1, 'webcal://p12-caldav.icloud.com/published/2/tok', '가족'); ck(st === 200 && j.rows[1].nm === '가족' && j.rows[1].src === 'a', '아이클라우드 · 같은 회사 안의 이동은 따라감', [st, j]);
WEB = () => new Response(new ReadableStream({ pull(c) { c.enqueue(new Uint8Array(1e6).fill(65)); } })); { const r = await call(E1, 'GET', 'cal/ext/' + X1); ck(r[0] === 413, '6MB를 넘으면 멈춤', r); }
WEB = () => { throw new Error('net'); }; { const r = await call(E1, 'GET', 'cal/ext/' + X1); ck(r[0] === 502 && !/net/.test(r[1].err), '통신 실패 안내', r); }
WEB = () => new Response(ICS1); for (let i = 0; i < 3; i++) await add(E1, `https://outlook.office365.com/owa/calendar/k${i}@x/s/calendar.ics`); [st] = await add(E1, 'https://outlook.live.com/owa/calendar/z/y/z/calendar.ics'); ck(st === 400 && n1(`SELECT COUNT(*) n FROM cal_ext WHERE uid=?`, E1.id) === 5, '한 사람 5개까지', st);
{ const L = (n => Array.from({ length: n }, (_, i) => add(E2, `https://outlook.live.com/owa/calendar/q${i}/calendar.ics`)))(8), R = await Promise.all(L); ck(R.filter(r => r[0] === 200).length === 5 && n1(`SELECT COUNT(*) n FROM cal_ext WHERE uid=?`, E2.id) === 5, '동시에 눌러도 5개까지', R.map(r => r[0])); }
{ const e = sq.prepare(`SELECT enc FROM cal_ext WHERE id=?`).get(X1).enc, id2 = sq.prepare(`SELECT id FROM cal_ext WHERE uid=? LIMIT 1`).get(E2.id).id; sq.prepare(`UPDATE cal_ext SET enc=? WHERE id=?`).run(e, id2); const r = await call(E2, 'GET', 'cal/ext/' + id2); ck(r[0] === 409, '다른 사람의 암호문을 옮겨도 열리지 않음', r); env.G_PUSH_KEY = 'changed'; const q = await call(E1, 'GET', 'cal/ext/' + X1); ck(q[0] === 409 && /다시 등록/.test(q[1].err), '서버 비밀 값이 바뀌면 다시 등록 안내', q); delete env.G_PUSH_KEY; }
[st, j] = await call(E1, 'POST', 'cal/ext', { op: 'del', id: X1 }); ck(st === 200 && j.rows.length === 4 && (await call(E1, 'GET', 'cal/ext/' + X1))[0] === 404, '연결 해제', st);
console.log(`\n${OKN} ok, ${BAD.length} fail`); BAD.forEach(b => console.log(' - ' + b)); fs.rmSync(tmp, { force: true }); process.exit(BAD.length ? 1 : 0);
