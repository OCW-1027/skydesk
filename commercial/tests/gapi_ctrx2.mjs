import { SIGP } from './sig_png.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ctrx2_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
// 멈춤 지점(Y48): 한 요청을 「n번째 조회 직후 · 저장 직전 · 저장 직후」에 세워 두고 다른 요청을 끝까지 돌린 뒤 이어 감
let GATE = null; const gate = async ph => { const g = GATE; if (!g) return; g.n[ph]++; if (g.ph !== ph || g.n[ph] !== g.at) return; GATE = null; g.hit(); await g.go; };
let FAIL = null, NQ = 0; const inj = sql => { NQ++; if (FAIL && FAIL.test(sql)) { const f = FAIL; FAIL = null; throw new Error("inject " + f); } };
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { inj(this.sql); const r = sq.prepare(this.sql).get(...this.args); await gate('read'); return r === undefined ? null : { ...r }; }
  async all() { NQ++; const o = { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; await gate('read'); return o; }
  async run() { inj(this.sql); const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), async batch(list) { await gate('pre'); const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); const o = await p; await gate('post'); return o; } };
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
// E5 보강(3.146.4): 회사 밖 상대방 서명 공개 경로 — GPT 3.146.1 검수에서 「미검증」으로 남은 것을 로컬에서 대조:
//   다른 계약 · 다른 단계 조합, 열람 세션 고정 · 재사용, 내부 처리(회수 · 재발급 · 무효 · 다시 쓰기)와 외부 처리의 동시 순서, 처리 도중 중단, 만료 · 발급 시각 경계, 입력 형식. 실행: node tests/gapi_ctrx2.mjs
const LG = await mkUser('lg', '법무 담당', '법무팀'), A = await mkUser('ua', '영업 담당', '영업기획팀'), CEO = await mkUser('ceo', '대표', '대표이사실');
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, log = (id, act) => n1(`SELECT COUNT(*) n FROM ctr_log WHERE doc=? AND act=?`, id, act), row = id => sq.prepare(`SELECT * FROM ctr_docs WHERE id=?`).get(id), step = (id, no) => sq.prepare(`SELECT * FROM ctr_steps WHERE doc=? AND no=?`).get(id, no), sigOf = (id, no) => JSON.parse(step(id, no).sig || '{}'), setSig = (id, no, x) => sq.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=?`).run(JSON.stringify(x), id, no), writes = () => n1(`SELECT total_changes() n`);
const b64 = s => Buffer.from(s).toString('base64'), up = async (U, nm, data) => (await call(U, 'POST', 'gw/files', { nm, b64: b64(data) }))[1].id;
await call(MK, 'POST', 'acl', { sys: 'ctr', lvl: 3, wk: 'u', who: LG.id, scope: 'all' });
const BODY = { b: [{ t: 'p', x: ['갑과 을은 다음과 같이 계약한다.'] }] };
const E1 = { kind: 'ext', nm: '다나카 유키', org: '(주)한빛에어서비스', email: 'tanaka@example.com' }, E2 = { kind: 'ext', nm: '사토 겐', org: '(주)동해조업', email: 'sato@example.com' };
let MAXST = 0; const ALL = [];
const X = async (act, body) => { const r = await call(null, 'POST', 'xs/' + act, body); if (r[0] > MAXST) MAXST = r[0]; return r; }, Xt = async (act, body) => { const r = await raw(null, 'POST', 'xs/' + act, body); if (r.status > MAXST) MAXST = r.status; return [r.status, await r.text()]; }, keyOf = p => p.split('#')[1];
let seq = 0;
async function mk(steps, file) { const [s1, r] = await call(A, 'POST', 'ctr/docs', { ttl: '공개 경로 시험 ' + (++seq), kind: '용역', party: '(주)한빛에어서비스', amt: '1,000', ccy: 'KRW', sd: '2027-01-01', ed: '2027-12-31', auto: 0, notice: 30, body: BODY, steps: steps || [E1], cc: [] }); if (s1 !== 200) throw new Error('mk ' + JSON.stringify(r));
  let fid = ''; if (file) { fid = await up(A, 'a.txt', 'file-of-' + r.id); await call(A, 'POST', `ctr/docs/${r.id}/files`, { files: [fid] }); }
  const [s2, r2] = await call(A, 'POST', `ctr/docs/${r.id}/send`, { rev: 1 }); if (s2 !== 200) throw new Error('send ' + JSON.stringify(r2)); ALL.push(r.id); return { id: r.id, hash: r2.hash, fid }; }
async function link(id, days) { const [s1, r] = await call(A, 'POST', `ctr/docs/${id}/ext`, { act: 'link', days: days || 3 }); if (s1 !== 200) throw new Error('link ' + JSON.stringify(r)); return { k: keyOf(r.path), code: r.code }; }
async function ready(steps, file) { const d = await mk(steps, file), l = await link(d.id), [s1, o] = await X('open', { k: l.k, code: l.code }); if (s1 !== 200) throw new Error('open ' + JSON.stringify(o)); return Object.assign(d, l, { vk: o.vk }); }
const sign = (c, o) => X('sign', Object.assign({ k: c.k, vk: c.vk, img: SIGP, agree: 1, hash: c.hash }, o || {})), rej = (c, o) => X('rej', Object.assign({ k: c.k, vk: c.vk, memo: '조건 불일치', hash: c.hash }, o || {})), file = (c, o) => X('file', Object.assign({ k: c.k, vk: c.vk, id: c.fid, no: 0 }, o || {}));
const revoke = c => call(A, 'POST', `ctr/docs/${c.id}/ext`, { act: 'revoke' }), relink = c => call(A, 'POST', `ctr/docs/${c.id}/ext`, { act: 'link' }), voidIt = c => call(A, 'POST', `ctr/docs/${c.id}/void`, { memo: '조건 변경으로 무효' }), redo = c => call(A, 'POST', `ctr/docs/${c.id}/redo`, {});
// 계약 한 건의 상태가 서로 맞는지: 기록 줄 수 = 처리된 외부 단계 수, 완료면 모든 단계 처리, 진행이면 지금 단계가 대기, 처리된 단계의 지문 = 계약 지문
const consistent = id => { const d = row(id), S = sq.prepare(`SELECT * FROM ctr_steps WHERE doc=? ORDER BY no`).all(id), sOk = S.filter(s => s.kind === 'ext' && s.st === 'ok').length, sRj = S.filter(s => s.kind === 'ext' && s.st === 'rej').length;
  if (d.st === 'draft') return S.every(s => s.st === 'wait' && !/"th"|"vh"|"ch"/.test(s.sig || ''));
  return log(id, 'ext_ok') >= sOk && log(id, 'ext_rej') >= sRj && (d.st !== 'done' || S.every(s => s.st === 'ok')) && (d.st !== 'rej' || S.filter(s => s.st === 'rej').length === 1) && (d.st !== 'run' || (S.find(s => s.no === d.cur) || {}).st === 'wait') && S.filter(s => s.st !== 'wait').every(s => s.hash === d.hash) && S.filter(s => s.st !== 'wait' && s.kind === 'ext').every(s => !/"vh"/.test(s.sig)); };

const YMAXQ = 5;
/* ── 1. 틀린 링크는 어느 경우든 같은 응답 · 쓰기 0 ── */
{ const cA = await ready(null, true), cB = await ready(), cI = await mk([{ kind: 'sign', uid: CEO.id }, E1]), secA = cA.k.split('.')[2], secB = cB.k.split('.')[2];
  const keys = { '없는 계약': `zzzzzzzzzzzz.1.${secA}`, '없는 단계': `${cA.id}.2.${secA}`, '내부 서명 단계': `${cI.id}.1.${secA}`, '링크 없는 외부 단계': `${cI.id}.2.${secA}`, '다른 비밀값': `${cA.id}.1.${secB}`, '다른 계약 번호 + 내 비밀값': `${cB.id}.1.${secA}`, '빈 값': '', '형식 다름': 'a.b.c', '비밀값 42자': `${cA.id}.1.${secA.slice(1)}`, '배열': [cA.k], '숫자': 12345, '객체': { k: cA.k }, '아주 긴 값': 'a'.repeat(50000) };
  const w0 = writes(), out = []; for (const [nm, k] of Object.entries(keys)) for (const act of ['open', 'file', 'sign', 'rej']) { const q0 = NQ, r = await Xt(act, { k, code: cA.code, vk: cA.vk, id: cA.fid, no: 0, img: SIGP, agree: 1, hash: cA.hash, memo: '사유입니다' }); out.push([nm, act, r[0], r[1], NQ - q0]); }
  const bodies = new Set(out.map(o => o[3]));
  ck(out.every(o => o[2] === 404) && bodies.size === 1 && writes() === w0, 'Y01 틀린 링크 13종 × 4처리: 모두 404 · 응답 글자까지 같음 · DB 쓰기 0', [out.filter(o => o[2] !== 404).map(o => o.slice(0, 3)), bodies.size, writes() - w0]);
  const wf = out.filter(o => typeof keys[o[0]] === 'string' && /^[A-Za-z0-9_]{3,40}\.\d{1,2}\.[A-Za-z0-9_-]{43}$/.test(keys[o[0]])), nq = new Set(wf.map(o => o[4]));
  ck(wf.length === 24 && nq.size === 1 && [...nq][0] <= YMAXQ, 'Y01b 형식이 맞는 틀린 링크 6종: 서버가 하는 DB 조회 수가 모두 같고 5번 이하(없는 계약 · 없는 단계 · 링크 없는 단계 · 다른 비밀값을 걸린 시간으로 구분하지 못하게)', [wf.length, [...nq]]);
  /* ── 2. 다른 계약의 열람 세션 ── */
  const r1 = await sign(cB, { vk: cA.vk }), r2 = await rej(cB, { vk: cA.vk }), r3 = await file(cB, { vk: cA.vk, id: cA.fid }), r4 = await file(cA);
  ck([r1, r2, r3].every(r => r[0] === 401 && r[1].c === 'view') && r4[0] === 200 && step(cB.id, 1).st === 'wait', 'Y02 계약 A의 열람 세션으로 계약 B 서명 · 거절 · 첨부 → 401(B는 그대로 대기) · A 세션은 계속 유효', [r1[0], r2[0], r3[0], r4[0]]);
  const r5 = await file(cA, { id: (await ready(null, true)).fid }); ck(r5[0] === 404, 'Y03 내 세션으로 다른 계약의 첨부 번호 → 404', r5[0]);
  const bad = []; for (const no of [-1, 'x', 1e9, {}, [1, 2]]) bad.push((await file(cA, { no }))[0]); const idb = []; for (const id of [[cA.fid], 12, '', 'x'.repeat(500)]) idb.push((await file(cA, { id }))[0]);
  sq.prepare(`UPDATE gw_files SET del=1 WHERE id=?`).run(cA.fid); const rd = await file(cA); sq.prepare(`UPDATE gw_files SET del=0 WHERE id=?`).run(cA.fid);
  ck(bad.every(s => s === 404) && idb.every(s => s === 404) && rd[0] === 404, 'Y04 첨부: 없는 조각 · 이상한 번호 · 지운 파일 → 404', [bad, idb, rd[0]]); }

/* ── 3. 외부 서명자가 둘인 계약: 단계 사이 ── */
{ const c = await mk([E1, E2]), l1 = await link(c.id); let [st, o] = await X('open', { k: l1.k, code: l1.code }); const vk1 = o.vk;
  [st, o] = await sign({ k: l1.k, vk: vk1, hash: c.hash }); ck(st === 200 && o.st === 'run' && row(c.id).cur === 2, 'Y05 1단계 외부 서명 → 2단계(외부)', [st, o]);
  [st, o] = await X('open', { k: l1.k, code: l1.code }); const t1 = JSON.stringify(o); ck(st === 200 && o.done === 1 && !o.vk && !o.files && !o.steps && !/"body"/.test(t1), 'Y06 서명한 링크를 다시 열면 확인서만(본문 · 첨부 · 열람 세션 없음)', o);
  const a1 = await sign({ k: l1.k, vk: vk1, hash: c.hash }), a2 = await rej({ k: l1.k, vk: vk1, hash: c.hash }); ck(a1[0] === 409 && a1[1].c === 'state' && a2[0] === 409 && log(c.id, 'ext_ok') === 1, 'Y07 서명한 링크 + 그 세션으로 다시 서명 · 거절 → 409 · 기록 1줄 그대로', [a1, a2]);
  const l2 = await link(c.id), p1 = l1.k.split('.'), p2 = l2.k.split('.'); ck(p2[1] === '2' && p2[2] !== p1[2], 'Y08 2단계 링크는 새 비밀값', p2[1]);
  const b1 = await sign({ k: l2.k, vk: vk1, hash: c.hash }, { img: SIGP }), b2 = await Xt('open', { k: `${p2[0]}.1.${p2[2]}`, code: l2.code }), b3 = await Xt('open', { k: `${p1[0]}.2.${p1[2]}`, code: l1.code });
  ck(b1[0] === 401 && b2[0] === 404 && b3[0] === 404, 'Y09 2단계 링크 + 1단계 세션 → 401 · 단계 번호만 변경한 링크 → 404', [b1[0], b2[0], b3[0]]);
  if (l1.code !== l2.code) { [st, o] = await X('open', { k: l2.k, code: l1.code }); ck(st === 403 && o.c === 'code', 'Y10 1단계 확인 코드로 2단계 링크 → 403', [st, o]); }
  [st, o] = await X('open', { k: l2.k, code: l2.code }); const vk2 = o.vk; ck(st === 200 && o.me.nm === '사토 겐' && o.me.no === 2 && o.steps.length === 2 && o.steps[0].st === 'ok', 'Y11 2단계 열기: 본인 이름 · 앞 단계 서명 완료 표시', o.me);
  const n1r = await sign({ k: l2.k, vk: vk2, hash: c.hash }, { img: '' }); ck(n1r[0] === 400 && n1r[1].c === 'sig', 'Y12 서명 그림 없이 → 400', n1r);
  [st, o] = await sign({ k: l2.k, vk: vk2, hash: c.hash }, { img: SIGP }); ck(st === 200 && o.st === 'done' && log(c.id, 'ext_ok') === 2 && consistent(c.id), 'Y13 2단계 서명 → 완료 · 기록 2줄 · 상태 일치', [st, o]); }

/* ── 4. 열람 세션: 고정 · 재사용 · 재발급 · 회수 ── */
{ const c = await mk(null, true), l = await link(c.id), FIX = 'A'.repeat(43); Object.assign(c, l);
  let r = await sign(c, { vk: FIX }); ck(r[0] === 401 && !sigOf(c.id, 1).vh, 'Y14 한 번도 열지 않은 링크: 임의 세션 값으로 서명 → 401', r);
  let [st, o] = await X('open', { k: l.k, code: l.code, vk: FIX, vh: await T.sha('xv|' + FIX), vx: 9e15 }); const vk1 = o.vk;
  ck(st === 200 && vk1 && vk1 !== FIX && sigOf(c.id, 1).vh === await T.sha('xv|' + vk1) && sigOf(c.id, 1).vx < Date.now() + 3601e3, 'Y15 열기 요청에 세션 값 · 만료를 끼워 넣어도 서버가 만든 값만 씀(60분)', [st, vk1 === FIX]);
  r = await sign(c, { vk: FIX }); ck(r[0] === 401, 'Y16 끼워 넣은 세션 값으로 서명 → 401', r[0]);
  [st, o] = await X('open', { k: l.k, code: l.code }); const vk2 = o.vk; const f1 = await file(c, { vk: vk1 }), f2 = await file(c, { vk: vk2 });
  ck(vk2 !== vk1 && f1[0] === 401 && f2[0] === 200, 'Y17 다시 열면 앞 세션은 끝남(한 번에 한 세션)', [f1[0], f2[0]]);
  const l2 = await link(c.id), o1 = await Xt('open', { k: l.k, code: l.code }), o2 = await file(c, { vk: vk2 }), o3 = await file(c, { k: l2.k, vk: vk2 });
  ck(o1[0] === 404 && o2[0] === 404 && o3[0] === 401 && !sigOf(c.id, 1).vh, 'Y18 재발급: 옛 링크 404 · 새 링크 + 옛 세션 401 · 세션 지문 지워짐', [o1[0], o2[0], o3[0]]);
  [st, o] = await X('open', { k: l2.k, code: l2.code }); const vk3 = o.vk; await revoke(c);
  const v1 = await Xt('open', { k: l2.k, code: l2.code }), v2 = await sign(c, { k: l2.k, vk: vk3 }); ck(v1[0] === 404 && v2[0] === 404 && step(c.id, 1).st === 'wait' && !/"th"|"vh"|"ch"/.test(step(c.id, 1).sig), 'Y19 회수: 링크 · 세션 모두 404 · 지문 삭제 · 단계는 대기', [v1[0], v2[0]]);
  const l3 = await link(c.id); [st, o] = await X('open', { k: l3.k, code: l3.code }); const vk4 = o.vk; r = await sign(c, { k: l3.k, vk: vk4 }); const again = await sign(c, { k: l3.k, vk: vk4 }), fa = await file(c, { k: l3.k, vk: vk4 });
  ck(r[0] === 200 && r[1].st === 'done' && again[0] === 409 && fa[0] === 409 && !/"vh"/.test(step(c.id, 1).sig) && consistent(c.id), 'Y20 서명 뒤: 같은 세션으로 서명 · 첨부 → 409 · 세션 지문 없음', [r[0], again[0], fa[0]]); }

/* ── 5. 내부 처리와 외부 처리가 동시에: 두 가지 보내는 순서 × 6번 ── */
// 동시 순서 훑기: 보내는 순서 2가지 × 뒤 요청을 늦추는 정도 16가지(앞 요청의 조회 · 지문 계산 · 저장 사이사이에 끼어들게)
const LAGS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 17, 20, 25], ticks = async n => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };   // 지문 계산(crypto.subtle)이 이벤트 루프 한 바퀴를 쓰므로 그 단위로 늦춤
async function race(nm, title, opsOf, judge, both) { const bad = [], win = {}; let rounds = 0; for (const ord of [0, 1]) for (const lag of LAGS) { const c = await ready(); let ops = opsOf(c); if (ord) ops = ops.slice().reverse(); rounds++;
    const R = await Promise.all(ops.map((f, n) => ticks(n * lag).then(f))), by = {}; ops.forEach((f, n) => { (by[f.nm] = by[f.nm] || []).push(R[n]); if (R[n][0] === 200) win[f.nm] = (win[f.nm] || 0) + 1; });
    const e = await judge(c, by, R); if (e || !consistent(c.id) || R.some(r => r[0] >= 500)) bad.push([ord, lag, e || 'state', R.map(r => r[0])]); }
  /* 어느 쪽이 이기는지는 컴퓨터 상태에 따라 달라 조건으로 삼지 않음 — 양쪽이 이기는 순서는 Y48b가 고정해서 모두 돌림 */ ck(!bad.length, `${nm} ${title} — ${rounds}가지 순서, 성공 ${Object.entries(win).map(([k, v]) => k + ' ' + v).join(' · ')}`, bad.length ? bad.slice(0, 3) : win); }
const op = (nm, f) => Object.assign(f, { nm }), one = R => R.filter(r => r[0] === 200).length === 1;
await race('Y21', '서명 ∥ 회수: 한쪽만 성공 · 회수가 이기면 단계 대기 · 링크 404', c => [op('sign', () => sign(c)), op('rv', () => revoke(c))], async (c, by, R) => { if (!one(R)) return 'both'; const s = step(c.id, 1), d = row(c.id);
  if (by.sign[0][0] === 200) return d.st === 'done' && s.st === 'ok' && log(c.id, 'x_revoke') === 0 ? '' : 'sign-won'; return d.st === 'run' && s.st === 'wait' && !/"th"/.test(s.sig) && log(c.id, 'ext_ok') === 0 && [404, 409].includes(by.sign[0][0]) && (await sign(c))[0] === 404 ? '' : 'rv-won'; }, ['sign', 'rv']);
await race('Y22', '서명 ∥ 무효: 한쪽만 성공 · 무효가 이기면 서명 기록 없음 · 링크로 더 못 엶', c => [op('sign', () => sign(c)), op('vd', () => voidIt(c))], async (c, by, R) => { if (!one(R)) return 'both'; const s = step(c.id, 1), d = row(c.id);
  if (by.sign[0][0] === 200) return d.st === 'done' && s.st === 'ok' && log(c.id, 'void') === 0 && by.vd[0][0] === 409 ? '' : 'sign-won'; const a = await sign(c), b = await X('open', { k: c.k, code: c.code }); return d.st === 'void' && s.st === 'wait' && log(c.id, 'ext_ok') === 0 && a[0] === 409 && b[0] === 409 && b[1].c === 'state' ? '' : 'void-won'; }, ['sign', 'vd']);
await race('Y23', '서명 ∥ 거절(같은 링크): 한쪽만 성공', c => [op('sign', () => sign(c)), op('rej', () => rej(c))], async (c, by, R) => { if (!one(R)) return 'both'; const d = row(c.id), s = step(c.id, 1); return by.sign[0][0] === 200 ? (d.st === 'done' && s.st === 'ok' && log(c.id, 'ext_rej') === 0 ? '' : 'sign') : (d.st === 'rej' && s.st === 'rej' && log(c.id, 'ext_ok') === 0 ? '' : 'rej'); }, ['sign', 'rej']);
await race('Y24', '서명 ∥ 재발급: 한쪽만 성공 · 재발급이 이기면 옛 링크 404', c => [op('sign', () => sign(c)), op('lk', () => relink(c))], async (c, by, R) => { if (!one(R)) return 'both'; const d = row(c.id), s = step(c.id, 1);
  if (by.sign[0][0] === 200) return d.st === 'done' && s.st === 'ok' ? '' : 'sign'; return d.st === 'run' && s.st === 'wait' && log(c.id, 'ext_ok') === 0 && (await sign(c))[0] === 404 && sigOf(c.id, 1).th && !sigOf(c.id, 1).vh ? '' : 'link'; }, ['sign', 'lk']);
await race('Y25', '서명 ∥ 다시 열기: 서명이 밀리면 새 세션으로 다시 서명됨 · 오류 5xx 없음', c => [op('sign', () => sign(c)), op('open', () => X('open', { k: c.k, code: c.code }))], async (c, by) => { const s = by.sign[0], o = by.open[0];
  if (s[0] === 200) return row(c.id).st === 'done' && (o[0] === 409 || (o[0] === 200 && (o[1].done === 1 || o[1].vk))) ? '' : 'sign'; if (s[0] !== 409 && s[0] !== 401) return 'sign-st'; if (o[0] !== 200 || !o[1].vk) return 'open'; return (await sign(c, { vk: o[1].vk }))[0] === 200 && log(c.id, 'ext_ok') === 1 && log(c.id, 'x_fail') === 0 ? '' : 'resign'; });
await race('Y26', '서명 5번 ∥ 거절 5번: 모두 합쳐 한 번만 성공 · 기록 1줄', c => [...Array(5)].flatMap(() => [op('sign', () => sign(c)), op('rej', () => rej(c))]), async (c, by, R) => one(R) && log(c.id, 'ext_ok') + log(c.id, 'ext_rej') === 1 ? '' : 'many');
await race('Y27', '거절 ∥ 무효: 한쪽만 성공', c => [op('rej', () => rej(c)), op('vd', () => voidIt(c))], async (c, by, R) => { if (!one(R)) return 'both'; const d = row(c.id); return by.rej[0][0] === 200 ? (d.st === 'rej' && log(c.id, 'void') === 0 ? '' : 'rej') : (d.st === 'void' && step(c.id, 1).st === 'wait' && log(c.id, 'ext_rej') === 0 ? '' : 'void'); }, ['rej', 'vd']);
await race('Y28', '열기 4번 동시(맞는 코드): 저장된 세션은 하나 · 그 세션만 유효 · 실패 기록 0', c => [...Array(4)].map(() => op('open', () => X('open', { k: c.k, code: c.code }))), async (c, by, R) => { const ok = R.filter(r => r[0] === 200), vh = sigOf(c.id, 1).vh, live = []; for (const r of ok) if (await T.sha('xv|' + r[1].vk) === vh) live.push(r[1].vk);
  return ok.length >= 1 && R.every(r => r[0] === 200 || r[0] === 409) && live.length === 1 && log(c.id, 'x_fail') === 0 && log(c.id, 'x_open') === ok.length + 1 && (await sign(c, { vk: live[0] }))[0] === 200 ? '' : 'sess ' + ok.length + '/' + live.length; });
/* 무효 뒤: 다시 쓰기 ∥ 서명 */
{ const bad = []; for (const ord of [0, 1]) for (const lag of LAGS) { const i = lag; const c = await ready(); await voidIt(c); const ops = [() => redo(c), () => sign(c)]; if (ord) ops.reverse(); const R = await Promise.all(ops.map((f, n) => ticks(n * lag).then(f))), rd = R[ord ? 1 : 0], sg = R[ord ? 0 : 1], d = row(c.id), s = step(c.id, 1);
    if (!(rd[0] === 200 && [404, 409].includes(sg[0]) && d.st === 'draft' && d.cur === 0 && d.hash === '' && s.st === 'wait' && !/"th"|"vh"|"ch"/.test(s.sig) && log(c.id, 'ext_ok') === 0 && (await Xt('open', { k: c.k, code: c.code }))[0] === 404 && consistent(c.id))) bad.push([ord, i, rd[0], sg[0], d.st]); }
  ck(!bad.length, 'Y29 무효 뒤 다시 쓰기 ∥ 옛 링크 서명: 서명은 안 됨 · 다시 쓰기 뒤 옛 링크 404 · 지문 삭제', bad); }
/* 틀린 코드 20번 + 맞는 코드 1번 동시 */
{ const bad = []; for (let i = 0; i < 4; i++) { const c = await mk(), l = await link(c.id), wrong = l.code === '000000' ? '111111' : '000000', ops = [...Array(20)].map(() => () => X('open', { k: l.k, code: wrong })); ops.splice(i * 5, 0, () => X('open', { k: l.k, code: l.code })); const R = await Promise.all(ops.map(f => f())), f = log(c.id, 'x_fail'), n403 = R.filter(r => r[0] === 403).length;
    const after = await X('open', { k: l.k, code: l.code }), okN = R.filter(r => r[0] === 200).length;
    if (!(f >= 1 && f + okN > 0 && after[0] === (f >= 5 ? 429 : 200) && row(c.id).st === 'run' && step(c.id, 1).st === 'wait' && f <= 5 && n403 <= 5 && n403 === f && R.every(r => [200, 403, 429, 409].includes(r[0])))) bad.push([i, f, n403, R.map(r => r[0]).join(',')]); }
  ck(!bad.length, 'Y30 틀린 코드 20번 사이에 맞는 코드 1번(위치 4가지): 틀린 시도 기록은 5줄 이하 · 403 수와 같음 · 끝난 뒤 5번 찼으면 429, 아니면 열림', bad);
  const c = await mk(), l = await link(c.id), wrong = l.code === '000000' ? '111111' : '000000', s4 = []; for (let i = 0; i < 4; i++) s4.push((await X('open', { k: l.k, code: wrong }))[0]); const good = await X('open', { k: l.k, code: l.code });
  const c2 = await mk(), l2 = await link(c2.id), w2 = l2.code === '000000' ? '111111' : '000000', s5 = []; for (let i = 0; i < 5; i++) s5.push((await X('open', { k: l2.k, code: w2 }))[0]); const lock = await X('open', { k: l2.k, code: l2.code });
  ck(s4.every(x => x === 403) && good[0] === 200 && good[1].vk && s5.every(x => x === 403) && lock[0] === 429 && log(c2.id, 'x_fail') === 5, 'Y30b 정상 대조군: 4번 틀린 뒤 맞는 코드는 열림 · 5번 틀리면 맞는 코드도 429', [s4, good[0], s5, lock[0]]); }

/* ── 6. 처리 도중 중단(가상 장애 주입): 일부만 반영되는 일이 없음 ── */
{ const c = await mk(null, true), l = await link(c.id); Object.assign(c, l); const nA = () => n1(`SELECT COUNT(*) n FROM msgs WHERE ch=?`, 'a:' + A.id);
  FAIL = /DELETE FROM ctr_log WHERE id=\? AND act='x_fail'/; let r = await call(null, 'POST', 'xs/open', { k: l.k, code: l.code });
  ck(r[0] === 500 && log(c.id, 'x_fail') === 1 && log(c.id, 'x_open') === 0 && !sigOf(c.id, 1).vh, 'Y31 맞는 코드 확인 직후 중단: 세션은 만들어지지 않음 · 시도 1번으로 남음(잠기는 쪽으로 안전)', [r[0], log(c.id, 'x_fail')]);
  r = await X('open', { k: l.k, code: l.code }); c.vk = r[1].vk; ck(r[0] === 200 && c.vk && log(c.id, 'x_fail') === 1, 'Y32 다시 열면 정상(남은 시도 4번)', r[0]);
  const sig0 = step(c.id, 1).sig; FAIL = /^UPDATE ctr_steps SET sig=\? WHERE doc=\? AND no=\? AND st='wait' AND sig=\?/; r = await call(null, 'POST', 'xs/open', { k: l.k, code: l.code }); const f1 = await file(c);
  ck(r[0] === 500 && step(c.id, 1).sig === sig0 && log(c.id, 'x_open') === 1 && log(c.id, 'x_fail') === 1 && f1[0] === 200, 'Y33 열기 저장 중 중단: 앞 세션 그대로 유효 · 열기 기록 늘지 않음', [r[0], f1[0]]);
  FAIL = /^INSERT INTO ctr_log\(doc, uid, act, t, note, hash, ip_h\) VALUES/; r = await call(null, 'POST', 'xs/open', { k: l.k, code: l.code });
  ck(r[0] === 500 && step(c.id, 1).sig === sig0 && log(c.id, 'x_open') === 1, 'Y34 열기 기록 쓰기 중 중단: 세션 변경도 함께 되돌림', r[0]);
  const m0 = nA(), a0 = n1(`SELECT COUNT(*) n FROM audit WHERE act LIKE 'ctr_ext_%' AND act NOT IN ('ctr_ext_link','ctr_ext_revoke')`);
  for (const [nm, re, f] of [['계약 상태 저장', /^UPDATE ctr_docs SET st=CASE/, sign], ['감사 기록', /^INSERT INTO audit/, sign], ['처리 기록', /^INSERT INTO ctr_log\(doc, uid, act, t, note, hash, ip_h\) VALUES/, sign], ['거절 — 계약 상태 저장', /^UPDATE ctr_docs SET st='rej'/, rej], ['거절 — 감사 기록', /^INSERT INTO audit/, rej], ['거절 — 처리 기록', /^INSERT INTO ctr_log\(doc, uid, act, t, note, hash, ip_h\) VALUES/, rej]]) { FAIL = re; r = await call(null, 'POST', 'xs/' + (f === rej ? 'rej' : 'sign'), f === rej ? { k: c.k, vk: c.vk, memo: '조건 불일치', hash: c.hash } : { k: c.k, vk: c.vk, img: SIGP, agree: 1, hash: c.hash }); const d = row(c.id), s = step(c.id, 1), leftover = FAIL; FAIL = null;
    ck(r[0] === 500 && !leftover && d.st === 'run' && d.cur === 1 && s.st === 'wait' && s.sig === sig0 && log(c.id, 'ext_ok') + log(c.id, 'ext_rej') === 0 && nA() === m0 && n1(`SELECT COUNT(*) n FROM audit WHERE act LIKE 'ctr_ext_%' AND act NOT IN ('ctr_ext_link','ctr_ext_revoke')`) === a0, `Y35 서명 · 거절 저장 중 중단(${nm}): 단계 · 계약 · 기록 · 알림 모두 그대로`, [r[0], d.st, s.st, !!leftover]); }
  r = await sign(c); ck(r[0] === 200 && r[1].st === 'done' && log(c.id, 'ext_ok') === 1 && nA() === m0 + 1 && consistent(c.id), 'Y36 그 뒤 다시 서명하면 정상 완료 · 기록 1줄 · 알림 1건', [r[0], nA() - m0]); }

/* ── 7. 시각 경계: 만료 · 열람 세션 · 발급 시각 ── */
{ const c = await ready(null, true), real = Date.now, T0 = real() + 5000; Date.now = () => T0; try {
    const x0 = sigOf(c.id, 1); setSig(c.id, 1, Object.assign({}, x0, { exp: T0 })); const a = await file(c); setSig(c.id, 1, Object.assign({}, x0, { exp: T0 - 1 })); const b = [await file(c), await sign(c), await rej(c), await X('open', { k: c.k, code: c.code })];
    ck(a[0] === 200 && b.every(r => r[0] === 410 && r[1].c === 'exp') && step(c.id, 1).st === 'wait', 'Y37 만료 시각과 같은 순간까지 유효 · 1/1000초 뒤부터 첨부 · 서명 · 거절 · 열기 모두 410', [a[0], b.map(r => r[0])]);
    setSig(c.id, 1, Object.assign({}, x0, { vx: T0 })); const d = await file(c); setSig(c.id, 1, Object.assign({}, x0, { vx: T0 - 1 })); const e = [await file(c), await sign(c), await rej(c)];
    ck(d[0] === 200 && e.every(r => r[0] === 401 && r[1].c === 'view') && step(c.id, 1).st === 'wait', 'Y38 열람 세션도 같은 경계: 지나면 첨부 · 서명 · 거절 401', [d[0], e.map(r => r[0])]);
    setSig(c.id, 1, x0); const ins = t => sq.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,'x_fail',?,'','','')`).run(c.id, step(c.id, 1).uid, t);
    for (let i = 0; i < 5; i++) ins(x0.lt - 1); const g = await X('open', { k: c.k, code: c.code }); c.vk = g[1].vk; for (let i = 0; i < 5; i++) ins(x0.lt); const h = await X('open', { k: c.k, code: c.code }), h2 = await file(c);
    ck(g[0] === 200 && h[0] === 429 && h[1].c === 'lock' && h2[0] === 200, 'Y39 발급 전 실패 기록은 세지 않음 · 발급 시각과 같은 기록은 셈(잠기는 쪽) · 잠겨도 이미 연 세션은 유효', [g[0], h[0], h2[0]]);
  } finally { Date.now = real; } }

