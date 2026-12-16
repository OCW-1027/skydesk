// Garrula 3차 결재 — 서버 API 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_apv.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_apv_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp);
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;   // 시험 시계: SKEW를 올려 서버가 보는 시각을 앞으로(예정 위임 시작 · 끝)
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
/* 시험용 끼어들기: HOOK = { re, fn } — 서버가 re에 맞는 문장을 실행하기 직전에 fn을 기다림(두 요청이 겹치는 순서를 만들 때). 묶음(batch) 안은 한 번에 실행되므로 끼어들지 않음 */
let HOOK = null, HOOKB = null, HOOKA = null, FAILQ = null, FAILB = null, HOOKBT = null, INB = 0;   // FAILB = { re, n }: 묶음 안의 쓰기를 실패시킴(묶음 전체가 되돌려짐) — 3.45.8   // FAILQ = { re, n }: re에 맞는 쓰기(묶음 밖)를 n번 실패시킴(카드 갱신이 실패하는 경우)
 const hookA = async sql => { if (HOOKA && !INB && HOOKA.re.test(sql)) await HOOKA.fn(sql); };   // HOOKA: 읽기(first · all)가 끝난 직후에 불림(읽은 뒤 · 쓰기 전)
 const hook = async sql => { if (HOOK && !INB && HOOK.re.test(sql)) await HOOK.fn(sql); if (HOOKB && HOOKB.re.test(sql)) await HOOKB.fn(sql); };   // HOOKB: 묶음 안의 문장 직전에도 불림(조건을 묶은 뒤 · 실제로 쓰이기 직전) — fn은 DB를 쓰지 않고 시험 시계만 옮김
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { await hook(this.sql); const r = sq.prepare(this.sql).get(...this.args); await hookA(this.sql); return r === undefined ? null : { ...r }; }
  async all() { await hook(this.sql); const rs = sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })); await hookA(this.sql); return { results: rs }; }
  async run() { await hook(this.sql); if (FAILQ && !INB && FAILQ.n > 0 && FAILQ.re.test(this.sql)) { FAILQ.n--; FAILQ.hit = (FAILQ.hit || 0) + 1; throw new Error('시험용 실패'); } if (FAILB && INB && FAILB.n > 0 && FAILB.re.test(this.sql)) { FAILB.n--; FAILB.hit = (FAILB.hit || 0) + 1; throw new Error('시험용 실패(묶음)'); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();   // 묶음은 한 번에 하나씩(D1의 batch처럼 서로 끼어들지 않음)
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { INB++; sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } finally { INB--; } }; const go = () => { const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; };   // HOOKBT = { re, fn }: 첫 문장이 re에 맞는 묶음을 실행하기 직전에 멈춤(3.45.8)
  if (HOOKBT && !INB && list.length && HOOKBT.re.test(list[0].sql)) { const h = HOOKBT; HOOKBT = null; return Promise.resolve(h.fn()).then(go); } return go(); } };
const env = { GDB }, O = 'http://g.test', pend = [];
async function call(S, m, p, body, hdr) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  for (const k in h) if (h[k] === null) delete h[k];
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: x => pend.push(x) });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const AD = S(); let [st, j] = await call(AD, 'POST', 'setup', { lid: 'admin', nm: '관리자', pw: 'Admin-pass-01', dept: '경영지원팀' }); ck(st === 200, '첫 관리자', [st, j]);
async function mkUser(lid, nm, dept, role) { if (dept) try { sq.prepare(`INSERT OR IGNORE INTO depts(nm, hq, ord, u) VALUES(?, '', 99, 1)`).run(dept); } catch (e) { } const [s1, r] = await call(AD, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = r.id; U.nm = nm; return U; }
const A1 = await mkUser('a1', '기안자', '영업기획팀'), T1 = await mkUser('t1', '팀장', '영업기획팀'), H1 = await mkUser('h1', '본부장', '영업본부'), O1 = await mkUser('o1', '통제실장', '운항통제실'), X1 = await mkUser('x1', '타부서원', '인사팀'), V1 = await mkUser('v1', '조회자', '인사팀', 'V');
[st, j] = await call(AD, 'POST', 'admin/org', { rows: [
  { lid: 'admin', nm: '관리자', hq: '경영지원본부', dept: '경영지원팀' }, { lid: 'a1', nm: '기안자', hq: '영업본부', dept: '영업기획팀' }, { lid: 't1', nm: '팀장', hq: '영업본부', dept: '영업기획팀', head: 'Y' },
  { lid: 'h1', nm: '본부장', hq: '영업본부', dept: '영업본부', head: 'Y' }, { lid: 'o1', nm: '통제실장', hq: '운항본부', dept: '운항통제실', head: 'Y' }, { lid: 'x1', nm: '타부서원', hq: '경영지원본부', dept: '인사팀' }, { lid: 'v1', nm: '조회자', hq: '경영지원본부', dept: '인사팀' }] });
ck(st === 200 && j.ok, '조직도(부서장 · 본부장) 올리기', [st, j.err]);
const todoN = async U => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.length;
const lastCard = async (U, n) => { const r = (await call(U, 'GET', 'chans/' + encodeURIComponent('a:' + U.id) + '/msgs'))[1].msgs || []; return n ? r.slice(-n).map(x => x.cd) : (r[r.length - 1] || {}).cd; };
const draft = (U, form, ttl, body, line, extra) => call(U, 'POST', 'apv/docs', Object.assign({ form, ttl, body, line }, extra || {}));
const act = (U, id, a, memo, as) => call(U, 'POST', `apv/docs/${id}/act`, { act: a, memo, as });
const LV = { kind: '연차', from: '2026-12-29', to: '2026-12-30' };

/* 1. 양식 · 로그인 */
[st, j] = await call(A1, 'GET', 'apv/forms'); ck(st === 200 && j.forms.length === 4 && j.forms.some(f => f.id === 'f_leave'), '기본 양식 4종', j.forms && j.forms.map(f => f.nm));
[st] = await call(null, 'GET', 'apv/docs?box=todo'); ck(st === 401, '로그인 없이 결재함 → 401', st);
[st] = await call(A1, 'POST', 'apv/docs', { form: 'f_leave', ttl: 'x', body: LV }, { 'X-G': null }); ck(st === 403, '표시 머리글 없는 기안 요청 → 403', st);
[st] = await call(A1, 'POST', 'apv/docs', { form: 'f_leave', ttl: 'x', body: LV }, { Origin: 'http://evil.test' }); ck(st === 403, '다른 주소(Origin)에서 온 기안 요청 → 403', st);

/* 2. 한 단계 결재: 자동 결재선 = 부서장 */
[st, j] = await draft(A1, 'f_leave', '연차 휴가', LV); const D1 = j.id;
ck(st === 200 && j.doc.steps.length === 1 && j.doc.steps[0].acts[0].uid === T1.id && j.doc.st === 'run' && /^\d{4}-0001$/.test(j.no), '휴가 기안 → 결재선 자동(부서장 1단계) · 문서 번호', [st, j.err, j.doc && j.doc.steps]);
ck(await todoN(T1) === 1 && await todoN(H1) === 0 && await todoN(A1) === 0, '부서장만 「결재할 문서」 1건');
let c = await lastCard(T1); ck(c && c.k === 'apv' && c.st === 'todo' && c.doc === D1, '부서장의 결재 알림 채널에 요청 카드', c);
[st] = await call(X1, 'GET', 'apv/docs/' + D1); const [stA] = await call(AD, 'GET', 'apv/docs/' + D1), [stH] = await call(H1, 'GET', 'apv/docs/' + D1);
ck(st === 404 && stA === 404 && stH === 404, '결재선에 없는 사람 · 관리자 · 본부장은 문서를 볼 수 없음(404)', [st, stA, stH]);
[st] = await act(X1, D1, 'ok'); const [stA2] = await act(AD, D1, 'ok'); ck(st === 404 && stA2 === 404, '결재선에 없는 사람 · 관리자의 처리 → 404', [st, stA2]);
[st, j] = await act(A1, D1, 'ok'); ck(st === 403, '기안자가 자기 문서 승인 → 403', st);
[st] = await call(X1, 'GET', 'chans/' + encodeURIComponent('a:' + T1.id) + '/msgs'); ck(st === 404, '남의 결재 알림 채널 읽기 → 404', st);
[st] = await call(T1, 'POST', 'msgs', { ch: 'a:' + T1.id, x: '직접 쓰기' }); ck(st === 403, '내 결재 알림 채널에 글쓰기 → 403', st);
[st] = await call(T1, 'POST', 'card', { card: { k: 'apv', ttl: '가짜 결재 카드', doc: D1 } }); ck(st === 400, '결재 카드를 직접 올리기 → 400', st);
[st, j] = await act(T1, D1, 'rej', ''); ck(st === 400, '사유 없는 반려 → 400', st);
const two = await Promise.all([act(T1, D1, 'ok', '승인'), act(T1, D1, 'ok', '승인')]);
ck(two.map(x => x[0]).sort().join() === '200,409', '같은 승인을 동시에 두 번 → 한 번만 반영(200 · 409)', two.map(x => x[0]));
[st, j] = await call(A1, 'GET', 'apv/docs/' + D1); ck(j.doc.st === 'done' && j.doc.steps[0].acts[0].st === 'ok' && j.doc.steps[0].acts[0].memo === '승인', '문서 승인 완료 · 의견 기록', j.doc && j.doc.st);
c = await lastCard(A1); ck(c && c.st === 'done' && c.doc === D1, '기안자에게 완료 카드', c);
c = await lastCard(T1); ck(c && c.st === 'ok', '처리한 요청 카드는 처리됨으로(단추 없음)', c);
[st] = await act(T1, D1, 'rej', '뒤늦은 반려'); ck(st === 409, '끝난 문서 처리 → 409', st);
[st] = await call(A1, 'POST', `apv/docs/${D1}/withdraw`); ck(st === 409, '끝난 문서 회수 → 409', st);
ck(await todoN(T1) === 0, '처리 뒤 「결재할 문서」 0건');

/* 3. 두 단계 · 전결 */
[st, j] = await draft(A1, 'f_exp', '장비 구입', { amt: 1000000, use: '노트북' }); const D2 = j.id;
ck(st === 200 && j.doc.steps.map(s => s.acts[0].uid).join() === [T1.id, H1.id].join(), '지출 품의 100만 원 → 부서장 → 본부장', j.doc && j.doc.steps);
[st] = await act(H1, D2, 'ok'); ck(st === 403, '아직 차례가 아닌 본부장의 처리 → 403', st);
[st, j] = await call(H1, 'GET', 'apv/docs/' + D2); ck(st === 200 && j.doc.can.act === '', '뒤 단계 결재자는 미리 읽을 수 있지만 처리 단추는 없음', [st, j.doc && j.doc.can]);
await act(T1, D2, 'ok'); ck(await todoN(H1) === 1, '부서장 승인 뒤 본부장 차례');
[st, j] = await act(H1, D2, 'ok', '집행하세요'); ck(j.doc.st === 'done', '본부장 승인 → 완료', j.doc && j.doc.st);
[st, j] = await draft(A1, 'f_exp', '소모품', { amt: 300000, use: '토너' }); ck(st === 200 && j.doc.steps.length === 1 && j.doc.steps[0].acts[0].uid === T1.id, '30만 원(전결 기준 50만 원 이하) → 마지막 단계 생략', j.doc && j.doc.steps); const D3 = j.id;
[st, j] = await call(A1, 'POST', 'apv/line', { form: 'f_exp', body: { amt: 300000 } }); ck(st === 200 && j.jeon === 1 && j.steps.length === 1 && j.edit === 1, '결재선 미리 보기: 전결 표시', j);
[st] = await call(A1, 'POST', `apv/docs/${D3}/withdraw`); ck(st === 200, '처리 전 회수', st);
[st] = await act(T1, D3, 'ok'); ck(st === 409, '회수된 문서 처리 → 409', st); c = await lastCard(T1); ck(c && c.st === 'wd', '회수된 문서의 요청 카드는 회수로', c);
[st] = await call(T1, 'POST', `apv/docs/${D2}/withdraw`); ck(st === 403, '기안자가 아닌 사람의 회수 → 403', st);

/* 4. 합의(반대하면 멈춤) · 다시 올리기 */
[st, j] = await draft(A1, 'f_grp', '오사카 단체', { route: 'ICN-KIX', date: '2027-01-15', pax: 45, fare: 168000 }); const D4 = j.id;
ck(st === 200 && j.doc.steps.map(s => s.kind).join() === 'apv,agr,apv' && j.doc.steps[1].acts[0].uid === O1.id, '단체 특가: 결재 → 합의(운항통제실장) → 결재', j.doc && j.doc.steps.map(s => s.kind));
await act(T1, D4, 'ok'); [st, j] = await act(O1, D4, 'rej', '좌석 여유 없음');
ck(st === 200 && j.doc.st === 'rej', '합의 반대 → 문서 반려', j.doc && j.doc.st); c = await lastCard(A1); ck(c && c.st === 'rej' && c.ln.some(x => x.includes('좌석 여유 없음')), '기안자에게 반려 카드 · 사유', c);
ck(await todoN(H1) === 0, '반려 뒤 다음 단계로 가지 않음');
[st, j] = await draft(A1, 'f_grp', '오사카 단체(수정)', { route: 'ICN-KIX', date: '2027-01-16', pax: 40, fare: 175000 }, null, { prev: D4 }); ck(st === 200 && j.doc.prev === D4, '반려 문서를 고쳐 다시 올림(앞 문서 연결)', j.doc && j.doc.prev); const D5 = j.id;
[st, j] = await draft(T1, 'f_leave', '남의 문서 연결', LV, null, { prev: D4 }); ck(st === 200 && j.doc.prev === '' && j.doc.steps[0].acts[0].uid === H1.id, '남의 문서는 앞 문서로 연결되지 않음 · 부서장이 기안하면 결재선은 본부장부터', [st, j.err, j.doc && j.doc.prev]); await call(T1, 'POST', `apv/docs/${j.id}/withdraw`);
[st, j] = await draft(X1, 'f_leave', '부서장 없는 부서', LV); ck(st === 400 && /부서장/.test(j.err || ''), '부서장이 없는 부서의 기안(결재선을 고칠 수 없는 양식) → 400 · 이유 안내', [st, j.err]);

/* 5. 직접 정한 결재선: 병렬 합의(전원) · 참조 · 한 명 처리 */
const line = [{ kind: 'apv', uids: [T1.id] }, { kind: 'agr', rule: 'all', uids: [O1.id, X1.id] }, { kind: 'apv', uids: [H1.id] }, { kind: 'ref', uids: [V1.id] }];
[st, j] = await draft(A1, 'f_exp', '병렬 합의 시험', { amt: 2000000, use: '행사' }, line); const D6 = j.id; ck(st === 200 && j.doc.steps.length === 4, '직접 정한 결재선(4단계)', [st, j.err]);
await act(T1, D6, 'ok'); ck(await todoN(O1) === 1 && await todoN(X1) === 1, '병렬 합의: 두 사람 모두에게 요청');
await act(O1, D6, 'ok'); [st, j] = await call(A1, 'GET', 'apv/docs/' + D6); ck(j.doc.cur === 2, '한 명만 합의 → 아직 그 단계', j.doc.cur);
[st] = await act(H1, D6, 'ok'); ck(st === 403, '합의가 끝나기 전 다음 단계 결재자의 처리 → 403', st); [st] = await act(X1, D6, 'ok'); ck(st === 200, '남은 한 명 합의', st);
[st, j] = await act(H1, D6, 'ok'); ck(j.doc.st === 'done' && j.doc.steps[3].acts[0].st === 'ok', '최종 승인 → 참조 단계 자동 통과 · 완료', j.doc && [j.doc.st, j.doc.steps[3].acts[0]]);
[st, j] = await call(V1, 'GET', 'apv/docs?box=ref'); ck(j.docs.some(d => d.id === D6), '참조자의 참조함에 문서'); [st] = await call(V1, 'GET', 'apv/docs/' + D6); ck(st === 200, '참조자는 문서를 읽을 수 있음', st);
c = await lastCard(V1); ck(c && c.st === 'info', '참조자에게 참조 카드', c);
[st, j] = await draft(A1, 'f_exp', '한 명 처리', { amt: 2000000, use: '회의' }, [{ kind: 'apv', rule: 'any', uids: [T1.id, H1.id] }]); const D7 = j.id;
[st, j] = await act(T1, D7, 'ok'); ck(j.doc.st === 'done' && j.doc.steps[0].acts.find(a => a.uid === H1.id).st === 'skip', '한 명 처리(any): 한 명 승인으로 완료 · 나머지는 건너뜀', j.doc && j.doc.steps[0].acts);
[st] = await act(H1, D7, 'ok'); ck(st === 409, '건너뛴 사람의 뒤늦은 처리 → 409', st);
[st, j] = await draft(A1, 'f_exp', '한 명 처리 — 동시에', { amt: 2000000, use: '회의' }, [{ kind: 'apv', rule: 'any', uids: [T1.id, H1.id] }, { kind: 'apv', uids: [O1.id] }]); const D7b = j.id;
{ const two2 = await Promise.all([act(T1, D7b, 'ok', '승인'), act(H1, D7b, 'rej', '반려 사유')]); [st, j] = await call(A1, 'GET', 'apv/docs/' + D7b); const a0 = j.doc.steps[0].acts, done = a0.filter(a => a.st === 'ok' || a.st === 'rej');
  ck(two2.filter(x => x[0] === 200).length === 1 && two2.some(x => x[0] === 409 || x[0] === 403) && done.length === 1 && (done[0].st === 'ok' ? j.doc.st === 'run' && j.doc.cur === 2 : j.doc.st === 'rej'), '한 명 처리 단계에 승인 · 반려가 동시에 → 먼저 온 하나만 반영 · 문서 상태와 기록이 일치', [two2.map(x => x[0]), j.doc.st, a0.map(a => a.st)]); if (j.doc.st === 'run') await act(O1, D7b, 'ok'); }
/* 한 명 처리 단계에서 한 명의 처리가 기록된 직후(다음 단계로 넘어가기 전)의 틈 — DB를 직접 그 상태로 만들어 확인 */
[st, j] = await draft(A1, 'f_exp', '한 명 처리 — 틈', { amt: 2000000, use: '회의' }, [{ kind: 'apv', rule: 'any', uids: [T1.id, H1.id] }]); const D7c = j.id;
sq.prepare(`UPDATE apv_acts SET st='ok', act_uid=uid, t=1 WHERE doc=? AND uid=?`).run(D7c, T1.id);
[st, j] = await act(H1, D7c, 'rej', '뒤늦은 반려'); { const [, jj] = await call(A1, 'GET', 'apv/docs/' + D7c); ck(st === 409 && jj.doc.steps[0].acts.find(a => a.uid === H1.id).st !== 'rej', '한 명 처리 단계: 이미 한 명이 처리했으면 두 번째 처리는 반영되지 않음(409)', [st, jj.doc.steps[0].acts.map(a => a.st)]); }
{ const [, jj] = await call(A1, 'GET', 'apv/docs/' + D7c); ck(jj.doc.st === 'done' && jj.doc.steps[0].acts.find(a => a.uid === H1.id).st === 'skip', '끊겼던 문서는 다음에 열거나 처리하려 할 때 이어서 마무리됨(승인 완료)', [jj.doc.st, jj.doc.steps[0].acts.map(a => a.st)]); }

/* 6. 결재선 확인 */
const bad = async (ln, msg) => { const [s2, r] = await draft(A1, 'f_exp', '결재선 시험', { amt: 2000000, use: 'x' }, ln); ck(s2 === 400, msg, [s2, r.err]); };
await bad([{ kind: 'apv', uids: [A1.id] }], '기안자 본인을 결재선에 → 400');
await bad([{ kind: 'apv', uids: [T1.id] }, { kind: 'agr', uids: [T1.id] }], '같은 사람 두 번 → 400');
await bad([{ kind: 'apv', uids: [V1.id] }], '조회 전용을 결재자로 → 400');
await bad([{ kind: 'agr', uids: [T1.id] }, { kind: 'ref', uids: [H1.id] }], '결재 단계 없는 결재선 → 400');
await bad([{ kind: 'apv', uids: ['u_nobody'] }], '없는 사람 → 400');
await bad(Array.from({ length: 11 }, () => ({ kind: 'apv', uids: [T1.id] })), '11단계 → 400');
[st, j] = await draft(A1, 'f_leave', '고칠 수 없는 양식', LV, [{ kind: 'apv', uids: [X1.id] }]); ck(st === 200 && j.doc.steps[0].acts[0].uid === T1.id, '결재선을 고칠 수 없는 양식은 보낸 결재선을 쓰지 않음', j.doc && j.doc.steps); await call(A1, 'POST', `apv/docs/${j.id}/withdraw`);
[st, j] = await draft(A1, 'f_leave', '', LV); const [s3] = await draft(A1, 'f_leave', '칸 빠짐', { kind: '연차' }), [s4] = await draft(A1, 'f_leave', '없는 값', { kind: '무급', from: '2026-12-01', to: '2026-12-02' }), [s5] = await draft(A1, 'f_exp', '음수', { amt: -5, use: 'x' }), [s6] = await draft(A1, 'f_none', 'x', {});
ck(st === 400 && s3 === 400 && s4 === 400 && s5 === 400 && s6 === 400, '제목 없음 · 필수 칸 빠짐 · 고를 수 없는 값 · 음수 · 없는 양식 → 400', [st, s3, s4, s5, s6]);
[st] = await draft(V1, 'f_leave', '조회 전용 기안', LV); ck(st === 403, '조회 전용의 기안 → 403', st);

/* 7. 부재 위임(대결) */
[st, j] = await call(T1, 'POST', 'apv/deleg', { to: X1.id, until: Date.now() + 3 * 864e5 }); ck(st === 200 && j.mine.to === X1.id, '팀장이 타부서원에게 부재 위임', [st, j.err]);
[st, j] = await draft(A1, 'f_leave', '대결 시험', LV); const D8 = j.id;
{ const L = (await call(X1, 'GET', 'apv/docs?box=todo'))[1].docs; ck(L.some(d => d.id === D8) && L.some(d => d.id === D5) && L.length === 2, '위임받은 사람의 「결재할 문서」에 표시(새 문서 · 이미 기다리던 문서)', L.map(d => d.ttl)); } c = await lastCard(X1); ck(c && c.st === 'todo' && c.as === T1.id, '위임받은 사람에게 대신 처리 카드', c);
[st, j] = await call(X1, 'GET', 'apv/docs/' + D8); ck(st === 200 && j.doc.can.act === 'apv' && j.doc.can.as === T1.id, '위임받은 사람: 읽기 · 대신 처리 가능', [st, j.doc && j.doc.can]);
[st, j] = await act(X1, D8, 'ok', '대신 승인', T1.id); ck(st === 200 && j.doc.st === 'done' && j.doc.steps[0].acts[0].by === X1.id && j.doc.steps[0].acts[0].uid === T1.id, '대결 처리 → 누구 대신 누가 했는지 기록', j.doc && j.doc.steps[0].acts);
[st] = await act(T1, D8, 'ok'); ck(st === 409, '대결로 끝난 문서를 본인이 다시 처리 → 409', st);
await call(T1, 'POST', 'apv/deleg', { to: A1.id, until: Date.now() + 864e5 }); [st, j] = await draft(A1, 'f_leave', '내 문서 대결', LV); const D9 = j.id;
[st] = await act(A1, D9, 'ok', '', T1.id); ck(st === 403 && await todoN(A1) === 0, '위임받은 사람이 기안자 본인이면 대신 처리할 수 없음', st);
await call(T1, 'POST', 'apv/deleg', { to: '' }); [st, j] = await call(T1, 'GET', 'apv/deleg'); ck(j.mine === null, '위임 해제');
await call(T1, 'POST', 'apv/deleg', { to: X1.id, until: Date.now() + 864e5 }); [st, j] = await draft(A1, 'f_leave', '위임 해제 카드', LV); const D10b = j.id; c = await lastCard(X1); ck(c && c.st === 'todo' && c.doc === D10b, '위임 중: 대신 처리 카드', c);
await call(T1, 'POST', 'apv/deleg', { to: '' }); c = await lastCard(X1); ck(c && c.doc === D10b && c.st === 'skip', '위임을 풀면 위임받은 사람의 요청 카드가 닫힘(단추 없음)', c); [st] = await call(X1, 'GET', 'apv/docs/' + D10b); ck(st === 404, '위임이 풀린 뒤 그 문서를 읽을 수 없음(404)', st);
[st, j] = await draft(A1, 'f_leave', '위임 끝난 뒤', LV); const D10 = j.id; [st] = await act(X1, D10, 'ok', '', T1.id); ck(st === 404, '위임이 끝난 뒤에는 읽기 · 처리 불가(404)', st);
const [d1] = await call(T1, 'POST', 'apv/deleg', { to: T1.id, until: Date.now() + 864e5 }), [d2] = await call(T1, 'POST', 'apv/deleg', { to: V1.id, until: Date.now() + 864e5 }), [d3] = await call(T1, 'POST', 'apv/deleg', { to: X1.id, until: Date.now() - 1000 }), [d4] = await call(T1, 'POST', 'apv/deleg', { to: X1.id, until: Date.now() + 200 * 864e5 });
ck(d1 === 400 && d2 === 400 && d3 === 400 && d4 === 400, '위임 대상이 본인 · 조회 전용 · 지난 기간 · 90일 초과 → 400', [d1, d2, d3, d4]);

/* 8. 결재자가 없어진 문서: 기안자가 회수 가능 */
[st, j] = await draft(A1, 'f_exp', '막힌 문서', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [T1.id] }, { kind: 'apv', uids: [X1.id] }]); const D11 = j.id; await act(T1, D11, 'ok');
[st] = await call(A1, 'POST', `apv/docs/${D11}/withdraw`); ck(st === 409, '처리가 시작된 문서 회수 → 409', st);
await call(AD, 'POST', `admin/users/${X1.id}/del`); [st, j] = await call(A1, 'GET', 'apv/docs/' + D11); ck(j.doc.blocked === 1 && j.doc.can.wd === 1, '다음 결재자가 삭제됨 → 막힘 표시 · 회수 가능', j.doc && [j.doc.blocked, j.doc.can]);
[st, j] = await call(A1, 'POST', `apv/docs/${D11}/withdraw`); ck(st === 200 && j.doc.st === 'wd', '막힌 문서 회수', st);

