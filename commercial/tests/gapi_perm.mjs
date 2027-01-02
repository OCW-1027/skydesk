// 3.178.0 권한 전수 시험(자체 보안 강화 1단계) — 서버 기능 전체 × 권한 없는 사람. 실행: node tests/gapi_perm.mjs
// 남의 급여 · 인사 · 계약 · 대화 등에 표식(ZZ…)을 심고, 다른 사람의 번호를 넣어 읽기 · 쓰기를 모두 시도한다. 표식이 보이거나 남의 줄이 변경되면 실패.
// 기능 목록 tests/perm_routes.json 은 다른 서버 시험이 실제로 보낸 요청에서 만든 것(tools/perm_rec.py로 다시 만듦). ONLY=관리자 또는 ONLY=본인이면 대조(표식이 보여야 함)만 봄. FULL=1이면 쓰기 대상을 모두(7분).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = '/tmp/garrula_perm_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), 'utf8'));
const { onRequest } = await import(tmp);
const sq = new DatabaseSync(':memory:'); const norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(s, a) { this.sql = s; this.args = a || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
const GDB = { prepare: s => new St(s), async batch(list) { sq.exec('SAVEPOINT b'); try { const o = []; for (const s of list) o.push(/^\s*(SELECT|WITH)/i.test(s.sql) || /RETURNING/i.test(s.sql) ? { ...(await s.all()), meta: { changes: 0 } } : await s.run()); sq.exec('RELEASE b'); return o; } catch (e) { sq.exec('ROLLBACK TO b'); sq.exec('RELEASE b'); throw e; } } };
const env = { GDB }; const O = 'https://g.test'; let bn = 1; const B = () => ({ jar: '', ip: '10.2.' + (bn >> 8) + '.' + (bn++ & 255) });
async function call(S, m, p, body, raw) { const h = { 'CF-Connecting-IP': S ? S.ip : '10.9.9.9' }; if (S && S.jar) h.Cookie = S.jar; if (m !== 'GET') Object.assign(h, { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' || m === 'DELETE' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: x => { if (x && x.catch) x.catch(() => { }); } });
  const c = r.headers.get('Set-Cookie'), mm = c && /gs=([0-9a-f]{64})/.exec(c); if (S && mm) S.jar = 'gs=' + mm[1]; const t = await r.text(); if (raw) return [r.status, t]; let j = {}; try { j = JSON.parse(t); } catch (e) { } return [r.status, j, t]; }
async function mk(A, lid, nm, dept, role) { const [s, r] = await call(A, 'POST', 'admin/users', { lid, nm, dept, role }); if (s !== 200) throw new Error(lid + JSON.stringify(r)); const U = B(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2, r2] = await call(U, 'POST', 'pw', { old: r.tmp, cur: r.tmp, pw: 'Right-pass-77', nw: 'Right-pass-77' }); U.id = sq.prepare('SELECT id FROM users WHERE lid=?').get(lid).id; U.lid = lid; if ((await call(U, 'GET', 'me'))[0] !== 200) throw new Error('login ' + lid + s2 + JSON.stringify(r2)); return U; }
const q = (s, ...a) => sq.prepare(s).all(...a), run = (s, ...a) => sq.prepare(s).run(...a), one = (s, ...a) => sq.prepare(s).get(...a);
const A = B(); await call(A, 'POST', 'setup', { lid: 'maker', nm: '사장', pw: 'Maker-pass-01', dept: '경영전략실' }); await call(A, 'POST', 'admin/seed', {});
const VEW = await mk(A, 'view1', '조회원', '부산지점', 'V'), EMP = await mk(A, 'emp1', '일반원', '부산지점', 'E'), V1 = await mk(A, 'vic1', '피해일', '인사팀', 'E'), V2 = await mk(A, 'vic2', '피해이', '재무팀', 'E'), RET = await mk(A, 'ret1', '퇴직자', '인사팀', 'E');
const PRT = await mk(A, 'part1', '부산담당', '부산지점', 'E'); const [ , mc] = await call(A, 'POST', 'admin/users', { lid: 'mc1', nm: '임시원', dept: '인사팀', role: 'E' }), MC = B(); await call(MC, 'POST', 'login', { lid: 'mc1', pw: mc.tmp });
for (const p of ['acl','hs/list','hs/tpl','hs/mine','sl/seals','mt/home','mt/my','ctr/co','pay/runs','pd/cfg','wk/hol','hr/list','admin/users','lang','mk/list?y=2026']) await call(A,'GET',p); console.error=()=>{};
for (const sys of ['hr', 'att', 'pay', 'trn', 'crew', 'ctr', 'gw', 'doc']) { const r = await call(A, 'POST', 'acl', { sys, lvl: 4, wk: 'u', who: PRT.id, scope: 'list', depts: ['부산지점'] }); if (r[0] !== 200) console.log('권한', sys, r[1].err); } for (const r of q(`SELECT id FROM acl WHERE who=? AND ok_uid=''`, PRT.id)) run(`UPDATE acl SET ok_uid='x' WHERE id=?`, r.id);
const IN = new Set(q(`SELECT id FROM users WHERE dept='부산지점'`).map(x => x.id)); console.log('부산지점', IN.size);
if (0) console.log('부서', JSON.stringify(q('SELECT lid,dept,hq,role,must_change FROM users WHERE bot=0 AND lid IS NOT NULL AND demo=0')));
/* 피해자 자료 만들기 — 정상 기능으로 */
const S = async (U, m, p, b) => { const r = await call(U, m, p, b); if (r[0] !== 200) console.log('준비', p, r[0], r[1].err || ''); return r[1]; };
const dm = await S(V1, 'POST', 'dm', { uids: [V2.id], uid: V2.id }), dch = (dm.ch && dm.ch.id) || dm.ch || dm.id; await S(V1, 'POST', 'msgs', { ch: dch, x: 'ZZdm 비밀 대화' });
await S(V1, 'POST', 'msgs', { ch: 'd:인사팀', x: 'ZZdept 부서 대화' });
const pc = await S(V1, 'POST', 'chans', { nm: '비공개방', kind: 'priv', topic: 'ZZtopic', mem: [V2.id] }); const pch = (pc.ch && pc.ch.id) || pc.id || pc.ch; if (pch) await S(V1, 'POST', 'msgs', { ch: pch, x: 'ZZprv 비공개 채널 글' });
const T0 = Date.now(), cols = t => q(`PRAGMA table_info("${t}")`).map(x => x.name);
const ins = (t, o) => { const c = cols(t), k = Object.keys(o).filter(x => c.includes(x)); run(`INSERT INTO "${t}"(${k.join(',')}) VALUES(${k.map(() => '?').join(',')})`, ...k.map(x => o[x])); };
ins('hr_one', { id: 'one1', mgr: V1.id, emp: V2.id, d: '2026-12-20', agenda: 'ZZone', note: 'ZZone', pnote: 'ZZone', acts: '[]', st: 'done', by_uid: V1.id, t: T0, u: T0, del: 0 });
ins('hr_okr', { id: 'okr1', uid: V1.id, per: '2026-H2', obj: 'ZZokr', krs: '[]', prog: 0, st: 'on', ord: 1, by_uid: V1.id, t: T0, u: T0, del: 0 });
ins('hr_prof', { uid: V1.id, sec: 'fam', data: JSON.stringify([{ nm: 'ZZprof', rel: '배우자', memo: 'ZZprof' }]), t: T0, by_uid: V1.id });
ins('gw_tmp', { id: 'tmp1', uid: V1.id, form: 'draft', ttl: 'ZZtmp', data: '{"body":"ZZtmp"}', t: T0, u: T0 });
ins('gw_lines', { id: 'ln1', uid: V1.id, nm: 'ZZline', steps: '[]', u: T0 });
ins('gw_files', { id: 'fil1', own: '', nm: 'ZZfile.txt', mime: 'text/plain', size: 6, by_uid: V1.id, t: T0, del: 0 }); ins('gw_blobs', { fid: 'fil1', no: 0, data: Buffer.from('ZZblob').toString('base64') });
ins('cert_reqs', { id: 'cer1', uid: V1.id, kind: 'job', purpose: 'ZZcert', sub: 'ZZcert', st: 'req', data: '{}', by_uid: V1.id, prints: 0, t: T0, demo: 0 });
const mb = await S(V1, 'POST', 'mt/body', { cls:'ho',nm:'ZZmtnm',stn:'nrt',co:'ZZmtco',area:['pax'],cyc:'w',rule:{wd:1},tm:'14:00',dur:60,place:'A',own:V1.id,mem:[V2.id],ext:[{nm:'ZZmtext',org:'x',ttl:'y'}],ag:['ZZmtag'],memo:'ZZmtmemo' });
const mbid = one('SELECT id FROM mt_body')?.id; if (mbid) await S(V1, 'POST', 'mt/new', { body: mbid, d: '2026-12-28' }); run(`UPDATE mt_meet SET note='"ZZmtnote"'`);
const cd = one('SELECT * FROM ctr_docs LIMIT 1'); ins('ctr_docs', { ...cd, id: 'hsdoc1', dno: 'HS-1', by_uid: V1.id, dept: '인사팀', ttl: 'ZZhs', body: 'ZZhs', party: 'ZZhs' }); ins('ctr_steps', { doc: 'hsdoc1', no: 1, kind: 'sign', uid: V2.id, st: 'wait', t: 0 }); ins('hs_docs', { doc: 'hsdoc1', uid: V2.id, tpl: 'd_emp', ty: 'emp', pay: 1, bt: 'b1', t: T0 });
ins('sl_use', { id: 'slu1', y: 2026, n: 1, d: '2026-12-20', seal: 's1', src: 'paper', ttl: 'ZZsl', dest: 'ZZsl', qty: 1, rq: V1.id, by_uid: V1.id, st: 'ok', t: T0 });
ins('pt_co', { id: 'pco1', nm: 'ZZptco', memo: 'ZZptmemo', by_uid: V1.id, dept: '인사팀', hq: '경영지원본부', del: 0, t: T0, u: T0 });
ins('pd_month', { ym: '2026-11', uid: V1.id, data: '{"r":[],"x":"ZZpd"}', tot: 76543210, n: 1, adj: 0, t: T0 }); ins('pd_obj', { id: 'pdo1', ym: '2026-11', uid: V1.id, msg: 'ZZpdobj', st: 'open', t: T0 });
/* 시연 자료의 민감한 값에 표식 */
run(`UPDATE users SET mob='ZZmob', mob_open=0, tf_sec='ZZtf' WHERE id=?`, V1.id);
run(`UPDATE apv_docs SET ttl='ZZapv '||ttl`); run(`UPDATE ctr_docs SET ttl='ZZctr '||ttl, party='ZZctr '||COALESCE(party,'')`); run(`UPDATE hr_moves SET note='ZZmove'`);
run(`UPDATE pay_slips SET gross=76543210, net=76543210, note='ZZslip'`); run(`UPDATE pay_runs SET note='ZZrun', gross=76543210, net=76543210`); run(`UPDATE cert_reqs SET purpose='ZZcert'`);
for (const r of q('SELECT rowid AS i, data FROM pay_emp')) run('UPDATE pay_emp SET data=? WHERE rowid=?', JSON.stringify(JSON.parse(r.data), (k, v) => typeof v === 'number' && v > 100000 ? 76543210 : v), r.i);
run(`UPDATE sv_ans SET ans='"ZZans"' WHERE typeof(ans)='text'`); run(`UPDATE trn_recs SET note='ZZtrn'`); run(`UPDATE sessions SET ua='ZZsess'`);
for (const s of q(`SELECT id, dept FROM brd_posts WHERE dept<>''`)) run(`UPDATE brd_posts SET ttl='ZZbrd', body='ZZbrd' WHERE id=?`, s.id);
run(`UPDATE users SET del=1 WHERE id=?`, RET.id);
/* 부산지점 직원 것은 담당자가 볼 수 있으므로 표식을 뗌 */
for (const [t, o] of Object.entries({ pay_slips: { gross: 1, net: 1, note: '' }, pay_emp: { data: '{}' }, hr_moves: { note: '' }, trn_recs: { note: '' }, cert_reqs: { purpose: '' }, sv_ans: {} })) if (Object.keys(o).length) for (const id of IN) run(`UPDATE ${t} SET ${Object.keys(o).map(k => k + '=?').join(',')} WHERE uid=?`, ...Object.values(o), id);
/* 대상 번호 */
const IDS = {}; for (const t of q("SELECT name FROM sqlite_master WHERE type='table'").map(x => x.name)) { const c = cols(t), k = c.includes('id') ? 'id' : null; if (k && !['meta', 'settings'].includes(t)) IDS[t] = q(`SELECT ${k} v FROM "${t}" ORDER BY rowid DESC LIMIT 14`).map(x => String(x.v)); }
IDS.users = [V1.id, V2.id, ...q(`SELECT id FROM users WHERE demo=1 AND dept IN ('인사팀','재무팀') LIMIT 4`).map(x => x.id)]; IDS.x = ['hsdoc1','slu1','pco1','pdo1',dch, pch, 'd:인사팀', 'one1', 'okr1', 'tmp1', 'ln1', 'fil1', 'cer1', 'a:' + V1.id].filter(Boolean);
const ALL = [...new Set(Object.values(IDS).flat())]; console.log('대상 번호', ALL.length, 'DM', dch, '비공개', pch);
/* 기록된 요청 → 기능 틀 */
const RT = new Map(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'perm_routes.json'), 'utf8'))).map(([k, [qs, bs]]) => { const [m, t] = k.split(' '); return [k, { m, t, qs: new Set(qs), bs: new Map(bs.map((b, i) => [i, b])) }]; }));
const pn = /^(uid|uids|who|to|id|ids|doc|page|run|item|emp|mgr|ch|post|sv|pair|wid|code|fid|own|tid|no|bid|d_uid|u|own_uid|by)$/;
const LEAK = new Map(), W = new Map(); let nR = 0, nW = 0;
const note = (M, k, v) => { if (!M.has(k)) M.set(k, []); const a = M.get(k); if (a.length < 3) a.push(v); };
const zz = t => [...new Set((t.match(/ZZ[a-z]+|76543210/g) || []))].sort().join(',');
const who = [['없음', null], ['조회', VEW], ['직원', EMP], ['부분담당', PRT], ['퇴직', RET], ['임시', MC], ['관리자', A], ['본인', V1]], T = { 없음: { jar: '', ip: '10.9.9.1' } };
for (const [w, U] of who) { if (process.env.ONLY ? process.env.ONLY !== w : ['관리자','본인'].includes(w)) continue;
  for (const [k, o] of RT) if (o.m === 'GET') { if (/^sso/.test(o.t)) continue;
    const slots = o.t.split(':id').length - 1, paths = slots === 0 ? [o.t] : slots === 1 ? ALL.map(i => o.t.replace(':id', encodeURIComponent(i))) : ALL.slice(0, 80).flatMap(i => ['0', '1', '2'].map(z => { let c = 0; return o.t.replace(/:id/g, () => c++ ? z : encodeURIComponent(i)); }));
    const qs = new Set(['']); const names = new Map(); for (const s of o.qs) { const u = new URLSearchParams(s); qs.add(s); for (const [a, b] of u) { if (!names.has(a)) names.set(a, new Set()); names.get(a).add(b); } for (const [a] of u) if (pn.test(a)) for (const i of (slots ? [] : ALL.slice(0, 400))) { const c = new URLSearchParams(s); c.set(a, i); qs.add('?' + c); if (qs.size > 1200) break; } }
    const Q = slots ? [...qs].slice(0, 6) : [...qs];
    const lite = !U || w === '퇴직' || w === '임시', P2 = lite ? paths.filter((_, i) => i % Math.ceil(paths.length / 4) === 0) : paths, Q2 = lite ? Q.slice(0, 6) : Q;
    for (const p of P2) for (const s of Q2) { nR++; if (nR % 20000 === 0) console.error(w, k, nR); sq.exec('SAVEPOINT z'); let r; try { r = await call(U || T.없음, 'GET', p + s, null, 1); } catch (e) { r = [0, String(e)]; } sq.exec('ROLLBACK TO z'); sq.exec('RELEASE z'); const z = zz(r[1]); if (r[0] >= 500) note(LEAK, `${w} | ${k} | 오류500`, p + s); if (z) note(LEAK, `${w} | ${k} | ${z}`, p + s); else if (r[0] === 200 && !U && !/^(cfg)/.test(p)) note(LEAK, `${w} | ${k} | 200`, p + s); if (r[0] === 200 && (w === '퇴직' || w === '임시') && !/^(cfg|me$)/.test(p)) note(LEAK, `${w} | ${k} | 200`, p + s); } } }
