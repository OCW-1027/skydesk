// 3.201.0(필수 6): 자동 편성 엔진이 화면에서 넘겨 둔 회사 설정(등급 대체 fill · 규정 값 rules)을 씀. 실행: node tests/crew_env.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const SRCD = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'src') + '/';
for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(SRCD + f, 'utf8'));
let OK = 0; const BAD = [], ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OK++; else BAD.push(m); };
const H = 3600e3, s = Date.UTC(2027, 2, 10, 0), mo = [Date.UTC(2027, 2, 1) - 9 * H, Date.UTC(2027, 3, 1) - 9 * H];
const legs = [{ k: 'a', fn: 'VL1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3.5 * H, ty: 'B738', kind: 'S', seats: 189 }, { k: 'b', fn: 'VL2', from: 'NRT', to: 'ICN', dep: s + 4.5 * H, arr: s + 7 * H, ty: 'B738', kind: 'S', seats: 189 }];
const rots = CREWA.pairGen(legs, {}, { from: mo[0], to: mo[1] }).filter(r => !r.bad && !r.chk); ck(rots.length === 1 && rots[0].need.FO >= 1, '준비: 왕복 로테이션 1개(부기장 자리 있음)', rots.map(r => [r.code, r.need]));
const crew = [{ uid: 'c1', job: 'fc', rank: 'CAP', base: 'ICN', types: ['B738'], on: 1 }, { uid: 'c2', job: 'fc', rank: 'CAP', base: 'ICN', types: ['B738'], on: 1 }];   // 기장만 2명 — 부기장 자리는 기장 대체를 허용해야 채워짐
const run = opt => { const o = CREWA.roster({ rots, crew, busy: {}, from: mo[0], to: mo[1] }, {}, opt || {}); return o.asg.filter(a => a.pos === 'FO').length; };
const n0 = run(), n1 = run({ fill: { CAP: ['CAP'], FO: ['FO', 'CAP'], PUR: ['PUR'], CC: ['CC', 'PUR'] } });
CREWA.setEnv(() => ({ fill: { CAP: ['CAP'], FO: ['FO', 'CAP'], PUR: ['PUR'], CC: ['CC', 'PUR'] }, rules: {} })); const n2 = run(), n3 = run({ fill: { CAP: ['CAP'], FO: ['FO'], PUR: ['PUR'], CC: ['CC'] } }); CREWA.setEnv(null); const n4 = run();
ck(n0 === 0 && n1 === 1, '기본값은 부기장 자리에 기장을 넣지 않음 · 옵션으로 허용하면 넣음', [n0, n1]);
ck(n2 === 1 && n3 === 0 && n4 === 0, '화면이 넘겨 둔 회사 설정을 씀(옵션을 직접 주면 그것이 먼저) · 해제하면 기본값', [n2, n3, n4]);
/* 규정 값: 회사가 운항 2인 편성의 비행근무시간 한도를 5시간으로 줄이면 같은 편으로 로테이션을 만들지 못함 */
CREWA.setEnv(() => ({ rules: { fc: { day: { C1F1: [8, 5] } } } })); const tight = CREWA.pairGen(legs, {}, { from: mo[0], to: mo[1] }); CREWA.setEnv(null);
ck(!tight.some(r => !r.bad && !r.chk && r.comp === 'C1F1' && r.duties.length === 1 && r.duties[0].legs.length === 2), '회사 규정 값(비행근무시간 한도)을 넘겨 두면 페어링 생성에도 적용', tight.map(r => [r.code, r.comp, r.bad || r.chk || '']));
/* 3.202.0 필수 8: 바꾸지 않은 편에는 기종 알림이 없음 — 구간마다 저장한 기종과 견주고, 구간 기종이 없는 옛 페어링은 자격 묶음이 달라질 때만 */
{ const cur = [{ k: 'a', fn: 'VL1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3.5 * H, ty: 'B738' }, { k: 'b', fn: 'VL2', from: 'NRT', to: 'ICN', dep: s + 4.5 * H, arr: s + 7 * H, ty: 'B38M' }], sv = (own, tA, tB) => [{ k: 'a', fl: 'VL1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3.5 * H, pair: 'p', code: 'P', acType: tA, own }, { k: 'b', fl: 'VL2', from: 'NRT', to: 'ICN', dep: s + 4.5 * H, arr: s + 7 * H, pair: 'p', code: 'P', acType: tB, own }];
  const ty = (srv, c) => CREWA.diffLegs(c || cur, srv, {}, { from: mo[0], to: mo[1] }).filter(x => x.kind === 'type').map(x => x.k + ':' + x.ty0 + '>' + x.ty + ':' + x.fleet);
  ck(ty(sv(1, 'B738', 'B38M')).length === 0, '구간마다 저장한 기종이 지금과 같으면 알림 0건(섞인 기종 로테이션)', ty(sv(1, 'B738', 'B38M')));
  ck(ty(sv(0, 'B738', 'B738')).length === 0, '옛 페어링(근무 대표 기종 하나): 구간마다 기종이 섞인 로테이션은 같은 자격 묶음 안의 차이를 알리지 않음', ty(sv(0, 'B738', 'B738')));
  { const all = cur.map(l => Object.assign({}, l, { ty: 'B38M' })); ck(ty(sv(0, 'B738', 'B738'), all).length === 2, '옛 페어링: 로테이션 전체가 다른 세부 기종으로 변경되면 알림', ty(sv(0, 'B738', 'B738'), all)); }
  ck(JSON.stringify(ty(sv(1, 'B738', 'B738'))) === '["b:B738>B38M:0"]', '구간 기종이 있으면 그 구간이 변경된 것만 1건', ty(sv(1, 'B738', 'B738')));
  ck(JSON.stringify(ty(sv(0, 'A333', 'A333'))) === '["a:A333>B738:1","b:A333>B38M:1"]', '옛 페어링도 자격 묶음이 달라지면 알림', ty(sv(0, 'A333', 'A333')));
  const r2 = CREWA.pairGen(legs.map((l, i) => Object.assign({}, l, { ty: i ? 'B38M' : 'B738' })), {}, { from: mo[0], to: mo[1] }).filter(r => !r.bad && !r.chk)[0];
  ck(r2 && r2.duties[0].legs.map(l => l.ty).join() === 'B738,B38M', '페어링 생성이 구간마다 기종을 남김', r2 && r2.duties[0].legs); }
/* 3.202.0 필수 7: 자격 요건 관리 — 엔진은 그 자리에 꼭 필요한 자격이 없는 직원을 넣지 않음 */
{ const RQ = [{ id: 'r1', nm: 'ETOPS', q: 'qE', pos: ['CAP', 'FO'], mode: 'all', ap: [], rt: ['ICN-NRT'], ty: [], on: 1 }], mk = (uid, rank, q) => ({ uid, job: 'fc', rank, base: 'ICN', types: ['B738'], on: 1, q });
  const crew2 = [mk('k1', 'CAP', []), mk('k2', 'CAP', [['qE', 0]]), mk('f1', 'FO', [['qE', s]]), mk('f2', 'FO', [['qE', s + 30 * 24 * H]])], go = opt => CREWA.roster({ rots, crew: crew2, busy: {}, from: mo[0], to: mo[1] }, {}, opt).asg.map(a => a.pos + ':' + a.uid).sort().join();
  ck(go({ reqs: RQ }) === 'CAP:k2,FO:f2', '조건표가 있으면 자격이 있고 근무가 끝날 때까지 유효한 사람만 배정', go({ reqs: RQ }));
  { const two = [crew2[0], crew2[2]], g2 = opt => CREWA.roster({ rots, crew: two, busy: {}, from: mo[0], to: mo[1] }, {}, opt).asg.length;
    ck(g2({ reqs: RQ }) === 0 && g2({ reqs: [Object.assign({}, RQ[0], { rt: ['ICN-LAX'] })] }) === 2, '자격 없는 직원만 있으면 조건에 맞는 편은 비워 둠 · 조건에 맞지 않는 노선은 그대로 배정', [g2({ reqs: RQ }), g2({ reqs: [Object.assign({}, RQ[0], { rt: ['ICN-LAX'] })] })]); }
  ck(CREWR.reqsOf(RQ, { kind: 'flt', e: s, acType: 'B738', legs: [{ from: 'ICN', to: 'NRT', dh: 1 }] }).length === 0 && CREWR.reqsOf([Object.assign({}, RQ[0], { rt: [], ty: ['B38M'] })], { kind: 'flt', e: s, acType: 'B738', legs: [{ from: 'GMP', to: 'CJU' }] }).length === 1 && CREWR.reqsOf([Object.assign({}, RQ[0], { on: 0 })], { kind: 'flt', e: s, acType: 'B738', legs: [{ from: 'ICN', to: 'NRT' }] }).length === 0, '조건 판정: 편승 구간은 보지 않음 · 기종은 같은 자격 묶음이면 해당 · 사용 안 함은 제외');
  ck(CREWR.reqOneMiss([Object.assign({}, RQ[0], { mode: 'one' })], { kind: 'flt', e: s, acType: 'B738', legs: [{ from: 'ICN', to: 'NRT' }] }, [{ pos: 'CAP', q: [] }, { pos: 'FO', q: [['qE', 0]] }]).length === 0 && CREWR.reqOneMiss([Object.assign({}, RQ[0], { mode: 'one' })], { kind: 'flt', e: s, acType: 'B738', legs: [{ from: 'ICN', to: 'NRT' }] }, [{ pos: 'CAP', q: [] }, { pos: 'PUR', q: [['qE', 0]] }]).length === 1, '「한 명 이상」 조건: 그 자리 중 한 사람이라도 있으면 충족, 다른 자리의 자격은 세지 않음'); }
/* 3.203.0 필수 5: 도착지 · 좌석 변경 비교 */
{ const cur = [{ k: 'VL1|2027-02-01|ICN', fn: 'VL1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3.5 * H, ty: 'B738', seats: 189 }, { k: 'VL2|2027-02-01|NRT', fn: 'VL2', from: 'NRT', to: 'ICN', dep: s + 4.5 * H, arr: s + 7 * H, ty: 'B738', seats: 189 }], sv = (o, pcn) => cur.map((l, i) => Object.assign({ k: l.k, fl: l.fn, from: l.from, to: l.to, dep: l.dep, arr: l.arr, pair: 'p', code: 'P', acType: 'B738', own: 1, seat: 189, pcn: pcn == null ? 4 : pcn }, o && o[i] || {}));
  const D = (c, v) => CREWA.diffLegs(c, v, {}, { from: mo[0], to: mo[1] }), ch = (i, o) => cur.map((l, j) => j === i ? Object.assign({}, l, o) : l), K = x => x.map(y => y.kind).join();
  ck(D(cur, sv()).length === 0, '바꾸지 않은 편: 도착지 · 좌석 알림 0건', D(cur, sv()));
  { const r = D(ch(0, { to: 'HND', arr: s + 3.6 * H }), sv()); ck(K(r) === 'dest' && r[0].to0 === 'NRT' && r[0].to === 'HND' && r[0].pair === 'p', '도착지만 변경: 「도착지 변경」 1건(시각 알림은 따로 만들지 않음)', r); }
  { const r = D(ch(0, { seats: 201 }), sv()); ck(K(r) === 'seat' && r[0].m0 === 4 && r[0].m === 5 && r[0].st0 === 189 && r[0].st === 201, '좌석 189 → 201: 객실 최소 인원 4 → 5명으로 1건', r); }
  { const rt = o => sv([{ pair: 'p1', rot: 'R', base: 'ICN' }, Object.assign({ pair: 'p2', rot: 'R', base: 'ICN' }, o)]); ck(D([Object.assign({}, cur[0], { seats: 201 }), Object.assign({}, cur[1], { seats: 201 })], rt({ seat: 201 })).length === 0, '로테이션의 다른 근무가 이미 201석이면 189 → 201은 알림 없음(정원은 로테이션 공통)');
    const r = D(ch(0, { seats: 201 }), rt({})); ck(K(r) === 'seat' && r[0].pair === 'p1' && r[0].m === 5, '여러 근무 로테이션: 좌석 알림은 로테이션에 1건', r); }
  ck(D(ch(0, { seats: 195 }), sv()).length === 0, '좌석이 바뀌어도 최소 인원이 같으면 알림 없음');
  ck(D(ch(0, { seats: 201 }), sv([{ seat: 0 }])).length === 0 && D(ch(0, { seats: 201 }), sv(null, 0)).length === 0, '좌석이 저장되지 않은 옛 페어링 · 객실 자리가 없는 근무는 좌석 알림 없음');
  { const r = D(ch(0, { seats: 300, ty: 'A333' }), sv()); ck(K(r) === 'type' && r[0].fleet === 1, '기종이 변경된 근무: 기종 알림 1건만(좌석은 그 반영 때 함께 계산)', r); }
  const g = CREWA.pairGen(cur, {}, { from: mo[0], to: mo[1] }).filter(r => !r.bad && !r.chk)[0]; ck(g && g.duties[0].legs.every(l => l.seat === 189) && g.need.PUR + g.need.CC === 4, '페어링 생성이 구간마다 좌석을 남김', g && g.duties[0].legs); }
/* 3.209.0: 자동 배정에 넘기는 승무원 자료에는 보유 자격(q)이 들어가야 함 — 빠지면 자격 요건이 적용되는 운항편이 보유자가 있어도 미배정으로 남음(월간 편성에서 빠져 있었음) */
{ const fsx = await import('node:fs'), px = await import('node:path'), ux = await import('node:url'), dir = px.join(px.dirname(ux.fileURLToPath(import.meta.url)), '..', 'src'), miss = [];
  for (const f of ['_ui_crw2.js', '_ui_crwpr.js']) { const t = fsx.readFileSync(px.join(dir, f), 'utf8'); for (const m of t.matchAll(/\{uid:x\.uid,job:x\.job,rank:x\.rank,base:x\.base,types:x\.types[^}]*\}/g)) if (!/q:x\.q/.test(m[0])) miss.push(f + ': ' + m[0].slice(0, 60)); }
  ck(!miss.length, '자동 배정 입력 4곳 모두 보유 자격(q)을 전달', miss); }
console.log(`\n== crew_env: ${OK} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