/* 9. 목록 · 권한 */
[st, j] = await call(A1, 'GET', 'apv/docs?box=mine'); ck(j.docs.length >= 10 && j.docs.every(d => d.by === A1.id), '내가 올린 문서 목록', j.docs && j.docs.length);
[st, j] = await call(T1, 'GET', 'apv/docs?box=done'); ck(j.docs.some(d => d.id === D1) && j.docs.some(d => d.id === D8), '처리한 문서 목록(대결로 처리된 내 문서 포함)', j.docs && j.docs.length);
[st, j] = await call(T1, 'GET', 'apv/docs?box=mine'); ck(j.docs.every(d => d.by === T1.id) && !j.docs.some(d => d.id === D1), '남의 문서는 내 목록에 없음');
[st] = await call(A1, 'GET', 'apv/docs?box=all'); ck(st === 404, '없는 문서함 → 404', st);
[st, j] = await call(T1, 'GET', 'sync?ev=0&cv='); ck(j.apv && typeof j.apv.todo === 'number' && j.chans.some(x => x.id === 'a:' + T1.id && x.k === 'apv' && x.ro === 1), '동기화: 결재할 문서 수 · 결재 알림 채널', j.apv);
[st, j] = await call(X1, 'GET', 'apv/docs?box=todo'); ck(st === 401, '삭제된 사용자의 세션 → 401', st);
/* 9-2. 기존 고정 채널이 그대로인지(「all」도 a로 시작 — 결재 알림 채널과 섞이면 안 됨) */
[st, j] = await call(AD, 'GET', 'sync?ev=0&cv='); { const all = j.chans.find(x => x.id === 'all'), mine = j.chans.find(x => x.id === 'a:' + j.me.id); ck(all && all.ro === 0 && all.k === 'all' && all.nm === '전사 공지' && mine && mine.ro === 1 && mine.k === 'apv', '관리자: 전사 공지는 쓸 수 있는 채널 그대로 · 결재 알림은 읽기 전용', [all, mine]); }
[st, j] = await call(AD, 'POST', 'msgs', { ch: 'all', x: '전사 공지 시험' }); ck(st === 200 && j.msg && j.msg.ch === 'all', '관리자: 전사 공지에 글쓰기 그대로', [st, j.err]);
[st, j] = await call(A1, 'POST', 'msgs', { ch: 'all', x: '직원 글' }); const [s9] = await call(A1, 'POST', 'msgs', { ch: 'ops', x: '운항 상황 글' }); ck(st === 403 && s9 === 200, '직원: 전사 공지 글쓰기 불가 · 운항 상황 글쓰기 그대로', [st, s9]);
[st, j] = await call(A1, 'GET', 'sync?ev=0&cv='); ck(j.chans.find(x => x.id === 'all').ro === 1 && j.chans.some(x => x.id === 'h:영업본부') && j.chans.some(x => x.id === 'd:영업기획팀'), '직원: 전사 공지 읽기 전용 · 본부 · 부서 채널 그대로', j.chans.map(x => x.id));
[st, j] = await call(H1, 'GET', 'sync?ev=0&cv='); ck(j.chans.some(x => x.id === 'h:영업본부') && !j.chans.some(x => x.id === 'd:영업본부'), '본부 직속(부서 = 본부 이름): 본부 채널 하나만', j.chans.map(x => x.id));

/* 10. 관리자: 양식 */
const SP = { fields: [{ k: 'what', label: '내용', type: 'text', req: 1 }, { k: 'cost', label: '비용', type: 'num' }], depth: 3, agr: ['운항통제실', '없는부서'], agr_block: 0, edit: 0, jeon: { k: 'cost', max: 100000 } };
[st, j] = await call(AD, 'POST', 'admin/forms', { nm: '출장 신청', spec: SP }); const F1 = j.id; ck(st === 200 && j.spec.depth === 3 && j.spec.agr_block === 0, '관리자: 양식 추가', [st, j.err]);
[st] = await call(A1, 'POST', 'admin/forms', { nm: '몰래 양식', spec: SP }); ck(st === 404, '관리자가 아닌 사람의 양식 추가 → 404', st);
const [f1] = await call(AD, 'POST', 'admin/forms', { nm: '출장 신청', spec: SP }), [f2] = await call(AD, 'POST', 'admin/forms', { nm: 'x', spec: { fields: [] } }), [f3] = await call(AD, 'POST', 'admin/forms', { nm: 'y', spec: { fields: [{ k: 'A b', label: 'x', type: 'text' }] } }), [f4] = await call(AD, 'POST', 'admin/forms', { nm: 'z', spec: { fields: [{ k: 'a', label: 'x', type: 'html' }] } }), [f5] = await call(AD, 'POST', 'admin/forms', { nm: 'w', spec: { fields: [{ k: 'a', label: 'x', type: 'text' }], jeon: { k: 'a', max: 5 } } });
ck(f1 === 400 && f2 === 400 && f3 === 400 && f4 === 400 && f5 === 400, '양식: 같은 이름 · 빈 칸 목록 · 잘못된 칸 키 · 없는 종류 · 숫자 아닌 전결 칸 → 400', [f1, f2, f3, f4, f5]);
[st, j] = await draft(A1, F1, '출장', { what: '도쿄 지점', cost: 900000 }); const D12 = j.id;
ck(st === 200 && j.doc.steps.map(s => s.kind + ':' + s.acts.map(a => a.uid).join('+')).join() === `apv:${T1.id},agr:${O1.id},apv:${H1.id}`, '새 양식: 단계 수는 조직도에 있는 만큼(2단계) · 없는 합의 부서는 빼고 진행', j.doc && j.doc.steps);
await act(T1, D12, 'ok'); [st, j] = await act(O1, D12, 'rej', '일정 겹침'); ck(st === 200 && j.doc.st === 'run' && j.doc.cur === 3, '합의 반대여도 멈추지 않는 양식(agr_block 끔) → 다음 단계로', j.doc && [j.doc.st, j.doc.cur]);
[st, j] = await call(AD, 'POST', 'admin/forms', { id: F1, nm: '출장 신청', spec: Object.assign({}, SP, { fields: [{ k: 'what', label: '출장 내용', type: 'area', req: 1 }] , jeon: null }) }); ck(st === 200, '양식 고치기', [st, j.err]);
[st, j] = await call(A1, 'GET', 'apv/docs/' + D12); ck(j.doc.fields.length === 2 && j.doc.fields[0].label === '내용', '이미 올린 문서는 올릴 때의 양식 그대로', j.doc && j.doc.fields);
[st] = await call(AD, 'POST', `admin/forms/${F1}/del`); [st, j] = await call(A1, 'GET', 'apv/forms'); ck(!j.forms.some(f => f.id === F1), '양식 삭제 뒤 목록에서 빠짐');
[st, j] = await act(H1, D12, 'ok'); ck(st === 200 && j.doc.st === 'done', '양식이 지워져도 진행 중 문서는 끝까지 처리', [st, j.doc && j.doc.st]);
[st, j] = await call(AD, 'GET', 'admin/audit'); ck(j.rows.some(r => r.act === 'apv_ok') && j.rows.some(r => r.act === 'apv_new') && j.rows.some(r => r.act === 'apv_wd') && j.rows.some(r => r.act === 'apv_deleg'), '감사 기록: 기안 · 승인 · 회수 · 위임');

