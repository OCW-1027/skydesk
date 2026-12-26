import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_res_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 15: 자원 예약 — 겹침 막기(동시 예약 포함) · 승인 · 반려 · 취소 · 옮기기 · 반복 · 권한 · 할 일. 실행: node tests/gapi_res.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), GM = await mkUser('gm', '총무 담당', '총무팀'), GM2 = await mkUser('gm2', '총무 부담당', '총무팀'), A = await mkUser('ua', '직원 가', '영업기획팀'), B = await mkUser('ub', '직원 나', '재무팀'), V = await mkUser('uv', '조회 전용', '재무팀', 'V');
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a), notes = (U, re) => sq.prepare(`SELECT card FROM msgs WHERE ch=? ORDER BY rowid`).all('a:' + U.id).map(r => JSON.parse(r.card || '{}')).filter(c => c.k === 'res' && (!re || re.test(c.ttl)));
const M5 = 5 * 60e3, H = 3600e3, D = 864e5, T0 = Math.ceil((Date.now() + 2 * H) / H) * H;   // 두 시간쯤 뒤의 정각
[st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 39, '표 판 23', j.ver);
/* 자원: 관리자만 만들고 수정 */
[st] = await call(A, 'POST', 'res/items', { nm: '회의실', kind: 'room' }); const s0 = st;
[st, j] = await call(AD, 'POST', 'res/items', { nm: '대회의실', kind: 'room', note: '7층' }); const ROOM = j.id;
let [s2, j2] = await call(AD, 'POST', 'res/items', { nm: '대회의실', kind: 'room' }), [s3, j3] = await call(AD, 'POST', 'res/items', { nm: '차량 1', kind: 'car', appr: 1, mgr: [GM.id, GM2.id], maxh: 12 }); const CAR = j3.id;
let [s4] = await call(AD, 'POST', 'res/items', { nm: '차량 9', kind: 'car', appr: 1, mgr: [V.id] }), [s5, j5] = await call(AD, 'POST', 'res/items', { nm: '빔', kind: 'etc', appr: 1 }); const BEAM = j5.id;
[st, j] = await call(A, 'GET', 'res/items');
ck(s0 === 404 && ROOM && s2 === 400 && s3 === 200 && s4 === 400 && j.rows.length === 3 && j.can.admin === 0 && j.rows.find(r => r.id === CAR).mgr.length === 2 && j.rows.every(r => r.can.approve === 0) && aud('res_item') === 3, '자원: 관리자만 만듦 · 같은 이름 거절 · 조회 전용은 담당자가 될 수 없음 · 누구나 목록을 봄', [s0, s2, s3, s4, j.rows]);
/* 예약: 시각 규칙 */
const book = (U, item, s, e, x) => call(U, 'POST', 'res/books', Object.assign({ item, s, e, ttl: '회의' }, x || {}));
{ const bad = []; for (const [s, e, x] of [[T0 + 1, T0 + H], [T0 + H, T0 + H], [T0 + H, T0], [T0, T0 + 15 * D], [T0 - 6 * H, T0 - 5 * H], [T0 + 400 * D, T0 + 400 * D + H], ['x', T0], [T0, T0 + H, { ttl: '' }], [T0, T0 + H, { rep: { every: 'm', n: 3 } }], [T0, T0 + H, { rep: { every: 'd', n: 31 } }], [T0, T0 + 2 * D, { rep: { every: 'd', n: 3 } }]]) bad.push((await book(A, ROOM, s, e, x))[0]);
  const [sv] = await book(V, ROOM, T0, T0 + H), [sx] = await book(A, 'nope', T0, T0 + H), [sm] = await book(A, CAR, T0, T0 + 13 * H);
  ck(bad.every(x => x === 400) && sv === 403 && sx === 400 && sm === 400 && n1(`SELECT COUNT(*) n FROM res_books`) === 0, '시각 규칙: 5분 단위 · 끝 > 시작 · 14일까지 · 지난 시간 · 1년 뒤 · 용도 필수 · 반복 규칙 · 자원의 최대 시간 · 조회 전용은 예약 못 함', [bad, sv, sx, sm]); }
