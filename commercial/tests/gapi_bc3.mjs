// node tests/gapi_bc3.mjs — A6 3단계(3.193.0): 회사 단위 「서버에만 저장」 · 동기화 신호 · 저장 확인(live · gen · acl) · 편성 비교 일감(임대 → 알림 저장과 한 거래)
// 로컬 SQLite. 요청 하나에서 D1 호출 50회를 넘으면 실패(무료 한도).
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../server/garrula_api.js';

let OK = 0; const BAD = [];
const ck = (c, m, x) => { if (c) { OK++; console.log('ok   ' + m); } else { BAD.push(m); console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const one = (db, s) => { const r = db.prepare(s).get(); return r ? Object.values(r)[0] : undefined; };
function d1(db, o = {}) {
  const st = { calls: 0 };
  const hit = () => { if (++st.calls > (o.limit || 50)) throw Error('D1 limit'); };
  const stmt = (sql, a = []) => ({ sql, args: a, bind: (...v) => stmt(sql, v.map(x => x ?? null)),
    first() { hit(); return db.prepare(sql).get(...a) ?? null; },
    all() { hit(); if (a.length > 100) throw Error('D1 bind limit'); return { results: db.prepare(sql).all(...a) }; },
    run(inner) { if (!inner) hit(); const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; } });
  const GDB = { prepare: stmt, batch(list) { hit(); db.exec('BEGIN'); try { const out = list.map(x => x.run(true)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
  return { GDB, st };
}
const ENV = { SD_COMPANY: 'co-a' };
async function req(db, path, o = {}) {
  const { GDB, st } = d1(db, o);
  if (onRequest._t && onRequest._t.G) Object.assign(onRequest._t.G, { ok: 0, wait: 0 });
  const origin = 'https://test.invalid', body = o.body;
  const request = new Request(origin + '/api/g/' + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { Origin: origin, 'X-G': '1', Cookie: o.cookie || '', 'Content-Type': 'application/json' } });
  const r = await onRequest({ request, env: Object.assign({ GDB }, o.env === undefined ? ENV : o.env), waitUntil() { } });
  const j = await r.json().catch(() => ({}));
  return { r, j, st, s: r.status, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
}
const I = (k, rv, o = {}) => Object.assign({ tb: 'inst', k, rv, d1: '2027-01-10', stn: 'ICN', t0: '', body: { dt: 5, fr: 'ICN', to: 'NRT' } }, o);
const db = new DatabaseSync(':memory:');
const s0 = await req(db, 'setup', { body: { lid: 'localtest', nm: '가상메이커', dept: '운항관리팀', pw: crypto.randomUUID() + crypto.randomUUID().toUpperCase() } }), C = s0.cookie;
const P = (p, body = {}, o = {}) => req(db, p, Object.assign({ cookie: C, body }, o)), G = (p, o = {}) => req(db, p, Object.assign({ cookie: C }, o));
const sig = async () => (await G('sync?ev=0&cv=')).j.bc;
const n = (t, w = '') => one(db, `SELECT COUNT(*) FROM ${t} ${w}`);
const from = Date.UTC(2027, 0, 1), to = Date.UTC(2027, 1, 1), item = (i, d = from + 864e5) => ({ id: `time:VL${1000 + i}:${i}`, kind: 'time', k: 'VL' + (1000 + i), d, info: { fn: 'VL' + (1000 + i) } });

/* 1) 꺼진 회사: 신호 없음 · 기존 방식 그대로 */
ck((await sig()) === undefined, 'L01 바차트 서버 저장을 쓰지 않는 회사: 동기화 응답에 신호 없음');
ck((await P('admin/bc/on')).j.on === true, 'L02 서버 저장 켬(2단계 상태)');
ck((await sig()) === undefined, 'L03 「서버에만 저장」이 꺼져 있으면 신호 없음');
{ const a = await P('crew/alerts', { from, to, items: [item(0)] }); ck(a.s === 200 && a.j.added === 1, 'L04 꺼져 있을 때는 기기 비교의 알림 저장 그대로', [a.s, a.j]); }
{ const a = await P('bc/cmp/lease', { tab: 'tab-aaaa' }), b = await P('bc/save', { rid: 'x1', live: 1, gen: 1, acl: 'x', rows: [I('VL1000|2027-01-10|ICN', 0)] });
  ck(a.s === 409 && a.j.off && b.s === 409 && b.j.off && n('bc_inst') === 0, 'L05 꺼져 있으면 임대 · 화면 엔진 저장 거절(409 off · 쓰기 0)', [a.s, b.s]); }
{ const a = await P('admin/bc/live', { on: true }); ck(a.s === 409 && a.j.empty, 'L06 올린 자료가 없으면 켜지 않음(empty)', [a.s, a.j]);
  const b = await P('bc/save', { rid: 'seed', rows: [I('VL1000|2027-01-10|ICN', 0), I('VL1001|2027-01-10|ICN', 0)] }); ck(b.s === 200 && b.j.seq === 1, 'L07 자료 올림', b.j);
  const c = await P('admin/bc/live', { on: true }); ck(c.s === 200 && c.j.live === true && n('audit', "WHERE act='bc_live_on'") === 1, 'L08 켜짐 · 감사 기록', c.j); }
const st = (await G('bc/state')).j, ACL = st.acl;
ck(st.live === 1 && st.company === 'co-a' && st.uid && st.r === 1 && st.w === 1 && typeof ACL === 'string', 'L09 상태: live · 회사 · 계정 · 권한 표시', st);
{ const s = await sig(), r = await G('sync?ev=0&cv='); ck(s && s.live === 1 && s.gen === 1 && s.seq === 1 && s.cmp === 2 && r.st.calls <= 50, 'L10 신호: 순번 1 · 기다리는 비교 2(편 저장 1 + 회사 날짜 1) · D1 호출 50회 안', [s, r.st.calls]); }

/* 2) 화면 엔진 저장: live · gen · acl 확인 */
{ const a = await P('bc/save', { rid: 'e1', live: 1, gen: 1, acl: ACL, rows: [I('VL1000|2027-01-10|ICN', 1, { body: { dt: 9, fr: 'ICN', to: 'NRT' } })] });
  ck(a.s === 200 && a.j.seq === 2 && a.st.calls <= 50, 'L11 엔진 저장(순번 2) · D1 호출 50회 안', [a.s, a.j, a.st.calls]);
  const b = await P('bc/save', { rid: 'e2', live: 1, gen: 2, acl: ACL, rows: [I('VL1001|2027-01-10|ICN', 1)] }), c = await P('bc/save', { rid: 'e3', live: 1, gen: 1, acl: '0:r.r.r', rows: [I('VL1001|2027-01-10|ICN', 1)] });
  ck(b.s === 409 && b.j.resync && c.s === 409 && c.j.resync && one(db, "SELECT v FROM bc_meta WHERE k='seq'") === '2', 'L12 세대 · 권한 표시가 다르면 처음부터 다시(409 resync · 쓰기 0)', [b.s, c.s]);
  const d = await P('bc/save', { rid: 'e1', live: 1, gen: 1, acl: ACL, rows: [I('VL1000|2027-01-10|ICN', 1, { body: { dt: 9, fr: 'ICN', to: 'NRT' } })] });
  ck(d.s === 200 && d.j.again && d.j.seq === 2, 'L13 같은 요청 번호 재전송은 영수증으로 한 번만', d.j); }

/* 3) 편성 비교 일감 */
{ const a = await P('crew/alerts', { from, to, items: [item(0), item(1)] }); ck(a.s === 409 && a.j.live === 1 && n('cr_alerts') === 1, 'L14 켜진 뒤에는 일감 없이 보낸 알림 저장 거절(쓰기 0)', [a.s, a.j]); }
const L1 = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j;
ck(L1.ok && L1.seq === 2 && L1.jobs.length === 2 && L1.jobs.some(j => j[0] === '2027-01|ICN') && L1.jobs.some(j => j[0] === '*'), 'L15 임대: 편 저장 일감 + 회사 날짜 일감 · 지금 순번', L1);
ck((await sig()).cmp === 0, 'L16 임대 중에는 기다리는 비교 0');
{ const b = (await P('bc/cmp/lease', { tab: 'tab-bbbb' })).j; ck(b.ok && b.jobs.length === 0, 'L17 다른 화면은 임대할 일감 없음', b);
  const c = await P('crew/alerts', { from, to, items: [item(0), item(1)], bc: { tab: 'tab-bbbb', jobs: L1.jobs } }); ck(c.s === 409 && c.j.stale && n('cr_alerts') === 1, 'L18 임대하지 않은 화면의 알림 저장 거절(쓰기 0)', [c.s, c.j]);
  const d = await P('crew/alerts', { from, to, items: [item(0), item(1)], bc: { tab: 'tab-aaaa', jobs: L1.jobs.slice(0, 1) } }); ck(d.s === 409 && d.j.stale && n('cr_alerts') === 1, 'L19 임대한 일감을 다 넣지 않으면 거절', [d.s, d.j]); }
{ const a = await P('crew/alerts', { from, to, items: [item(0), item(1)], bc: { tab: 'tab-aaaa', jobs: L1.jobs, res_h: 'h1', obs: { n: 2, unsent: 1, behind: 1 } } });
  ck(a.s === 200 && a.j.added === 1 && n('cr_alerts') === 2 && n('bc_cmp', "WHERE st='done'") === 2 && n('bc_cmp_done') === 2 && a.st.calls <= 50, 'L20 임대한 화면: 알림 저장 + 일감 완료 한 거래 · D1 호출 50회 안', [a.s, a.j, a.st.calls]);
  ck(one(db, "SELECT res_h FROM bc_cmp WHERE id='*'") === 'h1' && /미확정 자료로 저장 2회/.test(one(db, "SELECT tgt FROM audit WHERE act='bc_cmp' ORDER BY rowid DESC LIMIT 1")), 'L21 결과 지문 · 관찰 기록(기기 자동 비교였다면 2회)', one(db, "SELECT tgt FROM audit WHERE act='bc_cmp' ORDER BY rowid DESC LIMIT 1"));
  const b = await P('crew/alerts', { from, to, items: [item(0)], bc: { tab: 'tab-aaaa', jobs: L1.jobs } }); ck(b.s === 409 && b.j.stale && n('cr_alerts', "WHERE st='open'") === 2, 'L22 끝난 일감으로 다시 저장 거절', [b.s, b.j]); }
/* 계산하는 사이 편이 변경됨 */
{ await P('bc/save', { rid: 'e5', live: 1, gen: 1, acl: ACL, rows: [I('VL1001|2027-01-10|ICN', 1, { body: { dt: 30, fr: 'ICN', to: 'NRT' } })] });
  ck((await sig()).cmp === 1, 'L23 편 저장 → 기다리는 비교 1');
  const L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; ck(L.jobs.length === 1 && L.jobs[0][0] === '2027-01|ICN' && L.seq === 3, 'L24 임대(순번 3)', L);
  await P('bc/save', { rid: 'e6', live: 1, gen: 1, acl: ACL, rows: [I('VL1001|2027-01-10|ICN', 3, { body: { dt: 40, fr: 'ICN', to: 'NRT' } })] });
  const a = await P('crew/alerts', { from, to, items: [item(0), item(1), item(2)], bc: { tab: 'tab-aaaa', jobs: L.jobs } });
  ck(a.s === 409 && a.j.stale && n('cr_alerts') === 2 && n('bc_cmp', "WHERE st='wait'") === 1, 'L25 계산 중 같은 달 · 베이스의 편이 변경됨 → 알림 저장 거절(쓰기 0) · 일감은 다시 대기', [a.s, a.j]);
  const L2 = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; ck(L2.jobs.length === 1 && L2.jobs[0][1] !== L.jobs[0][1] && L2.jobs[0][2] > L.jobs[0][2] && L2.seq === 4, 'L26 다시 임대: 새 판 · 임대 세대 +', L2);
  const b = await P('crew/alerts', { from, to, items: [item(0), item(1), item(2)], bc: { tab: 'tab-aaaa', jobs: L2.jobs } }); ck(b.s === 200 && n('cr_alerts') === 3 && n('bc_cmp', "WHERE st<>'done'") === 0, 'L27 최신 자료로 다시 비교해 저장', [b.s, b.j]); }
/* 임대 만료 · 넘겨받기 */
{ await P('bc/save', { rid: 'e7', live: 1, gen: 1, acl: ACL, rows: [I('VL1000|2027-01-10|ICN', 2, { body: { dt: 1, fr: 'ICN', to: 'NRT' } })] });
  const A = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; db.exec("UPDATE bc_cmp SET lease_exp=1 WHERE st='lease'");
  ck((await sig()).cmp === 1, 'L28 임대 시간이 지나면 다시 기다리는 비교로 셈');
  const B = (await P('bc/cmp/lease', { tab: 'tab-bbbb' })).j; ck(B.jobs.length === 1 && B.jobs[0][2] === A.jobs[0][2] + 1, 'L29 다른 화면이 넘겨받음(임대 세대 +1)', [A, B]);
  const a = await P('crew/alerts', { from, to, items: [item(0)], bc: { tab: 'tab-aaaa', jobs: A.jobs } }); ck(a.s === 409 && a.j.stale && n('cr_alerts', "WHERE st='open'") === 3, 'L30 만료 후 늦게 온 결과 거절', [a.s, a.j]);
  const b = await P('bc/cmp/done', { bc: { tab: 'tab-bbbb', jobs: B.jobs, res_h: 'same' } }); ck(b.s === 200 && n('bc_cmp', "WHERE st<>'done'") === 0, 'L31 알림 변경 없는 비교의 일감 완료(bc/cmp/done)', [b.s, b.j]); }
/* 서버에 없는 자료 변경 → 전체 다시 */
{ const a = await P('bc/cmp/need'); ck(a.s === 200 && (await sig()).cmp === 1 && one(db, "SELECT st FROM bc_cmp WHERE id='*'") === 'wait', 'L32 패턴 · 부정기편 변경 → 전체 다시 일감', a.j);
  const L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j, b = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs } }); ck(b.s === 200 && (await sig()).cmp === 0, 'L33 임대 · 완료', b.j);
  db.exec("UPDATE bc_meta SET v='2000-01-01' WHERE k='cmp_day'"); ck((await sig()).cmp === 1, 'L34 회사 날짜가 변경되면 기다리는 비교 1(저장이 없어도)');
  const L2 = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; ck(L2.jobs.length === 1 && L2.jobs[0][0] === '*' && one(db, "SELECT v FROM bc_meta WHERE k='cmp_day'") !== '2000-01-01', 'L35 임대할 때 날짜 일감을 한 번 만듦', L2);
  await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L2.jobs } }); }