/* 10-2. 위임한 사람이 삭제되면 위임도 끝남 */
[st, j] = await draft(A1, 'f_exp', '위임자 삭제', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [O1.id] }]); const D11b = j.id; await call(O1, 'POST', 'apv/deleg', { to: H1.id, until: Date.now() + 864e5 });
[st, j] = await call(H1, 'GET', 'apv/docs/' + D11b); ck(st === 200 && j.doc.can.as === O1.id, '위임 중: 대신 처리 가능', [st, j.doc && j.doc.can]);
await call(AD, 'POST', `admin/users/${O1.id}/del`); [st] = await act(H1, D11b, 'ok', '', O1.id); const nH = await todoN(H1); ck(st === 404 && nH === 0, '위임한 사람이 삭제되면 위임받은 사람도 처리 · 읽기 불가', [st, nH]);
[st, j] = await call(A1, 'POST', `apv/docs/${D11b}/withdraw`); ck(st === 200 && j.doc.st === 'wd', '그 문서는 기안자가 회수할 수 있음', st);
/* 10-3. GPT 60차 조치(3.45.1) */
SKEW += 61 * 60e3;   // 한 시간 뒤(앞에서 쓴 「1시간 20건」과 겹치지 않게)
const P1 = await mkUser('p1', '대리인', '재무팀'), Q1 = await mkUser('q1', '동료', '재무팀');
const mineN = async U => (await call(U, 'GET', 'apv/docs?box=mine'))[1].docs.length, cardsOf = async (U, doc) => ((await call(U, 'GET', 'chans/' + encodeURIComponent('a:' + U.id) + '/msgs'))[1].msgs || []).filter(m => !m.del && m.cd && m.cd.doc === doc).map(m => m.cd);
const wd = (U, id) => call(U, 'POST', `apv/docs/${id}/withdraw`);
/* S60-01 숫자 칸: 종류가 다른 값은 0이나 빈 값으로 바뀌지 않고 거부 */
{ const n0 = await mineN(A1), bads = [true, false, [], [5], {}, 'abc', '-5', '1e3', '5 000', 1e14, -1], out = [];
  for (const v of bads) out.push((await draft(A1, 'f_exp', '금액 종류 시험', { amt: v, use: 'x' }))[0]);
  ck(out.every(x => x === 400) && await mineN(A1) === n0, 'S60-01 금액 칸에 참 · 거짓 · 배열 · 객체 · 글자 · 음수 · 범위 밖 → 모두 400, 문서 · 결재선이 생기지 않음', out);
  [st, j] = await call(A1, 'POST', 'apv/line', { form: 'f_exp', body: { amt: false } }); ck(st === 200 && j.jeon === 0 && j.steps.length === 2, 'S60-01 결재선 미리 보기도 잘못된 금액으로는 전결이 되지 않음', j);
  const good = [[0, 1], [499999, 1], [500000, 1], [500001, 2], ['300000', 1], ['1,000,000', 2]], got = [];
  for (const [v, n] of good) { [st, j] = await draft(A1, 'f_exp', '금액 경계', { amt: v, use: 'x' }); got.push([st, j.doc && j.doc.steps.length, j.doc && j.doc.body.amt]); if (j.id) await wd(A1, j.id); }
  ck(got.every((g, i) => g[0] === 200 && g[1] === good[i][1]) && got[5][2] === '1000000' && got[4][2] === '300000' && got[0][2] === '0', 'S60-01 정상 0원 · 499,999 · 500,000은 1단계(전결), 500,001은 2단계, 숫자만 든 글(자리 쉼표 포함)은 같은 금액으로 저장(3.45.3부터 소수 글)', got);
  const o2 = []; for (const b of [{ kind: 5, from: '2027-01-05', to: '2027-01-05' }, { kind: '연차', from: 20270105, to: '2027-01-05' }, { kind: '연차', from: ['2027-01-05'], to: '2027-01-05' }]) o2.push((await draft(A1, 'f_leave', '종류 시험', b))[0]);
  ck(o2.every(x => x === 400), 'S60-01 고르기 · 날짜 칸에 글이 아닌 값 → 400', o2); }
/* S60-04 달력에 없는 날짜 · 같은 단계 중복 */
{ const o = []; for (const dts of ['2027-02-29', '2027-13-01', '2027-04-31', '0000-01-01', '2027-1-5']) o.push((await draft(A1, 'f_leave', '날짜 시험', { kind: '연차', from: dts, to: '2027-03-01' }))[0]);
  [st, j] = await draft(A1, 'f_leave', '윤년', { kind: '연차', from: '2028-02-29', to: '2028-02-29' }); ck(o.every(x => x === 400) && st === 200, 'S60-04 달력에 없는 날짜(2027-02-29 · 13월 · 4월 31일 …) → 400, 실제 윤일(2028-02-29)은 통과', [o, st]); if (j.id) await wd(A1, j.id);
  const n0 = await mineN(A1), [d1] = await draft(A1, 'f_exp', '중복', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [T1.id, T1.id] }]), [d2] = await draft(A1, 'f_exp', '중복', { amt: 2000000, use: 'x' }, [{ kind: 'apv', rule: 'any', uids: [T1.id, H1.id, T1.id] }]), [d3] = await draft(A1, 'f_exp', '종류', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [T1.id, 5] }]), [d4] = await draft(A1, 'f_exp', '종류', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [''] }]);
  ck(d1 === 400 && d2 === 400 && d3 === 400 && d4 === 400 && await mineN(A1) === n0, 'S60-04 같은 단계에 같은 사람 두 번 · 글이 아닌 사용자 값 → 400(조용히 한 명으로 줄이지 않음)', [d1, d2, d3, d4]); }
/* ID 미발급 사용자는 결재자로 쓰지 않음 */
{ sq.prepare(`INSERT INTO users(id, nm, dept, role, ct, u) VALUES('u_inv1', '미발급', '재무팀', 'E', 1, 1)`).run();
  const [d1, j1] = await draft(A1, 'f_exp', '미발급', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: ['u_inv1'] }]); [st, j] = await draft(A1, 'f_exp', '미발급 참조', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [T1.id] }, { kind: 'ref', uids: ['u_inv1'] }]);
  ck(d1 === 400 && /ID/.test(j1.err || '') && st === 200, 'ID 미발급(로그인할 수 없는) 사용자는 결재 · 합의자로 거부, 참조는 가능', [d1, j1.err, st]); if (j.id) await wd(A1, j.id); }
/* S60-03 병렬 「모두 처리」: 처리한 자리의 카드만 바로 닫힘 */
[st, j] = await draft(A1, 'f_exp', '병렬 카드', { amt: 2000000, use: 'x' }, [{ kind: 'apv', rule: 'all', uids: [T1.id, H1.id] }]); const E1 = j.id;
await act(T1, E1, 'ok'); { const cT = await cardsOf(T1, E1), cH = await cardsOf(H1, E1), [, jj] = await call(T1, 'GET', 'apv/docs/' + E1);
  ck(cT.length === 1 && cT[0].st === 'ok' && cH.length === 1 && cH[0].st === 'todo' && jj.doc.st === 'run' && jj.doc.cur === 1 && jj.doc.can.act === '', 'S60-03 병렬 전원 결재: 먼저 처리한 사람의 카드는 바로 닫히고(단추 없음) 남은 사람의 카드는 그대로', [cT, cH, jj.doc.st]); }
await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); { const cP = await cardsOf(P1, E1); ck(cP.length === 1 && cP[0].st === 'todo' && cP[0].as === H1.id, '위임받은 사람에게 대신 처리 카드', cP); }
[st, j] = await draft(A1, 'f_exp', '병렬 카드 2', { amt: 2000000, use: 'x' }, [{ kind: 'apv', rule: 'all', uids: [T1.id, H1.id] }]); const E2 = j.id;
[st, j] = await act(P1, E2, 'ok', '대신 승인', H1.id); { const cP = await cardsOf(P1, E2), cH = await cardsOf(H1, E2), cT = await cardsOf(T1, E2);
  ck(st === 200 && j.doc.st === 'run' && cP[0].st === 'ok' && cH[0].st === 'ok' && cT[0].st === 'todo', 'S60-03 대신 처리: 그 자리의 본인 카드 · 대신 처리 카드만 닫히고 다른 대기자의 카드는 그대로', [st, cP, cH, cT]); }
[st, j] = await act(T1, E2, 'ok'); ck(st === 200 && j.doc.st === 'done', '남은 한 명이 승인 → 단계는 한 번만 넘어가 완료', [st, j.doc && j.doc.st]);
/* S60-05 대신 처리한 사람은 위임이 끝난 뒤에도 그 문서를 읽을 수 있음(처리 기록의 당사자) — 처리하지 않은 문서는 읽을 수 없음 */
await call(H1, 'POST', 'apv/deleg', { to: '' }); { const [s1, j1] = await call(P1, 'GET', 'apv/docs/' + E2), [s2] = await call(P1, 'GET', 'apv/docs/' + E1), [, jl] = await call(P1, 'GET', 'apv/docs?box=done'), cP = await cardsOf(P1, E1), [s3] = await act(P1, E1, 'ok', '', H1.id);
  ck(s1 === 200 && j1.doc.can.act === '' && jl.docs.some(d => d.id === E2) && !jl.docs.some(d => d.id === E1) && s2 === 404 && s3 === 404 && cP[0].st === 'skip', 'S60-05 위임이 끝난 뒤: 대신 처리한 문서는 상세 · 처리한 문서 목록에서 계속 읽기(처리 불가), 처리하지 않은 문서는 404 · 카드 닫힘', [s1, s2, s3, cP]); }
await act(H1, E1, 'ok');
/* S60-02 풀었다가 같은 사람에게 다시 위임 · 다른 사람으로 바꾸기 */
[st, j] = await draft(A1, 'f_leave', '다시 위임', LV); const F2 = j.id;
await call(T1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); let cP = await cardsOf(P1, F2); const k1 = cP.length === 1 && cP[0].st === 'todo';
await call(T1, 'POST', 'apv/deleg', { to: '' }); cP = await cardsOf(P1, F2); const k2 = cP.length === 1 && cP[0].st === 'skip';
await call(T1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); cP = await cardsOf(P1, F2);
ck(k1 && k2 && cP.length === 1 && cP[0].st === 'todo' && cP[0].as === T1.id, 'S60-02 위임 → 해제 → 같은 사람에게 다시 위임: 요청 카드가 단추와 함께 다시 한 장(닫힌 옛 카드는 사라짐)', [k1, k2, cP]);
await call(T1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 2 * 864e5 }); cP = await cardsOf(P1, F2); ck(cP.length === 1 && cP[0].st === 'todo', 'S60-02 같은 위임을 다시 저장해도 카드가 겹쳐 쌓이지 않음', cP);
await call(T1, 'POST', 'apv/deleg', { to: Q1.id, until: Date.now() + 864e5 }); { cP = await cardsOf(P1, F2); const cQ = await cardsOf(Q1, F2), [s1] = await act(P1, F2, 'ok', '', T1.id);
  ck(cP.length === 1 && cP[0].st === 'skip' && cQ.length === 1 && cQ[0].st === 'todo' && s1 === 404, 'S60-02 다른 사람으로 바꾸면 전 사람 카드는 닫히고 새 사람에게 한 장 · 전 사람은 처리 불가', [cP, cQ, s1]); }
/* S60-02 예정 위임: 시작 시각이 지나면 위임받은 사람의 동기화에서 카드 · 결재 숫자가 함께 생기고, 끝나면 함께 사라짐 */
await call(T1, 'POST', 'apv/deleg', { to: '' });
[st, j] = await call(T1, 'POST', 'apv/deleg', { to: P1.id, from: Date.now() + 3600e3, until: Date.now() + 2 * 3600e3 }); ck(st === 200, '예정 위임 저장(1시간 뒤 시작 · 2시간 뒤 끝)', [st, j.err]);
[st, j] = await call(P1, 'GET', 'sync?ev=0&cv='); let cv = j.cv, ev = j.ev; { cP = await cardsOf(P1, F2); const [s1] = await call(P1, 'GET', 'apv/docs/' + F2);
  ck(j.apv.todo === 0 && !cP.some(c => c.st === 'todo') && s1 === 404, '시작 전: 결재 숫자 0 · 요청 카드 없음 · 문서 읽기 불가', [j.apv, cP, s1]); }
SKEW += 61 * 60e3;
[st, j] = await call(P1, 'GET', `sync?ev=${ev}&cv=${encodeURIComponent(cv)}`); cP = await cardsOf(P1, F2);
const nT = await todoN(T1); ck(j.cv !== cv && j.apv && j.apv.todo === nT && nT >= 1 && (j.msgs || []).some(m => m.cd && m.cd.doc === F2 && m.cd.st === 'todo') && cP.filter(c => c.st === 'todo').length === 1 && (await call(P1, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === F2), 'S60-02 시작 시각이 지난 뒤 같은 cv로 한 증분 동기화: 결재 숫자(맡긴 사람의 대기 문서 수) · 새 요청 카드가 함께 옴', [j.apv, nT, cP]);
cv = j.cv; ev = j.ev; [st, j] = await call(P1, 'GET', `sync?ev=${ev}&cv=${encodeURIComponent(cv)}`); const [, j2] = await call(P1, 'GET', `sync?ev=${ev}&cv=${encodeURIComponent(cv)}`); cP = await cardsOf(P1, F2);
ck(j.cv === cv && j2.cv === cv && !j.apv && cP.length === 1, 'S60-02 동기화를 되풀이해도 카드가 다시 생기지 않고 판(cv)도 그대로', [j.cv === cv, cP.length]);
[st, j] = await draft(A1, 'f_leave', '위임 중 새 문서', LV); const F3 = j.id; { const c3 = await cardsOf(P1, F3); ck(c3.length === 1 && c3[0].st === 'todo', '위임 중에 올라온 문서도 위임받은 사람에게 카드 한 장', c3); }
[st, j] = await call(P1, 'GET', 'sync?ev=0&cv='); cv = j.cv; ev = j.ev; ck(j.apv.todo === nT + 1, '위임 중 새 문서만큼 결재 숫자 +1', [j.apv, nT]);
SKEW += 2 * 3600e3;
[st, j] = await call(P1, 'GET', `sync?ev=${ev}&cv=${encodeURIComponent(cv)}`); { cP = await cardsOf(P1, F2); const c3 = await cardsOf(P1, F3), [s1] = await act(P1, F2, 'ok', '', T1.id), [, jd] = await call(P1, 'GET', 'apv/deleg'), [, jt] = await call(T1, 'GET', 'apv/deleg');
  ck(j.cv !== cv && j.apv && j.apv.todo === 0 && cP.every(c => c.st === 'skip') && c3.every(c => c.st === 'skip') && s1 === 404 && jd.tome.length === 0 && jt.mine === null, 'S60-02 기간이 끝난 뒤 증분 동기화: 결재 숫자 0 · 요청 카드 닫힘 · 처리 불가 · 위임 목록에서 빠짐', [j.apv, cP, c3, s1]); }
[st, j] = await act(T1, F2, 'ok'); ck(st === 200 && j.doc.st === 'done', '위임이 끝난 뒤 본인은 그대로 처리', st); await act(T1, F3, 'ok');
/* 맡긴 사람이 조회 전용이 되면: 위임받은 사람의 다음 동기화에서 카드가 닫힘 */
[st, j] = await draft(A1, 'f_exp', '맡긴 사람 조회 전용', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [Q1.id] }]); const F4 = j.id; await call(Q1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 });
{ const c0 = await cardsOf(P1, F4); sq.prepare(`UPDATE users SET role='V' WHERE id=?`).run(Q1.id); const [, js] = await call(P1, 'GET', 'sync?ev=0&cv='), c1 = await cardsOf(P1, F4), [s1] = await act(P1, F4, 'ok', '', Q1.id), [, jb] = await call(A1, 'GET', 'apv/docs/' + F4);
  ck(c0[0].st === 'todo' && js.apv.todo === 0 && c1[0].st === 'skip' && s1 === 404 && jb.doc.blocked === 1 && jb.doc.can.wd === 1, '맡긴 사람이 조회 전용이 되면 위임받은 사람의 카드가 닫히고 처리 불가 · 기안자는 회수 가능', [c0, c1, s1, jb.doc.blocked]); await wd(A1, F4); }
