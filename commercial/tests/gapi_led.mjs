// 3.207.0 형평성 장부(crew/led · crew/led/me · CREWR.LED): 계산 기준 · 권한 · 본인 화면의 최소 인원 · 묶음. 실행: node tests/gapi_led.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_crtm_' + process.pid + '.mjs', SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let AFTER = null;   // { re, fn }: re에 맞는 읽기가 끝난 바로 뒤에 한 번 끼어듦 — 「읽고 → (다른 요청이 끝남) → 쓰기」 순서를 만듦
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { const o = { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; if (AFTER && AFTER.re.test(this.sql)) { const h = AFTER; AFTER = null; await h.fn(); } return o; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.lid = lid; U.nm = nm; return U; }

(0, eval)(fs.readFileSync(path.join(ROOT, 'src', 'crew_rules.js'), 'utf8')); const LD = CREWR.LED, D = 864e5, H = 36e5, TZ = 9;
/* ── 계산 기준 ── */
const K = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h - TZ, mi || 0), hol = new Set(['2027-01-01']), grp = LD.grp(), o = { tz: TZ, hol, grp, base: 'SEL' };
const J = (s, e, ft, f, t, kind) => ({ kind: kind || 'flt', s, e, ft, f: f || '', t: t || '' });
ck(JSON.stringify(LD.sum([J(K(2027, 1, 1, 9), K(2027, 1, 1, 15), 4, 'ICN', 'ICN')], o)) === '[4,1,0,0]', '공휴일(금요일 1/1) 낮 근무: 승무시간 4 · 휴일 근무 1일');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 9, 22), K(2027, 1, 10, 2), 3, 'ICN', 'ICN')], o)) === '[3,2,1,0]', '토요일 22시 ~ 일요일 02시: 주말 2일 · 야간 1회');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 5, 30), K(2027, 1, 12, 10), 2, 'ICN', 'ICN')], o)) === '[2,0,1,0]', '평일 05:30 출근: 이른 출근 1회');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 6), K(2027, 1, 13, 0), 2, 'ICN', 'ICN')], o)) === '[2,0,0,0]', '06:00 시작 · 24:00 종료는 야간이 아님(경계)');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 9, 0), K(2027, 1, 10, 0), 0, '', '', 'hsb')], o)) === '[0,1,0,0]', '자택 대기: 주말 1일로 세고 야간은 세지 않음');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 9), K(2027, 1, 12, 15), 5, 'ICN', 'BKK'), J(K(2027, 1, 14, 9), K(2027, 1, 14, 15), 5, 'BKK', 'ICN')], o)) === '[10,0,0,2]', '방콕 2박 체류');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 9), K(2027, 1, 12, 15), 5, 'ICN', 'BCN'), J(K(2027, 1, 19, 9), K(2027, 1, 19, 15), 5, 'BCN', 'ICN')], o)) === '[10,0,0,0]', '7박 이상 떨어진 편도 근무 둘은 체류로 세지 않음');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 9), K(2027, 1, 12, 15), 1, 'GMP', 'CJU'), J(K(2027, 1, 13, 9), K(2027, 1, 13, 15), 1, 'CJU', 'GMP')], o)) === '[2,0,0,0]', '제주 체류는 해외 체류가 아님');
ck(JSON.stringify(LD.sum([J(K(2027, 1, 12, 9), K(2027, 1, 12, 15), 1, 'ICN', 'GMP'), J(K(2027, 1, 14, 9), K(2027, 1, 14, 15), 1, 'ICN', 'GMP')], o))[7] === '0', '베이스(인천 · 김포) 사이는 체류가 아님');
{ const P = [{ uid: 'a', g: 'x', v: [60, 6, 6, 6], av: 1 }, { uid: 'b', g: 'x', v: [40, 4, 4, 4], av: 1 }, { uid: 'c', g: 'x', v: [25, 2.5, 2.5, 2.5], av: 0.5 }, { uid: 'd', g: 'x', v: [1, 0, 0, 0], av: 0.2 }]; const G = LD.rank(P);
  ck(G.x.n === 3 && G.x.avg[0] === 50 && P[0].idx === 120 && P[1].idx === 80 && P[2].idx === 100 && P[3].idx === null, '지수: 평균보다 20% 많음 120 · 적음 80 · 절반 재직은 보정해 100 · 재직 1/3 미만은 제외', P.map(p => p.idx)); }
{ const P = [1, 2, 3].map(i => ({ uid: 'u' + i, g: 'x', v: [50, 0, 0, 0], av: 1 })); LD.rank(P); ck(P.every(p => p.idx === 100), '아무도 하지 않은 항목(평균 0)은 지수에서 제외'); }
ck(LD.key({ job: 'fc', rank: 'CAP', base: 'GMP', types: ['B38M', 'B738'] }, grp) === 'SEL|CAP|NB' && LD.key({ job: 'cc', rank: 'CC', base: 'ICN', types: ['B738'] }, grp) === 'SEL|CC|', '그룹: 운항은 기종 자격까지 · 객실은 베이스와 직급');
/* ── 서버 ── */
const CS = await mkUser('cs', '스케줄 담당', '운항지원팀'), CB = await mkUser('cb', '객실2 담당', '객실2팀'), E1 = await mkUser('e1', '일반 직원', '영업기획팀'), N = [];
for (let i = 0; i < 6; i++) N.push(await mkUser('n' + i, '객실 ' + i, i < 5 ? '객실1팀' : '객실2팀')); const F = await mkUser('f0', '기장 하나', '운항팀');
for (const nm of ['객실1팀', '객실2팀', '운항지원팀', '영업기획팀', '운항팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '운항본부', Date.now());
for (const U of N) sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'cc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(F.id, Date.now());
for (const U of N) sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CC','[]',1)`).run(U.id); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CAP','["B738"]',1)`).run(F.id);
await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CS.id, scope: 'all' }); await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CB.id, scope: 'dept' });
const d = new Date(Date.now() + TZ * H), m0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - TZ * H, mB = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2, 1) - TZ * H, mE = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - TZ * H;
const I = sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, aft, src, ref, st, ym, note, pos, legs, by_uid, t, u) VALUES(?,?,?,?,?,?,?,'crew',?,?,?,'','CC',?,'sys',1,1)`); let di = 0;
const add = (U, s, e, ft, st, legs, kind, aft) => I.run('d' + (++di), U.id, kind || 'flt', s, e, ft * H, (aft || 0) * H, 'r' + di, st || 'pub', '2099-01', legs === undefined ? '[]' : legs); const lg = (a, b) => JSON.stringify([{ from: a, to: b, dep: 1, arr: 2 }]);
const day = n => m0 - 40 * D + n * D;
N.forEach((U, i) => add(U, day(0) + 10 * H, day(0) + 16 * H, 10 + i)); add(N[0], day(3) + 10 * H, day(3) + 15 * H, 5, 'plan'); add(N[0], day(5) + 10 * H, day(5) + 15 * H, 7, 'cancel'); add(N[1], day(6) + 10 * H, day(6) + 15 * H, 5, 'done', undefined, 'flt', 6); add(N[2], mB - 5 * D, mB - 5 * D + 5 * H, 50);
add(N[3], day(8) + 9 * H, day(8) + 15 * H, 5, 'pub', lg('ICN', 'BKK')); add(N[3], day(10) + 9 * H, day(10) + 15 * H, 5, 'pub', lg('BKK', 'ICN')); add(N[4], day(8) + 9 * H, day(8) + 15 * H, 1, 'pub', '깨진 값');
const Q = `crew/led?from=${mB}&to=${mE}`; let [s1, r] = await call(CS, 'GET', Q), M = Object.fromEntries((r.rows || []).map(x => [x[0], x]));
ck(s1 === 200 && r.rows.length === 7 && r.next === '' && r.hol.length > 10, '담당자: 승무원 7명 · 공휴일 목록', [s1, r.rows && r.rows.length]);
ck(M[N[0].id][1] === 10 && M[N[1].id][1] === 17 && M[N[2].id][1] === 12, '작성 중 · 취소 · 기간 밖 제외, 운항 완료분은 실제 승무시간', [M[N[0].id], M[N[1].id], M[N[2].id]]);
ck(M[N[3].id][4] === 2 && M[N[4].id][1] === 15, '해외 체류 2박 · 구간 값이 깨져 있어도 승무시간은 집계', [M[N[3].id], M[N[4].id]]);
[s1, r] = await call(CS, 'GET', Q + '&plan=1'); ck(r.rows.find(x => x[0] === N[0].id)[1] === 15, '작성 중 포함');
[s1, r] = await call(CB, 'GET', Q); ck(s1 === 200 && r.rows.length === 1 && r.rows[0][0] === N[5].id, '부서 범위 담당: 자기 범위 승무원만', r.rows);
for (const [U, n] of [[E1, '일반 직원'], [N[0], '승무원']]) { const [s2] = await call(U, 'GET', Q); ck(s2 === 404, n + ': 전체 집계 조회 불가', s2); }
[s1] = await call(CS, 'GET', `crew/led?from=${mB}&to=${mB + 200 * D}`); ck(s1 === 400, '기간 130일 초과 거절', s1); [s1] = await call(null, 'GET', 'crew/led/me'); ck(s1 === 401, '로그인하지 않으면 401', s1);
[s1, r] = await call(N[0], 'GET', 'crew/led/me'); ck(s1 === 200 && r.v[0] === 10 && r.n === 6 && Math.abs(r.avg[0] - (10 + 17 + 12 + 23 + 15 + 15) / 6) < 1e-6 && r.idx < 100, '승무원 본인: 내 값 · 같은 그룹 6명 평균 · 지수', r);
ck(!N.slice(1).some(U => JSON.stringify(r).includes(U.id)) && !JSON.stringify(r).includes('객실 '), '본인 화면에 다른 승무원의 번호 · 이름 없음');
[s1, r] = await call(F, 'GET', 'crew/led/me'); ck(s1 === 200 && r.avg === null && r.n === 0 && r.idx === null, '그룹이 5명보다 적으면 평균을 보내지 않음', r); [s1] = await call(E1, 'GET', 'crew/led/me'); ck(s1 === 404, '승무원이 아니면 본인 화면도 없음', s1);
add(N[0], day(12) + 10 * H, day(12) + 15 * H, 20); [s1, r] = await call(N[0], 'GET', 'crew/led/me'); ck(r.v[0] === 30 && Math.abs(r.avg[0] - 92 / 6) < 1e-6, '내 값은 바로 반영 · 그룹 평균은 1시간 동안 저장해 둔 값', r);
ck(sq.prepare(`SELECT COUNT(*) n FROM meta WHERE k LIKE 'led:%'`).get().n === 2, '그룹마다 한 줄만 저장'); sq.prepare(`UPDATE meta SET k='led:2020-01|x' WHERE k LIKE 'led:%CAP%'`).run(); sq.prepare(`UPDATE meta SET v='{"t":0}' WHERE k LIKE 'led:%CC%'`).run(); [s1, r] = await call(N[1], 'GET', 'crew/led/me'); ck(Math.abs(r.avg[0] - 112 / 6) < 1e-6 && sq.prepare(`SELECT COUNT(*) n FROM meta WHERE k LIKE 'led:%'`).get().n === 1, '1시간이 지나면 다시 계산 · 지난달 줄은 삭제', r);
sq.prepare(`UPDATE hr_emp SET join_d=? WHERE uid=?`).run(new Date(mE - 45 * D + TZ * H).toISOString().slice(0, 10), N[2].id); [s1, r] = await call(CS, 'GET', Q); const av = r.rows.find(x => x[0] === N[2].id)[5]; ck(Math.abs(av - 45 * D / (mE - mB)) < 0.02, '기간 중 입사: 재직 비율', av);
console.log(`\n== gapi_led: ${OKN} ok / ${BAD.length} FAIL`, BAD); fs.unlinkSync(tmp); process.exit(BAD.length ? 1 : 0);