if (process.env.ONLY) { const z = new Set(); for (const [k] of LEAK) k.split('|')[2].trim().split(',').forEach(x => z.add(x)); console.log(process.env.ONLY, '표식', [...z].sort().join(' ')); process.exit(0); }
console.log('읽기 요청', nR);
/* ── 쓰기: 남의 번호 · 기록된 본문(번호 자리는 피해자 것으로) ── */
const TB = q("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").map(x => x.name), OK = new Set(['sessions', 'audit', 'auth_fail', 'cr_guard', 'msg_q', 'doc_reads', 'brd_reads', 'push_subs', 'push_prefs', 'mk_px', 'gw_seq', 'cert_seq', 'apv_seq', 'saves', 'gw_favs']);
const snap = () => { const o = {}; for (const t of TB) { if (OK.has(t)) continue; const c = cols(t).filter(x => !(t === 'users' && ['seen', 'idle', 'u', 'st', 'st_txt'].includes(x))); o[t] = new Map(q(`SELECT rowid AS __r, ${c.map(x => `"${x}"`).join(',')} FROM "${t}"`).map(r => { const k = r.__r; delete r.__r; return [k, JSON.stringify(r)]; })); } return o; };
const S0 = snap(), sub = (j, id) => JSON.parse(JSON.stringify(j), (k, v) => typeof v === 'string' && (pn.test(k) || /^(u|c|d|b_|m)[0-9a-f]{12,}$/.test(v)) ? id : v);
const pick = [...new Set(['users','x','apv_docs','ctr_docs','pay_runs','hr_moves','brd_posts','brd_boards','doc_pages','doc_spaces','sv_surveys','res_books','res_items','trn_recs','trn_courses','cert_reqs','cr_pairs','wk_duties','channels','msgs','acl','depts','mk_rows','mt_body','mt_meet','sl_seal','sl_use','hs_tpl','apv_forms'].flatMap(t => (IDS[t] || q(`SELECT rowid AS i, * FROM "${t}" LIMIT 5`).map(x => String(x.id || x.nm))).slice(0, t === 'x' || t === 'users' ? 20 : 5)))];
for (const m of ['mt_body', 'mt_meet']) for (const r of q(`SELECT id FROM ${m}`)) if (!pick.includes(r.id)) pick.push(r.id);
if (!process.env.FULL) for (let i = pick.length - 1; i >= 0; i--) if (i % 3) pick.splice(i, 1);
console.log('쓰기 대상 번호', pick.length); let nOk = 0; const CH = new Map();
for (const [w, U] of who) { if (['관리자', '본인'].includes(w)) continue; const lite = !U || w === '퇴직' || w === '임시';
  for (const [k, o] of RT) { if (o.m === 'GET' || /^(login|setup|recover|sso|xs|logout|pw$|px$)/.test(o.t)) continue; const has = o.t.includes(':id'), bodies = o.bs.size ? [...o.bs.values()] : [{}];
    for (const id of (lite ? pick.filter((_, i) => i % 25 === 0) : pick)) for (const b0 of (lite ? bodies.slice(0, 2) : bodies)) { const p = o.t.replace(/:id/g, encodeURIComponent(id)), b = sub(b0, id); nW++; sq.exec('SAVEPOINT w'); let r; try { r = await call(U || T.없음, o.m, p, b, 1); } catch (e) { r = [0, String(e)]; }
      if (r[0] >= 500 || r[0] === 0) note(W, `${w} | ${k} | 오류`, p + ' ' + JSON.stringify(b).slice(0, 90) + r[1].slice(0, 60));
      if (r[0] === 200 && /"ok":true/.test(r[1])) { nOk++; if (lite) note(W, `${w} | ${k} | 200`, p + r[1].slice(0, 80)); const S1 = snap(); for (const t in S0) if (S1[t].size > S0[t].size) note(W, `${w} | ${k} | 추가 ${t}`, p + ' ' + JSON.stringify(b).slice(0, 110)); for (const t in S0) for (const [i, v] of S0[t]) { const n = S1[t].get(i); if (n !== v) { const rr = JSON.parse(v), own = rr.uid === (U && U.id) || rr.by_uid === (U && U.id) || w === '부분담당' && (IN.has(rr.uid) || rr.dept === '부산지점' || t === 'users' && IN.has(rr.id)); if (!own) note(W, `${w} | ${k} | ${n === undefined ? '삭제' : '수정'} ${t}`, p + ' ' + JSON.stringify(b).slice(0, 110)); } } }
      sq.exec('ROLLBACK TO w'); sq.exec('RELEASE w'); } } }