/* 10-4. GPT 61차 조치(3.45.2) */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
const openCards = (U, by, doc) => sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0 AND ckey LIKE 'apv:%'`).all('a:' + U.id).map(r => ({ c: JSON.parse(r.card), k: r.ckey })).filter(x => x.c.doc === doc && (!by || x.k.endsWith(':d:' + by.id)));
/* S61-01 숫자와 글을 같은 규칙으로: 소수 넷째 자리까지 그대로, 틀린 자리 쉼표 · 쉼표만 · 소수 5자리는 거부 */
{ const cases = [[500000.0004, 200, 2, '500000.0004'], ['500000.0004', 200, 2, '500000.0004'], ['500,000.0004', 200, 2, '500000.0004'], ['500,000', 200, 1, '500000'], [500000.00004, 400], ['500000.00004', 400], ['5,00,000', 400], ['50,0000', 400], [',', 400], ['1,000,', 400], ['1e5', 400], [1e-7, 400], ['.5', 400]], got = [];
  for (const [v, want, n, amt] of cases) { [st, j] = await draft(A1, 'f_exp', '소수 · 쉼표', { amt: v, use: 'x' }); got.push(st === want && (st !== 200 || (j.doc.steps.length === n && j.doc.body.amt === amt)) ? 1 : [v, st, j.doc && j.doc.steps.length, j.doc && j.doc.body.amt]); if (j.id) await wd(A1, j.id); }
  ck(got.every(x => x === 1), 'S61-01 500,000.0004(숫자 · 글 · 자리 쉼표)는 그대로 저장되고 마지막 결재가 남음(2단계), 500,000은 전결(1단계), 소수 5자리 · 틀린 쉼표 · 쉼표만 · 지수 표기는 400', got.filter(x => x !== 1));
  [st, j] = await call(A1, 'POST', 'apv/line', { form: 'f_exp', body: { amt: '500,000.0004' } }); const [, j5] = await call(A1, 'POST', 'apv/line', { form: 'f_exp', body: { amt: '5,00,000' } });
  ck(j.steps.length === 2 && j.jeon === 0 && j5.steps.length === 2 && j5.jeon === 0, 'S61-01 결재선 미리 보기도 같은 규칙(500,000.0004는 2단계, 틀린 쉼표로는 전결이 되지 않음)', [j.steps.length, j5.jeon]); }
/* S61-02 만료 처리와 연장 저장이 겹칠 때 */
[st, j] = await draft(A1, 'f_exp', '만료 · 연장 겹침', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]); const G1 = j.id;
await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); ck(openCards(P1, H1, G1).filter(x => x.c.st === 'todo').length === 1, '위임 중: 대신 처리 카드 한 장');
SKEW += 61 * 60e3;   // 만료됨(아직 위임받은 사람의 동기화 전)
{ let hit = 0; HOOK = { re: /UPDATE apv_deleg SET ann=2/, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); } };   // 만료를 읽은 뒤, 상태를 바꾸기 직전에 연장 저장이 끼어듦
  [st, j] = await call(P1, 'GET', 'sync?ev=0&cv='); HOOK = null; const oc = openCards(P1, H1, G1), [, jd] = await call(P1, 'GET', 'apv/deleg'), [s1, j1] = await call(P1, 'GET', 'apv/docs/' + G1);
  ck(hit === 1 && st === 200 && jd.tome.some(x => x.uid === H1.id) && oc.length === 1 && oc[0].c.st === 'todo' && s1 === 200 && j1.doc.can.as === H1.id && (await call(P1, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === G1), 'S61-02 만료를 읽은 동기화가 그 사이 저장된 연장 위임을 닫지 않음(위임 유효 · 카드 열림 · 결재할 문서에 있음)', [hit, jd.tome.length, oc.map(x => x.c.st), s1]); }
SKEW += 61 * 60e3;   // 다시 만료
{ let hit = 0; HOOK = { re: /FROM apv_acts a JOIN apv_docs d ON d\.id=a\.doc JOIN msgs m|card FROM msgs WHERE ch=\? AND del=0/, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); } };   // 만료 상태로 바꾼 뒤, 카드를 닫기 직전에 연장 저장이 끼어듦
  [st, j] = await call(P1, 'GET', 'sync?ev=0&cv='); HOOK = null; await call(P1, 'GET', 'sync?ev=0&cv='); const oc = openCards(P1, H1, G1), [, jd] = await call(P1, 'GET', 'apv/deleg');
  ck(hit === 1 && jd.tome.some(x => x.uid === H1.id) && oc.length === 1 && oc[0].c.st === 'todo', 'S61-02 카드를 닫기 직전에 연장 저장이 끝난 경우에도 새 위임의 카드가 열려 있음', [hit, jd.tome.length, oc.map(x => x.c.st)]); }
/* S61-03 같은 위임 저장이 겹쳐도 요청 카드는 한 장 */
await call(H1, 'POST', 'apv/deleg', { to: '' }); ck(openCards(P1, H1, G1).every(x => x.c.st === 'skip'), '위임 해제 → 카드 닫힘');
{ let n = 0, rel = null; HOOK = { re: /SELECT id, card(, ckey)? FROM msgs WHERE ch=\?/, fn: async () => { n++; if (n === 1) await Promise.race([new Promise(r => { rel = r; }), new Promise(r => setTimeout(r, 1500))]); else if (rel) rel(); } };   // 두 저장 모두 「카드 없음」을 확인한 뒤 각각 만들게
  const two3 = await Promise.all([call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }), call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 })]); HOOK = null; const oc = openCards(P1, H1, G1);
  ck(n >= 2 && two3.every(x => x[0] === 200) && oc.filter(x => x.c.st === 'todo').length === 1 && oc.length === 1, 'S61-03 같은 사람에게 위임 저장이 동시에 두 번 → 같은 문서의 요청 카드는 한 장', [n, two3.map(x => x[0]), oc.map(x => x.c.st)]); }
await call(H1, 'POST', 'apv/deleg', { to: '' });
/* S61-04 대기 문서 51건 · 다른 알림 300장이 쌓여도 빠지지 않음 */
{ const ids = [], W3 = [A1, T1, AD]; SKEW += 61 * 60e3; for (let i = 0; i < 51; i++) { [st, j] = await draft(W3[i % 3], 'f_exp', '대기 ' + (i + 1), { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]); if (j.id) ids.push(j.id); }
  [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, from: Date.now() + 3600e3, until: Date.now() + 5 * 3600e3 }); SKEW += 61 * 60e3;
  [st, j] = await call(P1, 'GET', 'sync?ev=0&cv='); await call(P1, 'GET', 'sync?ev=0&cv=');
  const all = sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0`).all('a:' + P1.id).map(r => ({ c: JSON.parse(r.card), k: r.ckey || '' })), mine = all.filter(x => x.k.endsWith(':d:' + H1.id) && ids.includes(x.c.doc)), todo = mine.filter(x => x.c.st === 'todo');
  ck(ids.length === 51 && new Set(todo.map(x => x.c.doc)).size === 51 && todo.length === 51 && j.apv.todo >= 51, 'S61-04 대기 문서 51건의 예정 위임이 시작되면 요청 카드 51장(빠짐 · 겹침 없음) · 결재 숫자 51 이상', [ids.length, todo.length, j.apv]);
  const ins = sq.prepare(`INSERT INTO msgs(id, ch, uid, body, card, ckey, t, ev) VALUES(?,?,'sys','다른 알림',?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs))`); for (let i = 0; i < 320; i++) ins.run('m_other' + i, 'a:' + P1.id, JSON.stringify({ k: 'apv', doc: 'q_other' + i, st: 'todo', ttl: '다른 결재자의 요청', ln: [] }), 'apv:q_other' + i + ':1', Date.now() + i);
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  const after = sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0`).all('a:' + P1.id).map(r => ({ c: JSON.parse(r.card), k: r.ckey || '' })), left = after.filter(x => x.k.endsWith(':d:' + H1.id) && x.c.st === 'todo'), other = after.filter(x => x.c.doc.startsWith('q_other') && x.c.st === 'todo');
  ck(left.length === 0 && other.length === 320, 'S61-04 다른 알림 320장이 쌓인 뒤 위임 해제 → 이 위임의 카드는 모두 닫히고 다른 카드는 그대로', [left.length, other.length]);
  sq.prepare(`DELETE FROM msgs WHERE id LIKE 'm_other%'`).run(); for (const id of ids) sq.prepare(`UPDATE apv_docs SET st='wd' WHERE id=?`).run(id); }
/* 10-5. GPT 62차 조치(3.45.3) */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
/* S62-01 금액은 소수 글로 저장 · 비교 — 10조 근처에서도 소수 넷째 자리가 그대로 */
{ const SPJ = { fields: [{ k: 'amt', label: '금액', type: 'num', req: 1 }], depth: 2, jeon: { k: 'amt', max: '9,999,999,999,999' } };
  [st, j] = await call(AD, 'POST', 'admin/forms', { nm: '큰 금액 품의', spec: SPJ }); let FJ = j.id; ck(st === 200 && j.spec.jeon.max === '9999999999999', 'S62-01 전결 기준 금액도 소수 글로 저장(자리 쉼표는 빼고)', [st, j.spec && j.spec.jeon]);
  if (!FJ) { [st, j] = await call(AD, 'POST', 'admin/forms', { nm: '큰 금액 품의', spec: Object.assign({}, SPJ, { jeon: { k: 'amt', max: 9999999999999 } }) }); FJ = j.id; }   // 3.45.2 서버와 견줄 때: 글로 된 기준을 받지 않으므로 숫자로 만들어 아래 항목을 이어서 확인
  const bad = []; for (const mx of ['1,00', 'abc', 1e14, 1e12, '0.00005', true, '10000000000000.0001']) bad.push((await call(AD, 'POST', 'admin/forms', { nm: '틀린 기준', spec: Object.assign({}, SPJ, { jeon: { k: 'amt', max: mx } }) }))[0]);
  ck(bad.every(x => x === 400), 'S62-01 전결 기준에 틀린 쉼표 · 글자 · 범위 밖 · 소수 5자리 · 참 → 400', bad);
  const cases = [['9999999999999.0001', 200, 2, '9999999999999.0001'], ['9,999,999,999,999.0001', 200, 2, '9999999999999.0001'], ['9999999999999', 200, 1, '9999999999999'], ['9999999999998.9999', 200, 1, '9999999999998.9999'], ['9999999999999.0000', 200, 1, '9999999999999'],
    ['10000000000000', 200, 2, '10000000000000'], [1e13, 400], [9999999999999, 400], ['10000000000000.0001', 400], ['99999999999999', 400], [9999999999999.0001, 400], [123456789012.5, 400], [100000000000, 400], [99999999999, 200, 1, '99999999999'], [12345678901.1234, 200, 1, '12345678901.1234'], ['0500000.5000', 200, 1, '500000.5'], ['0.0001', 200, 1, '0.0001'], ['0', 200, 1, '0']], got = [];
  for (const [v, want, n, amt] of cases) { [st, j] = await draft(A1, FJ, '상한 근처', { amt: v }); got.push(st === want && (st !== 200 || (j.doc.steps.length === n && j.doc.body.amt === amt)) ? 1 : [v, st, j.doc && j.doc.steps.length, j.doc && j.doc.body.amt, j.err]); if (j.id) await wd(A1, j.id); }
  ck(got.every(x => x === 1), 'S62-01 9,999,999,999,999.0001은 그대로 저장되고 마지막 결재가 남음(2단계) · 기준 이하(…999 · …998.9999)는 전결 · 10조 초과와 1,000억 이상의 숫자형(소수를 잃을 수 있음)은 400', got.filter(x => x !== 1));
  [st, j] = await draft(A1, FJ, '숫자형 큰 소수', { amt: 9999999999999.0001 }); ck(st === 400 && /글/.test(j.err || ''), 'S62-01 큰 금액을 숫자형으로 보내면 「글로 보내 달라」는 안내와 함께 400(소수를 잃은 값을 조용히 받지 않음)', [st, j.err]);
  [st, j] = await call(A1, 'POST', 'apv/line', { form: FJ, body: { amt: '9,999,999,999,999.0001' } }); const [, j2] = await call(A1, 'POST', 'apv/line', { form: FJ, body: { amt: '9999999999999' } });
  ck(!!j.steps && !!j2.steps && j.steps.length === 2 && j.jeon === 0 && j2.steps.length === 1 && j2.jeon === 1, 'S62-01 결재선 미리 보기도 같은 비교(…999.0001은 2단계, …999는 전결)', [j.steps && j.steps.length, j.jeon, j2.steps && j2.steps.length, j2.jeon]);
  /* 올리기 → 회수 → 문서에 저장된 값 그대로 다시 올리기 */
  [st, j] = await draft(A1, FJ, '다시 올리기', { amt: '9,999,999,999,999.0001' }); const R1 = j.id; await wd(A1, R1); const [, jr] = await call(A1, 'GET', 'apv/docs/' + R1);
  [st, j] = await draft(A1, FJ, '다시 올리기', jr.doc.body, undefined, { prev: R1 }); ck(st === 200 && jr.doc.body.amt === '9999999999999.0001' && !!j.doc && j.doc.body.amt === '9999999999999.0001' && j.doc.steps.length === 2 && j.doc.prev === R1, 'S62-01 회수한 문서의 값 그대로 다시 올려도 금액 · 두 단계가 그대로', [st, jr.doc.body, j.doc && j.doc.steps.length]); if (j.id) await wd(A1, j.id);
  /* 예전 자료(숫자로 저장된 금액 · 숫자로 저장된 전결 기준)의 읽기와 다시 올리기 */
  SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
  [st, j] = await draft(A1, 'f_exp', '예전 숫자 자료', { amt: '500000.0004', use: 'x' }); const R2 = j.id || ''; await wd(A1, R2); sq.prepare(`UPDATE apv_docs SET body=? WHERE id=?`).run(JSON.stringify({ amt: 500000.0004, use: 'x' }), R2);
  const fx = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_exp'`).get().spec), [, jo] = await call(A1, 'GET', 'apv/docs/' + R2); [st, j] = await draft(A1, 'f_exp', '예전 숫자 자료', jo.doc.body, undefined, { prev: R2 });
  ck(typeof fx.jeon.max === 'number' && !!jo.doc && jo.doc.body.amt === 500000.0004 && st === 200 && j.doc.body.amt === '500000.0004' && j.doc.steps.length === 2, 'S62-01 예전에 숫자로 저장된 금액 · 기준(숫자 500000)도 읽히고, 다시 올리면 같은 금액 · 두 단계', [typeof fx.jeon.max, jo.doc && jo.doc.body, st, j.doc && j.doc.body, j.doc && j.doc.steps.length]); if (j.id) await wd(A1, j.id);
  await call(AD, 'POST', `admin/forms/${FJ}/del`); }
