// 승무원 규정 점검 계산 시험 — node tests/crew_rules.mjs
import fs from 'node:fs';
new Function(fs.readFileSync(new URL('../src/crew_rules.js', import.meta.url), 'utf8'))();
const C = globalThis.CREWR, { H, D } = C;
let ok = 0, bad = 0; const t = (name, cond, extra) => { if (cond) ok++; else { bad++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const B = Date.UTC(2027, 0, 4, 0, 0), at = (day, h, m) => B + day * D + h * H + (m || 0) * 60e3, M = 60e3;
let seq = 0;
// 비행 근무: 보고 시각 s, 구간 [[출발, 도착, from, to, dh?]], 근무 끝 = 마지막 도착 + post(분)
const flt = (s, legs, o) => { o = o || {}; const lg = legs.map(l => ({ dep: l[0], arr: l[1], from: l[2] || 'ICN', to: l[3] || 'NRT', dh: !!l[4] })); return Object.assign({ id: 'D' + (++seq), kind: 'flt', s, e: lg[lg.length - 1].arr + (o.post == null ? 30 : o.post) * M, legs: lg, comp: 'C1F1' }, o); };
// 보고 후 1시간 후 출발하는 한 구간 비행: 승무 ft분, 비행근무 = 60 + ft분
const one = (s, ftMin, o) => flt(s, [[s + H, s + H + ftMin * M, (o && o.from) || 'ICN', (o && o.to) || 'NRT']], o);
const gnd = (s, min, kind) => ({ id: 'G' + (++seq), kind: kind || 'gnd', s, e: s + min * M });
const P = { id: 'p1', role: 'fc', base: 'ICN' }, PC = { id: 'c1', role: 'cc', base: 'ICN' };
const run = (p, ds, cfg, opt) => C.checkPerson(p, ds, cfg, Object.assign({ known: B - 60 * D }, opt || {})), codes = r => r.findings.map(f => f.code).sort().join(','), has = (r, c, id) => r.findings.some(f => f.code === c && (!id || f.duty === id)), get = (r, c) => r.findings.find(f => f.code === c);

/* ── 별표 18 제1호: 편성별 일일 한도 ── */
for (const [comp, ft, fdp] of [['C1', 8, 13], ['C1F1', 8, 13], ['C1F1E1', 12, 15], ['C1F2', 12, 16], ['C2F1', 13, 16.5], ['C2F2', 16, 20], ['C2F2E2', 16, 20]]) {
  const ftOk = Math.min(ft, 12) * 60;   // 12시간 넘는 승무는 휴식시설 조건이 따로 붙으므로 여기서는 12시간까지만
  let d = flt(at(0, 0), [[at(0, 1), at(0, 1) + ftOk * M]], { comp, fdpE: at(0, 0) + fdp * H, post: 0 }); d.e = Math.max(d.e, d.fdpE);
  t(comp + ' 비행근무 한도와 같으면 통과', codes(run(P, [d])) === '', codes(run(P, [d])));
  d = Object.assign({}, d, { fdpE: d.fdpE + M, e: d.fdpE + M }); let r = run(P, [d]);
  t(comp + ' 비행근무 1분 초과', has(r, 'FC_FDP') && get(r, 'FC_FDP').lim === fdp, r.findings);
  d = flt(at(0, 0), [[at(0, 1), at(0, 1) + (ft * 60 + 1) * M]], { comp, restCls: 1 }); r = run(P, [d]);
  t(comp + ' 승무 1분 초과', has(r, 'FC_FT24') && get(r, 'FC_FT24').lim === ft, r.findings);
  d = flt(at(0, 0), [[at(0, 1), at(0, 1) + ft * 60 * M]], { comp, restCls: 1, post: 0 }); r = run(P, [d]);
  t(comp + ' 승무 한도와 같으면 통과', !has(r, 'FC_FT24'), r.findings);
}
{ // 24시간 안의 두 근무: 승무 5시간 + 3시간 1분 → 뒤 근무에 알림. 24시간 밖이면 통과
  const a = one(at(0, 0), 300), b = one(at(0, 18), 181), r = run(P, [a, b]);
  t('24시간 승무 합 초과는 뒤 근무에', has(r, 'FC_FT24', b.id) && !has(r, 'FC_FT24', a.id), r.findings);
  const b2 = one(at(1, 4), 181); t('창 밖으로 밀리면 통과', !has(run(P, [a, b2]), 'FC_FT24'));   // a 출발 01:00 ~ 06:00, b2 05:00 출발 → 겹치는 24시간 창의 합 1:00 + 3:01
  const c = one(at(0, 0), 300), e = flt(at(0, 8), [[at(0, 9), at(0, 12)]], {}), r2 = run(P, [c, e]);   // 5 + 3 = 8:00 통과, 휴식 부족만
  t('승무 합 8:00은 통과', !has(r2, 'FC_FT24'), r2.findings);
  t('연속 24시간 비행근무 합', has(run(P, [one(at(0, 0), 360, { post: 0 }), one(at(0, 17), 360)]), 'FC_FDP24'));   // 7시간 + 7시간 = 14 > 13
}
{ // 휴식시설 등급
  const mk = (cls, fdpH) => { const d = flt(at(0, 0), [[at(0, 1), at(0, 14)]], { comp: 'C2F2', restCls: cls, fdpE: at(0, 0) + fdpH * H, post: 0 }); d.e = d.fdpE; return d; };
  let r = run(P, [mk(undefined, 15)]); t('12시간 넘는 승무에 휴식시설 없음', has(r, 'FC_RESTFAC'));
  t('1등급 단축 없음', codes(run(P, [mk(1, 20)])) === '');
  r = run(P, [mk(2, 19.5)]); t('2등급 1시간 단축', has(r, 'FC_FDP') && get(r, 'FC_FDP').lim === 19, r.findings); t('2등급 19시간 통과', codes(run(P, [mk(2, 19)])) === '');
  r = run(P, [mk(3, 18.5)]); t('3등급 2시간 단축', has(r, 'FC_FDP') && get(r, 'FC_FDP').lim === 18, r.findings);
  const d = flt(at(0, 0), [[at(0, 1), at(0, 13)]], { comp: 'C2F2' }); t('12시간 정각은 휴식시설 조건 없음', !has(run(P, [d]), 'FC_RESTFAC'));
}
/* ── 제4호: 최소 휴식 ── */
{ const exp = [[0, 10], [7.99, 10], [8, 11], [8.99, 11], [9, 12], [10, 13], [11, 14], [12, 15], [13, 16], [14, 17], [15, 18], [15.99, 18], [16, 20], [17, 22], [18, 24], [19, 26], [19.99, 26], [22, 26]];
  t('휴식표 경계', exp.every(([f, r]) => C.restNeed(C.DEFAULT.fc.rest, f) === r), exp.map(([f]) => C.restNeed(C.DEFAULT.fc.rest, f)));
  const a = one(at(0, 0), 540, { comp: 'C1F2', post: 0 });   // 비행근무 10:00 → 휴식 13시간
  let b = one(a.e + 13 * H - M, 60), r = run(P, [a, b]); t('휴식 1분 부족', has(r, 'FC_REST', b.id) && get(r, 'FC_REST').lim === 13, r.findings);
  b = one(a.e + 13 * H, 60); t('휴식 딱 맞으면 통과', !has(run(P, [a, b]), 'FC_REST'));
  const g = gnd(a.e + 2 * H, 60, 'trn'); r = run(P, [a, g]); t('휴식 중 교육도 근무', has(r, 'FC_REST', g.id));
  const hs = gnd(a.e + 2 * H, 60, 'hsb'); t('자택 대기는 근무로 세지 않음(기본 설정)', !has(run(P, [a, hs]), 'FC_REST'));
  t('설정으로 자택 대기를 근무에 넣음', has(run(P, [a, hs], C.config({ work: ['flt', 'dh', 'gnd', 'trn', 'asb', 'hsb'] })), 'FC_REST'));
}
/* ── 제2호: 누적 승무시간 ── */
{ const mk = (n, ftMin, gapD, comp) => Array.from({ length: n }, (_, i) => one(B + i * gapD * D, ftMin, { comp: comp || 'C1F1' }));
  let L = mk(13, 461, 2);   // 13 × 7:41 = 99:53, 26일 간격 안
  t('28일 99:53 통과', !has(run(P, L), 'FC_FT28'));
  L = mk(13, 462, 2); let r = run(P, L);   // 13 × 7:42 = 100:06
  t('28일 100시간 초과는 마지막 근무에', has(r, 'FC_FT28', L[12].id) && !has(r, 'FC_FT28', L[11].id) && get(r, 'FC_FT28').val === 100.1, r.findings);
  L = mk(12, 462, 2).concat([one(B + 28 * D + 2 * H, 462)]); t('28일 창 밖의 첫 근무는 빠짐', !has(run(P, L), 'FC_FT28'));   // 첫 근무 승무가 창 밖
  L = mk(13, 462, 2, 'C1F2'); t('3명 편성은 120시간', !has(run(P, L), 'FC_FT28'));
  L = mk(7, 462, 2, 'C1F2').concat(mk(6, 462, 2).map((d, i) => Object.assign(d, { s: d.s + 14 * D, e: d.e + 14 * D, legs: d.legs.map(l => ({ ...l, dep: l.dep + 14 * D, arr: l.arr + 14 * D })) })));
  t('섞이면 많이 적용된 편성(3명 쪽이 많음 → 120)', !has(run(P, L), 'FC_FT28'));
  L = mk(6, 462, 2, 'C1F2').concat(mk(7, 462, 2).map((d, i) => Object.assign(d, { s: d.s + 12 * D, e: d.e + 12 * D, legs: d.legs.map(l => ({ ...l, dep: l.dep + 12 * D, arr: l.arr + 12 * D })) })));
  r = run(P, L); t('섞이면 많이 적용된 편성(2명 쪽이 많음 → 100)', has(r, 'FC_FT28') && get(r, 'FC_FT28').lim === 100, r.findings);
  L = mk(126, 480, 2.6); r = run(P, L, null, { known: B - 400 * D });   // 8시간 × 126 = 1008
  t('365일 1,000시간 초과는 126번째에', has(r, 'FC_FT365', L[125].id) && !has(r, 'FC_FT365', L[124].id) && get(r, 'FC_FT365').val === 1008, r.findings.slice(0, 3));
  t('기타 알림 없음', codes(r) === 'FC_FT365', codes(r));
}
/* ── 제3호: 근무시간 ── */
{ let L = [0, 1, 2, 3, 4].map(i => gnd(at(i, 0), 720)); t('7일 60:00 통과', codes(run(P, L)) === '');
  L[4] = gnd(at(4, 0), 721); let r = run(P, L); t('7일 60:01 초과', has(r, 'FC_DUTY7', L[4].id) && r.findings.length === 1, r.findings);
  L = [0, 1, 2, 3, 4].map(i => gnd(at(i, 0), 720)).concat([gnd(at(7, 0) + M, 60)]); t('7일 창 밖이면 통과', !has(run(P, L), 'FC_DUTY7'));   // 첫 근무 시작에서 7일 + 1분 후 시작 → 같은 창에 59분 걸림
  L = []; for (let w = 0; w < 4; w++) for (let i = 0; i < 4; i++) L.push(gnd(at(w * 7 + i, 0), 713));   // 16 × 11:53 = 190:08
  r = run(P, L); t('28일 190시간 초과', has(r, 'FC_DUTY28') && !has(r, 'FC_DUTY7'), r.findings);
  L = []; for (let w = 0; w < 4; w++) for (let i = 0; i < 4; i++) L.push(gnd(at(w * 7 + i, 0), 712)); t('28일 189:52 통과', codes(run(P, L)) === '');
  const dh = { id: 'X1', kind: 'dh', s: at(0, 0), e: at(0, 12), legs: [{ dep: at(0, 1), arr: at(0, 11), from: 'ICN', to: 'LAX', dh: true }] };
  r = run(P, [dh].concat([1, 2, 3, 4].map(i => gnd(at(i, 0), 720)), [gnd(at(5, 0), 1)])); t('편승 이동도 근무시간', has(r, 'FC_DUTY7'));
  t('편승은 승무시간 아님', C.ftOf(dh) === 0 && C.ftOf(flt(at(0, 0), [[at(0, 1), at(0, 3), 'ICN', 'NRT', true], [at(0, 4), at(0, 6)]])) === 2 * H);
}
/* ── 제4호 비고: 7일마다 30시간 연속 휴식 ── */
{ const mk = n => Array.from({ length: n }, (_, i) => one(at(i, 8), 240));   // 매일 08:00 보고, 근무 약 5.5시간
  let L = mk(6); t('6일 연속 근무 통과', codes(run(P, L)) === '', codes(run(P, L)));
  L = mk(7); let r = run(P, L); t('7일째 비행근무 앞 168시간에 30시간 휴식 없음', has(r, 'FC_REST7', L[6].id) && get(r, 'FC_REST7').sev === 'v' && !has(r, 'FC_REST7', L[5].id), r.findings);
  r = C.checkPerson(P, L); t('앞 자료가 없으면 위반이 아니라 확인 필요', get(r, 'FC_REST7') && r.findings.filter(f => f.code === 'FC_REST7').every(f => f.sev === 'w'), r.findings);
  L = mk(5).concat([one(at(5, 18), 240), one(at(6, 18) - 0, 240)]);   // 휴식이 끝난 때(첫 근무 08:00)부터 138시간 = 5일째 18:00까지 시작 가능
  r = run(P, L); t('마지막 30시간 휴식 뒤 138시간까지 시작 가능', !has(r, 'FC_REST7', L[5].id) && has(r, 'FC_REST7', L[6].id), r.findings);
  L = mk(4).concat([one(at(5, 14) + 0, 240), one(at(6, 8), 240), one(at(7, 8), 240)]);   // 3일째 근무 끝(13:30) ~ 5일째 14:00 = 48:30 휴식
  t('중간에 30시간 휴식이 있으면 통과', !has(run(P, L), 'FC_REST7'));
}
/* ── 시차 단축 ── */
{ const tz = { ICN: 9, LAX: -8, NRT: 9, SIN: 8, LHR: 0 };
  const out = flt(at(0, 0), [[at(0, 1), at(0, 12), 'ICN', 'LAX']], { comp: 'C2F2', restCls: 1 });   // 도착 12:00, 근무 끝 12:30
  const back = (s, fdpH) => { const d = flt(s, [[s + H, s + 12 * H, 'LAX', 'ICN']], { comp: 'C2F2', restCls: 1, fdpE: s + fdpH * H, post: 0 }); d.e = d.fdpE; return d; };
  let b = back(out.e + 30 * H, 19.75), r = run(P, [out, b], null, { tz });
  t('휴식 30시간 · 체류 짧음 → 30분 단축', has(r, 'FC_FDP', b.id) && get(r, 'FC_FDP').lim === 19.5, r.findings);
  t('시차 자료가 없으면 단축 안 함', !has(run(P, [out, b]), 'FC_FDP'));
  b = back(out.e + 30 * H, 19.5); t('단축된 한도와 같으면 통과', !has(run(P, [out, b], null, { tz }), 'FC_FDP'));
  b = back(out.e + 40 * H, 19.75); r = run(P, [out, b], null, { tz }); t('휴식 40시간이어도 체류 72시간 미만이면 단축(기본)', has(r, 'FC_FDP'));
  t('mode both: 휴식 36시간 이상이면 단축 안 함', !has(run(P, [out, b], C.config({ fc: { tz: { mode: 'both' } } }), { tz }), 'FC_FDP'));
  b = back(out.e + 72 * H, 19.75); t('휴식 36 · 체류 72시간 이상이면 단축 없음', !has(run(P, [out, b], null, { tz }), 'FC_FDP'));
  const sh = flt(out.e + 30 * H, [[out.e + 31 * H, out.e + 33 * H, 'LAX', 'LAX']], { comp: 'C2F2' }); b = back(out.e + 80 * H, 19.75);   // 체류는 길지만 중간 근무 때문에 연속 휴식 36시간이 안 되는 경우는 없음(뒤 휴식 44시간)
  t('지역 안 근무가 끼어도 그 뒤 휴식이 36시간 이상 · 체류 72시간 이상이면 단축 없음', !has(run(P, [out, sh, b], null, { tz }), 'FC_FDP'));
  const o2 = flt(at(0, 0), [[at(0, 1), at(0, 3), 'ICN', 'NRT']], {}), b2 = flt(at(1, 0), [[at(1, 1), at(1, 3), 'NRT', 'ICN']], { fdpE: at(1, 0) + 12.75 * H });
  t('시차 4시간 이하 지역은 단축 없음', !has(run(P, [o2, b2], null, { tz }), 'FC_FDP'));
  const o3 = flt(at(0, 0), [[at(0, 1), at(0, 7), 'ICN', 'SIN']], {}); t('시차 1시간(SIN)', !has(run(P, [o3, flt(at(1, 2), [[at(1, 3), at(1, 9), 'SIN', 'ICN']], { fdpE: at(1, 2) + 13 * H })], null, { tz }), 'FC_FDP'));
  const o4 = flt(at(0, 0), [[at(0, 1), at(0, 13), 'ICN', 'LHR']], { comp: 'C2F2', restCls: 1 }), b4 = (() => { const s = o4.e + 24 * H, d = flt(s, [[s + H, s + 12 * H, 'LHR', 'ICN']], { comp: 'C2F2', restCls: 1, fdpE: s + 19.75 * H, post: 0 }); d.e = d.fdpE; return d; })();
  t('시차 9시간(LHR) 단축', has(run(P, [o4, b4], null, { tz }), 'FC_FDP'));
}
/* ── 겹침 · 편성 없음 · 범위 · 배정 ── */
{ const a = one(at(0, 0), 240), b = gnd(at(0, 3), 60); t('겹침', has(run(P, [a, b]), 'OVERLAP', b.id));
  const c = one(at(0, 0), 240, { comp: 'X9' }); t('모르는 편성은 확인 필요', get(run(P, [c]), 'FC_COMP').sev === 'w');
  const L = Array.from({ length: 13 }, (_, i) => one(B + i * 2 * D, 462)); let r = run(P, L, null, { from: B, to: B + 10 * D });
  t('범위 밖 근무의 알림은 숨김', r.findings.length === 0); r = run(P, L, null, { from: B + 20 * D }); t('범위 안 근무의 알림(누적은 전체로 계산)', has(r, 'FC_FT28', L[12].id));
  const base = L.slice(0, 12), nd = L[12]; let ca = C.canAssign(P, base, nd, null, { known: B - 60 * D }); t('배정 불가: 새로 생기는 위반만', !ca.ok && ca.findings.length === 1 && ca.findings[0].code === 'FC_FT28', ca);
  ca = C.canAssign(P, base, one(B + 25 * D, 60), null, { known: B - 60 * D }); t('배정 가능', ca.ok && ca.findings.length === 0, ca);
  const early = one(B - 1 * D, 400); ca = C.canAssign(P, L.slice(0, 12).concat([one(B + 24 * D + 12 * H, 300)]), early, null, { known: B - 60 * D });   // 앞쪽에 끼워 넣어 뒤 근무가 한도를 넘게 됨
  t('앞쪽에 넣어 뒤 근무가 한도를 넘기면 그것도 알림', !ca.ok && ca.findings.some(f => f.code === 'FC_FT28'), ca);
}
/* ── 자격 · 교육 ── */
{ const cfg = C.config({ quals: { fc: ['lic', 'med', 'type'] } }), d = one(at(0, 0), 240, { acType: 'A333' });
  let r = run({ ...P, quals: [{ k: 'lic' }, { k: 'med', exp: at(0, 2) }, { k: 'type:B738', exp: at(900, 0) }] }, [d], cfg);
  t('만료 · 기종 자격 없음', has(r, 'QUAL_med') && has(r, 'QUAL_type:A333') && !has(r, 'QUAL_lic'), r.findings);
  r = run({ ...P, quals: [{ k: 'lic' }, { k: 'med', exp: at(0, 2) }, { k: 'med', exp: at(400, 0) }, { k: 'type:A333' }] }, [d], cfg); t('갱신된 자격이 있으면 통과', codes(r) === '', codes(r));
  t('설정이 없으면 자격 점검 안 함', codes(run(P, [d])) === '');
}
/* ── 요약 ── */
{ const a = one(at(0, 0), 540, { comp: 'C1F2', post: 0 }), b = one(at(3, 0), 120), r = run(P, [a, b], null, { asOf: at(1, 0) });
  t('요약: 누적 · 다음 근무 가능 시각', r.stat.ft28 === 9 && r.stat.next === a.e + 13 * H && r.stat.duty7 === 10, r.stat);
  t('요약: 전체', run(P, [a, b]).stat.ft28 === 11);
}
/* ── 객실: 별표 19 · 제128조 ── */
{ const mk = (ex, fdpMin) => { const d = flt(at(0, 0), [[at(0, 1), at(0, 1) + (fdpMin - 60) * M]], { ccExtra: ex, post: 0 }); return d; };
  for (const [ex, f, rest] of [[0, 14, 10], [1, 16, 14], [2, 18, 14], [3, 20, 14], [5, 20, 14]]) {
    t('객실 +' + ex + ' 한도와 같으면 통과', codes(run(PC, [mk(ex, f * 60)])) === '');
    let r = run(PC, [mk(ex, f * 60 + 1)]); t('객실 +' + ex + ' 1분 초과', has(r, 'CC_FDP') && get(r, 'CC_FDP').lim === f, r.findings);
    const a = mk(ex, 600); let b = gnd(a.e + rest * H - M, 60); r = run(PC, [a, b]); t('객실 +' + ex + ' 휴식 부족', has(r, 'CC_REST', b.id) && get(r, 'CC_REST').lim === rest, r.findings);
    b = gnd(a.e + rest * H, 60); t('객실 +' + ex + ' 휴식 충족', codes(run(PC, [a, b])) === '');
  }
  const L = Array.from({ length: 8 }, (_, i) => one(at(i, 8), 240)); let r = run(PC, L);   // 24시간 휴식: 첫 근무 08:00부터 144시간 = 6일째 08:00까지 시작 가능
  t('객실 7일마다 24시간 휴식', !has(r, 'CC_REST7', L[6].id) && has(r, 'CC_REST7', L[7].id), r.findings);
  t('객실에는 운항 한도를 적용하지 않음', !run(PC, Array.from({ length: 13 }, (_, i) => one(B + i * 2 * D, 462))).findings.some(f => f.code.startsWith('FC_')));
  // 연간 1,200시간: 2027년(한국 시간) 안에 10시간 × 121편
  const Y = Date.UTC(2026, 11, 31, 15, 0);   // 2027-01-01 00:00 KST
  const yl = Array.from({ length: 121 }, (_, i) => flt(Y + i * 3 * D, [[Y + i * 3 * D + H, Y + i * 3 * D + 11 * H]], { ccExtra: 0 }));
  r = C.checkPerson(PC, yl, null, { known: Y - 60 * D }); t('객실 연 1,200시간 초과는 121번째에', has(r, 'CC_FTY', yl[120].id) && !has(r, 'CC_FTY', yl[119].id) && get(r, 'CC_FTY').val === 1210, codes(r));
  const prev = flt(Y - 12 * H, [[Y - 11 * H, Y - H]], {}); r = C.checkPerson(PC, [prev].concat(yl.slice(0, 120)), null, { known: Y - 60 * D }); t('전년 비행은 올해 합에 넣지 않음', !has(r, 'CC_FTY'), codes(r));
  const cfg = C.config({ cc: { month: 30, q3: 55, duty: { d7: 20, d28: null } } }), ml = [one(at(0, 0), 600), one(at(2, 0), 600), one(at(4, 0), 600), one(at(6, 0), 1)];
  r = run(PC, ml, cfg); t('회사 규정: 월 한도', has(r, 'CC_FTM', ml[3].id) && !has(r, 'CC_FTM', ml[2].id), r.findings); t('회사 규정: 근무시간 한도', has(r, 'CC_DUTY7'));
  const q = [one(Date.UTC(2027, 1, 10), 600), one(Date.UTC(2027, 1, 13), 600), one(Date.UTC(2027, 2, 10), 600), one(Date.UTC(2027, 2, 13), 600), one(Date.UTC(2027, 3, 10), 600), one(Date.UTC(2027, 3, 13), 360)];
  r = C.checkPerson(PC, q, cfg, { known: B - 60 * D }); t('회사 규정: 3개월 한도', has(r, 'CC_FT3M', q[5].id) && !has(r, 'CC_FT3M', q[4].id), r.findings);
}
/* ── 설정 덮어쓰기는 기본값을 변경하지 않음 ── */
{ const c = C.config({ fc: { duty: { d7: 55 } } }); t('설정 병합', c.fc.duty.d7 === 55 && c.fc.duty.d28 === 190 && C.DEFAULT.fc.duty.d7 === 60 && c.fc.rest.length === 13 && c.fc.day.C2F1[1] === 16.5); }
/* ── 무작위 대조: 굴리는 창 계산을 1분 눈금 전수 계산과 비교 ── */
{ let seed = 20261213; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  let mism = 0, viol = 0;
  for (let n = 0; n < 300; n++) {
    const L = []; let tt = B + ri(0, 600) * M;
    for (let i = 0, k = ri(3, 14); i < k; i++) { const ft = ri(30, 700), d = one(tt, ft, { comp: 'C2F2', restCls: 1 }); L.push(d); tt = d.e + ri(60, 2400) * M; }
    const r = run(P, L, C.config({ fc: { day: { C2F2: [9, 99] }, duty: { d7: 40, d28: null }, weekly: null, cum: { d28: { two: 9999, aug: 9999 }, d365: 9999 }, rest: [[Infinity, 0]] } }));
    const I = [], J = []; for (const d of L) { for (const l of d.legs) I.push([l.dep, l.arr]); J.push([d.s, d.e]); }
    const brute = (S, W) => { let mx = 0; const lo = S[0][0] - W, hi = S[S.length - 1][1]; for (let x = lo; x <= hi; x += M) { let s = 0; for (const [a, b] of S) { const o = Math.min(b, x + W) - Math.max(a, x); if (o > 0) s += o; } if (s > mx) mx = s; } return mx / H; };
    const m24 = brute(I, D), e24 = Math.max(0, ...r.findings.filter(f => f.code === 'FC_FT24').map(f => f.val));
    if ((m24 > 9 + 1e-9) !== (e24 > 0) || (e24 > 0 && Math.abs(e24 - Math.round(m24 * 100) / 100) > 0.011)) mism++; if (e24 > 0) viol++;
    if (n < 60) { const m7 = brute(J, 7 * D), e7 = Math.max(0, ...r.findings.filter(f => f.code === 'FC_DUTY7').map(f => f.val)); if ((m7 > 40 + 1e-9) !== (e7 > 0) || (e7 > 0 && Math.abs(e7 - Math.round(m7 * 100) / 100) > 0.011)) mism++; }
  }
  t('무작위 300건: 전수 계산과 일치', mism === 0 && viol > 30 && viol < 290, { mism, viol });
}
/* ── 3.210.0 규정 재확인: 비행근무 직전 10시간 휴식(운항기술기준 8.4.9.3, 제2026-650호) · 공항 대기 산입 · 법정 기준보다 완화한 설정 ── */
for (const [p, c] of [[P, 'FC_PRE'], [PC, 'CC_PRE']]) for (const k of ['trn', 'gnd', 'dh']) {
  const g = gnd(at(0, 0), 180, k), f = one(at(0, 13), 120); t(`${k} 뒤 10:00 휴식이면 통과 ${c}`, !has(run(p, [g, f]), c)); const f2 = one(at(0, 12, 59), 120), r = run(p, [g, f2]); t(`${k} 뒤 9:59 휴식은 위반 ${c}`, has(r, c, f2.id) && get(r, c).lim === 10, r.findings);
}
{ t('비행 뒤에는 직전 휴식이 아니라 비행 후 휴식으로 점검', (() => { const r = run(P, [one(at(0, 0), 120), one(at(0, 8), 120)]); return has(r, 'FC_REST') && !has(r, 'FC_PRE'); })());
  t('비행 뒤 자택 대기는 근무로 세지 않음', !has(run(P, [gnd(at(0, 0), 300, 'hsb'), one(at(0, 6), 120)]), 'FC_PRE'));
  const a = gnd(at(0, 0), 300, 'asb');   // 공항 대기 00 ~ 05시 → 05시 출근 비행
  let f = flt(at(0, 5), [[at(0, 6), at(0, 13)]], { post: 0 }); t('공항 대기 + 비행 13:00은 한도와 같아 통과', codes(run(P, [a, f])) === '', codes(run(P, [a, f])));
  f = flt(at(0, 5), [[at(0, 6), at(0, 13, 1)]], { post: 0 }); let r = run(P, [a, f]); t('공항 대기 + 비행 13:01은 위반', has(r, 'FC_FDP', f.id) && get(r, 'FC_FDP').val === 13.02, r.findings); t('대기 없이 같은 비행은 통과', codes(run(P, [f])) === '');
  const c = gnd(at(0, 0), 420, 'asb'), cf = flt(at(0, 7), [[at(0, 8), at(0, 14, 1)]], { post: 0 }); t('객실: 공항 대기부터 14:01은 위반', has(run(PC, [c, cf]), 'CC_FDP', cf.id));
  const late = flt(at(0, 15), [[at(0, 16), at(1, 0)]], { post: 0 }); t('공항 대기 후 10시간 쉬면 따로 셈', codes(run(P, [a, late])) === '', codes(run(P, [a, late])));
  const f3 = flt(at(0, 5), [[at(0, 6), at(0, 12)]], { post: 0 }), nx = one(at(1, 2, 59), 120); r = run(P, [a, f3, nx]); t('비행 후 휴식도 대기를 더한 비행근무(12:00 → 15시간)로', has(r, 'FC_REST', nx.id) && get(r, 'FC_REST').lim === 15, r.findings);
  const g0 = gnd(at(-1, 18), 240, 'trn'); t('교육 → 공항 대기 → 비행: 대기 시작 앞 휴식을 봄', has(run(P, [g0, a, f3]), 'FC_PRE', f3.id)); }
{ const L = C.loose; t('기본값 · 빈 설정은 완화 아님', L({}).length === 0 && L(null).length === 0);
  t('더 엄격한 값은 통과', L({ cc: { month: 90, q3: 250, year: 1000, weekly: { rest: 30 } }, fc: { weekly: { rest: 36 }, cum: { d365: 900 }, duty: { d7: 55, d28: 180 }, pre: 10 } }).length === 0);
  for (const [n, o] of [['cc.year', { cc: { year: 1201 } }], ['cc.year', { cc: { year: null } }], ['cc.weekly.rest', { cc: { weekly: { rest: 23 } } }], ['fc.weekly.rest', { fc: { weekly: { rest: 29 } } }], ['fc.weekly.days', { fc: { weekly: { days: 8 } } }], ['fc.cum.d365', { fc: { cum: { d365: 1001 } } }], ['fc.cum.d28.two', { fc: { cum: { d28: { two: 101 } } } }], ['fc.duty.d7', { fc: { duty: { d7: null } } }], ['fc.day.C1F1', { fc: { day: { C1F1: [8, 13.5] } } }], ['fc.day.C9', { fc: { day: { C9: [8, 8] } } }], ['fc.rest', { fc: { rest: [[8, 9], [Infinity, 26]] } }], ['fc.rest', { fc: { rest: [[8, 10], [8.01, 11], [8.1, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17], [16, 18], [17, 20], [18, 22], [19, 24], [Infinity, 26]] } }], ['cc.fdp.1', { cc: { fdp: [{ extra: 0, fdp: 14, rest: 10 }, { extra: 1, fdp: 17, rest: 14 }] } }], ['fc.pre', { fc: { pre: 0 } }], ['fc.tz.mode', { fc: { tz: { mode: 'both' } } }], ['fc.tz.cut', { fc: { tz: { cut: 0 } } }], ['fc.restFac.cut.3', { fc: { restFac: { cut: { 3: 1 } } } }]]) t('완화한 값 찾음 ' + n, L(o).includes(n), L(o)); }

console.log(`crew_rules: ${ok} ok / ${bad} FAIL`); process.exit(bad ? 1 : 0);