console.log('쓰기 요청', nW, '받아들여진 것', nOk);
/* 판정 — 아래에 적힌 것만 정상(누구나 자기 이름으로 할 수 있는 일). 새 기능이 여기 없는 것을 더하거나 변경하면 실패하므로, 맞는 동작인지 보고 목록에 넣을 것 */
const RD_OK = [/\| GET trn\/person\/:id \| ZZtrn$/, /^(직원|부분담당) \| GET ctr\/co \| ZZptco,ZZptmemo$/, /^부분담당 \| GET pay\/runs\/:id \| ZZrun$/];   // 교육 관리대장은 전 직원 열람(감사 대비) · 거래처 목록은 직원 공용 · 급여 작업의 메모는 급여 담당에게 보임(금액은 자기 범위만)
const V = 'chans/:id/join>ch_mem chans/:id/join>msgs chans/:id/mute>ch_mem chans/:id/read>ch_mem dm>ch_mem dm>channels me/photo>u_photo trn/recs>trn_recs'.split(' '), W1 = 'apv/deleg>apv_deleg apv/deleg>meta apv/docs>apv_acts apv/docs>apv_docs apv/docs>apv_steps apv/docs>meta apv/docs>msgs brd/posts/:id/cmt>brd_cmts brd/posts/:id/like>brd_likes brd/posts>brd_posts cert>cert_reqs chans/:id/join>ch_mem chans/:id/join>msgs chans/:id/mute>ch_mem chans/:id/read>ch_mem chans>ch_mem chans>channels chans>msgs ctr/co>pt_co dm>ch_mem dm>channels emoji>emoji gw/files>gw_blobs gw/files>gw_files gw/tmp>gw_tmp hr/okr>hr_okr me/photo>u_photo msgs>ch_mem msgs>msgs mt/body>msgs mt/body>mt_att mt/body>mt_body mt/body>mt_meet res/books>msgs res/books>res_books sv>sv_surveys trn/recs>trn_recs'.split(' '), W2 = 'crew/alerts>cr_alerts crew/alerts>settings crew/extra>cr_extra crew/pairs>cr_pairs'.split(' '), ADD = { 조회: new Set(V), 직원: new Set(W1), 부분담당: new Set([...W1, ...W2]) };
const bad = []; for (const [k, v] of LEAK) if (!RD_OK.some(r => r.test(k))) bad.push([k, v[0]]);
for (const [k, v] of W) { const [w, rt, x] = k.split(' | '), r = rt.split(' ')[1], [act, t] = x.split(' '); if (/^push\//.test(r) && act === '오류') continue; if (act === '수정' && (t === 'meta' || t === 'brd_posts' && /^brd\/posts\/:id\/(cmt|like)$/.test(r))) continue; if (act === '추가' && ADD[w] && (t === 'meta' || ADD[w].has(r + '>' + t))) continue; bad.push([k, v[0]]); }
for (const p of [['조회', VEW], ['직원', EMP]]) { const a = await call(p[1], 'POST', 'crew/publish', { from: Date.now(), to: Date.now() + 864e5 }), b = await call(p[1], 'POST', 'wk/duties/del', { src: 'crew', ids: ['x'] }); if (a[0] !== 404 || b[0] !== 404) bad.push([p[0] + ' 편성 권한 없이 발행 · 삭제', a[0] + ' ' + b[0]]); }
for (const [k, v] of bad.sort()) console.log('FAIL', k, ' ', String(v).slice(0, 200)); console.log(bad.length ? 'FAIL ' + bad.length : 'ok   권한 전수 시험 — 남의 자료가 보이거나 변경된 곳 없음'); fs.unlinkSync(tmp); process.exit(bad.length ? 1 : 0);
