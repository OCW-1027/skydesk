// 3.68.0 승무원 퍼듐(해외 체재비) — 서버 시험. 실행: node tests/gapi_pd.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_pd_' + process.pid + '.mjs'; const SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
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
/* 3.68.0 승무원 퍼듐: 급여 담당 PA(pay 3 전사) · 부서 조회 PV(pay 2) · 승무원 C1(객실) · F1(운항, 일본 근무) · 직원 E1 */
const PA = await mkUser('pa', '급여 작성', '재무팀'), PB = await mkUser('pb', '급여 책임자', '재무팀'), PV = await mkUser('pv', '영업 조회', '영업기획팀'), HM = await mkUser('hm', '근태 책임자', '경영지원팀');
const C1 = await mkUser('c1', '객실 하나', '객실팀'), F1 = await mkUser('f1', '운항 하나', '운항팀'), E1 = await mkUser('e1', '직원 하나', '영업기획팀');
for (const nm of ['재무팀', '영업기획팀', '객실팀', '운항팀', '경영지원팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '본부', Date.now());
for (const [sys, lvl, U, scope] of [['pay', 3, PA, 'all'], ['pay', 4, PB, 'all'], ['pay', 2, PV, 'dept'], ['att', 4, HM, 'all']]) { [st] = await call(MK, 'POST', 'acl', { sys, lvl, wk: 'u', who: U.id, scope }); if (st !== 200) throw new Error('acl ' + sys); }
for (const [U, job] of [[C1, 'cc'], [F1, 'fc']]) sq.prepare(`INSERT INTO hr_emp(uid, job, base, join_d, st, u) VALUES(?,?, 'ICN', '2020-01-01', 'on', 1) ON CONFLICT(uid) DO UPDATE SET job=excluded.job, base='ICN'`).run(U.id, job);
const TZ = 9 * 3600e3, nowD = new Date(Date.now() + TZ), PY = nowD.getUTCMonth() === 0 ? nowD.getUTCFullYear() - 1 : nowD.getUTCFullYear(), PM = nowD.getUTCMonth() === 0 ? 12 : nowD.getUTCMonth(), ym = `${PY}-${String(PM).padStart(2, '0')}`, at = (d, h) => Date.UTC(PY, PM - 1, d, h) - TZ, H = 3600e3;
const pair = (U, id, legs, act) => { const L = legs.map(([f, to, d1, h1, d2, h2]) => Object.assign({ from: f, to, dep: at(d1, h1), arr: at(d2, h2) }, act ? { adep: at(d1, h1), aarr: at(d2, h2) } : {})); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, as_t, ae_t, legs, src, ref, st, ym, by_uid, t, u) VALUES(?,?,'flt',?,?,?,?,?,'crew',?,?,?,'x',1,1)`).run(id + U.id, U.id, L[0].dep - 2 * H, L[L.length - 1].arr + H, act ? L[0].dep - 2 * H : 0, act ? L[L.length - 1].arr + H : 0, JSON.stringify(L), id, act ? 'done' : 'pub', ym); };
pair(C1, 'p1', [['ICN', 'NRT', 3, 9, 3, 11], ['NRT', 'ICN', 4, 13, 4, 15]], 1);   // 도쿄 체재: 11:30 ~ 12:00 다음날 = 24.5시간
pair(C1, 'p2', [['GMP', 'CJU', 8, 8, 8, 9], ['CJU', 'GMP', 8, 10, 8, 11]], 1);   // 제주 퀵턴
pair(C1, 'p3', [['ICN', 'BKK', 12, 9, 12, 15], ['BKK', 'ICN', 13, 23, 14, 6]], 0);   // 방콕(요율 없음) · 실적 없음
pair(F1, 'p1', [['ICN', 'KIX', 5, 9, 5, 11], ['KIX', 'ICN', 6, 21, 6, 23]], 1);   // 오사카 체재 33.5시간 − 앞뒤 보정
const rates = [{ nm: '도쿄', area: '일본', iata: 'NRT,HND', cur: 'USD', fc: 4, cc: 3, bk: 1, dom: 0, tz: 9, d0: '2026-01-01' }, { nm: '오사카', area: '일본', iata: 'KIX', cur: 'USD', fc: 4, cc: 3, bk: 0, dom: 0, tz: 9, d0: '2026-01-01' }, { nm: '제주', area: '국내', iata: 'CJU', cur: 'USD', fc: 2, cc: 1.5, bk: 0, dom: 1, tz: 9, d0: '2026-01-01' }];
const [g0, c0] = await call(PA, 'GET', 'pd/cfg'), [g1] = await call(E1, 'GET', 'pd/cfg'), [r1] = await call(PA, 'POST', 'pd/rates', { rows: rates }), [r2] = await call(PV, 'POST', 'pd/rates', { rows: rates });
const bad = []; for (const x of [{ iata: 'NR' }, { cur: 'us' }, { cc: -1 }, { d0: '' }, { tz: 30 }]) bad.push((await call(PA, 'POST', 'pd/rates', { rows: [Object.assign({}, rates[0], x)] }))[0]); const [r3] = await call(PA, 'POST', 'pd/rates', { rows: [rates[0], Object.assign({}, rates[0], { nm: '도쿄2' })] });
ck(g0 === 200 && c0.cfg.how === 'hour' && c0.can === 1 && g1 === 404 && r1 === 200 && r2 === 404 && bad.every(s => s === 400) && r3 === 400, '기준표: 급여 담당만 저장 · 기본 계산 방식 시간 · 잘못된 코드 · 통화 · 금액 · 날짜 · 시차 · 같은 공항 같은 시작일 400', [g0, c0.cfg && c0.cfg.how, g1, r1, r2, bad, r3]);
const cbad = []; for (const c of [{ how: 'x' }, { meal: [10, 10, 10] }, { tiers: [[6, 0], [12, 50]] }, { minH: -1 }, { zz: 1 }]) cbad.push((await call(PA, 'POST', 'pd/cfg', { cfg: c }))[0]); const [c1] = await call(PA, 'POST', 'pd/cfg', { cfg: { how: 'hour', qtD: 10, ntKR: 1 } });
ck(cbad.every(s => s === 400) && c1 === 200, '계산 규칙: 잘못된 값 400 · 저장', cbad);
const [k1, kj] = await call(PA, 'POST', 'pd/calc', { ym }), [, mo] = await call(PA, 'GET', 'pd/month?ym=' + ym), rc = mo.rows.find(x => x.uid === C1.id), rf = mo.rows.find(x => x.uid === F1.id), [, pc] = await call(PA, 'GET', `pd/person?ym=${ym}&uid=${C1.id}`), R = pc.row.data.rows;
const tyo = R.find(x => x.stn === 'NRT'), cju = R.find(x => x.stn === 'CJU'), bkk = R.find(x => x.stn === 'BKK');
ck(k1 === 200 && kj.n === 2 && tyo && tyo.h === 24.5 && tyo.amt === 59.1 && tyo.act === 1 && cju && cju.how === 'qt' && cju.amt === 10 && bkk && bkk.warn === '요율 없음' && rc.warn === 1 && rc.plan === 1 && rc.tot.USD === 69.1 && rf.tot.USD === 130, '계산: 도쿄 24.5시간 × 3 − 호텔 조식 1끼 = 59.1 · 제주 퀵턴 정액 10 · 방콕 요율 없음 경고 · 실적 없는 근무 표시 · 운항 오사카 32.5시간 × 4 = 130', [kj, tyo, cju, bkk && bkk.warn, rc, rf && rf.tot]);
const [, pv] = await call(PV, 'GET', 'pd/month?ym=' + ym), [p404] = await call(PV, 'GET', `pd/person?ym=${ym}&uid=${C1.id}`), [, my] = await call(C1, 'GET', 'pd/my?ym=' + ym), [e404] = await call(E1, 'GET', 'pd/month?ym=' + ym);
ck(pv.rows.length === 0 && p404 === 404 && my.row && my.row.data.rows.length === 3 && my.st === 'calc' && e404 === 404, '보기: 부서 범위 밖은 안 보임 · 본인 명세 · 권한 없음 404', [pv.rows.length, p404, my.st, e404]);
const [a1] = await call(PA, 'POST', 'pd/adj', { ym, uid: C1.id, adj: 12.5 }), [a2] = await call(PA, 'POST', 'pd/adj', { ym, uid: C1.id, adj: 12.555, why: 'x' }), [a3] = await call(PA, 'POST', 'pd/adj', { ym, uid: C1.id, adj: 25.8, why: '방콕 체재(요율 등록 전)' }), [k2] = await call(PA, 'POST', 'pd/calc', { ym }), [, mo2] = await call(PA, 'GET', 'pd/month?ym=' + ym);
ck(a1 === 400 && a2 === 400 && a3 === 200 && k2 === 200 && mo2.rows.find(x => x.uid === C1.id).adj === 25.8 && mo2.sum.USD === 224.9, '조정: 사유 필수 · 소수 둘째 자리 · 다시 계산해도 조정 유지 · 합계', [a1, a2, a3, mo2.sum]);
const [x1, xj] = await call(PA, 'POST', 'pd/close', { ym, fx: {} }), [x2] = await call(PA, 'POST', 'pd/close', { ym, fx: { USD: { KRW: 1450, JPY: 155 } } }), [x3] = await call(PA, 'POST', 'pd/calc', { ym }), [x4] = await call(PA, 'POST', 'pd/adj', { ym, uid: C1.id, adj: 1, why: 'y' }), [x5] = await call(PA, 'POST', 'pd/close', { ym, fx: { USD: { KRW: 1450, JPY: 155 } } });
ck(x1 === 400 && /환율/.test(xj.err) && x2 === 200 && x3 === 409 && x4 === 409 && x5 === 409, '확정: 월말 환율 필수 · 확정 뒤 계산 · 조정 · 재확정 409', [x1, x2, x3, x4, x5]);
/* 급여 연계 */
const [pe] = await call(PA, 'POST', 'pay/emp', { rows: [{ uid: C1.id, ym, base: 2500000, fltRate: 0 }, { uid: F1.id, ym, cty: 'JP', base: 400000 }] }), [wc] = await call(HM, 'POST', 'wk/close', { ym }), [, rn] = await call(PA, 'POST', 'pay/runs', { ym }), [cc] = await call(PA, 'POST', `pay/runs/${rn.id}/calc`, {});
const sl = U => { const s = sq.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).get(rn.id, U.id); return s ? JSON.parse(s.data) : null; }, sc = sl(C1), sf = sl(F1), ic = (sc.res.items || []).find(x => x.nm === '해외 체재비'), jf = (sf.res.items || []).find(x => /滞在費/.test(x.nm));
ck(pe === 200 && wc === 200 && cc === 200 && ic && ic.amt === Math.round(94.9 * 1450) && sc.inp.pd.nt === 1 && !(sc.inp.extra || []).length && jf && jf.amt === Math.round(130 * 155) && sf.inp.pd.nt === 0, '급여: 확정 퍼듐이 수당으로(원 94.9 USD × 1,450 · 비과세 설정 · 명세 편집 줄과 분리) · 일본 근무는 엔(130 × 155)', [pe, wc, cc, ic, sc.inp.pd, jf, sf.inp.pd]);
const [ad] = await call(PA, 'POST', `pay/runs/${rn.id}/slip`, { uid: C1.id, extra: [{ nm: '성과급', amt: 100000 }], ded: [] }), sc2 = sl(C1), ic2 = (sc2.res.items || []).find(x => x.nm === '해외 체재비');
ck(ic2 && ic2.amt === ic.amt && sc2.inp.extra.length === 1, '명세 수정 뒤에도 퍼듐 유지', [ad, ic2, sc2.inp.extra]);
const [re1] = await call(PA, 'POST', 'pd/reopen', { ym }), [, mo3] = await call(PA, 'GET', 'pd/month?ym=' + ym);
ck(re1 === 200 && mo3.st === 'open', '확정 취소(급여가 작성 중일 때)', [re1, mo3.st]);
/* 3.69.0: 직급별 단가 · 호텔 제공 끼니(조 · 중 · 석) · 현지 통화(MNT) · 이착륙 수당 · 환율 기준일 */
sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?, 'CC', '[]', 1), (?, 'CAP', '[]', 1) ON CONFLICT(uid) DO UPDATE SET rnk=excluded.rnk`).run(C1.id, F1.id);
const rates2 = [Object.assign({}, rates[0], { r: { CC: 3.5 }, mp: [1, 1, 0] }), { nm: '오사카(현지 통화 시험)', area: '일본', iata: 'KIX', cur: 'MNT', fc: 12000, cc: 9000, r: { CAP: 13000 }, mp: [0, 0, 0], memo: '호텔 식사 단품 · 현지 식당 가격대', dom: 0, tz: 9, d0: '2026-01-01' }, rates[2]];
const bad2 = []; for (const x of [{ r: { XX: 1 } }, { r: { CAP: -1 } }, { mp: [1, 2, 0] }]) bad2.push((await call(PA, 'POST', 'pd/rates', { rows: [Object.assign({}, rates2[0], x)] }))[0]);
const [q1] = await call(PA, 'POST', 'pd/rates', { rows: rates2 }), LAND = { on: 1, cur: 'KRW', CAP: 30000, FO: 25000, PUR: 20000, CC: 15000, nt: 0 };
const lbad = []; for (const L of [{ on: 2 }, { cur: 'kr' }, { CAP: -5 }, { zz: 1 }]) lbad.push((await call(PA, 'POST', 'pd/cfg', { cfg: { land: L } }))[0]); const [q2] = await call(PA, 'POST', 'pd/cfg', { cfg: { how: 'hour', qtD: 10, ntKR: 1, fxd: 'first', land: LAND } }), [q3] = await call(PA, 'POST', 'pd/cfg', { cfg: { fxd: 'x' } });
const [, cf2] = await call(PA, 'GET', 'pd/cfg');
ck(bad2.every(x => x === 400) && q1 === 200 && cf2.rates[1].memo && cf2.rates[0].mp.join() === '1,1,0' && lbad.every(x => x === 400) && q2 === 200 && q3 === 400 && cf2.cfg.fxd === 'first' && cf2.cfg.land.CC === 15000, '3.69.0 기준표 직급별 · 끼니 · 메모, 이착륙 수당 · 환율 기준일 설정 검사', [bad2, q1, lbad, q2, q3, cf2.cfg.land]);
const [k3] = await call(PA, 'POST', 'pd/calc', { ym }), [, m3] = await call(PA, 'GET', 'pd/month?ym=' + ym), c3 = m3.rows.find(x => x.uid === C1.id), f3 = m3.rows.find(x => x.uid === F1.id), [, pc3] = await call(PA, 'GET', `pd/person?ym=${ym}&uid=${C1.id}`), ty3 = pc3.row.data.rows.find(x => x.stn === 'NRT'), [, pf3] = await call(PA, 'GET', `pd/person?ym=${ym}&uid=${F1.id}`), kx3 = pf3.row.data.rows.find(x => x.stn === 'KIX');
ck(k3 === 200 && ty3 && ty3.hr === 3.5 && ty3.amt === 10.15 && /조 1 · 중 2/.test(ty3.note) && kx3 && kx3.cur === 'MNT' && kx3.hr === 13000 && kx3.amt === 422500 && c3.rnk === 'CC' && c3.land && c3.land.n === 6 && c3.land.amt === 90000 && c3.land.plan === 2 && f3.land.amt === 60000 && m3.lsum.KRW.amt === 150000, '3.69.0 계산: 승무원 단가 3.5 · 호텔 조식 1 · 중식 2끼 공제 = 10.15 · 기장 MNT 13,000 × 32.5h · 이착륙 6회 × 15,000(계획 2회 표시) · 기장 2회 × 30,000', [ty3, kx3 && [kx3.cur, kx3.hr, kx3.amt], c3.land, f3.land, m3.lsum]);
const FX = { USD: { KRW: 1450, JPY: 155 }, MNT: { USD: 0.0003, KRW: 0.435, JPY: 0.0465 }, KRW: { JPY: 0.1069 } };
const [z1, zj] = await call(PA, 'POST', 'pd/close', { ym, fx: { USD: FX.USD, KRW: FX.KRW } }), [z2] = await call(PA, 'POST', 'pd/close', { ym, fx: FX }), [z3] = await call(PA, 'POST', `pay/runs/${rn.id}/calc`, {});
const sc3 = sl(C1), sf3 = sl(F1), I = (S, re) => (S.res.items || []).find(x => re.test(x.nm));
ck(z1 === 400 && /MNT/.test(zj.err) && z2 === 200 && z3 === 200 && I(sc3, /^해외 체재비$/).amt === Math.round((10.15 + 10 + 25.8) * 1450) && I(sc3, /^이착륙 수당$/).amt === 90000 && I(sf3, /滞在費/).amt === Math.round(422500 * 0.0465) && I(sf3, /離着陸手当/).amt === Math.round(60000 * 0.1069) && sc3.inp.pd.la.n === 6, '3.69.0 확정 · 급여: MNT 환율 필수 · 원 급여 체재비 + 이착륙 수당 · 엔 급여 MNT → 엔 · 원 → 엔', [z1, zj.err, z2, z3, I(sc3, /체재비/), I(sc3, /이착륙/), I(sf3, /滞在費/), I(sf3, /離着陸/)]);
console.log(`\n== gapi_pd: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
