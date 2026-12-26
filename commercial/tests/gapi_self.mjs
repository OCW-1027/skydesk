// node tests/gapi_self.mjs — 3.132.0 G2 셀프 서비스: 인사 관리 「수정 이력」(GET hr/selfchg) — 본인이 마지막으로 수정한 구분 · 요약 · 기간 · 권한 범위 · 호출 수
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
const uid = db.prepare(`SELECT id FROM users WHERE lid='localtest'`).get().id, T = Date.now(), D = 864e5;
await req(db, 'hr/prof', { cookie: C });   // 표 만들기
const U = db.prepare(`INSERT INTO users(id, lid, nm, dept, role, ct, u, del) VALUES(?,?,?,?,'E',1,1,?)`), P = db.prepare(`INSERT INTO hr_prof(uid, sec, data, t, by_uid) VALUES(?,?,?,?,?)`);
[['s1', '영업팀', 0], ['s2', '영업팀', 0], ['s3', '영업팀', 0], ['s4', '영업팀', 0], ['s5', '영업팀', 0], ['s6', '영업팀', 1], ['s7', '운항팀', 0]].forEach(([id, dp, del]) => U.run(id, 'l' + id, '가상' + id, dp, del));
P.run('s1', 'fam', JSON.stringify([{ rel: 'sp', nm: '가상 배우자', live: 1, dep: 1 }, { rel: 'ch', nm: '가상 자녀', live: 1, dep: 0 }]), T - 2 * D, 's1');
P.run('s2', 'addr', JSON.stringify({ zip: '100-0001', addr: '가상시 가상구 1-2-3', ename: '가상 가족', erel: '배우자', etel: '000' }), T - 5 * D, 's2');
const soon = new Date(T + 30 * D).toISOString().slice(0, 10);
P.run('s3', 'lic', JSON.stringify([{ nm: '가상 자격', d2: soon }, { nm: '가상 자격2', d2: '2099-01-01' }]), T - 200 * D, 's3');
P.run('s4', 'fam', JSON.stringify([{ rel: 'sp', nm: '가상', dep: 1 }]), T - 1 * D, uid);   // 인사 담당이 수정 → 안 나옴
P.run('s5', 'rew', JSON.stringify([{ kind: '가상 포상' }]), T - 1 * D, 's5');          // 포상은 본인 구분 아님 → 안 나옴
P.run('s6', 'fam', JSON.stringify([]), T - 1 * D, 's6');                                // 지운 사람 → 안 나옴
P.run('s7', 'addr', JSON.stringify({ addr: '가상' }), T - 1 * D, 's7');
// 본인이 화면에서 수정한 경우(경로 그대로): 담당자 본인의 주소 저장
const w = await req(db, 'hr/prof', { cookie: C, body: { uid, sec: 'addr', data: { addr: '가상 본인 주소' }, t0: 0 } }); ck(w.j.ok, '본인 주소 저장', w.j);
const a = await req(db, 'hr/selfchg', { cookie: C }), R = a.j.rows || [];
ck(a.r.status === 200 && a.j.days === 90, '기본 90일 응답', a.j);
ck(a.st.calls <= 15, `호출 수 ${a.st.calls}회(15회 이내 — 세션 · 권한 · 표 확인 포함, 목록 읽기 1회)`);
ck(R.map(x => x.uid).sort().join() === [uid, 's1', 's2', 's7'].sort().join(), '본인이 마지막으로 수정한 구분만(인사 담당이 수정한 것 · 포상 · 지운 사람 · 90일 밖 제외)', R.map(x => [x.uid, x.sec]));
const r1 = R.find(x => x.uid === 's1'); ck(r1 && r1.pay === 1 && r1.sum === '가족 2명 · 부양 1명 · 동거 2명', '가족사항 요약 · 급여 확인 표시', r1);
const r2 = R.find(x => x.uid === 's2'); ck(r2 && r2.pay === 1 && /100-0001 가상시/.test(r2.sum) && /비상 연락처 가상 가족\(배우자\)/.test(r2.sum), '주소 요약', r2);
ck(R[0].t >= R[R.length - 1].t, '최근 수정한 것부터');
const y = await req(db, 'hr/selfchg?days=365', { cookie: C }), r3 = (y.j.rows || []).find(x => x.uid === 's3');
ck(r3 && r3.pay === 0 && r3.sum === `2건 · 90일 내 만료 1건(최초 ${soon})`, '365일: 자격 요약 · 급여 확인 아님', r3);
const z = await req(db, 'hr/selfchg?days=3', { cookie: C }); ck(z.j.days === 7, '기간 최소 7일로 맞춤', z.j.days);
const z2 = await req(db, 'hr/selfchg?days=9999', { cookie: C }); ck(z2.j.days === 365, '기간 최대 365일로 맞춤', z2.j.days);
// 3.133.0 G3: 회사 영문 정보(영문 증명서) — 보낸 때만 바꿈
const co1 = await req(db, 'cert/co', { cookie: C, body: { co_nm: '(가상) 트윈항공', co_ceo: '가상 대표', co_addr: '', co_tel: '', co_nm_en: 'Twin Air (fictional)', co_ceo_en: 'KIM Gasang', co_addr_en: '1-2-3 Fictional-ku' } });
const g1 = (await req(db, 'cert/co', { cookie: C })).j.co || {};
ck(co1.j.ok && g1.co_nm_en === 'Twin Air (fictional)' && g1.co_ceo_en === 'KIM Gasang' && g1.co_addr_en === '1-2-3 Fictional-ku', '회사 영문 정보 저장 · 읽기', g1);
await req(db, 'cert/co', { cookie: C, body: { co_nm: '(가상) 트윈항공', co_ceo: '가상 대표', co_addr: '', co_tel: '' } });
const g2 = (await req(db, 'cert/co', { cookie: C })).j.co || {}; ck(g2.co_nm_en === 'Twin Air (fictional)', '영문 칸을 보내지 않으면 그대로(옛 화면)', g2);
// 권한: 메이커 · 관리 권한을 빼면 404, 영업팀만 보는 인사 2 → 영업팀만
db.exec(`UPDATE users SET mk=0 WHERE id='${uid}'`);
const b = await req(db, 'hr/selfchg', { cookie: C }); ck(b.r.status === 404, '인사 2단계 권한 없으면 404', b.r.status);
db.exec(`INSERT INTO acl(id,sys,lvl,wk,who,scope,depts) VALUES('a1','hr',2,'u','${uid}','list','["영업팀"]')`);
const c = await req(db, 'hr/selfchg', { cookie: C }), RC = c.j.rows || [];
ck(c.r.status === 200 && RC.length === 2 && RC.every(x => x.dept === '영업팀'), '영업팀 범위만(운항팀 · 다른 부서 본인 기록 제외)', RC.map(x => [x.uid, x.dept]));
db.exec(`UPDATE acl SET lvl=1 WHERE id='a1'`);
const e = await req(db, 'hr/selfchg', { cookie: C }); ck(e.r.status === 404, '인사 1단계(본인만)면 404', e.r.status);
console.log(`\n== gapi_self: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