/* ── 8. 입력 형식 · 요청 머리글: 5xx 없음 ── */
{ const c = await ready(null, true), l = c; let out = [];
  for (const code of [123456, ['1', '2'], { a: 1 }, null, '12345', '1234567', 'abcdef', '１２３４５６']) out.push((await X('open', { k: l.k, code }))[1].c);
  const sp = await X('open', { k: l.k, code: ' ' + l.code.slice(0, 3) + ' ' + l.code.slice(3) + '\n' }); c.vk = sp[1].vk;
  ck(out.every(x => x === 'fmt') && sp[0] === 200 && log(c.id, 'x_fail') === 0, 'Y40 확인 코드: 숫자형 · 배열 · 5자리 · 7자리 · 글자 · 전각 → 400(시도로 세지 않음) · 띄어 쓴 맞는 코드는 통과', [out, sp[0]]);
  out = []; for (const o of [{ img: { a: 1 } }, { img: [SIGP] }, { img: 12 }, { img: '' }, { img: SIGP.slice(0, -8) }, { img: 'data:image/png;base64,' + SIGP }, { img: '<svg onload=1>' }]) out.push((await sign(c, o))[1].c); const ag = []; for (const agree of ['yes', '1', 2, 0, null, [1]]) ag.push((await sign(c, { agree }))[1].c);
  const hs = []; for (const hash of [undefined, '', [c.hash], c.hash.toUpperCase(), c.hash.slice(1)]) hs.push((await sign(c, { hash }))[0]); const vks = []; for (const vk of [[c.vk], 1, null, '', c.vk + 'x']) vks.push((await sign(c, { vk }))[0]);
  ck(out.every(x => x === 'sig') && ag.every(x => x === 'agree') && hs.every(s => s === 409) && vks.every(s => s === 401) && step(c.id, 1).st === 'wait', 'Y41 서명: 그림(객체 · 배열 · 숫자 · 빈 값 · 잘림 · 다른 형식) · 동의 · 지문 · 세션 값이 다르면 서명 안 됨', [out, ag, hs, vks]);
  const ms = []; for (const memo of [['a', 'b'], 'a', '', { x: 1 }, null]) ms.push((await rej(c, { memo }))[1].c); ck(ms.every(x => x === 'memo') && step(c.id, 1).st === 'wait', 'Y42 거절: 사유가 글자가 아니거나 2자 미만 → 400', ms);
  const h = { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, body = JSON.stringify({ k: l.k, code: l.code }), rq = async (hd, m, p, b) => (await onRequest({ request: new Request(O + '/api/g/' + (p || 'xs/open'), { method: m || 'POST', headers: hd, body: m === 'GET' ? undefined : (b === undefined ? body : b) }), env, waitUntil: () => { } })).status;
  const hd = [await rq(Object.assign({}, h, { 'X-G': '0' })), await rq(Object.assign({}, h, { Origin: 'https://evil.test' })), await rq({ 'X-G': '1', 'Content-Type': 'application/json' }), await rq(Object.assign({}, h, { 'Content-Type': 'text/plain' })), await rq(h, 'POST', 'xs/open', JSON.stringify({ k: l.k, code: l.code, pad: 'x'.repeat(70000) })), await rq(h, 'POST', 'xs/open', '{bad json'), await rq(h, 'POST', 'xs/open/extra'), await rq(h, 'POST', 'xs/zzz'), await rq(h, 'POST', 'xs'), await rq({}, 'GET', 'xs/open'), await rq(h, 'PUT', 'xs/open'), await rq(h, 'DELETE', 'xs/open')];
  ck(JSON.stringify(hd) === '[403,403,403,415,413,400,401,404,401,401,401,401]' && log(c.id, 'x_fail') === 0, 'Y43 표시 머리글 없음 · 다른 출처 · 출처 없음 → 403 · 형식 415 · 큰 요청 413 · 깨진 JSON 400 · 없는 처리 이름 404 · 그 밖의 주소 · 방식은 로그인 필요 401', hd);
  const long = await rej(c, { memo: '가'.repeat(1000) }); ck(long[0] === 200 && step(c.id, 1).memo.length === 300 && row(c.id).st === 'rej' && consistent(c.id), 'Y44 거절 사유는 300자까지만 저장', [long[0], step(c.id, 1).memo.length]); }

/* ── 9. 무효 · 다시 쓰기 · 서명 세 작업이 동시에 ── */
{ const bad = [], win = {}; let rounds = 0; const P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const ord of P) for (const lag of LAGS) { rounds++; const c = await ready(), ops = [() => voidIt(c), () => redo(c), () => sign(c)], R = []; await Promise.all(ord.map((k, n) => ticks(n * lag).then(ops[k]).then(r => { R[k] = r; })));
    const [vd, rd, sg] = R, d = row(c.id), s = step(c.id, 1), key = (sg[0] === 200 ? '서명' : vd[0] === 200 && rd[0] === 200 ? '무효 뒤 다시 쓰기' : vd[0] === 200 ? '무효' : '없음'); win[key] = (win[key] || 0) + 1;
    const ok = sg[0] === 200 ? vd[0] !== 200 && rd[0] !== 200 && d.st === 'done' && s.st === 'ok' && log(c.id, 'ext_ok') === 1 : log(c.id, 'ext_ok') === 0 && s.st === 'wait' && vd[0] === 200 && (rd[0] === 200 ? d.st === 'draft' && d.cur === 0 && d.hash === '' && !/"th"|"vh"|"ch"/.test(s.sig) : d.st === 'void');
    if (!ok || R.some(r => r[0] >= 500) || !consistent(c.id)) bad.push([ord.join(''), lag, R.map(r => r[0]), d.st]); if (d.st === 'draft') sq.prepare(`UPDATE ctr_docs SET by_uid='done' WHERE id=?`).run(c.id); }   // 작성 중 계약 수 한도에 걸리지 않게 시험이 끝난 것은 주인을 변경해 둠
 
  ck(!bad.length, `Y47 무효 ∥ 다시 쓰기 ∥ 서명 — ${rounds}가지 순서: 서명이 이기면 나머지 실패, 무효가 이기면 서명 기록 없음 — ` + JSON.stringify(win), bad.slice(0, 4)); }

