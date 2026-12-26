import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_brd_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 18: 게시판 — 기본 게시판 · 작성 권한(공지는 관리자 · 담당자) · 부서 게시판 읽기 범위 · 필독(기한) · 열람 현황 · 댓글 · 첨부 · 수정 충돌 · 삭제. 실행: node tests/gapi_brd.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), A = await mkUser('ua', '직원 가', '영업기획팀'), A2 = await mkUser('ua2', '직원 가2', '영업기획팀'), B = await mkUser('ub', '직원 나', '재무팀'), V = await mkUser('uv', '조회 전용', '재무팀', 'V');
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a);
const b64 = s => Buffer.from(s).toString('base64'), up = async (U, nm, data) => (await call(U, 'POST', 'gw/files', { nm, b64: b64(data) }))[1].id;
const doc = t => ({ b: [{ t: 'p', x: [t] }] }), ymd = d => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
[st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 40, '표 판 23', j.ver);
/* 기본 게시판 4개 */
[st, j] = await call(A, 'GET', 'brd/boards'); const BD = Object.fromEntries((j.rows || []).map(r => [r.id, r]));
ck(st === 200 && j.rows.length === 5 && !!BD.b_event && BD.b_notice.can.write === 0 && BD.b_free.can.write === 1 && BD.b_dept.can.write === 1 && j.can.admin === 0, '기본 게시판 5개(경조사 포함) · 공지는 직원이 못 씀', j);
/* 작성 권한 */
const post = (U, board, ttl, x) => call(U, 'POST', 'brd/posts', Object.assign({ board, ttl, body: doc(ttl + ' 본문') }, x || {}));
{ const [s1] = await post(A, 'b_notice', '직원 공지'), [s2, r2] = await post(AD, 'b_notice', '전사 공지 1', { pin: 1, pinUntil: ymd(5), imp: 1 }), [s3] = await post(V, 'b_free', '조회 전용 글'), [s4] = await post(A, 'b_free', '필독 자유', { pin: 1 }), [s5] = await post(A, 'b_free', ''), [s6] = await post(AD, 'b_notice', '날짜 틀림', { pin: 1, pinUntil: '2026-13-40' }), [s7] = await post(A, 'nope', 'x');
  globalThis.N1 = r2.id; ck(s1 === 403 && s2 === 200 && s3 === 403 && s4 === 400 && s5 === 400 && s6 === 400 && s7 === 404 && aud('brd_post') === 1, '작성 권한: 공지는 관리자만 · 조회 전용 불가 · 필독은 담당자만 · 제목 필수 · 기한 형식', [s1, s2, s3, s4, s5, s6, s7]); }
/* 게시판 담당자 지정 → 공지 작성 가능 */
{ const [s1] = await call(A, 'POST', 'brd/boards', { id: 'b_notice', nm: '전사 공지', wr: 'adm', mgr: [A.id] }), [s2] = await call(AD, 'POST', 'brd/boards', { id: 'b_notice', nm: '전사 공지', wr: 'adm', mgr: [V.id] }), [s3] = await call(AD, 'POST', 'brd/boards', { id: 'b_notice', nm: '전사 공지', wr: 'adm', mgr: [A.id] });
  const [s4] = await post(A, 'b_notice', '담당자 공지'), [s5, r5] = await call(AD, 'POST', 'brd/boards', { nm: '동호회', kind: 'free', wr: 'all' }), [s6] = await call(AD, 'POST', 'brd/boards', { nm: '동호회' });
  globalThis.CLUB = r5.id; ck(s1 === 404 && s2 === 400 && s3 === 200 && s4 === 200 && s5 === 200 && s6 === 400, '게시판 관리: 관리자만 · 조회 전용은 담당자 불가 · 담당자는 공지 작성 · 새 게시판 · 같은 이름 거절', [s1, s2, s3, s4, s5, s6]); }