/* 겹침: 앞뒤로 붙는 것은 됨, 한 분이라도 겹치면 안 됨 */
[st, j] = await book(A, ROOM, T0, T0 + H); const B1 = j.books[0].id, st1 = j.st;
{ const r = []; for (const [s, e] of [[T0, T0 + H], [T0 - H + M5, T0 + M5], [T0 + H - M5, T0 + 2 * H], [T0 + M5, T0 + H - M5], [T0 - H, T0 + 2 * H]]) r.push(await book(B, ROOM, s, e));
  const [sa, ja] = await book(B, ROOM, T0 + H, T0 + 2 * H), [sb] = await book(B, ROOM, T0 - H, T0), [so] = await book(B, BEAM, T0, T0 + H);
  ck(st1 === 'ok' && r.every(x => x[0] === 409 && x[1].clash && x[1].clash.id === B1 && x[1].clash.nm === '직원 가') && sa === 200 && sb === 200 && so === 200 && n1(`SELECT COUNT(*) n FROM res_books WHERE item=?`, ROOM) === 3, '겹침: 같은 자원에 한 분이라도 겹치면 409(누구 예약과 겹치는지 알려 줌) · 끝과 시작이 붙는 것은 됨 · 다른 자원은 상관없음', [r.map(x => x[0]), sa, sb, so]); }
/* 동시에 같은 시간을 잡기: 하나만 */
{ const s = T0 + 5 * H, rs = await Promise.all([A, B, AD, GM, GM2, MK].map(U => book(U, ROOM, s, s + H))), ok = rs.filter(x => x[0] === 200).length;
  const rs2 = await Promise.all([[s + 2 * H, s + 4 * H], [s + 3 * H, s + 5 * H], [s + 4 * H, s + 6 * H], [s + 2 * H + M5, s + 3 * H]].map(([a, e], i) => book([A, B, AD, GM][i], ROOM, a, e))), live = sq.prepare(`SELECT s, e FROM res_books WHERE item=? AND st IN ('req','ok') ORDER BY s`).all(ROOM), over = live.some((x, i) => i && live[i - 1].e > x.s);
  ck(ok === 1 && rs.filter(x => x[0] === 409).length === 5 && !over && rs2.some(x => x[0] === 200), '동시에 여섯 명이 같은 시간을 잡아도 하나만 됨 · 엇갈려 겹치는 동시 예약도 겹친 채 남지 않음', [rs.map(x => x[0]), rs2.map(x => x[0]), live.length]); }
/* 승인이 필요한 자원: 대기 → 담당자 알림 → 승인 · 반려. 대기 중에도 자리를 잡고 있음 */
[st, j] = await book(A, CAR, T0, T0 + 3 * H, { ttl: '거래처 방문' }); const C1 = j.books[0].id, cst = j.st;
{ const nG = notes(GM, /승인 요청/).length, nG2 = notes(GM2, /승인 요청/).length, [sb] = await book(B, CAR, T0 + H, T0 + 2 * H), [, tg] = await call(GM, 'GET', 'gw/todo'), [, ta] = await call(AD, 'GET', 'gw/todo'), [, ib] = await call(GM, 'GET', 'gw/inbox'), [, my] = await call(GM, 'GET', 'res/my');
  const [sA] = await call(A, 'POST', `res/books/${C1}/ok`), [sB] = await call(B, 'POST', `res/books/${C1}/ok`), [sAD] = await call(AD, 'POST', `res/books/${C1}/ok`), [sR] = await call(GM, 'POST', `res/books/${C1}/rej`, {});
  ck(cst === 'req' && nG === 1 && nG2 === 1 && sb === 409 && tg.res === 1 && ta.res === 1 /* 담당자 없는 빔 예약 한 건만 — 차량은 담당자 몫 */ && ib.res.length === 1 && ib.res[0].nm === '차량 1' && my.todo.length === 1 && sA === 404 && sB === 404 && sAD === 404 && sR === 400, '승인 필요 자원: 승인 대기 · 담당자 두 명에게 알림 · 할 일에 뜸 · 대기 중에도 겹치는 예약을 막음 · 본인/남/담당 아닌 관리자는 승인 못 함 · 반려는 사유 필수', [cst, nG, nG2, sb, tg.res, ta.res, sA, sB, sAD, sR]);
  const two = await Promise.all([call(GM, 'POST', `res/books/${C1}/ok`, { memo: '키는 총무팀' }), call(GM2, 'POST', `res/books/${C1}/rej`, { memo: '정비 예정' })]), fin = sq.prepare(`SELECT st, by_uid FROM res_books WHERE id=?`).get(C1), [, tg2] = await call(GM, 'GET', 'gw/todo');
  ck(two.filter(x => x[0] === 200).length === 1 && two.filter(x => x[0] === 409).length === 1 && ['ok', 'rej'].includes(fin.st) && notes(A, /승인|반려/).length === 1 && tg2.res === 0 && aud('res_ok') + aud('res_rej') === 1, '두 담당자가 동시에 승인 · 반려해도 하나만 됨 · 예약한 사람에게 결과 알림 한 번', [two.map(x => x[0]), fin]);
  sq.prepare(`UPDATE res_books SET st='ok' WHERE id=?`).run(C1); }
