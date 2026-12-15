// 판 13: 급여 확정(급여 기준 · 달 급여 작업 · 2인 통제 · 명세서 공개 · 정정) — 서버 시험(Node 22+). 실행: node tests/gapi_pay.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_pay_' + process.pid + '.mjs'; const SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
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
/* 사람: 급여 작성 담당 PA(pay 3) · 급여 책임자 PB · PB2(pay 4) · 부서 조회 PV(pay 2, 부서) · 근태 책임자 HM(att 4) · 직원 E1 · E2(달 중간 입사) · 승무원 C1 · 급여 기준 없는 E3 */
const PA = await mkUser('pa', '급여 작성', '재무팀'), PB = await mkUser('pb', '급여 책임자', '재무팀'), PB2 = await mkUser('pb2', '급여 책임자 둘', '재무팀'), PV = await mkUser('pv', '영업 조회', '영업기획팀'), HM = await mkUser('hm', '근태 책임자', '경영지원팀');
const E1 = await mkUser('e1', '직원 하나', '영업기획팀'), E2 = await mkUser('e2', '직원 둘', '영업기획팀'), C1 = await mkUser('c1', '객실 하나', '객실팀'), E3 = await mkUser('e3', '기준 없음', '객실팀');
for (const nm of ['재무팀', '영업기획팀', '객실팀', '경영지원팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '본부', Date.now());
for (const [sys, lvl, U, scope] of [['pay', 3, PA, 'all'], ['pay', 4, PB, 'all'], ['pay', 4, PB2, 'all'], ['pay', 2, PV, 'dept'], ['att', 4, HM, 'all']]) { [st] = await call(MK, 'POST', 'acl', { sys, lvl, wk: 'u', who: U.id, scope }); if (st !== 200) throw new Error('acl ' + sys); }
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, run = id => sq.prepare(`SELECT * FROM pay_runs WHERE id=?`).get(id), slip = (r, U) => { const s = sq.prepare(`SELECT * FROM pay_slips WHERE run=? AND uid=?`).get(r, U.id); return s ? Object.assign(s, JSON.parse(s.data)) : null; }, aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a), lastAud = a => sq.prepare(`SELECT tgt FROM audit WHERE act=? ORDER BY rowid DESC LIMIT 1`).get(a).tgt;
const TZ = 9 * 3600e3, nowD = new Date(Date.now() + TZ), PY = nowD.getUTCMonth() === 0 ? nowD.getUTCFullYear() - 1 : nowD.getUTCFullYear(), PM = nowD.getUTCMonth() === 0 ? 12 : nowD.getUTCMonth(), ym = `${PY}-${String(PM).padStart(2, '0')}`, md = new Date(Date.UTC(PY, PM, 0)).getUTCDate(), ymNext = nowD.toISOString().slice(0, 7), at = (d, h) => Date.UTC(PY, PM - 1, d, h) - TZ, H = 3600e3;
const duty = (U, kind, d, h0, h1, x) => sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, ot, night, hol, src, st, ym, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,'att','done',?,'x',1,1)`).run('d' + Math.random().toString(36).slice(2), U.id, kind, at(d, h0), at(d, h1), (x && x.ft) || 0, (x && x.ot) || 0, (x && x.night) || 0, (x && x.hol) || 0, ym);
duty(E1, 'sh', 3, 9, 20, { ot: 120 }); duty(E1, 'sh', 7, 9, 22, { ot: 240, night: 60 }); duty(E1, 'sh', 8, 9, 18, { hol: 480 }); duty(C1, 'flt', 5, 6, 12, { ft: 4.5 * H }); duty(C1, 'flt', 9, 6, 14, { ft: 6 * H });
sq.prepare(`INSERT INTO hr_emp(uid, join_d, st, u) VALUES(?,?,'on',1)`).run(E2.id, `${ym}-${String(md - 9).padStart(2, '0')}`);   // 그달 끝에서 10일만 재직
const EMP1 = { base: 3000000, allow: [{ k: 'meal', nm: '식대', amt: 200000, nontax: 'meal' }, { k: 'pos', nm: '직책수당', amt: 300000, ord: 1 }], fam: 3, kids: 1 }, EMPC = { base: 2500000, fltRate: 30000, fltGuar: 0 }, EMP2 = { base: 2400000 };
const emp = (U, rows) => call(U, 'POST', 'pay/emp', { rows });

/* 0. 넣은 계산 파일 */
{ const m = /\/\* >>> 넣은 파일: src\/pay_rules\.js[^\n]*\*\/\n([\s\S]*?)\n\/\* <<< 넣은 파일 끝 \*\//.exec(SRC), org = fs.readFileSync(path.join(ROOT, 'src', 'pay_rules.js'), 'utf8').replace(/\n+$/, ''); [st, j] = await call(MK, 'GET', 'cfg'); ck(!!m && m[1] === org && j.ver === 30, '서버에 넣은 급여 계산이 원본(src/pay_rules.js)과 글자까지 같음 · 표 판 23', [!!m, j.ver]); }

/* 1. 설정 · 급여 기준 */
[st, j] = await call(PA, 'GET', 'pay/cfg'); const [s1] = await call(E1, 'GET', 'pay/cfg'), [s2] = await call(PA, 'POST', 'pay/cfg', { set: {} }), [s3] = await call(PB, 'POST', 'pay/cfg', { set: { tax: { per: 1 } } }), [s4] = await call(PB, 'POST', 'pay/cfg', { set: { wage: { monthH: -1 } } }), [s5] = await call(PB, 'POST', 'pay/cfg', { set: { nontax: { meal: 200000 }, flight: { guar: 0 } } });
ck(st === 200 && j.wage.monthH === 209 && j.ins.np.rate > 0 && s1 === 404 && s2 === 404 && s3 === 400 && s4 === 400 && s5 === 200, '설정: 급여 담당만 읽음 · 바꾸기는 책임자 · 세금/보험(법정 값)과 틀린 값은 400', [st, s1, s2, s3, s4, s5]);
[st, j] = await emp(PA, [Object.assign({ uid: E1.id, ym }, EMP1), Object.assign({ uid: C1.id, ym }, EMPC), Object.assign({ uid: E2.id, ym: '2020-01' }, EMP2)]);
{ const bad = []; for (const x of [{ base: -1 }, { base: 1.5 }, { allow: [{ nm: '', amt: 1 }] }, { allow: [{ nm: 'x', amt: 1, nontax: 'zz' }] }, { fam: 0 }, { kids: 5 }, { pct: 90 }, { ym: '2026-13' }, { uid: 'nope' }, { fltGuar: -1 }]) { const [s] = await emp(PA, [Object.assign({ uid: E1.id, ym }, EMP1, x)]); if (s !== 400) bad.push([s, x]); }
  const [sa] = await emp(PV, [Object.assign({ uid: E1.id, ym }, EMP1)]), [sb] = await emp(E1, [Object.assign({ uid: E1.id, ym }, EMP1)]), [sc, jc] = await call(PV, 'GET', 'pay/emp?uid=' + E1.id), [sd] = await call(PV, 'GET', 'pay/emp?uid=' + C1.id), [se] = await call(E1, 'GET', 'pay/emp?uid=' + E1.id);
  ck(st === 200 && j.n === 3 && bad.length === 0 && sa === 400 && sb === 400 && sc === 200 && jc.rows[0].data.base === 3000000 && jc.can.edit === 0 && sd === 404 && se === 404 && n1(`SELECT COUNT(*) n FROM pay_emp`) === 3, '급여 기준: 작성 담당이 넣음 · 틀린 값 10가지 400 · 부서 조회 권한은 자기 부서만 읽고 못 고침 · 본인도 기준은 못 봄', [st, bad, sa, sb, sc, sd, se]); }

/* 2. 달 마감이 먼저 → 작업 만들기 → 계산 */
[st, j] = await call(PA, 'POST', 'pay/runs', { ym }); const [s6] = await call(HM, 'POST', 'wk/close', { ym }), [s7] = await call(E1, 'POST', 'pay/runs', { ym }), [s8] = await call(PA, 'POST', 'pay/runs', { ym, kind: 'fix' }), [s9, j9] = await call(PA, 'POST', 'pay/runs', { ym }), R1 = j9.id, [s10] = await call(PB, 'POST', 'pay/runs', { ym });
ck(st === 409 && /마감/.test(j.err) && s6 === 200 && s7 === 404 && s8 === 409 && s9 === 200 && s10 === 409 && run(R1).st === 'draft' && JSON.parse(run(R1).cfg).wage.monthH === 209, '근무 기록 달 마감 전에는 급여 작업을 만들 수 없음 · 한 달에 정기 작업 하나 · 정정 작업은 확정 뒤에만 · 요율과 설정을 작업에 보관', [st, s6, s7, s8, s9, s10]);
const [s11] = await call(PA, 'POST', `pay/runs/${R1}/req`, { rev: 1 }); [st, j] = await call(PA, 'POST', `pay/runs/${R1}/calc`, { rev: 1 });
{ const P = T.PAYR, cfg = P.config({ ins: P.rates(PY), nontax: { meal: 200000 }, flight: { guar: 0 } }), x1 = P.calc(EMP1, { otH: 6, nightH: 1, holH: 8, fltH: 0, extra: [], ded: [] }, cfg), s1 = slip(R1, E1), s2 = slip(R1, E2), sc = slip(R1, C1);
  ck(s11 === 409 && st === 200 && j.n === 3 && j.rev === 2 && s1.gross === x1.gross && s1.net === x1.net && s1.res.it === x1.it && s1.res.items.find(i => i.k === 'ot').amt === Math.round(3300000 / 209 * 1.5 * 6) && s1.res.nontax === 200000
    && s2.inp.days === 10 && s2.res.items[0].amt === Math.round(2400000 * 10 / md) && sc.res.items.find(i => i.k === 'flt').amt === 30000 * 10.5 && !slip(R1, E3) && run(R1).gross === s1.gross + s2.gross + sc.gross && run(R1).net === s1.net + s2.net + sc.net,
    '계산: 급여 기준이 있는 재직자 3명 — 연장 · 야간 · 휴일은 달 마감 집계에서, 달 중간 입사는 날짜 비례, 승무원은 승무시간 × 단가 · 같은 계산 파일의 결과와 원 단위까지 같음 · 명세서가 없으면 확정 요청 409', [s11, st, j, s1 && s1.gross, x1.gross, s2 && s2.inp, sc && sc.res.items]); }

/* 3. 추가 지급 · 공제 */
const adj = (U, id, body) => call(U, 'POST', `pay/runs/${id}/slip`, body); const g0 = slip(R1, E1).gross, n0 = slip(R1, E1).net;
[st, j] = await adj(PA, R1, { uid: E1.id, rev: 2, extra: [{ nm: '성과급', amt: 500000 }], ded: [{ nm: '사우회비', amt: 10000 }], note: '4분기 성과급' }); const [s12] = await adj(PA, R1, { uid: E1.id, extra: [{ nm: '음수', amt: -5 }] }), [s13] = await adj(PA, R1, { uid: E3.id, extra: [{ nm: 'x', amt: 1 }] }), [s14] = await adj(PV, R1, { uid: E1.id, extra: [] }), [s15] = await adj(PA, R1, { uid: E1.id, rev: 2, extra: [] }), [s16] = await adj(PA, R1, { uid: E1.id, extra: [{ nm: '', amt: 1 }] });
ck(st === 200 && slip(R1, E1).gross === g0 + 500000 && slip(R1, E1).res.other === 10000 && slip(R1, E1).net < n0 + 500000 - 10000 && slip(R1, E1).note === '4분기 성과급' && j.rev === 3 && s12 === 400 && s13 === 409 && s14 === 404 && s15 === 409 && s16 === 400, '추가 지급 · 공제: 그 사람만 다시 계산(성과급에도 세금이 붙음) · 정기 작업에는 음수 불가 · 작업에 없는 사람 409 · 옛 판으로 보내면 409', [st, s12, s13, s14, s15, s16]);
[st, j] = await call(PA, 'POST', `pay/runs/${R1}/calc`, {}); ck(st === 200 && slip(R1, E1).gross === g0 + 500000 && slip(R1, E1).note === '4분기 성과급', '다시 계산해도 손으로 넣은 추가 지급 · 공제는 남음', [st]);

/* 4. 확정 요청 → 확정(2인 통제) */
let rv = run(R1).rev; const [s17] = await call(PB, 'POST', `pay/runs/${R1}/ok`, { rev: rv }); [st] = await call(PB, 'POST', `pay/runs/${R1}/req`, { rev: rv }); rv = run(R1).rev;
const [s18] = await adj(PA, R1, { uid: E1.id, extra: [] }), [s19] = await call(PA, 'POST', `pay/runs/${R1}/calc`, {}), [s20] = await call(PA, 'POST', `pay/runs/${R1}/ok`, { rev: rv }), [s21, j21] = await call(PB, 'POST', `pay/runs/${R1}/ok`, { rev: rv }), [s22] = await call(PA, 'POST', `pay/runs/${R1}/back`, { rev: rv }), [s23] = await call(PB, 'POST', `pay/runs/${R1}/back`, { rev: rv, memo: '다시 확인' });
ck(s17 === 409 && st === 200 && s18 === 409 && s19 === 409 && s20 === 404 && s21 === 403 && /확정 요청자/.test(j21.err) && s22 === 404 && s23 === 200 && run(R1).st === 'draft', '확정 요청 뒤에는 고칠 수 없음 · 작성 담당(pay 3)은 확정 못 함 · 요청을 낸 책임자 본인은 확정 못 함(403) · 되돌리면 다시 작성 중', [s17, st, s18, s19, s20, s21, s22, s23]);
rv = run(R1).rev; await call(PA, 'POST', `pay/runs/${R1}/req`, { rev: rv }); const rq = run(R1).rev;
const [s24] = await call(PB, 'POST', `pay/runs/${R1}/ok`, {}), [s25] = await call(PB, 'POST', `pay/runs/${R1}/ok`, { rev: rq - 1 }); await call(PA, 'POST', `pay/runs/${R1}/back`, { rev: rq }); const [s26] = await call(PB, 'POST', `pay/runs/${R1}/ok`, { rev: rq }); await call(PA, 'POST', `pay/runs/${R1}/req`, { rev: run(R1).rev });
[st] = await call(PB, 'POST', `pay/runs/${R1}/ok`, { rev: run(R1).rev }); const [s27] = await call(PB2, 'POST', `pay/runs/${R1}/ok`, { rev: run(R1).rev });
ck(s24 === 409 && s25 === 409 && s26 === 409 && st === 200 && s27 === 409 && run(R1).st === 'done' && run(R1).ok_by === PB.id && run(R1).made_by === PA.id && aud('pay_ok') === 1 && /실지급/.test(lastAud('pay_ok')), '확정: 본 판(rev)을 보내야 하고 그 사이 되돌려졌으면 409 · 다른 책임자가 확정 · 두 번 확정되지 않음 · 금액이 기록에 남음', [s24, s25, s26, st, s27]);

/* 5. 확정 뒤에는 굳음 */
const [s28] = await adj(PA, R1, { uid: E1.id, extra: [] }), [s29] = await call(PB, 'POST', `pay/runs/${R1}/void`, { rev: run(R1).rev }), [s30, j30] = await emp(PA, [Object.assign({ uid: E1.id, ym }, EMP1, { base: 9000000 })]), [s31, j31] = await call(HM, 'POST', 'wk/reopen', { ym }), [s32] = await emp(PA, [Object.assign({ uid: E1.id, ym: ymNext }, EMP1, { base: 9000000 })]);
ck(s28 === 409 && s29 === 409 && s30 === 400 && /확정/.test(j30.bad[0][1]) && s31 === 409 && /급여/.test(j31.err) && s32 === 200 && slip(R1, E1).gross === g0 + 500000 && slip(R1, E1).emp.base === 3000000, '확정 뒤: 명세서 · 작업 변경 불가 · 그달까지의 급여 기준 변경 불가 · 근무 기록 다시 열기 불가 — 다음 달부터의 기준을 바꿔도 지난 명세서는 그대로', [s28, s29, s30, s31, s32]);

/* 6. 공개 전에는 본인에게 보이지 않음 → 공개 */
[, j] = await call(E1, 'GET', 'pay/my'); const [s33] = await call(E1, 'GET', 'pay/runs/' + R1), [s34] = await call(E1, 'GET', 'pay/runs'), [s35] = await call(PA, 'POST', `pay/runs/${R1}/open`, { rev: run(R1).rev }), [s36] = await call(PB2, 'POST', `pay/runs/${R1}/open`, { rev: run(R1).rev }), [, j37] = await call(E1, 'GET', 'pay/my'), [, j38] = await call(E3, 'GET', 'pay/my');
const cards = U => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND card LIKE '%"k":"pay"%'`).all('a:' + U.id).length;
ck(j.rows.length === 0 && s33 === 404 && s34 === 404 && s35 === 404 && s36 === 200 && j37.rows.length === 1 && j37.rows[0].net === slip(R1, E1).net && j37.rows[0].res.items.length >= 5 && j38.rows.length === 0 && cards(E1) === 1 && cards(E3) === 0, '명세서 공개: 책임자가 공개해야 본인이 봄 · 본인은 자기 명세서만(작업 목록 · 남의 것은 404) · 공개 알림', [j.rows.length, s33, s34, s35, s36, j37.rows.length]);
[st, j] = await call(PV, 'GET', 'pay/runs/' + R1); const [, j39] = await call(PA, 'GET', 'pay/runs/' + R1), [s40] = await call(PV, 'GET', 'pay/runs'), [, j41] = await call(PB, 'GET', 'pay/runs');
ck(st === 200 && j.slips.length === 2 && j.slips.every(s => s.uid !== C1.id) && j.run.gross === undefined && j.run.cfg === undefined && j39.slips.length === 3 && j39.run.gross === run(R1).gross && s40 === 404 && j41.rows.length === 1 && j41.rows[0].net === run(R1).net, '보기: 부서 조회 권한은 자기 부서 명세만(회사 합계는 안 줌) · 전사 권한은 전부와 합계', [st, j.slips && j.slips.length, s40]);