/* 부서 게시판: 같은 부서만 */
{ const [, r] = await post(A, 'b_dept', '영업기획 회의록'); await post(B, 'b_dept', '재무 마감 일정'); const D1 = r.id;
  const [, la] = await call(A2, 'GET', 'brd/posts?board=b_dept'), [, lb] = await call(B, 'GET', 'brd/posts?board=b_dept'), [, lm] = await call(AD, 'GET', 'brd/posts?board=b_dept'), [sb] = await call(B, 'GET', 'brd/posts/' + D1), [sa] = await call(A2, 'GET', 'brd/posts/' + D1);
  ck(la.rows.length === 1 && la.rows[0].ttl === '영업기획 회의록' && lb.rows.length === 1 && lb.rows[0].ttl === '재무 마감 일정' && lm.rows.length === 2 && sb === 404 && sa === 200, '부서 게시판: 같은 부서 글만 보임(관리자는 전부)', [la.rows, lb.rows, sb, sa]); }
/* 필독 · 홈 · 읽음 */
{ const [, h0] = await call(B, 'GET', 'brd/home'), [, l0] = await call(B, 'GET', 'brd/posts?board=b_notice'), [, g] = await call(B, 'GET', 'brd/posts/' + N1), [, h1] = await call(B, 'GET', 'brd/home'), [, g2] = await call(B, 'GET', 'brd/posts/' + N1), [, bd] = await call(B, 'GET', 'brd/boards');
  ck(h0.must.some(x => x.id === N1) && h0.notice.length === 2 && l0.pins.length === 1 && l0.pins[0].pin === 1 && l0.pins[0].read === 0 && g.post.body.b[0].x[0] === '전사 공지 1 본문' && g.post.views === 1 && !h1.must.some(x => x.id === N1) && g2.post.views === 1 && g.can.reads === 0 && bd.rows.find(r => r.id === 'b_notice').unread === 1,
    '필독: 홈에 안 읽은 필독 · 목록 상단 고정 · 열면 읽음 처리 · 조회수는 사람당 1번', [h0, l0.pins, g.post, h1.must]); }
/* 열람 현황: 작성자 · 담당자 */
{ const [sb] = await call(B, 'GET', `brd/posts/${N1}/reads`), [sa, ra] = await call(A, 'GET', `brd/posts/${N1}/reads`), [sd, rd] = await call(AD, 'GET', `brd/posts/${N1}/reads`);
  ck(sb === 403 && sa === 200 && rd.read.some(x => x.uid === B.id) && rd.read.some(x => x.uid === AD.id) && rd.unread.includes(A2.id) && !rd.unread.includes(B.id), '열람 현황: 작성자 · 담당자만 · 읽은 사람/안 읽은 사람', [sb, sa, rd]); }
/* 필독 기한 지남 → 고정 해제 */
{ sq.prepare(`UPDATE brd_posts SET pin_until=? WHERE id=?`).run(ymd(-1), N1); const [, l] = await call(A2, 'GET', 'brd/posts?board=b_notice'), [, h] = await call(A2, 'GET', 'brd/home');
  ck(l.pins.length === 0 && !h.must.some(x => x.id === N1), '필독 기한이 지나면 고정 · 홈 알림에서 빠짐', [l.pins, h.must]); }
/* 댓글 */
{ const [, f] = await post(A, 'b_free', '점심 메뉴 추천'), F = f.id; const [c1, r1] = await call(B, 'POST', `brd/posts/${F}/cmt`, { x: '김치찌개' }), [c2] = await call(V, 'POST', `brd/posts/${F}/cmt`, { x: '조회' }), [c3] = await call(B, 'POST', `brd/posts/${F}/cmt`, { x: '' });
  const [c4] = await call(A2, 'POST', `brd/posts/${F}/cmt/${r1.id}/del`), [, g] = await call(A2, 'GET', 'brd/posts/' + F), [c5] = await call(B, 'POST', `brd/posts/${F}/cmt/${r1.id}/del`), [, g2] = await call(A, 'GET', 'brd/posts/' + F);
  globalThis.F = F; ck(c1 === 200 && c2 === 403 && c3 === 400 && c4 === 403 && g.cmts.length === 1 && g.cmts[0].x === '김치찌개' && g.post.cmts === 1 && c5 === 200 && g2.cmts.length === 0 && g2.post.cmts === 0, '댓글: 등록 · 조회 전용 불가 · 본인만 삭제 · 댓글 수', [c1, c2, c3, c4, c5]); }