/* S62-02 위임 요청 카드를 넣는 순간에 승인 · 회수 · 위임 해제가 이미 끝났으면 카드가 생기지 않음 */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
{ const mk = async ttl => (await draft(A1, 'f_exp', ttl, { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]))[1].id, todoHas = async (U, id) => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === id);
  const RE = /SELECT id, card, ckey FROM msgs WHERE ch=\?/;   // apvDelegCards: 대기 문서 목록을 읽은 뒤 · 카드를 넣기 직전
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* (가) 카드 넣기 직전에 맡긴 사람이 승인 — 전에 닫힌 옛 카드가 있는 경우 */
  const K1 = await mk('겹침: 승인'); await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); await call(H1, 'POST', 'apv/deleg', { to: '' }); const old1 = openCards(P1, H1, K1);
  { let hit = 0, s2 = 0; HOOK = { re: RE, fn: async () => { HOOK = null; hit++; [s2] = await act(H1, K1, 'ok'); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); HOOK = null;
    const oc = openCards(P1, H1, K1); ck(hit === 1 && st === 200 && s2 === 200 && old1.length === 1 && old1[0].c.st === 'skip' && oc.length === 1 && oc[0].c.st === 'skip' && !(await todoHas(P1, K1)), 'S62-02 카드 넣기 직전에 승인이 끝남 → 열린 요청 카드가 생기지 않음(닫힌 옛 카드는 그대로 한 장) · 결재할 문서에도 없음', [hit, st, s2, oc.map(x => x.c.st)]); }
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* (나) 카드 넣기 직전에 기안자가 회수 */
  const K2 = await mk('겹침: 회수');
  { let hit = 0, s2 = 0; HOOK = { re: RE, fn: async () => { HOOK = null; hit++; [s2] = await wd(A1, K2); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); HOOK = null;
    const oc = openCards(P1, H1, K2); ck(hit === 1 && st === 200 && s2 === 200 && !oc.some(x => x.c.st === 'todo') && !(await todoHas(P1, K2)), 'S62-02 카드 넣기 직전에 회수가 끝남 → 열린 요청 카드가 생기지 않음', [hit, st, s2, oc.map(x => x.c.st)]); }
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* (다) 카드 넣기 직전에 위임 해제 */
  const K3 = await mk('겹침: 해제');
  { let hit = 0, s2 = 0; HOOK = { re: RE, fn: async () => { HOOK = null; hit++; [s2] = await call(H1, 'POST', 'apv/deleg', { to: '' }); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); HOOK = null;
    const oc = openCards(P1, H1, K3), [, jd] = await call(P1, 'GET', 'apv/deleg'); ck(hit === 1 && st === 200 && s2 === 200 && !oc.some(x => x.c.st === 'todo') && !(await todoHas(P1, K3)) && !jd.tome.some(x => x.uid === H1.id), 'S62-02 카드 넣기 직전에 위임 해제가 끝남 → 열린 요청 카드가 생기지 않음 · 위임도 없음', [hit, st, s2, oc.map(x => x.c.st), jd.tome.length]); }
  let K4 = '';
  /* (라) 문서를 올리는 도중(결재자 · 대리인 카드를 넣기 직전)에 위임 해제 · 회수 */
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 });
  { let hit = 0; HOOK = { re: /INSERT INTO msgs[\s\S]*apv_deleg g/, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: '' }); } }; K4 = await mk('겹침: 올리는 중 해제'); HOOK = null;
    const oc = openCards(P1, H1, K4), mine = (await cardsOf(H1, K4)); ck(hit === 1 && !!K4 && oc.length === 0 && mine.length === 1 && mine[0].st === 'todo' && !(await todoHas(P1, K4)) && await todoHas(H1, K4), 'S62-02 문서를 올리는 도중 대리인 카드를 넣기 직전에 위임 해제 → 대리인 카드는 생기지 않고 본인 카드만', [hit, oc.length, mine.map(c => c.st)]); }
  { let hit = 0, s2 = 0; HOOK = { re: /INSERT INTO msgs[\s\S]*WHERE EXISTS \(SELECT 1 FROM apv_docs d JOIN apv_acts a/, fn: async () => { HOOK = null; hit++; const id = sq.prepare(`SELECT id FROM apv_docs ORDER BY t DESC, rowid DESC LIMIT 1`).get().id; [s2] = await wd(A1, id); } }; const K5 = await mk('겹침: 올리는 중 회수'); HOOK = null;
    const mine = await cardsOf(H1, K5); ck(hit === 1 && s2 === 200 && !!K5 && !mine.some(c => c.st === 'todo') && !(await todoHas(H1, K5)), 'S62-02 문서를 올리는 도중 결재자 카드를 넣기 직전에 회수 → 열린 요청 카드가 생기지 않음', [hit, s2, mine.map(c => c.st)]); }
  /* (마) 겹치지 않는 보통 흐름은 그대로: 위임 저장 → 카드 한 장, 대신 승인 */
  const K6 = await mk('보통 흐름'); [st] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); const oc6 = openCards(P1, H1, K6), [s6, j6] = await act(P1, K6, 'ok', '', H1.id);
  ck(st === 200 && oc6.length === 1 && oc6[0].c.st === 'todo' && s6 === 200 && j6.doc.st === 'done' && openCards(P1, H1, K6)[0].c.st === 'ok', 'S62-02 겹치지 않으면 예전대로: 위임 저장 → 요청 카드 한 장 → 대신 승인 → 카드 닫힘', [st, oc6.map(x => x.c.st), s6]);
  await call(H1, 'POST', 'apv/deleg', { to: '' }); for (const id of [K3, K4]) if (id) await act(H1, id, 'ok'); }
/* 10-6. GPT 63차 조치(3.45.4) */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
/* S63-01 예전(3.45.2까지)에 숫자로 저장된 큰 소수 전결 기준도 읽음 — 새 입력의 숫자형 제한과는 따로 */
{ [st, j] = await call(AD, 'POST', 'admin/forms', { nm: '옛 기준 품의', spec: { fields: [{ k: 'amt', label: '금액', type: 'num', req: 1 }], depth: 2, jeon: { k: 'amt', max: '1' } } }); const FO = j.id;
  const setMax = mx => { const sp = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id=?`).get(FO).spec); sp.jeon.max = mx; sq.prepare(`UPDATE apv_forms SET spec=? WHERE id=?`).run(JSON.stringify(sp), FO); };   // 3.45.2가 저장하던 모양(숫자)으로 바꿔 둠
  const run = async list => { const got = []; for (const [v, n] of list) { const [, jl] = await call(A1, 'POST', 'apv/line', { form: FO, body: { amt: v } }); [st, j] = await draft(A1, FO, '옛 기준', { amt: v }); got.push(st === 200 && j.doc.steps.length === n && jl.steps.length === n && jl.jeon === (n === 1 ? 1 : 0) ? 1 : [v, st, j.doc && j.doc.steps.length, jl.steps && jl.steps.length, jl.jeon]); if (j.id) await wd(A1, j.id); } return got; };
  setMax(100000000000.5); let got = await run([['100000000000.4999', 1], ['100000000000.5', 1], ['100,000,000,000.5000', 1], ['100000000000.5001', 2], ['0', 1]]); const [, jf] = await call(AD, 'GET', 'admin/forms'), fo = jf.forms.find(f => f.id === FO);
  ck(got.every(x => x === 1) && fo.spec.jeon.max === '100000000000.5' && JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id=?`).get(FO).spec).jeon.max === 100000000000.5, 'S63-01 숫자로 저장된 전결 기준 100,000,000,000.5: 바로 아래 · 같음은 전결(1단계), 0.0001 위는 2단계 — 미리 보기와 저장 모두(양식을 내보낼 때는 소수 글로 — 3.45.5)', got.filter(x => x !== 1));
  [st, j] = await draft(A1, FO, '옛 기준 다시', { amt: '100000000000.5' }); const RO = j.id; await wd(A1, RO); const [, jo] = await call(A1, 'GET', 'apv/docs/' + RO); [st, j] = await draft(A1, FO, '옛 기준 다시', jo.doc.body, undefined, { prev: RO });
  ck(st === 200 && j.doc.steps.length === 1 && j.doc.body.amt === '100000000000.5' && j.doc.prev === RO, 'S63-01 그 양식에서 회수한 문서를 다시 올려도 같은 금액 · 전결 그대로', [st, j.doc && j.doc.steps.length]); if (j.id) await wd(A1, j.id);
  setMax(9999999999999.5); got = await run([['9999999999999.5', 1], ['9999999999999.5001', 2]]); setMax(1000.123456); got = got.concat(await run([['1000.1234', 1], ['1000.1235', 2]])); setMax(1e13); got = got.concat(await run([['10000000000000', 1]])); setMax(1e-7); got = got.concat(await run([['0', 1], ['0.0001', 2]]));
  ck(got.every(x => x === 1), 'S63-01 옛 숫자 기준의 다른 모양(10조 근처 소수 · 소수 6자리 · 10조 · 아주 작은 수)도 예전 비교와 같은 결과', got.filter(x => x !== 1));
  const [s1] = await call(AD, 'POST', 'admin/forms', { id: FO, nm: '옛 기준 품의', spec: { fields: [{ k: 'amt', label: '금액', type: 'num', req: 1 }], depth: 2, jeon: { k: 'amt', max: 100000000000.5 } } }), [s2, j2] = await call(AD, 'POST', 'admin/forms', { id: FO, nm: '옛 기준 품의', spec: { fields: [{ k: 'amt', label: '금액', type: 'num', req: 1 }], depth: 2, jeon: { k: 'amt', max: '100,000,000,000.5' } } }), [s3] = await draft(A1, FO, '새 입력 숫자형', { amt: 100000000000.5 });
  ck(s1 === 400 && s2 === 200 && j2.spec.jeon.max === '100000000000.5' && s3 === 400, 'S63-01 새로 받는 값의 제한은 그대로: 숫자형 1,000억 이상은 400(기준 · 금액 모두), 글로 다시 저장하면 소수 글', [s1, s2, j2.spec && j2.spec.jeon, s3]);
  await call(AD, 'POST', `admin/forms/${FO}/del`); }
/* S63-02 조건을 준비한 뒤 · 실제로 쓰이기 전에 위임 기간이 끝나면 열린 카드가 남지 않음 */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
{ const mk = async ttl => (await draft(A1, 'f_exp', ttl, { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]))[1].id, todoHas = async (U, id) => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === id);
  await call(H1, 'POST', 'apv/deleg', { to: '' }); const E1 = await mk('만료 겹침: 위임 저장');
  { let hit = 0; HOOKB = { re: /INSERT INTO msgs[\s\S]*apv_deleg g/, fn: () => { HOOKB = null; hit++; SKEW += 120e3; } };   // 카드 넣는 문장이 실행되기 직전에 시계가 만료 뒤로
    [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }); HOOKB = null; const oc = openCards(P1, H1, E1), [, js] = await call(P1, 'GET', 'sync?ev=0&cv=');
    ck(hit === 1 && st === 200 && oc.length === 0 && !(await todoHas(P1, E1)) && js.apv.todo === 0 && await todoHas(H1, E1), 'S63-02 위임 저장 중 카드가 쓰이기 직전에 기간이 끝남 → 열린 카드가 남지 않음(요청은 200, 맡긴 사람은 그대로 처리 가능)', [hit, st, oc.map(x => x.c.st), js.apv]); }
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 });
  { let hit = 0; HOOK = { re: /INSERT INTO msgs[\s\S]*apv_deleg g/, fn: async () => { HOOK = null; hit++; SKEW += 120e3; } }; const E2 = await mk('만료 겹침: 문서 올리는 중'); HOOK = null; const oc = openCards(P1, H1, E2), mine = await cardsOf(H1, E2);
    ck(hit === 1 && !!E2 && oc.length === 0 && mine.length === 1 && mine[0].st === 'todo' && !(await todoHas(P1, E2)), 'S63-02 문서를 올리는 중 대리인 카드가 쓰이기 직전에 기간이 끝남 → 대리인 카드는 남지 않고 본인 카드만', [hit, oc.map(x => x.c.st), mine.map(c => c.st)]); if (E2) await act(H1, E2, 'ok'); }
  /* 닫힌 옛 카드가 있던 문서(E1: 아래에서 한 번 위임했다 풀어 닫힌 카드를 만든 뒤)에서 같은 겹침 → 닫힌 카드 한 장이 그대로 남음 */
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 864e5 }); await call(H1, 'POST', 'apv/deleg', { to: '' }); const o0 = openCards(P1, H1, E1);
  { let hit = 0; HOOKB = { re: /INSERT INTO msgs[\s\S]*apv_deleg g/, fn: () => { HOOKB = null; hit++; SKEW += 120e3; } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }); HOOKB = null; const oc = openCards(P1, H1, E1);
    ck(hit === 1 && st === 200 && o0.length === 1 && o0[0].c.st === 'skip' && oc.length === 1 && oc[0].c.st === 'skip' && !(await todoHas(P1, E1)), 'S63-02 닫힌 옛 카드가 있던 문서에서 같은 겹침 → 열린 카드 없이 닫힌 카드 한 장이 그대로', [hit, st, o0.map(x => x.c.st), oc.map(x => x.c.st)]); }
  /* 이미 있던 카드는 기간이 끝난 뒤 다음 동기화에서 닫힘 · 기간 안의 보통 흐름은 그대로 */
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }); const c0 = openCards(P1, H1, E1); SKEW += 120e3; const [, js2] = await call(P1, 'GET', 'sync?ev=0&cv='), c1 = openCards(P1, H1, E1);
  ck(c0.length === 1 && c0[0].c.st === 'todo' && c1.length === 1 && c1[0].c.st === 'skip' && js2.apv.todo === 0, 'S63-02 기간 안에 만든 카드는 열려 있다가, 기간이 끝난 뒤 위임받은 사람의 다음 동기화에서 닫힘', [c0.map(x => x.c.st), c1.map(x => x.c.st), js2.apv]);
  await call(H1, 'POST', 'apv/deleg', { to: '' }); await act(H1, E1, 'ok'); }
