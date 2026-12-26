// 3.153.0 직원 일괄 등록 — 전자우편 · 회사 계정 로그인 허용 · 부서별 할 일 알림 한 번 · 비밀번호 없는 계정 처리. 가상 직원만
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ob3_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let NQ = 0, FAIL = null; const inj = sql => { if (FAIL && FAIL.test(sql)) { const f = FAIL; FAIL = null; throw new Error('inject ' + f); } };
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { NQ++; inj(this.sql); const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { NQ++; return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run(inB) { if (!inB) NQ++; inj(this.sql); const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { NQ++; const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run(1)); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
setInterval(() => { }, 1000);   // AbortSignal.timeout의 타이머는 프로세스를 붙잡지 않음 — 시간 초과 시험 동안 살려 둠
const IDP = makeIdp(); globalThis.fetch = IDP.wrap(globalThis.fetch);
const ENV0 = { GDB, SSO_ISSUER: IDP.iss, SSO_CLIENT_ID: IDP.cid, SSO_CLIENT_SECRET: IDP.secret, SSO_DOMAINS: 'corp.test, sub.corp.test', SD_COMPANY: 'vela-test' }; let env = Object.assign({}, ENV0);
const O = 'https://g.test';
let bn = 1; const B = ip => ({ jar: new Map(), ip: ip || '10.1.0.' + (bn++ % 250) });   // 브라우저 하나 = 쿠키 통 하나
async function raw(S, m, p, body, hdr) {
  const ck = S ? [...S.jar].map(([k, v]) => k + '=' + v).join('; ') : '';
  const h = Object.assign({ 'CF-Connecting-IP': S ? S.ip : '10.9.9.9' }, ck ? { Cookie: ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  if (S) for (const c of r.headers.getSetCookie()) { const mm = /^([^=]+)=([^;]*)/.exec(c); if (/Max-Age=0\b/.test(c) || !mm[2]) S.jar.delete(mm[1]); else S.jar.set(mm[1], mm[2]); }
  return r;
}
async function call(S, m, p, body, hdr) { const r = await raw(S, m, p, body, hdr); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j, r]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, meta = k => { const r = sq.prepare(`SELECT v FROM meta WHERE k=?`).get(k); return r ? JSON.parse(r.v) : null; }, cnt = pre => n1(`SELECT COUNT(*) n FROM meta WHERE k >= ? AND k < ?`, pre, pre.slice(0, -1) + ';'), writes = () => n1(`SELECT total_changes() n`);
const lastAud = () => sq.prepare(`SELECT act, tgt, uid FROM audit ORDER BY id DESC LIMIT 1`).get() || {}, audN = act => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, act), sessN = uid => n1(`SELECT COUNT(*) n FROM sessions WHERE uid=?`, uid);
const reset = () => { T.SSO_MEM.d = null; T.SSO_MEM.k = null; T.SSO_MEM.kt = 0; T.SSO_MEM.dp = null; T.SSO_MEM.kp = null; };
// 관리자 · 직원
const MK = B('10.0.0.1'); await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, email, chg = true, dept = '경영지원팀', role = 'E') { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role, email }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = B(); U.lid = lid; U.tmp = r.tmp; U.pw = 'New-pass-' + lid + '-9'; if (chg) { await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: U.pw }); if (s2 !== 200) throw new Error('pw ' + lid); } U.id = r.id; U.email = email; return U; }
const allow = (ids, on = 1) => call(MK, 'POST', 'admin/sso/allow', { uids: ids, on });
// 왕복 도우미
async function start(S, to) { const r = await raw(S, 'GET', 'sso/start' + (to === undefined ? '' : '?to=' + encodeURIComponent(to))); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function cb(S, q) { const r = await raw(S, 'GET', 'sso/cb?' + new URLSearchParams(q).toString()); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function login(S, claims, opt, to) { const s = await start(S, to); if (!/^https:\/\/idp\.test\//.test(s.loc)) return { st: s.st, loc: s.loc, started: 0 }; const a = IDP.authorize(s.loc, claims, opt), q0 = NQ; const r = await cb(S, a); r.dq = NQ - q0; r.a = a; r.s = s; return r; }
const me = async S => (await call(S, 'GET', 'me'))[0];
const ymd = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const cards = (uid, pre) => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND del=0 AND card IS NOT NULL ORDER BY ev`).all('a:' + uid).map(r => JSON.parse(r.card)).filter(c => !pre || c.ttl.startsWith(pre));
for (const [d, h] of [['인사팀', '경영지원본부'], ['총무팀', '경영지원본부'], ['정보시스템팀', '경영지원본부'], ['영업기획팀', '영업본부'], ['영업1팀', '영업본부']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, del, u) VALUES(?,?,'',1,0,0) ON CONFLICT(nm) DO UPDATE SET del=0, hq=excluded.hq`).run(d, h);
const HR = await mkUser('hr1', '인사 담당', 'hr1@corp.test', true, '인사팀'), IT = await mkUser('it1', '전산 담당', 'it1@corp.test', true, '정보시스템팀'), GA = await mkUser('ga1', '총무 담당', 'ga1@corp.test', true, '총무팀'), OT = await mkUser('ot1', '다른 직원', 'ot1@corp.test', true, '영업1팀');
await call(MK, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: HR.id, scope: 'all' });
const J = (rows, o, S) => call(S || HR, 'POST', 'hr/joins', Object.assign({ rows }, o || {})), R1 = (nm, email, o) => Object.assign({ nm, dept: '영업기획팀', join_d: ymd(0), email }, o || {}), users = () => n1(`SELECT COUNT(*) n FROM users WHERE del=0`), byNm = nm => sq.prepare(`SELECT * FROM users WHERE nm=? AND del=0`).get(nm), alw = id => n1(`SELECT COUNT(*) n FROM meta WHERE k=?`, 'sso:a:' + id);
const P = '[입퇴사 할 일]';
{ const u0 = users(), [a, ja] = await J([R1('가 하나', 'ga1@corp.test'), R1('가 두리', 'not-mail'), R1('가 세나', 'x@other.test'), R1('가 네나', 'Same@corp.test'), R1('가 다나', 'same@corp.test'), R1('가 육나', 'ok@corp.test')], { pre: 1, fin: 1 });
  const m = new Map(ja.bad || []); ck(a === 400 && users() === u0 && /이미 다른 직원/.test(m.get(0)) && /형식/.test(m.get(1)) && /corp\.test/.test(m.get(2)) && !m.has(3) && /이미 다른 직원/.test(m.get(4)) && !m.has(5), 'M01 이미 쓰는 전자우편 · 형식 · 도메인 · 묶음 안 중복(대소문자 무시)은 줄마다 이유 · 아무도 저장 안 함', ja);
  ck(!cards(IT.id, P).length && !cnt('obbk:'), 'M02 거절된 묶음은 알리지 않음'); }
{ const [a] = await J([R1('나 도메인', 'na@other.test')], { pre: 0 }); const x = byNm('나 도메인'); ck(a === 200 && x.email === 'na@other.test' && !alw(x.id), 'M03 로그인 허용을 끄면 다른 도메인도 저장 · 사전 배정 없음', a); }
{ const [a] = await J([R1('나 길이', 'a'.repeat(75) + '@corp.test')], { pre: 1 }); ck(a === 400 && !byNm('나 길이'), 'M04 80자가 넘는 전자우편은 잘라 저장하지 않고 거절'); }
let A1; { const n0 = audN('sso_allow'), [a, ja] = await J([R1('다 하나', ' Da.One@Corp.Test '), R1('다 두리', '')], { pre: 1 }); A1 = byNm('다 하나'); const B1 = byNm('다 두리');
  ck(a === 200 && ja.n === 2 && ja.pre === 1 && A1.email === 'da.one@corp.test' && !A1.lid && !A1.pw_hash && alw(A1.id) === 1 && B1.email === '' && !alw(B1.id) && audN('sso_allow') === n0 + 1 && ja.noown === undefined, 'M05 전자우편을 다듬어 저장 · 있는 사람만 사전 배정 · 감사 기록 · 마지막 묶음이 아니면 알리지 않음', ja);
  ck(!cards(IT.id, P).length, 'M06 중간 묶음에서는 카드 없음'); }
{ const [s0] = await call(HR, 'POST', 'hr/join', { nm: '따로 입사', dept: '영업1팀', join_d: ymd(1), job: 'gen', etype: 'reg', role: 'E' }); ck(s0 === 200, '준비: 일괄이 아닌 입사 한 명', s0); }
{ const [a, ja] = await J([R1('다 세나', 'da.three@corp.test'), R1('오래된 직원', 'old@corp.test', { join_d: '2015-03-02' })], { pre: 1, fin: 1 }), c = cards(IT.id, P), all = JSON.stringify(c);
  ck(a === 200 && c.length === 1 && /4명/.test(c[0].ttl) && all.includes('다 하나') && !all.includes('오래된 직원') && !all.includes('따로 입사'), 'M07 마지막 묶음 뒤 부서마다 카드 한 장(앞 묶음 포함) · 오래전 입사자 · 따로 등록한 사람은 대상 아님', { a, ja, c });
  ck(Array.isArray(ja.noown) && cards(GA.id, P).length === 1 && !cards(OT.id, P).length, 'M08 맡은 부서만 받음 · 받을 사람 없는 부서를 돌려줌', ja.noown); }
{ const [a, ja] = await J([R1('다 세나', 'da.three@corp.test')], { pre: 1, fin: 1 }); ck(a === 200 && ja.n === 0 && ja.skip.length === 1 && cards(IT.id, P).length === 1, 'M09 다시 보내면 건너뜀 · 카드도 다시 만들지 않음', ja); }
{ const rs = await Promise.all([J([R1('라 하나', 'race@corp.test')], { pre: 1 }), J([R1('라 두리', 'race@corp.test')], { pre: 1 })]); ck(rs.filter(x => x[0] === 200).length === 1 && n1(`SELECT COUNT(*) n FROM users WHERE email='race@corp.test' AND del=0`) === 1 && rs.every(x => x[0] < 500), 'M10 같은 전자우편을 동시에 등록하면 한쪽만', rs.map(x => [x[0], x[1].err, x[1].bad])); }
{ const p0 = GDB.batch; let once = 1; GDB.batch = async l => { if (once) { once = 0; sq.prepare(`INSERT INTO users(id, nm, email, ct, u) VALUES('uRACE','먼저 등록','late@corp.test',1,1)`).run(); } return p0(l); }; const [a, ja] = await J([R1('라 세나', 'late@corp.test')], { pre: 1 }); GDB.batch = p0; ck(a === 409 && /같은 전자우편/.test(ja.err) && !byNm('라 세나'), 'M11 검사와 저장 사이에 같은 전자우편이 생기면 409 · 저장 없음', [a, ja]); }
{ env = Object.assign({}, ENV0, { SSO_CLIENT_ID: '' }); reset(); const [a, ja] = await J([R1('마 하나', 'ma@other.test')], { pre: 1 }); env = Object.assign({}, ENV0); reset(); const x = byNm('마 하나'); ck(a === 200 && ja.pre === 0 && x.email === 'ma@other.test' && !alw(x.id), 'M12 통합 로그인을 사용하지 않는 사이트: 전자우편만 저장', [a, ja]); }
{ FAIL = /INSERT INTO msgs/i; const [a] = await J([R1('마 두리', '')], { pre: 1, fin: 1 }); FAIL = null; ck(a === 200 && byNm('마 두리'), 'M13 알림 저장이 실패해도 등록은 성공', a); }
{ const [a] = await J([R1('바 하나', 'ba@corp.test')], { pre: 1 }, OT); ck(a !== 200 && !byNm('바 하나'), 'M14 인사 권한이 없으면 거절', a); }
{ const w = B(), r = await login(w, { sub: 'sub-da1', email: 'da.one@corp.test', email_verified: true, hd: 'corp.test' }); const [s, m] = await call(w, 'GET', 'me'); ck(s === 200 && m.me.id === A1.id, 'M15 ID 없이 등록된 직원이 회사 계정으로 첫 로그인', { r: r.loc, s });
  ck(m.me.inv===0, 'Q09 본인도 회사 계정 사용 가능으로 표시', m.me.inv);
  const [, us] = await call(MK, 'GET', 'admin/users'), f = id => us.users.find(x => x.id === id), no = byNm('다 두리'); ck(f(A1.id).inv === 0 && f(A1.id).sx === 1 && f(byNm('다 세나').id).inv === 0 && f(no.id).inv === 1 && !f(no.id).sx && f(IT.id).sx === 0, 'M16 사용자 목록: 회사 계정으로 들어올 수 있으면 「ID 미발급」 아님');
  const pw = await call(w, 'POST', 'pw', { old: 'x', pw: 'New-pass-0001' }), tf = await call(w, 'POST', 'tfa/setup', { pw: 'x' }); ck(pw[0] === 400 && /비밀번호가 없습니다/.test(pw[1].err) && tf[0] === 400 && /비밀번호/.test(tf[1].err), 'M17 비밀번호 없는 계정의 비밀번호 변경 · 2단계 설정: 500이 아니라 안내', [pw[0], pw[1], tf[0], tf[1]]);
  const dd = (to) => call(OT, 'POST', 'apv/docs', { form: 'f_report', ttl: '보고', body: { period: '12월', body: { b: [{ t: 'p', x: ['보고'] }] } }, line: [{ kind: 'apv', uids: [to] }] }), [d1, dj] = await dd(A1.id), [d2, dk] = await dd(no.id), did = dj.doc ? dj.doc.id : dj.id, [d3] = await call(w, 'POST', `apv/docs/${did}/act`, { act: 'ok' });
  ck(d1 === 200 && d3 === 200 && d2 !== 200 && /ID가 발급되지/.test(dk.err), 'M21 회사 계정으로 로그인하는 직원은 결재자가 될 수 있고 처리도 됨 · 로그인할 방법이 없는 직원은 그대로 거절', [d1, dj, d2, dk, d3]);
  const [c1, cj] = await call(OT, 'POST', 'ctr/docs', { ttl: '시험 계약', kind: '용역', party: '(주)가상', amt: '1000', ccy: 'KRW', sd: '2027-01-01', ed: '2027-12-31', auto: 0, notice: 30, body: { b: [{ t: 'p', x: ['가상 계약'] }] }, steps: [{ kind: 'sign', uid: A1.id }], cc: [] }), [c2] = await call(OT, 'POST', `ctr/docs/${cj.id}/send`, { rev: 1 }), H = (sq.prepare(`SELECT hash FROM ctr_docs WHERE id=?`).get(cj.id) || {}).hash;
  const [c3, c3j] = await call(w, 'POST', `ctr/docs/${cj.id}/act`, { act: 'ok', hash: H, pw: 'x', name: '다 하나' }); ck(c1 === 200 && c2 === 200 && c3 === 409 && /회사 계정으로 다시 로그인/.test(c3j.err) && c3j.re === 1 && !n1(`SELECT COUNT(*) n FROM ctr_log WHERE act='pw_fail'`), 'M22 비밀번호가 없는 직원의 계약 서명: 이유와 방법을 알려 주고 실패 횟수에 넣지 않음', [c1, cj, c2, c3, c3j]);
  const [s2] = await call(MK, 'POST', `admin/users/${A1.id}/reset`, { auto: 1 }), [, u2] = await call(MK, 'GET', 'admin/users'); ck(s2 === 200 && u2.users.find(x => x.id === A1.id).sx === 0 && byNm('다 하나').lid, 'M18 나중에 ID를 발급하면 보통 계정으로 표시', s2); }
{ const x = byNm('다 세나'); await allow([x.id], 0); const [, us] = await call(MK, 'GET', 'admin/users'); ck(us.users.find(y => y.id === x.id).inv === 1, 'M19 허용을 해제하면 다시 「ID 미발급」'); }
{ const rows = [...Array(100)].map((_, i) => R1('대량' + i, `bulk${i}@corp.test`)), q0 = NQ, [a, ja] = await J(rows, { pre: 1, fin: 1 }); ck(a === 200 && ja.pre === 100 && NQ - q0 <= 50 && cnt('sso:a:') >= 100, 'M20 100명 + 알림까지 DB 호출 50번 이하', NQ - q0); }
/* 일괄 등록 후 실제 업무에서 사용할 수 있는 상태인지 대조 */
{
  const list = async id => (await call(MK,'GET','admin/users'))[1].users.find(x=>x.id===id);
  const submit = async id => (await call(OT,'POST','apv/docs',{form:'f_report',ttl:'모의 보고',body:{period:'12월',body:{b:[{t:'p',x:['보고']}]}},line:[{kind:'apv',uids:[id]}]}))[0];
  const emp = byNm('대량0'), empty = byNm('다 두리');
  env = {...ENV0, SSO_CLIENT_ID:''}; reset();
  const a = await list(emp.id), b = await submit(emp.id);
  env = {...ENV0}; reset();
  ck(a.inv===1 && b===400,'Q01 회사 로그인 중지 시 사전 배정만 된 직원의 결재자 표시', [a.inv,b]);
  await allow([empty.id]);
  const c = await list(empty.id), d = await submit(empty.id);
  ck(c.inv===1 && d===400,'Q02 전자우편 없는 미연결 직원은 결재자에서 제외',[c.inv,d]);
  await allow([empty.id],0);
  const [first] = await J([R1('이전 직원','reuse@corp.test')],{pre:1});
  const old = byNm('이전 직원'), [del] = await call(MK,'POST','admin/users/'+old.id+'/del',{});
  const [second] = await J([R1('새 직원','Reuse@corp.test')],{pre:1,fin:1});
  ck(first===200 && del===200 && second===200 && !alw(old.id) && alw(byNm('새 직원').id)===1,'Q03 삭제 뒤 대소문자 다른 동일 주소 재등록',[first,del,second]);
  const row = R1('다 하나','da.one@corp.test');
  const [skip,j] = await J([row],{},OT);
  ck(skip!==200 && !j.skip,'Q04 기존 직원도 부서 권한 확인 후에만 건너뜀',skip);
}
{
  const n=()=>cards(IT.id,P).length, title=()=>cards(IT.id,P).at(-1)?.ttl;
  const first = Array.from({length:100},(_,i)=>R1('분할'+i,'part'+i+'@corp.test',{eno:'T'+i}));
  const last = [R1('마지막','end@corp.test')], start=n(), q=NQ;
  const [a] = await J(first,{pre:1}), q1=NQ-q, [b]=await J([R1('오류','error')],{fin:1});
  const mid=n(), q2=NQ, [c]=await J(last,{pre:1,fin:1}), q3=NQ-q2;
  await J(last,{pre:1,fin:1});
  ck(a===200 && b===400 && c===200 && mid===start && n()===start+1 && title().includes('101명') && Math.max(q1,q3)<=50,'Q05 100명 뒤 오류 · 수정 후 마지막 묶음 재전송까지 101명 한 번',[a,b,c,q1,q3,title()]);
  const clock=Date.now, at=clock()+1, before=n();
  try {
    Date.now=()=>at;
    await J([R1('시각 하나','')],{fin:1});
    await J([R1('시각 두리','')],{fin:1});
  } finally { Date.now=clock; }
  ck(n()===before+2,'Q06 같은 밀리초에 끝난 두 등록이 모두 알림에 포함',n()-before);
  const old=n(), rows=[R1('이어서','')];
  await J(rows);
  sq.prepare("UPDATE hr_moves SET t=t-90000000 WHERE uid=? AND kind='join'").run(byNm('이어서').id);
  await J(rows,{fin:1}); await J(rows,{fin:1});
  ck(n()===old+1 && cards(IT.id,P).at(-1).ln.some(x=>x.includes('이어서')),'Q07 하루 지난 앞 묶음도 다시 마치면 한 번만 알림',n()-old);
  const pre=n(), tail=[R1('재시도','')];
  FAIL=/INSERT INTO msgs/i;
  const [s] = await J(tail,{fin:1}), fired = !FAIL; FAIL=null;
  await J(tail,{fin:1}); await J(tail,{fin:1});
  ck(fired && s===200 && n()===pre+1 && title().includes('1명'),'Q08 카드 저장 실패 뒤 재전송해도 신규 입사와 알림 각각 한 번',[s,n()-pre]);
}
console.log(`\n== gapi_ob3: ${OKN} 통과 · ${BAD.length} 실패`, BAD.length ? BAD : ''); process.exit(BAD.length ? 1 : 0);