/* 첨부: 글을 읽을 수 있는 사람만 */
{ const f1 = await up(A, 'agenda.txt', '회의 안건'), [s1, r1] = await post(A, 'b_dept', '첨부 회의록', { files: [f1] }), D2 = r1.id;
  const [a2] = await raw(A2, 'GET', `gw/files/${f1}`).then(r => [r.status]), [b2] = await raw(B, 'GET', `gw/files/${f1}`).then(r => [r.status]), [, g] = await call(A2, 'GET', 'brd/posts/' + D2);
  const f2 = await up(B, 'x.txt', 'x'), [s3] = await call(A, 'POST', `brd/posts/${D2}/files`, { files: [f2] }), f3 = await up(A, 'y.txt', 'y'), [s4, r4] = await call(A, 'POST', `brd/posts/${D2}/files`, { files: [f3] }), [s5, r5] = await call(A, 'POST', `brd/posts/${D2}/files/${f1}/del`);
  ck(s1 === 200 && a2 === 200 && b2 === 404 && g.files.length === 1 && g.post.nf === 1 && s3 === 400 && s4 === 200 && r4.files.length === 2 && s5 === 200 && r5.files.length === 1, '첨부: 같은 부서만 내려받음 · 남의 파일은 못 붙임 · 추가 · 삭제', [s1, a2, b2, s3, s4, s5]); }
/* 수정 충돌 · 권한 · 삭제 */
{ const [, g] = await call(A, 'GET', 'brd/posts/' + F), u0 = g.post.u; const [e1] = await call(B, 'POST', 'brd/posts/' + F, { ttl: '남의 글', body: doc('x'), u: u0 }), [e2] = await call(A, 'POST', 'brd/posts/' + F, { ttl: '점심 메뉴 추천(수정)', body: doc('y'), u: u0 }), [e3] = await call(A, 'POST', 'brd/posts/' + F, { ttl: '늦은 수정', body: doc('z'), u: u0 }), [e4] = await call(A, 'POST', 'brd/posts/' + F, { ttl: '필독으로', body: doc('z'), pin: 1, u: (await call(A, 'GET', 'brd/posts/' + F))[1].post.u });
  const [e5] = await call(AD, 'POST', 'brd/posts/' + F + '/del'), [e6] = await call(A, 'GET', 'brd/posts/' + F), [e7] = await call(AD, 'POST', `brd/boards/${CLUB}/del`), [e8] = await call(AD, 'POST', 'brd/boards/b_dept/del');
  ck(e1 === 403 && e2 === 200 && e3 === 409 && e4 === 400 && e5 === 200 && e6 === 404 && e7 === 200 && e8 === 409 && aud('brd_post_edit') === 1 && aud('brd_post_del') === 1, '수정: 작성자 · 담당자만 · 먼저 수정한 사람이 있으면 거절 · 필독은 담당자만 · 관리자 삭제 · 글 있는 게시판은 삭제 불가', [e1, e2, e3, e4, e5, e6, e7, e8]); }
/* 검색 · 쪽 */
{ for (let i = 0; i < 22; i++) await call(AD, 'POST', 'brd/posts', { board: 'b_free', ttl: '공지 테스트 ' + i, body: doc('') }); const [, p0] = await call(A, 'GET', 'brd/posts?board=b_free'), [, p1] = await call(A, 'GET', 'brd/posts?board=b_free&p=1'), [, q] = await call(A, 'GET', 'brd/posts?board=b_free&q=' + encodeURIComponent('테스트 1')), [, q2] = await call(A, 'GET', 'brd/posts?board=b_free&q=' + encodeURIComponent('관리자')), [, q3] = await call(A, 'GET', 'brd/posts?board=b_free&q=%25');
  ck(p0.rows.length === 20 && p1.rows.length === 2 && p0.total === 22 && q.rows.length === 11 && q2.total === 22 && q3.rows.length === 0, '목록 20건씩 · 제목 · 작성자 검색 · % 문자 그대로', [p0.total, p1.rows.length, q.rows.length, q2.rows.length, q3.rows.length]); }
