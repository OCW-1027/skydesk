/* Liberaura Revenue 입장 화면의 모양 — 입장 코드를 예전 로그인 화면(v0.24)과 같은 화면에서 입력하게 함(사장님 말씀 2027-01-02)
   · 확인하는 일(코드 · 직원 로그인 · 잠금)은 Works의 gate()가 그대로 맡음. 여기서는 gate()가 돌려준 입장 화면의 겉모양만 바꿈
   · gate() 화면의 틀이 바뀌어 자리를 찾지 못하면 원래 화면을 그대로 보냄(막히거나 열리는 일은 없음)
   · 모양은 revenue/src/style.css의 .login 묶음과 같은 값. 그쪽을 바꾸면 여기도 맞출 것   © ac-note.com */
const BG = '/revenue/login_bg.webp';   // 배경 그림만 입장 전에 보냄(자료 · 기능 내용 없음)
const TILE = '<span class="rt"><svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><path fill="#fff" transform="rotate(-45 32 32)" d="M61 32c0 1.9-2.6 3.3-6 3.3H42.6L30.2 55h-5.4l6.1-19.7H18.6l-4.9 6.3H9.4L12.1 32 9.4 22.4h4.3l4.9 6.3h12.3L24.8 9h5.4l12.4 19.7H55c3.4 0 6 1.4 6 3.3z"/></svg></span>';
const T3 = (ko, ja, en) => `<span class="x ko" lang="ko">${ko}</span><span class="x ja" lang="ja">${ja}</span><span class="x en" lang="en">${en}</span>`;
const LEFT = `<div class="rl"><div><b>Liberaura <i>Revenue</i></b><p>${T3('항공사 수입관리 재무 업무 — 판매 대금 수납&nbsp;· 심사&nbsp;· 정산&nbsp;· 월&nbsp;마감', '<u>航空会社の収入管理業務 —</u> <u>販売代金の収納・</u><u>審査・</u><u>精算・</u><u>月次締め</u>', 'Airline revenue accounting — sales receipts, audit, settlement and month-end close')}</p></div></div>`;
const HEAD = `<div class="n">${TILE}<div><b>Liberaura Revenue</b><small>${T3('수입관리 재무 업무 시스템', '収入管理システム', 'Revenue accounting system')}</small></div></div>`;
const CSS = `
.x{display:none}html[lang=ko] .x.ko,html[lang=ja] .x.ja,html[lang=en] .x.en{display:inline}
body{display:grid;grid-template-columns:minmax(0,1fr) 500px;grid-template-rows:1fr auto auto auto 1fr;color:#172436;font-family:"IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans KR","Hiragino Sans","Noto Sans JP",system-ui,sans-serif;font-size:15px}
.rl{grid-column:1;grid-row:1/-1;position:relative;min-width:0;color:#fff;background:#0b2540;background-image:linear-gradient(180deg,rgba(8,20,38,.12) 40%,rgba(8,20,38,.86)),url(${BG});background-size:cover;background-position:center}
.rl>div{position:absolute;left:44px;right:44px;bottom:40px}.rl b{font-size:29px;font-weight:700;line-height:1.3}.rl i{font-style:normal;font-weight:400;color:#e6c986}.rl p{margin:4px 0 0;font-size:14.5px;color:#dce6f2}
main{grid-column:2;grid-row:4;min-width:0;max-width:none;margin:0;padding:0 44px 26px}p{text-wrap-style:pretty}html[lang=ja] p{word-break:normal;word-break:auto-phrase;line-break:strict}.rl u{text-decoration:none;display:inline-block}#v_code:not([hidden])~.r #recb{display:none!important}
nav{grid-column:2;grid-row:3;margin:0 44px;padding:0;gap:6px}nav button{min-height:30px;border:1px solid #c5cfdb;background:#fff;border-radius:99px;padding:3px 14px;font-size:13px;color:#172436}nav button[aria-pressed=true]{background:#0f2e57;border-color:#0f2e57;color:#fff;font-weight:400}
.n{grid-column:2;grid-row:2;display:flex;gap:12px;align-items:center;margin:34px 44px 6px;font-weight:400;letter-spacing:0;color:#172436}.rt{width:40px;height:40px;border-radius:9px;background:#b58a34;display:grid;place-items:center;flex:none}.n b{display:block;font-size:17px;line-height:1.35}.n small{display:block;color:#5f6c80;font-size:13px;line-height:1.5}
h1{font-size:21px;margin:14px 0 2px}p{margin:0 0 16px;color:#465468;font-size:13.5px}
label{font-size:13.5px}input:not([type=checkbox]){height:46px;border-color:#c5cfdb}
.b{min-height:46px;font-size:15px;font-weight:600;border:1px solid #0f2e57;background:#0f2e57}.b:hover{background:#0a2140}.b.s{color:#172436;border-color:#c5cfdb;margin-top:8px}.b.s:hover{background:#f3f6f9}
.l,#mx{font-size:14px;color:#0f2e57;text-decoration:underline;text-underline-offset:3px}#m{font-size:14px;color:#465468}footer{border-color:#d8dfe8;margin-top:18px;padding-top:14px;font-size:13px;color:#5f6c80}footer a{color:#0f2e57}:focus-visible{outline:2px solid #0f2e57}
@media (max-width:1000px){body{grid-template-columns:minmax(0,1fr) 440px}main{padding:0 28px 26px}nav{margin:0 28px}.n{margin:26px 28px 6px}}
@media (max-width:760px){body{display:block}.rl{height:132px}.rl>div{left:18px;right:18px;bottom:14px}.rl b{font-size:21px}.rl p{font-size:12.5px;margin:0}nav{margin:0 16px;padding-top:14px}nav button{min-height:36px}main{padding:0 16px 26px}.n{display:none}h1{font-size:18.5px;margin:10px 0 2px}}
`;
const FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&amp;display=swap">';
/** 입장 화면(401 · 503)의 HTML → 예전 로그인 화면 모양. 자리를 하나라도 찾지 못하면 null */
export function skin(h) {
  const P = [[/<\/style>/, CSS + '</style>' + FONT], [/<body\b[^>]*>/, m => m + LEFT + HEAD], [/<div class="n">[^<]*<\/div>/, ''], [/<\/footer>/, ' · © ac-note.com</footer>']];
  for (const [a] of P) if ((h.match(new RegExp(a.source, 'g')) || []).length !== 1) return null;
  const o = P.reduce((s, [a, b]) => s.replace(a, typeof b === 'function' ? b : () => b), h);
  /* 주소 끝에 #/화면 이 있으면 location.replace가 다시 불러오지 않고 멈춤 → 주소를 맞춘 뒤 새로 고침 */
  return o.replace("location.replace(location.pathname+(q?'?'+q:'')+location.hash);", "history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash);location.reload();");
}
/** functions/_middleware.js에서 gate()를 감쌈 */
export async function revenueGate(ctx, gate) {
  const { request: req } = ctx, path = new URL(req.url).pathname;
  if (path === BG && (req.method === 'GET' || req.method === 'HEAD')) return ctx.next();
  const r = await gate(ctx);
  if (!/^\/revenue(?:\/|$)/i.test(path) || ![401, 503].includes(r.status) || !/text\/html/i.test(r.headers.get('Content-Type') || '') || req.method === 'HEAD') return r;
  const h = await r.text(), s = skin(h), H = new Headers(r.headers), csp = H.get('Content-Security-Policy');
  if (s && csp) H.set('Content-Security-Policy', csp.replace(/style-src ([^;]+)/, 'style-src $1 https://fonts.googleapis.com') + '; font-src https://fonts.gstatic.com');
  return new Response(s || h, { status: r.status, statusText: r.statusText, headers: H });
}