/* 담당자 본인 예약은 바로 확정 · 담당자가 없는 승인 자원은 관리자가 승인 */
{ const [, jg] = await book(GM, CAR, T0 + 4 * H, T0 + 5 * H), [, jb] = await book(B, BEAM, T0 + 2 * H, T0 + 3 * H), [, ta] = await call(AD, 'GET', 'gw/todo'), [sg] = await call(GM, 'POST', `res/books/${jb.books[0].id}/ok`), [sa] = await call(AD, 'POST', `res/books/${jb.books[0].id}/ok`), nAD = notes(AD, /승인 요청/).length;
  ck(jg.st === 'ok' && jb.st === 'req' && ta.res === 2 && sg === 404 && sa === 200 && nAD === 2, '담당자 본인의 예약은 바로 확정 · 담당자 없는 승인 자원은 관리자에게 요청이 가고 관리자가 승인', [jg.st, jb.st, ta.res, sg, sa, nAD]); }
/* 반려 · 취소하면 자리가 풀림 */
{ const [, a] = await book(A, CAR, T0 + 6 * H, T0 + 7 * H), id = a.books[0].id, [s1] = await book(B, CAR, T0 + 6 * H, T0 + 7 * H); await call(GM, 'POST', `res/books/${id}/rej`, { memo: '차량 점검' }); const [s2, b2] = await book(B, CAR, T0 + 6 * H, T0 + 7 * H), [s3] = await call(GM, 'POST', `res/books/${id}/ok`);
  const [sc0] = await call(A, 'POST', `res/books/${b2.books[0].id}/cancel`), [sc1] = await call(GM, 'POST', `res/books/${b2.books[0].id}/cancel`, {}), [sc2] = await call(B, 'POST', `res/books/${b2.books[0].id}/cancel`), [sc3] = await call(B, 'POST', `res/books/${b2.books[0].id}/cancel`), [s4] = await book(A, CAR, T0 + 6 * H, T0 + 7 * H);
  ck(s1 === 409 && s2 === 200 && s3 === 409 && sc0 === 404 && sc1 === 400 && sc2 === 200 && sc3 === 409 && s4 === 200, '반려 · 취소된 자리는 다시 잡을 수 있음 · 반려된 예약은 승인 못 함 · 남의 예약은 취소 못 함 · 담당자가 취소할 때는 사유 필수 · 두 번 취소 안 됨', [s1, s2, s3, sc0, sc1, sc2, sc3, s4]);
  const [sm] = await call(GM, 'POST', `res/books/${(await book(B, ROOM, T0 + 20 * H, T0 + 21 * H))[1].books[0].id}/cancel`, { memo: '행사' }); ck(sm === 404, '담당 아닌 사람(다른 자원의 담당자)은 남의 예약을 취소 못 함', sm); }