/* 좋아요 · 예약 게시 · 게시 기간 · 팝업 공지 */
{ const [, f] = await post(A, 'b_event', '결혼합니다'), E1 = f.id; const [l1, r1] = await call(B, 'POST', `brd/posts/${E1}/like`), [l2, r2] = await call(A2, 'POST', `brd/posts/${E1}/like`), [l3, r3] = await call(B, 'POST', `brd/posts/${E1}/like`), [l4] = await call(V, 'POST', `brd/posts/${E1}/like`), [, g] = await call(A2, 'GET', 'brd/posts/' + E1);
  ck(r1.liked === 1 && r2.likes === 2 && r3.liked === 0 && r3.likes === 1 && l4 === 403 && g.post.liked === 1 && g.post.likes === 1, '좋아요: 켜기 · 끄기 · 수 · 조회 전용 불가', [r1, r2, r3, l4, g.post.likes]); }
{ const T = Date.now() + 3 * 864e5, [s1, r1] = await post(AD, 'b_notice', '예약 공지', { pub: T }), S1 = r1.id, [s2] = await post(AD, 'b_notice', '너무 먼 예약', { pub: Date.now() + 100 * 864e5 }), [s3] = await post(AD, 'b_notice', '종료일 틀림', { endD: ymd(-2) }), [s4] = await post(A, 'b_free', '팝업 시도', { pop: 1 });
  const [, la] = await call(A2, 'GET', 'brd/posts?board=b_notice'), [ga] = await call(A2, 'GET', 'brd/posts/' + S1), [, lm] = await call(AD, 'GET', 'brd/posts?board=b_notice'), [, ha] = await call(A2, 'GET', 'brd/home');
  ck(s1 === 200 && s2 === 400 && s3 === 400 && s4 === 400 && !la.rows.some(x => x.id === S1) && ga === 404 && lm.rows.find(x => x.id === S1).sched === 1 && !ha.notice.some(x => x.id === S1), '예약 게시: 직원에게는 게시 시각 전까지 안 보임 · 관리자는 「예약」으로 봄 · 90일 제한 · 팝업은 담당자만', [s1, s2, s3, s4, ga]);
  sq.prepare(`UPDATE brd_posts SET pub=? WHERE id=?`).run(Date.now() - 1000, S1); const [, lb] = await call(A2, 'GET', 'brd/posts?board=b_notice'); ck(lb.rows.some(x => x.id === S1 && x.sched === 0), '예약 시각이 지나면 모두에게 보임', lb.rows.map(x => x.ttl));
  const [, e] = await post(AD, 'b_notice', '기간 공지', { endD: ymd(1), pop: 1 }), [, h1] = await call(A2, 'GET', 'brd/home'); sq.prepare(`UPDATE brd_posts SET end_d=? WHERE id=?`).run(ymd(-1), e.id);
  const [, lc] = await call(A2, 'GET', 'brd/posts?board=b_notice'), [gc] = await call(A2, 'GET', 'brd/posts/' + e.id), [gd, rd] = await call(AD, 'GET', 'brd/posts/' + e.id), [, h2] = await call(A2, 'GET', 'brd/home');
  ck(h1.must[0].id === e.id && h1.must[0].pop === 1 && !lc.rows.some(x => x.id === e.id) && gc === 404 && gd === 200 && rd.post.ended === 1 && !h2.must.some(x => x.id === e.id), '게시 기간 · 팝업: 팝업 공지는 홈 필독 맨 앞 · 종료일이 지나면 직원에게 안 보임(작성자는 「게시 종료」로 봄)', [h1.must, gc, gd]); }
