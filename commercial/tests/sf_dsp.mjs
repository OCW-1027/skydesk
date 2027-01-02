// 3.212.0 운항관리사 근무 기준(시행규칙 제128조의2) 경계 시험 — node tests/sf_dsp.mjs
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/_ui_shift.js', import.meta.url), 'utf8'), a = src.indexOf("const SF_DSP='"), b = src.indexOf('const sfDspMsg='), f = new Function(src.slice(a, b) + ';return sfDspBad')();
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) ok++; else { bad++; console.log('FAIL', n, JSON.stringify(x)); } };
const H = 60, D = 1440, mk = o => n => n in o ? (o[n] ? { s: n * D + o[n][0], e: n * D + o[n][1] } : null) : undefined, k = (o, n, mx) => f(mk(o), n, mx || 600).map(x => x[0]).join();
const off = (from, to, o) => { for (let n = from; n <= to; n++) if (!(n in o)) o[n] = null; return o; };
t('한 근무 10:00은 통과', k(off(-9, -1, { 0: [480, 1080] }), 0) === ''); t('한 근무 10:01은 초과', k(off(-9, -1, { 0: [480, 1081] }), 0) === 'day');
t('야간 21 ~ 07시 통과', k(off(-9, -1, { 0: [1260, 1860] }), 0) === '');
t('전날 09 ~ 18, 다음 날 08시 시작(24시간 안 합 10:00) 통과', k(off(-9, -2, { '-1': [540, 1080], 0: [480, 1020] }), 0) === ''); t('다음 날 07:59 시작이면 초과', k(off(-9, -2, { '-1': [540, 1080], 0: [479, 1020] }), 0) === 'day', f(mk(off(-9, -2, { '-1': [540, 1080], 0: [479, 1020] })), 0, 600));
t('휴식 8:00 통과 · 7:59 위반', k(off(-9, -2, { '-1': [1020, 1200], 0: [240, 480] }), 0) === '' && k(off(-9, -2, { '-1': [1020, 1200], 0: [239, 480] }), 0) === 'rest');
const w = {}; for (let n = -6; n <= 0; n++) w[n] = [540, 1080]; w[-7] = null; w[-8] = null; t('7일 연속 근무의 7일째: 24시간 휴식 없음', k(w, 0) === 'week', f(mk(w), 0, 600)); t('6일째까지는 통과(앞날을 알 때)', k(Object.assign({ '-9': null }, w), -1) === '', f(mk(Object.assign({ '-9': null }, w)), -1, 600));
const w2 = Object.assign({}, w, { '-3': null }); t('가운데 하루 쉬면 통과(39시간)', k(w2, 0) === '');
const w3 = {}; for (let n = -8; n <= 0; n++) w3[n] = [540, 1080]; w3[-4] = [0, 540]; t('휴식이 정확히 24:00이면 통과', k(w3, 0) === '', f(mk(w3), 0, 600)); w3[-3] = [539, 1080]; t('23:59이면 위반', k(w3, 0) === 'week', f(mk(w3), 0, 600));
{ const B = (s, e, b, bq) => ({ s, e, b, q: bq === undefined ? null : bq }), G = o => n => o[n]; const o = {}; for (let n = -9; n < 0; n++) o[n] = null;
  t('휴게 제외: 11시간 체류 · 휴게 1시간은 통과', f(G(Object.assign({}, o, { 0: B(480, 1140, 60, 720) })), 0, 600).length === 0 && f(G(Object.assign({}, o, { 0: B(480, 1140, 60) })), 0, 600).length === 0); t('휴게를 빼고도 10:01이면 초과', f(G(Object.assign({}, o, { 0: B(480, 1141, 60, 720) })), 0, 600).map(x => x[1]).join() === '601');
  const y = Object.assign({}, o, { '-1': B(540 - 1440, 1080 - 1440, 60, 720 - 1440) }); t('전날 09 ~ 18(휴게 1) + 08 ~ 17(휴게 12 ~ 13): 24시간 안 최대 9시간대로 통과', f(G(Object.assign({}, y, { 0: B(480, 1020, 60, 720) })), 0, 600).length === 0);
  const z = Object.assign({}, o, { '-1': B(780 - 1440, 1320 - 1440, 60) }); t('휴게 위치를 모르고 일부만 겹치면 빼지 않음', f(G(Object.assign({}, z, { 0: B(360, 900, 60) })), 0, 600).some(x => x[0] === 'day' && x[1] >= 900), f(G(Object.assign({}, z, { 0: B(360, 900, 60) })), 0, 600)); }
const u = Object.assign({}, w); delete u[-5]; t('미입력한 날이 있으면 7일 휴식은 판단하지 않음', k(u, 0) === ''); t('휴무일은 점검 없음', f(mk({ 0: null }), 0, 600).length === 0); t('한도 8시간으로 강화', k(off(-9, -1, { 0: [480, 1020] }), 0, 480) === 'day');
console.log(`sf_dsp: ${ok} ok / ${bad} FAIL`); process.exit(bad ? 1 : 0);