/* 옮기기 */
{ const [, a] = await book(A, ROOM, T0 + 30 * H, T0 + 31 * H), id = a.books[0].id, [, o] = await book(B, ROOM, T0 + 32 * H, T0 + 33 * H);
  const [m1, j1] = await call(A, 'POST', `res/books/${id}/move`, { s: T0 + 32 * H + M5, e: T0 + 33 * H + M5 }), [m2] = await call(A, 'POST', `res/books/${id}/move`, { s: T0 + 31 * H, e: T0 + 32 * H }), [m3] = await call(B, 'POST', `res/books/${id}/move`, { s: T0 + 40 * H, e: T0 + 41 * H }), [m4] = await call(A, 'POST', `res/books/${id}/move`, { s: T0 + 30 * H + M5, e: T0 + 31 * H + M5 }), [m5] = await call(A, 'POST', `res/books/${id}/move`, { s: T0 - 5 * H, e: T0 - 4 * H });
  const r = sq.prepare(`SELECT s, e FROM res_books WHERE id=?`).get(id); ck(m1 === 409 && j1.clash.id === o.books[0].id && m2 === 200 && m3 === 404 && m4 === 200 && m5 === 400 && r.s === T0 + 30 * H + M5, '옮기기: 빈 자리로만(겹치면 409) · 자기 자리와 겹치게 조금 미는 것은 됨 · 남의 예약은 못 옮김 · 지난 시간으로는 못 옮김', [m1, m2, m3, m4, m5]);
  const [, c] = await book(A, CAR, T0 + 50 * H, T0 + 51 * H), cid = c.books[0].id; await call(GM, 'POST', `res/books/${cid}/ok`); const [, mv] = await call(A, 'POST', `res/books/${cid}/move`, { s: T0 + 52 * H, e: T0 + 53 * H }), [, mt] = await call(A, 'POST', `res/books/${cid}/move`, { ttl: '용도만 수정' }), [, mg] = await call(GM, 'POST', `res/books/${cid}/move`, { s: T0 + 54 * H, e: T0 + 55 * H });
  ck(mv.st === 'req' && mt.st === 'req' && mg.st === 'ok' && notes(A, /변경/).length === 1, '승인된 차량 예약을 본인이 옮기면 다시 승인 대기 · 용도만 수정하면 상태 그대로 · 담당자가 옮기면 확정(예약한 사람에게 알림)', [mv, mt, mg]); }
/* 반복 겹침은 전체 거절. 별도 묶음으로 일괄 취소 확인 */
{ const s = T0 + 10 * D; await book(B, ROOM, s + 2 * D, s + 2 * D + H); const [sr, jr] = await book(A, ROOM, s, s + H, { rep: { every: 'd', n: 5 } }), [, jw] = await book(A, BEAM, s, s + H, { rep: { every: 'w', n: 3 } });
  const zero=sq.prepare('SELECT count(*) n FROM res_books WHERE uid=? AND item=? AND s>=? AND s<?').get(A.id,ROOM,s,s+5*D).n;
  ck(sr===409&&!zero&&jr.miss.length===1&&jr.miss[0].s===s+2*D&&jr.miss[0].by.nm==='직원 나','겹친 회차 보고 · 전체 미저장');
  { const [s3,j3]=await book(A,ROOM,s,s+H,{rep:{every:'d',n:5},skip:1}), got=sq.prepare('SELECT s FROM res_books WHERE grp=? ORDER BY s').all(j3.grp||'').map(r=>r.s);
    ck(s3===200&&j3.books.length===4&&j3.miss.length===1&&j3.miss[0].s===s+2*D&&got.length===4&&!got.includes(s+2*D),'3.126.10 겹친 날 빼고 예약(skip): 나머지 4회만 저장 · 뺀 날 알림',[s3,j3.books&&j3.books.length,j3.miss]);
    sq.prepare("UPDATE res_books SET st='cancel' WHERE grp=?").run(j3.grp); }
  const [,ok4]=await book(A,ROOM,s+2*H,s+3*H,{rep:{every:'d',n:4}});
  const g = sq.prepare(`SELECT id, s FROM res_books WHERE grp=? ORDER BY s`).all(ok4.grp), [sc, jc] = await call(A, 'POST', `res/books/${g[1].id}/cancel`, { all: 1 }), left = sq.prepare(`SELECT st FROM res_books WHERE grp=? ORDER BY s`).all(ok4.grp).map(x => x.st);
  ck(ok4.books.length===4&&jw.books.length===3&&jw.books[2].s===s+14*D&&sc===200&&jc.n===3&&left.join()==='ok,cancel,cancel,cancel','매주 반복 · 뒤 회차 일괄 취소'); }
/* 보기: 기간 현황(메모는 본인 · 담당자만) · 내 예약 */
{ await book(A, CAR, T0 + 70 * H, T0 + 71 * H, { memo: '비밀 메모' }); const [, a] = await call(A, 'GET', `res/books?from=${T0 + 69 * H}&to=${T0 + 72 * H}`), [, b] = await call(B, 'GET', `res/books?from=${T0 + 69 * H}&to=${T0 + 72 * H}&item=${CAR}`), [, g] = await call(GM, 'GET', `res/books?from=${T0 + 69 * H}&to=${T0 + 72 * H}`), [sl] = await call(A, 'GET', `res/books?from=${T0}&to=${T0 + 70 * D}`), [, my] = await call(A, 'GET', 'res/my'), [sv, jv] = await call(V, 'GET', `res/books?from=${T0 + 69 * H}&to=${T0 + 72 * H}`);
  ck(a.rows.length === 1 && a.rows[0].memo === '비밀 메모' && b.rows.length === 1 && b.rows[0].memo === undefined && b.rows[0].ttl === '회의' && g.rows[0].memo === '비밀 메모' && sl === 400 && my.mine.length >= 5 && my.todo.length === 0 && sv === 200 && jv.rows.length === 1, '예약 현황: 누가 · 언제 · 용도는 모두가 봄, 메모는 본인과 담당자만 · 62일 넘는 기간은 거절 · 내 예약 목록', [a.rows, b.rows, sl]); }