/* 판 18: 양식 관리 — 숨김 · 순서 · 사용 건수 · 새 양식(편집기 · 표 · 전결 단계표) 수정 */
{ const [, f0] = await call(AD, 'GET', 'admin/forms'), F = f0.forms, gian = F.find(f => f.id === 'f_gian'), pum = F.find(f => f.id === 'f_pum');
  const [h1] = await call(AD, 'POST', 'admin/forms/f_gian/hide', { on: 1 }), [h2] = await call(A, 'POST', 'admin/forms/f_gian/hide', { on: 1 }), [, l1] = await call(A, 'GET', 'gw/forms'), [, l2] = await call(AD, 'GET', 'admin/forms');
  ck(F.length >= 45 && h1 === 200 && h2 === 404 && !l1.forms.some(f => f.id === 'f_gian') && l2.forms.find(f => f.id === 'f_gian').hid === 1 && aud('apv_form_hide') === 1, '양식 숨김: 관리자만 · 기안 목록에서 빠짐 · 관리 목록에는 「숨김」', [h1, h2]);
  await call(AD, 'POST', 'admin/forms/f_gian/hide', { on: 0 }); const ids = F.map(f => f.id), rv = [ids[1], ids[0], ...ids.slice(2)], [o1] = await call(AD, 'POST', 'admin/forms/order', { ids: rv }), [, l3] = await call(A, 'GET', 'gw/forms');
  ck(o1 === 200 && l3.forms[0].id === ids[1] && l3.forms[1].id === ids[0] && l3.forms.some(f => f.id === 'f_gian'), '양식 순서 바꾸기 · 숨김 해제', l3.forms.slice(0, 2).map(f => f.id));
  const sp = JSON.parse(JSON.stringify(pum.spec)); sp.fields.push({ k: 'memo2', label: '비고', type: 'area' }); sp.jeon.tiers[0].max = '2000000'; const [e1, r1] = await call(AD, 'POST', 'admin/forms', { id: 'f_pum', nm: '품의서', spec: sp, ord: pum.ord }), [, l4] = await call(AD, 'GET', 'admin/forms'), p2 = l4.forms.find(f => f.id === 'f_pum');
  ck(e1 === 200 && p2.spec.fields.some(f => f.k === 'memo2') && p2.spec.jeon.tiers[0].max === '2000000' && p2.spec.tpl === 'pum' && p2.spec.recv === 1 && p2.spec.fields.find(f => f.k === 'items').cols.length === 4, '새 양식 수정: 편집기 · 표 · 전결 단계표 · 문서 틀 유지', [e1, r1.err]); }
/* W526-05: 회사 첨부 개수 한도(1개)를 게시판에도 적용 · gw/fcfg로 화면에 알림 */
{ sq.prepare(`INSERT INTO settings(k, v, u) VALUES('gw_file', '{"max":2000000,"n":1}', 0) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).run(); const g1 = await up(A, 'a.txt', 'aaa'), g2 = await up(A, 'b.txt', 'bbb');
  const [c1] = await call(A, 'POST', 'brd/posts', { board: 'b_free', ttl: '첨부 둘', body: doc(''), files: [g1, g2] }), [c2, j2] = await call(A, 'POST', 'brd/posts', { board: 'b_free', ttl: '첨부 하나', body: doc(''), files: [g1] }), [c3, fc] = await call(A, 'GET', 'gw/fcfg');
  sq.prepare(`DELETE FROM settings WHERE k='gw_file'`).run(); ck(c1 === 400 && c2 === 200 && c3 === 200 && fc.file.n === 1 && fc.file.max === 2000000, 'W526-05 게시판도 회사 첨부 개수 한도(1개) — 2개 400 · 1개 200 · 한도 안내(gw/fcfg)', [c1, c2, c3, fc.file]); }
console.log(`\n${OKN}건 통과, ${BAD.length}건 실패`); fs.unlinkSync(tmp); if (BAD.length) { console.log(BAD.join('\n')); process.exit(1); }