/* 7. 정정 작업 */
[st, j] = await call(PA, 'POST', 'pay/runs', { ym, kind: 'fix', note: '성과급 정정' }); const F1 = j.id, [s42] = await call(PA, 'POST', `pay/runs/${F1}/calc`, {}), [s43] = await adj(PA, F1, { uid: E1.id, extra: [{ nm: '성과급 추가', amt: 100000 }], ded: [{ nm: '소득세 정정', amt: 6000 }] }), [s44] = await adj(PA, F1, { uid: E3.id, extra: [{ nm: 'x', amt: 1 }], note: '사유' }), [s45, j45] = await adj(PA, F1, { uid: E1.id, extra: [{ nm: '성과급 추가', amt: 100000 }], ded: [{ nm: '소득세 정정', amt: 6000 }], note: '성과급 산정 오류' }), [s46] = await adj(PA, F1, { uid: C1.id, extra: [{ nm: '과지급 회수', amt: -30000 }], note: '비행수당 과지급' });
ck(st === 200 && run(F1).seq === 2 && s42 === 400 && s43 === 400 && s44 === 409 && s45 === 200 && j45.net === 94000 && s46 === 200 && run(F1).n === 2 && run(F1).net === 64000 && slip(F1, E1).res.fix === 1, '정정 작업: 확정된 달에만 · 사유 필수 · 그달 명세가 있는 사람만 · 추가 지급/회수(음수)와 공제 줄만으로 된 명세', [st, s42, s43, s44, s45, s46]);
await call(MK, 'POST', `pay/runs/${F1}/req`, { rev: run(F1).rev }); [st] = await call(MK, 'POST', `pay/runs/${F1}/ok`, { rev: run(F1).rev }); await call(PB, 'POST', `pay/runs/${F1}/open`, { rev: run(F1).rev }); [, j] = await call(E1, 'GET', 'pay/my');
ck(st === 200 && run(F1).st === 'open' && /메이커 단독 확정/.test(lastAud('pay_ok')) && j.rows.length === 2 && j.rows.some(r => r.kind === 'fix' && r.net === 94000) && slip(R1, E1).gross === g0 + 500000, '메이커 계정은 혼자 요청 · 확정할 수 있지만 기록에 남음 · 본인에게 정기 + 정정 명세가 함께 보임 · 원래 명세서는 그대로', [st, j.rows.length]);