/* 자원 지우기: 앞으로 잡힌 예약이 있으면 안 됨 */
{ const [, x] = await call(AD, 'POST', 'res/items', { nm: '임시 회의실' }), [, bk] = await book(A, x.id, T0 + H, T0 + 2 * H), [d1] = await call(AD, 'POST', `res/items/${x.id}/del`); await call(A, 'POST', `res/books/${bk.books[0].id}/cancel`); const [d2] = await call(AD, 'POST', `res/items/${x.id}/del`), [d3] = await book(A, x.id, T0 + 3 * H, T0 + 4 * H), [dA] = await call(A, 'POST', `res/items/${ROOM}/del`);
  ck(d1 === 409 && d2 === 200 && d3 === 400 && dA === 404, '자원 지우기: 앞으로의 예약이 있으면 안 됨 · 지운 자원은 예약 못 함 · 관리자만', [d1, d2, d3, dA]); }
/* 한 사람 60건 한도 */
{ sq.prepare(`DELETE FROM res_books WHERE uid=?`).run(B.id); const [, x] = await call(AD, 'POST', 'res/items', { nm: '한도 시험' }); const [s1, r1] = await book(B, x.id, T0 + 100 * D, T0 + 100 * D + H, { rep: { every: 'd', n: 30 } }), [s2] = await book(B, x.id, T0 + 140 * D, T0 + 140 * D + H, { rep: { every: 'd', n: 30 } }), [s3] = await book(B, x.id, T0 + 180 * D, T0 + 180 * D + H);
  ck(s1 === 200 && r1.books.length === 30 && s2 === 200 && s3 === 429, '한 사람이 앞으로 잡을 수 있는 예약은 60건까지', [s1, s2, s3]); }
/* 가상 자료: 넣기 → 자원 6 · 예약 7(승인 대기 1), 빼면 깨끗이 */
{ const base = [n1(`SELECT COUNT(*) n FROM res_items`), n1(`SELECT COUNT(*) n FROM res_books`)]; await call(MK, 'POST', 'admin/seed'); const a = [n1(`SELECT COUNT(*) n FROM res_items WHERE substr(id,1,5)='demo_'`), n1(`SELECT COUNT(*) n FROM res_books WHERE substr(id,1,5)='demo_'`), n1(`SELECT COUNT(*) n FROM res_books WHERE substr(id,1,5)='demo_' AND st='req'`)];
  await call(MK, 'POST', 'admin/seed'); const a2 = n1(`SELECT COUNT(*) n FROM res_books WHERE substr(id,1,5)='demo_'`); await call(MK, 'POST', 'admin/unseed'); const c = [n1(`SELECT COUNT(*) n FROM res_items`), n1(`SELECT COUNT(*) n FROM res_books`)];
  ck(a.join() === '6,7,1' && a2 === 7 && c.join() === base.join(), '가상 자료: 자원 6 · 예약 7(승인 대기 1) · 다시 넣어도 그대로 · 빼면 원래대로', [a, a2, base, c]); }
/* 3.82.0 B9: 알림 카드에 「열기」 대상(op) */
{ const C = sq.prepare(`SELECT card FROM msgs WHERE card LIKE '%"k":"res"%'`).all().map(r => JSON.parse(r.card)), ids = new Set(sq.prepare(`SELECT id FROM res_books`).all().map(r => r.id));
  ck(C.length > 0 && C.every(c => c.op && c.op.pg === 'rs' && /^rb/.test(c.op.id)) && C.some(c => ids.has(c.op.id)), 'B9 res 알림 카드마다 열기 대상(op: 화면 · 실제 건 id)', [C.length, C.filter(c => !(c.op && ids.has(c.op.id))).slice(0, 2)]); }
console.log(`\n== gapi_res: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