/* 10-7. GPT 64차 조치(3.45.5) */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
/* S64-02 예전 숫자 기준(소수 5자리 이상 · 지수 표기)의 양식도 고치기 → 이름만 바꿔 저장할 수 있음, 전결 결과는 그대로 */
{ const F0 = { fields: [{ k: 'amt', label: '금액', type: 'num', req: 1 }], depth: 2, jeon: { k: 'amt', max: '1' } }; const out = [];
  for (const [mx, want, lo, hi] of [[1.234567, '1.2345', '1.2345', '1.2346'], [1e-8, '0', '0', '0.0001'], [100000000000.5, '100000000000.5', '100000000000.5', '100000000000.5001']]) {
    [st, j] = await call(AD, 'POST', 'admin/forms', { nm: '옛 양식 ' + want, spec: F0 }); const id = j.id; const sp = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id=?`).get(id).spec); sp.jeon.max = mx; sq.prepare(`UPDATE apv_forms SET spec=? WHERE id=?`).run(JSON.stringify(sp), id);
    const steps = async v => (await call(A1, 'POST', 'apv/line', { form: id, body: { amt: v } }))[1].steps.length, b = [await steps(lo), await steps(hi)];
    const [, jf] = await call(AD, 'GET', 'admin/forms'), f = jf.forms.find(x => x.id === id), [, ju] = await call(A1, 'GET', 'apv/forms'), fu = ju.forms.find(x => x.id === id);
    const [s2, j2] = await call(AD, 'POST', 'admin/forms', { id, nm: '옛 양식 고침 ' + want, spec: f.spec, ord: f.ord }), a = [await steps(lo), await steps(hi)], saved = JSON.parse(sq.prepare(`SELECT nm, spec FROM apv_forms WHERE id=?`).get(id).spec).jeon.max;
    out.push(f.spec.jeon.max === want && fu.spec.jeon.max === want && s2 === 200 && saved === want && b[0] === 1 && b[1] === 2 && a[0] === 1 && a[1] === 2 ? 1 : [mx, f.spec.jeon.max, s2, j2.err, saved, b, a]); await call(AD, 'POST', `admin/forms/${id}/del`); }
  ck(out.every(x => x === 1), 'S64-02 숫자 기준 1.234567 · 1e-8 · 100,000,000,000.5 양식: 내보낼 때 소수 글(1.2345 · 0 · …) → 그 값 그대로 이름만 바꿔 저장 200 · 저장 전후 전결 경계가 같음', out.filter(x => x !== 1));
  const [s5] = await call(AD, 'POST', 'admin/forms', { nm: '새 기준 제한', spec: Object.assign({}, F0, { jeon: { k: 'amt', max: '1.234567' } }) }), [s6] = await call(AD, 'POST', 'admin/forms', { nm: '새 기준 제한', spec: Object.assign({}, F0, { jeon: { k: 'amt', max: 1.234567 } }) });
  ck(s5 === 400 && s6 === 400, 'S64-02 새로 넣는 기준의 제한(소수 넷째 자리까지)은 그대로', [s5, s6]); }
/* S64-01 거두는 쪽이 시각을 읽은 뒤 · 고치기 전에 같은 대리인에게 새 위임이 저장되면 열린 카드 한 장이 남음 */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
{ const mk = async ttl => (await draft(A1, 'f_exp', ttl, { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]))[1].id, todoHas = async (U, id) => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === id);
  const RX = /UPDATE msgs SET (del=1|card=\?)[\s\S]*NOT EXISTS \(SELECT 1 FROM apv_deleg g/, INS = /INSERT INTO msgs[\s\S]*apv_deleg g/;
  /* 한 번의 겹침: 카드가 쓰이기 직전에 시계가 만료 뒤로(HOOKB/HOOK) → 거두는 문장 직전에 inner() 실행 */
  const race = async (start, inner, viaBatch) => { let n1 = 0, n2 = 0, r2 = null; const shift = () => { n1++; SKEW += 120e3; HOOK = { re: RX, fn: async () => { HOOK = null; n2++; SKEW += 10; r2 = await inner(); } }; };
    if (viaBatch) HOOKB = { re: INS, fn: () => { HOOKB = null; shift(); } }; else HOOK = { re: INS, fn: async () => { HOOK = null; shift(); } };
    const r1 = await start(); HOOK = null; HOOKB = null; return { n1, n2, s1: Array.isArray(r1) ? r1[0] : (r1 ? 200 : 0), s2: r2 ? r2[0] : 0, id: Array.isArray(r1) ? '' : r1 }; };
  const again = () => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }), later = () => call(H1, 'POST', 'apv/deleg', { to: P1.id, from: Date.now() + 1800e3, until: Date.now() + 3600e3 });
  const state = async id => { const [, js] = await call(P1, 'GET', 'sync?ev=0&cv='), oc = openCards(P1, H1, id); return { cards: oc.map(x => x.c.st), todo: await todoHas(P1, id), n: js.apv.todo }; };
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* (가) 위임 저장 경로 */
  const G1 = await mk('연장 겹침: 위임 저장'); let r = await race(() => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }), again, 1), s0 = await state(G1);
  ck(r.n1 === 1 && r.n2 === 1 && r.s1 === 200 && r.s2 === 200 && s0.cards.length === 1 && s0.cards[0] === 'todo' && s0.todo && s0.n >= 1, 'S64-01 위임 저장: 거두기 직전에 같은 대리인에게 새 위임 저장 → 열린 요청 카드 한 장 · 결재함에 있음(다음 동기화 뒤에도)', [r, s0]);
  /* (나) 닫힌 옛 카드가 있던 문서 */
  await call(H1, 'POST', 'apv/deleg', { to: '' }); const o1 = openCards(P1, H1, G1).map(x => x.c.st); r = await race(() => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }), again, 1); s0 = await state(G1);
  ck(o1.length === 1 && o1[0] === 'skip' && r.n1 === 1 && r.n2 === 1 && s0.cards.length === 1 && s0.cards[0] === 'todo' && s0.todo, 'S64-01 닫힌 옛 카드가 있던 문서에서 같은 겹침 → 열린 카드 한 장(닫힌 카드로 되돌리지 않음)', [o1, r, s0]);
  /* (다) 문서 기안 경로 */
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }); r = await race(() => mk('연장 겹침: 기안'), again, 0); const G2 = r.id; s0 = await state(G2);
  ck(r.n1 === 1 && r.n2 === 1 && !!G2 && r.s2 === 200 && s0.cards.length === 1 && s0.cards[0] === 'todo' && s0.todo, 'S64-01 문서 기안: 대리인 카드를 거두기 직전에 새 위임 저장 → 열린 대리 카드 한 장 · 결재함에 있음', [r, s0]);
  /* (라) 새 위임이 미래 시작 예약이면 거둠 · 새 위임이 없으면 거둠 */
  await call(H1, 'POST', 'apv/deleg', { to: '' }); const G3 = await mk('연장 겹침: 예약'); r = await race(() => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }), later, 1); s0 = await state(G3); const [, jd] = await call(H1, 'GET', 'apv/deleg');
  ck(r.n1 === 1 && r.n2 === 1 && r.s2 === 200 && !s0.cards.includes('todo') && !s0.todo && jd.mine && jd.mine.from > Date.now(), 'S64-01 같은 겹침에서 새 위임이 미래 시작 예약이면 열린 카드가 남지 않음(시작 전에는 처리 불가)', [r, s0, jd.mine]);
  SKEW += 1801e3; const s1 = await state(G3); ck(s1.cards.filter(x => x === 'todo').length === 1 && s1.todo, 'S64-01 그 예약이 시작되면 위임받은 사람의 동기화에서 요청 카드 한 장', s1);
  await call(H1, 'POST', 'apv/deleg', { to: '' }); const G4 = await mk('연장 겹침: 새 위임 없음'); r = await race(() => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 60e3 }), async () => [200], 1); s0 = await state(G4);
  ck(r.n1 === 1 && r.n2 === 1 && s0.cards.length === 0 && !s0.todo, 'S64-01 새 위임이 없으면 예전대로 거둠(열린 카드 없음)', [r, s0]);
  /* (마) 시작 시각은 지났지만 위임받은 사람이 아직 동기화하지 않은 예약(알림 전)에서 문서를 올림 → 대리인 카드가 바로 한 장(넣자마자 거두지 않음) */
  await call(H1, 'POST', 'apv/deleg', { to: '' }); await call(H1, 'POST', 'apv/deleg', { to: P1.id, from: Date.now() + 600e3, until: Date.now() + 3600e3 }); SKEW += 601e3; const G5 = await mk('알림 전 예약'); const oc5 = openCards(P1, H1, G5), s5 = await state(G5);
  ck(oc5.length === 1 && oc5[0].c.st === 'todo' && s5.cards.length === 1 && s5.cards[0] === 'todo' && s5.todo, 'S64-01 시작됐지만 아직 알리지 않은 예약 위임에서 문서를 올리면 대리인 카드가 바로 한 장 · 동기화 뒤에도 한 장', [oc5.map(x => x.c.st), s5]);
  await call(H1, 'POST', 'apv/deleg', { to: '' }); for (const id of [G1, G2, G3, G4, G5]) if (id) await act(H1, id, 'ok'); }
/* 10-8. GPT 65차 조치(3.45.6) — 대리인 변경 · 해제가 겹쳐도 마지막에 저장된 위임의 대리인 카드만 열려 있음 */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
{ const mk = async ttl => (await draft(A1, 'f_exp', ttl, { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [H1.id] }]))[1].id, todoHas = async (U, id) => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === id);
  /* 멈추는 곳: 「읽기는 끝났고 아직 쓰지 않은」 지점. 3.45.5까지의 서버는 쓰기 전에 지금의 대리인을 읽어 두었으므로 그 읽기 직후, 3.45.6부터는 그 읽기가 없어 로그인 확인 직후 */
  const SESS = fs.readFileSync(FN, 'utf8').includes('SELECT to_uid FROM apv_deleg WHERE uid=?') ? /SELECT to_uid FROM apv_deleg WHERE uid=\?/ : /FROM sessions s JOIN users u/;
  const st2 = async (U, id) => { await call(U, 'GET', 'sync?ev=0&cv='); return { cards: openCards(U, H1, id).map(x => x.c.st), todo: await todoHas(U, id) }; }, mine = async () => (await call(H1, 'GET', 'apv/deleg'))[1].mine;
  const R1 = await mkUser('r1', '둘째 대리인', '재무팀'); await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* (1) 위임 없음 → 「P1 지정」이 쓰기 전에 멈춘 사이 「R1 지정」이 저장 · 카드 발송까지 끝남 → P1 지정 재개 */
  const M1 = await mk('대리인 겹침 1'); let hit = 0, r2 = null;
  HOOKA = { re: SESS, fn: async () => { HOOKA = null; hit++; r2 = await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); HOOKA = null;
  { const p = await st2(P1, M1), q = await st2(R1, M1), m = await mine();
    ck(hit === 1 && st === 200 && r2[0] === 200 && m && m.to === P1.id && p.cards.length === 1 && p.cards[0] === 'todo' && p.todo && !q.cards.includes('todo') && q.cards.length === 1 && !q.todo, 'S65-01 (1) P1 지정이 쓰기 전에 R1 지정이 끝남 → 최종 위임 P1에게만 열린 카드 한 장, R1의 카드는 닫힘 · 결재함에도 없음(동기화 뒤에도)', [hit, st, r2 && r2[0], m, p, q]); }
  /* (2) P1에게 위임 중 → 「해제」가 쓰기 전에 멈춘 사이 「R1로 변경」이 저장 · 카드 발송까지 끝남 → 해제 재개 */
  hit = 0; r2 = null; HOOKA = { re: SESS, fn: async () => { HOOKA = null; hit++; r2 = await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: '' }); HOOKA = null;
  { const p = await st2(P1, M1), q = await st2(R1, M1), m = await mine();
    ck(hit === 1 && st === 200 && r2[0] === 200 && !m && !p.cards.includes('todo') && !q.cards.includes('todo') && !p.todo && !q.todo && await todoHas(H1, M1), 'S65-01 (2) 해제가 쓰기 전에 R1로 변경이 끝남 → 위임 없음 · 두 대리인 모두 열린 카드 없음 · 맡긴 사람은 그대로 처리 가능', [hit, st, r2 && r2[0], m, p, q]); }
  /* (3) 반대 순서: 「R1 지정」이 쓰기 전에 「P1 지정」이 끝남 → 마지막에 쓴 R1만 */
  hit = 0; r2 = null; HOOKA = { re: SESS, fn: async () => { HOOKA = null; hit++; r2 = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); } }; [st, j] = await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); HOOKA = null;
  { const p = await st2(P1, M1), q = await st2(R1, M1), m = await mine();
    ck(hit === 1 && m && m.to === R1.id && q.cards.filter(x => x === 'todo').length === 1 && q.todo && !p.cards.includes('todo') && !p.todo, 'S65-01 (3) 순서를 바꿔도 마지막에 저장된 대리인(R1)에게만 열린 카드 한 장', [hit, m, p, q]); }
  /* (4) 겹치지 않는 보통 순서: R1 → P1로 변경 → 해제 */
  [st] = await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); const a1 = [await st2(P1, M1), await st2(R1, M1)]; await call(H1, 'POST', 'apv/deleg', { to: '' }); const a2 = [await st2(P1, M1), await st2(R1, M1)];
  ck(a1[0].cards.filter(x => x === 'todo').length === 1 && a1[0].todo && !a1[1].cards.includes('todo') && !a1[1].todo && !a2[0].cards.includes('todo') && !a2[1].cards.includes('todo'), 'S65-01 (4) 보통 순서의 대리인 변경 · 해제는 예전대로(바뀐 사람에게만 한 장 → 해제하면 모두 닫힘)', [a1, a2]);
  /* (5) 맡긴 사람 삭제가 겹침: 관리자의 삭제 요청이 쓰기 전에 그 사람이 대리인을 바꿈 → 삭제 뒤 어느 대리인에게도 열린 카드 없음 */
  const Z1 = await mkUser('z1', '삭제될 결재자', '재무팀'); [st, j] = await draft(A1, 'f_exp', '삭제 겹침', { amt: 2000000, use: 'x' }, [{ kind: 'apv', uids: [Z1.id] }]); const M2 = j.id; await call(Z1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 });
  const zc = (U) => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND del=0 AND ckey=?`).all('a:' + U.id, `apv:${M2}:1:d:${Z1.id}`).map(r => JSON.parse(r.card).st);
  hit = 0; HOOKA = { re: SESS, fn: async () => { HOOKA = null; hit++; await call(Z1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); } }; [st] = await call(AD, 'POST', `admin/users/${Z1.id}/del`); HOOKA = null; await call(P1, 'GET', 'sync?ev=0&cv='); await call(R1, 'GET', 'sync?ev=0&cv=');
  ck(hit === 1 && st === 200 && !!M2 && !zc(P1).includes('todo') && !zc(R1).includes('todo') && zc(R1).length === 1 && !(await todoHas(R1, M2)) && !(await todoHas(P1, M2)), 'S65-01 (5) 맡긴 사람 삭제가 쓰기 전에 그 사람이 대리인을 바꿈 → 삭제 뒤 두 대리인 모두 열린 카드 없음', [hit, st, zc(P1), zc(R1)]);
  /* (6) ~ (8) 멈추는 곳을 바꿈: 저장 뒤 · 정리 전 / 정리 뒤 · 카드 넣기 전 / 카드 넣은 뒤 · 다시 확인 전 */
  const SWEEP = /SELECT d\.id, d\.cur FROM apv_docs d JOIN apv_acts a|FROM apv_acts a JOIN apv_docs d ON d\.id=a\.doc JOIN msgs m/, WQ = /SELECT d\.\* FROM apv_docs d JOIN apv_acts a ON a\.doc=d\.id AND a\.no=d\.cur WHERE d\.st='run' AND a\.uid=\? AND a\.st='wait' AND d\.by_uid<>\?/, RCK = /UPDATE msgs SET (del=1|card=\?)[\s\S]*card LIKE/;
  const both = async () => ({ p: await st2(P1, M1), r: await st2(R1, M1), m: await mine() }), open1 = x => x.cards.filter(c => c === 'todo').length === 1 && x.todo, none = x => !x.cards.includes('todo') && !x.todo;
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  hit = 0; HOOK = { re: SWEEP, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); } }; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); HOOK = null; let b6 = await both();
  ck(hit === 1 && b6.m && b6.m.to === R1.id && open1(b6.r) && none(b6.p), 'S65-01 (6) P1 지정이 저장 뒤 · 정리 전에 멈춘 사이 R1 지정이 끝남 → 마지막에 저장된 R1에게만 한 장', [hit, b6]);
  hit = 0; HOOK = { re: WQ, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: '' }); } }; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); HOOK = null; b6 = await both();
  ck(hit === 1 && !b6.m && none(b6.p) && none(b6.r), 'S65-01 (7) P1 지정이 정리 뒤 · 카드 넣기 전에 멈춘 사이 해제가 끝남 → 위임 없음 · 열린 카드 없음', [hit, b6]);
  hit = 0; HOOK = { re: RCK, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); } }; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); HOOK = null; b6 = await both();
  ck(hit === 1 && b6.m && b6.m.to === R1.id && open1(b6.r) && none(b6.p), 'S65-01 (8) P1 지정이 카드를 넣은 뒤 · 다시 확인 전에 멈춘 사이 R1 지정이 끝남 → R1에게만 한 장, P1의 카드는 닫힘', [hit, b6]);
  /* (9) 세 대리인이 연달아: P1 지정(정리 전에 멈춤) 안에서 R1 지정, 그 뒤 다시 P1 → 마지막 P1 */
  const S1 = await mkUser('s1', '셋째 대리인', '재무팀'); await call(H1, 'POST', 'apv/deleg', { to: '' });
  hit = 0; HOOK = { re: SWEEP, fn: async () => { HOOK = null; hit++; await call(H1, 'POST', 'apv/deleg', { to: R1.id, until: Date.now() + 3600e3 }); await call(H1, 'POST', 'apv/deleg', { to: S1.id, until: Date.now() + 3600e3 }); } }; await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); HOOK = null; b6 = await both(); const s9 = await st2(S1, M1);
  ck(hit === 1 && b6.m && b6.m.to === S1.id && open1(s9) && none(b6.p) && none(b6.r), 'S65-01 (9) 세 대리인이 겹침(P1 지정 중 R1 → S1 지정이 끝남) → 마지막에 저장된 S1에게만 한 장', [hit, b6, s9]);
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  if (M2) await wd(A1, M2); await act(H1, M1, 'ok'); }
/* 10-9. GPT 66차 조치(3.45.7) */
SKEW += 61 * 60e3; await call(AD, 'GET', 'sync?ev=0&cv=');
{ const mk = async (ttl, line) => (await draft(A1, 'f_exp', ttl, { amt: 2000000, use: 'x' }, line || [{ kind: 'apv', uids: [H1.id] }]))[1].id, todoHas = async (U, id) => (await call(U, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === id);
  const raw = (U, id) => sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0 AND ckey LIKE ?`).all('a:' + U.id, `apv:${id}:%`).filter(r => !r.ckey.endsWith(':end')).map(r => JSON.parse(r.card).st);   // 화면을 거치지 않고 저장된 카드 상태만(채널을 열면 맞춰 주므로)
  const dgOn = () => call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }), dgOff = () => call(H1, 'POST', 'apv/deleg', { to: '' });
  await dgOff();
  /* S66-01 위임 해제 정리가 카드를 읽은 뒤 · 닫기 전에 승인 · 반려 · 회수 · 단계 넘김이 끝나면, 그 결과로 닫힌 카드 상태를 덮지 않음 */
  { const PAUSE = /FROM apv_acts a JOIN apv_docs d ON d\.id=a\.doc JOIN msgs m/, got = [];
    for (const [nm, fn, want, line] of [['승인', id => act(H1, id, 'ok'), 'ok'], ['반려', id => act(H1, id, 'rej', '사유'), 'rej'], ['회수', id => wd(A1, id), 'wd'], ['다음 단계로', id => act(H1, id, 'ok'), 'ok', [{ kind: 'apv', uids: [H1.id] }, { kind: 'apv', uids: [T1.id] }]]]) {
      await dgOn(); const id = await mk('정리 겹침: ' + nm, line), c0 = raw(P1, id); let hit = 0, s2 = 0, mid = [];
      HOOKA = { re: PAUSE, fn: async () => { HOOKA = null; hit++; [s2] = await fn(id); mid = raw(P1, id); } }; const [s1] = await dgOff(); HOOKA = null; const c1 = raw(P1, id);
      got.push(hit === 1 && s1 === 200 && s2 === 200 && c0.length === 1 && c0[0] === 'todo' && mid[0] === want && c1.length === 1 && c1[0] === want ? 1 : [nm, hit, s1, s2, c0, mid, c1]); if (line) await act(T1, id, 'ok'); }
    ck(got.every(x => x === 1), 'S66-01 해제 정리가 카드를 읽은 뒤 · 닫기 전에 승인 · 반려 · 회수 · 다음 단계로 넘김이 끝남 → 대리 카드가 그 결과(ok · rej · wd · ok)로 남음(skip으로 덮지 않음)', got.filter(x => x !== 1)); }
  /* S66-02 문서 처리는 저장됐는데 카드 갱신이 실패한 경우 */
  const UPD = /UPDATE msgs SET card=/;
  /* (가) 한 번만 실패: 바로 다시 해서 닫힘 — 요청은 200 */
  await dgOn(); const W1 = await mk('카드 실패: 한 번'); FAILQ = { re: UPD, n: 1 }; [st, j] = await wd(A1, W1); const f1 = FAILQ.hit || 0; FAILQ = null; FAILB = null;
  ck(st === 200 && f1 === 1 && j.doc.st === 'wd' && raw(P1, W1).join() === 'wd' && raw(H1, W1).join() === 'wd', 'S66-02 회수 중 카드 갱신이 한 번 실패 → 요청은 200, 바로 다시 해서 본인 · 대리 카드 모두 닫힘(wd)', [st, f1, raw(P1, W1), raw(H1, W1)]);
  /* (나) 계속 실패해 열린 카드가 남음 → 위임 해제로 대리 카드 정리, 맡긴 사람이 알림 채널을 열면 본인 카드 정리 */
  const W2 = await mk('카드 실패: 해제로 복구'), V1 = await mk('유효한 대기 문서'); FAILQ = { re: UPD, n: 99 }; FAILB = { re: UPD, n: 99 }; [st, j] = await wd(A1, W2); const f2 = FAILQ.hit || 0; FAILQ = null; FAILB = null; const stale = [raw(P1, W2).join(), raw(H1, W2).join()], [s409] = [(await call(P1, 'GET', 'apv/docs?box=todo'))[1].docs.some(d => d.id === W2)];
  ck(st === 200 && f2 >= 2 && j.doc.st === 'wd' && stale[0] === 'todo' && stale[1] === 'todo' && !s409, 'S66-02 카드 갱신이 계속 실패해도 회수는 200으로 끝남(문서 wd · 결재함에서 빠짐) — 카드만 열린 채 남음', [st, f2, stale]);
  await dgOff(); const a1 = [raw(P1, W2).join(), raw(P1, V1).join(), raw(H1, V1).join()]; const hc = await cardsOf(H1, W2), a2 = raw(H1, W2).join();
  ck(a1[0] === 'wd' && a1[1] === 'skip' && a1[2] === 'todo' && hc[0].st === 'wd' && a2 === 'wd', 'S66-02 위임 해제 → 끝난 문서의 열린 대리 카드가 닫힘(wd) · 유효한 대기 문서의 본인 카드는 그대로. 맡긴 사람이 알림 채널을 열면 본인 카드도 닫혀 보임', [a1, hc.map(c => c.st), a2]);
  /* (다) 열린 카드가 남은 뒤 회수를 다시 시도(409) → 그 문서의 카드가 정리됨 */
  await dgOn(); const W3 = await mk('카드 실패: 다시 시도'); FAILQ = { re: UPD, n: 99 }; FAILB = { re: UPD, n: 99 }; await wd(A1, W3); FAILQ = null; FAILB = null; const b0 = [raw(P1, W3).join(), raw(H1, W3).join()]; const [s3] = await wd(A1, W3), b1 = [raw(P1, W3).join(), raw(H1, W3).join()];
  ck(b0.join() === 'todo,todo' && s3 === 409 && b1.join() === 'wd,wd', 'S66-02 회수를 다시 시도하면 409(이미 끝남)이지만 그 문서의 열린 카드는 닫힘', [b0, s3, b1]);
  /* (라) 병렬(한 명만 처리) 단계에서 동료가 승인해 문서가 끝남 — 카드 갱신 실패 → 대리인이 알림 채널을 열면 닫혀 보이고, 유효한 대기 카드는 그대로 */
  const W4 = await mk('카드 실패: 동료 승인', [{ kind: 'apv', rule: 'any', uids: [H1.id, T1.id] }]); const p0 = [raw(P1, W4).join(), raw(P1, V1).join()]; FAILQ = { re: UPD, n: 99 }; FAILB = { re: UPD, n: 99 }; [st, j] = await act(T1, W4, 'ok'); FAILQ = null; FAILB = null; const p1 = raw(P1, W4).join(), pc = await cardsOf(P1, W4), pv = await cardsOf(P1, V1), p2 = [raw(P1, W4).join(), raw(P1, V1).join()];
  ck(p0.join() === 'todo,todo' && st === 200 && j.doc.st === 'done' && p1 === 'todo' && pc[0].st === 'skip' && pv[0].st === 'todo' && p2.join() === 'skip,todo' && await todoHas(P1, V1) && !(await todoHas(P1, W4)), 'S66-02 동료 승인으로 끝난 문서의 대리 카드(갱신 실패로 열려 남음) → 대리인이 알림 채널을 열면 닫힘 · 유효한 대기 문서의 대리 카드는 열린 채 그대로', [p0, st, p1, pc.map(c => c.st), pv.map(c => c.st), p2]);
  /* (마) 다음 단계로 넘어간 문서: 이전 단계의 열린 카드 → 누가 문서를 열면 닫힘, 지금 단계 카드는 그대로 */
  const W5 = await mk('카드 실패: 단계 넘김', [{ kind: 'apv', uids: [H1.id] }, { kind: 'apv', uids: [T1.id] }]); FAILQ = { re: UPD, n: 99 }; FAILB = { re: UPD, n: 99 }; [st, j] = await act(H1, W5, 'ok'); FAILQ = null; FAILB = null; const q0 = [raw(P1, W5).join(), raw(H1, W5).join(), raw(T1, W5).join()]; await call(A1, 'GET', 'apv/docs/' + W5); const q1 = [raw(P1, W5).join(), raw(H1, W5).join(), raw(T1, W5).join()];
  ck(st === 200 && j.doc.cur === 2 && q0.join() === 'todo,todo,todo' && q1.join() === 'ok,ok,todo', 'S66-02 다음 단계로 넘어간 문서: 이전 단계의 열린 카드(본인 · 대리)는 문서를 열 때 처리 결과(ok)로 닫히고, 지금 단계 결재자의 카드는 그대로', [st, q0, q1]);
  /* (바) 대리인이 끝난 문서의 열린 카드에서 「승인」 · 「문서 열기」를 누름 → 404(읽을 수 없음)이지만 그 카드는 닫힘. 문서 내용은 돌려주지 않음 */
  const W6 = await mk('카드 실패: 대리인이 누름'), W7 = await mk('카드 실패: 대리인이 엶'); FAILQ = { re: UPD, n: 99 }; FAILB = { re: UPD, n: 99 }; await wd(A1, W6); await wd(A1, W7); FAILQ = null; FAILB = null; const g0 = [raw(P1, W6).join(), raw(P1, W7).join()];
  const [g1, gj1] = await act(P1, W6, 'ok', '', H1.id), [g2, gj2] = await call(P1, 'GET', 'apv/docs/' + W7), g3 = [raw(P1, W6).join(), raw(P1, W7).join()];
  ck(g0.join() === 'todo,todo' && g1 === 404 && g2 === 404 && !gj1.doc && !gj2.doc && g3.join() === 'wd,wd', 'S66-02 대리인이 끝난 문서의 열린 카드에서 승인 · 문서 열기를 누르면 404이지만 그 카드는 닫힘(문서 내용은 주지 않음)', [g0, g1, g2, g3]);
  await dgOff(); await act(T1, W5, 'ok'); await act(H1, V1, 'ok'); }
/* 10-10. 3.45.8: 별도 검수 67차 조치 */
{ const A8 = await mkUser('a8', '기안자 8', '영업기획팀'), N8 = await mkUser('n8', '무관한 직원 8', '재무팀');
  const mk = async (ttl, line) => (await draft(A8, 'f_exp', ttl, { amt: 2000000, use: 'x' }, line || [{ kind: 'apv', uids: [H1.id] }]))[1].id;
  const raw = (U, id) => sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0 AND ckey LIKE ?`).all('a:' + U.id, `apv:${id}:%`).filter(r => !r.ckey.endsWith(':end')).map(r => JSON.parse(r.card).st);
  const card = (U, id) => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND del=0 AND ckey=?`).all('a:' + U.id, `apv:${id}:1`).map(r => JSON.parse(r.card))[0];
  const two = [{ kind: 'apv', uids: [H1.id] }, { kind: 'apv', uids: [T1.id] }], UPD8 = /UPDATE msgs SET card=/, ROWS = /SELECT id, ch, card, ckey FROM msgs WHERE del=0 AND ckey>=|SELECT m\.\* FROM msgs m WHERE/, CLOSE = /UPDATE msgs SET card=\?/;
  await call(H1, 'POST', 'apv/deleg', { to: '' });
  /* S67-01: 정리가 카드를 읽은 뒤 · 닫기 전에 승인 · 반려 · 회수가 상태를 저장하고 자기 카드를 닫기 직전이면 → 정리가 닫는 모양은 그 순간의 결과(ok · rej · wd) */
  const r1 = [];
  for (const [nm, trig, fn, want] of [['문서 열기 × 승인', id => call(A8, 'GET', 'apv/docs/' + id), id => act(H1, id, 'ok'), 'ok'], ['문서 열기 × 반려', id => call(A8, 'GET', 'apv/docs/' + id), id => act(H1, id, 'rej', '사유'), 'rej'],
    ['결재자 알림 채널 × 회수', id => call(H1, 'GET', 'chans/' + encodeURIComponent('a:' + H1.id) + '/msgs'), id => wd(A8, id), 'wd'], ['권한 없는 사람의 404 × 승인', id => call(N8, 'GET', 'apv/docs/' + id), id => act(H1, id, 'ok'), 'ok']]) {
    const id = await mk('모양 겹침: ' + nm); let hit = 0, ap = null, reached, gate; const rp = new Promise(r => { reached = r; }), gp = new Promise(r => { gate = r; });
    HOOKBT = { re: /^UPDATE msgs SET card=/, fn: async () => { hit++; HOOK = { re: CLOSE, fn: async () => { HOOK = null; reached(); await gp; } }; ap = fn(id); await Promise.race([rp, ap.then(() => 0)]); } };   // 정리가 닫는 묶음을 실행하기 직전에, 처리가 상태를 저장하고 자기 카드를 닫기 직전까지 감
    const [s1] = await trig(id); HOOKBT = null; gate(); const [s2] = ap ? await ap : [0]; HOOK = null; const c = raw(H1, id).join();
    r1.push(hit === 1 && s2 === 200 && [200, 404].includes(s1) && c === want ? 1 : [nm, hit, s1, s2, c]); }
  ck(r1.every(x => x === 1), 'S67-01 정리가 읽은 뒤 끝난 승인 · 반려 · 회수: 카드가 「다른 사람이 처리」가 아니라 실제 결과(ok · rej · wd)로 닫힘', r1.filter(x => x !== 1));
  /* S67-02: 카드 쓰기가 계속 실패해 앞 단계 카드가 열려 남은 진행 중 문서 → 다시 누름(403) · 회수 시도(409)가 그 카드를 닫음 */
  let id = await mk('다시 누름', two); FAILQ = { re: UPD8, n: 999 }; FAILB = { re: UPD8, n: 999 }; let [a0] = await act(H1, id, 'ok'); FAILQ = null; FAILB = null; const c0 = raw(H1, id).join(); let [a1, ja1] = await act(H1, id, 'ok');
  ck(a0 === 200 && c0 === 'todo' && a1 === 403 && raw(H1, id).join() === 'ok', 'S67-02 단계가 넘어간 문서의 남은 카드: 「승인」을 다시 누르면(403) 닫힘', [a0, c0, a1, ja1.err, raw(H1, id)]); await act(T1, id, 'ok');
  id = await mk('회수 시도', two); FAILQ = { re: UPD8, n: 999 }; FAILB = { re: UPD8, n: 999 }; await act(H1, id, 'ok'); FAILQ = null; FAILB = null; const d0 = raw(H1, id).join(); const [w1] = await wd(A8, id);
  ck(d0 === 'todo' && w1 === 409 && raw(H1, id).join() === 'ok', 'S67-02 기안자의 회수 시도(409 — 처리가 시작됨)도 남은 카드를 닫음', [d0, w1, raw(H1, id)]); await act(T1, id, 'ok');
  id = await mk('성공 처리', two); FAILQ = { re: UPD8, n: 2 }; await act(H1, id, 'ok'); FAILQ = null; ck(raw(H1, id).join() === 'ok', 'S67-02 묶음 밖 카드 쓰기가 두 번 실패해도, 처리에 성공한 요청 안에서 남은 카드를 닫음', raw(H1, id)); await act(T1, id, 'ok');
  /* 카드의 단계 번호: 요청 카드에 sn, 지나간 단계 번호로 보낸 처리는 409 — 다음 단계의 대신 처리로 반영되지 않음 */
  await call(T1, 'POST', 'apv/deleg', { to: H1.id, until: Date.now() + 3600e3 }); id = await mk('단계 번호', two); const k1 = card(H1, id);
  FAILQ = { re: UPD8, n: 999 }; FAILB = { re: UPD8, n: 999 }; await act(H1, id, 'ok'); FAILQ = null; FAILB = null; const [n1, jn1] = await call(H1, 'POST', `apv/docs/${id}/act`, { act: 'ok', memo: '', as: '', no: 1 });
  const [, jd] = await call(A8, 'GET', 'apv/docs/' + id);
  ck(k1 && k1.sn === 1 && n1 === 409 && jd.doc.st === 'run' && jd.doc.cur === 2 && raw(H1, id).join() === 'ok,todo', '카드에 단계 번호(sn) · 지나간 단계 번호의 「승인」은 409이고 다음 단계의 대신 처리로 반영되지 않음(남은 카드는 닫힘)', [k1 && k1.sn, n1, jn1.err, jd.doc && [jd.doc.st, jd.doc.cur], raw(H1, id)]);
  const [n2] = await call(H1, 'POST', `apv/docs/${id}/act`, { act: 'ok', memo: '', as: T1.id, no: 2 }), [, jd2] = await call(A8, 'GET', 'apv/docs/' + id);
  ck(n2 === 200 && jd2.doc.st === 'done', '지금 단계 번호(2)로 보낸 대신 처리는 그대로 반영', [n2, jd2.doc && jd2.doc.st]); await call(T1, 'POST', 'apv/deleg', { to: '' });
  /* S67-03: 위임 해제의 DB 호출 수가 문서 수와 상관없음 */
  const cnt = async n => { const tt = Date.now(); for (let i = 0; i < n; i++) { const x = 'zz8_' + i; sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, st, cur, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(x, 'Z-' + i, 'f_exp', '지출', '호출 수 ' + i, '{}', '{}', 'zz8_by', 'done', 1, tt, tt); sq.prepare(`INSERT INTO apv_steps(doc, no, kind, rule) VALUES(?,?,?,?)`).run(x, 1, 'apv', 'all'); sq.prepare(`INSERT INTO apv_acts(doc, no, uid, st, act_uid, t) VALUES(?,?,?,?,?,?)`).run(x, 1, H1.id, 'ok', H1.id, tt); } await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); let q = 0; const P0 = GDB.prepare; GDB.prepare = sql => { q++; return P0(sql); }; await call(H1, 'POST', 'apv/deleg', { to: '' }); GDB.prepare = P0; return q; };
  const q0 = await cnt(0), q1 = await cnt(300);
  ck(q1 === q0, 'S67-03 위임 해제의 DB 호출 수가 최근 문서 300건이 늘어도 같음', [q0, q1]);
  /* S67-04: 정리 · 카드 넣기가 실패해도 요청 · 기록은 끝까지, 빠진 카드는 문서를 열 때 다시 생김 */
  await call(H1, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); id = await mk('해제 정리 실패');
  const au = a => sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act=?`).get(a).n; let a2 = au('apv_deleg'); FAILB = { re: UPD8, n: 999 }; let [x1] = await call(H1, 'POST', 'apv/deleg', { to: '' }); FAILB = null;
  const left = raw(P1, id).join(); await call(P1, 'GET', 'chans/' + encodeURIComponent('a:' + P1.id) + '/msgs');
  ck(x1 === 200 && au('apv_deleg') === a2 + 1 && left === 'todo' && raw(P1, id).join() === 'skip', 'S67-04 해제 정리가 계속 실패해도 200 · 기록 남음 · 남은 대리 카드는 대리인이 알림 채널을 열면 닫힘', [x1, au('apv_deleg') - a2, left, raw(P1, id)]); await wd(A8, id);
  const Z = await mkUser('z8', '삭제될 결재자 8', '재무팀'); await call(Z, 'POST', 'apv/deleg', { to: P1.id, until: Date.now() + 3600e3 }); id = await mk('삭제 정리 실패', [{ kind: 'apv', uids: [Z.id] }]);
  a2 = au('user_del'); FAILB = { re: UPD8, n: 999 }; [x1] = await call(AD, 'POST', `admin/users/${Z.id}/del`); FAILB = null;
  ck(x1 === 200 && au('user_del') === a2 + 1, 'S67-04 맡긴 사람 삭제의 정리가 실패해도 200 · 기록 남음', [x1, au('user_del') - a2]); await wd(A8, id);
  id = await mk('다음 단계 카드 실패', two); FAILQ = { re: /INSERT INTO msgs/, n: 2 }; [x1] = await act(H1, id, 'ok'); FAILQ = null; const miss = raw(T1, id).join();
  const [, jt] = await call(T1, 'GET', 'apv/docs?box=todo'), [x2] = await call(T1, 'GET', 'apv/docs/' + id);
  ck(x1 === 200 && miss === '' && jt.docs.some(d => d.id === id) && x2 === 200 && raw(T1, id).join() === 'todo', 'S67-04 다음 단계 요청 카드 넣기가 실패해도 200 · 결재함에 있고, 문서를 열면 카드가 다시 생김', [x1, miss, x2, raw(T1, id)]);
  await act(T1, id, 'ok'); await call(H1, 'POST', 'apv/deleg', { to: '' });
  const [x3] = await call(T1, 'GET', 'apv/docs/' + id); ck(x3 === 200 && raw(T1, id).join() === 'ok', '끝난 뒤 다시 열어도 카드가 더 생기지 않음', raw(T1, id));
}
/* 11. 시연 자료: 가상 직원이 몇 초 뒤 스스로 처리 */
[st] = await call(AD, 'POST', 'admin/seed'); ck(st === 200, '시연 자료 넣기', st);
[st, j] = await call(AD, 'GET', 'apv/docs?box=todo'); ck(j.docs.length === 1 && j.docs[0].fnm === '단체 특가 운임', '시연: 관리자가 합의할 문서 1건', j.docs && j.docs.map(d => d.ttl));
[st, j] = await call(AD, 'GET', 'apv/docs?box=ref'); const [, jm] = await call(AD, 'GET', 'apv/docs?box=mine'); ck(j.docs.length === 1 && jm.docs.some(d => d.st === 'done'), '시연: 참조 문서 1건 · 내가 올려 승인된 문서');
[st, j] = await draft(AD, 'f_leave', '시연 휴가', LV); const D13 = j.id; ck(st === 200 && j.doc.steps.length >= 1, '시연: 관리자 기안(결재자는 가상 직원)', [st, j.err]);
await new Promise(r => setTimeout(r, 4500)); await Promise.all(pend.splice(0)); await new Promise(r => setTimeout(r, 4500)); await Promise.all(pend.splice(0));
[st, j] = await call(AD, 'GET', 'apv/docs/' + D13); ck(j.doc.st === 'done', '시연: 가상 결재자가 몇 초 뒤 승인 → 완료', j.doc && [j.doc.st, j.doc.cur]);
[st] = await call(AD, 'POST', 'admin/unseed'); [st, j] = await call(AD, 'GET', 'apv/docs?box=mine'); ck(st === 200 && !j.docs.some(d => d.id === D13), '시연 자료 지우기 → 가상 직원이 들어 있던 문서도 함께 지움', j.docs && j.docs.length);
[st, j] = await call(A1, 'GET', 'apv/docs/' + D2); ck(st === 200 && j.doc.st === 'done', '실제 직원끼리의 문서는 그대로', st);