/* 8. 없애기 · 권한 밖 */
sq.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES('2020-05', 'closed', 'x', 1)`).run(); [, j] = await call(PA, 'POST', 'pay/runs', { ym: '2020-05' }); const V1 = j.id; await call(PA, 'POST', `pay/runs/${V1}/calc`, {});
const [s47] = await call(PV, 'POST', `pay/runs/${V1}/void`, { rev: run(V1).rev }), [s48] = await call(PA, 'POST', `pay/runs/${V1}/void`, { rev: 99 }), [s49] = await call(PA, 'POST', `pay/runs/${V1}/void`, { rev: run(V1).rev }), [s50] = await call(PA, 'GET', 'pay/runs/' + V1), [s51] = await call(PA, 'POST', 'pay/runs', { ym: '2020-05' }), [s52] = await call(HM, 'POST', 'wk/reopen', { ym: '2020-05' });
ck(run(V1).n === 0 && s47 === 404 && s48 === 409 && s49 === 200 && n1(`SELECT COUNT(*) n FROM pay_slips WHERE run=?`, V1) === 0 && s50 === 404 && s51 === 200 && s52 === 200, '작성 중인 작업은 없앨 수 있고(명세도 지움) 그 뒤 다시 만들 수 있음 · 확정 요청 전이면 근무 기록을 다시 열 수 있음', [run(V1).n, s47, s48, s49, s50, s51, s52]);
/* 3.65.0 급여 설정: 법정 최소 가산율 아래는 400, 이상이면 200(그 뒤 기본으로 되돌림) */
{ const [a] = await call(PB, 'POST', 'pay/cfg', { set: { wage: { ot: 1.4 } } }), [b2] = await call(PB, 'POST', 'pay/cfg', { set: { wage: { holOver: 1.5 } } }), [c, jc] = [...await call(PB, 'POST', 'pay/cfg', { set: { wage: { ot: 1.6, monthH: 200 } } })], [, g] = await call(PA, 'GET', 'pay/cfg'); await call(PB, 'POST', 'pay/cfg', { set: {} });
  ck(a === 400 && b2 === 400 && c === 200 && g.wage.ot === 1.6 && g.wage.monthH === 200 && g.set.wage.ot === 1.6, '3.65.0 급여 설정: 연장 1.4 · 휴일 초과 1.5는 400(법정 최소) · 1.6/200시간은 저장', [a, b2, c, g.wage]); }
/* 3.66.0 일본 급여: 넣은 계산 파일 · 급여 기준(cty JP) 검사 · 일본 설정(割増 최소) */
{ const m = /\/\* >>> 넣은 파일: src\/pay_rules_jp\.js[^\n]*\*\/\n([\s\S]*?)\n\/\* <<< 넣은 파일 끝 \*\//.exec(SRC), org = fs.readFileSync(path.join(ROOT, 'src', 'pay_rules_jp.js'), 'utf8').replace(/\n+$/, '');
  const E4 = await mkUser('e4', '도쿄 직원', '영업기획팀'), ym2 = '2099-01', J0 = { cty: 'JP', base: 300000, commute: 15000, deps: 1, spouse: 1, kaigo: 1, jumin: 12000, allow: [{ k: 'pos', nm: '役職手当', amt: 30000, ord: 1 }] };
  const [a1] = await emp(PA, [Object.assign({ uid: E4.id, ym: ym2 }, J0)]), [a2] = await emp(PA, [Object.assign({ uid: E4.id, ym: ym2 }, J0, { stdRem: 305000 })]), [a3] = await emp(PA, [Object.assign({ uid: E4.id, ym: ym2 }, J0, { allow: [{ k: 'x', nm: '식대', amt: 1, nontax: 'meal' }] })]), [, g] = await call(PA, 'GET', 'pay/emp?uid=' + E4.id);
  const [c1] = await call(PB, 'POST', 'pay/cfg', { jp: { wage: { ot: 1.2 } } }), [c2] = await call(PB, 'POST', 'pay/cfg', { jp: { health: 0.0973, wage: { monthH: 168 } } }), [, cg] = await call(PA, 'GET', 'pay/cfg'); await call(PB, 'POST', 'pay/cfg', { jp: {} });
  ck(m && m[1] === org && a1 === 200 && a2 === 400 && a3 === 400 && g.rows[0].data.cty === 'JP' && g.rows[0].data.commute === 15000 && g.rows[0].data.kaigo === 1 && c1 === 400 && c2 === 200 && cg.jp.health === 0.0973 && cg.jp.wage.monthH === 168 && cg.set && Object.keys(cg.set).length === 0,
    '3.66.0 일본 급여: 계산 파일 동일 · 급여 기준 저장(通勤 · 介護 · 부양 · 住民税) · 등급표 밖 標準報酬 400 · 일본에 없는 비과세 400 · 일본 설정(割増 최소 · 健康保険 요율)', [!!m, a1, a2, a3, g.rows[0] && g.rows[0].data, c1, c2, cg.jp]); }
/* W527: 일본 급여 — 국가 · 설정 값 검사, 작업의 설정 보관, 통화가 바뀐 조정액 보류, 엔화 합계 */
{ const J0 = { cty: 'JP', base: 300000, commute: 15000, allow: [] }, E4 = { id: sq.prepare(`SELECT id FROM users WHERE lid='e4'`).get().id }, E5 = await mkUser('e5', '국가 변경', '영업기획팀');
  const B = []; for (const x of [{ cty: 'jp' }, { cty: 'US' }, { cty: 'JP', spouse: 'false' }, { cty: 'JP', kaigo: 'true' }, { cty: 'JP', ei: 'false' }]) B.push((await emp(PA, [Object.assign({ uid: E4.id, ym: '2099-02' }, J0, x)]))[0]);
  const [c1] = await call(PB, 'POST', 'pay/cfg', { jp: { wage: null } }), [c2] = await call(PB, 'POST', 'pay/cfg', { jp: { nontax: null } }), [c3] = await call(PB, 'POST', 'pay/cfg', { jp: { health: 0.10 }, set: { wage: { ot: 1 } } }), [, cg] = await call(PA, 'GET', 'pay/cfg');
  ck(B.every(x => x === 400) && c1 === 400 && c2 === 400 && c3 === 400 && cg.jp.health == null || cg.jp.health === T.PAYJ?.DEFAULT?.health, 'W527-05 · 08 · 09 · 10: 국가 jp · US, 문자열 "false", 일본 설정 null 묶음 400 · 한쪽이 틀리면 둘 다 저장 안 함', [B, c1, c2, c3, cg.jp.set]);
  const yx = (() => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 2, 1)); return d.toISOString().slice(0, 7); })(), ie = sq.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?,?,?,'t',1) ON CONFLICT(uid, ym) DO UPDATE SET data=excluded.data`);
  sq.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES(?, 'closed', 't', 1) ON CONFLICT(ym) DO UPDATE SET st='closed'`).run(yx); ie.run(E4.id, '2000-01', JSON.stringify(J0)); ie.run(E5.id, '2000-01', JSON.stringify({ base: 3000000, allow: [], fam: 1, kids: 0, pct: 100 }));
  const [r0, jr] = await call(PA, 'POST', 'pay/runs', { ym: yx }), R2 = jr.id; await call(PA, 'POST', `pay/runs/${R2}/calc`, {}); const s4 = slip(R2, E4), hi0 = s4 && s4.res.ins.hi;
  const [, lst] = await call(PA, 'GET', 'pay/runs'), L = (lst.rows || []).find(x => x.id === R2) || {}, [, dt] = await call(PA, 'GET', 'pay/runs/' + R2);
  await call(PB, 'POST', 'pay/cfg', { jp: { health: 0.12 } }); const [a1] = await call(PA, 'POST', `pay/runs/${R2}/slip`, { uid: E4.id, ded: [{ nm: '기타', amt: 1 }], cur: 'JPY' }), [a2] = await call(PA, 'POST', `pay/runs/${R2}/slip`, { uid: E4.id, ded: [{ nm: '기타', amt: 1 }], cur: 'KRW' }), hi1 = slip(R2, E4).res.ins.hi; await call(PB, 'POST', 'pay/cfg', { jp: {} });
  const [a3] = await call(PA, 'POST', `pay/runs/${R2}/slip`, { uid: E5.id, extra: [{ nm: '성과급', amt: 100000 }], ded: [{ nm: '회비', amt: 10000 }], cur: 'KRW' }); ie.run(E5.id, '2000-02', JSON.stringify(Object.assign({}, J0, { base: 250000 })));
  const [a4, j4] = await call(PA, 'POST', `pay/runs/${R2}/calc`, {}), s5 = slip(R2, E5), d5 = JSON.parse(sq.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).get(R2, E5.id).data);
  ck(r0 === 200 && L.nJ >= 1 && dt.run.nJ === L.nJ && dt.run.gj === L.gj && dt.run.nj === L.nj && L.gj > 0 && a1 === 200 && hi1 === hi0 && a2 === 409 && a3 === 200 && a4 === 200 && j4.held === 1 && s5.res.cur === 'JPY' && !(s5.inp.extra || []).length && d5.hold && [].concat(d5.hold)[0].cur === 'KRW' && [].concat(d5.hold)[0].extra[0].amt === 100000 && JSON.parse(run(R2).cfg).jp,
    'W527-03 · 04 · 07 · 12: 목록 · 상세 엔화 합계 같음 · 설정을 바꿔도 개인 재계산은 작업 때 설정(健康保険 그대로) · 다른 통화로 조정 409 · 국가가 바뀌면 이전 원화 조정 보류(엔으로 쓰지 않음)', [r0, L.nJ, dt.run && [dt.run.nJ, dt.run.gj], a1, hi0, hi1, a2, a3, a4, j4.held, s5 && s5.res.cur, d5.hold]);
  await call(PA, 'POST', `pay/runs/${R2}/void`, { rev: run(R2).rev }); }
/* W529-08 · 09 · 10: 보류 유지 · 복원 · 폐기, 일본 설정 없는 옛 작업, 명시적 null */
{ const E4 = { id: sq.prepare(`SELECT id FROM users WHERE lid='e4'`).get().id }, E5 = { id: sq.prepare(`SELECT id FROM users WHERE lid='e5'`).get().id }, J0 = { cty: 'JP', base: 300000, commute: 15000, allow: [] };
  const B = []; for (const x of [{ cty: null }, { cty: 'JP', spouse: null }, { cty: 'JP', kaigo: null }, { cty: 'JP', ei: null }]) B.push((await emp(PA, [Object.assign({ uid: E4.id, ym: '2099-03' }, J0, x)]))[0]);
  ck(B.every(x => x === 400), 'W529-10: cty · 배우자 · 개호 · 고용에 명시적 null은 400', B);
  const yx = (() => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 3, 1)); return d.toISOString().slice(0, 7); })(), ie = sq.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?,?,?,'t',1) ON CONFLICT(uid, ym) DO UPDATE SET data=excluded.data`), KR = JSON.stringify({ base: 3000000, allow: [], fam: 1, kids: 0, pct: 100 });
  sq.prepare(`DELETE FROM pay_emp WHERE uid=? AND ym IN ('2000-01','2000-02')`).run(E5.id); ie.run(E5.id, '2000-01', KR); sq.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES(?, 'closed', 't', 1) ON CONFLICT(ym) DO UPDATE SET st='closed'`).run(yx);
  const [, jr] = await call(PA, 'POST', 'pay/runs', { ym: yx }), R3 = jr.id; await call(PA, 'POST', `pay/runs/${R3}/calc`, {}); await call(PA, 'POST', `pay/runs/${R3}/slip`, { uid: E5.id, extra: [{ nm: '성과급', amt: 100000 }], cur: 'KRW' });
  ie.run(E5.id, '2000-02', JSON.stringify(J0)); const [, c1] = await call(PA, 'POST', `pay/runs/${R3}/calc`, {}); const [e1] = await call(PA, 'POST', `pay/runs/${R3}/slip`, { uid: E5.id, ded: [{ nm: '회비', amt: 100 }], cur: 'JPY' }), h1 = JSON.parse(sq.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).get(R3, E5.id).data).hold;
  ie.run(E5.id, '2000-02', KR); const [, c2] = await call(PA, 'POST', `pay/runs/${R3}/calc`, {}), d2 = JSON.parse(sq.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).get(R3, E5.id).data);
  ie.run(E5.id, '2000-02', JSON.stringify(J0)); await call(PA, 'POST', `pay/runs/${R3}/calc`, {}); await call(PA, 'POST', `pay/runs/${R3}/slip`, { uid: E5.id, cur: 'JPY', dropHold: 1 }); const d3 = JSON.parse(sq.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).get(R3, E5.id).data);
  ck(c1.held === 1 && e1 === 200 && Array.isArray(h1) && h1[0].cur === 'KRW' && c2.back === 1 && d2.inp.extra[0].amt === 100000 && (d2.res.cur || 'KRW') === 'KRW' && (d2.hold || []).some(h => h.cur === 'JPY' && h.ded[0].amt === 100) && !d3.hold, 'W529-08 보류: 다른 통화 명세를 고쳐도 보류 유지 · 원래 통화로 돌아오면 원화 조정 복원(엔 조정은 보류) · 「보류 폐기」로만 삭제', [c1.held, e1, h1, c2.back, d2.inp, d2.hold, d3.hold]);
  const cf = JSON.parse(run(R3).cfg); delete cf.jp; sq.prepare(`UPDATE pay_runs SET cfg=? WHERE id=?`).run(JSON.stringify(cf), R3);
  const [o1, jo] = await call(PA, 'POST', `pay/runs/${R3}/slip`, { uid: E4.id, ded: [{ nm: 'x', amt: 1 }], cur: 'JPY' }), [o2] = await call(PA, 'POST', `pay/runs/${R3}/req`, { rev: run(R3).rev }); await call(PA, 'POST', `pay/runs/${R3}/calc`, {}); const [o3] = await call(PA, 'POST', `pay/runs/${R3}/req`, { rev: run(R3).rev });
  ck(o1 === 409 && /다시 계산/.test(jo.err || '') && o2 === 409 && o3 === 200, 'W529-09: 일본 설정을 보관하지 않은 옛 작업(일본 명세 있음)은 개인 수정 · 확정 요청 409, 「계산」 뒤 200', [o1, o2, o3]);
  await call(PB, 'POST', `pay/runs/${R3}/back`, { rev: run(R3).rev }); await call(PA, 'POST', `pay/runs/${R3}/void`, { rev: run(R3).rev }); }
console.log(`\n== gapi_pay: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
