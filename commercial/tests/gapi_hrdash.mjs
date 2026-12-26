// node tests/gapi_hrdash.mjs — 3.129.0 G2 인사 대시보드(GET hr/dash): 이직률 · 1년 안 퇴직 · 평균 근속 · 근속 분포 · 연차 소진율 · 촉진 대상 · 권한 범위 · 호출 수
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../server/garrula_api.js';
let OK = 0; const BAD = [];
const ck = (c, m, x) => { if (c) { OK++; console.log('ok   ' + m); } else { BAD.push(m); console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
function d1(db, o = {}) { const st = { calls: 0 }; const hit = () => { if (++st.calls > (o.limit || 50)) throw Error('D1 limit'); };
  const stmt = (sql, a = []) => ({ sql, bind: (...v) => stmt(sql, v.map(x => x ?? null)), first() { hit(); return db.prepare(sql).get(...a) ?? null; }, all() { hit(); return { results: db.prepare(sql).all(...a) }; }, run(inner) { if (!inner) hit(); const r = db.prepare(sql).run(...a); return { meta: { changes: r.changes } }; } });
  return { GDB: { prepare: stmt, batch(list) { hit(); db.exec('BEGIN'); try { const o2 = list.map(x => x.run(true)); db.exec('COMMIT'); return o2; } catch (e) { db.exec('ROLLBACK'); throw e; } } }, st }; }
async function req(db, path, o = {}) { const { GDB, st } = d1(db, o); if (onRequest._t && onRequest._t.G) Object.assign(onRequest._t.G, { ok: 0, wait: 0 });
  const origin = 'https://test.invalid', body = o.body; const r = await onRequest({ request: new Request(origin + '/api/g/' + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { Origin: origin, 'X-G': '1', Cookie: o.cookie || '', 'Content-Type': 'application/json' } }), env: { GDB }, waitUntil() { } });
  return { r, j: await r.json().catch(() => ({})), st, cookie: (r.headers.get('set-cookie') || '').split(';')[0] }; }
const db = new DatabaseSync(':memory:'), s = await req(db, 'setup', { body: { lid: 'localtest', nm: '가상담당', dept: '인사팀', pw: crypto.randomUUID() + crypto.randomUUID().toUpperCase() } }), C = s.cookie;
const td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), dA = n => new Date(Date.parse(td + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), ms = d => Date.parse(d + 'T00:00:00Z') - 9 * 3600e3;
const U = db.prepare(`INSERT INTO users(id, lid, nm, dept, role, ct, u) VALUES(?,?,?,?,'E',1,1)`), H = db.prepare(`INSERT INTO hr_emp(uid, join_d, leave_d, st) VALUES(?,?,?,?)`), L = db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, note, src, ref, st, t, u) VALUES(?1,?2,'lv',?3,?4,?5,?6,'apv',?1,'ok',1,1)`);
// 영업팀 10명 재직(근속 0.5 · 2 · 4 · 7 · 12년 각 2명), 영업팀 퇴직 2명(최근 12개월, 1명은 입사 6개월 만), 운항팀 재직 4명 · 퇴직 2명
const P = [];
[[0.5, 2], [2, 2], [4, 2], [7, 2], [12, 2]].forEach(([y, k]) => { for (let i = 0; i < k; i++) P.push(['s' + P.length, '영업팀', dA(-Math.round(y * 365.25) - 20 - i), '', 'on']); });
P.push(['so1', '영업팀', dA(-200), dA(-20), 'out'], ['so2', '영업팀', dA(-1500), dA(-100), 'out']);
for (let i = 0; i < 4; i++) P.push(['o' + i, '운항팀', dA(-3000 - i), '', 'on']); P.push(['oo1', '운항팀', dA(-900), dA(-30), 'out'], ['oo2', '운항팀', dA(-800), dA(-60), 'out']);
P.push(['old', '영업팀', dA(-3000), dA(-500), 'out']);   // 12개월보다 전 퇴직 — 이직률에 안 셈
for (const [id, dp, j, l, st] of P) { U.run(id, 'l' + id, '가상' + id, dp); H.run(id, j, l, st); }
// 연차 촉진 대상: 근속 7년 직원 s6 — 연차 연도 끝이 90일 안이 되도록 입사일 조정, 사용 2일
db.exec(`UPDATE hr_emp SET join_d='${dA(-(7 * 365 + 330))}' WHERE uid='s6'`);
L.run('lv1', 's6', ms(dA(-40)), ms(dA(-38)), 2, '연차'); L.run('lv2', 's7', ms(dA(-10)), ms(dA(-5)), 5, '연차'); L.run('lv3', 's7', ms(dA(-3)), ms(dA(-2)), 1, '병가');
const a = await req(db, 'hr/dash', { cookie: C }), D = a.j;
ck(a.r.status === 200 && D.ok, '대시보드 응답 200', a.j);
ck(a.st.calls <= 20, `호출 수 ${a.st.calls}회(20회 이내)`);
const onN = 15;   // 영업 10 + 운항 4 + 설정 관리자(입사일 없음 → 제외) → 14? 관리자는 hr_emp 없음
ck(D.on === 14 && D.out12 === 4, `재직 ${D.on} · 최근 12개월 퇴직 ${D.out12}(12개월보다 전 퇴직 제외)`, [D.on, D.out12]);
ck(D.earlyN === 1 && Math.abs(D.early - 25) < 0.01, `1년 안 퇴직 1명(25%)`, [D.earlyN, D.early]);
ck(D.turn > 20 && D.turn < 30, `이직률 ${D.turn}%(퇴직 4 ÷ 평균 인원)`, D.turn);
ck(D.dist.map(x => x.n).join() === '2,2,2,6,2', '근속 분포(1년 미만 · 1 ~ 3 · 3 ~ 5 · 5 ~ 10 · 10년 이상)', D.dist);
const sales = D.rows.find(x => x.dept === '영업팀'); ck(sales && sales.on === 10 && sales.out === 2, '부서별 표: 영업팀 재직 10 · 퇴직 2', sales);
ck(D.push.some(x => x.uid === 's6' && x.used === 2 && x.left > 5) && !D.push.some(x => x.uid === 's0'), '연차 촉진 대상: 연차 연도 끝 90일 안 · 5일 이상 남은 사람만(1년 미만 제외)', D.push);
ck(D.lv != null && D.lv > 0 && D.lv < 10, `연차 소진율 ${D.lv}%(병가는 빼고 연차만)`, D.lv);
// 3.129.2 교육 대장 만료 → 인원 현황 만료 목록(같은 과정은 가장 늦은 만료일만)
db.exec(`INSERT INTO trn_courses(id,nm,valid_m,u) VALUES('c1','비상탈출 정기훈련',12,1),('c2','위험물 교육',24,1)`);
const TR = db.prepare(`INSERT INTO trn_recs(id,uid,course,d,exp,t) VALUES(?,?,?,?,?,1)`);
TR.run('t1', 's1', 'c1', dA(-340), dA(25)); TR.run('t2', 's2', 'c1', dA(-700), dA(-5)); TR.run('t3', 's2', 'c1', dA(-10), dA(355)); TR.run('t4', 's3', 'c2', dA(-700), dA(-3));
const ts = (await req(db, 'hr/stats', { cookie: C })).j, tl = (ts.lexp || []).filter(x => x.sec === 'trn');
ck(tl.length === 2 && tl.some(x => x.uid === 's1' && !x.late && x.what === '비상탈출 정기훈련') && tl.some(x => x.uid === 's3' && x.late) && !tl.some(x => x.uid === 's2'), '교육 만료: 90일 안 · 지난 것, 다시 받은 사람(s2)은 빠짐', tl);
// 권한: 일반 관리자 · 영업팀만 보는 인사 권한 + 근태 권한 없음
const uid = db.prepare(`SELECT id FROM users WHERE lid='localtest'`).get().id; db.exec(`UPDATE users SET mk=0 WHERE id='${uid}'`);
const b = await req(db, 'hr/dash', { cookie: C }); ck(b.r.status === 404, '인사 2단계 권한 없으면 404', b.r.status);
db.exec(`INSERT INTO acl(id,sys,lvl,wk,who,scope,depts) VALUES('a1','hr',2,'u','${uid}','list','["영업팀"]')`);
const c = await req(db, 'hr/dash', { cookie: C });
ck(c.r.status === 200 && c.j.on === 10 && c.j.rows.every(x => x.dept === '영업팀') && c.j.lv === null && c.j.pushN === 0, '영업팀 범위만 · 근태 권한 없으면 연차 숫자 없음', c.j);
const d = await req(db, 'hr/dash?dept=' + encodeURIComponent('운항팀'), { cookie: C }); ck(d.r.status === 200 && d.j.on === 0, '범위 밖 부서를 선택해도 0명', d.j.on);
console.log(`\n== gapi_hrdash: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