/* ── 10. 순서를 고정한 시험: 앞 요청을 조회 하나하나의 직후 · 저장 직전 · 저장 직후에 세우고 뒤 요청을 끝까지 돌림 ── */
{ const nmsg = () => n1(`SELECT COUNT(*) n FROM msgs`), naud = () => n1(`SELECT COUNT(*) n FROM audit`), OPS = { 서명: sign, 거절: rej, 회수: revoke, 재발급: relink, 무효: voidIt };
  const shape = c => { const d = row(c.id), s = step(c.id, 1), g = JSON.parse(s.sig || '{}'); return JSON.stringify([d.st, d.cur, s.st, !!g.th, !!g.vh, sq.prepare(`SELECT act, COUNT(*) n FROM ctr_log WHERE doc=? GROUP BY act ORDER BY act`).all(c.id).map(x => x.act + x.n).join(',')]); };
  const SOLO = {}; for (const [nm, f] of Object.entries(OPS)) { const c = await ready(), m = nmsg(), a = naud(); GATE = { n: { read: 0, pre: 0, post: 0 }, ph: '', at: 0 }; const G = GATE, r = await f(c); GATE = null; SOLO[nm] = { st: r[0], shape: shape(c), msg: nmsg() - m, aud: naud() - a, n: G.n }; }
  ck(Object.values(SOLO).every(x => x.st === 200 && x.n.read > 0 && x.n.pre >= 1 && x.n.post === x.n.pre), 'Y48a 기준: 다섯 처리를 혼자 돌린 결과(상태 · 기록 · 알림 · 감사)와 멈춤 지점 수', SOLO);
  const bad = [], hits = { read: 0, pre: 0, post: 0 }, wins = { 앞: 0, 뒤: 0 }; let total = 0;
  for (const [n1x, f1] of Object.entries(OPS)) for (const [n2x, f2] of Object.entries(OPS)) { if (n1x === n2x) continue; const pts = []; for (const ph of ['read', 'pre', 'post']) for (let at = 1; at <= SOLO[n1x].n[ph]; at++) pts.push([ph, at]);
    for (const [ph, at] of pts) { total++; const c = await ready(), m = nmsg(), a = naud(); let hit, go; const H = new Promise(r => hit = r), W = new Promise(r => go = r); GATE = { n: { read: 0, pre: 0, post: 0 }, ph, at, hit, go: W };
      const p1 = f1(c), got = await Promise.race([H.then(() => 1), p1.then(() => 0)]); if (!got) { GATE = null; bad.push([n1x, n2x, ph, at, '멈춤 지점에 닿지 않음']); continue; } hits[ph]++;
      const r2 = await f2(c); go(); const r1 = await p1, w = r1[0] === 200 && r2[0] !== 200 ? n1x : r2[0] === 200 && r1[0] !== 200 ? n2x : ''; const both = r1[0] === 200 && r2[0] === 200;
      const S1 = SOLO[w] || {}, dm = nmsg() - m, da = naud() - a;
      // 둘 다 성공할 수 있는 것은 「앞 처리가 저장을 마친 뒤 뒤 처리가 새 상태에서 다시 하는」 조합뿐: 링크 처리(회수 · 재발급) 뒤의 내부 처리
      const seqOk = both && (['회수', '재발급'].includes(n1x) || ['회수', '재발급'].includes(n2x)) && ['회수', '재발급', '무효'].includes(n1x) && ['회수', '재발급', '무효'].includes(n2x);
      if (w) wins[w === n1x ? '앞' : '뒤']++;
      if (r1[0] >= 500 || r2[0] >= 500 || !consistent(c.id) || (!seqOk && (!w || shape(c) !== S1.shape || dm !== S1.msg || da !== S1.aud))) bad.push([n1x, n2x, ph + at, r1[0], r2[0], shape(c), dm, da]); } }
  ck(!bad.length && hits.read > 0 && hits.pre > 0 && hits.post > 0 && wins.앞 > 0 && wins.뒤 > 0, `Y48b 두 처리의 순서 ${total}가지(조회 직후 ${hits.read} · 저장 직전 ${hits.pre} · 저장 직후 ${hits.post}): 이긴 쪽을 혼자 돌린 결과와 상태 · 기록 · 알림 · 감사 건수까지 같음`, [bad.length, bad.slice(0, 6)]); }

ck(MAXST < 500, 'Y45 공개 경로 전체: 주입한 장애 말고는 5xx 응답 없음', MAXST);
{ const bad = ALL.filter(id => !consistent(id)); ck(!bad.length, `Y46 만든 계약 ${ALL.length}건 모두 상태 일치(기록 줄 수 · 단계 · 지문)`, bad.length); }
console.log(`\n== gapi_ctrx2: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