/* 3.80.2: 사용자 부서는 조직도에 있는 부서만 */
{ sq.prepare(`INSERT OR IGNORE INTO depts(nm, hq, ord, u) VALUES('조직팀', '', 98, 1)`).run();
  const [a1, aj1] = await call(AD, 'POST', 'admin/users', { lid: 'dp1', nm: '부서시험', dept: '없는팀X' }), [a2, aj2] = await call(AD, 'POST', 'admin/users', { lid: 'dp2', nm: '부서시험2', dept: '조직팀' }), [a3] = await call(AD, 'POST', 'admin/users', { lid: 'dp3', nm: '부서없음' });
  sq.prepare(`UPDATE users SET dept='옛팀X' WHERE id=?`).run(aj2.id); const [e1] = await call(AD, 'POST', `admin/users/${aj2.id}`, { nm: '이름만바꿈', dept: '옛팀X' }), [e2, ej2] = await call(AD, 'POST', `admin/users/${aj2.id}`, { dept: '또없는팀' }), [e3] = await call(AD, 'POST', `admin/users/${aj2.id}`, { dept: '조직팀' });
  ck(a1 === 400 && /조직도에 없습니다/.test(aj1.err) && a2 === 200 && a3 === 200 && e1 === 200 && e2 === 400 && /조직도/.test(ej2.err) && e3 === 200, '3.80.2 사용자 등록 · 수정: 조직도에 없는 부서 거절 · 부서 비움 허용 · 옛 부서를 그대로 두면 다른 값 수정 가능', [a1, aj1.err, a2, a3, e1, e2, e3]); }