/* 일감이 많이 쌓임(GPT 3.193.0 P2) */
{ const q = db.prepare("INSERT INTO bc_cmp(id, ym, stn, need, need_h) VALUES(?,?,?,'{}','1:9')"); for (let i = 0; i < 260; i++) q.run(`2027-0${1 + i % 9}|S${i}`, `2027-0${1 + i % 9}`, 'S' + i);
  const L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; ck(L.jobs.length === 1 && L.jobs[0][0] === '*' && n('bc_cmp', "WHERE st='wait'") === 0, 'L40 일감이 100건을 넘으면 「전체 다시」 하나로 모아 임대', L.jobs.length);
  const b = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs } }); ck(b.s === 200 && (await sig()).cmp === 0, 'L41 한 번에 완료', b.j); }
/* 권한 없는 계정 */
{ const u = await P('admin/users', { lid: 'emp01', nm: '한지우', dept: '영업기획팀', role: 'E' }), l = await req(db, 'login', { body: { lid: 'emp01', pw: u.j.tmp } }), npw = crypto.randomUUID() + 'Aa1!';
  await req(db, 'pw', { cookie: l.cookie, body: { old: u.j.tmp, pw: npw } }); const l2 = await req(db, 'login', { body: { lid: 'emp01', pw: npw } }), CE = l2.cookie || l.cookie;
  const a = await req(db, 'bc/cmp/lease', { cookie: CE, body: { tab: 'tab-cccc' } }), b = await req(db, 'admin/bc/live', { cookie: CE, body: { on: false } }), c = await req(db, 'bc/state', { cookie: CE });
  ck(a.s === 403 && b.s === 403 && one(db, "SELECT v FROM bc_meta WHERE k='live'") === '1', 'L36 편성 권한이 없는 계정은 임대 불가 · 일반 계정은 켜기 · 끄기 불가', [a.s, b.s, c.j]); }