/* 3.81.0: 업무 감사 기록 */
{ const AU2 = await mkUser('au2', '관리자둘', '조직팀', 'A'), T0 = Date.UTC(2031, 0, 10, 3, 0, 0), ins = (t, act, tgt, uid) => sq.prepare(`INSERT INTO audit(t, uid, act, tgt, ip_h, ua) VALUES(?,?,?,?,?,?)`).run(t, uid, act, tgt, 'abcdef0123456789', 'test-ua');
  ins(T0, 'pay_ok', 'run-ZQX 확정', A1.id); ins(T0 + 1000, 'hr_export', '인사 기록 ZQX', A1.id); ins(T0 + 2000, 'apv_ok', 'ZQX 문서', T1.id); ins(Date.UTC(2031, 0, 11, 16, 0, 0), 'login', 'ZQX 다음날', A1.id);
  const g = (U, qs) => call(U, 'GET', 'admin/audit?' + qs), has = (j, a) => (j.rows || []).some(r => r.act === a && /ZQX/.test(r.tgt));
  const [m1, mj1] = await g(AD, 'k=all&q=ZQX'), [m2] = await g(AD, 'k=pay'), [n1, nj1] = await g(AU2, 'k=all&q=ZQX'), [n2, nj2] = await g(AU2, 'k=pay'), [n3, nj3] = await g(AU2, 'k=dl&q=ZQX'), [x1] = await g(A1, 'k=all');
  ck(m1 === 200 && has(mj1, 'pay_ok') && mj1.pay === 1 && m2 === 200 && n1 === 200 && !has(nj1, 'pay_ok') && has(nj1, 'hr_export') && has(nj1, 'apv_ok') && nj1.pay === 0 && n2 === 403 && n3 === 200 && has(nj3, 'hr_export') && !has(nj3, 'apv_ok') && x1 === 404, '3.81.0 감사 기록: 메이커는 급여 기록까지 · 급여 권한 없는 관리자는 급여 기록 빠짐 · 급여 구분 403 · 다운로드 · 출력 구분 · 일반 직원 404', [m1, m2, n1, nj1.pay, n2, nj2.err, n3, x1]);
  const [d1, dj1] = await g(AU2, 'k=all&q=ZQX&from=2031-01-10&to=2031-01-10'), [d2, dj2] = await g(AU2, 'k=all&q=ZQX&from=2031-01-12'), [d3, dj3] = await g(AU2, 'k=all&from=2031-02-30'), [d4] = await g(AU2, 'k=all&from=2031-01-12&to=2031-01-10'), [d5, dj5] = await g(AU2, 'k=zz');
  ck(d1 === 200 && has(dj1, 'hr_export') && !has(dj1, 'login') && d2 === 200 && has(dj2, 'login') && !has(dj2, 'hr_export') && d3 === 400 && d4 === 400 && d5 === 400, '3.81.0 감사 기록: 기간(한국 날짜 — 1/12 01:00 KST는 12일) · 날짜 형식 · 순서 · 구분 검사', [dj1.rows && dj1.rows.map(r => r.act), dj2.rows && dj2.rows.map(r => r.act), d3, d4, d5]);
  const [p1, pj1] = await g(AD, 'k=all&q=ZQX&n=2'), [p2, pj2] = await g(AD, 'k=all&q=ZQX&n=2&before=' + pj1.rows[1].id), [e1, ej1] = await g(AU2, 'k=all&q=ZQX&dl=1'), ex = sq.prepare(`SELECT tgt FROM audit WHERE act='audit_export' ORDER BY id DESC LIMIT 1`).get();
  ck(p1 === 200 && pj1.rows.length === 2 && pj1.more === true && p2 === 200 && pj2.rows.length === 2 && pj2.more === false && pj2.rows.every(r => r.id < pj1.rows[1].id) && e1 === 200 && ej1.rows.length === 3 && ex && / 3건/.test(ex.tgt) && pj1.rows[0].ip.length === 8, '3.81.0 감사 기록: 쪽 넘김(before) · 다운로드는 감사에 남김 · 접속 표시는 앞 8자만', [pj1.rows.length, pj1.more, pj2.rows.length, pj2.more, ej1.rows && ej1.rows.length, ex]); }
/* 3.81.1: W539-02 옛 부서 수정 때 본부 유지 · W539-03 조직 가져오기 본부 */
{ const [, us] = await call(AD, 'GET', 'admin/users'), x = us.users.find(u => u.nm === '이름만바꿈' || u.lid === 'dp2'); sq.prepare(`UPDATE users SET dept='옛팀Y', hq='옛본부Y' WHERE id=?`).run(x.id);
  const [e1] = await call(AD, 'POST', `admin/users/${x.id}`, { nm: '이름만또', dept: '옛팀Y' }), h1 = sq.prepare(`SELECT dept, hq, nm FROM users WHERE id=?`).get(x.id), [e2] = await call(AD, 'POST', `admin/users/${x.id}`, { dept: '' }), h2 = sq.prepare(`SELECT dept, hq FROM users WHERE id=?`).get(x.id);
  ck(e1 === 200 && h1.dept === '옛팀Y' && h1.hq === '옛본부Y' && h1.nm === '이름만또' && e2 === 200 && h2.dept === '' && h2.hq === '', 'W539-02 조직도에서 빠진 옛 부서를 그대로 두고 수정하면 본부도 유지 · 부서를 비우면 본부도 비움', [e1, h1, e2, h2]);
  const [o1, oj1] = await call(AD, 'POST', 'admin/org', { dry: 1, rows: [{ nm: '가져오기1', dept: '테스트팀Q', hq: '' }, { nm: '가져오기2', dept: '테스트팀Q', hq: '공항본부Q' }] }), [o2, oj2] = await call(AD, 'POST', 'admin/org', { dry: 1, rows: [{ nm: '가져오기1', dept: '테스트팀Q', hq: '갑본부' }, { nm: '가져오기2', dept: '테스트팀Q', hq: '을본부' }] }), [o3, oj3] = await call(AD, 'POST', 'admin/org', { rows: [{ nm: '가져오기1', dept: '테스트팀Q', hq: '갑본부' }, { nm: '가져오기2', dept: '테스트팀Q', hq: '을본부' }] });
  ck(o1 === 200 && oj1.add.every(a => /공항본부Q/.test(a.to)) && !oj1.hqErr.length && o2 === 200 && oj2.hqErr.join() === '3' && o3 === 400 && /다른 본부/.test(oj3.err), 'W539-03 조직 가져오기: 같은 부서의 본부를 전체 줄에서 먼저 정함(빈 줄도) · 다른 본부면 그 줄 알림 · 적용 거절', [o1, oj1.add, o2, oj2.hqErr, o3, oj3.err]); }
console.log(`\n== gapi_apv: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