/* 3.196.0 스케줄 · 기재 기준: 새 판 등록 → 전체 다시 일감 · 임대 응답에 판 · 옛 판으로 계산한 완료는 거절(GPT P1) */
{ const { gzipSync } = await import('node:zlib'), { createHash } = await import('node:crypto'), H = u => createHash('sha256').update(u).digest('hex');
  const put = async (prev, o) => { const z = gzipSync(Buffer.from(JSON.stringify(o))), a = await P('bc/pub/start', { prev_v: prev, n: 1, bytes: z.length, hash: H(z) }); await P('bc/pub/part', { id: a.j.id, i: 0, hash: H(z), body: z.toString('base64') }); return P('bc/pub/done', { id: a.j.id }); };
  let L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; if (L.jobs.length) await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs, base: L.base } });
  const p1 = await put(0, { x: 1 }), s1 = await sig(); ck(p1.s === 200 && p1.st.calls <= 50 && s1.base === 1 && s1.cmp === 1, 'L50 기준 등록 → 신호의 판 1 · 전체 다시 일감 1', [p1.j, s1]);
  L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; const b0 = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs, base: 0 } }), b1 = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs } });
  ck(L.base === 1 && b0.s === 409 && b0.j.stale && b1.s === 409 && (await sig()).cmp === 0, 'L51 옛 기준(0판)으로 계산한 완료는 거절 · 임대 응답에 기준 판', [L, b0.j, b1.s]);
  const c0 = await P('crew/alerts', { from, to, items: [], bc: { tab: 'tab-aaaa', jobs: L.jobs, base: 0 } }); ck(c0.s === 409 && c0.j.stale, 'L52 옛 기준으로 계산한 알림 저장도 거절', [c0.s, c0.j]);
  const p2 = await put(1, { x: 2 }), d1 = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs, base: 1 } }); ck(p2.s === 200 && d1.s === 409, 'L53 임대한 사이 새 기준이 등록되면 그 완료는 거절', [p2.j, d1.j]);
  L = (await P('bc/cmp/lease', { tab: 'tab-aaaa' })).j; const d2 = await P('bc/cmp/done', { bc: { tab: 'tab-aaaa', jobs: L.jobs, base: L.base } }); ck(L.base === 2 && d2.s === 200 && (await sig()).cmp === 0, 'L54 최신 기준으로 다시 계산하면 완료', [L.base, d2.j]);
  for (let v = 2; v < 7; v++) await put(v, { x: v + 1 }); ck((await sig()).base === 7 && n('bc_base') === 5 && n('bc_pub', 'WHERE done=1') === 7, 'L55 조각은 최근 5판만 보관 · 등록 기록은 모두 유지', [n('bc_base'), n('bc_pub')]);
  const g = await G('bc/base'); ck(g.j.base_v === 7 && g.j.by === '가상메이커', 'L56 지금 판의 등록자 이름', g.j); }
/* 끄기 */
{ const a = await P('admin/bc/live', { on: false }); ck(a.s === 200 && a.j.live === false && (await sig()) === undefined, 'L37 끄면 신호 없음', a.j);
  const b = await P('crew/alerts', { from, to, items: [item(0), item(1), item(2), item(3)] }); ck(b.s === 200 && b.j.added === 1, 'L38 끈 뒤에는 기기 비교의 알림 저장을 다시 받음', [b.s, b.j]);
  await P('admin/bc/live', { on: true }); const c = await P('admin/bc/off'); ck(c.j.on === false && c.j.live === false && one(db, "SELECT v FROM bc_meta WHERE k='live'") === '0', 'L39 서버 저장 전체를 끄면 「서버에만 저장」도 꺼짐', c.j); }

console.log(`\n== gapi_bc3: ${OK} ok / ${BAD.length} FAIL`, BAD);
process.exit(BAD.length ? 1 : 0);
