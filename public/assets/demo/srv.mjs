/* SkyDesk Works 시연용 서버 사본 — 브라우저 안에서만 실행. © 2026 ac-note.com */
// Garrula 서버 — 로그인 · 세션 · 채널 · DM · 글 · 반응 · 업무 카드 · 짧은 주기 동기화 · 조직도 · 결재(3차).  © ac-note.com
// 설계: 인계/Garrula_서버보안_설계서_v1_2026-12-10.md
// 표준 Request/Response와 DB 어댑터(prepare · bind · first · all · run · batch)만 사용 → 사내 서버(Node.js)로 옮길 수 있음.
// SQL은 SQLite · PostgreSQL 공통 문법(예외: audit의 AUTOINCREMENT — PostgreSQL은 SERIAL).
const VER = 35, VER33 = 33, VER34 = 34, PW_ITER = 100000, IDLE = 12 * 3600e3, KEEP = 14 * 864e5, NOKEEP = 24 * 3600e3, TOUCH = 5 * 60e3;
const REACT = ['ok', '👍', '✅', '👀', '🙏', '🎉', '❤️', '😂', '😮', '😢', '🔥', '💯', '👏', '🙇', '🆗', '⏰', '📌', '🚀'], STATUS = ['', 'meet', 'out', 'trip', 'off', 'away', 'focus'], CARDK = ['aog', 'cnl', 'dly', 'ok'];
const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'qwerty123', '11111111', '00000000', 'abcd1234', 'qwertyui', '1q2w3e4r', 'iloveyou'];
const enc = new TextEncoder(), G = { ok: 0 };
const now = () => Date.now();
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const rid = (p, n = 9) => p + hex(rnd(n));
const sha = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
async function pwHash(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter }, k, 256)));
}
function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function tmpPw() { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = rnd(10); return [...a].map(x => c[x % c.length]).join(''); }
const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const N = v => v === undefined ? null : v;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, lid TEXT UNIQUE, nm TEXT NOT NULL, dept TEXT DEFAULT '', ttl TEXT DEFAULT '', stn TEXT DEFAULT '', role TEXT DEFAULT 'E', email TEXT DEFAULT '', tel TEXT DEFAULT '', bot INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, pw_salt TEXT, pw_hash TEXT, pw_iter INTEGER, must_change INTEGER DEFAULT 0, del INTEGER DEFAULT 0, ct INTEGER, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions(th TEXT PRIMARY KEY, uid TEXT, exp INTEGER, abs_exp INTEGER, keep INTEGER, ua TEXT, ip_h TEXT, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS ses_uid ON sessions(uid)`,
  `CREATE TABLE IF NOT EXISTS auth_fail(k TEXT PRIMARY KEY, n INTEGER, until INTEGER, first INTEGER)`,
  `CREATE TABLE IF NOT EXISTS channels(id TEXT PRIMARY KEY, nm TEXT, kind TEXT, ref TEXT, topic TEXT DEFAULT '', by_uid TEXT, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, t INTEGER, u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ch_ref ON channels(ref)`,
  `CREATE TABLE IF NOT EXISTS ch_mem(ch TEXT, uid TEXT, mem INTEGER DEFAULT 0, last_read INTEGER DEFAULT 0, u INTEGER, PRIMARY KEY(ch, uid))`,
  `CREATE INDEX IF NOT EXISTS chm_uid ON ch_mem(uid, mem)`,
  `CREATE TABLE IF NOT EXISTS msgs(id TEXT PRIMARY KEY, ch TEXT, uid TEXT, parent TEXT, body TEXT, card TEXT, ckey TEXT, edited INTEGER DEFAULT 0, del INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, t INTEGER, ev INTEGER)`,
  `CREATE INDEX IF NOT EXISTS msg_ch ON msgs(ch, t)`,
  `CREATE INDEX IF NOT EXISTS msg_ev ON msgs(ev)`,
  `CREATE TABLE IF NOT EXISTS reacts(msg TEXT, uid TEXT, k TEXT, t INTEGER, PRIMARY KEY(msg, uid, k))`,
  `CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, uid TEXT, act TEXT, tgt TEXT, ip_h TEXT, ua TEXT)`,
  `CREATE TABLE IF NOT EXISTS depts(nm TEXT PRIMARY KEY, hq TEXT DEFAULT '', head TEXT DEFAULT '', ord INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS emoji(id TEXT PRIMARY KEY, nm TEXT UNIQUE, img TEXT, by_uid TEXT, t INTEGER, del INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pins(ch TEXT, msg TEXT, by_uid TEXT, t INTEGER, PRIMARY KEY(ch, msg))`,
  `CREATE TABLE IF NOT EXISTS saves(uid TEXT, msg TEXT, t INTEGER, PRIMARY KEY(uid, msg))`,
  /* 3차(VER 6): 결재 */
  `CREATE TABLE IF NOT EXISTS apv_forms(id TEXT PRIMARY KEY, nm TEXT, spec TEXT, ord INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS apv_docs(id TEXT PRIMARY KEY, dno TEXT, form TEXT, fnm TEXT, ttl TEXT, body TEXT, spec TEXT, by_uid TEXT, dept TEXT DEFAULT '', st TEXT, cur INTEGER, prev TEXT DEFAULT '', demo INTEGER DEFAULT 0, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS apvd_by ON apv_docs(by_uid, t)`,
  `CREATE TABLE IF NOT EXISTS apv_steps(doc TEXT, no INTEGER, kind TEXT, rule TEXT, PRIMARY KEY(doc, no))`,
  `CREATE TABLE IF NOT EXISTS apv_acts(doc TEXT, no INTEGER, uid TEXT, st TEXT, act_uid TEXT DEFAULT '', memo TEXT DEFAULT '', t INTEGER DEFAULT 0, PRIMARY KEY(doc, no, uid))`,
  `CREATE INDEX IF NOT EXISTS apva_uid ON apv_acts(uid, st)`,
  `CREATE TABLE IF NOT EXISTS apv_deleg(uid TEXT PRIMARY KEY, to_uid TEXT, from_t INTEGER, until_t INTEGER, ann INTEGER DEFAULT 0, u INTEGER)`,   // ann: 0 = 시작 전(위임받은 사람에게 아직 알리지 않음) · 1 = 알림(요청 카드 보냄) · 2 = 끝남
  `CREATE INDEX IF NOT EXISTS apvg_to ON apv_deleg(to_uid)`,
  `CREATE TABLE IF NOT EXISTS apv_seq(y INTEGER PRIMARY KEY, n INTEGER)`,
  `CREATE INDEX IF NOT EXISTS msg_ckey ON msgs(ckey)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS msg_apv1 ON msgs(ch, ckey) WHERE del=0 AND substr(ckey, 1, 4)='apv:'`   // 3.45.2(S61-03): 결재 카드는 채널 · 키마다 지워지지 않은 것이 하나만 — 동시에 두 번 만들려 해도 한 장
];
const SCHEMA7 = [   // 4차(판 7): 웹 푸시 — 알림 받을 기기 · 사람별 알림 설정
  `CREATE TABLE IF NOT EXISTS push_subs(id TEXT PRIMARY KEY, uid TEXT, ep TEXT, p256dh TEXT, auth TEXT, pk TEXT, sth TEXT, ua TEXT, t INTEGER, last INTEGER, win INTEGER DEFAULT 0, n INTEGER DEFAULT 0, fail INTEGER DEFAULT 0)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS push_ep ON push_subs(ep)`,
  `CREATE INDEX IF NOT EXISTS push_uid ON push_subs(uid)`,
  `CREATE TABLE IF NOT EXISTS push_prefs(uid TEXT PRIMARY KEY, dm INTEGER DEFAULT 1, ment INTEGER DEFAULT 1, apv INTEGER DEFAULT 1, hide INTEGER DEFAULT 0, u INTEGER)`
];
const SCHEMA8 = [   // 판 8: 권한 — 시스템 × 단계 × 범위. 급여(pay) 권한은 요청(acl_req) → 급여 담당 책임자 승인 뒤에 생김
  `CREATE TABLE IF NOT EXISTS acl(id TEXT PRIMARY KEY, sys TEXT, lvl INTEGER, wk TEXT, who TEXT, scope TEXT, depts TEXT DEFAULT '', by_uid TEXT, ok_uid TEXT DEFAULT '', t INTEGER, u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS acl_one ON acl(sys, wk, who)`,
  `CREATE TABLE IF NOT EXISTS acl_req(id TEXT PRIMARY KEY, sys TEXT, lvl INTEGER, wk TEXT, who TEXT, scope TEXT, depts TEXT DEFAULT '', by_uid TEXT, t INTEGER, st TEXT, ok_uid TEXT DEFAULT '', ok_t INTEGER DEFAULT 0, memo TEXT DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS acl_req_st ON acl_req(st, t)`
];
const SCHEMA9 = [
  `CREATE TABLE IF NOT EXISTS hr_emp(uid TEXT PRIMARY KEY, eno TEXT DEFAULT '', join_d TEXT DEFAULT '', leave_d TEXT DEFAULT '', etype TEXT DEFAULT '', job TEXT DEFAULT 'gen', grade TEXT DEFAULT '', base TEXT DEFAULT '', st TEXT DEFAULT 'on', u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS hr_eno ON hr_emp(eno) WHERE eno<>''`,
  `CREATE TABLE IF NOT EXISTS hr_moves(id TEXT PRIMARY KEY, uid TEXT, d TEXT, kind TEXT, chg TEXT, note TEXT DEFAULT '', doc TEXT DEFAULT '', by_uid TEXT, applied INTEGER DEFAULT 0, at INTEGER DEFAULT 0, t INTEGER)`,
  `CREATE INDEX IF NOT EXISTS hr_moves_due ON hr_moves(applied, d)`, `CREATE INDEX IF NOT EXISTS hr_moves_uid ON hr_moves(uid, d)`
];
const SCHEMA10 = [
  `CREATE TABLE IF NOT EXISTS wk_duties(id TEXT PRIMARY KEY, uid TEXT, kind TEXT, s INTEGER, e INTEGER, as_t INTEGER DEFAULT 0, ae_t INTEGER DEFAULT 0, ft INTEGER DEFAULT 0, aft INTEGER DEFAULT 0, ot INTEGER DEFAULT 0, night INTEGER DEFAULT 0, hol INTEGER DEFAULT 0, days REAL DEFAULT 0, legs TEXT DEFAULT '', comp TEXT DEFAULT '', rest_cls INTEGER DEFAULT 0, cc_extra INTEGER DEFAULT 0, ac_type TEXT DEFAULT '', src TEXT, ref TEXT DEFAULT '', st TEXT DEFAULT 'plan', ym TEXT, late INTEGER DEFAULT 0, note TEXT DEFAULT '', by_uid TEXT, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS wk_uid_s ON wk_duties(uid, s)`, `CREATE INDEX IF NOT EXISTS wk_ym ON wk_duties(ym, uid)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wk_ref ON wk_duties(src, ref, uid) WHERE src='apv'`,
  `CREATE TABLE IF NOT EXISTS wk_close(ym TEXT PRIMARY KEY, st TEXT, by_uid TEXT, t INTEGER, n INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS wk_month(uid TEXT, ym TEXT, ft INTEGER DEFAULT 0, duty INTEGER DEFAULT 0, ot INTEGER DEFAULT 0, night INTEGER DEFAULT 0, hol INTEGER DEFAULT 0, lv REAL DEFAULT 0, n INTEGER DEFAULT 0, u INTEGER, PRIMARY KEY(uid, ym))`
];
const SCHEMA11 = [   // 판 11: 승무원 배정 — 근무 묶음 · 승무원 등급/기종 · 교대 요청. cr_guard = 묶음 안의 확인 문장용(값이 들어가는 일은 없음 — 조건이 깨지면 NOT NULL에 걸려 묶음 전체가 취소됨)
  `CREATE TABLE IF NOT EXISTS cr_crew(uid TEXT PRIMARY KEY, rnk TEXT DEFAULT '', types TEXT DEFAULT '', u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cr_pairs(id TEXT PRIMARY KEY, code TEXT, rot TEXT DEFAULT '', kind TEXT, s INTEGER, e INTEGER, ft INTEGER DEFAULT 0, legs TEXT DEFAULT '', comp TEXT DEFAULT '', rest_cls INTEGER DEFAULT 0, cc_extra INTEGER DEFAULT 0, ac_type TEXT DEFAULT '', base TEXT DEFAULT '', need TEXT DEFAULT '{}', st TEXT DEFAULT 'open', ym TEXT, note TEXT DEFAULT '', by_uid TEXT, t INTEGER, u INTEGER, rev INTEGER DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS cr_pairs_s ON cr_pairs(s)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wk_ref_crew ON wk_duties(ref, uid) WHERE src='crew' AND ref<>'' AND st<>'cancel'`,   // 같은 근무 묶음에 같은 사람은 한 줄(취소된 줄 제외)
  `CREATE INDEX IF NOT EXISTS wk_ref_all ON wk_duties(ref) WHERE ref<>''`,
  `CREATE TABLE IF NOT EXISTS cr_swaps(id TEXT PRIMARY KEY, a_uid TEXT, a_duty TEXT, b_uid TEXT, b_duty TEXT DEFAULT '', st TEXT, why TEXT DEFAULT '', t INTEGER, b_t INTEGER DEFAULT 0, ok_uid TEXT DEFAULT '', ok_t INTEGER DEFAULT 0, memo TEXT DEFAULT '')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cr_sw_a ON cr_swaps(a_duty) WHERE st IN ('req','acc')`, `CREATE UNIQUE INDEX IF NOT EXISTS cr_sw_b ON cr_swaps(b_duty) WHERE st IN ('req','acc') AND b_duty<>''`,
  `CREATE INDEX IF NOT EXISTS cr_sw_u ON cr_swaps(a_uid, t)`, `CREATE INDEX IF NOT EXISTS cr_sw_u2 ON cr_swaps(b_uid, t)`,
  `CREATE TABLE IF NOT EXISTS cr_guard(k TEXT NOT NULL)`
];
const SCHEMA12 = [   // 판 12: 그룹웨어 문서 — 임시 저장 · 즐겨찾기 · 나의 결재선 · 수신(접수) · 회람 · 사후 보고(대결) · 의견 · 첨부 · 부서별 문서 번호
  `CREATE TABLE IF NOT EXISTS gw_tmp(id TEXT PRIMARY KEY, uid TEXT, form TEXT, ttl TEXT DEFAULT '', data TEXT DEFAULT '{}', t INTEGER, u INTEGER)`, `CREATE INDEX IF NOT EXISTS gw_tmp_u ON gw_tmp(uid, u)`,
  `CREATE TABLE IF NOT EXISTS gw_favs(uid TEXT, form TEXT, PRIMARY KEY(uid, form))`,
  `CREATE TABLE IF NOT EXISTS gw_lines(id TEXT PRIMARY KEY, uid TEXT, nm TEXT, steps TEXT, u INTEGER)`, `CREATE INDEX IF NOT EXISTS gw_lines_u ON gw_lines(uid)`,
  `CREATE TABLE IF NOT EXISTS gw_recv(id TEXT PRIMARY KEY, doc TEXT, dept TEXT, st TEXT, by_uid TEXT DEFAULT '', owner TEXT DEFAULT '', memo TEXT DEFAULT '', t INTEGER, acc_t INTEGER DEFAULT 0, done_t INTEGER DEFAULT 0)`, `CREATE UNIQUE INDEX IF NOT EXISTS gw_recv_1 ON gw_recv(doc, dept)`, `CREATE INDEX IF NOT EXISTS gw_recv_d ON gw_recv(dept, st)`, `CREATE INDEX IF NOT EXISTS gw_recv_o ON gw_recv(owner, st)`,
  `CREATE TABLE IF NOT EXISTS gw_circ(doc TEXT, uid TEXT, by_uid TEXT, t INTEGER, read_t INTEGER DEFAULT 0, PRIMARY KEY(doc, uid))`, `CREATE INDEX IF NOT EXISTS gw_circ_u ON gw_circ(uid, read_t)`,
  `CREATE TABLE IF NOT EXISTS gw_post(doc TEXT, no INTEGER, uid TEXT, act_uid TEXT, t INTEGER, ok_t INTEGER DEFAULT 0, PRIMARY KEY(doc, no, uid))`, `CREATE INDEX IF NOT EXISTS gw_post_u ON gw_post(uid, ok_t)`,
  `CREATE TABLE IF NOT EXISTS gw_cmts(id TEXT PRIMARY KEY, doc TEXT, uid TEXT, body TEXT, t INTEGER, del INTEGER DEFAULT 0)`, `CREATE INDEX IF NOT EXISTS gw_cmts_d ON gw_cmts(doc, t)`,
  `CREATE TABLE IF NOT EXISTS gw_files(id TEXT PRIMARY KEY, own TEXT, nm TEXT, mime TEXT, size INTEGER, by_uid TEXT, t INTEGER, del INTEGER DEFAULT 0)`, `CREATE INDEX IF NOT EXISTS gw_files_o ON gw_files(own)`,
  `CREATE TABLE IF NOT EXISTS gw_blobs(fid TEXT, no INTEGER, data TEXT, PRIMARY KEY(fid, no))`,
  `CREATE TABLE IF NOT EXISTS gw_seq(k TEXT PRIMARY KEY, n INTEGER)`
];
const SCHEMA13 = [   // 판 13: 급여 — 급여 기준(적용 시작 달별) · 달 급여 작업 · 명세서(굳힌 결과)
  `CREATE TABLE IF NOT EXISTS pay_emp(uid TEXT, ym TEXT, data TEXT, by_uid TEXT, t INTEGER, PRIMARY KEY(uid, ym))`,
  `CREATE TABLE IF NOT EXISTS pay_runs(id TEXT PRIMARY KEY, ym TEXT, kind TEXT, seq INTEGER, st TEXT, cfg TEXT, year INTEGER, made_by TEXT, made_t INTEGER, req_t INTEGER DEFAULT 0, ok_by TEXT DEFAULT '', ok_t INTEGER DEFAULT 0, open_t INTEGER DEFAULT 0, n INTEGER DEFAULT 0, gross INTEGER DEFAULT 0, net INTEGER DEFAULT 0, rev INTEGER DEFAULT 1, note TEXT DEFAULT '', u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pay_run_reg ON pay_runs(ym) WHERE kind='reg' AND st<>'void'`, `CREATE INDEX IF NOT EXISTS pay_run_ym ON pay_runs(ym, seq)`,
  `CREATE TABLE IF NOT EXISTS pay_slips(run TEXT, uid TEXT, data TEXT, gross INTEGER, net INTEGER, note TEXT DEFAULT '', PRIMARY KEY(run, uid))`, `CREATE INDEX IF NOT EXISTS pay_slip_u ON pay_slips(uid)`
];
const SCHEMA14 = [   // 판 14: 문서 공간 — 묶음 · 쪽(작업본 + 공개된 판) · 판 기록 · 조회/확인 기록 · 내려받기 기록 · 「고치는 중」 표시
  `CREATE TABLE IF NOT EXISTS doc_spaces(id TEXT PRIMARY KEY, nm TEXT, kind TEXT, rd TEXT DEFAULT '{}', wr TEXT DEFAULT '{}', ord INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS doc_pages(id TEXT PRIMARY KEY, space TEXT, parent TEXT DEFAULT '', ttl TEXT, body TEXT, st TEXT DEFAULT 'draft', rev INTEGER DEFAULT 1, pub_rev INTEGER DEFAULT 0, pub_ttl TEXT DEFAULT '', pub_t INTEGER DEFAULT 0, ack INTEGER DEFAULT 0, dl INTEGER DEFAULT 1, tags TEXT DEFAULT '', ord INTEGER DEFAULT 0, by_uid TEXT, t INTEGER, u INTEGER, del INTEGER DEFAULT 0)`, `CREATE INDEX IF NOT EXISTS doc_pages_s ON doc_pages(space, del)`,
  `CREATE TABLE IF NOT EXISTS doc_vers(page TEXT, rev INTEGER, ttl TEXT, body TEXT, by_uid TEXT, t INTEGER, pub_t INTEGER DEFAULT 0, note TEXT DEFAULT '', PRIMARY KEY(page, rev))`,
  `CREATE TABLE IF NOT EXISTS doc_reads(page TEXT, uid TEXT, rev INTEGER DEFAULT 0, t INTEGER, ack_rev INTEGER DEFAULT 0, ack_t INTEGER DEFAULT 0, PRIMARY KEY(page, uid))`, `CREATE INDEX IF NOT EXISTS doc_reads_u ON doc_reads(uid)`,
  `CREATE TABLE IF NOT EXISTS doc_dl(page TEXT, fid TEXT, uid TEXT, t INTEGER)`, `CREATE INDEX IF NOT EXISTS doc_dl_p ON doc_dl(page, t)`,
  `CREATE TABLE IF NOT EXISTS doc_locks(page TEXT, uid TEXT, t INTEGER, PRIMARY KEY(page, uid))`
].concat(DOC_SEED_SQL());
function DOC_SEED_SQL() { return [['ds_rule', '사규', 'rule', 0], ['ds_manual', '교범 · 매뉴얼', 'manual', 1], ['ds_team', '부서 문서', 'wiki', 2]].map(([id, nm, kind, ord]) => `INSERT INTO doc_spaces(id, nm, kind, rd, wr, ord, del, u) SELECT '${id}', '${nm}', '${kind}', '{"all":1}', '{"depts":[]}', ${ord}, 0, 0 WHERE NOT EXISTS (SELECT 1 FROM meta WHERE k='doc_seed')`).concat([`INSERT INTO meta(k, v) VALUES('doc_seed', '1') ON CONFLICT(k) DO NOTHING`]); }   // 처음 한 번만: 기본 묶음 3개(모두 읽기 · 고치기는 문서 권한자) — 넣었다는 표시(meta doc_seed)를 남겨, 지운 묶음이 다음 올리기 때 되살아나지 않게
const ALTER = [`ALTER TABLE depts ADD COLUMN area TEXT DEFAULT ''`,
  `ALTER TABLE wk_duties ADD COLUMN pub0 INTEGER DEFAULT 0`, `ALTER TABLE wk_duties ADD COLUMN o_s INTEGER DEFAULT 0`, `ALTER TABLE wk_duties ADD COLUMN o_e INTEGER DEFAULT 0`, `ALTER TABLE wk_duties ADD COLUMN o_uid TEXT DEFAULT ''`, `ALTER TABLE hr_emp ADD COLUMN end_d TEXT DEFAULT ''`,   // 판 30: 계약 만료 예정일(계약직 · 파견 · 인턴)
  `ALTER TABLE wk_duties ADD COLUMN pym TEXT DEFAULT ''`, `CREATE INDEX IF NOT EXISTS wk_pym ON wk_duties(pym)`,   // 판 29(W524-02): 처음 월간 확정한 달 — 근무를 다른 달로 옮겨도 그 달 비교에 남음   // 판 28: 처음 확정된 시각 · 확정 뒤 바뀌기 전 시각 · 사람(처음 확정본과 비교)   // 판 26: 국내(dom) · 해외(ovs) — 비면 소속 공항으로 판단
  `UPDATE users SET dept=CASE WHEN EXISTS (SELECT 1 FROM cr_crew c WHERE c.uid=users.id AND c.types LIKE '%A33%') THEN '운항승무2팀' ELSE '운항승무1팀' END, hq='운항본부', part=CASE WHEN (SELECT rnk FROM cr_crew c WHERE c.uid=users.id)='CAP' THEN '기장파트' ELSE '부기장파트' END WHERE demo=2 AND dept='운항승무팀'`,
  `UPDATE users SET dept='객실승무' || (1 + rowid % 4) || '팀', hq='객실본부', part=(1 + (rowid / 4) % 2) || '파트' WHERE demo=2 AND dept='객실승무팀'`,   // 판 26: 예전에 만든 가상 승무원을 새 팀 · 파트로
  `INSERT INTO depts(nm, hq, head, ord, demo, del, u, area) SELECT column1, column2, '', column3, 1, 0, 0, 'dom' FROM (VALUES ('객실본부', '객실본부', 900), ('운항승무1팀', '운항본부', 901), ('운항승무2팀', '운항본부', 902), ('객실승무1팀', '객실본부', 903), ('객실승무2팀', '객실본부', 904), ('객실승무3팀', '객실본부', 905), ('객실승무4팀', '객실본부', 906)) WHERE EXISTS (SELECT 1 FROM users WHERE demo=2 AND del=0 AND dept IN ('운항승무1팀','운항승무2팀','객실승무1팀','객실승무2팀','객실승무3팀','객실승무4팀')) ON CONFLICT(nm) DO UPDATE SET del=0 WHERE depts.demo=1`,   // W510-03: 옮긴 가상 승무원의 새 팀 · 객실본부가 조직표에 있게(실제 조직이 쓰는 같은 이름은 그대로)
`ALTER TABLE apv_docs ADD COLUMN sec TEXT DEFAULT 'line'`, `ALTER TABLE apv_docs ADD COLUMN keep INTEGER DEFAULT 5`, `ALTER TABLE apv_docs ADD COLUMN jeon INTEGER DEFAULT 0`, `ALTER TABLE apv_docs ADD COLUMN extra TEXT DEFAULT ''`, `ALTER TABLE depts ADD COLUMN code TEXT DEFAULT ''`,   // 판 12: 보안 등급 · 보존 연한 · 전결 여부 · 수신/관련 문서 · 부서 약호
  `ALTER TABLE wk_duties ADD COLUMN pos TEXT DEFAULT ''`, `ALTER TABLE wk_duties ADD COLUMN ack_t INTEGER DEFAULT 0`, `ALTER TABLE wk_duties ADD COLUMN ovr TEXT DEFAULT ''`,   // 판 11: 자리 · 수령 확인 시각 · 규정을 넘긴 사유
  `ALTER TABLE users ADD COLUMN mk INTEGER DEFAULT 0`,   // 판 8: 메이커(제작사 계정)
  `ALTER TABLE apv_forms ADD COLUMN hid INTEGER DEFAULT 0`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cert_no ON cert_reqs(no) WHERE no<>''`,
  /* 판 20(3.47.1): 개인 교육기록 카드 항목 — 장소 · 강사 · 국내/해외 · 초기/보수 · 종료일(여러 날 교육) · 시간 단위(시간/일) */
  `ALTER TABLE trn_recs ADD COLUMN place TEXT DEFAULT ''`, `ALTER TABLE trn_recs ADD COLUMN instr TEXT DEFAULT ''`, `ALTER TABLE trn_recs ADD COLUMN area TEXT DEFAULT ''`, `ALTER TABLE trn_recs ADD COLUMN kind TEXT DEFAULT ''`, `ALTER TABLE trn_recs ADD COLUMN d2 TEXT DEFAULT ''`, `ALTER TABLE trn_recs ADD COLUMN unit TEXT DEFAULT 'h'`, `ALTER TABLE trn_recs ADD COLUMN title TEXT DEFAULT ''`,
  `CREATE TABLE IF NOT EXISTS cert_seq(y TEXT PRIMARY KEY, n INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS audit_act_t ON audit(act, t)`,
  /* 판 23(3.48.0): 바차트 연동 · 자동 편성 — 페어링의 로테이션 정보(노선 키 · 구분 · 만든 곳 · 이동 표시) · 달 확정 상태 · 편성 필요 알림. 가상 승무원 명부는 users.demo = 2(그룹웨어 목록에는 나오지 않음) */
  `ALTER TABLE cr_pairs ADD COLUMN rk TEXT DEFAULT ''`, `ALTER TABLE cr_pairs ADD COLUMN cat TEXT DEFAULT ''`, `ALTER TABLE cr_pairs ADD COLUMN src TEXT DEFAULT ''`, `ALTER TABLE cr_pairs ADD COLUMN posn TEXT DEFAULT ''`,
  `CREATE INDEX IF NOT EXISTS cr_pairs_rot ON cr_pairs(rot) WHERE rot<>''`,
  `CREATE TABLE IF NOT EXISTS cr_month(ym TEXT PRIMARY KEY, st TEXT DEFAULT 'draft', due TEXT DEFAULT '', pub_t INTEGER DEFAULT 0, pub_by TEXT DEFAULT '', info TEXT DEFAULT '', u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cr_alerts(id TEXT PRIMARY KEY, kind TEXT, k TEXT, d INTEGER, info TEXT DEFAULT '', st TEXT DEFAULT 'open', t INTEGER, by_uid TEXT, done_t INTEGER DEFAULT 0, done_by TEXT DEFAULT '', how TEXT DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS cr_alerts_st ON cr_alerts(st, d)`,
  /* 판 24(3.49.0): 보직자 월 편성 한도(시간, 0 = 없음) */
  `ALTER TABLE cr_crew ADD COLUMN cap INTEGER DEFAULT 0`,
  /* 판 25(3.50.0): 로그인 하나로 — 사이트(바차트 · 영업 화면) 권한도 서버 계정에: 매출 보기 · 입력(rev) · 사용 화면 목록(pg, 비면 전체) */
  `ALTER TABLE users ADD COLUMN rev INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN pg TEXT`,   // 판 22: 승무원 스케줄 수정 이력(crew/log)   // 판 21(W463-01): 증명서 연도별 일련번호 — 한 문장으로 올리고 받음(기존 번호가 겹친 DB에서도 새 번호는 안 겹침)   // title: 과정 목록에 없는 교육(개인이 추가 — 카드의 「기타 교육」)   // W461-01: 발급 번호 중복 막기(이미 겹친 번호가 있으면 건너뜀 — 발급 때 다시 계산은 그대로)   // 판 18: 양식 숨김(기안 목록에서 뺌, 진행 중 문서는 그대로)
  `ALTER TABLE users ADD COLUMN hq TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob_open INTEGER DEFAULT 0`,   // 2차
  `ALTER TABLE users ADD COLUMN st TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN st_txt TEXT DEFAULT ''`, `ALTER TABLE ch_mem ADD COLUMN mute INTEGER DEFAULT 0`, `ALTER TABLE msgs ADD COLUMN ment TEXT DEFAULT ''`,   // 3.41: 상태 · 알림 끄기 · 언급
  `ALTER TABLE users ADD COLUMN part TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN seen INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN idle INTEGER DEFAULT 0`,   // 3.42: 파트 · 접속 표시
  `ALTER TABLE msgs ADD COLUMN mord TEXT DEFAULT ''`,
  `ALTER TABLE push_prefs ADD COLUMN inv INTEGER DEFAULT 1`, `ALTER TABLE push_prefs ADD COLUMN chp INTEGER DEFAULT 0`,
  `ALTER TABLE users ADD COLUMN tf_on INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN tf_sec TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN tf_tmp TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN tf_ls INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN tf_rc TEXT DEFAULT ''`];   // 판 32(3.91.0 E8-②): 2단계 인증(인증 앱 TOTP · 복구 코드)   // 판 31(3.86.0): 알림 종류 — 채널 초대(기본 켬) · 채널의 모든 새 글(기본 끔)
const SCHEMA15 = [   // 판 15: 자원 예약 — 자원(회의실 · 차량 · 장비)과 예약. 겹침은 「넣는 한 문장」이 막음(두 사람이 동시에 잡아도 하나만), 담당자 승인 · 반려 · 취소 · 시간 옮기기
  `CREATE TABLE IF NOT EXISTS res_items(id TEXT PRIMARY KEY, kind TEXT, nm TEXT, note TEXT DEFAULT '', appr INTEGER DEFAULT 0, mgr TEXT DEFAULT '[]', maxh INTEGER DEFAULT 0, ord INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS res_books(id TEXT PRIMARY KEY, item TEXT, uid TEXT, s INTEGER, e INTEGER, ttl TEXT, memo TEXT DEFAULT '', st TEXT DEFAULT 'ok', grp TEXT DEFAULT '', by_uid TEXT DEFAULT '', dec_t INTEGER DEFAULT 0, dec_memo TEXT DEFAULT '', t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS res_books_item ON res_books(item, s)`, `CREATE INDEX IF NOT EXISTS res_books_uid ON res_books(uid, s)`
];
/* 판 26: 이미 넣은 기본 양식에 기본 수신 부서 · 본인 전결(관리자가 정한 값이 있으면 그대로) — 올릴 때 한 번 */
function APV26_SQL() { return Object.keys(APV_RECV).map(id => `UPDATE apv_forms SET spec=json_set(json_set(spec, '$.recvDef', json('${JSON.stringify(APV_RECV[id])}')), '$.recv', 1) WHERE id='${id}' AND json_valid(spec) AND json_extract(spec, '$.recvDef') IS NULL`).concat(Object.keys(APV_SELF).map(id => `UPDATE apv_forms SET spec=json_set(spec, '$.self', json('${JSON.stringify(APV_SELF[id])}')) WHERE id='${id}' AND json_valid(spec) AND json_extract(spec, '$.self') IS NULL`)); }
const SCHEMA16 = [   // 판 16: 계약 · 전자서명 — 계약서(본문 · 첨부) → 검토 · 서명 · 열람 순서, 보낼 때 내용 지문(SHA-256)을 굳히고 서명마다 그 지문을 함께 남김, 문서별 기록(지우지 않음)
  `CREATE TABLE IF NOT EXISTS ctr_docs(id TEXT PRIMARY KEY, dno TEXT DEFAULT '', ttl TEXT, kind TEXT DEFAULT '', party TEXT DEFAULT '', amt TEXT DEFAULT '', ccy TEXT DEFAULT 'KRW', s_d TEXT DEFAULT '', e_d TEXT DEFAULT '', auto INTEGER DEFAULT 0, notice INTEGER DEFAULT 0, body TEXT, hash TEXT DEFAULT '', files_h TEXT DEFAULT '[]', st TEXT DEFAULT 'draft', cur INTEGER DEFAULT 0, rev INTEGER DEFAULT 1, by_uid TEXT, dept TEXT DEFAULT '', hq TEXT DEFAULT '', t INTEGER, u INTEGER, sent_t INTEGER DEFAULT 0, done_t INTEGER DEFAULT 0, end_d TEXT DEFAULT '', end_memo TEXT DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS ctr_steps(doc TEXT, no INTEGER, kind TEXT, uid TEXT, st TEXT DEFAULT 'wait', t INTEGER DEFAULT 0, memo TEXT DEFAULT '', hash TEXT DEFAULT '', sig TEXT DEFAULT '', PRIMARY KEY(doc, no))`,
  `CREATE TABLE IF NOT EXISTS ctr_cc(doc TEXT, uid TEXT, PRIMARY KEY(doc, uid))`,
  `CREATE TABLE IF NOT EXISTS ctr_log(id INTEGER PRIMARY KEY AUTOINCREMENT, doc TEXT, uid TEXT, act TEXT, t INTEGER, note TEXT DEFAULT '', hash TEXT DEFAULT '', ip_h TEXT DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS ctr_steps_u ON ctr_steps(uid, st)`, `CREATE INDEX IF NOT EXISTS ctr_docs_by ON ctr_docs(by_uid, u)`, `CREATE INDEX IF NOT EXISTS ctr_log_d ON ctr_log(doc, id)`
];   // 3.42.3: 언급 자리별 대상(글을 고칠 때 어느 @가 누구였는지)   // 3.42: 파트 · 접속 표시   // 3.41: 상태 · 알림 끄기 · 언급   // 2차(VER 2): 본부 · 개인 휴대폰
const SCHEMA17 = [   // 판 18: 게시판 — 전사 공지 · 안전 보안 · 부서(글마다 작성자 부서 안에서만) · 자유, 필독(기한) · 중요, 열람 기록, 댓글, 첨부(gw_files own='brd:<글>')
  `CREATE TABLE IF NOT EXISTS brd_boards(id TEXT PRIMARY KEY, nm TEXT, kind TEXT DEFAULT 'free', wr TEXT DEFAULT 'all', mgr TEXT DEFAULT '[]', cmt INTEGER DEFAULT 1, ord INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS brd_posts(id TEXT PRIMARY KEY, board TEXT, dept TEXT DEFAULT '', ttl TEXT, body TEXT, by_uid TEXT, pin INTEGER DEFAULT 0, pin_until TEXT DEFAULT '', imp INTEGER DEFAULT 0, cmts INTEGER DEFAULT 0, views INTEGER DEFAULT 0, nf INTEGER DEFAULT 0, likes INTEGER DEFAULT 0, pub INTEGER DEFAULT 0, end_d TEXT DEFAULT '', pop INTEGER DEFAULT 0, del INTEGER DEFAULT 0, t INTEGER, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS brd_likes(post TEXT, uid TEXT, t INTEGER, PRIMARY KEY(post, uid))`,
  `CREATE TABLE IF NOT EXISTS brd_reads(post TEXT, uid TEXT, t INTEGER, PRIMARY KEY(post, uid))`,
  `CREATE TABLE IF NOT EXISTS brd_cmts(id TEXT PRIMARY KEY, post TEXT, uid TEXT, body TEXT, t INTEGER, del INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS brd_posts_b ON brd_posts(board, del, t)`, `CREATE INDEX IF NOT EXISTS brd_cmts_p ON brd_cmts(post, t)`
];
const SCHEMA17B = [   // (3.61.0) 입사 · 퇴직 체크리스트 — 사람 · 구분 · 항목마다 완료 시각 · 처리자
  `CREATE TABLE IF NOT EXISTS hr_chk(uid TEXT, kind TEXT, item TEXT, done_t INTEGER DEFAULT 0, by_uid TEXT DEFAULT '', PRIMARY KEY(uid, kind, item))`,
  `CREATE TABLE IF NOT EXISTS cr_chg(wid TEXT PRIMARY KEY, o_ac TEXT DEFAULT '', o_legs TEXT DEFAULT '', t INTEGER)`,   // (W526-07) 확정 뒤 기종 · 구간 변경의 원래 값
  `CREATE TABLE IF NOT EXISTS wk_dchk(ym TEXT, dept TEXT, by_uid TEXT, t INTEGER, PRIMARY KEY(ym, dept))`,   // (3.64.0) 부서 근태 확인 — 달 · 부서마다 확인한 사람 · 시각
  `CREATE TABLE IF NOT EXISTS hr_prof(uid TEXT, sec TEXT, data TEXT DEFAULT '[]', t INTEGER DEFAULT 0, by_uid TEXT DEFAULT '', PRIMARY KEY(uid, sec))`,   // (3.63.0) 인사 기록 — 사람 · 구분(가족 · 학력 · 경력 · 자격 · 어학 · 병역 · 포상 · 주소)마다 한 줄   // 판 18: 설문 — 대상(전 직원 · 부서 · 개인) · 질문(하나 고르기 · 여러 개 · 글 · 점수) · 마감 · 익명(응답에 사람을 남기지 않음) · 결과 공개 범위
  `CREATE TABLE IF NOT EXISTS sv_surveys(id TEXT PRIMARY KEY, ttl TEXT, intro TEXT DEFAULT '', by_uid TEXT, aud TEXT DEFAULT '{"all":1}', anon INTEGER DEFAULT 0, res TEXT DEFAULT 'owner', due TEXT DEFAULT '', qs TEXT, st TEXT DEFAULT 'draft', n INTEGER DEFAULT 0, del INTEGER DEFAULT 0, t INTEGER, u INTEGER, open_t INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sv_done(sv TEXT, uid TEXT, t INTEGER, PRIMARY KEY(sv, uid))`,
  `CREATE TABLE IF NOT EXISTS sv_ans(id TEXT PRIMARY KEY, sv TEXT, uid TEXT DEFAULT '', ans TEXT, t INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sv_ans_s ON sv_ans(sv)`,
  /* 판 18: 제증명 — 신청 → 인사 담당(hr 3) 확인 → 발급(발급 번호 · 내용 지문). 발급 때의 인사 정보를 그대로 남김(나중에 발령이 바뀌어도 증명서는 그대로) */
  `CREATE TABLE IF NOT EXISTS cert_reqs(id TEXT PRIMARY KEY, uid TEXT, kind TEXT, purpose TEXT DEFAULT '', sub TEXT DEFAULT '', st TEXT DEFAULT 'req', no TEXT DEFAULT '', hash TEXT DEFAULT '', data TEXT DEFAULT '{}', by_uid TEXT DEFAULT '', memo TEXT DEFAULT '', prints INTEGER DEFAULT 0, t INTEGER, dec_t INTEGER DEFAULT 0, demo INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS cert_u ON cert_reqs(uid, t)`,
  /* 판 18: 교육 관리대장 — 과정(유효 개월 · 대상 직군 · 부서) · 이수 기록(이수일 → 만료일). 본인 신고(외부 교육)는 확인 대기 → 교육 담당(trn 3)이 확인 */
  `CREATE TABLE IF NOT EXISTS trn_courses(id TEXT PRIMARY KEY, nm TEXT, cat TEXT DEFAULT 'job', valid_m INTEGER DEFAULT 0, tgt TEXT DEFAULT '{"all":1}', hours REAL DEFAULT 0, prov TEXT DEFAULT '', law TEXT DEFAULT '', ord INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER, demo INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS trn_recs(id TEXT PRIMARY KEY, uid TEXT, course TEXT, d TEXT, exp TEXT DEFAULT '', hours REAL DEFAULT 0, res TEXT DEFAULT 'pass', note TEXT DEFAULT '', st TEXT DEFAULT 'ok', by_uid TEXT DEFAULT '', t INTEGER, del INTEGER DEFAULT 0, demo INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS trn_recs_u ON trn_recs(uid, course, d)`,
  /* 판 27(3.53.0): 편별 추가 탑승자(옵저버 · OJT · 데드헤드 · 탑승정비 · 점검관 등) — 바차트 편(k) 기준, GD에 함께 나옴 */
  `CREATE TABLE IF NOT EXISTS cr_extra(id TEXT PRIMARY KEY, k TEXT, fn TEXT DEFAULT '', dep INTEGER DEFAULT 0, kind TEXT, uid TEXT DEFAULT '', nm TEXT, note TEXT DEFAULT '', by_uid TEXT, t INTEGER, del INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS cr_extra_k ON cr_extra(k, del)`
];
const BRD_DEF = [['b_notice', '전사 공지', 'notice', 'adm'], ['b_safety', '안전 · 보안 공지', 'notice', 'adm'], ['b_dept', '부서 게시판', 'dept', 'all'], ['b_event', '경조사', 'free', 'all'], ['b_free', '자유 게시판', 'free', 'all']];
// 판 번호가 없는 DB만. 원본 CREATE와 같은 순서로 열을 더하고 표 제약은 맨 뒤에 둔다.
async function freshSchema(db, base) {
  const names = new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r => r.name.toLowerCase()));
  const add = new Map(), rest = [], repair = [];
  for (const sql of ALTER) {
    const m = /^ALTER TABLE (\w+) ADD COLUMN ((\w+) .+)$/i.exec(sql);
    if (!m) { rest.push(sql); continue; }
    if (!add.has(m[1])) add.set(m[1], []);
    add.get(m[1]).push({ sql, def: m[2], col: m[3] });
  }
  // 옛 초기화가 중간에 끊겨 이미 있는 표에만 누락 열을 보충한다.
  for (const [tb, cols] of add) if (names.has(tb)) {
    const info = await db.prepare('PRAGMA table_info(' + tb + ')').all();
    const have = new Set(info.results.map(r => r.name.toLowerCase()));
    for (const c of cols) if (!have.has(c.col)) repair.push(c.sql);
  }
  const ddl = base.map(sql => {
    const m = /^CREATE TABLE IF NOT EXISTS (\w+)\(/i.exec(sql);
    if (!m || !add.has(m[1])) return sql;
    const cols = add.get(m[1]); add.delete(m[1]);
    const k = sql.search(/,\s*(?:PRIMARY KEY|UNIQUE|CHECK|FOREIGN KEY)\s*\(|\)$/i);
    if (k < 0) throw Error('CREATE form');
    return sql.slice(0, k) + ', ' + cols.map(c => c.def).join(', ') + sql.slice(k);
  });
  if (add.size) throw Error('missing CREATE');
  await db.batch(ddl.concat(repair, rest, names.has('apv_forms') ? APV26_SQL() : []).map(s => db.prepare(s)));
}
async function repair33(db) {
  const have = new Map(), cols = [], jobs = [];
  for (const sql of ALTER) {
    if (/^CREATE UNIQUE INDEX IF NOT EXISTS cert_no /.test(sql)) continue;
    const a = /^ALTER TABLE (\w+) ADD COLUMN (\w+)/i.exec(sql);
    if (a) {
      const tb = a[1];
      if (!have.has(tb)) have.set(tb, new Set((await db.prepare('PRAGMA table_info('+tb+')').all()).results.map(r => r.name.toLowerCase())));
      if (have.get(tb).has(a[2].toLowerCase())) continue;
    }
    (a ? cols : jobs).push(sql);
  }
  await db.batch(cols.concat(jobs, APV26_SQL()).map(q => db.prepare(q)));
  const ix = ALTER.find(q => q.startsWith('CREATE UNIQUE INDEX IF NOT EXISTS cert_no '));
  if (ix) try { await db.prepare(ix).run(); } catch (e) { if (!/UNIQUE constraint failed/i.test(String(e))) throw e; }
}
async function schema(db) {
  if (G.ok) return; if (G.wait && Date.now() < G.wait) return;   // W510-04: 필수 이전이 실패하면 1분 뒤 다시(요청마다 되풀이하지 않음)
  let v = null;
  try { v = await db.prepare("SELECT v FROM meta WHERE k='ver'").first(); }
  catch (e) {
    if (await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND lower(name)='meta'").first())
      v = await db.prepare("SELECT v FROM meta WHERE k='ver'").first();
  }
  if (!v || +v.v < VER33) {   /* 판 34(3.127.0): 옛 이전은 판 33까지만 — 판 33 → 34는 아래 bc34 전용 경로(W560-02) */
    const base = SCHEMA.concat(SCHEMA7, SCHEMA8, SCHEMA9, SCHEMA10, SCHEMA11, SCHEMA12, SCHEMA13, SCHEMA14, SCHEMA15, SCHEMA16, SCHEMA17, SCHEMA17B);
    try {
      if (!v) await freshSchema(db, base);
      else await db.batch(base.map(s => db.prepare(s)));
      // 초기 판 6의 위임 표에는 ann이 없다. 판 33까지의 이전에서만 보충한다.
      if (!v || +v.v <= 32) {
        const a = await db.prepare('PRAGMA table_info(apv_deleg)').all();
        if (!a.results.some(r => r.name.toLowerCase() === 'ann'))
          await db.prepare('ALTER TABLE apv_deleg ADD COLUMN ann INTEGER DEFAULT 0').run();
      }
    } catch (e) { G.wait = Date.now() + 60e3; return; }
    if (v) try { await repair33(db); } catch { G.wait = Date.now() + 60000; return; }
    /* W510-04: 판 26 필수 항목이 실제로 들어갔는지 확인한 뒤에만 판 번호를 기록(실패하면 다음 요청에서 다시) */
    let ok26 = true; try { await db.prepare(`SELECT area FROM depts LIMIT 1`).all(); await db.prepare(`SELECT pub0, o_s, o_e, o_uid, pym FROM wk_duties LIMIT 1`).all(); await db.prepare(`SELECT id, k, kind FROM cr_extra LIMIT 1`).all(); await db.prepare(`SELECT end_d FROM hr_emp LIMIT 1`).all(); } catch (e) { ok26 = false; }   // W524-07: 필수 표도 확인   // 판 28 칸도 확인
    if (ok26 && (!v || +v.v < 26)) { try { const fl = await db.prepare(`SELECT json_extract(spec, '$.self') AS sf, json_extract(spec, '$.recvDef') AS rd FROM apv_forms WHERE id='f_leave' AND json_valid(spec)`).first(); if (fl && (fl.sf == null || fl.rd == null)) ok26 = false;
      const orphan = await db.prepare(`SELECT COUNT(*) AS n FROM users u WHERE u.demo=2 AND u.del=0 AND u.dept<>'' AND NOT EXISTS (SELECT 1 FROM depts d WHERE d.nm=u.dept AND d.del=0) AND EXISTS (SELECT 1 FROM depts WHERE demo=1 AND del=0)`).first(); if (orphan && orphan.n) ok26 = false; } catch (e) { ok26 = false; } }
    if (ok26 && !(await idxOk(db))) ok26 = false;   // W526-04: 필수 색인도 확인한 뒤에만 판 기록
    if (!ok26) { G.wait = Date.now() + 60e3; return; }   // W510-04: 필수 항목이 확인될 때만 판 기록 — 실패 횟수와 관계없이(1분 뒤 다시)
    await db.batch([
      db.prepare(`INSERT INTO meta(k, v) VALUES('ipsalt', ?) ON CONFLICT(k) DO NOTHING`).bind(hex(rnd(16))),
      db.prepare(`INSERT INTO meta(k, v) VALUES('cv', ?) ON CONFLICT(k) DO NOTHING`).bind(String(now())),
      db.prepare(`UPDATE users SET mk=1 WHERE id=(SELECT id FROM users WHERE role='A' AND bot=0 AND del=0 ORDER BY ct, id LIMIT 1) AND NOT EXISTS (SELECT 1 FROM users WHERE mk=1 AND del=0)`),   // 판 8: 메이커가 없으면 가장 먼저 만든 관리자
      db.prepare(`INSERT INTO meta(k, v) VALUES('ver', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(String(VER33))
    ].concat(APV_FORMS.map(([id, nm, spec], i) => db.prepare(`INSERT INTO apv_forms(id, nm, spec, ord, u) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(id, nm, JSON.stringify(spec), i, now())),
      BRD_DEF.map(([id, nm, kind, wr], i) => db.prepare(`INSERT INTO brd_boards(id, nm, kind, wr, ord, u) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(id, nm, kind, wr, i, now()))));   // 판 18: 기본 게시판 4개(관리자가 고친 것은 덮지 않음)   // 3차: 기본 양식 4종(이미 있으면 그대로 — 관리자가 고친 것을 덮지 않음)
    try { await db.prepare(`UPDATE apv_forms SET spec=json_set(spec, '$.cat', CASE id WHEN 'f_exp' THEN '지출' WHEN 'f_grp' THEN '영업' ELSE '근태' END) WHERE id IN ('f_leave','f_exp','f_shift','f_grp') AND json_valid(spec) AND json_extract(spec, '$.cat') IS NULL`).run(); } catch (e) { }   // 판 12: 예전에 넣은 기본 양식 4종에 분류(실패해도 올리기는 끝난 것으로)
    v = { v: String(VER33) };
  } else {   /* W510-04 · W513-01: 예전 판이 이전 실패를 완료로 기록한 DB 보완 — area 칸이 없거나 지난 보완이 덜 끝났으면(meta fix26) 이전 문장을 다시, 휴가 양식 기본값까지 확인된 뒤에만 끝냄 */
    let okA = true; try { await db.prepare(`SELECT area FROM depts LIMIT 1`).all(); await db.prepare(`SELECT pub0, pym FROM wk_duties LIMIT 1`).all(); await db.prepare(`SELECT end_d FROM hr_emp LIMIT 1`).all(); } catch (e) { okA = false; }
    if (okA && !(await idxOk(db))) { G.wait = Date.now() + 60e3; return; }   // W526-04: 판은 올라갔는데 색인만 빠진 경우 — 다시 만들고, 안 되면 1분 뒤
    let fx = null; if (okA) try { fx = await db.prepare(`SELECT v FROM meta WHERE k='fix26'`).first(); } catch (e) { }
    let okF = true; if (okA && !(fx && fx.v === '1')) try { const fl = await db.prepare(`SELECT json_extract(spec, '$.self') AS sf, json_extract(spec, '$.recvDef') AS rd FROM apv_forms WHERE id='f_leave' AND json_valid(spec)`).first(); if (fl && (fl.sf == null || fl.rd == null)) okF = false; } catch (e) { }   /* W513-01: 부서 칸은 있고 휴가 양식 기본값만 빠진 판 26도 보완 */
    if (!okA || !okF || (fx && fx.v === '1')) {
      try { await db.prepare(`INSERT INTO meta(k, v) VALUES('fix26', '1') ON CONFLICT(k) DO UPDATE SET v='1'`).run(); } catch (e) { }
      try { await repair33(db); } catch { G.wait = Date.now() + 60000; return; }
      let ok = true; try { await db.prepare(`SELECT area FROM depts LIMIT 1`).all(); await db.prepare(`SELECT pub0, pym FROM wk_duties LIMIT 1`).all(); await db.prepare(`SELECT end_d FROM hr_emp LIMIT 1`).all(); const fl = await db.prepare(`SELECT json_extract(spec, '$.self') AS sf, json_extract(spec, '$.recvDef') AS rd FROM apv_forms WHERE id='f_leave' AND json_valid(spec)`).first(); if (fl && (fl.sf == null || fl.rd == null)) ok = false; } catch (e) { ok = false; }
      if (!ok) { G.wait = Date.now() + 60e3; return; }
      try { await db.prepare(`DELETE FROM meta WHERE k='fix26'`).run(); } catch (e) { } }
  }
  let cv = +v.v;
  if (cv === VER33) { if (!(await bc34(db))) { G.wait = Date.now() + 60e3; return; } cv = VER34; }   // 판 34: bc_* 표 · 색인을 만들고 구조를 확인한 뒤에만 판 기록
  if (cv === VER34) { if (!(await hr35(db))) { G.wait = Date.now() + 60e3; return; } cv = VER; }   // 판 35(3.131.0): 목표(OKR) · 1:1 면담 표
  G.ok = 1;
}
/* 판 34(3.127.0) — 바차트 · 영업 자료 서버 저장(A6) 표. 설계서 v0.6 4-2절. 1단계는 표만 만들고 기능은 꺼짐(bc_meta 'on' 없음 → /api/g/bc 404).
   전용 경로: 생성 batch 1회 + 구조 확인 조회 1회 (+ 어긋난 색인 다시 만들기) + 판 기록 1회 — 빈 DB · 판 33 · 중단 재시작 모두 요청당 D1 50회 이내 */
const BC_SQL = [
  `CREATE TABLE IF NOT EXISTS bc_meta(k TEXT PRIMARY KEY NOT NULL CHECK(k<>''), v TEXT NOT NULL, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS bc_pub(id TEXT PRIMARY KEY NOT NULL CHECK(id<>''), prev_v INTEGER NOT NULL, v INTEGER UNIQUE, n INTEGER NOT NULL CHECK(n>0), bytes INTEGER NOT NULL, hash TEXT NOT NULL, by_uid TEXT NOT NULL, t INTEGER NOT NULL, exp INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1)), src_masterV INTEGER NOT NULL DEFAULT 0, src_masterBy TEXT NOT NULL DEFAULT '', CHECK((done=0 AND v IS NULL) OR (done=1 AND v IS NOT NULL)))`,
  `CREATE TABLE IF NOT EXISTS bc_base(pub TEXT NOT NULL, i INTEGER NOT NULL CHECK(i>=0), sz INTEGER NOT NULL CHECK(sz>0 AND sz<=45000), hash TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(pub, i))`,
  `CREATE TABLE IF NOT EXISTS bc_inst(fid TEXT PRIMARY KEY NOT NULL CHECK(fid<>''), rv INTEGER NOT NULL, d0 TEXT NOT NULL DEFAULT '', d1 TEXT NOT NULL DEFAULT '', stn0 TEXT NOT NULL DEFAULT '', stn TEXT NOT NULL DEFAULT '', t0 TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, srv_t INTEGER NOT NULL, seq INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS bc_inst_d ON bc_inst(d1, stn)`,
  `CREATE INDEX IF NOT EXISTS bc_inst_d0 ON bc_inst(d0, stn0)`,
  `CREATE TABLE IF NOT EXISTS bc_block(id TEXT PRIMARY KEY NOT NULL CHECK(id<>''), rv INTEGER NOT NULL, kind TEXT NOT NULL, tail TEXT NOT NULL, s INTEGER NOT NULL, e INTEGER NOT NULL, body TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, srv_t INTEGER NOT NULL, seq INTEGER NOT NULL, CHECK(s<e))`,
  `CREATE INDEX IF NOT EXISTS bc_block_ts ON bc_block(tail, s)`,
  `CREATE TABLE IF NOT EXISTS bc_rec(kind TEXT NOT NULL CHECK(kind<>''), k TEXT NOT NULL CHECK(k<>''), sk TEXT NOT NULL DEFAULT '', rv INTEGER NOT NULL, ym TEXT NOT NULL DEFAULT '', scope TEXT NOT NULL CHECK(scope<>''), body TEXT NOT NULL, amt TEXT NOT NULL DEFAULT '', amt_v INTEGER NOT NULL DEFAULT 0, key_v INTEGER NOT NULL DEFAULT 0, edit_id TEXT NOT NULL DEFAULT '', del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), by_uid TEXT NOT NULL, orig_by TEXT NOT NULL DEFAULT '', srv_t INTEGER NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(kind, k, sk))`,
  `CREATE INDEX IF NOT EXISTS bc_rec_ym ON bc_rec(kind, ym)`,
  `CREATE TABLE IF NOT EXISTS bc_fid(base_v INTEGER NOT NULL, old TEXT NOT NULL CHECK(old<>''), fid TEXT, v_from INTEGER NOT NULL, v_to INTEGER, st TEXT NOT NULL DEFAULT 'ok' CHECK(st IN ('ok','cand','reuse')), CHECK(st='cand' OR fid IS NOT NULL), PRIMARY KEY(base_v, old))`,
  `CREATE INDEX IF NOT EXISTS bc_fid_r ON bc_fid(fid)`,
  `CREATE TABLE IF NOT EXISTS bc_log(gen INTEGER NOT NULL, seq INTEGER NOT NULL, ord INTEGER NOT NULL, tb TEXT NOT NULL, k TEXT NOT NULL, rv INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)), body TEXT NOT NULL, scope TEXT NOT NULL, scope0 TEXT NOT NULL DEFAULT '', PRIMARY KEY(gen, seq, ord))`,
  `CREATE TABLE IF NOT EXISTS bc_req(gen INTEGER NOT NULL, uid TEXT NOT NULL, rid TEXT NOT NULL CHECK(rid<>''), h TEXT NOT NULL, seq INTEGER, res TEXT NOT NULL, exp INTEGER NOT NULL, PRIMARY KEY(gen, uid, rid))`,
  `CREATE INDEX IF NOT EXISTS bc_req_exp ON bc_req(exp)`,
  `CREATE TABLE IF NOT EXISTS bc_cmp(id TEXT PRIMARY KEY NOT NULL CHECK(id<>''), ym TEXT NOT NULL, stn TEXT NOT NULL, need TEXT NOT NULL, need_h TEXT NOT NULL, applied_h TEXT NOT NULL DEFAULT '', calc_v TEXT NOT NULL DEFAULT '', res_h TEXT NOT NULL DEFAULT '', al_v INTEGER NOT NULL DEFAULT 0, lease_gen INTEGER NOT NULL DEFAULT 0, lease_uid TEXT NOT NULL DEFAULT '', lease_tab TEXT NOT NULL DEFAULT '', lease_exp INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'wait' CHECK(st IN ('wait','lease','done','hold')), retry_t INTEGER NOT NULL DEFAULT 0, done_t INTEGER NOT NULL DEFAULT 0, UNIQUE(ym, stn))`,
  `CREATE INDEX IF NOT EXISTS bc_cmp_st ON bc_cmp(st, lease_exp)`,
  `CREATE INDEX IF NOT EXISTS bc_cmp_rt ON bc_cmp(st, retry_t)`,
  `CREATE TABLE IF NOT EXISTS bc_cmp_done(gen INTEGER NOT NULL, id TEXT NOT NULL, need_h TEXT NOT NULL, calc_v TEXT NOT NULL, res_h TEXT NOT NULL, lease_gen INTEGER NOT NULL, by_uid TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(gen, id, need_h, calc_v))`,
  `CREATE TABLE IF NOT EXISTS bc_snap(id TEXT PRIMARY KEY NOT NULL CHECK(id<>''), gen INTEGER NOT NULL, base_v INTEGER NOT NULL, fmt INTEGER NOT NULL, last_seq INTEGER NOT NULL, last_ord INTEGER NOT NULL, loc TEXT NOT NULL, parts TEXT NOT NULL, bytes INTEGER NOT NULL, hash TEXT NOT NULL, n INTEGER NOT NULL, key_v INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 0 CHECK(ok IN (0,1)), t INTEGER NOT NULL)`
];
/* 정의 비교: 주석 · IF NOT EXISTS · 따옴표 · 공백을 지우고 소문자로(sqlite_master.sql은 쓴 그대로 남음) */
const bcNorm = q => (String(q || '').match(/'(?:''|[^'])*'|\/\*[\s\S]*?\*\/|--[^\n]*|\bif\s+not\s+exists\b|\w+|[^\s"`\[\]]/gi) || [])
  .filter(t => !/^(\/\*|--|if\s)/i.test(t)).map(t => t.startsWith("'") ? t : t.toLowerCase()).join(' ');
const BC_DEF = BC_SQL.map(q => { const m = /^CREATE (TABLE|INDEX) IF NOT EXISTS (\w+)(?: ON (\w+))?/.exec(q); return { type: m[1].toLowerCase(), name: m[2], tbl: m[3] || m[2], sql: q, n: bcNorm(q) }; });
async function bcCheck(db) { const rows = (await db.prepare(`SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('table','index') AND (name GLOB 'bc_*' OR lower(name) GLOB 'bc_*' OR lower(tbl_name) GLOB 'bc_*')`).all()).results || [], by = new Map(rows.map(r => [String(r.name).toLowerCase(), r]));
  const bad = []; for (const d of BC_DEF) { const r = by.get(d.name); if (!r || r.type !== d.type || String(r.tbl_name).toLowerCase() !== d.tbl || bcNorm(r.sql) !== d.n) bad.push(d); } return bad; }
async function bc34(db) {
  try { await db.batch(BC_SQL.map(q => db.prepare(q))); } catch (e) { return false; }
  let bad; try { bad = await bcCheck(db); } catch (e) { return false; }
  if (bad.some(d => d.type === 'table')) return false;   // 표 정의가 다르면 지우지 않고 멈춤(자료 보호) — 1분 뒤 다시
  if (bad.length) { try { await db.batch(bad.flatMap(d => [db.prepare(`DROP INDEX IF EXISTS ${d.name}`), db.prepare(d.sql)])); if ((await bcCheck(db)).length) return false; } catch (e) { return false; } }   // 같은 이름 다른 색인(부분 색인 · 열 순서)은 다시 만듦
  try { await db.prepare(`INSERT INTO meta(k, v) VALUES('ver', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(meta.v AS INTEGER) < ?`).bind(String(VER34), VER34).run(); } catch (e) { return false; }
  return true;
}
/* 판 35(3.131.0) — G2 목표(OKR) · 1:1 면담. 판 34와 같은 방식: 생성 batch 1회 + 구조 확인 1회(+ 어긋난 색인 다시) + 판 기록 1회. 표 정의가 다르면 지우지 않고 판 34에 머묾 */
const HR35_SQL = [
  `CREATE TABLE IF NOT EXISTS hr_okr(id TEXT PRIMARY KEY, uid TEXT NOT NULL, per TEXT NOT NULL, obj TEXT NOT NULL, krs TEXT NOT NULL DEFAULT '[]', prog INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'on' CHECK(st IN ('on','done','drop')), ord INTEGER NOT NULL DEFAULT 0, by_uid TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL, u INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)))`,
  `CREATE TABLE IF NOT EXISTS hr_one(id TEXT PRIMARY KEY, mgr TEXT NOT NULL, emp TEXT NOT NULL, d TEXT NOT NULL, agenda TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', pnote TEXT NOT NULL DEFAULT '', acts TEXT NOT NULL DEFAULT '[]', st TEXT NOT NULL DEFAULT 'plan' CHECK(st IN ('plan','done','cancel')), by_uid TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL, u INTEGER NOT NULL, del INTEGER NOT NULL DEFAULT 0 CHECK(del IN (0,1)))`,
  `CREATE INDEX IF NOT EXISTS hr_okr_u ON hr_okr(uid, per)`,
  `CREATE INDEX IF NOT EXISTS hr_one_m ON hr_one(mgr, d)`,
  `CREATE INDEX IF NOT EXISTS hr_one_e ON hr_one(emp, d)`];
const HR35_DEF = HR35_SQL.map(q => { const m = /^CREATE (TABLE|INDEX) IF NOT EXISTS (\w+)(?: ON (\w+))?/.exec(q); return { type: m[1].toLowerCase(), name: m[2], tbl: m[3] || m[2], sql: q, n: bcNorm(q) }; });
async function hr35Check(db) { const rows = (await db.prepare(`SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('table','index') AND lower(name) IN (${HR35_DEF.map(() => '?').join(',')})`).bind(...HR35_DEF.map(d => d.name)).all()).results || [], by = new Map(rows.map(r => [String(r.name).toLowerCase(), r]));
  return HR35_DEF.filter(d => { const r = by.get(d.name); return !r || r.type !== d.type || String(r.tbl_name).toLowerCase() !== d.tbl || bcNorm(r.sql) !== d.n; }); }
async function hr35(db) {
  try { await db.batch(HR35_SQL.map(q => db.prepare(q))); } catch (e) { return false; }
  let bad; try { bad = await hr35Check(db); } catch (e) { return false; }
  if (bad.some(d => d.type === 'table')) return false;
  if (bad.length) { try { await db.batch(bad.flatMap(d => [db.prepare(`DROP INDEX IF EXISTS ${d.name}`), db.prepare(d.sql)])); if ((await hr35Check(db)).length) return false; } catch (e) { return false; } }
  try { await db.prepare(`INSERT INTO meta(k, v) VALUES('ver', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(meta.v AS INTEGER) < ?`).bind(String(VER), VER).run(); } catch (e) { return false; }
  return true;
}
/* ── /api/g/bc — 바차트 서버 저장(판 34, 설계서 v0.6 4 ~ 5절). 기능 꺼짐(bc_meta 'on' 없음)이면 404, 회사 ID(env.SD_COMPANY · bc_meta company_id)가 없거나 다르면 503(쓰기 0).
   권한: 편별 변경 · 블록 = 운항(ops), 영업 기록 = 범위(scope)마다 ops · com(영업) · rev(매출). 읽기 2단계 · 쓰기 3단계, 모두 전사(all) 범위. 금액(amt)을 쓰려면 rev 3, 읽으려면 rev 2(아니면 금액 칸을 빼고 줌).
   저장(POST bc/save): 요청 ID(rid) 영수증 · 행마다 마지막으로 본 판(rv, 새 행은 0) · 한 요청 10행 · 본문 60,000바이트 · 변경 기록 한 행 64,000바이트. 조건이 하나라도 틀리면 cr_guard로 묶음 전체 원복.
   이어 받기(GET bc/pull): 첫 페이지에서 세대 · 끝 순번 · 권한 표시를 고정하고 (seq, ord)로 다음 페이지. 세대 · 권한 · 보존 하한이 바뀌면 409 resync ── */
const BC_TB = { inst: 'ops', block: 'ops' }, BC_SCOPE = ['ops', 'com', 'rev'], BC_MAXR = 10, BC_MAXB = 60000, BC_MAXL = 64000, BC_REQ_MS = 7 * 864e5, BC_PULLB = 900000;
const bcBytes = s => enc.encode(s).length, bcJ = v => JSON.stringify(v === undefined ? {} : v);
async function bcPerm(db, u) { const P = {}; for (const s of BC_SCOPE) { const G = await aclOf(db, u, s); P[s] = { r: aclCan(G, u, 2, null), w: aclCan(G, u, 3, null) }; } return P; }
const bcAclMark = (P, acl_v) => `${acl_v}:` + BC_SCOPE.map(s => (P[s].r ? 'r' : '') + (P[s].w ? 'w' : '')).join('.');
/* 요청 한 줄 검사 · 정규화 → { tb, key(배열), scope, f(쓸 값) } 또는 오류 문장 */
function bcRow(x, i) {
  const at = `${i + 1}번째 줄: `; if (!x || typeof x !== 'object') return at + '형식이 올바르지 않습니다.';
  const tb = x.tb, rv = x.rv, del = x.del ? 1 : 0; if (!Number.isInteger(rv) || rv < 0) return at + '판(rv)이 올바르지 않습니다.';
  const body = del ? '{}' : bcJ(x.body); if (body.length > BC_MAXL) return at + '내용이 너무 큽니다.';
  const id = v => typeof v === 'string' && v.length > 0 && v.length <= 64 && !/[\u0000-\u001f]/.test(v);
  if (tb === 'inst') { if (!id(x.k)) return at + '편 ID가 올바르지 않습니다.'; const d1 = x.d1 == null ? '' : x.d1, stn = x.stn == null ? '' : x.stn;
    if (d1 !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(d1)) return at + '출발일 형식이 올바르지 않습니다.'; if (typeof stn !== 'string' || stn.length > 8) return at + '기지가 올바르지 않습니다.';
    return { tb, key: ['inst', x.k], scope: 'ops', rv, del, f: { d1, stn, t0: str(x.t0, 40), body } }; }
  if (tb === 'block') { if (!id(x.k)) return at + '블록 ID가 올바르지 않습니다.'; const kind = str(x.kind, 20), tail = str(x.tail, 12);
    if (!kind || !tail || !Number.isInteger(x.s) || !Number.isInteger(x.e) || !(x.s < x.e)) return at + '블록 종류 · 기재 · 시작 · 끝(시작 < 끝)을 확인해 주세요.';
    return { tb, key: ['block', x.k], scope: 'ops', rv, del, f: { kind, tail, s: x.s, e: x.e, body } }; }
  if (tb === 'rec') { const kind = typeof x.kind === 'string' ? x.kind : '', k = typeof x.k === 'string' ? x.k : '', sk = x.sk == null ? '' : x.sk, ym = x.ym == null ? '' : x.ym;
    if (!kind || kind.length > 20 || !k || k.length > 120 || typeof sk !== 'string' || sk.length > 60) return at + '기록 종류 · 키를 확인해 주세요.';
    if (ym !== '' && !/^\d{4}-\d{2}$/.test(ym)) return at + '월 형식이 올바르지 않습니다.'; if (!BC_SCOPE.includes(x.scope)) return at + '읽기 범위(scope)를 정해 주세요.';
    const has = 'amt' in x; if (has && (typeof x.amt !== 'string' || x.amt.length > 20000)) return at + '금액 칸이 올바르지 않습니다.';
    for (const n of ['amt_v', 'key_v']) if (n in x && (!Number.isInteger(x[n]) || x[n] < 0)) return at + n + '가 올바르지 않습니다.';
    return { tb, key: ['rec', kind, k, sk], scope: x.scope, rv, del, f: { ym, body, amt: has ? x.amt : null, amt_v: 'amt_v' in x ? x.amt_v : null, key_v: 'key_v' in x ? x.key_v : null, edit_id: str(x.edit_id, 64) } }; }
  return at + '알 수 없는 자료 종류입니다.';
}
const bcCanW = (P, r) => P[r.scope].w && (r.tb !== 'rec' || P.rev.w || [r.f.amt,r.f.amt_v,r.f.key_v].every(v => v == null));
/* 지금 행들(키 → 행) */
async function bcCur(db, rows) {
  const C = new Map(), by = t => rows.filter(r => r.tb === t);
  const I = by('inst'), B = by('block'), Rc = by('rec');
  if (I.length) ((await db.prepare(`SELECT * FROM bc_inst WHERE fid IN (${I.map(() => '?').join(',')})`).bind(...I.map(r => r.key[1])).all()).results || []).forEach(x => C.set(JSON.stringify(['inst', x.fid]), x));
  if (B.length) ((await db.prepare(`SELECT * FROM bc_block WHERE id IN (${B.map(() => '?').join(',')})`).bind(...B.map(r => r.key[1])).all()).results || []).forEach(x => C.set(JSON.stringify(['block', x.id]), x));
  // rec 키당 세 값. bc/rows의 50개도 한 문장 100바인딩 이내로 유지.
  for (let i=0;i<Rc.length;i+=33) {
    const part=Rc.slice(i,i+33);
    const a=await db.prepare(`SELECT * FROM bc_rec WHERE ${part.map(() => '(kind=? AND k=? AND sk=?)').join(' OR ')}`).bind(...part.flatMap(r=>r.key.slice(1))).all();
    for(const x of a.results||[])C.set(JSON.stringify(['rec',x.kind,x.k,x.sk]),x);
  }
  return C;
}
/* 밖으로 내보낼 행 모양(금액은 매출 읽기 권한이 있을 때만) */
function bcOut(tb, x, P) {
  if (tb === 'inst') return { tb, k: x.fid, rv: x.rv, del: x.del, d1: x.d1, stn: x.stn, d0: x.d0, stn0: x.stn0, t0: x.t0, body: jp(x.body, {}) };
  if (tb === 'block') return { tb, k: x.id, rv: x.rv, del: x.del, kind: x.kind, tail: x.tail, s: x.s, e: x.e, body: jp(x.body, {}) };
  const o = { tb, kind: x.kind, k: x.k, sk: x.sk, rv: x.rv, del: x.del, ym: x.ym, scope: x.scope, body: jp(x.body, {}), amt_v: x.amt_v, key_v: x.key_v, edit_id: x.edit_id };
  if (P.rev.r) o.amt = x.amt; return o;
}
async function bcSave(R, M, P) {
  const db = R.db, b = R.body, u = R.me;
  if ((R.blen || 0) > BC_MAXB) return E(`한 번에 보낼 수 있는 양(${BC_MAXB.toLocaleString()}바이트)을 넘었습니다. 나눠서 저장해 주세요.`, 413);
  const rid = typeof b.rid === 'string' ? b.rid : ''; if (!/^[A-Za-z0-9_-]{1,64}$/.test(rid)) return E('요청 번호(rid)가 올바르지 않습니다.');
  const src = Array.isArray(b.rows) ? b.rows : []; if (!src.length) return E('저장할 내용이 없습니다.'); if (src.length > BC_MAXR) return E(`한 번에 ${BC_MAXR}줄까지 저장할 수 있습니다. 나눠서 저장해 주세요.`, 413);
  const rows = []; for (let i = 0; i < src.length; i++) { const r = bcRow(src[i], i); if (typeof r === 'string') return E(r); rows.push(r); }
  { const ks = new Set(rows.map(r => JSON.stringify(r.key))); if (ks.size !== rows.length) return E('같은 행이 한 요청에 두 번 있습니다.'); }
  if (!rows.every(r => bcCanW(P, r))) return E('이 자료를 저장할 권한이 없습니다.', 403);   // 영수증 재응답 전에도 지금 권한으로 다시 확인
  const mismatch=()=>J({ok:false,resync:true,err:'수입 기준이 바뀌었습니다. 다시 비교해 주세요.'},409);
  if(b.ctx!=null&&b.acl!=null && b.acl!==bcAclMark(P,M.acl_v||'0'))return mismatch();
  const h = await sha(JSON.stringify(rows.map(r => [r.key, r.scope, r.rv, r.del, r.f]))), gen = +M.gen;
  const receipt = async () => { const x = await db.prepare(`SELECT h, seq, res, exp FROM bc_req WHERE gen=? AND uid=? AND rid=?`).bind(gen, u.id, rid).first(); if (!x || x.exp <= now()) return null;
    return x.h === h ? J(Object.assign({ ok: true, again: true }, jp(x.res, {}))) : E('같은 요청 번호로 다른 내용을 보냈습니다. 새 요청 번호로 다시 저장해 주세요.', 409); };
  { const r0 = await receipt(); if (r0) return r0; }
  for (let tryN = 0; tryN < 3; tryN++) {
    const S = +(await db.prepare(`SELECT v FROM bc_meta WHERE k='seq'`).first() || {}).v || 0, C = await bcCur(db, rows), seq = S + 1, t = now(), st = [], logs = [], out = [], cmp = new Map();
    const bcConf = CC => J({ ok: false, err: '그 사이에 다른 사람이 바꿨습니다. 최신 내용을 확인한 뒤 다시 저장해 주세요.', conflict: rows.map(r => [r, CC.get(JSON.stringify(r.key))]).filter(([r,x]) => x && (r.tb !== 'rec' || P[x.scope]?.r)).map(([r, x]) => bcOut(r.tb, x, P)) }, 409);
    if (rows.some(r => (C.get(JSON.stringify(r.key)) || { rv: 0 }).rv !== r.rv)) return await receipt() || bcConf(C);   // 판이 다르면 쓰기 전에 409(최신값은 권한 범위 안에서)
    for (const r of rows) if (r.tb === 'rec') {
      const c = C.get(JSON.stringify(r.key));
      if (c && (!P[c.scope]?.w || (r.del && c.amt && !P.rev.w))) return E('기존 행을 변경할 권한이 없습니다.', 403);
    }
    { const limited = u.role !== 'A' && !u.mk && String(u.stn||'').trim();
      const ss = limited ? stnsOf(u) : [];
      if (limited && !ss.length) return E('담당 공항 설정을 확인해 주세요.',403);   /* 2단계: 담당 공항(설계서 10절 2 — 출발 또는 도착, 비면 전체). 바꾸기 전 · 후 모두 */
      if (ss.length) for (const r of rows) {
        if (r.tb === 'block') return E('기재 블록은 담당 공항이 정해진 계정에서 저장할 수 없습니다.', 403);
        // rec는 공항 필드 계약이 정해질 때까지 담당 공항 계정의 시험 수입에서 제외한다.
        if (r.tb === 'rec') return E('담당 공항 계정의 영업 기록 수입은 아직 지원하지 않습니다.',403);
        const c=C.get(JSON.stringify(r.key)),ok=b=>!!b&&[b.fr,b.to].some(x=>typeof x==='string'&&ss.includes(x.trim().toUpperCase()));
        const nb = r.del ? null : jp(r.f.body, {}), cb = c ? jp(c.body, {}) : null;
        if ((!r.del && !ok(nb)) || (c && !ok(cb)) || (!nb && !cb)) return E('담당 공항이 아닌 편은 저장할 수 없습니다.', 403); } }
    const checks = [], changed = () => crGuard(db,'changes()=1');
    st.push(crGuard(db,"EXISTS(SELECT 1 FROM bc_meta WHERE k='on' AND v='1') AND EXISTS(SELECT 1 FROM bc_meta WHERE k='company_id' AND v=?)",M.company_id));
    if(b.ctx!=null&&b.acl!=null)st.push(crGuard(db,"COALESCE((SELECT v FROM bc_meta WHERE k='acl_v'),'0')=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND mk=1 AND del=0)",M.acl_v||'0',u.id));
    st.push(crGuard(db, `EXISTS(SELECT 1 FROM bc_meta WHERE k='gen' AND CAST(v AS INTEGER)=?) AND EXISTS(SELECT 1 FROM bc_meta WHERE k='seq' AND CAST(v AS INTEGER)=?)`, gen, S), db.prepare(`UPDATE bc_meta SET v=?, u=? WHERE k='seq'`).bind(String(seq), t), changed());
    rows.forEach((r, ord) => { const c = C.get(JSON.stringify(r.key)), f = r.f;
      if (r.tb === 'inst') { st.push(crGuard(db, `COALESCE((SELECT rv FROM bc_inst WHERE fid=?), 0) = ?`, r.key[1], r.rv),
          db.prepare(`INSERT INTO bc_inst(fid, rv, d0, d1, stn0, stn, t0, body, del, by_uid, srv_t, seq) VALUES(?1,?2,?3,?3,?4,?4,?5,?6,?7,?8,?9,?2) ON CONFLICT(fid) DO UPDATE SET rv=?2, d0=bc_inst.d1, d1=?3, stn0=bc_inst.stn, stn=?4, t0=?5, body=?6, del=?7, by_uid=?8, srv_t=?9, seq=?2`).bind(r.key[1], seq, f.d1, f.stn, f.t0, f.body, r.del, u.id, t));
        const fin = { fid: r.key[1], rv: seq, del: r.del, d1: f.d1, stn: f.stn, d0: c ? c.d1 : f.d1, stn0: c ? c.stn : f.stn, t0: f.t0, body: f.body };
        logs.push({ r, fin, scope0: '' }); out.push({ tb: 'inst', k: r.key[1], rv: seq });
        for (const [d, s] of (r.del && c ? [[c.d1, c.stn]] : [[f.d1, f.stn], c ? [c.d1, c.stn] : null]).filter(Boolean))   // 삭제는 지운 편이 있던 달 · 기지만
          if (d) { const ym = d.slice(0, 7), id = ym + '|' + s; cmp.set(id, [ym, s]); } }
      else if (r.tb === 'block') { st.push(crGuard(db, `COALESCE((SELECT rv FROM bc_block WHERE id=?), 0) = ?`, r.key[1], r.rv),
          db.prepare(`INSERT INTO bc_block(id, rv, kind, tail, s, e, body, del, by_uid, srv_t, seq) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?2) ON CONFLICT(id) DO UPDATE SET rv=?2, kind=?3, tail=?4, s=?5, e=?6, body=?7, del=?8, by_uid=?9, srv_t=?10, seq=?2`).bind(r.key[1], seq, f.kind, f.tail, f.s, f.e, f.body, r.del, u.id, t));
        if (!r.del) checks.push(crGuard(db, `NOT EXISTS (SELECT 1 FROM bc_block WHERE tail=? AND del=0 AND id<>? AND s<? AND e>?)`, f.tail, r.key[1], f.e, f.s));   // 같은 기재의 다른 블록과 실제로 겹치면 거절(끝 = 다음 시작은 겹침 아님)
        logs.push({ r, fin: { id: r.key[1], rv: seq, del: r.del, kind: f.kind, tail: f.tail, s: f.s, e: f.e, body: f.body }, scope0: '' }); out.push({ tb: 'block', k: r.key[1], rv: seq }); }
      else { const [, kind, k, sk] = r.key, amt = r.del ? '' : f.amt != null ? f.amt : c ? c.amt : '', amt_v = r.del ? 0 : f.amt_v != null ? f.amt_v : c ? c.amt_v : 0, key_v = f.key_v != null ? f.key_v : c ? c.key_v : 0;   // 보내지 않은 금액 칸은 그대로(삭제만 비움)
        st.push(crGuard(db, `COALESCE((SELECT rv FROM bc_rec WHERE kind=? AND k=? AND sk=?), 0) = ?`, kind, k, sk, r.rv),
          db.prepare(`INSERT INTO bc_rec(kind, k, sk, rv, ym, scope, body, amt, amt_v, key_v, edit_id, del, by_uid, srv_t, seq) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?4) ON CONFLICT(kind, k, sk) DO UPDATE SET rv=?4, ym=?5, scope=?6, body=?7, amt=?8, amt_v=?9, key_v=?10, edit_id=?11, del=?12, by_uid=?13, srv_t=?14, seq=?4`).bind(kind, k, sk, seq, f.ym, r.scope, f.body, amt, amt_v, key_v, f.edit_id, r.del, u.id, t));
        logs.push({ r, fin: { kind, k, sk, rv: seq, del: r.del, ym: f.ym, scope: r.scope, body: f.body, amt, amt_v, key_v, edit_id: f.edit_id }, scope0: c && c.scope !== r.scope ? c.scope : '' }); out.push({ tb: 'rec', kind, k, sk, rv: seq }); }
      st.push(changed());
    });
    st.push(...checks);
    for (const [i, L] of logs.entries()) { const body = JSON.stringify(L.fin); if (bcBytes(body) > BC_MAXL) return E(`${i + 1}번째 줄의 변경 기록이 너무 큽니다(${BC_MAXL.toLocaleString()}바이트까지).`, 413);
      st.push(db.prepare(`INSERT INTO bc_log(gen, seq, ord, tb, k, rv, del, body, scope, scope0) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(gen, seq, i, L.r.tb, JSON.stringify(L.r.key), seq, L.r.del, body, L.r.scope, L.scope0), changed()); }
    for (const [id, [ym, s]] of cmp) st.push(db.prepare(`INSERT INTO bc_cmp(id, ym, stn, need, need_h) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(ym, stn) DO UPDATE SET need=?4, need_h=?5, st=CASE WHEN bc_cmp.st='hold' THEN 'hold' ELSE 'wait' END`).bind(id, ym, s, JSON.stringify({ gen, seq }), `${gen}:${seq}`), changed());   // 편 기지 · 날짜가 걸친 달 · 기지(옮기기 전 · 뒤 모두)만 다시 비교
    const res = { seq, rows: out };
    st.push(db.prepare(`INSERT INTO bc_req(gen, uid, rid, h, seq, res, exp) VALUES(?,?,?,?,?,?,?) ON CONFLICT(gen, uid, rid) DO UPDATE SET h=excluded.h, seq=excluded.seq, res=excluded.res, exp=excluded.exp WHERE bc_req.exp <= ?`).bind(gen, u.id, rid, h, seq, JSON.stringify(res), t + BC_REQ_MS, t),
      changed(), crGuard(db, `EXISTS(SELECT 1 FROM bc_req WHERE gen=? AND uid=? AND rid=? AND h=? AND seq=?)`, gen, u.id, rid, h, seq),
      auditStmt(R, 'bc_save', `${rows.length}줄 · 순번 ${seq}`), changed());
    try { await db.batch(st); return J(Object.assign({ ok: true }, res)); }
    catch (e) { if (!crRace(e) && !/UNIQUE/i.test(String(e && e.message))) throw e;
      { const r0 = await receipt(); if (r0) return r0; }
      if(b.ctx!=null&&b.acl!=null){
        const ok=await db.prepare("SELECT 1 FROM users WHERE id=? AND mk=1 AND del=0 AND COALESCE((SELECT v FROM bc_meta WHERE k='acl_v'),'0')=?").bind(u.id,M.acl_v||'0').first();
        if(!ok)return mismatch();
      }
      const C2 = await bcCur(db, rows); if (rows.some(r => (C2.get(JSON.stringify(r.key)) || { rv: 0 }).rv !== r.rv)) return bcConf(C2);
      const blocks = rows.filter(r => r.tb === 'block');
      if (blocks.length) {
        const q = `WITH b(id,tail,s,e,del) AS (VALUES ${blocks.map(() => '(?,?,?,?,?)').join(',')})
          SELECT b.id k,x.id other FROM b JOIN bc_block x ON x.tail=b.tail AND x.s<b.e AND x.e>b.s
          WHERE b.del=0 AND x.del=0 AND x.id NOT IN (SELECT id FROM b) LIMIT 1`;
        const o = await db.prepare(q).bind(...blocks.flatMap(r => [r.key[1],r.f.tail,r.f.s,r.f.e,r.del])).first();
        if (o) return J({ok:false, err:'다른 블록과 시간이 겹칩니다.', overlap:{k:o.k,with:o.other}},409);
      }
      if (rows.filter(r => r.tb === 'block' && !r.del).some((r, i, A) => A.some((x, j) => j !== i && x.f.tail === r.f.tail && x.f.s < r.f.e && x.f.e > r.f.s))) return E('같은 요청 안의 블록끼리 시간이 겹칩니다.', 409);
      /* 남은 원인은 다른 저장이 순번을 먼저 가져간 것 — 다시 */ }
  }
  return E('저장이 몰려 처리하지 못했습니다. 잠시 후 다시 저장해 주세요.', 503);
}
// 키·봉투·이스케이프까지 UTF-8 실측. 넘친 행 직전에서 잘라 다음 요청이 그 행부터 다시 읽게 한다.
function bcPage(out,full) {
  const rows=out.rows;
  if(rows.length>1 && bcBytes(JSON.stringify(out))>BC_PULLB){
    let bytes=bcBytes(JSON.stringify(rows));
    out.done=false;
    do {
      bytes-=bcBytes(JSON.stringify(rows.pop()))+1;
      const w=rows.at(-1);
      if(full){
        delete out.seq;delete out.ord;
        out.after=JSON.stringify([BC_FULL.findIndex(t=>t.tb===w.tb),...w.key.slice(1)]);
      }else{out.seq=w.seq;out.ord=w.ord;}
    }while(rows.length>1 && bytes+bcBytes(JSON.stringify({...out,rows:[]}))-2>BC_PULLB);
  }
  return J(out);
}
async function bcPull(R, M, P) {
  const db = R.db, q = R.url.searchParams, gen = +M.gen, cur = +M.seq || 0, minc = +M.min_cur || 0, mark = bcAclMark(P, M.acl_v || '0');
  if (!BC_SCOPE.some(s => P[s].r)) return E('바차트 자료를 볼 권한이 없습니다.', 403);
  const resync = () => J({ ok: false, resync: true, gen, end: cur, acl: mark, err: '자료를 처음부터 다시 받아야 합니다.' }, 409);
  /* 커서 = (gen, seq, ord) — 기기가 마지막으로 반영한 행. 첫 페이지(end 없음)는 끝 순번을 지금 순번으로 고정해 돌려주고, 다음 페이지는 gen · end · acl을 그대로 보냄 */
  const resume = ['gen','seq','ord','acl','end'].some(k => q.has(k));
  const num = k => /^\d+$/.test(q.get(k) || '') && Number.isSafeInteger(+q.get(k));
  if (resume && (!num('gen') || +q.get('gen') !== gen || !num('seq') || q.get('acl') !== mark ||
      !(num('ord') || (q.get('ord') === '-1' && +q.get('seq') === 0)) || (q.has('end') && !num('end')))) return resync();
  const from = resume ? +q.get('seq') : 0, fromO = resume ? +q.get('ord') : -1, end = q.has('end') ? +q.get('end') : cur;
  if (from < minc || end > cur || end < from) return resync();
  // 정리된 순번의 중간 커서도 무효. 전체 받기가 발급하는 완료 표식만 예외(실제 ord는 0~9).
  if (!from && fromO !== -1) return resync();
  if (from > 0 && fromO === BC_MAXR) {
    if (from !== minc || await db.prepare('SELECT 1 FROM bc_log WHERE gen=? AND seq=? LIMIT 1').bind(gen,from).first()) return resync();
  } else if (from > 0 && !await db.prepare('SELECT 1 FROM bc_log WHERE gen=? AND seq=? AND ord=?').bind(gen,from,fromO).first()) return resync();
  const lim = Math.min(500, Math.max(1, Math.trunc(+q.get('lim') || 200)));
  // 본문을 모두 읽기 전에 길이와 권한으로 페이지 끝을 정한다. 숨긴 행도 커서에는 포함한다.
  const meta=(await db.prepare(`SELECT seq,ord,scope,scope0,length(CAST(body AS BLOB)) AS sz
    FROM bc_log WHERE gen=? AND (seq,ord)>(?,?) AND seq<=? ORDER BY seq,ord LIMIT ?`)
    .bind(gen,from,fromO,end,lim).all()).results||[];
  const rows=[],visible=[];let bytes=0,last=null;
  for(const m of meta){
    const read=P[m.scope]?.r, gone=m.scope0&&P[m.scope0]?.r;
    if(read||gone){
      const cost=64+(read?m.sz:0);
      if(visible.length && bytes+cost>BC_PULLB)break;
      bytes+=cost;visible.push(m);
    }
    last=m;
  }
  const cut=last!==meta.at(-1)&&meta.length>0;
  if(visible.length){
    const allow=BC_SCOPE.filter(k=>P[k].r),qs=allow.map(()=>'?').join(',');
    const L=(await db.prepare(`SELECT seq,ord,tb,k,rv,del,scope,
      CASE WHEN scope IN (${qs}) THEN body END AS body FROM bc_log
      WHERE gen=? AND (seq,ord)>(?,?) AND (seq,ord)<=(?,?)
      AND (scope IN (${qs}) OR scope0 IN (${qs})) ORDER BY seq,ord`)
      .bind(...allow,gen,from,fromO,last.seq,last.ord,...allow,...allow).all()).results||[];
    if(L.length!==visible.length||L.some((x,i)=>x.seq!==visible[i].seq||x.ord!==visible[i].ord))return resync();
    for(const x of L){
      const row={tb:x.tb,key:jp(x.k,[]),seq:x.seq,ord:x.ord,rv:x.rv,del:x.del};
      if(!P[x.scope]?.r){rows.push({...row,del:1,gone:1});continue;}
      const f=jp(x.body,{});f.body=jp(f.body,{});if(x.tb==='rec'&&!P.rev.r)delete f.amt;
      rows.push({...row,d:f});
    }
  }
  return bcPage({ ok: true, gen, end, acl: mark, seq: last ? last.seq : from, ord: last ? last.ord : fromO, done: !cut && meta.length < lim, rows },false);
}
/* ── 전체 받기(GET bc/full, 3.145.0 — 3단계 준비): 지금 행을 표에서 바로(편 → 블록 → 영업 기록, 키 순). 캐시가 없는 기기 · 로그 보존 하한(min_cur) 뒤에 온 기기가 변경 기록 없이 현재 상태를 받음.
   첫 쪽에서 세대 · 끝 순번(end) · 권한 표시를 고정. end 뒤에 바뀐 행(seq > end)은 빼고 줌 — 그 변경은 이어 받기(bc/pull, seq = end · ord)에 들어 있어 둘을 합치면 최신 상태(쪽 사이에 누가 저장해도 같음).
   지운 행은 표식(del = 1 · 판)만, 권한 · 금액 규칙은 이어 받기와 같음. 숨긴 행만 있는 쪽도 위치는 전진. end가 보존 하한보다 앞이 되면 409 resync(처음부터) ── */
const BC_FULL = [
  { tb: 'inst', scope: 'ops', meta: `SELECT fid AS a, del, length(CAST(body AS BLOB)) AS sz FROM bc_inst WHERE seq<=? AND fid>? ORDER BY fid LIMIT ?`,
    body: `SELECT * FROM bc_inst WHERE seq<=? AND fid>? AND fid<=? ORDER BY fid`, key: x => ['inst', x.fid], n: 1 },
  { tb: 'block', scope: 'ops', meta: `SELECT id AS a, del, length(CAST(body AS BLOB)) AS sz FROM bc_block WHERE seq<=? AND id>? ORDER BY id LIMIT ?`,
    body: `SELECT * FROM bc_block WHERE seq<=? AND id>? AND id<=? ORDER BY id`, key: x => ['block', x.id], n: 1 },
  { tb: 'rec', meta: `SELECT kind AS a, k AS b, sk AS c, scope, del, length(CAST(body AS BLOB)) + length(CAST(amt AS BLOB)) AS sz FROM bc_rec WHERE seq<=? AND (kind,k,sk)>(?,?,?) AND scope IN (SELECT value FROM json_each(?)) ORDER BY kind,k,sk LIMIT ?`,
    body: `SELECT * FROM bc_rec WHERE seq<=? AND (kind,k,sk)>(?,?,?) AND (kind,k,sk)<=(?,?,?) AND scope IN (SELECT value FROM json_each(?)) ORDER BY kind,k,sk`, key: x => ['rec', x.kind, x.k, x.sk], n: 3 }];
async function bcFull(R, M, P) {
  const db = R.db, q = R.url.searchParams, gen = +M.gen, cur = +M.seq || 0, minc = +M.min_cur || 0, mark = bcAclMark(P, M.acl_v || '0');
  if (!BC_SCOPE.some(s => P[s].r)) return E('바차트 자료를 볼 권한이 없습니다.', 403);
  const resync = () => J({ ok: false, resync: true, gen, end: cur, acl: mark, err: '자료를 처음부터 다시 받아야 합니다.' }, 409);
  const num = k => /^\d+$/.test(q.get(k) || '') && Number.isSafeInteger(+q.get(k));
  const resume = ['gen', 'end', 'acl', 'after'].some(k => q.has(k));
  if (resume && (!num('gen') || +q.get('gen') !== gen || !num('end') || q.get('acl') !== mark)) return resync();
  let ti = 0, at = [''];
  if (q.has('after')) { const a = jp(q.get('after'), null);   // 위치 = [표 번호, 키…] — 받은 값을 그대로 돌려보냄
    if (!Array.isArray(a) || !Number.isInteger(a[0]) || a[0] < 0 || a[0] >= BC_FULL.length || a.length !== BC_FULL[a[0]].n + 1 || a.slice(1).some(v => typeof v !== 'string' || v.length > 120)) return E('이어 받을 위치가 올바르지 않습니다.');
    ti = a[0]; at = a.slice(1); }
  const end = resume ? +q.get('end') : cur; if (end > cur || end < minc) return resync();
  const lim = Math.min(500, Math.max(1, Math.trunc(+q.get('lim') || 200))), rows = []; let bytes = 0, seen = 0, cut = false;
  while (ti < BC_FULL.length && !cut) {
    const T = BC_FULL[ti], zero = Array(T.n).fill('');
    if (T.scope && !P[T.scope].r) { ti++; at = ['']; continue; }   // 볼 수 없는 표는 통째로 건너뜀
    if (T.n !== at.length) at = zero;
    // 숨은 행 키가 after에 포함되지 않도록 메타 조회부터 권한 범위로 제한한다.
    const allowed=T.scope?[]:[JSON.stringify(BC_SCOPE.filter(s=>P[s].r))];
    const meta = (await db.prepare(T.meta).bind(end, ...at, ...allowed, lim - seen).all()).results || [];
    let last = null, any = false;
    for (const m of meta) { const read = T.scope ? true : !!P[m.scope]?.r;
      if (read) { const cost = 96 + (m.del ? 0 : m.sz || 0); if ((rows.length || any) && bytes + cost > BC_PULLB) { cut = true; break; } bytes += cost; any = true; }
      last = m; seen++; }
    if (last) { const to = T.n === 1 ? [last.a] : [last.a, last.b, last.c];
      if (any) for (const x of (await db.prepare(T.body).bind(end, ...at, ...to, ...allowed).all()).results || []) {
        if (!T.scope && !P[x.scope]?.r) continue;
        rows.push(x.del ? { tb: T.tb, key: T.key(x), rv: x.rv, del: 1 } : { tb: T.tb, key: T.key(x), rv: x.rv, del: 0, d: bcOut(T.tb, x, P) }); }
      at = to; }
    if (cut || seen >= lim) { cut = true; break; }
    if (meta.length < lim - (seen - meta.length)) { ti++; at = ['']; }   // 이 표는 끝 — 다음 표로
  }
  const done = ti >= BC_FULL.length, out = { ok: true, gen, end, acl: mark, done, rows };
  if (done) {
    const o=end?await db.prepare('SELECT MAX(ord) AS o FROM bc_log WHERE gen=? AND seq=?').bind(gen,end).first():null;
    if(end>minc && o?.o==null)return resync();
    out.seq=end;
    out.ord=end?(o?.o??BC_MAXR):-1;
  }else out.after=JSON.stringify([ti,...at]);
  return bcPage(out,true);
}
/* 행 조회(POST bc/rows, 3.145.0): 키로 지금 행을 받음(한 번에 50개) — 행별 선택 화면의 「차이 보기」. 읽기 권한 · 금액 규칙은 이어 받기와 같고, 없는 행 · 볼 수 없는 행은 빼고 줌 */
async function bcRows(R, M, P) {
  if ((R.blen || 0) > BC_MAXB) return E(`한 번에 보낼 수 있는 양(${BC_MAXB.toLocaleString()}바이트)을 넘었습니다.`, 413);
  const src = Array.isArray(R.body.keys) ? R.body.keys : []; if (!src.length) return E('조회할 행이 없습니다.'); if (src.length > 50) return E('한 번에 50행까지 조회할 수 있습니다.', 413);
  const ok = v => typeof v === 'string' && v.length > 0 && v.length <= 120, keys = [];
  for (const k of src) { if (!Array.isArray(k) || !k.every(v => typeof v === 'string')) return E('행 키가 올바르지 않습니다.');
    if ((k[0] === 'inst' || k[0] === 'block') && k.length === 2 && ok(k[1])) keys.push({ tb: k[0], key: k });
    else if (k[0] === 'rec' && k.length === 4 && ok(k[1]) && ok(k[2]) && k[3].length <= 60) keys.push({ tb: 'rec', key: k });
    else return E('행 키가 올바르지 않습니다.'); }
  const C = await bcCur(R.db, keys), rows = [];
  for (const r of keys) { const x = C.get(JSON.stringify(r.key)); if (!x) continue; const sc = r.tb === 'rec' ? x.scope : 'ops'; if (!P[sc]?.r) continue;
    rows.push(x.del ? { tb: r.tb, key: r.key, rv: x.rv, del: 1 } : { tb: r.tb, key: r.key, rv: x.rv, del: 0, d: bcOut(r.tb, x, P) }); }
  return J({ ok: true, gen: +M.gen, seq: +M.seq || 0, rows });
}
/* ── 기준 판 게시(설계서 6절 · 4-3절 10): 시작(이전 판 번호) → 조각(gzip 원본 45,000바이트 이하 · Base64) → 완료(전체 해시 · 크기 · 압축 해제 크기 검증 뒤 이전 판이 그대로일 때만 포인터 교체).
   조각은 게시 ID마다 따로라 두 관리자가 같은 다음 판을 올려도 섞이지 않음. 완료 전에는 지금 판 유지, 완료 뒤 조각 변경 거절. 같은 번호 · 같은 내용 재전송은 성공으로 다시 답함 ── */
const BC_PART = 45000, BC_PARTS = 400, BC_RAW = 16 * 1024 * 1024, BC_PUB_MS = 2 * 3600e3;
const b64u8 = s => { if (typeof s !== 'string' || !s || s.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null; try { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; } catch (e) { return null; } };
const shaU8 = async u => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', u)));
async function gunzipLen(u8, cap) { try { const r = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) return n; n += value.length; if (n > cap) { try { await r.cancel(); } catch (e) { } return -1; } } } catch (e) { return -2; } }
async function bcPub(R, M) {
  const db = R.db, u = R.me, b = R.body, op = R.path[2], t = now(), G = await aclOf(db, u, 'ops');
  if (!aclCan(G, u, 4, null)) return E('팀 기준을 올리려면 운항 관리 권한(4단계 · 전사)이 필요합니다.', 403);
  if ((R.blen || 0) > BC_MAXB) return E(`한 번에 보낼 수 있는 양(${BC_MAXB.toLocaleString()}바이트)을 넘었습니다.`, 413);
  const pubOf = async id => typeof id === 'string' && /^bp[0-9a-z]{6,40}$/.test(id) ? db.prepare(`SELECT * FROM bc_pub WHERE id=?`).bind(id).first() : null;
  if (op === 'start') {
    const prev = b.prev_v, n = b.n, bytes = b.bytes, h = typeof b.hash === 'string' ? b.hash : '';
    if (!Number.isInteger(prev) || prev < 0 || !Number.isInteger(n) || n < 1 || n > BC_PARTS || !Number.isInteger(bytes) || bytes < n || bytes > n * BC_PART || !/^[0-9a-f]{64}$/.test(h)) return E('게시 정보(이전 판 · 조각 수 · 크기 · 해시)를 확인해 주세요.');
    if (prev !== (+M.base_v || 0)) return J({ ok: false, err: '그 사이에 다른 관리자가 팀 기준을 올렸습니다. 최신 기준을 받은 뒤 다시 올려 주세요.', base_v: +M.base_v || 0 }, 409);
    const id = 'bp' + hex(crypto.getRandomValues(new Uint8Array(12)));
    await db.batch([db.prepare(`DELETE FROM bc_base WHERE pub IN (SELECT id FROM bc_pub WHERE done=0 AND exp<?)`).bind(t), db.prepare(`DELETE FROM bc_pub WHERE done=0 AND exp<?`).bind(t),   // 만료된 미완성 게시 정리
      db.prepare(`INSERT INTO bc_pub(id, prev_v, n, bytes, hash, by_uid, t, exp, src_masterV, src_masterBy) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id, prev, n, bytes, h, u.id, t, t + BC_PUB_MS, Number.isInteger(b.src_masterV) ? b.src_masterV : 0, str(b.src_masterBy, 40))]);
    return J({ ok: true, id, exp: t + BC_PUB_MS, part: 44000 });
  }
  const P = await pubOf(b.id); if (!P || P.by_uid !== u.id) return E('게시를 찾을 수 없습니다. 처음부터 다시 올려 주세요.', 404);
  if (P.done) return E('이미 완료된 게시입니다. 조각을 바꿀 수 없습니다.', 409);
  if (P.exp <= t) return E('게시 시간이 지났습니다. 처음부터 다시 올려 주세요.', 410);
  if (op === 'part') {
    const i = b.i, h = typeof b.hash === 'string' ? b.hash : '', u8 = b64u8(b.body);
    if (!Number.isInteger(i) || i < 0 || i >= P.n) return E('조각 번호가 올바르지 않습니다.');
    if (!u8 || !u8.length) return E('조각 내용 형식이 올바르지 않습니다.'); if (u8.length > BC_PART) return E(`조각은 원본 ${BC_PART.toLocaleString()}바이트까지입니다.`, 413);
    if (!/^[0-9a-f]{64}$/.test(h) || (await shaU8(u8)) !== h) return E('조각 해시가 맞지 않습니다. 다시 올려 주세요.');
    const old = await db.prepare(`SELECT hash FROM bc_base WHERE pub=? AND i=?`).bind(P.id, i).first();
    if (old) return old.hash === h ? J({ ok: true, again: true, i }) : E('이미 올린 같은 번호 조각과 내용이 다릅니다.', 409);
    try { await db.batch([crGuard(db, `EXISTS(SELECT 1 FROM bc_pub WHERE id=? AND done=0 AND exp>?)`, P.id, now()), db.prepare(`INSERT INTO bc_base(pub, i, sz, hash, body) VALUES(?,?,?,?,?)`).bind(P.id, i, u8.length, h, b.body)]); }
    catch (e) { if (crRace(e)) return E('이미 완료된 게시입니다. 조각을 바꿀 수 없습니다.', 409); if (/UNIQUE|PRIMARY/i.test(String(e && e.message))) { const o2 = await db.prepare(`SELECT hash FROM bc_base WHERE pub=? AND i=?`).bind(P.id, i).first(); return o2 && o2.hash === h ? J({ ok: true, again: true, i }) : E('이미 올린 같은 번호 조각과 내용이 다릅니다.', 409); } throw e; }
    return J({ ok: true, i });
  }
  if (op === 'done') {
    const all = new Uint8Array(P.bytes), miss = [];
    let o = 0;
    for (let a = 0; a < P.n; a += 20) {
      const parts = (await db.prepare('SELECT i,sz,body FROM bc_base WHERE pub=? AND i>=? AND i<? ORDER BY i').bind(P.id,a,a+20).all()).results;
      for (let k=a, j=0; k<Math.min(a+20,P.n); k++) {
        if (parts[j]?.i !== k) { miss.push(k); continue; }
        const x = parts[j++], b = b64u8(x.body);
        if (!b || b.length !== x.sz || o+b.length > all.length) return E('조각 크기 오류',409);
        all.set(b,o); o += b.length;
      }
    }
    if (miss.length) return J({ok:false,err:'빠진 조각이 있습니다.',miss:miss.slice(0,20)},409);
    if (o !== P.bytes || (await shaU8(all)) !== P.hash) return E('전체 크기 또는 해시 오류',409);
    const raw = await gunzipLen(all, BC_RAW); if (raw === -1) return E(`풀었을 때 크기가 한도(${BC_RAW / 1048576}MB)를 넘습니다.`, 413); if (raw < 0) return E('압축(gzip) 형식이 올바르지 않습니다.');
    const v = P.prev_v + 1;
    try { await db.batch([crGuard(db, `CAST(COALESCE((SELECT v FROM bc_meta WHERE k='base_v'), '0') AS INTEGER) = ?`, P.prev_v), crGuard(db, `EXISTS(SELECT 1 FROM bc_pub WHERE id=? AND done=0 AND exp>?)`, P.id, now()),
      db.prepare(`UPDATE bc_pub SET done=1, v=? WHERE id=?`).bind(v, P.id), db.prepare(`INSERT INTO bc_meta(k, v, u) VALUES('base_v', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(String(v), t),
      auditStmt(R, 'bc_base', `팀 기준 판 ${v} · 조각 ${P.n} · ${P.bytes.toLocaleString()}바이트`)]); }
    catch (e) { if (crRace(e) || /UNIQUE/i.test(String(e && e.message))) return J({ ok: false, err: '그 사이에 다른 관리자가 팀 기준을 올렸습니다. 최신 기준을 받은 뒤 다시 올려 주세요.' }, 409); throw e; }
    return J({ ok: true, base_v: v, raw });
  }
  return NF();
}
async function bcBase(R, M, P) {
  if (!P.ops.r) return E('팀 기준을 볼 권한이 없습니다.', 403);
  const db = R.db, v = +M.base_v || 0, q = R.url.searchParams; if (!v) return J({ ok: true, base_v: 0 });
  const B = await db.prepare(`SELECT id, n, bytes, hash, t, by_uid FROM bc_pub WHERE v=? AND done=1`).bind(v).first(); if (!B) return E('팀 기준 자료를 찾을 수 없습니다. 관리자에게 문의해 주세요.', 503);
  if (!q.has('i')) return J({ ok: true, base_v: v, n: B.n, bytes: B.bytes, hash: B.hash, t: B.t });
  const i = Math.trunc(+q.get('i')); if (!(i >= 0 && i < B.n)) return E('조각 번호가 올바르지 않습니다.');
  const x = await db.prepare(`SELECT i, hash, body FROM bc_base WHERE pub=? AND i=?`).bind(B.id, i).first(); return x ? J({ ok: true, base_v: v, i, hash: x.hash, body: x.body }) : E('조각을 찾을 수 없습니다.', 503);
}
/* 2단계: 메이커가 회사 하나의 바차트 서버 저장을 켜고 끔(관리자 시험). 회사 ID는 Cloudflare 환경 값 SD_COMPANY(사장님이 입력)와 같아야 함 — 다르면 켜지 않음 */
async function bcAdm(R) {
  const db = R.db, u = R.me; if (!u.mk) return E('메이커만 쓸 수 있습니다.', 403);
  const co = String((R.env && R.env.SD_COMPANY) || ''), M = {}; ((await db.prepare(`SELECT k, v FROM bc_meta`).all()).results || []).forEach(x => M[x.k] = x.v);
  const st = () => ({ ok: true, uid:u.id, on: M.on === '1', env: !!co, company: M.company_id || '', match: !!co && M.company_id === co, gen: +M.gen || 0, seq: +M.seq || 0, base_v: +M.base_v || 0 });
  if (R.m === 'GET') return J({ ...st(), acl:bcAclMark(await bcPerm(db,u),M.acl_v||'0') });
  const t = now();
  if (R.path[2] === 'on') {
    if (!co || !/^[a-z0-9-]{2,40}$/.test(co)) return E('Cloudflare 환경 값 SD_COMPANY(회사 ID)가 없거나 형식이 맞지 않습니다. 관리자가 넣은 뒤 다시 배포해 주세요.', 503);
    if (M.company_id && M.company_id !== co) return E('이 데이터베이스는 다른 회사 ID로 시작되었습니다. 켤 수 없습니다.', 409);
    const ins = (k, v) => db.prepare(`INSERT INTO bc_meta(k, v, u) VALUES(?, ?, ?) ON CONFLICT(k) DO NOTHING`).bind(k, v, t);
    try { await db.batch([ins('company_id', co),
      crGuard(db,"EXISTS(SELECT 1 FROM bc_meta WHERE k='company_id' AND v=?)",co), ins('gen', '1'), ins('seq', '0'), ins('base_v', '0'), ins('acl_v', '0'), ins('fmt', '1'), ins('min_cur', '0'),
      db.prepare(`INSERT INTO bc_meta(k, v, u) VALUES('on', '1', ?) ON CONFLICT(k) DO UPDATE SET v='1', u=excluded.u`).bind(t), auditStmt(R, 'bc_on', co)]); }
    catch(e){if(crRace(e))return E('회사 설정이 바뀌었습니다. 상태를 확인해 주세요.',409);throw e;}
    Object.assign(M, { on: '1', company_id: M.company_id || co, gen: M.gen || '1', seq: M.seq || '0' }); return J(st()); }
  if (R.path[2] === 'off') { await db.batch([db.prepare(`UPDATE bc_meta SET v='0', u=? WHERE k='on'`).bind(t), auditStmt(R, 'bc_off', M.company_id || '')]); M.on = '0'; return J(st()); }
  return NF();
}
async function bcApi(R) {
  const db = R.db, M = {}; ((await db.prepare(`SELECT k, v FROM bc_meta WHERE k IN ('on','company_id','gen','seq','base_v','acl_v','fmt','min_cur')`).all()).results || []).forEach(x => M[x.k] = x.v);
  if (M.on !== '1') return NF();
  const co = String((R.env && R.env.SD_COMPANY) || ''); if (!co || !M.company_id || M.company_id !== co) return E('회사 설정이 맞지 않아 열 수 없습니다. 관리자에게 문의해 주세요.', 503);
  if (!/^\d+$/.test(M.gen || '') || !/^\d+$/.test(M.seq || '')) return E('바차트 저장 설정이 끝나지 않았습니다. 관리자에게 문의해 주세요.', 503);
  // 시험 수입 시작 시 확인한 회사·사용자·세대와 현재 요청이 일치해야 한다.
  const ctx=R.m==='GET'?R.url.searchParams.get('ctx'):R.body?.ctx;
  if(ctx!=null && (ctx!==JSON.stringify([co,R.me.id,+M.gen]) || !R.me.mk))
    return E('사용자 또는 회사가 바뀌었습니다. 상태를 다시 확인해 주세요.',409);
  if (R.path[1] === 'state' && R.m === 'GET') return J({ ok: true, gen: +M.gen || 0, seq: +M.seq || 0, base_v: +M.base_v || 0, acl_v: +M.acl_v || 0, fmt: +M.fmt || 0, min_cur: +M.min_cur || 0 });
  const P = await bcPerm(db, R.me);
  if (R.path[1] === 'save' && R.m === 'POST') return bcSave(R, M, P);
  if (R.path[1] === 'pull' && R.m === 'GET') return bcPull(R, M, P);
  if (R.path[1] === 'full' && R.m === 'GET') return bcFull(R, M, P);
  if (R.path[1] === 'rows' && R.m === 'POST') return bcRows(R, M, P);
  if (R.path[1] === 'pub' && R.m === 'POST') return bcPub(R, M);
  if (R.path[1] === 'base' && R.m === 'GET') return bcBase(R, M, P);
  return NF();
}
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const J = (o, st = 200, extra) => new Response(JSON.stringify(o), { status: st, headers: Object.assign({}, H, extra || {}) });
const E = (msg, st = 400) => J({ ok: false, err: msg }, st);
const NF = () => E('찾을 수 없습니다.', 404);

export async function onRequest(ctx) {
  try { return await handle(ctx.request, ctx.env || {}, ctx); }
  catch (e) { try { console.error('garrula', e && e.stack || e); } catch (x) { } return E('서버 오류가 났습니다. 잠시 후 다시 시도해 주세요.', 500); }
}

async function handle(req, env, ctx) {
  const url = new URL(req.url), path = url.pathname.replace(/^\/api\/g\/?/, '').split('/').filter(Boolean).map(decodeURIComponent), m = req.method;
  const db = env.GDB;
  if (!db) return path[0] === 'cfg' ? J({ ok: true, on: false }) : E('서버가 연결되지 않았습니다.', 503);
  await schema(db);
  if (path[0] === 'px' && path.length === 1) return mkPx(req, db);   // 3.97.0 방문 집계(다른 사이트에서 오는 수집 — 로그인 · 위조 방지 머리글 없이, 합계만)
  if (!G.ok && path[0] === 'bc') return NF();
  const R = { req, env, ctx, db, url, path, m, ip: '', ua: str(req.headers.get('User-Agent') || '', 160) };
  const salt = await db.prepare(`SELECT v FROM meta WHERE k='ipsalt'`).first();
  R.ip = await sha((salt ? salt.v : '') + (req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || ''));
  if (m !== 'GET' && m !== 'HEAD') {   // 요청 위조 방지: 같은 주소 + 표시 머리글 + JSON
    if (req.headers.get('X-G') !== '1') return E('허용되지 않은 요청입니다.', 403);
    const o = req.headers.get('Origin'); if (!o || o !== url.origin) return E('허용되지 않은 요청입니다.', 403);
    const ct = req.headers.get('Content-Type') || ''; if (m !== 'DELETE' && !/^application\/json/i.test(ct)) return E('허용되지 않은 요청입니다.', 415);
    const big = path[0] === 'gw' && path[1] === 'files' && (path.length === 2 || (path.length === 4 && path[3] === 'part')) && /(?:^|;\s*)gs=[0-9a-f]{64}/.test(req.headers.get('Cookie') || '');   // 판 12: 첨부 올리기만 큰 요청 허용(로그인 쿠키가 있을 때)
    const mid = path[0] === 'crew' && ['pairs', 'plan', 'alerts', 'pool'].includes(path[1]) && path.length === 2;   // 판 23: 자동 편성 묶음 올리기(페어링 300줄 · 배정 600줄)
    const t = m === 'DELETE' ? '' : await req.text(); if (t.length > (big ? 2100000 : path[0]==='admin' && path[1]==='lang' && m==='POST' ? LANG_BYTES : mid ? 700000 : 65536)) return E('요청이 너무 큽니다.', 413);
    if (path[0] === 'bc') R.blen = enc.encode(t).length;   // 판 34: 바차트 저장은 본문 바이트로 한도(60,000)
    try { R.body = t ? JSON.parse(t) : {}; } catch (e) { return E('요청 형식이 올바르지 않습니다.'); }
    if (!R.body || typeof R.body !== 'object' || Array.isArray(R.body)) R.body = {};
  }
  const p0 = path[0] || '';
  if (p0 === 'cfg' && m === 'GET') { const c = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE bot=0 AND del=0`).first(); const dd = await db.prepare(`SELECT v FROM settings WHERE k='demo_door'`).first(); const sn = await sysNtc(db); return J(Object.assign({ ok: true, on: true, setup: !(c && c.n), ver: VER, rec: recKey(env) ? 1 : 0, push: pushKey(env) ? 1 : 0, demo: dd && dd.v === '0' ? 0 : 1 }, sn ? { ntc: sn } : {})); }   // 3.90.1 E8-⑤ 계획 정지 · 장애 공지(로그인 전에도 보임)   /* 판 25: demo = 이 기기 시연 계정(메이커)으로 들어가기를 허용하는지(관리자가 끌 수 있음) */
  if (p0 === 'setup' && m === 'POST') return setup(R);
  if (p0 === 'login' && m === 'POST') return login(R);
  if (p0 === 'recover' && m === 'POST') return recover(R);
  if (p0 === 'xs' && m === 'POST' && path.length === 2) return ctrExt(R);   // E5(3.146.0): 회사 밖 상대방 서명 — 로그인 없이 링크 + 확인 코드로만   // 3.44.3: 관리자 복구(Cloudflare 비밀값 G_RECOVERY)
  R.me = await session(R);
  if (p0 === 'logout' && m === 'POST') { if (R.th) await db.batch([db.prepare(`DELETE FROM sessions WHERE th=?`).bind(R.th), db.prepare(`DELETE FROM push_subs WHERE sth=?`).bind(R.th)]);   /* 4차: 로그아웃한 기기는 알림도 끊음 */ if (R.me) await db.prepare(`UPDATE users SET seen=0 WHERE id=?`).bind(R.me.id).run(); return J({ ok: true }, 200, { 'X-Demo-Cookie': cookie('', 0) }); }
  if (!R.me) return E('로그인이 필요합니다.', 401);
  if (p0 === 'me' && m === 'GET') return J({ ok: true, me: pub(R.me, true) });
  if (p0 === 'pw' && m === 'POST') return chPw(R);
  if (R.me.must_change) return E('먼저 비밀번호를 바꿔 주세요.', 403);
  if (p0 === 'me' && path[1] === 'profile' && m === 'POST') {   // 본인 연락처만(이름 · 부서 · 권한은 관리자)
    const b = R.body; await db.batch([db.prepare(`UPDATE users SET email=?, tel=?, mob=?, mob_open=?, u=? WHERE id=?`).bind(str(b.email, 80), str(b.tel, 30), str(b.mob, 30), b.mob_open ? 1 : 0, now(), R.me.id), bump(db)]); return J({ ok: true });
  }
  if (p0 === 'me' && path[1] === 'status' && m === 'POST') { const st = STATUS.includes(R.body.st) ? R.body.st : ''; await db.batch([db.prepare(`UPDATE users SET st=?, st_txt=?, u=? WHERE id=?`).bind(st, str(R.body.txt, 40), now(), R.me.id), bump(db)]); return J({ ok: true }); }
  if (p0 === 'emoji') {
    if (!path[1] && m === 'GET') return J({ ok: true, emoji: (await db.prepare(`SELECT id, nm, img, by_uid FROM emoji WHERE del=0 ORDER BY nm`).all()).results || [] });
    if (!path[1] && m === 'POST') return emojiNew(R);
    if (path[1] && path[2] === 'del' && m === 'POST') { const e = await db.prepare(`SELECT * FROM emoji WHERE id=? AND del=0`).bind(path[1]).first(); if (!e) return NF(); if (e.by_uid !== R.me.id && R.me.role !== 'A') return E('만든 사람이나 관리자만 지울 수 있습니다.', 403); await db.batch([db.prepare(`UPDATE emoji SET del=1, nm=?, t=? WHERE id=?`).bind('~' + e.id, now(), e.id), bump(db)]); return J({ ok: true }); }
  }
  // 시연을 시작한 관리자의 빈 본부는 시연 부서 채널에만 보완한다. 인사 정보는 저장하지 않는다.
  if (R.me.role==='A' && R.me.dept && !R.me.hq && ['sync','chans','msgs','mentions','saved','search'].includes(p0)) {
    const d = await db.prepare(`SELECT d.hq FROM depts d JOIN ch_mem m ON m.ch='demo_dm1' AND m.uid=? AND m.mem=1
      WHERE d.nm=? AND d.demo=1 AND d.del=0 AND NOT EXISTS
        (SELECT 1 FROM msgs WHERE ch='h:'||d.hq AND demo=0 AND uid<>?)`).bind(R.me.id,R.me.dept,R.me.id).first();
    if (d?.hq) R.me.demoHQ = d.hq;
  }
  if (p0 === 'mentions' && m === 'GET') return listView(R, 'ment');
  if (p0 === 'saved' && m === 'GET') return listView(R, 'saved');
  if (p0 === 'sessions' && path[1] === 'clear' && m === 'POST') { await db.batch([db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(R.me.id, R.th), db.prepare(`DELETE FROM push_subs WHERE uid=? AND (sth IS NULL OR sth<>?)`).bind(R.me.id, R.th)]); return J({ ok: true }); }
  if (p0 === 'me' && path[1] === 'away' && m === 'POST') { await db.prepare(`UPDATE users SET seen=0 WHERE id=?`).bind(R.me.id).run(); return J({ ok: true }); }   // 4차: 앱을 닫거나 가릴 때 화면이 알림 — 「보고 있는 중」 표시를 바로 내려 그 뒤의 글이 푸시로 가게(다른 기기가 켜져 있으면 그 기기의 다음 동기화가 다시 올림)
  if (p0 === 'push') return pushApi(R);
  if (p0 === 'tfa') return tfApi(R);   // 3.91.0 2단계 인증(내 계정)
  if (p0 === 'acl') return aclApi(R);   // 판 8: 권한
  if (p0 === 'hr') return hrApi(R);   // 판 9: 인사
  if (p0 === 'wk') return wkApi(R);   // 판 10: 근무 기록 · 달 마감
  if (p0 === 'crew') return crewApi(R);   // 판 11: 승무원 배정
  if (p0 === 'gw') return gwApi(R);   // 판 12: 그룹웨어 문서
  if (p0 === 'pay') return payApi(R);
  if (p0 === 'admin' && path[1] === 'bc' && (m === 'GET' ? path.length === 2 : path.length === 3)) return bcAdm(R);   // 2단계: 메이커 켜기 · 끄기
  if (p0 === 'bc') return bcApi(R);   // 판 34: 바차트 서버 저장(1단계 — 기능 꺼짐)
  if (p0 === 'pd') return pdApi(R);   // 3.68.0 승무원 퍼듐   // 판 13: 급여 확정
  if (p0 === 'doc') return docApi(R);   // 판 14: 문서 공간
  if (p0 === 'res') return resApi(R);   // 판 15: 자원 예약
  if (p0 === 'mk') return mkApi(R);   // 3.95.0 D2 홍보 · 마케팅
  if (p0 === 'ctr') return ctrApi(R);   // 판 16: 계약 · 전자서명
  if (p0 === 'sv') return svApi(R);   // 판 18: 설문
  if (p0 === 'cert') return certApi(R);   // 판 18: 제증명
  if (p0 === 'trn') return trnApi(R);   // 판 18: 교육 관리대장   // 판 18: 제증명   // 판 18: 설문
  if (p0 === 'brd') return brdApi(R);   // 판 18: 게시판   // 판 16: 계약 · 전자서명
  if (p0 === 'sync' && m === 'GET') return sync(R);
  if (p0 === 'chans') {
    if (!path[1] && m === 'POST') return chNew(R);
    if (path[1] && path[2] === 'msgs' && m === 'GET') return hist(R, path[1]);
    if (path[1] && m === 'POST' && ['join', 'leave', 'invite', 'read', 'mute'].includes(path[2])) return chAct(R, path[1], path[2]);
    if (path[1] && path[2] === 'pins' && m === 'GET') { const ci = await chInfo(R, path[1]); if (!ci.read) return NF(); const rows = (await db.prepare(`SELECT m.* FROM pins p JOIN msgs m ON m.id=p.msg WHERE p.ch=? AND m.del=0 ORDER BY p.t DESC`).bind(path[1]).all()).results || []; return J({ ok: true, msgs: rows.map(r => msgOut(r)) }); }
  }
  if (p0 === 'dm' && m === 'POST') return dmOpen(R);
  if (p0 === 'msgs') {
    if (!path[1] && m === 'POST') return post(R);
    if (path[1] && !path[2] && (m === 'PATCH' || m === 'DELETE')) return edit(R, path[1]);
    if (path[1] && path[2] === 'react' && m === 'POST') return react(R, path[1]);
    if (path[1] && (path[2] === 'pin' || path[2] === 'save') && m === 'POST') return pinSave(R, path[1], path[2]);
  }
  if (p0 === 'org' && path[1] === 'pool' && m === 'GET') {   // 3.51.0: 조직도의 가상 승무원(명부 전용 계정) — 팀 · 파트별 인원, 팀을 펼칠 때 그 팀 사람만(최대 600명)
    const dp = orgNm(str(R.url.searchParams.get('dept'), 40));
    if (!dp) { const counts = ((await R.db.prepare(`SELECT dept, part, COUNT(*) AS n FROM users WHERE demo=2 AND del=0 GROUP BY dept, part`).all()).results || []); return J({ ok: true, counts, pl: await orgPlead(R.db, counts) }); }   // 3.67.0: 파트장(지정 · 없으면 선임 자동)
    const rows = ((await R.db.prepare(`SELECT u.id, u.nm, u.ttl, u.part, e.eno, e.base, e.st FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.demo=2 AND u.del=0 AND u.dept=? ORDER BY u.part, e.eno LIMIT 601`).bind(dp).all()).results || []);
    return J({ ok: true, more: rows.length > 600 ? 1 : 0, rows: rows.slice(0, 600).map(x => ({ id: x.id, nm: x.nm, ttl: x.ttl || '', part: x.part || '', eno: x.eno || '', base: x.base || '', st: x.st || 'on' })) });
  }
  if (p0 === 'card' && m === 'POST') return card(R);
  if (p0 === 'apv') return apvApi(R);   // 3차: 결재
  if (p0 === 'adsb' && m === 'GET') return adsbGet(R);   // 3.144.2 자사기 위치 — 편명(호출부호) 묶음 조회, 무료 자료원 차례로 조회(키 없음)
  if (p0 === 'ui' && !path[1]) {   // 3.142.0 홈 꾸미기 — 사람마다 저장(settings 'ui:<사용자>', 4KB까지)
    const k = 'ui:' + R.me.id;
    if (m === 'GET') { const r = await R.db.prepare(`SELECT v FROM settings WHERE k=?`).bind(k).first(); return J({ ok: true, v: jp(r && r.v, null) }); }
    if (m === 'POST' && R.body?.uid!=null && R.body.uid!==R.me.id) return E('계정이 변경되었습니다.',409);
    if (m === 'POST') { const b = R.body || {}, v = b.v && typeof b.v === 'object' && !Array.isArray(b.v) ? JSON.stringify(b.v) : ''; if (!v || v.length > 4000) return E('저장할 설정이 없거나 너무 깁니다.'); await R.db.prepare(`INSERT INTO settings(k, v, u) VALUES(?, ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(k, v, now()).run(); return J({ ok: true }); }
  }
  if (p0 === 'lang' && m === 'GET') return langGet(R);   // 3.141.0 G4 사용자 추가 언어 — 목록 · 문구표(로그인한 사람 누구나 읽음, 고치기는 관리자)
  if (p0 === 'admin') { if (R.me.role !== 'A') { if (path[1] === 'forms' && R.me.role !== 'V' && await gwFmAdm(R.db, R.me.id)) return apvAdminForms(R); return NF(); } return admin(R); }   // 3.57.0 양식 관리 담당(관리자가 지정)
  return NF();
}

/* ── 세션 ── */
function cookie(tok, keep) { return tok ? `gs=${tok}; Path=/api/g; HttpOnly; Secure; SameSite=Lax${keep ? `; Max-Age=${Math.floor(KEEP / 1000)}` : ''}` : `gs=; Path=/api/g; HttpOnly; Secure; SameSite=Lax; Max-Age=0`; }
function getCookie(req) { const c = req.headers.get('Cookie') || '', mm = /(?:^|;\s*)gs=([0-9a-f]{64})(?:;|$)/.exec(c); return mm ? mm[1] : ''; }
async function session(R) {
  const tok = getCookie(R.req); if (!tok) return null;
  const th = await sha(tok), t = now();
  const s = await R.db.prepare(`SELECT s.th, s.exp, s.abs_exp, s.u AS su, u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.th=?`).bind(th).first();
  if (!s) return null;
  if (s.exp < t || s.abs_exp < t || s.del || s.bot) { await R.db.prepare(`DELETE FROM sessions WHERE th=?`).bind(th).run(); return null; }
  if (t - s.su > TOUCH) await R.db.prepare(`UPDATE sessions SET exp=?, u=? WHERE th=?`).bind(Math.min(t + IDLE, s.abs_exp), t, th).run();
  R.th = th; return s;
}
async function newSession(R, uid, keep) {
  const tok = hex(rnd(32)), t = now();
  await R.db.prepare(`INSERT INTO sessions(th, uid, exp, abs_exp, keep, ua, ip_h, t, u) VALUES(?,?,?,?,?,?,?,?,?)`).bind(await sha(tok), uid, Math.min(t + IDLE, t + (keep ? KEEP : NOKEEP)), t + (keep ? KEEP : NOKEEP), keep ? 1 : 0, R.ua, R.ip, t, t).run();
  return cookie(tok, keep);
}
const auditStmt = (R, act, tgt, uid) => R.db.prepare(`INSERT INTO audit(t, uid, act, tgt, ip_h, ua) VALUES(?,?,?,?,?,?)`).bind(now(), N(uid || (R.me && R.me.id) || ''), act, str(tgt || '', 200), R.ip, R.ua);
const audit = (...a) => auditStmt(...a).run();
function pub(u, self) { const o = { id: u.id, nm: u.nm, dept: u.dept || '', hq: u.hq || '', part: u.part || '', ttl: u.ttl || '', stn: u.stn || '', role: u.role, bot: u.bot ? 1 : 0, email: u.email || '', tel: u.tel || '', mob: u.mob_open || self ? u.mob || '' : '', st: u.st || '', stt: u.st_txt || '', inv: u.pw_hash || u.bot ? 0 : 1 }; if (self) { o.lid = u.lid; o.must_change = u.must_change ? 1 : 0; o.mob_open = u.mob_open ? 1 : 0; if (u.mk) o.mk = 1; o.rev = u.role === 'A' || u.rev ? 1 : 0; o.pg = u.role === 'A' || u.pg == null || u.pg === '' ? null : u.pg; } return o; }
/* 판 25: 사용 화면 목록 — 영문 소문자 화면 이름을 쉼표로(없음 · 빈 값 = 전체). 맞지 않으면 false */
const PG_KEYS = ['todo', 'msg', 'dash', 'sis', 'prm', 'entry', 'fare', 'gpl', 'net', 'slot', 'mkt', 'sup', 'chart', 'stn', 'srp', 'skp', 'rtk', 'sft', 'kpi', 'bud', 'live', 'sched', 'fleet', 'cfg', 'itg', 'adm'];   // 판 25.1(W500-04): 사이트 화면(core.js PGN)과 같은 목록 — 시험이 대조
const pgNorm = v => { if (v == null || v === '') return null; const L = String(v).split(',').map(x => x.trim()).filter(Boolean); if (!L.length) return null; if (L.length > 60 || L.some(x => !PG_KEYS.includes(x))) return false; return [...new Set(L)].join(','); };
/* 판 25.1(W500-02): 다음 SD 번호 — 지운 계정의 번호도 다시 쓰지 않으므로 모든 계정 기준 최댓값 + 1 */
async function nextLid(db) { const r = ((await db.prepare(`SELECT lid FROM users WHERE lid LIKE 'SD%'`).all()).results || []); let mx = 0; for (const x of r) { const m = /^SD(\d{1,9})$/i.exec(x.lid || ''); if (m) mx = Math.max(mx, +m[1]); } return 'SD' + String(mx + 1).padStart(4, '0'); }
function pwBad(pw, lid) { if (typeof pw !== 'string' || pw.length < 8) return '비밀번호는 8자 이상으로 지정해 주세요.'; if (pw.length > 200) return '비밀번호가 너무 깁니다.'; const l = pw.toLowerCase(); if (lid && l === String(lid).toLowerCase()) return 'ID와 같은 비밀번호는 쓸 수 없습니다.'; if (COMMON.includes(l)) return '너무 흔한 비밀번호입니다. 다른 비밀번호로 지정해 주세요.'; return ''; }
async function setPw(pw) { const salt = hex(rnd(16)); return { salt, hash: await pwHash(pw, salt, PW_ITER), iter: PW_ITER }; }
const lidOk = s => /^[A-Za-z0-9._-]{1,30}$/.test(s);
/* W541-11: 지정 ID는 자르기 전 원래 길이로 검사(31자 이상은 30자로 잘라 저장하지 않고 거절) */
const lidRaw = v => typeof v === 'string' ? v.trim().slice(0, 200) : '';
const bump = db => db.prepare(`UPDATE meta SET v=? WHERE k='cv'`).bind(String(now()) + hex(rnd(2)));

async function setup(R) {
  const b = R.body, lid = lidRaw(b.lid), nm = str(b.nm, 40), dept = str(b.dept, 40) || '영업기획팀';
  if (!lidOk(lid)) return E('ID는 영문 · 숫자 · . _ - 로 30자 이내로 지정해 주세요.'); if (!nm) return E('이름을 입력해 주세요.');
  const bad = pwBad(b.pw, lid); if (bad) return E(bad);
  const P = await setPw(b.pw), id = rid('u'), t = now();
  const r = await R.db.prepare(`INSERT INTO users(id, lid, nm, dept, role, mk, pw_salt, pw_hash, pw_iter, must_change, ct, u) SELECT ?,?,?,?,'A',1,?,?,?,0,?,? WHERE NOT EXISTS (SELECT 1 FROM users WHERE bot=0 AND del=0)`).bind(id, lid, nm, dept, P.salt, P.hash, P.iter, t, t).run();
  if (!r.meta || !r.meta.changes) return E('이미 관리자가 있습니다. 로그인해 주세요.', 409);
  await bump(R.db).run(); await audit(R, 'setup', lid, id);
  const ck = await newSession(R, id, !!b.keep);
  const u = await R.db.prepare(`SELECT * FROM users WHERE id=?`).bind(id).first();
  return J({ ok: true, me: pub(u, true) }, 200, { 'X-Demo-Cookie': ck });
}
/* 3.44.3: 관리자 복구 — 서버 비밀값 G_RECOVERY(16자 이상, Cloudflare 화면에서 사용자가 직접 넣음)를 아는 사람만.
   그 ID를 관리자로 되살리고(없으면 새로 만듦 · 지워졌으면 되살림 · 권한을 관리자로) 새 비밀번호를 정함. 그 ID의 모든 세션은 끊음.
   틀리면 같은 접속지 3회 10분 · 5회 1시간 잠금, 전체 1시간 20회 틀리면 모두 1시간 잠금. 비밀값이 없으면 503 */
const REC_MIN = 16, REC_MAX = 200;
function recKey(env) { const v = typeof env.G_RECOVERY === 'string' ? env.G_RECOVERY.trim() : ''; return v.length >= REC_MIN && v.length <= REC_MAX ? v : ''; }   // 3.44.6(S45-03): 설정 · 제출 같은 규칙, 맞지 않으면 rec=0
async function recover(R) {
  const key = recKey(R.env), b = R.body, t = now(), ki = 'r:' + R.ip, kg = 'r:*';
  if (!key) return E('복구 키가 서버에 설정되지 않았거나 지정한 길이 조건(16 ~ 200자)을 충족하지 않습니다(Cloudflare의 G_RECOVERY).', 503);
  const L = (await R.db.prepare(`SELECT k, n, until, first FROM auth_fail WHERE k IN (?, ?)`).bind(ki, kg).all()).results || [];
  const lk = L.find(x => x.until > t); if (lk) return J({ ok: false, err: `잠시 후 다시 시도해 주세요(${Math.ceil((lk.until - t) / 60000)}분).`, wait: Math.ceil((lk.until - t) / 1000) }, 429);
  const gv = typeof b.key === 'string' ? b.key.trim() : '', given = gv.length <= REC_MAX ? gv : '';   // 3.44.6(S45-03): 설정과 같은 규칙(앞뒤 공백 제거 · 200자까지) — 넘으면 틀린 키
  if (!given || !same(await sha('grk|' + given), await sha('grk|' + key))) {
    /* 3.44.6(S45-04): 실패 수 · 시간 창 · 잠금을 문장 하나(UPSERT)로 DB에서 계산 — 동시에 틀려도 수가 빠지지 않음. SET 식은 모두 바뀌기 전 값 기준 */
    await R.db.batch([
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET n = auth_fail.n + 1,
        until = CASE WHEN auth_fail.n + 1 >= 5 THEN ?2 + 3600000 WHEN auth_fail.n + 1 >= 3 THEN ?2 + 600000 ELSE 0 END`).bind(ki, t),
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET
        n = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.n + 1 ELSE 1 END,
        first = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.first ELSE ?2 END,
        until = CASE WHEN ?2 - auth_fail.first < 3600000 AND auth_fail.n + 1 >= 20 THEN ?2 + 3600000 ELSE 0 END`).bind(kg, t)
    ]);
    await audit(R, 'recover_fail', str(b.lid, 30)); return E('복구 키가 일치하지 않습니다.', 401);
  }
  const lid = lidRaw(b.lid); if (!lidOk(lid)) return E('관리자 ID는 영문 · 숫자 · . _ - 로 30자 이내로 지정해 주세요.');
  const bad = pwBad(b.pw, lid); if (bad) return E(bad);
  await R.db.prepare(`DELETE FROM auth_fail WHERE k IN (?, ?)`).bind(ki, 'u:' + lid.toLowerCase()).run();
  const P = await setPw(b.pw), x = await R.db.prepare(`SELECT * FROM users WHERE lower(lid)=lower(?) AND bot=0`).bind(lid).first();
  if (x) await R.db.batch([R.db.prepare(`UPDATE users SET del=0, role='A', pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, tf_on=0, tf_sec='', tf_tmp='', tf_rc='', u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, t, x.id), R.db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), R.db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id), bump(R.db)]);
  else await R.db.batch([R.db.prepare(`INSERT INTO users(id, lid, nm, dept, role, pw_salt, pw_hash, pw_iter, must_change, ct, u) VALUES(?,?,?,?,'A',?,?,?,0,?,?)`).bind(rid('u'), lid, str(b.nm, 40) || lid, '영업기획팀', P.salt, P.hash, P.iter, t, t), bump(R.db)]);
  await audit(R, 'recover', lid);
  return J({ ok: true, lid: x ? x.lid : lid, nm: x ? x.nm : (str(b.nm, 40) || lid), made: x ? 0 : 1 });
}
function lockFor(n) { return n >= 20 ? 3600e3 : n >= 10 ? 300e3 : n >= 5 ? 30e3 : 0; }
/* ── 3.91.0 E8-② 2단계 인증(TOTP, RFC 6238: 30초 · 6자리 · SHA-1) + 복구 코드 8개(해시만 저장, 한 번 쓰면 지움) ── */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32e = u8 => { let bits = 0, v = 0, o = ''; for (const x of u8) { v = (v << 8) | x; bits += 8; while (bits >= 5) { o += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) o += B32[(v << (5 - bits)) & 31]; return o; };
const b32d = s => { const o = []; let bits = 0, v = 0; for (const ch of String(s || '').toUpperCase().replace(/[^A-Z2-7]/g, '')) { v = (v << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { o.push((v >>> (bits - 8)) & 255); bits -= 8; } } return new Uint8Array(o); };
async function totp(sec, step) { const k = await crypto.subtle.importKey('raw', b32d(sec), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), m = new Uint8Array(8); let x = step; for (let i = 7; i >= 0; i--) { m[i] = x & 255; x = Math.floor(x / 256); } const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, m)), o = h[19] & 15; return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0'); }
async function tfMatch(sec, code, ls) { const st = Math.floor(now() / 30e3); for (const d of [0, -1, 1]) { const s1 = st + d; if (s1 > (ls || 0) && await totp(sec, s1) === code) return s1; } return 0; }
/* 로그인 · 끄기 때 확인 → 'totp' | 'rc' | null. 같은 코드는 다시 못 씀(tf_ls) */
async function tfCheck(db, u, code) {
  if (/^\d{6}$/.test(code)) { const s1 = await tfMatch(u.tf_sec, code, u.tf_ls); if (!s1) return null; const r = await db.prepare(`UPDATE users SET tf_ls=? WHERE id=? AND tf_ls<?`).bind(s1, u.id, s1).run(); return r.meta && r.meta.changes ? 'totp' : null; }
  const L = jp(u.tf_rc, []), h = await sha('tfrc|' + code.toUpperCase().replace(/-/g, '')), i = L.indexOf(h); if (i < 0) return null;
  const r = await db.prepare(`UPDATE users SET tf_rc=? WHERE id=? AND tf_rc=?`).bind(JSON.stringify(L.filter((_, j) => j !== i)), u.id, u.tf_rc).run(); return r.meta && r.meta.changes ? 'rc' : null; }
const tfCodes = () => Array.from({ length: 8 }, () => { const b = crypto.getRandomValues(new Uint8Array(10)); const a = Array.from(b, x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); return a.slice(0, 5) + '-' + a.slice(5); });
async function tfApi(R) {
  const db = R.db, u = R.me, p = R.path, m = R.m, b = R.body || {};
  if (!p[1] && m === 'GET') return J({ ok: true, on: u.tf_on ? 1 : 0, rc: u.tf_on ? jp(u.tf_rc, []).length : 0, need: u.role === 'A' || !!u.mk || aclAll(await aclOf(db, u, 'pay'), 4) ? 1 : 0 });
  if (m !== 'POST') return NF();
  const pwOk = async () => same(await pwHash(typeof b.pw === 'string' ? b.pw.slice(0, 200) : '', u.pw_salt, u.pw_iter), u.pw_hash);
  if (p[1] === 'setup') { if (u.tf_on) return E('이미 켜져 있습니다.'); if (!(await pwOk())) return E('비밀번호가 일치하지 않습니다.', 400); const sec = b32e(crypto.getRandomValues(new Uint8Array(20))); await db.prepare(`UPDATE users SET tf_tmp=? WHERE id=?`).bind(sec, u.id).run();
    const iss = 'SkyDesk Works', lbl = encodeURIComponent(iss + ':' + (u.lid || u.nm)); return J({ ok: true, sec, uri: `otpauth://totp/${lbl}?secret=${sec}&issuer=${encodeURIComponent(iss)}&algorithm=SHA1&digits=6&period=30` }); }
  if (p[1] === 'on') { const r = await db.prepare(`SELECT tf_tmp FROM users WHERE id=?`).bind(u.id).first(), sec = r && r.tf_tmp; if (!sec) return E('먼저 「설정 시작」을 눌러 주세요.'); const code = str(b.code, 10).replace(/\s/g, '');
    const s1 = /^\d{6}$/.test(code) ? await tfMatch(sec, code, 0) : 0; if (!s1) return E('입력한 인증 코드가 일치하지 않습니다. 앱의 시각이 맞는지도 확인해 주세요.');
    const C = tfCodes(), H = []; for (const c of C) H.push(await sha('tfrc|' + c.replace('-', ''))); await db.prepare(`UPDATE users SET tf_on=1, tf_sec=?, tf_tmp='', tf_ls=?, tf_rc=?, u=? WHERE id=?`).bind(sec, s1, JSON.stringify(H), now(), u.id).run(); await audit(R, 'tf_on', u.lid); return J({ ok: true, rc: C }); }
  if (p[1] === 'off' || p[1] === 'rc') { if (!u.tf_on) return E('켜져 있지 않습니다.'); if (!(await pwOk())) return E('비밀번호가 일치하지 않습니다.', 400); const v = await tfCheck(db, u, str(b.code, 20).replace(/[\s-]/g, '')); if (!v) return E('입력한 인증 코드가 일치하지 않습니다.');
    if (p[1] === 'off') { await db.prepare(`UPDATE users SET tf_on=0, tf_sec='', tf_tmp='', tf_rc='', u=? WHERE id=?`).bind(now(), u.id).run(); await audit(R, 'tf_off', u.lid); return J({ ok: true }); }
    const C = tfCodes(), H = []; for (const c of C) H.push(await sha('tfrc|' + c.replace('-', ''))); await db.prepare(`UPDATE users SET tf_rc=? WHERE id=?`).bind(JSON.stringify(H), u.id).run(); await audit(R, 'tf_rc_new', u.lid); return J({ ok: true, rc: C }); }
  return NF();
}
async function login(R) {
  const b = R.body, lid = str(b.lid, 30), pw = typeof b.pw === 'string' ? b.pw.slice(0, 200) : '', t = now(), ka = 'u:' + lid.toLowerCase(), ki = 'i:' + R.ip;
  const L = (await R.db.prepare(`SELECT k, n, until, first FROM auth_fail WHERE k IN (?, ?)`).bind(ka, ki).all()).results || [];
  const lk = L.find(x => x.until > t); if (lk) return J({ ok: false, err: `잠시 후 다시 시도해 주세요(${Math.ceil((lk.until - t) / 1000)}초).`, wait: Math.ceil((lk.until - t) / 1000) }, 429);
  let u = lid ? await R.db.prepare(`SELECT * FROM users WHERE lower(lid)=lower(?) AND del=0 AND bot=0`).bind(lid).first() : null;
  if (!u && /^(1|메이커|maker)$/i.test(lid)) u = await R.db.prepare(`SELECT * FROM users WHERE mk=1 AND del=0 AND bot=0 ORDER BY ct, id LIMIT 1`).first();   // 판 26: 「메이커」(ID 1)로 들어오면 메이커 계정(최상위 관리자) — 비밀번호는 그 계정의 서버 비밀번호
  const h = await pwHash(pw, u ? u.pw_salt : 'garrula-dummy-salt-000000000000', u ? u.pw_iter : PW_ITER);
  if (!u || !same(h, u.pw_hash)) {
    const A = L.find(x => x.k === ka), I = L.find(x => x.k === ki), na = (A ? A.n : 0) + 1, ifr = I && t - I.first < 600e3 ? I.first : t, ni = I && t - I.first < 600e3 ? I.n + 1 : 1;
    await R.db.batch([
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until, first=excluded.first`).bind(ka, na, t + lockFor(na), A ? A.first : t),
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until, first=excluded.first`).bind(ki, ni, ni >= 30 ? t + 600e3 : 0, ifr)
    ]);
    await audit(R, lockFor(na) ? 'lock' : 'fail', lid, u ? u.id : '');
    return E('ID 또는 비밀번호가 일치하지 않습니다.', 401);
  }
  if (u.tf_on) {   // 3.91.0 2단계 인증: 비밀번호가 맞으면 인증 앱 코드(또는 복구 코드)를 한 번 더
    const code = typeof b.code === 'string' ? b.code.replace(/[\s-]/g, '').slice(0, 20) : '';
    if (!code) return J({ ok: false, need2fa: 1, err: '인증 앱의 6자리 코드를 입력해 주세요.' }, 401);
    const v = await tfCheck(R.db, u, code);
    if (!v) { const A = L.find(x => x.k === ka), na = (A ? A.n : 0) + 1; await R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until, first=excluded.first`).bind(ka, na, t + lockFor(na), A ? A.first : t).run(); await audit(R, 'tf_fail', u.lid, u.id); return J({ ok: false, need2fa: 1, err: '입력한 인증 코드가 일치하지 않습니다.' }, 401); }
    if (v === 'rc') await audit(R, 'tf_rc_use', u.lid, u.id);
  }
  await R.db.prepare(`DELETE FROM auth_fail WHERE k=?`).bind(ka).run();
  const ck = await newSession(R, u.id, !!b.keep); await audit(R, 'login', u.lid, u.id);
  return J({ ok: true, me: pub(u, true) }, 200, { 'X-Demo-Cookie': ck });
}
async function chPw(R) {
  const b = R.body, u = R.me, h = await pwHash(typeof b.old === 'string' ? b.old.slice(0, 200) : '', u.pw_salt, u.pw_iter);
  if (!same(h, u.pw_hash)) return E('현재 비밀번호가 일치하지 않습니다.', 400);
  const bad = pwBad(b.pw, u.lid); if (bad) return E(bad); if (b.pw === b.old) return E('현재와 다른 비밀번호를 지정해 주세요.');
  const P = await setPw(b.pw);
  await R.db.batch([R.db.prepare(`UPDATE users SET pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, now(), u.id), R.db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(u.id, R.th), R.db.prepare(`DELETE FROM push_subs WHERE uid=? AND (sth IS NULL OR sth<>?)`).bind(u.id, R.th)]);
  await audit(R, 'pw', u.lid); return J({ ok: true });
}

/* ── 채널 권한 ── */
const stnsOf = u => String(u.stn || '').split(/[,\s/;|·，、]+/).map(x => x.trim().toUpperCase()).filter(x => /^[A-Z]{3}$/.test(x));
function fixedOf(u) { if (u.demoHQ && !u.hq) u = { ...u, hq:u.demoHQ }; const f = ['all', 'ops', 'a:' + u.id]; if (u.hq) f.push('h:' + u.hq); if (u.dept && u.dept !== u.hq) f.push('d:' + u.dept);   /* 3차: a:<나> = 결재 알림(나만) · 본부 직속(부서 = 본부 이름)은 본부 채널 하나만 */ if (u.part) f.push(partKey(u.dept, u.part)); stnsOf(u).forEach(s => f.push('s:' + s)); return f; }
const PSEP = '›', partKey = (d, p) => 'p:' + (d || '') + PSEP + p, orgNm = s0 => String(s0 || '').split(PSEP).join('');   // 3.42.1: 파트 = 부서 + 파트(다른 부서의 같은 이름 파트를 나눔)
const isFixed = ch => ch === 'all' || ch === 'ops' || /^[dshpa]:/.test(ch);
async function chInfo(R, ch) {   // {read, write, kind, mem}
  const u = R.me;
  if (isFixed(ch)) { const mine = fixedOf(u).includes(ch); return { fixed: 1, read: mine, write: mine && !isApvCh(ch) && (ch === 'all' ? u.role === 'A' : u.role !== 'V'), kind: ch === 'all' || ch === 'ops' ? ch : isApvCh(ch) ? 'apv' : ch[0] === 'd' ? 'dept' : ch[0] === 'h' ? 'hq' : ch[0] === 'p' ? 'part' : 'stn', mem: mine }; }
  const c = await R.db.prepare(`SELECT c.id, c.kind, c.nm, cm.mem FROM channels c LEFT JOIN ch_mem cm ON cm.ch=c.id AND cm.uid=? WHERE c.id=? AND c.del=0`).bind(u.id, ch).first();
  if (!c) return { read: false, write: false };
  const mem = !!c.mem; return { read: mem || c.kind === 'pub', write: (mem || c.kind === 'pub') && u.role !== 'V', kind: c.kind, mem, nm: c.nm };
}
function myChWhere(u, alias) {   // (ch IN fixed OR ch IN 내가 멤버인 채널) — 바인드 값 함께 반환
  const f = fixedOf(u), col = (alias ? alias + '.' : '') + 'ch';
  return { sql: `(${col} IN (${f.map(() => '?').join(',')}) OR ${col} IN (SELECT ch FROM ch_mem WHERE uid=? AND mem=1))`, args: f.concat([u.id]) };
}
function msgOut(r, re) { return { id: r.id, ch: r.ch, uid: r.uid, p: r.parent || '', x: r.del ? '' : (r.body || ''), cd: r.del || !r.card ? null : JSON.parse(r.card), t: r.t, ev: r.ev, ed: r.edited ? 1 : 0, del: r.del ? 1 : 0, ment: r.del ? '' : (r.ment || ''), mo: r.del ? '' : (r.mord || ''), re: re || {} }; }
async function reactsFor(R, where, args) {
  const rs = (await R.db.prepare(`SELECT r.msg, r.uid, r.k FROM reacts r JOIN msgs m ON m.id=r.msg WHERE ${where}`).bind(...args).all()).results || [], out = {};
  for (const x of rs) { const o = out[x.msg] || (out[x.msg] = {}); (o[x.k] || (o[x.k] = [])).push(x.uid); }
  return out;
}

/* ── 동기화 ── */
async function sync(R) {
  const u = R.me, q = R.url.searchParams, ev = Math.max(0, parseInt(q.get('ev') || '0', 10) || 0), cv = q.get('cv') || '', open = q.get('open') || '';
  const out = { ok: true }, t = now(), idle = q.get('idle') === '1' ? 1 : 0;
  if (t - (u.seen || 0) > PRES_W || (u.idle || 0) !== idle) await R.db.prepare(`UPDATE users SET seen=?, idle=? WHERE id=?`).bind(t, idle, u.id).run();   // 접속 표시: 1분에 한 번만 기록
  out.on = await presence(R, t);
  await hrTick(R);   // 판 9: 효력일이 된 발령 반영(하루 한 번)
  try{await apvDelegTick(R)}catch{out.delegPending=1}   // 3.45.1(S60-02): 예정된 부재 위임의 시작 · 끝을 이 사람의 동기화 때 반영 — 새 카드(msgs) · 결재 숫자(cv가 올라 chanList)가 이 응답에 함께 나가도록 글을 읽기 전에
  const mx = await R.db.prepare(`SELECT COALESCE(MAX(ev), 0) AS e FROM msgs`).first(); out.ev = mx ? mx.e : 0;
  if (ev > 0 && out.ev > ev) {
    const W = myChWhere(u, 'm'); let sql = `m.ev>? AND ${W.sql}`, args = [ev].concat(W.args);
    if (open && !isFixed(open)) { const ci = await chInfo(R, open); if (ci.read && !ci.mem) { sql = `m.ev>? AND (${W.sql} OR m.ch=?)`; args = args.concat([open]); } }
    const rows = (await R.db.prepare(`SELECT m.* FROM msgs m WHERE ${sql} ORDER BY m.ev LIMIT 300`).bind(...args).all()).results || [];
    const re = await reactsFor(R, sql, args);
    out.msgs = rows.map(r => msgOut(r, re[r.id]));
    if (rows.length === 300) { out.more = 1; out.ev = rows[rows.length - 1].ev; }
  } else out.msgs = [];
  const cvr = await R.db.prepare(`SELECT v, EXISTS(SELECT 1 FROM meta WHERE k GLOB 'botact:*' AND CAST(v AS INTEGER)<=?) botDue, EXISTS(SELECT 1 FROM meta WHERE k GLOB 'fan:*' AND json_extract(v,'$[3]')<=?) fan FROM meta WHERE k='cv'`).bind(now(),now()).first(); out.cv = cvr ? cvr.v : '';
  if(cvr?.botDue)out.botDue=1;
  if (cvr && cvr.fan && pushKey(R.env)) out.fan = 1;
  if (cv !== out.cv) Object.assign(out, await chanList(R));
  return J(out);
}
/* 3.42: 접속 표시 — 최근 5분 안에 확인한 사람(1 = 접속 중, 2 = 자리 비움: 10분 넘게 움직임 없음 · 창을 내려 둠). 시연용 가상 직원은 정해진 모양 */
const PRES_W = 60e3, PRES_ON = 5 * 60e3;
async function presence(R, t) {
  /* 판 33(A6 0단계 · GPT DS-04): 최근 접속자와 시연 표시 대상(가상 직원)을 따로 조회 — OR 한 줄이면 users 전체를 훑음(가상 승무원 1,730명 포함, 동기화마다). 색인 users_seen · users_bot. W558-02(3.126.1): 가상 승무원(bot=1 · demo=2)은 seen이 있어도 제외 */
  const o = {}, a = (await R.db.prepare(`SELECT id, seen, idle, bot FROM users WHERE seen>? AND del=0 AND NOT (bot=1 AND demo=2)`).bind(t - PRES_ON).all()).results || [], b = (await R.db.prepare(`SELECT id, seen, idle, bot FROM users WHERE bot=1 AND demo=1 AND del=0`).all()).results || [], sn = new Set(a.map(x => x.id)), rs = a.concat(b.filter(x => !sn.has(x.id)));
  for (const x of rs) { if (x.bot) { const n = [...x.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5; if (n) o[x.id] = n === 1 ? 2 : 1; } else o[x.id] = x.idle ? 2 : 1; }
  return o;
}
async function chanList(R) {
  const u = R.me, db = R.db, f = fixedOf(u);
  const users = ((await db.prepare(`SELECT * FROM users WHERE del=0 AND demo<>2 ORDER BY dept, nm`).all()).results || []).map(x => { const o = pub(x); if (u.role === 'A') { o.lid = x.lid; if (x.mk) o.mk = 1; o.must_change = x.must_change ? 1 : 0; } return o; });
  const MU = {}; ((await db.prepare(`SELECT ch FROM ch_mem WHERE uid=? AND mute=1`).bind(u.id).all()).results || []).forEach(x => MU[x.ch] = 1);
  const W0 = myChWhere(u, 'p'), PN = {}; ((await db.prepare(`SELECT p.ch, p.msg FROM pins p JOIN msgs m ON m.id=p.msg WHERE m.del=0 AND ${W0.sql} ORDER BY p.t`).bind(...W0.args).all()).results || []).forEach(x => (PN[x.ch] || (PN[x.ch] = [])).push(x.msg));
  const cs = (await db.prepare(`SELECT c.id, c.nm, c.kind, c.topic, c.by_uid, c.demo, cm.mem, cm.last_read FROM channels c LEFT JOIN ch_mem cm ON cm.ch=c.id AND cm.uid=? WHERE c.del=0 AND (cm.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const mem = (await db.prepare(`SELECT x.ch, x.uid FROM ch_mem x JOIN channels c ON c.id=x.ch LEFT JOIN ch_mem me ON me.ch=c.id AND me.uid=? WHERE x.mem=1 AND c.del=0 AND (me.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const M = {}; mem.forEach(x => (M[x.ch] || (M[x.ch] = [])).push(x.uid));
  const W = myChWhere(u, 'm');
  const un = (await db.prepare(`SELECT m.ch, COUNT(*) AS n FROM msgs m LEFT JOIN ch_mem cm ON cm.ch=m.ch AND cm.uid=? WHERE m.del=0 AND m.parent IS NULL AND m.uid<>? AND m.t > COALESCE(cm.last_read, ?) AND ${W.sql} GROUP BY m.ch`).bind(u.id, u.id, u.ct || 0, ...W.args).all()).results || [];
  const last = (await db.prepare(`SELECT m.ch, MAX(m.t) AS t FROM msgs m WHERE m.del=0 AND ${W.sql} GROUP BY m.ch`).bind(...W.args).all()).results || [];
  const UN = {}, LT = {}; un.forEach(x => UN[x.ch] = x.n); last.forEach(x => LT[x.ch] = x.t);
  const chans = f.map(id => ({ id, nm: id === 'all' ? '전사 공지' : id === 'ops' ? '운항 상황' : isApvCh(id) ? '결재 알림' : id.slice(2).split(PSEP).pop(), k: id === 'all' || id === 'ops' ? id : isApvCh(id) ? 'apv' : id[0] === 'd' ? 'dept' : id[0] === 'h' ? 'hq' : id[0] === 'p' ? 'part' : 'stn', auto: 1, in: 1, ro: (id === 'all' && u.role !== 'A') || isApvCh(id) ? 1 : 0, un: UN[id] || 0, lt: LT[id] || 0, mute: MU[id] || 0, pins: PN[id] || [] }))
    .concat(cs.map(c => ({ id: c.id, nm: c.nm || '', k: c.kind, topic: c.topic || '', by: c.by_uid, in: c.mem ? 1 : 0, mem: M[c.id] || [], un: c.mem ? UN[c.id] || 0 : 0, lt: LT[c.id] || 0, demo: c.demo ? 1 : 0, mute: MU[c.id] || 0, pins: c.mem || c.kind === 'pub' ? PN[c.id] || [] : [] })));
  const dm = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo=1 AND del=0`).first();
  const depts = ((await db.prepare(`SELECT nm, hq, head, ord, area FROM depts WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(d => Object.assign(d, { area: d.area || '' }));
  const lk = await db.prepare(`SELECT v FROM settings WHERE k='links'`).first();
  const em = await db.prepare(`SELECT COUNT(*) AS n, COALESCE(MAX(t), 0) AS t FROM emoji`).first();
  return { me: pub(u, true), users, chans, depts, links: lk ? lk.v : '', emv: em ? em.n + ':' + em.t : '', demo: dm && dm.n ? 1 : 0, apv: { todo: await apvTodoN(R) } };
}
async function hist(R, ch) {
  const ci = await chInfo(R, ch); if (!ci.read) return NF();
  const before = parseInt(R.url.searchParams.get('before') || '0', 10) || 0;
  const sql = `m.ch=? AND m.t<?`, args = [ch, before || now() + 1e9];
  const rows = ((await R.db.prepare(`SELECT m.* FROM msgs m WHERE ${sql} ORDER BY m.t DESC LIMIT 200`).bind(...args).all()).results || []).reverse();
  if (!rows.length) return J({ ok: true, msgs: [] });
  /* 3.45.7(S66-02): 결재 알림 채널을 열 때, 이 쪽에 실린 열린 요청 카드가 지금도 유효한지 맞춰서 내보냄(처리할 수 없는 카드에 단추가 보이지 않게) */
  if (isApvCh(ch)) { try { const open = rows.filter(r => !r.del && r.card && r.card.indexOf('"st":"todo"') >= 0), fx = open.length ? await apvCardFix(R, open) : []; if (fx.length) { const M = {}; fx.forEach(x => M[x.id] = x.card); rows.forEach(r => { if (M[r.id]) r.card = M[r.id]; }); await bump(R.db).run(); } } catch (e) { } }
  const re = await reactsFor(R, `${sql} AND m.t>=?`, args.concat([rows[0].t]));
  return J({ ok: true, msgs: rows.map(r => msgOut(r, re[r.id])), more: rows.length === 200 ? 1 : 0 });
}

/* ── 채널 · DM ── */
async function sysMsg(db, ch, text, extra) { return putMsg(db, Object.assign({ ch, uid: 'sys', body: text }, extra || {})); }
/* 글 한 건을 넣는 문장을 만듦(putMsgStmt) — 다른 문장과 한 묶음(batch)으로 실행해야 할 때 씀. o.cond = { sql, bind }: 그 조건이 참일 때만 넣음(한 문장이라 조건 확인과 넣기 사이에 다른 요청이 끼어들 수 없음) — 결재 요청 카드용(3.45.3 S62-02) */
function putMsgStmt(db, o) {
  const id = o.id || rid('m'), t = o.t || now(), B = [id, o.ch, o.uid, N(o.parent || null), o.body || '', o.card ? JSON.stringify(o.card) : null, N(o.ckey || null), o.demo ? 1 : 0, o.ment || '', o.mord || '', t];
  return { id, stmt: db.prepare(`INSERT INTO msgs(id, ch, uid, parent, body, card, ckey, demo, ment, mord, t, ev) ${o.cond ? `SELECT ?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE ${o.cond.sql}` : `VALUES(?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs))`}${o.once ? ' ON CONFLICT DO NOTHING' : ''}`).bind(...B, ...(o.cond ? o.cond.bind : [])) };
}
async function putMsg(db, o) {
  const q = putMsgStmt(db, o), r = await q.stmt.run();
  if (o.cond && !(r.meta && r.meta.changes)) return '';   // 조건에 걸려 넣지 않음
  return q.id;
}
async function usersExist(db, ids) { if (!ids.length) return []; const r = (await db.prepare(`SELECT id, nm FROM users WHERE del=0 AND id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || []; return r; }
async function chNew(R) {
  const b = R.body, u = R.me, nm = str(b.nm, 40).replace(/^#+/, '').trim(), kind = b.kind === 'priv' ? 'priv' : 'pub', topic = str(b.topic, 80);
  if (u.role === 'V') return E('조회 권한으로는 채널을 만들 수 없습니다.', 403);
  if (!nm) return E('채널 이름을 입력해 주세요.');
  const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM audit WHERE uid=? AND act='ch_new' AND t>?`).bind(u.id, now() - 3600e3).first(); if (n && n.n >= 10) return E('채널은 1시간에 10개까지 만들 수 있습니다.', 429);
  const dup = await R.db.prepare(`SELECT 1 AS x FROM channels WHERE del=0 AND kind IN ('pub','priv') AND lower(nm)=lower(?)`).bind(nm).first(); if (dup) return E('같은 이름의 채널이 있습니다.');
  const want = Array.isArray(b.mem) ? [...new Set(b.mem.filter(x => typeof x === 'string' && x !== u.id))] : [];
  if(want.length>500)return E('한 번에 500명까지 초대할 수 있습니다.');
  const ok = (await usersExist(R.db, want)).map(x => x.id), id = rid('c'), t = now();
  const st=[crGuard(R.db,`NOT EXISTS(SELECT 1 FROM channels WHERE del=0 AND kind IN ('pub','priv') AND lower(nm)=lower(?))`,nm),
    R.db.prepare(`INSERT INTO channels(id, nm, kind, ref, topic, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?)`).bind(id, nm, kind, id, topic, u.id, t, t)];
  return channelAdd(R,st,id,[u.id,...ok],`${u.nm}님이 ${kind === 'priv' ? '비공개 ' : ''}채널을 만들었습니다${ok.length ? ` — ${ok.length + 1}명` : ''}.`,'ch_new',nm);
}
async function join(db, ch, uid, t) { await db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mem=1, u=excluded.u`).bind(ch, uid, t, t).run(); }
async function chAct(R, ch, act) {
  const u = R.me, ci = await chInfo(R, ch), t = now();
  if (!ci.read) return NF();
  if (act === 'read') { const v = Math.min(parseInt(R.body.t, 10) || t, t); await R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,0,?,?) ON CONFLICT(ch, uid) DO UPDATE SET last_read=CASE WHEN ch_mem.last_read > excluded.last_read THEN ch_mem.last_read ELSE excluded.last_read END, u=excluded.u`).bind(ch, u.id, v, t).run(); return J({ ok: true }); }
  if (act === 'mute') { const on = R.body.on ? 1 : 0; await R.db.batch([R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, mute, u) VALUES(?,?,0,0,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mute=excluded.mute, u=excluded.u`).bind(ch, u.id, on, t), bump(R.db)]); return J({ ok: true, on }); }
  if (ci.fixed || ci.kind === 'dm') return E('이 채널에서는 할 수 없습니다.', 400);
  if (act === 'join') { if (ci.kind !== 'pub') return NF(); if (!ci.mem) { await join(R.db, ch, u.id, t); await sysMsg(R.db, ch, `${u.nm}님이 채널에 참여했습니다.`); await bump(R.db).run(); } return J({ ok: true }); }
  if (act === 'leave') { if (!ci.mem) return J({ ok: true }); await R.db.prepare(`UPDATE ch_mem SET mem=0, u=? WHERE ch=? AND uid=?`).bind(t, ch, u.id).run(); await sysMsg(R.db, ch, `${u.nm}님이 채널을 나갔습니다.`); await bump(R.db).run(); return J({ ok: true }); }
  if (act === 'invite') {
    if (!ci.mem) return E('채널에 참여한 사람만 초대할 수 있습니다.', 403);
    const want=Array.isArray(R.body.uids)?[...new Set(R.body.uids.filter(x=>typeof x==='string'))]:[];
    if(!want.length||want.length>500)return E('1 ~ 500명을 선택해 주세요.');
    const w=`FROM ch_mem WHERE ch=? AND mem=1 AND uid IN (SELECT value FROM json_each(?))`;
    const cur=new Set((await R.db.prepare('SELECT uid '+w).bind(ch,JSON.stringify(want)).all()).results.map(x=>x.uid));
    const ok=await usersExist(R.db,want.filter(x=>!cur.has(x))), ids=ok.map(x=>x.id);
    if(!ids.length)return cur.size?J({ok:true}):E('초대할 사람을 선택해 주세요.');
    return channelAdd(R,[crGuard(R.db,`NOT EXISTS(SELECT 1 ${w})`,ch,JSON.stringify(ids))],
      ch,ids,`${u.nm}님이 ${ok.map(x=>x.nm).join(', ')}님을 초대했습니다.`,'invite',ch);
  }
  return NF();
}
async function dmOpen(R) {
  const u = R.me, want = Array.isArray(R.body.uids) ? [...new Set(R.body.uids.filter(x => typeof x === 'string' && x !== u.id))] : [];
  const self = !want.length && R.body.self === true;   // 3.42: 나에게 보내기(나만 있는 대화)
  if (!self && (!want.length || want.length > 8)) return E('대화할 사람을 1 ~ 8명 선택해 주세요.');
  const ok = await usersExist(R.db, want); if (ok.length !== want.length) return E('없는 사람이 있습니다.');
  const ids = [u.id].concat(want).sort(), ref = 'dm:' + ids.join(','), t = now();
  let c = await R.db.prepare(`SELECT id FROM channels WHERE ref=?`).bind(ref).first();
  if (!c) { const id = rid('d'); await R.db.batch([R.db.prepare(`INSERT INTO channels(id, nm, kind, ref, by_uid, t, u) VALUES(?,?,'dm',?,?,?,?) ON CONFLICT(ref) DO NOTHING`).bind(id, '', ref, u.id, t, t)]); c = await R.db.prepare(`SELECT id FROM channels WHERE ref=?`).bind(ref).first(); }
  for (const x of ids) await R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mem=1`).bind(c.id, x, t, t).run();
  await bump(R.db).run(); return J({ ok: true, id: c.id });
}

/* ── 글 ── */
async function rateMsg(R) { const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE uid=? AND t>?`).bind(R.me.id, now() - 60e3).first(); return n && n.n >= 30; }
async function post(R) {
  const u = R.me, b = R.body, ch = str(b.ch, 120), body = typeof b.x === 'string' ? b.x.replace(/\r\n?/g, '\n').trim().slice(0, 4000) : '', parent = str(b.p, 40);
  if (!body) return E('내용을 입력해 주세요.');
  const ci = await chInfo(R, ch); if (!ci.read) return NF(); if (!ci.write) return E(ch === 'all' ? '전사 공지는 관리자만 글을 올릴 수 있습니다.' : '이 채널에 글을 올릴 수 없습니다.', 403);
  if (await rateMsg(R)) return E('잠시 후 다시 보내 주세요(1분에 30개까지).', 429);
  if (parent) { const pp = await R.db.prepare(`SELECT ch, parent FROM msgs WHERE id=?`).bind(parent).first(); if (!pp || pp.ch !== ch || pp.parent) return E('답글을 달 글을 찾을 수 없습니다.'); }
  const joining=!ci.fixed && !ci.mem && ci.kind==='pub';
  const M=await mentions(R,body,b.ment,ci,Array.isArray(b.mord)?b.mord:[]);
  const id=b.req?'m'+(await sha(JSON.stringify([u.id,ch,str(b.req,80)]))).slice(0,32):rid('m');
  const q=putMsgStmt(R.db,{id,ch,uid:u.id,body,parent,ment:M.ment,mord:M.mord});
  const st=[crGuard(R.db,'NOT EXISTS (SELECT 1 FROM msgs WHERE id=?)',id),q.stmt,
    R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,?,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mem=MAX(ch_mem.mem,excluded.mem),last_read=excluded.last_read,u=excluded.u`).bind(ch, u.id, ci.fixed ? 0 : 1, now(), now())];
  if(joining)st.push(bump(R.db));
  fanChannel(R,st,id,await pushPost(R,ci,ch,M.ment));
  const z=await crBatch(R.db,st);
  if(z.err){
    const x=await R.db.prepare('SELECT * FROM msgs WHERE id=? AND del=0').bind(id).first();
    return x && x.uid===u.id && x.ch===ch && x.body===body && (x.parent||'')===parent && x.ment===M.ment
      ? J({ok:true,msg:msgOut(x)}) : z.err;
  }
  if(ci.kind==='dm') botDm(R,ch,id,body);
  fanStart(R,id);
  const r = await R.db.prepare(`SELECT * FROM msgs WHERE id=?`).bind(id).first();
  return J({ ok: true, msg: msgOut(r) });
}
async function edit(R, id) {
  const r = await R.db.prepare(`SELECT * FROM msgs WHERE id=?`).bind(id).first();
  if (!r || r.del) return NF(); const ci = await chInfo(R, r.ch); if (!ci.read) return NF();
  if (r.uid !== R.me.id || r.card) return E('내가 쓴 글만 고치거나 지울 수 있습니다.', 403);
  if (R.m === 'DELETE') await R.db.prepare(`UPDATE msgs SET del=1, body='', ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(id).run();
  else { const body = typeof R.body.x === 'string' ? R.body.x.replace(/\r\n?/g, '\n').trim().slice(0, 4000) : ''; if (!body) return E('내용을 입력해 주세요.');
    const tick = v => String(v || '').replace(/^(\s*)\[[ xX]\]/gm, '$1[ ]'), ed = tick(body) === tick(r.body) ? (r.edited ? 1 : 0) : 1;   // 3.42: 할 일 체크만 바꾸면 「수정됨」을 붙이지 않음
    const M = ed === (r.edited ? 1 : 0) && tick(body) === tick(r.body) ? { ment: r.ment || '', mord: r.mord || '' } : await mentions(R, body, R.body.ment, ci, Array.isArray(R.body.mord) ? R.body.mord : []); /* S39-02: 할 일 체크만 바뀌면 저장된 언급 · 자리별 대상 그대로 */ await R.db.prepare(`UPDATE msgs SET body=?, ment=?, mord=?, edited=?, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(body, M.ment, M.mord, ed, id).run(); }
  return J({ ok: true });
}
async function react(R, id) {
  const k = R.body.k; if (!REACT.includes(k)) { const cm = typeof k === 'string' && /^c:e[0-9a-f]{18}$/.test(k) ? await R.db.prepare(`SELECT 1 AS x FROM emoji WHERE id=? AND del=0`).bind(k.slice(2)).first() : null; if (!cm) return E('쓸 수 없는 반응입니다.'); }
  const r = await R.db.prepare(`SELECT ch, del FROM msgs WHERE id=?`).bind(id).first(); if (!r || r.del) return NF();
  const ci = await chInfo(R, r.ch); if (!ci.read) return NF();
  const has = await R.db.prepare(`SELECT 1 AS x FROM reacts WHERE msg=? AND uid=? AND k=?`).bind(id, R.me.id, k).first();
  await R.db.batch([has ? R.db.prepare(`DELETE FROM reacts WHERE msg=? AND uid=? AND k=?`).bind(id, R.me.id, k) : R.db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,?,?)`).bind(id, R.me.id, k, now()),
    R.db.prepare(`UPDATE msgs SET ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(id)]);
  return J({ ok: true, on: !has });
}

/* ── 업무 시스템 카드(결항 · 시각 변경 · AOG) — 처리한 사람은 세션에서 ── */
async function card(R) {
  const u = R.me, b = R.body, c = b.card || {};
  if (!CARDK.includes(c.k)) return E('카드 형식이 올바르지 않습니다.');
  const ttl = str(c.ttl, 80), ln = Array.isArray(c.ln) ? c.ln.filter(x => typeof x === 'string').slice(0, 5).map(x => x.slice(0, 120)) : [], go = typeof c.go === 'string' && /^[A-Za-z0-9|:_.\-]{1,80}$/.test(c.go) ? c.go : '', key = str(b.key, 100);
  if (!ttl) return E('카드 제목이 없습니다.');
  const cd = { k: c.k, ttl, ln: ln.concat([`처리 ${u.nm}`]), go, key };
  const stns = Array.isArray(b.stns) ? [...new Set(b.stns.filter(x => typeof x === 'string' && /^[A-Z]{3}$/.test(x)))].slice(0, 6) : [];
  const chs = ['ops'];
  for (const s of stns) { const x = await R.db.prepare(`SELECT 1 AS x FROM users WHERE del=0 AND (',' || upper(stn) || ',') LIKE ?`).bind('%,' + s + ',%').first(); if (x) chs.push('s:' + s); }
  if (await rateMsg(R)) return E('잠시 후 다시 시도해 주세요.', 429);
  const t = now(); let first = '';
  for (const ch of chs) {
    const old = key ? await R.db.prepare(`SELECT id FROM msgs WHERE ch=? AND ckey=? AND uid=? AND del=0 AND t>?`).bind(ch, key, u.id, t - 180e3).first() : null;
    let id;
    if (old) { id = old.id; await R.db.prepare(`UPDATE msgs SET body=?, card=?, edited=1, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(ttl, JSON.stringify(cd), id).run(); }
    else id = await putMsg(R.db, { ch, uid: u.id, body: ttl, card: cd, ckey: key });
    if (!first) first = id;
  }
  botCard(R, first, cd, stns);
  return J({ ok: true, id: first });
}

/* ── 시연: 가상 직원 답글(시연 자료가 있을 때만) ── */
const bg = (R, p) => { const q = Promise.resolve(p).catch(() => { }); if (R.ctx && R.ctx.waitUntil) R.ctx.waitUntil(q); };   // 응답 뒤에도 끝까지 실행되게 맡김
const later = (R, ms, fn) => { const p = new Promise(r => setTimeout(r, ms)).then(fn).catch(() => { }); if (R.ctx && R.ctx.waitUntil) R.ctx.waitUntil(p); };
async function botCard(R, mid, cd, stns) {
  const bots = (await R.db.prepare(`SELECT id, dept, stn FROM users WHERE bot=1 AND demo=1 AND del=0`).all()).results || []; if (!bots.length || !mid) return;
  const occ = bots.find(x => x.dept === '운항통제실'), sb = bots.find(x => /지점/.test(x.dept) && stnsOf(x).some(s => stns.includes(s))), who = cd.k === 'aog' ? occ : (sb || occ); if (!who) return;
  const say = { aog: '확인했습니다. 대체 운항 기준으로 승무원 · 지상 조업 재배정 진행하겠습니다.', cnl: '결항 확인했습니다. 승객 재예약 · 안내 문자 발송 시작합니다.', dly: '시각 변경 확인했습니다. 카운터 · 게이트 안내 바꾸겠습니다.', ok: '다시 운항 확인했습니다.' }[cd.k];
  later(R, 3500, async () => { await putMsg(R.db, { ch: 'ops', uid: who.id, body: say, parent: mid, demo: 1 }); await R.db.batch([R.db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?) ON CONFLICT(msg, uid, k) DO NOTHING`).bind(mid, who.id, now()), R.db.prepare(`UPDATE msgs SET ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(mid)]); });
}
async function botDm(R, ch, mid, body) {
  const b = await R.db.prepare(`SELECT u.id, u.nm FROM ch_mem cm JOIN users u ON u.id=cm.uid WHERE cm.ch=? AND cm.mem=1 AND u.bot=1 AND u.del=0`).bind(ch).first(); if (!b) return;
  const pick = /\?|가능|될까|할까|언제/.test(body) ? '네, 가능합니다. 확인해서 바로 회신드리겠습니다.' : /감사|고맙/.test(body) ? '별말씀을요. 필요하시면 언제든 말씀 주세요.' : '확인했습니다. 진행 상황 공유드리겠습니다.';
  later(R, 2500, () => putMsg(R.db, { ch, uid: b.id, body: pick, demo: 1 }));
}

/* ── 관리자 ── */
const DEMO = [['P01', '정하늘', '영업기획팀', '', '팀장'], ['P02', '이서준', '영업기획팀', '', '파트장'], ['P03', '박지민', '영업기획팀', '', '사원'], ['P04', '최민호', '운항통제실', '', '통제실장'], ['P05', '한유진', '운항통제실', '', '파트장'], ['P06', '오태양', '운항통제실', '', '운항관리사'],
  ['P07', '강도현', '정비통제팀', '', '팀장'], ['P08', '윤가람', '정비통제팀', '', '정비사'], ['P09', '김하은', '인천공항지점', 'ICN', '지점장'], ['P10', '서지우', '인천공항지점', 'ICN', '파트장'], ['P11', '문채원', '김포공항지점', 'GMP', '지점장'], ['P12', '백승현', '부산지점', 'PUS', '지점장'],
  ['P13', '장예린', '제주지점', 'CJU', '지점장'], ['P14', '노준혁', '도쿄지점', 'NRT', '지점장'], ['P15', '임소율', '도쿄지점', 'NRT', '대리'], ['P16', '홍시우', '오사카지점', 'KIX', '지점장'], ['P17', '신다온', '후쿠오카지점', 'FUK', '지점장'], ['P18', '류나래', '인사팀', '', '과장'],
  ['P19', '권태호', '영업본부', '', '본부장'], ['P20', '배수연', '운항본부', '', '본부장'], ['P21', '조민재', '공항서비스본부', '', '본부장'], ['P22', '안지호', '경영지원본부', '', '본부장'],
  ['P23', '서강우', '운항승무1팀', '', '기장'], ['P24', '민지혁', '운항승무1팀', '', '기장'], ['P25', '차도윤', '운항승무1팀', '', '기장'], ['P26', '유하람', '운항승무1팀', '', '부기장'], ['P27', '남궁별', '운항승무1팀', '', '부기장'], ['P28', '표준서', '운항승무1팀', '', '부기장'],   // 판 14: 승무원(벨라에어 가상)
  ['P29', '하연서', '객실승무1팀', '', '사무장'], ['P30', '송다인', '객실승무2팀', '', '사무장'], ['P31', '구서윤', '객실승무3팀', '', '사무장'], ['P32', '탁예나', '객실승무1팀', '', '승무원'], ['P33', '봉수아', '객실승무1팀', '', '승무원'], ['P34', '은채린', '객실승무2팀', '', '승무원'],
  ['P35', '여하윤', '객실승무2팀', '', '승무원'], ['P36', '맹지안', '객실승무3팀', '', '승무원'], ['P37', '편세아', '객실승무3팀', '', '승무원'], ['P38', '육나경', '객실승무4팀', '', '승무원'], ['P39', '한도윤', '대표이사실', '', '대표이사'],
  /* 3.46.0: 전 부서 가상 직원(대표 직속 · 새 부서 포함) */
  ['P40', '윤서아', '대표이사실', '', '비서'], ['P41', '김도경', '경영전략실', '', '실장'], ['P42', '이하준', '경영전략실', '', '파트장'], ['P43', '정유나', '경영전략실', '', '대리'], ['P44', '최건우', '경영전략실', '', '파트장'],
  ['P45', '문지환', '안전보안실', '', '실장'], ['P46', '서다은', '안전보안실', '', '파트장'], ['P47', '장민석', '안전보안실', '', '대리'], ['P48', '홍예준', '안전보안실', '', '파트장'],
  ['P50', '고은비', '영업기획팀', '', '파트장'], ['P51', '염준호', '영업기획팀', '', '대리'], ['P52', '채하린', '영업기획팀', '', '사원'],
  ['P53', '변재윤', '국제영업팀', '', '팀장'], ['P54', '신아린', '국제영업팀', '', '파트장'], ['P55', '길도하', '국제영업팀', '', '대리'], ['P56', '방서진', '국제영업팀', '', '파트장'], ['P57', '원지후', '국제영업팀', '', '사원'],
  ['P58', '사토 미유', '도쿄지점', 'NRT', '사원'], ['P59', '다나카 겐타', '오사카지점', 'KIX', '대리'], ['P60', '나카무라 아이', '후쿠오카지점', 'FUK', '사원'],
  ['P61', '탁현우', '운항통제실', '', '파트장'], ['P62', '엄소희', '운항통제실', '', '운항관리사'], ['P63', '금태윤', '정비통제팀', '', '파트장'], ['P64', '마준영', '정비통제팀', '', '파트장'], ['P65', '석하람', '정비통제팀', '', '정비사'],
  ['P66', '육성민', '인천공항지점', 'ICN', '대리'], ['P67', '진다빈', '인천공항지점', 'ICN', '파트장'], ['P68', '하은결', '인천공항지점', 'ICN', '사원'], ['P69', '송재하', '김포공항지점', 'GMP', '대리'], ['P70', '국민서', '김포공항지점', 'GMP', '사원'],
  ['P71', '류승호', '부산지점', 'PUS', '대리'], ['P72', '천유리', '제주지점', 'CJU', '사원'], ['P73', '표하진', '인사팀', '', '대리'], ['P74', '연지우', '인사팀', '', '사원'],
  ['P75', '함지훈', '재무팀', '', '팀장'], ['P76', '소예린', '재무팀', '', '파트장'], ['P77', '제민혁', '재무팀', '', '대리'], ['P78', '인수빈', '재무팀', '', '파트장'],
  ['P79', '위준서', '총무팀', '', '팀장'], ['P80', '명가은', '총무팀', '', '대리'], ['P81', '반태오', '총무팀', '', '사원'],
  ['P82', '경시우', '정보시스템팀', '', '팀장'], ['P83', '설하윤', '정보시스템팀', '', '파트장'], ['P84', '노을찬', '정보시스템팀', '', '대리'], ['P85', '피지안', '정보시스템팀', '', '파트장'], ['P86', '범서율', '정보시스템팀', '', '사원'],
  /* 3.46.0: 항공사 일반 조직(정비본부 · 운항훈련 · 국내/화물 영업 · 마케팅 · 고객서비스 · 구매 · 법무 · 감사) */
  ['P87', '류태경', '정비본부', '', '본부장'], ['P88', '성우진', '라인정비팀', '', '팀장'], ['P89', '갈민규', '라인정비팀', 'ICN', '파트장'], ['P90', '도재현', '라인정비팀', 'ICN', '정비사'], ['P91', '길태현', '라인정비팀', 'GMP', '파트장'], ['P92', '남재희', '라인정비팀', 'GMP', '정비사'],
  ['P93', '위성훈', '기술팀', '', '팀장'], ['P94', '하지민', '기술팀', '', '파트장'], ['P95', '국태민', '기술팀', '', '대리'], ['P96', '차은호', '부품자재팀', '', '팀장'], ['P97', '모세린', '부품자재팀', '', '대리'], ['P98', '공태율', '부품자재팀', '', '사원'],
  ['P99', '서준혁', '운항훈련팀', '', '팀장'], ['P100', '윤도담', '운항훈련팀', '', '교관'], ['P101', '임하율', '운항훈련팀', '', '대리'],
  ['P102', '강서윤', '국내영업팀', '', '팀장'], ['P103', '오지율', '국내영업팀', '', '대리'], ['P104', '백하랑', '국내영업팀', '', '사원'], ['P105', '정태윤', '화물영업팀', '', '팀장'], ['P106', '손유찬', '화물영업팀', '', '대리'], ['P107', '허다은', '화물영업팀', '', '사원'],
  ['P108', '이채은', '마케팅팀', '', '팀장'], ['P109', '김시아', '마케팅팀', '', '파트장'], ['P110', '문준서', '마케팅팀', '', '대리'], ['P111', '장하경', '마케팅팀', '', '파트장'], ['P112', '조은우', '마케팅팀', '', '사원'],
  ['P113', '홍지수', '고객서비스팀', '', '팀장'], ['P114', '안채윤', '고객서비스팀', '', '파트장'], ['P115', '유준혁', '고객서비스팀', '', '상담원'], ['P116', '김다현', '고객서비스팀', '', '사원'],
  ['P117', '박정우', '구매팀', '', '팀장'], ['P118', '신해솔', '구매팀', '', '대리'], ['P119', '최윤석', '감사실', '', '실장'], ['P120', '배하은', '감사실', '', '대리'], ['P121', '송민혁', '법무팀', '', '팀장'], ['P122', '이도연', '법무팀', '', '대리'],
  ['P123', '진태하', '운항승무2팀', '', '기장'], ['P124', '나윤희', '객실본부', '', '본부장'], ['P125', '현소라', '객실승무4팀', '', '사무장']];   // 3.51.0: 운항승무 기종별 팀 · 객실본부(객실승무 1 ~ 4팀)   // 3차: 본부장(부서 = 본부 이름 — 결재선의 두 번째 단계)
async function seed(R, remove = false) {
  const db = R.db, me = R.me, t0 = now(), D = 864e5, at = (d, h, mi) => { const z = new Date(t0 - d * D + 9 * 3600e3); z.setUTCHours(h, mi, 0, 0); return Math.min(z.getTime() - 9 * 3600e3, t0 - 60000); };
  await mkTbl(db);
  const cv = (await db.prepare("SELECT v FROM meta WHERE k='cv'").first()).v;
  const ops = [crGuard(db, "(SELECT v FROM meta WHERE k='cv')=?", cv)];
  const finish = async act => {
    ops.push(bump(db), db.prepare('INSERT INTO audit(t,uid,act,tgt,ip_h,ua) VALUES(?,?,?,?,?,?)')
      .bind(now(), me.id, act, '', R.ip, R.ua));
    try { await db.batch(ops); return J({ ok: true }); }
    catch (e) { if (crRace(e)) return E(CR_RACE, 409); throw e; }
  };
  await unseed(db, ops);
  if (remove) return finish('unseed');
  const B = id => 'b_' + id, st = [];
  const HQ = { 대표이사실: '대표이사실', 경영전략실: '대표이사실', 안전보안실: '대표이사실', 감사실: '대표이사실',
    영업본부: '영업본부', 영업기획팀: '영업본부', 국제영업팀: '영업본부', 국내영업팀: '영업본부', 화물영업팀: '영업본부', 마케팅팀: '영업본부', 도쿄지점: '영업본부', 오사카지점: '영업본부', 후쿠오카지점: '영업본부',
    운항본부: '운항본부', 운항통제실: '운항본부', 운항승무1팀: '운항본부', 운항승무2팀: '운항본부', 운항훈련팀: '운항본부',
    객실본부: '객실본부', 객실승무1팀: '객실본부', 객실승무2팀: '객실본부', 객실승무3팀: '객실본부', 객실승무4팀: '객실본부',
    정비본부: '정비본부', 정비통제팀: '정비본부', 라인정비팀: '정비본부', 기술팀: '정비본부', 부품자재팀: '정비본부',
    공항서비스본부: '공항서비스본부', 인천공항지점: '공항서비스본부', 김포공항지점: '공항서비스본부', 부산지점: '공항서비스본부', 제주지점: '공항서비스본부', 고객서비스팀: '공항서비스본부',
    경영지원본부: '경영지원본부', 인사팀: '경영지원본부', 재무팀: '경영지원본부', 총무팀: '경영지원본부', 구매팀: '경영지원본부', 법무팀: '경영지원본부', 정보시스템팀: '경영지원본부' };
  const HEAD = { 영업기획팀: 'P01', 운항통제실: 'P04', 정비통제팀: 'P07', 인천공항지점: 'P09', 김포공항지점: 'P11', 부산지점: 'P12', 제주지점: 'P13', 도쿄지점: 'P14', 오사카지점: 'P16', 후쿠오카지점: 'P17', 인사팀: 'P18', 운항승무1팀: 'P23', 운항승무2팀: 'P123', 객실본부: 'P124', 객실승무1팀: 'P29', 객실승무2팀: 'P30', 객실승무3팀: 'P31', 객실승무4팀: 'P125', 영업본부: 'P19', 운항본부: 'P20', 공항서비스본부: 'P21', 경영지원본부: 'P22', 대표이사실: 'P39', 경영전략실: 'P41', 안전보안실: 'P45', 국제영업팀: 'P53', 재무팀: 'P75', 총무팀: 'P79', 정보시스템팀: 'P82', 정비본부: 'P87', 라인정비팀: 'P88', 기술팀: 'P93', 부품자재팀: 'P96', 운항훈련팀: 'P99', 국내영업팀: 'P102', 화물영업팀: 'P105', 마케팅팀: 'P108', 고객서비스팀: 'P113', 구매팀: 'P117', 감사실: 'P119', 법무팀: 'P121' };
  const PART = { P02: '노선기획파트', P03: '판매전략파트', P05: '운항관리파트', P06: '운항관리파트', P08: '라인정비파트', P10: '여객서비스파트',
    P42: '전략기획파트', P43: '전략기획파트', P44: '투자관리파트', P46: '안전관리파트', P47: '안전관리파트', P48: '항공보안파트', P50: '판매전략파트', P51: '노선기획파트', P52: '판매전략파트',
    P54: '일본영업파트', P55: '일본영업파트', P56: '동남아영업파트', P57: '동남아영업파트', P61: '운항통제파트', P62: '운항통제파트', P63: '라인정비파트', P64: '기술지원파트', P65: '기술지원파트',
    P66: '여객서비스파트', P67: '수하물파트', P68: '수하물파트', P76: '회계파트', P77: '회계파트', P78: '자금파트', P83: '인프라파트', P84: '인프라파트', P85: '업무시스템파트', P86: '업무시스템파트',
    P89: '인천라인파트', P90: '인천라인파트', P91: '김포라인파트', P92: '김포라인파트', P94: '기술관리파트', P95: '기술관리파트', P109: '브랜드파트', P110: '브랜드파트', P111: '디지털마케팅파트', P112: '디지털마케팅파트', P114: '콜센터파트', P115: '콜센터파트',
    P24: '기장파트', P25: '기장파트', P26: '부기장파트', P27: '부기장파트', P28: '부기장파트', P32: '1파트', P33: '2파트', P34: '1파트', P35: '2파트', P36: '1파트', P37: '2파트', P38: '1파트' };   // 3.51.0 승무원 팀 파트   // 3.42: 파트 · 3.46.0: 전 부서   // 3.42: 파트(일부만)
  DEMO.forEach(([id, nm, dept, stn, ttl]) => st.push(db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, stn, ttl, role, bot, demo, ct, u) VALUES(?,?,?,?,?,?,?,?,'E',1,1,?,?)`).bind(B(id), null, nm, dept, HQ[dept] || '', PART[id] || '', stn, ttl, t0 - 30 * D, t0)));
  Object.keys(HQ).forEach((d, i) => st.push(db.prepare(`INSERT INTO depts(nm, hq, head, ord, demo, del, u, area) VALUES(?,?,?,?,1,0,?,?) ON CONFLICT(nm) DO NOTHING`).bind(d, HQ[d], B(HEAD[d]), i, t0, /^(도쿄|오사카|후쿠오카)지점$/.test(d) ? 'ovs' : 'dom')));
  st.push(db.prepare(`UPDATE users SET dept=CASE WHEN EXISTS (SELECT 1 FROM cr_crew c WHERE c.uid=users.id AND c.types LIKE '%A33%') THEN '운항승무2팀' ELSE '운항승무1팀' END, hq='운항본부', part=CASE WHEN (SELECT rnk FROM cr_crew c WHERE c.uid=users.id)='CAP' THEN '기장파트' ELSE '부기장파트' END WHERE demo=2 AND dept='운항승무팀'`), db.prepare(`UPDATE users SET dept='객실승무' || (1 + rowid % 4) || '팀', hq='객실본부', part=(1 + (rowid / 4) % 2) || '파트' WHERE demo=2 AND dept='객실승무팀'`));   // 3.51.0: 예전 가상 승무원도 새 팀으로
  const md = me.dept || '영업기획팀';
  const ch = (id, nm, k, mem, topic) => { st.push(db.prepare(`INSERT INTO channels(id, nm, kind, ref, topic, by_uid, demo, t, u) VALUES(?,?,?,?,?,?,1,?,?)`).bind(id, nm, k, id, topic || '', B('P02'), t0 - 20 * D, t0)); mem.forEach(u => st.push(db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?)`).bind(id, u === 'ME' ? me.id : B(u), u === 'ME' ? at(1, 9, 0) : t0, t0))); };
  ch('demo_c1', '노선-일본', 'pub', ['P01', 'P02', 'P03', 'P14', 'P15', 'P16', 'P17', 'ME'], '일본 노선 수요 · 증편 · 프로모션 협의');
  ch('demo_c2', '동계-스케줄', 'pub', ['P01', 'P02', 'P04', 'P05', 'ME'], '동계 시즌 스케줄 변경 · 기재 운용');
  ch('demo_c3', '연말 프로모션 TF', 'priv', ['P01', 'P02', 'P03', 'ME'], '12월 프로모션 준비(비공개)');
  const dmRef = 'dm:' + [me.id, B('P04')].sort().join(',');
  st.push(db.prepare(`INSERT INTO channels(id, nm, kind, ref, by_uid, demo, t, u) VALUES('demo_dm1', '', 'dm', ?, ?, 1, ?, ?)`).bind(dmRef, B('P04'), t0, t0));
  [me.id, B('P04')].forEach(u => st.push(db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES('demo_dm1', ?, 1, ?, ?)`).bind(u, u === me.id ? 0 : t0, t0)));
  ops.push(...st);
  const message = data => { const m = putMsgStmt(db, data); ops.push(m.stmt); return m.id; };
  const P = (c, by, t, x, p) => message({ id: 'demo_' + rid('', 6), ch: c, uid: by === 'sys' ? 'sys' : B(by), body: x, parent: p || null, demo: 1, t });
  await P('all', 'P18', at(1, 9, 0), '[공지] 1월 1일부로 조직이 일부 바뀝니다. 바뀐 조직도는 Garrula에 자동으로 반영되며, 부서 · 공항 채널 인원도 함께 옮겨집니다.');
  await P('h:영업본부', 'P01', at(0, 8, 0), '영업본부 주간 회의는 이번 주부터 화요일 9시로 바꿉니다. 지점은 화상으로 참여해 주세요.');
  await P('all', 'P01', at(0, 8, 30), '동계 성수기 특별 운항 기간(12/20 ~ 1/5) 동안 각 지점 근무 협조 부탁드립니다. 지점별 인력 계획은 이번 주 금요일까지 공유해 주세요.');
  await P('ops', 'P05', at(0, 7, 40), '제주(CJU) 오후 강풍 예보 — 15시 ~ 18시 측풍 기준 근접 가능성이 있습니다. 해당 시간대 편은 지연 · 결항 대비 부탁드립니다.');
  const r1 = await P('ops', 'P13', at(0, 7, 52), '제주지점 확인했습니다. 대체 편 좌석 미리 확인해 두겠습니다.');
  await P('ops', 'P04', at(0, 8, 5), 'AOG · 결항 · 시각 변경은 바차트에서 처리하면 이 채널과 해당 공항 채널에 카드로 자동으로 올라옵니다. 카드에서 바로 바차트로 이동할 수 있습니다.');
  await P('d:영업기획팀', 'P02', at(1, 17, 20), '12월 3주차 예약률 정리했습니다 — 일본 노선 82% · 동남아 76% · 국내선 88%. 내일 오전 회의 때 같이 보시죠.');
  await P('d:영업기획팀', 'P01', at(1, 17, 45), '고맙습니다. 동남아는 1월 첫 주 프로모션 효과까지 같이 봐 주세요.');
  await P('d:영업기획팀', 'P03', at(0, 9, 10), '단체 문의 2건 들어왔습니다(1월 오사카 45명 · 2월 후쿠오카 30명). 단체 · 인센티브 화면에 등록해 두었습니다.');
  const t1 = await P('demo_c1', 'P17', at(1, 15, 5), '후쿠오카 1월 주말 수요가 강합니다. 토 · 일 증편 가능한지 검토 부탁드립니다.');
  await P('demo_c1', 'P02', at(1, 15, 30), '슬롯 · 기재 여유 확인해 보겠습니다.', t1); await P('demo_c1', 'P04', at(1, 16, 2), '주말 오후 기재 한 대 여유가 있습니다. 동계 스케줄 채널에 업로드해 주세요.', t1);
  await P('demo_c1', 'P16', at(0, 10, 12), '오사카 1월 단체 45명 건, 날짜 확정되면 지점에서 카운터 인원 맞추겠습니다.');
  await P('demo_c2', 'P05', at(1, 11, 0), '동계 스케줄 변경안 1차 — 1월 2주차부터 김포 – 제주 오전 편 15분 앞당김 검토 중입니다.');
  await P('demo_c3', 'P01', at(1, 18, 0), '연말 프로모션 문구 초안 공유합니다. 금요일까지 의견 주세요.');
  await P('s:NRT', 'P14', at(0, 6, 50), 'NRT 카운터 오픈 시각이 내일부터 출발 3시간 전으로 바뀝니다. 공항 안내 문구 바꿔 두었습니다.');
  await P('s:ICN', 'P09', at(0, 6, 20), '인천 오전 출발 편 탑승구 변경 2건 있습니다. 상세는 지점 현황에 올렸습니다.');
  await P('demo_dm1', 'P04', at(0, 9, 40), '오늘 오후 AOG 대응안 시뮬레이션 결과 공유 가능할까요? 동계 스케줄 회의 때 같이 보면 좋겠습니다.');
  ops.push(db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?)`).bind(r1, B('P04'), t0), db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?)`).bind(t1, B('P01'), t0), db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'👍',?)`).bind(t1, B('P16'), t0));
  /* 3차: 결재 시연 문서 3건 — ① 내가 합의할 문서(진행 중) ② 내가 올려 승인된 문서 ③ 내가 참조인 문서 */
  const F = {}; ((await db.prepare(`SELECT id, nm, spec FROM apv_forms WHERE del=0`).all()).results || []).forEach(f => F[f.id] = f);
  const year = new Date(t0 + 9 * 3600e3).getUTCFullYear();
  const seq = 'SELECT COALESCE((SELECT n FROM apv_seq WHERE y=?),0) AS n';
  const start = (await db.prepare(seq).bind(year).first()).n;
  let next = start;
  ops.push(crGuard(db, '(' + seq + ')=?', year, start));
  const doc = async (fid, ttl, body, by, steps, st, cur, t) => {
    const f = F[fid]; if (!f) return; const spec = jp(f.spec, {}), y = year, sq = { n: ++next };
    const id = 'demo_' + rid('q', 8), dno = `${y}-${String(sq ? sq.n : 0).padStart(4, '0')}`, uid = x => x === 'ME' ? me.id : B(x), q = [db.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?)`).bind(id, dno, f.id, f.nm, ttl, JSON.stringify(body), JSON.stringify({ fields: spec.fields, agr_block: spec.agr_block }), uid(by), by === 'ME' ? md : (DEMO.find(x => x[0] === by) || [])[2] || '', st, cur, t, t0)];
    steps.forEach((s2, i) => { q.push(db.prepare(`INSERT INTO apv_steps(doc, no, kind, rule) VALUES(?,?,?,?)`).bind(id, i + 1, s2[0], 'all')); s2[1].forEach(([x, a, memo]) => q.push(db.prepare(`INSERT INTO apv_acts(doc, no, uid, st, act_uid, memo, t) VALUES(?,?,?,?,?,?,?)`).bind(id, i + 1, uid(x), a, a === 'wait' ? '' : s2[0] === 'ref' ? 'sys' : uid(x), memo || '', a === 'wait' ? 0 : t + (i + 1) * 1800e3))); });
    ops.push(...q); return { id, dno, fnm: f.nm, ttl, by_uid: uid(by) };
  };
  const card = (d, st, ln, key, t) => d && message({ id: 'demo_' + rid('', 6), ch: apvCh(me.id), uid: 'sys', body: `${d.fnm} — ${d.ttl}`, card: apvCard(d, st, ln), ckey: key, demo: 1, t });
  const d1 = await doc('f_grp', '1월 오사카 단체 45명 특가', { route: 'ICN – KIX', date: new Date(t0 + 30 * D).toISOString().slice(0, 10), pax: 45, fare: 168000, why: '여행사 단체(45명) — 정상 운임 대비 12% 할인 요청, 좌석 여유 편 한정' }, 'P02', [['apv', [['P01', 'ok', '조건 확인했습니다.']]], ['agr', [['ME', 'wait'], ['P04', 'ok', '해당 편 좌석 여유 있습니다.']]], ['apv', [['P19', 'wait']]]], 'run', 2, at(0, 9, 30));
  await card(d1, 'todo', ['기안 이서준 · 영업기획팀', '2/3단계 · 합의 · 2명 모두'], d1 ? `apv:${d1.id}:2` : '', at(0, 10, 5));
  const d2 = await doc('f_leave', '연차 휴가(12/29 ~ 12/30)', { kind: '연차', from: `${new Date(t0).getUTCFullYear()}-12-29`, to: `${new Date(t0).getUTCFullYear()}-12-30`, why: '개인 사유 · 업무는 이서준 대리에게 인계' }, 'ME', [['apv', [['P01', 'ok', '잘 다녀오세요.']]]], 'done', 1, at(2, 14, 0));
  await card(d2, 'done', ['결재가 모두 끝났습니다.'], d2 ? `apv:${d2.id}:end` : '', at(2, 15, 0));
  const d3 = await doc('f_exp', '동계 프로모션 인쇄물 제작비', { amt: '380000', use: '공항 카운터 안내 인쇄물', detail: 'A3 포스터 200장 · 리플릿 2,000부' }, 'P03', [['apv', [['P01', 'ok', '진행하세요.']]], ['ref', [['ME', 'ok']]]], 'done', 2, at(1, 11, 0));
  await card(d3, 'info', ['기안 박지민 · 영업기획팀', '2/2단계 · 참조', '열람만 하면 됩니다.'], d3 ? `apv:${d3.id}:2` : '', at(1, 11, 40));
  await seedHR(R, { t0, B, at, doc, DEMO, ops, message });   // 판 14: 벨라에어 가상 자료(새 시스템)
  await mkSeed(db, ['P108', 'P110', 'P111', 'P109'].map(B), ops);   // 3.95.0 홍보 · 마케팅 가상 캠페인 · 콘텐츠
  if (next > start) ops.push(db.prepare('INSERT INTO apv_seq(y,n) VALUES(?,?) ON CONFLICT(y) DO UPDATE SET n=excluded.n').bind(year, next));
  return finish('seed');
}
/* 판 14: 벨라에어 가상 자료(새 시스템) — 「다시 넣기」에서만. 인사 카드 · 발령, 승무원 명부 · 근무 묶음 · 배정(지난달 ~ 2주 뒤), 지난달 근무 기록 · 달 마감 · 급여(명세서 공개),
   그룹웨어 문서(품의서 · 기안문 · 회람), 문서 공간 쪽(사규 · 교범 · 부서 문서), 휴가와 공지된 근무가 겹치는 한 건(점검표 확인용).
   모든 줄은 가상 직원(demo = 1) 또는 「demo_」로 시작하는 키에 묶여 있어 「빼기」(unseedHR)가 그것만 지움. 실제 직원의 자료는 건드리지 않음 */
/* k=-1은 이 단일 batch 안에서만 쓰는 임시 키. 명단 판을 읽는 문장은 중간에 넣지 않는다. */
async function pdRosterPack(db, rows, when = '1') {
  if (!PD_TBL && !await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pd_rv'").first()) return rows;
  return [db.prepare("UPDATE pd_rv SET k=-1 WHERE k=1 AND (" + when + ")"),
    ...rows, db.prepare("UPDATE pd_rv SET k=1,n=n+1 WHERE k=-1")];
}
async function seedHR(R, o) {
  const db = R.db, me = R.me, t0 = o.t0, D = 864e5, H = 3600e3, KST = 9 * H, B = o.B, pad = n => String(n).padStart(2, '0'), q = [];
  const today0 = Math.floor((t0 + KST) / D) * D - KST, nd = new Date(t0 + KST), py = nd.getUTCMonth() === 0 ? nd.getUTCFullYear() - 1 : nd.getUTCFullYear(), pm = nd.getUTCMonth() === 0 ? 12 : nd.getUTCMonth(), ymP = `${py}-${pad(pm)}`, start = Date.UTC(py, pm - 1, 1) - KST, ymOfK = ms => new Date(ms + KST).toISOString().slice(0, 7), dayOf = ms => new Date(ms + KST).toISOString().slice(0, 10);
  const W = {}, HJ = {}, roster = new Set();
  const work = uid => W[uid] ||= { ft: 0, ot: 0, hol: 0, night: 0 };
  const run = async () => {
    for (let i = 0; i < q.length;) {
      const part = q.slice(i, i + 50);
      const pack = part.slice(0, 48).filter(s => roster.has(s)).length > 2;
      if (pack) part.length = Math.min(part.length, 48);
      o.ops.push(...(pack ? await pdRosterPack(db, part) : part));
      i += part.length;
    }
    q.length = 0; roster.clear();
  };
  /* 1. 인사 카드 · 발령 */
  const JOB = id => /^P(2[3-8]|123)$/.test(id) ? 'fc' : /^P(29|3[0-8]|125)$/.test(id) ? 'cc' : ['P05', 'P06', 'P04'].includes(id) ? 'oc' : (['P07', 'P08'].includes(id) || /^P(6[3-5]|8[7-9]|9[0-8])$/.test(id)) ? 'mx' : /^P(09|1[0-7])$/.test(id) ? 'gs' : 'gen';
  const RANK = { P23: 'CAP', P24: 'CAP', P25: 'CAP', P26: 'FO', P27: 'FO', P28: 'FO', P29: 'PUR', P30: 'PUR', P31: 'PUR', P123: 'CAP', P125: 'PUR' };
  o.DEMO.forEach(([id, nm, dept, stn, ttl], i) => { const uid = B(id), job = JOB(id), jd = `${py - 1 - (i % 11)}-${pad(1 + (i * 5) % 12)}-${pad(1 + (i * 7) % 27)}`;
    q.push(db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, job, grade, base, st, u) VALUES(?,?,?,?,?,?,?,'on',?) ON CONFLICT(uid) DO NOTHING`).bind(uid, 'VD' + (1001 + i), jd, i % 9 === 4 ? 'con' : 'reg', job, ttl, job === 'fc' || job === 'cc' ? 'ICN' : stn || '', t0));
    if (job === 'fc' || job === 'cc') roster.add(q[q.length - 1]);
    HJ[uid] = { join_d: jd };
    q.push(db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,'join',?,'입사',?,1,?,?)`).bind('demo_' + rid('mv', 6), uid, jd, JSON.stringify({ dept, ttl }), B('P18'), t0, t0));
    if (i % 4 === 1) q.push(db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,'promo',?,'정기 승진',?,1,?,?)`).bind('demo_' + rid('mv', 6), uid, `${py}-03-01`, JSON.stringify({ ttl }), B('P18'), t0, t0));
    if (job === 'fc' || job === 'cc') {
      q.push(db.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,?,?) ON CONFLICT(uid) DO NOTHING`).bind(uid, RANK[id] || (job === 'fc' ? 'FO' : 'CC'), JSON.stringify(job === 'fc' ? (id === 'P25' ? ['A321', 'B738'] : id === 'P123' ? ['A330'] : ['A321']) : []), t0));
      roster.add(q[q.length - 1]);
    }
  });
  /* 2. 근무 묶음 · 배정: 오전 묶음 A는 지난달 1일 ~ 2주 뒤 매일(기장 · 부기장 · 사무장 3명씩, 객실 7명이 돌아가며), 오후 묶음 B는 오늘부터 이틀마다(객실 자리는 비워 둠 — 추천 확인용) */
  const CAP = ['P23', 'P24', 'P25'], FO = ['P26', 'P27', 'P28'], PUR = ['P29', 'P30', 'P31'], CC = ['P32', 'P33', 'P34', 'P35', 'P36', 'P37', 'P38'], NEED = JSON.stringify({ CAP: 1, FO: 1, PUR: 1, CC: 2 });
  const RT = [['ICN', 'NRT', 'VL101', 'VL102'], ['ICN', 'KIX', 'VL121', 'VL122'], ['ICN', 'FUK', 'VL141', 'VL142'], ['GMP', 'CJU', 'VL201', 'VL202', 'VL203', 'VL204']], M = 60e3;
  const legsOf = (d0, r, pmo) => r.length === 4 ? [{ fl: r[2], dep: d0 + 7 * H, arr: d0 + 9 * H + 20 * M, from: r[0], to: r[1] }, { fl: r[3], dep: d0 + 10 * H + 30 * M, arr: d0 + 12 * H + 50 * M, from: r[1], to: r[0] }]
    : [0, 1, 2, 3].map(j => ({ fl: r[2 + j], dep: d0 + (pmo ? 14 : 7) * H + j * 2 * H, arr: d0 + (pmo ? 14 : 7) * H + j * 2 * H + 70 * M, from: j % 2 ? r[1] : r[0], to: j % 2 ? r[0] : r[1] }));
  const days = Math.round((today0 - start) / D) + 14; let lvSet = null;
  const pair = (k, d0, legs, s, code, crew) => { const rel = Math.round((d0 - today0) / D), st = rel < 0 ? 'done' : rel <= 6 ? 'pub' : 'plan', e = legs[legs.length - 1].arr + 30 * M, ft = legs.reduce((x, l) => x + l.arr - l.dep, 0), id = 'demo_cp' + rid('', 8), ym = ymOfK(s), L = JSON.stringify(legs), LA = JSON.stringify(legs.map(l => Object.assign({}, l, { adep: l.dep, aarr: l.arr })));
    q.push(db.prepare(`INSERT INTO cr_pairs(id, code, rot, kind, s, e, ft, legs, comp, rest_cls, cc_extra, ac_type, base, need, st, ym, note, by_uid, t, u, rev) VALUES(?,?,'','flt',?,?,?,?,'C1F1',0,0,'A321','ICN',?,'open',?,'',?,?,?,1)`).bind(id, code, s, e, ft, L, NEED, ym, B('P05'), t0, t0));
    if (ym === ymP) for (const [x] of crew) work(B(x)).ft += ft;
    crew.forEach(([x, pos]) => q.push(db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, as_t, ae_t, ft, aft, legs, comp, ac_type, src, ref, st, ym, note, pos, ack_t, by_uid, t, u) VALUES(?,?,'flt',?,?,?,?,?,?,?,'C1F1','A321','crew',?,?,?,?,?,?,?,?,?)`).bind(rid('wd'), B(x), s, e, st === 'done' ? s : 0, st === 'done' ? e : 0, ft, st === 'done' ? ft : 0, st === 'done' ? LA : L, id, st, ym, code, pos, st === 'done' || (st === 'pub' && rel < 3) ? t0 : 0, B('P05'), t0, t0)));
    return { rel, s, e }; };
  for (let k = 0; k < days; k++) { const d0 = start + k * D, r = RT[k % 4], md = dayOf(d0).slice(5).replace('-', '');
    const a = pair(k, d0, legsOf(d0, r), d0 + 6 * H, `${r[2]}-${md}`, [[CAP[k % 3], 'CAP'], [FO[k % 3], 'FO'], [PUR[k % 3], 'PUR'], [CC[(2 * k) % 7], 'CC'], [CC[(2 * k + 1) % 7], 'CC']]);
    if (a.rel === 4) lvSet = { uid: B(CC[(2 * k) % 7]), nm: (o.DEMO.find(x => x[0] === CC[(2 * k) % 7]) || [])[1], s: d0, e: d0 + D, day: dayOf(d0) };
    if (a.rel >= 0 && k % 2 === 0) pair(k, d0, legsOf(d0, ['GMP', 'CJU', 'VL211', 'VL212', 'VL213', 'VL214'], 1), d0 + 13 * H, `VL211-${md}`, [[CAP[(k + 2) % 3], 'CAP'], [FO[(k + 2) % 3], 'FO']]); }
  /* 3. 지난달: 공항 지점 직원 교대 근무(연장 · 휴일) → 달 마감(아직 마감 전일 때만) → 가상 직원의 달 집계 */
  for (let k = 0; k < new Date(Date.UTC(py, pm, 0)).getUTCDate(); k++) { const d0 = start + k * D, wd = new Date(d0 + KST).getUTCDay(); if (wd === 0) continue; const hol = wd === 6 && k < 7;
    if (wd === 6 && !hol) continue;
    work(B('P10')).ot += wd === 5 ? 60 : 0; work(B('P10')).hol += hol ? 480 : 0;
    q.push(db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ot, hol, src, st, ym, note, by_uid, t, u) VALUES(?,?,'sh',?,?,?,?,'att','done',?,?,?,?,?)`).bind(rid('wd'), B('P10'), d0 + 6 * H, d0 + 15 * H + (wd === 5 ? H : 0), wd === 5 ? 60 : 0, hol ? 480 : 0, ymP, hol ? '휴일 근무' : '', B('P09'), t0, t0)); }
  await run();
  q.push(db.prepare(`INSERT INTO wk_close(ym, st, by_uid, t, n) VALUES(?, 'closed', 'demo', ?, 0) ON CONFLICT(ym) DO NOTHING`).bind(ymP, t0),
    db.prepare(`INSERT INTO wk_month(uid, ym, ft, duty, ot, night, hol, lv, n, u) SELECT uid, ?, SUM(CASE WHEN aft>0 THEN aft ELSE ft END), SUM(CASE WHEN kind IN (${WK_WORK}) THEN (CASE WHEN ae_t>as_t AND as_t>0 THEN ae_t-as_t ELSE e-s END) ELSE 0 END), SUM(ot), SUM(night), SUM(hol), SUM(CASE WHEN kind='lv' THEN days ELSE 0 END), COUNT(*), ? FROM wk_duties WHERE ym=? AND st<>'cancel' AND uid IN (SELECT id FROM users WHERE demo=1) GROUP BY uid ON CONFLICT(uid, ym) DO NOTHING`).bind(ymP, t0, ymP));
  /* 4. 급여 기준 · 지난달 급여(확정 · 공개) — 그달 정기 작업이 이미 있으면 넣지 않음 */
  const BASE = { 실장: [6200000], 파트장: [4600000], 비서: [3300000], 대표이사: [12000000], 본부장: [7500000], 팀장: [5200000], 지점장: [5200000], 통제실장: [5600000], 과장: [4300000], 대리: [3600000], 사원: [3000000], 운항관리사: [4000000], 정비사: [3800000], 기장: [8800000, 70000], 부기장: [5900000, 45000], 사무장: [3500000, 16000], 승무원: [2700000, 12000] };
  const JPB = ['도쿄지점', '오사카지점', '후쿠오카지점'], E0 = {}; o.DEMO.forEach(([id, , , , ttl], i) => { let b = BASE[ttl] || [3200000], head = ['팀장', '지점장', '통제실장', '본부장', '대표이사', '사무장', '실장'].includes(ttl) && !(ttl === '사무장' && id !== 'P29'), fam = 1 + (i % 4), emp = { base: b[0], allow: [{ k: 'meal', nm: '식대', amt: 200000, nontax: 'meal' }].concat(head ? [{ k: 'pos', nm: '직책수당', amt: ttl === '본부장' || ttl === '대표이사' ? 500000 : 300000, ord: 1 }] : []), fam, kids: Math.max(0, Math.min(fam - 1, i % 3)), pct: 100 };
    if (b[1]) { emp.fltRate = b[1]; emp.fltGuar = 0; } if (JPB.includes(o.DEMO[i][2])) emp = { cty: 'JP', base: Math.round(b[0] / 10 / 1000) * 1000, allow: head ? [{ k: 'pos', nm: '役職手当', amt: 50000, ord: 1 }] : [], commute: 12000 + (i % 3) * 4000, deps: i % 3, spouse: i % 2, kaigo: i % 4 === 0 ? 1 : 0, jumin: 12000 + (i % 5) * 2000 };   // 3.66.0 일본 지점 직원 = 일본 급여(엔)
    E0[B(id)] = emp; q.push(db.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?,?,?,?,?) ON CONFLICT(uid, ym) DO NOTHING`).bind(B(id), '2020-01', JSON.stringify(emp), B('P18'), t0)); });
  await run();
  // 이전 시연분을 제외한 정기 작업 유무를 읽고, 교체 시점에도 같은지 확인한다.
  const reg = "SELECT 1 FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'void' AND substr(id,1,5)<>'demo_'";
  const exists = !!await db.prepare(reg).bind(ymP).first();
  q.push(crGuard(db, 'EXISTS (' + reg + ')=?', ymP, +exists));
  if (!exists) {
    // 준비한 급여 입력과 같은 거래에서 만든 월 집계가 다르면 전체 취소한다.
    q.push(crGuard(db, `NOT EXISTS (
      SELECT 1 FROM wk_month m JOIN users u ON u.id=m.uid LEFT JOIN json_each(?1) x ON x.key=m.uid
      WHERE m.ym=?2 AND u.demo=1 AND (x.key IS NULL OR m.ft IS NOT json_extract(x.value,'$.ft')
        OR m.ot IS NOT json_extract(x.value,'$.ot') OR m.hol IS NOT json_extract(x.value,'$.hol') OR m.night IS NOT 0))
      AND (SELECT count(*) FROM wk_month m JOIN users u ON u.id=m.uid WHERE m.ym=?2 AND u.demo=1)=?3`,
      JSON.stringify(W), ymP, Object.keys(W).length));
    const C = await payCfg(db, py), id = 'demo_pr' + rid('', 8);
    let n = 0, gross = 0, net = 0; for (const uid of Object.keys(E0)) { const r = payOne(E0[uid], W[uid], HJ[uid], ymP, C.cfg, null, C.cfgJ); if (!r) continue; n++; if (r.res.cur !== 'JPY') { gross += r.res.gross; net += r.res.net; } q.push(db.prepare(`INSERT INTO pay_slips(run, uid, data, gross, net, note) VALUES(?,?,?,?,?,'')`).bind(id, uid, JSON.stringify({ emp: E0[uid], inp: r.inp, res: r.res }), r.res.gross, r.res.net)); }
    q.push(db.prepare(`INSERT INTO pay_runs(id, ym, kind, seq, st, cfg, year, made_by, made_t, req_t, ok_by, ok_t, open_t, n, gross, net, rev, note, u) VALUES(?,?,'reg',1,'open',?,?,?,?,?,?,?,?,?,?,?,4,'시연 자료',?)`).bind(id, ymP, JSON.stringify({ over: C.over, ins: C.cfg.ins, wage: C.cfg.wage, nontax: C.cfg.nontax, flight: C.cfg.flight, basis: C.cfg.basis }), py, B('P18'), t0 - 9 * D, t0 - 8 * D, B('P22'), t0 - 7 * D, t0 - 7 * D, n, gross, net, t0));
  }
  /* 5. 그룹웨어: 부서 약호(가상 부서만) · 최종 결재권자(비어 있을 때만) · 품의서(팀장 전결 · 부서 공개) · 기안문(나에게 회람) · 휴가(공지된 근무와 겹침) */
  [['영업기획팀', '영기'], ['운항통제실', '운통'], ['정비통제팀', '정통'], ['인사팀', '인사'], ['운항승무1팀', '운승1'], ['운항승무2팀', '운승2'], ['객실본부', '객실'], ['객실승무1팀', '객승1'], ['객실승무2팀', '객승2'], ['객실승무3팀', '객승3'], ['객실승무4팀', '객승4'], ['인천공항지점', '인천']].forEach(([nm, code]) => q.push(db.prepare(`UPDATE depts SET code=? WHERE nm=? AND demo=1 AND code=''`).bind(code, nm)));
  q.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('gw_top', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u WHERE settings.v=''`).bind(B('P39'), t0));
  await run();
  const rich = a => ({ b: a }), P = s => ({ t: 'p', x: [s] }), H2 = s => ({ t: 'h2', x: [s] });
  const d4 = await o.doc('f_pum', '1월 일본 노선 판촉물 제작', { why: rich([P('1월 일본 노선(나리타 · 간사이 · 후쿠오카) 판매 촉진을 위해 공항 배너와 기내 안내 카드를 제작합니다.'), { t: 'ul', x: [['제작 기간: 12월 넷째 주'], ['설치: 인천공항 출국장 · 나리타 · 간사이 카운터']] }]), acct: '광고선전비', items: { rows: [{ nm: '공항 배너(1.2m × 3m)', qty: '6', unit: '85000', amt: '510000' }, { nm: '기내 안내 카드', qty: '3000', unit: '120', amt: '360000' }], sum: { amt: '870000' } }, pay: '거래처: (가상) 한빛기획 · 납품 후 30일', when: dayOf(t0 + 10 * D) }, 'P02', [['apv', [['P01', 'ok', '전결로 진행합니다.']]]], 'done', 1, o.at(1, 10, 0));
  if (d4) q.push(db.prepare(`UPDATE apv_docs SET spec=json_set(spec, '$.tpl', 'pum'), sec='open', keep=5, jeon=1 WHERE id=?`).bind(d4.id));
  const d5 = await o.doc('f_gian', '동계 성수기 근무 협조 요청', { to: '각 부서장', body: rich([H2('1. 목적'), P('동계 성수기 특별 운항 기간(12/20 ~ 1/5) 동안 공항 · 운항 · 객실 부문의 근무 협조를 요청합니다.'), H2('2. 요청 사항'), { t: 'ol', x: [['부서별 휴가 계획을 12월 19일까지 인사팀에 공유'], ['지점 지원 인력 명단 제출(본사 부서별 1명 이상)'], ['연장 근무는 사전 신청 후 진행']] }, P('※ 시연용 가상 문서입니다(벨라에어).')]), att: '지점별 지원 일정표 1부' }, 'P18', [['apv', [['P22', 'ok', '시행하세요.']]]], 'done', 1, o.at(2, 11, 0));
  if (d5) { q.push(db.prepare(`UPDATE apv_docs SET spec=json_set(spec, '$.tpl', 'gian') WHERE id=?`).bind(d5.id), db.prepare(`INSERT INTO gw_circ(doc, uid, by_uid, t) VALUES(?,?,?,?) ON CONFLICT DO NOTHING`).bind(d5.id, me.id, B('P18'), o.at(1, 9, 30)));
    o.message({ id: 'demo_' + rid('', 6), ch: apvCh(me.id), uid: 'sys', body: '[회람] 기안문 — 동계 성수기 근무 협조 요청', card: { k: 'gw', st: 'info', ttl: '[회람] 기안문 — 동계 성수기 근무 협조 요청', ln: [`류나래님이 보냄 · ${d5.dno}`, '문서를 열면 열람 처리됩니다.'], doc: d5.id }, demo: 1, t: o.at(1, 9, 30) }); }
  if (lvSet) { const d6 = await o.doc('f_leave', `연차 휴가(${lvSet.day.slice(5)})`, { kind: '연차', from: lvSet.day, to: lvSet.day, why: '가족 행사' }, CC.find(x => B(x) === lvSet.uid), [['apv', [['P29', 'ok', '']]]], 'done', 1, o.at(0, 8, 0));
    if (d6) q.push(db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES(?,?,'lv',?,?,1,'apv',?,'done',?,'연차','sys',?,?)`).bind(rid('wd'), lvSet.uid, lvSet.s, lvSet.e, d6.id, ymOfK(lvSet.s), t0, t0)); }
  /* 6. 문서 공간: 기본 묶음이 있을 때만 쪽 3개(공개, 둘은 「확인 필요」) */
  const sp = new Set(((await db.prepare(`SELECT id FROM doc_spaces WHERE del=0`).all()).results || []).map(x => x.id)), page = (space, ttl, body, ack, by, tags) => { if (!sp.has(space)) return; const id = 'demo_dp' + rid('', 8), bj = JSON.stringify(body), t = o.at(5, 10, 0);
    q.push(db.prepare(`INSERT INTO doc_pages(id, space, parent, ttl, body, st, rev, pub_rev, pub_ttl, pub_t, ack, dl, tags, ord, by_uid, t, u, del) VALUES(?,?,'',?,?,'pub',1,1,?,?,?,1,?,0,?,?,?,0)`).bind(id, space, ttl, bj, ttl, t, ack ? 1 : 0, tags, B(by), t, t), db.prepare(`INSERT INTO doc_vers(page, rev, ttl, body, by_uid, t, pub_t, note) VALUES(?,1,?,?,?,?,?,'제정')`).bind(id, ttl, bj, B(by), t, t));
    if (ack) ['P01', 'P02', 'P09', 'P29', 'P30'].forEach(x => q.push(db.prepare(`INSERT INTO doc_reads(page, uid, rev, t, ack_rev, ack_t) VALUES(?,?,1,?,1,?) ON CONFLICT DO NOTHING`).bind(id, B(x), t + H, t + H))); };
  page('ds_rule', '취업규칙 — 제3장 근무시간과 휴게', rich([H2('제12조(근무시간)'), P('일반직의 1일 근무시간은 휴게시간을 빼고 8시간, 1주 40시간으로 한다. 시업 · 종업 시각은 09:00 ~ 18:00을 기본으로 하되, 부서 사정에 따라 시차 출퇴근제를 둘 수 있다.'), H2('제13조(휴게)'), P('근무시간이 4시간이면 30분, 8시간이면 1시간 이상의 휴게시간을 근무 중에 준다.'), H2('제14조(교대 · 승무 근무)'), P('공항 · 운항 · 객실 부문의 교대 및 승무 근무는 별도의 근무표에 따르며, 승무원의 비행근무 · 휴식시간은 관계 법령과 회사 운항규정을 따른다.'), P('※ 시연용 가상 문서입니다(벨라에어).')]), 1, 'P18', '근무시간 휴게 승무');
  page('ds_manual', '객실승무원 업무 교범 — 3.2 비행 전 합동 브리핑', rich([P('목적: 운항 · 객실승무원이 비행 전 안전 · 서비스 정보를 같은 기준으로 공유한다.'), { t: 'ol', x: [['보고 시각에 브리핑실 집합(아래 표)'], ['기장 브리핑: 기상 · 예상 요란 · 비행 시간 · 비정상 절차'], ['사무장 브리핑: 탑승객 특이 사항(휠체어 · 비동반 소아 등) · 서비스 순서'], ['비상장비 점검 담당 구역 확인과 서명']] }, { t: 'tbl', hd: 1, x: [[['구분'], ['국제선'], ['국내선']], [['보고 시각'], ['출발 70분 전'], ['출발 60분 전']], [['브리핑 장소'], ['본사 브리핑실'], ['공항 승무원실']]] }, P('※ 시연용 가상 문서입니다(벨라에어).')]), 1, 'P29', '브리핑 객실 교범');
  page('ds_team', '영업기획팀 — 주간 회의 운영', rich([P('매주 화요일 09:00, 지점은 화상으로 참여합니다.'), { t: 'ul', x: [['지난주 예약률 · 판매 실적(일본 · 동남아 · 국내)'], ['프로모션 진행 현황'], ['단체 · 인센티브 문의']] }, P('회의록은 이 쪽 아래에 날짜별로 남깁니다.')]), 0, 'P01', '회의 영업');
  /* 6-2. 자원 예약(판 15): 회의실 2 · 화상회의실 · 업무 차량 2(차량은 총무 담당 승인) · 빔 프로젝터. 이번 주 예약 몇 건 + 승인 대기 1건 */
  { const it = (id, kind, nm, note, appr, mgr, ord) => q.push(db.prepare(`INSERT INTO res_items(id, kind, nm, note, appr, mgr, maxh, ord, del, u) VALUES(?,?,?,?,?,?,0,?,0,?) ON CONFLICT(id) DO NOTHING`).bind('demo_res_' + id, kind, nm, note, appr, JSON.stringify(mgr.map(B)), ord, t0));
    it('r1', 'room', '대회의실(12명)', '본사 7층 · 화상 장비 · 화이트보드', 0, [], 1); it('r2', 'room', '소회의실 A(6명)', '본사 7층', 0, [], 2); it('r3', 'room', '화상회의실(4명)', '본사 6층 · 지점 화상 회의용', 0, [], 3);
    it('c1', 'car', '업무 차량 1(승용 · 5인)', '본사 지하 2층 · 키는 인사팀', 1, ['P18'], 4); it('c2', 'car', '업무 차량 2(승합 · 11인)', '인천공항지점 · 승무원 이동 지원', 1, ['P18'], 5); it('e1', 'etc', '빔 프로젝터', '인사팀 보관', 0, [], 6);
    const d0 = Math.floor((t0 + 9 * H) / D) * D - 9 * H, bk = (n, item, by, day, h1, h2, ttl, st) => q.push(db.prepare(`INSERT INTO res_books(id, item, uid, s, e, ttl, memo, st, grp, by_uid, dec_t, dec_memo, t, u) VALUES(?,?,?,?,?,?,'',?,'','',0,'',?,?) ON CONFLICT(id) DO NOTHING`).bind('demo_rb_' + n, 'demo_res_' + item, B(by), d0 + day * D + h1 * H, d0 + day * D + h2 * H, ttl, st, t0, t0));
    bk(1, 'r1', 'P01', 1, 9, 10, '영업기획팀 주간 회의', 'ok'); bk(2, 'r1', 'P22', 1, 14, 16, '경영 회의', 'ok'); bk(3, 'r2', 'P18', 1, 10, 11, '신입 면접', 'ok'); bk(4, 'r3', 'P09', 2, 13, 14, '도쿄지점 화상 회의', 'ok');
    bk(5, 'c1', 'P02', 2, 9, 12, '여행사 방문(종로)', 'ok'); bk(6, 'c2', 'P29', 3, 5, 8, '새벽 편 승무원 이동', 'req'); bk(7, 'r1', 'P04', 3, 10, 12, '동계 운항 점검 회의', 'ok'); }
  /* 6-3. 계약 · 전자서명(판 16): 완료(만료 임박) · 내 서명 차례 · 반려 · 작성 중 — 지문은 실제 보내기와 같은 방식으로 계산 */
  { const td = new Date(t0 + KST).toISOString().slice(0, 10), yr = +td.slice(0, 4), addD = n => new Date(Date.parse(td + 'T00:00:00Z') + n * D).toISOString().slice(0, 10), U = x => x === 'ME' ? me.id : B(x);
    const ctr = async (n, o) => { const id = 'demo_ct' + n, d = { id, ttl: o.ttl, kind: o.kind, party: o.party, amt: o.amt, ccy: o.ccy || 'KRW', s_d: o.sd, e_d: o.ed, auto: o.auto || 0, notice: o.notice || 0, body: JSON.stringify(rich(o.body)) }, S = o.steps.map(([kind, x], i) => ({ no: i + 1, kind, uid: U(x) }));
      const sent = o.st !== 'draft', hash = sent ? await sha(ctrCanon(d, S, [])) : '', ts = t0 - (o.ago || 5) * D, dno = sent ? `CT-${yr}-${String(900 + n).padStart(4, '0')}` : '';
      q.push(db.prepare(`INSERT INTO ctr_docs(id, dno, ttl, kind, party, amt, ccy, s_d, e_d, auto, notice, body, hash, files_h, st, cur, rev, by_uid, dept, hq, t, u, sent_t, done_t) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'[]',?,?,1,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`)
        .bind(id, dno, d.ttl, d.kind, d.party, d.amt, d.ccy, d.s_d, d.e_d, d.auto, d.notice, d.body, hash, o.st, o.cur || 0, U(o.by), o.dept || '', o.hq || '', ts, t0 - (o.u || 1) * H, sent ? ts : 0, o.st === 'done' ? ts + 2 * D : 0));
      S.forEach((x, i) => { const st = (o.done || [])[i] || 'wait', at = st === 'wait' ? 0 : ts + (i + 1) * 6 * H, sig = st === 'ok' && x.kind === 'sign' ? JSON.stringify({ nm: (DEMO.find(r => B(r[0]) === x.uid) || [0, me.nm])[1], how: 'pw' }) : '';
        q.push(db.prepare(`INSERT INTO ctr_steps(doc, no, kind, uid, st, t, memo, hash, sig) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`).bind(id, x.no, x.kind, x.uid, st, at, st === 'rej' ? o.rejMemo || '' : '', st === 'wait' ? '' : hash, sig));
        if (st !== 'wait') q.push(db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,?,?,?,?,'')`).bind(id, x.uid, x.kind + '_' + st, at, `${x.no}단계`, hash)); });
      (o.cc || []).forEach(x => q.push(db.prepare(`INSERT INTO ctr_cc(doc, uid) VALUES(?,?) ON CONFLICT DO NOTHING`).bind(id, U(x))));
      q.push(db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,'new',?,?,'','')`).bind(id, U(o.by), ts - H, d.ttl)); if (sent) q.push(db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,'send',?,?,?,'')`).bind(id, U(o.by), ts, `${dno} 1판 · ${S.length}단계`, hash)); };
    await ctr(1, { ttl: '(가상) 인천공항 지상조업 용역 계약', kind: '용역', party: '(가상) 스카이그라운드서비스', amt: '480000000', sd: `${yr}-01-01`, ed: addD(40), notice: 30, by: 'P09', dept: '인천공항지점', hq: '공항서비스본부', st: 'done', cur: 3, ago: 330,
      steps: [['rev', 'P21'], ['sign', 'P09'], ['sign', 'P39']], done: ['ok', 'ok', 'ok'], cc: ['P18'], body: [H2('제1조(목적)'), P('본 계약은 인천국제공항에서 갑의 항공기에 대한 지상조업(수하물 · 램프 · 견인) 용역의 범위와 조건을 정한다.'), H2('제2조(계약 기간)'), P('계약 기간은 1년으로 하며, 만료 30일 전까지 서면 통보가 없으면 같은 조건으로 1년 연장한다.')] });
    await ctr(2, { ttl: '(가상) 연말 프로모션 광고 대행 계약', kind: '용역', party: '(가상) 블루하늘커뮤니케이션', amt: '35000000', sd: addD(3), ed: addD(80), by: 'P01', dept: '영업기획팀', hq: '영업본부', st: 'run', cur: 2, ago: 1,
      steps: [['rev', 'P19'], ['sign', 'ME'], ['view', 'P22']], done: ['ok'], body: [H2('제1조(업무 범위)'), P('을은 갑의 연말 프로모션(12/20 ~ 1/5) 온라인 광고 기획 · 집행 · 결과 보고를 수행한다.'), H2('제2조(대금)'), P('계약 금액은 3,500만 원(부가세 별도)이며, 결과 보고 승인 후 30일 이내에 지급한다.')] });
    await ctr(3, { ttl: '(가상) 후쿠오카 판매 대리점 계약', kind: '대리점', party: '(가상) 하카타트래블', amt: '', sd: addD(10), ed: addD(375), auto: 1, notice: 60, by: 'P17', dept: '후쿠오카지점', hq: '영업본부', st: 'rej', cur: 1, ago: 3,
      steps: [['rev', 'P19'], ['sign', 'P17']], done: ['rej'], rejMemo: '수수료율(제4조)을 본사 기준 7%로 맞춘 뒤 다시 올려 주세요.', body: [H2('제4조(판매 수수료)'), P('갑은 을이 판매한 항공권 운임의 8%를 판매 수수료로 지급한다.')] });
    await ctr(4, { ttl: '(가상) 김포공항 라운지 임대차 계약(갱신)', kind: '임대차', party: '(가상) 한국공항운영', amt: '62000000', sd: addD(20), ed: addD(385), by: 'ME', st: 'draft', ago: 0,
      steps: [['rev', 'P21'], ['sign', 'P39']], body: [H2('제1조(임대 대상)'), P('김포국제공항 국내선 청사 3층 라운지(약 210㎡)를 임차한다.')] }); }
  /* 6-4. 게시판(판 18): 전사 공지(필독 1) · 안전 공지 · 부서 글 · 자유 글 · 댓글 */
  { const td = new Date(t0 + KST).toISOString().slice(0, 10), addD = n => new Date(Date.parse(td + 'T00:00:00Z') + n * D).toISOString().slice(0, 10), dOf = x => (DEMO.find(r => r[0] === x) || [])[2] || '';
    const bp = (n, board, by, ago, ttl, body, x) => { x = x || {}; const id = 'demo_bp' + n, ts = t0 - ago * H;
      q.push(db.prepare(`INSERT INTO brd_posts(id, board, dept, ttl, body, by_uid, pin, pin_until, imp, cmts, views, nf, del, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,0,0,?,?) ON CONFLICT(id) DO NOTHING`).bind(id, board, board === 'b_dept' ? dOf(by) : '', ttl, JSON.stringify(rich(body)), B(by), x.pin ? 1 : 0, x.pu || '', x.imp ? 1 : 0, (x.cm || []).length, x.v || 0, ts, ts));
      q.push(db.prepare(`INSERT INTO brd_reads(post, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(id, B(by), ts));
      (x.rd || []).forEach(r => q.push(db.prepare(`INSERT INTO brd_reads(post, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(id, B(r), ts + H)));
      (x.cm || []).forEach(([u, c], i) => q.push(db.prepare(`INSERT INTO brd_cmts(id, post, uid, body, t, del) VALUES(?,?,?,?,?,0) ON CONFLICT(id) DO NOTHING`).bind(id + 'c' + i, id, B(u), c, ts + (i + 1) * H))); };
    bp(1, 'b_notice', 'P18', 20, '(필독) 연말 정보보안 점검 및 비밀번호 변경 안내', [H2('점검 기간'), P(`${addD(1)} ~ ${addD(7)}`), H2('대상 및 조치'), { t: 'ul', x: [['전 임직원: 업무 시스템 비밀번호 변경'], ['부서장: 퇴직 · 전보자 계정 정리 확인'], ['PC 보안 점검 프로그램 실행']] }, P('기한 내 미조치 시 계정이 잠길 수 있습니다.')], { pin: 1, pu: addD(7), imp: 1, v: 64, rd: ['P01', 'P02', 'P19', 'P22', 'P21'] });
    bp(2, 'b_notice', 'P22', 52, '동계 운항 기간 근무 운영 지침 시행', [P('동계 스케줄(10월 마지막 주 ~ 3월 마지막 주) 기간 공항 · 운항 부서의 교대 근무 운영 지침을 시행합니다.'), P('세부 내용은 문서 공간의 「근무 운영 지침」을 열람해 주십시오.')], { v: 88, cm: [['P09', '인천공항지점 교대표 반영하였습니다.']] });
    bp(3, 'b_notice', 'P18', 120, '2026년 하반기 정기 건강검진 일정 안내', [P('지정 검진 기관에서 이달 말까지 받으시기 바랍니다. 검진 결과는 인사팀에 제출하지 않으셔도 됩니다.')], { v: 102 });
    bp(4, 'b_safety', 'P20', 30, '[안전] 겨울철 램프 지역 결빙 주의 및 제빙 절차 재확인', [P('기온 영하 시 램프 지역 이동은 지정 통로를 이용하고, 제빙 작업 중 항공기 주변 접근을 금지합니다.'), { t: 'ol', x: [['제빙 요청은 운항통제실 경유'], ['제빙 후 홀드오버 시간 기록'], ['이상 발견 시 즉시 안전 보고']] }], { imp: 1, v: 47 });
    bp(5, 'b_safety', 'P20', 140, '[보안] 공항 출입증 분실 시 신고 절차', [P('출입증 분실 시 즉시 공항서비스본부와 보안 담당에 신고하고, 재발급 신청서를 제출합니다.')], { v: 39 });
    bp(6, 'b_dept', 'P01', 26, '영업기획팀 주간 회의 자료(12월 2주)', [P('주간 예약률과 프로모션 진행 현황을 정리하였습니다. 회의 전 열람 부탁드립니다.')], { v: 6, cm: [['P02', '동남아 노선 수치 추가하였습니다.']] });
    bp(7, 'b_dept', 'P04', 40, '운항통제실 야간 근무 인수인계 양식 변경', [P('인수인계 항목에 「기상 특보」 · 「NOTAM 변경」 칸이 추가되었습니다.')], { v: 5 });
    bp(8, 'b_free', 'P03', 8, '사내 송년회 장소 추천 받습니다', [P('30명 내외, 본사 근처 추천 부탁드립니다.')], { v: 31, cm: [['P02', '을지로 쪽 한식당 괜찮았습니다.'], ['P18', '예약은 인사팀에서 도와드리겠습니다.']] });
    bp(10, 'b_event', 'P18', 14, '[결혼] 영업기획팀 이서준 파트장', [P('영업기획팀 이서준 파트장이 이번 주 토요일 결혼합니다. 축하 부탁드립니다.'), P('장소: 서울 시내 예식장(상세는 인사팀 문의)')], { v: 58, cm: [['P01', '진심으로 축하합니다!']] });
    bp(9, 'b_free', 'P29', 70, '(사내 동호회) 등산 모임 회원 모집', [P('매월 셋째 주 토요일, 초보도 환영합니다.')], { v: 22 }); }
  /* 6-5. 설문(판 18): 진행 중(송년회 투표, 내가 아직 응답 안 함) · 마감(시스템 만족도, 익명) */
  { const td = new Date(t0 + KST).toISOString().slice(0, 10), addD = n => new Date(Date.parse(td + 'T00:00:00Z') + n * D).toISOString().slice(0, 10), ids = o.DEMO.map(r => r[0]);
    const sv = (id, by, ttl, intro, qs, x) => q.push(db.prepare(`INSERT INTO sv_surveys(id, ttl, intro, by_uid, aud, anon, res, due, qs, st, n, t, u, open_t) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind('demo_' + id, ttl, intro, B(by), JSON.stringify({ all: 1 }), x.anon ? 1 : 0, x.res || 'all', x.due || '', JSON.stringify(qs), x.st, x.n, t0 - x.ago * D, t0 - x.ago * D, t0 - x.ago * D));
    const ans = (id, uid, a, anon, i) => { q.push(db.prepare(`INSERT INTO sv_done(sv, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind('demo_' + id, B(uid), t0 - i * H)); q.push(db.prepare(`INSERT INTO sv_ans(id, sv, uid, ans, t) VALUES(?,?,?,?,?)`).bind('demo_sa_' + id + '_' + (anon ? 'a' + String(i).padStart(3, '0') : uid), 'demo_' + id, anon ? '' : B(uid), JSON.stringify(a), anon ? 0 : t0 - i * H)); };
    const Q1 = [{ k: 'q1', q: '송년회 날짜로 가능한 날을 모두 고르십시오.', type: 'multi', req: 1, opts: ['12/19(금)', '12/22(월)', '12/23(화)', '12/26(금)'] }, { k: 'q2', q: '선호하는 형태', type: 'one', opts: ['한식 회식', '뷔페', '사내 행사(케이터링)'], etc: 1 }, { k: 'q3', q: '하고 싶은 말', type: 'text' }];
    const R1 = ids.slice(0, 38); sv('sv1', 'P18', '사내 송년회 일정 · 형태 투표', '12월 송년회 일정과 형태를 정하려고 합니다. 근무표를 확인하시고 응답해 주십시오.', Q1, { st: 'open', due: addD(4), ago: 3, n: R1.length });
    R1.forEach((id, i) => ans('sv1', id, { q1: [Q1[0].opts[i % 4], Q1[0].opts[(i * 3 + 1) % 4]].filter((v, j, A) => A.indexOf(v) === j), q2: Q1[1].opts[i % 3], ...(i % 7 === 0 ? { q3: ['교대 근무자도 참석할 수 있게 1, 2부로 나눠 주세요.', '장소는 본사 근처가 좋겠습니다.', '경품 추첨 기대합니다!'][i % 3] } : {}) }, 0, i + 2));
    const Q2 = [{ k: 'q1', q: '업무 시스템(SkyDesk Works) 전반 만족도', type: 'score', max: 5, req: 1 }, { k: 'q2', q: '가장 자주 쓰는 기능', type: 'one', opts: ['결재', '근태', '자원 예약', '게시판', '조직도'], req: 1 }, { k: 'q3', q: '개선이 필요한 점', type: 'text' }];
    const R2 = ids.slice(0, 74); sv('sv2', 'P22', '업무 시스템 만족도 조사(익명)', '응답자는 기록되지 않습니다.', Q2, { st: 'closed', due: addD(-5), ago: 20, n: R2.length, anon: 1 });
    R2.forEach((id, i) => ans('sv2', id, { q1: [5, 4, 4, 3, 5, 4, 2, 4][i % 8], q2: Q2[1].opts[[0, 0, 1, 2, 0, 3, 4, 1][i % 8]], ...(i % 9 === 0 ? { q3: ['휴대폰에서 결재선 보기가 편했으면 합니다.', '근태 신청 화면이 빨라졌으면 합니다.', '알림을 메신저로 받고 싶습니다.'][(i / 9) % 3] } : {}) }, 1, i + 30)); }
  /* 6-6. 제증명(판 18): 회사 정보가 비어 있을 때만 가상 회사 정보를 넣음(빼기에서 함께 지움) · 대기 신청 2건 */
  { const pr = await db.prepare(`SELECT v FROM settings WHERE k='pd_rates'`).first(); if (!pr) { const R0 = (k, nm, area, iata, fc, cc, bk, dom) => ({ k, nm: '(가상) ' + nm, area, iata, cur: 'USD', fc, cc, bk, dom, tz: 9, d0: '2026-01-01' });   // 3.68.0 퍼듐 기준표 시연 값(가상 — 실제 항공사 금액 아님), 비어 있을 때만
    q.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('pd_cfg', ?, ?) ON CONFLICT(k) DO NOTHING`).bind(JSON.stringify({ qtI: 15, qtD: 8 }), now()));   // 시연: 당일 왕복(퀵턴) 정액이 보이게
    q.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('pd_rates', ?, ?) ON CONFLICT(k) DO NOTHING`).bind(JSON.stringify([R0('tyo', '도쿄', '일본', 'NRT,HND', 4.2, 3.4, 1, 0), R0('osa', '오사카', '일본', 'KIX', 3.9, 3.1, 1, 0), R0('fuk', '후쿠오카', '일본', 'FUK', 3.6, 2.9, 0, 0), R0('cju', '제주', '국내', 'CJU', 2.1, 1.6, 0, 1), R0('pus', '부산', '국내', 'PUS', 2.1, 1.6, 0, 1)]), now())); } }
  { const co = await db.prepare(`SELECT 1 FROM settings WHERE k IN ('co_nm','co_ceo','co_addr','co_tel') AND v<>'' AND NOT EXISTS (SELECT 1 FROM settings WHERE k='co_demo' AND v='1') LIMIT 1`).first(); if (!co) {
      q.push(crGuard(db, "NOT EXISTS (SELECT 1 FROM settings WHERE k IN ('co_nm','co_ceo','co_addr','co_tel') AND v<>'')"));
      [['co_nm', '(가상) 벨라에어 주식회사'], ['co_ceo', '(가상) 한승원'], ['co_addr', '(가상) 서울특별시 강서구 공항대로 000'], ['co_tel', '02-000-0000'], ['co_demo', '1']].forEach(([k, v]) => q.push(db.prepare(`INSERT INTO settings(k, v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k, v))); }
    [['ce1', 'P03', 'emp', '은행 제출(대출)', '(가상) 하늘은행'], ['ce2', 'P29', 'career', '비자 신청', '(가상) 주한 일본대사관']].forEach(([id, by, kind, pur, sub], i) => q.push(db.prepare(`INSERT INTO cert_reqs(id, uid, kind, purpose, sub, st, t, demo) VALUES(?,?,?,?,?,'req',?,1) ON CONFLICT(id) DO NOTHING`).bind('demo_' + id, B(by), kind, pur, sub, t0 - (i + 1) * 5 * H))); }
  /* 6-7. 교육 관리대장(판 18): 과정 9개 + 가상 직원 이수 기록(일부 만료 · 임박 · 미이수) */
  { const td = new Date(t0 + KST).toISOString().slice(0, 10), addD = n => new Date(Date.parse(td + 'T00:00:00Z') + n * D).toISOString().slice(0, 10);
    const CS = [['tc_sec', '정기 항공 보안 교육', 'safety', 12, { all: 1 }, 4, '항공보안법'], ['tc_safe', '안전관리시스템(SMS) 교육', 'safety', 24, { all: 1 }, 4, '항공안전법'], ['tc_harass', '직장 내 성희롱 예방 교육', 'law', 12, { all: 1 }, 1, '남녀고용평등법'], ['tc_priv', '개인정보 보호 교육', 'law', 12, { all: 1 }, 1, '개인정보 보호법'],
      ['tc_dg', '위험물 취급 교육', 'qual', 24, { jobs: ['gs', 'cc', 'fc'] }, 8, '항공안전법'], ['tc_emer', '비상 탈출 · 비상 장비 정기 훈련', 'qual', 12, { jobs: ['cc', 'fc'] }, 8, '운항규정'], ['tc_crm', 'CRM(승무원 자원 관리)', 'qual', 12, { jobs: ['fc', 'cc'] }, 4, '운항규정'], ['tc_mxhf', '정비 인적 요인 교육', 'qual', 24, { jobs: ['mx'] }, 4, '정비규정'], ['tc_ramp', '램프 안전 · 지상 조업 안전', 'qual', 12, { jobs: ['gs'] }, 4, '지상조업 안전 기준']];
    CS.forEach(([id, nm, cat, vm, tg, h, law], i) => q.push(db.prepare(`INSERT INTO trn_courses(id, nm, cat, valid_m, tgt, hours, prov, law, ord, u, demo) VALUES(?,?,?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO NOTHING`).bind('demo_' + id, nm, cat, vm, JSON.stringify(tg), h, '사내 교육원', law, i * 10, t0)));
    let n = 0; o.DEMO.forEach(([id], k) => CS.forEach(([cid, , , vm, tg]) => { const j = JOB(id); if (!(tg.all || (tg.jobs || []).includes(j))) return; const h = (k * 7 + cid.length * 3) % 23; if (h === 0) return;   // 일부는 미이수
      const ago = h === 1 ? vm * 30 + 20 : h === 2 ? vm * 30 - 30 : 30 + (h * 13) % Math.max(31, vm * 30 - 90), d = addD(-ago); n++;
      const PL = ['본사 교육원', '온라인', '인천 교육장', '김포 교육장'][(k + h) % 4];
      if (h % 5 === 3) { const d0 = addD(-ago - vm * 30); q.push(db.prepare(`INSERT INTO trn_recs(id, uid, course, d, exp, hours, res, note, st, by_uid, t, demo, place, instr, area, kind, unit) VALUES(?,?,?,?,?,?,'pass','',?,?,?,1,?,?,'dom','init','h') ON CONFLICT(id) DO NOTHING`).bind(`demo_tr0_${id}_${cid}`, B(id), 'demo_' + cid, d0, vm ? trnAdd(d0, vm) : '', 4, 'ok', B('P18'), t0 - (ago + vm * 30) * D, '본사 교육원', '(가상) 교육 담당')); }
      q.push(db.prepare(`INSERT INTO trn_recs(id, uid, course, d, exp, hours, res, note, st, by_uid, t, demo, place, instr, area, kind, unit) VALUES(?,?,?,?,?,?,'pass','',?,?,?,1,?,?,?,?,'h') ON CONFLICT(id) DO NOTHING`).bind(`demo_tr_${id}_${cid}`, B(id), 'demo_' + cid, d, vm ? trnAdd(d, vm) : '', 4, 'ok', B('P18'), t0 - ago * D, PL, PL === '온라인' ? '(가상) 온라인 과정' : '(가상) 교육 담당', h % 7 === 4 ? 'ovs' : 'dom', h % 5 === 3 ? 'recur' : 'init')); }));
    q.push(db.prepare(`INSERT INTO trn_recs(id, uid, course, d, exp, hours, res, note, st, by_uid, t, demo) VALUES(?,?,?,?,?,?,'pass',?,'req',?,?,1) ON CONFLICT(id) DO NOTHING`).bind('demo_tr_req1', B('P05'), 'demo_tc_priv', addD(-3), trnAdd(addD(-3), 12), 1, '외부 온라인 교육 수료증 첨부 예정', B('P05'), t0 - 3 * D)); }
  /* 7. 권한: 가상 직원에게 시연용 권한(인사팀 과장 = 인사 · 근태 · 급여 작성, 경영지원본부장 = 급여 책임, 운항관리사 = 승무원 스케줄) */
  [['hr', 3, 'P18'], ['att', 4, 'P18'], ['pay', 3, 'P18'], ['pay', 4, 'P22'], ['crew', 3, 'P05'], ['crew', 4, 'P04'], ['doc', 3, 'P18'], ['mkt', 4, 'P108'], ['mkt', 3, 'P110'], ['mkt', 3, 'P111']].forEach(([sys, lvl, x]) => q.push(db.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES(?,?,?,'u',?,'all','',?,?,?,?) ON CONFLICT(sys, wk, who) DO NOTHING`).bind('demo_' + rid('ac', 6), sys, lvl, B(x), me.id, me.id, t0, t0)));
  await run();
}
async function unseedHR(db, ops) {
  const DU = `(SELECT id FROM users WHERE demo=1)`, DD = `substr(%,1,5)='demo_'`, dd = c => DD.replace('%', c);
  ops.push(...await pdRosterPack(db, [
    db.prepare(`DELETE FROM pay_slips WHERE uid IN ${DU} OR run IN (SELECT id FROM pay_runs WHERE ${dd('id')})`), db.prepare(`DELETE FROM pay_runs WHERE ${dd('id')}`), db.prepare(`DELETE FROM pay_emp WHERE uid IN ${DU}`),
    db.prepare(`DELETE FROM wk_close WHERE by_uid='demo' AND NOT EXISTS (SELECT 1 FROM pay_runs p WHERE p.ym=wk_close.ym AND p.kind NOT IN ('bon','nen') AND p.st IN ('req','done','open'))`),
    db.prepare(`DELETE FROM wk_duties WHERE uid IN ${DU} OR (src='crew' AND ${dd('ref')})`), db.prepare(`DELETE FROM wk_month WHERE uid IN ${DU}`), db.prepare(`DELETE FROM cr_swaps WHERE a_uid IN ${DU} OR b_uid IN ${DU}`), db.prepare(`DELETE FROM cr_pairs WHERE ${dd('id')}`), db.prepare(`DELETE FROM cr_crew WHERE uid IN ${DU}`),
    db.prepare(`DELETE FROM hr_moves WHERE uid IN ${DU} OR ${dd('id')}`), db.prepare(`DELETE FROM hr_emp WHERE uid IN ${DU}`),
    db.prepare(`DELETE FROM ctr_steps WHERE ${dd('doc')}`), db.prepare(`DELETE FROM ctr_cc WHERE ${dd('doc')}`), db.prepare(`DELETE FROM ctr_log WHERE ${dd('doc')}`), db.prepare(`DELETE FROM ctr_docs WHERE ${dd('id')}`),
    db.prepare(`DELETE FROM res_books WHERE ${dd('item')} OR uid IN ${DU}`), db.prepare(`DELETE FROM res_items WHERE ${dd('id')}`),
    db.prepare(`DELETE FROM trn_recs WHERE demo=1 OR uid IN ${DU}`), db.prepare(`DELETE FROM trn_courses WHERE demo=1 AND id NOT IN (SELECT course FROM trn_recs)`),
    db.prepare(`DELETE FROM cert_reqs WHERE demo=1 OR uid IN ${DU}`), db.prepare(`DELETE FROM settings WHERE k IN ('co_nm','co_ceo','co_addr','co_tel') AND (SELECT v FROM settings WHERE k='co_demo')='1'`), db.prepare(`DELETE FROM settings WHERE k='co_demo'`),
    db.prepare(`DELETE FROM sv_ans WHERE ${dd('sv')} OR (uid<>'' AND uid IN ${DU})`), db.prepare(`DELETE FROM sv_done WHERE ${dd('sv')} OR uid IN ${DU}`), db.prepare(`DELETE FROM sv_surveys WHERE ${dd('id')}`),
    db.prepare(`DELETE FROM brd_cmts WHERE ${dd('post')} OR uid IN ${DU}`), db.prepare(`DELETE FROM brd_likes WHERE ${dd('post')} OR uid IN ${DU}`), db.prepare(`DELETE FROM brd_reads WHERE ${dd('post')} OR uid IN ${DU}`), db.prepare(`DELETE FROM gw_blobs WHERE fid IN (SELECT id FROM gw_files WHERE substr(own,1,9)='brd:demo_')`), db.prepare(`DELETE FROM gw_files WHERE substr(own,1,9)='brd:demo_'`), db.prepare(`DELETE FROM brd_posts WHERE ${dd('id')}`),
    db.prepare(`DELETE FROM doc_vers WHERE ${dd('page')}`), db.prepare(`DELETE FROM doc_reads WHERE ${dd('page')} OR uid IN ${DU}`), db.prepare(`DELETE FROM doc_dl WHERE ${dd('page')}`), db.prepare(`DELETE FROM doc_locks WHERE ${dd('page')}`), db.prepare(`DELETE FROM doc_pages WHERE ${dd('id')}`),
    db.prepare(`DELETE FROM gw_blobs WHERE fid IN (SELECT id FROM gw_files WHERE substr(own,1,9)='doc:demo_')`), db.prepare(`DELETE FROM gw_files WHERE substr(own,1,9)='doc:demo_'`),
    db.prepare(`DELETE FROM gw_circ WHERE uid IN ${DU} OR by_uid IN ${DU}`), db.prepare(`DELETE FROM gw_post WHERE uid IN ${DU} OR act_uid IN ${DU}`), db.prepare(`DELETE FROM gw_cmts WHERE uid IN ${DU}`),
    db.prepare(`DELETE FROM acl WHERE wk='u' AND who IN ${DU}`), db.prepare(`DELETE FROM acl_req WHERE who IN ${DU} OR by_uid IN ${DU}`), db.prepare(`UPDATE settings SET v='' WHERE k='gw_top' AND v IN ${DU}`)
  ], `EXISTS (SELECT 1 FROM cr_crew WHERE uid IN ${DU})
       OR EXISTS (SELECT 1 FROM hr_emp WHERE uid IN ${DU} AND job IN ('fc','cc'))`));
}
async function unseed(db, ops) {
  /* 3차: 시연 문서와, 가상 직원이 기안자 · 결재선에 들어 있는 문서(가상 직원이 사라지면 진행할 수 없음)를 함께 지움 */
  const docs = '(SELECT id FROM apv_docs WHERE demo=1)';
  ops.push(db.prepare(`UPDATE apv_docs SET demo=1 WHERE by_uid IN (SELECT id FROM users WHERE demo=1)
    OR id IN (SELECT doc FROM apv_acts WHERE uid IN (SELECT id FROM users WHERE demo=1))`),
    db.prepare(`DELETE FROM msgs WHERE ckey LIKE 'apv:%' AND EXISTS (SELECT 1 FROM apv_docs d
      WHERE d.demo=1 AND substr(ckey,1,length(d.id)+5)='apv:'||d.id||':')`),
    ...['apv_acts','apv_steps','gw_recv','gw_circ','gw_post','gw_cmts'].map(t => db.prepare(`DELETE FROM ${t} WHERE doc IN ${docs}`)),
    db.prepare(`DELETE FROM gw_blobs WHERE fid IN (SELECT id FROM gw_files WHERE own IN (SELECT 'apv:'||id FROM apv_docs WHERE demo=1))`),
    db.prepare(`DELETE FROM gw_files WHERE own IN (SELECT 'apv:'||id FROM apv_docs WHERE demo=1)`),
    db.prepare(`DELETE FROM wk_duties WHERE src='apv' AND ref IN ${docs}`),
    db.prepare('DELETE FROM apv_docs WHERE demo=1'));
  await unseedHR(db, ops);
  ops.push(db.prepare('DELETE FROM mk_rows WHERE demo=1'),
    db.prepare(`DELETE FROM msgs WHERE ch IN (SELECT 'a:' || id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM apv_deleg WHERE uid IN (SELECT id FROM users WHERE demo=1) OR to_uid IN (SELECT id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM reacts WHERE msg IN (SELECT id FROM msgs WHERE demo=1) OR uid IN (SELECT id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM msgs WHERE demo=1 OR ch IN (SELECT id FROM channels WHERE demo=1)`),
    db.prepare(`DELETE FROM ch_mem WHERE ch IN (SELECT id FROM channels WHERE demo=1) OR uid IN (SELECT id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM channels WHERE demo=1`),
    db.prepare(`DELETE FROM users WHERE demo=1`),
    db.prepare(`DELETE FROM depts WHERE demo=1`)
  );
}
/* 3.81.0 업무 감사 기록 — 관리자 전용. 구분(act 앞부분) · 기간(한국 날짜) · 검색(대상 · 이름 · ID · 동작) · 쪽 넘김(id 아래로).
   급여(pay_ · pd_) 기록은 급여 전사 조회(2) 이상 또는 메이커만 — 시스템 관리자는 급여를 보지 않는 원칙. 내려받기(dl=1)는 최대 5,000건 · 감사에 남김 */
const AUD_CAT = { acct: { i: ['login', 'fail', 'lock', 'pw', 'setup', 'recover', 'recover_fail', 'user_new', 'user_reset', 'user_del', 'user_edit', 'invite'] },
  sys: { i: ['settings', 'seed', 'unseed', 'gw_admin', 'dept_area', 'org', 'org_plead', 'push_test', 'emoji', 'audit_export'], l: ['acl_'] },
  pay: { l: ['pay_', 'pd_'] }, hr: { l: ['hr_', 'trn_', 'cert_'] }, att: { l: ['wk_'] }, crew: { l: ['cr_'] },
  gw: { i: ['ch_new'], l: ['apv_', 'brd_', 'gw_', 'doc_', 'res_', 'sv_', 'ctr_'] }, dl: { i: ['cert_print', 'doc_file_get', 'gw_file_get', 'hr_export', 'audit_export'] } };
function audWhere(c) { const W = [], B = []; if (c.i && c.i.length) { W.push(`a.act IN (${c.i.map(() => '?').join(',')})`); B.push(...c.i); } (c.l || []).forEach(x => { W.push(`a.act LIKE ? ESCAPE '!'`); B.push(x.replace(/[!%_]/g, '!$&') + '%'); }); return { w: '(' + W.join(' OR ') + ')', b: B }; }
async function audList(R) {
  const db = R.db, sp = R.url.searchParams, k = sp.get('k') || 'all', dl = sp.get('dl') === '1', u = R.me;
  if (k !== 'all' && !AUD_CAT[k]) return E('구분이 올바르지 않습니다.');
  const payOk = !!u.mk || aclAll(await aclOf(db, u, 'pay'), 2);
  if (k === 'pay' && !payOk) return E('급여 기록은 급여 조회 권한(전사)이 있어야 볼 수 있습니다.', 403);
  const W = [], B = []; if (k !== 'all') { const x = audWhere(AUD_CAT[k]); W.push(x.w); B.push(...x.b); }
  if (!payOk) { const x = audWhere(AUD_CAT.pay); W.push('NOT ' + x.w); B.push(...x.b); }
  const dt = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return null; const x = Date.parse(v + 'T00:00:00Z'); return isNaN(x) || new Date(x).toISOString().slice(0, 10) !== v ? null : x - 9 * 3600e3; }, f = dt(sp.get('from')), to = dt(sp.get('to'));
  if (sp.get('from') && f == null || sp.get('to') && to == null) return E('날짜는 YYYY-MM-DD로 넣어 주세요.');
  if (f != null && to != null && to < f) return E('끝 날짜가 시작 날짜보다 앞입니다.');
  if (f != null) { W.push('a.t >= ?'); B.push(f); } if (to != null) { W.push('a.t < ?'); B.push(to + 86400e3); }
  const tgt=`CASE WHEN a.act IN ('okr_new','okr_del') AND instr(a.tgt,' ')>0 THEN '' ELSE a.tgt END`;
  const q = str(sp.get('q') || '', 40).trim(); if (q) { const lk = '%' + q.replace(/[!%_]/g, '!$&') + '%'; W.push(`(${tgt} LIKE ? ESCAPE '!' OR a.act LIKE ? ESCAPE '!' OR u.nm LIKE ? ESCAPE '!' OR u.lid LIKE ? ESCAPE '!')`); B.push(lk, lk, lk, lk); }
  const bf = +sp.get('before') || 0; if (bf > 0) { W.push('a.id < ?'); B.push(bf); }
  const n = dl ? 5000 : Math.min(Math.max(+sp.get('n') || 100, 1), 300);
  const rows = (await db.prepare(`SELECT a.id, a.t, a.act, ${tgt} AS tgt, a.uid, substr(a.ip_h, 1, 8) AS ip, a.ua, u.nm, u.lid FROM audit a LEFT JOIN users u ON u.id=a.uid ${W.length ? 'WHERE ' + W.join(' AND ') : ''} ORDER BY a.id DESC LIMIT ?`).bind(...B, n + 1).all()).results || [];
  const more = rows.length > n; if (more) rows.pop();
  if (dl) await audit(R, 'audit_export', `${k}${sp.get('from') || sp.get('to') ? ` ${sp.get('from') || ''}~${sp.get('to') || ''}` : ''}${q ? ' q=' + q : ''} · ${rows.length}건`);
  return J({ ok: true, rows: rows.map(r => ({ id: r.id, t: r.t, act: r.act, tgt: r.tgt || '', nm: r.nm || '', lid: r.lid || '', ip: r.ip || '', ua: r.ua || '' })), more, pay: payOk ? 1 : 0 });
}
/* 3.80.2: 사용자 부서는 조직도(depts)에 있는 부서만 — 조직도가 비어 있으면(첫 설정) 자유 입력 */
async function deptBad(db, nm) { if (!nm) return ''; const n = await db.prepare(`SELECT COUNT(*) AS n FROM depts WHERE del=0`).first(); if (!n || !n.n) return ''; const x = await db.prepare(`SELECT 1 AS x FROM depts WHERE nm=? AND del=0`).bind(nm).first(); return x ? '' : `부서 「${nm}」는 조직도에 없습니다. 조직도의 부서를 골라 주세요.`; }
/* 3.90.0 E8-④ 회사 전체 자료 내보내기(관리자): 표 목록 → 표마다 1,000줄씩. 로그인 · 알림 기기 · 잠금 기록 · 첨부 파일 본문 · 비밀번호 값 · IP 소금은 빼고, 급여 · 퍼듐 표는 메이커 또는 급여 전사 조회(2) 이상만 */
const EXP_SKIP = new Set(['meta', 'sessions', 'auth_fail', 'push_subs', 'gw_blobs']), EXP_COLX = { users: ['pw_salt', 'pw_hash', 'pw_iter'], hr_one: ['pnote'] };   // 판 35: 1:1 면담자 메모는 내보내지 않음
EXP_SKIP.add('hr_one'); EXP_SKIP.add('hr_okr');
const expPay = t => /^(pay_|pd_)/.test(t);
async function adminExport(R) {
  const db = R.db, u = R.me, q = R.url.searchParams, payOk = !!u.mk || aclAll(await aclOf(db, u, 'pay'), 2);
  const T = ((await db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`).all()).results || []).map(x => x.name).filter(t => !EXP_SKIP.has(t) && !t.startsWith('bc_') && /^[a-z][a-z0-9_]*$/.test(t));   // 판 34(W560-03): bc_* 표는 업무용 내보내기에서 뺌(목록 · 직접 지정 모두 — 복구 전용 백업은 4단계)
  const t = q.get('t');
  if (!t) { const A = T.filter(x => !(expPay(x) && !payOk)), c = A.length ? await db.prepare(`SELECT ${A.map((x, i) => `(SELECT COUNT(*) FROM ${x}) AS c${i}`).join(', ')}`).first() : {}, out = T.map(x => expPay(x) && !payOk ? { t: x, n: 0, no: 1 } : { t: x, n: (c || {})['c' + A.indexOf(x)] || 0 });   // 한 번의 조회로 모든 표 줄 수(무료 요금제의 요청당 조회 50회 한도)
    await audit(R, 'export_list', `${out.length}개 표`); return J({ ok: true, tables: out, pay: payOk ? 1 : 0, skip: [...EXP_SKIP] }); }
  if (!T.includes(t)) return E('내보낼 수 없는 표입니다.');
  if (expPay(t) && !payOk) return E('급여 · 퍼듐 자료는 메이커 또는 급여 전사 조회 이상만 내보낼 수 있습니다.', 403);
  const after = Math.max(0, parseInt(q.get('after'), 10) || 0), N = 1000;
  const W = t === 'msgs' || t === 'reacts' || t === 'pins' ? (t === 'msgs' ? ` AND ch NOT IN (SELECT id FROM channels WHERE kind IN ('dm','priv'))` : ` AND msg NOT IN (SELECT m.id FROM msgs m JOIN channels c ON c.id=m.ch WHERE c.kind IN ('dm','priv'))`) : '';   // DM · 비공개 채널 글은 빼고(사생활)
  const rows = (await db.prepare(`SELECT rowid AS _r, * FROM ${t} WHERE rowid > ?${W} ORDER BY rowid LIMIT ?`).bind(after, N + 1).all()).results || [];
  const more = rows.length > N; if (more) rows.length = N; const X = EXP_COLX[t] || [];
  if(t==='audit') for(const r of rows) if(['okr_new','okr_del'].includes(r.act)&&r.tgt?.includes(' ')) r.tgt='';
  const out = rows.map(r => { const o = {}; for (const k in r) if (k !== '_r' && !X.includes(k) && !(t === 'settings' && r.k === 'ipsalt')) o[k] = r[k]; return o; }).filter(o => !(t === 'settings' && Object.keys(o).length === 0));
  if (!after) await audit(R, 'export_tbl', t);
  return J({ ok: true, t, rows: out, more: more ? 1 : 0, next: rows.length ? rows[rows.length - 1]._r : after });
}
/* 3.90.1 E8-⑤ 계획 정지 · 장애 공지: settings 'sysntc' = { id, kind: plan(계획 정지) | down(장애) | done(복구) | info, ttl, body, from, to(밀리초, 0 = 정하지 않음), t, by }. 끝 시각이 지나면 보이지 않음 */
async function sysNtc(db) { const r = await db.prepare(`SELECT v FROM settings WHERE k='sysntc'`).first(), o = jp(r && r.v, null); if (!o || !o.ttl) return null; const t = now(); if (o.to && t > o.to) return null; if (o.show && t < o.show) return null; return { id: o.id, kind: o.kind, ttl: o.ttl, body: o.body || '', from: o.from || 0, to: o.to || 0, t: o.t }; }
/* 3.140.0 사용자 등록 · 수정에서 직군 · 승무원 등급 · 기지 — 인사 카드(없으면 입사일 = 오늘로 만듦) · 승무원 명부를 같은 묶음으로. 일반직으로 바꿀 때 카드가 없으면 만들지 않음 */
async function usJobSt(db, uid, b, t, ttl) {
  const job = b.job; if (!HR_JOB.includes(job)) return '직군이 올바르지 않습니다.';
  const cr = job === 'fc' || job === 'cc', rank = cr ? (CR_RANK[job].includes(b.rank) ? b.rank : CR_RANK[job][CR_RANK[job].length - 1]) : '', bs = str(b.base, 4).toUpperCase(), base = /^[A-Z]{3,4}$/.test(bs) ? bs : (cr ? 'ICN' : '');
  if (job === 'gen') return [db.prepare(`UPDATE hr_emp SET job='gen', u=? WHERE uid=?`).bind(t, uid)];
  const jd = new Date(t + (await coTz(db)) * 3600e3).toISOString().slice(0, 10);
  const st = [db.prepare(`INSERT INTO hr_emp(uid, join_d, etype, job, grade, base, st, u) VALUES(?,?,'reg',?,?,?,'on',?) ON CONFLICT(uid) DO UPDATE SET job=excluded.job, base=CASE WHEN excluded.base<>'' THEN excluded.base ELSE hr_emp.base END, u=excluded.u`).bind(uid, jd, job, str(ttl, 30), base, t)];
  if (cr) st.push(db.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,'[]',?) ON CONFLICT(uid) DO UPDATE SET rnk=excluded.rnk, u=excluded.u`).bind(uid, rank, t));
  return st;
}
/* 3.141.0 G4 사용자 추가 언어: settings 'lang:<코드>' = { nm, dict: { 한국어 문구: 번역 } } — 비운 문구는 화면에서 한국어 그대로. 영어(en) · 한국어(ko)는 내장이라 만들 수 없음 */
const LANG_RE = /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/, LANG_MAX = 9000, LANG_BYTES = 900000;
async function langGet(R) {
  const db = R.db, c = R.path[1];
  if (!c) {
    const rows=await db.prepare(`SELECT substr(k,6) code,json_extract(v,'$.nm') nm,json_extract(v,'$.u') u,
      COALESCE(json_extract(v,'$.n'),(SELECT count(*) FROM json_each(settings.v,'$.dict'))) n
      FROM settings WHERE k LIKE 'lang:%' ORDER BY k`).all();
    return J({ok:true,langs:rows.results||[]});
  }
  if (!LANG_RE.test(c)) return NF(); const r = await db.prepare(`SELECT v FROM settings WHERE k=?`).bind('lang:' + c).first(); if (!r) return NF(); const o = jp(r.v, {}); return J({ ok: true, code: c, nm: o.nm || c, dict: o.dict || {}, u: o.u || 0 });
}
async function langSave(R) {
  const db = R.db, b = R.body || {}, c = String(R.path[2] || '').toLowerCase();
  if (!LANG_RE.test(c) || c === 'ko' || c === 'en' || c.startsWith('ko-') || c.startsWith('en-')) return E('언어 코드는 영문 소문자 2 ~ 3자(예: ja, vi, zh-tw)로 입력해 주세요. 한국어 · 영어는 이미 있습니다.');
  if (R.path[3] === 'del') { await db.batch([db.prepare(`DELETE FROM settings WHERE k=?`).bind('lang:' + c), bump(db)]); await audit(R, 'lang_del', c); return J({ ok: true }); }
  const nm = str(b.nm, 30); if (!nm) return E('언어 이름을 입력해 주세요(예: 日本語).');
  const src = b.dict && typeof b.dict === 'object' && !Array.isArray(b.dict) ? b.dict : {}, dict = {}; let n = 0;
  for (const [k0, v0] of Object.entries(src)) { const k = String(k0).trim(), v = String(v0 == null ? '' : v0).trim(); if (!k || !v) continue; if (k.length > 400 || v.length > 600) return E('문구 하나는 400자, 번역은 600자까지입니다.'); if (!/[가-힣]/.test(k)) continue; dict[k] = v; if (++n > LANG_MAX) return E(`문구는 ${LANG_MAX}개까지 저장할 수 있습니다.`); }
  const v = JSON.stringify({ nm, dict, n:Object.keys(dict).length, u: now(), by: R.me.id }); if (enc.encode(v).length > LANG_BYTES) return E('문구표가 너무 큽니다. 긴 문구를 줄여 주세요.');
  await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES(?, ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind('lang:' + c, v, now()), bump(db)]); await audit(R, 'lang_save', `${c} ${n}`); return J({ ok: true, code: c, n });
}
/* 자사기 위치 — FR24(15편씩), 키가 있는 airplanes.live, 공개 자료원 순. 가상 응답에서는 외부 조회 없음. */
const ADSB_RE = /^[A-Z]{3}[0-9]{1,4}[A-Z]?$/, ADSB_MAX = 40;
// 3.144.4 실제 사이트(Cloudflare 서버)에서는 adsb.fi 403 · adsb.lol 429(Ground 12/22 확인), airplanes.live는 키 필요 — 키 없는 무료 자료는 사실상 안 됨.
//   AIRPLANES_LIVE_KEY(X-API-Key)가 있으면 airplanes.live를 먼저. 403 · 429를 받은 자료원은 5분 건너뜀(Cache API 표시)
const ADSB_SRC = [['airplanes.live', 'https://api.airplanes.live/v2/callsign/', 'AIRPLANES_LIVE_KEY'], ['adsb.fi', 'https://opendata.adsb.fi/api/v2/callsign/'], ['adsb.lol', 'https://api.adsb.lol/v2/callsign/']];
async function adsbSkip(R, nm, set) {
  const cache = typeof caches !== 'undefined' && caches.default; if (!cache) return false;
  const id = R.url.origin + '/.sd-cache/positions/skip?source=' + encodeURIComponent(nm);
  try { if (!set) return !!(await cache.match(id)); bg(R, Promise.resolve().then(() => cache.put(id, new Response('1', { headers: { 'Cache-Control': 'public, max-age=300' } })))); } catch {}
  return false;
}
const adsbNumber = v => typeof v==='number'&&Number.isFinite(v) ? v :
  typeof v==='string'&&v.trim()&&Number.isFinite(+v) ? +v : null;
function adsbRow(a,at){
  if(!a || typeof a!=='object')return null;
  const cs=str(a.flight||a.callsign,12).toUpperCase(),lat=adsbNumber(a.lat),lon=adsbNumber(a.lon);
  if(!ADSB_RE.test(cs)||lat==null||lon==null||Math.abs(lat)>90||Math.abs(lon)>180)return null;
  const ground=a.alt_baro==='ground'||a.on_ground===true||a.on_ground===1;
  const alt=ground?0:adsbNumber(a.alt_baro??a.alt),gs=adsbNumber(a.gs??a.gspeed),track=adsbNumber(a.track);
  const age=adsbNumber(a.seen_pos??a.seen),ts=typeof a.timestamp==='string'?Date.parse(a.timestamp):NaN;
  const stamp=Number.isFinite(ts)?Math.min(ts,at):age!=null&&age>=0?at-age*1000:null;
  const taxi=alt===0&&gs!=null&&gs>=0&&gs<50;
  return {cs,r:str(a.r||a.reg,12),t:str(a.t||a.type,6),lat,lon,alt:alt==null?null:Math.round(alt),
    gnd:ground||taxi?1:0,gs:gs==null?null:Math.round(gs),trk:track==null?null:Math.round(track),stamp};
}
async function adsbFetch(R,url,list,headers,fr24=!!headers){
  const cache=typeof caches!=='undefined'&&caches.default;
  const id=R.url.origin+'/.sd-cache/positions/v2?source='+encodeURIComponent(url);
  if(cache)try{
    const res=await cache.match(id);
    if(res){
      const c=await res.json();
      if(Array.isArray(c.rows)&&c.exp>now())return {st:200,rows:c.rows};
    }
  }catch{} // 캐시 오류는 조회 실패와 별도
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),6000);
  try{
    const res=await fetch(url,{signal:ac.signal,redirect:'error',headers:{
      'User-Agent':'SkyDesk-Works (ac-note.com)',Accept:'application/json',...headers}});
    if(res.status!==200)return {st:res.status};
    const j=await res.json(),raw=fr24?j?.data:Array.isArray(j?.ac)?j.ac:j?.aircraft;
    if(!Array.isArray(raw)||j.error||j.success===false)return {st:0};
    const at=now(),rows=raw.map(a=>adsbRow(a,at)).filter(a=>a&&list.includes(a.cs));
    if(raw.length&&!rows.length)return {st:0};
    // 인증 응답은 공개 캐시가 명시된 경우만. 원문·인증 헤더 대신 요청한 편의 표시 필드만 저장.
    const cc=res.headers.get('Cache-Control')||'';
    const ages=[...cc.matchAll(/\b(?:s-maxage|max-age)\s*=\s*"?(\d+)/ig)].map(m=>+m[1]);
    const ttl=Math.min(30,...ages)-Math.max(0,Number(res.headers.get('Age')||0));
    // 공개 지시문 자체만 인정한다. 확장 지시문 이름·따옴표 안의 public은 제외한다.
    const isPublic=cc.replace(/"(?:[^"\\]|\\.)*"/g,'""').split(',').some(d=>d.trim().toLowerCase()==='public');
    if(cache&&ttl>0&&(!headers||isPublic)&&!/\b(private|no-store|no-cache)\b/i.test(cc)&&
       !res.headers.has('set-cookie')&&!/(?:\*|authorization|cookie|x-api-key)/i.test(res.headers.get('Vary')||'')){
      const value=new Response(JSON.stringify({rows,exp:at+1000*ttl}),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age='+ttl}});
      bg(R,Promise.resolve().then(()=>cache.put(id,value)));
    }
    return {st:200,rows};
  }catch{return {st:0};}finally{clearTimeout(timer);}
}
async function adsbGet(R) {
  const q = R.url.searchParams, list = [...new Set(String(q.get('c') || '').toUpperCase().split(',').map(x => x.trim()).filter(x => ADSB_RE.test(x)))];
  if (!list.length) return E('조회할 편명(호출부호)이 없습니다.'); if (list.length > ADSB_MAX) return E(`한 번에 ${ADSB_MAX}편까지 조회합니다.`);
  const env=R.env||{},issues=[],pick=(rows,src,missing=[])=>{
    const M=new Map(),t=now();
    for(const x of rows){
      if(!x)continue;
      const old=M.get(x.cs);
      if(!old||(x.stamp??-1)>(old.stamp??-1))M.set(x.cs,x);
    }
    return J({ok:true,src,t,...(missing.length?{partial:1,issues}:issues.includes('fr402')?{issues:['fr402']}:{}),ac:list.map(q=>{
      if(!M.has(q))return {q,k:'c',none:1,...(missing.includes(q)?{unavailable:1}:{})};
      const {stamp,...x}=M.get(q);
      return {q,k:'c',...x,seen:stamp==null?null:Math.max(0,Math.round((t-stamp)/1000))};
    })});
  };
  if (env.G_ADSB_FAKE === 'lim') return J({ ok: false, lim: 1, err: '위치 자료원이 응답하지 않습니다(시험). 잠시 후 다시 불러오세요.' }, 503);
  if (env.G_ADSB_FAKE) { const rows = []; for (const v of list) { let h = 0; for (const ch of v) h = (h * 31 + ch.charCodeAt(0)) >>> 0; if (h % 5 === 0) continue;
      rows.push({ flight: v, r: 'HL8' + (h % 900 + 100), lat: 33 + (h % 900) / 100, lon: 126 + (h % 1100) / 100, alt_baro: 20000 + h % 15000, gs: 400 + h % 80, track: h % 360, seen_pos: h % 20 }); }
    return pick(rows.map(a=>adsbRow(a,now())), 'fake (시험)'); }
  const tried=[],found=[];
  let rest=list;
  if(env.FR24_API_KEY){
    while(rest.length){
      const part=rest.slice(0,15);
      const x=await adsbFetch(R,'https://fr24api.flightradar24.com/api/live/flight-positions/full?callsigns='+encodeURIComponent(part.join(',')),part,
        {Authorization:'Bearer '+env.FR24_API_KEY,'Accept-Version':'v1'});
      if(!x.rows){
        if(x.st===402)issues.push('fr402');
        if(x.st===401||x.st===403)issues.push('frAccess');
        tried.push('Flightradar24 '+(x.st||'응답 없음'));break;
      }
      found.push(...x.rows);
      rest=rest.slice(part.length);
    }
    if(!rest.length)return pick(found,'Flightradar24');
  }
  for(const [nm,base,kn] of ADSB_SRC){
    if(kn&&!env[kn])continue;   // 키가 필요한 자료원은 키가 있을 때만
    if(await adsbSkip(R,nm)){if(kn)issues.push('alWait');tried.push(nm+' 잠시 건너뜀');continue;}
    const r=await adsbFetch(R,base+rest.map(encodeURIComponent).join(','),rest,kn?{'X-API-Key':env[kn]}:undefined,false);
    if(kn&&(r.st===401||r.st===403))issues.push('alAccess');
    if(kn&&r.st===429)issues.push('alLimit');
    if(r.st===429||r.st===403)await adsbSkip(R,nm,1);
    if(r.rows)return pick([...found,...r.rows],(found.length?'Flightradar24 + ':'')+nm+' (ODbL)');
    tried.push(nm+' '+(r.st===429?'사용 한도 초과':r.st||'응답 없음'));
  }
  // 뒤 묶음과 모든 대체 자료원이 실패해도 앞에서 확인한 위치는 유지한다.
  if(found.length)return pick(found,'Flightradar24',rest);
  return J({ ok: false, lim: 1, issues, paid: env.FR24_API_KEY || env.AIRPLANES_LIVE_KEY ? 1 : 0, err: '위치 자료원이 응답하지 않습니다(' + tried.join(' · ') + '). 잠시 후 다시 불러오세요.', tried }, 503);
}
async function admin(R) {
  const db = R.db, p = R.path, m = R.m, b = R.body || {};
  if (p[1] === 'export' && m === 'GET') return adminExport(R);
  if (p[1] === 'lang' && p[2] && m === 'POST') return langSave(R);   // 3.141.0 G4
  if (p[1] === 'sysntc') {
    if (m === 'GET') { const r = await db.prepare(`SELECT v FROM settings WHERE k='sysntc'`).first(); return J({ ok: true, ntc: jp(r && r.v, null) }); }
    if (m !== 'POST') return NF();
    if (b.off) { await db.prepare(`DELETE FROM settings WHERE k='sysntc'`).run(); await audit(R, 'sysntc_off', ''); return J({ ok: true, ntc: null }); }
    const kind = ['plan', 'down', 'done', 'info'].includes(b.kind) ? b.kind : 'info', ttl = str(b.ttl, 80), body = str(b.body, 400), num = v => { const n = Math.floor(Number(v) || 0); return n > 0 && n < 4102444800000 ? n : 0; }, from = num(b.from), to = num(b.to), show = num(b.show);
    if (!ttl) return E('제목을 입력해 주세요.'); if (from && to && to <= from) return E('끝 시각은 시작 시각보다 뒤여야 합니다.'); if (to && to <= now()) return E('끝 시각이 이미 지났습니다.');
    const o = { id: rid('nt', 6), kind, ttl, body, from, to, show, t: now(), by: R.me.id };
    await db.prepare(`INSERT INTO settings(k, v, u) VALUES('sysntc', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify(o), now()).run(); await audit(R, 'sysntc_set', `${kind} ${ttl}`);
    return J({ ok: true, ntc: o });
  }
  if (p[1] === 'users' && !p[2] && m === 'GET') { const HJ = {}, CJ = {}; ((await db.prepare(`SELECT uid, job, base FROM hr_emp`).all()).results || []).forEach(r => HJ[r.uid] = r); ((await db.prepare(`SELECT uid, rnk FROM cr_crew`).all()).results || []).forEach(r => CJ[r.uid] = r.rnk); return J({ ok: true, users: ((await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0 ORDER BY dept, nm`).all()).results || []).map(x => Object.assign(pub(x), { job: HJ[x.id] ? HJ[x.id].job || 'gen' : null, jbase: HJ[x.id] ? HJ[x.id].base || '' : '', rank: CJ[x.id] || '', tf: x.tf_on ? 1 : 0, lid: x.lid, must_change: x.must_change ? 1 : 0, mob_open: x.mob_open ? 1 : 0, rev: x.rev ? 1 : 0, pg: x.pg == null || x.pg === '' ? null : x.pg, mk: x.mk ? 1 : 0, u: x.u || 0 })) }); }
  if (p[1] === 'users' && !p[2] && m === 'POST') {
    const auto = !!b.auto, nm = str(b.nm, 40), role = ['A', 'E', 'V'].includes(b.role) ? b.role : 'E'; let lid = auto ? await nextLid(db) : lidRaw(b.lid);
    if (!lidOk(lid)) return E('ID는 영문 · 숫자 · . _ - 로 30자 이내로 지정해 주세요.'); if (!nm) return E('이름을 입력해 주세요.');
    const dup = await db.prepare(`SELECT 1 AS x FROM users WHERE lower(lid)=lower(?)`).bind(lid).first(); if (dup) return E('이미 쓰는 ID입니다.');
    const pg0 = pgNorm(b.pg); if (pg0 === false) return E('사용 화면 목록이 올바르지 않습니다. 지금 판에 없는 화면 이름이 들어 있습니다.');
    { const db0 = await deptBad(db, orgNm(str(b.dept, 40))); if (db0) return E(db0); }
    const tmp = tmpPw(), P = await setPw(tmp), id = rid('u'), t = now();
    const hq0 = await db.prepare(`SELECT hq FROM depts WHERE nm=? AND del=0`).bind(str(b.dept, 40)).first();
    for (let k = 0; ; k++) { try { await db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, role, email, tel, pw_salt, pw_hash, pw_iter, must_change, ct, u, rev, pg) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?,?)`).bind(id, lid, nm, orgNm(str(b.dept, 40)), hq0 ? hq0.hq : '', orgNm(str(b.part, 40)), str(b.ttl, 30), stnsOf({ stn: str(b.stn, 40) }).join(','), role, str(b.email, 80), str(b.tel, 30), P.salt, P.hash, P.iter, t, t, b.rev ? 1 : 0, pg0).run(); break; } catch (e) { if (!auto || k >= 4 || !/UNIQUE/i.test(String(e && e.message))) { if (/UNIQUE/i.test(String(e && e.message))) return E('이미 쓰는 ID입니다.'); throw e; } lid = await nextLid(db); } }   // 판 25.1: 동시에 자동 발급하면 다음 번호로
    if (HR_JOB.includes(b.job) && b.job !== 'gen') { const st = await usJobSt(db, id, b, t, b.ttl); if (Array.isArray(st)) try { await db.batch(st); } catch (e) { } }   // 3.139.0 사용자 등록에서 직군을 고르면 인사 카드(입사일 = 오늘) · 승무원은 명부(등급 · 기지)까지
    await bump(db).run(); await audit(R, 'user_new', lid);
    return J({ ok: true, id, tmp, lid });
  }
  if (p[1] === 'users' && p[2]) {
    const x = await db.prepare(`SELECT * FROM users WHERE id=? AND del=0 AND bot=0`).bind(p[2]).first(); if (!x) return NF();
    if (p[3] === 'tfoff' && m === 'POST') {   // 3.91.0 휴대폰을 잃은 사람의 2단계 인증 끄기(관리자). 메이커 계정은 메이커만
      if (x.mk && !R.me.mk) return E('메이커 계정의 2단계 인증은 메이커만 끌 수 있습니다.', 403);
      await db.batch([db.prepare(`UPDATE users SET tf_on=0, tf_sec='', tf_tmp='', tf_rc='', u=? WHERE id=?`).bind(now(), x.id), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id)]); await audit(R, 'tf_reset', x.lid, x.id); return J({ ok: true });
    }
    if (p[3] === 'reset' && m === 'POST') {
      let lid = x.lid; if (!lid) { lid = b.auto ? await nextLid(db) : lidRaw(b.lid); if (!lidOk(lid)) return E('로그인 ID(사번)를 지정해 주세요. 영문 · 숫자 · . _ - 30자까지.'); const dup = await db.prepare(`SELECT 1 AS x FROM users WHERE lower(lid)=lower(?)`).bind(lid).first(); if (dup) return E('이미 쓰는 ID입니다.'); }
      const tmp = tmpPw(), P = await setPw(tmp); await db.batch([db.prepare(`UPDATE users SET lid=?, pw_salt=?, pw_hash=?, pw_iter=?, must_change=1, u=? WHERE id=?`).bind(lid, P.salt, P.hash, P.iter, now(), x.id), bump(db), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id)]); await audit(R, 'user_reset', lid); return J({ ok: true, tmp, lid }); }
    if (p[3] === 'maker' && m === 'POST') return aclMaker(R, x);   // 판 8: 메이커 지정 · 해제(메이커만)
    if (p[3] === 'del' && m === 'POST') {
      if (x.id === R.me.id) return E('지금 로그인한 본인은 삭제할 수 없습니다.');
      if (x.mk) return E('메이커 계정은 삭제할 수 없습니다. 메이커 지정을 먼저 풀어 주세요.');
      if (x.role === 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자는 삭제할 수 없습니다.'); }
      await db.batch([db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(now(), x.id), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM apv_deleg WHERE uid=? OR to_uid=?`).bind(x.id, x.id), bump(db)]); await audit(R, 'user_del', x.lid); await apvDelegOffSafe(R, x.id); return J({ ok: true });
    }
    if (!p[3] && m === 'POST') {
      const role = ['A', 'E', 'V'].includes(b.role) ? b.role : x.role;
      if (x.mk && role !== 'A') return E('메이커 계정은 관리자여야 합니다. 메이커 지정을 먼저 풀어 주세요.');
      if (x.role === 'A' && role !== 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자의 권한은 바꿀 수 없습니다.'); }
      const nd = b.dept != null ? orgNm(str(b.dept, 40)) : x.dept, hq0 = await db.prepare(`SELECT hq FROM depts WHERE nm=? AND del=0`).bind(nd).first(), hq = hq0 || (nd && nd === x.dept ? { hq: x.hq || '' } : null);   // W539-02: 부서 그대로면(조직도에서 빠진 옛 부서도) 본부 유지, 비우면 본부도 비움
      if (nd !== x.dept) { const db0 = await deptBad(db, nd); if (db0) return E(db0); }
      const pg1 = b.pg === undefined ? (x.pg == null ? null : x.pg) : pgNorm(b.pg); if (pg1 === false) return E('사용 화면 목록이 올바르지 않습니다. 지금 판에 없는 화면 이름이 들어 있습니다.'); const rev1 = b.rev == null ? (x.rev ? 1 : 0) : (b.rev ? 1 : 0);
      const st = [db.prepare(`UPDATE users SET rev=?, pg=?, hq=?, part=?, nm=?, dept=?, ttl=?, stn=?, role=?, email=?, tel=?, u=? WHERE id=?`).bind(rev1, pg1, hq ? hq.hq : '', b.part != null ? orgNm(str(b.part, 40)) : (b.dept != null && nd !== x.dept ? '' : x.part || ''), str(b.nm, 40) || x.nm, nd, b.ttl != null ? str(b.ttl, 30) : x.ttl, b.stn != null ? stnsOf({ stn: str(b.stn, 40) }).join(',') : x.stn, role, b.email != null ? str(b.email, 80) : x.email, b.tel != null ? str(b.tel, 30) : x.tel, now(), x.id), bump(db)];
      if (b.job != null) { const js = await usJobSt(db, x.id, b, now(), b.ttl != null ? b.ttl : x.ttl); if (!Array.isArray(js)) return E(js);
        const rank=CR_RANK[b.job]?.includes(b.rank)?b.rank:CR_RANK[b.job]?.at(-1);
        const fill=(await crCfg(db)).fill,ok=Object.keys(CR_POS).filter(pos=>CR_POS[pos]===b.job&&fill[pos]?.includes(rank));
        st.push(crGuard(db,`NOT EXISTS (SELECT 1 FROM wk_duties WHERE uid=? AND src='crew' AND st IN ('plan','pub') AND e>? AND COALESCE(pos,'') NOT IN (SELECT value FROM json_each(?)))`,x.id,now(),JSON.stringify(ok)),...js); }   // 3.140.0 이미 있는 계정도 직군 · 등급 · 기지
      if (role !== x.role) st.push(db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(x.id, R.th || ''));
      { const c = {}, np = b.part != null ? orgNm(str(b.part, 40)) : (b.dept != null && nd !== x.dept ? '' : x.part || ''), nt = b.ttl != null ? str(b.ttl, 30) : x.ttl, ns = b.stn != null ? stnsOf({ stn: str(b.stn, 40) }).join(',') : x.stn;   // 판 9: 이력이 끊기지 않게
        if (nd !== x.dept) c.dept = nd; if (np !== (x.part || '')) c.part = np; if ((nt || '') !== (x.ttl || '')) c.ttl = nt; if ((ns || '') !== (x.stn || '')) c.stn = ns;
        if (Object.keys(c).length) { const t9 = now(); st.push(db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,?,?,?,?,1,?,?)`).bind(rid('mv'), x.id, await today(db), 'fix', JSON.stringify(c), '관리자 화면에서 고침', R.me.id, t9, t9)); } }
      try { await db.batch(st); } catch(e) {
        if(crRace(e)) return E('새 직군이나 등급과 맞지 않는 진행 중 또는 예정 근무를 먼저 조정해 주세요.',409);
        throw e;
      }
      await audit(R, 'user_edit', x.lid); return J({ ok: true });
    }
  }
  if (p[1] === 'org' && m === 'POST') return orgImport(R);
  if (p[1] === 'settings' && m === 'POST') {
    const links = String(b.links || '').split(/[,\s]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(x => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 30).join(',');
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('links', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(links, now()), bump(db)]); await audit(R, 'settings', 'links=' + links); return J({ ok: true, links });
  }
  if (p[1] === 'demo' && m === 'POST') { const v = b.on ? '1' : '0'; await db.prepare(`INSERT INTO settings(k, v, u) VALUES('demo_door', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(v, now()).run(); await audit(R, 'settings', 'demo_door=' + v); return J({ ok: true, demo: b.on ? 1 : 0 }); }   /* 판 25: 시연 계정(메이커) 문 열기 · 닫기 */
  if (p[1] === 'forms') return apvAdminForms(R);   // 3차: 결재 양식
  if (p[1] === 'push' && m === 'POST') { const v = JSON.stringify({ off: b.off ? 1 : 0, hide: b.hide ? 1 : 0 }); await db.prepare(`INSERT INTO settings(k, v, u) VALUES('push', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(v, now()).run(); await audit(R, 'settings', 'push=' + v); return J({ ok: true, pol: JSON.parse(v) }); }   // 4차: 푸시 정책(전체 끄기 · 내용 숨김 강제)
  if (m === 'POST' && (p[1] === 'seed' || p[1] === 'unseed')) return seed(R, p[1] === 'unseed');
  if (p[1] === 'audit' && m === 'GET' && R.url.searchParams.get('k') !== 'auth') return audList(R);   // 3.81.0: 업무 감사 기록(구분 · 기간 · 검색 · 쪽 넘김)
  if (p[1] === 'audit' && m === 'GET') { const AU = ['login', 'fail', 'lock', 'pw', 'setup', 'recover', 'recover_fail', 'user_new', 'user_reset', 'user_del', 'user_edit', 'settings'], auth = R.url.searchParams.get('k') === 'auth';   // 판 25: k=auth — 로그인 · 계정 기록만(사이트 「사용자 · 권한」의 보안 기록)
    return J({ ok: true, rows: (await db.prepare(`SELECT a.t, a.act, a.tgt, a.ua, u.nm FROM audit a LEFT JOIN users u ON u.id=a.uid ${auth ? `WHERE a.act IN (${AU.map(() => '?').join(',')})` : ''} ORDER BY a.id DESC LIMIT 100`).bind(...(auth ? AU : [])).all()).results || [] }); }
  return NF();
}

/* ── 2차: 조직도 올리기(본부 · 부서 · 부서장 · 직원) — dry=1이면 바뀔 내용만, 0이면 적용 ──
   행: {lid(사번), nm, hq, dept, ttl, stn, email, tel, head(Y면 그 부서 부서장), role}. 사번으로 같은 사람을 찾고, 새 사람은 로그인 미발급으로 만듦(관리자가 「ID 발급」) */
async function orgImport(R) {
  const db = R.db, b = R.body, rows = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : [], t = now(), dry = !!b.dry, retire = !!b.retire, day = await today(db);
  const mvOf = (uid, kind, chg) => db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,?,?,?,?,1,?,?)`).bind(rid('mv'), uid, day, kind, JSON.stringify(chg), '조직도 일괄 올리기', R.me.id, t, t);   // 판 14: 일괄 올리기로 바뀐 것도 사람별 발령 기록에 남김(이미 반영된 것으로)
  const U = ((await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0`).all()).results || []), byLid = {}; U.forEach(x => { if (x.lid) byLid[x.lid.toLowerCase()] = x; });
  const D = {}, seen = new Set(), out = { move: [], add: [], same: 0, out: [], err: [], hqErr: [], depts: 0, heads: [] }, ops = [];
  /* W539-03: 부서별 본부를 전체 줄에서 먼저 정함(본부를 비운 줄도 같은 부서 본부를 받음), 같은 부서에 다른 본부가 있으면 그 줄을 알림 */
  const HQ = {}; rows.forEach((r, i) => { const d = orgNm(str(r.dept, 40)), h = str(r.hq, 40); if (!d || !h) return; if (HQ[d] == null) HQ[d] = h; else if (HQ[d] !== h) out.hqErr.push(i + 2); });
  rows.forEach((r, i) => {
    const lid = str(r.lid, 30), nm = str(r.nm, 40), dept = orgNm(str(r.dept, 40)), hq = str(r.hq, 40), part = orgNm(str(r.part, 40));
    if (!nm || !dept || (lid && !lidOk(lid))) { out.err.push(i + 2); return; }
    if (!D[dept]) D[dept] = { nm: dept, hq: HQ[dept] || '', head: '', hn: '' };
    const n = { nm, dept, hq: D[dept].hq || hq, part, ttl: str(r.ttl, 30), stn: stnsOf({ stn: str(r.stn, 40) }).join(','), email: str(r.email, 80), tel: str(r.tel, 30) };
    const x = lid ? byLid[lid.toLowerCase()] : U.find(y => !seen.has(y.id) && y.nm === nm && !y.lid);
    const isHead = /^(y|yes|o|1|부서장|예)$/i.test(String(r.head || '').trim());
    if (x) { seen.add(x.id); if (isHead) { D[dept].head = x.id; D[dept].hn = nm; }
      const ch = ['nm', 'dept', 'hq', 'part', 'ttl', 'stn'].filter(k => (x[k] || '') !== n[k]).concat(n.email && n.email !== (x.email || '') ? ['email'] : [], n.tel && n.tel !== (x.tel || '') ? ['tel'] : []);
      if (ch.length) { out.move.push({ nm, from: [x.hq, x.dept, x.part].filter(Boolean).join(' / '), to: [n.hq, n.dept, n.part].filter(Boolean).join(' / '), ch });
        ops.push(db.prepare(`UPDATE users SET nm=?, dept=?, hq=?, part=?, ttl=?, stn=?, email=?, tel=?, u=? WHERE id=?`).bind(n.nm, n.dept, n.hq, n.part, n.ttl, n.stn, n.email || x.email || '', n.tel || x.tel || '', t, x.id));
        { const c = {}; for (const k of ['dept', 'part', 'ttl', 'stn']) if (ch.includes(k)) c[k] = n[k]; if (Object.keys(c).length) ops.push(mvOf(x.id, c.dept != null ? 'move' : 'fix', c)); }
        if (x.dept !== n.dept) ops.push({ sys: 1, ch: 'd:' + x.dept, x: `조직 변경: ${nm}님이 ${n.dept}(으)로 이동했습니다.` }, { sys: 1, ch: 'd:' + n.dept, x: `조직 변경: ${nm}${n.ttl ? '(' + n.ttl + ')' : ''}님이 ${x.dept || '새 조직'}에서 합류했습니다.` }); }
      else out.same++;
    } else {
      if (lid && rows.findIndex(q => str(q.lid, 30).toLowerCase() === lid.toLowerCase()) !== i) { out.err.push(i + 2); return; }
      const id = rid('u'); if (isHead) { D[dept].head = id; D[dept].hn = nm; }
      out.add.push({ nm, to: [n.hq, n.dept, n.part].filter(Boolean).join(' / '), lid });
      ops.push(db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, email, tel, role, must_change, ct, u) VALUES(?,?,?,?,?,?,?,?,?,?,'E',1,?,?)`).bind(id, lid || null, n.nm, n.dept, n.hq, n.part, n.ttl, n.stn, n.email, n.tel, t, t));
      ops.push(mvOf(id, 'fix', { dept: n.dept, part: n.part, ttl: n.ttl, stn: n.stn }));
      ops.push({ sys: 1, ch: 'd:' + n.dept, x: `조직 변경: ${nm}${n.ttl ? '(' + n.ttl + ')' : ''}님이 새로 합류했습니다.` });
    }
  });
  U.forEach(x => { if (!seen.has(x.id) && x.id !== R.me.id) out.out.push({ nm: x.nm, from: x.dept || '' }); });
  out.depts = Object.keys(D).length; Object.values(D).forEach(d => { if (d.head) out.heads.push(d.nm + ' — ' + d.hn); });
  if (dry || !rows.length) return J(Object.assign({ ok: true, dry: 1 }, out));
  if (out.hqErr.length) return E(`같은 부서에 서로 다른 본부가 적힌 줄이 있습니다(${out.hqErr.slice(0, 10).join(', ')}행). 부서마다 본부를 하나로 맞춘 뒤 다시 업로드해 주세요.`);
  if (out.err.length) return E(`이름 · 부서가 빈 줄이나 겹친 사번이 있습니다(${out.err.slice(0, 10).join(', ')}행). 고친 뒤 다시 업로드해 주세요.`);
  if (!ops.length && !(retire && out.out.length)) {
    const old=(await db.prepare(`SELECT nm,hq,head,ord FROM depts WHERE del=0 ORDER BY ord`).all()).results;
    const same=Object.values(D).every((x,i)=>old[i]?.nm===x.nm && old[i].hq===x.hq && old[i].head===x.head && old[i].ord===i);
    if (same && old.length===out.depts) return J({ok:true,...out});
  }
  const st = ops.filter(o => !o.sys);
  st.push(db.prepare(`UPDATE depts SET del=1, u=?`).bind(t));
  Object.values(D).forEach((d, i) => st.push(db.prepare(`INSERT INTO depts(nm, hq, head, ord, del, u) VALUES(?,?,?,?,0,?) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head, ord=excluded.ord, del=0, u=excluded.u`).bind(d.nm, d.hq, d.head, i, t)));
  if (retire) U.forEach(x => { if (!seen.has(x.id) && x.id !== R.me.id && !x.mk) { st.push(db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(t, x.id)); st.push(mvOf(x.id, 'out', {}), db.prepare(`INSERT INTO hr_emp(uid, st, leave_d, u) VALUES(?, 'out', ?, ?) ON CONFLICT(uid) DO UPDATE SET st='out', leave_d=CASE WHEN hr_emp.leave_d='' THEN excluded.leave_d ELSE hr_emp.leave_d END, u=excluded.u`).bind(x.id, day, t)); st.push(db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id)); st.push(db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id)); st.push(db.prepare(`DELETE FROM apv_deleg WHERE to_uid=?`).bind(x.id)); } });   // 퇴사자가 맡긴 위임은 줄을 남겨 두고(삭제된 사람이라 무효) 위임받은 사람의 다음 동기화에서 카드를 닫음(apvDelegTick)
  st.push(bump(db));
  for (const o of ops) if (o.sys) st.push(putMsgStmt(db, { ch:o.ch, uid:'sys', body:o.x }).stmt);
  st.push(putMsgStmt(db, { ch:'all', uid:'sys', body:`조직도가 바뀌었습니다 — 이동 · 변경 ${out.move.length}명 · 신규 ${out.add.length}명${retire && out.out.length ? ` · 퇴사 처리 ${out.out.length}명` : ''}. 본부 · 부서 · 공항 채널 인원이 자동으로 옮겨졌습니다.` }).stmt,
    auditStmt(R, 'org', `move ${out.move.length} add ${out.add.length} out ${retire ? out.out.length : 0}`));
  await db.batch(st);
  return J(Object.assign({ ok: true }, out));
}

/* ── 3.41: 언급(@이름 · @채널) — 글에 실제로 「@이름」이 있는 사람만, @채널은 쓸 수 있는 사람만 ── */
/* 3.42.2(S37-02): @ 자리마다 아는 이름 중, 뒤가 끝 · 띄어쓰기 · 문장부호 · 조사(에게 · 님 · は 등)인 것 가운데 가장 긴 하나만. 「@운항지원팀장」(등록 안 된 말)은 아무도 부르지 않음. 화면 gAtList와 같은 규칙 */
const AT_SUF = /^(?:$|[\s.,!?;:)\]}>」』"'…·~&<\/\-]|(?:님|씨|께서|께|에게서|에게|한테|에서|에|의|은|는|이|가|을|를|과|와|도|만|이랑|랑|으로|로|부터|까지|처럼|보다|하고|이나|나|요|さん|様|さま|殿|へ|に|が|を|は|の|と|も|から|まで|より|で)+(?=$|[^가-힣A-Za-z0-9]))/;
function atList(body, names) {
  const out = [], x = String(body || ''); let i = -1;
  while ((i = x.indexOf('@', i + 1)) >= 0) { if (i > 0 && !/[\s(]/.test(x[i - 1])) continue; const rest = x.slice(i + 1); let best = ''; for (const n of names) if (n && n.length > best.length && rest.startsWith(n) && AT_SUF.test(rest.slice(n.length))) best = n; if (best) out.push(best); }
  return out;
}
const atHits = (body, names) => new Set(atList(body, names));
/* 3.42.3(S38-01): 화면이 보낸 「@ 자리별 고른 대상」 — @ 자리 수까지, 각 칸은 비우거나 확인된 언급(ment) 안의 것만 */
function mordOf(body, mo, ment, names) {
  if (!Array.isArray(mo) || !ment) return '';
  const ok = new Set(ment.split(',')), n = Math.min(atList(body, names).length, 40);
  const out = mo.slice(0, n).map(x => typeof x === 'string' && ok.has(x) && x !== '*' ? x : '');
  return out.some(Boolean) ? out.join(',') : '';
}
async function mentions(R, body, want, ci, mo) {
  const out = [], dm = !!(ci && ci.kind === 'dm'), W = Array.isArray(want) ? [...new Set(want.filter(x => typeof x === 'string'))] : [];
  if (!dm && /(^|\s)@채널(\s|$)/.test(body) && ci && ci.write) out.push('*');
  const grp = dm ? [] : W.filter(x => /^[hdp]:/.test(x)).slice(0, 10), ids = W.filter(x => !/^[hdp]:/.test(x)).slice(0, 30);   // 3.42: @본부 · @부서(팀) · @파트(부서 › 파트)
  if (!grp.length && !ids.length) return mo === undefined ? out.join(',') : { ment: out.join(','), mord: '' };
  const U = (await R.db.prepare(`SELECT id, nm, hq, dept, part FROM users WHERE del=0 AND demo<>2`).all()).results || [], names = new Set();
  U.forEach(x => { names.add(x.nm); if (!dm) { if (x.hq) names.add(x.hq); if (x.dept) names.add(x.dept); if (x.part) names.add(x.part); } });
  const hit = atHits(body, names);
  if (grp.length && ci && ci.write) for (const g of grp) { const k = g[0], v = g.slice(2), nm = k === 'p' ? v.split(PSEP).pop() : v; if (!nm || !hit.has(nm)) continue;
    if (U.some(x => k === 'h' ? x.hq === v : k === 'd' ? x.dept === v : x.part && partKey(x.dept, x.part) === g)) out.push(g); }
  ids.forEach(id => { const x = U.find(y => y.id === id); if (x && hit.has(x.nm)) out.push(x.id); });
  const ment = out.join(',');
  return mo === undefined ? ment : { ment, mord: mordOf(body, mo, ment, names) };
}
async function pinSave(R, id, act) {
  const r = await R.db.prepare(`SELECT ch, del FROM msgs WHERE id=?`).bind(id).first(); if (!r || r.del) return NF();
  const ci = await chInfo(R, r.ch); if (!ci.read) return NF(); const t = now();
  if (act === 'save') { const has = await R.db.prepare(`SELECT 1 AS x FROM saves WHERE uid=? AND msg=?`).bind(R.me.id, id).first(); await (has ? R.db.prepare(`DELETE FROM saves WHERE uid=? AND msg=?`).bind(R.me.id, id) : R.db.prepare(`INSERT INTO saves(uid, msg, t) VALUES(?,?,?)`).bind(R.me.id, id, t)).run(); return J({ ok: true, on: !has }); }
  if (!ci.write) return E('이 채널에서는 고정할 수 없습니다.', 403);
  const has = await R.db.prepare(`SELECT 1 AS x FROM pins WHERE ch=? AND msg=?`).bind(r.ch, id).first();
  if (!has) { const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM pins WHERE ch=?`).bind(r.ch).first(); if (n && n.n >= 30) return E('한 채널에 30개까지 고정할 수 있습니다.'); }
  await R.db.batch([has ? R.db.prepare(`DELETE FROM pins WHERE ch=? AND msg=?`).bind(r.ch, id) : R.db.prepare(`INSERT INTO pins(ch, msg, by_uid, t) VALUES(?,?,?,?)`).bind(r.ch, id, R.me.id, t), bump(R.db)]);
  if (!has) await sysMsg(R.db, r.ch, `${R.me.nm}님이 메시지를 고정했습니다.`);
  return J({ ok: true, on: !has });
}
async function listView(R, kind) {
  const u = R.me, W = myChWhere(u, 'm'), G = [u.id].concat(u.hq ? ['h:' + u.hq] : [], u.dept ? ['d:' + u.dept] : [], u.part ? [partKey(u.dept, u.part)] : []);   // 나 · 내 본부 · 부서 · 파트
  const sql = kind === 'saved' ? `SELECT m.* FROM saves s JOIN msgs m ON m.id=s.msg LEFT JOIN channels c ON c.id=m.ch WHERE s.uid=? AND m.del=0 AND (${W.sql} OR c.kind='pub') ORDER BY s.t DESC LIMIT 100`
    : `SELECT m.* FROM msgs m WHERE m.del=0 AND m.uid<>? AND (${G.map(() => `',' || m.ment || ',' LIKE ?`).join(' OR ')} OR ',' || m.ment || ',' LIKE '%,*,%') AND ${W.sql} ORDER BY m.t DESC LIMIT 100`;
  const args = kind === 'saved' ? [u.id].concat(W.args) : [u.id].concat(G.map(x => '%,' + x + ',%'), W.args);
  const rows = (await R.db.prepare(sql).bind(...args).all()).results || [];
  return J({ ok: true, msgs: rows.map(r => msgOut(r)) });
}
async function emojiNew(R) {
  const b = R.body, nm = str(b.nm, 20).replace(/^:+|:+$/g, ''), img = typeof b.img === 'string' ? b.img : '';
  if (!/^[0-9A-Za-z가-힣_-]{2,20}$/.test(nm)) return E('이름은 한글 · 영문 · 숫자 2 ~ 20자로 지정해 주세요.');
  if (!/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 24000) return E('그림은 PNG · JPG · GIF · WEBP, 작게 줄인 것(약 16KB 이하)만 됩니다.');
  const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM emoji WHERE del=0`).first(); if (n && n.n >= 200) return E('이모지는 회사 전체 200개까지 등록할 수 있습니다.');
  const d = await R.db.prepare(`SELECT COUNT(*) AS n FROM emoji WHERE by_uid=? AND t>?`).bind(R.me.id, now() - 864e5).first(); if (d && d.n >= 20) return E('이모지는 하루 20개까지 등록할 수 있습니다.', 429);
  const dup = await R.db.prepare(`SELECT 1 AS x FROM emoji WHERE nm=?`).bind(nm).first(); if (dup) return E('같은 이름의 이모지가 있습니다.');
  const id = rid('e'); await R.db.batch([R.db.prepare(`INSERT INTO emoji(id, nm, img, by_uid, t) VALUES(?,?,?,?,?)`).bind(id, nm, img, R.me.id, now()), bump(R.db)]);
  await audit(R, 'emoji', nm); return J({ ok: true, id });
}

/* ══════════ 3차: 결재(3.45.0) ══════════
   문서 = 양식 + 제목 + 입력값 + 결재선. 결재선 = 순서 있는 단계(결재 apv · 합의 agr · 참조 ref), 단계마다 1명 이상(여럿이면 병렬: all 전원 · any 한 명).
   읽기: 기안자 · 결재선에 있는 사람(참조 포함) · 지금 차례인 사람의 부재 위임을 받은 사람. 관리자도 결재선에 없으면 볼 수 없음(없는 문서와 같은 404).
   처리: 지금 단계에서 wait인 본인(또는 그 사람의 부재 위임을 받은 사람)만 — 상태 바꾸기는 조건 붙은 UPDATE 한 문장이라 같은 처리가 두 번 들어와도 한 번만 반영.
   알림: 사람마다 있는 「결재 알림」 채널(a:<사용자>, 본인만 읽음 · 아무도 글을 쓸 수 없음)에 서버가 카드를 올림 */
const APV_KIND = ['apv', 'agr', 'ref'], APV_FT = ['text', 'area', 'date', 'num', 'sel', 'rich', 'table'], APV_MAXSTEP = 10, APV_MAXP = 30;
const APV_FORMS = [
  ['f_leave', '휴가 신청', { cat: '근태', fields: [{ k: 'kind', label: '휴가 종류', type: 'sel', opts: ['연차', '반차(오전)', '반차(오후)', '경조 휴가', '병가'], req: 1 }, { k: 'from', label: '시작일', type: 'date', req: 1 }, { k: 'to', label: '종료일', type: 'date', req: 1 }, { k: 'why', label: '사유 · 인수인계', type: 'area' }], depth: 1, agr: [], agr_block: 1, edit: 0 }],
  ['f_exp', '지출 품의', { cat: '지출', fields: [{ k: 'amt', label: '금액(원)', type: 'num', req: 1 }, { k: 'use', label: '용도', type: 'text', req: 1 }, { k: 'when', label: '지출 예정일', type: 'date' }, { k: 'detail', label: '내역', type: 'area' }], depth: 2, agr: [], agr_block: 1, edit: 1, jeon: { k: 'amt', max: 500000 } }],
  ['f_lvc', '휴가 취소', { cat: '근태', link: 'leave_cancel', fields: [{ k: 'why', label: '취소 사유', type: 'area', req: 1 }], depth: 1, agr: [], agr_block: 1, edit: 0 }],   // 판 14: 승인된 휴가를 취소 — 관련 문서로 그 휴가 문서 한 건을 붙여 올림
  ['f_shift', '근무 교대', { cat: '근태', fields: [{ k: 'day', label: '교대할 날짜', type: 'date', req: 1 }, { k: 'mine', label: '내 근무', type: 'text', req: 1 }, { k: 'with', label: '교대 상대 · 근무', type: 'text', req: 1 }, { k: 'why', label: '사유', type: 'area' }], depth: 1, agr: [], agr_block: 1, edit: 1 }],
  /* 판 12: 일반 회사 수준의 문서 3종(금액 기준 · 합의 부서는 가상 값 — 회사 전결 규정에 맞춰 관리자가 고침) */
  ['f_gian', '기안문', { cat: '일반', tpl: 'gian', recv: 1, fields: [{ k: 'to', label: '수신', type: 'text' }, { k: 'via', label: '경유', type: 'text' }, { k: 'body', label: '본문', type: 'rich', req: 1 }, { k: 'att', label: '붙임', type: 'area' }], depth: 2, agr: [], agr_block: 1, edit: 1 }],
  ['f_pum', '품의서', { cat: '지출', tpl: 'pum', recv: 1, fields: [{ k: 'why', label: '품의 사유', type: 'rich', req: 1 }, { k: 'acct', label: '예산 과목', type: 'sel', opts: ['운영비', '여비교통비', '교육훈련비', '광고선전비', '지급수수료', '소모품비', '시설 · 장비', '기타'] }, { k: 'items', label: '내역', type: 'table', req: 1, cols: [{ k: 'nm', label: '품목 · 내용', type: 'text' }, { k: 'qty', label: '수량', type: 'num' }, { k: 'unit', label: '단가(원)', type: 'num' }, { k: 'amt', label: '금액(원)', type: 'num', sum: 1 }] }, { k: 'pay', label: '지급 조건 · 거래처', type: 'text' }, { k: 'when', label: '집행 예정일', type: 'date' }], depth: 3, agr: [], agr_block: 1, edit: 1, jeon: { k: 'items.amt', tiers: [{ max: '1000000', depth: 1 }, { max: '30000000', depth: 2 }, { depth: 3, agr: ['재무팀'] }] } }],
  ['f_sihang', '시행문(대외 공문)', { cat: '일반', tpl: 'sihang', fields: [{ k: 'to', label: '수신', type: 'text', req: 1 }, { k: 'ref', label: '참조', type: 'text' }, { k: 'body', label: '본문', type: 'rich', req: 1 }, { k: 'att', label: '붙임', type: 'area' }, { k: 'sender', label: '발신 명의', type: 'text', req: 1 }], depth: 2, agr: [], agr_block: 1, edit: 1 }],
  ['f_grp', '단체 특가 운임', { cat: '영업', fields: [{ k: 'route', label: '노선 · 편', type: 'text', req: 1 }, { k: 'date', label: '출발일', type: 'date', req: 1 }, { k: 'pax', label: '인원', type: 'num', req: 1 }, { k: 'fare', label: '요청 운임(원)', type: 'num', req: 1 }, { k: 'why', label: '요청 사유 · 조건', type: 'area' }], depth: 2, agr: ['운항통제실'], agr_block: 1, edit: 1 }],
  /* 판 17: 일반 회사 수준의 양식을 넓힘(모두 문서 편집기 본문 · 필요 없는 양식은 관리자가 숨김). 금액 · 합의 부서는 가상 값 — 회사 전결 규정에 맞춰 고침 */
  ['f_coop', '업무 협조전', {"cat": "일반", "recv": 1, "fields": [{"k": "to", "label": "협조 부서 · 담당", "type": "text", "req": 1}, {"k": "due", "label": "회신 기한", "type": "date"}, {"k": "body", "label": "협조 요청 내용", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_report', '업무 보고서', {"cat": "일반", "fields": [{"k": "period", "label": "보고 기간", "type": "text"}, {"k": "body", "label": "보고 내용", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_minutes', '회의록', {"cat": "일반", "fields": [{"k": "when", "label": "회의 일자", "type": "date", "req": 1}, {"k": "place", "label": "장소", "type": "text"}, {"k": "who", "label": "참석자", "type": "area"}, {"k": "body", "label": "회의 내용 · 결정 사항", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_result', '결과 보고서', {"cat": "일반", "fields": [{"k": "ref", "label": "관련 건명 · 문서", "type": "text"}, {"k": "body", "label": "결과", "type": "rich", "req": 1}, {"k": "next", "label": "후속 조치", "type": "area"}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_notice', '사내 공지 기안', {"cat": "일반", "recv": 1, "fields": [{"k": "from", "label": "게시 시작일", "type": "date"}, {"k": "to", "label": "게시 종료일", "type": "date"}, {"k": "body", "label": "공지 내용", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_docin', '접수 공문 처리', {"cat": "일반", "fields": [{"k": "org", "label": "발신 기관", "type": "text", "req": 1}, {"k": "docno", "label": "공문 번호", "type": "text"}, {"k": "due", "label": "처리 기한", "type": "date"}, {"k": "body", "label": "처리 계획", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_expres', '지출 결의서', {"cat": "지출", "fields": [{"k": "items", "label": "지출 내역", "type": "table", "cols": [{"k": "nm", "label": "적요", "type": "text"}, {"k": "acct", "label": "계정 과목", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "payee", "label": "지급처", "type": "text", "req": 1}, {"k": "pay", "label": "지급 방법", "type": "sel", "opts": ["계좌 이체", "법인카드", "현금", "기타"]}, {"k": "when", "label": "지급 예정일", "type": "date"}, {"k": "body", "label": "지출 내용", "type": "rich"}], "depth": 3, "jeon": {"k": "items.amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_card', '법인카드 사용 보고', {"cat": "지출", "fields": [{"k": "card", "label": "카드(끝 네 자리)", "type": "text"}, {"k": "items", "label": "사용 내역", "type": "table", "cols": [{"k": "day", "label": "사용일", "type": "text"}, {"k": "shop", "label": "사용처", "type": "text"}, {"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "body", "label": "사용 목적", "type": "rich"}], "depth": 2, "jeon": {"k": "items.amt", "tiers": [{"max": "500000", "depth": 1}, {"depth": 2}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_adv', '가지급금 신청', {"cat": "지출", "fields": [{"k": "amt", "label": "신청 금액(원)", "type": "num", "req": 1}, {"k": "when", "label": "정산 예정일", "type": "date", "req": 1}, {"k": "body", "label": "사용 목적", "type": "rich", "req": 1}], "depth": 2, "jeon": {"k": "amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_advset', '가지급금 정산', {"cat": "지출", "fields": [{"k": "got", "label": "받은 금액(원)", "type": "num", "req": 1}, {"k": "items", "label": "사용 내역", "type": "table", "cols": [{"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "body", "label": "정산 설명", "type": "rich"}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_buy', '구매 요청서', {"cat": "지출", "recv": 1, "fields": [{"k": "items", "label": "구매 품목", "type": "table", "cols": [{"k": "nm", "label": "품명 · 규격", "type": "text"}, {"k": "qty", "label": "수량", "type": "num"}, {"k": "unit", "label": "단가(원)", "type": "num"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "vendor", "label": "거래처(예정)", "type": "text"}, {"k": "due", "label": "필요일", "type": "date"}, {"k": "body", "label": "구매 사유", "type": "rich", "req": 1}], "depth": 3, "jeon": {"k": "items.amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_budget', '예산 전용 신청', {"cat": "지출", "fields": [{"k": "from", "label": "전용 전 과목", "type": "text", "req": 1}, {"k": "to", "label": "전용 후 과목", "type": "text", "req": 1}, {"k": "amt", "label": "전용 금액(원)", "type": "num", "req": 1}, {"k": "body", "label": "전용 사유", "type": "rich", "req": 1}], "depth": 3, "agr": ["재무팀"], "agr_block": 1, "edit": 1}],
  ['f_ctrpum', '계약 체결 품의', {"cat": "지출", "recv": 1, "fields": [{"k": "party", "label": "계약 상대방", "type": "text", "req": 1}, {"k": "amt", "label": "계약 금액(원)", "type": "num"}, {"k": "sd", "label": "계약 시작일", "type": "date"}, {"k": "ed", "label": "계약 종료일", "type": "date"}, {"k": "body", "label": "계약 주요 내용", "type": "rich", "req": 1}], "depth": 3, "jeon": {"k": "amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_tax', '세금계산서 발행 요청', {"cat": "지출", "fields": [{"k": "party", "label": "공급받는 자(거래처)", "type": "text", "req": 1}, {"k": "bizno", "label": "사업자 등록 번호", "type": "text"}, {"k": "amt", "label": "공급가액(원)", "type": "num", "req": 1}, {"k": "when", "label": "발행일", "type": "date"}, {"k": "body", "label": "거래 내용", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_payreq', '대금 지급 요청', {"cat": "지출", "fields": [{"k": "payee", "label": "지급처", "type": "text", "req": 1}, {"k": "amt", "label": "지급 금액(원)", "type": "num", "req": 1}, {"k": "when", "label": "지급일", "type": "date", "req": 1}, {"k": "pay", "label": "지급 방법", "type": "sel", "opts": ["계좌 이체", "어음", "현금", "기타"]}, {"k": "body", "label": "지급 근거 · 내용", "type": "rich", "req": 1}], "depth": 2, "jeon": {"k": "amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_tripd', '국내 출장 신청', {"cat": "출장", "fields": [{"k": "place", "label": "출장지", "type": "text", "req": 1}, {"k": "from", "label": "출발일", "type": "date", "req": 1}, {"k": "to", "label": "복귀일", "type": "date", "req": 1}, {"k": "items", "label": "예상 경비", "type": "table", "cols": [{"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}]}, {"k": "body", "label": "출장 목적 · 일정", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_tripi', '해외 출장 신청', {"cat": "출장", "fields": [{"k": "place", "label": "국가 · 도시", "type": "text", "req": 1}, {"k": "from", "label": "출국일", "type": "date", "req": 1}, {"k": "to", "label": "귀국일", "type": "date", "req": 1}, {"k": "items", "label": "예상 경비", "type": "table", "cols": [{"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}]}, {"k": "body", "label": "출장 목적 · 일정", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_triprep', '출장 결과 보고 · 정산', {"cat": "출장", "fields": [{"k": "trip", "label": "출장 건명", "type": "text", "req": 1}, {"k": "items", "label": "실제 경비", "type": "table", "cols": [{"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}]}, {"k": "body", "label": "출장 결과", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_ot', '연장 · 휴일 근무 신청', {"cat": "근태", "fields": [{"k": "kind", "label": "근무 종류", "type": "sel", "opts": ["연장", "휴일", "휴일 대체"], "req": 1}, {"k": "day", "label": "근무일", "type": "date", "req": 1}, {"k": "from", "label": "시작 시각", "type": "text"}, {"k": "to", "label": "끝 시각", "type": "text"}, {"k": "body", "label": "업무 내용", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_attfix', '근태 정정 요청', {"cat": "근태", "fields": [{"k": "day", "label": "정정할 날짜", "type": "date", "req": 1}, {"k": "kind", "label": "정정 종류", "type": "sel", "opts": ["출근 누락", "퇴근 누락", "시각 정정", "기타"], "req": 1}, {"k": "time", "label": "바른 시각", "type": "text"}, {"k": "body", "label": "사유", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_remote', '재택 · 외근 신청', {"cat": "근태", "fields": [{"k": "kind", "label": "종류", "type": "sel", "opts": ["재택", "외근", "직출", "직퇴"], "req": 1}, {"k": "day", "label": "날짜", "type": "date", "req": 1}, {"k": "place", "label": "장소", "type": "text"}, {"k": "body", "label": "업무 내용", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_edu', '교육 참가 신청', {"cat": "인사", "fields": [{"k": "course", "label": "교육 과정", "type": "text", "req": 1}, {"k": "org", "label": "교육 기관", "type": "text"}, {"k": "from", "label": "시작일", "type": "date"}, {"k": "to", "label": "종료일", "type": "date"}, {"k": "cost", "label": "교육비(원)", "type": "num"}, {"k": "body", "label": "참가 목적 · 기대 효과", "type": "rich"}], "depth": 2, "agr": ["인사팀"], "agr_block": 1, "edit": 1}],
  ['f_gift', '경조금 신청', {"cat": "인사", "fields": [{"k": "kind", "label": "경조 종류", "type": "sel", "opts": ["결혼(본인)", "결혼(자녀)", "출산", "조의(부모)", "조의(배우자 부모)", "기타"], "req": 1}, {"k": "day", "label": "경조일", "type": "date", "req": 1}, {"k": "amt", "label": "신청 금액(원)", "type": "num"}, {"k": "body", "label": "내용", "type": "rich"}], "depth": 1, "agr": ["인사팀"], "agr_block": 1, "edit": 1}],
  ['f_cert', '제증명 발급 신청', {"cat": "인사", "fields": [{"k": "kind", "label": "증명서", "type": "sel", "opts": ["재직 증명서", "경력 증명서", "근로소득 원천징수 영수증", "기타"], "req": 1}, {"k": "lang", "label": "언어", "type": "sel", "opts": ["국문", "영문", "일문"]}, {"k": "n", "label": "부수", "type": "num"}, {"k": "use", "label": "용도", "type": "text"}, {"k": "body", "label": "요청 사항", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_hire', '채용 요청', {"cat": "인사", "recv": 1, "fields": [{"k": "pos", "label": "직무 · 직급", "type": "text", "req": 1}, {"k": "n", "label": "인원", "type": "num", "req": 1}, {"k": "kind", "label": "고용 형태", "type": "sel", "opts": ["정규직", "계약직", "파견", "인턴"]}, {"k": "when", "label": "입사 희망일", "type": "date"}, {"k": "body", "label": "채용 사유 · 자격 요건", "type": "rich", "req": 1}], "depth": 3, "agr": ["인사팀"], "agr_block": 1, "edit": 1}],
  ['f_move', '인사 발령 품의', {"cat": "인사", "fields": [{"k": "who", "label": "대상자", "type": "text", "req": 1}, {"k": "kind", "label": "발령 종류", "type": "sel", "opts": ["승진", "전보", "보직 변경", "휴직", "복직", "기타"], "req": 1}, {"k": "day", "label": "발령일", "type": "date", "req": 1}, {"k": "body", "label": "발령 사유", "type": "rich", "req": 1}], "depth": 3, "agr": ["인사팀"], "agr_block": 1, "edit": 1}],
  ['f_resign', '사직서', {"cat": "인사", "fields": [{"k": "day", "label": "퇴직 희망일", "type": "date", "req": 1}, {"k": "body", "label": "사직 사유", "type": "rich", "req": 1}], "depth": 2, "agr": ["인사팀"], "agr_block": 1, "edit": 1}],
  ['f_supply', '비품 · 소모품 신청', {"cat": "총무", "fields": [{"k": "items", "label": "신청 품목", "type": "table", "cols": [{"k": "nm", "label": "품명", "type": "text"}, {"k": "qty", "label": "수량", "type": "num"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "body", "label": "사유", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_it', 'IT 계정 · 권한 신청', {"cat": "총무", "fields": [{"k": "sys", "label": "시스템", "type": "text", "req": 1}, {"k": "kind", "label": "신청 종류", "type": "sel", "opts": ["신규", "변경", "삭제"], "req": 1}, {"k": "who", "label": "대상자", "type": "text"}, {"k": "body", "label": "요청 내용", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_bcard', '명함 신청', {"cat": "총무", "fields": [{"k": "nko", "label": "이름(국문)", "type": "text", "req": 1}, {"k": "nen", "label": "이름(영문)", "type": "text"}, {"k": "ttl", "label": "직함", "type": "text"}, {"k": "n", "label": "수량(매)", "type": "num"}, {"k": "body", "label": "요청 사항", "type": "rich"}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_seal', '인감 · 직인 사용 신청', {"cat": "총무", "fields": [{"k": "kind", "label": "종류", "type": "sel", "opts": ["법인 인감", "사용 인감", "직인"], "req": 1}, {"k": "doc", "label": "날인할 문서", "type": "text", "req": 1}, {"k": "n", "label": "부수", "type": "num"}, {"k": "body", "label": "사용 목적", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_promo', '판촉 · 광고 집행 품의', {"cat": "영업", "fields": [{"k": "route", "label": "대상 노선 · 시장", "type": "text", "req": 1}, {"k": "from", "label": "집행 시작일", "type": "date"}, {"k": "to", "label": "집행 종료일", "type": "date"}, {"k": "items", "label": "집행 내역", "type": "table", "cols": [{"k": "nm", "label": "내용", "type": "text"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "body", "label": "집행 계획 · 기대 효과", "type": "rich", "req": 1}], "depth": 3, "jeon": {"k": "items.amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_farechg', '운임 · 요금 변경 품의', {"cat": "영업", "recv": 1, "fields": [{"k": "route", "label": "노선 · 구간", "type": "text", "req": 1}, {"k": "from", "label": "적용일", "type": "date", "req": 1}, {"k": "body", "label": "변경 내용 · 사유", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_agent', '대리점 계약 · 변경 품의', {"cat": "영업", "fields": [{"k": "agent", "label": "대리점", "type": "text", "req": 1}, {"k": "kind", "label": "종류", "type": "sel", "opts": ["신규", "변경", "해지"], "req": 1}, {"k": "body", "label": "주요 내용", "type": "rich", "req": 1}], "depth": 2, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_safety', '안전 보고서(자율 보고)', {"cat": "운항 · 안전", "recv": 1, "fields": [{"k": "day", "label": "발생일", "type": "date"}, {"k": "place", "label": "장소 · 편명", "type": "text"}, {"k": "kind", "label": "분야", "type": "sel", "opts": ["운항", "객실", "지상 조업", "정비", "보안", "기타"], "req": 1}, {"k": "body", "label": "발생 내용 · 원인 · 제안", "type": "rich", "req": 1}], "depth": 1, "agr": [], "agr_block": 1, "edit": 1}],
  ['f_schedchg', '운항 일정 변경 품의', {"cat": "운항 · 안전", "recv": 1, "fields": [{"k": "flt", "label": "편명 · 노선", "type": "text", "req": 1}, {"k": "from", "label": "변경 시작일", "type": "date"}, {"k": "to", "label": "변경 종료일", "type": "date"}, {"k": "body", "label": "변경 내용 · 사유", "type": "rich", "req": 1}], "depth": 2, "agr": ["운항통제실"], "agr_block": 1, "edit": 1}],
  ['f_parts', '정비 · 부품 구매 요청', {"cat": "운항 · 안전", "fields": [{"k": "ac", "label": "기번 · 장비", "type": "text"}, {"k": "items", "label": "부품 · 작업", "type": "table", "cols": [{"k": "nm", "label": "품명 · P/N", "type": "text"}, {"k": "qty", "label": "수량", "type": "num"}, {"k": "amt", "label": "금액(원)", "type": "num", "sum": 1}], "req": 1}, {"k": "due", "label": "필요일", "type": "date"}, {"k": "body", "label": "요청 사유", "type": "rich", "req": 1}], "depth": 2, "jeon": {"k": "items.amt", "tiers": [{"max": "1000000", "depth": 1}, {"max": "30000000", "depth": 2}, {"depth": 3, "agr": ["재무팀"]}]}, "agr": [], "agr_block": 1, "edit": 1}]
];
/* 판 26: 양식별 기본 수신 부서(기안 화면에 미리 지정 — 조직에 없는 부서는 빠짐) · 경조 휴가는 본인 전결 */
const APV_RECV = { f_leave: ['인사팀'], f_lvc: ['인사팀'], f_ot: ['인사팀'], f_attfix: ['인사팀'], f_remote: ['인사팀'], f_edu: ['인사팀'], f_gift: ['인사팀'], f_cert: ['인사팀'], f_hire: ['인사팀'], f_move: ['인사팀'], f_resign: ['인사팀'],
  f_exp: ['재무팀'], f_expres: ['재무팀'], f_card: ['재무팀'], f_adv: ['재무팀'], f_advset: ['재무팀'], f_budget: ['재무팀'], f_tax: ['재무팀'], f_payreq: ['재무팀'], f_buy: ['구매팀'], f_ctrpum: ['법무팀', '재무팀'],
  f_tripd: ['총무팀'], f_tripi: ['총무팀'], f_triprep: ['총무팀', '재무팀'], f_supply: ['총무팀'], f_bcard: ['총무팀'], f_seal: ['총무팀'], f_it: ['정보시스템팀'],
  f_promo: ['마케팅팀'], f_farechg: ['영업기획팀'], f_grp: ['영업기획팀'], f_safety: ['안전보안실'], f_schedchg: ['운항통제실'], f_parts: ['부품자재팀'] }, APV_SELF = { f_leave: { k: 'kind', v: ['경조 휴가'] } };
APV_FORMS.forEach(f => { if (APV_RECV[f[0]] && !f[2].recvDef) { f[2].recvDef = APV_RECV[f[0]]; f[2].recv = 1; } if (APV_SELF[f[0]]) f[2].self = APV_SELF[f[0]]; });
const apvCh = uid => 'a:' + uid, isApvCh = ch => typeof ch === 'string' && ch.slice(0, 2) === 'a:';   // 「all」(전사 공지)도 a로 시작하므로 반드시 「a:」로 구분
const jp = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
/* 양식 설정 확인 — 정해진 모양만 받음 */
function apvSpec(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { err: '양식 설정이 올바르지 않습니다.' };
  const F = Array.isArray(s.fields) ? s.fields : [], fields = [], seen = new Set();
  if (!F.length || F.length > 20) return { err: '입력 칸은 1 ~ 20개로 지정해 주세요.' };
  for (const f of F) {
    const k = str(f && f.k, 20), label = str(f && f.label, 30), type = APV_FT.includes(f && f.type) ? f.type : '';
    if (!/^[a-z][a-z0-9_]{0,19}$/.test(k) || seen.has(k) || !label || !type) return { err: '입력 칸의 이름 · 종류를 확인해 주세요(칸 키는 영문 소문자로 시작, 겹치지 않게).' };
    seen.add(k); const o = { k, label, type }; if (f.req) o.req = 1;
    if (type === 'sel') { o.opts = Array.isArray(f.opts) ? [...new Set(f.opts.map(x => str(x, 30)).filter(Boolean))].slice(0, 20) : []; if (o.opts.length < 2) return { err: `「${label}」 고르는 값은 2개 이상 입력해 주세요.` }; }
    if (type === 'table') {   // 판 12: 표 칸 — 열 2 ~ 8개(글 · 숫자), 숫자 열은 합계를 낼 수 있음
      const C = Array.isArray(f.cols) ? f.cols : [], cols = [], ck = new Set(); if (C.length < 2 || C.length > 8) return { err: `「${label}」 표의 열은 2 ~ 8개로 지정해 주세요.` };
      for (const c of C) { const k2 = str(c && c.k, 20), l2 = str(c && c.label, 30), t2 = c && c.type === 'num' ? 'num' : c && c.type === 'text' ? 'text' : ''; if (!/^[a-z][a-z0-9_]{0,19}$/.test(k2) || ck.has(k2) || !l2 || !t2) return { err: `「${label}」 표의 열 이름 · 종류를 확인해 주세요.` }; ck.add(k2); const co = { k: k2, label: l2, type: t2 }; if (t2 === 'num' && c.sum) co.sum = 1; cols.push(co); }
      o.cols = cols; o.max = Math.min(50, Math.max(1, parseInt(f.max, 10) || 30)); }
    fields.push(o);
  }
  const depth = Math.min(5, Math.max(1, parseInt(s.depth, 10) || 1));
  const agr = Array.isArray(s.agr) ? [...new Set(s.agr.map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 10) : [];
  const out = { fields, depth, agr, agr_block: s.agr_block === 0 || s.agr_block === false ? 0 : 1, edit: s.edit ? 1 : 0 };
  { const cat = str(s.cat, 20); if (cat) out.cat = cat; if (GW_TPL.includes(s.tpl)) out.tpl = s.tpl; if (s.recv) out.recv = 1; if (s.noRecv) out.noRecv = 1; if (GW_SEC.includes(s.sec)) out.sec = s.sec; if (GW_KEEP.includes(s.keep)) out.keep = s.keep; if (s.files === 0 || s.files === false) out.files = 0; if (s.link === 'leave' || s.link === 'leave_cancel') out.link = s.link; }   // 판 12: 분류 · 문서 틀 · 수신 부서 사용 · 보안 등급/보존 연한 기본값 · 첨부 금지
  if (s.self && typeof s.self === 'object') { const k = str(s.self.k, 20), f = fields.find(x => x.k === k), v = Array.isArray(s.self.v) ? [...new Set(s.self.v.map(x => str(x, 30)).filter(Boolean))] : []; if (!f || f.type !== 'sel' || !v.length || v.some(x => !f.opts.includes(x))) return { err: '본인 전결 기준은 고르는 칸과 그 칸의 값으로 지정해 주세요.' }; out.self = { k, v }; } else if (s.self === 0 || s.self === false) out.self = 0;   /* W516-01: 관리자가 해제한 본인 전결은 0으로 남겨 이전 보완이 되살리지 않음 */   // 판 26: 본인 전결(예: 휴가 종류 = 경조 휴가) — 결재 없이 소속 팀장 · 파트장 · 인사 담당 참조
  if (s.body0 != null) { const r = gwRich(s.body0); if (!r) return { err: '본문 틀의 형식이 올바르지 않습니다(너무 길거나 지원하지 않는 서식).' }; if (r.b.length) out.body0 = { b: r.b }; }   // 3.57.0 양식별 본문 틀
  for (const [k, n] of [['recvUDef', 20], ['ccUDef', 30]]) if (Array.isArray(s[k])) { const r = [...new Set(s[k].map(x => str(x, 40)).filter(Boolean))].slice(0, n); if (r.length) out[k] = r; }   // 3.57.0 기본 수신인 · 참조인
  if (Array.isArray(s.lineDef) && s.lineDef.length) { const L = s.lineDef.slice(0, APV_MAXSTEP).map(x => ({ kind: APV_KIND.includes(x && x.kind) ? x.kind : '', uids: [...new Set((Array.isArray(x && x.uids) ? x.uids : []).map(y => str(y, 40)).filter(Boolean))].slice(0, 10) })); if (L.some(x => !x.kind || !x.uids.length)) return { err: '기본 결재선은 단계마다 유형과 처리자를 지정해 주세요.' }; out.lineDef = L; }   // 3.57.0 양식별 기본 결재선(결재선 고치기를 허용한 양식)
  if (Array.isArray(s.ccDef)) { const r = [...new Set(s.ccDef.map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 10); out.ccDef = r; }   // 3.56.0 기본 참조 부서
  if (Array.isArray(s.recvDef)) { const r = [...new Set(s.recvDef.map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 10); if (r.length) { out.recvDef = r; out.recv = 1; } else out.recvDef = []; }   /* W516-01: 비운 기본 수신 부서도 [] 로 남김 */   // 판 26: 기본 수신 부서(기안 화면에 미리 지정)
  if (s.jeon && typeof s.jeon === 'object' && Array.isArray(s.jeon.tiers)) {   // 판 12: 전결 단계표 — 금액 구간마다 결재 단계 수(+ 그 구간에서 더 받을 합의 부서). 마지막 구간은 금액 없이(그 위 전부)
    const k = str(s.jeon.k, 41), T0 = s.jeon.tiers, tiers = []; let prev = -1n; if (!gwNumKey(fields, k) || !T0.length || T0.length > 6) return { err: '전결 단계표는 숫자 칸(또는 표의 합계 열)과 1 ~ 6개 구간으로 지정해 주세요.' };
    for (let i = 0; i < T0.length; i++) { const x = T0[i] || {}, dp = parseInt(x.depth, 10), o = {}; if (!(dp >= 1 && dp <= 5)) return { err: '전결 단계표의 결재 단계 수는 1 ~ 5로 지정해 주세요.' }; o.depth = dp;
      if (x.max == null || x.max === '') { if (i !== T0.length - 1) return { err: '전결 단계표에서 금액이 없는 구간은 마지막에만 둘 수 있습니다.' }; }
      else { const mx = apvDec(x.max); if (mx === null || apvQ(mx) > APV_QMAX || apvQ(mx) <= prev) return { err: '전결 단계표의 금액은 0 이상 10조 이하로, 위에서 아래로 커지게 입력해 주세요.' }; prev = apvQ(mx); o.max = mx; }
      const ag = Array.isArray(x.agr) ? [...new Set(x.agr.map(y => orgNm(str(y, 40))).filter(Boolean))].slice(0, 5) : []; if (ag.length) o.agr = ag; tiers.push(o); }
    out.jeon = { k, tiers };
  }
  else if (s.jeon && typeof s.jeon === 'object') { const k = str(s.jeon.k, 20), max = apvDec(s.jeon.max), f = fields.find(x => x.k === k); if (!f || f.type !== 'num' || max === null || apvQ(max) > APV_QMAX) return { err: '전결 기준은 숫자 칸과 금액(0 이상 10조 이하, 소수는 넷째 자리까지)으로 지정해 주세요.' }; out.jeon = { k, max }; }   // 3.45.3: 기준 금액도 소수 글로 저장(예전에 숫자로 저장된 양식은 비교할 때 같은 규칙으로 읽음)
  return { spec: out };
}
/* 3.45.5(S64-02): 양식을 내보낼 때 예전에 숫자로 저장된 전결 기준을 「읽을 때와 같은 규칙」의 소수 글로 바꿔 줌 — 화면(양식 표 · 고치기 창)이 그 글을 그대로 보여 주고 다시 저장할 수 있게(1.234567 → "1.2345", 1e-8 → "0"). 비교 결과는 같음 */
function apvSpecOut(sp) { if (sp && sp.jeon && typeof sp.jeon.max === 'number') { const d = apvDec(sp.jeon.max, 1); if (d !== null) sp.jeon.max = d; } return sp; }
/* 달력에 실제로 있는 날짜인지(2027-02-29 같은 날짜는 거부) */
const apvDay = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return false; const y = +m[1], mo = +m[2], d = +m[3], x = new Date(Date.UTC(y, mo - 1, d)); return y >= 1900 && y <= 2200 && x.getUTCFullYear() === y && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d; };
/* 3.45.3(S62-01): 금액은 「소수 글」로 다룸 — 숫자형(배정밀도)은 10조 근처에서 소수 넷째 자리를 담지 못해, 저장 전에 소수가 사라지고 전결 기준 비교가 틀어졌음.
   apvDec: 숫자 또는 글 → 기준 모양의 소수 글(앞의 0 · 소수 끝의 0 제거) / 받을 수 없으면 null. apvQ: 소수 글 → 만 배 한 정수(BigInt) — 비교는 이것으로만.
   숫자형으로 온 값은 1,000억 미만(정수부 11자리까지)만 받음 — 그보다 큰 숫자형은 요청을 읽는 순간 이미 소수가 사라졌을 수 있어(예: 9999999999999.0001 → 9999999999999) 받은 값이 보낸 값과 같은지 알 수 없음 → 거절(글로 보내야 함).
   old = 1: 예전에 저장된 값(3.45.2까지 숫자로 저장된 양식의 전결 기준 등)을 읽을 때 — 새로 받는 값의 제한과 따로 둠(3.45.4 S63-01). 0 이상 10조 이하의 숫자는 모두 읽음: 그 숫자를 가장 짧게 적은 글에서 소수 넷째 자리 아래를 버림.
   금액은 0.0001 단위라 「금액 ≤ 기준」은 「금액 ≤ 기준의 넷째 자리 아래를 버린 값」과 같으므로, 예전 숫자 비교(v <= max)와 결과가 같음 */
function apvDec(v, old) {
  let t;
  if (typeof v === 'number' && old) { if (!Number.isFinite(v) || v < 0 || v > 1e13) return null; t = String(v); if (/e-/.test(t)) t = '0'; const m = /^(\d{1,14})(?:\.(\d+))?$/.exec(t); if (!m) return null; t = m[1] + (m[2] ? '.' + m[2].slice(0, 4) : ''); }
  else if (typeof v === 'number') { if (!Number.isFinite(v) || v < 0) return null; t = String(v); if (!/^\d{1,11}(\.\d{1,4})?$/.test(t)) return null; }
  else if (typeof v === 'string') { t = v.trim(); if (/^\d{1,3}(,\d{3})+(\.\d{1,4})?$/.test(t)) t = t.replace(/,/g, ''); else if (!/^\d{1,14}(\.\d{1,4})?$/.test(t)) return null; }
  else return null;
  const i = t.indexOf('.'), a = (i < 0 ? t : t.slice(0, i)).replace(/^0+(?=\d)/, ''), b = i < 0 ? '' : t.slice(i + 1).replace(/0+$/, '');
  return b ? a + '.' + b : a;
}
const apvQ = s => { const i = s.indexOf('.'); return BigInt(i < 0 ? s : s.slice(0, i)) * 10000n + BigInt(i < 0 ? 0 : (s.slice(i + 1) + '0000').slice(0, 4)); };
const APV_QMAX = 10n ** 17n;   // 10조 × 만
/* 입력값 확인 — 양식에 있는 칸만, 종류별 형식 */
function apvBody(spec, body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {}, out = {};
  for (const f of spec.fields) {
    let v = b[f.k];
    /* 3.45.1(S60-01 · 04): 값의 종류를 바꾸기 전에 먼저 확인 — 숫자 칸은 숫자 또는 숫자만 든 글(자리 쉼표 허용)만, 그 밖의 칸은 글만. 참 · 거짓, 배열, 객체는 거부(0이나 빈 값으로 바뀌어 전결에 걸리지 않게) */
    if (v === undefined || v === null) v = f.type === 'num' ? null : '';
    else if (f.type === 'num') {
      /* 3.45.2(S61-01): 숫자와 글을 같은 규칙으로 — 정수부 14자리 · 소수 4자리까지, 자리 쉼표는 세 자리마다 바르게 찍힌 것만. 쉼표만 있는 글 · 틀린 쉼표 · 소수 5자리 이상 · 지수 표기는 거부(빈 값이나 다른 수로 바뀌지 않게).
         3.45.3(S62-01): 받은 값은 숫자형으로 바꾸지 않고 소수 글 그대로 저장(예: "9999999999999.0001") */
      if (typeof v === 'string' && v.trim() === '') v = null;
      else {
        const d = apvDec(v);
        if (d === null) return { err: typeof v === 'number' && Number.isFinite(v) && v >= 1e11 && v <= 1e13 ? `「${f.label}」에 1,000억 이상의 금액은 숫자가 아니라 글("123456789012.5" 모양)로 보내 주세요(숫자로 보내면 소수가 사라질 수 있습니다).` : `「${f.label}」에 숫자를 입력해 주세요(소수는 넷째 자리까지, 자리 쉼표는 세 자리마다).` };
        if (apvQ(d) > APV_QMAX) return { err: `「${f.label}」에 0 이상 10조 이하의 숫자를 입력해 주세요.` };
        v = d;
      }
    }
    else if (f.type === 'rich') { const r = gwRich(v); if (!r) return { err: `「${f.label}」 본문의 형식이 올바르지 않습니다(너무 길거나 지원하지 않는 서식).` }; v = r.n ? { b: r.b } : ''; }
    else if (f.type === 'table') { const r = gwTable(f, v); if (r.err) return { err: r.err }; v = r.rows.length ? { rows: r.rows, sum: r.sum } : ''; }
    else if (typeof v !== 'string') return { err: `「${f.label}」 값의 형식이 올바르지 않습니다.` };
    else if (f.type === 'date') { v = v.trim(); if (v && !apvDay(v)) return { err: `「${f.label}」 날짜가 올바르지 않습니다(달력에 있는 날짜를 연-월-일로).` }; }
    else if (f.type === 'sel') { v = v.trim(); if (v && !f.opts.includes(v)) return { err: `「${f.label}」에서 고를 수 없는 값입니다.` }; }
    else v = v.replace(/\r\n?/g, '\n').trim().slice(0, f.type === 'area' ? 2000 : 200);
    if (f.req && (v == null || v === '')) return { err: `「${f.label}」을(를) 입력해 주세요.` };
    if (v != null && v !== '') out[f.k] = v;
  }
  return { vals: out };
}
/* 결재자로 쓸 수 있는 사람: 지워지지 않았고 조회 전용이 아님(시연 가상 직원은 됨 — 자동으로 처리) */
async function apvPeople(db) { const m = new Map(); ((await db.prepare(`SELECT id, nm, dept, ttl, role, bot, demo, CASE WHEN pw_hash IS NULL OR pw_hash='' THEN 1 ELSE 0 END AS nopw FROM users WHERE del=0 AND demo<>2`).all()).results || []).forEach(x => { if (!x.bot || x.demo) { x.inv = !x.bot && x.nopw ? 1 : 0; m.set(x.id, x); } }); return m; }   // inv = ID 미발급(로그인할 수 없음) — 결재 · 합의를 맡기면 문서가 멈추므로 결재자로 쓰지 않음(3.45.1)
/* 결재선 자동: 내 부서의 부서장 → 그 위 본부(본부 이름과 같은 부서)의 장 … 양식의 단계 수만큼. 합의 부서의 장은 마지막 결재 앞 한 단계(병렬 · 전원). 전결 기준 이하이면 마지막 결재 생략 */
async function apvSelfRefs(R, P, D) {   // 판 26: 본인 전결 참조 — 소속 팀장 · 같은 파트의 파트장 · 인사 담당(인사 권한 3 이상, 없으면 인사팀장)
  const u = R.me, out = [], add = id => { if (id && id !== u.id && P.has(id) && !P.get(id).inv && !out.includes(id)) out.push(id); }, row = D[u.dept];
  if (row) add(row.head); if (u.part) ((await R.db.prepare(`SELECT id FROM users WHERE del=0 AND dept=? AND part=? AND ttl LIKE '%파트장%' LIMIT 3`).bind(u.dept || '', u.part).all()).results || []).forEach(x => add(x.id));
  /* W510-05: 인사 권한 3 이상을 개인 · 부서 · 본부로 받은 사람을 모두 모은 뒤, 그 사람의 실제 권한 범위에 기안자가 드는지 확인(인사팀 소속 먼저, 최대 3명) */
  const rows=(await R.db.prepare(`SELECT u.id,u.dept,u.hq,u.mk,u.role,a.wk,a.lvl,a.scope,a.depts
    FROM users u JOIN acl a ON a.sys='hr' AND a.lvl>=3 AND
      (a.wk='a' OR (a.who<>'' AND ((a.wk='u' AND a.who=u.id) OR
      (a.wk='d' AND a.who=u.dept) OR (a.wk='h' AND a.who=u.hq))))
    WHERE u.del=0 AND u.bot=0 ORDER BY (u.dept LIKE '인사%') DESC,u.ct,u.id`).all()).results;
  const grouped=new Map(),hr=[];
  for(const x of rows){
    if(!grouped.has(x.id))grouped.set(x.id,[]);
    grouped.get(x.id).push({...x,depts:new Set(jp(x.depts,[])||[])});
  }
  for(const grants of grouped.values()){
    const x=grants[0];
    if(x.id===u.id||!P.has(x.id)||P.get(x.id).inv||!grants.some(g=>g.wk!=='a'))continue;
    if(x.mk||(x.role!=='V'&&aclCan(grants,x,3,u)))hr.push(x.id);
    if(hr.length===3)break;
  }
  if (hr.length) hr.forEach(add); else for (const nm of Object.keys(D)) if (/^인사/.test(nm)) add(D[nm].head);
  return out.slice(0, 10);
}
async function apvAuto(R, spec, vals) {
  const u = R.me, D = {}, P = await apvPeople(R.db);
  if (spec.self && vals && (spec.self.v || []).includes(String(vals[spec.self.k] || ''))) { ((await R.db.prepare(`SELECT nm, hq, head FROM depts WHERE del=0`).all()).results || []).forEach(d => D[d.nm] = d); const refs = await apvSelfRefs(R, P, D); return { steps: refs.length ? [{ kind: 'ref', rule: 'all', uids: refs }] : [], jeon: 1, self: 1 }; } ((await R.db.prepare(`SELECT nm, hq, head FROM depts WHERE del=0`).all()).results || []).forEach(d => D[d.nm] = d);
  const used = new Set([u.id]), apv = [], can = id => id && !used.has(id) && P.has(id) && P.get(id).role !== 'V' && !P.get(id).inv;
  let d = u.dept, guard = 0, depth = spec.depth, tier = null; const TI = spec.jeon && Array.isArray(spec.jeon.tiers) ? spec.jeon.tiers : null;
  if (TI) { depth = Math.max(spec.depth, ...TI.map(x => x.depth)); const v = vals ? apvDec(gwNumVal(vals, spec.jeon.k), 1) : null; if (v !== null) { tier = TI.find(x => x.max == null || apvQ(v) <= apvQ(x.max)) || null; if (tier) depth = tier.depth; } }   // 판 12: 금액이 든 구간의 단계 수. 금액을 아직 모르면 가장 긴 결재선
  const full = TI ? Math.max(spec.depth, ...TI.map(x => x.depth)) : spec.depth;
  while (d && apv.length < depth && guard++ < 8) { const row = D[d]; if (!row) break; if (can(row.head)) { apv.push(row.head); used.add(row.head); } d = row.hq && row.hq !== d ? row.hq : ''; }
  if (apv.length < depth) { const top = ((await R.db.prepare(`SELECT v FROM settings WHERE k='gw_top'`).first()) || {}).v || ''; if (can(top)) { apv.push(top); used.add(top); } }   // 판 12: 조직도 위로 더 없으면 최종 결재권자(대표)
  let jeon = TI ? (tier && depth < full ? 1 : 0) : 0; if (!TI && spec.jeon && apv.length >= 2) { const v = vals ? apvDec(vals[spec.jeon.k], 1) : null, mx = apvDec(spec.jeon.max, 1); if (v !== null && mx !== null && apvQ(v) <= apvQ(mx)) { apv.pop(); jeon = 1; } }   // 3.45.3(S62-01): 소수 넷째 자리까지 정확히 비교(만 배 한 정수)
  const agr = []; for (const nm of [...new Set((spec.agr || []).concat((tier && tier.agr) || []))]) { const row = D[nm]; if (row && can(row.head)) { agr.push(row.head); used.add(row.head); } }
  const steps = apv.map(id => ({ kind: 'apv', rule: 'all', uids: [id] }));
  if (agr.length && steps.length) steps.splice(steps.length - 1, 0, { kind: 'agr', rule: 'all', uids: agr });
  return { steps, jeon };
}
/* 기안자가 보낸 결재선 확인 */
async function apvLine(R, line) {
  const u = R.me, P = await apvPeople(R.db), L = Array.isArray(line) ? line : [], out = [], used = new Set([u.id]); let n = 0;
  if (!L.length || L.length > APV_MAXSTEP) return { err: `결재선은 1 ~ ${APV_MAXSTEP}단계로 지정해 주세요.` };
  for (const s of L) {
    const kind = APV_KIND.includes(s && s.kind) ? s.kind : '', uids = Array.isArray(s && s.uids) ? s.uids : [];
    if (!kind || !uids.length || uids.length > 10 || uids.some(x => typeof x !== 'string' || !x)) return { err: '단계별 유형과 처리자(1 ~ 10명)를 지정해 주세요.' };   // 3.45.1(S60-04): 같은 단계 안의 중복도 다른 단계의 중복과 같이 거절(조용히 한 명으로 줄이지 않음)
    for (const id of uids) {
      const p = P.get(id); if (!p) return { err: '결재선에 없는 사람이 있습니다.' };
      if (used.has(id)) return { err: id === u.id ? '기안자 본인은 결재선에 넣을 수 없습니다.' : `${p.nm}님이 결재선에 두 번 들어 있습니다.` };
      if (kind !== 'ref' && p.role === 'V') return { err: `${p.nm}님은 조회 전용이라 결재 · 합의를 맡을 수 없습니다.` };
      if (kind !== 'ref' && p.inv) return { err: `${p.nm}님은 아직 ID가 발급되지 않아 결재 · 합의를 맡을 수 없습니다.` };
      used.add(id); n++;
    }
    out.push({ kind, rule: kind !== 'ref' && s.rule === 'any' && uids.length > 1 ? 'any' : 'all', uids });
  }
  if (n > APV_MAXP) return { err: `결재선은 ${APV_MAXP}명까지입니다.` };
  if (!out.some(s => s.kind === 'apv')) return { err: '결재 단계가 하나 이상 있어야 합니다.' };
  return { steps: out };
}
const apvNow = async (db, docId) => db.prepare(`SELECT * FROM apv_docs WHERE id=?`).bind(docId).first();
const apvSteps = async (db, docId) => (await db.prepare(`SELECT no, kind, rule FROM apv_steps WHERE doc=? ORDER BY no`).bind(docId).all()).results || [];
const apvActs = async (db, docId, no) => (await (no == null ? db.prepare(`SELECT no, uid, st, act_uid, memo, t FROM apv_acts WHERE doc=? ORDER BY no`).bind(docId) : db.prepare(`SELECT no, uid, st, act_uid, memo, t FROM apv_acts WHERE doc=? AND no=?`).bind(docId, no)).all()).results || [];
/* 부재 위임이 지금 유효한지: 기간 안이고, 맡긴 사람이 아직 결재할 수 있는 사람(지워지지 않음 · 조회 전용 아님)일 때만 */
const DELEG_LIVE = `g.ann<2 AND g.from_t<=? AND g.until_t>=? AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`;
/* 3.45.5(S64-01) 카드를 닫거나 거둘 때 쓰는 조건: 「시작된(ann=1) 위임이 아직 끝나지 않음」 — 시작 시각(from_t)을 보지 않음.
   닫는 쪽이 시각을 읽은 뒤 · 실제로 고치기 전에 같은 두 사람 사이의 새 위임(시작 = 그 저장 시각)이 저장되면, 읽어 둔 시각으로는 「아직 시작 전」으로 보여 새 위임의 카드까지 지웠음.
   ann은 저장할 때 바로 유효하면 1, 시작이 뒤인 예약이면 0(시작 때 apvDelegTick이 1로), 끝나면 2 — 그래서 바로 유효한 연장 · 재등록(1)과 미래 시작 예약(0)이 갈림.
   (시작 시각이 지났는데 아직 알리지 않은 예약 — ann=0 · from_t ≤ 지금 — 도 유효한 위임이므로 함께 인정. 묶는 값 2개: 지금, 지금) */
const DELEG_ON = `g.ann<2 AND (g.ann=1 OR g.from_t<=?) AND g.until_t>=? AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`;
const delegOn = (db, from, to, t) => db.prepare(`SELECT 1 AS x FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_LIVE}`).bind(from, to, t, t).first();
async function apvSeat(db,w,to,t){
  if(!w.length)return '';
  const rows=await db.prepare(`SELECT g.uid FROM apv_deleg g WHERE g.to_uid=? AND ${DELEG_LIVE}`).bind(to,t,t).all();
  const set=new Set(rows.results.map(x=>x.uid));
  return w.find(a=>set.has(a.uid))?.uid||'';
}
async function apvCanRead(R, d) {
  const u = R.me; if (!d) return false; if (d.by_uid === u.id) return true;
  if (await R.db.prepare(`SELECT 1 AS x FROM apv_acts WHERE doc=? AND (uid=? OR act_uid=?) LIMIT 1`).bind(d.id, u.id, u.id).first()) return true;
  if (d.st === 'done') return gwCanRead(R, d);   // 판 12: 끝난 문서 — 회람받은 사람 · 수신 부서(부서장 · 담당) · 부서 문서함(보안 등급에 따라)
  if (d.st !== 'run') return false; const t = now();
  return !!(await R.db.prepare(`SELECT 1 AS x FROM apv_acts a JOIN apv_deleg g ON g.uid=a.uid WHERE a.doc=? AND a.no=? AND a.st='wait' AND g.to_uid=? AND ${DELEG_LIVE} LIMIT 1`).bind(d.id, d.cur, u.id, t, t).first());
}
const APV_ST = { run: '진행 중', done: '승인 완료', rej: '반려', wd: '회수' };
function apvCard(d, st, lines, as) { const c = { k: 'apv', doc: d.id, no: d.dno, st, ttl: `${st === 'todo' ? '[결재 요청]' : st === 'info' ? '[참조]' : st === 'done' ? '[승인 완료]' : st === 'rej' ? '[반려]' : '[결재]'} ${d.fnm} — ${d.ttl}`.slice(0, 80), ln: lines.filter(Boolean).map(x => String(x).slice(0, 120)).slice(0, 5) }; if (as) c.as = as; return c; }
const apvMsg = (uid, d, st, lines, key, as, cond) => { const card = apvCard(d, st, lines, as), k = st === 'todo' && /^apv:[^:]+:(\d+)/.exec(key || ''); if (k) card.sn = +k[1];   // 3.45.8: 요청 카드에 단계 번호 — 카드의 「승인」이 이 번호를 보내 지금 단계와 맞는지 서버가 확인
  return { ch: apvCh(uid), uid: 'sys', body: `${d.fnm} — ${d.ttl}`.slice(0, 200), card, ckey: key, once: 1, cond }; };
async function apvNotify(R, uid, d, st, lines, key, as, cond) { const mo = apvMsg(uid, d, st, lines, key, as, cond), id = await putMsg(R.db, mo); if (id) pushApv(R, uid, mo, id); return id; }   // 4차: 요청 · 결과 카드 → 웹 푸시(대신 처리 카드는 넣은 직후 다시 확인한 뒤 apvDelegRecheck가 보냄)   // once: 같은 채널 · 같은 키의 카드가 이미 있으면 만들지 않음(msg_apv1)
/* 3.45.3(S62-02): 요청 카드를 넣는 바로 그 순간의 조건 — 문서가 진행 중이고 지금 그 단계이며 그 자리(seat)가 아직 대기 중일 때만. 대신 처리 카드(to)는 그 자리 → 받는 사람의 유효한 위임이 있을 때만.
   승인 · 회수 · 위임 해제는 「상태를 먼저 바꾸고 → 그 뒤에 카드를 닫음」 순서라, 카드 넣기가 상태 변경보다 앞이면 뒤따르는 닫기가 닫고, 뒤면 이 조건에 걸려 넣지 않음 */
const CARD_TODO = `card LIKE '%"st":"todo"%'`;   // 카드 글(JSON)에서 「아직 열려 있음」 — 글 속의 따옴표는 \" 로 적히므로 제목 · 내용에 같은 글자가 있어도 걸리지 않음
const apvWaitSql = `EXISTS (SELECT 1 FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur WHERE d.id=? AND d.st='run' AND d.cur=? AND a.uid=? AND a.st='wait')`;
function apvCond(docId, no, seat, to) { const t = now(); return to ? { sql: `${apvWaitSql} AND EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_LIVE})`, bind: [docId, no, seat, seat, to, t, t] } : { sql: apvWaitSql, bind: [docId, no, seat] }; }
/* 단계가 끝나거나 문서가 끝나면 그 단계의 요청 카드를 처리된 모양으로(단추가 사라짐) */
async function apvCards(R, d, no, force, only) {   // only = 그 사람 자리의 카드(본인 것 + 그 사람 대신 처리 카드)만
  const acts = await apvActs(R.db, d.id, no), pre = `apv:${d.id}:${no}:`, rows = (await R.db.prepare(`SELECT id, ch, card, ckey FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(`apv:${d.id}:${no}`, pre.length, pre).all()).results || [];
  /* 3.45.7(S66-01 · 02): 닫는 문장은 「지금도 열려 있는(todo) 카드」만 고침 — 읽은 뒤 다른 요청이 먼저 닫은 카드의 상태를 덮지 않음.
     카드 한 장의 갱신이 실패해도 문서 처리(이미 저장됨)와 나머지 카드는 이어서 진행하고 한 번 다시 해 봄. 그래도 남으면 apvCardFix가 다음 기회(문서 열기 · 처리 시도 · 알림 채널 열기 · 위임 정리)에 닫음 */
  const one = async m => { const c = jp(m.card, null); if (!c || c.st !== 'todo') return; const who = m.ckey.split(':d:')[1] || m.ch.slice(2); if (only && who !== only) return; const a = acts.find(x => x.uid === who), st = force || (a ? a.st : 'skip'); if (st === 'wait') return;
    c.st = st; await R.db.prepare(`UPDATE msgs SET card=?, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=? AND del=0 AND ${CARD_TODO}`).bind(JSON.stringify(c), m.id).run(); };
  if(rows.length>4){
    const pick=only?rows.filter(m=>(m.ckey.split(':d:')[1]||m.ch.slice(2))===only):rows;
    if(!only||pick.length>4){await apvCardFix(R,pick);return;}
  }
  const again = []; for (const m of rows) { try { await one(m); } catch (e) { again.push(m); } }
  for (const m of again) { try { await one(m); } catch (e) { } }
}
/* 3.45.7(S66-02): 열린 요청 카드를 지금 상태에 맞춤 — 문서가 끝났거나(승인 완료 · 반려 · 회수) 단계가 넘어갔거나 그 자리가 이미 처리됐는데 카드만 열려 있는 경우(카드 갱신이 실패했던 경우 등),
   그리고 대신 처리 카드인데 그 채널 주인에게 가는 유효한 위임이 없는 경우를 닫음. 지금 유효한 대기 카드와 이미 닫힌 카드는 건드리지 않음(닫는 문장의 조건으로 확인).
   rows: msgs의 { id, ch, card, ckey }. 돌려주는 값: 실제로 고친 카드 [{ id, card }] */
async function apvCardFix(R, rows) {
  const db = R.db, t = now(), L = [];
  for (const m of rows) { const c = jp(m.card, null), k = /^apv:([^:]+):(\d+)(?::d:(.+))?$/.exec(m.ckey || ''); if (!c || c.k !== 'apv' || c.st !== 'todo' || !k || !isApvCh(m.ch)) continue; const own = m.ch.slice(2); L.push({ m, c, doc: k[1], no: +k[2], own, seat: k[3] || own, dg: !!k[3] }); }
  if (!L.length) return [];
  /* 3.45.8(S67-01): 닫힌 모양(그 자리가 처리했으면 그 결과, 회수된 문서면 회수, 그 밖에는 「다른 사람이 처리 · 건너뜀」)도 닫는 문장 안에서 그 순간의 상태로 정함.
     앞서 읽은 값으로 정하면, 읽은 뒤 저장된 승인 · 반려 · 회수의 카드가 「다른 사람이 처리」로 닫혔음 */
  const st = [], out = [], SHAPE = `'"st":"' || COALESCE((SELECT a.st FROM apv_acts a WHERE a.doc=? AND a.no=? AND a.uid=? AND a.st IN ('ok','rej')), (SELECT 'wd' FROM apv_docs d WHERE d.id=? AND d.st='wd'), 'skip') || '"'`;
  for (const x of L) {
    const live = x.dg ? `${apvWaitSql} AND EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_ON})` : apvWaitSql, B = x.dg ? [x.doc, x.no, x.seat, x.seat, x.own, t, t] : [x.doc, x.no, x.seat];
    st.push(db.prepare(`UPDATE msgs SET card=replace(card, '"st":"todo"', ${SHAPE}), ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=? AND del=0 AND ${CARD_TODO} AND NOT (${live})`).bind(x.doc, x.no, x.seat, x.doc, x.m.id, ...B)); out.push(x.m.id); }
  const ch = [];
  const rs=await db.batch(st);
  rs.forEach((r,j)=>{ if (r.meta?.changes) ch.push(out[j]); });
  const done = [];   // 고친 카드의 지금 모양을 다시 읽어 돌려줌(글 목록 응답에 그대로 실림)
  if(ch.length)return (await db.prepare('SELECT id, card FROM msgs WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ch)).all()).results;
  return done;
}
/* 한 문서의 열린 요청 카드를 맞춤(문서를 열거나 처리 · 회수를 시도할 때) */
async function apvDocCards(R, docId) {
  const pre = `apv:${docId}:`, rows = (await R.db.prepare(`SELECT id, ch, card, ckey FROM msgs WHERE del=0 AND ckey>=? AND ckey<? AND ${CARD_TODO}`).bind(pre, pre.slice(0, -1) + ';').all()).results || [];
  return rows.length ? (await apvCardFix(R, rows)).length : 0;
}
// 결재를 요청할 자리와 유효한 위임을 한 번에 읽고 카드와 기기별 큐를 같은 거래에 추가한다.
async function apvPack(R,d,s,ids,count,who,pos,st){
  const db=R.db,t=now(),key=`apv:${d.id}:${d.cur}`, notes=[];
  const rows=await db.prepare(`SELECT u.id,u.nm,g.to_uid FROM users u
    LEFT JOIN apv_deleg g ON g.uid=u.id AND ${DELEG_LIVE}
    WHERE u.id IN (SELECT value FROM json_each(?))`).bind(t,t,JSON.stringify(ids)).all();
  st.push(crGuard(db,`NOT EXISTS(SELECT g.uid,g.to_uid FROM apv_deleg g
    WHERE g.uid IN (SELECT value FROM json_each(?)) AND ${DELEG_LIVE} AND g.to_uid<>?
    EXCEPT SELECT value->>0,value->>1 FROM json_each(?))`,JSON.stringify(ids),t,t,d.by_uid,
    JSON.stringify(rows.results.map(x=>[x.id,x.to_uid]))));
  const tag=pos+' · '+(s.kind==='agr'?'합의':'결재');
  for(const {id,nm,to_uid:to} of rows.results){
    const line=tag+(count<2?'':s.rule==='any'?' · 한 명 처리':` · ${count}명 모두`);
    notes.push({mo:apvMsg(id,d,'todo',[who,line],key,null,apvCond(d.id,d.cur,id))});
    if(to&&to!==d.by_uid)notes.push({mo:apvMsg(to,d,'todo',[who,tag+' · '+nm+'님 부재로 대신 처리'],
      key+':d:'+id,id,apvCond(d.id,d.cur,id,to))});
  }
  for(const n of notes)n.mo.id=rid('m');
  fanPlan(R,st,notes);
  return notes.map(n=>n.mo);
}
async function apvNext(R,d,S,no,st){
  const db=R.db,t=now(),by=await db.prepare('SELECT nm FROM users WHERE id=?').bind(d.by_uid).first();
  const who='기안 '+(by?.nm||'')+(d.dept?' · '+d.dept:''), notes=[];
  let i=no;
  while(S[i]?.kind==='ref'){
    for(const id of S[i].uids)notes.push({mo:apvMsg(id,d,'info',[who,`${i+1}/${S.length}단계 · 참조`,
      '열람만 하면 됩니다.'],`apv:${d.id}:${i+1}`)});
    i++;
  }
  if(i>no){
    st.push(db.prepare("UPDATE apv_acts SET st='ok',act_uid='sys',t=? WHERE doc=? AND no>? AND no<=?").bind(t,d.id,no,i));
    fanPlan(R,st,notes);
  }
  if(!S[i])return apvFinish(R,d,no,null,null,st,i);
  const cur=i+1;
  st.push(db.prepare("UPDATE apv_docs SET cur=?,u=? WHERE id=? AND st='run' AND cur=?").bind(cur,t,d.id,d.cur),
    crGuard(db,'changes()=1'),bump(db));
  const msgs=await apvPack(R,{...d,cur},S[i],S[i].uids,S[i].uids.length,who,cur+'/'+S.length+'단계',st);
  st.push(db.prepare(`INSERT OR REPLACE INTO meta(k,v)
    SELECT 'botact:'||a.doc||':'||a.no,? FROM apv_acts a JOIN users u ON u.id=a.uid
    WHERE a.doc=? AND a.no=? AND a.st='wait' AND u.demo=1 AND u.bot=1 AND u.del=0 LIMIT 1`)
    .bind(t+3000,d.id,cur));
  const z=await crBatch(db,st);
  if(z.err)return false;
  R.botDue=z.rs.at(-1).meta.changes?1:0;
  const again=msgs.filter(m=>m.card.as).map(m=>[m.id,m.card.as,m.ch.slice(2),'']);
  if(again.length)try{
    await apvDelegRecheck(R,...again.shift());
    if(again.length)await db.batch(await Promise.all(again.map(x=>apvDelegRecheck(R,...x,false))));
  }catch{}
  if(msgs.length)fanStart(R,msgs.map(m=>m.id));
  return true;
}
async function apvAdvance(R,d,no,S,step){
  const db=R.db,st=[crGuard(db,"EXISTS(SELECT 1 FROM apv_docs WHERE id=? AND cur=? AND st='run')",d.id,no)];
  if(step)st.push(step,crGuard(db,'changes()=1'));
  st.push(db.prepare("UPDATE apv_acts SET st='skip',t=? WHERE doc=? AND no=? AND st='wait'").bind(now(),d.id,no));
  for(const a of await apvActs(db,d.id))if(a.no>no)(S[a.no-1].uids??=[]).push(a.uid);
  return apvNext(R,d,S,no,st);
}
async function apvFinish(R,d,no,step,last,init,refN){
  const db=R.db,t=now(),st=init||[crGuard(db,"EXISTS(SELECT 1 FROM apv_docs WHERE id=? AND st='run' AND cur=?)",d.id,d.cur)];
  if(step)st.push(step,crGuard(db,'changes()=1'));
  const refs=init?[]:(await db.prepare(`SELECT a.no,a.uid,u.nm FROM apv_acts a LEFT JOIN users u ON u.id=?
    WHERE a.doc=? AND a.no>? AND a.st='wait' ORDER BY a.no`).bind(d.by_uid,d.id,no).all()).results;
  const end=init?refN:refs.length?refs[refs.length-1].no:0;
  if(end&&!init){
    const notes=refs.map(x=>({mo:apvMsg(x.uid,d,'info',[
      `기안 ${x.nm||''}${d.dept?' · '+d.dept:''}`,`${x.no}/${end}단계 · 참조`,'열람만 하면 됩니다.'
    ],`apv:${d.id}:${x.no}`)}));
    fanPlan(R,st,notes);
    st.push(db.prepare("UPDATE apv_acts SET st='ok',act_uid='sys',t=? WHERE doc=? AND no>? AND st='wait'").bind(t,d.id,no));
  }
  st.push(db.prepare("UPDATE apv_docs SET st='done',u=?,cur=? WHERE id=?").bind(t,end?end+1:d.cur,d.id),
    db.prepare("UPDATE apv_acts SET st='skip',t=? WHERE doc=? AND no=? AND st='wait'").bind(t,d.id,no),
    auditStmt(R,'apv_done',d.dno,'sys'),bump(db));
  const mo=apvMsg(d.by_uid,d,'done',['결재가 모두 끝났습니다.'],`apv:${d.id}:end`);
  mo.id=rid('m');fanPlan(R,st,[{mo}]);await gwPlan(R,d,st,last);
  if((await crBatch(db,st)).err)return false;
  fanStart(R,mo.id);
  const done={...d,st:'done',u:t};
  try{if(await apvDocCards(R,d.id))await bump(db).run()}catch{}
  try{await wkLeaveFromApv(R,done)}catch{}
  try{await gwAfterDone(R,done,true)}catch{}
  return true;
}
/* 처리 한 건 뒤: 반려면 문서를 멈추고, 단계가 끝났으면 다음 단계로 */
async function apvSettle(R, docId, no) {
  const db = R.db, d = await apvNow(db, docId); if (!d || d.st !== 'run' || d.cur !== no) return false;
  const S = await apvSteps(db, docId), s = S.find(x => x.no === no), acts = await apvActs(db, docId, no), spec = jp(d.spec, {}), t = now(); if (!s) return false;
  const rj = acts.find(a => a.st === 'rej');
  if (rj && (s.kind === 'apv' || spec.agr_block !== 0)) {
    const r = await db.prepare(`UPDATE apv_docs SET st='rej', u=? WHERE id=? AND st='run' AND cur=?`).bind(t, docId, no).run(); if (!r.meta || !r.meta.changes) return false;
    await db.prepare(`UPDATE apv_acts SET st='skip', t=? WHERE doc=? AND st='wait'`).bind(t, docId).run(); await apvCards(R, d, no);
    const w = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(rj.act_uid || rj.uid).first();
    await apvNotify(R, d.by_uid, d, 'rej', [`${w ? w.nm : ''}님이 반려했습니다.`, rj.memo ? '사유: ' + rj.memo : '', '고쳐서 다시 올릴 수 있습니다.'], `apv:${docId}:end`); return true;
  }
  const fin = s.rule === 'any' ? acts.some(a => a.st === 'ok' || a.st === 'rej') : !acts.some(a => a.st === 'wait'); if (!fin) return false;
  if(S.slice(no).every(x=>x.kind==='ref'))return apvFinish(R,d,no);
  return apvAdvance(R,d,no,S);
}
/* 처리 한 건 — 「이 문서가 진행 중이고 지금 이 단계이며 이 사람이 아직 wait」일 때만 바뀌는 한 문장. 바뀐 줄이 없으면 이미 처리된 것 */
async function apvDo(R, docId, no, uid, actor, act, memo) {
  const s = await R.db.prepare(`SELECT rule, kind, NOT EXISTS(SELECT 1 FROM apv_steps WHERE doc=? AND no>? AND kind<>'ref') AS last FROM apv_steps WHERE doc=? AND no=?`).bind(docId, no, docId, no).first(); if (!s) return false;
  /* 「한 명만 처리」 단계는 먼저 처리한 한 명만 반영 — 같은 단계에 이미 처리한 사람이 있으면 바뀌지 않음 */
  const step = R.db.prepare(`UPDATE apv_acts SET st=?, act_uid=?, memo=?, t=? WHERE doc=? AND no=? AND uid=? AND st='wait' AND EXISTS (SELECT 1 FROM apv_docs d WHERE d.id=? AND d.st='run' AND d.cur=?)
    AND (? IS NULL OR EXISTS(SELECT 1 FROM users WHERE id=? AND bot=1 AND demo=1 AND del=0))
    AND (?<>'any' OR NOT EXISTS (SELECT 1 FROM apv_acts b WHERE b.doc=? AND b.no=? AND b.st IN ('ok','rej')))`).bind(act, actor, memo || '', now(), docId, no, uid, docId, no, R.botSeat||null,R.botSeat||null, s.rule, docId, no );
  if(act==='ok'){
    // 전원 승인 경합에서는 아직 다른 대기자가 있을 때만 한 자리만 처리한다.
    if(s.rule!=='any'){
      const w=R.db.prepare("SELECT 1 FROM apv_acts WHERE doc=? AND no=? AND uid<>? AND st='wait'").bind(docId,no,uid);
      if(await w.first()){
        const z=await crBatch(R.db,[crGuard(R.db,"EXISTS(SELECT 1 FROM apv_acts WHERE doc=? AND no=? AND uid<>? AND st='wait')",docId,no,uid),step,bump(R.db)]);
        if(!z.err){
          if(!z.rs[1].meta.changes)return false;
          await apvCards(R,{id:docId},no,null,uid);return true;
        }
      }
    }
    const d=await apvNow(R.db,docId), others=(await apvActs(R.db,docId,no)).filter(x=>x.uid!==uid);
    if(d.cur!==no||d.st!=='run')return false;
    if((s.rule==='any'||!others.some(x=>x.st==='wait')) &&
       (!others.some(x=>x.st==='rej') || (s.kind==='agr' && jp(d.spec,{}).agr_block===0)))
      return !s.last?apvAdvance(R,d,no,await apvSteps(R.db,docId),step):apvFinish(R,d,no,step,{no,uid,act_uid:actor});
  }
  const r=await step.run();
  if (!r.meta || !r.meta.changes) return false;
  await apvCards(R, { id: docId }, no, null, uid);   // 3.45.1(S60-03): 처리한 자리의 카드(본인 · 대신 처리)는 바로 닫음 — 같은 단계의 다른 대기자 카드는 그대로
  await apvSettle(R, docId, no); await bump(R.db).run(); return true;
}
/* 지금 단계가 막혔는지: 남은 결재자가 지워졌거나 조회 전용이 돼 아무도 처리할 수 없음 → 기안자가 회수할 수 있게 */
/* 처리는 기록됐는데 다음 단계로 넘기는 일이 중간에 끊긴 문서(서버 중단 등)를 다음에 누가 열거나 처리하려 할 때 이어서 마무리 */
/* 읽을 수 없는 문서(예: 대신 처리 카드를 받았지만 그 사이 문서가 끝났거나 위임이 풀린 대리인)에 대한 요청은 404 — 그 전에 그 문서의 열린 요청 카드만 맞춰 둠(3.45.7).
   그 사람 채널에 남은 카드의 「문서 열기 · 승인」을 누르면 단추가 사라지게. 문서 내용은 돌려주지 않음 */
async function apvGone(R, d) { if (d) { try { if (await apvDocCards(R, d.id)) await bump(R.db).run(); } catch (e) { } } return NF(); }
/* 3.45.8(S67-04): 진행 중 문서의 지금 단계에서, 대기 중인데 요청 카드가 없는 자리(카드 넣기가 실패했던 경우)에 다시 넣음 — 문서를 열거나 처리 · 회수를 시도할 때 */
async function apvAskMissing(R, d) {
  if (!d || d.st !== 'run') return false; const db = R.db, S = await apvSteps(db, d.id), s = S.find(x => x.no === d.cur); if (!s || s.kind === 'ref') return false;
  const acts = await apvActs(db, d.id, d.cur), key = `apv:${d.id}:${d.cur}`, t = now();
  const have = new Set(((await db.prepare(`SELECT ch, ckey FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').all()).results || []).map(m => m.ckey === key ? m.ch.slice(2) : 'd|' + m.ckey.slice(key.length + 3)));
  const g0 = ((await db.prepare(`SELECT g.uid FROM apv_deleg g WHERE ${DELEG_LIVE} AND g.to_uid<>?`).bind(t, t, d.by_uid).all()).results || []).map(x => x.uid), live = new Set(g0);
  const miss = acts.filter(a => a.st === 'wait' && (!have.has(a.uid) || (live.has(a.uid) && !have.has('d|' + a.uid)))); if (!miss.length) return false;
  const by = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(d.by_uid).first(), who = `기안 ${by ? by.nm : ''}${d.dept ? ' · ' + d.dept : ''}`, pos = `${d.cur}/${S.length}단계`;
  const n0 = (await db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').first()).n;
  const st=[]; await apvPack(R,d,s,miss.map(x=>x.uid),acts.length,who,pos,st); if(st.length)await db.batch(st);
  return (await db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').first()).n !== n0;
}
/* 판 14: 문서가 끝났는데(승인 완료 · 반려) 기안자에게 가는 결과 카드가 빠진 경우 다시 넣음 — 카드는 채널 · 키마다 하나라 몇 번 불러도 한 장. 최근 7일 안에 끝난 실제 문서만(시연 문서 · 오래된 문서에 새 알림을 만들지 않음) */
async function apvEndMissing(R, d) {
  if (!d || d.demo || (d.st !== 'done' && d.st !== 'rej') || !(d.u > now() - 7 * 864e5)) return false; const key = `apv:${d.id}:end`;
  if (await R.db.prepare(`SELECT 1 AS x FROM msgs WHERE ch=? AND ckey=? AND del=0`).bind(apvCh(d.by_uid), key).first()) return false;
  return !!(await apvNotify(R, d.by_uid, d, d.st, d.st === 'done' ? ['결재가 모두 끝났습니다.'] : ['반려되었습니다.', '문서를 열어 사유를 확인하고 고쳐서 다시 올릴 수 있습니다.'], key));
}
async function apvHeal(R, d) {
  if (!d) return d; let ch = false;
  if (d.st === 'run' && await apvSettle(R, d.id, d.cur)) ch = true;
  try { if (await apvAskMissing(R, await apvNow(R.db, d.id))) ch = true; } catch (e) { }
  try { if (d.st === 'done' && await wkLeaveFromApv(R, d)) ch = true; } catch (e) { }
  try { if (d.st === 'done' && await gwAfterDone(R, d)) ch = true; } catch (e) { }   // 판 12: 수신 부서 전달 · 사후 보고 만들기가 끊겼으면 다시(한 번만 생김)   // 판 10: 완료 때 휴가 줄 넣기가 실패했으면 문서를 열 때 다시(하나만 생김)
  try { if (await apvEndMissing(R, d)) ch = true; } catch (e) { }   // 판 14: 끝났는데 기안자에게 결과 카드가 가지 않은 문서
  try { if (await apvDocCards(R, d.id)) ch = true; } catch (e) { }   // 3.45.7(S66-02): 문서 상태와 맞지 않게 열려 있는 요청 카드도 이어서 닫음(끝난 문서 포함)
  if (ch) { await bump(R.db).run(); return apvNow(R.db, d.id); } return d;
}
async function apvBlocked(R, d, steps, all) {
  if (d.st !== 'run') return false; const s = (steps || await apvSteps(R.db, d.id)).find(x => x.no === d.cur); if (!s) return false;
  const acts = all?all.filter(x=>x.no===d.cur):await apvActs(R.db, d.id, d.cur), P = await apvPeople(R.db), bad = a => !P.has(a.uid) || P.get(a.uid).role === 'V' || P.get(a.uid).inv, w = acts.filter(a => a.st === 'wait'); if (!w.length) return false;
  return s.rule === 'any' ? w.every(bad) : w.some(bad);
}
async function apvDetail(R, d) {
  const u = R.me, db = R.db, S = await apvSteps(db, d.id), A = await apvActs(db, d.id), spec = jp(d.spec, {}), t = now();
  const steps = S.map(s => ({ no: s.no, kind: s.kind, rule: s.rule, acts: A.filter(a => a.no === s.no).map(a => ({ uid: a.uid, st: a.st, by: a.act_uid && a.act_uid !== a.uid && a.act_uid !== 'sys' ? a.act_uid : '', memo: a.memo || '', t: a.t || 0 })) }));
  const can = { act: '', as: '', wd: 0, redo: 0 };
  if (d.st === 'run' && u.role !== 'V') {
    const cs = S.find(s => s.no === d.cur), w = A.filter(a => a.no === d.cur && a.st === 'wait');
    if (cs && cs.kind !== 'ref') { if (w.some(a => a.uid === u.id)) can.act = cs.kind; else if (d.by_uid !== u.id) { can.as=await apvSeat(db,w,u.id,t); if(can.as)can.act=cs.kind; } }
  }
  const blocked = d.by_uid === u.id ? await apvBlocked(R, d, S, A) : false;
  if (d.by_uid === u.id) { can.wd = d.st === 'run' && (blocked || !A.some(a => (a.st === 'ok' || a.st === 'rej') && a.act_uid !== 'sys')) ? 1 : 0; can.redo = d.st === 'rej' || d.st === 'wd' ? 1 : 0; }
  return { id: d.id, no: d.dno, form: d.form, fnm: d.fnm, ttl: d.ttl, st: d.st, cur: d.cur, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, prev: d.prev || '', body: jp(d.body, {}), fields: spec.fields || [], steps, can, blocked: blocked ? 1 : 0, sec: d.sec || 'line', keep: d.keep == null ? 5 : d.keep, jeon: d.jeon ? 1 : 0, tpl: spec.tpl || '', doc: (jp(d.extra, {}) || {}).doc || null };
}
const apvRow = (d, n) => ({ id: d.id, no: d.dno, fnm: d.fnm, ttl: d.ttl, st: d.st, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, cur: d.cur, n: n || 0 });
/* 내가 지금 처리할 문서: 지금 단계에서 내가 wait이거나, wait인 사람이 나에게 부재 위임을 걸어 둠(내가 기안한 문서는 대신 처리할 수 없음). 묶는 값 5개: 나, 나, 나, 지금, 지금 */
const APV_TODO = `d.st='run' AND EXISTS (SELECT 1 FROM apv_acts a WHERE a.doc=d.id AND a.no=d.cur AND a.st='wait' AND (a.uid=? OR (d.by_uid<>? AND a.uid IN (SELECT g.uid FROM apv_deleg g WHERE g.to_uid=? AND ${DELEG_LIVE}))))`;
const apvTodoB = (u, t) => [u.id, u.id, u.id, t, t];
async function apvTodoN(R) { if (R.me.role === 'V') return 0; const r = await R.db.prepare(`SELECT COUNT(*) AS n FROM apv_docs d WHERE ${APV_TODO}`).bind(...apvTodoB(R.me, now())).first(); return r ? r.n : 0; }
async function apvList(R) {
  const u = R.me, box = R.url.searchParams.get('box') || 'todo', t = now(); let rows;
  if (box === 'mine' && R.url.searchParams.get('summary') === '1')
    return J({ok:true,summary:await R.db.prepare(`SELECT COUNT(*) FILTER(WHERE st='run') AS run, COUNT(*) FILTER(WHERE st='rej' AND coalesce(nullif(u,0),t)>=?) AS rej FROM apv_docs WHERE by_uid=?`).bind(t-30*864e5,u.id).first()});
  if (box === 'todo') rows = u.role === 'V' ? [] : (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE ${APV_TODO} ORDER BY d.u DESC LIMIT 100`).bind(...apvTodoB(u, t)).all()).results || [];
  else if (box === 'mine') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.by_uid=? ORDER BY d.t DESC LIMIT 100`).bind(u.id).all()).results || [];
  else if (box === 'done') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.id IN (SELECT doc FROM apv_acts WHERE (uid=? OR act_uid=?) AND st IN ('ok','rej') AND act_uid<>'sys') ORDER BY d.u DESC LIMIT 100`).bind(u.id, u.id).all()).results || [];
  else if (box === 'ref') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.id IN (SELECT a.doc FROM apv_acts a JOIN apv_steps s ON s.doc=a.doc AND s.no=a.no WHERE a.uid=? AND s.kind='ref' AND a.st='ok') OR d.id IN (SELECT doc FROM gw_circ WHERE uid=? AND by_uid='@cc') ORDER BY d.u DESC LIMIT 100`).bind(u.id, u.id).all()).results || [];   // 3.56.0 참조 지정
  else return NF();
  const N = {}; if (rows.length) ((await R.db.prepare(`SELECT doc, COUNT(*) AS n FROM apv_steps WHERE doc IN (${rows.map(() => '?').join(',')}) GROUP BY doc`).bind(...rows.map(r => r.id)).all()).results || []).forEach(x => N[x.doc] = x.n);
  return J({ ok: true, box, docs: rows.map(d => apvRow(d, N[d.id])), todo: await apvTodoN(R) });
}
async function apvNew(R) {
  const u = R.me, db = R.db, b = R.body, t = now();
  if (u.role === 'V') return E('조회 전용 권한으로는 결재 문서를 상신할 수 없습니다.', 403);
  const retry=/^[a-zA-Z0-9_-]{12,80}$/.test(b.reqId||'');
  const id=retry?'q'+(await sha(JSON.stringify([u.id,b]))).slice(0,24):rid('q',12);
  if(retry){
    const old=await apvNow(db,id);
    if(old&&old.by_uid===u.id)return J({ok:true,id,no:old.dno,doc:await apvDetail(R,old)});
  }
  const f = await db.prepare(`SELECT * FROM apv_forms WHERE id=? AND del=0`).bind(str(b.form, 40)).first(); if (!f) return E('양식을 찾을 수 없습니다.');
  const spec = jp(f.spec, null); if (!spec || !Array.isArray(spec.fields)) return E('양식 설정이 올바르지 않습니다. 관리자에게 문의해 주세요.');
  const ttl = str(b.ttl, 80); if (!ttl) return E('제목을 입력해 주세요.');
  const B = apvBody(spec, b.body); if (B.err) return E(B.err);
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM apv_docs WHERE by_uid=? AND t>?`).bind(u.id, t - 3600e3).first(); if (n && n.n >= 20) return E('결재 문서는 1시간에 최대 20건까지 상신할 수 있습니다.', 429);
  let prev = ''; if (b.prev) { const p = await db.prepare(`SELECT id, by_uid, st FROM apv_docs WHERE id=?`).bind(str(b.prev, 40)).first(); if (p && p.by_uid === u.id && (p.st === 'rej' || p.st === 'wd')) prev = p.id; }
  const X = await gwNewExtra(R, spec, b); if (X.err) return E(X.err);   // 판 12: 보안 등급 · 보존 연한 · 수신 부서 · 관련 문서 · 첨부
  if (spec.link === 'leave_cancel') { const rel = (jp(X.extra, {}) || {}).rel || [], o = rel.length === 1 ? await apvNow(db, rel[0]) : null; if (!o || o.by_uid !== u.id || o.st !== 'done' || !(o.form === 'f_leave' || (jp(o.spec, {}) || {}).link === 'leave')) return E('취소할 휴가 문서(본인이 상신하여 승인된 문서) 1건을 관련 문서로 추가해 주세요.');
    if (!(await db.prepare(`SELECT 1 AS x FROM wk_duties WHERE src='apv' AND ref=? AND st<>'cancel'`).bind(o.id).first())) return E('이미 취소되었거나 휴가 내역이 없는 문서입니다.', 409); }   // 판 14
  let L; const selfL = spec.self && (spec.self.v||[]).includes(String(B.vals[spec.self.k]||'')) ? await apvAuto(R, spec, B.vals) : null; if (selfL && selfL.self) L = selfL; else if (spec.edit && Array.isArray(b.line) && b.line.length) { L = await apvLine(R, b.line); if (L.err) return E(L.err); } else { L = await apvAuto(R, spec, B.vals); if (!L.steps.length) return E(spec.edit ? '조직도에 부서장이 지정되지 않아 결재선을 자동 지정할 수 없습니다. 결재선을 직접 지정해 주세요.' : '조직도에 부서장이 지정되지 않아 결재선을 지정할 수 없습니다. 관리자에게 문의해 주세요.'); }
  const y = new Date(t + 9 * 3600e3).getUTCFullYear(), dc = u.dept ? await db.prepare(`SELECT code FROM depts WHERE nm=? AND del=0`).bind(u.dept).first() : null, code = dc && dc.code ? dc.code : '';   // 판 12: 부서 약호가 있으면 「약호-연도-번호」(부서 · 연도별 일련), 없으면 예전처럼 「연도-번호」
  const sq = code ? await db.prepare(`INSERT INTO gw_seq(k, n) VALUES(?, 1) ON CONFLICT(k) DO UPDATE SET n=gw_seq.n+1 RETURNING n`).bind(code + '|' + y).first() : await db.prepare(`INSERT INTO apv_seq(y, n) VALUES(?, 1) ON CONFLICT(y) DO UPDATE SET n=apv_seq.n+1 RETURNING n`).bind(y).first();
  const dno = `${code ? code + '-' : ''}${y}-${String(sq ? sq.n : 0).padStart(4, '0')}`, st = [db.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, prev, t, u, sec, keep, jeon, extra) VALUES(?,?,?,?,?,?,?,?,?,'run',1,?,?,?,?,?,?,?)`).bind(id, dno, f.id, f.nm, ttl, JSON.stringify(B.vals), JSON.stringify({ fields: spec.fields, agr_block: spec.agr_block, tpl: spec.tpl || '', link: spec.link || '' }), u.id, u.dept || '', prev, t, t, X.sec, X.keep, L.jeon ? 1 : 0, X.extra)];
  if (X.files.length) st.push(db.prepare(`UPDATE gw_files SET own=? WHERE own=? AND by_uid=? AND del=0 AND id IN (${X.files.map(() => '?').join(',')})`).bind('apv:' + id, 'tmp:' + u.id, u.id, ...X.files)); if (X.tmp) st.push(db.prepare(`DELETE FROM gw_tmp WHERE id=? AND uid=?`).bind(X.tmp, u.id));
  L.steps.forEach((s, i) => { st.push(db.prepare(`INSERT INTO apv_steps(doc, no, kind, rule) VALUES(?,?,?,?)`).bind(id, i + 1, s.kind, s.rule)); s.uids.forEach(x => st.push(db.prepare(`INSERT INTO apv_acts(doc, no, uid, st) VALUES(?,?,?,'wait')`).bind(id, i + 1, x))); });
  if (b.hrmv) { const mv = await db.prepare(`SELECT m.id, a.st AS dst, w.nm, COALESCE(e.eno, '') AS eno FROM hr_moves m LEFT JOIN apv_docs a ON a.id=m.doc AND m.doc<>'' LEFT JOIN users w ON w.id=m.uid LEFT JOIN hr_emp e ON e.uid=m.uid WHERE m.id=? AND m.applied=-1 AND m.by_uid=?`).bind(str(b.hrmv, 40), u.id).first(); if (!mv) return E('품의할 발령을 찾을 수 없습니다(결재 대기 중인 본인의 발령만).', 409);
    if (f.id !== 'f_move') return E('발령 품의는 인사 발령 품의 양식으로만 상신할 수 있습니다.');   /* W531-01: 연결된 발령의 직원(이름 · 사번)과 품의 대상자가 같아야 함(다른 직원으로 바뀐 품의는 접수하지 않음) */
    { const nz = v => String(v || '').replace(/\s/g, ''), w0 = String(B.vals.who || '').trim(), en = String(mv.eno || '').trim(), mm = en ? /^(.*?)\s*[(（]\s*([^()（）]*?)\s*[)）]$/.exec(w0) : null, okWho = !!mv.nm && (en ? !!mm && nz(mm[1]) === nz(mv.nm) && mm[2].trim() === en : nz(w0) === nz(mv.nm));   /* W535-07: 사번이 없으면 입력 전체를 이름과 비교(이름 끝 괄호 그대로) */   /* W533-20 · W534-05: 「이름 (사번)」을 이름과 사번으로 나눠 각각 정확히 대조 */ if (!okWho) return E(`품의 대상자가 발령 대상자(${mv.nm || '—'}${mv.eno ? ' ' + mv.eno : ''})와 다릅니다. 인사 관리의 발령 이력에서 「품의 작성」으로 다시 작성해 주세요.`, 409); }
    if (mv.dst === 'run') return E('이 발령은 이미 결재가 진행 중인 품의가 있습니다. 반려되거나 회수된 뒤에 재품의할 수 있습니다.', 409);   // W528-08
    st.unshift(crGuard(db, `EXISTS (SELECT 1 FROM hr_moves m WHERE m.id=? AND m.applied=-1 AND m.by_uid=? AND NOT EXISTS (SELECT 1 FROM apv_docs a WHERE a.id=m.doc AND m.doc<>'' AND a.st='run'))`, mv.id, u.id));   // W529-01: 문서 만들기와 같은 묶음에서 다시 확인(겹쳐 상신 · 그 사이 발령 취소면 문서도 만들지 않음)
    st.push(db.prepare(`UPDATE hr_moves SET doc=? WHERE id=? AND applied=-1 AND NOT EXISTS (SELECT 1 FROM apv_docs a WHERE a.id=hr_moves.doc AND a.st='run')`).bind(id, mv.id)); }   // 3.62.0 발령 품의 — 결재가 끝나면 발령 반영
  st.push(auditStmt(R,'apv_new',dno+' '+f.nm));
  const d={id,dno,fnm:f.nm,ttl,cur:1,dept:u.dept,by_uid:u.id,extra:X.extra,form:f.id,
    spec:JSON.stringify({link:spec.link||''}),body:JSON.stringify(B.vals),t};
  if(!await apvNext(R,d,L.steps,0,st))return E('다른 요청이 먼저 처리되었습니다. 다시 확인해 주세요.',409);
  return J({ ok: true, botDue:R.botDue, id, no: dno, doc: await apvDetail(R, await apvNow(db, id)) });
}
async function apvAct(R, id) {
  const u = R.me, b = R.body, act = b.act === 'ok' ? 'ok' : b.act === 'rej' ? 'rej' : '', memo = typeof b.memo === 'string' ? b.memo.replace(/\r\n?/g, '\n').trim().slice(0, 500) : '', t = now();
  const d = await apvNow(R.db, id); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d);
  if (u.role === 'V') return E('조회 권한으로는 결재를 처리할 수 없습니다.', 403);
  if (!act) return E('처리 종류가 올바르지 않습니다.'); if (act === 'rej' && !memo) return E('반려 사유를 입력해 주세요.');
  if (d.st !== 'run') { await apvHeal(R, d); return E('이미 끝난 문서입니다.', 409); }
  /* 3.45.8(S67-02): 카드 · 화면이 보고 있던 단계(no)가 지금 단계와 다르면 처리하지 않음 — 앞 단계의 남은 카드를 눌렀는데 다음 단계의 대신 처리로 반영되는 일을 막음. no를 보내지 않는 예전 카드는 그대로 */
  if (b.no != null && b.no !== '' && Number(b.no) !== d.cur) { await apvHeal(R, d); return E('그 단계는 이미 지나갔습니다. 문서를 다시 열어 확인해 주세요.', 409); }
  const w = (await apvActs(R.db, id, d.cur)).filter(a => a.st === 'wait'); let target = '';
  const as = typeof b.as === 'string' && b.as && b.as !== u.id ? b.as : '';
  if (!as && w.some(a => a.uid === u.id)) target = u.id;
  else if(d.by_uid!==u.id)target=await apvSeat(R.db,as?w.filter(x=>x.uid===as):w,u.id,t);
  if (!target) { await apvHeal(R, d); return E('지금 처리할 차례가 아닙니다.', 403); }   // 3.45.8(S67-02): 거절할 때도 그 문서의 남은 카드를 맞춤(카드 갱신이 실패해 남은 단추가 눌러서 사라지게)
  if (!(await apvDo(R, id, d.cur, target, u.id, act, memo))) { await apvHeal(R, await apvNow(R.db, id)); return E('이미 처리된 문서입니다.', 409); }
  try { if (await apvDocCards(R, id)) await bump(R.db).run(); } catch (e) { }   // 처리에 성공했을 때도 앞 단계에 열려 남은 카드가 있으면 닫음
  await audit(R, act === 'ok' ? 'apv_ok' : 'apv_rej', d.dno + (target !== u.id ? ' 대결 ' + target : ''));
  return J({ ok: true, botDue:R.botDue, doc: await apvDetail(R, await apvNow(R.db, id)) });
}
async function apvWithdraw(R, id) {
  const u = R.me, db = R.db, d = await apvNow(db, id), t = now(); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d);
  if (d.by_uid !== u.id) return E('기안자만 회수할 수 있습니다.', 403); if (d.st !== 'run') { await apvHeal(R, d); return E('이미 끝난 문서입니다.', 409); }
  const blocked = await apvBlocked(R, d);
  const r = blocked ? await db.prepare(`UPDATE apv_docs SET st='wd', u=? WHERE id=? AND by_uid=? AND st='run' AND cur=?`).bind(t, id, u.id, d.cur).run()
    : await db.prepare(`UPDATE apv_docs SET st='wd', u=? WHERE id=? AND by_uid=? AND st='run' AND NOT EXISTS (SELECT 1 FROM apv_acts a WHERE a.doc=apv_docs.id AND a.st IN ('ok','rej') AND a.act_uid<>'sys')`).bind(t, id, u.id).run();
  if (!r.meta || !r.meta.changes) { await apvHeal(R, await apvNow(db, id)); return E('이미 처리가 시작돼 회수할 수 없습니다.', 409); }
  await db.prepare(`UPDATE apv_acts SET st='skip', t=? WHERE doc=? AND st='wait'`).bind(t, id).run(); await apvCards(R, d, d.cur, 'wd');
  await bump(db).run(); await audit(R, 'apv_wd', d.dno);
  return J({ ok: true, doc: await apvDetail(R, await apvNow(db, id)) });
}
/* 부재 위임(대결): 내 차례의 결재를 정한 기간 동안 다른 사람이 대신 처리. 한 단계만(위임받은 사람이 다시 넘기지 않음), 기안자 본인 문서는 대신 처리할 수 없음 */
/* 위임을 풀거나 다른 사람으로 바꾸거나 끝나면, 「대신 처리」 요청 카드 가운데 지금의 위임과 맞지 않는 것을 닫음(단추가 사라짐).
   3.45.6(S65-01): 닫을 대상을 「저장 전에 읽어 둔 이전 대리인」으로 정하지 않음 — 읽기와 쓰기 사이에 다른 요청이 대리인을 바꿔 놓으면 그 대리인의 카드가 정리에서 빠졌음.
   이제는 쓰고 난 뒤에, 맡긴 사람(uid)이 지금 차례인 문서의 대신 처리 카드(ckey `apv:<문서>:<단계>:d:<맡긴 사람>`)를 **모든 채널에서** 찾아, 그 채널 주인에게 가는 유효한 위임(DELEG_ON)이 없는 카드만 닫음.
   → 요청이 어떤 순서로 겹쳐도 마지막에 저장된 위임의 대리인 카드만 열린 채 남음(카드 넣기는 apvCond가 「그 대리인에게 가는 유효한 위임」을 한 문장으로 확인).
   (S61-04) 문서별 키로 찾으므로 그 채널에 다른 알림이 아무리 쌓여 있어도 빠지지 않음. (S61-02 · S64-01) 닫는 문장의 조건으로 확인하므로 닫는 도중 저장된 같은 대리인의 연장은 지킴 */
/* 3.45.8(S67-04): 정리가 실패해도 이미 저장된 상태 변경(해제 · 삭제 · 만료)의 응답과 기록은 끝까지 — 남은 카드는 알림 채널 열기 · 카드 누르기 · 문서 열기 때 apvCardFix가 닫음 */
async function apvDelegOffSafe(R, uid) { for (let k = 0; k < 2; k++) { try { await apvDelegOff(R, uid); return; } catch (e) { } } }
async function apvDelegOff(R, uid) {
  /* 3.45.7(S66-01 · 02): 대상은 맡긴 사람이 결재자로 들어 있는 문서 가운데 진행 중이거나 최근 100일 안에 바뀐 문서의 대신 처리 카드(지금 차례가 아닌 단계 · 끝난 문서 포함 — 카드 갱신이 실패해 열려 남은 것도 여기서 닫힘).
     무엇을 닫을지는 apvCardFix가 정함: 그 자리가 지금 대기 중이 아니거나, 그 채널 주인에게 가는 유효한 위임이 없는 카드. 닫는 순간 이미 닫혀 있는 카드는 그대로 */
  /* 3.45.8(S67-03): 대상 카드를 한 문장으로 찾음(문서 수만큼 나눠 묻지 않음) — 키 색인(msg_ckey)으로 열려 있는 대신 처리 카드만 */
  const db = R.db, t = now();
  const rows = (await db.prepare(`SELECT m.id, m.ch, m.card, m.ckey FROM apv_acts a JOIN apv_docs d ON d.id=a.doc JOIN msgs m ON m.ckey='apv:'||a.doc||':'||a.no||':d:'||a.uid WHERE a.uid IN (SELECT value FROM json_each(?)) AND (d.st='run' OR d.u>?) AND m.del=0 AND m.card LIKE '%"st":"todo"%'`).bind(JSON.stringify([].concat(uid)), t - 100 * 864e5).all()).results || [];
  if (rows.length) await apvCardFix(R, rows);
}
/* 3.45.4(S63-02): 대신 처리 카드를 넣은 직후, 「지금」 시각으로 위임이 아직 유효한지 다시 확인 — 조건을 준비한 시각과 실제로 쓰인 시각 사이에 위임 기간이 끝났으면 방금 넣은 카드를 거둠(지움).
   넣는 문장의 조건은 준비할 때의 시각으로 묶이므로, 쓰기가 늦어진 만큼의 틈은 쓰고 난 뒤의 시각으로 메움.
   아직 열려 있는(todo) 카드만 대상 — 그 사이 처리 · 회수 · 정리로 이미 닫힌 카드는 건드리지 않음(3.45.6).
   closed = 닫힌 모양의 카드(글): 같은 묶음에서 닫힌 옛 카드를 지우고 새로 넣은 경우에는 지우지 않고 닫힌 카드로 되돌려, 옛 기록(닫힌 카드 한 장)이 그대로 남게 함 */
async function apvDelegRecheck(R, mid, uid, to, closed, mo) {
  if (!mid) return; const t = now(), w = `WHERE id=? AND del=0 AND ${CARD_TODO} AND NOT EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_ON})`, ev = `ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs)`;   // 3.45.5(S64-01): 이 확인이 시각을 읽은 뒤 같은 대리인에게 새로 저장된(바로 유효한) 위임이 있으면 카드를 그대로 둠
  const q = closed ? R.db.prepare(`UPDATE msgs SET card=?, ${ev} ${w}`).bind(closed, mid, uid, to, t, t) : R.db.prepare(`UPDATE msgs SET del=1, body='', ${ev} ${w}`).bind(mid, uid, to, t, t);
  if(mo===false)return q;
  const r=await q.run();
  if (mo && !(r.meta && r.meta.changes)) pushApv(R, to, mo, mid);   // 4차: 거두지 않은 카드만 웹 푸시
}
async function apvDelegCards(R,rows,to,st){
  const db=R.db,uid=rows[0]?.uid,one=rows.length===1,
    who=JSON.stringify(rows.map(x=>x.uid));
  const W=!rows.length?[]:one?(await db.prepare(`SELECT d.* FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur WHERE d.st='run' AND a.uid=? AND a.st='wait' AND d.by_uid<>? ORDER BY d.u DESC`).bind(uid,to).all()).results:
    (await db.prepare(`SELECT d.*,a.uid seat FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur
      WHERE d.st='run' AND a.uid IN (SELECT value FROM json_each(?)) AND a.st='wait' AND d.by_uid<>?`).bind(who,to).all()).results;
  const names=new Map(rows.map(x=>[x.uid,x.nm]));
  const ex=W.length?(await db.prepare(`SELECT id, card, ckey FROM msgs WHERE ch=? AND del=0
    AND ckey LIKE 'apv:%:d:%' AND substr(ckey,instr(ckey,':d:')+3) IN (SELECT value FROM json_each(?))`)
    .bind(apvCh(to),who).all()).results:[];
  // 목록을 읽은 뒤 새 대기 자리가 생긴 경우, 시작 표시와 카드 전부를 보류한다.
  if(rows.length)st.push(crGuard(db,`NOT EXISTS(
    SELECT d.id,d.cur,a.uid FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur
    WHERE d.st='run' AND a.uid IN (SELECT value FROM json_each(?)) AND a.st='wait' AND d.by_uid<>?
    EXCEPT SELECT value->>0,value->>1,value->>2 FROM json_each(?))`,
    who,to,JSON.stringify(W.map(d=>[d.id,d.cur,d.seat||uid]))));
  const old=new Map(ex.map(x=>[x.ckey,x])),notes=[],again=[];
  for(const d of W){
    const seat=d.seat||uid,key=`apv:${d.id}:${d.cur}:d:${seat}`,x=old.get(key);
    if(x&&jp(x.card,{})?.st==='todo')continue;
    const cond=apvCond(d.id,d.cur,seat,to);
    if(x)st.push(db.prepare(`UPDATE msgs SET del=1,body='',ev=(SELECT COALESCE(MAX(ev),0)+1 FROM msgs)
      WHERE id=? AND del=0 AND NOT (${CARD_TODO}) AND ${cond.sql}`).bind(x.id,...cond.bind));
    const mo=apvMsg(to,d,'todo',[`기안 부서 ${d.dept||''}`,`${names.get(seat)||''}님 부재로 대신 처리`],key,seat,cond);
    mo.id=rid('m');notes.push({mo});
    again.push([mo.id,seat,to,x?JSON.stringify({...mo.card,st:'skip'}):'']);
  }
  fanPlan(R,st,notes);
  const z=await crBatch(db,st);
  if(z.err)return false;
  // 거래 직후 만료를 한 번 더 확인. 실패해도 기존 카드 복구가 이어받는다.
  if(again.length)try{
    await apvDelegRecheck(R,...again.shift());
    if(again.length)await db.batch(await Promise.all(again.map(x=>apvDelegRecheck(R,...x,false))));
  }catch{}
  return true;
}
/* 나에게 맡겨진 위임의 시작 · 끝을 반영: 시작 시각이 지난 예정 위임 → 요청 카드, 기간이 끝났거나 맡긴 사람이 결재할 수 없게 된 위임 → 카드 닫기. 상태(ann)는 조건 붙은 UPDATE로 한 번만 넘어가므로 동기화가 겹쳐도 카드가 두 번 생기지 않음.
   3.45.2(S61-02): 상태를 넘길 때 「읽었던 바로 그 위임(기간 · 저장 시각이 같음)」인지 함께 확인 — 읽은 뒤 그 사이에 연장 · 다시 저장된 위임은 건드리지 않음 */
async function apvDelegTick(R) {
  const u = R.me, db = R.db, t = now(); const begin=[],end=[],st=[];
  const rows = (await db.prepare(`SELECT g.uid, g.ann, g.from_t, g.until_t, g.u, (SELECT nm FROM users WHERE id=g.uid) nm, (SELECT COUNT(*) FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V') AS okk FROM apv_deleg g WHERE g.to_uid=? AND g.ann<2 AND g.from_t<=?`).bind(u.id, t).all()).results || [];
  for (const g of rows) {
    const live = g.okk > 0 && g.until_t >= t, same = `uid=? AND to_uid=? AND from_t=? AND until_t=? AND u=?`, B = [g.uid, u.id, g.from_t, g.until_t, g.u];
    if(!live)end.push(g);
    else if(g.ann===0 && u.role!=='V'){
      st.push(db.prepare(`UPDATE apv_deleg SET ann=1 WHERE ${same} AND ann=0`).bind(...B),
        crGuard(db,'changes()=1'));
      begin.push(g);
    }
  }
  if(end.length){
    await db.prepare(`UPDATE apv_deleg SET ann=2 WHERE to_uid=? AND ann<2 AND
      (uid,from_t,until_t,u) IN (SELECT value->>0,value->>1,value->>2,value->>3 FROM json_each(?))`)
      .bind(u.id,JSON.stringify(end.map(g=>[g.uid,g.from_t,g.until_t,g.u]))).run();
    await apvDelegOffSafe(R,end.map(g=>g.uid));await bump(db).run();
  }
  if(begin.length)await apvDelegCards(R,begin,u.id,[...st,bump(db)]);
}
async function apvDeleg(R) {
  const u = R.me, db = R.db, t = now();
  if (R.m === 'GET') { const mine = await db.prepare(`SELECT to_uid, from_t, until_t FROM apv_deleg WHERE uid=? AND until_t>=? AND ann<2`).bind(u.id, t).first(), tome = (await db.prepare(`SELECT g.uid, g.from_t, g.until_t FROM apv_deleg g WHERE g.to_uid=? AND g.until_t>=? AND g.ann<2 AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`).bind(u.id, t).all()).results || [];
    return J({ ok: true, mine: mine ? { to: mine.to_uid, from: mine.from_t, until: mine.until_t } : null, tome: tome.map(x => ({ uid: x.uid, from: x.from_t, until: x.until_t })) }); }
  const b = R.body, to = str(b.to, 40);
  if (!to) { await db.batch([db.prepare("DELETE FROM meta WHERE k=?").bind("dg:"+u.id),db.prepare(`DELETE FROM apv_deleg WHERE uid=?`).bind(u.id), bump(db)]); await audit(R, 'apv_deleg', '해제'); await apvDelegOffSafe(R, u.id); /* 3.45.6: 읽어 둔 이전 대리인이 아니라, 지운 뒤의 상태로 모든 대리인 카드를 정리 */ return J({ ok: true, mine: null }); }
  if (u.role === 'V') return E('조회 권한으로는 설정할 수 없습니다.', 403);
  const p = await db.prepare(`SELECT id, nm, role FROM users WHERE id=? AND del=0 AND bot=0`).bind(to).first(); if (!p || p.id === u.id) return E('대결자를 선택해 주세요.'); if (p.role === 'V') return E(`${p.nm}님은 조회 전용이라 대신 처리할 수 없습니다.`);
  const num = v => typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : typeof v === 'string' && /^\d{1,15}$/.test(v) ? parseInt(v, 10) : 0;
  const from = Math.max(t - 60e3, Math.min(num(b.from) || t, t + 90 * 864e5)), until = num(b.until);
  if (!(until > t) || until <= from || until - from > 90 * 864e5) return E('기간은 현재 이후 90일 이내로 지정해 주세요.');
  const live = from <= t;
  const key='dg:'+u.id, token=rid('v');
  await db.prepare('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)').bind(key,token).run();
  const st=[crGuard(db,'EXISTS(SELECT 1 FROM meta WHERE k=? AND v=?)',key,token),
    db.prepare(`INSERT INTO apv_deleg(uid, to_uid, from_t, until_t, ann, u) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET to_uid=excluded.to_uid, from_t=excluded.from_t, until_t=excluded.until_t, ann=excluded.ann, u=excluded.u`).bind(u.id, to, from, until, live ? 1 : 0, t),
    auditStmt(R, 'apv_deleg', `${p.nm} ~ ${new Date(until + 9 * 3600e3).toISOString().slice(0, 10)}`),bump(db)];
  if(!await apvDelegCards(R,live?[{uid:u.id,nm:u.nm}]:[],to,st))
    return (await db.prepare('SELECT v FROM meta WHERE k=?').bind(key).first())?.v===token
      ? E(CR_BUSY,409) : apvDeleg({...R,m:'GET'});
  await apvDelegOffSafe(R, u.id);   // 3.45.6(S65-01): 저장한 뒤의 상태로 정리 — 지금 저장된 위임의 대리인이 아닌 사람에게 가 있던 카드, 시작을 뒤로 미룬 위임의 카드를 닫음(같은 대리인의 바로 유효한 위임이면 그대로)
  return J({ ok: true, mine: { to, from, until } });
}
async function apvApi(R) {
  const p = R.path, m = R.m, db = R.db;
  if(p[1]==='auto'&&m==='POST'){
    const q=await db.prepare(`SELECT k FROM meta WHERE k GLOB 'botact:*' AND CAST(v AS INTEGER)<=?
      ORDER BY CAST(v AS INTEGER),k LIMIT 1`).bind(now()).first();
    if(!q)return J({ok:true,more:0});
    const [,id,n]=q.k.split(':');
    const pick=db.prepare(`SELECT a.uid,s.kind FROM apv_docs d JOIN apv_steps s ON s.doc=d.id AND s.no=d.cur
      JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur JOIN users u ON u.id=a.uid
      WHERE d.id=? AND d.st='run' AND d.cur=? AND a.st='wait' AND u.bot=1 AND u.demo=1 AND u.del=0
      ORDER BY a.uid LIMIT 1`).bind(id,+n);
    const a=await pick.first();
    if(a){
      R.botSeat=a.uid;
      await apvDo(R,id,+n,a.uid,a.uid,'ok',a.kind==='agr'?'이견 없습니다.':'확인했습니다. 승인합니다.');
    }
    if(!a||!await pick.first())await db.prepare('DELETE FROM meta WHERE k=?').bind(q.k).run();
    else await db.prepare('UPDATE meta SET v=? WHERE k=?').bind(now()+1200,q.k).run();
    return J({ok:true,more:1});
  }
  if (p[1] === 'forms' && m === 'GET') return J({ ok: true, forms: ((await db.prepare(`SELECT id, nm, spec, ord FROM apv_forms WHERE del=0 AND COALESCE(hid,0)=0 ORDER BY ord, nm`).all()).results || []).map(f => ({ id: f.id, nm: f.nm, spec: apvSpecOut(jp(f.spec, {})) })).filter(f => R.url.searchParams.get('v') === '2' || !gwNewForm(f.spec)) });   // 판 12: 서식 본문 · 표 · 전결 단계표가 든 양식은 새 화면(v=2)에만
  if (p[1] === 'line' && m === 'POST') { const f = await db.prepare(`SELECT * FROM apv_forms WHERE id=? AND del=0`).bind(str(R.body.form, 40)).first(); if (!f) return E('양식을 찾을 수 없습니다.'); const spec = jp(f.spec, null); if (!spec) return E('양식 설정이 올바르지 않습니다.'); const B = apvBody(Object.assign({}, spec, { fields: (spec.fields || []).map(x => Object.assign({}, x, { req: 0 })) }), R.body.body), L = await apvAuto(R, spec, B.vals || {}); return J({ ok: true, steps: L.steps, jeon: L.jeon, self: L.self ? 1 : 0, edit: spec.edit ? 1 : 0 }); }
  if (p[1] === 'deleg') return apvDeleg(R);
  if (p[1] === 'docs') {
    if (!p[2] && m === 'GET') return apvList(R);
    if (!p[2] && m === 'POST') return apvNew(R);
    if (p[2] && !p[3] && m === 'GET') { let d = await apvNow(db, p[2]); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d); d = await apvHeal(R, d); return J({ ok: true, doc: await apvDetail(R, d) }); }
    if (p[2] && p[3] === 'act' && m === 'POST') return apvAct(R, p[2]);
    if (p[2] && p[3] === 'withdraw' && m === 'POST') return apvWithdraw(R, p[2]);
  }
  return NF();
}
async function apvAdminForms(R) {
  const db = R.db, p = R.path, b = R.body || {}, t = now();
  if (R.m === 'GET') { const used = {}; ((await db.prepare(`SELECT form, COUNT(*) AS n FROM apv_docs GROUP BY form`).all()).results || []).forEach(x => used[x.form] = x.n);
    return J({ ok: true, forms: ((await db.prepare(`SELECT id, nm, spec, ord, COALESCE(hid,0) AS hid, u FROM apv_forms WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(f => ({ id: f.id, nm: f.nm, ord: f.ord, hid: f.hid ? 1 : 0, u: f.u || 0, used: used[f.id] || 0, spec: apvSpecOut(jp(f.spec, {})) })) }); }
  if (p[2] === 'order' && R.m === 'POST') {   // 판 18: 순서 — 화면에서 보낸 id 순서대로 0, 10, 20 …
    const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(x => str(x, 40)).filter(Boolean))].slice(0, 200) : []; if (!ids.length) return E('순서를 바꿀 양식을 지정해 주세요.');
    await db.batch(ids.map((id, i) => db.prepare(`UPDATE apv_forms SET ord=?, u=? WHERE id=? AND del=0`).bind(i * 10, t, id)).concat([bump(db)])); await audit(R, 'apv_form_ord', `${ids.length}개`); return J({ ok: true }); }
  if (p[2] && p[3] === 'hide' && R.m === 'POST') { const f = await db.prepare(`SELECT id, nm FROM apv_forms WHERE id=? AND del=0`).bind(p[2]).first(); if (!f) return NF(); const h = b.on ? 1 : 0;
    await db.batch([db.prepare(`UPDATE apv_forms SET hid=?, u=? WHERE id=?`).bind(h, t, f.id), bump(db)]); await audit(R, h ? 'apv_form_hide' : 'apv_form_show', f.nm); return J({ ok: true, hid: h }); }
  if (p[2] && p[3] === 'del') { const f = await db.prepare(`SELECT id, nm FROM apv_forms WHERE id=? AND del=0`).bind(p[2]).first(); if (!f) return NF(); await db.batch([db.prepare(`UPDATE apv_forms SET del=1, u=? WHERE id=?`).bind(t, f.id), bump(db)]); await audit(R, 'apv_form_del', f.nm); return J({ ok: true }); }
  const nm = str(b.nm, 30); if (!nm) return E('양식 이름을 입력해 주세요.'); const S = apvSpec(b.spec); if (S.err) return E(S.err);
  const cur = b.id ? await db.prepare(`SELECT id FROM apv_forms WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
  const dup = await db.prepare(`SELECT 1 AS x FROM apv_forms WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first(); if (dup) return E('같은 이름의 양식이 있습니다.');
  if (!cur) { const n = await db.prepare(`SELECT COUNT(*) AS n FROM apv_forms WHERE del=0`).first(); if (n && n.n >= 100) return E('양식은 100개까지 만들 수 있습니다.'); }
  const id = cur ? cur.id : rid('f', 8);
  await db.batch([db.prepare(`INSERT INTO apv_forms(id, nm, spec, ord, del, u) VALUES(?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, spec=excluded.spec, ord=excluded.ord, u=excluded.u`).bind(id, nm, JSON.stringify(S.spec), Math.min(999, Math.max(0, parseInt(b.ord, 10) || 0)), t), bump(db)]);
  await audit(R, 'apv_form', nm); return J({ ok: true, id, spec: S.spec });
}

/* ════ 웹 푸시(4차 · 판 7) ════
   표준: RFC 8030(보내기) · RFC 8291(내용 암호화 aes128gcm) · RFC 8292(VAPID 서명). 실행 환경의 기본 암호 기능(crypto.subtle)만 씀.
   키: Cloudflare 비밀 값 G_PUSH_KEY = "<비밀 키 d>.<공개 키>" (둘 다 base64url — d 32바이트, 공개 키는 압축하지 않은 P-256 점 65바이트). 값은 도입 회사가 직접 넣음. 없으면 푸시 기능 전체가 꺼짐(나머지는 그대로).
   보내는 것: 나에게 온 DM · 나를 직접 부른 글(@이름) · 결재 요청/결과 카드. 채널의 모든 글 · @채널 · @부서는 보내지 않음.
   기기 등록은 그 기기에서 로그인한 사람만(기기 주소는 정해진 푸시 서비스 호스트만 받음 — 서버가 임의 주소로 요청을 보내지 않게). 로그아웃 · 비밀번호 변경/초기화 · 계정 삭제 때 등록을 지움. 앱을 30일 넘게 열지 않은 기기에는 보내지 않음 */
const PUSH_AGE = 30 * 864e5, PUSH_FAIL = 20, PUSH_PER = 5, PUSH_MIN = 20, PUSH_MAX = 40, PUSH_TTL = 86400;
const PUSH_HOSTS = ['fcm.googleapis.com', '.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com'];   // 크롬 · 엣지 · 안드로이드 / 파이어폭스 / 윈도 / 사파리 · 아이폰
const b64u = u8 => { let b = ''; for (let i = 0; i < u8.length; i++) b += String.fromCharCode(u8[i]); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = v => { if (typeof v !== 'string' || !v || v.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(v) || v.length % 4 === 1) return null; try { const b = atob(v.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((v.length + 3) % 4)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; } catch (e) { return null; } };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
/* 키 읽기: 모양이 맞을 때만. tag = 공개 키 앞 16자(기기 등록이 어느 키로 됐는지 — 키를 바꾸면 옛 등록은 쓰지 않음) */
function pushKey(env) {
  const v = typeof env.G_PUSH_KEY === 'string' ? env.G_PUSH_KEY.trim() : ''; if (!v || v.length > 300) return null;
  if (G.pk && G.pk.v === v) return G.pk.o;
  const i = v.indexOf('.'), d = i > 0 ? ub64(v.slice(0, i)) : null, pub = i > 0 ? ub64(v.slice(i + 1)) : null;
  const o = d && pub && d.length === 32 && pub.length === 65 && pub[0] === 4 ? { d: b64u(d), pub, pk: b64u(pub), tag: b64u(pub).slice(0, 16), sig: null, vj: null } : null;
  G.pk = { v, o }; return o;
}
async function pushSigKey(key) { if (!key.sig) key.sig = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: key.d, x: b64u(key.pub.slice(1, 33)), y: b64u(key.pub.slice(33, 65)) }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); return key.sig; }
/* VAPID(RFC 8292): 푸시 서비스 주소(aud)마다 서명한 표. 12시간 유효, 같은 주소는 1시간 동안 다시 씀 */
async function vapidJwt(key, aud, sub, t) {
  if (!key.vj || Object.keys(key.vj).length > 50) key.vj = {}; const c = key.vj, k = aud + '|' + sub; if (c[k] && c[k].t > t - 3600e3) return c[k].j;   // 키마다 따로 보관(키 값이 바뀌면 새로 서명)
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(t / 1000) + 12 * 3600, sub })));
  const sg = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await pushSigKey(key), enc.encode(h + '.' + p)));   // 서명은 r‖s 64바이트(JWS 모양 그대로)
  const j = h + '.' + p + '.' + b64u(sg); c[k] = { j, t }; return j;
}
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
/* 내용 암호화(RFC 8291): 받는 기기의 공개 키(p256dh 65바이트) · 인증 값(auth 16바이트)으로 한 번 쓰는 키를 만들어 AES-128-GCM. 돌려주는 값 = 요청 본문(머리 86바이트 + 암호문).
   opt = { as: 키 쌍, salt } 는 표준 문서의 시험 값으로 맞춰 보기 위한 것(평소에는 매번 새로 만듦) */
async function pushEncrypt(plain, p256dh, auth, opt) {
  if (!(plain instanceof Uint8Array) || plain.length > 3000) throw new Error('push: 내용이 너무 큼');
  const o = opt || {}, ua = await crypto.subtle.importKey('raw', p256dh, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const as = o.as || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(enc.encode('WebPush: info\0'), p256dh, asPub), 32), salt = o.salt || rnd(16);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(plain, new Uint8Array([2]))));   // 0x02 = 마지막 기록 표시(채움 없음)
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPub, ct);   // 소금 16 · 기록 크기 4096 · 키 길이 65 · 보내는 쪽 공개 키 · 암호문
}
function pushEpOk(env, ep) {
  if (typeof ep !== 'string' || ep.length > 600) return false; let u; try { u = new URL(ep); } catch (e) { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return false;
  const extra = typeof env.G_PUSH_HOSTS === 'string' ? env.G_PUSH_HOSTS.split(',').map(x => x.trim().toLowerCase()).filter(x => /^\.?[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 10) : [], h = u.hostname.toLowerCase();
  return PUSH_HOSTS.concat(extra).some(x => x[0] === '.' ? h.endsWith(x) && h.length > x.length : h === x);
}
const pushSub0 = (env, origin) => { const v = typeof env.G_PUSH_SUB === 'string' ? env.G_PUSH_SUB.trim() : ''; return /^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/[^\s]+)$/.test(v) && v.length <= 120 ? v : origin; };   // VAPID 연락처: 넣지 않으면 사이트 주소
const pushText = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* 한 기기로 보내기 → 푸시 서비스의 응답 번호(보내지 못하면 0) */
async function pushOne(R, key, sub, note, t) {
  try {
    const ep = new URL(sub.ep), p256dh = ub64(sub.p256dh), auth = ub64(sub.auth); if (!p256dh || !auth) return 0;
    const body = await pushEncrypt(enc.encode(JSON.stringify(note.p)), p256dh, auth), jwt = await vapidJwt(key, ep.origin, pushSub0(R.env, R.url.origin), t);
    const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), 8000) : 0;
    try { const r = await fetch(sub.ep, { method: 'POST', headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': String(PUSH_TTL), 'Urgency': 'high', 'Topic': note.topic, 'Authorization': `vapid t=${jwt}, k=${key.pk}` }, body, signal: ac ? ac.signal : undefined, redirect: 'manual' }); return r.status || 0; }
    finally { if (tm) clearTimeout(tm); }
  } catch (e) { return 0; }
}
/* notes = [{ uid, k: 'dm'|'ment'|'apv'|'test', ch, m, t(제목), b(내용), force }] — 사람별 설정 · 보고 있는 중 · 분당 한도를 보고 보냄. 돌려주는 값: 기기별 결과 */
async function pushRun(R, key, notes) {
  const db = R.db, t = now(), uids = [...new Set(notes.map(x => x.uid))].slice(0, 400), out = []; if (!uids.length) return out;
  const pol = jp(((await db.prepare(`SELECT v FROM settings WHERE k='push'`).first()) || {}).v, {}) || {}; if (pol.off) return out;
  const rows = []; for (let i = 0; i < uids.length; i += 80) { const U = uids.slice(i, i + 80); rows.push(...((await db.prepare(`SELECT s.id, s.uid, s.ep, s.p256dh, s.auth, s.win, s.n, u.seen, u.idle, p.dm, p.ment, p.apv, p.inv, p.chp, p.hide FROM push_subs s JOIN users u ON u.id=s.uid AND u.del=0 AND u.bot=0 LEFT JOIN push_prefs p ON p.uid=s.uid WHERE s.uid IN (${U.map(() => '?').join(',')}) AND s.pk=? AND s.last>? AND s.fail<? ORDER BY s.last DESC`).bind(...U, key.tag, t - PUSH_AGE, PUSH_FAIL).all()).results || [])); }   // 3.86.0: 받는 사람이 많아도(@채널 · @부서) 80명씩 나눠 조회
  const win = Math.floor(t / 60e3), jobs = [], cnt = {};
  for (const nt of notes) for (const s of rows) {
    if (s.uid !== nt.uid || (nt.device && nt.device !== s.id) || jobs.length >= PUSH_MAX || (R.pushN || 0) >= PUSH_MAX) continue;   // 3.86.0: 한 요청에서 보내는 기기 수 한도(여러 번 나눠 불러도 합쳐서)
    if (!nt.force) { if (nt.k === 'chp' ? !s.chp : nt.k !== 'test' && s[nt.k] === 0) continue;   // 그 종류를 끈 사람(채널의 모든 새 글은 켠 사람만)
      if (t - (s.seen || 0) < PRES_W + 15e3 && !s.idle) continue; }   // 지금 어느 기기에서든 화면을 보고 있는 사람에게는 보내지 않음(화면 알림이 뜸)
    const used = (s.win === win ? s.n : 0) + (cnt[s.id] || 0); if (used >= PUSH_MIN) continue; cnt[s.id] = (cnt[s.id] || 0) + 1; R.pushN = (R.pushN || 0) + 1;
    const hide = pol.hide || s.hide, p = { v: 1, k: nt.k, ch: nt.ch || '', m: nt.m || '', t: hide ? 'Garrula' : pushText(nt.t, 80), b: hide ? '새 알림이 있습니다.' : pushText(nt.b, 140) };
    jobs.push({ s, note: { k: nt.k, p, topic: (await sha(nt.k === 'dm' || nt.k === 'ment' || nt.k === 'chp' ? (nt.ch || '') + '|' + nt.k : 'm|' + (nt.m || t))).slice(0, 24) } });   // 묶음 이름: 기기가 꺼져 있는 동안 같은 대화의 글은 마지막 것만 전달(결재 카드는 문서마다 따로)
  }
  const res = await Promise.all(jobs.map(j => pushOne(R, key, j.s, j.note, t))), st = [], seenSub = {};
  jobs.forEach((j, i) => { const c = res[i], id = j.s.id; out.push({ mid:j.note.p.m, sub: id, uid: j.s.uid, st: c });
    if (c === 404 || c === 410) { if (!seenSub[id]) st.push(db.prepare(`DELETE FROM push_subs WHERE id=?`).bind(id)); seenSub[id] = 1; return; }   // 그 기기 등록이 없어짐(앱 삭제 · 알림 차단)
    st.push(db.prepare(`UPDATE push_subs SET n=CASE WHEN win=? THEN n+1 ELSE 1 END, win=?, fail=${c >= 200 && c < 300 ? '0' : 'fail+1'} WHERE id=?`).bind(win, win, id)); });
  for (let i = 0; i < st.length; i += 25) { try { await db.batch(st.slice(i, i + 25)); } catch (e) { } }
  return out;
}
/* 응답을 막지 않게 뒤에서 보냄. 키가 없으면 아무것도 하지 않음 */
function pushOut(R, notes) {
  const key = pushKey(R.env); if (!key || !notes || !notes.length) return;
  bg(R, pushRun(R, key, notes));
}
const pushChNm = (ci, ch) => ci.nm || (ch === 'all' ? '전사 공지' : ch === 'ops' ? '운항 상황' : /^[dhs]:/.test(ch) ? ch.slice(2) : ch[0] === 'p' ? ch.split(PSEP).pop() : '');
/* 글을 올린 뒤: DM이면 상대(들), 채널이면 직접 불린 사람 가운데 그 채널을 읽을 수 있는 사람. 그 채널 알림을 끈 사람 · 올린 본인은 뺌 */
async function pushPost(R, ci, ch, ment) {
    if (!pushKey(R.env)) return []; const db = R.db, u = R.me, to = new Map();
    const mem = ci.fixed ? [] : (await db.prepare(`SELECT uid, mem, mute FROM ch_mem WHERE ch=?`).bind(ch).all()).results || [], muted = new Set(mem.filter(x => x.mute).map(x => x.uid)), isMem = new Set(mem.filter(x => x.mem).map(x => x.uid));
    const ids = String(ment || '').split(',').filter(x => x && x !== '*' && !/^[hdp]:/.test(x) && x !== u.id).slice(0, 30);
    if (ids.length) {
      const U = (await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || [];
      let fm = null; if (ci.fixed) { fm = new Set(((await db.prepare(`SELECT uid FROM ch_mem WHERE ch=? AND mute=1`).bind(ch).all()).results || []).map(x => x.uid)); }
      for (const x of U) { const can = ci.fixed ? fixedOf(x).includes(ch) : ci.kind === 'pub' || isMem.has(x.id); if (can && !(fm || muted).has(x.id)) to.set(x.id, 'ment'); }
    }
    if (ci.kind === 'dm') for (const x of isMem) if (x !== u.id && !muted.has(x)) to.set(x, 'dm');
    /* 3.86.0: @채널 · @본부 · @부서 · @파트로 부른 글, 「채널의 모든 새 글」을 켠 사람 — 알림 기기를 등록한 사람만 골라 봄 */
    const ms = String(ment || '').split(','), star = ms.includes('*'), grp = ms.filter(x => /^[hdp]:/.test(x));
    if (ci.kind !== 'dm') {
      const C = (await db.prepare(`SELECT u.*, COALESCE(p.chp, 0) AS chp0 FROM users u LEFT JOIN push_prefs p ON p.uid=u.id WHERE u.del=0 AND u.bot=0 AND u.id<>? AND EXISTS (SELECT 1 FROM push_subs s WHERE s.uid=u.id)`).bind(u.id).all()).results || [];
      let fm = null; if (ci.fixed) fm = new Set(((await db.prepare(`SELECT uid FROM ch_mem WHERE ch=? AND mute=1`).bind(ch).all()).results || []).map(x => x.uid));
      for (const x of C) { if (to.has(x.id)) continue; const inCh = ci.fixed ? fixedOf(x).includes(ch) : isMem.has(x.id); if (!inCh || (fm || muted).has(x.id)) continue;
        const hit = star || grp.some(g => g[0] === 'h' ? x.hq === g.slice(2) : g[0] === 'd' ? x.dept === g.slice(2) : x.part && partKey(x.dept, x.part) === g);
        if (hit) to.set(x.id, 'ment'); else if (x.chp0) to.set(x.id, 'chp'); }
    }
    return [...to];
}
function fanChannel(R,st,id,to){
  const key=pushKey(R.env);
  if(!key||!to.length) return;
  st.push(R.db.prepare(`INSERT INTO meta(k,v)
    SELECT 'fan:'||?||':'||s.id,json_array(?,s.uid,s.id,0,0,'',j.value->>1,?)
    FROM json_each(?) j JOIN push_subs s ON s.uid=j.value->>0
    JOIN users u ON u.id=s.uid AND u.bot=0 AND u.del=0
    WHERE s.pk=? AND s.last>? AND s.fail<?`)
    .bind(id,id,R.me.id,JSON.stringify(to),key.tag,now()-PUSH_AGE,PUSH_FAIL));
}
function fanStart(R,id){
  const key=pushKey(R.env);
  if(key && id) bg(R,fanDrain(R,key,now(),id));
}
async function channelAdd(R,st,ch,ids,body,act,tgt){
  const db=R.db,t=now(), m=putMsgStmt(db,{ch,uid:'sys',body});
  st.push(db.prepare(`INSERT INTO ch_mem(ch,uid,mem,last_read,u)
    SELECT ?,value,1,?,? FROM json_each(?) WHERE 1
    ON CONFLICT(ch,uid) DO UPDATE SET mem=1,u=excluded.u`)
    .bind(ch,t,t,JSON.stringify(ids)),m.stmt,bump(db),auditStmt(R,act,tgt));
  fanChannel(R,st,m.id,ids.filter(x=>x!==R.me.id).map(x=>[x,'inv']));
  const z=await crBatch(db,st);
  if(z.err)return z.err;
  fanStart(R,m.id);return J({ok:true,id:ch});
}
/* 결재 카드: 요청 · 결과 · 참조 · 회람 등 개인 알림 채널에 들어가는 카드는 모두(3.86.0: 참조도 보냄) */
function pushApv(R, uid, mo, mid) { try { const c = mo.card; if (!c) return; pushOut(R, [{ uid, k: 'apv', ch: mo.ch, m: mid, t: c.ttl, b: (c.ln || []).slice(0, 2).join(' · ') }]); } catch (e) { } }
async function pushApi(R) {
  const db = R.db, u = R.me, p = R.path, m = R.m, b = R.body || {}, key = pushKey(R.env), t = now();
  if (p[1] === 'drain' && m === 'POST') return key ? fanDrain(R,key,t) : J({ok:true,more:0});
  const prefs = async () => { const r = await db.prepare(`SELECT dm, ment, apv, inv, chp, hide FROM push_prefs WHERE uid=?`).bind(u.id).first(); return r ? { dm: r.dm ? 1 : 0, ment: r.ment ? 1 : 0, apv: r.apv ? 1 : 0, inv: r.inv === 0 ? 0 : 1, chp: r.chp ? 1 : 0, hide: r.hide ? 1 : 0 } : { dm: 1, ment: 1, apv: 1, inv: 1, chp: 0, hide: 0 }; };
  if (!p[1] && m === 'GET') {
    const subs = (await db.prepare(`SELECT id, ua, t, last, sth, pk FROM push_subs WHERE uid=? ORDER BY last DESC`).bind(u.id).all()).results || [], pol = jp(((await db.prepare(`SELECT v FROM settings WHERE k='push'`).first()) || {}).v, {}) || {};
    const o = { ok: true, on: key ? 1 : 0, pk: key ? key.pk : '', pol: { off: pol.off ? 1 : 0, hide: pol.hide ? 1 : 0 }, prefs: await prefs(), subs: subs.map(s => ({ id: s.id, ua: s.ua || '', t: s.t, last: s.last, cur: s.sth && s.sth === R.th ? 1 : 0, old: key && s.pk !== key.tag ? 1 : 0 })) };
    if (u.role === 'A') { o.set = typeof R.env.G_PUSH_KEY === 'string' && R.env.G_PUSH_KEY.trim() ? 1 : 0;   // 값은 있는데 모양이 틀리면 set 1 · on 0
      if (key) { try { const j = await vapidJwt(key, 'https://push.invalid', R.url.origin, t), q = j.split('.'), pubK = await crypto.subtle.importKey('raw', key.pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); o.keyok = (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubK, ub64(q[2]), enc.encode(q[0] + '.' + q[1]))) ? 1 : 0; } catch (e) { o.keyok = 0; } } }   // 관리자: 비밀 키와 공개 키가 한 쌍인지(서명해 보고 공개 키로 확인)
    return J(o);
  }
  if (m !== 'POST') return NF();
  if (p[1] === 'prefs') { const v = k => b[k] === 0 || b[k] === false ? 0 : 1; await db.prepare(`INSERT INTO push_prefs(uid, dm, ment, apv, inv, chp, hide, u) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET dm=excluded.dm, ment=excluded.ment, apv=excluded.apv, inv=excluded.inv, chp=excluded.chp, hide=excluded.hide, u=excluded.u`).bind(u.id, v('dm'), v('ment'), v('apv'), v('inv'), b.chp ? 1 : 0, b.hide ? 1 : 0, t).run(); return J({ ok: true, prefs: await prefs() }); }
  if (p[1] === 'unsub') { const id = str(b.id, 40), ep = typeof b.ep === 'string' ? b.ep.slice(0, 600) : ''; if (!id && !ep) return E('해제할 기기를 선택해 주세요.'); await db.prepare(`DELETE FROM push_subs WHERE uid=? AND (id=? OR ep=?)`).bind(u.id, id, ep).run(); return J({ ok: true }); }
  if (!key) return E('서버에 알림 키가 설정되지 않았습니다(관리자 → 알림 설정).', 503);
  if (p[1] === 'sub') {
    const ep = typeof b.ep === 'string' ? b.ep.trim() : '', k1 = ub64(b.p256dh), k2 = ub64(b.auth);
    if (!pushEpOk(R.env, ep)) return E('이 브라우저의 알림 주소는 지원하지 않습니다.');
    if (!k1 || k1.length !== 65 || k1[0] !== 4 || !k2 || k2.length !== 16) return E('알림 등록 정보가 올바르지 않습니다.');
    try { await crypto.subtle.importKey('raw', k1, { name: 'ECDH', namedCurve: 'P-256' }, false, []); } catch (e) { return E('알림 등록 정보가 올바르지 않습니다.'); }   // 곡선 위의 점인지
    const id = rid('n');   // 같은 기기 주소가 이미 있으면 그 줄을 지금 사람 · 지금 로그인으로 바꿈(한 기기를 다른 사람이 이어 쓰는 경우 앞사람 알림이 가지 않게)
    await db.batch([db.prepare(`DELETE FROM push_subs WHERE last<?`).bind(t - PUSH_AGE),
      db.prepare(`INSERT INTO push_subs(id, uid, ep, p256dh, auth, pk, sth, ua, t, last, win, n, fail) VALUES(?,?,?,?,?,?,?,?,?,?,0,0,0) ON CONFLICT(ep) DO UPDATE SET uid=excluded.uid, p256dh=excluded.p256dh, auth=excluded.auth, pk=excluded.pk, sth=excluded.sth, ua=excluded.ua, last=excluded.last, fail=0`).bind(id, u.id, ep, b64u(k1), b64u(k2), key.tag, N(R.th || null), R.ua, t, t),
      db.prepare(`DELETE FROM push_subs WHERE uid=? AND id NOT IN (SELECT id FROM push_subs WHERE uid=? ORDER BY last DESC, t DESC LIMIT ${PUSH_PER})`).bind(u.id, u.id)]);   // 사람당 기기 5대까지(오래 쓰지 않은 것부터 빠짐)
    const row = await db.prepare(`SELECT id FROM push_subs WHERE ep=? AND uid=?`).bind(ep, u.id).first();
    return J({ ok: true, id: row ? row.id : '' });
  }
  if (p[1] === 'test') {
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM audit WHERE uid=? AND act='push_test' AND t>?`).bind(u.id, t - 60e3).first(); if (n && n.n >= 3) return E('잠시 후 다시 시도해 주세요(1분에 최대 3회).', 429);
    await audit(R, 'push_test', '');
    const res = await pushRun(R, key, [{ uid: u.id, k: 'test', ch: '', m: '', t: 'Garrula 알림 시험', b: `${u.nm}님, 이 기기에서 알림을 받을 수 있습니다.`, force: 1 }]);
    return J({ ok: true, sent: res.filter(x => x.st >= 200 && x.st < 300).length, res: res.map(x => ({ sub: x.sub, st: x.st })) });
  }
  return NF();
}
/* ── 판 8: 권한(시스템 × 단계 × 범위) ──
   권한 한 줄 = acl(sys, lvl, wk, who, scope, depts). wk: u 사람 · d 부서 · h 본부. lvl: 1 내 것만 · 2 범위 보기 · 3 범위 편집 · 4 관리. scope: self · dept(내 부서) · hq(내 본부) · all · list(depts에 적은 부서).
   기본값(줄이 없어도): 모든 직원은 인사 · 근태 · 급여 · 교육 · 스케줄의 「내 것 보기」, 부서장은 자기 부서(본부장은 본부 전체)의 인사 카드 · 근태 · 교육 · 스케줄 보기(민감 자료는 3단계부터) — 부서장은 조직도(depts.head)에서 그때그때 계산.
   메이커(users.mk = 1, 제작사 계정)는 모든 시스템 · 모든 범위(4 · all). 시스템 관리자(A)는 권한을 줄 수 있지만 자동으로 보이는 것은 없음.
   급여(pay): 관리자가 주면 바로 생기지 않고 요청(acl_req)이 됨 → 급여 담당 책임자(pay 4 · all)나 메이커가 승인해야 생김. 요청한 사람은 승인할 수 없음. 첫 급여 담당 책임자는 메이커가 지정.
   화면의 메뉴 숨김과 별개로, 각 시스템의 모든 요청이 aclOf → aclCan으로 다시 확인함 */
const ACL_SYS = ['gw', 'doc', 'ctr', 'hr', 'att', 'pay', 'trn', 'crew', 'mkt', 'ops', 'com', 'rev'], ACL_SELF = ['hr', 'att', 'pay', 'trn', 'crew'], ACL_HEAD = ['hr', 'att', 'trn', 'crew'], ACL_2MAN = ['pay'];
const ACL_SCOPE = ['self', 'dept', 'hq', 'all', 'list'], ACL_OWNER = `a.sys='pay' AND a.lvl=4 AND a.scope='all' AND a.wk='u' AND EXISTS (SELECT 1 FROM users x WHERE x.id=a.who AND x.del=0 AND x.bot=0)`;
/* 이 사람(u = users의 한 줄)이 시스템 sys에서 가진 권한 묶음 → [{ lvl, scope, depts: Set }] */
async function aclOf(db, u, sys) {
  if (!u || u.del || !ACL_SYS.includes(sys)) return []; if (u.mk) return [{ lvl: 4, scope: 'all' }];
  const G = []; if (ACL_SELF.includes(sys)) G.push({ lvl: 1, scope: 'self' });
  if (u.role === 'V') return G;   // 조회 전용 계정은 기본값(내 것 보기)까지만
  const rows = (await db.prepare(`SELECT lvl, scope, depts FROM acl WHERE sys=? AND (wk='a' OR (wk='u' AND who=?) OR (wk='d' AND who=? AND who<>'') OR (wk='h' AND who=? AND who<>''))`).bind(sys, u.id, u.dept || '', u.hq || '').all()).results || [];
  for (const r of rows) G.push({ lvl: r.lvl, scope: r.scope, depts: r.scope === 'list' ? new Set(jp(r.depts, [])) : null });
  if (ACL_HEAD.includes(sys)) { const mine = (await db.prepare(`SELECT nm, hq FROM depts WHERE del=0 AND head=?`).bind(u.id).all()).results || [];
    if (mine.length) { const D = new Set(mine.map(x => x.nm)), hqs = mine.filter(x => x.hq && x.hq === x.nm).map(x => x.nm);   // 본부 이름과 같은 부서의 장 = 본부장 → 그 본부의 모든 부서
      if (hqs.length) ((await db.prepare(`SELECT nm FROM depts WHERE del=0 AND hq IN (${hqs.map(() => '?').join(',')})`).bind(...hqs).all()).results || []).forEach(x => D.add(x.nm));
      G.push({ lvl: 2, scope: 'list', depts: D }); } }
  return G;
}
/* 권한 묶음 G로, 대상 사람 tu(users의 한 줄 — id · dept · hq)에 대해 need 단계 이상을 할 수 있는지. tu가 없으면 전사 범위일 때만 참 */
function aclCan(G, u, need, tu) {
  for (const g of G) { if (g.lvl < need) continue; if (g.scope === 'all') return true; if (!tu) continue;
    if (g.scope === 'self' ? tu.id === u.id : g.scope === 'dept' ? !!u.dept && tu.dept === u.dept : g.scope === 'hq' ? !!u.hq && tu.hq === u.hq : g.scope === 'list' ? g.depts.has(tu.dept) : false) return true; }
  return false;
}
const aclTop = G => G.reduce((o, g) => { const w = ACL_SCOPE.indexOf(g.scope === 'list' ? 'dept' : g.scope); return g.lvl > o.lvl || (g.lvl === o.lvl && w > o.w) ? { lvl: g.lvl, scope: g.scope, w } : o; }, { lvl: 0, scope: '', w: -1 });
const aclAll = (G, need) => G.some(g => g.lvl >= need && g.scope === 'all');   // 전사 범위로 그 단계가 있는지(설정 · 마감 같은 시스템 단위 일)
const aclRow = r => ({ id: r.id, sys: r.sys, lvl: r.lvl, wk: r.wk, who: r.who, scope: r.scope, depts: r.scope === 'list' ? jp(r.depts, []) : [], by: r.by_uid, ok: r.ok_uid || '', t: r.t });
/* 권한 한 줄 넣기 · 바꾸기(같은 시스템 · 같은 대상은 한 줄). 급여 담당 책임자가 한 명도 남지 않게 되는 변경은 문장의 조건으로 막음 → 'ok' | 'last' */
async function aclPut(db, o, by, okUid) {
  const t = now(), owner = o.sys === 'pay' && o.lvl === 4 && o.scope === 'all' && o.wk === 'u';
  for (let k = 0; k < 2; k++) {
    const r = await db.prepare(`UPDATE acl SET lvl=?, scope=?, depts=?, by_uid=?, ok_uid=?, u=? WHERE sys=? AND wk=? AND who=?${owner ? '' : ` AND NOT (sys='pay' AND lvl=4 AND scope='all' AND wk='u' AND (SELECT COUNT(*) FROM acl a WHERE ${ACL_OWNER}) <= 1)`}`).bind(o.lvl, o.scope, o.depts, by, okUid || '', t, o.sys, o.wk, o.who).run();
    if (r.meta && r.meta.changes) return 'ok';
    const i = await db.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(sys, wk, who) DO NOTHING`).bind(rid('ac'), o.sys, o.lvl, o.wk, o.who, o.scope, o.depts, by, okUid || '', t, t).run();
    if (i.meta && i.meta.changes) return 'ok';   // 둘 다 안 바뀜 = 이미 있는 줄인데 조건(마지막 책임자)에 걸렸거나, 방금 다른 요청이 넣음 → 한 번 더
  }
  return 'last';
}
/* 요청 본문 → 권한 한 줄(검사) */
async function aclParse(db, b) {
  const sys = str(b.sys, 8), lvl = Number(b.lvl), wk = str(b.wk, 1), who = wk === 'a' ? '*' : str(b.who, 60), scope = str(b.scope, 8);   // wk: a 전사원(기본) · h 본부 · d 부서 · u 개인 — 실제 권한은 해당되는 줄 가운데 가장 넓은 것
  if (!ACL_SYS.includes(sys)) return '시스템이 올바르지 않습니다.'; if (![1, 2, 3, 4].includes(lvl)) return '단계는 1 ~ 4입니다.'; if (!['a', 'u', 'd', 'h'].includes(wk) || !who) return '대상(전사원 · 본부 · 부서 · 사용자)을 선택해 주세요.'; if (!ACL_SCOPE.includes(scope)) return '범위가 올바르지 않습니다.';
  if (wk === 'u') { const x = await db.prepare(`SELECT role FROM users WHERE id=? AND del=0 AND bot=0`).bind(who).first(); if (!x) return '그 사람을 찾을 수 없습니다.'; if (x.role === 'V') return '조회 전용 계정에는 권한을 줄 수 없습니다.'; }
  else if (wk === 'd') { if (!(await db.prepare(`SELECT 1 AS x FROM depts WHERE nm=? AND del=0`).bind(who).first())) return '그 부서를 찾을 수 없습니다.'; }
  else if (wk === 'a') { if (lvl > 2) return '전사원 기본 권한은 「본인」 · 「조회」 단계까지만 지정할 수 있습니다. 편집 · 관리 권한은 본부 · 부서 · 개인별로 추가해 주세요.'; }
  else if (!(await db.prepare(`SELECT 1 AS x FROM depts WHERE hq=? AND del=0`).bind(who).first())) return '그 본부를 찾을 수 없습니다.';
  let depts = '';
  if (scope === 'list') { const L = [...new Set((Array.isArray(b.depts) ? b.depts : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 200); if (!L.length) return '범위에 넣을 부서를 선택해 주세요.';
    const ok = new Set(((await db.prepare(`SELECT nm FROM depts WHERE del=0`).all()).results || []).map(x => x.nm)); if (L.some(x => !ok.has(x))) return '없는 부서가 들어 있습니다.'; depts = JSON.stringify(L); }
  if (lvl === 1 && scope !== 'self') return '「내 것만」 단계의 범위는 본인입니다.'; if (lvl > 1 && scope === 'self') return '조회 · 편집 · 관리 권한에는 범위(부서 · 본부 · 전사 · 지정 부서)를 지정해 주세요.';
  if (sys === 'pay' && wk !== 'u') return '급여 권한은 사람에게만 줄 수 있습니다.';
  return { sys, lvl, wk, who, scope, depts };
}
async function aclMaker(R, x) {   // 메이커 지정 · 해제 — 메이커만. 마지막 메이커는 풀 수 없음(조건 한 문장)
  if (!R.me.mk) return NF(); const on = !!R.body.on, db = R.db;
  if (on) { if (x.role !== 'A' || x.bot) return E('메이커는 관리자 계정이어야 합니다.'); await db.batch([db.prepare(`UPDATE users SET mk=1, u=? WHERE id=? AND del=0 AND role='A'`).bind(now(), x.id), bump(db)]); }
  else { const r = await db.prepare(`UPDATE users SET mk=0, u=? WHERE id=? AND (SELECT COUNT(*) FROM users m WHERE m.mk=1 AND m.del=0) > 1`).bind(now(), x.id).run(); if (!r.meta || !r.meta.changes) return E('마지막 메이커는 풀 수 없습니다.'); await bump(db).run(); }
  await audit(R, 'acl_maker', `${x.lid} ${on ? 'on' : 'off'}`); return J({ ok: true });
}
/* 3.89.0 D5 메뉴 단위 권한(부서별 메뉴): settings 'mods' = { v: 1, all: [키] | null, hq: { 본부: [키] }, dept: { 부서: [키] } }. 적용 순서 부서 → 본부 → 전체 → 제한 없음. 관리자 · 메이커는 항상 전부.
   홈 · Garrula · 내 정보는 항상 보임(키 목록에 없음). 지점 보고 · 성과 · 정기 업무는 지점 현황, 공급 동향은 시장 분석, 연계 현황은 설정을 따름(화면에서) */
const MOD_KEYS = ['dash', 'sis', 'prm', 'entry', 'fare', 'gpl', 'net', 'slot', 'mkt', 'chart', 'live', 'crw', 'stn', 'sft', 'kpi', 'bud', 'sched', 'fleet', 'cfg', 'wk', 'rq', 'gd', 'bd', 'sv', 'ct', 'rs', 'og', 'att', 'trn', 'cert', 'hrm', 'pay'];
async function modsCfg(db) { const r = await db.prepare(`SELECT v FROM settings WHERE k='mods'`).first(); const o = jp(r && r.v, null); return o && typeof o === 'object' ? { v: 1, all: Array.isArray(o.all) ? o.all : null, hq: o.hq && typeof o.hq === 'object' ? o.hq : {}, dept: o.dept && typeof o.dept === 'object' ? o.dept : {} } : { v: 1, all: null, hq: {}, dept: {} }; }
function modsPick(C, u) { if (!u || u.role === 'A' || u.mk) return null; const d = u.dept && Array.isArray(C.dept[u.dept]) ? C.dept[u.dept] : null, h = u.hq && Array.isArray(C.hq[u.hq]) ? C.hq[u.hq] : null; const L = d || h || C.all; return Array.isArray(L) ? L.filter(k => MOD_KEYS.includes(k)) : null; }
async function aclApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, adm = u.role === 'A' || !!u.mk;
  if (p[1] === 'mods') {   // 3.89.0 부서별 메뉴 — 관리자 · 메이커
    if (!adm) return NF();
    if (m === 'GET') return J({ ok: true, mods: await modsCfg(db), keys: MOD_KEYS });
    if (m !== 'POST') return NF();
    const b = R.body || {}, keep = L => Array.isArray(L) ? [...new Set(L.filter(k => MOD_KEYS.includes(k)))] : null;
    const D = ((await db.prepare(`SELECT nm, hq FROM depts WHERE del=0`).all()).results || []), dn = new Set(D.map(x => x.nm)), hn = new Set(D.map(x => x.hq).filter(Boolean));
    const o = { v: 1, all: keep(b.all), hq: {}, dept: {} };
    for (const [k, v] of Object.entries(b.hq && typeof b.hq === 'object' ? b.hq : {})) { const L = keep(v); if (L && hn.has(k)) o.hq[k] = L; }
    for (const [k, v] of Object.entries(b.dept && typeof b.dept === 'object' ? b.dept : {})) { const L = keep(v); if (L && dn.has(k)) o.dept[k] = L; }
    const js = JSON.stringify(o); if (js.length > 60000) return E('설정이 너무 깁니다.');
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('mods', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(js, now()), bump(db)]);
    await audit(R, 'mods_set', `전체 ${o.all ? o.all.length : '-'} · 본부 ${Object.keys(o.hq).length} · 부서 ${Object.keys(o.dept).length}`);
    return J({ ok: true, mods: o });
  }
  if (p[1] === 'me' && m === 'GET') { const o = {}; for (const sys of ACL_SYS) { const t = aclTop(await aclOf(db, u, sys)); if (t.lvl) o[sys] = { lvl: t.lvl, scope: t.scope }; } const ej = await db.prepare(`SELECT e.job, c.rnk FROM users x LEFT JOIN hr_emp e ON e.uid=x.id LEFT JOIN cr_crew c ON c.uid=x.id WHERE x.id=?`).bind(u.id).first(); let job = ej ? ej.job || '' : ''; if (!job && ej && CR_POS[ej.rnk]) job = CR_POS[ej.rnk];   /* 3.138.1: 인사 카드 직군이 비어도 승무원 명부에 있으면 승무원 */ return J({ ok: true, mods: modsPick(await modsCfg(db), u), fm: u.role === 'A' || (u.role !== 'V' && await gwFmAdm(db, u.id)) ? 1 : 0, mk: u.mk ? 1 : 0, acl: o, job }); }   // 3.47.0: 직군(승무원 스케줄 탭 표시용)
  const owner = !!u.mk || aclAll(await aclOf(db, u, 'pay'), 4);   // 급여 담당 책임자(또는 메이커)
  if (!adm && !owner) return NF();
  if (!p[1] && m === 'GET') {   // 권한 표 + 기다리는 요청. 관리자가 아닌 급여 담당 책임자에게는 급여 줄만
    const rows = ((await db.prepare(`SELECT * FROM acl ORDER BY sys, wk, who`).all()).results || []).filter(r => adm || ACL_2MAN.includes(r.sys)).map(aclRow);
    const req = ((await db.prepare(`SELECT * FROM acl_req WHERE st='wait' ORDER BY t`).all()).results || []).map(r => Object.assign(aclRow(r), { st: r.st }));
    return J({ ok: true, rows, req, sys: ACL_SYS, can: { grant: adm ? 1 : 0, approve: owner ? 1 : 0, direct: u.mk ? 1 : 0 } });
  }
  if (!p[1] && m === 'POST') {   // 주기 · 바꾸기 — 관리자 · 메이커
    if (!adm) return NF(); const o = await aclParse(db, R.body); if (typeof o === 'string') return E(o);
    if (ACL_2MAN.includes(o.sys) && !u.mk) {   // 급여: 요청으로 — 같은 대상의 기다리는 요청은 하나(새 것으로 바꿈)
      const id = rid('aq'), t = now();
      await db.batch([db.prepare(`UPDATE acl_req SET st='cancel', ok_t=? WHERE sys=? AND wk=? AND who=? AND st='wait'`).bind(t, o.sys, o.wk, o.who), db.prepare(`INSERT INTO acl_req(id, sys, lvl, wk, who, scope, depts, by_uid, t, st) VALUES(?,?,?,?,?,?,?,?,?,'wait')`).bind(id, o.sys, o.lvl, o.wk, o.who, o.scope, o.depts, u.id, t), bump(db)]);
      await audit(R, 'acl_req', `${o.sys} ${o.lvl} ${o.wk}:${o.who} ${o.scope}`); return J({ ok: true, req: id, wait: 1 });
    }
    const r = await aclPut(db, o, u.id, u.mk ? u.id : ''); if (r === 'last') return E('급여 담당 책임자가 한 명도 남지 않게 됩니다. 다른 책임자를 먼저 지정해 주세요.', 409);
    await bump(db).run(); await audit(R, 'acl_set', `${o.sys} ${o.lvl} ${o.wk}:${o.who} ${o.scope}`); return J({ ok: true });
  }
  if (p[1] === 'req' && p[2] && m === 'POST' && ['ok', 'rej', 'cancel'].includes(p[3])) {
    const q = await db.prepare(`SELECT * FROM acl_req WHERE id=?`).bind(p[2]).first(); if (!q) return NF(); const t = now();
    if (p[3] === 'cancel') { if (q.by_uid !== u.id && !u.mk) return NF(); const r = await db.prepare(`UPDATE acl_req SET st='cancel', ok_uid=?, ok_t=? WHERE id=? AND st='wait'`).bind(u.id, t, q.id).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409); await bump(db).run(); await audit(R, 'acl_req_cancel', q.id); return J({ ok: true }); }
    if (!owner) return NF(); if (q.by_uid === u.id && !u.mk) return E('요청한 사람은 승인 · 거절할 수 없습니다. 다른 급여 담당 책임자가 처리해야 합니다.', 403);
    if (p[3] === 'rej') { const r = await db.prepare(`UPDATE acl_req SET st='rej', ok_uid=?, ok_t=?, memo=? WHERE id=? AND st='wait'`).bind(u.id, t, str(R.body.memo, 200), q.id).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409); await bump(db).run(); await audit(R, 'acl_req_rej', q.id); return J({ ok: true }); }
    /* 승인: 요청을 「기다림 → 승인」으로 바꾸는 한 문장이 성공한 요청만 권한을 만듦(두 사람이 동시에 눌러도 한 번). 대상이 그 사이 없어졌으면 만들지 않음 */
    const o = await aclParse(db, { sys: q.sys, lvl: q.lvl, wk: q.wk, who: q.who, scope: q.scope, depts: jp(q.depts, []) }); if (typeof o === 'string') { await db.prepare(`UPDATE acl_req SET st='cancel', ok_uid=?, ok_t=?, memo=? WHERE id=? AND st='wait'`).bind(u.id, t, o.slice(0, 200), q.id).run(); await bump(db).run(); return E('요청 내용이 지금 조직과 맞지 않아 취소했습니다: ' + o, 409); }
    const r = await db.prepare(`UPDATE acl_req SET st='ok', ok_uid=?, ok_t=? WHERE id=? AND st='wait' AND (by_uid<>? OR ?=1)`).bind(u.id, t, q.id, u.id, u.mk ? 1 : 0).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409);
    const pr = await aclPut(db, o, q.by_uid, u.id);
    if (pr === 'last') { await db.prepare(`UPDATE acl_req SET st='rej', memo=? WHERE id=? AND st='ok' AND ok_uid=?`).bind('급여 담당 책임자가 한 명도 남지 않게 됨', q.id, u.id).run(); await bump(db).run(); return E('급여 담당 책임자가 한 명도 남지 않게 되어 반영하지 않았습니다.', 409); }
    await bump(db).run(); await audit(R, 'acl_req_ok', `${q.id} ${o.sys} ${o.lvl} ${o.wk}:${o.who}`); return J({ ok: true });
  }
  if (p[1] && p[2] === 'del' && m === 'POST') {   // 빼기 — 관리자 · 메이커. 마지막 급여 담당 책임자는 뺄 수 없음
    if (!adm) return NF(); const x = await db.prepare(`SELECT * FROM acl WHERE id=?`).bind(p[1]).first(); if (!x) return NF();
    const r = await db.prepare(`DELETE FROM acl WHERE id=? AND NOT (sys='pay' AND lvl=4 AND scope='all' AND wk='u' AND (SELECT COUNT(*) FROM acl a WHERE ${ACL_OWNER}) <= 1)`).bind(x.id).run();
    if (!r.meta || !r.meta.changes) return E('마지막 급여 담당 책임자의 권한은 해제할 수 없습니다. 다른 책임자를 먼저 지정해 주세요.', 409);
    await bump(db).run(); await audit(R, 'acl_del', `${x.sys} ${x.lvl} ${x.wk}:${x.who}`); return J({ ok: true });
  }
  return NF();
}
/* ── 판 9: 인사 — 인사 카드(hr_emp) · 발령(hr_moves) ──
   소속 · 직책 · 지점 · 직급 · 기지 · 직군 · 재직 상태는 발령으로만 바뀜: 효력일(d)이 된 발령을 서버가 users · hr_emp에 반영(applied 0 → 1). 반영은 「그 발령을 반영했다고 표시하는 문장」과 같은 묶음에서만 일어나
   두 요청이 겹쳐도 한 번(표시에 쓴 시각 at을 키로 확인). 효력일이 된 발령은 만들 때 바로, 뒤 날짜의 발령은 그날 이후 첫 동기화 때(hrTick — 하루에 한 번만 살핌).
   권한: 보기 = hr 1(내 것) · 2(범위), 고치기 = hr 3. 퇴직 발령이 반영되면 계정을 닫음(로그인 · 위임 · 알림 기기 정리). 메이커 · 마지막 관리자는 퇴직 발령을 만들 수 없음 */
const HR_KIND = ['join', 'move', 'promo', 'leave', 'back', 'out', 'fix', 'disc', 'disp'], HR_DISC = { susp: '정직', cut: '감봉', rep: '견책', warn: '경고' },
  HR_LTYPE = { child: '육아휴직', sick: '질병휴직', unpaid: '무급휴직(개인 사유)', family: '가족돌봄휴직', mil: '병역휴직', study: '학업 · 연수휴직', ind: '산재휴직' }, HR_OTYPE = { vol: '의원퇴직', end: '계약 만료', ret: '정년퇴직', adv: '권고사직', fire: '징계 해고', etc: '기타' },   // 판 26: 휴직 · 퇴직 사유 · 파견(disp)
  HR_JOB = ['gen', 'fc', 'cc', 'mx', 'gs', 'oc'], HR_ETYPE = ['', 'reg', 'con', 'disp', 'intern'];   // 입사 · 이동 · 승진 · 휴직 · 복직 · 퇴직 · 정정 / 일반 · 운항승무 · 객실승무 · 정비 · 운송 · 운항관리 / 정규 · 계약 · 파견 · 인턴
const dOk = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
async function coTz(db) { const r = await db.prepare(`SELECT v FROM settings WHERE k='tz'`).first(), n = r ? Number(r.v) : 9; return Number.isFinite(n) && n >= -12 && n <= 14 ? n : 9; }   // 회사 기준 시간대(시간, 기본 9)
const today = async db => new Date(now() + (await coTz(db)) * 3600e3).toISOString().slice(0, 10);
/* 발령 내용(chg) 검사 → { dept, part, ttl, stn, grade, base, job } 가운데 바꿀 것만 */
async function hrChg(db, kind, c0) {
  const c = {}, b = c0 && typeof c0 === 'object' ? c0 : {};
  if (b.dept != null) { const nm = orgNm(str(b.dept, 40)); if (!nm || !(await db.prepare(`SELECT 1 AS x FROM depts WHERE nm=? AND del=0`).bind(nm).first())) return '부서를 찾을 수 없습니다.'; c.dept = nm; }
  if (b.part != null) c.part = orgNm(str(b.part, 40)); if (b.ttl != null) c.ttl = str(b.ttl, 30); if (b.stn != null) c.stn = stnsOf({ stn: str(b.stn, 40) }).join(','); if (b.grade != null) c.grade = str(b.grade, 20); if (b.base != null) c.base = str(b.base, 4).toUpperCase();
  if (b.job != null) { if (!HR_JOB.includes(b.job)) return '직군이 올바르지 않습니다.'; c.job = b.job; }
  if (kind === 'disc') { const ty = str(b.dtype, 6); if (!HR_DISC[ty]) return '징계 종류(정직 · 감봉 · 견책 · 경고)를 골라 주세요.'; c.dtype = ty; if (ty === 'susp') { const d2 = str(b.d2, 10); if (!dOk(d2)) return '정직이 끝나는 날을 YYYY-MM-DD로 입력해 주세요.'; c.d2 = d2; } }   // 3.49.0: 징계 — 정직 기간은 근무 배정에서 빠짐, 나머지는 기록만
  if (kind === 'leave') { const ty = str(b.ltype, 8); if (!HR_LTYPE[ty]) return '휴직 종류를 골라 주세요.'; c.ltype = ty; if (b.d2) { const d2 = str(b.d2, 10); if (!dOk(d2)) return '복직 예정일을 YYYY-MM-DD로 입력해 주세요.'; c.d2 = d2; } }
  if (kind === 'out') { const ty = str(b.otype, 6); if (!HR_OTYPE[ty]) return '퇴직 사유(의원퇴직 · 계약 만료 · 정년퇴직 · 권고사직 · 징계 해고 · 기타)를 골라 주세요.'; c.otype = ty; }
  if (kind === 'disp') { const to = str(b.to, 40), d2 = str(b.d2, 10); if (!to) return '파견 기관(회사 · 부서)을 입력해 주세요.'; if (!dOk(d2)) return '파견 종료일을 YYYY-MM-DD로 입력해 주세요.'; c.to = to; c.d2 = d2; }   // 파견 기간은 승무원 배정에서 빠짐
  if (['move', 'promo', 'fix', 'join'].includes(kind) && !Object.keys(c).length) return '바꿀 내용을 한 가지 이상 입력해 주세요.';
  return c;
}
/* 발령 한 건 반영 — 표시(applied 0 → 거래 중 3 → 1, at = 지금)와 자료 변경을 한 묶음으로. 표시가 안 되면(이미 반영 · 지워짐 · 부서가 없어짐) 자료도 안 바뀜 */
function hrApply(R, mv, st) {
  const db = R.db, t = now(), c = jp(mv.chg, {}) || {}, me = `EXISTS (SELECT 1 FROM hr_moves m WHERE m.id=? AND m.applied=3 AND m.at=?)`, B = [mv.id, t];
  const src = 'id=? AND applied=0 AND uid=? AND d=? AND kind=? AND chg IS ?', args = [mv.id,mv.uid,mv.d,mv.kind,mv.chg];
  st.push(db.prepare(`UPDATE hr_moves SET applied=3, at=? WHERE ${src} AND (?='' OR EXISTS (SELECT 1 FROM depts WHERE nm=? AND del=0)) AND EXISTS (SELECT 1 FROM users u WHERE u.id=? AND u.del=0)`).bind(t, ...args, c.dept || '', c.dept || '', mv.uid));
  st.push(db.prepare(`INSERT INTO hr_emp(uid, u) SELECT ?, ? WHERE ${me} ON CONFLICT(uid) DO NOTHING`).bind(mv.uid, t, ...B));
  const US = [], UB = []; if (c.dept != null) { US.push(`dept=?`, `hq=COALESCE((SELECT hq FROM depts WHERE nm=? AND del=0), '')`); UB.push(c.dept, c.dept); if (c.part == null) { US.push(`part=''`); } }
  if (c.part != null) { US.push('part=?'); UB.push(c.part); } if (c.ttl != null) { US.push('ttl=?'); UB.push(c.ttl); } if (c.stn != null) { US.push('stn=?'); UB.push(c.stn); }
  if (mv.kind === 'out') { US.push('del=1'); }
  if (US.length) st.push(db.prepare(`UPDATE users SET ${US.join(', ')}, u=? WHERE id=? AND ${me}`).bind(...UB, t, mv.uid, ...B));
  const ES = [], EB = []; for (const k of ['grade', 'base', 'job']) if (c[k] != null) { ES.push(k + '=?'); EB.push(c[k]); }
  if (mv.kind === 'leave') ES.push(`st='leave'`); if (mv.kind === 'back') ES.push(`st='on'`); if (mv.kind === 'out') { ES.push(`st='out'`, 'leave_d=?'); EB.push(mv.d); } if (mv.kind === 'join') { ES.push(`st='on'`, `join_d=CASE WHEN join_d='' THEN ? ELSE join_d END`); EB.push(mv.d); }
  if (ES.length) st.push(db.prepare(`UPDATE hr_emp SET ${ES.join(', ')}, u=? WHERE uid=? AND ${me}`).bind(...EB, t, mv.uid, ...B));
  if (mv.kind === 'out') { st.push(db.prepare(`DELETE FROM sessions WHERE uid=? AND ${me}`).bind(mv.uid, ...B), db.prepare(`DELETE FROM push_subs WHERE uid=? AND ${me}`).bind(mv.uid, ...B), db.prepare(`DELETE FROM apv_deleg WHERE (uid=? OR to_uid=?) AND ${me}`).bind(mv.uid, mv.uid, ...B)); }
  st.push(db.prepare(`INSERT INTO audit(t,uid,act,tgt,ip_h,ua) SELECT ?,'sys','hr_move',?,?,? WHERE ${me}`)
    .bind(t, `${mv.kind} ${mv.uid} ${mv.d}`, R.ip, R.ua, ...B),
    db.prepare(`UPDATE hr_moves SET applied=2,at=? WHERE ${src}`).bind(t,...args),
    db.prepare(`UPDATE hr_moves SET applied=1 WHERE id=? AND applied=3`).bind(mv.id));
}
/* 효력일이 된 미반영 발령을 반영(날짜 · 만든 순). 반영할 수 없게 된 발령(부서가 없어짐 · 사람이 지워짐)은 applied = 2(보류)로 두어 다시 살피지 않음 */
async function hrDue(R, uid) {
  const db = R.db, d = await today(db), rows = (await db.prepare(`SELECT * FROM hr_moves WHERE applied=0 AND d<=?${uid ? ' AND uid=?' : ''} ORDER BY d, t, id LIMIT 200`).bind(...(uid ? [d, uid] : [d])).all()).results || []; let n = 0;
  if (rows.length) {
    const st = [], at = rows.map(m => { const i = st.length; hrApply(R,m,st); return i; });
    const rs = await db.batch(st.concat(bump(db),uid?[]:[db.prepare(`DELETE FROM meta WHERE k='hrLag'`)])), gone = [];
    rows.forEach((m,i) => { if (rs[at[i]].meta.changes) { n++; if (m.kind==='out') gone.push(m.uid); } });
    if (gone.length) await apvDelegOffSafe(R,gone);
  }
  return { n, more: rows.length === 200, d };
}
async function hrTick(R){
  let d;
  try{
    d=await today(R.db);if(G.hrDay===d)return;
    const r=await hrDue(R);if(!r.more)G.hrDay=r.d;
  }catch{
    if(d)try{
      await R.db.prepare(`INSERT INTO meta(k,v) SELECT 'hrLag',json_array(?,1)
        WHERE EXISTS(SELECT 1 FROM hr_moves WHERE applied=0 AND d<=?)
        ON CONFLICT(k) DO UPDATE SET v=json_array(?,CASE WHEN json_extract(v,'$[0]')=?
          THEN json_extract(v,'$[1]')+1 ELSE 1 END)`).bind(d,d,d,d).run();
    }catch{}
  }
}
const hrMv = m => ({ id: m.id, uid: m.uid, d: m.d, kind: m.kind, chg: jp(m.chg, {}), note: m.note || '', doc: m.doc || '', by: m.by_uid, applied: m.applied, t: m.t });
async function hrApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body, G0 = await aclOf(db, u, 'hr');
  const tgt = async id => id ? await db.prepare(`SELECT * FROM users WHERE id=? AND (bot=0 OR demo IN (1,2))`).bind(id).first() : null;   // 3.51.0: 가상 승무원 인사 카드도
  if (p[1] === 'emp' && m === 'GET') {   // 인사 카드: 본인 · 부서장(자기 부서) · hr 2 이상. 볼 수 없으면 없는 사람과 같은 404
    const x = await tgt(R.url.searchParams.get('uid') || u.id); if (!x || !aclCan(G0, u, x.id === u.id ? 1 : 2, x)) return NF();
    const e = await db.prepare(`SELECT * FROM hr_emp WHERE uid=?`).bind(x.id).first() || {}, mv = ((await db.prepare(`SELECT m.*, a.st AS dst FROM hr_moves m LEFT JOIN apv_docs a ON a.id=m.doc AND m.doc<>'' WHERE m.uid=? ORDER BY m.d DESC, m.t DESC LIMIT 200`).bind(x.id).all()).results || []).map(r => Object.assign(hrMv(r), { dst: r.dst || '' }));   // W528-08: 연결된 품의의 상태(재품의 단추)
    const PLm = x.part ? (jp(((await db.prepare(`SELECT v FROM settings WHERE k='org_plead'`).first()) || {}).v, {}) || {}) : {};
    return J({ ok: true, emp: { uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', pl: x.part && PLm[x.dept + '|' + x.part] === x.id ? 1 : 0, ttl: x.ttl || '', stn: x.stn || '', del: x.del ? 1 : 0, eno: e.eno || '', join_d: e.join_d || '', leave_d: e.leave_d || '', end_d: e.end_d || '', etype: e.etype || '', job: e.job || 'gen', grade: e.grade || '', base: e.base || '', st: e.st || 'on' }, moves: mv, can: { edit: aclCan(G0, u, 3, x) ? 1 : 0 } });
  }
  if (p[1] === 'list' && m === 'GET') {   // 볼 수 있는 사람만 돌려줌(전체를 받아 화면에서 가리지 않음)
    const all = (await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, u.stn, e.eno, e.join_d, e.end_d, e.leave_d, e.etype, e.job, e.grade, e.base, e.st FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo=1) ORDER BY u.dept, u.nm`).all()).results || [];
    if (R.url.searchParams.get('out') === '1') { const o = (await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, e.eno, e.join_d, e.leave_d, e.etype, e.job FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.del=1 AND e.st='out' AND (u.bot=0 OR u.demo=1) ORDER BY e.leave_d DESC, u.nm LIMIT 3000`).all()).results || [];   /* 3.67.0: 퇴직자 조회(증명 발급 · 이력 확인) */
      return J({ ok: true, out: 1, rows: o.filter(x => aclCan(G0, u, 2, x)).map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', ttl: x.ttl || '', eno: x.eno || '', join_d: x.join_d || '', leave_d: x.leave_d || '', etype: x.etype || '', job: x.job || 'gen', st: 'out' })) }); }
    { const sp = R.url.searchParams, pd = orgNm(str(sp.get('pool'), 40));   // W510-10: 가상 승무원은 부서를 고를 때만 · 그 부서만 · 쪽 단위(600명) · 이름/사번 검색은 서버에서 전체 대상
      if (pd) { const off = Math.max(0, Math.min(1e6, parseInt(sp.get('off'), 10) || 0)), qq = str(sp.get('q'), 40), W2 = `u.del=0 AND u.demo=2 AND u.dept=?${qq ? ` AND (u.nm LIKE ? OR e.eno LIKE ?)` : ''}`, B2 = qq ? [pd, '%' + qq + '%', '%' + qq + '%'] : [pd];
        const rows = ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, u.stn, e.eno, e.join_d, e.end_d, e.etype, e.job, e.grade, e.base, e.st FROM users u JOIN hr_emp e ON e.uid=u.id WHERE ${W2} ORDER BY u.part, e.eno, u.id LIMIT 600 OFFSET ?`).bind(...B2, off).all()).results) || [], tot = (await db.prepare(`SELECT COUNT(*) AS n FROM users u JOIN hr_emp e ON e.uid=u.id WHERE ${W2}`).bind(...B2).first()).n;
        const vis = rows.filter(x => aclCan(G0, u, 2, x)); return J({ ok: true, pool: 1, total: vis.length === rows.length ? tot : vis.length + off, off, more: vis.length === rows.length && off + rows.length < tot ? 1 : 0, rows: vis.map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', ttl: x.ttl || '', stn: x.stn || '', eno: x.eno || '', join_d: x.join_d || '', end_d: x.end_d || '', etype: x.etype || '', job: x.job || 'gen', grade: x.grade || '', base: x.base || '', st: x.st || 'on', pool: 1 }))   /* W526-16: 계약 만료일도 */ }); } }
    let lag=null;
    if(G0.some(g=>g.lvl>=3)){
      const day=await today(db);
      const rows=(await db.prepare(`SELECT m.uid id,u.dept,u.hq,m.d,
        coalesce((SELECT json_extract(v,'$[1]') FROM meta WHERE k='hrLag' AND json_extract(v,'$[0]')=?),0) n
        FROM hr_moves m JOIN users u ON u.id=m.uid WHERE m.applied=0 AND m.d<=? ORDER BY m.d`)
        .bind(day,day).all()).results.filter(x=>aclCan(G0,u,3,x));
      if(rows.length)lag={n:rows.length,d:rows[0].d,warn:rows[0].n>=2};
    }
    return J({ ok: true, lag, rows: all.filter(x => aclCan(G0, u, x.id === u.id ? 1 : 2, x)).map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', ttl: x.ttl || '', stn: x.stn || '', eno: x.eno || '', join_d: x.join_d || '', end_d: x.end_d || '', leave_d: x.leave_d || '', etype: x.etype || '', job: x.job || 'gen', grade: x.grade || '', base: x.base || '', st: x.st || 'on' })) });
  }
  /* 3.61.0 입사 · 퇴직 체크리스트: 회사 기본 항목(설정 — 인사 전사 관리) · 사람마다 완료 표시(hr 3) */
  if (p[1] === 'plead' && m === 'POST') {   // 3.67.0: 파트장 지정 · 해제(그 사람을 볼 수 있는 인사 3)
    const x = await db.prepare(`SELECT id, dept, hq, part, del FROM users WHERE id=?`).bind(str(b.uid, 40)).first(); if (!x || x.del || !aclCan(G0, u, 3, x)) return NF(); if (!x.part) return E('파트가 없는 직원은 파트장으로 지정할 수 없습니다.');
    const k = x.dept + '|' + x.part, path = plPath(k), val = b.on ? x.id : '-';   // W532-15: 파트 하나만 바꿈(다른 파트 · 동시 자동 배정과 섞이지 않게)
    const r1 = await db.batch([b.on ? db.prepare(`INSERT INTO settings(k, v, u) VALUES('org_plead', json_object(?, ?), ?) ON CONFLICT(k) DO UPDATE SET v=json_set(COALESCE(v, '{}'), ?, ?), u=excluded.u`).bind(k, val, now(), path, val) : db.prepare(`UPDATE settings SET v=json_set(v, ?, '-'), u=? WHERE k='org_plead' AND json_extract(v, ?) = ?`).bind(path, now(), path, x.id), bump(db)]);
    if (!b.on && !(r1[0].meta && r1[0].meta.changes)) return J({ ok: true }); await audit(R, 'org_plead', `${k} ${val}`); return J({ ok: true }); }
  if (p[1] === 'deptarea') {   // 3.67.0: 부서 국내/해외 구분(비우면 소속 공항으로 자동 판단) — 보기 인사 2 · 저장 전사 인사 3
    if (m === 'GET') { if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); return J({ ok: true, can: aclAll(G0, 3) ? 1 : 0, rows: ((await db.prepare(`SELECT nm, hq, area FROM depts WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(d => ({ dept: d.nm, hq: d.hq || '', area: d.area || '' })) }); }
    if (m !== 'POST' || !aclAll(G0, 3)) return NF(); const L = Array.isArray(b.rows) ? b.rows : null; if (!L || !L.length) return E('바꿀 부서가 없습니다.'); if (L.length > 500) return E('한 번에 500개 부서까지 저장할 수 있습니다.', 413); const st = [];   // W532-17: 잘라서 일부만 저장하지 않음
    for (const r of L) { const nm = orgNm(str(r && r.dept, 40)), a = r && r.area; if (!nm || !['', 'dom', 'ovs'].includes(a)) return E('국내/해외 구분 값이 올바르지 않습니다.'); st.push(db.prepare(`UPDATE depts SET area=?, u=? WHERE nm=? AND del=0`).bind(a, now(), nm)); }
    const rs = await db.batch(st.concat([bump(db)])), n = rs.slice(0, st.length).filter(x => x.meta && x.meta.changes).length; await audit(R, 'dept_area', `${n}/${L.length}`); return J({ ok: true, n }); }
  if (p[1] === 'chktpl') { await hrChkTbl(db); if (m === 'GET') { if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); return J({ ok: true, tpl: await hrChkTpl(db), can: aclAll(G0, 3) ? 1 : 0 }); }
    if (m !== 'POST' || !aclAll(G0, 3)) return NF(); const T = {}; for (const k of ['join', 'out']) { const L = [...new Set((Array.isArray(b[k]) ? b[k] : []).map(x => str(x, 40)).filter(Boolean))]; if (L.length > 20) return E('항목은 구분마다 20개까지 넣을 수 있습니다.'); T[k] = L; }
    await db.prepare(`INSERT INTO settings(k, v, u) VALUES('hr_chk_tpl', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify(T), now()).run(); await audit(R, 'hr_chk_tpl', `입사 ${T.join.length} · 퇴직 ${T.out.length}`); return J({ ok: true, tpl: T }); }
  if (p[1] === 'chk') { await hrChkTbl(db); const x = await tgt(str(m === 'GET' ? R.url.searchParams.get('uid') : b.uid, 40)); if (!x || !aclCan(G0, u, m === 'GET' ? 2 : 3, x)) return NF();
    if (m === 'GET') { const rows = (await db.prepare(`SELECT c.kind, c.item, c.done_t, c.by_uid, w.nm FROM hr_chk c LEFT JOIN users w ON w.id=c.by_uid WHERE c.uid=? AND c.done_t>0`).bind(x.id).all()).results || [], D = { join: {}, out: {} }; rows.forEach(r => { if (D[r.kind]) D[r.kind][r.item] = { t: r.done_t, by: r.nm || '' }; }); return J({ ok: true, tpl: await hrChkTpl(db), done: D, can: aclCan(G0, u, 3, x) ? 1 : 0, tplCan: aclAll(G0, 3) ? 1 : 0 }); }   // W528-06: 항목 편집은 전사 인사 3
    if (m !== 'POST') return NF(); const kind = b.kind === 'out' ? 'out' : b.kind === 'join' ? 'join' : '', item = str(b.item, 40); if (!kind || !item || !(await hrChkTpl(db))[kind].includes(item)) return E('체크리스트 항목이 올바르지 않습니다.');
    await db.batch([b.on ? db.prepare(`INSERT INTO hr_chk(uid, kind, item, done_t, by_uid) VALUES(?,?,?,?,?) ON CONFLICT(uid, kind, item) DO UPDATE SET done_t=excluded.done_t, by_uid=excluded.by_uid`).bind(x.id, kind, item, now(), u.id) : db.prepare(`DELETE FROM hr_chk WHERE uid=? AND kind=? AND item=?`).bind(x.id, kind, item), bump(db)]); await audit(R, 'hr_chk', `${x.nm} ${kind} ${item} ${b.on ? '완료' : '취소'}`); return J({ ok: true }); }
  /* 3.63.0 인사 기록: 본인(1) · 범위 안 hr 2 조회. 고치기는 hr 3, 본인은 포상을 뺀 나머지. 구분마다 한 번에 저장하고 앞서 읽은 시각(t0)이 다르면 409(다른 사람이 먼저 고침) */
  /* 3.132.0 셀프 서비스: 인사 기록 수정 이력(최종 수정자가 본인인 항목) — 가족수당 · 통근 · 비상 연락 확인용. 인사 2 이상 · 범위 안 · 최근 N일(7 ~ 365), 포상 · 평가는 본인이 못 고치므로 없음. 읽기 1회 */
  if (p[1] === 'selfchg' && m === 'GET') { if ((aclTop(G0).lvl || 0) < 2) return NF(); await hrProfTbl(db);
    const q=R.url.searchParams, n=parseInt(q.get('days'),10), days=Number.isFinite(n)?Math.max(7,Math.min(n,365)):90, t0 = now() - days * 864e5, td = await today(db), soon = new Date(Date.parse(td + 'T00:00:00Z') + 90 * 864e5).toISOString().slice(0, 10);
    const G=G0.filter(g=>g.lvl>=2), has=k=>+G.some(g=>g.scope===k), deps=G.flatMap(g=>g.scope==='list'?[...g.depts]:[]);
    if(has('dept') && u.dept) deps.push(u.dept);
    const dp=q.get('dept')||'', hq=dp?'':q.get('hq')||'', ar=dp?'':q.get('ar')||'', ovs=q.getAll('ovs');
    const V=(await db.prepare(`WITH hits AS (
      SELECT p.uid,p.sec,p.t,count(*) OVER() AS total
      FROM hr_prof p JOIN users w ON w.id=p.uid LEFT JOIN depts d ON d.nm=w.dept AND d.del=0
      WHERE p.by_uid=p.uid AND p.t>? AND w.del=0 AND (w.bot=0 OR w.demo IN (1,2))
      AND p.sec IN (SELECT value FROM json_each(?))
      AND (? OR (? AND w.id=?) OR (? AND w.hq=?) OR w.dept IN (SELECT value FROM json_each(?)))
      AND (?='' OR w.dept=?) AND (?='' OR coalesce(nullif(w.hq,''),nullif(d.hq,''),w.dept)=?)
      AND (?='' OR (coalesce(w.dept,'') IN (SELECT value FROM json_each(?)))=(?='ovs'))
      ORDER BY p.t DESC,p.uid,p.sec LIMIT 500
    ) SELECT h.*,p.data,w.nm,w.dept,w.hq,w.ttl FROM hits h JOIN hr_prof p USING(uid,sec)
      JOIN users w ON w.id=h.uid ORDER BY h.t DESC,h.uid,h.sec`)
      .bind(t0,JSON.stringify(Object.keys(HR_PROF).filter(k=>!HR_PROF[k].hr)),has('all'),has('self'),u.id,
        has('hq')&&u.hq?1:0,u.hq||'',JSON.stringify(deps),dp,dp,hq,hq,ar,JSON.stringify(ovs),ar).all()).results||[];
    const LIM=500;
    const sum = (sec, d) => { const a = Array.isArray(d) ? d : [];
      if (sec === 'fam') return `가족 ${a.length}명 · 부양 ${a.filter(x => x && x.dep).length}명 · 동거 ${a.filter(x => x && x.live).length}명`;
      if (sec === 'addr') { const o = d && !Array.isArray(d) ? d : {}; return [o.zip || o.addr ? `주소 ${[o.zip, o.addr].filter(Boolean).join(' ').slice(0, 60)}` : '주소 미등록', o.ename ? `비상 연락처 ${o.ename}${o.erel ? '(' + o.erel + ')' : ''}` : '비상 연락처 미등록'].join(' · '); }
      if (sec === 'mil') return '병역사항';
      if (sec === 'lic' || sec === 'lang') { const e = a.map(x => x && x.d2).filter(x => x && x <= soon).sort(); return `${a.length}건${e.length ? ` · 90일 내 만료 ${e.length}건(최초 ${e[0]})` : ''}`; }
      return `${a.length}건`; };
    return J({ ok: true, days, more: Math.max(0, (V[0]?.total || 0) - LIM), rows: V.map(r => ({ uid: r.uid, nm: r.nm, dept: r.dept || '', hq: r.hq || '', ttl: r.ttl || '', sec: r.sec, t: r.t, pay: r.sec === 'fam' || r.sec === 'addr' ? 1 : 0, sum: sum(r.sec, jp(r.data, HR_PROF[r.sec].one ? {} : [])) })) }); }
  if (p[1] === 'prof') { await hrProfTbl(db); const x = await tgt(str(m === 'GET' ? R.url.searchParams.get('uid') : b.uid, 40) || u.id), self = !!x && x.id === u.id; if (!x || !aclCan(G0, u, self ? 1 : 2, x)) return NF(); const hr3 = aclCan(G0, u, 3, x);
    if (m === 'GET') { const rows = (await db.prepare(`SELECT p.sec, p.data, p.t, p.by_uid, w.nm FROM hr_prof p LEFT JOIN users w ON w.id=p.by_uid WHERE p.uid=?`).bind(x.id).all()).results || [], P = {}, M = {};
      for (const k of Object.keys(HR_PROF)) P[k] = HR_PROF[k].one ? {} : []; rows.forEach(r => { if (!HR_PROF[r.sec]) return; P[r.sec] = jp(r.data, P[r.sec]); M[r.sec] = { t: r.t || 0, by: r.nm || '', self: r.by_uid === x.id ? 1 : 0 }; });
      return J({ ok: true, uid: x.id, prof: P, meta: M, can: { hr: hr3 ? 1 : 0, self: self ? 1 : 0 } }); }
    if (m !== 'POST') return NF(); const sec = Object.prototype.hasOwnProperty.call(HR_PROF, b.sec) ? b.sec : ''; if (!sec) return E('기록 구분이 올바르지 않습니다.'); if (self && HR_PROF[sec].hr) return NF(); if (!hr3 && !self) return NF();   /* W533-10: 포상 · 평가는 인사 담당이라도 본인 것은 수정 못 함 */
    const c = hrProfClean(sec, b.data); if (c.err) return E(c.err); const t0 = Math.max(0, parseInt(b.t0, 10) || 0), tn = now();
    const w = await db.prepare(`INSERT INTO hr_prof(uid, sec, data, t, by_uid) VALUES(?,?,?,?,?) ON CONFLICT(uid, sec) DO UPDATE SET data=excluded.data, t=MAX(excluded.t, hr_prof.t + 1), by_uid=excluded.by_uid WHERE hr_prof.t=? RETURNING t`).bind(x.id, sec, JSON.stringify(c.data), tn, u.id, t0).first();
    if (!w) return J({ ok: false, err: '다른 사람이 먼저 수정했습니다. 다시 열어 주세요.', code: 'HR_PROF_CHG' }, 409);
    await bump(db).run(); await audit(R, 'hr_prof', `${x.nm} ${sec}${Array.isArray(c.data) ? ' ' + c.data.length + '건' : ''}${self && !hr3 ? ' (본인)' : ''}`); return J({ ok: true, t: w.t }); }
  /* 3.60.0 인원 현황: 부서마다 재직 · 휴직 · 퇴직 · 고용 형태 · 직군 · 올해 입사/퇴직, 계약 만료 예정(90일 · 지난 것) — 볼 수 있는 범위만(가상 승무원 명부 포함, 부서 단위로 묶어 셈) */
  /* 3.72.0 입퇴사 추이(최근 24개월 · 볼 수 있는 범위 · 고른 본부 · 부서): 달마다 입사 · 퇴직 · 달말 재직 인원 */
  if (p[1] === 'trend' && m === 'GET') { if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); const sp = R.url.searchParams, fd = str(sp.get('dept'), 40), fh = str(sp.get('hq'), 40), tz = await coTz(db), ym1 = new Date(now() + tz * 3600e3).toISOString().slice(0, 7);
    const M = []; for (let i = 23; i >= 0; i--) { const y = +ym1.slice(0, 4), mo = +ym1.slice(5) - 1 - i, d = new Date(Date.UTC(y, mo, 1)); M.push(d.toISOString().slice(0, 7)); } const IX = new Map(M.map((x, i) => [x, i])), J0 = M.map(() => 0), L0 = M.map(() => 0); let base = 0;
    const G = (await db.prepare(`SELECT u.dept, u.hq, substr(e.join_d, 1, 7) AS jm, CASE WHEN e.st='out' AND e.leave_d<>'' THEN substr(e.leave_d, 1, 7) ELSE '' END AS lm, COUNT(*) AS n FROM users u JOIN hr_emp e ON e.uid=u.id WHERE (u.del=0 OR e.st='out') AND (u.bot=0 OR u.demo IN (1,2)) AND e.join_d<>'' GROUP BY u.dept, u.hq, jm, lm`).all()).results || [];
    for (const g of G) { const x = { id: '', dept: g.dept || '', hq: g.hq || '' }; if ((fd && x.dept !== fd) || (fh && x.hq !== fh) || !aclCan(G0, u, 2, x)) continue; if (g.jm > ym1) continue;   // 입사 예정은 빼고
      if (IX.has(g.jm)) J0[IX.get(g.jm)] += g.n; else if (g.jm < M[0]) base += g.n; if (g.lm) { if (IX.has(g.lm)) L0[IX.get(g.lm)] += g.n; else if (g.lm < M[0]) base -= g.n; } }
    let h = base; return J({ ok: true, months: M.map((ym, i) => { h += J0[i] - L0[i]; return { ym, j: J0[i], o: L0[i], n: h }; }) }); }
  /* 3.72.0 인사 기록 전체 내려받기: 기본 정보 + 인사기록카드 구분 전부 — 볼 수 있는 범위(인사 2) · 고른 본부 · 부서, 200명씩(aft = 마지막 id) */
  if (p[1] === 'export' && m === 'GET') { if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); await hrProfTbl(db); const sp = R.url.searchParams, fd = str(sp.get('dept'), 40), fh = str(sp.get('hq'), 40), out = sp.get('out') === '1', LIM = 200; let aft = str(sp.get('aft'), 40), more = 0; const O = [];
    const bound=G0.filter(g=>g.lvl>=2), ok=k=>bound.some(g=>g.scope===k);
    const ds=[...new Set(bound.flatMap(g=>g.scope==='list'?[...g.depts]:[]))];
    if(ok('dept')&&u.dept)ds.push(u.dept);
    const rows=(await db.prepare(`SELECT u.id,u.nm,u.dept,u.hq,u.part,u.ttl,e.eno,e.job,e.etype,e.join_d,e.end_d,e.leave_d,e.st,e.base
      FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.id>? AND (u.bot=0 OR u.demo IN (1,2))
      AND (u.del=0 OR e.st='out') AND (? OR coalesce(e.st,'on')<>'out')
      AND (?='' OR u.dept=?) AND (?='' OR u.hq=?)
      AND (? OR u.id=? OR u.hq=? OR u.dept IN (SELECT value FROM json_each(?))) ORDER BY u.id LIMIT 201`)
      .bind(aft,+out,fd,fd,fh,fh,+ok('all'),ok('self')?u.id:null,ok('hq')&&u.hq?u.hq:null,JSON.stringify(ds)).all()).results;
    more=+(rows.length>LIM); for(const x of rows.slice(0,LIM))if(aclCan(G0,u,2,x)){O.push(x);aft=x.id;}
    const P = new Map(); for (let i = 0; i < O.length; i += 90) { const ids = O.slice(i, i + 90).map(x => x.id); ((await db.prepare(`SELECT uid, sec, data FROM hr_prof WHERE uid IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).forEach(r => { if (!HR_PROF[r.sec]) return; (P.get(r.uid) || P.set(r.uid, {}).get(r.uid))[r.sec] = jp(r.data, HR_PROF[r.sec].one ? {} : []); }); }
    if (!str(sp.get('aft'), 40)) await audit(R, 'hr_export', `${fh || ''} ${fd || ''}${out ? ' 퇴직 포함' : ''}`.trim() || '전체');
    return J({ ok: true, rows: O.map(x => ({ uid: x.id, eno: x.eno || '', nm: x.nm, hq: x.hq || '', dept: x.dept || '', part: x.part || '', ttl: x.ttl || '', job: x.job || 'gen', etype: x.etype || '', join_d: x.join_d || '', end_d: x.end_d || '', leave_d: x.leave_d || '', st: x.st || 'on', base: x.base || '', prof: P.get(x.id) || {} })), aft: more ? aft : '' }); }
  /* 3.83.0 D4: 홈 · 경영 지표의 인원 요약 — 본부별 재직 · 휴직 · 입사 예정 · 고용 형태 · 직군 · 올해 입사 · 퇴직만(가벼운 집계, 인사 조회 2 이상 · 볼 수 있는 범위) */
  if (p[1] === 'hc' && m === 'GET') {
    if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); const tz = await coTz(db), today = new Date(now() + tz * 3600e3).toISOString().slice(0, 10), y0 = today.slice(0, 4) + '-01-01', d90 = new Date(now() + tz * 3600e3 + 90 * 864e5).toISOString().slice(0, 10);
    const G = (await db.prepare(`SELECT u.dept, u.hq, CASE WHEN COALESCE(e.st, 'on')<>'out' AND e.join_d>? THEN 'pre' ELSE COALESCE(e.st, 'on') END AS gst, COALESCE(e.etype, '') AS get, COALESCE(e.job, 'gen') AS gjob, u.demo, COUNT(*) AS n, SUM(CASE WHEN e.join_d>=? AND e.join_d<=? THEN 1 ELSE 0 END) AS jy, SUM(CASE WHEN e.st='out' AND e.leave_d>=? AND e.leave_d<=? THEN 1 ELSE 0 END) AS oy, SUM(CASE WHEN COALESCE(e.st, 'on')<>'out' AND e.end_d<>'' AND e.end_d<=? THEN 1 ELSE 0 END) AS ex FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE (u.del=0 OR e.st='out') AND (u.bot=0 OR u.demo IN (1,2)) GROUP BY u.dept, u.hq, gst, COALESCE(e.etype, ''), COALESCE(e.job, 'gen'), u.demo`).bind(today, y0, today, y0, today, d90).all()).results || [];
    const H = new Map(); for (const g of G) { if (!aclCan(G0, u, 2, { id: '', dept: g.dept || '', hq: g.hq || '' })) continue; const k = g.hq || g.dept || '', o = H.get(k) || H.set(k, { hq: k, pre: 0, on: 0, leave: 0, reg: 0, con: 0, fc: 0, cc: 0, pool: 0, jy: 0, oy: 0, ex: 0 }).get(k);
      if (g.gst === 'pre') o.pre += g.n; else if (g.gst !== 'out') { if (g.gst === 'leave') o.leave += g.n; else o.on += g.n; if (g.get === 'con') o.con += g.n; else if (g.get === 'reg' || g.get === '') o.reg += g.n; if (g.gjob === 'fc') o.fc += g.n; if (g.gjob === 'cc') o.cc += g.n; if (g.demo === 2) o.pool += g.n; }
      o.jy += g.jy || 0; o.oy += g.oy || 0; o.ex += g.ex || 0; }
    return J({ ok: true, today, rows: [...H.values()].sort((a, b) => (b.on + b.leave) - (a.on + a.leave) || a.hq.localeCompare(b.hq, 'ko')) }); }
  /* 3.131.0 G2 목표(OKR) · 1:1 면담(판 35)
     목표: 본인이 쓰고 고침 · 부서장 · 인사 2단계(범위 안)는 봄 · 인사 3단계(범위 안)는 고침. 기간 YYYY · YYYY-H1/H2 · YYYY-Q1~Q4, 한 사람 한 기간 목표 10개 · 핵심 결과 5개.
     1:1: 두 사람(면담자 mgr · 대상자 emp)만 내용을 봄 · 면담자 메모(pnote)는 면담자만. 면담자가 만들려면 대상자가 인사 2단계 범위 안(부서장 포함), 대상자가 만들면 면담자는 자기 부서 · 본부의 부서장 */
  if (p[1] === 'okr' || p[1] === 'one') {
    if (!G.ok) return E('인사 자료 준비 중입니다.', 503);
    if (m === 'POST' && u.role === 'V') return E('조회 전용입니다.', 403);
    const remove = async (table, r, act, target) => {
      if (b.u0 !== r.u) return E(CR_RACE, 409);
      try {
        await db.batch([db.prepare(`UPDATE ${table} SET del=1,u=? WHERE id=? AND u=? AND del=0`).bind(Math.max(now(), r.u+1), r.id, r.u),
          crGuard(db, 'changes()=1'), auditStmt(R, act, target)]);
        return J({ ok: true });
      } catch (e) { if (crRace(e)) return E(CR_RACE, 409); throw e; }
    };
    const one = async q => (await db.prepare(q[0]).bind(...q.slice(1)).first()), PER = /^20\d\d(-(H[12]|Q[1-4]))?$/, td = await today(db);
    const okrOut = r => ({ id: r.id, uid: r.uid, per: r.per, obj: r.obj, krs: jp(r.krs, []), prog: r.prog, st: r.st, ord: r.ord, u: r.u });
    if (p[1] === 'okr') {
      if (m === 'GET' && p[2] === 'team') {   // 볼 수 있는 사람들의 요약(부서장 · 인사 2단계)
        if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); const per = str(R.url.searchParams.get('per'), 8); if (!PER.test(per)) return E('기간이 올바르지 않습니다.');
        const P = ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.ttl FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo=1) AND COALESCE(e.st, 'on')<>'out' ORDER BY u.dept, u.nm`).all()).results || []).filter(x => x.id !== u.id && aclCan(G0, u, 2, x)).slice(0, 3000);
        const O = new Map(); ((await db.prepare(`SELECT uid, COUNT(*) AS n, AVG(prog) AS pg FROM hr_okr WHERE per=? AND del=0 AND st<>'drop' GROUP BY uid`).bind(per).all()).results || []).forEach(r => O.set(r.uid, r));
        const L = new Map(); ((await db.prepare(`SELECT emp, MAX(CASE WHEN st='done' THEN d END) AS last, MIN(CASE WHEN st='plan' AND d>=? THEN d END) AS nx FROM hr_one WHERE mgr=? AND del=0 GROUP BY emp`).bind(td, u.id).all()).results || []).forEach(r => L.set(r.emp, r));
        return J({ ok: true, per, rows: P.map(x => { const o = O.get(x.id) || {}, l = L.get(x.id) || {}; return { uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', ttl: x.ttl || '', n: o.n || 0, prog: o.n ? Math.round(o.pg) : null, last: l.last || '', next: l.nx || '' }; }) });
      }
      if (m === 'GET') { const x = await tgt(R.url.searchParams.get('uid') || u.id), per = str(R.url.searchParams.get('per'), 8); if (!x || x.del || !(x.id === u.id || aclCan(G0, u, 2, x))) return NF(); if (per && !PER.test(per)) return E('기간이 올바르지 않습니다.');
        const rows = ((await db.prepare(`SELECT * FROM hr_okr WHERE uid=? AND del=0${per ? ' AND per=?' : ''} ORDER BY per DESC, ord, t LIMIT 200`).bind(...(per ? [x.id, per] : [x.id])).all()).results || []).map(okrOut);
        return J({ ok: true, uid: x.id, nm: x.nm, can: u.role === 'V' ? 0 : x.id === u.id || aclCan(G0, u, 3, x) ? 1 : 0, rows }); }
      if (m === 'POST' && p[2] && p[3] === 'del') { const r = await one([`SELECT * FROM hr_okr WHERE id=? AND del=0`, str(p[2], 40)]); if (!r) return NF(); const x = await tgt(r.uid); if (!x || x.del || !(x.id === u.id || aclCan(G0, u, 3, x))) return NF();
        return remove('hr_okr', r, 'okr_del', r.id); }
      if (m === 'POST' && !p[2]) {
        const x = await tgt(str(b.uid, 40) || u.id); if (!x || x.del || !(x.id === u.id || aclCan(G0, u, 3, x))) return NF();
        const per = str(b.per, 8), obj = str(b.obj, 200), st = ['on', 'done', 'drop'].includes(b.st) ? b.st : 'on', ord = Number.isInteger(b.ord) ? Math.max(0, Math.min(99, b.ord)) : 0;
        if (!PER.test(per)) return E('기간은 2027, 2027-H1, 2027-Q1처럼 입력해 주세요.'); if (!obj) return E('목표를 입력해 주세요.');
        const K0 = Array.isArray(b.krs) ? b.krs : []; if (K0.length > 5) return E('핵심 결과는 목표 하나에 5개까지입니다.');
        const krs = []; for (const k of K0) { const t = str(k && k.t, 200), tg = Number(k && k.tgt), cu = Number(k && k.cur), un = str(k && k.unit, 10); if (!t) continue; if (!Number.isFinite(k.tgt) || tg <= 0 || !Number.isFinite(k.cur) || cu < 0 || tg > 1e12 || cu > 1e12) return E(`「${t}」: 목표값은 0보다 큰 숫자, 현재값은 0 이상의 숫자로 입력해 주세요.`); krs.push({ t, tgt: tg, cur: cu, unit: un }); }
        const prog = krs.length ? Math.round(krs.reduce((a, k) => a + Math.min(1, k.cur / k.tgt), 0) / krs.length * 100) : 0, t = now();
        if (b.id) { const r = await one([`SELECT * FROM hr_okr WHERE id=? AND del=0`, str(b.id, 40)]); if (!r || r.uid !== x.id) return NF(); if (b.u0 !== r.u) return E('그 사이에 다른 사람이 고쳤습니다. 다시 열어 확인해 주세요.', 409); const next = Math.max(t, r.u + 1);
          const q = await db.prepare(`UPDATE hr_okr SET per=?, obj=?, krs=?, prog=?, st=?, ord=?, by_uid=?, u=? WHERE id=? AND u=? AND del=0 AND (per=? OR (SELECT COUNT(*) FROM hr_okr WHERE uid=? AND per=? AND del=0)<10)`).bind(per, obj, JSON.stringify(krs), prog, st, ord, u.id, next, r.id, r.u, per, x.id, per).run(); if (!q.meta || !q.meta.changes) return E('그 사이에 다른 사람이 고쳤습니다. 다시 열어 확인해 주세요.', 409);
          return J({ ok: true, id: r.id, prog, u: next }); }
        const id = rid('ok'), room = crGuard(db, '(SELECT COUNT(*) FROM hr_okr WHERE uid=? AND per=? AND del=0)<10', x.id, per);
        try { await db.batch([room, db.prepare(`INSERT INTO hr_okr(id, uid, per, obj, krs, prog, st, ord, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(id, x.id, per, obj, JSON.stringify(krs), prog, st, ord, u.id, t, t), auditStmt(R, 'okr_new', id)]); }
        catch (e) { if (crRace(e)) return E('한 기간에 목표는 10개까지입니다.'); throw e; }
        return J({ ok: true, id, prog, u: t });
      }
      return NF();
    }
    /* 1:1 */
    const oneOut = r => ({ id: r.id, by_uid: r.by_uid, mgr: r.mgr, emp: r.emp, d: r.d, agenda: r.agenda, note: r.note, pnote: r.mgr === u.id ? r.pnote : undefined, acts: jp(r.acts, []), st: r.st, u: r.u });
    const actsOk = A => { if (!Array.isArray(A) || A.length > 20) return null; const o = []; for (const a of A) { const t = str(a && a.t, 200); if (!t) continue; o.push({ t, who: ['mgr', 'emp'].includes(a.who) ? a.who : 'emp', done: a.done ? 1 : 0 }); } return o; };
    const headOf = async x => { const D = ((await db.prepare(`SELECT nm, hq, head FROM depts WHERE del=0 AND (nm=? OR (nm=? AND nm=hq))`).bind(x.dept || '', x.hq || '').all()).results || []); return new Set(D.map(d => d.head).filter(Boolean)); };
    if (m === 'GET') { const w = str(R.url.searchParams.get('with'), 40), rows = ((await db.prepare(`SELECT * FROM hr_one WHERE del=0 AND (mgr=? OR emp=?)${w ? ' AND (mgr=? OR emp=?)' : ''} ORDER BY d DESC, t DESC LIMIT 300`).bind(...(w ? [u.id, u.id, w, w] : [u.id, u.id])).all()).results || []);
      const ids = [...new Set(rows.flatMap(r => [r.mgr, r.emp]))], N = new Map(); if (ids.length) ((await db.prepare(`SELECT id, nm, dept FROM users WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || []).forEach(x => N.set(x.id, x));
      return J({ ok: true, today: td, rows: rows.map(r => Object.assign(oneOut(r), { mgrNm: (N.get(r.mgr) || {}).nm || '', empNm: (N.get(r.emp) || {}).nm || '', empDept: (N.get(r.emp) || {}).dept || '' })) }); }
    if (m === 'POST' && p[2] && p[3] === 'del') { const r = await one([`SELECT * FROM hr_one WHERE id=? AND del=0`, str(p[2], 40)]); if (!r || !(r.by_uid === u.id || r.mgr === u.id)) return NF();
      return remove('hr_one', r, 'one_del', r.d); }
    if (m === 'POST' && !p[2]) {
      const d = str(b.d, 10), agenda = str(b.agenda, 2000), note = str(b.note, 4000), pnote = str(b.pnote, 4000), st = ['plan', 'done', 'cancel'].includes(b.st) ? b.st : 'plan', acts = actsOk(b.acts == null ? [] : b.acts), t = now();
      if (b.d !== d || !dOk(d)) return E('날짜는 YYYY-MM-DD로 입력해 주세요.'); if (!acts) return E('할 일은 20개까지입니다.');
      if (b.id) { const r = await one([`SELECT * FROM hr_one WHERE id=? AND del=0`, str(b.id, 40)]); if (!r || !(r.mgr === u.id || r.emp === u.id)) return NF(); if (b.u0 !== r.u) return E('그 사이에 상대방이 고쳤습니다. 다시 열어 확인해 주세요.', 409); const next = Math.max(t, r.u + 1);
        const q = await db.prepare(`UPDATE hr_one SET d=?, agenda=?, note=?, pnote=?, acts=?, st=?, u=? WHERE id=? AND u=? AND del=0`).bind(d, agenda, note, r.mgr === u.id ? pnote : r.pnote, JSON.stringify(acts), st, next, r.id, r.u).run(); if (!q.meta || !q.meta.changes) return E('그 사이에 상대방이 고쳤습니다. 다시 열어 확인해 주세요.', 409);
        return J({ ok: true, id: r.id, u: next }); }
      let mgr, emp; if (b.emp) { const x = await tgt(str(b.emp, 40)); if (!x || x.del || x.id === u.id || !aclCan(G0, u, 2, x)) return NF(); mgr = u.id; emp = x.id; }
      else if (b.mgr) { const y = await tgt(str(b.mgr, 40)); if (!y || y.del || y.id === u.id || !(await headOf(u)).has(y.id)) return E('1:1 면담은 소속 부서 · 본부의 부서장과 잡을 수 있습니다.', 403); mgr = y.id; emp = u.id; }
      else return E('면담할 사람을 골라 주세요.');
      const id = rid('o1'); await db.batch([db.prepare(`INSERT INTO hr_one(id, mgr, emp, d, agenda, note, pnote, acts, st, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, mgr, emp, d, agenda, note, mgr === u.id ? pnote : '', JSON.stringify(acts), st, u.id, t, t), auditStmt(R, 'one_new', d)]);
      return J({ ok: true, id, u: t });
    }
    return NF();
  }
  /* 3.129.0 G2 인사 대시보드: 이직률(최근 12개월 퇴직 ÷ 평균 인원) · 1년 안 퇴직률 · 평균 근속 · 근속 분포 · 부서별 표 · 연차 소진율(입사일 기준 연차 연도, 월 단위 근사) · 연차 사용 촉진 대상(연차 연도 끝 90일 안 · 남은 연차 5일 이상).
     호출: 직원 1회 · 휴가 월별 합 1회(+ 권한 · 시간대). 인사 2단계 범위 안 사람만, 연차 숫자는 근태 2단계 범위 안 사람만 */
  if (p[1] === 'dash' && m === 'GET') {
    if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); const GA = await aclOf(db, u, 'att'), tz = await coTz(db), td = new Date(now() + tz * 3600e3).toISOString().slice(0, 10), sp = R.url.searchParams, fd = str(sp.get('dept'), 40), fh = str(sp.get('hq'), 40);
    const dAdd = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), y1 = dAdd(td, -365), mo = (a, b2) => { const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b2.split('-').map(Number); let n = (by - ay) * 12 + bm - am; if (bd < Math.min(ad, new Date(Date.UTC(by,bm,0)).getUTCDate())) n--; return n; };
    const E0 = ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, e.join_d, e.leave_d, COALESCE(e.st, 'on') AS st FROM users u JOIN hr_emp e ON e.uid=u.id WHERE (u.bot=0 OR u.demo IN (1,2)) AND e.join_d<>'' AND (u.del=0 OR e.st='out')`).all()).results || []).filter(x => dOk(x.join_d) && (!fd || (x.dept || '') === fd) && (!fh || (x.hq || '') === fh) && aclCan(G0, u, 2, x));
    const on = E0.filter(x => x.st !== 'out' && x.join_d <= td), out12 = E0.filter(x => x.st === 'out' && x.leave_d >= y1 && x.leave_d <= td), was = E0.filter(x => x.join_d <= y1 && (x.st !== 'out' || x.leave_d > y1)), avgN = (on.length + was.length) / 2;
    const tenY = x => mo(x.join_d, td) / 12, early = out12.filter(x => dOk(x.leave_d) && mo(x.join_d, x.leave_d) < 12).length, BK = [['1년 미만', 0, 1], ['1 ~ 3년', 1, 3], ['3 ~ 5년', 3, 5], ['5 ~ 10년', 5, 10], ['10년 이상', 10, 99]];
    const dist = BK.map(([l, a, z]) => ({ l, n: on.filter(x => { const t = tenY(x); return t >= a && t < z; }).length }));
    /* wk/leave와 같은 연차 연도 경계 및 사용·예정 분리 */
    const lvU = on.filter(x => aclCan(GA, u, 2, x)), M = new Map(); if (lvU.length) { const f0 = Date.parse(dAdd(td, -400) + 'T00:00:00Z') - tz * 3600e3, t0 = Date.parse(dAdd(td, 400) + 'T00:00:00Z') - tz * 3600e3;
      const L = await db.prepare(`SELECT uid,s,e,days FROM wk_duties WHERE kind='lv' AND st<>'cancel' AND (note LIKE '%연차%' OR note LIKE '%반차%') AND e>? AND s<?`).bind(f0,t0).all();
      for (const r of L.results || []) { if (!M.has(r.uid)) M.set(r.uid, []); M.get(r.uid).push(r); } }
    const cut = now(), ms = d => Date.parse(d + 'T00:00:00Z') - tz * 3600e3; let gS = 0, uS = 0; const lvRow = new Map(), push = [];
    for (const x of lvU) { const n = mo(x.join_d, td); if (n < 0) continue; const yrs = Math.floor(n / 12), [jy, jm, jd] = x.join_d.split('-').map(Number), ann = k => { const y = jy + k, last = new Date(Date.UTC(y, jm, 0)).getUTCDate(); return `${y}-${String(jm).padStart(2, '0')}-${String(Math.min(jd, last)).padStart(2, '0')}`; };
      const from = yrs < 1 ? x.join_d : ann(yrs), to = ann(yrs + 1), grant = yrs < 1 ? Math.min(11, n) : Math.min(25, 15 + Math.floor((yrs - 1) / 2)), L = M.get(x.id) || [];
      const F = ms(from), T = ms(to); let used = 0, plan = 0;
      for (const r of L) {
        if (r.e <= F || r.s >= T) continue;
        const days = r.days < 1 ? (r.s >= F ? r.days : 0) :
          Math.round((Math.min(r.e,T)-Math.max(r.s,F))/864e5)*r.days/Math.max(1,Math.round((r.e-r.s)/864e5));
        const d = Math.round(days*100)/100;
        if (r.s < cut) used += d; else plan += d;
      }
      used = Math.round(used * 10) / 10; plan = Math.round(plan * 10) / 10; if (grant > 0) { gS += grant; uS += Math.min(grant, used); }
      const left = Math.round((grant - used - plan) * 10) / 10, dl = Math.round((Date.parse(to) - Date.parse(td)) / 864e5); lvRow.set(x.id, { grant, used, plan, left });
      if (yrs >= 1 && dl >= 0 && dl <= 90 && left >= 5) push.push({ uid: x.id, nm: x.nm, dept: x.dept || '', to, grant, used, plan, left, dl }); }
    const D = new Map(); for (const x of on.concat(out12)) { const k = (x.hq || '') + '|' + (x.dept || ''), o = D.get(k) || D.set(k, { hq: x.hq || '', dept: x.dept || '', on: 0, ten: 0, out: 0, was: 0, g: 0, us: 0 }).get(k); if (x.st === 'out') o.out++; else { o.on++; o.ten += tenY(x); const lr = lvRow.get(x.id); if (lr && lr.grant > 0) { o.g += lr.grant; o.us += Math.min(lr.grant, lr.used); } } }
    for (const x of was) { const k = (x.hq || '') + '|' + (x.dept || ''), o = D.get(k); if (o) o.was++; }
    const rows = [...D.values()].map(o => ({ hq: o.hq, dept: o.dept, on: o.on, ten: o.on ? Math.round(o.ten / o.on * 10) / 10 : 0, out: o.out, to: (o.on + o.was) / 2 > 0 ? Math.round(o.out / ((o.on + o.was) / 2) * 1000) / 10 : 0, lv: o.g > 0 ? Math.round(o.us / o.g * 1000) / 10 : null })).sort((a, b) => (a.hq + a.dept).localeCompare(b.hq + b.dept, 'ko'));
    push.sort((a, b) => a.dl - b.dl || b.left - a.left);
    return J({ ok: true, today: td, on: on.length, out12: out12.length, turn: avgN > 0 ? Math.round(out12.length / avgN * 1000) / 10 : 0, early: out12.length ? Math.round(early / out12.length * 1000) / 10 : 0, earlyN: early, ten: on.length ? Math.round(on.reduce((a, x) => a + tenY(x), 0) / on.length * 10) / 10 : 0, dist, lv: gS > 0 ? Math.round(uS / gS * 1000) / 10 : null, lvN: lvU.length, push: push.slice(0, 300), pushN: push.length, rows });
  }
  if (p[1] === 'stats' && m === 'GET') {
    if (!aclTop(G0).lvl || aclTop(G0).lvl < 2) return NF(); const tz = await coTz(db), today = new Date(now() + tz * 3600e3).toISOString().slice(0, 10), y0 = today.slice(0, 4) + '-01-01', d90 = new Date(now() + tz * 3600e3 + 90 * 864e5).toISOString().slice(0, 10);
    const G = (await db.prepare(`SELECT u.dept, u.hq, CASE WHEN COALESCE(e.st, 'on')<>'out' AND e.join_d>? THEN 'pre' ELSE COALESCE(e.st, 'on') END AS gst, COALESCE(e.etype, '') AS get, COALESCE(e.job, 'gen') AS gjob, u.demo, COUNT(*) AS n, SUM(CASE WHEN e.join_d>=? AND e.join_d<=? THEN 1 ELSE 0 END) AS jy, SUM(CASE WHEN e.st='out' AND e.leave_d>=? AND e.leave_d<=? THEN 1 ELSE 0 END) AS oy FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE (u.del=0 OR e.st='out') AND (u.bot=0 OR u.demo IN (1,2)) GROUP BY u.dept, u.hq, gst, COALESCE(e.etype, ''), COALESCE(e.job, 'gen'), u.demo`).bind(today, y0, today, y0, today).all()).results || [];
    const D = new Map(); for (const g of G) { if (!aclCan(G0, u, 2, { id: '', dept: g.dept || '', hq: g.hq || '' })) continue; const k = (g.hq || '') + '|' + (g.dept || ''), o = D.get(k) || D.set(k, { hq: g.hq || '', dept: g.dept || '', pre: 0, on: 0, leave: 0, out: 0, reg: 0, con: 0, etc: 0, fc: 0, cc: 0, pool: 0, jy: 0, oy: 0 }).get(k);
      if (g.gst === 'pre') o.pre += g.n; else if (g.gst === 'out') o.out += g.n; else {   // W526-12: 입사일이 아직 오지 않은 사람은 재직에 넣지 않음(입사 예정)
        if (g.gst === 'leave') o.leave += g.n; else o.on += g.n; if (g.get === 'reg' || g.get === '') o.reg += g.n; else if (g.get === 'con') o.con += g.n; else o.etc += g.n; if (g.gjob === 'fc') o.fc += g.n; if (g.gjob === 'cc') o.cc += g.n; if (g.demo === 2) o.pool += g.n; }
      o.jy += g.jy || 0; o.oy += g.oy || 0; }
    const sp = R.url.searchParams, fd = str(sp.get('dept'), 40), fh = str(sp.get('hq'), 40), lim = Math.max(300, Math.min(5000, parseInt(sp.get('n'), 10) || 300)), inF = x => (!fd || (x.dept || '') === fd) && (!fh || (x.hq || '') === fh);   // W528-03: 고른 본부 · 부서를 300건 제한 전에 적용 · n으로 더 보기
    const scan = async (sql, args, cap) => (await db.prepare(sql).bind(...args).all()).results
      .filter(x=>inF(x)&&aclCan(G0,u,2,x)).slice(0,cap+1);
    const ex0 = await scan(`SELECT u.id, u.nm, u.dept, u.hq, u.ttl, e.etype, e.end_d FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND e.st<>'out' AND e.end_d<>'' AND e.end_d<=? ORDER BY e.end_d, u.id`, [d90], lim), ex = ex0.slice(0, lim);
    let todo = [], todoMore = 0; { await hrChkTbl(db); const T = await hrChkTpl(db), d90b = new Date(now() + tz * 3600e3 - 90 * 864e5).toISOString().slice(0, 10), C = new Map();
      const ppl = await scan(`SELECT u.id, u.nm, u.dept, u.hq, e.join_d, e.leave_d, e.st FROM users u JOIN hr_emp e ON e.uid=u.id WHERE (u.bot=0 OR u.demo=1) AND ((e.join_d>=? AND e.join_d<=? AND u.del=0) OR (e.st='out' AND e.leave_d>=?)) ORDER BY u.id`, [d90b, today, d90b], Infinity);   // W528-05: 대상자 전체에서 미완료를 먼저 가림
      for(const r of (await db.prepare(`SELECT uid,kind,count(*) n FROM hr_chk WHERE done_t>0 AND
        item IN (SELECT value FROM json_each(?, '$.'||kind)) GROUP BY uid,kind`).bind(JSON.stringify(T)).all()).results)
        C.set(r.uid+'|'+r.kind,r.n);
      for (const x of ppl) { const k = x.st === 'out' ? 'out' : 'join', tot = T[k].length, dn = Math.min(tot, C.get(x.id + '|' + k) || 0); if (tot && dn < tot) todo.push({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', kind: k, d: k === 'out' ? x.leave_d : x.join_d, done: dn, total: tot }); }
      todoMore = todo.length > lim ? todo.length : 0; todo = todo.slice(0, lim); }
    let lexp = [], lexpMore = 0; try { await hrProfTbl(db); const P = await scan(`SELECT p.uid, p.sec, p.data, u.id, u.nm, u.dept, u.hq FROM hr_prof p JOIN users u ON u.id=p.uid LEFT JOIN hr_emp e ON e.uid=u.id WHERE p.sec IN ('lic', 'lang') AND u.del=0 AND COALESCE(e.st, 'on')<>'out' ORDER BY p.uid, p.sec`, [], 1e9);   // 3.63.0 자격 · 어학 만료(90일 안 · 지난 것)
      for (const r of P) { if (!inF(r) || !aclCan(G0, u, 2, r)) continue; for (const z of jp(r.data, [])) if (z && z.d2 && z.d2 <= d90) lexp.push({ uid: r.id, nm: r.nm, dept: r.dept || '', hq: r.hq || '', sec: r.sec, what: r.sec === 'lic' ? z.nm : [z.lng, z.test].filter(Boolean).join(' '), d2: z.d2, late: z.d2 < today ? 1 : 0 }); }
      const people = (await db.prepare(`SELECT id,dept,hq FROM users WHERE del=0`).all()).results || [];
      const ids = people.filter(x => inF(x) && aclCan(G0,u,2,x)).map(x => x.id);
      const T = (await db.prepare(`WITH valid AS (
        SELECT uid,course,MAX(exp) AS exp FROM trn_recs
        WHERE del=0 AND st='ok' AND res='pass' AND uid IN (SELECT value FROM json_each(?))
        GROUP BY uid,course HAVING MAX(exp)<>'' AND MAX(d)>COALESCE(MAX(CASE WHEN exp='' THEN d END),'')
      )
      SELECT u.id,u.nm,u.dept,u.hq,c.nm AS cnm,x.exp,COUNT(*) OVER() AS total
      FROM valid x JOIN users u ON u.id=x.uid JOIN trn_courses c ON c.id=x.course AND c.del=0
      LEFT JOIN hr_emp e ON e.uid=u.id WHERE x.exp<=? AND u.del=0 AND COALESCE(e.st,'on')<>'out'
      ORDER BY x.exp,u.id,c.id LIMIT ?`).bind(JSON.stringify(ids),d90,lim).all()).results || [];
      const nExp = lexp.length + (T[0]?.total || 0);
      for (const r of T) lexp.push({ uid: r.id, nm: r.nm, dept: r.dept || '', hq: r.hq || '', sec: 'trn', what: r.cnm || '', d2: r.exp, late: r.exp < today ? 1 : 0 });
      lexp = lexp.sort((a, b) => a.d2.localeCompare(b.d2)); lexpMore = nExp > lim ? nExp : 0; lexp = lexp.slice(0, lim); } catch (e) { return E('만료 자료를 확인하지 못했습니다.', 503); }   // W528-05: 넘치면 건수 · 더 보기
    return J({ ok: true, today, todo, lexp, lim, todoMore, lexpMore, f: { dept: fd, hq: fh }, expMore: ex0.length > lim ? 1 : 0, rows: [...D.values()].sort((a, b) => (a.hq + a.dept).localeCompare(b.hq + b.dept, 'ko')), exp: ex.map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', ttl: x.ttl || '', etype: x.etype || '', end_d: x.end_d, late: x.end_d < today ? 1 : 0 })) });
  }
  if (p[1] === 'emp' && m === 'POST') {   // 인사 카드의 고정 항목(사번 · 입사일 · 고용 형태) — hr 3. 소속 · 직급 등은 발령으로
    const x = await tgt(str(b.uid, 40)); if (!x || x.del || !aclCan(G0, u, 3, x)) return NF();
    const eno = b.eno != null ? str(b.eno, 20) : null, jd = b.join_d != null ? str(b.join_d, 10) : null, et = b.etype != null ? str(b.etype, 8) : null, ed = b.end_d != null ? str(b.end_d, 10) : null;
    if ((b.end_d != null && String(b.end_d).trim().length > 10) || (b.join_d != null && String(b.join_d).trim().length > 10)) return E('날짜는 YYYY-MM-DD로 입력해 주세요.');   // W526-13: 자르기 전에 원문 길이 검사
    if (ed != null && ed !== '' && (ed.length !== 10 || !dOk(ed))) return E('계약 만료일은 YYYY-MM-DD로 입력해 주세요.');   // 판 30
    if (jd != null && jd !== '' && !dOk(jd)) return E('입사일은 YYYY-MM-DD로 입력해 주세요.'); if (et != null && !HR_ETYPE.includes(et)) return E('고용 형태가 올바르지 않습니다.');
    if (eno) { const dup = await db.prepare(`SELECT 1 AS x FROM hr_emp WHERE eno=? AND uid<>?`).bind(eno, x.id).first(); if (dup) return E('이미 쓰는 사번입니다.'); }
    try { await db.batch([db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, end_d, u) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET eno=COALESCE(?, eno), join_d=COALESCE(?, join_d), etype=COALESCE(?, etype), end_d=COALESCE(?, end_d), u=excluded.u`).bind(x.id, eno || '', jd || '', et || '', ed || '', now(), eno, jd, et, ed), bump(db)]); }
    catch (e) { return E('이미 쓰는 사번입니다.', 409); }   // 겹쳐 들어온 같은 사번(유일 색인)
    await audit(R, 'hr_emp', x.lid); return J({ ok: true });
  }
  if (p[1] === 'join' && m === 'POST') {   // 판 26 입사 등록 — hr 3(그 부서가 범위 안): 계정(ID · 임시 비밀번호) · 인사 카드 · 입사 발령 · 승무원 명부를 한 번에
    const nm = str(b.nm, 40), dept = orgNm(str(b.dept, 40)), jd = str(b.join_d, 10), job = HR_JOB.includes(b.job) ? b.job : 'gen', et = HR_ETYPE.includes(b.etype) && b.etype ? b.etype : 'reg', role = b.role === 'V' ? 'V' : 'E';
    if (!nm) return E('이름을 입력해 주세요.'); if (!dOk(jd)) return E('입사일을 YYYY-MM-DD로 입력해 주세요.');
    const dr = await db.prepare(`SELECT nm, hq FROM depts WHERE nm=? AND del=0`).bind(dept).first(); if (!dr) return E('부서를 찾을 수 없습니다. 조직도에 있는 부서를 입력해 주세요.');
    if (!aclCan(G0, u, 3, { id: '', dept: dr.nm, hq: dr.hq })) return E('이 부서의 입사를 등록할 권한이 없습니다.', 403);
    let eno = str(b.eno, 20); if (eno) { if (await db.prepare(`SELECT 1 AS x FROM hr_emp WHERE eno=?`).bind(eno).first()) return E('이미 쓰는 사번입니다.'); }
    else { const r = await db.prepare(`SELECT MAX(CAST(eno AS INTEGER)) AS n FROM hr_emp WHERE eno<>'' AND eno NOT GLOB '*[^0-9]*'`).first(), y = +jd.slice(0, 4); eno = String(r && r.n != null ? r.n + 1 : y * 1000 + 1);   /* W511-02: 0도 숫자 사번 */ }   // W510-06: 숫자 사번이 있으면 이어서, 없을 때만 입사 연도×1000+1
    let rank = '', types = []; if (job === 'fc' || job === 'cc') { rank = str(b.rank, 4); if (!CR_RANK[job].includes(rank)) return E('승무원 등급을 골라 주세요.'); types = Array.isArray(b.types) ? [...new Set(b.types.map(y => str(y, 6).toUpperCase()).filter(y => /^[A-Z0-9]{2,6}$/.test(y)))].slice(0, 10) : []; if (job === 'fc' && !types.length) return E('운항승무원은 기종 자격을 한 가지 이상 입력해 주세요.'); }
    const lid = await nextLid(db), tmp = tmpPw(), P = await setPw(tmp), id = rid('u'), t = now(), ttl = str(b.ttl, 30), part = orgNm(str(b.part, 40)), base = str(b.base, 4).toUpperCase(), stn = stnsOf({ stn: str(b.stn, 40) }).join(',');
    const st = [db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, role, pw_salt, pw_hash, pw_iter, must_change, ct, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`).bind(id, lid, nm, dr.nm, dr.hq || '', part, ttl, stn, role, P.salt, P.hash, P.iter, t, t),
      db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, job, grade, base, st, u) VALUES(?,?,?,?,?,?,?,'on',?)`).bind(id, eno, jd, et, job, ttl, base, t),
      db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,'join',?,?,?,1,?,?)`).bind(rid('mv'), id, jd, JSON.stringify({ dept: dr.nm, part, ttl, job }), str(b.note, 200) || '입사', u.id, t, t), bump(db)];
    if (rank) st.push(db.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,?,?)`).bind(id, rank, JSON.stringify(types), t));
    try { await db.batch(st); } catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return E('같은 ID나 사번이 방금 등록되었습니다. 다시 시도해 주세요.', 409); throw e; }
    await audit(R, 'user_new', lid); await audit(R, 'hr_join', `${lid} ${eno} ${jd}`); await sysMsg(db, 'd:' + dr.nm, `새 식구: ${nm}${ttl ? '(' + ttl + ')' : ''}님이 ${jd}자로 ${dr.nm}에 입사합니다.`);
    return J({ ok: true, id, lid, tmp, eno });
  }
  if (p[1] === 'joins' && m === 'POST') {   /* 3.51.7 직원 일괄 등록(엑셀 · CSV) — hr 3, 한 번에 100명. 계정은 로그인 정보 없이 만들고(사용자 · 권한에서 임시 비밀번호 발급), 인사 카드 · 입사 발령 · 승무원 명부를 함께. 한 줄이라도 틀리면 아무것도 저장하지 않음 */
    const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) return E('등록할 줄이 없습니다.'); if (rows.length > 100) return E('한 번에 100명까지 보낼 수 있습니다.');   /* W517-04: 자르지 않고 거절 */
    /* W517-01 · 02: 이미 등록된 사람(이름 · 부서 · 입사일이 같고, 사번을 적었으면 사번도 같음)은 건너뜀 — 응답이 끊긴 뒤 다시 누르거나 고친 파일을 다시 올려도 두 번 들어가지 않음 */
    const NMS = [...new Set(rows.map(x => str(x && x.nm, 40)).filter(Boolean))], OLD = new Map(); for (let i = 0; i < NMS.length; i += 90) { const part = NMS.slice(i, i + 90); ((await db.prepare(`SELECT u.nm, u.dept, e.join_d, e.eno FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND u.nm IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(r => { const k = r.nm + '|' + r.dept + '|' + r.join_d; (OLD.get(k) || OLD.set(k, []).get(k)).push(r.eno); }); }
    const skip = [], INB = new Map();
    const DP = new Map(((await db.prepare(`SELECT nm, hq FROM depts WHERE del=0`).all()).results || []).map(x => [x.nm, x])), ENO = new Set(), bad = [], st = [], t = now(), done = [];
    const mx = await db.prepare(`SELECT MAX(CAST(eno AS INTEGER)) AS n FROM hr_emp WHERE eno<>'' AND eno NOT GLOB '*[^0-9]*'`).first(); let nx = mx && mx.n != null ? mx.n + 1 : 0;
    const want = rows.map(x => str(x && x.eno, 20)).filter(Boolean); if (want.length) for (let i = 0; i < want.length; i += 90) { const part = want.slice(i, i + 90); ((await db.prepare(`SELECT eno FROM hr_emp WHERE eno IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(r => ENO.add(r.eno)); }
    rows.forEach((x, i) => { x = x || {}; const nm = str(x.nm, 40), dr = DP.get(orgNm(str(x.dept, 40))), jd = String(x.join_d == null ? '' : x.join_d), job = x.job ? x.job : 'gen', et = x.etype ? x.etype : 'reg';
      if (!nm) return bad.push([i, '이름이 없습니다.']); if (!dr) return bad.push([i, `부서 「${str(x.dept, 40)}」를 조직도에서 찾을 수 없습니다.`]); if (jd.length !== 10 || !dOk(jd)) return bad.push([i, '입사일은 YYYY-MM-DD로 입력해 주세요.']);   /* W517-08: 뒤에 붙은 글자도 거절 */
      if (!HR_JOB.includes(job)) return bad.push([i, '직군 값이 올바르지 않습니다.']); if (!HR_ETYPE.includes(et) || !et) return bad.push([i, '고용 형태 값이 올바르지 않습니다.']);   /* W517-03: 틀린 값은 기본값으로 바꾸지 않고 거절 */
      { const kk = nm + '|' + dr.nm + '|' + jd, e0 = str(x.eno, 20), pv = INB.get(kk) || []; if (pv.some(y => !(y && e0 && y !== e0))) return bad.push([i, '같은 직원이 이 묶음에 두 번 있습니다(사번이 서로 다를 때만 다른 사람).']); pv.push(e0); INB.set(kk, pv); }   /* W519-01 · W522-05: 기존 직원과 비교해 건너뛰기 전에 묶음 안 중복부터 */
      { const ex = OLD.get(nm + '|' + dr.nm + '|' + jd), e0 = str(x.eno, 20); if (ex && (!e0 || ex.includes(e0))) return skip.push({ i, nm, eno: e0 || ex[0] }); }
      if (!aclCan(G0, u, 3, { id: '', dept: dr.nm, hq: dr.hq })) return bad.push([i, '이 부서의 입사를 등록할 권한이 없습니다.']);
      let eno = str(x.eno, 20); if (eno) { if (ENO.has(eno)) return bad.push([i, `사번 ${eno}은(는) 이미 쓰고 있습니다.`]); } else { if (!nx) nx = +jd.slice(0, 4) * 1000 + 1; while (ENO.has(String(nx))) nx++; eno = String(nx++); } ENO.add(eno);
      let rank = '', types = []; if (job === 'fc' || job === 'cc') { rank = str(x.rank, 4); if (!CR_RANK[job].includes(rank)) return bad.push([i, '승무원 등급이 올바르지 않습니다(운항: CAP · FO, 객실: PUR · CC).']); types = Array.isArray(x.types) ? [...new Set(x.types.map(y => str(y, 6).toUpperCase()).filter(y => /^[A-Z0-9]{2,6}$/.test(y)))].slice(0, 10) : []; if (job === 'fc' && !types.length) return bad.push([i, '운항승무원은 기종 자격이 필요합니다.']); }
      const id = rid('u'), ttl = str(x.ttl, 30), part = orgNm(str(x.part, 40)), base = str(x.base, 4).toUpperCase();
      st.push(db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, role, ct, u) VALUES(?,NULL,?,?,?,?,?,'','E',?,?)`).bind(id, nm, dr.nm, dr.hq || '', part, ttl, t, t),
        db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, job, grade, base, st, u) VALUES(?,?,?,?,?,?,?,'on',?)`).bind(id, eno, jd, et, job, ttl, base, t),
        db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,'join',?,'일괄 등록',?,1,?,?)`).bind(rid('mv'), id, jd, JSON.stringify({ dept: dr.nm, part, ttl, job }), u.id, t, t));
      if (rank) st.push(db.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,?,?)`).bind(id, rank, JSON.stringify(types), t));
      done.push({ i, nm, eno }); });
    if (bad.length) return J({ ok: false, err: `틀린 줄이 ${bad.length}개 있어 이 묶음은 저장하지 않았습니다.`, bad }, 400);
    if (!st.length) return J({ ok: true, n: 0, rows: [], skip });
    try { await db.batch(st.concat([bump(db)])); } catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return E('같은 사번이 방금 등록되었습니다. 다시 시도해 주세요.', 409); throw e; }
    await audit(R, 'hr_joins', `${done.length}명 ${done[0].eno} ~ ${done[done.length - 1].eno}`); return J({ ok: true, n: done.length, rows: done, skip });
  }
  if (p[1] === 'moves' && !p[2] && m === 'POST') {   // 발령 만들기 — hr 3
    const x = await tgt(str(b.uid, 40)); if (!x || x.del || !aclCan(G0, u, 3, x)) return NF();
    const d = str(b.d, 10), kind = str(b.kind, 8), td = await today(db); if (!dOk(d)) return E('효력일은 YYYY-MM-DD로 입력해 주세요.'); if (!HR_KIND.includes(kind)) return E('발령 종류가 올바르지 않습니다.');
    if (d < '2000-01-01' || d > new Date(now() + 3 * 366 * 864e5).toISOString().slice(0, 10)) return E('효력일이 범위를 벗어났습니다.');
    if (kind === 'fix' && d > td) return E('정정은 오늘까지의 날짜로만 올릴 수 있습니다.');
    if (kind === 'out') { if (x.mk) return E('메이커 계정은 퇴직 발령을 올릴 수 없습니다. 메이커 지정을 먼저 풀어 주세요.'); if (x.id === u.id) return E('본인의 퇴직 발령은 다른 담당자가 올려야 합니다.');
      if (x.role === 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자는 퇴직 발령을 올릴 수 없습니다.'); } }
    const c = await hrChg(db, kind, b.chg); if (typeof c === 'string') return E(c);
    /* 이미 반영된 더 뒤 날짜의 발령이 있으면, 앞 날짜 발령을 지금 반영해 최신 값을 덮지 않게 막음(정정은 지금 값 자체를 고치는 것이라 예외) */
    if (kind === 'disc' && c.d2 && c.d2 < d) return E('정직이 끝나는 날은 시작일과 같거나 뒤여야 합니다.');
    if (kind === 'disp' && c.d2 && c.d2 < d) return E('파견 종료일은 시작일과 같거나 뒤여야 합니다.');
    if (kind === 'leave' && c.d2 && c.d2 <= d) return E('복직 예정일은 휴직일 뒤여야 합니다.');   // W510-07
    if (kind !== 'fix' && kind !== 'disc' && kind !== 'disp') { const later = await db.prepare(`SELECT d FROM hr_moves WHERE uid=? AND applied=1 AND d>? ORDER BY d DESC LIMIT 1`).bind(x.id, d).first(); if (later) return E(`${later.d}자로 이미 반영된 발령이 있습니다. 그보다 앞 날짜의 내용은 「정정」으로 업로드해 주세요.`, 409); }
    const id = rid('mv'), t = now(), apv = b.apv ? 1 : 0;   // 3.62.0 apv = 발령 품의(결재 끝난 뒤 반영 — applied -1 = 결재 대기)
    await db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, doc, by_uid, applied, t) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id, x.id, d, kind, JSON.stringify(c), str(b.note, 200), apv ? '' : str(b.doc, 40), u.id, apv ? -1 : 0, t).run();
    await audit(R, 'hr_move_new', `${kind} ${x.lid} ${d}${apv ? ' (품의)' : ''}`); let applied = apv ? -1 : 0; if (!apv && d <= td) { const r = await hrDue(R, x.id); applied = r.n ? 1 : 0; }
    const mv = await db.prepare(`SELECT * FROM hr_moves WHERE id=?`).bind(id).first(); return J({ ok: true, id, applied: mv ? mv.applied : applied });
  }
  if (p[1] === 'moves' && p[2] && p[3] === 'del' && m === 'POST') {   // 아직 반영 전인 발령만 취소 — 지우는 문장의 조건으로 확인(그 사이 반영됐으면 409)
    const mv = await db.prepare(`SELECT * FROM hr_moves WHERE id=?`).bind(p[2]).first(), x = mv ? await tgt(mv.uid) : null; if (!mv || !x || !aclCan(G0, u, 3, x)) return NF();
    if (mv.doc && (await db.prepare(`SELECT 1 AS x FROM apv_docs WHERE id=? AND st='run'`).bind(mv.doc).first())) return E('결재가 진행 중인 품의가 있습니다. 결재 문서를 회수한 뒤 발령을 취소해 주세요.', 409);   // W528-09
    const r = await db.prepare(`DELETE FROM hr_moves WHERE id=? AND applied<>1 AND NOT EXISTS (SELECT 1 FROM apv_docs a WHERE a.id=hr_moves.doc AND hr_moves.doc<>'' AND a.st='run')`).bind(mv.id).run(); if (!r.meta || !r.meta.changes) return E('이미 반영된 발령이거나 결재가 진행 중인 발령은 취소할 수 없습니다.', 409);
    await audit(R, 'hr_move_del', `${mv.kind} ${x.lid} ${mv.d}`); return J({ ok: true });
  }
  return NF();
}
/* ── 판 10: 근무 기록(wk_duties) · 달 마감(wk_close · wk_month) · 결재 연결(휴가) ──
   모든 직군의 근무 한 줄 = wk_duties. 줄마다 쓰는 곳이 하나(src): crew 승무원 스케줄 · shift 지점 근무표 · att 출퇴근 · apv 결재(휴가). 남의 줄은 고치지 못함.
   달(ym)은 근무가 시작한 날의 회사 기준 달. 마감된 달은 쓰기 문장의 조건으로 막음(마감과 쓰기가 겹쳐도 마감 뒤에는 들어가지 않음). 마감 때 사람별 집계(wk_month)를 굳힘 — 급여는 이것만 읽음.
   휴가 결재가 끝나면 휴가 줄이 저절로 생김(문서 번호가 키 — 두 번 생기지 않음). 이미 마감된 달이면 줄은 넣되 late = 1로 표시(집계는 그대로 — 인사 담당이 다시 열지 판단).
   권한: 보기 = 본인 · att 2 · crew 2(범위), 쓰기 = crew 줄은 crew 3, shift · att 줄은 att 3, 마감 · 다시 열기 = att 4(전사) */
const WK_KIND = ['flt', 'dh', 'gnd', 'trn', 'asb', 'hsb', 'off', 'lv', 'sh'], WK_WORK = `'flt','dh','gnd','trn','asb','sh'`, WK_SRC = { crew: 'crew', shift: 'att', att: 'att' }, WK_ST = ['plan', 'pub', 'done', 'cancel'];
const ymOk = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || ''), ymOf = (ms, tz) => new Date(ms + tz * 3600e3).toISOString().slice(0, 7), WK_OPEN = `NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=? AND c.st='closed')`;
const wkRow = r => ({ id: r.id, uid: r.uid, kind: r.kind, s: r.s, e: r.e, as: r.as_t || 0, ae: r.ae_t || 0, ft: r.ft, aft: r.aft, ot: r.ot, night: r.night, hol: r.hol, days: r.days, legs: jp(r.legs, []), comp: r.comp || '', restCls: r.rest_cls || 0, ccExtra: r.cc_extra || 0, acType: r.ac_type || '', src: r.src, ref: r.ref || '', st: r.st, ym: r.ym, late: r.late ? 1 : 0, note: r.note || '', pos: r.pos || '', ack: r.ack_t ? 1 : 0, ovr: r.ovr || '' });
/* 근무 한 줄 검사 → 저장할 값. 구간(legs)의 승무시간 합(ft · 실적 aft)은 서버가 계산(편승 dh 구간 제외) */
function wkParse(x, tz) {
  const int = v => Number.isFinite(Number(v)) ? Math.floor(Number(v)) : NaN, kind = str(x.kind, 4), s = int(x.s), e = int(x.e); if (!WK_KIND.includes(kind)) return '근무 종류가 올바르지 않습니다.';
  if (!(s > 946684800000) || !(e > s) || e - s > 40 * 864e5 || s > now() + 800 * 864e5) return '시작 · 끝 시각이 올바르지 않습니다.';
  const as = x.as ? int(x.as) : 0, ae = x.ae ? int(x.ae) : 0; if ((as || ae) && !(as > 0 && ae > as && ae - as <= 40 * 864e5)) return '실적 시각이 올바르지 않습니다.';
  const L = []; let ft = 0, aft = 0;
  if (Array.isArray(x.legs) && x.legs.length > 12) return '구간은 한 근무에 12개까지 넣을 수 있습니다.';   // W472-02: 넘치는 구간을 몰래 버리지 않음
  for (const l of (Array.isArray(x.legs) ? x.legs : [])) { const dep = int(l.dep), arr = int(l.arr), ad = l.adep ? int(l.adep) : 0, aa = l.aarr ? int(l.aarr) : 0, from = str(l.from, 4).toUpperCase(), to = str(l.to, 4).toUpperCase();
    if (!(arr > dep) || dep < s - 864e5 || arr > e + 864e5 || !/^[A-Z]{3,4}$/.test(from) || !/^[A-Z]{3,4}$/.test(to) || ((ad || aa) && !(aa > ad && ad > 0))) return '구간(편 · 출발 · 도착)이 올바르지 않습니다.';
    const lk = typeof l.k === 'string' && /^[A-Z0-9]{2,8}\|\d{4}-\d{2}-\d{2}\|[A-Z]{3,4}$/.test(l.k) ? l.k : '';   // 판 23: 바차트 편 키(편명|날짜|출발지) — 바차트와 맞춰 보는 데 씀
    L.push(Object.assign({ fl: str(l.fl, 8), dep, arr, from, to, dh: l.dh ? 1 : 0, adep: ad, aarr: aa }, lk ? { k: lk } : {}, l.dh && ['own', 'oal', 'gnd'].includes(l.pm) ? { pm: l.pm } : {}, !l.dh && l.fer ? Object.assign({ fer: 1, fp: ['gen', 'rep', 'sub', 'mxi', 'mxo', 'tst'].includes(l.fp) ? l.fp : 'gen' }, l.fcc ? { fcc: 1 } : {}) : {}));   /* W546-07: 객실 동반(fcc)도 구간마다 저장 — 바차트 변경 비교용 */   /* 12/18: 페리 구간(fer · 목적 fp) · 이동 구간 수단(pm: 자사 편승 · 타사 편승 · 지상 이동) */ if (!l.dh) { ft += arr - dep; if (ad && aa) aft += aa - ad; } }
  if (kind !== 'flt' && kind !== 'dh' && L.length) return '구간은 비행 · 편승 근무에만 입력할 수 있습니다.';
  const mins = v => { const n = v == null ? 0 : int(v); return n >= 0 && n <= 60000 ? n : NaN; }, ot = mins(x.ot), night = mins(x.night), hol = mins(x.hol); if ([ot, night, hol].some(Number.isNaN)) return '연장 · 야간 · 휴일 시간(분)이 올바르지 않습니다.';
  const days = kind === 'lv' ? Number(x.days) : 0; if (kind === 'lv' && !(days > 0 && days <= 60 && Math.round(days * 2) === days * 2)) return '휴가 일수는 0.5 단위로 입력해 주세요.';
  const st = x.st == null ? 'plan' : str(x.st, 6); if (!WK_ST.includes(st)) return '상태가 올바르지 않습니다.';
  return { kind, s, e, as, ae, ft, aft, ot, night, hol, days, legs: L.length ? JSON.stringify(L) : '', comp: /^[A-Z0-9]{0,8}$/.test(x.comp || '') ? x.comp || '' : '', rest_cls: [1, 2, 3].includes(x.restCls) ? x.restCls : 0, cc_extra: [0, 1, 2, 3].includes(x.ccExtra) ? x.ccExtra : 0, ac_type: str(x.acType, 6).toUpperCase(), st, ym: ymOf(s, tz), note: str(x.note, 120) };
}
/* 휴가 결재가 끝난 문서 → 휴가 줄 한 건(문서 번호가 키라 몇 번 불러도 하나). 반차는 0.5일, 그 밖에는 시작 ~ 종료일의 달력 일수 */
async function wkLeaveFromApv(R, d) {
  if (!d || d.st !== 'done' || !(d.form === 'f_leave' || (jp(d.spec, {}) || {}).link === 'leave')) return false; const b = jp(d.body, {}) || {}; if (!dOk(b.from) || !dOk(b.to) || b.to < b.from) return false;
  const db = R.db, tz = await coTz(db), s = Date.parse(b.from + 'T00:00:00Z') - tz * 3600e3, e = Date.parse(b.to + 'T00:00:00Z') - tz * 3600e3 + 864e5, half = /반차/.test(String(b.kind || '')) && b.from === b.to, days = half ? 0.5 : Math.round((e - s) / 864e5), ym = ymOf(s, tz), t = now();
  if (!(days > 0 && days <= 60)) return false;
  const id=rid('wd'), st=[];
  st.push(db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, late, note, by_uid, t, u) SELECT ?,?,'lv',?,?,?,'apv',?,'done',?,(SELECT COUNT(*) FROM wk_close c WHERE c.ym=? AND c.st='closed'),?,?,?,? WHERE EXISTS (SELECT 1 FROM apv_docs x WHERE x.id=? AND x.st='done') ON CONFLICT DO NOTHING`).bind(id, d.by_uid, s, e, days, d.id, ym, ym, String(b.kind || '휴가').slice(0, 20), 'sys', t, t, d.id));
  const cond={sql:'EXISTS(SELECT 1 FROM wk_duties WHERE id=?)',bind:[id]};
  st.push(db.prepare(`INSERT INTO audit(t,uid,act,tgt,ip_h,ua)
    SELECT ?,'sys','wk_leave',?,?,? WHERE ${cond.sql}`).bind(t,`${d.dno} ${b.from}~${b.to} ${days}`,R.ip,R.ua,id));
  await wkLeaveClash(R,{uid:d.by_uid,s,e},st,cond);
  return !!(await db.batch(st))[0].meta.changes;
}
/* 판 14: 휴가 취소 결재가 끝나면 그 휴가 줄을 취소로 바꿈(이미 마감된 달이면 late = 1로 표시해 인사 담당이 알게 함). 몇 번 불러도 한 번만 */
async function wkLeaveCancelFromApv(R, d) {
  if (!d || d.st !== 'done' || (jp(d.spec, {}) || {}).link !== 'leave_cancel') return false; const rel = (jp(d.extra, {}) || {}).rel || []; if (rel.length !== 1) return false; const t = now();
  const r = await R.db.prepare(`UPDATE wk_duties SET st='cancel', u=?, late=CASE WHEN EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed') THEN 1 ELSE late END WHERE src='apv' AND ref=? AND uid=? AND st<>'cancel' AND EXISTS (SELECT 1 FROM apv_docs x WHERE x.id=? AND x.st='done')`).bind(t, rel[0], d.by_uid, d.id).run();
  if (r.meta && r.meta.changes) { await audit(R, 'wk_leave_cancel', `${d.dno} → ${rel[0]}`, 'sys'); return true; } return false;
}
/* 판 14: 휴가가 승인됐는데 그 기간에 공지된 승무 근무가 있으면 전사 스케줄 담당(crew 3 이상)에게 알림 — 점검표(crew/check)에도 같은 겹침이 나옴 */
async function wkLeaveClash(R,lv,st,cond) {
    const db=R.db,n = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE uid=? AND src='crew' AND st='pub' AND e>? AND s<?`).bind(lv.uid, lv.s, lv.e).first()).n; if (!n) return;
    const w = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(lv.uid).first(), to = ((await db.prepare(`SELECT a.who FROM acl a JOIN users x ON x.id=a.who AND x.del=0 AND x.bot=0 WHERE a.sys='crew' AND a.lvl>=3 AND a.wk='u' AND a.scope='all' LIMIT 20`).all()).results || []).map(x => x.who);
    fanPlan(R,st,to.map(uid => ({ uid,cond, k: 'crew', ttl: `[휴가와 근무 겹침] ${w ? w.nm : ''}님`, ln: [`승인된 휴가 기간에 확정된 근무 ${n}건이 있습니다.`, '규정 점검에서 확인하고 배정을 조정해 주세요.'] })));
}
async function wkApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body, q = R.url.searchParams, GA = await aclOf(db, u, 'att'), GC = await aclOf(db, u, 'crew'), tz = await coTz(db);
  const seeU = x => x.id === u.id || aclCan(GA, u, 2, x) || aclCan(GC, u, 2, x), users = async () => (await db.prepare(`SELECT id, nm, dept, hq FROM users WHERE bot=0 OR demo=1`).all()).results || [];
  if (p[1] === 'leave' && m === 'GET') {   // 판 18: 연차 현황 — 입사일 기준 연차 연도. 1년 미만: 다 채운 달마다 1일(최대 11일), 1년 이상: 15일 + 3년차부터 2년마다 1일(최대 25일). 연차 · 반차만 차감
    const x = await db.prepare(`SELECT id, nm, dept, hq FROM users WHERE id=? AND (bot=0 OR demo=1)`).bind(q.get('uid') || u.id).first(); if (!x || !(x.id === u.id || aclCan(GA, u, 2, x))) return NF();
    const e = await db.prepare(`SELECT join_d FROM hr_emp WHERE uid=?`).bind(x.id).first(), jd = e && e.join_d; if (!jd || !dOk(jd)) return J({ ok: true, none: 1 });
    const td = await today(db), [jy, jm, jdd] = jd.split('-').map(Number), [ty, tm, tdd] = td.split('-').map(Number); let mon = (ty - jy) * 12 + tm - jm; if (tdd < Math.min(jdd, new Date(Date.UTC(ty, tm, 0)).getUTCDate())) mon--;   // W461-07 남은 부분: 평년 2월 28일이 2월 29일 입사자의 기념일 if (mon < 0) return J({ ok: true, none: 1 });
    const yrs = Math.floor(mon / 12), pad = n => String(n).padStart(2, '0'), ann = k => { const y = jy + k, last = new Date(Date.UTC(y, jm, 0)).getUTCDate(); return `${y}-${pad(jm)}-${pad(Math.min(jdd, last))}`; }, from = yrs < 1 ? jd : ann(yrs), to = ann(yrs + 1);   // W461-07: 2월 29일 입사자는 평년에 2월 28일
    const grant = yrs < 1 ? Math.min(11, mon) : Math.min(25, 15 + Math.floor((yrs - 1) / 2)), ms = d => Date.parse(d + 'T00:00:00Z') - tz * 3600e3, t = now();
    const F = ms(from), T = ms(to), rows = (await db.prepare(`SELECT id, s, e, days, note, ref, st FROM wk_duties WHERE uid=? AND kind='lv' AND st<>'cancel' AND s<? AND e>? ORDER BY s`).bind(x.id, T, F).all()).results || [];
    let used = 0, plan = 0; const L = rows.map(r => { const ded = /연차|반차/.test(r.note || '') ? 1 : 0, span = Math.max(1, Math.round((r.e - r.s) / 864e5)), inP = r.days < 1 ? (r.s >= F && r.s < T ? r.days : 0) : Math.round((Math.min(r.e, T) - Math.max(r.s, F)) / 864e5) * (r.days / span);   // W461-04: 기념일을 걸친 휴가는 연차 연도별로 나눠 셈
      const dd = Math.round(inP * 100) / 100; if (ded && dd > 0) { if (r.s < t) used += dd; else plan += dd; } return { s: r.s, e: r.e, days: dd, note: r.note || '', ref: r.ref || '', ded }; }).filter(r => r.days > 0);
    return J({ ok: true, uid: x.id, join_d: jd, yrs, mon, from, to, grant, used, plan, left: grant - used - plan, rows: L });
  }
  if (p[1] === 'duties' && !p[2] && m === 'GET') {   // 기간 · 사람으로 읽기 — 볼 수 있는 사람의 줄만
    const from = Number(q.get('from')), to = Number(q.get('to')), one = q.get('uid') || ''; if (!(from > 0 && to > from && to - from <= 400 * 864e5)) return E('기간(from · to)을 400일 안에서 지정해 주세요.');
    const ok = new Set((await users()).filter(seeU).map(x => x.id)); if (one && !ok.has(one)) return NF();
    const rows = (await db.prepare(`SELECT * FROM wk_duties WHERE e>? AND s<?${one ? ' AND uid=?' : ''} ORDER BY s LIMIT 5000`).bind(...(one ? [from, to, one] : [from, to])).all()).results || [];
    const plan = new Set((await users()).filter(x => aclCan(GC, u, 2, x) || aclCan(GA, u, 2, x)).map(x => x.id));   // 판 11: 짜는 중인 승무원 근무(plan)는 스케줄을 볼 권한이 있는 사람에게만 — 본인에게는 공지된 뒤부터
    return J({ ok: true, rows: rows.filter(r => ok.has(r.uid) && !(r.src === 'crew' && r.st === 'plan' && !plan.has(r.uid))).map(wkRow) });
  }
  /* 3.76.0 근무표(시프트) → 근태: 확정한 지점 근무표의 그달 근무를 사람마다 통째로 바꿔 넣음(src 'shift' · ref 'sf:지점'). 사람 찾기 = 사번(hr_emp.eno) → 없으면 같은 이름이 한 명일 때. 근태 3 권한이 있는 사람만, 마감된 달은 409.
     ot · night · hol(분)은 근무표 규칙(1일 · 1주 소정, 야간 시각, 법정휴일 · 공휴일)으로 화면에서 계산한 값. 휴가(연차)는 결재에서 오므로 넣지 않음 */
  if (p[1] === 'shift' && m === 'POST') { const ym = str(b.ym, 7), stn = str(b.stn, 8), L = Array.isArray(b.rows) ? b.rows : null; if (!ymOk(ym) || !/^[A-Z0-9]{3,4}$/.test(stn)) return E('달 · 지점이 올바르지 않습니다.'); if (!L || !L.length) return E('보낼 직원이 없습니다.'); if (L.length > 40) return E('한 번에 40명까지 보낼 수 있습니다.', 413);
    if (await db.prepare(`SELECT 1 FROM wk_close WHERE ym=? AND st='closed'`).bind(ym).first()) return E(`${ym} 근태가 마감되어 보낼 수 없습니다. 근태 마감을 다시 연 뒤 보내 주세요.`, 409);
    const UA = (await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, COALESCE(e.eno, '') AS eno FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo IN (1,2))`).all()).results || [], byNo = new Map(), byNm = new Map(); UA.forEach(x => { if (x.eno) byNo.set(x.eno, x); byNm.set(x.nm, byNm.has(x.nm) ? null : x); });
    const y = +ym.slice(0, 4), mo = +ym.slice(5), m0 = Date.UTC(y, mo - 1, 1) - 2 * 864e5, m1 = Date.UTC(y, mo, 1) + 2 * 864e5, KIND = { W: 'sh', T: 'trn', S: 'asb' }, st = [], res = { sent: [], miss: [], deny: [], bad: [] }, t = now(), seen = new Set();
    for (const r of L) { const no = str(r && r.no, 20), nm = str(r && r.nm, 40), x = (no && byNo.get(no)) || (nm && byNm.get(nm)) || null; if (!x) { res.miss.push(nm || no); continue; } if (seen.has(x.id)) { res.bad.push(`${nm}: 같은 직원이 두 번`); continue; } seen.add(x.id); if (!aclCan(GA, u, 3, x)) { res.deny.push(x.nm); continue; }
      const D = Array.isArray(r.days) ? r.days : []; if (D.length > 62) { res.bad.push(`${nm}: 근무가 너무 많음`); continue; } const V = []; let er = '';
      for (const d of D) { const s0 = Number(d && d.s), e0 = Number(d && d.e), k = KIND[d && d.k], mm = v => Number.isInteger(v) && v >= 0 && v <= 1440; if (!k || !Number.isInteger(s0) || !Number.isInteger(e0) || !(e0 > s0) || e0 - s0 > 24 * 3600e3 || s0 < m0 || s0 > m1 || ![d.ot, d.night, d.hol].every(mm)) { er = '근무 시각 · 분이 올바르지 않음'; break; }
        V.push([rid('wd'), x.id, k, s0, e0, d.ot, d.night, d.hol, 'shift', 'sf:' + stn, 'pub', ym, str(d.c, 8), u.id, t, t]); }
      if (er) { res.bad.push(`${nm}: ${er}`); continue; }
      st.push(db.prepare(`DELETE FROM wk_duties WHERE src='shift' AND ref=? AND uid=? AND ym=?`).bind('sf:' + stn, x.id, ym)); for (let i = 0; i < V.length; i += 6) { const G6 = V.slice(i, i + 6); st.push(db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ot, night, hol, src, ref, st, ym, note, by_uid, t, u) VALUES ${G6.map(() => '(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').join(',')}`).bind(...G6.flat())); }
      res.sent.push({ nm: x.nm, n: V.length }); }
    if (st.length) { try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM wk_close WHERE ym=? AND st='closed')`, ym)].concat(st, [bump(db)])); } catch (e) { if (crRace(e)) return E(`그 사이 ${ym} 근태가 마감되었습니다.`, 409); throw e; } await audit(R, 'wk_shift', `${stn} ${ym} ${res.sent.length}명`); }
    return J(Object.assign({ ok: true }, res)); }
  if (p[1] === 'duties' && !p[2] && m === 'POST') {   // 여러 줄 넣기 · 고치기(id가 있으면 고침). 같은 src의 줄만, 그 사람에 대한 쓰기 권한이 있을 때만, 마감되지 않은 달만
    const src = str(b.src, 6), sys = WK_SRC[src]; if (!sys) return E('쓰는 곳(src)이 올바르지 않습니다.'); const G1 = sys === 'crew' ? GC : GA, rows = Array.isArray(b.rows) ? b.rows.slice(0, 200) : []; if (!rows.length) return E('넣을 줄이 없습니다.');
    const U = {}; (await users()).forEach(x => U[x.id] = x); const st = [], ids = [], t = now(), bad = [];
    for (let i = 0; i < rows.length; i++) { const x = rows[i] || {}, tu = U[str(x.uid, 40)]; if (!tu || !aclCan(G1, u, 3, tu)) { bad.push([i, '그 사람의 근무를 쓸 권한이 없습니다.']); continue; }
      const v = wkParse(x, tz); if (typeof v === 'string') { bad.push([i, v]); continue; } if (v.kind === 'lv' && src !== 'att') { bad.push([i, '휴가는 결재 또는 근태 화면에서 신청합니다.']); continue; }
      const id = str(x.id, 40), C = ['kind', 's', 'e', 'as_t', 'ae_t', 'ft', 'aft', 'ot', 'night', 'hol', 'days', 'legs', 'comp', 'rest_cls', 'cc_extra', 'ac_type', 'st', 'ym', 'note'], V = [v.kind, v.s, v.e, v.as, v.ae, v.ft, v.aft, v.ot, v.night, v.hol, v.days, v.legs, v.comp, v.rest_cls, v.cc_extra, v.ac_type, v.st, v.ym, v.note];
      if (id) { st.push(db.prepare(`UPDATE wk_duties SET ${C.map(c => c + '=?').join(', ')}, u=? WHERE id=? AND uid=? AND src=? AND ref='' AND ${WK_OPEN} AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(...V, t, id, tu.id, src, v.ym)); ids.push(id); }   // 옮겨 갈 달 · 지금 있는 달 둘 다 열려 있어야 함
      else { const nid = rid('wd'); st.push(db.prepare(`INSERT INTO wk_duties(id, uid, ${C.join(', ')}, src, by_uid, t, u) SELECT ?,?,${C.map(() => '?').join(',')},?,?,?,? WHERE ${WK_OPEN}`).bind(nid, tu.id, ...V, src, u.id, t, t, v.ym)); ids.push(nid); } }
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad }, 400);
    st.push(bump(db)); const rs = await db.batch(st), miss = ids.filter((id, i) => !(rs[i] && rs[i].meta && rs[i].meta.changes));
    await audit(R, 'wk_put', `${src} ${ids.length - miss.length}/${ids.length}`); return J({ ok: true, ids: ids.filter(id => !miss.includes(id)), skipped: miss });   // skipped: 마감된 달이거나 그 사이 지워진 줄
  }
  if (p[1] === 'duties' && p[2] === 'del' && m === 'POST') {
    const src = str(b.src, 6), sys = WK_SRC[src]; if (!sys) return E('쓰는 곳(src)이 올바르지 않습니다.'); const G1 = sys === 'crew' ? GC : GA, ids = (Array.isArray(b.ids) ? b.ids : []).map(x => str(x, 40)).filter(Boolean).slice(0, 200); if (!ids.length) return E('지울 줄이 없습니다.');
    const U = {}; (await users()).forEach(x => U[x.id] = x); const rows = (await db.prepare(`SELECT id, uid FROM wk_duties WHERE src=? AND id IN (${ids.map(() => '?').join(',')})`).bind(src, ...ids).all()).results || [];
    if (rows.some(r => !U[r.uid] || !aclCan(G1, u, 3, U[r.uid]))) return NF();
    const rs = await db.batch(rows.map(r => db.prepare(`DELETE FROM wk_duties WHERE id=? AND src=? AND ref='' AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(r.id, src)).concat([bump(db)]));
    const n = rows.filter((r, i) => rs[i] && rs[i].meta && rs[i].meta.changes).length; await audit(R, 'wk_del', `${src} ${n}/${ids.length}`); return J({ ok: true, n });
  }
  if (p[1] === 'close' && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT ym, st, by_uid, t, n FROM wk_close ORDER BY ym DESC LIMIT 60`).all()).results || []).map(r => ({ ym: r.ym, st: r.st, by: r.by_uid, t: r.t, n: r.n })) });
  if ((p[1] === 'close' || p[1] === 'reopen') && m === 'POST') {   // 마감 · 다시 열기 — att 4(전사)
    if (!aclAll(GA, 4)) return NF(); const ym = str(b.ym, 7), t = now(); if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.'); if (p[1] === 'close' && ym >= ymOf(t, tz)) return E('아직 끝나지 않은 달은 마감할 수 없습니다.');
    if (p[1] === 'reopen') { const r = await db.prepare(`UPDATE wk_close SET st='open', by_uid=?, t=? WHERE ym=? AND st='closed' AND NOT EXISTS (SELECT 1 FROM pay_runs p WHERE p.ym=wk_close.ym AND p.kind NOT IN ('bon','nen') AND p.st IN ('req','done','open'))`).bind(u.id, t, ym).run();   // 판 13: 급여가 확정 요청 · 확정된 달은 다시 열 수 없음(명세서의 근거가 바뀌지 않게)
      if (!r.meta || !r.meta.changes) return E((await db.prepare(`SELECT 1 AS x FROM pay_runs WHERE ym=? AND st IN ('req','done','open')`).bind(ym).first()) ? '급여가 확정 요청 · 확정된 달은 다시 열 수 없습니다. 급여 쪽에서 정정 작업으로 처리해 주세요.' : '마감된 달이 아닙니다.', 409); await bump(db).run(); await audit(R, 'wk_reopen', ym); return J({ ok: true }); }
    /* 마감: 「열림 → 마감」으로 바꾸는 문장이 성공했을 때만, 같은 묶음에서 그달 집계를 새로 만듦(겹쳐 눌러도 한 번). 집계 = 취소되지 않은 줄, 실적 시각이 있으면 실적으로 */
    const me = `EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=? AND c.st='closed' AND c.t=? AND c.by_uid=?)`, B = [ym, t, u.id];
    const rs = await db.batch([
      db.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES(?, 'closed', ?, ?) ON CONFLICT(ym) DO UPDATE SET st='closed', by_uid=excluded.by_uid, t=excluded.t WHERE wk_close.st<>'closed'`).bind(ym, u.id, t),
      db.prepare(`DELETE FROM wk_month WHERE ym=? AND ${me}`).bind(ym, ...B),
      db.prepare(`INSERT INTO wk_month(uid, ym, ft, duty, ot, night, hol, lv, n, u) SELECT uid, ?, SUM(CASE WHEN aft>0 THEN aft ELSE ft END), SUM(CASE WHEN kind IN (${WK_WORK}) THEN (CASE WHEN ae_t>as_t AND as_t>0 THEN ae_t-as_t ELSE e-s END) ELSE 0 END), SUM(ot), SUM(night), SUM(hol), SUM(CASE WHEN kind='lv' THEN days ELSE 0 END), COUNT(*), ? FROM wk_duties WHERE ym=? AND st<>'cancel' AND ${me} GROUP BY uid`).bind(ym, t, ym, ...B),
      db.prepare(`UPDATE wk_duties SET late=0 WHERE ym=? AND late=1 AND ${me}`).bind(ym, ...B),
      db.prepare(`UPDATE wk_close SET n=(SELECT COUNT(*) FROM wk_month WHERE ym=?) WHERE ym=? AND t=? AND by_uid=?`).bind(ym, ...B), bump(db)]);
    if (!(rs[0] && rs[0].meta && rs[0].meta.changes)) return E('이미 마감된 달입니다.', 409);
    await audit(R, 'wk_close', ym); return J({ ok: true, n: (await db.prepare(`SELECT n FROM wk_close WHERE ym=?`).bind(ym).first()).n });
  }
  /* 3.64.0 부서 근태 현황(att 2 — 부서장 · 범위 안 근태 담당): 부서 없이 → 부서별 합계, 부서를 주면 → 사람별. 마감 전에도 실시간 집계(마감 집계와 같은 셈법) · 오늘 상태 · 결재 중인 근태 신청 · 부서 확인 */
  if (p[1] === 'dept' && m === 'GET') { await wkDchkTbl(db); const ym = q.get('ym') || ymOf(now(), tz); if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.'); const dp = str(q.get('dept'), 40), t = now(), cur = ym === ymOf(t, tz), tzm = tz * 3600e3;
    const AGG = `SUM(CASE WHEN w.kind IN (${WK_WORK}) THEN (CASE WHEN w.ae_t>w.as_t AND w.as_t>0 THEN w.ae_t-w.as_t ELSE w.e-w.s END) ELSE 0 END) AS duty, SUM(w.ot) AS ot, SUM(w.night) AS night, SUM(w.hol) AS hol, SUM(CASE WHEN w.kind='lv' THEN w.days ELSE 0 END) AS lv, COUNT(DISTINCT CASE WHEN w.kind IN (${WK_WORK}) THEN CAST((w.s + ${tzm}) / 86400000 AS INTEGER) END) AS wd, SUM(w.late) AS late`;
    const cl = await db.prepare(`SELECT st FROM wk_close WHERE ym=?`).bind(ym).first(), closed = cl && cl.st === 'closed' ? 1 : 0;   // W528-13: 신청 대상일이 그달인 것만(기간을 알 수 없는 것은 따로)
    const NOWC = `(CASE WHEN w.as_t>0 THEN w.as_t ELSE w.s END)<=? AND (CASE WHEN w.ae_t>w.as_t AND w.as_t>0 THEN w.ae_t ELSE w.e END)>? AND w.s<=? AND w.e>=?`, NOWB = [t, t, t + 864e5, t - 864e5];   // W528-14: 오늘 상태도 실적 시각이 있으면 실적으로
    const DK = new Map(((await db.prepare(`SELECT c.dept, c.t, w.nm FROM wk_dchk c LEFT JOIN users w ON w.id=c.by_uid WHERE c.ym=?`).bind(ym).all()).results || []).map(r => [r.dept, { t: r.t, by: r.nm || '' }]));
    if (!dp) { const P = (await db.prepare(`SELECT u.dept, u.hq, COUNT(*) AS n FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo IN (1,2)) AND COALESCE(e.st, 'on')<>'out' GROUP BY u.dept, u.hq`).all()).results || [];
      const A = new Map(((await db.prepare(`SELECT u.dept, COUNT(DISTINCT w.uid) AS rn, ${AGG} FROM wk_duties w JOIN users u ON u.id=w.uid WHERE w.ym=? AND w.st<>'cancel' GROUP BY u.dept`).bind(ym).all()).results || []).map(r => [r.dept, r]));
      { const have = new Set(P.map(x => x.dept)), miss = [...A.keys()].filter(d => d && !have.has(d)); if (miss.length) { const DH = new Map(((await db.prepare(`SELECT nm, hq FROM depts WHERE nm IN (${miss.map(() => '?').join(',')})`).bind(...miss).all()).results || []).map(r => [r.nm, r.hq || ''])); miss.forEach(d => P.push({ dept: d, hq: DH.get(d) || '', n: 0 })); } }   // W529-04: 지금 재직자가 없어도 그달 기록이 있는 부서는 목록에
      const T = new Map(); if (cur) ((await db.prepare(`SELECT u.dept, w.kind, COUNT(DISTINCT w.uid) AS n FROM wk_duties w JOIN users u ON u.id=w.uid WHERE ${NOWC} AND w.st<>'cancel' AND u.del=0 GROUP BY u.dept, w.kind`).bind(...NOWB).all()).results || []).forEach(r => { const o = T.get(r.dept) || T.set(r.dept, {}).get(r.dept); o[r.kind] = r.n; });
      const { PD, PX } = await wkPendCnt(db, ym, '', 'dept');   /* W531: 범위 밖 부서 건수는 아래에서 걸러짐 */
      const rows = P.filter(x => x.dept && aclCan(GA, u, 2, { id: '', dept: x.dept, hq: x.hq || '' })).map(x => { const g = A.get(x.dept) || {}; return { dept: x.dept, hq: x.hq || '', n: x.n, rn: g.rn || 0, duty: g.duty || 0, ot: g.ot || 0, night: g.night || 0, hol: g.hol || 0, lv: g.lv || 0, wd: g.wd || 0, late: g.late || 0, now: T.get(x.dept) || {}, pend: PD.get(x.dept) || 0, pendX: PX.get(x.dept) || 0, ok: DK.get(x.dept) || null }; }).sort((a, b) => (a.hq + a.dept).localeCompare(b.hq + b.dept, 'ko'));
      if (!rows.length) return NF(); return J({ ok: true, ym, cur: cur ? 1 : 0, closed, rows }); }
    const dr = await db.prepare(`SELECT nm, hq FROM depts WHERE nm=? AND del=0`).bind(dp).first(); if (!dr || !aclCan(GA, u, 2, { id: '', dept: dr.nm, hq: dr.hq || '' })) return NF();
    const U = (await db.prepare(`SELECT u.id, u.nm, u.ttl, u.part, u.demo, u.del, e.eno, COALESCE(e.st, 'on') AS est FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.dept=? AND (u.bot=0 OR u.demo IN (1,2)) AND ((u.del=0 AND COALESCE(e.st, 'on')<>'out') OR EXISTS (SELECT 1 FROM wk_duties w WHERE w.uid=u.id AND w.ym=? AND w.st<>'cancel')) ORDER BY u.demo, u.part, e.eno, u.nm LIMIT 3000`).bind(dp, ym).all()).results || [];   // W528-12: 그달 기록이 있는 퇴직자도 사람별에 넣어 부서 합계와 맞춤(퇴직 표시)
    const A = new Map(((await db.prepare(`SELECT w.uid, ${AGG} FROM wk_duties w JOIN users u ON u.id=w.uid WHERE w.ym=? AND w.st<>'cancel' AND u.dept=? GROUP BY w.uid`).bind(ym, dp).all()).results || []).map(r => [r.uid, r]));
    const T = new Map(); if (cur) ((await db.prepare(`SELECT w.uid, w.kind, w.note FROM wk_duties w JOIN users u ON u.id=w.uid WHERE ${NOWC} AND w.st<>'cancel' AND u.dept=?`).bind(...NOWB, dp).all()).results || []).forEach(r => { if (!T.has(r.uid) || r.kind === 'lv') T.set(r.uid, r.kind); });
    const { PD, PX } = await wkPendCnt(db, ym, dp, 'by_uid');
    const hd = await db.prepare(`SELECT 1 AS x FROM depts WHERE del=0 AND head=? AND (nm=? OR (nm=? AND nm<>''))`).bind(u.id, dp, dr.hq || '').first();
    return J({ ok: true, ym, cur: cur ? 1 : 0, closed, dept: dp, hq: dr.hq || '', ok2: DK.get(dp) || null, canOk: !closed && ym <= ymOf(t, tz) && (!!hd || aclCan(GA, u, 3, { id: '', dept: dp, hq: dr.hq || '' })) ? 1 : 0,
      rows: U.map(x => { const g = A.get(x.id) || {}; return { uid: x.id, nm: x.nm, ttl: x.ttl || '', part: x.part || '', eno: x.eno || '', pool: x.demo === 2 ? 1 : 0, leave: x.est === 'leave' ? 1 : 0, out: x.est === 'out' || x.del ? 1 : 0, duty: g.duty || 0, ot: g.ot || 0, night: g.night || 0, hol: g.hol || 0, lv: g.lv || 0, wd: g.wd || 0, late: g.late || 0, now: T.get(x.id) || '', pend: PD.get(x.id) || 0, pendX: PX.get(x.id) || 0 }; }) }); }
  /* 3.64.0 부서 근태 확인: 부서장(그 부서 · 본부) 또는 범위 안 근태 3. 마감된 달 · 아직 오지 않은 달은 안 됨 */
  if (p[1] === 'dchk' && m === 'POST') { await wkDchkTbl(db); const ym = str(b.ym, 7), dp = str(b.dept, 40), t = now(); if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.'); const dr = await db.prepare(`SELECT nm, hq FROM depts WHERE nm=? AND del=0`).bind(dp).first(); if (!dr) return NF();
    const hd = await db.prepare(`SELECT 1 AS x FROM depts WHERE del=0 AND head=? AND (nm=? OR (nm=? AND nm<>''))`).bind(u.id, dp, dr.hq || '').first(); if (!(hd && aclCan(GA, u, 2, { id: '', dept: dp, hq: dr.hq || '' })) && !aclCan(GA, u, 3, { id: '', dept: dp, hq: dr.hq || '' })) return NF();
    if (ym > ymOf(t, tz)) return E('아직 오지 않은 달은 확인할 수 없습니다.');
    const r = b.on ? await db.prepare(`INSERT INTO wk_dchk(ym, dept, by_uid, t) SELECT ?, ?, ?, ? WHERE ${WK_OPEN} ON CONFLICT(ym, dept) DO UPDATE SET by_uid=excluded.by_uid, t=excluded.t`).bind(ym, dp, u.id, t, ym).run() : await db.prepare(`DELETE FROM wk_dchk WHERE ym=? AND dept=? AND ${WK_OPEN}`).bind(ym, dp, ym).run();
    if (b.on && !(r.meta && r.meta.changes)) return E('마감된 달은 부서 확인을 바꿀 수 없습니다.', 409); if (!b.on && (await db.prepare(`SELECT st FROM wk_close WHERE ym=? AND st='closed'`).bind(ym).first())) return E('마감된 달은 부서 확인을 바꿀 수 없습니다.', 409);
    await audit(R, 'wk_dchk', `${ym} ${dp} ${b.on ? '확인' : '확인 취소'}`); return J({ ok: true }); }
  /* 3.64.0 마감 전 점검(근태 3 이상 · 전사): 부서 확인 현황 · 결재 중인 근태 신청 · 마감 뒤 들어온 줄 · 근무 기록이 없는 직원 */
  if (p[1] === 'precheck' && m === 'GET') { if (!aclAll(GA, 3)) return NF(); await wkDchkTbl(db); const ym = q.get('ym') || ''; if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.');
    const cl = await db.prepare(`SELECT st, t, by_uid FROM wk_close WHERE ym=?`).bind(ym).first(), DK = new Map(((await db.prepare(`SELECT c.dept, c.t, w.nm FROM wk_dchk c LEFT JOIN users w ON w.id=c.by_uid WHERE c.ym=?`).bind(ym).all()).results || []).map(r => [r.dept, { t: r.t, by: r.nm || '' }]));
    const D = (await db.prepare(`SELECT u.dept, u.hq, COUNT(*) AS n FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo IN (1,2)) AND COALESCE(e.st, 'on')<>'out' AND u.dept<>'' GROUP BY u.dept, u.hq ORDER BY u.hq, u.dept`).all()).results || [];
    const PL = await wkPendList(db, ym), pm = q => ({ id: q.id, dno: q.dno || '', fnm: q.fnm || '', ttl: q.ttl || '', t: q.t, nm: q.nm, dept: q.dept || '', any: q.inn === 2 ? 1 : 0 });   // W529-05: 그달 신청을 먼저(200건) · 기간 미지정은 따로(50건) · 총건수
    const pend = PL.pm.map(pm), pendX = PL.px.map(pm), pendN = PL.pn, pendXN = PL.pxn;
    const late = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE ym=? AND late=1`).bind(ym).first()).n;
    const nr = (await db.prepare(`SELECT u.id, u.nm, u.dept FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo=1) AND COALESCE(e.st, 'on')='on' AND (e.join_d IS NULL OR e.join_d<=?) AND NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.uid=u.id AND w.ym=? AND w.st<>'cancel') ORDER BY u.dept, u.nm LIMIT 501`).bind(ym + '-31', ym).all()).results || [];
    return J({ ok: true, ym, closed: cl && cl.st === 'closed' ? 1 : 0, depts: D.map(x => ({ dept: x.dept, hq: x.hq || '', n: x.n, ok: DK.get(x.dept) || null })), pend, pendX, pendN, pendXN, late, nore: nr.slice(0, 500).map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '' })), noreMore: nr.length > 500 ? 1 : 0 }); }
  if (p[1] === 'month' && m === 'GET') {   // 달 집계: 본인 · att 2 · pay 2(범위). 마감 전이면 rows는 비어 있고 closed 0
    const ym = q.get('ym') || ''; if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.'); const GP = await aclOf(db, u, 'pay'), c = await db.prepare(`SELECT st FROM wk_close WHERE ym=?`).bind(ym).first();
    const ok = new Set((await users()).filter(x => x.id === u.id || aclCan(GA, u, 2, x) || aclCan(GP, u, 2, x)).map(x => x.id)), rows = (await db.prepare(`SELECT * FROM wk_month WHERE ym=?`).bind(ym).all()).results || [];
    const late = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE ym=? AND late=1`).bind(ym).first()).n;
    return J({ ok: true, ym, closed: c && c.st === 'closed' ? 1 : 0, late: aclCan(GA, u, 2) ? late : 0, rows: c && c.st === 'closed' ? rows.filter(r => ok.has(r.uid)).map(r => ({ uid: r.uid, ft: r.ft, duty: r.duty, ot: r.ot, night: r.night, hol: r.hol, lv: r.lv, n: r.n })) : [] });
  }
  return NF();
}
/* >>> 넣은 파일: src/crew_rules.js — 여기서 고치지 말고 원본을 고친 뒤 python3 server/embed.py (시험이 두 곳이 같은지 확인함) */
// 승무원 스케줄 규정 점검(운항 · 객실) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 기본 한도의 근거: 「항공안전법 시행규칙」 [별표 18] 운항승무원의 승무시간등 기준(제127조제1항 관련, 2019. 9. 23. 개정),
//   [별표 19] 객실승무원의 비행근무시간 및 휴식시간기준(제128조제2항 관련, 2019. 9. 23. 개정), 제128조제1항(객실승무원 연간 승무시간 1,200시간).
// 법령 · 회사 운항규정은 바뀌므로 숫자는 모두 설정값(DEFAULT를 회사 설정으로 덮어씀). 도입 전 현행 법령으로 다시 확인할 것.
// 시각은 UTC 밀리초, 한도는 「시간」 단위 숫자.
const CREWR = (() => {
  const H = 3600e3, D = 24 * H, EPS = 1e-9;
  const DEFAULT = {
    basis: '항공안전법 시행규칙 별표 18 · 별표 19(2019. 9. 23. 개정) · 제128조제1항',
    work: ['flt', 'dh', 'gnd', 'trn', 'asb'],   // 근무로 세는 종류: 비행 · 편승 이동 · 지상 근무 · 교육/훈련 · 공항 대기. (자택 대기 hsb · 휴무 off · 휴가 lv 는 세지 않음)
    fc: {
      // 별표 18 제1호: 연속 24시간 동안 [최대 승무시간, 최대 비행근무시간]. 편성 = C 기장 수 · F 기장 외 조종사 수 · E 항공기관사 수
      day: { C1: [8, 13], C1F1: [8, 13], C1F1E1: [12, 15], C1F2: [12, 16], C2F1: [13, 16.5], C2F2: [16, 20], C2F2E2: [16, 20] },
      // 제1호 비고: 연속 24시간 동안 12시간을 넘겨 승무하면 휴식시설이 있어야 하고, 등급에 따라 최대 비행근무시간 단축(1등급 0 · 2등급 1시간 · 3등급 2시간)
      restFac: { over: 12, cut: { 1: 0, 2: 1, 3: 2 } },
      // 제1호 비고: 시차 4시간 초과 지역에서 36시간 이상 연속 휴식을 못 했거나 72시간 이상 체류하지 못한 경우 최대 비행근무시간 30분 단축.
      //   mode 'either' = 둘 중 하나라도 못 채우면 단축(조문 문장 그대로 — 기본), 'both' = 둘 다 못 채웠을 때만 단축
      tz: { diff: 4, rest: 36, stay: 72, cut: 0.5, mode: 'either' },
      // 제2호: 연속 28일 · 365일 최대 승무시간. two = 기장 1명 또는 기장 1명 + 기장 외 조종사 1명, aug = 그 밖의 편성. 섞이면 그 기간에 가장 많이 적용된 편성 기준
      cum: { d28: { two: 100, aug: 120 }, d365: 1000 },
      // 제3호: 연속 7일 · 28일 최대 근무시간
      duty: { d7: 60, d28: 190 },
      // 제4호: [비행근무시간 미만, 최소 휴식시간]. 마지막 줄은 그 위(19시간 이상) 전부
      rest: [[8, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17], [16, 18], [17, 20], [18, 22], [19, 24], [Infinity, 26]],
      // 제4호 비고: 연속되는 7일마다 연속 30시간 이상 휴식 — 비행근무를 시작할 때 앞선 7일(168시간) 안에 있어야 하는 것으로 점검
      weekly: { days: 7, rest: 30 }
    },
    cc: {
      // 별표 19: 최소 객실승무원 수에 추가된 인원(extra)별 비행근무시간 한도 · 그 뒤 휴식시간
      fdp: [{ extra: 0, fdp: 14, rest: 10 }, { extra: 1, fdp: 16, rest: 14 }, { extra: 2, fdp: 18, rest: 14 }, { extra: 3, fdp: 20, rest: 14 }],
      weekly: { days: 7, rest: 24 },   // 별표 19 비고: 연속되는 7일마다 연속 24시간 이상 휴식
      year: 1200,                      // 제128조제1항: 연간 승무시간(달력 연도로 점검)
      month: null, q3: null,           // 월간 · 3개월간 승무시간은 회사 운항규정으로 정함 — 값을 넣으면 점검
      duty: null                       // 회사 규정으로 근무시간 한도를 두면 { d7, d28 }
    },
    yearTz: 9,                  // 달력 연 · 월을 가르는 기준(UTC+9)
    quals: { fc: [], cc: [] }   // 배정에 필요한 자격 · 교육 키(예: ['lic', 'med', 'type', 'crm']). 'type'은 그 근무의 기종(acType) 한정 자격 'type:기종'으로 바꿔 점검
  };

  const r2 = x => Math.round(x * 100) / 100, hrs = ms => ms / H;
  const fmt = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b === undefined ? a : b; const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});

  /* 승무시간: 임무로 탄 구간만(편승 dh 구간 제외). 비행근무시간: 근무 시작 보고 ~ 마지막 비행 종료(fdpE가 없으면 마지막 구간 도착) */
  const ftLegs = d => d.kind === 'flt' ? (d.legs || []).filter(l => !l.dh && l.arr > l.dep) : [];
  const ftOf = d => ftLegs(d).reduce((s, l) => s + (l.arr - l.dep), 0);
  const fdpEnd = d => d.fdpE || Math.max(d.s, ...(d.legs || []).map(l => l.arr));
  const fdpOf = d => d.kind === 'flt' ? Math.max(0, fdpEnd(d) - d.s) : 0;
  const restNeed = (tbl, fdpH) => { for (const [lt, r] of tbl) if (fdpH < lt) return r; return tbl[tbl.length - 1][1]; };
  const compCat = c => c === 'C1' || c === 'C1F1' ? 0 : 1;
  const ccRow = (R, d) => { const mx = R.fdp[R.fdp.length - 1].extra, ex = Math.max(0, Math.min(d.ccExtra | 0, mx)); return R.fdp.find(x => x.extra === ex) || R.fdp[0]; };

  /* 길이 W인 창을 굴리며 구간 I=[{a,b,d,c}]의 합을 봄. 창 안 합의 최대는 창이 어떤 구간의 시작에서 열리거나 어떤 구간의 끝에서 닫힐 때 나오므로 그 창들만 계산.
     각 창을 「그 창에 걸린 가장 늦은 근무」의 것으로 보고 cb(근무, 분류 0 합, 분류 1 합, 창 시작, 창 끝) 호출 — 늦게 넣은 근무가 한도를 넘기면 그 근무에 알림이 붙음 */
  function roll(I, W, cb) {
    if (!I.length) return; const S = I.slice().sort((p, q) => p.a - q.a); let maxLen = 0; for (const i of S) maxLen = Math.max(maxLen, i.b - i.a);
    const lowA = y => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m].a < y) lo = m + 1; else hi = m; } return lo; };   // a >= y 인 첫 자리
    const one = (x, y) => { let s0 = 0, s1 = 0, last = null; for (let k = lowA(y) - 1; k >= 0; k--) { const i = S[k]; if (i.a < x - maxLen) break; const o = Math.min(i.b, y) - Math.max(i.a, x); if (o > 0) { if (i.c) s1 += o; else s0 += o; if (!last) last = i; } } if (last) cb(last.d, s0, s1, x, y); };
    for (const i of S) { one(i.a, i.a + W); one(i.b - W, i.b); }
  }
  const sumIn = (I, x, y) => I.reduce((s, i) => s + Math.max(0, Math.min(i.b, y) - Math.max(i.a, x)), 0);

  /* 한 사람의 근무 목록 점검.
     person = { id, role: 'fc' | 'cc', base: 'ICN', quals: [{ k, exp }] }
     duties = [{ id, kind, s, e, legs: [{ dep, arr, from, to, dh }], comp, restCls, ccExtra, fdpE, acType }]   kind: flt · dh · gnd · trn · asb · hsb · off · lv
     opt = { from, to: 이 범위에 시작하는 근무에만 알림(누적 계산은 목록 전체로), tz: { 공항: UTC와의 시차(시간) }, known: 자료가 있는 가장 이른 시각, asOf: 요약 기준 시각 }
     → { findings: [{ code, sev: 'v' 위반 | 'w' 확인 필요, duty, val, lim, msg }], stat } */
  function checkPerson(person, duties, cfg0, opt0) {
    const cfg = cfg0 || DEFAULT, opt = opt0 || {}, role = person.role === 'cc' ? 'cc' : 'fc', R = cfg[role], F = [], seen = new Set();
    const L = (duties || []).filter(d => d && d.e > d.s).slice().sort((p, q) => p.s - q.s || p.e - q.e), work = L.filter(d => cfg.work.includes(d.kind)), flt = work.filter(d => d.kind === 'flt');
    const inRange = d => (opt.from == null || d.s >= opt.from) && (opt.to == null || d.s < opt.to);
    const add = (code, sev, d, val, lim, msg) => { const k = code + '|' + (d ? d.id : ''); if (seen.has(k) || (d && !inRange(d))) return; seen.add(k); F.push({ code, sev, duty: d ? d.id : '', val: val == null ? null : r2(val), lim: lim == null ? null : r2(lim), msg }); };
    const ftI = [], fdpI = [], dutyI = work.map(d => ({ a: d.s, b: d.e, d, c: 0 }));
    for (const d of flt) { for (const l of ftLegs(d)) ftI.push({ a: l.dep, b: l.arr, d, c: compCat(d.comp) }); const e = fdpEnd(d); if (e > d.s) fdpI.push({ a: d.s, b: e, d, c: 0 }); }
    const known = opt.known == null ? (L.length ? L[0].s : 0) : opt.known;
    /* 창별 최대를 근무마다 모음: best(I, W, 한도 함수) → Map(근무 → { sum, lim }) — 한도를 가장 많이 넘긴 창 */
    const best = (I, W, limOf) => { const M = new Map(); roll(I, W, (d, s0, s1) => { const sum = hrs(s0 + s1), lim = limOf(d, s0, s1), o = M.get(d); if (lim == null) return; if (!o || sum - lim > o.sum - o.lim) M.set(d, { sum, lim }); }); return M; };
    const over = (M, d) => { const o = M.get(d); return o && o.sum > o.lim + EPS ? o : null; };

    /* 같은 사람의 근무가 겹침 */
    let far = -Infinity; for (const d of work) { if (d.s < far) add('OVERLAP', 'v', d, null, null, '앞 근무와 시간이 겹칩니다.'); far = Math.max(far, d.e); }
    /* 근무 사이의 휴식 구간 */
    const gaps = []; { let t = known; for (const d of work) { if (d.s > t) gaps.push({ a: t, b: d.s }); t = Math.max(t, d.e); } gaps.push({ a: t, b: Infinity }); }
    const nextWork = d => { let nx = null; for (const w of work) if (w !== d && w.s >= d.s && w.e > d.e && (!nx || w.s < nx.s)) nx = w; return nx; };

    if (role === 'fc') {
      const ft24 = new Map(); roll(ftI, D, (d, s0, s1) => { const v = hrs(s0 + s1); if (v > (ft24.get(d) || 0)) ft24.set(d, v); });
      const fdp24 = new Map(); roll(fdpI, D, (d, s0) => { const v = hrs(s0); if (v > (fdp24.get(d) || 0)) fdp24.set(d, v); });
      const ft28 = best(ftI, 28 * D, (d, s0, s1) => s0 >= s1 ? R.cum.d28.two : R.cum.d28.aug), ft365 = best(ftI, 365 * D, () => R.cum.d365);
      for (const d of flt) {
        const lim0 = R.day[d.comp]; if (!lim0) { add('FC_COMP', 'w', d, null, null, `운항승무원 편성(${d.comp || '없음'})을 알 수 없어 일일 한도를 점검하지 못했습니다.`); continue; }
        const f24 = ft24.get(d) || hrs(ftOf(d)), fdpH = hrs(fdpOf(d)); let lim = lim0[1]; const notes = [];
        if (f24 > R.restFac.over + EPS) {
          const c = R.restFac.cut[d.restCls];
          if (c == null) add('FC_RESTFAC', 'v', d, f24, R.restFac.over, `연속 24시간 승무 ${fmt(f24)} — ${R.restFac.over}시간을 넘으면 기내 휴식시설(1 ~ 3등급)이 있어야 합니다.`);
          else if (c) { lim -= c; notes.push(`휴식시설 ${d.restCls}등급 −${c}시간`); }
        }
        const tzc = tzCut(person, d, L, work, R.tz, opt.tz); if (tzc) { lim -= R.tz.cut; notes.push(`시차 ${tzc.diff}시간 지역 ${tzc.why} −${Math.round(R.tz.cut * 60)}분`); }
        const why = d.comp + (notes.length ? ' · ' + notes.join(' · ') : '');
        if (fdpH > lim + EPS) add('FC_FDP', 'v', d, fdpH, lim, `비행근무시간 ${fmt(fdpH)} > 한도 ${fmt(lim)}(${why}).`);
        else { const v = fdp24.get(d) || 0; if (v > lim + EPS) add('FC_FDP24', 'v', d, v, lim, `연속 24시간 안의 비행근무시간 합 ${fmt(v)} > 한도 ${fmt(lim)}(${why}).`); }
        if (f24 > lim0[0] + EPS) add('FC_FT24', 'v', d, f24, lim0[0], `연속 24시간 승무시간 ${fmt(f24)} > 한도 ${fmt(lim0[0])}(${d.comp}).`);
        let o = over(ft28, d); if (o) add('FC_FT28', 'v', d, o.sum, o.lim, `연속 28일 승무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`);
        o = over(ft365, d); if (o) add('FC_FT365', 'v', d, o.sum, o.lim, `연속 365일 승무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`);
        const nx = nextWork(d), need = restNeed(R.rest, fdpH); if (nx) { const got = hrs(nx.s - d.e); if (got < need - EPS) add('FC_REST', 'v', nx, Math.max(0, got), need, `앞 비행근무(${fmt(fdpH)}) 뒤 휴식 ${fmt(Math.max(0, got))} < 최소 ${fmt(need)}.`); }
      }
      dutyChecks(R.duty, 'FC'); weeklyCheck(R.weekly, 'FC');
    } else {
      for (const d of flt) {
        const row = ccRow(R, d), fdpH = hrs(fdpOf(d));
        if (fdpH > row.fdp + EPS) add('CC_FDP', 'v', d, fdpH, row.fdp, `비행근무시간 ${fmt(fdpH)} > 한도 ${fmt(row.fdp)}(최소 객실승무원 수${row.extra ? '에 ' + row.extra + '명 추가' : ''}).`);
        const nx = nextWork(d); if (nx) { const got = hrs(nx.s - d.e); if (got < row.rest - EPS) add('CC_REST', 'v', nx, Math.max(0, got), row.rest, `앞 비행근무 뒤 휴식 ${fmt(Math.max(0, got))} < 최소 ${fmt(row.rest)}.`); }
      }
      /* 달력 기준 승무시간: 연(법정) · 월 · 3개월(회사 규정이 있으면). 한도를 넘기는 그 근무부터 알림 */
      const ym = t => { const x = new Date(t + cfg.yearTz * H); return [x.getUTCFullYear(), x.getUTCFullYear() * 12 + x.getUTCMonth()]; }, Y = {}, M = {};
      for (const i of ftI.slice().sort((p, q) => p.a - q.a)) { const [y, m] = ym(i.a), v = i.b - i.a; Y[y] = (Y[y] || 0) + v; M[m] = (M[m] || 0) + v;
        if (R.year != null && hrs(Y[y]) > R.year + EPS) add('CC_FTY', 'v', i.d, hrs(Y[y]), R.year, `${y}년 승무시간 ${fmt(hrs(Y[y]))} > 연간 한도 ${fmt(R.year)}.`);
        if (R.month != null && hrs(M[m]) > R.month + EPS) add('CC_FTM', 'v', i.d, hrs(M[m]), R.month, `${Math.floor(m / 12)}년 ${m % 12 + 1}월 승무시간 ${fmt(hrs(M[m]))} > 월간 한도 ${fmt(R.month)}.`);
        if (R.q3 != null) { const s3 = hrs(M[m] + (M[m - 1] || 0) + (M[m - 2] || 0)); if (s3 > R.q3 + EPS) add('CC_FT3M', 'v', i.d, s3, R.q3, `최근 3개월 승무시간 ${fmt(s3)} > 3개월 한도 ${fmt(R.q3)}.`); } }
      if (R.duty) dutyChecks(R.duty, 'CC'); weeklyCheck(R.weekly, 'CC');
    }

    /* 자격 · 교육: 필요한 키가 없거나 근무가 끝나기 전에 만료 */
    const need = (cfg.quals && cfg.quals[role]) || [], Q = {}; (person.quals || []).forEach(q => { const o = Q[q.k]; if (!o || (q.exp == null ? Infinity : q.exp) > (o.exp == null ? Infinity : o.exp)) Q[q.k] = q; });
    for (const d of flt) for (const k0 of need) { const k = k0 === 'type' ? (d.acType ? 'type:' + d.acType : null) : k0; if (!k) continue; const q = Q[k];
      if (!q) add('QUAL_' + k, 'v', d, null, null, `필요한 자격 · 교육(${k})이 등록돼 있지 않습니다.`);
      else if (q.exp != null && q.exp < d.e) add('QUAL_' + k, 'v', d, null, null, `자격 · 교육(${k})이 이 근무가 끝나기 전에 만료됩니다(${new Date(q.exp + cfg.yearTz * H).toISOString().slice(0, 10)}).`); }

    /* 요약: 기준 시각 asOf까지의 누적 · 다음 근무 가능 시각(next) */
    const asOf = opt.asOf == null ? (work.length ? work.reduce((m, d) => Math.max(m, d.e), 0) : 0) : opt.asOf, done = work.filter(d => d.e <= asOf), lastW = done.reduce((m, d) => !m || d.e > m.e ? d : m, null);
    let next = lastW ? lastW.e : null; for (const d of done) if (d.kind === 'flt') next = Math.max(next, d.e + (role === 'fc' ? restNeed(R.rest, hrs(fdpOf(d))) : ccRow(R, d).rest) * H);
    const stat = { ft28: r2(hrs(sumIn(ftI, asOf - 28 * D, asOf))), ft365: r2(hrs(sumIn(ftI, asOf - 365 * D, asOf))), duty7: r2(hrs(sumIn(dutyI, asOf - 7 * D, asOf))), duty28: r2(hrs(sumIn(dutyI, asOf - 28 * D, asOf))), next };
    return { findings: F, stat };

    function dutyChecks(Dc, pre) {
      for (const [days, lim, code] of [[7, Dc.d7, pre + '_DUTY7'], [28, Dc.d28, pre + '_DUTY28']]) { if (lim == null) continue; const M = best(dutyI, days * D, () => lim);
        for (const d of work) { const o = over(M, d); if (o) add(code, 'v', d, o.sum, o.lim, `연속 ${days}일 근무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`); } }
    }
    function weeklyCheck(W, pre) {   // 비행근무를 시작할 때, 앞선 창(7일) 안에 연속 휴식(30 · 24시간)이 온전히 들어 있는지
      if (!W || !W.rest) return; const win = W.days * D, need = W.rest * H;
      for (const d of flt) { const x = d.s - win, ok = gaps.some(g => Math.min(g.b, d.s) - Math.max(g.a, x) >= need - 1); if (ok) continue;
        if (x < known) add(pre + '_REST7', 'w', d, null, W.rest, `앞선 ${W.days}일의 근무 자료가 다 있지 않아 ${W.rest}시간 연속 휴식을 확인하지 못했습니다.`);
        else add(pre + '_REST7', 'v', d, null, W.rest, `이 비행근무 앞 ${W.days}일 안에 ${W.rest}시간 연속 휴식이 없습니다.`); }
    }
  }

  /* 시차 단축: 이 비행근무가 시작되는 곳이 기지와 시차 4시간 초과인 지역이고, 그 지역에 들어온 뒤 36시간 연속 휴식 또는 72시간 체류를 못 채웠으면 → { diff, why } */
  function tzCut(person, d, L, work, T, tz) {
    if (!T || !tz || !d.legs || !d.legs.length) return null; const o0 = tz[person.base]; if (o0 == null) return null;
    const dif = ap => { const o = tz[ap]; if (o == null) return null; let x = Math.abs(o - o0); if (x > 12) x = 24 - x; return x; }, far = ap => { const x = dif(ap); return x != null && x > T.diff + EPS; };
    const from = d.legs[0].from; if (!far(from)) return null;
    /* 그 지역에 들어온 구간: 이 근무 앞의 구간을 거꾸로 보며, 지역 밖에서 출발해 지역 안에 도착한 가장 최근 구간 */
    let arr = null; const legs = []; for (const w of L) if (w.s < d.s && w !== d) for (const l of w.legs || []) if (l.arr <= d.s) legs.push(l); legs.sort((p, q) => q.arr - p.arr);
    for (const l of legs) { if (!far(l.to)) break; if (!far(l.from)) { arr = l.arr; break; } }
    if (arr == null) return null;   // 들어온 기록이 없으면 판단하지 않음
    let rest = 0, t = arr; for (const w of work) { if (w === d || w.e <= arr || w.s >= d.s) continue; if (w.s > t) rest = Math.max(rest, w.s - t); t = Math.max(t, w.e); } if (d.s > t) rest = Math.max(rest, d.s - t);
    const restH = rest / H, stayH = (d.s - arr) / H, noRest = restH < T.rest - EPS, noStay = stayH < T.stay - EPS;
    if (!(T.mode === 'both' ? noRest && noStay : noRest || noStay)) return null;
    return { diff: r2(dif(from)), why: '(' + [noRest ? `연속 휴식 ${fmt(restH)}` : '', noStay ? `체류 ${fmt(stayH)}` : ''].filter(Boolean).join(' · ') + ')' };
  }

  /* 배정해도 되는지: 지금 목록에 새 근무를 넣었을 때 새로 생기는 위반 · 확인 사항만 */
  function canAssign(person, duties, nd, cfg, opt) {
    const key = f => f.code + '|' + f.duty, before = new Set(checkPerson(person, duties, cfg, opt).findings.map(key)), after = checkPerson(person, (duties || []).concat([nd]), cfg, opt).findings.filter(f => !before.has(key(f)));
    return { ok: !after.some(f => f.sev === 'v'), findings: after };
  }
  /* W480-12: 기종 자격 묶음(같은 형식 증명 · 공통 자격) — 화면 엔진(CREWA)과 서버가 같은 표를 씀. 묶음 안의 세부 기종은 자격 하나로 탈 수 있음 */
  const FLEETS = { NB: ['NB', 'B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] }, fleetOf = t => { for (const k in FLEETS) if (FLEETS[k].includes(t)) return k; return t; };
  const typeOk = (types, ac) => !ac || (types || []).some(t => t === ac || fleetOf(t) === fleetOf(ac));
  return { H, D, DEFAULT, config, checkPerson, canAssign, ftOf, fdpOf, restNeed, fmt, FLEETS, fleetOf, typeOk };
})();
if (typeof globalThis !== 'undefined') globalThis.CREWR = CREWR;
/* <<< 넣은 파일 끝 */
/* ── 판 11: 승무원 배정 — 근무 묶음(cr_pairs) → 사람 배정(wk_duties, src = 'crew', ref = 묶음) → 공지 → 수령 확인 → 교대 ──
   한 사람 기록: 직군(운항 fc · 객실 cc) · 기지는 인사(hr_emp), 등급 · 기종은 cr_crew. 배정된 근무는 근무 기록(wk_duties) 한 줄이라 달 마감 · 급여로 그대로 이어짐.
   규정 점검은 화면과 같은 계산(CREWR)으로 서버가 다시 함 — 위반이면 409 + 사유. 관리 권한(crew 4)만 사유를 적고 넘길 수 있고(ovr) 감사 기록에 남음.
   동시 배정: 읽을 때 그 사람 근무의 지문(CR_FP)을 뜨고, 쓰는 묶음 맨 앞의 확인 문장(crGuard)이 지문 · 묶음 판(rev) · 자리 수 · 달 마감을 다시 봄. 하나라도 다르면 묶음 전체가 취소(409) — 두 사람이 같은 사람 · 같은 자리를 동시에 배정해도 한쪽만 들어감.
   상태: plan(짜는 중 — 본인에게 보이지 않음) → pub(공지) → done(실적 입력). 공지된 근무를 풀면 cancel(취소 알림 · 수령 확인 대상).
   권한: 묶음 만들기 · 고치기 = crew 3(어느 범위든), 사람 배정 · 풀기 · 공지 = 그 사람에 대한 crew 3, 규정 넘기기 = 그 사람에 대한 crew 4, 설정 = crew 4(전사) */
const CR_POS = { CAP: 'fc', FO: 'fc', PUR: 'cc', CC: 'cc' }, CR_RANK = { fc: ['CAP', 'FO'], cc: ['PUR', 'CC'] }, CR_FILL = { CAP: ['CAP'], FO: ['FO'], PUR: ['PUR'], CC: ['CC', 'PUR'] }, CR_KIND = ['flt', 'dh', 'gnd', 'trn', 'asb', 'hsb'], CR_WIN = 366 * 864e5;
const CR_FP = `(SELECT COUNT(*) || ':' || COALESCE(MAX(u),0) || ':' || COALESCE(SUM(s),0) || ':' || COALESCE(SUM(e),0) || ':' || COALESCE(SUM(ft),0) FROM wk_duties WHERE uid=? AND st<>'cancel' AND e>? AND s<?)`;
const crGuard = (db, cond, ...b) => db.prepare(`INSERT INTO cr_guard(k) SELECT NULL WHERE NOT (${cond})`).bind(...b), crRace = e => /cr_guard/.test(String((e && e.message) || e)), CR_RACE = '그 사이에 다른 사람이 바꿨습니다. 다시 불러와 주세요.';
/* 근무 기록 한 줄 → 규정 점검용 근무(실적 시각이 있으면 실적으로) */
const crD = r => ({ id: r.id, kind: r.kind, s: r.as_t || r.s, e: r.ae_t || r.e, legs: jp(r.legs, []).map(l => ({ dep: l.adep && l.aarr ? l.adep : l.dep, arr: l.adep && l.aarr ? l.aarr : l.arr, from: l.from, to: l.to, dh: l.dh ? 1 : 0 })), comp: r.comp || '', restCls: r.rest_cls || 0, ccExtra: r.cc_extra || 0, acType: r.ac_type || '' });
const crPerson = P => ({ id: P.id, role: P.job === 'cc' ? 'cc' : 'fc', base: P.base || '', quals: [] });
/* 3.51.0 승무원 팀: 운항 = 기종별 팀(A330 계열 → 운항승무2팀, 그 밖 → 1팀) · 기장/부기장 파트, 객실 = 객실본부 객실승무 1 ~ 4팀 · 1/2파트(번호 순으로 고르게) */
const crTeam = (job, rank, types, idx) => { const ty = typeof types === 'string' ? jp(types, []) : types || []; if (job === 'fc') return { dept: ty.some(t => /^A33/.test(t)) ? '운항승무2팀' : '운항승무1팀', hq: '운항본부', part: rank === 'CAP' ? '기장파트' : '부기장파트' }; return { dept: '객실승무' + (1 + idx % 4) + '팀', hq: '객실본부', part: (1 + ((idx / 4) | 0) % 2) + '파트' }; };
const crP = x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', job: x.job, base: x.base || '', rank: x.rnk || '', types: jp(x.types, []), on: x.est !== 'out' ? 1 : 0, cap: x.cap || 0 });   // W490-03: 휴직 · 정직 중이어도 명부에는 둠 — 근무할 수 없는 기간은 crAway(발령 날짜)로 판단(복직 예정일 뒤에는 배정 가능)
const crPairOut = x => ({ rk: x.rk || '', cat: x.cat || '', src: x.src || '', posn: x.posn || '', id: x.id, code: x.code, rot: x.rot || '', kind: x.kind, s: x.s, e: x.e, ft: x.ft, legs: jp(x.legs, []), comp: x.comp || '', restCls: x.rest_cls || 0, ccExtra: x.cc_extra || 0, acType: x.ac_type || '', base: x.base || '', need: jp(x.need, {}), st: x.st, ym: x.ym, note: x.note || '', rev: x.rev });
/* 3.52.1 회사 편성 규정(자동 편성 CREWA 설정) — 정해진 칸만 · 범위 안 숫자만 */
const CR_AUTO_FRAC = ['reserve'];   // W522-04: 예비율만 소수, 나머지(분 · 일 · 시간 · 석 · 명 · 개)는 정수
const CR_AUTO = { 'showUp.dom': [30, 240], 'showUp.intl': [30, 240], debrief: [0, 120], minOff: [0, 15], maxConsec: [1, 14], 'ftCap.fc': [30, 120], 'ftCap.cc': [30, 120], 'target.fc': [30, 110], 'target.cc': [30, 110], workDays: [10, 25], reserve: [0, 0.5], ccPer: [20, 60], 'ccAdd.dom': [0, 5], 'ccAdd.reg': [0, 5], 'ccAdd.mid': [0, 5], 'ccAdd.lh': [0, 5], 'sby.per': [5, 100] };
function crAutoBad(a) { if (a == null || typeof a !== 'object' || Array.isArray(a)) return '회사 편성 규정 값이 올바르지 않습니다.'; const seen = [];
  for (const [k, v] of Object.entries(a)) { if (v && typeof v === 'object' && !Array.isArray(v)) { for (const [k2, v2] of Object.entries(v)) seen.push([k + '.' + k2, v2]); } else seen.push([k, v]); }
  for (const [k, v] of seen) { const r = CR_AUTO[k]; if (!r) return `알 수 없는 설정입니다: ${k}`; if (typeof v !== 'number' || !Number.isFinite(v) || v < r[0] || v > r[1]) return `${k} 값은 ${r[0]} ~ ${r[1]} 사이의 숫자로 입력해 주세요.`; if (!CR_AUTO_FRAC.includes(k) && !Number.isInteger(v)) return `${k} 값은 소수 없이 정수로 입력해 주세요.`; } return ''; }
async function crCfg(db) { const o = jp(((await db.prepare(`SELECT v FROM settings WHERE k='crew_cfg'`).first()) || {}).v, {}) || {}; return { tzCo: await coTz(db), cfg: CREWR.config(o.rules || {}), tz: o.tz || {}, fill: Object.assign({}, CR_FILL, o.fill || {}), raw: { rules: o.rules || {}, tz: o.tz || {}, fill: o.fill || {}, auto: o.auto || {} } }; }
/* 승무원 = 인사 직군이 운항 · 객실인 사람. ids가 없으면 전부 */
/* W542-06: 등급 보완 규칙 하나 — crew/people(crPeople)과 crew/pool(명부 집계)이 같이 씀 */
const CR_RK_SQL = `CASE WHEN COALESCE(c.rnk, '')<>'' THEN c.rnk WHEN e.job='cc' THEN (CASE WHEN u.ttl LIKE '%사무장%' OR e.grade LIKE '%사무장%' THEN 'PUR' ELSE 'CC' END) WHEN u.ttl LIKE '%부기장%' OR e.grade LIKE '%부기장%' THEN 'FO' WHEN u.ttl LIKE '%기장%' OR e.grade LIKE '%기장%' THEN 'CAP' ELSE '' END`;
async function crPeople(db, ids) {
  /* 판 23 인사 연동: 인사에서 운항 · 객실 직군으로 들어온 사람은 명부(cr_crew)에 등록하지 않아도 승무원 — 등급은 직책에서(부기장 → FO, 기장 → CAP, 사무장 → PUR, 그 밖의 객실 → CC). 운항승무원의 기종은 명부에서 지정해야 배정됨 */
  const RK = CR_RK_SQL;
  const sel = `SELECT u.id, u.nm, u.dept, u.hq, e.job, e.base, e.st AS est, ${RK} AS rnk, COALESCE(c.types, '') AS types, COALESCE(c.cap, 0) AS cap, e.join_d AS jd FROM users u JOIN hr_emp e ON e.uid=u.id AND e.job IN ('fc','cc') LEFT JOIN cr_crew c ON c.uid=u.id WHERE (u.bot=0 OR u.demo IN (1,2)) AND u.del=0`;
  if (!ids) return (await db.prepare(sel + ` ORDER BY u.nm, u.id LIMIT 9000`).all()).results || [];
  const out = []; if (ids.length) { out.push(...((await db.prepare(sel + ` AND u.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || [])); } return out;
}
/* 그 사람이 그 자리에 설 수 있는지 → 안 되면 까닭 */
function crFit(P, d, pos, fill) {
  const role = CR_POS[pos]; if (!role) return '자리가 올바르지 않습니다.'; if (P.est === 'out') return `${P.nm}님은 퇴직 상태라 배정할 수 없습니다.`;   /* W490-03: 휴직은 근무 날짜 기준(crAway)으로 */
  if (P.job !== role) return `${P.nm}님은 ${role === 'fc' ? '운항' : '객실'}승무원이 아닙니다.`;
  if (!(fill[pos] || [pos]).includes(P.rnk)) return `${P.nm}님(${P.rnk || '등급 없음'})은 ${pos} 자리에 배정할 수 없습니다.`;
  const types = jp(P.types, []); if (d.kind === 'flt' && d.ac_type && (role === 'fc' || types.length) && !CREWR.typeOk(types, d.ac_type)) return `${P.nm}님은 ${d.ac_type} 기종 자격이 없습니다.`;   /* W480-12: 같은 자격 묶음(B738 · B38M 등)이면 탈 수 있음 — 화면 엔진과 같은 기준 */
  return '';
}
async function crLoad(db, uid, lo, hi) { const fp = (await db.prepare(`SELECT ${CR_FP} AS fp`).bind(uid, lo, hi).first()).fp, rows = (await db.prepare(`SELECT * FROM wk_duties WHERE uid=? AND st<>'cancel' AND e>? AND s<? ORDER BY s`).bind(uid, lo, hi).all()).results || []; return { fp, rows }; }   // 지문을 먼저 뜸 — 그 뒤에 바뀌면 쓰는 순간 걸림
function crNew(before, after) { const key = f => f.code + '|' + f.duty, M = new Map(before.map(f => [key(f), f])); return after.filter(f => { const o = M.get(key(f)); return !o || (f.sev === 'v' && o.sev !== 'v') || (f.val != null && f.lim != null && o.val != null && o.lim != null && Math.abs(f.val - f.lim) > Math.abs(o.val - o.lim) + 1e-6); }); }
/* 근무 nd를 그 사람에게 놓아 봄(drop = 빼고 볼 줄). span = [가장 이른 시작, 가장 늦은 끝] — 지문을 뜨는 범위 */
/* 3.49.0 인사 변동 → 근무할 수 없는 기간: 입사 전 · 휴직(휴직 ~ 복직) · 퇴직 이후 · 정직(징계). 예정 발령(applied 0)도 넣음 — 다음 달 스케줄을 미리 짜므로. 반영 못 한 발령(2)은 뺌 */
async function crAway(db, uids, tz) {
  const M = new Map(), ds = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - tz * 3600e3, ids = uids ? [...new Set(uids)] : null, MV = new Map(), EM = new Map();
  const W = ids ? null : `uid IN (SELECT uid FROM hr_emp WHERE job IN ('fc','cc'))`;
  { const part = ids ? [JSON.stringify(ids)] : [], IN = ids ? `uid IN (SELECT value FROM json_each(?))` : W;
    ((await db.prepare(`SELECT uid, d, kind, chg FROM hr_moves WHERE ${IN} AND applied IN (0,1) AND kind IN ('join','leave','back','out','disc','disp') ORDER BY uid, d, t`).bind(...(part || [])).all()).results || []).forEach(r => (MV.get(r.uid) || MV.set(r.uid, []).get(r.uid)).push(r));
    ((await db.prepare(`SELECT uid, join_d, leave_d, st FROM hr_emp WHERE ${IN}`).bind(...(part || [])).all()).results || []).forEach(r => EM.set(r.uid, r)); }
  for (const [uid, e] of EM) { const L = [], mv = MV.get(uid) || [], j = (e.join_d && dOk(e.join_d) ? e.join_d : '') || ((mv.find(x => x.kind === 'join') || {}).d || '');
    if (j) L.push({ s: 0, e: ds(j), why: `입사 전(${j} 입사)` }); let lv = '';
    for (const x of mv) { if (x.kind === 'leave' && !lv) lv = x.d; else if (x.kind === 'back' && lv) { L.push({ s: ds(lv), e: ds(x.d), why: `휴직(${lv} ~ ${x.d})` }); lv = ''; } else if (x.kind === 'out') L.push({ s: ds(x.d), e: 9e15, why: `퇴직(${x.d})` });
      else if (x.kind === 'disc') { const c = jp(x.chg, {}) || {}; if (c.dtype === 'susp' && dOk(c.d2)) L.push({ s: ds(x.d), e: ds(c.d2) + 864e5, why: `정직(${x.d} ~ ${c.d2})` }); }
      else if (x.kind === 'disp') { const c = jp(x.chg, {}) || {}; if (dOk(c.d2)) L.push({ s: ds(x.d), e: ds(c.d2) + 864e5, why: `파견(${x.d} ~ ${c.d2})` }); } }
    if (lv) L.push({ s: ds(lv), e: 9e15, why: `휴직(${lv} ~ )` });
    if (e.st === 'leave' && !mv.some(x => x.kind === 'leave')) L.push({ s: 0, e: 9e15, why: '휴직 중' }); if (e.st === 'out' && !mv.some(x => x.kind === 'out')) L.push({ s: e.leave_d && dOk(e.leave_d) ? ds(e.leave_d) : 0, e: 9e15, why: '퇴직' });
    if (L.length) M.set(uid, L); }
  /* 판 26: 결재가 끝난 휴가(경조 휴가 · 연차 · 병가 …)도 그 기간은 배정하지 않음 — 이미 잡힌 근무는 「편성 필요 → 인사 · 휴가 변동」으로 */
  const t0 = now() - 2 * 864e5;
  const lv=ids?'uid IN (SELECT value FROM json_each(?))':W;
  for(const r of (await db.prepare(`SELECT uid,s,e,note FROM wk_duties WHERE ${lv}
    AND kind='lv' AND st<>'cancel' AND e>? ORDER BY rowid`).bind(...(ids?[JSON.stringify(ids)]:[]),t0).all()).results){
    const L=M.get(r.uid)||M.set(r.uid,[]).get(r.uid);L.push({s:r.s,e:r.e,why:`휴가(${r.note||'휴가'})`,lv:1});
  }
  /* 3.59.0 교육 만료 ↔ 배정: 「승무 배정 필수」로 지정한 교육 과정(정기 훈련 등)을 이수하지 않았거나 유효 기간이 지난 승무원은 그 뒤로 배정하지 않음 */
  const CS = (await db.prepare(`SELECT id, nm, tgt FROM trn_courses WHERE del=0 AND json_valid(tgt) AND json_extract(tgt, '$.crew')=1`).all()).results || [];
  if (CS.length) { const part = ids ? [JSON.stringify(ids)] : [], IN = ids ? `e.uid IN (SELECT value FROM json_each(?))` : `e.job IN ('fc','cc')`, RQ = new Map();
    ((await db.prepare(`SELECT r.uid, r.course, MAX(CASE WHEN r.exp='' THEN '9999-12-31' ELSE r.exp END) AS ex FROM trn_recs r JOIN hr_emp e ON e.uid=r.uid WHERE ${IN} AND r.del=0 AND r.st='ok' AND r.res='pass' AND r.course IN (SELECT value FROM json_each(?)) GROUP BY r.uid, r.course`).bind(...part, JSON.stringify(CS.map(c=>c.id))).all()).results || []).forEach(r => RQ.set(r.uid + '|' + r.course, r.ex));
    for (const x of (await db.prepare(`SELECT e.uid, e.job, u.dept FROM hr_emp e JOIN users u ON u.id=e.uid WHERE ${IN} AND e.job IN ('fc','cc')`).bind(...(part || [])).all()).results || []) for (const c of CS) { if (!trnTgt(c, x)) continue; const ex = RQ.get(x.uid + '|' + c.id), L = M.get(x.uid) || M.set(x.uid, []).get(x.uid);
      if (!ex) L.push({ s: 0, e: 9e15, why: `교육 미이수(${c.nm})`, trn: 1 }); else if (ex !== '9999-12-31' && dOk(ex)) L.push({ s: ds(ex) + 864e5, e: 9e15, why: `교육 만료(${c.nm} ${ex})`, trn: 1 }); } }
  return M;
}
const crAwayHit = (A, s, e) => (A || []).find(a => a.e > s && a.s < e) || null;
/* W490-05 · 06: 쓰는 묶음 안에서 보직자 월 한도를 다시 확인 — 동시에 저장해도 한도를 넘지 않게(넘으면 묶음 전체 취소). keys = 「사람|달」 목록 */
const crCapG = (db, keys) => crGuard(db, `NOT EXISTS (SELECT 1 FROM wk_duties w JOIN cr_crew c ON c.uid=w.uid WHERE c.cap>0 AND w.st<>'cancel' AND w.kind='flt' AND (w.uid || '|' || w.ym) IN (SELECT value FROM json_each(?)) GROUP BY w.uid, w.ym HAVING SUM(w.ft) > MAX(c.cap) * 3600000)`, JSON.stringify([...new Set(keys)]));
/* 3.49.0 보직자 월 편성 한도: 그 달(ym) 비행 근무 승무시간 합(ms) */
async function crMonFt(db, uids, yms) { const M = {}; if (!uids.length || !yms.length) return M; if (uids.length) {
  ((await db.prepare(`SELECT uid, ym, SUM(ft) AS ft FROM wk_duties WHERE uid IN (SELECT value FROM json_each(?)) AND ym IN (SELECT value FROM json_each(?)) AND st<>'cancel' AND kind='flt' GROUP BY uid, ym`).bind(JSON.stringify(uids), JSON.stringify(yms)).all()).results || []).forEach(r => M[r.uid + '|' + r.ym] = r.ft || 0); } return M; }
async function crPlace(db, P, nd, C, drop, span, cache, away) {
  const lo = (span ? span[0] : nd.s) - CR_WIN, hi = (span ? span[1] : nd.e) + CR_WIN, S = cache ? cache.get(P.id) : await crLoad(db, P.id, lo, hi), rows = S.rows.filter(r => !(drop || []).includes(r.id));
  const overlap = rows.filter(r => r.e > nd.s && r.s < nd.e).map(r => ({ id: r.id, kind: r.kind, s: r.s, e: r.e }));
  const aw = crAwayHit(cache ? S.away : (away || await crAway(db, [P.id], C.tzCo)).get(P.id), nd.s, nd.e); if (aw) overlap.push({ id: 'away', kind: 'away', s: aw.s, e: aw.e, why: aw.why });   // 3.49.0 인사 변동
  /* 새로 생기거나 더 나빠지는 것만 걸러 냄: 「지금 그대로」와 「바꾼 뒤」를 각각 점검해 비교(이미 넘겨서 배정해 둔 위반이 다른 변경을 막지 않게, 그러나 그 위반이 더 커지면 다시 걸리게) */
  let chk = { ok: false, findings: [] }; if (!overlap.length) { const per = crPerson(P), opt = { tz: C.tz }, F = crNew(CREWR.checkPerson(per, S.rows.map(crD), C.cfg, opt).findings, CREWR.checkPerson(per, rows.map(crD).concat([nd]), C.cfg, opt).findings); chk = { ok: !F.some(f => f.sev === 'v'), findings: F }; }
  return { fp: S.fp, lo, hi, overlap, chk, bad: overlap.length || !chk.ok ? 1 : 0 };
}
// 본 작업과 같은 batch. 실제로 생긴 메시지와 당시 구독만 큐에 넣는다.
function fanPlan(R, st, notes) {
  const db=R.db, ids=[];
  for (const n of notes) {
    const card={k:n.k||'crew',st:'info',ttl:String(n.ttl).slice(0,80),
      ln:(n.ln||[]).filter(Boolean).map(x=>String(x).slice(0,120)).slice(0,5)};
    if (n.doc) card.doc=n.doc;
    if(n.op&&/^(ct|rs)$/.test(n.op.pg))card.op=n.op;
    const q=putMsgStmt(db,n.mo||{ch:apvCh(n.uid),uid:'sys',body:card.ttl,card,cond:n.cond});
    st.push(q.stmt); ids.push(q.id);
  }
  const key=pushKey(R.env);
  if (ids.length && key) st.push(db.prepare(`INSERT INTO meta(k,v)
    SELECT 'fan:'||m.id||':'||s.id,json_array(m.id,s.uid,s.id,0,0)
    FROM json_each(?) j JOIN msgs m ON m.id=j.value
    JOIN push_subs s ON s.uid=substr(m.ch,3) AND s.pk=? AND s.last>? AND s.fail<?
    JOIN users u ON u.id=s.uid AND u.bot=0 AND u.del=0`)
    .bind(JSON.stringify(ids),key.tag,now()-PUSH_AGE,PUSH_FAIL));
}
// 별도 요청에서 최대 24기기. 메시지 원문은 큐에 복제하지 않는다.
async function fanDrain(R,key,t,mid) {
  const db=R.db, lease=rid('l');
  const rows=(await db.prepare(`UPDATE meta SET v=json_set(v,'$[3]',?,'$[5]',?)
    WHERE k IN (SELECT k FROM meta WHERE k GLOB ? AND json_extract(v,'$[3]')<=?
    AND (? IS NULL OR json_extract(v,'$[0]') IN (SELECT value FROM json_each(?)))
    ORDER BY k LIMIT ?) RETURNING k,v`).bind(t+120000,lease,"fan:*",t,mid?1:null,
      JSON.stringify([].concat(mid||[])),mid?4:24).all()).results;
  if (!rows.length) return J({ok:true,more:0});
  const jobs=rows.map(x=>JSON.parse(x.v)), ids=JSON.stringify(jobs.map(x=>x[0]));
  const msgs=(await db.prepare(`SELECT id,ch,card,body,ment FROM msgs WHERE id IN
    (SELECT value FROM json_each(?)) AND del=0 AND t>?`).bind(ids,t-PUSH_TTL*1000).all()).results;
  const by=new Map(msgs.map(x=>[x.id,x])), notes=[];
  const allow=new Map();
  if(jobs.some(j=>j[6])){
    const rr=await db.prepare(`SELECT m.id mid,u.id,u.hq,u.dept,u.part,u.stn,c.kind,c.nm,b.mem,w.nm sender
      FROM json_each(?) j JOIN msgs m ON m.id=j.value->>0
      JOIN users u ON u.id=j.value->>1 JOIN users w ON w.id=j.value->>7
      LEFT JOIN channels c ON c.id=m.ch LEFT JOIN ch_mem b ON b.ch=m.ch AND b.uid=u.id
      WHERE NOT coalesce(b.mute,0) AND NOT coalesce(c.del,0)`).bind(JSON.stringify(jobs)).all();
    for(const a of rr.results) allow.set(a.mid+':'+a.id,a);
  }
  for (const [m,uid,device,,,,k] of jobs) {
    const x=by.get(m); if(!x) continue;
    if(k){
      const a=allow.get(m+':'+uid), ch=x.ch;
      if(!a || !(a.kind ? a.mem || a.kind==='pub' && k==='ment' && (x.ment||'').split(',').includes(uid) : fixedOf(a).includes(ch))) continue;
      const nm=pushChNm(a,ch), inv=k==='inv';
      notes.push({m,uid,k,device,ch,t:inv?`#${nm} 초대`:a.sender+(k==='dm'||!nm?'':' · #'+nm),
        b:inv?`${a.sender}님이 채널에 초대했습니다.`:x.body});
      continue;
    }
    if(x.ch!==apvCh(uid)) continue;
    const c=JSON.parse(x.card);
    if(c.st==='skip'||c.st==='wd'||(c.sn&&c.st!=='todo')) continue;
    notes.push({m,uid,device,ch:x.ch,k:'apv',t:c.ttl,b:c.ln.slice(0,2).join(' · ')});
  }
  const res=await pushRun(R,key,notes);
  await db.batch(rows.map(({k},i)=>{
    const [m,,device,,n]=jobs[i], retry=n<3 && res.some(x=>x.sub===device && x.mid===m &&
      (!x.st || x.st===429 || x.st>=500));
    const w=" WHERE k=? AND json_extract(v,'$[5]')=?";
    return retry ? db.prepare("UPDATE meta SET v=json_set(v,'$[3]',?,'$[4]',?)"+w)
      .bind(now()+30000*2**n,n+1,k,lease) : db.prepare('DELETE FROM meta'+w).bind(k,lease);
  }));
  return J({ok:true,more:rows.length===24?1:0});
}
/* 본인 알림: 개인 알림 채널(결재 알림과 같은 곳)에 카드 한 장 + 웹 푸시. 실패해도 본 작업은 그대로 */
async function crNote(R, notes) {
  if(!notes.length)return;
  try { const st=[]; fanPlan(R,st,notes); await R.db.batch(st); } catch {}
}
/* 근무 묶음 한 건 검사 → 저장할 값. 시각 · 구간 검사는 근무 기록과 같은 규칙(wkParse) */
function crPairParse(x, tz) {
  const kind = str(x.kind, 4); if (!CR_KIND.includes(kind)) return '근무 종류가 올바르지 않습니다.';
  const v = wkParse({ kind, s: x.s, e: x.e, legs: (Array.isArray(x.legs) ? x.legs : []).map(l => ({ fl: l && l.fl, dep: l && l.dep, arr: l && l.arr, from: l && l.from, to: l && l.to, dh: l && l.dh, k: l && l.k, pm: l && l.pm, fer: l && l.fer, fp: l && l.fp, fcc: l && l.fcc })), comp: x.comp, restCls: x.restCls, ccExtra: x.ccExtra, acType: x.acType, note: x.note }, tz); if (typeof v === 'string') return v;
  const code = str(x.code, 16).toUpperCase(); if (!/^[A-Z0-9][A-Z0-9\-_/]{1,15}$/.test(code)) return '페어링 번호는 영문 · 숫자 2 ~ 16자로 입력해 주세요.';
  if (kind === 'flt' && !v.legs) return '비행 근무에는 구간이 있어야 합니다.';
  const need = {}; let sum = 0; for (const k of Object.keys(CR_POS)) { const n = x.need && x.need[k] != null ? Number(x.need[k]) : 0; if (!Number.isInteger(n) || n < 0 || n > 20) return '자리 수는 0 ~ 20으로 입력해 주세요.'; if (n) need[k] = n; sum += n; }
  if (!sum) return '자리(필요 인원)를 한 자리 이상 입력해 주세요.';
  const base = str(x.base, 4).toUpperCase(); if (base && !/^[A-Z]{3,4}$/.test(base)) return '기지는 공항 부호로 입력해 주세요.';
  const comp = v.comp || (kind === 'flt' && need.CAP ? 'C' + need.CAP + (need.FO ? 'F' + need.FO : '') : '');
  return { code, rot: str(x.rot, 16).toUpperCase(), kind, s: v.s, e: v.e, ft: v.ft, legs: v.legs, comp, rest_cls: v.rest_cls, cc_extra: v.cc_extra, ac_type: v.ac_type, base, need, ym: v.ym, note: v.note, rk: /^[A-Z0-9\-]{1,120}$/.test(x.rk || '') ? x.rk : crRk(v.legs, kind), cat: ['dom', 'reg', 'mid', 'lh', 'sby'].includes(x.cat) ? x.cat : '', src: x.src === 'bc' ? 'bc' : '', posn: str(x.posn, 60) };
}
/* W473-04: 노선 키가 없으면(직접 등록) 첫 출발지 + 모든 도착지 전체 경로 — 지난달 노선별 횟수 · 균형 계산 */
function crRk(legs, kind) { const L = jp(legs, []).filter(l => !l.dh); if (!L.length) return kind === 'hsb' || kind === 'asb' ? 'SBY' : ''; return [L[0].from].concat(L.map(l => l.to)).join('-').slice(0, 120); }   /* W480-15: 12구간(13공항 × 4자 + 구분)도 잘리지 않게 120자 */
/* 회사 규정 값(법정 기본값을 덮는 부분만 저장) 검사: 숫자 · 짧은 글만, 그리고 실제로 한 번 계산해 봄 */
function crRulesOk(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || JSON.stringify(o).length > 6000 || Object.keys(o).some(k => !['fc', 'cc', 'yearTz'].includes(k))) return false;
  const walk = (v, d) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= -12 && v <= 1e9) || (typeof v === 'string' && v.length <= 20) || (d < 6 && Array.isArray(v) && v.length <= 40 && v.every(x => walk(x, d + 1))) || (d < 6 && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 40 && Object.values(v).every(x => walk(x, d + 1)));
  if (!walk(o, 0)) return false;
  try { const cfg = CREWR.config(o), s = 1750000000000, d = { id: 'x', kind: 'flt', s, e: s + 5 * 3600e3, legs: [{ dep: s + 3600e3, arr: s + 4 * 3600e3, from: 'ICN', to: 'NRT' }], comp: 'C1F1' };
    for (const role of ['fc', 'cc']) { const r = CREWR.checkPerson({ id: 'p', role, base: 'ICN', quals: [] }, [d, Object.assign({}, d, { id: 'y', s: s + 30 * 3600e3, e: s + 35 * 3600e3, legs: [{ dep: s + 31 * 3600e3, arr: s + 34 * 3600e3, from: 'NRT', to: 'ICN' }] })], cfg, { asOf: s }); if (!r || !Array.isArray(r.findings) || r.findings.some(f => (f.val != null && !Number.isFinite(f.val)) || (f.lim != null && !Number.isFinite(f.lim))) || Object.values(r.stat).some(v => v != null && typeof v === 'number' && Number.isNaN(v))) return false; }
    return typeof CREWR.restNeed(cfg.fc.rest, 10) === 'number' && cfg.cc.fdp.length > 0 && cfg.cc.fdp.every(x => x && Number.isFinite(x.fdp) && Number.isFinite(x.rest));
  } catch (e) { return false; }
}
/* 기간 안의 작성 중 배정을 한꺼번에 확정(발행). 가상 승무원 명부(demo = 2)는 알림 없이 확인된 것으로 둠 */
/* W480-01: 월간 대상 = 그 달에 근무가 하나라도 있는 로테이션 전체(달을 넘는 앞뒤 근무 포함) + 로테이션 번호 없는 독립 페어링은 그 달에 시작하는 것만. 미리 보기 · 집계 · 확정 · 통지가 같은 조건을 씀 */
const CR_REF = `COALESCE(CASE WHEN legs<>'' AND json_valid(legs) THEN json_extract(legs, '$[0].dep') END, s)`;   /* 근무가 어느 달 것인지: 첫 구간 출발(구간 없으면 출근) — 1월 1일 새벽 편의 출근이 12월 31일이어도 1월 */
const crMon = (lo, hi) => ({ sql: `ref IN (SELECT id FROM cr_pairs WHERE st='open' AND s>=? AND s<? AND ((rot='' AND ${CR_REF}>=? AND ${CR_REF}<?) OR rot IN (SELECT rot FROM cr_pairs WHERE rot<>'' AND st='open' AND s>=? AND s<? AND ${CR_REF}>=? AND ${CR_REF}<?)))`, b: [lo - 60 * 864e5, hi + 60 * 864e5, lo, hi, lo - 2 * 864e5, hi + 2 * 864e5, lo, hi] });   /* W482-01: 그 달에 시작하는 근무가 하나라도 있는 로테이션 전체(앞뒤 달 근무 포함). 로테이션 번호 = 편명 + 월일 → 앞뒤 60일 안에서는 겹치지 않음 */
/* W480-13: 근무 하나만으로도 규정(비행근무시간 · 승무시간 · 편성 인원)을 넘는 페어링 — 등록 · 수정 때 막음 */
function crLegal(v, C, i) { if (v.kind !== 'flt') return ''; const d = crD({ id: 'x' + (i || 0), kind: v.kind, s: v.s, e: v.e, legs: v.legs, comp: v.comp, rest_cls: v.rest_cls, cc_extra: v.cc_extra, ac_type: v.ac_type });
  for (const role of ['fc', 'cc']) { if (!Object.keys(v.need).some(k => CR_POS[k] === role)) continue; const f = CREWR.checkPerson({ id: 'x', role, base: v.base, quals: [] }, [d], C.cfg, { tz: C.tz }).findings.find(x => x.sev === 'v'); if (f) return `규정을 넘는 근무라 등록할 수 없습니다(${role === 'fc' ? '운항' : '객실'}): ${f.msg}`; } return ''; }
async function crPublish(R, from, to, tz, t, mon, again, scope) {
  const db = R.db, day = ms => { const d = new Date(ms + tz * 3600e3).toISOString(); return d.slice(5, 7) + '/' + d.slice(8, 10); };
  const MR = mon ? crMon(from, to) : { sql: `s>=? AND s<?`, b: [from, to] }, RNG = MR.sql, BR = MR.b;
  let W = `src='crew' AND ref<>'' AND st='plan' AND ${RNG} AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`;
  if (scope) { W+=' AND uid IN (SELECT value FROM json_each(?))'; BR.push(JSON.stringify(scope)); }
  const sql=`SELECT uid,COUNT(*) n,(SELECT demo FROM users WHERE id=wk_duties.uid) demo
    FROM wk_duties WHERE ${W} GROUP BY uid ORDER BY uid`;
  const who=(await db.prepare(sql).bind(...BR).all()).results;
  const st=[crGuard(db,`(SELECT json_group_array(json_array(uid,n,demo)) FROM (${sql}))=?`,
    ...BR, JSON.stringify(who.map(x=>[x.uid,x.n,x.demo]))),
    db.prepare(`UPDATE wk_duties SET st='pub', pub0=CASE WHEN pub0>0 THEN pub0 ELSE ? END, ack_t=CASE WHEN uid IN (SELECT id FROM users WHERE demo=2) THEN ? ELSE 0 END WHERE ${W}`).bind(t, t, ...BR), bump(db)];
  if (mon) {
    st.push(crGuard(db,`EXISTS(SELECT 1 FROM cr_month WHERE ym=? AND pub_t>0)=?`,mon,+again),
      db.prepare(`UPDATE wk_duties SET pym=?${again?'':',pub0=?,o_s=s,o_e=e,o_uid=uid'}
        WHERE src='crew' AND ref<>'' AND st IN ('pub','done') AND pym='' AND ${RNG}`)
        .bind(mon,...(again?[]:[t]),...BR),
      db.prepare(`INSERT INTO cr_month(ym,st,pub_t,pub_by,u) VALUES(?,'pub',?,?,?)
        ON CONFLICT(ym) DO UPDATE SET st='pub',pub_t=CASE WHEN pub_t>0 THEN pub_t ELSE excluded.pub_t END,
        pub_by=CASE WHEN pub_t>0 THEN pub_by ELSE excluded.pub_by END,u=excluded.u`).bind(mon,t,R.me.id,t));
  }
  fanPlan(R,st,who.filter(x=>x.demo!=null && x.demo!==2).map(x => ({ uid: x.uid, ttl: `[${again ? '스케줄 변경 확정' : '스케줄 확정'}] ${day(from)} ~ ${day(to - 1)}`, ln: [again ? `확정 뒤 새로 더해진 근무 ${x.n}건` : `새로 확정된 근무 ${x.n}건`, '내 스케줄에서 내용을 보고 「스케줄 확인」을 눌러 주세요.'] })));
  const r=await crBatch(db,st);
  return r.err ? r : {n:r.rs[1].meta.changes,people:who.length};
}
/* 판 23 Cloudflare D1 아끼기: 자동 편성 묶음 작업(명부 · 페어링 · 배정 · 지우기 · 알림)이 하루에 쓰는 행 수(색인 포함 추정)를 세고 한도를 넘으면 막음.
   D1 무료 한도는 하루 10만 행 쓰기 — 기본 한도 5만 행으로 평소 업무 몫을 남김. 관리자(crew 4 전사)가 바꿀 수 있음 */
const CR_WC = { duty: 5, pair: 3, person: 7, alert: 3 }, CR_WCAP = 50000;
async function crBudget(db, tz) { const day = new Date(now() + tz * 3600e3).toISOString().slice(0, 10), r = await db.prepare(`SELECT k, v FROM settings WHERE k IN ('crew_wq','crew_wcap')`).all(), M = {}; (r.results || []).forEach(x => M[x.k] = x.v);
  const q = String(M.crew_wq || '').split(':'), cap = Math.max(1000, Number(M.crew_wcap) || CR_WCAP); return { day, used: q[0] === day ? Number(q[1]) || 0 : 0, cap }; }
async function crSpend(db, tz, rows) { const B = await crBudget(db, tz); if (B.used + rows > B.cap) return { err: `오늘 자동 편성에 쓸 수 있는 저장 한도를 넘습니다(오늘 ${B.used.toLocaleString()} + 이번 ${rows.toLocaleString()} > 한도 ${B.cap.toLocaleString()}행, Cloudflare D1 무료 사용량 보호). 범위를 줄이거나 내일 이어서 해 주세요.`, B };
  /* W480-05: 동시에 저장해도 한도를 넘지 않게 — 같은 묶음(트랜잭션) 안에서 다시 확인(guard)하고 「더하기」로 올림(읽은 값을 덮어쓰지 않음) */
  const used = `CAST(CASE WHEN substr(COALESCE((SELECT v FROM settings WHERE k='crew_wq'), ''), 1, 10) = ?1 THEN substr((SELECT v FROM settings WHERE k='crew_wq'), 12) ELSE '0' END AS INTEGER)`;
  return { st: [db.prepare(`INSERT INTO cr_guard(k) SELECT NULL WHERE NOT (${used} + ?2 <= ?3)`).bind(B.day, rows, B.cap),
    db.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_wq', ?1 || ':' || ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?1 || ':' || (${used} + ?2), u = ?3`).bind(B.day, rows, now())], B }; }
/* W482-06: 막지 않고 사용량만 더함(알림처럼 한도를 넘어도 남겨야 하는 쓰기) */
async function crAdd(db, tz, rows) { const B = await crBudget(db, tz), used = `CAST(CASE WHEN substr(COALESCE((SELECT v FROM settings WHERE k='crew_wq'), ''), 1, 10) = ?1 THEN substr((SELECT v FROM settings WHERE k='crew_wq'), 12) ELSE '0' END AS INTEGER)`;
  return db.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_wq', ?1 || ':' || ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?1 || ':' || (${used} + ?2), u = ?3`).bind(B.day, rows, now()); }
const CR_CFGCHG = '계산한 뒤에 규정 값이 바뀌었습니다. 미리 보기 · 자동 배정을 다시 해 주세요.';   // W524-03
const CR_BUSY = '저장 한도를 넘었거나 그 사이에 다른 사람이 바꿨습니다. 다시 불러와 주세요.';
async function crBatch(db, list) { try { return { rs: await db.batch(list) }; } catch (e) { if (crRace(e) || /UNIQUE/i.test(String(e && e.message))) return { err: E(CR_BUSY, 409) }; throw e; } }
const CR_SUR = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반라왕금옥육인맹제모탁국어은편용'.split(''),
  CR_GIV = ['민준', '서연', '도윤', '지우', '시우', '하은', '주원', '서윤', '예준', '지민', '하준', '수아', '지호', '윤서', '준우', '채원', '현우', '지유', '건우', '다은', '우진', '은서', '선우', '소율', '서진', '예린', '연우', '시은', '유준', '하린', '정우', '수빈', '승우', '지안', '시윤', '예은', '민재', '유나', '현준', '채은', '지환', '소윤', '태윤', '나은', '준서', '가은', '도현', '세아', '재윤', '아린', '은우', '다인', '성민', '유진', '재원', '혜원', '동현', '수연', '태민', '보람'];
const CR_EXK = ['obs', 'ojt', 'dh', 'mx', 'ins', 'oth'];   // 추가 탑승자: 옵저버 · OJT(교육) · 데드헤드(편승) · 탑승정비 · 점검관 · 기타
const CR_LOG = { pair: ['cr_pair_new', 'cr_pair_put', 'cr_pair_del', 'cr_actual', 'cr_gen_clear'], asg: ['cr_assign', 'cr_unassign', 'cr_plan'], pub: ['cr_publish', 'cr_ack', 'cr_month', 'cr_remind'], bc: ['cr_alert', 'cr_alert_done'], sw: ['cr_swap_req', 'cr_swap_cancel', 'cr_swap_rej', 'cr_swap_ok', 'cr_swap_accept', 'cr_swap_decline'], cfg: ['cr_cfg'] };
async function crewApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body, q = R.url.searchParams, GC = await aclOf(db, u, 'crew'), top = aclTop(GC).lvl, pv = aclAll(GC, 2) || top >= 3, tz = await coTz(db), t = now();   /* 3.134.0: pv = 스케줄 담당(전사 조회 2 이상 또는 편성 3 이상 — 범위 편성 담당 포함). 조회 단계(2)만 받은 부서장 · 본부장 · 범위 조회자는 편성 화면 · 전체 스케줄 대신 「팀 스케줄」(crew/team) */
  const day = ms => { const d = new Date(ms + tz * 3600e3).toISOString(); return d.slice(5, 7) + '/' + d.slice(8, 10) + ' ' + d.slice(11, 16); }, userOf = async id => id ? await db.prepare(`SELECT id, nm, dept, hq FROM users WHERE id=? AND (bot=0 OR demo IN (1,2))`).bind(id).first() : null;
  const closed = async ym => !!(await db.prepare(`SELECT 1 AS x FROM wk_close WHERE ym=? AND st='closed'`).bind(ym).first()), run = async st => { try { await db.batch(st.concat([bump(db)])); return null; } catch (e) { if (crRace(e)) return E(CR_RACE, 409); throw e; } };
  const userMap = async () => { const M = {}; ((await db.prepare(`SELECT id, nm, dept, hq, demo FROM users WHERE bot=0 OR demo IN (1,2)`).all()).results || []).forEach(x => M[x.id] = x); return M; };
  const apM = {}, ap = async ym => { if (!(ym in apM)) apM[ym] = !!(ym && await db.prepare(`SELECT 1 AS x FROM cr_month WHERE ym=? AND pub_t>0`).bind(ym).first()); return apM[ym] ? '[확정 후] ' : ''; };   // 3.54.0: 월간 확정(발행)한 달의 변경은 이력에 「확정 후」
  const voidSw = id => db.prepare(`UPDATE cr_swaps SET st='void', ok_t=?, memo='근무가 바뀌어 닫힘' WHERE st IN ('req','acc') AND (a_duty=? OR b_duty=?)`).bind(t, id, id);
  const byUid = async (ids, lo, hi) => { const M = {}; for (let i = 0; i < ids.length; i += 80) { const part = ids.slice(i, i + 80); ((await db.prepare(`SELECT * FROM wk_duties WHERE uid IN (${part.map(() => '?').join(',')}) AND st<>'cancel' AND e>? AND s<? ORDER BY s`).bind(...part, lo, hi).all()).results || []).forEach(r => (M[r.uid] = M[r.uid] || []).push(r)); } return M; };
  /* ── 설정: 회사 규정 값 · 공항 시차 · 자리별 설 수 있는 등급 ── */
  if (p[1] === 'cfg' && m === 'GET') { const C = await crCfg(db); return J({ ok: true, set: C.raw, fill: C.fill, basis: C.cfg.basis, pos: CR_POS, rank: CR_RANK, tz, now: t, can: { set: aclAll(GC, 4) ? 1 : 0, plan: top >= 3 ? 1 : 0, view: pv ? 1 : 0, team: top >= 2 ? 1 : 0, force: top >= 4 ? 1 : 0 } }); }
  if (p[1] === 'cfg' && m === 'POST') {
    if (!aclAll(GC, 4)) return NF(); const old = (await crCfg(db)).raw, rules = b.rules == null ? old.rules : b.rules, tzs = b.tz == null ? old.tz : b.tz, fill = b.fill == null ? old.fill : b.fill, auto = b.auto == null ? old.auto : b.auto;   /* 3.52.1: 보내지 않은 묶음은 그대로 둠 */
    { const bad = crAutoBad(auto); if (bad) return E(bad); }
    if (!crRulesOk(rules)) return E('규정 값이 올바르지 않습니다. 숫자와 표의 모양을 확인해 주세요.');
    if (typeof tzs !== 'object' || Array.isArray(tzs) || Object.keys(tzs).length > 400 || Object.entries(tzs).some(([k, v]) => !/^[A-Z]{3,4}$/.test(k) || typeof v !== 'number' || !(v >= -12 && v <= 14))) return E('공항 시차는 공항 부호와 -12 ~ 14 사이의 숫자로 입력해 주세요.');
    if (typeof fill !== 'object' || Array.isArray(fill) || Object.entries(fill).some(([k, v]) => !CR_POS[k] || !Array.isArray(v) || !v.length || v.some(x => !CR_RANK[CR_POS[k]].includes(x)))) return E('자리별 등급이 올바르지 않습니다.');
    const v = JSON.stringify({ rules, tz: tzs, fill, auto }); await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_cfg', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(v, t), bump(db)]); await audit(R, 'cr_cfg', v); return J({ ok: true });
  }
  /* ── 승무원 명부: 등급 · 기종 ── */
  if (p[1] === 'people' && m === 'GET') { const AWp = pv ? await crAway(db, null, await coTz(db)) : new Map(), lim = t - 40 * 864e5; return J({ ok: true, rows: (await crPeople(db)).filter(x => x.id === u.id || (pv && aclCan(GC, u, 2, x))).map(x => { const o = crP(x), A = (AWp.get(x.id) || []).filter(a => a.e > lim); if (A.length) o.away = A.map(a => [a.s, a.e, aclCan(GC, u, 3, x) ? a.why : a.lv ? '휴가' : '배정 제외']); return o; }) }); }   // 3.49.0: 근무할 수 없는 기간(인사 변동) · 보직자 한도
  /* 3.49.0 인사 변동과 겹친 근무: 입사 전 · 휴직 · 퇴직 · 정직 기간에 남아 있는 작성 중 · 확정 배정(앞으로의 근무만) — 편성 필요 화면에서 교체 */
  /* 3.58.0 맞교대 상대 근무: 같은 직군 · 같은 본부 동료의 확정된 앞으로의 근무(내 근무 앞뒤 기간) */
  if (p[1] === 'mates' && u.role === 'V') return NF();
  if (p[1] === 'mates' && p[2] && p[3] === 'duties' && m === 'GET') {
    const me = await db.prepare(`SELECT e.job, x.dept, x.hq FROM hr_emp e JOIN users x ON x.id=e.uid WHERE e.uid=?`).bind(u.id).first(), o = await db.prepare(`SELECT e.job, x.dept, x.hq FROM hr_emp e JOIN users x ON x.id=e.uid AND x.del=0 WHERE e.uid=? AND e.st='on'`).bind(p[2]).first();
    if (!me || !o || p[2] === u.id || !['fc', 'cc'].includes(me.job) || o.job !== me.job || (me.hq ? o.hq !== me.hq : o.dept !== me.dept)) return NF();
    const lo = Math.max(t, Math.floor(Number(q.get('from')) || t)), hi = Math.min(lo + 40 * 864e5, Math.floor(Number(q.get('to')) || lo + 14 * 864e5));
    const rows = (await db.prepare(`SELECT id, note, s, e, pos, kind FROM wk_duties WHERE uid=? AND src='crew' AND ref<>'' AND st='pub' AND s>=? AND s<? ORDER BY s LIMIT 60`).bind(p[2], lo, hi).all()).results || [];
    return J({ ok: true, rows: rows.map(r => ({ id: r.id, code: r.note, s: r.s, e: r.e, pos: r.pos, kind: r.kind })) });
  }
  if (p[1] === 'mates' && m === 'GET') {   // W510-11: 근무 양도 상대 — 나와 같은 직군(운항 · 객실) 승무원 명부 가운데 같은 본부(본부가 없으면 같은 부서), 로그인할 수 있는 사람만
    const me = await db.prepare(`SELECT e.job, x.dept, x.hq FROM hr_emp e JOIN users x ON x.id=e.uid WHERE e.uid=?`).bind(u.id).first(); if (!me || !['fc', 'cc'].includes(me.job)) return J({ ok: true, rows: [] });
    const qq = str(q.get('q'), 20), scope = me.hq ? `x.hq=?` : `x.dept=?`;
    const rows = (await db.prepare(`SELECT x.id, x.nm, x.dept, x.ttl FROM users x JOIN hr_emp e ON e.uid=x.id AND e.job=? AND e.st='on' WHERE x.id<>? AND x.del=0 AND (x.bot=0 OR x.demo=1) AND ${scope}${qq ? ' AND x.nm LIKE ?' : ''} ORDER BY x.dept, x.nm LIMIT 40`).bind(me.job, u.id, me.hq || me.dept || '', ...(qq ? ['%' + qq + '%'] : [])).all()).results || [];
    return J({ ok: true, rows });
  }
  if (p[1] === 'hrconf' && m === 'GET') {
    if (!pv) return NF(); const AWa = await crAway(db, null, tz), U = [...AWa.keys()].filter(id => AWa.get(id).some(a => a.e > t)), out = [];
    const spans=U.flatMap(id=>AWa.get(id).map(a=>[id,a.s,a.e]));
    if(spans.length){
      for(const r of (await db.prepare(`SELECT DISTINCT w.id,w.uid,w.s,w.e,w.st,w.pos,w.ref,w.note,x.nm,x.dept,x.hq
        FROM json_each(?) j JOIN wk_duties w ON w.uid=j.value->>0 JOIN users x ON x.id=w.uid
        WHERE w.src='crew' AND w.ref<>'' AND w.st IN ('plan','pub') AND w.e>?
        AND w.s<j.value->>2 AND w.e>j.value->>1 ORDER BY w.s`).bind(JSON.stringify(spans),t).all()).results){
        const a = crAwayHit(AWa.get(r.uid), r.s, r.e); if (a && aclCan(GC, u, 2, { id: r.uid, dept: r.dept || '', hq: r.hq || '' })) out.push({ id: r.id, uid: r.uid, nm: r.nm, pair: r.ref, code: r.note, pos: r.pos, s: r.s, e: r.e, st: r.st, why: aclCan(GC, u, 3, { id: r.uid, dept: r.dept, hq: r.hq }) ? a.why : a.lv ? '휴가' : '배정 제외' }); } }
    return J({ ok: true, rows: out.sort((a, c) => a.s - c.s).slice(0, 300) });
  }
  /* 3.53.0 바차트 편 하나 → 그 편을 가진 페어링 · 배정 승무원(자리 · 이름 · 상태) · 추가 탑승자. GD(General Declaration) 화면이 씀 */
  if (p[1] === 'leg' && m === 'GET') {
    if (!pv) return NF(); const k = str(q.get('k'), 80).replace(/[%_\\"]/g, ''); if (!k) return E('편을 지정해 주세요.');
    const P = ((await db.prepare(`SELECT id, code, need, st, legs FROM cr_pairs WHERE st='open' AND legs LIKE ? LIMIT 10`).bind('%"k":"' + k + '"%').all()).results || []).filter(x => (jp(x.legs, []) || []).some(l => l.k === k && !l.dh));
    const ids = P.map(x => x.id), crew = ids.length ? ((await db.prepare(`SELECT w.uid, w.pos, w.st, w.ref, u.nm, u.ttl, c.rnk FROM wk_duties w JOIN users u ON u.id=w.uid LEFT JOIN cr_crew c ON c.uid=w.uid WHERE w.src='crew' AND w.st<>'cancel' AND w.ref IN (${ids.map(() => '?').join(',')}) ORDER BY w.pos, u.nm`).bind(...ids).all()).results || []) : [];
    const ex = (await db.prepare(`SELECT id, kind, uid, nm, note, by_uid, t FROM cr_extra WHERE k=? AND del=0 ORDER BY t`).bind(k).all()).results || [];
    return J({ ok: true, pairs: P.map(x => ({ id: x.id, code: x.code, need: jp(x.need, {}) })), crew: crew.map(r => ({ uid: r.uid, nm: r.nm, pos: r.pos, st: r.st, rnk: r.rnk || '', ttl: r.ttl || '' })), extra: ex, can: { plan: top >= 3 ? 1 : 0 } });
  }
  if (p[1] === 'extra' && !p[2] && m === 'POST') {   // 추가 탑승자 넣기 — crew 3
    if (top < 3) return NF(); const k = str(b.k, 80), kind = str(b.kind, 6), nm = str(b.nm, 40), uid = str(b.uid, 40), note = str(b.note, 100), dep = Number(b.dep) || 0, fn = str(b.fn, 12);
    if (!k || !nm) return E('편과 이름을 입력해 주세요.'); if (!CR_EXK.includes(kind)) return E('탑승 구분을 골라 주세요.');
    if (uid && !(await db.prepare(`SELECT 1 AS x FROM users WHERE id=? AND del=0`).bind(uid).first())) return E('직원을 찾을 수 없습니다.');
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM cr_extra WHERE k=? AND del=0`).bind(k).first(); if (n && n.n >= 30) return E('한 편에 30명까지 넣을 수 있습니다.');
    const id = rid('cx'), rx = await db.batch([db.prepare(`INSERT INTO cr_extra(id, k, fn, dep, kind, uid, nm, note, by_uid, t) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM cr_extra WHERE k=? AND del=0) < 30`).bind(id, k, fn, dep, kind, uid, nm, note, u.id, t, k), bump(db)]); if (!rx[0].meta.changes) return E('한 편에 30명까지 넣을 수 있습니다.');   /* W524-05: 동시에 넣어도 30명 */ await audit(R, 'cr_extra', `${fn} ${kind} ${nm}`); return J({ ok: true, id });
  }
  if (p[1] === 'extra' && p[2] && p[3] === 'del' && m === 'POST') { if (top < 3) return NF(); const r = await db.prepare(`UPDATE cr_extra SET del=1 WHERE id=? AND del=0`).bind(str(p[2], 40)).run(); if (!r.meta || !r.meta.changes) return NF(); await audit(R, 'cr_extra_del', p[2]); return J({ ok: true }); }
  if (p[1] === 'people' && m === 'POST') {
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 200) : []; if (!rows.length) return E('넣을 줄이 없습니다.'); const M = {}; (await crPeople(db, [...new Set(rows.map(x => str(x && x.uid, 40)).filter(Boolean))])).forEach(x => M[x.id] = x);
    const st = [], bad = []; rows.forEach((x, i) => { const P = M[str(x && x.uid, 40)]; if (!P || !aclCan(GC, u, 3, P)) return bad.push([i, '승무원이 아니거나 권한 밖의 사람입니다.']);
      const rnk = str(x.rank, 4), types = Array.isArray(x.types) ? [...new Set(x.types.map(y => str(y, 6).toUpperCase()))] : null; if (!CR_RANK[P.job].includes(rnk)) return bad.push([i, '직군에 맞지 않는 등급입니다.']); if (!types || types.length > 10 || types.some(y => !/^[A-Z0-9]{2,6}$/.test(y))) return bad.push([i, '기종은 영문 · 숫자 2 ~ 6자로 10개까지 입력해 주세요.']);
      const cap = x.cap == null ? (P.cap || 0) : typeof x.cap === 'boolean' || String(x.cap).trim() === '' ? NaN : Number(x.cap); if (!(Number.isInteger(cap) && cap >= 0 && cap <= 200)) return bad.push([i, '월 편성 한도는 0 ~ 200 사이의 정수(시간)로 입력해 주세요(0 = 한도 없음).']);
      st.push(db.prepare(`INSERT INTO cr_crew(uid, rnk, types, cap, u) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET rnk=excluded.rnk, types=excluded.types, ${x.cap == null ? '' : 'cap=excluded.cap, '}u=excluded.u`).bind(P.id, rnk, JSON.stringify(types), cap, t)); });   /* W514-03: 한도를 안 보내면 cap 칸은 건드리지 않음(그사이 다른 담당자가 정한 한도 보존) */
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad }, 400); await db.batch(st.concat([bump(db)])); await audit(R, 'cr_people', String(st.length)); return J({ ok: true, n: st.length });
  }
  /* ── 근무 묶음 ── */
  /* 3.134.0 팀 스케줄: 부서장 · 본부장 · 범위 담당(crew 2, 범위 안)은 팀원의 확정 근무(확정 · 운항 완료)와 휴가 표시만 읽음 — 작성 중 근무 · 범위 밖 사람은 안 보임. 전사 담당은 부서를 골라 봄. 300명이 넘으면 부서를 고르게 함 */
  if (p[1] === 'team' && m === 'GET') { if (top < 2) return NF(); const from = Number(q.get('from')), to = Number(q.get('to')); if (!(from > 0 && to > from && to - from <= 35 * 864e5)) return E('기간을 35일 안에서 지정해 주세요.');
    const all = (await crPeople(db)).filter(x => x.est !== 'out' && aclCan(GC, u, 2, x)), DC = new Map(); all.forEach(x => DC.set(x.dept || '', (DC.get(x.dept || '') || 0) + 1));
    const dp = q.has('dept') ? str(q.get('dept'), 40) : null; const group = dp != null ? all.filter(x => (x.dept || '') === dp) : all;
    const pick = all.length > 300, pages = Math.max(1, Math.ceil(group.length / 300));
    const page = Math.min(pages - 1, Math.max(0, Math.floor(Number(q.get('page')) || 0)));
    const P = pick && dp == null ? [] : group.slice(page * 300, page * 300 + 300);
    const af = q.get('after') || '', j = af.indexOf(':'), at = j > 0 ? Number(af.slice(0, j)) : -1;
    if (af && (j < 1 || !Number.isSafeInteger(at) || at < 0 || j === af.length - 1)) return E('조회 위치를 확인해 주세요.');
    const D = P.length ? ((await db.prepare(`SELECT w.id, w.uid, w.kind, w.s, w.e, w.st, w.pos, w.legs, c.code FROM wk_duties w LEFT JOIN cr_pairs c ON c.id=w.ref AND w.ref<>'' WHERE w.uid IN (SELECT value FROM json_each(?)) AND w.s<? AND w.e>? AND w.st<>'cancel' AND (w.st IN ('pub', 'done') OR w.kind='lv') AND (w.s,w.id)>(?,?) ORDER BY w.s, w.id LIMIT 6001`).bind(JSON.stringify(P.map(x => x.id)), to, from, at, af.slice(j + 1)).all()).results || []) : [];
    const next = D.length > 6000 ? D[5999].s + ':' + D[5999].id : '';
    if (next) D.pop();
    return J({ ok: true, page, pages, next, from, to, all: pv ? 1 : 0, pick: pick ? 1 : 0, dept: dp, depts: [...DC].sort((a, b) => a[0].localeCompare(b[0], 'ko')).map(([nm, n]) => ({ nm, n })), people: P.map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', rank: x.rnk || '', base: x.base || '', job: x.job })), rows: D.map(r => ({ id: r.id, uid: r.uid, kind: r.kind, s: r.s, e: r.e, st: r.kind === 'lv' ? '' : r.st, pos: r.kind === 'lv' ? '' : r.pos || '', code: r.kind === 'lv' ? '' : r.code || '', legs: r.kind === 'lv' ? [] : jp(r.legs, []).map(l => [l.from || '', l.to || '', l.dep || 0, l.arr || 0, l.dh ? 1 : 0, l.fl || '']) })) }); }
  if (p[1] === 'pairs' && !p[2] && m === 'GET') {   // 짜는 사람(crew 2 이상) = 전부, 승무원 본인 = 자기가 공지받은 묶음과 같이 타는 사람
    const from = Number(q.get('from')), to = Number(q.get('to')); if (!(from > 0 && to > from && to - from <= 100 * 864e5)) return E('기간(from · to)을 100일 안에서 지정해 주세요.');
    if (q.get('lite')) {   // 판 23: 사람 이름 없이 자리별 배정 수만(작성 중 · 확정) — 달 전체를 나눠 받음(after = 앞 장의 마지막 「시작:번호」)
      if (!pv) return NF(); const af = String(q.get('after') || '').split(':'), as = Number(af[0]) || 0, ai = af[1] || '', PG = 1200;
      const rows = (await db.prepare(`SELECT * FROM cr_pairs WHERE st='open' AND s>=? AND s<? AND (s>? OR (s=? AND id>?)) ORDER BY s, id LIMIT ${PG}`).bind(from, to, as, as, ai).all()).results || []; if (!rows.length) return J({ ok: true, rows: [], next: '' });
      const F = {}; ((await db.prepare(`SELECT ref, pos, SUM(CASE WHEN st='plan' THEN 1 ELSE 0 END) AS a, SUM(CASE WHEN st<>'plan' THEN 1 ELSE 0 END) AS b FROM wk_duties WHERE src='crew' AND ref<>'' AND st<>'cancel' AND s>=? AND s<=? GROUP BY ref, pos`).bind(rows[0].s, rows[rows.length - 1].s).all()).results || []).forEach(r => (F[r.ref] = F[r.ref] || {})[r.pos] = [r.a, r.b]);
      return J({ ok: true, rows: rows.map(x => Object.assign(crPairOut(x), { fill: F[x.id] || {} })), next: rows.length === PG ? rows[PG - 1].s + ':' + rows[PG - 1].id : '' });
    }
    const pairs = (await db.prepare(`SELECT * FROM cr_pairs WHERE s>=? AND s<? ORDER BY s, code LIMIT 3000`).bind(from, to).all()).results || [], A = {};
    ((await db.prepare(`SELECT w.id, w.uid, w.ref, w.pos, w.st, w.ack_t, w.ovr, w.s, w.e, w.o_s, w.o_e, x.nm FROM wk_duties w JOIN users x ON x.id=w.uid WHERE w.src='crew' AND w.ref<>'' AND w.s>=? AND w.s<? ORDER BY w.t LIMIT 30000`).bind(from, to).all()).results || []).forEach(r => (A[r.ref] = A[r.ref] || []).push(r));
    const out = []; for (const x of pairs) { const rows = A[x.id] || [], mine = rows.find(r => r.uid === u.id && (r.st === 'pub' || r.st === 'done')) || rows.find(r => r.uid === u.id && r.st === 'cancel' && !r.ack_t); if (!pv && !mine) continue;
      out.push(Object.assign(crPairOut(x), { crew: rows.filter(r => pv ? r.st !== 'cancel' || r.ack_t === 0 : r === mine || (mine.st !== 'cancel' && (r.st === 'pub' || r.st === 'done'))).map(r => ({ id: r.id, uid: r.uid, nm: r.nm, pos: r.pos, st: r.st, os: r.o_s > 0 && (r.o_s !== r.s || r.o_e !== r.e) ? r.o_s : 0, ack: r.ack_t ? 1 : 0, ovr: pv ? r.ovr || '' : '' })) })); }
    return J({ ok: true, rows: out });
  }
  if (p[1] === 'pairs' && !p[2] && m === 'POST') {   // 새 묶음 여러 건
    if (top < 3) return NF(); if (b.cfgSig != null && b.cfgSig !== JSON.stringify((await crCfg(db)).raw.auto)) return E(CR_CFGCHG, 409);   // W524-03
    if (Array.isArray(b.rows) && b.rows.length > 300) return E('한 번에 300개까지 넣을 수 있습니다.'); const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) return E('넣을 줄이 없습니다.'); const st = [], ids = [], bad = [], CC0 = await crCfg(db);
    /* W480-13: 근무 하나만으로도 규정(비행근무시간 · 승무시간 · 편성 인원)을 넘는 페어링은 저장하지 않음 — 그 자리에 들어갈 사람이 없으므로 */
    const legal = (v, i) => crLegal(v, CC0, i);
    rows.forEach((x, i) => { const v = crPairParse(x || {}, tz); if (typeof v === 'string') return bad.push([i, v]); const lg = legal(v, i); if (lg) return bad.push([i, lg]); const id = rid('cp'); ids.push(id);
      st.push(db.prepare(`INSERT INTO cr_pairs(id, code, rot, kind, s, e, ft, legs, comp, rest_cls, cc_extra, ac_type, base, need, st, ym, note, by_uid, t, u, rev, rk, cat, src, posn) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,'open',?,?,?,?,?,1,?,?,?,?)`).bind(id, v.code, v.rot, v.kind, v.s, v.e, v.ft, v.legs, v.comp, v.rest_cls, v.cc_extra, v.ac_type, v.base, JSON.stringify(v.need), v.ym, v.note, u.id, t, t, v.rk, v.cat, v.src, v.posn)); });
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad }, 400); const nBc = rows.filter(x => x && x.src === 'bc').length, W = nBc ? await crSpend(db, tz, nBc * CR_WC.pair) : null;   /* W482-06: 바차트 줄만 셈 */ if (W && W.err) return E(W.err, 429);   // W480-09: 바차트 자동 편성(src = bc) 등록은 건수와 상관없이 하루 한도에 셈 · 손으로 하는 등록은 세지 않음
    { const B0 = await crBatch(db, (W ? W.st : []).concat(st, b.more ? [] : [bump(db)])); if (B0.err) return B0.err; } await audit(R, 'cr_pair_new', rows.map(x => str((x || {}).code, 16)).slice(0, 20).join(', ') + (rows.length > 20 ? ` 외 ${rows.length - 20}개` : '')); return J({ ok: true, ids });
  }
  /* 3.55.0 실적 시각 보기: 운항이 끝난(done) 배정 하나의 출근 · 퇴근 실적과 구간별 블록 아웃 · 인 */
  if (p[1] === 'pairs' && p[2] && p[3] === 'actual' && m === 'GET') {
    if (!pv) return NF(); const r = await db.prepare(`SELECT as_t, ae_t, aft, legs, (SELECT COUNT(*) FROM wk_duties WHERE src='crew' AND ref=? AND st='done') AS n, (SELECT COUNT(*) FROM wk_duties WHERE src='crew' AND ref=? AND st IN ('pub','done')) AS m FROM wk_duties WHERE src='crew' AND ref=? AND st='done' ORDER BY u DESC LIMIT 1`).bind(p[2], p[2], p[2]).first();
    if (!r) { const c = await db.prepare(`SELECT COUNT(*) AS m FROM wk_duties WHERE src='crew' AND ref=? AND st IN ('pub','done')`).bind(p[2]).first(); return J({ ok: true, n: 0, m: c.m }); }
    return J({ ok: true, n: r.n, m: r.m, as: r.as_t, ae: r.ae_t, aft: r.aft, legs: jp(r.legs, []).map(l => ({ adep: l.adep || 0, aarr: l.aarr || 0 })) });
  }
  if (p[1] === 'pairs' && p[2] && m === 'POST') {
    if (top < 3) return NF(); const cur = await db.prepare(`SELECT * FROM cr_pairs WHERE id=?`).bind(p[2]).first(); if (!cur) return NF(); if (cur.st !== 'open') return E('삭제된 페어링입니다.', 409);
    if (b.rev != null && b.rev !== cur.rev) return E(CR_RACE, 409);
    const rows = (await db.prepare(`SELECT * FROM wk_duties WHERE src='crew' AND ref=? AND st<>'cancel'`).bind(cur.id).all()).results || [], PM = {}; (await crPeople(db, rows.map(r => r.uid))).forEach(x => PM[x.id] = x);
    const US = rows.some(r=>!PM[r.uid]) ? await userMap() : {}; for (const r of rows) { US[r.uid] = PM[r.uid] || US[r.uid]; if (!US[r.uid] || !aclCan(GC, u, 3, US[r.uid])) return E('배정된 사람 가운데 권한 밖의 사람이 있습니다.', 403); }
    const pubNote = (ttl, ln) => rows.filter(r => r.st === 'pub').map(r => ({ uid: r.uid, ttl, ln }));
    if (p[3] === 'del') {   // 묶음 취소. 배정이 있으면 all = 1일 때만 — 짜는 중인 줄은 지우고, 공지된 줄은 취소로 바꿔 알림
      if (rows.length && !b.all) return J({ ok: false, err: '배정된 사람이 있습니다. 배정까지 함께 취소할지 확인해 주세요.', n: rows.length }, 409); if (rows.some(r => r.st === 'done')) return E('이미 운항이 끝난 근무가 있어 삭제할 수 없습니다.', 409); if (rows.length && await closed(cur.ym)) return E('마감된 달입니다.', 409);
      const st = [crGuard(db, `EXISTS (SELECT 1 FROM cr_pairs WHERE id=? AND st='open' AND rev=?)`, cur.id, cur.rev), crGuard(db, `(SELECT count(*) FROM wk_duties WHERE src='crew' AND ref=? AND st<>'cancel')=? AND NOT EXISTS(SELECT 1 FROM json_each(?) j LEFT JOIN wk_duties w ON w.id=j.value->>0 WHERE w.id IS NULL OR w.ref<>? OR w.st<>j.value->>1 OR w.uid<>j.value->>2)`, cur.id,rows.length,JSON.stringify(rows.map(r=>[r.id,r.st,r.uid])),cur.id), crGuard(db, `? = 0 OR ${WK_OPEN}`, rows.length, cur.ym)]
        .concat(rows.map(r => voidSw(r.id)), [db.prepare(`DELETE FROM wk_duties WHERE src='crew' AND ref=? AND st='plan'`).bind(cur.id), db.prepare(`UPDATE wk_duties SET st='cancel', ack_t=0, u=? WHERE src='crew' AND ref=? AND st='pub'`).bind(t, cur.id), db.prepare(`UPDATE cr_pairs SET st='cancel', rev=rev+1, u=? WHERE id=?`).bind(t, cur.id)]);
      st.push(auditStmt(R, 'cr_pair_del', `${rows.some(r => r.pym) ? '[확정 후] ' : await ap(cur.ym)}${cur.code} ${rows.length}`)); fanPlan(R,st, pubNote(`[근무 취소] ${cur.code}`, [`${day(cur.s)} ~ ${day(cur.e)}`, '내 스케줄에서 확인해 주세요.'])); return await run(st) || J({ ok: true, n: rows.length });
    }
    if (p[3] === 'actual') {   // 실적 시각 — 공지된 배정 전부에 같은 값(끝난 근무로 바뀜)
      const as = Math.floor(Number(b.as)), ae = Math.floor(Number(b.ae)), L0 = jp(cur.legs, []), LA = Array.isArray(b.legs) ? b.legs : []; if (!(ae > as) || Math.abs(as - cur.s) > 2 * 864e5 || ae - as > 40 * 864e5 || LA.length !== L0.length) return E('실적 시각이 올바르지 않습니다.');
      let aft = 0; const L = L0.map((l, i) => { const ad = Math.floor(Number(LA[i] && LA[i].adep)), aa = Math.floor(Number(LA[i] && LA[i].aarr)); if (!(aa > ad) || ad < as || aa > ae) return null; if (!l.dh) aft += aa - ad; return Object.assign({}, l, { adep: ad, aarr: aa }); }); if (L.some(l => !l)) return E('구간 실적 시각이 올바르지 않습니다.');
      for (let i = 1; i < L.length; i++) if (L[i].adep < L[i - 1].aarr) return E('구간 실적 시각이 겹칩니다(앞 구간 도착 뒤에 다음 구간이 출발해야 합니다).');   // W526-02: 구간 순서 · 겹침
      if (t < cur.s - 6 * 3600e3) return E('실적은 출근 6시간 전부터 입력할 수 있습니다.'); if (ae > t) return E('아직 오지 않은 퇴근 시각은 입력할 수 없습니다. 운항이 끝난 뒤 입력해 주세요.');   // W526-02 · W528-01: 지금 이후의 퇴근은 거절(끝나지 않은 근무가 「운항 완료」가 되지 않게)
      const r1 = await db.batch([db.prepare(`UPDATE wk_duties SET as_t=?, ae_t=?, legs=?, aft=?, st='done', u=? WHERE src='crew' AND ref=? AND st IN ('pub','done') AND s=? AND e=? AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(as, ae, L.length ? JSON.stringify(L) : '', aft, t, cur.id, cur.s, cur.e), bump(db)]), n = r1[0].meta.changes;
      if (!n) return E('확정(발행)된 배정이 없거나 마감된 달입니다.', 409); await audit(R, 'cr_actual', `${cur.code} ${n}`); return J({ ok: true, n });
    }
    if (p[3]) return NF();
    /* 고치기: 배정된 사람이 있으면 바뀐 시각으로 사람마다 다시 점검(겹침 · 규정 · 기종) */
    const v = crPairParse(Object.assign({}, b, { code: b.code == null ? cur.code : b.code }), tz); if (typeof v === 'string') return E(v); { const lg = crLegal(v, await crCfg(db)); if (lg) return E(lg); }
    const cnt = {}; rows.forEach(r => cnt[r.pos] = (cnt[r.pos] || 0) + 1); if (Object.keys(cnt).some(k => cnt[k] > (v.need[k] || 0))) return E('배정된 인원보다 자리를 줄일 수 없습니다.', 409);
    const moved = ['kind', 's', 'e', 'legs', 'comp', 'rest_cls', 'cc_extra', 'ac_type'].some(k => (v[k] || '') !== (cur[k] || '')), G1 = [], badP = [], capK = [], C = moved && rows.length ? await crCfg(db) : null; let why = '';
    if (moved && rows.length) {
      if (rows.some(r => r.st === 'done')) return E('이미 끝난 근무가 있어 시각을 바꿀 수 없습니다.', 409); if (await closed(cur.ym) || await closed(v.ym)) return E('마감된 달입니다.', 409);
      const MFe = v.kind === 'flt' ? await crMonFt(db, rows.filter(r => (PM[r.uid] || {}).cap > 0).map(r => r.uid), [v.ym]) : {}, H1 = ms => Math.round(ms / 36e4) / 10;   // W490-06: 시간을 바꾸면 배정자별 월 한도 다시
      const span=[Math.min(cur.s,v.s),Math.max(cur.e,v.e)], lo=span[0]-CR_WIN, hi=span[1]+CR_WIN;
      const ids=[...new Set(rows.map(r=>r.uid))], arg=JSON.stringify(ids), cache=new Map();
      const fp=CR_FP.replace('uid=?','uid=j.value');
      for (const x of (await db.prepare(`SELECT j.value uid, ${fp} fp FROM json_each(?) j`).bind(lo,hi,arg).all()).results)
        cache.set(x.uid,{fp:x.fp,rows:[]});
      for (const x of (await db.prepare(`SELECT * FROM wk_duties WHERE uid IN (SELECT value FROM json_each(?))
        AND st<>'cancel' AND e>? AND s<? ORDER BY s`).bind(arg,lo,hi).all()).results) cache.get(x.uid).rows.push(x);
      const away=await crAway(db,ids,C.tzCo);
      for(const id of ids) cache.get(id).away=away.get(id);
      for (const r of rows) { const P = PM[r.uid], nd = crD({ id: r.id, kind: v.kind, s: v.s, e: v.e, legs: v.legs, comp: v.comp, rest_cls: v.rest_cls, cc_extra: v.cc_extra, ac_type: v.ac_type }), fit = P ? crFit(P, v, r.pos, C.fill) : '승무원 명부에 없는 사람입니다.';
        if (fit) { badP.push({ uid: r.uid, nm: US[r.uid].nm, why: fit, hard: 1 }); continue; } const X = await crPlace(db, P, nd, C, [r.id], span, cache); G1.push(crGuard(db, `${CR_FP} = ?`, P.id, X.lo, X.hi, X.fp));
        if (X.overlap.length) badP.push({ uid: r.uid, nm: P.nm, why: '그 시간에 다른 근무 · 휴가가 있습니다.', hard: 1, overlap: X.overlap }); else if (!X.chk.ok) badP.push({ uid: r.uid, nm: P.nm, why: '규정에 걸립니다.', findings: X.chk.findings, id: r.id });
        else if (v.kind === 'flt' && !(P.cap > 0)) capK.push(P.id + '|' + v.ym);   // W512-02
        else if (P.cap > 0 && v.kind === 'flt') { const base = (MFe[P.id + '|' + v.ym] || 0) - (r.kind === 'flt' && r.ym === v.ym ? r.ft || 0 : 0); if ((base + v.ft) / 3600e3 > P.cap + 1e-9) badP.push({ uid: r.uid, nm: P.nm, why: `보직자 월 편성 한도 ${P.cap}시간을 넘습니다(${v.ym}: ${H1(base)}시간 + ${H1(v.ft)}시간).`, findings: [{ sev: 'v', code: 'CAP' }], id: r.id }); else capK.push(P.id + '|' + v.ym); } }
      if (badP.length) { why = str(b.why, 120); if (!b.force || badP.some(x => x.hard)) return J({ ok: false, err: '바꾼 시각으로는 배정을 유지할 수 없는 사람이 있습니다.', bad: badP }, 409); if (why.length < 2 || badP.some(x => !aclCan(GC, u, 4, US[x.uid]))) return J({ ok: false, err: '규정을 넘겨 바꾸려면 관리 권한과 사유가 필요합니다.', bad: badP }, 403); }
    }
    const st = [crGuard(db, `EXISTS (SELECT 1 FROM cr_pairs WHERE id=? AND st='open' AND rev=?)`, cur.id, cur.rev), crGuard(db, `(SELECT COUNT(*) FROM wk_duties WHERE src='crew' AND ref=? AND st<>'cancel') = ?`, cur.id, rows.length)].concat(G1);
    for (const w of rows) st.push(crGuard(db,`EXISTS(SELECT 1 FROM wk_duties
      WHERE id=? AND ref=? AND uid=? AND pos=? AND st=?)`,w.id,cur.id,w.uid,w.pos,w.st));
    if (moved && rows.length) st.push(crGuard(db, WK_OPEN, cur.ym), crGuard(db, WK_OPEN, v.ym));
    const rk2 = (v.legs || '') !== (cur.legs || '') || (v.kind !== cur.kind) ? (cur.src === 'bc' && cur.rk ? crRk(v.legs, v.kind) || cur.rk : crRk(v.legs, v.kind)) : (cur.rk || crRk(v.legs, v.kind));   /* W482-08: 구간을 고치면 노선 키도 다시 */
    st.push(db.prepare(`UPDATE cr_pairs SET code=?, rot=?, kind=?, s=?, e=?, ft=?, legs=?, comp=?, rest_cls=?, cc_extra=?, ac_type=?, base=?, need=?, ym=?, note=?, rk=?, rev=rev+1, u=? WHERE id=?`).bind(v.code, b.rot == null ? cur.rot || '' : v.rot, v.kind, v.s, v.e, v.ft, v.legs, v.comp, v.rest_cls, v.cc_extra, v.ac_type, v.base, JSON.stringify(v.need), v.ym, v.note, rk2, t, cur.id));
    const acChg = (v.ac_type || '') !== (cur.ac_type || ''), lgChg = (v.legs || '') !== (cur.legs || ''); if (moved && rows.length && (acChg || lgChg)) { await crChgTbl(db); st.push(db.prepare(`INSERT INTO cr_chg(wid, o_ac, o_legs, t) SELECT id, ac_type, legs, ? FROM wk_duties WHERE src='crew' AND ref=? AND st='pub' ON CONFLICT(wid) DO NOTHING`).bind(t, cur.id)); }   // W526-07
    if (rows.length && (moved || v.code !== cur.code)) st.push(db.prepare(`UPDATE wk_duties SET kind=?, s=?, e=?, ft=?, legs=?, comp=?, rest_cls=?, cc_extra=?, ac_type=?, ym=?, note=?, ack_t=CASE WHEN st='pub' AND ?=1 THEN 0 ELSE ack_t END, o_s=CASE WHEN st='pub' AND o_s=0 THEN s ELSE o_s END, o_e=CASE WHEN st='pub' AND o_e=0 THEN e ELSE o_e END, u=? WHERE src='crew' AND ref=? AND st IN ('plan','pub')`).bind(v.kind, v.s, v.e, v.ft, v.legs, v.comp, v.rest_cls, v.cc_extra, v.ac_type, v.ym, v.code, moved ? 1 : 0, t, cur.id));
    for (const x of badP) st.push(db.prepare(`UPDATE wk_duties SET ovr=? WHERE id=?`).bind(why, x.id));
    if (capK.length) st.push(crCapG(db, capK));   // W490-05 · 06: 저장 묶음 안에서 월 한도 다시 확인
    { const tm = v.s !== cur.s || v.e !== cur.e; if (moved && (tm || acChg || lgChg || v.kind !== cur.kind)) fanPlan(R, st, pubNote(`[스케줄 변경] ${v.code}`, [...(tm ? [`바뀌기 전 ${day(cur.s)} ~ ${day(cur.e)}`, `바뀐 뒤 ${day(v.s)} ~ ${day(v.e)}`] : []), ...(acChg ? [`기종 ${cur.ac_type || '—'} → ${v.ac_type || '—'}`] : []), ...(lgChg && !tm ? ['구간(편명 · 시각)이 바뀌었습니다.'] : []), '내 스케줄에서 확인해 주세요.'])); }   // W526-07: 다시 확인이 필요한 변경(시각 · 기종 · 구간 · 종류)이면 알림
    const r0 = await run(st); if (r0) return r0; await audit(R, 'cr_pair_put', `${rows.some(r => r.pym) ? '[확정 후] ' : await ap(cur.ym)}${v.code}${badP.length ? ' 규정 예외(' + why + '): ' + badP.map(x => x.nm + ' ' + (x.findings || []).map(f => f.code).join(',')).join(' / ') : ''}`);
    return J({ ok: true, rev: cur.rev + 1 });
  }
  /* ── 배정 ── */
  if (p[1] === 'assign' && m === 'POST') {
    const pair = await db.prepare(`SELECT * FROM cr_pairs WHERE id=?`).bind(str(b.pair, 40)).first(), pos = str(b.pos, 4), P = (await crPeople(db, [str(b.uid, 40)]))[0]; if (!pair || !P || !aclCan(GC, u, 3, P)) return NF();
    if (pair.st !== 'open') return E('삭제된 페어링입니다.', 409); const C = await crCfg(db), need = jp(pair.need, {}); if (!need[pos]) return E('그 페어링에 없는 자리입니다.');
    const fit = crFit(P, pair, pos, C.fill); if (fit) return E(fit, 409); if (await closed(pair.ym)) return E('마감된 달입니다.', 409);
    /* W490-04: 교체(replace = 바꿀 배정) — 새 사람 배정과 기존 배정 해제를 한 묶음으로. 새 배정이 안 되면 기존 배정은 그대로 */
    const old = b.replace ? await db.prepare(`SELECT * FROM wk_duties WHERE id=? AND src='crew' AND ref=? AND pos=? AND st IN ('plan','pub')`).bind(str(b.replace, 40), pair.id, pos).first() : null;
    if (b.replace) { if (!old) return E('바꿀 배정을 찾을 수 없습니다. 다시 불러와 주세요.', 409); const OU = await userOf(old.uid); if (!OU || !aclCan(GC, u, 3, OU)) return NF(); }
    if (await db.prepare(`SELECT 1 AS x FROM wk_duties WHERE src='crew' AND ref=? AND uid=? AND st<>'cancel'`).bind(pair.id, P.id).first()) return E('이미 이 근무에 배정된 사람입니다.', 409);
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE src='crew' AND ref=? AND pos=? AND st<>'cancel'`).bind(pair.id, pos).first()).n - (old ? 1 : 0) >= need[pos]) return E('그 자리는 이미 찼습니다.', 409);
    const sb = b.sby ? await db.prepare(`SELECT * FROM wk_duties WHERE id=? AND uid=? AND kind IN ('hsb','asb') AND st IN ('plan','pub')`).bind(str(b.sby, 40), P.id).first() : null;   // 판 23: 대기(스탠바이) 호출 — 그 대기 근무를 빼고 이 근무를 넣음
    const id = rid('wd'), X = await crPlace(db, P, crD(Object.assign({}, pair, { id })), C, sb ? [sb.id] : null, sb ? [Math.min(sb.s, pair.s), Math.max(sb.e, pair.e)] : null); if (X.overlap.length) { const aw = X.overlap.find(x => x.kind === 'away'); return J({ ok: false, err: aw ? `${P.nm}님은 ${aw.why} 기간이라 배정할 수 없습니다.` : '그 시간에 다른 근무 · 휴가가 있습니다.', overlap: X.overlap }, 409); }
    let ovr = ''; if (!X.chk.ok) { if (!b.force) return J({ ok: false, err: '규정에 걸려 배정할 수 없습니다.', findings: X.chk.findings }, 409); ovr = str(b.why, 120); if (!aclCan(GC, u, 4, P) || ovr.length < 2) return J({ ok: false, err: '규정을 넘겨 배정하려면 관리 권한과 사유가 필요합니다.', findings: X.chk.findings }, 403); }
    let capOv = 0;
    if (P.cap > 0 && pair.kind === 'flt') { const cur = (await crMonFt(db, [P.id], [pair.ym]))[P.id + '|' + pair.ym] || 0, H = ms => Math.round(ms / 36e4) / 10;   // 3.49.0 보직자 월 편성 한도
      if ((cur + pair.ft) / 3600e3 > P.cap + 1e-9) { const msg = `${P.nm}님은 보직자 월 편성 한도 ${P.cap}시간을 넘습니다(${pair.ym}: 이미 ${H(cur)}시간 + 이번 ${H(pair.ft)}시간).`; if (!b.force) return J({ ok: false, err: msg, cap: 1 }, 409); const w = str(b.why, 120); if (!aclCan(GC, u, 4, P) || w.length < 2) return J({ ok: false, err: '한도를 넘겨 배정하려면 관리 권한과 사유가 필요합니다.', cap: 1 }, 403); ovr = ovr || ('보직 한도 초과: ' + w); capOv = 1; } }
    const r0 = await run([crGuard(db, `${CR_FP} = ?`, P.id, X.lo, X.hi, X.fp), crGuard(db, `EXISTS (SELECT 1 FROM cr_pairs WHERE id=? AND st='open' AND rev=?)`, pair.id, pair.rev), crGuard(db, `(SELECT COUNT(*) FROM wk_duties WHERE src='crew' AND ref=? AND pos=? AND st<>'cancel') < ?`, pair.id, pos, need[pos] + (old ? 1 : 0)), crGuard(db, WK_OPEN, pair.ym)].concat(old ? [crGuard(db, `EXISTS (SELECT 1 FROM wk_duties WHERE id=? AND st=?)`, old.id, old.st), voidSw(old.id), old.st === 'plan' ? db.prepare(`DELETE FROM wk_duties WHERE id=?`).bind(old.id) : db.prepare(`UPDATE wk_duties SET st='cancel', ack_t=0, u=? WHERE id=?`).bind(t, old.id)] : [], [
      db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, legs, comp, rest_cls, cc_extra, ac_type, src, ref, st, ym, note, pos, ovr, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,'crew',?,'plan',?,?,?,?,?,?,?)`).bind(id, P.id, pair.kind, pair.s, pair.e, pair.ft, pair.legs || '', pair.comp || '', pair.rest_cls || 0, pair.cc_extra || 0, pair.ac_type || '', pair.id, pair.ym, pair.code, pos, ovr, u.id, t, t)].concat(sb ? [voidSw(sb.id), sb.st === 'plan' ? db.prepare(`DELETE FROM wk_duties WHERE id=?`).bind(sb.id) : db.prepare(`UPDATE wk_duties SET st='cancel', ack_t=0, u=? WHERE id=?`).bind(t, sb.id)] : [], pair.kind === 'flt' && !capOv ? [crCapG(db, [P.id + '|' + pair.ym])] : []))); if (r0) return r0;
    if (old) { await audit(R, 'cr_unassign', `${await ap(pair.ym)}${old.note} ${old.pos} ${(await userOf(old.uid) || {}).nm || ''} ${old.st} (교체)`); if (old.st === 'pub') await crNote(R, [{ uid: old.uid, ttl: `[근무 취소] ${old.note}`, ln: [`${day(old.s)} ~ ${day(old.e)}`, '내 스케줄에서 확인해 주세요.'] }]); }
    await audit(R, 'cr_assign', `${await ap(pair.ym)}${pair.code} ${pos} ${P.nm}${sb ? ' (대기 호출)' : ''}${ovr ? ' 규정 예외(' + ovr + '): ' + X.chk.findings.filter(f => f.sev === 'v').map(f => f.code).join(',') : ''}`); return J({ ok: true, id, warn: X.chk.findings.filter(f => f.sev !== 'v'), forced: ovr ? 1 : 0 });
  }
  if (p[1] === 'unassign' && m === 'POST') {   // 짜는 중 = 지움, 공지됨 = 취소로 바꾸고 본인에게 알림
    const r = await db.prepare(`SELECT * FROM wk_duties WHERE id=? AND src='crew' AND ref<>''`).bind(str(b.id, 40)).first(), P = r ? await userOf(r.uid) : null; if (!r || !P || !aclCan(GC, u, 3, P)) return NF();
    if (r.st === 'done' || r.st === 'cancel') return E(r.st === 'done' ? '운항이 끝난 근무는 배정 해제할 수 없습니다.' : '이미 취소된 배정입니다.', 409); if (await closed(r.ym)) return E('마감된 달입니다.', 409);
    const r0 = await run([crGuard(db, `EXISTS (SELECT 1 FROM wk_duties WHERE id=? AND st=?)`, r.id, r.st), crGuard(db, WK_OPEN, r.ym), voidSw(r.id), r.st === 'plan' ? db.prepare(`DELETE FROM wk_duties WHERE id=?`).bind(r.id) : db.prepare(`UPDATE wk_duties SET st='cancel', ack_t=0, u=? WHERE id=?`).bind(t, r.id)]); if (r0) return r0;
    await audit(R, 'cr_unassign', `${r.pym ? '[확정 후] ' : await ap(r.ym)}${r.note} ${r.pos} ${P.nm} ${r.st}`); if (r.st === 'pub') await crNote(R, [{ uid: r.uid, ttl: `[근무 취소] ${r.note}`, ln: [`${day(r.s)} ~ ${day(r.e)}`, '내 스케줄에서 확인해 주세요.'] }]); return J({ ok: true });
  }
  if (p[1] === 'publish' && m === 'POST') {   // 기간 안의 「짜는 중」 배정을 공지 — 사람마다 한 문장, 바뀐 사람에게만 알림. 몇 번 눌러도 같은 결과
    const from = Math.floor(Number(b.from)), to = Math.floor(Number(b.to)); if (!(from > 0 && to > from && to - from <= 62 * 864e5)) return E('기간(from · to)을 62일 안에서 지정해 주세요.');
    let scope, skipped=0;
    if (!aclAll(GC,3)) {
      const ids = ((await db.prepare(`SELECT DISTINCT uid FROM wk_duties WHERE src='crew' AND ref<>'' AND st='plan' AND s>=? AND s<?`).bind(from, to).all()).results || []).map(r => r.uid), UM = await userMap(), US = ids.map(id => UM[id]).filter(x => x && aclCan(GC, u, 3, x));
      scope=US.map(x=>x.id); skipped=ids.length-scope.length;
    }
    const r=await crPublish(R,from,to,tz,t,null,false,scope); if (r.err) return r.err;
    await audit(R,'cr_publish',`${day(from)} ~ ${day(to)} ${r.n}건 ${r.people}명`);
    return J({ok:true,n:r.n,people:r.people,skipped});
  }
  if (p[1] === 'ack' && m === 'POST') {   // 수령 확인 — 본인의 공지 · 취소된 근무만
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(x => str(x, 40)).filter(Boolean).slice(0, 90); if (!ids.length) return E('확인할 근무가 없습니다.');
    const r = await db.prepare(`UPDATE wk_duties SET ack_t=? WHERE uid=? AND src='crew' AND ref<>'' AND st IN ('pub','cancel','done') AND ack_t=0 AND id IN (${ids.map(() => '?').join(',')})`).bind(t, u.id, ...ids).run(); if (r.meta.changes) { await bump(db).run(); await audit(R, 'cr_ack', `${r.meta.changes}건`); } return J({ ok: true, n: r.meta.changes });
  }
  /* ── 수정 이력: 페어링 등록 · 시각 변경 · 삭제 · 배정 · 해제 · 확정(발행) · 스케줄 확인 · 근무 교환(판 22) ── */
  /* 3.54.0 확정 후 변경: 처음 월간 확정(발행) 뒤에 바뀐 근무 — 더해진 근무 · 취소 · 시각 변경 · 사람 교체(교환). 처음 확정본과 비교 */
  if (p[1] === 'chg') {
    const ym = str(m === 'GET' ? q.get('ym') : b.ym, 7); if (!ymOk(ym) || !pv || (m === 'POST' && (top < 3 || p[2] !== 'remind'))) return NF();
    const mo = await db.prepare(`SELECT m.pub_t, x.nm AS pub_nm FROM cr_month m LEFT JOIN users x ON x.id=m.pub_by WHERE m.ym=?`).bind(ym).first(), P0 = (mo && mo.pub_t) || 0;
    if (!P0) return m === 'GET' ? J({ ok: true, ym, pubT: 0, rows: [] }) : E('아직 월간 확정(발행)하지 않은 달입니다.', 409);
    await crChgTbl(db); const R0 = (await db.prepare(`SELECT w.id, w.uid, w.s, w.e, w.st, w.pos, w.note, w.kind, w.pub0, w.o_s, w.o_e, w.o_uid, w.ack_t, w.u, w.ac_type, w.legs, c.o_ac, c.o_legs, x.nm, x.dept, x.hq, x.demo, y.nm AS o_nm FROM wk_duties w JOIN users x ON x.id=w.uid LEFT JOIN users y ON y.id=w.o_uid LEFT JOIN cr_chg c ON c.wid=w.id WHERE (w.pym=? OR (w.pym='' AND w.ym=?)) AND w.src='crew' AND w.ref<>'' AND ((w.st IN ('pub','done') AND w.pub0>?) OR (w.st='cancel' AND w.u>? AND w.pub0<=?) OR (w.st IN ('pub','done') AND w.pub0<=? AND ((w.o_s>0 AND (w.o_s<>w.s OR w.o_e<>w.e)) OR (w.o_uid<>'' AND w.o_uid<>w.uid) OR (c.wid IS NOT NULL AND (c.o_ac<>w.ac_type OR c.o_legs<>w.legs))))) ORDER BY w.s, w.id ${m==='GET'?'LIMIT 3001':''}`).bind(ym, ym, P0, P0, P0, P0).all()).results || [];   // W524-02: 처음 확정한 달 기준(옮긴 근무 포함)
    const lv = m === 'GET' ? 2 : 3, rows = R0.filter(r => aclCan(GC, u, lv, { id: r.uid, dept: r.dept, hq: r.hq })).map(r => { const k = [];
      if (r.st === 'cancel') k.push('cancel'); else if (r.pub0 > P0) k.push('add'); else { if (r.o_s > 0 && (r.o_s !== r.s || r.o_e !== r.e)) k.push('time'); if (r.o_uid && r.o_uid !== r.uid) k.push('who'); if (r.o_ac != null && (r.o_ac !== r.ac_type || crLegKey(r.o_legs) !== crLegKey(r.legs))) k.push('type'); }
      return { id: r.id, uid: r.uid, nm: r.nm, dept: r.dept || '', s: r.s, e: r.e, st: r.st, pos: r.pos, code: r.note, kind: r.kind, k, os: k.includes('time') ? r.o_s : 0, oe: k.includes('time') ? r.o_e : 0, onm: k.includes('who') ? r.o_nm || '' : '', oac: k.includes('type') ? r.o_ac || '' : '', ac: r.ac_type || '', lgc: k.includes('type') && crLegKey(r.o_legs) !== crLegKey(r.legs) ? 1 : 0, ack: r.ack_t || r.demo === 2 ? 1 : 0, demo: r.demo === 2 ? 1 : 0, t: r.u }; }).filter(r => r.k.length);
    if (m === 'GET') return J({ ok: true, ym, pubT: P0, pubBy: (mo && mo.pub_nm) || '', rows: rows.slice(0, 3000), more: rows.length > 3000 ? 1 : 0 });
    /* 확인 요청 다시 보내기: 확정 뒤 바뀐 근무를 아직 「스케줄 확인」하지 않은 사람(가상 승무원 제외)에게만 — 30분에 한 번 */
    const key = 'crew_rm_' + ym, last = Number(((await db.prepare(`SELECT v FROM settings WHERE k=?`).bind(key).first()) || {}).v) || 0; if (t - last < 30 * 60e3) return E(`방금 확인 요청을 보냈습니다. ${Math.ceil((last + 30 * 60e3 - t) / 60e3)}분 뒤에 다시 보낼 수 있습니다.`, 429);
    const G2 = new Map(); rows.filter(r => !r.ack && !r.demo && (r.st === 'pub' || r.st === 'cancel')).forEach(r => G2.set(r.uid, (G2.get(r.uid) || 0) + 1)); const who = [...G2];
    if (!who.length) return J({ok:true,n:0});
    const st=[crGuard(db,`NOT EXISTS(SELECT 1 FROM settings WHERE k=? AND CAST(v AS INTEGER)>?)`,key,t-30*60e3),
      db.prepare(`INSERT INTO settings(k,v,u) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,u=excluded.u`)
        .bind(key,String(t),t),await crAdd(db,tz,who.length*CR_WC.alert)];
    fanPlan(R, st, who.map(([id, n]) => ({ uid: id, ttl: `[스케줄 확인 요청] ${ym} 확정 뒤 바뀐 근무 ${n}건`, ln: ['확정(발행) 뒤에 바뀐 근무가 있습니다.', '내 스케줄에서 내용을 보고 「스케줄 확인」을 눌러 주세요.'] })));
    const sent=await crBatch(db,st);
    if (sent.err) return E('방금 다른 담당자가 확인 요청을 보냈습니다.',429);
    await audit(R, 'cr_remind', `${ym} 확인 요청 ${who.length}명`); return J({ ok: true, n: who.length });
  }
  if (p[1] === 'log' && m === 'GET') {
    if (!pv) return NF(); const nq = k => { const n = Number(q.get(k)); return Number.isFinite(n) ? Math.floor(n) : 0; }, hi = nq('to') || t + 1, lo = nq('from') || hi - 30 * 864e5; if (!(hi > lo) || hi - lo > 100 * 864e5) return E('기간은 100일 이내로 지정해 주세요.');
    const kw = str(q.get('q'), 20).replace(/[\\%_]/g, m => '\\' + m), A = q.get('act') || '', acts = CR_LOG[A] || null, AP = A === 'ap';   // 3.54.0: 확정 후 변경만
    const rows = (await db.prepare(`SELECT a.id, a.t, a.act, a.tgt, x.nm FROM audit a LEFT JOIN users x ON x.id=a.uid WHERE a.act LIKE 'cr\\_%' ESCAPE '\\' AND a.act<>'cr_people' AND a.t>=? AND a.t<? ${acts ? `AND a.act IN (${acts.map(() => '?').join(',')})` : ''} ${AP ? `AND a.tgt LIKE '[확정 후]%'` : ''} ${kw ? `AND a.tgt LIKE ? ESCAPE '\\'` : ''} ORDER BY a.t DESC, a.id DESC LIMIT 501`).bind(lo, hi, ...(acts || []), ...(kw ? ['%' + kw + '%'] : [])).all()).results || [];
    let out = rows.slice(0, 500).map(r => ({ id: r.id, t: r.t, by: r.nm || '', act: r.act, tgt: r.tgt || '' }));
    if (kw && (!A || A === 'pair')) {   // W473-06: 일괄 등록은 이력에 요약 한 줄뿐이라, 페어링 번호로 찾을 때는 페어링 자체의 등록 시각 · 등록자로도 찾음
      const ps = (await db.prepare(`SELECT p.id, p.code, p.t, x.nm FROM cr_pairs p LEFT JOIN users x ON x.id=p.by_uid WHERE p.code LIKE ? ESCAPE '\\' AND p.t>=? AND p.t<? ORDER BY p.t DESC LIMIT 100`).bind('%' + kw + '%', lo, hi).all()).results || [];
      for (const x of ps) if (!out.some(r => r.act === 'cr_pair_new' && r.tgt.split(/[ ,]+/).includes(x.code))) out.push({ id: 'p:' + x.id, t: x.t, by: x.nm || '', act: 'cr_pair_new', tgt: x.code + ' (일괄 등록)' });
      out = out.sort((a, b) => b.t - a.t).slice(0, 500); }
    return J({ ok: true, rows: out, more: rows.length > 500 ? 1 : 0 });
  }
  /* ── 추천: 그 자리에 설 수 있는 사람을 규정 통과 → 최근 28일 승무시간이 적은 순으로 ── */
  if (p[1] === 'cand' && m === 'GET') {
    if (!pv) return NF(); const pair = await db.prepare(`SELECT * FROM cr_pairs WHERE id=?`).bind(q.get('pair') || '').first(), pos = q.get('pos') || ''; if (!pair || !CR_POS[pos]) return NF(); const C = await crCfg(db);
    const on = new Set(((await db.prepare(`SELECT uid FROM wk_duties WHERE src='crew' AND ref=? AND st<>'cancel'`).bind(pair.id).all()).results || []).map(r => r.uid));
    const AWc = await crAway(db, null, C.tzCo), all = (await crPeople(db)).filter(x => !on.has(x.id) && aclCan(GC, u, 2, x) && !crFit(x, pair, pos, C.fill) && !crAwayHit(AWc.get(x.id), pair.s, pair.e)).sort((a, c) => (c.base === pair.base) - (a.base === pair.base)).slice(0, 80), nd = crD(Object.assign({}, pair, { id: 'new' })), M = await byUid(all.map(x => x.id), pair.s - CR_WIN, pair.e + CR_WIN);
    const MFc = pair.kind === 'flt' ? await crMonFt(db, all.filter(x => x.cap > 0).map(x => x.id), [pair.ym]) : {};   // W490-04: 후보에서도 보직자 월 한도 잔여를 봄
    const out = all.map(P => { const rows = M[P.id] || [], D = rows.map(crD), per = crPerson(P), stat = CREWR.checkPerson(per, D, C.cfg, { tz: C.tz, asOf: pair.s, from: pair.s, to: pair.s }).stat, clash = rows.some(r => r.e > pair.s && r.s < pair.e), chk = clash ? null : CREWR.canAssign(per, D, nd, C.cfg, { tz: C.tz });
      const capX = P.cap > 0 && pair.kind === 'flt' && ((MFc[P.id + '|' + pair.ym] || 0) + pair.ft) / 3600e3 > P.cap + 1e-9, F = (chk ? chk.findings : []).concat(capX ? [{ sev: 'v', code: 'CAP', msg: `보직자 월 편성 한도 ${P.cap}시간을 넘습니다.` }] : []);
      return Object.assign(crP(P), { ok: !clash && chk.ok && !capX ? 1 : 0, capOver: capX ? 1 : 0, clash: clash ? 1 : 0, findings: F, ft28: stat.ft28, ft365: stat.ft365, duty7: stat.duty7, duty28: stat.duty28 }); });
    out.sort((a, c) => c.ok - a.ok || a.clash - c.clash || a.ft28 - c.ft28 || (a.nm < c.nm ? -1 : 1)); return J({ ok: true, pair: crPairOut(pair), pos, rows: out });
  }
  /* ── 점검표: 기간 안의 위반 · 확인 사항, 근무와 휴가 · 휴무 겹침, 누적 시간. 본인은 자기 것(공지된 근무만) ── */
  if (p[1] === 'check' && m === 'GET') {
    const from = Number(q.get('from')), to = Number(q.get('to')), want = (q.get('uids') || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 80); if (!(from > 0 && to > from && to - from <= 62 * 864e5)) return E('기간(from · to)을 62일 안에서 지정해 주세요.');
    const ppl0 = (await crPeople(db, pv ? (want.length ? want : null) : (!want.length || want.includes(u.id) ? [u.id] : []))).filter(x => aclCan(GC, u, x.id === u.id ? 1 : 2, x)), ppl = ppl0.slice(0, 80), C = await crCfg(db), M = await byUid(ppl.map(x => x.id), from - CR_WIN, to + CR_WIN);
    return J({ ok: true, more: ppl0.length > ppl.length ? ppl0.slice(80).map(x => x.id) : [], rows: ppl.map(P => { const full = pv && aclCan(GC, u, 2, P), rows = (M[P.id] || []).filter(r => full || !(r.src === 'crew' && r.st === 'plan')), r = CREWR.checkPerson(crPerson(P), rows.map(crD), C.cfg, { tz: C.tz, from, to, asOf: to });
      const duty = rows.filter(x => x.src === 'crew' && x.kind !== 'off' && x.kind !== 'lv' && x.s < to && x.e > from), rest = rows.filter(x => x.kind === 'lv' || x.kind === 'off'), clash = []; duty.forEach(d => rest.forEach(v => { if (v.e > d.s && v.s < d.e) clash.push({ duty: d.id, with: v.id, kind: v.kind, s: Math.max(d.s, v.s), e: Math.min(d.e, v.e) }); }));
      return { uid: P.id, nm: P.nm, findings: r.findings, clash, stat: r.stat, unack: rows.filter(x => x.src === 'crew' && x.ref && x.st === 'pub' && !x.ack_t && x.s < to && x.s >= from).length }; }) });
  }
  /* ── 교대: 승무원 A가 요청 → 상대 B가 수락 → 짜는 사람이 승인(그때 두 사람 모두 다시 점검). b_duty가 없으면 「넘겨주기」 ── */
  /* ══════════ 판 23: 바차트 연동 · 자동 편성(계산은 화면의 CREWA가 하고, 서버는 받아서 다시 점검해 저장) ══════════ */
  /* 가상 승무원 명부(대규모 시연): users.demo = 2 — 로그인 없음. 조직도 · 메신저 · 결재선 · 인사 목록에는 나오지 않고 승무원 스케줄에만 */
  if (p[1] === 'pool') {
    if (m === 'GET') { if (!pv) return NF(); return J({ ok: true, rows: (await db.prepare(`SELECT e.job, ${CR_RK_SQL} AS rank, e.base, COALESCE(c.types, '') AS types, CASE WHEN u.demo=2 THEN 1 ELSE 0 END AS pool, COUNT(*) AS n FROM users u JOIN hr_emp e ON e.uid=u.id AND e.job IN ('fc','cc') AND e.st='on' LEFT JOIN cr_crew c ON c.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo IN (1,2)) GROUP BY e.job, rank, e.base, types, pool`).all()).results || [] }); }
    if (!aclAll(GC, 4) || m !== 'POST') return NF();
    if (p[2] === 'del') { const ids = ((await db.prepare(`SELECT id FROM users WHERE demo=2 LIMIT 400`).all()).results || []).map(x => x.id); if (!ids.length) return J({ ok: true, n: 0, left: 0 });   /* 400명씩(D1 쓰기 한도) — 남은 수를 돌려줌 */
      const js = JSON.stringify(ids), DU = `(SELECT value FROM json_each(?1))`, dn = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE uid IN ${DU}`).bind(js).first()).n, W = await crSpend(db, tz, ids.length * CR_WC.person + dn * CR_WC.duty); if (W.err) return E(W.err, 429);
      const n = ids.length, q = sql => db.prepare(sql).bind(js); const B1 = await crBatch(db, [...W.st, q(`DELETE FROM cr_swaps WHERE a_uid IN ${DU} OR b_uid IN ${DU}`), q(`DELETE FROM wk_duties WHERE uid IN ${DU}`), q(`DELETE FROM wk_month WHERE uid IN ${DU}`), q(`DELETE FROM cr_crew WHERE uid IN ${DU}`), q(`DELETE FROM hr_emp WHERE uid IN ${DU}`), q(`DELETE FROM users WHERE id IN ${DU} AND demo=2`), bump(db)]); if (B1.err) return B1.err;
      const left = (await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo=2`).first()).n; await audit(R, 'cr_pool', `가상 승무원 ${n}명 삭제`); return J({ ok: true, n, left }); }
    if (p[2] === 'trim') {   /* 3.106.0 명부 맞추기(사장님 12/18): 필요 인원보다 남는 묶음의 가상 승무원만 — 오늘 이후 근무가 없는 사람부터, 묶음마다 n명까지(한 번에 400명) */
      const key=/^[a-zA-Z0-9_-]{12,80}$/.test(b.reqId||'')?'trim:'+await sha(JSON.stringify([u.id,b])):'';
      if(key){const hit=await db.prepare('SELECT v FROM meta WHERE k=?').bind(key).first();if(hit)return J(JSON.parse(hit.v));}
      const G = Array.isArray(b.rows) ? b.rows.slice(0, 40) : [], ids = [], got = G.map(() => 0), now0 = t - 864e5;
      const queries=[];
      for (let gi = 0; gi < G.length; gi++) { const x = G[gi]; const job = x && x.job === 'cc' ? 'cc' : 'fc', rank = str(x && x.rank, 4), bases = (Array.isArray(x && x.bases) ? x.bases : [x && x.base]).map(v => str(v, 4).toUpperCase()).filter(v => /^[A-Z]{3,4}$/.test(v)).slice(0, 4), types = Array.isArray(x && x.types) ? x.types.map(y => str(y, 6).toUpperCase()).filter(y => /^[A-Z0-9]{2,6}$/.test(y)).slice(0, 10) : [], n = Math.floor(Number(x && x.n));
        if (!CR_RANK[job].includes(rank) || !bases.length || !(n > 0 && n <= 400)) return E('정리할 묶음이 올바르지 않습니다(직군 · 등급 · 기지 · 인원).');
        queries.push({job,rank,bases,types:job==='fc'?types:[],n}); }
      if(G.length)for(const r of (await db.prepare(`WITH ranked AS (
        SELECT j.key gi,u.id,j.value->>'n' n,row_number() OVER(PARTITION BY j.key ORDER BY e.eno DESC,u.id) rn
        FROM json_each(?) j JOIN hr_emp e ON e.job=j.value->>'job' AND e.st='on'
        JOIN users u ON u.id=e.uid JOIN cr_crew c ON c.uid=u.id AND c.rnk=j.value->>'rank'
        WHERE u.demo=2 AND u.del=0 AND e.base IN (SELECT value FROM json_each(j.value,'$.bases'))
        AND (json_array_length(j.value,'$.types')=0 OR EXISTS(SELECT 1 FROM json_each(j.value,'$.types') f
          WHERE c.types LIKE '%"'||f.value||'"%'))
        AND NOT EXISTS(SELECT 1 FROM wk_duties w WHERE w.uid=u.id AND w.st<>'cancel' AND w.e>?))
        SELECT gi,id FROM ranked WHERE rn<=400 ORDER BY gi,rn`).bind(JSON.stringify(queries),now0).all()).results){
        if(ids.length===400)break; if(got[r.gi]<queries[r.gi].n&&!ids.includes(r.id)){ids.push(r.id);got[r.gi]++;}
      }
      if (!ids.length) return J({ ok: true, n: 0, got });
      const js = JSON.stringify(ids), DU = `(SELECT value FROM json_each(?1))`, dn = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE uid IN ${DU}`).bind(js).first()).n, W = await crSpend(db, tz, ids.length * CR_WC.person + dn * CR_WC.duty); if (W.err) return E(W.err, 429);
      const q = sql => db.prepare(sql).bind(js);
      /* W542-09: 고른 뒤 지우기 전에 그 사람에게 앞으로의 근무가 생겼으면 묶음 전체를 되돌림(409 — 다시 불러와 계산) */
      const out={ok:true,n:ids.length,got};
      W.st.push(crGuard(db,`(SELECT count(*) FROM users WHERE demo=2 AND id IN ${DU})=?2`,js,ids.length),
        auditStmt(R,'cr_pool',`가상 승무원 ${ids.length}명 정리(남는 묶음)`));
      if(key)W.st.push(db.prepare('INSERT INTO meta(k,v) VALUES(?,?)').bind(key,JSON.stringify(out)));
      const B1 = await crBatch(db, [crGuard(db, `NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.uid IN (SELECT value FROM json_each(?1)) AND w.st<>'cancel' AND w.e>?2)`, js, now0), ...W.st, q(`DELETE FROM cr_swaps WHERE a_uid IN ${DU} OR b_uid IN ${DU}`), q(`DELETE FROM wk_duties WHERE uid IN ${DU}`), q(`DELETE FROM wk_month WHERE uid IN ${DU}`), q(`DELETE FROM cr_crew WHERE uid IN ${DU}`), q(`DELETE FROM hr_emp WHERE uid IN ${DU}`), q(`DELETE FROM users WHERE id IN ${DU} AND demo=2`), bump(db)]); if (B1.err) return B1.err;
      return J(out); }
    const spec = Array.isArray(b.rows) ? b.rows.slice(0, 60) : [], rows = []; let idx = (await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo=2`).first()).n;
    if (idx + spec.reduce((s, x) => s + (Number(x && x.n) || 0), 0) > 8000) return E('가상 승무원은 8,000명까지 만들 수 있습니다.');
    let eno = (await db.prepare(`SELECT COALESCE(MAX(CAST(substr(eno, 3) AS INTEGER)), 100000) AS n FROM hr_emp WHERE eno LIKE 'VC%'`).first()).n;   /* W480-16: 사번은 지금까지 가장 큰 번호 다음부터(지운 뒤 · 나눠 만들 때 겹치지 않게). 동시에 만들어 겹치면 409로 되돌림 */
    for (const x of spec) { const job = x && x.job === 'cc' ? 'cc' : 'fc', rank = str(x && x.rank, 4), base = str(x && x.base, 4).toUpperCase(), n = Math.floor(Number(x && x.n)), types = Array.isArray(x && x.types) ? [...new Set(x.types.map(y => str(y, 6).toUpperCase()))].slice(0, 10) : [];
      if (!CR_RANK[job].includes(rank) || !/^[A-Z]{3,4}$/.test(base) || !(n > 0 && n <= 400) || types.some(y => !/^[A-Z0-9]{2,6}$/.test(y))) return E('명부 줄이 올바르지 않습니다(직군 · 등급 · 기지 · 기종 · 인원).');
      for (let i = 0; i < n; i++, idx++) rows.push({ id: rid('vc'), lid: 'vc' + rid('', 6) + idx, nm: CR_SUR[(idx * 7 + (idx / 53 | 0)) % CR_SUR.length] + CR_GIV[(idx * 13 + (idx / 97 | 0) * 5) % CR_GIV.length], dept: crTeam(job, rank, types, idx).dept, part: crTeam(job, rank, types, idx).part, hq: crTeam(job, rank, types, idx).hq, ttl: { CAP: '기장', FO: '부기장', PUR: '사무장', CC: '승무원' }[rank], job, rank, base, types: JSON.stringify(types), eno: 'VC' + String(++eno), jd: (2012 + idx % 13) + '-' + String(1 + idx % 12).padStart(2, '0') + '-01' }); }
    if (!rows.length || rows.length > 400) return E('한 번에 1 ~ 400명씩 만들 수 있습니다.'); const js = JSON.stringify(rows), X = k => `json_extract(value, '$.${k}')`, W = await crSpend(db, tz, rows.length * CR_WC.person); if (W.err) return E(W.err, 429);
    const B2 = await crBatch(db, [...W.st, db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, stn, ttl, role, bot, demo, ct, u) SELECT ${X('id')}, ${X('lid')}, ${X('nm')}, ${X('dept')}, ${X('hq')}, ${X('part')}, '', ${X('ttl')}, 'E', 1, 2, ?2, ?2 FROM json_each(?1)`).bind(js, t),
      db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, job, grade, base, st, u) SELECT ${X('id')}, ${X('eno')}, ${X('jd')}, 'reg', ${X('job')}, ${X('ttl')}, ${X('base')}, 'on', ?2 FROM json_each(?1)`).bind(js, t),
      db.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) SELECT ${X('id')}, ${X('rank')}, ${X('types')}, ?2 FROM json_each(?1)`).bind(js, t)].concat(b.more ? [] : [bump(db)])); if (B2.err) return B2.err;
    await audit(R, 'cr_pool', `가상 승무원 ${rows.length}명 등록`); return J({ ok: true, n: rows.length });
  }
  /* 자동 편성 입력: 승무원 전원의 근무(작게 줄인 모양) — [id, uid, kind, s, e, st, ref, pos, comp, restCls, ccExtra, acType, [[dep, arr, from, to, dh]…]] */
  if (p[1] === 'duties' && m === 'GET') {
    if (!aclAll(GC, 2)) return NF(); const from = Number(q.get('from')), to = Number(q.get('to')); if (!(from > 0 && to > from && to - from <= 130 * 864e5)) return E('기간(from · to)을 130일 안에서 지정해 주세요.');
    const af = String(q.get('after') || '').split(':'), as = Number(af[0]) || 0, ai = af[1] || '', PG = 4000;
    const rows = (await db.prepare(`SELECT w.id, w.uid, w.kind, w.s, w.e, w.st, w.ref, w.pos, w.comp, w.rest_cls, w.cc_extra, w.ac_type, w.legs FROM wk_duties w JOIN hr_emp e ON e.uid=w.uid AND e.job IN ('fc','cc') WHERE w.st<>'cancel' AND w.s>=? AND w.s<? AND (w.s>? OR (w.s=? AND w.id>?)) ORDER BY w.s, w.id LIMIT ${PG}`).bind(from, to, as, as, ai).all()).results || [];
    return J({ ok: true, rows: rows.map(r => [r.id, r.uid, r.kind, r.s, r.e, r.st, r.ref || '', r.pos || '', r.comp || '', r.rest_cls || 0, r.cc_extra || 0, r.ac_type || '', jp(r.legs, []).map(l => [l.dep, l.arr, l.from, l.to, l.dh ? 1 : 0])]), next: rows.length === PG ? rows[PG - 1].s + ':' + rows[PG - 1].id : '' });
  }
  /* 균형 계산용 지난 기간 집계: 사람 × 노선 키별 횟수 · 승무시간 · 대기 횟수(확정 · 운항 완료분) */
  if (p[1] === 'hist' && m === 'GET') {
    if (!pv) return NF(); const from = Number(q.get('from')), to = Number(q.get('to')); if (!(from > 0 && to > from && to - from <= 400 * 864e5)) return E('기간(from · to)을 400일 안에서 지정해 주세요.');
    const L = (await db.prepare(`SELECT w.uid, w.kind, w.ft, w.s, w.e, CASE WHEN COALESCE(p.src, '')='bc' THEN COALESCE(p.rk, '') ELSE '' END AS rk, COALESCE(p.code, w.note) AS code, COALESCE(p.legs, w.legs) AS legs FROM wk_duties w LEFT JOIN cr_pairs p ON p.id=w.ref WHERE w.src='crew' AND w.ref<>'' AND w.st IN ('pub','done') AND w.s>=? AND w.s<? ORDER BY w.uid LIMIT 80000`).bind(from, to).all()).results || [], G = new Map(), RK = new Map();
    for (const r of L) { const rk = (r.rk && r.rk.length !== 40 ? r.rk : '') || (RK.has(r.code) ? RK.get(r.code) : (RK.set(r.code, crRk(r.legs, r.kind) || r.code), RK.get(r.code))), k = r.uid + '|' + rk, g = G.get(k) || [r.uid, rk, 0, 0, 0, 0, 0, 0]; G.set(k, g);   /* W473-04: 노선 키가 없던 옛 페어링은 구간 전체 경로 */
      if (!/\/(?!1$)\d+$/.test(r.code || '')) g[2]++; g[3] += r.ft || 0; g[4] += r.e - r.s; if (r.kind === 'hsb') g[5]++; g[6]++; if (r.kind === 'flt' || r.kind === 'dh') g[7]++; }
    return J({ ok: true, rows: [...G.values()], more: L.length >= 80000 ? 1 : 0 });
  }
  /* 자동 배정 결과 올리기: [{ pair, pos, uid, sby }] — 서버가 자격 · 자리 수 · 겹침 · 마감 · 규정을 다시 점검하고, 통과한 줄만 「작성 중」으로 저장(걸린 줄은 까닭과 함께 돌려줌).
     화면은 사람 단위로 모아 보냄(한 번에 600줄 · 60명까지 — 사람마다 규정 점검을 한 번씩 함) */
  if (p[1] === 'plan' && m === 'POST') {
    if (top < 3) return NF(); if (b.cfgSig != null && b.cfgSig !== JSON.stringify((await crCfg(db)).raw.auto)) return E(CR_CFGCHG, 409);   // W524-03
    const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length || rows.length > 600) return E('한 번에 1 ~ 600줄씩 보낼 수 있습니다.');
    const pids = [...new Set(rows.map(x => str(x && x.pair, 40)).filter(Boolean))], uids = [...new Set(rows.map(x => str(x && x.uid, 40)).filter(Boolean))]; if (uids.length > 60) return E('한 번에 60명까지 보낼 수 있습니다.');
    const PR = {}; for (let i = 0; i < pids.length; i += 80) { const part = pids.slice(i, i + 80); ((await db.prepare(`SELECT * FROM cr_pairs WHERE id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(x => PR[x.id] = x); }
    const PM = {}; (await crPeople(db, uids)).forEach(x => PM[x.id] = x); const C = await crCfg(db), CL = new Set(((await db.prepare(`SELECT ym FROM wk_close WHERE st='closed'`).all()).results || []).map(x => x.ym));
    const live = Object.values(PR); if (!live.length) return E('페어링을 찾을 수 없습니다.'); const lo = Math.min(...live.map(x => x.s)) - 36 * 864e5, hi = Math.max(...live.map(x => x.e)) + 8 * 864e5, EX = await byUid(uids, lo, hi);
    const CNT = {}; for (let i = 0; i < pids.length; i += 80) { const part = pids.slice(i, i + 80); ((await db.prepare(`SELECT ref, pos, uid FROM wk_duties WHERE src='crew' AND st<>'cancel' AND ref IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(r => { CNT[r.ref + '|' + r.pos] = (CNT[r.ref + '|' + r.pos] || 0) + 1; CNT[r.ref + '|u|' + r.uid] = 1; }); }
    const AW = await crAway(db, uids, C.tzCo), MF = await crMonFt(db, uids, [...new Set(live.map(x => x.ym))]);   // 3.49.0 인사 변동 · 보직자 월 한도
    const bad = [], NEW = {}, DROP = {};
    rows.forEach((x, i) => { const pair = PR[str(x && x.pair, 40)], P = PM[str(x && x.uid, 40)], pos = str(x && x.pos, 4);
      if (!pair || pair.st !== 'open') return bad.push([i, '페어링이 없거나 삭제되었습니다.']); if (!P || !aclCan(GC, u, 3, P)) return bad.push([i, '승무원이 아니거나 권한 밖의 사람입니다.']);
      const need = jp(pair.need, {}); if (!need[pos]) return bad.push([i, '그 페어링에 없는 자리입니다.']); const fit = crFit(P, pair, pos, C.fill); if (fit) return bad.push([i, fit]); if (CL.has(pair.ym)) return bad.push([i, '마감된 달입니다.']);
      if (CNT[pair.id + '|u|' + P.id]) return bad.push([i, '이미 이 근무에 배정된 사람입니다.']); if ((CNT[pair.id + '|' + pos] || 0) >= need[pos]) return bad.push([i, '그 자리는 이미 찼습니다.']);
      /* W480-04: 호출할 대기 근무는 이 줄이 받아들여질 때만 지움 목록에 넣음(거절된 줄 때문에 기존 대기 근무가 지워지지 않게) */
      const sb = x.sby ? (EX[P.id] || []).find(r => r.id === x.sby && (r.kind === 'hsb' || r.kind === 'asb') && r.e > pair.s && r.s < pair.e) : null,   /* W516-02: 이 근무와 실제로 겹치는 대기만 해제 */ drop = (DROP[P.id] || []).concat(sb ? [sb] : []);
      const cur = (EX[P.id] || []).filter(r => !drop.includes(r)).concat((NEW[P.id] || []).map(n => n.pair)); if (cur.some(r => r.e > pair.s && r.s < pair.e)) return bad.push([i, '그 시간에 다른 근무 · 휴가가 있습니다.']);
      { const aw = crAwayHit(AW.get(P.id), pair.s, pair.e); if (aw) return bad.push([i, `${P.nm}님은 ${aw.why} 기간입니다.`]); }
      if (P.cap > 0 && pair.kind === 'flt') { const k = P.id + '|' + pair.ym; if (((MF[k] || 0) + pair.ft) / 3600e3 > P.cap + 1e-9) return bad.push([i, `${P.nm}님은 보직자 월 편성 한도 ${P.cap}시간을 넘습니다.`]); MF[k] = (MF[k] || 0) + pair.ft; }
      if (sb && !(DROP[P.id] || []).includes(sb)) (DROP[P.id] = DROP[P.id] || []).push(sb);
      CNT[pair.id + '|u|' + P.id] = 1; CNT[pair.id + '|' + pos] = (CNT[pair.id + '|' + pos] || 0) + 1; (NEW[P.id] = NEW[P.id] || []).push({ i, id: rid('wd'), pair, pos, uid: P.id }); });
    const ins = []; let dels = [];
    for (const uid of Object.keys(NEW)) { const P = PM[uid], per = crPerson(P), opt = { tz: C.tz }, ex = (EX[uid] || []), keep = ex.filter(r => !(DROP[uid] || []).includes(r));
      const F = crNew(CREWR.checkPerson(per, ex.map(crD), C.cfg, opt).findings, CREWR.checkPerson(per, keep.map(crD).concat(NEW[uid].map(n => crD(Object.assign({}, n.pair, { id: n.id })))), C.cfg, opt).findings).filter(f => f.sev === 'v');
      if (F.length) { const ids = new Set(F.map(f => f.duty)), hit = NEW[uid].filter(n => ids.has(n.id)); (hit.length ? hit : NEW[uid]).forEach(n => bad.push([n.i, '규정에 걸립니다: ' + F[0].msg])); if (hit.length && hit.length < NEW[uid].length) { NEW[uid].filter(n => !ids.has(n.id)).forEach(n => bad.push([n.i, '같은 사람의 다른 줄이 규정에 걸려 함께 보류했습니다.'])); } continue; }
      NEW[uid].forEach(n => ins.push({ id: n.id, uid, pair: n.pair.id, pos: n.pos })); dels = dels.concat((DROP[uid] || []).map(r => r)); }
    const capK = ins.filter(x => PR[x.pair] && PR[x.pair].kind === 'flt').map(x => x.uid + '|' + PR[x.pair].ym);   // W490-05 · W512-02: 지금 한도가 없어도(저장하는 사이 정해질 수 있음) 저장 묶음 안에서 확인
    if (ins.length) { const js = JSON.stringify(ins), X = k => `json_extract(j.value, '$.${k}')`, W = await crSpend(db, tz, (ins.length + dels.length) * CR_WC.duty); if (W.err) return E(W.err, 429);
      try { await db.batch(W.st.concat(dels.map(r => r.st === 'plan' ? db.prepare(`DELETE FROM wk_duties WHERE id=?`).bind(r.id) : db.prepare(`UPDATE wk_duties SET st='cancel', ack_t=0, u=? WHERE id=?`).bind(t, r.id)).concat([
        db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, legs, comp, rest_cls, cc_extra, ac_type, src, ref, st, ym, note, pos, ovr, by_uid, t, u) SELECT ${X('id')}, ${X('uid')}, p.kind, p.s, p.e, p.ft, p.legs, p.comp, p.rest_cls, p.cc_extra, p.ac_type, 'crew', p.id, 'plan', p.ym, p.code, ${X('pos')}, '', ?2, ?3, ?3 FROM json_each(?1) j JOIN cr_pairs p ON p.id=${X('pair')} WHERE p.st='open'`).bind(js, u.id, t),
        /* W480-03: 다른 사람이 동시에 배정해도 정원 초과 · 같은 사람 두 번 · 같은 사람 시간 겹침이 생기지 않게 — 넣은 뒤 확인하고 어긋나면 전체 되돌림 */
        crGuard(db, `NOT EXISTS (SELECT 1 FROM wk_duties w JOIN cr_pairs p ON p.id=w.ref WHERE w.src='crew' AND w.st<>'cancel' AND w.ref IN (SELECT DISTINCT ${X('pair')} FROM json_each(?1) j) GROUP BY w.ref, w.pos HAVING COUNT(*) > COALESCE(json_extract(p.need, '$.' || w.pos), 0) OR COUNT(DISTINCT w.uid) < COUNT(*))`, js),
        crGuard(db, `NOT EXISTS (SELECT 1 FROM wk_duties a JOIN wk_duties c ON c.uid=a.uid AND c.id<>a.id AND c.st<>'cancel' AND c.e>a.s AND c.s<a.e WHERE a.id IN (SELECT ${X('id')} FROM json_each(?1) j))`, js)], capK.length ? [crCapG(db, capK)] : [], b.more ? [] : [bump(db)]))); }
      catch (e) { if (/UNIQUE|cr_guard/i.test(String(e && e.message))) return E(CR_BUSY, 409); throw e; }
      await audit(R, 'cr_plan', `자동 배정 ${ins.length}건 ${Object.keys(NEW).length}명${dels.length ? ' · 대기 호출 ' + dels.length + '건' : ''}`); }
    return J({ ok: true, n: ins.length, bad: bad.sort((a, c) => a[0] - c[0]) });
  }
  /* 다시 만들기 전에 지우기: 바차트에서 만든 페어링(src = bc) 가운데 확정된 배정이 없는 것과 그 작성 중 배정. plan = 1이면 작성 중 배정만(페어링은 둠) */
  if (p[1] === 'gen' && p[2] === 'clear' && m === 'POST') {
    if (top < 3 || !aclAll(GC, 3)) return NF(); const from = Math.floor(Number(b.from)), to = Math.floor(Number(b.to)); if (!(from > 0 && to > from && to - from <= 62 * 864e5)) return E('기간(from · to)을 62일 안에서 지정해 주세요.');
    /* W480-09: 실제로 지울 수 있는 것만 세고, 0건이면 쓰지 않음 */
    const W = `src='bc' AND s>=? AND s<?`, DW = `src='crew' AND st='plan' AND ref IN (SELECT id FROM cr_pairs WHERE ${b.plan ? 's>=? AND s<?' : W}) AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`;
    const nd = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE ${DW}`).bind(from, to).first()).n, np = b.plan ? 0 : (await db.prepare(`SELECT COUNT(*) AS n FROM cr_pairs WHERE ${W} AND NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.ref=cr_pairs.id AND w.src='crew' AND w.st NOT IN ('plan','cancel'))`).bind(from, to).first()).n;
    if (!nd && !np) return J({ ok: true, duties: 0, pairs: 0 }); const WB = await crSpend(db, tz, nd * CR_WC.duty + np * CR_WC.pair); if (WB.err) return E(WB.err, 429);
     const B3 = await crBatch(db, [...WB.st, db.prepare(`DELETE FROM wk_duties WHERE ${DW}`).bind(from, to)]
      .concat(b.plan ? [] : [db.prepare(`DELETE FROM cr_pairs WHERE ${W} AND NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.ref=cr_pairs.id AND w.src='crew' AND w.st<>'cancel')`).bind(from, to)], [bump(db)])); if (B3.err) return B3.err; const rs = B3.rs.slice(1);
    await audit(R, 'cr_gen_clear', `${day(from)} ~ ${day(to)} 작성 중 배정 ${rs[1].meta.changes}건${b.plan ? '' : ' · 페어링 ' + rs[2].meta.changes + '개'} 삭제`); return J({ ok: true, duties: rs[1].meta.changes, pairs: b.plan ? 0 : rs[2].meta.changes });
  }
  /* 달 확정 상태: 확정 기한(기본 = 전달 20일) · 확정 일시 · 페어링 수 · 자리 수 · 작성 중/확정 배정 수 · 열린 알림 수 */
  if (p[1] === 'month') {
    const ym = str(m === 'GET' ? q.get('ym') : b.ym, 7); if (!ymOk(ym) || !pv) return NF(); const y = +ym.slice(0, 4), mo = +ym.slice(5, 7), lo = Date.UTC(y, mo - 1, 1) - tz * 3600e3, hi = Date.UTC(y, mo, 1) - tz * 3600e3;
    const dueDay = Math.min(28, Math.max(1, Number(((await db.prepare(`SELECT v FROM settings WHERE k='crew_due'`).first()) || {}).v) || 20)), pm = new Date(Date.UTC(y, mo - 2, 1)), dflt = pm.toISOString().slice(0, 8) + String(dueDay).padStart(2, '0');
    if (m === 'POST') { if (top < 3 || !aclAll(GC, 3)) return NF();
      if (b.due != null) { const due = str(b.due, 10); if (due && !dOk(due)) return E('확정 기한은 YYYY-MM-DD로 입력해 주세요.'); await db.batch([db.prepare(`INSERT INTO cr_month(ym, due, u) VALUES(?,?,?) ON CONFLICT(ym) DO UPDATE SET due=excluded.due, u=excluded.u`).bind(ym, due, t), bump(db)]); await audit(R, 'cr_month', `${ym} 확정 기한 ${due || '(기본)'}`); return J({ ok: true }); }
      if (b.scope != null) { const bs = str(b.scope, 4).toUpperCase(); if (!/^[A-Z]{3,4}$/.test(bs)) return E('기지가 올바르지 않습니다.'); const cur0 = await db.prepare(`SELECT info FROM cr_month WHERE ym=?`).bind(ym).first(), I = jp(cur0 && cur0.info, {}) || {}, S = Array.isArray(I.scope) ? I.scope : []; if (S.includes(bs)) return J({ ok: true, scope: S });   /* W482-02: 월간 편성으로 등록을 마친 기지(편성 필요 비교 범위) */
        S.push(bs); I.scope = S; await db.prepare(`INSERT INTO cr_month(ym, info, u) VALUES(?,?,?) ON CONFLICT(ym) DO UPDATE SET info=excluded.info, u=excluded.u`).bind(ym, JSON.stringify(I), t).run(); return J({ ok: true, scope: S }); }
      if (b.wcap != null) { if (!aclAll(GC, 4)) return NF(); const c = Math.floor(Number(b.wcap)); if (!(c >= 1000 && c <= 5000000)) return E('한도는 1,000 ~ 5,000,000행으로 입력해 주세요.'); await db.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_wcap', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(String(c), t).run(); await audit(R, 'cr_month', `자동 편성 하루 저장 한도 ${c}행`); return J({ ok: true }); }
      if (b.act === 'pub') { const was = await db.prepare(`SELECT pub_t FROM cr_month WHERE ym=? AND pub_t>0`).bind(ym).first(), r = await crPublish(R, lo, hi, tz, t, ym, !!was); if (r.err) return r.err;
        /* W524-02 · 04: 처음 월간 확정 = 비교 기준. 그 달 범위의 확정 근무 전부에 기준 달(pym) · 그때의 시각 · 사람을 새로 적음(먼저 기간 확정 뒤 고친 것도 기준에서 다시 시작). 다시 확정하면 새로 더해진 근무에만 기준 달 */
        await audit(R, 'cr_month', `${ym} 월간 스케줄 확정(발행) ${r.n}건 ${r.people}명`); return J({ ok: true, n: r.n, people: r.people }); }
      return NF(); }
    const row = await db.prepare(`SELECT m.*, x.nm AS pub_nm FROM cr_month m LEFT JOIN users x ON x.id=m.pub_by WHERE m.ym=?`).bind(ym).first() || {};
    const a = await db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(COALESCE(json_extract(need, '$.CAP'), 0) + COALESCE(json_extract(need, '$.FO'), 0) + COALESCE(json_extract(need, '$.PUR'), 0) + COALESCE(json_extract(need, '$.CC'), 0)), 0) AS seats, SUM(CASE WHEN src='bc' THEN 1 ELSE 0 END) AS bc FROM cr_pairs WHERE st='open' AND s>=? AND s<?`).bind(lo, hi).first();
    const MR = crMon(lo, hi), d = await db.prepare(`SELECT SUM(CASE WHEN st='plan' THEN 1 ELSE 0 END) AS a, SUM(CASE WHEN st IN ('pub','done') THEN 1 ELSE 0 END) AS b, COUNT(DISTINCT uid) AS ppl FROM wk_duties WHERE src='crew' AND ref<>'' AND st<>'cancel' AND ${MR.sql} AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(...MR.b).first();   /* W480-01: 화면 집계 = 확정 대상과 같은 조건 */
    const al = await db.prepare(`SELECT COUNT(*) AS n FROM cr_alerts WHERE st='open' AND d>=? AND d<?`).bind(lo, hi).first();
    /* 인사 연동: 운항승무원인데 기종 자격이 없는 사람 · 휴직/퇴직 상태인데 이 달에 배정이 남은 사람 */
    const nq = (await crPeople(db)).filter(x => x.est === 'on' && (!x.rnk || (x.job === 'fc' && !jp(x.types, []).length))).map(x => ({ uid: x.id, nm: x.nm, job: x.job, rank: x.rnk || '' })).slice(0, 50);
    const off = (await db.prepare(`SELECT w.uid, x.nm, e.st, COUNT(*) AS n FROM wk_duties w JOIN hr_emp e ON e.uid=w.uid AND e.st<>'on' JOIN users x ON x.id=w.uid WHERE w.src='crew' AND w.ref<>'' AND w.st IN ('plan','pub') AND w.s>=? AND w.s<? GROUP BY w.uid LIMIT 50`).bind(Math.max(lo, t), hi).all()).results || [];
    const BG = await crBudget(db, tz);
    return J({ ok: true, scope: (jp(row.info, {}) || {}).scope || [], budget: BG, wc: CR_WC, ym, from: lo, to: hi, st: row.st || 'draft', due: row.due || dflt, dueDflt: row.due ? 0 : 1, pubT: row.pub_t || 0, pubBy: row.pub_nm || '', pairs: a.n, bc: a.bc || 0, seats: a.seats, plan: d.a || 0, pub: d.b || 0, people: d.ppl || 0, alerts: al.n, noQual: nq, offDuty: off.map(x => ({ uid: x.uid, nm: x.nm, st: x.st, n: x.n })) });
  }
  /* 편성 필요 알림: 바차트와 맞춰 본 결과(추가 · 결항 · 시각 변경 · 기재 변경)를 화면이 올림 → 스케줄 담당 누구나 봄. 같은 변경은 한 번만, 바차트에서 되돌린 변경은 저절로 닫힘 */
  if (p[1] === 'alerts') {
    if (!pv) return NF();
    if (m === 'GET') { const rows = (await db.prepare(`SELECT a.*, x.nm AS by_nm, y.nm AS done_nm FROM cr_alerts a LEFT JOIN users x ON x.id=a.by_uid LEFT JOIN users y ON y.id=a.done_by WHERE ${q.get('st') === 'done' ? "a.st='done'" : "a.st='open'"} ORDER BY ${q.get('st') === 'done' ? 'a.done_t DESC' : 'a.d'} LIMIT 500`).all()).results || [];
      return J({ ok: true, rows: rows.map(r => ({ id: r.id, kind: r.kind, k: r.k, d: r.d, info: jp(r.info, {}), st: r.st, t: r.t, by: r.by_nm || '', doneT: r.done_t || 0, doneBy: r.done_nm || '', how: r.how || '' })) }); }
    if (m !== 'POST') return NF();
    if (p[2]) { if (top < 3) return NF(); const r = await db.batch([db.prepare(`UPDATE cr_alerts SET st='done', done_t=?, done_by=?, how=? WHERE id=? AND st='open'`).bind(t, u.id, str(b.how, 40), p[2]), bump(db)]); if (!r[0].meta.changes) return E('이미 처리된 알림입니다.', 409); await audit(R, 'cr_alert_done', `${p[2].slice(0, 60)} ${str(b.how, 40)}`); return J({ ok: true }); }
    const from = Math.floor(Number(b.from)), to = Math.floor(Number(b.to)), items = Array.isArray(b.items) ? b.items : []; if (!(from > 0 && to > from && to - from <= 62 * 864e5) || items.length > 500) return E('기간(62일 안) · 알림 수(500건까지)를 확인해 주세요.');
    const KD = ['add', 'cnl', 'time', 'type', 'cab'], ok = []; for (const x of items) { const id = str(x && x.id, 90), k = str(x && x.k, 30), d = Math.floor(Number(x && x.d)); if (!/^[A-Za-z0-9|:\-_.]{6,90}$/.test(id) || !KD.includes(x.kind) || !(d >= from && d < to)) return E('알림 줄이 올바르지 않습니다.'); const info = JSON.stringify(x.info || {}); if (info.length > 600) return E('알림 내용이 너무 깁니다.'); ok.push({ id, kind: x.kind, k, d, info }); }
    const js = JSON.stringify(ok), X = k => `json_extract(value, '$.${k}')`, CK = JSON.stringify((Array.isArray(b.chk) ? b.chk : []).slice(0, 4000).map(x => str(x, 90)).filter(x => /^cab:[A-Za-z0-9|:\-_.]{2,86}$/.test(x))), CP = JSON.stringify((Array.isArray(b.chkp) ? b.chkp : []).slice(0, 4000).map(x => str(x, 60)).filter(x => /^[A-Za-z0-9|:\-_.]{1,60}$/.test(x)));   /* W550-06: 비교한 로테이션의 페어링 번호 — 3.116.0 옛 객실 알림(info.pair)을 첫 편이 바뀌어도 찾음 */   /* W549-03 · 05: 화면이 이번에 비교한 로테이션의 객실 동반 알림 번호(옛 페어링 번호 포함) — 목록에 없으면 시각과 상관없이 닫음 */
    /* W480-08: 바차트에서 되돌려 닫힌 알림 · 처리한 뒤 바차트에서 사라진 알림은 같은 변경이 다시 생기면 다시 엶(처리했는데 아직 남아 있는 변경은 다시 열지 않음) */
    const RO = `how='바차트에서 되돌림' OR how LIKE '% · 바차트에서 사라짐'`, IDS = `(SELECT ${X('id')} FROM json_each(?1))`;
    /* W551-03: 500건 제한 뒤로 비교를 미룬 로테이션의 객실 알림(번호 · 옛 알림은 페어링) — 일반 원복 · 사라짐 · 집계에서 뺌 */
    const DF = JSON.stringify((Array.isArray(b.dfr) ? b.dfr : []).slice(0, 4000).map(x => str(x, 90)).filter(x => /^cab:[A-Za-z0-9|:\-_.]{2,86}$/.test(x))), DP = JSON.stringify((Array.isArray(b.dfrp) ? b.dfrp : []).slice(0, 4000).map(x => str(x, 60)).filter(x => /^[A-Za-z0-9|:\-_.]{1,60}$/.test(x)));
    const NDF = (a, c) => `NOT (kind='cab' AND (id IN (SELECT value FROM json_each(?${a})) OR (id NOT LIKE 'cab:r:%' AND id NOT LIKE 'cab:p:%' AND json_extract(info, '$.pair') IN (SELECT value FROM json_each(?${c})))))`;
    const cur = new Set(((await db.prepare(`SELECT id FROM cr_alerts WHERE st='open' AND d>=?1 AND d<?2 AND ${NDF(3, 4)}`).bind(from, to, DF, DP).all()).results || []).map(r => r.id)), HAD = new Map(ok.length ? ((await db.prepare(`SELECT id, st, how, info, d, k FROM cr_alerts WHERE id IN ${IDS}`).bind(js).all()).results || []).map(r => [r.id, r]) : []);
    const reo = s0 => s0 && s0.st === 'done' && (s0.how === '바차트에서 되돌림' || / · 바차트에서 사라짐$/.test(s0.how || '')), nNew = ok.filter(x => !HAD.has(x.id)).length, nRe = ok.filter(x => reo(HAD.get(x.id)) || (HAD.get(x.id) && HAD.get(x.id).st === 'open' && (HAD.get(x.id).info !== x.info || HAD.get(x.id).d !== x.d || (x.kind === 'cab' && HAD.get(x.id).k !== x.k)))).length, nMv = ok.filter(x => { const h = HAD.get(x.id); return h && h.st === 'open' && (x.kind === 'cab' ? (h.info !== x.info || h.d !== x.d || h.k !== x.k) : (h.info === x.info && h.d !== x.d)); }).length,   /* W549-02: 객실 동반은 번호에 동반 여부가 들어 있어 표시 편 · 시각만 바뀐 것은 새 변경 아님 */   /* W548-03: 객실 동반 알림은 번호가 로테이션 단위라 날이 지나면 알림 시각(d)만 기간 안 구간으로 옮김 — 새 변경으로 세지 않음 */ nGone = [...cur].filter(id => !ok.some(x => x.id === id)).length;
    const nDone = (await db.prepare(`SELECT COUNT(*) AS n FROM cr_alerts WHERE st='done' AND d>=?2 AND d<?3 AND id NOT IN ${IDS} AND NOT (${RO}) AND COALESCE(how, '')<>'로테이션 알림으로 바뀜' AND ${NDF(4, 5)}`).bind(js, from, to, DF, DP).first()).n;
    const CKW = `st='open' AND kind='cab' AND (id IN (SELECT value FROM json_each(?2)) OR (id NOT LIKE 'cab:r:%' AND id NOT LIKE 'cab:p:%' AND json_extract(info, '$.pair') IN (SELECT value FROM json_each(?5)))) AND id NOT IN ${IDS}`;   /* W550-03: 기간 안 알림은 nGone에서 이미 셈 — 여기서는 기간 밖만 */
    const nCk = (await db.prepare(`SELECT COUNT(*) AS n FROM cr_alerts WHERE ${CKW} AND NOT (d>=?3 AND d<?4)`).bind(js, CK, from, to, CP).first()).n;
    if (!nNew && !nRe && !nGone && !nDone && !nCk) return J({ ok: true, added: 0, closed: 0 });   /* 바뀐 것이 없으면 쓰지 않음(D1 쓰기 아끼기) */
    const WA = { err: 0, st: [null, await crAdd(db, tz, (nNew + nRe + nGone + nDone + nCk) * CR_WC.alert)] };   /* W482-06: 한도를 넘어도 알림은 남기고 사용량에는 더함 */   /* W480-09: 알림은 새로 · 다시 · 닫은 건만 셈. 한도를 넘어도 알림은 남김(놓치면 안 되므로) — 사용량만 더함 */
    const rs = await db.batch((WA.err ? [] : [WA.st[1]]).concat([db.prepare(`INSERT INTO cr_alerts(id, kind, k, d, info, st, t, by_uid) SELECT ${X('id')}, ${X('kind')}, ${X('k')}, ${X('d')}, ${X('info')}, 'open', ?2, ?3 FROM json_each(?1) WHERE true ON CONFLICT(id) DO UPDATE SET st='open', info=excluded.info, d=excluded.d, k=excluded.k, t=CASE WHEN cr_alerts.st='open' THEN cr_alerts.t ELSE excluded.t END, by_uid=excluded.by_uid, done_t=0, done_by='', how='' WHERE (cr_alerts.st='done' AND (cr_alerts.how='바차트에서 되돌림' OR cr_alerts.how LIKE '% · 바차트에서 사라짐')) OR (cr_alerts.st='open' AND (cr_alerts.info<>excluded.info OR cr_alerts.d<>excluded.d OR cr_alerts.k<>excluded.k))`).bind(js, t, u.id),
      db.prepare(`UPDATE cr_alerts SET st='done', done_t=?3, how=CASE WHEN id LIKE 'cab:r:%' OR id LIKE 'cab:p:%' THEN '바차트에서 되돌림' ELSE '로테이션 알림으로 바뀜' END WHERE ${CKW}`).bind(js, CK, t, 0, CP),   /* W550-05: 옛 번호 전환을 일반 원복보다 먼저(기간 안 옛 알림도 「로테이션 알림으로 바뀜」) */
      db.prepare(`UPDATE cr_alerts SET st='done', done_t=?2, how='바차트에서 되돌림' WHERE st='open' AND d>=?3 AND d<?4 AND id NOT IN ${IDS} AND ${NDF(5, 6)}`).bind(js, t, from, to, DF, DP),
      db.prepare(`UPDATE cr_alerts SET how=COALESCE(how, '') || ' · 바차트에서 사라짐' WHERE st='done' AND d>=?2 AND d<?3 AND id NOT IN ${IDS} AND NOT (${RO}) AND COALESCE(how, '')<>'로테이션 알림으로 바뀜' AND ${NDF(4, 5)}`).bind(js, from, to, DF, DP), bump(db)])), o0 = WA.err ? 0 : 1;
    const nAdd = Math.max(0, rs[o0].meta.changes - nMv); if (nAdd) await audit(R, 'cr_alert', `바차트 변경 ${nAdd}건(편성 필요)`); return J({ ok: true, added: nAdd, closed: rs[o0 + 1].meta.changes + rs[o0 + 2].meta.changes });
  }
  if (p[1] === 'swaps') {
    const swOut = (x, D) => ({ id: x.id, a: x.a_uid, b: x.b_uid, aDuty: D[x.a_duty] || { id: x.a_duty }, bDuty: x.b_duty ? D[x.b_duty] || { id: x.b_duty } : null, st: x.st, why: x.why || '', memo: x.memo || '', t: x.t, okT: x.ok_t || 0 });
    if (!p[2] && m === 'GET') {
      const mine = (await db.prepare(`SELECT * FROM cr_swaps WHERE a_uid=? OR b_uid=? ORDER BY t DESC LIMIT 100`).bind(u.id, u.id).all()).results || [], seen = new Set(mine.map(x => x.id)), todo = [], UM = await userMap();
      if (pv) for (const x of (await db.prepare(`SELECT * FROM cr_swaps WHERE st='acc' ORDER BY t LIMIT 200`).all()).results || []) { if (seen.has(x.id)) continue; const A = UM[x.a_uid], B = UM[x.b_uid]; if (A && B && aclCan(GC, u, 2, A) && aclCan(GC, u, 2, B)) todo.push(x); }
      const all = mine.concat(todo), ids = [...new Set(all.flatMap(x => [x.a_duty, x.b_duty]).filter(Boolean))], D = {}, N = {};
      for (let i = 0; i < ids.length; i += 80) { const part = ids.slice(i, i + 80); ((await db.prepare(`SELECT id, note, pos, s, e, st FROM wk_duties WHERE id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(r => D[r.id] = { id: r.id, code: r.note, pos: r.pos, s: r.s, e: r.e, st: r.st }); }
      for (const id of new Set(all.flatMap(x => [x.a_uid, x.b_uid]))) if (UM[id]) N[id] = UM[id].nm;
      return J({ ok: true, mine: mine.map(x => swOut(x, D)), todo: todo.map(x => swOut(x, D)), names: N });
    }
    const C = await crCfg(db), dutyOf = async (id, uid) => id ? await db.prepare(`SELECT * FROM wk_duties WHERE id=? AND uid=? AND src='crew' AND ref<>'' AND st='pub'`).bind(id, uid).first() : null;
    /* 두 사람에게 바꿔 놓아 봄 → { err, st, extra } 또는 { XB, YA } */
    const trial = async (A, B, X, Y) => {
      if (X.s <= t || (Y && Y.s <= t)) return { err: '이미 시작한 근무는 교환할 수 없습니다.' }; if (Y && Y.ref === X.ref) return { err: '같은 근무 안에서는 교환할 수 없습니다.' };
      const f1 = crFit(B, X, X.pos, C.fill), f2 = Y ? crFit(A, Y, Y.pos, C.fill) : ''; if (f1 || f2) return { err: f1 || f2 };
      if (await db.prepare(`SELECT 1 AS x FROM wk_duties WHERE src='crew' AND ref=? AND uid=? AND st<>'cancel'`).bind(X.ref, B.id).first() || (Y && await db.prepare(`SELECT 1 AS x FROM wk_duties WHERE src='crew' AND ref=? AND uid=? AND st<>'cancel'`).bind(Y.ref, A.id).first())) return { err: '상대가 이미 그 근무에 배정되어 있습니다.' };
      const span = [Math.min(X.s, Y ? Y.s : X.s), Math.max(X.e, Y ? Y.e : X.e)], away = await crAway(db,Y?[A.id,B.id]:[B.id],C.tzCo), XB = await crPlace(db, B, crD(X), C, Y ? [Y.id] : [], span,null,away), YA = Y ? await crPlace(db, A, crD(Y), C, [X.id], span,null,away) : null;
      if (XB.overlap.length || (YA && YA.overlap.length)) return { err: `${XB.overlap.length ? B.nm : A.nm}님은 그 시간에 다른 근무 · 휴가가 있습니다.` };
      return { XB, YA, viol: XB.bad || (YA && YA.bad) ? { [B.id]: XB.chk.findings, [A.id]: YA ? YA.chk.findings : [] } : null };
    };
    if (!p[2] && m === 'POST') {
      const A = (await crPeople(db, [u.id]))[0], B = (await crPeople(db, [str(b.to, 40)]))[0]; if (!A || !B || B.id === A.id) return E('교환할 상대를 선택해 주세요.'); const X = await dutyOf(str(b.mine, 40), A.id), Y = b.theirs ? await dutyOf(str(b.theirs, 40), B.id) : null; if (!X || (b.theirs && !Y)) return E('확정(발행)된 근무만 교환을 요청할 수 있습니다.', 409);
      if ((await db.prepare(`SELECT COUNT(*) AS n FROM cr_swaps WHERE a_uid=? AND st IN ('req','acc')`).bind(A.id).first()).n >= 10) return E('진행 중인 교환 요청이 너무 많습니다.', 429);
      if (!Y) { const ub = await db.prepare(`SELECT bot, demo FROM users WHERE id=?`).bind(B.id).first();   /* W511-03: 양도는 접수할 때 다시 확인 — crew/mates와 같은 조건(같은 직군 · 같은 본부(없으면 부서) · 재직 · 로그인 가능) */
        if (B.job !== A.job || (A.hq ? B.hq !== A.hq : B.dept !== A.dept) || B.est !== 'on' || !ub || (ub.bot && ub.demo !== 1)) return E('받을 승무원이 지금 같은 본부 · 같은 직군의 승무원이 아닙니다. 다시 골라 주세요.', 409); }
      const T = await trial(A, B, X, Y); if (T.err) return E(T.err, 409); if (T.viol) return J({ ok: false, err: '규정에 걸려 교환할 수 없습니다.', findings: T.viol }, 409);
      const id = rid('sw'), ds = [X.id].concat(Y ? [Y.id] : []), ph = ds.map(() => '?').join(',');
      try { const r = await db.prepare(`INSERT INTO cr_swaps(id, a_uid, a_duty, b_uid, b_duty, st, why, t) SELECT ?,?,?,?,?,'req',?,? WHERE NOT EXISTS (SELECT 1 FROM cr_swaps WHERE st IN ('req','acc') AND (a_duty IN (${ph}) OR b_duty IN (${ph}))) AND (SELECT COUNT(*) FROM wk_duties WHERE id IN (${ph}) AND st='pub') = ?`).bind(id, A.id, X.id, B.id, Y ? Y.id : '', str(b.why, 120), t, ...ds, ...ds, ...ds, ds.length).run(); if (!r.meta.changes) return E('이미 교환 요청이 걸려 있는 근무입니다.', 409); }
      catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return E('이미 교환 요청이 걸려 있는 근무입니다.', 409); throw e; }
      await bump(db).run(); await audit(R, 'cr_swap_req', `${X.note}${Y ? ' ↔ ' + Y.note : ' → ' + B.nm}`); await crNote(R, [{ uid: B.id, ttl: `[근무 교환 요청] ${A.nm}님`, ln: [`${X.note} ${day(X.s)}${Y ? ' ↔ ' + Y.note + ' ' + day(Y.s) : ' 을(를) 양도받기'}`, str(b.why, 120), '근무 교환에서 수락 · 거절해 주세요.'] }]); return J({ ok: true, id });
    }
    const sw = p[2] ? await db.prepare(`SELECT * FROM cr_swaps WHERE id=?`).bind(p[2]).first() : null, act = p[3]; if (!sw || m !== 'POST') return NF();
    const swTag = async () => { const ds = [sw.a_duty, sw.b_duty].filter(Boolean), R0 = ds.length ? ((await db.prepare(`SELECT id, note FROM wk_duties WHERE id IN (${ds.map(() => '?').join(',')})`).bind(...ds).all()).results || []) : [], nt = id => (R0.find(r => r.id === id) || {}).note || '', UA = await userOf(sw.a_uid), UB = await userOf(sw.b_uid);
      return `${nt(sw.a_duty)}${sw.b_duty ? ' ↔ ' + nt(sw.b_duty) : ''} ${UA ? UA.nm : ''} → ${UB ? UB.nm : ''} (${sw.id})`; };   // W473-07: 수락 · 거절 · 취소 · 반려도 페어링 번호 · 이름으로 찾을 수 있게
    const set = async (to, from, memo) => { const r = await db.prepare(`UPDATE cr_swaps SET st=?, ${to === 'acc' ? 'b_t' : 'ok_t'}=?, ok_uid=CASE WHEN ? IN ('rej','void') THEN ? ELSE ok_uid END, memo=? WHERE id=? AND st IN (${from.map(() => '?').join(',')})`).bind(to, t, to, u.id, str(memo, 120), sw.id, ...from).run(); if (r.meta.changes) await bump(db).run(); return r.meta.changes; };
    if ((act === 'accept' || act === 'decline') && sw.b_uid === u.id) { if (!await set(act === 'accept' ? 'acc' : 'rej', ['req'], act === 'accept' ? '' : '상대가 거절')) return E('이미 처리된 요청입니다.', 409); await audit(R, 'cr_swap_' + act, await swTag()); await crNote(R, [{ uid: sw.a_uid, ttl: `[근무 교환 요청] ${u.nm}님이 ${act === 'accept' ? '수락' : '거절'}`, ln: [act === 'accept' ? '스케줄 담당의 승인을 기다립니다.' : '요청이 닫혔습니다.'] }]); return J({ ok: true }); }
    if (act === 'cancel' && sw.a_uid === u.id) { if (!await set('cancel', ['req', 'acc'], '요청한 사람이 취소')) return E('이미 처리된 요청입니다.', 409); await audit(R, 'cr_swap_cancel', await swTag()); return J({ ok: true }); }
    if (act === 'ok' || act === 'rej') {
      const A0 = await userOf(sw.a_uid), B0 = await userOf(sw.b_uid); if (!A0 || !B0 || !aclCan(GC, u, 3, A0) || !aclCan(GC, u, 3, B0)) return NF(); if (sw.st !== 'acc') return E(sw.st === 'req' ? '상대가 아직 수락하지 않았습니다.' : '이미 처리된 요청입니다.', 409);
      const both = (ttl, ln) => crNote(R, [sw.a_uid, sw.b_uid].map(uid => ({ uid, ttl, ln })));
      if (act === 'rej') { if (!await set('rej', ['acc'], str(b.memo, 120) || '스케줄 담당이 반려')) return E('이미 처리된 요청입니다.', 409); await audit(R, 'cr_swap_rej', await swTag()); await both('[근무 교환 반려]', [str(b.memo, 120) || '스케줄 담당이 반려했습니다.']); return J({ ok: true }); }
      const A = (await crPeople(db, [sw.a_uid]))[0], B = (await crPeople(db, [sw.b_uid]))[0], X = await dutyOf(sw.a_duty, sw.a_uid), Y = sw.b_duty ? await dutyOf(sw.b_duty, sw.b_uid) : null; if (!A || !B || !X || (sw.b_duty && !Y)) return E('근무가 바뀌어 교환할 수 없습니다. 반려해 주세요.', 409);
      if (await closed(X.ym) || (Y && await closed(Y.ym))) return E('마감된 달입니다.', 409); const T = await trial(A, B, X, Y); if (T.err) return E(T.err, 409); let ovr = '';
      if (T.viol) { if (!b.force) return J({ ok: false, err: '규정에 걸려 교환할 수 없습니다.', findings: T.viol }, 409); ovr = str(b.why, 120); if (ovr.length < 2 || !aclCan(GC, u, 4, A0) || !aclCan(GC, u, 4, B0)) return J({ ok: false, err: '규정을 넘겨 승인하려면 관리 권한과 사유가 필요합니다.', findings: T.viol }, 403); }
      const same = r => crGuard(db, `EXISTS (SELECT 1 FROM wk_duties WHERE id=? AND uid=? AND st='pub' AND u=?)`, r.id, r.uid, r.u), mv = (r, to) => db.prepare(`UPDATE wk_duties SET o_uid=CASE WHEN o_uid='' THEN uid ELSE o_uid END, uid=?, ack_t=0, ovr=?, by_uid=?, u=? WHERE id=?`).bind(to, ovr, u.id, t, r.id);
      const st = [crGuard(db, `EXISTS (SELECT 1 FROM cr_swaps WHERE id=? AND st='acc')`, sw.id), same(X), crGuard(db, `${CR_FP} = ?`, B.id, T.XB.lo, T.XB.hi, T.XB.fp), crGuard(db, WK_OPEN, X.ym)];
      if (Y) st.push(same(Y), crGuard(db, `${CR_FP} = ?`, A.id, T.YA.lo, T.YA.hi, T.YA.fp), crGuard(db, WK_OPEN, Y.ym));
      /* 두 줄의 사람을 서로 바꿈. 한 줄씩 바꾸는 사이에 「같은 근무 · 같은 사람은 한 줄」 규칙에 걸리지 않도록 서로 다른 근무일 때만 허용(trial에서 확인) */
      st.push(mv(X, B.id)); if (Y) st.push(mv(Y, A.id)); st.push(db.prepare(`UPDATE cr_swaps SET st='ok', ok_uid=?, ok_t=?, memo=? WHERE id=?`).bind(u.id, t, ovr ? '규정 넘김: ' + ovr : str(b.memo, 120), sw.id));
      st.push(auditStmt(R, 'cr_swap_ok', `${X.pym ? '[확정 후] ' : await ap(X.ym)}${X.note}${Y ? ' ↔ ' + Y.note : ''} ${A.nm} ↔ ${B.nm}${ovr ? ' 규정 예외(' + ovr + ')' : ''}`));
      fanPlan(R,st,[sw.a_uid,sw.b_uid].map(uid=>({uid,ttl:'[근무 교환 승인]',
        ln:[`${X.note} ${day(X.s)} → ${B.nm}님`,Y?`${Y.note} ${day(Y.s)} → ${A.nm}님`:'','내 스케줄에서 내용을 보고 「스케줄 확인」을 눌러 주세요.']})));
      return await run(st)||J({ok:true});
    }
    return NF();
  }
  return NF();
}
/* ── 판 12: 그룹웨어 문서 — 결재(3차)의 뼈대는 그대로 두고 일반 회사 수준의 문서 기능을 둘레에 붙임 ──
   양식: 서식 있는 본문(rich) · 표(table, 합계) · 분류 · 문서 틀(기안문 gian · 품의서 pum · 시행문 sihang) · 전결 단계표(금액 구간 → 결재 단계 수 + 합의 부서).
   문서: 보안 등급(line 결재선만 · open 부서 공개 · conf 대외비) · 보존 연한 · 수신 부서 · 관련 문서 · 첨부 · 부서 약호가 든 문서 번호.
   끝난 뒤: 수신 부서로 전달(부서장 접수 → 담당 지정 → 처리 · 반송) · 회람(읽음 확인) · 사후 보고(대신 처리된 결재를 본래 결재자가 확인) · 의견.
   읽기(끝난 문서에 더해짐): 회람받은 사람 · 수신 부서의 장과 담당(공개 문서는 접수 뒤 그 부서원) · 기안 부서의 장(대외비 제외) · 공개 문서는 기안 부서원.
   대장(기안 · 접수)은 번호 · 제목 · 기안자 같은 겉 정보만 — 본문은 위의 읽기 규칙을 따름. 대외비 문서는 대장에서 제목을 가림 */
const GW_SEC = ['line', 'open', 'conf'], GW_KEEP = [1, 3, 5, 10, 0], GW_TPL = ['gian', 'pum', 'sihang'], GW_FMAX = 1500000, GW_CHUNK = 900000, GW_FN = 10;
/* 3.56.0 회사별 첨부 한도(관리자): 파일당 1 ~ 20MB · 문서당 1 ~ 30개. 900KB(글자)씩 나눠 올리고 나눠 받음(서버 계산을 작게) */
const fcN = async (db, lim) => Math.min(lim, (await gwFileCfg(db)).n);   // W526-05: 모듈 한도와 회사 첨부 개수 한도 중 작은 값
async function gwFileCfg(db) { const o = jp(((await db.prepare(`SELECT v FROM settings WHERE k='gw_file'`).first()) || {}).v, {}) || {}; return { max: o.max >= 1e6 && o.max <= 2e7 ? o.max : GW_FMAX, n: Number.isInteger(o.n) && o.n >= 1 && o.n <= 30 ? o.n : GW_FN }; }
const HR_CHK_DEF = { join: ['근로계약서 작성', '보안 · 개인정보 서약서', '사원증 발급', '사내 계정(메일 · 그룹웨어) 만들기', '4대 보험 취득 신고', '급여 계좌 등록', '신입 교육 · 안전 교육 안내', '업무 장비 지급'], out: ['사직서 · 퇴직 확인', '업무 인수인계', '장비 · 사원증 반납', '사내 계정 정지', '4대 보험 상실 신고', '퇴직금 · 연차 수당 정산', '경력증명서 발급'] };   // 3.61.0 기본 항목(회사에서 고침)
/* W526-04: 판 기록 전 · 시작 점검에서 필수 색인이 있는지 확인(없으면 한 번 더 만들어 봄). sqlite_master를 읽을 수 없는 환경이면 확인을 건너뜀 */
const IDX_REQ = [['wk_pym', 'wk_duties', 'pym'], ['users_seen', 'users', 'seen'], ['users_bot', 'users', 'bot,demo']];   // 판 33: 접속 표시 조회(seen은 ALTER로 붙는 칸이라 열 추가 뒤 여기서)
/* W558-01(3.126.1): 확인 조회가 실패하면 판을 올리지 않고(false → 1분 뒤 다시), 이름이 같아도 표 · 열 순서가 다르면 지우고 다시 만듦 */
/* W560-01(3.126.3): SQL 주석(블록 · 한 줄)은 지운 뒤 판단. W559-01 · 02(3.126.2): 부분 색인(WHERE)은 다른 정의로 보고, [ ] 인용 · ASC는 같은 정의로 봄. 이름은 대소문자 없이 찾고, 찾은 이름으로 지움 */
const idxDef = sql0 => { const sql = String(sql0 || '').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' '), m = /\bON\s+["`\[]?(\w+)["`\]]?\s*\(([^)]*)\)\s*(\bWHERE\b)?/i.exec(sql); return m ? [m[1].toLowerCase(), m[2].replace(/\s+ASC\b/gi, '').replace(/["`\[\]\s]/g, '').toLowerCase(), !!m[3]] : null; };
const idxRow = (db, nm) => db.prepare(`SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND lower(name)=?`).bind(nm.toLowerCase()).first();
async function idxOk(db) { for (const [nm, tb, cols] of IDX_REQ) { let row;
    try { row = await idxRow(db, nm); } catch (e) { return false; }
    const d = row ? idxDef(row.sql) : null; if (row && d && d[0] === tb && d[1] === cols && !d[2]) continue;
    try { if (row) { if (!/^\w+$/.test(row.name || '')) return false; await db.prepare(`DROP INDEX IF EXISTS "${row.name}"`).run(); } await db.prepare(`CREATE INDEX IF NOT EXISTS ${nm} ON ${tb}(${cols.split(',').join(', ')})`).run();
      const r2 = await idxRow(db, nm), d2 = r2 ? idxDef(r2.sql) : null; if (!(d2 && d2[0] === tb && d2[1] === cols && !d2[2])) return false; } catch (e) { return false; } } return true; }
const crLegKey = L => (jp(L, []) || []).map(l => [l.fl || '', l.from || '', l.to || ''].join('-')).join('|');   // W526-07: 구간 비교는 편명 · 출발 · 도착만(시각 변경은 「시각 변경」으로 따로)
let CR_CHG_OK = 0; async function crChgTbl(db) { if (CR_CHG_OK) return; try { await db.prepare(`CREATE TABLE IF NOT EXISTS cr_chg(wid TEXT PRIMARY KEY, o_ac TEXT DEFAULT '', o_legs TEXT DEFAULT '', t INTEGER)`).run(); CR_CHG_OK = 1; } catch (e) { } }   // W526-07: 확정 뒤 기종 · 구간이 바뀐 근무의 원래 값(처음 한 번만)
let WK_DCHK_OK = 0; async function wkDchkTbl(db) { if (WK_DCHK_OK) return; try { await db.prepare(`CREATE TABLE IF NOT EXISTS wk_dchk(ym TEXT, dept TEXT, by_uid TEXT, t INTEGER, PRIMARY KEY(ym, dept))`).run(); WK_DCHK_OK = 1; } catch (e) { } }
let HR_PROF_OK = 0; async function hrProfTbl(db) { if (HR_PROF_OK) return; try { await db.prepare(`CREATE TABLE IF NOT EXISTS hr_prof(uid TEXT, sec TEXT, data TEXT DEFAULT '[]', t INTEGER DEFAULT 0, by_uid TEXT DEFAULT '', PRIMARY KEY(uid, sec))`).run(); HR_PROF_OK = 1; } catch (e) { } }
/* 3.63.0 인사 기록 칸: 글자 수 · d(날짜) · m(연월) · b(예/아니오) · ch(고르는 값) · need(꼭 있어야 하는 칸) · n(최대 줄 수) · one(한 묶음) · hr(인사 담당만 고침) */
const HR_PROF = {
  addr: { one: 1, f: { zip: 10, addr: 120, addr2: 80, ename: 40, erel: 20, etel: 30 } },
  fam: { n: 20, need: 'nm', f: { rel: 10, nm: 40, birth: 'd', job: 40, live: 'b', dep: 'b' }, ch: { rel: ['sp', 'ch', 'fa', 'mo', 'sib', 'gp', 'etc'] } },
  edu: { n: 10, need: 'sch', f: { lv: 10, sch: 60, maj: 60, d1: 'm', d2: 'm', st: 10 }, ch: { lv: ['hs', 'jc', 'ba', 'ms', 'phd', 'etc'], st: ['grad', 'done', 'att', 'drop'] } },
  car: { n: 30, need: 'co', f: { co: 60, dept: 40, pos: 30, d1: 'm', d2: 'm', task: 120 } },
  lic: { n: 30, need: 'nm', f: { nm: 60, no: 30, org: 60, d1: 'd', d2: 'd' } },
  lang: { n: 20, need: 'lng', f: { lng: 20, test: 40, score: 20, d1: 'd', d2: 'd' } },
  mil: { one: 1, f: { st: 10, br: 10, rk: 20, d1: 'm', d2: 'm', note: 80 }, ch: { st: ['done', 'none', 'ex', 'na', 'svc'], br: ['army', 'navy', 'af', 'mc', 'etc'] } },
  rew: { n: 50, hr: 1, need: 'kind', f: { d: 'd', kind: 40, org: 60, note: 120 } },
  ev: { n: 60, hr: 1, need: 'y', f: { y: 4, per: 10, kind: 10, g: 10, sc: 6, by: 40, c: 200 }, ch: { per: ['yr', 'h1', 'h2', 'q1', 'q2', 'q3', 'q4'], kind: ['perf', 'comp', 'mbo', 'prom', 'etc'], g: ['S', 'A', 'B', 'C', 'D'] }, re: { y: /^(19|20)\d{2}$/, sc: /^\d{1,3}(\.\d)?$/ } }   // 3.70.0 평가사항(인사 담당만 수정, 본인 · 범위 안 인사 2 조회)
};
function hrProfClean(sec, v) { const S = HR_PROF[sec], one = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return null; const o = {}; for (const [k, t] of Object.entries(S.f)) { const x = r[k];
      if (t === 'b') o[k] = x ? 1 : 0; else if (t === 'd' || t === 'm') { const raw = x == null ? '' : String(x).trim(); if (raw.length > (t === 'd' ? 10 : 7)) return { err: '날짜 형식이 올바르지 않습니다.' }; const q = raw;   // W528-10: 자르기 전 원문 길이 · 실제 달력 날짜 · 월 범위
        if (q && !(t === 'd' ? dOk(q) && q.length === 10 : /^\d{4}-(0[1-9]|1[0-2])$/.test(q))) return { err: '날짜 형식이 올바르지 않습니다.' }; o[k] = q; }
      else { const raw = typeof x === 'number' && Number.isFinite(x) ? String(x) : typeof x === 'string' ? x.trim() : '', q = raw.slice(0, t);   /* W533-09: 숫자 점수는 글자로, 형식 검사 칸은 자르기 전 원문으로 */
        if (S.re && S.re[k] && raw.length > t) return { err: k === 'y' ? '연도는 4자리 숫자로 입력해 주세요.' : '점수는 0 ~ 999 숫자(소수 첫째 자리까지)로 입력해 주세요.' }; if (S.ch && S.ch[k] && q && !S.ch[k].includes(q)) return { err: '고르는 값이 올바르지 않습니다.' }; if (S.re && S.re[k] && q && !S.re[k].test(q)) return { err: k === 'y' ? '연도는 4자리 숫자로 입력해 주세요.' : '점수는 0 ~ 999 숫자(소수 첫째 자리까지)로 입력해 주세요.' }; o[k] = q; } }
    if (o.d1 && o.d2 && o.d1 > o.d2) return { err: '시작일이 끝난 날보다 늦습니다.' }; if (S.need && !o[S.need]) return { err: '꼭 넣어야 하는 칸이 비어 있습니다.' }; return o; };
  if (S.one) { if (!v || typeof v !== 'object' || Array.isArray(v)) return { err: '형식이 올바르지 않습니다.' }; /* W529-02: 생략 · null도 400(지우려면 빈 칸으로 저장) */ const o = one(v || {}); return o && o.err ? o : { data: o || {} }; }   // W528-11: 구조가 다르면 400(기존 자료 유지)
  if (!Array.isArray(v)) return { err: '형식이 올바르지 않습니다.' }; const L = v; if (L.length > S.n) return { err: `${S.n}줄까지 넣을 수 있습니다.` }; const out = []; for (const r of L) { const o = one(r); if (!o) return { err: '형식이 올바르지 않습니다.' }; if (o.err) return o; out.push(o); } return { data: out }; }
/* W528-13: 결재 중인 근태 신청 — 신청 대상일(휴가 from ~ to, 나머지 day)이 그달과 겹치면 in 1, 날짜가 없는 신청(휴가 취소 등)은 in 2 */
const WK_PDQ = c => `(typeof(${c})='text' AND ${c}>='0100-01-01' AND date(${c})=${c})`;   // W531(W530-04): 자바스크립트 dOk와 같은 날짜 판정을 DB에서
const WK_PEND = dept => `WITH b AS (SELECT a.id, a.dno, a.fnm, a.ttl, a.t, a.by_uid, w.nm, w.dept, CASE WHEN json_valid(a.body) THEN json_extract(a.body, '$.from') END AS f, CASE WHEN json_valid(a.body) THEN json_extract(a.body, '$.day') END AS dy, CASE WHEN json_valid(a.body) THEN json_extract(a.body, '$.to') END AS tt FROM apv_docs a JOIN users w ON w.id=a.by_uid WHERE a.st='run' AND a.form IN ('f_leave','f_ot','f_remote','f_attfix','f_lvc')${dept ? ' AND w.dept=?' : ''}),
  c AS (SELECT *, CASE WHEN ${WK_PDQ('f')} THEN f WHEN ${WK_PDQ('dy')} THEN dy ELSE '' END AS d1 FROM b), e AS (SELECT *, CASE WHEN d1<>'' AND ${WK_PDQ('tt')} AND tt>=d1 THEN tt ELSE d1 END AS d2 FROM c),
  g AS (SELECT *, CASE WHEN d1='' THEN 2 WHEN substr(d1, 1, 7)<=? AND substr(d2, 1, 7)>=? THEN 1 ELSE 0 END AS inn FROM e) `;
/* W531(GPT W530-04): 건수는 DB에서 끝까지 셈(읽는 횟수 한도 없음) — key 'dept'(부서별) · 'by_uid'(사람별) → {PD: 그달, PX: 기간 미지정} */
async function wkPendCnt(db, ym, dept, key) { const PD = new Map(), PX = new Map(); (((await db.prepare(WK_PEND(dept) + `SELECT ${key === 'dept' ? 'dept' : 'by_uid'} AS k, inn, COUNT(*) AS n FROM g WHERE inn>0 GROUP BY k, inn`).bind(...(dept ? [dept] : []), ym, ym).all()).results) || []).forEach(r => (r.inn === 1 ? PD : PX).set(r.k, r.n)); return { PD, PX }; }
/* 마감 점검: 총건수는 DB에서 세고, 보여 줄 줄만 읽음(그달 200 · 기간 미지정 50, 접수 순) */
async function wkPendList(db, ym) { const R = ((await db.prepare(WK_PEND('') + `, h AS (SELECT id, dno, fnm, ttl, t, nm, dept, inn, ROW_NUMBER() OVER (PARTITION BY inn ORDER BY t, id) AS rn, COUNT(*) OVER (PARTITION BY inn) AS tot FROM g WHERE inn>0) SELECT * FROM h WHERE (inn=1 AND rn<=200) OR (inn=2 AND rn<=50) ORDER BY inn, rn`).bind(ym, ym).all()).results) || [];   /* W533-21: 총건수와 목록을 한 문장(같은 시점)에서 */
  const pm = R.filter(r => r.inn === 1), px = R.filter(r => r.inn === 2); return { pm, px, pn: pm.length ? pm[0].tot : 0, pxn: px.length ? px[0].tot : 0 }; }
/* 3.67.0: 파트장 — settings org_plead {"부서|파트": uid('-'은 지정 없음)}. 가상 승무원 파트에 지정이 없거나 그 사람이 없으면 선임(기장 · 사무장 · 부사무장 순, 사번 순)을 자동으로 정해 저장 */
const plPath = k => '$."' + String(k).replace(/["\\]/g, '') + '"';
async function orgPlead(db, counts) { const row = await db.prepare(`SELECT v FROM settings WHERE k='org_plead'`).first(), PL = jp((row || {}).v, {}) || {}, PL0 = Object.assign({}, PL), ids = [...new Set(Object.values(PL).filter(x => x && x !== '-'))], UM = new Map();
  if (ids.length) { ((await db.prepare(`SELECT id, nm, ttl, dept, part, demo FROM users WHERE del=0 AND id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || []).forEach(x => UM.set(x.id, x)); }
  const ok = (k, id) => { const x = UM.get(id); return x && x.dept + '|' + x.part === k; }, need = (counts || []).filter(c => c.part && PL[c.dept + '|' + c.part] !== '-' && !ok(c.dept + '|' + c.part, PL[c.dept + '|' + c.part]));
  if (need.length) { const NS = new Set(need.map(c => c.dept + '|' + c.part)); ((await db.prepare(`SELECT id, nm, ttl, dept, part, demo FROM (SELECT u.id, u.nm, u.ttl, u.dept, u.part, u.demo, ROW_NUMBER() OVER (PARTITION BY u.dept, u.part ORDER BY CASE u.ttl WHEN '기장' THEN 0 WHEN '사무장' THEN 1 WHEN '부사무장' THEN 2 ELSE 5 END, COALESCE(e.eno, 'zzz'), u.id) AS rn FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.demo=2 AND u.del=0 AND u.part<>'') WHERE rn=1`).all()).results || []).forEach(x => { const k = x.dept + '|' + x.part; if (NS.has(k)) { PL[k] = x.id; UM.set(x.id, x); } });
    const st = [...NS].filter(k => PL[k] !== PL0[k]).map(k => db.prepare(`INSERT INTO settings(k, v, u) VALUES('org_plead', json_object(?, ?), ?) ON CONFLICT(k) DO UPDATE SET v=json_set(COALESCE(v, '{}'), ?, ?), u=excluded.u WHERE json_extract(v, ?) IS ?`).bind(k, PL[k], now(), plPath(k), PL[k], plPath(k), PL0[k] == null ? null : PL0[k]));   // W532-15: 읽은 뒤 바뀐 파트(해제 · 지정)는 건드리지 않음
    if (st.length) await db.batch(st); }
  return Object.entries(PL).map(([k, id]) => { const x = UM.get(id); if (!x || !ok(k, id)) return null; const [dept, part] = k.split('|'); return { dept, part, id, nm: x.nm, ttl: x.ttl || '', pool: x.demo === 2 ? 1 : 0 }; }).filter(Boolean); }
let HR_CHK_OK = 0; async function hrChkTbl(db) { if (HR_CHK_OK) return; try { await db.prepare(`CREATE TABLE IF NOT EXISTS hr_chk(uid TEXT, kind TEXT, item TEXT, done_t INTEGER DEFAULT 0, by_uid TEXT DEFAULT '', PRIMARY KEY(uid, kind, item))`).run(); HR_CHK_OK = 1; } catch (e) { } }   // 판 번호를 올리지 않고 처음 쓸 때 만듦
async function hrChkTpl(db) { const o = jp(((await db.prepare(`SELECT v FROM settings WHERE k='hr_chk_tpl'`).first()) || {}).v, null); return o && Array.isArray(o.join) && Array.isArray(o.out) ? o : HR_CHK_DEF; }
async function gwFmAdm(db, uid) { const L = jp(((await db.prepare(`SELECT v FROM settings WHERE k='gw_fmadm'`).first()) || {}).v, []) || []; return Array.isArray(L) && L.includes(uid); }   // 3.57.0 양식 관리 담당자
const gwParts = size => Math.ceil(Math.ceil(size / 3) * 4 / GW_CHUNK);
const GW_MIME = { pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', zip: 'application/zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', hwp: 'application/x-hwp', hwpx: 'application/hwp+zip' };
const gwNewForm = sp => !!sp && ((sp.fields || []).some(f => f.type === 'rich' || f.type === 'table') || !!(sp.jeon && sp.jeon.tiers) || sp.link === 'leave_cancel');
/* 전결 기준이 되는 숫자: 숫자 칸 「amt」 또는 표의 합계 열 「items.amt」 */
function gwNumKey(fields, k) { const i = k.indexOf('.'); if (i < 0) { const f = fields.find(x => x.k === k); return !!f && f.type === 'num'; } const f = fields.find(x => x.k === k.slice(0, i)), c = f && f.type === 'table' ? f.cols.find(x => x.k === k.slice(i + 1)) : null; return !!c && c.type === 'num' && !!c.sum; }
function gwNumVal(vals, k) { const i = k.indexOf('.'); if (i < 0) return vals[k]; const v = vals[k.slice(0, i)]; return v && v.sum ? v.sum[k.slice(i + 1)] : undefined; }
const gwQStr = q => { const a = q / 10000n, b = (q % 10000n).toString().padStart(4, '0').replace(/0+$/, ''); return b ? a + '.' + b : String(a); };
/* 서식 있는 본문: HTML이 아니라 정해진 덩어리(문단 p · 제목 h1~h3 · 목록 ul/ol · 표 tbl · 구분선 hr)와 글 조각([글, 'biu' 가운데 표시])만 받음 — 화면은 글을 그대로 그리므로 끼워 넣기 공격이 성립하지 않음. → { b, n: 글자 수 } | null */
/* 3.46.0 문서 편집기: 글자 표시 = b 굵게 · i 기울임 · u 밑줄 · s 취소선, 색 한 가지(R 빨강 · B 파랑 · G 초록 · O 주황 · M 회색), Y 형광, 크기 한 가지(L 크게 · S 작게). 정해진 글자만 남기고 겹치는 색 · 크기는 마지막 것 */
function gwMk(m) { let c = '', z = '', o = ''; for (const ch of String(m).slice(0, 20)) { if ('biusY'.includes(ch)) { if (!o.includes(ch)) o += ch; } else if ('RBGOM'.includes(ch)) c = ch; else if ('LS'.includes(ch)) z = ch; } return [...(o + c + z)].sort().join(''); }
function gwRich(v) {
  const B = v && typeof v === 'object' && Array.isArray(v.b) ? v.b : null; if (!B || B.length > 300) return null; const out = []; let size = 0;
  const runs = a => { if (typeof a === 'string') a = [a]; if (!Array.isArray(a) || a.length > 200) return null; const o = [];
    for (const x of a) { let s, mk = ''; if (typeof x === 'string') s = x; else if (Array.isArray(x) && typeof x[0] === 'string' && (x[1] == null || typeof x[1] === 'string')) { s = x[0]; mk = gwMk(x[1] || ''); } else return null;
      s = s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, 4000); size += s.length; if (s) o.push(mk ? [s, mk] : s); } return o; };
  for (const k of B) { const t = k && typeof k === 'object' ? k.t : ''; let o;
    if (t === 'p' || t === 'h1' || t === 'h2' || t === 'h3') { const x = runs(k.x == null ? [] : k.x); if (!x) return null; o = { t, x }; if (k.al === 'c' || k.al === 'r' || k.al === 'j') o.al = k.al; if (t === 'p' && Number.isInteger(k.ind) && k.ind >= 1 && k.ind <= 4) o.ind = k.ind; }
    else if (t === 'ul' || t === 'ol') { if (!Array.isArray(k.x) || !k.x.length || k.x.length > 100) return null; const it = []; for (const i of k.x) { const x = runs(i); if (!x) return null; it.push(x); } o = { t, x: it };
      if (Array.isArray(k.lv)) { if (k.lv.length !== it.length || !k.lv.every(n => Number.isInteger(n) && n >= 0 && n <= 3)) return null; if (k.lv.some(n => n)) o.lv = k.lv.slice(); } }
    else if (t === 'tbl') { if (!Array.isArray(k.x) || !k.x.length || k.x.length > 60) return null; const rows = []; let w = 0; for (const r of k.x) { if (!Array.isArray(r) || !r.length || r.length > 12 || (w && r.length !== w)) return null; w = r.length; const cs = []; for (const c of r) { const x = runs(c == null ? [] : c); if (!x) return null; cs.push(x); } rows.push(cs); } o = { t, x: rows }; if (k.hd) o.hd = 1; }
    else if (t === 'hr') o = { t };
    else return null;
    out.push(o); if (size > 40000) return null; }
  return { b: out, n: size + out.filter(x => x.t === 'hr' || x.t === 'tbl').length };
}
/* 표 칸의 값: 줄마다 열 값(글 200자 · 숫자는 소수 글). 빈 줄은 버림. 합계 열은 서버가 더함 */
function gwTable(f, v) {
  if (v === '' || v == null) return { rows: [], sum: {} }; const A = Array.isArray(v) ? v : v && Array.isArray(v.rows) ? v.rows : null; if (!A || A.length > f.max) return { err: `「${f.label}」은(는) ${f.max}줄까지 넣을 수 있습니다.` };
  const rows = [], sum = {}; f.cols.forEach(c => { if (c.sum) sum[c.k] = 0n; });
  for (const r0 of A) { if (!r0 || typeof r0 !== 'object' || Array.isArray(r0)) return { err: `「${f.label}」 표의 형식이 올바르지 않습니다.` }; const r = {};
    for (const c of f.cols) { const x = r0[c.k]; if (x == null || x === '') continue;
      if (c.type === 'num') { const d = apvDec(x); if (d === null || apvQ(d) > APV_QMAX) return { err: `「${f.label}」의 「${c.label}」에 0 이상 10조 이하의 숫자를 입력해 주세요.` }; r[c.k] = d; if (c.sum) sum[c.k] += apvQ(d); }
      else if (typeof x !== 'string') return { err: `「${f.label}」 표의 형식이 올바르지 않습니다.` }; else { const s = x.replace(/\s+/g, ' ').trim().slice(0, 200); if (s) r[c.k] = s; } }
    if (Object.keys(r).length) rows.push(r); }
  for (const k of Object.keys(sum)) { if (sum[k] > APV_QMAX) return { err: `「${f.label}」의 합계가 너무 큽니다.` }; sum[k] = gwQStr(sum[k]); }
  return { rows, sum };
}
/* 새 문서에 붙는 것 확인 */
// 관련 문서는 상신 시 완료 여부까지 검사. 상세에서 권한이 바뀌어도 매번 다시 판정.
async function gwRel(R,ids){
  if(!ids.length)return [];
  const u=R.me,t=now();
  return (await R.db.prepare(`WITH me(id,dept) AS (VALUES(?,?)),
    heads AS (SELECT nm FROM depts,me WHERE del=0 AND head=me.id)
    SELECT d.id,d.dno,d.fnm,d.st,d.sec,d.ttl,CASE WHEN
      d.by_uid=m.id OR EXISTS(SELECT 1 FROM apv_acts WHERE doc=d.id AND (uid=m.id OR act_uid=m.id))
      OR (d.st='run' AND EXISTS(SELECT 1 FROM apv_acts a JOIN apv_deleg g ON g.uid=a.uid
        WHERE a.doc=d.id AND a.no=d.cur AND a.st='wait' AND g.to_uid=m.id AND ${DELEG_LIVE}))
      OR (d.st='done' AND (
        EXISTS(SELECT 1 FROM gw_circ WHERE doc=d.id AND uid=m.id)
        OR EXISTS(SELECT 1 FROM gw_recv r WHERE r.doc=d.id AND
          (r.owner=m.id OR r.dept IN heads OR
           (d.sec='open' AND r.st IN ('acc','done') AND m.dept<>'' AND r.dept=m.dept)))
        OR (coalesce(d.sec,'')<>'conf' AND d.dept<>'' AND
          (d.dept IN heads OR (d.sec='open' AND d.dept=m.dept)))))
      THEN 1 ELSE 0 END ok
    FROM json_each(?) j JOIN apv_docs d ON d.id=j.value CROSS JOIN me m ORDER BY j.key`)
    .bind(u.id,u.dept||'',t,t,JSON.stringify(ids)).all()).results;
}
async function gwNewExtra(R, spec, b) {
  const db = R.db, u = R.me, sec = GW_SEC.includes(b.sec) ? b.sec : GW_SEC.includes(spec.sec) ? spec.sec : 'line', keep = GW_KEEP.includes(b.keep) ? b.keep : GW_KEEP.includes(spec.keep) ? spec.keep : 5; let recv = [], files = []; const rel = [];
  if (spec.noRecv) { const ne = x => Array.isArray(x) && x.length; if (ne(b.recv) || ne(b.recvU) || ne(b.ccU) || ne(b.ccD)) return { err: '이 양식은 수신 · 참조를 지정할 수 없습니다.' }; }   // W526-01: 지정을 끈 양식은 기본값도 쓰지 않음
  if (!spec.noRecv && !Array.isArray(b.recv) && Array.isArray(spec.recvDef) && spec.recvDef.length) { const D0 = ((await db.prepare(`SELECT nm FROM depts WHERE del=0`).all()).results || []).map(x => x.nm); recv = spec.recvDef.filter(x => D0.includes(x) && x !== u.dept).slice(0, 10); }   // 판 26: 기본 수신 부서
  if (Array.isArray(b.recv) && b.recv.length) { if (spec.noRecv) return { err: '이 양식은 수신 · 참조를 지정할 수 없습니다.' }; recv = [...new Set(b.recv.map(x => orgNm(str(x, 40))).filter(Boolean))].filter(x => x !== u.dept).slice(0, 10);
    if (recv.length && ((await db.prepare(`SELECT COUNT(*) AS n FROM depts WHERE del=0 AND nm IN (${recv.map(() => '?').join(',')})`).bind(...recv).first()).n !== recv.length)) return { err: '수신 부서를 찾을 수 없습니다.' }; }
  if(Array.isArray(b.rel)){
    rel.push(...new Set(b.rel.map(x=>str(x,40)).filter(Boolean)));rel.splice(10);
    const docs=await gwRel(R,rel);
    if(docs.length!==rel.length||docs.some(d=>d.st!=='done'||!d.ok))
      return { err: '관련 문서는 열람 권한이 있는 결재 완료 문서만 추가할 수 있습니다.' };
  }
  if (Array.isArray(b.files) && b.files.length) { if (spec.files === 0) return { err: '이 양식은 파일을 첨부할 수 없습니다.' }; files = [...new Set(b.files.map(x => str(x, 40)).filter(Boolean))]; const FC = await gwFileCfg(db); if (files.length > FC.n) return { err: `첨부 파일은 최대 ${FC.n}개까지 등록할 수 있습니다.` };
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM gw_files WHERE del=0 AND own=? AND by_uid=? AND id IN (${files.map(() => '?').join(',')})`).bind('tmp:' + u.id, u.id, ...files).first()).n !== files.length) return { err: '첨부 파일을 찾을 수 없습니다. 다시 업로드해 주세요.' }; }
  let doc = null; if (b.doc != null && !(spec.fields || []).some(f => f.type === 'rich')) { const r = gwRich(b.doc); if (!r) return { err: '본문의 형식이 올바르지 않습니다(너무 길거나 지원하지 않는 서식).' }; if (r.b.length) doc = { b: r.b }; }   // 판 17: 편집기 칸이 없는 양식(휴가 · 지출 품의 …)에도 본문(문서 편집기)
  /* 3.56.0 수신인(개인) · 참조(부서 · 개인): 결재가 끝나면 수신인은 「담당 수신함」, 참조는 「참조」함으로 — 본인 · 퇴사자 · 봇 제외 */
  const ppl = async (a, n) => { const ids = [...new Set((Array.isArray(a) ? a : []).map(x => str(x, 40)).filter(x => x && x !== u.id))]; if(ids.length>n)return null; if (!ids.length) return []; const ok = new Set(((await db.prepare(`SELECT id FROM users WHERE del=0 AND (bot=0 OR demo=1) AND id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || []).map(x => x.id)); return ids.length === ok.size ? ids : null; };
  const recvU = await ppl(b.recvU, 200), ccU = await ppl(b.ccU, 200); if (recvU === null || ccU === null) return { err: '수신인 · 참조인을 확인해 주세요(각 200명까지).' };
  let ccD = [...new Set((Array.isArray(b.ccD) ? b.ccD : []).map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 10); if (ccD.length && ((await db.prepare(`SELECT COUNT(*) AS n FROM depts WHERE del=0 AND nm IN (${ccD.map(() => '?').join(',')})`).bind(...ccD).first()).n !== ccD.length)) return { err: '참조 부서를 찾을 수 없습니다.' };
  if (!spec.noRecv && !Array.isArray(b.ccD)) { const D0 = Array.isArray(spec.ccDef) && spec.ccDef.length ? ((await db.prepare(`SELECT nm FROM depts WHERE del=0`).all()).results || []).map(x => x.nm) : []; ccD = (spec.ccDef || []).filter(x => D0.includes(x)).slice(0, 10); }   // 3.56.0 양식 기본 참조 부서 — W526-09: ccD를 아예 보내지 않았을 때만(빈 배열은 해제)
  if (spec.noRecv && (recvU.length || ccU.length || ccD.length)) return { err: '이 양식은 수신 · 참조를 지정할 수 없습니다.' };
  const X0 = { recv, rel }; if (recvU.length) X0.recvU = recvU; if (ccD.length) X0.ccD = ccD; if (ccU.length) X0.ccU = ccU; if (doc) X0.doc = doc;
  return { sec, keep, extra: JSON.stringify(X0), files, tmp: str(b.tmp, 40) };
}
const gwHeads = async (db, uid) => ((await db.prepare(`SELECT nm FROM depts WHERE del=0 AND head=?`).bind(uid).all()).results || []).map(x => x.nm);
async function gwCanRead(R, d) {
  const u = R.me, db = R.db; if (await db.prepare(`SELECT 1 AS x FROM gw_circ WHERE doc=? AND uid=?`).bind(d.id, u.id).first()) return true;
  const mine = await gwHeads(db, u.id), rv = (await db.prepare(`SELECT dept, owner, st FROM gw_recv WHERE doc=?`).bind(d.id).all()).results || [];
  if (rv.some(r => r.owner === u.id || mine.includes(r.dept) || (d.sec === 'open' && (r.st === 'acc' || r.st === 'done') && !!u.dept && r.dept === u.dept))) return true;
  if (d.sec === 'conf' || !d.dept) return false; return mine.includes(d.dept) || (d.sec === 'open' && d.dept === u.dept);
}
/* 문서가 끝난 뒤: 수신 부서로 전달 + 대신 처리된 결재의 사후 보고. 몇 번 불러도 한 번만 생김(문장의 조건 · 겹침 무시) */
async function gwAfterDone(R, d, sent=false) {
  if (!d || d.st !== 'done') return false; const db = R.db; let ch = false;
  try { if (await wkLeaveCancelFromApv(R, d)) ch = true; } catch (e) { }   // 판 14: 휴가 취소 결재
  try { const M = (await db.prepare(`SELECT id, uid FROM hr_moves WHERE doc=? AND applied=-1`).bind(d.id).all()).results || []; for (const mv of M) { const r = await db.prepare(`UPDATE hr_moves SET applied=0 WHERE id=? AND applied=-1`).bind(mv.id).run(); if (r.meta.changes) { ch = true; await hrDue(R, mv.uid); } } } catch (e) { }   // 3.62.0 발령 품의 결재 완료 → 발령 반영(효력일이 지났거나 오늘이면 바로)
  if(!sent){
    const st=[];await gwPlan(R,d,st);
    if(st.length && (await db.batch(st)).some(r=>r.meta?.changes))ch=true;
  }
  return ch;
}
// 수신·참조·사후 보고가 없을 때만 먼저 카드를 넣고 같은 거래에서 근거 행을 만든다.
async function gwPlan(R,d,st,last){
  const db=R.db,x=jp(d.extra,{})||{},t=now(),notes=[],add=[];
  const cc=new Set(x.ccU||[]), cd=x.ccD||[], recv=new Set(x.recv||[]);
  const heads=new Map((await db.prepare(`SELECT nm,head FROM depts WHERE del=0 AND nm IN
    (SELECT value FROM json_each(?))`).bind(JSON.stringify([...recv,...cd])).all()).results.map(h=>[h.nm,h.head]));
  function note(uid,title,ln,table,where,...args){
    if(uid)notes.push({uid,k:'gw',doc:d.id,ttl:`[${title}] ${d.fnm} — ${d.ttl}`,ln,
      cond:{sql:`NOT EXISTS(SELECT 1 FROM ${table} WHERE doc=? AND ${where})`,bind:[d.id,...args]}});
  }
  const by=`${d.dept||''} · ${d.dno}`;
  for(const nm of recv){
    note(heads.get(nm),'문서 수신',[by,'수신함에서 접수하고 담당자를 지정해 주세요.'],'gw_recv','dept=?',nm);
    add.push(db.prepare("INSERT INTO gw_recv(id,doc,dept,st,t) VALUES(?,?,?,'new',?) ON CONFLICT(doc,dept) DO NOTHING")
      .bind(rid('gr'),d.id,nm,t));
  }
  for(const id of new Set(x.recvU||[])){
    note(id,'문서 수신',[by,'담당 수신함에서 확인하고 처리해 주세요.'],'gw_recv','dept=?','@'+id);
    add.push(db.prepare(`INSERT INTO gw_recv(id,doc,dept,st,owner,by_uid,t,acc_t)
      VALUES(?,?,?,'acc',?,?,?,?) ON CONFLICT(doc,dept) DO NOTHING`).bind(rid('gr'),d.id,'@'+id,id,d.by_uid,t,t));
  }
  for(const nm of cd)if(heads.get(nm))cc.add(heads.get(nm));
  cc.delete(d.by_uid);
  for(const id of cc)note(id,'참조',[by,'참조 문서함에서 확인해 주세요.'],'gw_circ','uid=?',id);
  if(cc.size||cd.length)add.push(db.prepare(`INSERT INTO gw_circ(doc,uid,by_uid,t)
    SELECT ?,value,'@cc',? FROM json_each(?) WHERE 1 UNION
    SELECT ?,id,'@cc',? FROM users WHERE dept IN (SELECT value FROM json_each(?))
      AND del=0 AND (bot=0 OR demo=1) AND id<>? ON CONFLICT DO NOTHING`)
    .bind(d.id,t,JSON.stringify([...cc]),d.id,t,JSON.stringify(cd),d.by_uid));
  const acts=(await db.prepare(`SELECT no,uid,act_uid FROM apv_acts WHERE doc=? AND st IN ('ok','rej')
    AND act_uid NOT IN ('','sys',uid)`).bind(d.id).all()).results;
  if(last && last.uid!==last.act_uid)acts.push(last);
  const names=acts.length?new Map((await usersExist(db,acts.map(a=>a.act_uid))).map(u=>[u.id,u.nm])):new Map();
  for(const a of acts){
    note(a.uid,'사후 보고',[`부재 중 ${names.get(a.act_uid)||''}님이 대신 처리했습니다.`,'내용을 확인해 주세요.'],
      'gw_post','no=? AND uid=?',a.no,a.uid);
    add.push(db.prepare('INSERT INTO gw_post(doc,no,uid,act_uid,t) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING')
      .bind(d.id,a.no,a.uid,a.act_uid,t));
  }
  fanPlan(R,st,notes);st.push(...add);
}
async function gwTodo(R) {
  const db = R.db, u = R.me, t = now(), one = async (sql, ...b) => { try { const r = await db.prepare(sql).bind(...b).first(); return r ? r.n : 0; } catch (e) { return 0; } }, hd = await gwHeads(db, u.id);
  const o = { apv: await apvTodoN(R), post: await one(`SELECT COUNT(*) AS n FROM gw_post WHERE uid=? AND ok_t=0`, u.id), circ: await one(`SELECT COUNT(*) AS n FROM gw_circ WHERE uid=? AND read_t=0`, u.id),
    recv: hd.length ? await one(`SELECT COUNT(*) AS n FROM gw_recv WHERE st='new' AND dept IN (SELECT value FROM json_each(?))`, JSON.stringify(hd)) : 0, work: await one(`SELECT COUNT(*) AS n FROM gw_recv WHERE st='acc' AND owner=?`, u.id),
    ack: await one(`SELECT COUNT(*) AS n FROM wk_duties WHERE uid=? AND src='crew' AND ref<>'' AND st IN ('pub','cancel') AND ack_t=0 AND e>?`, u.id, t - 30 * 864e5), swap: await one(`SELECT COUNT(*) AS n FROM cr_swaps WHERE b_uid=? AND st='req'`, u.id),
    acl: u.mk || await one(`SELECT COUNT(*) AS n FROM acl a WHERE ${ACL_OWNER} AND a.who=?`, u.id) ? await one(`SELECT COUNT(*) AS n FROM acl_req WHERE st='wait' AND by_uid<>?`, u.mk ? '' : u.id) : 0 };
  try { o.doc = await docTodoN(R); } catch (e) { o.doc = 0; }   // 판 14: 확인이 필요한 문서
  o.res = await one(`SELECT COUNT(*) AS n FROM res_books b JOIN res_items i ON i.id=b.item WHERE b.st='req' AND b.e>? AND i.del=0 AND ${RES_MINE}`, t, u.id, u.role === 'A' ? 1 : 0);   // 판 15: 내가 승인할 자원 예약
  o.n = Object.values(o).reduce((s, v) => s + v, 0); return o;
}
/* 판 14: 「할 일」 한 번에 — 결재 · 사후 보고 · 회람 · 수신 · 확인할 문서 · 스케줄 수령 확인 · 교대 요청 · 권한 승인. 하나가 실패해도 나머지는 보여 줌(빈 목록) */
async function gwInbox(R) {
  const db = R.db, u = R.me, t = now(), hd = await gwHeads(db, u.id), safe = async (fn, d) => { try { return await fn(); } catch (e) { return d; } }, all = async (sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
  const brief = d => ({ id: d.id, no: d.dno, fnm: d.fnm, ttl: d.ttl, st: d.st, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, cur: d.cur });
  const apv = await safe(async () => u.role === 'V' ? [] : (await all(`SELECT d.* FROM apv_docs d WHERE ${APV_TODO} ORDER BY d.u LIMIT 50`, ...apvTodoB(u, t))).map(brief), []);
  const post = await safe(async () => (await all(`SELECT g.no AS gno, g.act_uid, g.t AS gt, d.* FROM gw_post g JOIN apv_docs d ON d.id=g.doc WHERE g.uid=? AND g.ok_t=0 ORDER BY g.t LIMIT 50`, u.id)).map(r => Object.assign(brief(r), { by2: r.act_uid, at: r.gt })), []);
  const circ = await safe(async () => (await all(`SELECT c.by_uid AS cby, c.t AS ct, d.* FROM gw_circ c JOIN apv_docs d ON d.id=c.doc WHERE c.uid=? AND c.read_t=0 ORDER BY c.t DESC LIMIT 50`, u.id)).map(r => Object.assign(brief(r), { from: r.cby, at: r.ct })), []);
  const recv = await safe(async () => { const rows = await all(`SELECT r.id AS rid, r.dept AS rdept, r.st AS rst, r.owner, r.t AS rt, d.* FROM gw_recv r JOIN apv_docs d ON d.id=r.doc WHERE (r.st='acc' AND r.owner=?)${hd.length ? ` OR (r.st='new' AND r.dept IN (SELECT value FROM json_each(?)))` : ''} ORDER BY r.t LIMIT 50`, u.id, ...(hd.length?[JSON.stringify(hd)]:[])), mem = Object.create(null);
    const deps=[...new Set(rows.filter(r=>r.rst==='new').map(r=>r.rdept))];
    if(deps.length)for(const x of await all(`SELECT * FROM (SELECT id,nm,ttl,dept,
      row_number() OVER(PARTITION BY dept ORDER BY nm,id) rn FROM users
      WHERE del=0 AND (bot=0 OR demo=1) AND dept IN (SELECT value FROM json_each(?))) WHERE rn<=60 ORDER BY rn`,JSON.stringify(deps)))
      (mem[x.dept]??=[]).push({id:x.id,nm:x.nm,ttl:x.ttl||''});
    return rows.map(r => Object.assign(brief(r), { rid: r.rid, rdept: r.rdept, rst: r.rst, at: r.rt, mem: r.rst === 'new' ? mem[r.rdept] || [] : undefined })); }, []);
  const doc = await safe(async () => { const X = await docCtx(R), S = (await all(`SELECT * FROM doc_spaces WHERE del=0`)).filter(sp => docCan(X, u, sp).read), nm = {}; S.forEach(sp => nm[sp.id] = sp.nm); if (!S.length) return [];
    return (await all(`SELECT p.id, p.space, p.pub_ttl, p.ttl, p.pub_rev, p.pub_t FROM doc_pages p WHERE p.del=0 AND p.st='pub' AND p.ack=1 AND p.pub_rev>0 AND p.space IN (${S.map(() => '?').join(',')}) AND NOT EXISTS (SELECT 1 FROM doc_reads r WHERE r.page=p.id AND r.uid=? AND r.ack_rev>=p.pub_rev) ORDER BY p.pub_t DESC LIMIT 50`, ...S.map(x => x.id), u.id)).map(p => ({ id: p.id, space: nm[p.space] || '', ttl: p.pub_ttl || p.ttl, rev: p.pub_rev, at: p.pub_t })); }, []);
  const ack = await safe(async () => (await all(`SELECT id, note, pos, s, e, st, kind FROM wk_duties WHERE uid=? AND src='crew' AND ref<>'' AND st IN ('pub','cancel') AND ack_t=0 AND e>? ORDER BY s LIMIT 90`, u.id, t - 30 * 864e5)).map(r => ({ id: r.id, code: r.note || '', pos: r.pos || '', s: r.s, e: r.e, st: r.st, kind: r.kind })), []);
  const swap = await safe(async () => { const rows = await all(`SELECT * FROM cr_swaps WHERE b_uid=? AND st='req' ORDER BY t LIMIT 30`, u.id), D = {}, ids = [...new Set(rows.flatMap(x => [x.a_duty, x.b_duty]).filter(Boolean))];
    if (ids.length) (await all(`SELECT id, note, pos, s, e FROM wk_duties WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids)).forEach(r => D[r.id] = { code: r.note, pos: r.pos, s: r.s, e: r.e });
    return rows.map(x => ({ id: x.id, from: x.a_uid, why: x.why || '', at: x.t, a: D[x.a_duty] || null, b: x.b_duty ? D[x.b_duty] || null : null })); }, []);
  const res = await safe(async () => (await all(`SELECT b.id, b.item, b.uid, b.s, b.e, b.ttl, b.t, i.nm FROM res_books b JOIN res_items i ON i.id=b.item WHERE b.st='req' AND b.e>? AND i.del=0 AND ${RES_MINE} ORDER BY b.s LIMIT 50`, t, u.id, u.role === 'A' ? 1 : 0)).map(r => ({ id: r.id, item: r.item, nm: r.nm, uid: r.uid, s: r.s, e: r.e, ttl: r.ttl, at: r.t })), []);   // 판 15
  const o = await safe(() => gwTodo(R), {});
  return J({ ok: true, t, apv, post, circ, recv, doc, ack, swap, res, acl: o.acl || 0, n: apv.length + post.length + circ.length + recv.length + doc.length + ack.length + swap.length + res.length + (o.acl || 0) });
}
async function gwApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now();
  const docOf = async id => { const d = id ? await apvNow(db, id) : null; return d && await apvCanRead(R, d) ? d : null; }, onLine = async d => d.by_uid === u.id || !!(await db.prepare(`SELECT 1 AS x FROM apv_acts WHERE doc=? AND (uid=? OR act_uid=?) LIMIT 1`).bind(d.id, u.id, u.id).first());
  if (p[1] === 'todo' && m === 'GET') return J(Object.assign({ ok: true }, await gwTodo(R)));
  if (p[1] === 'inbox' && m === 'GET') return gwInbox(R);   // 판 14: 「할 일」 화면 — 처리할 것 전부를 한 번에
  /* ── 양식(새 화면용) · 즐겨찾기 · 나의 결재선 ── */
  if (p[1] === 'forms' && m === 'GET') return J({ ok: true, forms: ((await db.prepare(`SELECT id, nm, spec, ord FROM apv_forms WHERE del=0 AND COALESCE(hid,0)=0 ORDER BY ord, nm`).all()).results || []).map(f => ({ id: f.id, nm: f.nm, spec: apvSpecOut(jp(f.spec, {})) })), favs: ((await db.prepare(`SELECT form FROM gw_favs WHERE uid=?`).bind(u.id).all()).results || []).map(x => x.form), sec: GW_SEC, keep: GW_KEEP, file: Object.assign(await gwFileCfg(db), { ext: Object.keys(GW_MIME), chunk: GW_CHUNK }) });
  if (p[1] === 'favs' && m === 'POST') { const f = await db.prepare(`SELECT id FROM apv_forms WHERE id=? AND del=0`).bind(str(b.form, 40)).first(); if (!f) return NF(); if (b.on) { if ((await db.prepare(`SELECT COUNT(*) AS n FROM gw_favs WHERE uid=?`).bind(u.id).first()).n >= 30) return E('즐겨찾기는 30개까지입니다.'); await db.prepare(`INSERT INTO gw_favs(uid, form) VALUES(?,?) ON CONFLICT DO NOTHING`).bind(u.id, f.id).run(); } else await db.prepare(`DELETE FROM gw_favs WHERE uid=? AND form=?`).bind(u.id, f.id).run(); return J({ ok: true }); }
  if (p[1] === 'lines') {
    if (!p[2] && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT id, nm, steps FROM gw_lines WHERE uid=? ORDER BY nm`).bind(u.id).all()).results || []).map(x => ({ id: x.id, nm: x.nm, steps: jp(x.steps, []) })) });
    if (!p[2] && m === 'POST') { const nm = str(b.nm, 30); if (!nm) return E('결재선 이름을 입력해 주세요.'); const L = await apvLine(R, b.steps); if (L.err) return E(L.err); const cur = b.id ? await db.prepare(`SELECT id FROM gw_lines WHERE id=? AND uid=?`).bind(str(b.id, 40), u.id).first() : null; if (b.id && !cur) return NF();
      if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM gw_lines WHERE uid=?`).bind(u.id).first()).n >= 20) return E('나의 결재선은 20개까지 저장할 수 있습니다.'); const id = cur ? cur.id : rid('gl');
      await db.prepare(`INSERT INTO gw_lines(id, uid, nm, steps, u) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, steps=excluded.steps, u=excluded.u`).bind(id, u.id, nm, JSON.stringify(L.steps), t).run(); return J({ ok: true, id, steps: L.steps }); }
    if (p[2] && p[3] === 'del' && m === 'POST') { const r = await db.prepare(`DELETE FROM gw_lines WHERE id=? AND uid=?`).bind(p[2], u.id).run(); return r.meta.changes ? J({ ok: true }) : NF(); }
  }
  /* ── 임시 저장 ── */
  if (p[1] === 'tmp') {
    if (!p[2] && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT id, form, ttl, data, u FROM gw_tmp WHERE uid=? ORDER BY u DESC LIMIT 30`).bind(u.id).all()).results || []).map(x => ({ id: x.id, form: x.form, ttl: x.ttl, data: jp(x.data, {}), u: x.u })) });
    if (!p[2] && m === 'POST') { if (u.role === 'V') return E('조회 전용 권한으로는 문서를 작성할 수 없습니다.', 403); const f = await db.prepare(`SELECT id FROM apv_forms WHERE id=? AND del=0`).bind(str(b.form, 40)).first(); if (!f) return E('양식을 찾을 수 없습니다.'); const data = b.data && typeof b.data === 'object' && !Array.isArray(b.data) ? JSON.stringify(b.data) : '{}'; if (data.length > 60000) return E('임시 보관할 내용의 용량이 너무 큽니다.', 413);
      const cur = b.id ? await db.prepare(`SELECT id FROM gw_tmp WHERE id=? AND uid=?`).bind(str(b.id, 40), u.id).first() : null; if (b.id && !cur) return NF(); if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM gw_tmp WHERE uid=?`).bind(u.id).first()).n >= 30) return E('임시 보관 문서는 최대 30건입니다. 불필요한 문서를 삭제해 주세요.');
      const id = cur ? cur.id : rid('gt'); await db.prepare(`INSERT INTO gw_tmp(id, uid, form, ttl, data, t, u) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET form=excluded.form, ttl=excluded.ttl, data=excluded.data, u=excluded.u`).bind(id, u.id, f.id, str(b.ttl, 80), data, t, t).run(); return J({ ok: true, id }); }
    if (p[2] && p[3] === 'del' && m === 'POST') { const r = await db.prepare(`DELETE FROM gw_tmp WHERE id=? AND uid=?`).bind(p[2], u.id).run(); return r.meta.changes ? J({ ok: true }) : NF(); }
  }
  /* ── 첨부: 올리면 내 임시 파일(tmp:<나>) → 문서를 올릴 때 그 문서의 것(apv:<문서>)으로 바뀜. 내려받기는 문서를 읽을 수 있는 사람만, 항상 「파일로 저장」으로만 내줌(브라우저가 열어 실행하지 않게) ── */
  if (p[1] === 'files') {
    if (!p[2] && m === 'POST') {
      if (u.role === 'V') return E('조회 전용 권한으로는 파일을 업로드할 수 없습니다.', 403); const nm = str(b.nm, 120).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_'), ext = (/\.([A-Za-z0-9]{1,5})$/.exec(nm) || [])[1], mime = ext ? GW_MIME[ext.toLowerCase()] : ''; if (!nm || !mime) return E(`업로드 가능한 파일 형식: ${Object.keys(GW_MIME).join(' · ')}`);
      const s = typeof b.b64 === 'string' ? b.b64 : ''; if (!s || s.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return E('파일 내용이 올바르지 않습니다.'); const FC = await gwFileCfg(db), big = Number.isInteger(b.size) && gwParts(b.size) > 1, size = big ? b.size : s.length / 4 * 3 - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0); if (size > FC.max) return E(`파일당 최대 ${(FC.max / 1e6).toFixed(1)}MB까지 업로드할 수 있습니다.`, 413);
      if (big && s.length !== GW_CHUNK) return E('파일 내용이 올바르지 않습니다.');   // 3.56.0: 큰 파일은 첫 조각만 · 나머지는 /part
      const own = big ? 'up:' + u.id : 'tmp:' + u.id, old = ((await db.prepare(`SELECT id, own FROM gw_files WHERE ((own=? AND t<?) OR (own=? AND t<?)) LIMIT 20`).bind('tmp:' + u.id, t - 3 * 864e5, 'up:' + u.id, t - 864e5).all()).results || []);   // 올리다 만 파일(up:)은 하루 뒤 치움   // 쓰지 않고 3일 지난 내 임시 파일은 치움
      if (old.length) await db.batch(old.flatMap(o => [db.prepare(`DELETE FROM gw_blobs WHERE fid=?`).bind(o.id), db.prepare(`DELETE FROM gw_files WHERE id=? AND own=?`).bind(o.id, o.own)]));
      if ((await db.prepare(`SELECT COUNT(*) AS n FROM gw_files WHERE own IN (?, ?) AND del=0`).bind('tmp:' + u.id, 'up:' + u.id).first()).n >= 30) return E('업로드 후 사용하지 않은 파일이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 429);
      const id = rid('gf', 12), st = [db.prepare(`INSERT INTO gw_files(id, own, nm, mime, size, by_uid, t) VALUES(?,?,?,?,?,?,?)`).bind(id, own, nm, mime, size, u.id, t)]; for (let i = 0, n = 0; i < s.length; i += GW_CHUNK, n++) st.push(db.prepare(`INSERT INTO gw_blobs(fid, no, data) VALUES(?,?,?)`).bind(id, n, s.slice(i, i + GW_CHUNK)));
      await db.batch(st); return J(big ? { ok: true, id, nm, size, parts: gwParts(size), next: 1 } : { ok: true, id, nm, size });
    }
    /* 3.56.0 큰 파일 나머지 조각: 순서대로(no = 이미 올린 조각 수), 마지막 조각이 들어가면 첨부할 수 있는 파일(tmp:)로 */
    if (p[2] && p[3] === 'part' && m === 'POST') {
      const f = await db.prepare(`SELECT * FROM gw_files WHERE id=? AND own=? AND by_uid=? AND del=0`).bind(p[2], 'up:' + u.id, u.id).first(); if (!f) return NF();
      const s = typeof b.b64 === 'string' ? b.b64 : '', P = gwParts(f.size), have = (await db.prepare(`SELECT COUNT(*) AS n FROM gw_blobs WHERE fid=?`).bind(f.id).first()).n, no = Math.floor(Number(b.no)), last = no === P - 1, total = Math.ceil(f.size / 3) * 4;
      if (no !== have || no >= P) return E('조각 순서가 올바르지 않습니다. 처음부터 다시 올려 주세요.', 409);
      if (!s || s.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s) || (last ? s.length !== total - GW_CHUNK * (P - 1) : s.length !== GW_CHUNK)) return E('파일 내용이 올바르지 않습니다.');
      const r = await db.batch([db.prepare(`INSERT INTO gw_blobs(fid, no, data) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM gw_blobs WHERE fid=?) = ?`).bind(f.id, no, s, f.id, no)].concat(last ? [db.prepare(`UPDATE gw_files SET own=? WHERE id=? AND own=?`).bind('tmp:' + u.id, f.id, f.own)] : []));
      if (!r[0].meta.changes) return E('조각 순서가 올바르지 않습니다. 처음부터 다시 올려 주세요.', 409); return J(last ? { ok: true, id: f.id, nm: f.nm, size: f.size, done: 1 } : { ok: true, next: no + 1 });
    }
    const f = p[2] ? await db.prepare(`SELECT * FROM gw_files WHERE id=? AND del=0`).bind(p[2]).first() : null; if (!f) return NF();
    const mine = f.own === 'tmp:' + u.id && f.by_uid === u.id, doc = f.own.slice(0, 4) === 'apv:' ? await docOf(f.own.slice(4)) : null; let pgOk = false, dlLog = doc ? () => audit(R, 'gw_file_get', `${doc.dno} ${f.nm}`) : null;   // W526-06: 내려받기 한 번에 기록 하나(바로 받기 = 그때, 나눠 받기 = 첫 조각 때 · 정보 조회는 기록 안 함)
    if (f.own.slice(0, 4) === 'doc:') { const pg = await db.prepare(`SELECT * FROM doc_pages WHERE id=? AND del=0`).bind(f.own.slice(4)).first(), c = await docPageCan(R, pg); pgOk = !!pg && (c.write || (c.read && pg.pub_rev > 0 && !!pg.dl)); if (pgOk) dlLog = () => audit(R, 'doc_file_get', `${pg.ttl} ${f.nm}`); }   // 판 14: 문서 공간의 첨부 — 고치는 사람, 또는 읽을 수 있고 내려받기가 허용된 공개 쪽
    let ctOk = false; if (f.own.slice(0, 4) === 'ctr:') { const cd = await db.prepare(`SELECT * FROM ctr_docs WHERE id=?`).bind(f.own.slice(4)).first(); ctOk = !!cd && (await ctrCan(R, cd)).read; if (ctOk) dlLog = () => db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,'file_get',?,?,?,?)`).bind(cd.id, u.id, t, f.nm, cd.hash || '', R.ip || '').run(); }   // 판 16: 계약서 첨부 — 계약을 읽을 수 있는 사람만, 내려받으면 기록
    let bdOk = false; if (f.own.slice(0, 4) === 'brd:') { const bp = await db.prepare(`SELECT * FROM brd_posts WHERE id=? AND del=0`).bind(f.own.slice(4)).first(); bdOk = !!bp && (await brdCan(R, bp)).read; }   // 판 18: 게시글 첨부 — 글을 읽을 수 있는 사람
    if (!mine && !doc && !pgOk && !ctOk && !bdOk) return NF();
    if (p[3] === 'meta' && m === 'GET') { return J({ ok: true, nm: f.nm, mime: f.mime, size: f.size, parts: gwParts(f.size) }); }   // 3.56.0 나눠 받기
    if (p[3] === 'part' && m === 'GET') { const no = Math.floor(Number(p[4])), r = await db.prepare(`SELECT data FROM gw_blobs WHERE fid=? AND no=?`).bind(f.id, no).first(); if (r && no === 0 && dlLog) await dlLog(); return r ? J({ ok: true, b64: r.data }) : NF(); }
    if (p[3] === 'del' && m === 'POST') { if (!mine) return doc || pgOk || ctOk || bdOk ? E('문서에 첨부된 파일은 삭제할 수 없습니다.', 409) : NF(); await db.batch([db.prepare(`DELETE FROM gw_blobs WHERE fid=?`).bind(f.id), db.prepare(`DELETE FROM gw_files WHERE id=? AND own=?`).bind(f.id, f.own)]); return J({ ok: true }); }
    if (!p[3] && m === 'GET') { const s = ((await db.prepare(`SELECT data FROM gw_blobs WHERE fid=? ORDER BY no`).bind(f.id).all()).results || []).map(x => x.data).join(''), bin = atob(s), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      if (dlLog) await dlLog(); return new Response(out, { status: 200, headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.nm)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox" } }); }
    return NF();
  }
  /* ── 문서에 붙은 것: 수신 · 관련 문서 · 첨부 · 회람 · 사후 보고 · 의견 · 결재란에 찍을 사람 정보 ── */
  if (p[1] === 'docs' && p[2]) {
    const d = await docOf(p[2]); if (!d) return NF(); const line = await onLine(d), x = jp(d.extra, {}) || {};
    if (!p[3] && m === 'GET') {
      const rd = await db.prepare(`UPDATE gw_circ SET read_t=? WHERE doc=? AND uid=? AND read_t=0`).bind(t, d.id, u.id).run(); if (rd.meta.changes) await bump(db).run();   // 회람받은 사람이 열면 읽음
      const recv = (await db.prepare(`SELECT * FROM gw_recv WHERE doc=? ORDER BY t`).bind(d.id).all()).results || [], circ = line ? (await db.prepare(`SELECT uid, by_uid, t, read_t FROM gw_circ WHERE doc=? ORDER BY t LIMIT 300`).bind(d.id).all()).results || [] : [], post = (await db.prepare(`SELECT no, uid, act_uid, ok_t FROM gw_post WHERE doc=?`).bind(d.id).all()).results || [];
      const cm = (await db.prepare(`SELECT id, uid, body, t FROM gw_cmts WHERE doc=? AND del=0 ORDER BY t LIMIT 200`).bind(d.id).all()).results || [], files = (await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY t`).bind('apv:' + d.id).all()).results || [], rel = [];
      for(const r of await gwRel(R,Array.isArray(x.rel)?x.rel:[]))
        rel.push({id:r.id,no:r.dno,fnm:r.fnm,ttl:r.ok||r.sec!=='conf'?r.ttl:'(대외비)',ok:r.ok});
      const ids = new Set([d.by_uid]); ((await db.prepare(`SELECT uid, act_uid FROM apv_acts WHERE doc=?`).bind(d.id).all()).results || []).forEach(a => { ids.add(a.uid); if (a.act_uid && a.act_uid !== 'sys') ids.add(a.act_uid); }); [].concat(x.recvU || [], x.ccU || []).forEach(id => ids.add(id)); recv.forEach(r => { if (r.owner) ids.add(r.owner); if (r.by_uid) ids.add(r.by_uid); }); circ.forEach(c => { ids.add(c.uid); ids.add(c.by_uid); }); cm.forEach(c => ids.add(c.uid));
      const who = {}, L = [...ids].filter(Boolean); if (L.length) { ((await db.prepare(`SELECT id, nm, dept, ttl FROM users WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(L)).all()).results || []).forEach(w => who[w.id] = { nm: w.nm, dept: w.dept || '', ttl: w.ttl || '' }); }
      return J({ ok: true, recvU: Array.isArray(x.recvU) ? x.recvU : [], ccD: Array.isArray(x.ccD) ? x.ccD : [], ccU: Array.isArray(x.ccU) ? x.ccU : [], id: d.id, sec: d.sec || 'line', keep: d.keep == null ? 5 : d.keep, jeon: d.jeon ? 1 : 0, recvTo: Array.isArray(x.recv) ? x.recv : [], recv: recv.map(r => ({ id: r.id, dept: r.dept, st: r.st, by: r.by_uid || '', owner: r.owner || '', memo: r.memo || '', t: r.t, accT: r.acc_t || 0, doneT: r.done_t || 0 })), rel, files, circ: circ.map(c => ({ uid: c.uid, by: c.by_uid, t: c.t, read: c.read_t || 0 })), post: post.map(c => ({ no: c.no, uid: c.uid, by: c.act_uid, ok: c.ok_t || 0 })), cmts: cm, who, can: { circ: d.st === 'done' && d.sec !== 'conf' && line ? 1 : 0, cmt: u.role !== 'V' ? 1 : 0 } });
    }
    if (p[3] === 'cmts' && !p[4] && m === 'POST') { if (u.role === 'V') return E('조회 전용 권한으로는 의견을 등록할 수 없습니다.', 403); const body = str(b.body, 1000).replace(/\r\n?/g, '\n'); if (!body) return E('의견을 입력해 주세요.'); if ((await db.prepare(`SELECT COUNT(*) AS n FROM gw_cmts WHERE doc=? AND del=0`).bind(d.id).first()).n >= 200) return E('의견은 문서마다 200개까지입니다.'); const id = rid('gc'); await db.batch([db.prepare(`INSERT INTO gw_cmts(id, doc, uid, body, t) VALUES(?,?,?,?,?)`).bind(id, d.id, u.id, body, t), bump(db)]); return J({ ok: true, id }); }
    if (p[3] === 'cmts' && p[4] && p[5] === 'del' && m === 'POST') { const r = await db.prepare(`UPDATE gw_cmts SET del=1 WHERE id=? AND doc=? AND uid=? AND del=0`).bind(p[4], d.id, u.id).run(); if (!r.meta.changes) return NF(); await bump(db).run(); return J({ ok: true }); }
    if (p[3] === 'circ' && m === 'POST') {   // 회람 보내기: 끝난 문서를 기안자 · 결재선에 있던 사람이. 대외비는 회람할 수 없음
      if (d.st !== 'done') return E('결재 완료된 문서만 회람할 수 있습니다.', 409); if (!line) return NF(); if (d.sec === 'conf') return E('대외비 문서는 회람할 수 없습니다.', 409);
      const ids = new Set((Array.isArray(b.uids) ? b.uids : []).map(y => str(y, 40)).filter(Boolean)), dp = [...new Set((Array.isArray(b.depts) ? b.depts : []).map(y => orgNm(str(y, 40))).filter(Boolean))].slice(0, 20);
      if (dp.length) ((await db.prepare(`SELECT id FROM users WHERE del=0 AND (bot=0 OR demo=1) AND dept IN (${dp.map(() => '?').join(',')})`).bind(...dp).all()).results || []).forEach(w => ids.add(w.id)); ids.delete(u.id); const L = [...ids]; if (!L.length) return E('회람 대상자를 선택해 주세요.'); if (L.length > 200) return E('한 번에 200명까지 회람할 수 있습니다.');
      const ok=(await db.prepare(`SELECT id FROM users WHERE del=0 AND (bot=0 OR demo=1)
        AND id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(L)).all()).results.map(x=>x.id);
      if (!ok.length) return E('회람 대상자를 찾을 수 없습니다.');
      const st=[];
      fanPlan(R,st,ok.map(id=>({cond:{sql:'NOT EXISTS(SELECT 1 FROM gw_circ WHERE doc=? AND uid=?)',bind:[d.id,id]},
        uid: id, k: 'gw', doc: d.id, ttl: `[회람] ${d.fnm} — ${d.ttl}`, ln: [`발신: ${u.nm} · ${d.dno}`, '문서를 열면 열람 처리됩니다.'] })));
      st.push(db.prepare(`INSERT INTO gw_circ(doc,uid,by_uid,t) SELECT ?,value,?,? FROM json_each(?)
        WHERE 1 ON CONFLICT(doc,uid) DO NOTHING`).bind(d.id,u.id,t,JSON.stringify(ok)),bump(db));
      const rs=await db.batch(st), n=rs[st.length-2].meta.changes;
      await audit(R,'gw_circ',`${d.dno} ${n}명`); return J({ok:true,n});
    }
    if (p[3] === 'post' && m === 'POST') { const r = await db.prepare(`UPDATE gw_post SET ok_t=? WHERE doc=? AND uid=? AND ok_t=0`).bind(t, d.id, u.id).run(); if (!r.meta.changes) return E('확인할 후결 문서가 없습니다.', 409); await bump(db).run(); await audit(R, 'gw_post_ok', d.dno); return J({ ok: true, n: r.meta.changes }); }
    return NF();
  }
  /* ── 수신: 부서장이 접수하며 담당을 정함 → 담당(또는 부서장)이 처리 · 부서장이 반송 ── */
  if (p[1] === 'recv' && p[2] && m === 'POST') {
    const r = await db.prepare(`SELECT * FROM gw_recv WHERE id=?`).bind(p[2]).first(), hd = r ? await gwHeads(db, u.id) : [], head = r && hd.includes(r.dept); if (!r || !(head || r.owner === u.id)) return NF(); const d = await apvNow(db, r.doc), memo = str(b.memo, 200); if (!d) return NF();
    if (p[3] === 'accept') { if (!head) return NF(); const o = await db.prepare(`SELECT id, nm FROM users WHERE id=? AND del=0 AND (bot=0 OR demo=1) AND dept=?`).bind(str(b.owner, 40) || u.id, r.dept).first(); if (!o) return E('담당자는 해당 부서원으로 지정해 주세요.');
      const x = await db.prepare(`UPDATE gw_recv SET st='acc', by_uid=?, owner=?, acc_t=?, memo=? WHERE id=? AND st IN ('new','acc')`).bind(u.id, o.id, t, memo, r.id).run(); if (!x.meta.changes) return E('이미 처리된 문서입니다.', 409); await bump(db).run(); await audit(R, 'gw_recv_acc', `${d.dno} ${r.dept} → ${o.nm}`);
      if (o.id !== u.id) await crNote(R, [{ uid: o.id, k: 'gw', doc: d.id, ttl: `[담당 지정] ${d.fnm} — ${d.ttl}`, ln: [`담당자 지정(지정자: ${u.nm}) · ${d.dno}`, memo] }]); return J({ ok: true }); }
    if (p[3] === 'done') { const x = await db.prepare(`UPDATE gw_recv SET st='done', done_t=?, memo=CASE WHEN ?<>'' THEN ? ELSE memo END WHERE id=? AND st='acc'`).bind(t, memo, memo, r.id).run(); if (!x.meta.changes) return E('접수된 문서만 처리 완료할 수 있습니다.', 409); await bump(db).run(); await audit(R, 'gw_recv_done', `${d.dno} ${r.dept}`);
      await crNote(R, [{ uid: d.by_uid, k: 'gw', doc: d.id, ttl: `[수신 처리 완료] ${d.fnm} — ${d.ttl}`, ln: [`${r.dept} · ${u.nm}님`, memo] }]); return J({ ok: true }); }
    if (p[3] === 'back') { if (!head) return NF(); if (memo.length < 2) return E('반송 사유를 입력해 주세요.'); const x = await db.prepare(`UPDATE gw_recv SET st='back', by_uid=?, done_t=?, memo=? WHERE id=? AND st IN ('new','acc')`).bind(u.id, t, memo, r.id).run(); if (!x.meta.changes) return E('이미 처리된 문서입니다.', 409); await bump(db).run(); await audit(R, 'gw_recv_back', `${d.dno} ${r.dept}`);
      await crNote(R, [{ uid: d.by_uid, k: 'gw', doc: d.id, ttl: `[수신 반송] ${d.fnm} — ${d.ttl}`, ln: [`${r.dept} · ${u.nm}님`, '사유: ' + memo] }]); return J({ ok: true }); }
    return NF();
  }
  /* ── 함 · 대장 ── */
  if (p[1] === 'box' && m === 'GET') {
    const k = q.get('k') || '', hd = await gwHeads(db, u.id), ph = a => a.map(() => '?').join(','), rowOf = d => Object.assign(apvRow(d), { sec: d.sec || 'line', keep: d.keep == null ? 5 : d.keep });
    if (k === 'recv') { const rows = (await db.prepare(`SELECT r.id AS rid, r.dept AS rdept, r.st AS rst, r.owner, r.memo, r.t AS rt, d.* FROM gw_recv r JOIN apv_docs d ON d.id=r.doc WHERE r.owner=?${hd.length ? ` OR r.dept IN (${ph(hd)})` : ''} ORDER BY CASE r.st WHEN 'new' THEN 0 WHEN 'acc' THEN 1 ELSE 2 END, r.t DESC LIMIT 200`).bind(u.id, ...hd).all()).results || []; return J({ ok: true, rows: rows.map(r => ({ rid: r.rid, dept: r.rdept, st: r.rst, owner: r.owner || '', memo: r.memo || '', t: r.rt, head: hd.includes(r.rdept) ? 1 : 0, doc: rowOf(r) })) }); }
    if (k === 'circ') { const rows = (await db.prepare(`SELECT c.by_uid AS cby, c.t AS ct, c.read_t, d.* FROM gw_circ c JOIN apv_docs d ON d.id=c.doc WHERE c.uid=? ORDER BY CASE WHEN c.read_t=0 THEN 0 ELSE 1 END, c.t DESC LIMIT 200`).bind(u.id).all()).results || []; return J({ ok: true, rows: rows.map(r => ({ by: r.cby, t: r.ct, read: r.read_t || 0, doc: rowOf(r) })) }); }
    if (k === 'post') { const rows = (await db.prepare(`SELECT g.no AS gno, g.act_uid, g.t AS gt, g.ok_t, d.* FROM gw_post g JOIN apv_docs d ON d.id=g.doc WHERE g.uid=? ORDER BY CASE WHEN g.ok_t=0 THEN 0 ELSE 1 END, g.t DESC LIMIT 200`).bind(u.id).all()).results || []; return J({ ok: true, rows: rows.map(r => ({ no: r.gno, by: r.act_uid, t: r.gt, ok: r.ok_t || 0, doc: rowOf(r) })) }); }
    const y = /^\d{4}$/.test(q.get('y') || '') ? q.get('y') : '', dept = orgNm(str(q.get('dept') || u.dept || '', 40)), find = str(q.get('q') || '', 40), yr = y ? [Date.UTC(+y, 0, 1) - 9 * 3600e3, Date.UTC(+y + 1, 0, 1) - 9 * 3600e3] : null;
    if (k === 'dept') {   // 부서 문서함: 우리 부서가 올려 끝난 문서 가운데 내가 읽을 수 있는 것(공개 문서, 부서장은 대외비 빼고 전부)
      if (!dept || !(dept === u.dept || hd.includes(dept))) return NF(); const all = hd.includes(dept);
      const rows = (await db.prepare(`SELECT d.* FROM apv_docs d WHERE d.st='done' AND d.dept=? AND ${all ? `COALESCE(d.sec,'line')<>'conf'` : `d.sec='open'`}${yr ? ' AND d.t>=? AND d.t<?' : ''}${find ? ` AND instr(d.ttl, ?)>0` : ''} ORDER BY d.t DESC LIMIT 300`).bind(dept, ...(yr || []), ...(find ? [find] : [])).all()).results || []; return J({ ok: true, dept, rows: rows.map(rowOf) });
    }
    if (k === 'reg' || k === 'regr') {   // 대장: 겉 정보만. 우리 부서 · 내가 장인 부서 · gw 2 이상(범위)
      const dr = dept ? await db.prepare(`SELECT nm, hq FROM depts WHERE nm=? AND del=0`).bind(dept).first() : null; if (!dr) return NF(); const GW = await aclOf(db, u, 'gw');
      if (!(dept === u.dept || hd.includes(dept) || aclCan(GW, u, 2, { id: '', dept: dr.nm, hq: dr.hq || '' }))) return NF(); const hide = r => r.sec === 'conf' && r.by_uid !== u.id ? '(대외비)' : r.ttl;
      if (k === 'reg') { const rows = (await db.prepare(`SELECT d.id, d.dno, d.fnm, d.ttl, d.st, d.by_uid, d.t, d.u, d.sec, d.keep, x.nm AS bynm FROM apv_docs d LEFT JOIN users x ON x.id=d.by_uid WHERE d.dept=?${yr ? ' AND d.t>=? AND d.t<?' : ''} ORDER BY d.t DESC LIMIT 500`).bind(dept, ...(yr || [])).all()).results || []; return J({ ok: true, dept, rows: rows.map(r => ({ id: r.id, no: r.dno, fnm: r.fnm, ttl: hide(r), st: r.st, by: r.by_uid, byNm: r.bynm || '', t: r.t, u: r.u, sec: r.sec || 'line', keep: r.keep == null ? 5 : r.keep })) }); }
      const rows = (await db.prepare(`SELECT r.id AS rid, r.st AS rst, r.owner, r.t AS rt, r.acc_t, r.done_t, d.id, d.dno, d.fnm, d.ttl, d.dept AS from_dept, d.by_uid, d.sec, o.nm AS onm FROM gw_recv r JOIN apv_docs d ON d.id=r.doc LEFT JOIN users o ON o.id=r.owner WHERE r.dept=?${yr ? ' AND r.t>=? AND r.t<?' : ''} ORDER BY r.t DESC LIMIT 500`).bind(dept, ...(yr || [])).all()).results || [];
      return J({ ok: true, dept, rows: rows.map(r => ({ rid: r.rid, st: r.rst, owner: r.owner || '', ownerNm: r.onm || '', t: r.rt, accT: r.acc_t || 0, doneT: r.done_t || 0, id: r.id, no: r.dno, fnm: r.fnm, ttl: hide(r), from: r.from_dept || '' })) });
    }
    return NF();
  }
  /* ── 관리: 최종 결재권자(조직도 맨 위에 더 없을 때 결재선 끝에 서는 사람) · 부서 약호(문서 번호) ── */
  if (p[1] === 'fcfg' && m === 'GET') return J({ ok: true, file: await gwFileCfg(db) });   // W526-05: 회사 첨부 한도(로그인한 누구나 — 화면 안내용)
  if (p[1] === 'admin') {
    if (u.role !== 'A') return NF();
    if (m === 'GET') return J({ ok: true, fmAdm: jp(((await db.prepare(`SELECT v FROM settings WHERE k='gw_fmadm'`).first()) || {}).v, []) || [], file: await gwFileCfg(db), used: ((await db.prepare(`SELECT COALESCE(SUM(size), 0) AS n FROM gw_files WHERE del=0 AND own NOT LIKE 'up:%'`).first()) || {}).n || 0, upng: ((await db.prepare(`SELECT COALESCE(SUM(length(b.data)), 0) * 3 / 4 AS n FROM gw_blobs b JOIN gw_files f ON f.id=b.fid WHERE f.del=0 AND f.own LIKE 'up:%'`).first()) || {}).n || 0,   // W526-10: 다 올린 파일과 전송 중(받은 만큼)을 나눔
      top: ((await db.prepare(`SELECT v FROM settings WHERE k='gw_top'`).first()) || {}).v || '', codes: ((await db.prepare(`SELECT nm, code FROM depts WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(x => ({ dept: x.nm, code: x.code || '' })) });
    const st = [];
    if (b.top != null) { const id = str(b.top, 40); if (id && !(await db.prepare(`SELECT 1 AS x FROM users WHERE id=? AND del=0 AND (bot=0 OR demo=1) AND role<>'V'`).bind(id).first())) return E('최종 결재자는 결재 권한이 있는 사용자로 지정해 주세요.'); st.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('gw_top', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(id, t)); }
    if (Array.isArray(b.codes)) { const seen = new Set(); for (const c of b.codes.slice(0, 300)) { const nm = orgNm(str(c && c.dept, 40)), code = str(c && c.code, 8).toUpperCase(); if (!nm || (code && !/^[A-Z0-9가-힣]{1,8}$/.test(code)) || (code && seen.has(code))) return E('부서 약호는 한글 · 영문 · 숫자 8자 이내로 중복되지 않게 입력해 주세요.'); if (code) seen.add(code); st.push(db.prepare(`UPDATE depts SET code=?, u=? WHERE nm=? AND del=0`).bind(code, t, nm)); }
      const keep = (await db.prepare(`SELECT nm, code FROM depts WHERE del=0 AND code<>''`).all()).results || [], set = new Set(b.codes.map(c => orgNm(str(c && c.dept, 40)))); if (keep.some(r => !set.has(r.nm) && seen.has(r.code))) return E('다른 부서에서 사용 중인 약호입니다.'); }
    if (b.fmAdm != null) { const ids = [...new Set((Array.isArray(b.fmAdm) ? b.fmAdm : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 20); if (ids.length && ((await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE del=0 AND bot=0 AND role<>'V' AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).first()).n !== ids.length)) return E('양식 관리 담당자는 조회 전용이 아닌 직원으로 지정해 주세요.'); st.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('gw_fmadm', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify(ids), now())); }   // 3.57.0
    if (b.file != null) { const mx = Math.round(Number(b.file && b.file.mb) * 10) / 10, n = Number(b.file && b.file.n); if (!(mx >= 1 && mx <= 20) || !Number.isInteger(n) || n < 1 || n > 30) return E('첨부 한도는 파일당 1 ~ 20MB, 문서당 1 ~ 30개로 입력해 주세요.'); st.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('gw_file', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify({ max: Math.round(mx * 1e6), n }), now())); }   // 3.56.0
    if (!st.length) return E('변경할 내용이 없습니다.'); await db.batch(st.concat([bump(db)])); await audit(R, 'gw_admin', (b.file != null ? `file ${JSON.stringify(b.file).slice(0, 40)} ` : '') + (b.top != null ? 'top ' : '') + (Array.isArray(b.codes) ? 'codes ' + b.codes.length : '')); return J({ ok: true });
  }
  return NF();
}
/* >>> 넣은 파일: src/pd_rules.js — 여기서 고치지 말고 원본을 고친 뒤 python3 server/embed.py */
/* ══════════ 승무원 퍼듐(해외 체재비) 계산 규칙 — 서버 · 화면 공통(3.68.0) ══════════
   서버는 python3 server/embed.py 로 이 파일을 그대로 넣어 씀(여기만 고침).
   rates = [{ k(도시 키), nm, area, iata:'NRT,HND', cur:'USD', fc(운항 시간당), cc(객실 시간당), r:{CAP,FO,PUR,CC}(직급별 시간당 — 비면 운항 · 객실 값), mp:[조,중,석](호텔 제공 끼니 1/0 — 옛 bk는 조식), memo(물가 메모), dom(국내 1/0), tz(현지 시차, 시간), d0:'YYYY-MM-DD'(적용 시작일) }]
   duties = [{ id, kind, s, e, as, ae, legs:[{ from, to, dep, arr, adep, aarr, dh }] }] — 한 사람의 근무(시각은 ms)
   결과 = { rows:[체재 한 건], tot:{ 통화: 금액 }, warn:[] } */
const PDR = (() => {
  /* 3.94.0 기타 승무 수당(한국 · 일본) — 근무표에서 건수만 세고, 급여 때 그 사람 근무 국가(KR · JP) 표의 단가를 씀. 단가는 [운항, 객실]. 기본 단가는 가상 예시(회사가 정함)
     law: 법정 야간 가산 — 한국 근로기준법 제56조 22 ~ 06시 · 일본 労働基準法 第37条 深夜 22 ~ 05시(근무 시간 기준) / abr: 한국 국외근로 비과세(국외 항행 항공기 월 100만원) — ratio(국제선 블록 비율) · full · off */
  const OTH0 = { on: 0, law: 1, abr: 'ratio', erl: 6, KR: { cur: 'KRW', asb: [30000, 20000], hsb: [15000, 10000], dh: [20000, 15000], ngt: [20000, 15000], erl: [10000, 10000], trn: [30000, 20000] }, JP: { cur: 'JPY', asb: [3000, 2000], hsb: [1500, 1000], dh: [2000, 1500], ngt: [2000, 1500], erl: [1000, 1000], trn: [3000, 2000] } };
  const KR_AP = new Set(['ICN', 'GMP', 'CJU', 'PUS', 'TAE', 'CJJ', 'KWJ', 'RSU', 'USN', 'MWX', 'YNY', 'KPO', 'HIN', 'WJU', 'KUV', 'UJN']);   /* W540-01 한국 공항(국외근로 판정 — 체재비용 기지 집합과 따로) */
  const OTK = ['asb', 'hsb', 'dh', 'ngt', 'erl', 'trn'], OTN = { KR: { asb: '공항대기수당', hsb: '자택대기수당', dh: '편승수당', ngt: '야간비행수당', erl: '조기출근수당', trn: '교육훈련수당' }, JP: { asb: '空港スタンバイ手当', hsb: '自宅スタンバイ手当', dh: '便乗手当', ngt: '深夜乗務手当', erl: '早朝出勤手当', trn: '訓練手当' } };
  const DEFAULT = { how: 'hour', basis: 'stay', on: 30, off: 60, minH: 4, qtI: 0, qtD: 0, dom: 'rate', dh: 'same', bk: 1, meal: [20, 35, 45], mealT: [[6, 9], [11, 14], [17, 21]], tiers: [[6, 0], [12, 50], [24, 100]], ntKR: 0, ntJP: 0, ref: '', fxd: 'end', land: { on: 0, cur: 'KRW', CAP: 0, FO: 0, PUR: 0, CC: 0, nt: 0 }, oth: OTH0 };
  const RANK = { CAP: '기장', FO: '부기장', PUR: '사무장', CC: '승무원' };
  const mpOf = r => Array.isArray(r && r.mp) ? [0, 1, 2].map(i => r.mp[i] ? 1 : 0) : [r && r.bk ? 1 : 0, 0, 0];   /* 호텔 제공 끼니 */
  const hrOf = (r, rank, role) => { const v = r && r.r && r.r[rank]; return typeof v === 'number' && Number.isFinite(v) ? v : +((r && r[role]) || 0); };
  const HOW = { hour: '시간 방식', day: '일당 방식', meal: '끼니 방식' };
  const cfgOf = o => { const c = Object.assign({}, DEFAULT, o || {}); if (!HOW[c.how]) c.how = 'hour'; c.land = Object.assign({}, DEFAULT.land, (o && o.land) || {}); const t = (o && o.oth) || {}; c.oth = Object.assign({}, OTH0, t, { KR: Object.assign({}, OTH0.KR, t.KR || {}), JP: Object.assign({}, OTH0.JP, t.JP || {}) }); return c; };
  const r2 = n => Math.round(Number((n * 100).toPrecision(12))) / 100;   /* W532-12: 9.045 → 9.05(이진 소수 오차 없이 통화 최소 단위에서 반올림) */
  const DEC0 = new Set(['KRW', 'JPY', 'MNT', 'VND', 'IDR']), rc = (cur, v) => DEC0.has(cur) ? Math.round(Number(v.toPrecision(12))) : r2(v);   /* W533-04: 건마다 통화 최소 단위로(엔 · 원 · 투그릭은 정수) — 표시와 합계가 같은 값 */
  const ymd = (t, tz) => new Date(t + tz * 3600e3).toISOString().slice(0, 10);
  /* 그 공항 · 그날 유효한 요율(적용 시작일이 가장 늦은 것) */
  function rateOf(rates, stn, day) { let best = null; for (const r of rates || []) { if (!String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).includes(stn)) continue; if ((r.d0 || '') > day) continue; if (!best || (r.d0 || '') > (best.d0 || '')) best = r; } return best; }
  /* [a, b) 안에 들어간 끼니 시간대 수(현지 시각) — 끼니마다 { 0:조 1:중 2:석 } 개수 */
  function meals(a, b, tz, T) { const n = [0, 0, 0]; if (!(b > a)) return n; const D = 864e5, off = tz * 3600e3; let d = Math.floor((a + off) / D) * D - off; for (; d < b; d += D) T.forEach(([h1, h2], i) => { const s = d + h1 * 3600e3, e = d + h2 * 3600e3; if (s < b && e > a && Math.min(e, b) - Math.max(s, a) >= Math.min(60 * 6e4, (e - s) / 2)) n[i]++; }); return n; }
  /* 한 체재(시작 · 끝 ms)의 금액 */
  function amount(C, hr, a, b, rate) {
    const h = Math.max(0, b - a) / 3600e3, day = hr * 24, tz = rate && rate.tz != null ? +rate.tz : 9, M = meals(a, b, tz, C.mealT), MP = mpOf(rate), G = C.bk ? M.map((n, i) => MP[i] ? n : 0) : [0, 0, 0], gV = G.reduce((s, n, i) => s + n * day * C.meal[i] / 100, 0), bkN = G[0] + G[1] + G[2];
    let amt = 0, note = '';
    if (C.how === 'hour') { amt = Math.round(Math.max(0, b - a) / 6e4) * hr / 60; note = `${h.toFixed(2)}시간 × ${hr}`; }
    else if (C.how === 'day') { const full = Math.floor(h / 24), rem = h - full * 24; let pct = 100; for (const [lim, p] of C.tiers) if (rem < lim) { pct = p; break; } amt = day * (full + pct / 100); note = `${full}일 + 나머지 ${rem.toFixed(1)}시간(${pct}%) × ${r2(day)}`; }
    else { amt = (M[0] * C.meal[0] + M[1] * C.meal[1] + M[2] * C.meal[2]) / 100 * day; note = `조 ${M[0]} · 중 ${M[1]} · 석 ${M[2]}끼`; }
    if (bkN) { amt -= gV; note += ` − 호텔 제공 ${['조', '중', '석'].map((l, i) => G[i] ? l + ' ' + G[i] : '').filter(Boolean).join(' · ')}끼`; }
    return { amt: r2(Math.max(0, amt)), raw: Math.max(0, amt), h: r2(h), note, bkN };   /* W534-04: raw = 반올림 전 금액(통화 단위 반올림은 한 번만) */
  }
  /* 한 사람 · 한 달: m0 ≤ 도착(또는 근무 시작) < m1 인 체재만 */
  function calc(duties, o) {
    const C = cfgOf(o.cfg), BS = new Set([String(o.base || '').toUpperCase()].filter(Boolean)), base = { has: x => BS.has(x) }, role = o.role === 'fc' ? 'fc' : 'cc', tzC = o.tz == null ? 9 : o.tz, rows = [], warn = [];
    for (const d of duties || []) { const L = (d.legs || []).filter(l => l && l.from && l.to); if (L.length && L[0].from === L[L.length - 1].to) BS.add(L[0].from); }   /* 기지: 인사 카드 기지 + 왕복 근무가 시작 · 끝나는 공항(같은 도시 두 공항 — 인천 · 김포 등) */
    const legs = []; for (const d of duties || []) for (const l of d.legs || []) { if (!l || !l.from || !l.to) continue; legs.push(Object.assign({ duty: d.id }, l, { tD: l.adep || l.dep, tA: l.aarr || l.arr, act: l.adep && l.aarr ? 1 : 0 })); }
    legs.sort((x, y) => x.tD - y.tD);
    const qDay = (stn, a0, b0) => { const r = rateOf(o.rates, stn, ymd(a0, tzC)), z = r && r.tz != null ? +r.tz : tzC; return ymd(a0, z) === ymd(b0, z); };   /* W532-11: 퀵턴 = 같은 근무 · 기지 → 그 공항 → 기지 · 현지 같은 날 */
    const same = (x, y, day) => { if (x === y) return true; const r = rateOf(o.rates, x, day); return !!r && String(r.iata || '').split(',').map(z => z.trim().toUpperCase()).includes(y); };   /* 같은 도시(요율 한 줄)의 두 공항 */
    const push = (stn, a0, b0, a, b, act, dh, kind, via) => {
      const day = ymd(a, tzC), rate = rateOf(o.rates, stn, day);   /* W532-09: 귀속 달은 도착일, 요율은 (보정 뒤) 체재 시작일 */
      if (!rate) { warn.push({ stn, day, why: 'norate' }); rows.push({ stn, arr: a0, dep: b0, act, dh, how: 'none', h: r2(Math.max(0, b - a) / 3600e3), amt: 0, cur: '', warn: '요율 없음' }); return; }
      if (rate.dom && C.dom === 'none') return; const hr = hrOf(rate, o.rank, role), cur = rate.cur || 'USD';
      if (kind === 'qt') { const q = rate.dom ? C.qtD : C.qtI; if (q > 0) rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: 'qt', h: r2(Math.max(0, b0 - a0) / 3600e3), hr, amt: r2(q), cur: 'USD', note: '퀵턴 정액' }); return; }   /* W532-11 · 13: 같은 근무의 당일 왕복만, 정액은 USD */
      if ((b - a) < C.minH * 3600e3) return;   /* 최소 체재 미달(당일 왕복 아님) — 지급 없음 */
      const A = amount(C, hr, a, b, rate); rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: C.how, h: A.h, hr, amt: rc(cur, A.raw), cur, note: (via ? via + ' · ' : '') + A.note, bkN: A.bkN, k: rate.k || '', d0: rate.d0 || '' });
    };
    if (C.basis === 'tafb') {   /* W532-10: 기지 출발 구간부터 기지로 돌아오는 구간까지(근무가 나뉘어도 이어서), 쇼업 ~ 퇴근 */
      const DM = new Map((duties || []).map(d => [d.id, d])), F = new Map(), Z = new Map(); let T = null; legs.forEach(l => { if (!F.has(l.duty)) F.set(l.duty, l); Z.set(l.duty, l); });   /* W533-03: 근무의 첫 구간이면 쇼업부터, 마지막 구간이면 퇴근까지 — 한 근무 안의 두 번째 왕복은 그 구간 시각만(중복 산입 없음) */
      for (const l of legs) { if (!T) { if (!base.has(l.from) || base.has(l.to)) continue; T = { first: l, legs: [] }; } T.legs.push(l);
        if (!base.has(l.to)) continue; const d0 = DM.get(T.first.duty) || {}, d1 = DM.get(l.duty) || {}, L = T.legs, a = F.get(T.first.duty) === T.first ? d0.as || d0.s || T.first.tD : T.first.tD, b = Z.get(l.duty) === l ? d1.ae || d1.e || l.tA : l.tA; T = null;
        if (C.dh === 'skip' && L.every(x => x.dh)) continue; if (!(a >= o.m0 && a < o.m1)) continue; const day = ymd(a, tzC), vis = [...new Set(L.map(x => x.to).filter(x => !base.has(x)))]; let pick = null, at = vis[0];
        for (const v of vis) { const r = rateOf(o.rates, v, day); if (r && (!pick || (pick.dom && !r.dom) || (!!pick.dom === !!r.dom && hrOf(r, o.rank, role) > hrOf(pick, o.rank, role)))) { pick = r; at = v; } }
        push(at, a, b, a, b, L.every(x => x.act) && d0.as && d1.ae ? 1 : 0, L.some(x => x.dh) ? 1 : 0, '', vis.length > 1 ? vis.join(' · ') : ''); }
    } else {
      for (let i = 0; i + 1 < legs.length; i++) { const L = legs[i], N = legs[i + 1]; if (base.has(L.to) || base.has(N.from)) continue; if (C.dh === 'skip' && (L.dh || N.dh)) continue;
        const a0 = L.tA, b0 = N.tD; if (!(b0 > a0) || b0 - a0 > 10 * 864e5 || !(a0 >= o.m0 && a0 < o.m1)) continue;
        if (!same(L.to, N.from, ymd(a0, tzC))) { warn.push({ stn: L.to, why: 'move' }); rows.push({ stn: L.to, arr: a0, dep: b0, act: L.act && N.act ? 1 : 0, dh: L.dh || N.dh ? 1 : 0, how: 'none', h: r2((b0 - a0) / 3600e3), amt: 0, cur: '', warn: `공항이 다름(${L.to} 도착 → ${N.from} 출발) — 확인 필요` }); continue; }   /* W532-08 */
        const a = a0 + C.on * 6e4, b = b0 - C.off * 6e4; push(L.to, a0, b0, a, Math.max(a, b), L.act && N.act ? 1 : 0, L.dh || N.dh ? 1 : 0, L.duty === N.duty && b0 - a0 < C.minH * 3600e3 && base.has(L.from) && base.has(N.to) && qDay(L.to, a0, b0) ? 'qt' : '', L.to !== N.from ? `${L.to} 도착 → ${N.from} 출발` : ''); }
    }
    const tot = {}; rows.forEach(r => { if (r.cur) tot[r.cur] = rc(r.cur, (tot[r.cur] || 0) + r.amt); });
    let land = null; if (C.land.on) { const per = +(RANK[o.rank] ? C.land[o.rank] : 0) || 0, L2 = legs.filter(l => !l.dh && l.tA >= o.m0 && l.tA < o.m1), n = L2.length; if (n) land = { n, per, amt: rc(C.land.cur || 'KRW', n * per), cur: C.land.cur || 'KRW', plan: L2.filter(l => !l.aarr).length }; }   /* 이착륙 수당: 운항한(데드헤드 아닌) 구간의 도착 = 착륙 1회 */
    /* 3.94.0 기타 승무 수당 건수(근무 시작이 이 달인 근무) — 시각은 실적 우선, 기지 시각(회사 시간대) */
    let oth = null; { const W = new Set(['flt', 'dh', 'gnd', 'trn', 'asb']), off = tzC * 3600e3, D = 864e5, H = 3600e3, ov = (a, b, s, e) => Math.max(0, Math.min(b, e) - Math.max(a, s));
      const nm = (a, b, h2) => { if (!(b > a)) return 0; let d = Math.floor((a + off) / D) * D - off - D, m = 0; for (; d < b; d += D) m += ov(a, b, d + 22 * H, d + (24 + h2) * H); return Math.round(m / 6e4); };   /* 밤 22시 ~ 다음 날 h2시와 겹친 분 */
      const hh = t => ((t + off) % D + D) % D / H, isD = x => KR_AP.has(x);   /* W540-01: 한국 공항 목록으로만 판정(요율 없음 · 왕복 출발 공항 = 기지 추가와 무관) */
      const c = { asb: 0, hsb: 0, dh: 0, ngt: 0, ngtJ: 0, erl: 0, trn: 0, nmK: 0, nmJ: 0, bI: 0, bT: 0, dhI: 0, ngtI: 0, r: role }, TD = new Set();   /* W540-04 교육 날짜는 달 전체에서 한 번 */
      for (const d of duties || []) { const s = d.as || d.s, e = d.ae || d.e; if (!(s >= o.m0 && s < o.m1)) continue;   /* W540-20 실적 출근 시각으로 달 귀속 */
        if (d.kind === 'asb') c.asb++; else if (d.kind === 'hsb') c.hsb++;
        if (d.kind === 'trn') { for (let x = s; x < e; x += D) TD.add(ymd(x, tzC)); TD.add(ymd(Math.max(s, e - 1), tzC)); }
        if (W.has(d.kind)) { if (hh(s) < (C.oth.erl || 0)) c.erl++; c.nmK += nm(s, e, 6); c.nmJ += nm(s, e, 5); }
        for (const l of d.legs || []) { if (!l || !l.from || !l.to) continue; const a = l.adep && l.aarr ? l.adep : l.dep, b = l.adep && l.aarr ? l.aarr : l.arr; const day = ymd(a || s, tzC), intl = !isD(l.from, day) || !isD(l.to, day); if (l.dh || d.kind === 'dh') { c.dh++; if (intl) c.dhI++; continue; } if (!(b > a)) continue;
          if (nm(a, b, 6)) { c.ngt++; if (intl) c.ngtI++; } if (nm(a, b, 5)) c.ngtJ++; c.bT += b - a; if (intl) c.bI += b - a; } }
      c.trn = TD.size;
      if (OTK.some(k => c[k]) || c.ngtJ || c.nmK || c.nmJ || c.bI) oth = c; }
    return { rows, tot, warn, land, oth };
  }
  /* 3.94.0 기타 승무 수당 → 급여: cnt = 근무표 건수, T = 설정(oth), cty = 'KR' | 'JP' → { cur, items:[{ k, nm, n, unit, amt }], nightMin, abrR } */
  function othPay(cnt, T, cty) { const c = cnt || {}, O = Object.assign({}, OTH0, T || {}), J = cty === 'JP', tb = Object.assign({}, OTH0[J ? 'JP' : 'KR'], (T || {})[J ? 'JP' : 'KR'] || {}), ix = c.r === 'fc' ? 0 : 1, items = [];
    if (O.on) for (const k of OTK) { const n = k === 'ngt' && J ? c.ngtJ || 0 : c[k] || 0, u = +((tb[k] || [])[ix]) || 0; if (n && u) items.push({ k, nm: OTN[J ? 'JP' : 'KR'][k], n, unit: u, amt: rc(tb.cur, n * u) }); }
    const nightMin = O.law ? (J ? c.nmJ : c.nmK) || 0 : 0, abrR = !J && O.abr !== 'off' && c.bI > 0 ? (O.abr === 'full' ? 1 : Math.min(1, c.bI / (c.bT || c.bI))) : 0;
    /* W540-03: 대기 · 조기 출근 · 교육은 국내 근무 수당(국외근로 비과세 대상 아님), 편승 · 야간 비행은 국외 구간 몫만 국외근로로 직접 귀속 */
    const ix2 = c.r === 'fc' ? 0 : 1, abrAdd = !J && O.abr !== 'off' && O.on ? rc(tb.cur, (c.dhI || 0) * (+((tb.dh || [])[ix2]) || 0) + (c.ngtI || 0) * (+((tb.ngt || [])[ix2]) || 0)) : 0;
    return { cur: tb.cur, items, nightMin, abrR: Math.round(abrR * 1e4) / 1e4, abrAdd }; }
  /* 요율 줄 검사(저장 전) → 오류 글 | '' */
  function rateErr(r) { if (!r || typeof r !== 'object') return '요율 줄이 올바르지 않습니다.'; if (!String(r.nm || '').trim()) return '도시 이름을 입력해 주세요.'; const I = String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean); if (!I.length || I.some(x => !/^[A-Z]{3}$/.test(x))) return `「${r.nm}」 공항 코드는 영문 3자리로 입력해 주세요(여러 개는 쉼표).`;
    if (!/^[A-Z]{3}$/.test(String(r.cur || ''))) return `「${r.nm}」 통화는 영문 3자리(USD 등)로 입력해 주세요.`; for (const k of ['fc', 'cc']) { const v = r[k]; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 시간당 금액은 0 이상 숫자로 입력해 주세요(현지 통화 가능).`; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.d0 || ''))) return `「${r.nm}」 적용 시작일을 입력해 주세요.`; if (r.tz != null && !(typeof r.tz === 'number' && r.tz >= -12 && r.tz <= 14)) return `「${r.nm}」 시차가 올바르지 않습니다.`;
    if (r.r != null) { if (typeof r.r !== 'object' || Array.isArray(r.r)) return `「${r.nm}」 직급별 금액이 올바르지 않습니다.`; for (const [k, v] of Object.entries(r.r)) { if (!RANK[k]) return `「${r.nm}」 직급(${k})이 올바르지 않습니다.`; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 ${RANK[k]} 금액은 0 이상 숫자로 입력해 주세요.`; } }
    if (r.mp != null && !(Array.isArray(r.mp) && r.mp.length === 3 && r.mp.every(v => v === 0 || v === 1))) return `「${r.nm}」 호텔 제공 끼니가 올바르지 않습니다.`; if (r.memo != null && (typeof r.memo !== 'string' || r.memo.length > 200)) return `「${r.nm}」 메모는 200자까지입니다.`; return ''; }
  return { DEFAULT, HOW, RANK, OTK, OTN, mpOf, hrOf, cfgOf, rateOf, meals, amount, calc, othPay, rateErr, r2, rc };
})();
/* <<< 넣은 파일 끝 */
/* >>> 넣은 파일: src/pay_rules.js — 여기서 고치지 말고 원본을 고친 뒤 python3 server/embed.py (시험이 두 곳이 같은지 확인함) */
// 급여 계산 규칙(한국 기준) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 근거: 근로소득세 = 「소득세법 시행령」 [별표 2] 근로소득 간이세액표(2026. 2. 27. 개정, 2026. 3. 1. 이후 원천징수분)의 계산 방식을 식으로 옮김 — 표의 금액과 맞는지 시험으로 대조.
//       4대 보험 = 2026년 요율(국민연금 9.5% · 건강보험 7.19% · 장기요양 건강보험료의 13.14% · 고용보험 실업급여 1.8%), 국민연금 기준소득월액 41만 ~ 659만 원(2026. 7. ~ 2027. 6.).
//       2027년 값은 rates(2027) — 국민연금 10%(법정), 건강보험 7.19%(동결), 장기요양 13.90%(위원회 의결), 고용보험은 인상안이 확정되지 않아 2026년 값 유지.
//       가산수당 = 근로기준법 제56조(연장 · 야간 50%, 휴일 8시간 이내 50% · 초과 100%).
// 요율 · 한도 · 수당 규칙은 모두 설정값. 실제 지급 전 세무 · 노무 담당 확인이 필요한 계산 도구이며 신고 · 납부를 대신하지 않음.
const PAYR = (() => {
  const ABROAD_MAX = 1000000;   /* W540-02 소득세법 시행령 제16조 — 국외 등을 항행하는 항공기 승무원 월 100만원(선박 · 해외 건설현장의 500만원 한도는 해당 없음) */
  const fl10 = x => Math.floor((x + 1e-6) / 10) * 10, MAN = 10000;
  const INS = {
    2026: { np: { rate: 0.0475, lo: 410000, hi: 6590000 }, hi: { rate: 0.03595 }, ltc: { ofHi: 0.1314 }, ei: { rate: 0.009, er: 0.0115 }, note: '2026년 요율' },
    2027: { np: { rate: 0.05, lo: 410000, hi: 6590000 }, hi: { rate: 0.03595 }, ltc: { ofHi: 0.139 }, ei: { rate: 0.009, er: 0.0115 }, note: '2027년: 국민연금 · 건강보험 확정, 장기요양 의결(시행령 개정 확인), 고용보험 인상안 미확정 · 국민연금 상하한은 2027. 7.에 바뀜' }
  };
  const DEFAULT = {
    basis: '소득세법 시행령 별표 2(2026. 2. 27. 개정) · 2026년 4대 보험 요율 · 근로기준법 제56조',
    ins: INS[2026],
    tax: {   // 간이세액표 계산 방식
      step: [[1500000, 5000], [3000000, 10000], [10000000, 20000]],   // 월급여 구간 폭(미만, 폭): 구간의 가운데 값으로 계산. 1,000만 원은 그 금액 그대로
      pen: { rate: 0.045, lo: 290000, hi: 4490000 },                    // 표에 반영된 연금보험료 공제(실제 납부액과 다름 — 표를 만들 때의 기준)
      per: 1500000,                                                     // 기본공제(1명당)
      credit: { cut: 500000, r1: 0.55, r2: 0.30 },                      // 근로소득세액공제(표 기준): 산출세액 50만 원 이하 55%, 초과분 30%
      kids: { one: 20830, two: 45830, more: 33330 },                    // 8세 이상 20세 이하 자녀 공제(월)
      over: [[14000000, 0, 0.98 * 0.35, 25000, 10000000], [28000000, 1397000, 0.98 * 0.38, 0, 14000000], [30000000, 6610600, 0.98 * 0.40, 0, 28000000], [45000000, 7394600, 0.40, 0, 30000000], [87000000, 13394600, 0.42, 0, 45000000], [Infinity, 31034600, 0.45, 0, 87000000]],   // 1,000만 원 초과: [이하, 더하는 금액, 초과분 비율, 추가, 기준 금액]
      min: 1000,                                                        // 표의 세액이 이 금액 미만이면 0
      local: 0.1                                                        // 지방소득세 = 소득세의 10%
    },
    wage: { monthH: 209, ot: 1.5, night: 0.5, hol: 1.5, holOver: 2.0 },   // 통상시급 = 통상임금 ÷ 209. 연장 150% · 야간 가산 50% · 휴일 150%(8시간 초과분 200%)
    nontax: { meal: 200000, car: 200000, care: 200000, abroad: 1000000 },   // 월 비과세 한도: 식대 · 자가운전보조 · 보육수당 · 국외근로(항공기 승무원의 국외 항행분은 세무 확인 뒤 적용)
    flight: { rate: 0, guar: 0 }                                          // 비행수당: 시간당 금액 × max(승무시간, 보장 시간). 직급별 금액은 사람 자료에서 덮어씀
  };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b === undefined ? a : b; const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});
  const rates = y => INS[y] || INS[2026];

  /* 근로소득공제 · 기본세율(종합소득세율) */
  const earnDed = A => A <= 500 * MAN ? A * 0.7 : A <= 1500 * MAN ? 350 * MAN + (A - 500 * MAN) * 0.4 : A <= 4500 * MAN ? 750 * MAN + (A - 1500 * MAN) * 0.15 : A <= 10000 * MAN ? 1200 * MAN + (A - 4500 * MAN) * 0.05 : Math.min(2000 * MAN, 1475 * MAN + (A - 10000 * MAN) * 0.02);
  const BR = [[1400, 0.06, 0], [5000, 0.15, 84], [8800, 0.24, 624], [15000, 0.35, 1536], [30000, 0.38, 3706], [50000, 0.40, 9406], [100000, 0.42, 17406], [Infinity, 0.45, 38406]];
  const baseTax = b => { if (b <= 0) return 0; let lo = 0; for (const [hi, r, acc] of BR) { if (b <= hi * MAN) return acc * MAN + (b - lo) * r; lo = hi * MAN; } return 0; };
  /* 간이세액표의 「특별소득공제 및 특별세액공제 중 일부」 */
  const specDed = (A, fam) => { const f = fam >= 3 ? 2 : fam - 1, base = [310, 360, 500][f] * MAN, add = fam >= 3 ? Math.max(0, A - 4000 * MAN) * 0.04 : 0;
    if (A <= 3000 * MAN) return base + A * [0.04, 0.04, 0.07][f] + add;
    if (A <= 4500 * MAN) return base + A * [0.04, 0.04, 0.07][f] - (A - 3000 * MAN) * 0.05 + add;
    if (A <= 7000 * MAN) return base + A * [0.015, 0.02, 0.05][f] + add;
    return base + A * [0.005, 0.01, 0.03][f] + add; };
  /* 근로소득세액공제 한도(표에 반영된 기준 — 표의 금액과 대조해 확인): 총급여 5,500만 원 이하 66만, 7,000만 원 이하 66만 − 초과분의 1/2(최소 63만), 그 위 63만 − 초과분의 1/2(최소 50만) */
  const creditCap = A => A <= 5500 * MAN ? 66 * MAN : A <= 7000 * MAN ? Math.max(63 * MAN, 66 * MAN - (A - 5500 * MAN) * 0.5) : Math.max(50 * MAN, 63 * MAN - (A - 7000 * MAN) * 0.5);
  /* 표의 한 칸: 월급여 m(구간 가운데 값) · 공제대상가족 수 fam(1 ~ 11) */
  function cell(m, fam, T) {
    const A = m * 12, pen = Math.min(Math.max(m, T.pen.lo), T.pen.hi) * T.pen.rate * 12, b = A - earnDed(A) - fam * T.per - pen - specDed(A, fam), t = baseTax(b);
    const cr = Math.min(t <= T.credit.cut ? t * T.credit.r1 : T.credit.cut * T.credit.r1 + (t - T.credit.cut) * T.credit.r2, creditCap(A));
    const v = Math.max(0, fl10((t - cr) / 12)); return v < T.min ? 0 : v;   // 1,000원 미만은 표에서 0
  }
  /* 월 소득세(간이세액): pay = 월급여(비과세 · 학자금 제외), fam = 공제대상가족 수(본인 포함), kids = 그중 8 ~ 20세 자녀 수, pct = 80 · 100 · 120 */
  function incomeTax(pay, fam, kids, pct, cfg) {
    const T = (cfg || DEFAULT).tax; fam = Math.max(1, fam | 0); kids = Math.max(0, kids | 0); let tax;
    const famTax = m => { if (fam <= 11) return cell(m, fam, T); const t11 = cell(m, 11, T), t10 = cell(m, 10, T); return Math.max(0, t11 - (t10 - t11) * (fam - 11)); };
    if (pay > 10000000) { const row = T.over.find(r => pay <= r[0]); tax = fl10(famTax(10000000) + row[1] + (pay - row[4]) * row[2] + row[3]); }
    else if (pay === 10000000) tax = famTax(pay);
    else { let lo = 0, w = 5000; for (const [lt, ww] of T.step) if (pay < lt) { w = ww; break; } lo = Math.floor(pay / w) * w; tax = famTax(lo + w / 2); }
    if (kids) tax = Math.max(0, tax - (kids === 1 ? T.kids.one : T.kids.two + (kids - 2) * T.kids.more));
    return fl10(tax * (pct === 80 ? 0.8 : pct === 120 ? 1.2 : 1));
  }
  /* 4대 보험(근로자 · 회사): base = 보수월액(과세 급여). npBase · hiBase = 공단 고지 기준이 따로 있으면 그 값 */
  function insurance(base, I, o) {
    o = o || {}; const npB = Math.floor(Math.min(Math.max(o.npBase == null ? base : o.npBase, I.np.lo), I.np.hi) / 1000) * 1000, hiB = o.hiBase == null ? base : o.hiBase, eiB = o.eiBase == null ? base : o.eiBase;
    const np = o.np === false ? 0 : fl10(npB * I.np.rate), hi = o.hi === false ? 0 : fl10(hiB * I.hi.rate), ltc = o.hi === false ? 0 : fl10(hiB * I.hi.rate * I.ltc.ofHi), ei = o.ei === false ? 0 : fl10(eiB * I.ei.rate);
    return { np, hi, ltc, ei, sum: np + hi + ltc + ei, er: { np, hi, ltc, ei: o.ei === false ? 0 : fl10(eiB * I.ei.er) } };
  }
  /* 한 사람의 한 달 급여.
     emp = { base: 기본급, allow: [{ k, nm, amt, ord: 통상임금에 넣는지, nontax: 'meal' | 'car' | 'care' | 'abroad' | true(전액 비과세) | 없음 }], fam, kids, pct, fltRate, fltGuar, npBase, hiBase, np, hi, ei }
     inp = { otH, nightH, holH, holOverH, fltH, extra: [{ nm, amt, nontax }], ded: [{ nm, amt }], days: 그달 재직 일수, monthDays: 그달 일수, abrR: 국외 항행 비율(0 ~ 1) }
     → { items, gross, nontax, taxable, ins, it, lit, dedSum, net, hourly } */
  function calc(emp, inp, cfg0) {
    const cfg = cfg0 || DEFAULT, W = cfg.wage, N = cfg.nontax, items = []; inp = inp || {};
    const ratio = inp.days != null && inp.monthDays ? Math.min(1, inp.days / inp.monthDays) : 1, won = x => Math.round(x);   // 중도 입 · 퇴사: 날짜 비례
    const add = (k, nm, amt, nontax) => { amt = won(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('base', '기본급', (emp.base || 0) * ratio);
    let ord = emp.base || 0; for (const a of emp.allow || []) { add(a.k || 'allow', a.nm, a.amt * ratio, a.nontax); if (a.ord) ord += a.amt; }
    const hourly = ord / W.monthH;
    add('ot', '연장근로수당', hourly * W.ot * (inp.otH || 0)); add('night', '야간근로수당', hourly * W.night * (inp.nightH || 0));
    add('hol', '휴일근로수당', hourly * (W.hol * (inp.holH || 0) + W.holOver * (inp.holOverH || 0)));
    const fr = emp.fltRate == null ? cfg.flight.rate : emp.fltRate, fg = emp.fltGuar == null ? cfg.flight.guar : emp.fltGuar;
    if (fr && (inp.fltH != null || fg)) add('flt', '비행수당', fr * Math.max(inp.fltH || 0, fg * ratio));
    for (const x of inp.extra || []) { const n0 = items.length; add(x.k === 'oth' ? 'oth' : 'extra', x.nm, x.amt, x.nontax); if (x.sk && items.length > n0) items[n0].sk = x.sk; }   /* W540-27 기타 승무수당 원래 키(asb · dh …) 보존 — 이름이 바뀌어도 수당별 통계 */
    const gross = items.reduce((s, i) => s + i.amt, 0), by = {}; let nontax = 0;
    for (const i of items) if (i.nontax === true) nontax += i.amt; else if (i.nontax) by[i.nontax] = (by[i.nontax] || 0) + i.amt;
    if (inp.abrR > 0 || inp.abrAdd > 0) { const b0 = items.filter(i => !i.nontax && i.k !== 'oth').reduce((s, i) => s + i.amt, 0); by.abroad = (by.abroad || 0) + Math.round(b0 * Math.min(1, inp.abrR || 0)) + Math.round(inp.abrAdd || 0); }   // 3.94.0 · W540-03 공통 급여 × 국제선 블록 비율 + 국외 구간에 직접 귀속되는 승무수당(국내 근무 수당 k='oth'는 제외)
    for (const k of Object.keys(by)) nontax += Math.min(by[k], N[k] == null ? 0 : k === 'abroad' ? Math.min(N[k], ABROAD_MAX) : N[k]);   // W540-02 국외근로 비과세는 법정 한도(월 100만원)를 넘게 설정해도 100만원까지   // 한도를 넘는 부분은 과세
    const taxable = gross - nontax, ins = insurance(taxable, cfg.ins, emp), it = incomeTax(taxable, emp.fam || 1, emp.kids || 0, emp.pct || 100, cfg), lit = fl10(it * cfg.tax.local);
    const other = (inp.ded || []).reduce((s, d) => s + won(d.amt), 0), dedSum = ins.sum + it + lit + other;
    return { items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, hourly: Math.round(hourly) };
  }
  /* 3.80.0 상여(소득세법 제136조 제1항): 지급대상기간 월수 n · 그 기간 상여 외 급여의 월평균 → 간이세액(상여 ÷ n + 월평균) × n − 그 기간 급여에서 이미 원천징수한 소득세(음수면 0).
     ctx = { n, from, to, sal: 기간 상여 외 과세 급여 합계, cnt: 급여가 있는 달 수, wh: 기간 급여 원천징수 소득세 합계 }. 4대 보험은 고용보험만 상여에서 뗌(국민연금 · 건강보험은 기준소득월액 · 보수월액 — 보수 총액 정산) */
  function bonus(emp, inp, cfg0, ctx) {
    const cfg = cfg0 || DEFAULT, items = []; inp = inp || {}; emp = emp || {}; ctx = ctx || {};
    const add = (k, nm, amt, nontax) => { amt = Math.round(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('bon', '상여금', inp.bon || 0); for (const x of inp.extra || []) add('extra', x.nm, x.amt, x.nontax);
    const gross = items.reduce((s, x) => s + x.amt, 0), nontax = items.filter(x => x.nontax === true || x.nontax === 'all').reduce((s, x) => s + x.amt, 0), taxable = gross - nontax;
    const n = Math.max(1, Math.min(12, ctx.n | 0 || 1)), cnt = ctx.cnt || 0, avg = cnt ? Math.floor((ctx.sal || 0) / cnt) : 0, base = Math.floor(taxable / n) + avg, t1 = taxable ? incomeTax(base, emp.fam || 1, emp.kids || 0, emp.pct || 100, cfg) : 0;
    const it = Math.max(0, fl10(t1 * n - (ctx.wh || 0))), lit = fl10(it * cfg.tax.local), ins = insurance(taxable, cfg.ins, { np: false, hi: false, ei: emp.ei });
    const other = (inp.ded || []).reduce((s, d) => s + Math.round(d.amt), 0), dedSum = ins.sum + it + lit + other;
    return { cur: 'KRW', items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, bonK: { n, from: ctx.from || '', to: ctx.to || '', cnt, sal: ctx.sal || 0, avg, wh: ctx.wh || 0, base, t1 } };
  }
  return { DEFAULT, config, rates, incomeTax, insurance, calc, bonus, _cell: (m, f) => cell(m, f, DEFAULT.tax) };
})();
if (typeof globalThis !== 'undefined') globalThis.PAYR = PAYR;
/* <<< 넣은 파일 끝 */
/* >>> 넣은 파일: src/pay_rules_jp.js — 여기서 고치지 말고 원본을 고친 뒤 python3 server/embed.py */
// 일본 급여 계산(給与 · 源泉所得税 · 社会保険 · 雇用保険) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 근거(2026-12 확인):
//   源泉所得税 = 国税庁「月額表の甲欄を適用する給与等に対する税額の電算機計算の特例」令和8年分 · 令和9年分(財務省告示) 第1 ~ 4表.
//     (A)=社会保険料等控除後の給与等の金額, (B)=(A)−給与所得控除−配偶者控除等−扶養控除等(31,667円×人数)−基礎控除 → 第4表, 10円未満四捨五入.
//     特例 결과는 税額表와 조금 다를 수 있음 — 차이는 年末調整에서 정산(国税庁 안내).
//   健康保険 = 協会けんぽ 都道府県単位保険料率(令和8年3月分 ~, 東京 9.85%), 介護保険(40 ~ 64세) 1.62%, 子ども・子育て支援金 0.23%(令和8年4月分 ~). 노사 반씩.
//   厚生年金 = 18.3%(노사 반씩, 厚生年金保険法 第81条 · 第82条). 標準報酬月額 1 ~ 32等級 88,000 ~ 650,000円(2027年9月分부터 상한 680,000円 — 年金制度改正法).
//   健康保険 標準報酬月額 1 ~ 50等級 58,000 ~ 1,390,000円.
//   雇用保険(労働者負担, 一般の事業) = 令和8年度 5/1,000(令和7年度 5.5/1,000), 사업주 8.5/1,000.
//   급여에서 떼는 근로자 몫의 1엔 미만: 50전 이하 버림 · 50전 초과 올림(労働局 안내 — 특약이 있으면 그에 따름).
//   割増賃金 = 労働基準法 第37条 · 割増賃金令: 時間外 25%(월 60시간 초과분 50%), 深夜(22 ~ 5시) 25%, 法定休日 35%.
//   通勤手当 비과세 한도(교통기관) 월 150,000円. 住民税는 시구정촌 特別徴収 통지 금액(사람별 입력).
// 요율 · 한도는 모두 설정값. 실제 지급 전 社労士 · 税理士 확인이 필요한 계산 도구이며 신고 · 납부를 대신하지 않음.
const PAYJ = (() => {
  const STD = [58000, 68000, 78000, 88000, 98000, 104000, 110000, 118000, 126000, 134000, 142000, 150000, 160000, 170000, 180000, 190000, 200000, 220000, 240000, 260000, 280000, 300000, 320000, 340000, 360000, 380000, 410000, 440000, 470000, 500000, 530000, 560000, 590000, 620000, 650000, 680000, 710000, 750000, 790000, 830000, 880000, 930000, 980000, 1030000, 1090000, 1150000, 1210000, 1270000, 1330000, 1390000];
  const UP = [63000, 73000, 83000, 93000, 101000, 107000, 114000, 122000, 130000, 138000, 146000, 155000, 165000, 175000, 185000, 195000, 210000, 230000, 250000, 270000, 290000, 310000, 330000, 350000, 370000, 395000, 425000, 455000, 485000, 515000, 545000, 575000, 605000, 635000, 665000, 695000, 730000, 770000, 810000, 855000, 905000, 955000, 1005000, 1055000, 1115000, 1175000, 1235000, 1295000, 1355000, Infinity];   // 報酬月額 이 금액 「미만」이면 같은 칸의 標準報酬月額
  const stdHealth = rem => { for (let i = 0; i < UP.length; i++) if (rem < UP[i]) return STD[i]; return STD[STD.length - 1]; };
  const gradeH = rem => STD.indexOf(stdHealth(rem)) + 1;   // 3.79.0 健康保険 등급(1 ~ 50) — 月額変更 2등급 판정
  const penCap = ym => (ym || '') >= '2027-09' ? 680000 : 650000;   // 2028-09 710,000 · 2029-09 750,000은 확정 고시 뒤 추가
  const stdPension = (rem, ym) => Math.min(Math.max(stdHealth(rem), 88000), penCap(ym));
  // 기간별 요율(그달에 맞는 마지막 줄). 健康保険은 회사 설정(都道府県 · 健保組合)이 있으면 그 값
  const RATES = [
    { from: '2025-03', health: 0.0991, care: 0.0159, child: 0, ei: 0.0055, eiEr: 0.009, pension: 0.183 },   // 令和7年度(東京 9.91% · 介護 1.59% · 雇用保険 5.5/1,000)
    { from: '2026-03', health: 0.0985, care: 0.0162, child: 0, ei: 0.0055, eiEr: 0.009, pension: 0.183 },
    { from: '2026-04', health: 0.0985, care: 0.0162, child: 0.0023, ei: 0.005, eiEr: 0.0085, pension: 0.183 }];
  const rates = ym => { let r = RATES[0]; for (const x of RATES) if ((ym || '9999') >= x.from) r = x; return r; };
  // 電算機計算の特例 — 연도별(第1表 아래 칸 · 第3表 기초공제가 다름)
  const WH = {
    2026: { k1: [[158333, 54167]], basic: 48334 },
    2027: { k1: [[169444, 57500]], basic: 51667 }};
  const whOf = y => WH[y] || (y < 2026 ? WH[2026] : WH[2027]);
  const kyuyo = (A, y) => { const W = whOf(y); if (A <= W.k1[0][0]) return W.k1[0][1]; if (A < 300000) return Math.ceil(A * 0.3 + 6667); if (A < 550000) return Math.ceil(A * 0.2 + 36667); if (A <= 708330) return Math.ceil(A * 0.1 + 91667); return 162500; };
  const basicD = (A, y) => A <= 2120833 ? whOf(y).basic : A <= 2162499 ? 40000 : A <= 2204166 ? 26667 : A <= 2245833 ? 13334 : 0;
  const T4 = [[162500, 0.05105, 0], [275000, 0.1021, 8296], [579166, 0.2042, 36374], [750000, 0.23483, 54113], [1500000, 0.33693, 130688], [3333333, 0.4084, 237893], [Infinity, 0.45945, 408061]];
  /* 3.93.0 乙欄(扶養控除等申告書 미제출) 月額 — 国税庁「給与所得の源泉徴収税額表(令和8年分) 月額表」 乙欄 그대로(사장님이 올린 p.1 ~ 7).
     105,000円 미만 = 3.063%, 105,000 ~ 739,999 = 표(행 하한 千円 → 세액), 740,000 = 259,200, 740,000 초과 ~ 1,710,000 미만 = 259,200 + 초과분 × 40.84%, 1,710,000 이상 = 655,400 + 초과분 × 45.945%.
     従たる給与についての扶養控除等申告書의 扶養親族等 1인마다 1,610円 공제. 율 곱셈은 1円 미만 버림 */
  const OT = [[105,3800],[107,3800],[109,3900],[111,4000],[113,4100],[115,4100],[117,4200],[119,4300],[121,4300],[123,4400],[125,4700],[127,5000],[129,5300],[131,5500],[133,5800],[135,6100],[137,6400],[139,6700],[141,7000],[143,7400],[145,7700],[147,8000],[149,8300],[151,8600],[153,8900],[155,9200],[157,9500],[159,9800],[161,10100],[163,10400],[165,10700],[167,11000],[169,11300],[171,11500],[173,11800],[175,12100],[177,12500],[179,12800],[181,13300],[183,14000],[185,14700],[187,15400],[189,16100],[191,16800],[193,17600],[195,18300],[197,19000],[199,19700],[201,20400],[203,21000],[205,21700],[207,22500],[209,23000],[211,23600],[213,24100],[215,24700],[217,25300],[219,25800],[221,26400],[224,27500],[227,28500],[230,29500],[233,30500],[236,31500],[239,32600],[242,33600],[245,34600],[248,35500],[251,36600],[254,37600],[257,38600],[260,39600],[263,40600],[266,41700],[269,42700],[272,43700],[275,44700],[278,45600],[281,46700],[284,47800],[287,48900],[290,50000],[293,51300],[296,52400],[299,53600],[302,54500],[305,55200],[308,56100],[311,56900],[314,57700],[317,58500],[320,59500],[323,60500],[326,61600],[329,62600],[332,63700],[335,64700],[338,65800],[341,66800],[344,67800],[347,68800],[350,69800],[353,70900],[356,71900],[359,72900],[362,73900],[365,74900],[368,76000],[371,76900],[374,77800],[377,78700],[380,79600],[383,80600],[386,82000],[389,83600],[392,85400],[395,87100],[398,88700],[401,90500],[404,92200],[407,93800],[410,95600],[413,97300],[416,98900],[419,100700],[422,102400],[425,104000],[428,105800],[431,107500],[434,109100],[437,110900],[440,112600],[443,114200],[446,116000],[449,117600],[452,119400],[455,121100],[458,122700],[461,124500],[464,126200],[467,127800],[470,129600],[473,131200],[476,132800],[479,134500],[482,136100],[485,137600],[488,139300],[491,140900],[494,142500],[497,144100],[500,145700],[503,147300],[506,149000],[509,150500],[512,152100],[515,153800],[518,155400],[521,156900],[524,158600],[527,160200],[530,161600],[533,163200],[536,164600],[539,166000],[542,167500],[545,169000],[548,170500],[551,171900],[554,173400],[557,174900],[560,176300],[563,177900],[566,179300],[569,180700],[572,182200],[575,183700],[578,185200],[581,186600],[584,188100],[587,189600],[590,191000],[593,192600],[596,194000],[599,195400],[602,197000],[605,198400],[608,199900],[611,201300],[614,202800],[617,204300],[620,205700],[623,207300],[626,208700],[629,210100],[632,211700],[635,213100],[638,214600],[641,215900],[644,217000],[647,218000],[650,219000],[653,220000],[656,221000],[659,222100],[662,223100],[665,224100],[668,225000],[671,226000],[674,227100],[677,228100],[680,229100],[683,230100],[686,231500],[689,233000],[692,234500],[695,236100],[698,237600],[701,239100],[704,240800],[707,242300],[710,243800],[713,245300],[716,246900],[719,248400],[722,250000],[725,251600],[728,253100],[731,254600],[734,256200],[737,257700]];
  function otsuTax(A, sub) { A = Math.floor(A || 0); if (!(A > 0)) return 0; let v;
    if (A < 105000) v = Math.floor(A * 3063 / 100000); else if (A < 740000) { const k = Math.floor(A / 1000); let lo = 0, hi = OT.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (OT[md][0] <= k) lo = md; else hi = md - 1; } v = OT[lo][1]; }
    else if (A === 740000) v = 259200; else if (A < 1710000) v = 259200 + Math.floor((A - 740000) * 4084 / 10000); else v = 655400 + Math.floor((A - 1710000) * 45945 / 100000);
    return Math.max(0, v - 1610 * Math.max(0, Math.floor(sub || 0))); }
  function incomeTax(A, deps, spouse, y) {   // 甲欄 · 월급. A = 社会保険料等控除後の給与等の金額
    if (!(A > 0)) return 0; const B = A - kyuyo(A, y) - (spouse ? 31667 : 0) - 31667 * (deps || 0) - basicD(A, y); if (B <= 0) return 0;
    const [, r, c] = T4.find(t => B <= t[0]); const v = B * r - c; return v > 0 ? Math.round(v / 10) * 10 : 0; }
  const half = x => { const h = x / 2, f = Math.floor(h); return h - f <= 0.5 + 1e-9 ? f : f + 1; };   // 근로자 몫: 50전 이하 버림 · 넘으면 올림
  const r50 = x => { const f = Math.floor(x); return x - f <= 0.5 + 1e-9 ? f : f + 1; };
  const DEFAULT = {
    basis: '国税庁 電算機計算の特例(令和8 · 9年分) · 協会けんぽ 令和8年度 · 厚生年金 18.3% · 雇用保険 令和8年度 · 労働基準法 第37条',
    health: null,                 // null = 협회켄포 東京(기간별 표). 다른 都道府県 · 健保組合이면 회사 설정(예: 0.0973)
    wage: { monthH: 160, ot: 1.25, ot60: 1.5, night: 0.25, hol: 1.35 },   // 月平均所定労働時間(회사 취업규칙) · 割増率
    nontax: { commute: 150000 }   // 通勤手当(교통기관) 비과세 한도
  };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b == null ? a : b;   /* W527-05: null은 기본값 유지 */ const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});
  /* emp = { cty:'JP', base, allow:[{ nm, amt, ord, nontax:'commute' | true }], commute, stdRem(標準報酬月額 — 없으면 고정 급여로 계산), kaigo(40 ~ 64세), deps(源泉控除対象親族 수), spouse(源泉控除対象配偶者), jumin(住民税 월액), ei:false, fltRate, fltGuar }
     inp = { otH, nightH, holH, fltH, extra, ded, days, monthDays } · ym = 'YYYY-MM' */
  function calc(emp, inp, cfg0, ym) {
    const cfg = cfg0 || DEFAULT, W = cfg.wage, R = rates(ym), y = +(String(ym || '').slice(0, 4)) || 2026, items = []; inp = inp || {}; emp = emp || {};
    const ratio = inp.days != null && inp.monthDays ? Math.min(1, inp.days / inp.monthDays) : 1, yen = x => Math.round(x);
    const add = (k, nm, amt, nontax) => { amt = yen(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('base', '基本給', (emp.base || 0) * ratio); let ord = emp.base || 0, fixed = emp.base || 0;
    for (const a of emp.allow || []) { add(a.k || 'allow', a.nm, a.amt * ratio, a.nontax); if (a.ord) ord += a.amt; fixed += a.amt; }
    if (emp.commute) { add('commute', '通勤手当', emp.commute, 'commute'); fixed += emp.commute; }
    const hourly = ord / (W.monthH || 160), otH = inp.otH || 0;
    add('ot', '時間外手当', hourly * (W.ot * Math.min(otH, 60) + W.ot60 * Math.max(0, otH - 60)));
    add('night', '深夜手当', hourly * W.night * (inp.nightH || 0)); add('hol', '休日手当', hourly * W.hol * (inp.holH || 0));
    if (emp.fltRate) add('flt', '乗務手当', emp.fltRate * Math.max(inp.fltH || 0, emp.fltGuar || 0));
    for (const x of inp.extra || []) { const n0 = items.length; add(x.k === 'oth' ? 'oth' : 'extra', x.nm, x.amt, x.nontax); if (x.sk && items.length > n0) items[n0].sk = x.sk; }   /* W540-27 */
    const gross = items.reduce((s, x) => s + x.amt, 0);
    let commuteN = 0, freeN = 0; for (const x of items) { if (x.nontax === 'commute') commuteN += x.amt; else if (x.nontax === true || x.nontax === 'all') freeN += x.amt; }
    const nontax = Math.min(commuteN, cfg.nontax.commute) + freeN, taxable = gross - nontax;
    { let left = cfg.nontax.commute; for (const x of items) if (x.nontax === 'commute') { x.ntAmt = Math.max(0, Math.min(x.amt, left)); left -= x.ntAmt; } }   // W527-14: 통근수당 중 비과세 · 한도 넘는 과세 금액
    const std = emp.stdRem || stdHealth(fixed), stdH = stdHealth(std), stdP = stdPension(std, ym), hr = cfg.health != null ? cfg.health : R.health;
    const hi = half(stdH * (hr + (emp.kaigo ? R.care : 0))), child = half(stdH * R.child), np = half(stdP * R.pension), ei = emp.ei === false ? 0 : r50(gross * R.ei);
    const ins = { hi, care: emp.kaigo ? 1 : 0, child, np, ei, sum: hi + child + np + ei, std: { h: stdH, p: stdP }, rate: { hi: hr, care: emp.kaigo ? R.care : 0, child: R.child, np: R.pension, ei: R.ei },
      er: { hi: Math.round(stdH * (hr + (emp.kaigo ? R.care : 0))) - hi, child: Math.round(stdH * R.child) - child, np: Math.round(stdP * R.pension) - np, ei: emp.ei === false ? 0 : Math.round(gross * R.eiEr) } };
    const A = taxable - ins.sum, it = emp.otsu ? otsuTax(A, emp.otsuSub || 0) : incomeTax(A, emp.deps || 0, !!emp.spouse, y), lit = emp.jumin || 0;   // 3.93.0 乙欄
    const other = (inp.ded || []).reduce((s, x) => s + (x.amt || 0), 0), dedSum = ins.sum + it + lit + other;
    return { cur: 'JPY', items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, hourly: Math.round(hourly) };
  }
  /* 3.74.0 賞与 — 근거: 国税庁「賞与に対する源泉徴収税額の算出率の表(令和8年分)」(平成24年財務省告示第115号別表第三, 令和7年4月30日告示第122号改正) · 健康保険法 第45条(標準賞与額 1,000円未満 버림 · 年度 累計 573万円) · 厚生年金保険法 第24条の4(1か月 150万円) · 雇用保険(賞与 총액 × 요율).
     표: 甲欄 扶養親族等 0 ~ 7人以上마다 「前月の社会保険料等控除後の給与等の金額」(千円) 행의 하한, 乙欄은 5단계. 세액 = (賞与 − 社会保険料) × 率, 1円 미만 버림.
     前月 給与가 없거나 · 社会保険料 이하이거나 · 賞与(社保 뺀 금액)가 前月(社保 뺀 금액)의 10배를 넘으면 표 대신 月額表 방식(備考4): (賞与/6(計算期間이 6개월을 넘으면 12) + 前月) 月額 세액 − 前月 月額 세액, × 6(또는 12). 月額 세액은 電算機計算の特例로 계산(月額表와 몇 엔 차이 날 수 있음 — 年末調整에서 정산). */
  const BR = [0, 2.042, 4.084, 6.126, 8.168, 10.210, 12.252, 14.294, 16.336, 18.378, 20.420, 22.462, 24.504, 26.546, 28.588, 30.630, 32.672, 35.735, 38.798, 41.861, 45.945];
  const BK = [[0, 82, 94, 260, 309, 342, 372, 402, 433, 520, 605, 684, 715, 752, 795, 854, 922, 1318, 1521, 2621, 3495], [0, 107, 250, 289, 346, 373, 401, 430, 463, 520, 621, 705, 739, 778, 821, 882, 952, 1342, 1526, 2645, 3527], [0, 143, 276, 321, 377, 400, 426, 457, 492, 525, 636, 728, 764, 804, 848, 910, 983, 1367, 1526, 2669, 3559], [0, 181, 300, 354, 405, 424, 452, 484, 517, 550, 651, 751, 788, 830, 876, 938, 1013, 1391, 1538, 2693, 3590],
    [0, 218, 300, 387, 431, 452, 477, 509, 540, 577, 666, 774, 813, 856, 903, 966, 1044, 1416, 1555, 2716, 3622], [0, 251, 304, 412, 457, 479, 503, 531, 564, 604, 681, 798, 838, 881, 930, 994, 1074, 1440, 1555, 2740, 3654], [0, 284, 343, 438, 483, 505, 527, 553, 589, 630, 697, 821, 862, 907, 957, 1022, 1104, 1464, 1555, 2764, 3685], [0, 317, 383, 463, 508, 529, 552, 578, 614, 657, 708, 845, 887, 933, 985, 1051, 1135, 1489, 1583, 2788, 3717]];
  const BO = [[0, 10.210], [224, 20.420], [295, 30.630], [527, 38.798], [1118, 45.945]];
  const bonusRate = (prevA, n, otsu) => { const k = prevA / 1000; if (otsu) { let r = BO[0][1]; for (const [lo, v] of BO) if (k >= lo) r = v; return r; } const L = BK[Math.min(7, Math.max(0, n | 0))]; let i = 0; for (let j = 0; j < L.length; j++) if (k >= L[j]) i = j; return BR[i]; };
  const HI_CAP = 5730000, NP_CAP = 1500000;
  /* inp = { bon(賞与 금액), extra, ded } · ctx = { prevA(前月 社保 뺀 給与 — 없으면 null), prevYm, hiCum(같은 年度 앞 賞与의 標準賞与額 累計), npCum(같은 달 앞 賞与의 標準賞与額), months(計算期間 6 · 12) } */
  function bonus(emp, inp, cfg0, ym, ctx) {
    const cfg = cfg0 || DEFAULT, R = rates(ym), y = +(String(ym || '').slice(0, 4)) || 2026, items = []; inp = inp || {}; emp = emp || {}; ctx = ctx || {};
    const add = (k, nm, amt, nontax) => { amt = Math.round(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('bon', '賞与', inp.bon || 0); for (const x of inp.extra || []) add('extra', x.nm, x.amt, x.nontax);
    const gross = items.reduce((s, x) => s + x.amt, 0), nontax = items.filter(x => x.nontax === true || x.nontax === 'all').reduce((s, x) => s + x.amt, 0), taxable = gross - nontax;
    const std = Math.max(0, Math.floor(taxable / 1000) * 1000), stdH = Math.min(std, Math.max(0, HI_CAP - (ctx.hiCum || 0))), stdP = Math.min(std, Math.max(0, NP_CAP - (ctx.npCum || 0))), hr = cfg.health != null ? cfg.health : R.health;
    const hi = half(stdH * (hr + (emp.kaigo ? R.care : 0))), child = half(stdH * R.child), np = half(stdP * R.pension), ei = emp.ei === false ? 0 : r50(taxable * R.ei);
    const ins = { hi, care: emp.kaigo ? 1 : 0, child, np, ei, sum: hi + child + np + ei, std: { raw: std, h: stdH, p: stdP }, rate: { hi: hr, care: emp.kaigo ? R.care : 0, child: R.child, np: R.pension, ei: R.ei },
      er: { hi: Math.round(stdH * (hr + (emp.kaigo ? R.care : 0))) - hi, child: Math.round(stdH * R.child) - child, np: Math.round(stdP * R.pension) - np, ei: emp.ei === false ? 0 : Math.round(taxable * R.eiEr) } };
    const B = Math.max(0, taxable - ins.sum), n = (emp.deps || 0) + (emp.spouse ? 1 : 0), pa = ctx.prevA, m = ctx.months === 12 ? 12 : 6; let it = 0, how;
    if (!(pa > 0) || B > pa * 10) { const d = emp.deps || 0, sp = !!emp.spouse, tx = A => emp.otsu ? otsuTax(A, emp.otsuSub || 0) : incomeTax(A, d, sp, y);   /* W540-07: 예외(월액표 방식)도 乙欄이면 乙欄 세액 */
      it = pa > 0 ? Math.max(0, (tx(pa + B / m) - tx(pa)) * m) : tx(B / m) * m; how = { k: 'month', m, why: pa > 0 ? 'x10' : 'none', otsu: emp.otsu ? 1 : 0 }; }
    else { const r = bonusRate(pa, n, !!emp.otsu), ri = Math.round(r * 1000); it = Math.floor(B * ri / 100000); how = { k: 'rate', rate: r, n: emp.otsu ? -1 : Math.min(7, n) }; }   /* W537-04: 율을 정수(1/1000 %)로 곱해 소수 오차 없이 1円 미만 버림 */
    const other = (inp.ded || []).reduce((s, x) => s + (x.amt || 0), 0), dedSum = ins.sum + it + other;
    return { cur: 'JPY', items, gross, nontax, taxable, ins, it, lit: 0, other, dedSum, net: gross - dedSum, bon: Object.assign({ prevA: pa > 0 ? pa : 0, prevYm: ctx.prevYm || '', hiCum: ctx.hiCum || 0, npCum: ctx.npCum || 0 }, how) };
  }
  /* 3.75.0 年末調整(令和8年分) — 근거: 国税庁「令和8年分 年末調整のしかた」.
     給与所得控除後の金額: p.3 · p.47 ~ 54 표(741,000円 미만 0 · 2,191,000円 미만 −740,000 · 219万1千 ~ 220万 특례 · 220万 ~ 660万은 4,000円 단위 × 70%−80,000 / × 80%−440,000 · 660万 ~ 850万 × 90%−1,100,000(1円 미만 버림) · 850万 ~ 2,000万 −1,950,000).
     所得金額調整控除 p.19 · 37 · 基礎控除 p.56 · 配偶者(特別)控除 p.55 · 特定親族特別控除 p.56 · 扶養控除等 p.56 · 生命保険料控除 p.24(23歳未満 扶養 특례 p.4) · 地震保険料控除 p.26 · 速算表 p.55 · 年調年税額 = 年調所得税額 × 102.1%(100円 미만 버림) p.39 */
  function kyuyoAfter(x) { x = Math.floor(x || 0); if (x < 741000) return 0; if (x < 2191000) return x - 740000; if (x < 2193000) return 1451000; if (x < 2196000) return 1453000; if (x < 2200000) return 1456000;
    if (x < 6600000) { const A = Math.floor(x / 4000) * 4000; return x < 3600000 ? Math.round(A * 0.7 - 80000) : Math.round(A * 0.8 - 440000); } if (x < 8500000) return Math.floor(x * 9 / 10) - 1100000;   /* W537-05와 같은 이유로 정수 계산 */ return x - 1950000; }
  const basicY = t => t <= 4890000 ? 1040000 : t <= 6550000 ? 670000 : t <= 23500000 ? 620000 : t <= 24000000 ? 480000 : t <= 24500000 ? 320000 : t <= 25000000 ? 160000 : 0;
  const SPX = [[620000, [380000, 260000, 130000]], [950000, [380000, 260000, 130000]], [1000000, [360000, 240000, 120000]], [1050000, [310000, 210000, 110000]], [1100000, [260000, 180000, 90000]], [1150000, [210000, 140000, 70000]], [1200000, [160000, 110000, 60000]], [1250000, [110000, 80000, 40000]], [1300000, [60000, 40000, 20000]], [1330000, [30000, 20000, 10000]]];
  function spouseD(own, sp, old) { if (own > 10000000 || sp == null || sp > 1330000) return 0; const c = own <= 9000000 ? 0 : own <= 9500000 ? 1 : 2; if (sp <= 620000) return (old ? [480000, 320000, 160000] : [380000, 260000, 130000])[c]; for (const [hi, v] of SPX) if (sp <= hi) return v[c]; return 0; }
  const TOKX = [[850000, 630000], [900000, 610000], [950000, 510000], [1000000, 410000], [1050000, 310000], [1100000, 210000], [1150000, 110000], [1200000, 60000], [1230000, 30000]];
  const tokD = v => { if (!(v > 620000) || v > 1230000) return 0; for (const [hi, d] of TOKX) if (v <= hi) return d; return 0; };
  const cu = Math.ceil, f1 = p => p <= 20000 ? p : p <= 40000 ? cu(p / 2 + 10000) : p <= 80000 ? cu(p / 4 + 20000) : 40000, f2 = p => p <= 30000 ? p : p <= 60000 ? cu(p / 2 + 15000) : p <= 120000 ? cu(p / 4 + 30000) : 60000, f3 = p => p <= 25000 ? p : p <= 50000 ? cu(p / 2 + 12500) : p <= 100000 ? cu(p / 4 + 25000) : 50000;
  function lifeD(n, o, care, pn, po, u23) { const pick = (a, b, has1, has2, cap) => !has1 && !has2 ? 0 : !has2 ? a : !has1 ? b : Math.max(b, Math.min(a + b, cap));
    const g = pick(u23 ? f2(n) : f1(n), f3(o), n > 0, o > 0, u23 ? 60000 : 40000), c = care > 0 ? f1(care) : 0, p = pick(f1(pn), f3(po), pn > 0, po > 0, 40000); return { g, c, p, sum: Math.min(120000, g + c + p) }; }
  const quakeD = (q, ol) => { const b = !(ol > 0) ? 0 : ol <= 10000 ? ol : ol <= 20000 ? cu(ol / 2 + 5000) : 15000; return Math.min(50000, (q || 0) + b); };
  const RATE = [[1950000, 5, 0], [3300000, 10, 97500], [6950000, 20, 427500], [9000000, 23, 636000], [18000000, 33, 1536000], [18050000, 40, 2796000]];   // 세율은 정수 %
  const N0 = v => Math.max(0, Math.floor(+v || 0));
  /* yr = { gross(年調 대상 給与 — 비과세 뺀), wh(徴収税額 합계), si(給与에서 뗀 社会保険料等) } · c = 申告(nencho 칸 설명은 화면) */
  function nencho(yr, c) { c = c || {}; const P = c.prev || {}, gross = N0(yr.gross) + N0(P.gross), wh = N0(yr.wh) + N0(P.wh), siPay = N0(yr.si) + N0(P.si);
    if (gross > 20000000) return { ng: 'over', gross, wh, siPay };   /* W538-08: 미정산이어도 실제 보험료는 남김 */
    const D = c.dep || {}, S = c.shog || {}, M = c.self || {}, I = c.ins || {}, tokuShog = M.shog === 2 || N0(S.toku) + N0(S.dou) > 0, u23 = !!c.u23;
    const k1 = kyuyoAfter(gross), adj = gross > 8500000 && (u23 || tokuShog) ? Math.min(150000, cu((Math.min(gross, 10000000) - 8500000) * 0.1)) : 0, k2 = Math.max(0, k1 - adj), total = k2 + N0(c.other);
    const L = lifeD(N0(I.lifeN), N0(I.lifeO), N0(I.care), N0(I.penN), N0(I.penO), u23), d = { si: siPay, siSelf: N0(I.si), shokibo: N0(I.sho), life: L.sum, quake: quakeD(N0(I.quake), N0(I.oldLong)),
      spouse: c.sp ? spouseD(total, N0(c.spInc), !!c.spOld) : 0, tok: (Array.isArray(c.tok) ? c.tok : []).reduce((a, v) => a + tokD(N0(v)), 0),
      fuyo: N0(D.ippan) * 380000 + N0(D.toku) * 630000 + N0(D.dou) * 580000 + N0(D.rojin) * 480000 + (N0(S.ippan) + (M.shog === 1 ? 1 : 0)) * 270000 + (N0(S.toku) + (M.shog === 2 ? 1 : 0)) * 400000 + N0(S.dou) * 750000 + (M.kafu === 'kafu' ? 270000 : M.kafu === 'hitori' ? 350000 : 0) + (M.kinro ? 270000 : 0),
      basic: basicY(total) }, dsum = Object.values(d).reduce((a, v) => a + v, 0), taxable = Math.max(0, Math.floor((k2 - dsum) / 1000) * 1000);
    if (taxable > 18050000) return { ng: 'tax', gross, wh, siPay, k1, adj, k2, total, d, dsum, taxable };
    const r = RATE.find(x => taxable <= x[0]), calc = Math.max(0, taxable * r[1] / 100 - r[2]), loan = N0(c.loan), tax = Math.max(0, calc - loan), year = Math.floor(tax * 1021 / 100000) * 100;   /* W537-05: 102.1%를 정수로(1,500,000 → 1,531,500) */
    return { gross, wh, siPay, k1, adj, k2, total, life: L, d, dsum, taxable, calc, loan, tax, year, diff: wh - year }; }   // diff > 0 = 過納(還付) · < 0 = 不足(徴収)
  return { DEFAULT, config, rates, stdHealth, gradeH, stdPension, incomeTax, otsuTax, calc, kyuyo, basicD, bonus, bonusRate, nencho, kyuyoAfter, spouseD, lifeD, quakeD };
})();
if (typeof globalThis !== 'undefined') globalThis.PAYJ = PAYJ;
/* <<< 넣은 파일 끝 */
/* ── 판 13: 급여 확정 — 직원별 급여 기준(적용 시작 달) → 달 급여 작업(작성 → 확정 요청 → 책임자 확정 → 명세서 공개) ──
   계산은 화면과 같은 파일(PAYR). 근무 시간은 달 마감 때 굳힌 집계(wk_month)만 읽음 — 그래서 근무 기록 달 마감이 먼저이고, 급여가 확정 요청된 달은 근무 기록을 다시 열 수 없음.
   2인 통제: 확정 요청을 낸 사람과 확정하는 사람이 달라야 함(메이커 계정은 예외 — 기록에 남음). 확정은 「요청 상태 · 본 판(rev)이 그대로일 때」만 되는 한 문장.
   확정 뒤에는 명세서를 고칠 수 없음 — 고칠 일이 있으면 정정 작업(kind = fix: 추가 지급 · 공제 줄만)을 새로 만들어 같은 절차로 확정.
   계산 당시의 요율 · 회사 설정은 작업에 함께 보관(cfg), 사람별 결과(명세서)는 그대로 굳힘 — 뒤에 요율이나 급여 기준이 바뀌어도 지난 명세서는 변하지 않음.
   권한: 급여 기준 = 그 사람에 대한 pay 3, 작업 만들기 · 계산 · 요청 = pay 3(전사), 확정 · 공개 · 설정 = pay 4(전사), 보기 = pay 2(범위), 본인은 공개된 자기 명세서 */
const PAY_ST = ['draft', 'req', 'done', 'open', 'void'], PAY_PCT = [80, 100, 120];
function payEmpParse(x) {
  const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= (max == null ? 1e9 : max), o = {}; if (!x || typeof x !== 'object') return '급여 기준의 형식이 올바르지 않습니다.';
  if (!int(x.base)) return '기본급은 0 이상의 정수(원)로 입력해 주세요.'; o.base = x.base; o.allow = [];
  for (const a of Array.isArray(x.allow) ? x.allow.slice(0, 21) : []) { const k = str(a && a.k, 10) || 'allow', nm = str(a && a.nm, 20), nt = a && a.nontax === true ? true : str(a && a.nontax, 10); if (o.allow.length >= 20 || !/^[a-z0-9_]{1,10}$/.test(k) || !nm || !int(a.amt) || (nt !== true && nt && (x.cty === 'JP' ? nt !== 'commute' : PAYR.DEFAULT.nontax[nt] == null))) return '수당은 이름 · 금액 · 비과세 종류를 확인해 주세요(20개까지).'; const r = { k, nm, amt: a.amt }; if (nt) r.nontax = nt; if (a.ord) r.ord = 1; o.allow.push(r); } if (new Set(o.allow.map(a => a.nm)).size !== o.allow.length) return '같은 이름의 수당이 두 번 있습니다.';
  o.fam = x.fam == null ? 1 : x.fam; o.kids = x.kids == null ? 0 : x.kids; o.pct = x.pct == null ? 100 : x.pct; if (!int(o.fam, 11) || o.fam < 1 || !int(o.kids, 10) || o.kids > o.fam || !PAY_PCT.includes(o.pct)) return '공제대상 가족 수(1 ~ 11) · 자녀 수 · 원천징수 비율(80 · 100 · 120)을 확인해 주세요.';
  for (const k of ['fltRate', 'npBase', 'hiBase']) if (x[k] != null) { if (!int(x[k])) return '비행수당 단가 · 보험료 기준 금액은 0 이상의 정수로 입력해 주세요.'; o[k] = x[k]; }
  if (x.fltGuar != null) { if (typeof x.fltGuar !== 'number' || !(x.fltGuar >= 0 && x.fltGuar <= 300)) return '비행 보장 시간은 0 ~ 300으로 입력해 주세요.'; o.fltGuar = x.fltGuar; } if (x.ei === false || x.ei === 0) o.ei = false;
  if (x.cty !== undefined && x.cty !== '' && x.cty !== 'KR' && x.cty !== 'JP') return '근무 국가는 한국(KR) · 일본(JP)만 지원합니다.';   // W527-08 · W529-10: 명시적 null도 거절
  if (x.otsu !== undefined && ![true, false, 0, 1].includes(x.otsu)) return '乙欄 값은 true · false(또는 0 · 1)로 입력해 주세요.';   /* 3.93.0 乙欄(扶養控除等申告書 미제출) — 일본 근무만 */
  if (x.otsu === true || x.otsu === 1) { if (x.cty !== 'JP') return '乙欄은 일본 근무(源泉所得税) 직원에게만 씁니다.'; o.otsu = 1; const sb = x.otsuSub == null ? 0 : x.otsuSub; if (!int(sb, 7)) return '従たる給与 申告 扶養親族等 수는 0 ~ 7로 입력해 주세요.'; if (sb) o.otsuSub = sb; }
  for (const k of ['spouse', 'kaigo', 'ei']) if (x[k] !== undefined && ![true, false, 0, 1].includes(x[k])) return '배우자 · 개호보험 · 고용보험 값은 true · false(또는 0 · 1)로 입력해 주세요.';   // W527-10
  if (x.cty === 'JP') { o.cty = 'JP'; delete o.npBase; delete o.hiBase;   // 3.66.0 일본 급여(엔): 通勤手当 · 標準報酬月額 · 介護保険 · 源泉 부양 · 배우자 · 住民税
    for (const k of ['commute', 'stdRem', 'jumin']) if (x[k] != null && x[k] !== 0) { if (!int(x[k], 1e8)) return '通勤手当 · 標準報酬月額 · 住民税는 0 이상의 정수(엔)로 입력해 주세요.'; o[k] = x[k]; }
    if (o.stdRem && PAYJ.stdHealth(o.stdRem) !== o.stdRem) return '標準報酬月額은 등급표의 금액(예: 300,000 · 320,000)으로 입력해 주세요.';
    if (x.deps != null) { if (!int(x.deps, 20)) return '源泉控除対象親族 수는 0 ~ 20으로 입력해 주세요.'; if (x.deps) o.deps = x.deps; } if (x.spouse === true || x.spouse === 1) o.spouse = 1; if (x.kaigo === true || x.kaigo === 1) o.kaigo = 1; }
  return o;
}
/* W527-07: 작업을 계산할 때 쓴 설정(작업에 보관)으로 개인 재계산 — 그 뒤 바뀐 설정은 「계산」(전원 재계산)으로만 반영 */
function payRunCfg(r, C) { const RC = jp(r.cfg, {}) || {}; if (!RC.ins) return C; return Object.assign({}, C, { cfg: PAYR.config(Object.assign({ ins: RC.ins }, RC.over || {})), cfgJ: RC.jp !== undefined ? PAYJ.config(RC.jp || {}) : C.cfgJ }); }
async function payCfg(db, year) { const over = jp(((await db.prepare(`SELECT v FROM settings WHERE k='pay_cfg'`).first()) || {}).v, {}) || {}, overJ = jp(((await db.prepare(`SELECT v FROM settings WHERE k='pay_cfg_jp'`).first()) || {}).v, {}) || {}; return { over, cfg: PAYR.config(Object.assign({ ins: PAYR.rates(year) }, over)), overJ, cfgJ: PAYJ.config(overJ) }; }
/* 3.66.0 일본 급여 설정: 健康保険 요율(都道府県 · 健保組合, 비우면 協会けんぽ 東京) · 月平均所定労働時間 · 割増率(労働基準法 第37条 최소 이상) · 通勤手当 비과세 한도 */
function payCfgJOk(o) { if (!o || typeof o !== 'object' || Array.isArray(o) || JSON.stringify(o).length > 1000 || Object.keys(o).some(k => !['health', 'wage', 'nontax'].includes(k))) return false; if (o.health != null && !(typeof o.health === 'number' && o.health >= 0.03 && o.health <= 0.15)) return false;
  for (const k of ['wage', 'nontax']) { const v = o[k]; if (v === undefined) continue; if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some(x => PAYJ.DEFAULT[k][x] === undefined) || Object.values(v).some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 1e7)) return false; }
  const W = Object.assign({}, PAYJ.DEFAULT.wage, o.wage || {}); if (!(W.ot >= 1.25 && W.ot60 >= 1.5 && W.night >= 0.25 && W.hol >= 1.35 && W.monthH >= 1 && W.monthH <= 300)) return false;
  try { const r = PAYJ.calc({ cty: 'JP', base: 300000, commute: 10000 }, { otH: 10 }, PAYJ.config(o), '2026-05'); return Number.isFinite(r.net) && r.net > 0 && r.net <= r.gross; } catch (e) { return false; } }   // W527-05: 저장 전 실제 계산
function payCfgOk(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || JSON.stringify(o).length > 2000 || Object.keys(o).some(k => !['wage', 'nontax', 'flight'].includes(k))) return false;
  for (const k of Object.keys(o)) { const v = o[k]; if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some(x => PAYR.DEFAULT[k][x] === undefined) || Object.values(v).some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 1e8)) return false; }
  if (o.nontax && o.nontax.abroad != null && o.nontax.abroad > 1000000) return false;   // W540-02 국외근로 비과세(항공기 승무원) 법정 한도 월 100만원
  { const W = Object.assign({}, PAYR.DEFAULT.wage, o.wage || {}); if (W.ot < 1.5 || W.night < 0.5 || W.hol < 1.5 || W.holOver < 2 || W.monthH < 1 || W.monthH > 300) return false; }   // 3.65.0: 근로기준법 제56조 최소 가산율 아래로는 저장 안 함
  try { const r = PAYR.calc({ base: 3000000, fam: 1 }, { otH: 10 }, PAYR.config(o)); return Number.isFinite(r.net) && r.net > 0 && r.net <= r.gross; } catch (e) { return false; }
}
/* 한 사람의 그달 명세: emp = 급여 기준, W = 그달 근무 집계, H = 입사 · 퇴사일, adj = 손으로 넣은 추가 지급 · 공제 → { inp, res } | null(그달에 재직하지 않음) */
function payOne(emp, W, H, ym, cfg, adj, cfgJ, pd) {
  const y = +ym.slice(0, 4), mo = +ym.slice(5), md = new Date(Date.UTC(y, mo, 0)).getUTCDate(), first = ym + '-01', last = ym + '-' + String(md).padStart(2, '0'), jd = H && dOk(H.join_d) ? H.join_d : '', ld = H && dOk(H.leave_d) ? H.leave_d : '';
  const a = jd && jd > first ? jd : first, b = ld && ld < last ? ld : last; if (a > b) return null; const days = +b.slice(8) - +a.slice(8) + 1, w = W || {};
  const inp = { otH: (w.ot || 0) / 60, nightH: (w.night || 0) / 60, holH: (w.hol || 0) / 60, fltH: (w.ft || 0) / 3600e3, extra: (adj && adj.extra) || [], ded: (adj && adj.ded) || [] }; if (days < md) { inp.days = days; inp.monthDays = md; }
  if (pd && (pd.amt || pd.la || pd.neg || pd.adv || pd.ot)) inp.pd = Object.assign({ amt: pd.amt || 0, nt: pd.nt ? 1 : 0, src: pd.src || '' }, pd.la ? { la: { amt: pd.la.amt, n: pd.la.n, nt: pd.la.nt ? 1 : 0 } } : {}, pd.neg ? { neg: pd.neg } : {}, pd.adv ? { adv: pd.adv } : {}, pd.ot ? { ot: pd.ot } : {});   // 3.68.0 퍼듐: 명세 편집 줄(extra)과 따로 보관, 계산 때만 지급 항목에 넣음
  const JPn = emp && emp.cty === 'JP', ci = inp.pd ? Object.assign({}, inp, { extra: (inp.extra || []).concat(inp.pd.amt ? [{ nm: JPn ? '滞在費(パーディアム)' : '해외 체재비', amt: inp.pd.amt, nontax: inp.pd.nt ? true : undefined }] : [], inp.pd.la ? [{ nm: JPn ? '離着陸手当' : '이착륙 수당', amt: inp.pd.la.amt, nontax: inp.pd.la.nt ? true : undefined }] : []), ded: (inp.ded || []).concat(inp.pd.neg ? [{ nm: JPn ? 'パーディアム差額控除' : '퍼듐 차액 공제', amt: inp.pd.neg }] : [], inp.pd.adv ? [{ nm: JPn ? 'パーディアム前払控除' : '퍼듐 선지급 공제', amt: inp.pd.adv }] : []) }) : inp;
  const OP = inp.pd && inp.pd.ot ? PDR.othPay(inp.pd.ot.c, inp.pd.ot.t, JPn ? 'JP' : 'KR') : null, c2 = OP ? Object.assign({}, ci, { extra: (ci.extra || []).concat(OP.items.map(x => ({ k: 'oth', sk: x.k, nm: x.nm, amt: x.amt }))), nightH: Math.max(ci.nightH || 0, OP.nightMin / 60) }, OP.abrR ? { abrR: OP.abrR } : {}, OP.abrAdd ? { abrAdd: OP.abrAdd } : {}) : ci;   // W540-03 승무수당은 k=oth(공통 급여 비율에서 제외)   // 3.94.0 기타 승무 수당(과세) · 법정 야간 가산(근무 시간, 근태 입력과 큰 쪽) · 한국 국외근로 비과세 비율
  return { inp, res: emp && emp.cty === 'JP' ? PAYJ.calc(emp, c2, cfgJ || PAYJ.DEFAULT, ym) : PAYR.calc(emp, c2, cfg) };   // 3.66.0 근무 국가가 일본이면 일본 계산(엔)
}
/* 3.75.0 年末調整 申告(사람 · 해) 검사 — 정해진 칸만, 금액은 0 ~ 10억 정수, 인원은 0 ~ 20 */
const NC_TBL = `CREATE TABLE IF NOT EXISTS pay_nc(uid TEXT, year INTEGER, data TEXT DEFAULT '{}', by_uid TEXT, t INTEGER, PRIMARY KEY(uid, year))`;   /* 3.77.0: 직원 본인 申告도 같은 표(by_uid = 본인이면 본인 제출) */
function ncClean(o) { if (!o || typeof o !== 'object' || Array.isArray(o) || JSON.stringify(o).length > 4000) return null; const out = {}, yen = v => Number.isInteger(v) && v >= 0 && v <= 1e9, cnt = v => Number.isInteger(v) && v >= 0 && v <= 20, flag = v => v === 0 || v === 1;
  const sub = (k, keys, test) => { if (o[k] == null) return true; const x = o[k]; if (!x || typeof x !== 'object' || Array.isArray(x)) return false; const r = {}; for (const q of Object.keys(x)) { if (!keys.includes(q) || !test(x[q], q)) return false; if (x[q]) r[q] = x[q]; } out[k] = r; return true; };
  for (const k of Object.keys(o)) if (!['sp', 'spInc', 'spOld', 'u23', 'dep', 'shog', 'self', 'tok', 'ins', 'loan', 'prev', 'other'].includes(k)) return null;
  for (const k of ['sp', 'spOld', 'u23']) if (o[k] != null) { if (!flag(o[k])) return null; out[k] = o[k]; } for (const k of ['spInc', 'loan', 'other']) if (o[k] != null) { if (!yen(o[k])) return null; out[k] = o[k]; }
  if (!sub('dep', ['ippan', 'toku', 'dou', 'rojin', 'u16'], cnt) || !sub('shog', ['ippan', 'toku', 'dou'], cnt) || !sub('ins', ['lifeN', 'lifeO', 'care', 'penN', 'penO', 'quake', 'oldLong', 'si', 'sho'], yen) || !sub('prev', ['gross', 'wh', 'si'], yen)) return null;
  if (!sub('self', ['shog', 'kafu', 'kinro'], (v, q) => q === 'shog' ? [0, 1, 2].includes(v) : q === 'kafu' ? ['', 'kafu', 'hitori'].includes(v) : flag(v))) return null;
  if (o.tok != null) { if (!Array.isArray(o.tok) || o.tok.length > 10 || !o.tok.every(yen)) return null; out.tok = o.tok; } return out; }
const payAdj = (b, t) => { const out = { extra: [], ded: [] }; for (const [k, lim] of [['extra', 10], ['ded', 10]]) for (const x of Array.isArray(b[k]) ? b[k].slice(0, lim + 1) : []) { const nm = str(x && x.nm, 20), amt = x && x.amt, nt = x && x.nontax === true ? true : str(x && x.nontax, 10); if (out[k].length >= lim || !nm || !Number.isInteger(amt) || Math.abs(amt) > 1e9 || !amt || (k === 'extra' && nt !== true && nt && PAYR.DEFAULT.nontax[nt] == null) || (!t && amt < 0)) return null; const r = { nm, amt }; if (k === 'extra' && nt) r.nontax = nt; out[k].push(r); } return out; };
/* ══════════ 3.68.0 승무원 퍼듐(해외 체재비) — 기준표 · 규칙(settings) · 월 내역(pd_month) · 확정(pd_close) → 급여 수당 「해외 체재비」 ══════════
   권한: 급여(pay) — 보기 2 · 계산 · 수정 3(범위 안 사람) · 기준표 · 규칙 · 확정은 전사 3. 본인은 자기 명세(pd/my). 표는 처음 쓸 때 만듦(서버 판은 그대로) */
const pdSig = P => { let h = 2166136261; const s = JSON.stringify(P.map(x => [x.id, x.job, x.base || '', x.rnk || '', x.ttl || '', x.del ? 1 : 0, x.leave_d || '']));   /* W535-02: 퇴직 · 퇴직일 포함 */ for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return s.length + ':' + h; };
const PD_RVB = `BEGIN UPDATE pd_rv SET n=n+1 WHERE k=1; END`, PD_RV_TRG = [
  `CREATE TRIGGER IF NOT EXISTS pd_rv_e1 AFTER INSERT ON hr_emp WHEN NEW.job IN ('fc','cc') ${PD_RVB}`, `CREATE TRIGGER IF NOT EXISTS pd_rv_e2 AFTER DELETE ON hr_emp WHEN OLD.job IN ('fc','cc') ${PD_RVB}`,
  `CREATE TRIGGER IF NOT EXISTS pd_rv_e3 AFTER UPDATE ON hr_emp WHEN (NEW.job IN ('fc','cc') OR OLD.job IN ('fc','cc')) AND (NEW.job IS NOT OLD.job OR NEW.base IS NOT OLD.base OR NEW.leave_d IS NOT OLD.leave_d OR NEW.st IS NOT OLD.st) ${PD_RVB}`,
  `CREATE TRIGGER IF NOT EXISTS pd_rv_u1 AFTER UPDATE ON users WHEN (NEW.ttl IS NOT OLD.ttl OR NEW.del IS NOT OLD.del OR NEW.bot IS NOT OLD.bot OR NEW.demo IS NOT OLD.demo) AND EXISTS (SELECT 1 FROM hr_emp e WHERE e.uid=NEW.id AND e.job IN ('fc','cc')) ${PD_RVB}`,
  `CREATE TRIGGER IF NOT EXISTS pd_rv_c1 AFTER INSERT ON cr_crew ${PD_RVB}`, `CREATE TRIGGER IF NOT EXISTS pd_rv_c2 AFTER DELETE ON cr_crew ${PD_RVB}`, `CREATE TRIGGER IF NOT EXISTS pd_rv_c3 AFTER UPDATE ON cr_crew WHEN NEW.rnk IS NOT OLD.rnk ${PD_RVB}`];
const PD_ROSTER = `SELECT u.id FROM users u JOIN hr_emp e ON e.uid=u.id WHERE e.job IN ('fc','cc') AND (u.bot=0 OR u.demo IN (1,2)) AND (u.del=0 OR e.leave_d>=?)`;   /* 계산 대상 명단(crew 조건과 같음) */
const PD_LIM = 100, pdFxOut = v => { const o = jp(v, {}) || {}; delete o._d; delete o._cfg; return o; }; let PD_TBL = 0; async function pdTbl(db) { if (PD_TBL) return; await db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS pd_month(ym TEXT, uid TEXT, data TEXT, tot TEXT DEFAULT '{}', n INTEGER DEFAULT 0, warn INTEGER DEFAULT 0, plan INTEGER DEFAULT 0, adj REAL DEFAULT 0, why TEXT DEFAULT '', adj_by TEXT DEFAULT '', t INTEGER, PRIMARY KEY(ym, uid))`), db.prepare(`CREATE TABLE IF NOT EXISTS pd_close(ym TEXT PRIMARY KEY, st TEXT, fx TEXT DEFAULT '{}', by_uid TEXT, t INTEGER, ct INTEGER DEFAULT 0)`), db.prepare(`CREATE TABLE IF NOT EXISTS pd_item(id TEXT PRIMARY KEY, ym TEXT, uid TEXT, kind TEXT, amt REAL, memo TEXT DEFAULT '', src TEXT DEFAULT '', by_uid TEXT, t INTEGER)`), db.prepare(`CREATE INDEX IF NOT EXISTS pd_item_ym ON pd_item(ym, uid)`), db.prepare(`CREATE TABLE IF NOT EXISTS pd_obj(id TEXT PRIMARY KEY, ym TEXT, uid TEXT, msg TEXT, st TEXT DEFAULT 'open', ans TEXT DEFAULT '', ans_by TEXT DEFAULT '', t INTEGER, at INTEGER DEFAULT 0)`), db.prepare(`CREATE INDEX IF NOT EXISTS pd_obj_ym ON pd_obj(ym, uid)`)]);   /* 3.72.0 퍼듐 2단계: 선지급 · 차액(pd_item, 계산과 따로 보관) · 이의 신청(pd_obj) */ for (const [tb, col, ty] of [['pd_month', 'land', `TEXT DEFAULT ''`], ['pd_month', 'oth', `TEXT DEFAULT ''`], ['pd_close', 'g', 'INTEGER DEFAULT 0'], ['pd_close', 'n', 'INTEGER DEFAULT 0'], ['pd_close', 'rv', 'INTEGER']]) { try { await db.prepare(`SELECT ${col} FROM ${tb} LIMIT 0`).run(); } catch (e0) { await db.prepare(`ALTER TABLE ${tb} ADD COLUMN ${col} ${ty}`).run(); } } await db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS pd_rv(k INTEGER PRIMARY KEY, n INTEGER DEFAULT 0)`), db.prepare(`INSERT OR IGNORE INTO pd_rv(k, n) VALUES(1, 0)`), db.prepare(`INSERT OR IGNORE INTO pd_rv(k, n) VALUES(2, 0)`)].concat(PD_RV_TRG.map(x => db.prepare(x)))); PD_TBL = 1; }   /* W535-01 · 02: 승무원 명단 판(pd_rv) — 직군 · 기지 · 퇴직 · 직급 · 직책이 바뀌면 같은 트랜잭션에서 +1 */   /* W533-05: 칸이 있는지 먼저 보고, 추가가 실패하면 완료 표시를 남기지 않음(다음 요청에서 다시) */   // 3.69.0 이착륙 칸 · W532-03 계산 세대(g) · 인원(n)   // 3.69.0 이착륙 수당 칸
const pdSet = async (db, k, d) => { const r = await db.prepare(`SELECT v FROM settings WHERE k=?`).bind(k).first(); const v = r ? jp(r.v, null) : null; return v == null ? d : v; };
const PD_YM = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || '');
function pdCfgClean(o) { if (!o || typeof o !== 'object' || Array.isArray(o) || JSON.stringify(o).length > 4000) return null; const D = PDR.DEFAULT, c = {};
  for (const k of Object.keys(o)) if (D[k] === undefined) return null;
  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (o.how != null) { if (!PDR.HOW[o.how]) return null; c.how = o.how; } if (o.basis != null) { if (!['stay', 'tafb'].includes(o.basis)) return null; c.basis = o.basis; }
  for (const [k, lo, hi] of [['on', 0, 240], ['off', 0, 240], ['minH', 0, 24], ['qtI', 0, 1000], ['qtD', 0, 1000]]) if (o[k] != null) { if (!num(o[k], lo, hi)) return null; c[k] = o[k]; }
  if (o.dom != null) { if (!['rate', 'none'].includes(o.dom)) return null; c.dom = o.dom; } if (o.dh != null) { if (!['same', 'skip'].includes(o.dh)) return null; c.dh = o.dh; }
  for (const k of ['bk', 'ntKR', 'ntJP']) if (o[k] != null) { if (![0, 1].includes(o[k])) return null; c[k] = o[k]; }
  if (o.meal != null) { if (!Array.isArray(o.meal) || o.meal.length !== 3 || !o.meal.every(v => num(v, 0, 100)) || o.meal.reduce((a, v) => a + v, 0) !== 100) return null; c.meal = o.meal; }
  if (o.mealT != null) { if (!Array.isArray(o.mealT) || o.mealT.length !== 3 || !o.mealT.every(x => Array.isArray(x) && x.length === 2 && num(x[0], 0, 24) && num(x[1], 0, 24) && x[1] > x[0])) return null; c.mealT = o.mealT; }
  if (o.tiers != null) { if (!Array.isArray(o.tiers) || !o.tiers.length || o.tiers.length > 6 || !o.tiers.every((x, i, A) => Array.isArray(x) && x.length === 2 && num(x[0], 0.5, 24) && num(x[1], 0, 100) && (!i || x[0] > A[i - 1][0])) || o.tiers[o.tiers.length - 1][0] !== 24) return null; c.tiers = o.tiers; }
  if (o.ref != null) { if (typeof o.ref !== 'string' || o.ref.length > 80) return null; c.ref = o.ref.trim(); }
  if (o.fxd != null) { if (!['first', 'end'].includes(o.fxd)) return null; c.fxd = o.fxd; }
  if (o.land != null) { const L = o.land; if (!L || typeof L !== 'object' || Array.isArray(L)) return null; const d = {}; for (const k of Object.keys(L)) if (PDR.DEFAULT.land[k] === undefined) return null;
    for (const k of ['on', 'nt']) if (L[k] != null) { if (![0, 1].includes(L[k])) return null; d[k] = L[k]; } if (L.cur != null) { if (!/^[A-Z]{3}$/.test(String(L.cur))) return null; d.cur = L.cur; }
    for (const k of Object.keys(PDR.RANK)) if (L[k] != null) { if (!num(L[k], 0, 1e7)) return null; d[k] = L[k]; } c.land = d; }
  if (o.oth != null) { const T = o.oth, D0 = PDR.DEFAULT.oth; if (!T || typeof T !== 'object' || Array.isArray(T)) return null; const d = {}; for (const k of Object.keys(T)) if (D0[k] === undefined) return null;   /* 3.94.0 기타 승무 수당 */
    for (const k of ['on', 'law']) if (T[k] != null) { if (![0, 1].includes(T[k])) return null; d[k] = T[k]; } if (T.abr != null) { if (!['ratio', 'full', 'off'].includes(T.abr)) return null; d.abr = T.abr; } if (T.erl != null) { if (!Number.isInteger(T.erl) || T.erl < 0 || T.erl > 9) return null; d.erl = T.erl; }
    for (const ct of ['KR', 'JP']) if (T[ct] != null) { const X = T[ct], y = {}; if (!X || typeof X !== 'object' || Array.isArray(X)) return null; for (const k of Object.keys(X)) { if (k === 'cur') { if (X.cur !== D0[ct].cur) return null; y.cur = X.cur; continue; } if (!PDR.OTK.includes(k) || !Array.isArray(X[k]) || X[k].length !== 2 || !X[k].every(v => num(v, 0, ct === 'KR' ? 1e7 : 1e6))) return null; y[k] = X[k]; } d[ct] = y; }
    c.oth = d; }
  return c; }
async function pdApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), G = await aclOf(db, u, 'pay'), adm = aclAll(G, 3), see = aclTop(G).lvl >= 2; await pdTbl(db);
  const cfg = async () => PDR.cfgOf(await pdSet(db, 'pd_cfg', {})), rates = async () => { const r = await pdSet(db, 'pd_rates', []); return Array.isArray(r) ? r : []; };
  const closeOf = async ym => await db.prepare(`SELECT * FROM pd_close WHERE ym=?`).bind(ym).first();
  /* W536-03: 지금 승무원 명단 + 그달 내역이 있는 직원(직군이 바뀌었거나 퇴직해도 확정 당시 행을 보여 줌, 열람 권한은 지금 소속 기준) */
  const pdWho = async ids => { const C = await crew(), H = new Set(C.map(x => x.id)), miss = [...new Set(ids)].filter(id => id && !H.has(id)); if (miss.length) { ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, u.del, COALESCE(e.job, '') AS job, e.base, e.leave_d, c.rnk FROM users u LEFT JOIN hr_emp e ON e.uid=u.id LEFT JOIN cr_crew c ON c.uid=u.id WHERE u.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(miss)).all()).results || []).forEach(x => C.push(Object.assign(x, { gone: 1 }))); } return C; };
  const crew = async () => ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, u.del, e.job, e.base, e.leave_d, c.rnk FROM users u JOIN hr_emp e ON e.uid=u.id LEFT JOIN cr_crew c ON c.uid=u.id WHERE e.job IN ('fc','cc') AND (u.bot=0 OR u.demo IN (1,2))`).all()).results || []);
  if (p[1] === 'cfg' && m === 'GET') { if (!see) return NF(); return J({ ok: true, cfg: await cfg(), rates: await rates(), how: PDR.HOW, can: adm ? 1 : 0 }); }
  if (p[1] === 'cfg' && m === 'POST') { if (!adm) return NF(); const c = pdCfgClean(b.cfg); if (!c) return E('계산 규칙 값을 확인해 주세요. 식사별 비율 합계는 100%, 일당 구간의 마지막은 24시간, 수당 단가는 0 이상이어야 합니다.');
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('pd_cfg', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify(c), t), db.prepare(`UPDATE pd_rv SET n=n+1 WHERE k=2`), bump(db)]);   /* W536-01: 규칙 · 기준표 판(k=2)을 같은 묶음에서 +1 */ await audit(R, 'pd_cfg', c.how || ''); return J({ ok: true }); }
  if (p[1] === 'rates' && m === 'POST') { if (!adm) return NF(); const L = Array.isArray(b.rows) ? b.rows : null; if (!L) return E('요율 표가 비어 있습니다.'); if (L.length > 600) return E('요율은 600줄까지 저장할 수 있습니다.', 413);
    const out = [], seen = new Set(); for (const x0 of L) { const x = { k: str(x0 && x0.k, 20) || rid('pr'), nm: str(x0 && x0.nm, 30), area: str(x0 && x0.area, 20), iata: String((x0 && x0.iata) || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean).join(','), cur: String((x0 && x0.cur) || 'USD').toUpperCase(), fc: x0 && x0.fc, cc: x0 && x0.cc, r: x0 && x0.r && typeof x0.r === 'object' && !Array.isArray(x0.r) && Object.keys(x0.r).length ? x0.r : undefined, mp: x0 && Array.isArray(x0.mp) ? x0.mp : [x0 && x0.bk ? 1 : 0, 0, 0], memo: str(x0 && x0.memo, 200) || undefined, bk: 0, dom: x0 && x0.dom ? 1 : 0, tz: x0 && x0.tz != null ? x0.tz : 9, d0: typeof (x0 && x0.d0) === 'string' && x0.d0.length === 10 ? x0.d0 : '' };   // W532-18: 원문 그대로(자르지 않음)
      x.bk = x.mp && x.mp[0] ? 1 : 0; const er = PDR.rateErr(x); if (er) return E(er); if (!dOk(x.d0)) return E(`「${x.nm}」 적용 시작일이 올바르지 않습니다.`); for (const c of x.iata.split(',')) { const key = c + '|' + x.d0; if (seen.has(key)) return E(`${c} 공항은 같은 적용 시작일(${x.d0})에 두 번 넣을 수 없습니다.`); seen.add(key); } out.push(x); }
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('pd_rates', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify(out), t), db.prepare(`UPDATE pd_rv SET n=n+1 WHERE k=2`), bump(db)]); await audit(R, 'pd_rates', String(out.length)); return J({ ok: true, n: out.length }); }
  const ym = str(b.ym || q.get('ym'), 7); if (!PD_YM(ym)) return E('조회 월을 선택해 주세요(YYYY-MM).');
  const tz = await coTz(db), m0 = Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1, 1) - tz * 3600e3, m1 = Date.UTC(+ym.slice(0, 4), +ym.slice(5), 1) - tz * 3600e3;
  const one = (x, C, RT, D) => PDR.calc(D, { cfg: C, rates: RT, base: x.base || '', role: x.job, rank: x.rnk || (x.job === 'fc' ? (/기장/.test(x.ttl || '') && !/부기장/.test(x.ttl || '') ? 'CAP' : 'FO') : /사무장/.test(x.ttl || '') ? 'PUR' : 'CC'), m0, m1, tz });
  const dOf = d => ({ id: d.id, kind: d.kind, s: d.s, e: d.e, as: d.as_t || 0, ae: d.ae_t || 0, legs: jp(d.legs, []) || [] }), oneCut = (x, C, RT, L) => { const cut = x.leave_d && dOk(x.leave_d) ? Date.UTC(+x.leave_d.slice(0, 4), +x.leave_d.slice(5, 7) - 1, +x.leave_d.slice(8, 10) + 1) - tz * 3600e3 : 0; return one(x, C, RT, L.filter(d => !cut || d.s < cut).sort((a, c) => a.s - c.s)); };   /* W535-02: 퇴직일 다음 날부터 시작하는 근무는 빼고 계산 */
  const itemsOf = async (ids) => { const I = new Map(); if (!ids || ids.length) ((await db.prepare(`SELECT id, uid, kind, amt, memo, src, by_uid, t FROM pd_item WHERE ym=?${ids ? ` AND uid IN (${ids.map(() => '?').join(',')})` : ''} ORDER BY t`).bind(ym, ...(ids || [])).all()).results || []).forEach(x => (I.get(x.uid) || I.set(x.uid, []).get(x.uid)).push(x)); return I; };
  const itSum = L => { const o = { adv: 0, dif: 0 }; (L || []).forEach(x => { if (x.kind === 'adv') o.adv = PDR.r2(o.adv + x.amt); else o.dif = PDR.r2(o.dif + x.amt); }); return o; };
  const outRow = (x, r) => ({ gone: x.gone ? 1 : 0, uid: x.id, nm: x.nm, dept: x.dept || '', part: x.part || '', ttl: x.ttl || '', job: x.job, rnk: x.rnk || '', n: r ? r.n : 0, tot: r ? jp(r.tot, {}) : {}, land: r && r.land ? jp(r.land, null) : null, oth: r && r.oth ? jp(r.oth, null) : null, adj: r ? r.adj || 0 : 0, why: r ? r.why || '' : '', warn: r ? r.warn : 0, plan: r ? r.plan : 0 });
  if (p[1] === 'my' && m === 'GET') { const r = await db.prepare(`SELECT * FROM pd_month WHERE ym=? AND uid=?`).bind(ym, u.id).first(), c = await closeOf(ym); return J({ ok: true, ym, st: c && c.st === 'closed' ? 'closed' : r ? 'calc' : 'none', fx: c ? pdFxOut(c.fx) : {}, fxd: c ? jp(c.fx, {})._d || '' : '', row: r ? Object.assign(outRow({ id: u.id, nm: u.nm, dept: u.dept, job: '' }, r), { data: jp(r.data, {}) }) : null, items: ((await itemsOf([u.id])).get(u.id) || []).map(x => ({ id: x.id, kind: x.kind, amt: x.amt, memo: x.memo, src: x.src, t: x.t })), objs: ((await db.prepare(`SELECT id, msg, st, ans, t, at FROM pd_obj WHERE ym=? AND uid=? ORDER BY t`).bind(ym, u.id).all()).results || []) }); }
  if (p[1] === 'obj' && m === 'POST' && b.mine) { if (typeof b.msg !== 'string' || !b.msg.trim() || b.msg.length > 500) return E('이의 내용을 500자 이내로 입력해 주세요.'); if (!(await db.prepare(`SELECT 1 FROM pd_month WHERE ym=? AND uid=? UNION SELECT 1 FROM pd_item WHERE ym=? AND uid=?`).bind(ym, u.id, ym, u.id).first())) return E('이번 달 퍼듐 내역이 없습니다.', 409);   /* 3.72.0 승무원 본인 이의 신청 — 달마다 10건까지 */
    const id = rid('po'); try { await db.batch([crGuard(db, `(SELECT COUNT(*) FROM pd_obj WHERE ym=? AND uid=?) < 10`, ym, u.id), db.prepare(`INSERT INTO pd_obj(id, ym, uid, msg, st, t) VALUES(?,?,?,?,'open',?)`).bind(id, ym, u.id, b.msg.trim(), t), bump(db)]); } catch (e) { if (crRace(e)) return E('이 달 이의 신청은 10건까지입니다.', 409); throw e; } await audit(R, 'pd_obj', `${ym} ${id}`); return J({ ok: true, id }); }
  if (!see) return NF();
  if (p[1] === 'month' && m === 'GET') { const I = await itemsOf(), OB = (await db.prepare(`SELECT id, uid, msg, st, t FROM pd_obj WHERE ym=? ORDER BY t`).bind(ym).all()).results || [], C = await pdWho([...((await db.prepare(`SELECT uid FROM pd_month WHERE ym=?`).bind(ym).all()).results || []).map(x => x.uid), ...I.keys(), ...OB.map(x => x.uid)]), M = new Map(((await db.prepare(`SELECT ym, uid, tot, n, warn, plan, adj, why, land, oth FROM pd_month WHERE ym=?`).bind(ym).all()).results || []).map(x => [x.uid, x])), c = await closeOf(ym), lsum = {};
    const oc = new Map(); OB.forEach(x => { if (x.st === 'open') oc.set(x.uid, (oc.get(x.uid) || 0) + 1); });
    const rows = C.filter(x => (M.has(x.id) || I.has(x.id) || oc.has(x.id)) && aclCan(G, u, 2, x)).map(x => Object.assign(outRow(x, M.get(x.id)), itSum(I.get(x.id)), { obj: oc.get(x.id) || 0 })).sort((a, b) => (a.dept + a.nm).localeCompare(b.dept + b.nm, 'ko'));
    const sum = {}; const isum = { adv: 0, dif: 0 }; rows.forEach(x => { isum.adv = PDR.r2(isum.adv + x.adv); isum.dif = PDR.r2(isum.dif + x.dif); for (const [k, v] of Object.entries(x.tot)) sum[k] = PDR.r2((sum[k] || 0) + v); if (x.adj) sum.USD = PDR.r2((sum.USD || 0) + x.adj); if (x.land) lsum[x.land.cur] = { n: ((lsum[x.land.cur] || {}).n || 0) + x.land.n, amt: PDR.r2(((lsum[x.land.cur] || {}).amt || 0) + x.land.amt) }; });
    const calcT = ((await db.prepare(`SELECT MAX(t) AS t FROM pd_month WHERE ym=?`).bind(ym).first()) || {}).t || 0;
    return J({ ok: true, ym, st: c ? c.st : 'open', g: c ? c.g || 0 : 0, fx: c ? pdFxOut(c.fx) : {}, fxd: c ? jp(c.fx, {})._d || '' : '', closeBy: c ? c.by_uid : '', closeT: c ? c.t : 0, calcT, rows: rows.slice(0, 3000), total: rows.length, sum, lsum, isum, objs: (() => { const V = new Map(rows.map(x => [x.uid, x.nm])); return OB.filter(x => x.st === 'open' && V.has(x.uid)).slice(0, 100).map(x => ({ id: x.id, uid: x.uid, nm: V.get(x.uid), msg: x.msg, t: x.t })); })(), objN: rows.reduce((a, x) => a + x.obj, 0), warnN: rows.filter(x => x.warn).length, planN: rows.filter(x => x.plan).length, can: { calc: adm ? 1 : 0, close: adm ? 1 : 0 } }); }
  if (p[1] === 'person' && m === 'GET') { const id = str(q.get('uid'), 40), x = (await pdWho([id])).find(y => y.id === id); if (!x || !aclCan(G, u, 2, x)) return NF(); const r = await db.prepare(`SELECT * FROM pd_month WHERE ym=? AND uid=?`).bind(ym, id).first(); const L = (await itemsOf([id])).get(id) || []; return J({ ok: true, ym, row: Object.assign(outRow(x, r), itSum(L), { data: r ? jp(r.data, {}) : { rows: [] } }), items: L.map(y => ({ id: y.id, kind: y.kind, amt: y.amt, memo: y.memo, src: y.src, t: y.t })), objs: (await db.prepare(`SELECT id, msg, st, ans, ans_by, t, at FROM pd_obj WHERE ym=? AND uid=? ORDER BY t`).bind(ym, id).all()).results || [] }); }
  /* 3.72.0 확정 뒤 차액: 한 사람을 지금 스케줄 · 기준표로 다시 계산해 저장된 금액과 비교(저장하지 않음). 확정된 달은 그 달 환율로 USD 차액 */
  if (p[1] === 'peek' && m === 'GET') { if (!adm) return NF(); const id = str(q.get('uid'), 40), x = (await pdWho([id])).find(y => y.id === id); if (!x) return NF(); const RT = await rates(); if (!RT.length) return E('퍼듐 기준표가 비어 있습니다.', 409);
    const r = await db.prepare(`SELECT tot, land, oth FROM pd_month WHERE ym=? AND uid=?`).bind(ym, id).first(), c = await closeOf(ym), D = ((await db.prepare(`SELECT id, kind, s, e, as_t, ae_t, legs FROM wk_duties WHERE uid=? AND src='crew' AND st IN ('pub','done') AND s < ? AND e > ?`).bind(id, m1 + 11 * 864e5, m0 - 11 * 864e5).all()).results || []).map(dOf), N = oneCut(x, await cfg(), RT, D);
    const old = { tot: r ? jp(r.tot, {}) : {}, land: r && r.land ? jp(r.land, null) : null }, nw = { tot: N.tot || {}, land: N.land || null }, fx = c && c.st === 'closed' ? jp(c.fx, {}) : null, d = {};
    for (const k of new Set([...Object.keys(old.tot), ...Object.keys(nw.tot)])) { const v = PDR.r2((nw.tot[k] || 0) - (old.tot[k] || 0)); if (v) d[k] = v; } if (old.land && old.land.cur && old.land.amt) d[old.land.cur] = PDR.r2((d[old.land.cur] || 0) - old.land.amt); if (nw.land && nw.land.cur && nw.land.amt) d[nw.land.cur] = PDR.r2((d[nw.land.cur] || 0) + nw.land.amt); for (const k of Object.keys(d)) if (!d[k]) delete d[k];   /* W537-01: 확정 금액은 원래 통화로 빼고 새 금액은 새 통화로 더함 */
    let usd = 0; for (const [k, v] of Object.entries(d)) { const f = k === 'USD' ? 1 : fx && fx[k] ? fx[k].USD : null; if (f == null) { usd = null; break; } usd += v * f; }
    const carried = ((await db.prepare(`SELECT COALESCE(SUM(amt), 0) AS a FROM pd_item WHERE uid=? AND kind='diff' AND src=?`).bind(id, ym).first()) || {}).a || 0;   /* W537-02: 이 달에서 이미 넘긴 차액 */
    /* W540-05: 기타 승무수당 · 야간 건수도 비교 — 이 수당은 급여 통화(원 · 엔)로 지급되므로 USD 차액이 아니라 급여 정정으로 */
    const oO = r && r.oth ? jp(r.oth, null) : null, oN = N.oth || null, CF0 = await cfg(), SN = fx && fx._cfg ? fx._cfg : null, CF = SN ? Object.assign({}, CF0, { oth: SN.oth || CF0.oth }) : CF0,   /* W541-02 확정된 달은 확정 당시 단가로 비교 */ pe = await db.prepare(`SELECT data FROM pay_emp WHERE uid=? AND ym<=? ORDER BY ym DESC LIMIT 1`).bind(id, ym).first(), cty = ((pe ? jp(pe.data, {}) : {}) || {}).cty === 'JP' ? 'JP' : 'KR';
    const oc = {}; for (const k of PDR.OTK.concat(['ngtJ', 'nmK', 'nmJ', 'bI', 'bT'])) { const a1 = (oO || {})[k] || 0, b1 = (oN || {})[k] || 0; if (a1 !== b1) oc[k] = [a1, b1]; }
    const pa = x => { const P2 = x ? PDR.othPay(x, CF.oth, cty) : null; return P2 ? P2.items.reduce((s2, it) => s2 + it.amt, 0) : 0; }, OP0 = oO ? PDR.othPay(oO, CF.oth, cty) : null, OP1 = oN ? PDR.othPay(oN, CF.oth, cty) : null;
    const paNow = x => { const P2 = x ? PDR.othPay(x, CF0.oth, cty) : null; return P2 ? P2.items.reduce((s2, it) => s2 + it.amt, 0) : 0; }, rate = SN ? paNow(oN) - pa(oN) : 0;   /* 확정 뒤 단가를 바꿨으면 그 소급분은 따로 */
    const oth = Object.keys(oc).length || rate ? { cty, cur: cty === 'JP' ? 'JPY' : 'KRW', chg: oc, amt0: pa(oO), amt1: pa(oN), d: pa(oN) - pa(oO), nm0: OP0 ? OP0.nightMin : 0, nm1: OP1 ? OP1.nightMin : 0, base: SN ? 'close' : 'now', rate } : null;
    return J({ ok: true, ym, st: c ? c.st : 'open', old, now: nw, rows: N.rows, diff: d, dUsd: usd == null ? null : PDR.r2(usd), carried: PDR.r2(carried), oth }); }
  if (m !== 'POST') return NF(); const cl = await closeOf(ym);
  /* W533-01 · 02 · W532-03 · 04: 계산을 여러 요청으로 — start(세대 · 인원) → part(100명씩 임시 달 ym#세대에, 근무는 여러 명 함께 조회) → fin(한 묶음에서 바꿔 끼움) · drop(내 임시 줄 지움).
     임시 키는 요청마다 다르고 다른 계산의 줄은 지우지 않음(30분 지난 것만 정리). 마무리 때 부분 표시(~p:번호)의 개수 · 인원 합계와 실제 줄 수를 대조 */
  /* 3.72.0 선지급(adv, 급여에서 공제) · 지난달 차액(diff, ±) — USD, 확정 전 달에만, 계산(바꿔 끼우기)과 따로 보관 */
  if (p[1] === 'item') { if (!adm) return NF(); if (b.del != null) { const id = str(b.del, 40); try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `EXISTS (SELECT 1 FROM pd_item WHERE id=? AND ym=?)`, id, ym), db.prepare(`DELETE FROM pd_item WHERE id=? AND ym=?`).bind(id, ym), bump(db)]); } catch (e) { if (crRace(e)) return E('확정된 달이거나 이미 지워진 항목입니다.', 409); throw e; } await audit(R, 'pd_item_del', `${ym} ${id}`); return J({ ok: true }); }
    const uid = str(b.uid, 40), x = (await pdWho([uid])).find(y => y.id === uid); if (!x) return E('직원을 찾을 수 없습니다.'); const kind = b.kind, a = b.amt; if (!['adv', 'diff'].includes(kind)) return E('항목 종류가 올바르지 않습니다.');
    const srcPre = kind === 'diff' && b.src != null && b.src !== ''; if (srcPre && b.total == null) return E('차액을 이월할 때는 총액이 필요합니다. 화면을 새로 고친 뒤 다시 시도해 주세요.');   /* W537-02: 옛 형식(amt만)으로는 중복 이월이 생김 */
    if (!srcPre && (typeof a !== 'number' || !Number.isFinite(a) || !a || Math.abs(a) > 1e6 || Math.abs(a * 100 - Math.round(a * 100)) > 1e-6 || (kind === 'adv' && a < 0))) return E(kind === 'adv' ? '선지급 금액은 0보다 큰 USD 금액(소수 둘째 자리까지)으로 입력해 주세요.' : '차액은 0이 아닌 USD 금액(소수 둘째 자리까지, 빼려면 -)으로 입력해 주세요.');
    if (b.memo != null && (typeof b.memo !== 'string' || b.memo.length > 100)) return E('메모는 100자 이내로 입력해 주세요.'); const src = kind === 'diff' && b.src != null && b.src !== '' ? String(b.src) : ''; if (src && !(PD_YM(src) && src < ym)) return E('차액의 원래 귀속 월이 올바르지 않습니다.');
    if (src && b.total != null) { const T = b.total; if (typeof T !== 'number' || !Number.isFinite(T) || Math.abs(T) > 1e6 || Math.abs(T * 100 - Math.round(T * 100)) > 1e-6) return E('차액 합계가 올바르지 않습니다.');   /* W537-02: 확정 뒤 차액은 (사람 · 원래 달)마다 「총액」으로 — 같은 일을 다시 해도 이미 넘긴 몫만큼 빼서 한 번만 */
      const other = ((await db.prepare(`SELECT COALESCE(SUM(amt), 0) AS a FROM pd_item WHERE uid=? AND kind='diff' AND src=? AND ym<>?`).bind(uid, src, ym).first()) || {}).a || 0, amt = Math.round((T - other) * 100) / 100, cur = await db.prepare(`SELECT id FROM pd_item WHERE uid=? AND kind='diff' AND src=? AND ym=?`).bind(uid, src, ym).first(), id2 = cur ? cur.id : rid('pi');
      try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `COALESCE((SELECT SUM(amt) FROM pd_item WHERE uid=? AND kind='diff' AND src=? AND ym<>?), 0)=?`, uid, src, ym, other), db.prepare(`DELETE FROM pd_item WHERE uid=? AND kind='diff' AND src=? AND ym=?`).bind(uid, src, ym)].concat(amt ? [db.prepare(`INSERT INTO pd_item(id, ym, uid, kind, amt, memo, src, by_uid, t) VALUES(?,?,?,'diff',?,?,?,?,?)`).bind(id2, ym, uid, amt, (b.memo || '').trim(), src, u.id, t)] : [], [bump(db)])); }
      catch (e) { if (crRace(e)) return E(`${ym}은 확정된 달이거나 그 사이 차액이 바뀌었습니다. 다시 계산해 보기부터 해 주세요.`, 409); throw e; } await audit(R, 'pd_item', `${ym} ${uid} diff ${src} 총 ${T} → ${amt}`); return J({ ok: true, id: amt ? id2 : '', amt, other: PDR.r2(other) }); }
    const id = rid('pi'); try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `(SELECT COUNT(*) FROM pd_item WHERE ym=? AND uid=?) < 20`, ym, uid), db.prepare(`INSERT INTO pd_item(id, ym, uid, kind, amt, memo, src, by_uid, t) VALUES(?,?,?,?,?,?,?,?,?)`).bind(id, ym, uid, kind, Math.round(a * 100) / 100, (b.memo || '').trim(), src, u.id, t), bump(db)]); }
    catch (e) { if (crRace(e)) return E(`${ym}은 확정된 달이거나 한 사람에 20건을 넘었습니다.${src ? ' 차액은 확정 전 달에만 넣을 수 있습니다.' : ''}`, 409); throw e; } await audit(R, 'pd_item', `${ym} ${uid} ${kind} ${a}`); return J({ ok: true, id }); }
  if (p[1] === 'obj') { if (!adm) return NF(); const id = str(b.id, 40), st = b.st === 'open' ? 'open' : 'done'; if (typeof b.ans !== 'string' || b.ans.length > 500 || (st === 'done' && !b.ans.trim())) return E('답변을 500자 이내로 입력해 주세요.');   /* 3.72.0 이의 신청 답변 · 처리 */
    const x = await db.prepare(`UPDATE pd_obj SET ans=?, st=?, ans_by=?, at=? WHERE id=? AND ym=?`).bind(b.ans.trim(), st, u.id, t, id, ym).run(); if (!x.meta.changes) return E('이의 신청을 찾을 수 없습니다.', 404); await bump(db).run(); await audit(R, 'pd_obj_ans', `${ym} ${id} ${st}`);
    if (b.ans.trim()) { const o = await db.prepare(`SELECT uid, msg FROM pd_obj WHERE id=?`).bind(id).first(); if (o) await crNote(R, [{ uid: o.uid, k: 'pay', ttl: `[퍼듐 이의 신청] ${ym} ${st === 'done' ? '처리 완료' : '답변'}`, ln: [`신청: ${String(o.msg).slice(0, 60)}`, `답변: ${b.ans.trim().slice(0, 100)}`, '내 정보 → 퍼듐에서 확인할 수 있습니다.'] }]); }   /* 3.77.1: 답변을 Garrula 알림으로 */
    return J({ ok: true }); }
  if (p[1] === 'calc' && b.step === 'drop') { if (!adm) return NF(); const gen = b.gen; if (typeof gen !== 'string' || !/^\d{13}-[a-z0-9]{6}$/.test(gen)) return E('계산 번호가 올바르지 않습니다.'); await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(ym + '#' + gen).run(); return J({ ok: true }); }   /* W534-03: 확정된 뒤에도 내 임시 줄은 지울 수 있음 */
  if (p[1] === 'calc') { if (!adm) return NF(); const gen0 = typeof b.gen === 'string' && /^\d{13}-[a-z0-9]{6}$/.test(b.gen) ? b.gen : '', dropMine = async () => { if (gen0) await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(ym + '#' + gen0).run(); };
    if (cl && cl.st === 'closed') { await dropMine(); return E('확정된 달입니다. 「확정 취소」 후 다시 계산해 주세요.', 409); }
    const ver = async () => { const o = {}; (((await db.prepare(`SELECT k, u FROM settings WHERE k IN ('pd_cfg', 'pd_rates')`).all()).results) || []).forEach(x => o[x.k] = x.u || 0); const V = {}; (((await db.prepare(`SELECT k, n FROM pd_rv WHERE k IN (1, 2)`).all()).results) || []).forEach(x => V[x.k] = x.n || 0); return { cu: o.pd_cfg || 0, ru: o.pd_rates || 0, rv: V[1] || 0, sv: V[2] || 0 }; }, S0 = await ver();   /* W535-03: 저장 시각 · 명단 판을 값보다 먼저 읽음(그 뒤 바뀌면 다음 대조에서 잡힘) */
    const C = await cfg(), RT = await rates(); if (!RT.length) { await dropMine(); return E('퍼듐 기준표가 비어 있습니다. 기준표에 도시별 요율을 먼저 등록해 주세요.', 409); }   /* W535-05: 내 임시 줄 정리 */
    const LIM = PD_LIM, P = (await crew()).filter(x => !x.del || (x.leave_d && x.leave_d >= ym + '-01')).sort((a, c) => a.id < c.id ? -1 : a.id > c.id ? 1 : 0), parts = Math.max(1, Math.ceil(P.length / LIM)), step = b.step == null ? '' : String(b.step);
    const snap = async () => Object.assign(await ver(), { sig: pdSig(P) });   /* W534-01 · 02: 시작 때의 기준표 · 계산 규칙(저장 시각) · 승무원 명단(직군 · 기지 · 직급 · 직책) */
    const snapOk = async gen => { const m = await db.prepare(`SELECT data FROM pd_month WHERE ym=? AND uid='~s'`).bind(syOf(gen)).first(), a = m ? jp(m.data, null) : null, c = await snap(); return a && a.cu === c.cu && a.ru === c.ru && a.rv === c.rv && (a.sv || 0) === c.sv && a.sig === c.sig ? a : null; };
    const SNAP_ERR = '계산하는 동안 퍼듐 기준표 · 계산 규칙 · 승무원 명단이 바뀌었습니다. 다시 「계산」해 주세요.';
    const genOk = g => typeof g === 'string' && /^\d{13}-[a-z0-9]{6}$/.test(g) && t - +g.slice(0, 13) < 30 * 60e3, syOf = g => ym + '#' + g;
    const part = async (gen, off) => { const S = P.slice(off, off + LIM), D = new Map(); let w = 0, pl = 0, n = 0;
      for (let i = 0; i < S.length; i += 90) { const ids = S.slice(i, i + 90).map(x => x.id); ((await db.prepare(`SELECT uid, id, kind, s, e, as_t, ae_t, legs FROM wk_duties WHERE uid IN (${ids.map(() => '?').join(',')}) AND src='crew' AND st IN ('pub','done') AND s < ? AND e > ?`).bind(...ids, m1 + 11 * 864e5, m0 - 11 * 864e5).all()).results || []).forEach(d => (D.get(d.uid) || D.set(d.uid, []).get(d.uid)).push(dOf(d))); }   /* W532-06: 다음 달 10일 안의 출발까지 */
      const V = []; for (const x of S) { const r = oneCut(x, C, RT, D.get(x.id) || []); if (!r.rows.length && !r.land && !r.oth) continue; const wn = r.rows.filter(y => y.warn).length, pn = r.rows.filter(y => !y.act).length + (r.land ? r.land.plan || 0 : 0); n++; if (wn) w++; if (pn) pl++;   /* W533-07: 착륙 계획분도 계획 표시 */
        V.push([syOf(gen), x.id, JSON.stringify({ rows: r.rows, how: C.how, basis: C.basis, land: r.land }), JSON.stringify(r.tot), r.rows.length, wn, pn, 0, '', '', t, r.land ? JSON.stringify(r.land) : '', r.oth ? JSON.stringify(r.oth) : '']); }
      V.push([syOf(gen), '~p:' + off, '{}', '{}', n, w, pl, 0, '', '', t, '', '']); const st = [];
      for (let i = 0; i < V.length; i += 7) { const G = V.slice(i, i + 7); st.push(db.prepare(`INSERT OR REPLACE INTO pd_month(ym, uid, data, tot, n, warn, plan, adj, why, adj_by, t, land, oth) VALUES ${G.map(() => '(?,?,?,?,?,?,?,?,?,?,?,?,?)').join(',')}`).bind(...G.flat())); }
      try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed') AND EXISTS (SELECT 1 FROM pd_month WHERE ym=? AND uid='~s')`, ym, syOf(gen))].concat(st)); }   /* W535-04: 그 사이 확정 · 정리된 계산은 쓰지 않음 */
      catch (e) { if (crRace(e)) { await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(syOf(gen)).run(); const x = new Error('PD_GONE'); x.pdGone = 1; throw x; } throw e; } return { n, w, pl }; };
    const fin = async (gen, g0) => { const sy = syOf(gen), A0 = await snapOk(gen), DA = A0 ? (((await db.prepare(`SELECT o.uid, o.adj, w.nm FROM pd_month o LEFT JOIN users w ON w.id=o.uid WHERE o.ym=? AND o.adj<>0 AND o.uid NOT IN (${PD_ROSTER})`).bind(ym, ym + '-01').all()).results) || []) : []; if (!A0) { await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(sy).run(); return E(SNAP_ERR, 409); }
      try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `COALESCE((SELECT g FROM pd_close WHERE ym=?), 0)=?`, ym, g0), crGuard(db, `COALESCE((SELECT u FROM settings WHERE k='pd_cfg'), 0)=? AND COALESCE((SELECT u FROM settings WHERE k='pd_rates'), 0)=? AND COALESCE((SELECT n FROM pd_rv WHERE k=1), 0)=? AND COALESCE((SELECT n FROM pd_rv WHERE k=2), 0)=?`, A0.cu, A0.ru, A0.rv, A0.sv || 0),   /* W535-01: 명단 판도 저장 묶음 안에서 */
        crGuard(db, `(SELECT COUNT(*) FROM pd_month WHERE ym=? AND uid LIKE '~p:%')=? AND (SELECT COUNT(*) FROM pd_month WHERE ym=? AND uid NOT LIKE '~%')=(SELECT COALESCE(SUM(n), 0) FROM pd_month WHERE ym=? AND uid LIKE '~p:%')`, sy, parts, sy, sy),
        db.prepare(`DELETE FROM pd_month WHERE ym=? AND uid LIKE '~%'`).bind(sy),
        db.prepare(`UPDATE pd_month SET adj=(SELECT o.adj FROM pd_month o WHERE o.ym=? AND o.uid=pd_month.uid), why=(SELECT o.why FROM pd_month o WHERE o.ym=? AND o.uid=pd_month.uid), adj_by=(SELECT o.adj_by FROM pd_month o WHERE o.ym=? AND o.uid=pd_month.uid) WHERE ym=? AND uid IN (SELECT uid FROM pd_month WHERE ym=?)`).bind(ym, ym, ym, sy, ym),   // 계산 중에 저장된 조정도 옮김
        db.prepare(`INSERT INTO pd_month(ym, uid, data, adj, why, adj_by, t) SELECT ?, uid, '{"rows":[]}', adj, why, adj_by, ? FROM pd_month WHERE ym=? AND adj<>0 AND uid NOT IN (SELECT uid FROM pd_month WHERE ym=?) AND uid IN (${PD_ROSTER})`).bind(sy, t, ym, sy, ym + '-01'),   /* W536-02: 명단에서 빠진 직원의 조정은 옮기지 않음(아래에서 알림) */
        db.prepare(`INSERT INTO pd_close(ym, st, fx, by_uid, t, ct, g, n, rv) VALUES(?, 'open', '{}', ?, ?, 0, ?, (SELECT COUNT(*) FROM pd_month WHERE ym=?), ?) ON CONFLICT(ym) DO UPDATE SET g=excluded.g, n=excluded.n, rv=excluded.rv`).bind(ym, u.id, t, +gen.slice(0, 13), sy, A0.rv),
        db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(ym), db.prepare(`UPDATE pd_month SET ym=? WHERE ym=?`).bind(ym, sy), bump(db)]); }
      catch (e) { await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(sy).run().catch(() => {}); if (crRace(e)) return E('그사이 확정되었거나 다른 계산이 먼저 끝났거나 직원 명단이 바뀌었습니다. 다시 「계산」해 주세요.', 409); throw e; }
      const A = await db.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN warn>0 THEN 1 ELSE 0 END) AS w, SUM(CASE WHEN plan>0 THEN 1 ELSE 0 END) AS pl FROM pd_month WHERE ym=?`).bind(ym).first() || {};
      await audit(R, 'pd_calc', `${ym} ${A.n || 0}${DA.length ? ' 명단 밖 조정 제외 ' + DA.length : ''}`); return J({ ok: true, n: A.n || 0, warn: A.w || 0, plan: A.pl || 0, dropAdj: DA.map(x => ({ uid: x.uid, nm: x.nm || '', adj: x.adj })) }); };
    const start = async () => { await db.prepare(`DELETE FROM pd_month WHERE ym LIKE ? AND CAST(substr(ym, 9, 13) AS INTEGER) < ?`).bind(ym + '#%', t - 30 * 60e3).run(); const gen = t + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'); await db.prepare(`INSERT INTO pd_month(ym, uid, data, t) VALUES(?, '~s', ?, ?)`).bind(syOf(gen), JSON.stringify(Object.assign({}, S0, { sig: pdSig(P) })), t).run(); return { gen, g0: cl ? cl.g || 0 : 0 }; };
    if (step === 'start') { const s0 = await start(); return J({ ok: true, gen: s0.gen, g0: s0.g0, total: P.length, lim: LIM, parts }); }
    if (step === 'part' || step === 'fin') { const gen = b.gen; if (!genOk(gen)) return E('계산 결과가 오래되었거나 올바르지 않습니다. 다시 「계산」해 주세요.', 409);
      if (step === 'part') { const off = b.off; if (!(await snapOk(gen))) { await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(syOf(gen)).run(); return E(SNAP_ERR, 409); }   /* W535-06: 명단 대조를 구간 검사보다 먼저 */
        if (!Number.isInteger(off) || off < 0 || off % LIM || off >= Math.max(P.length, 1)) return E('계산 구간이 올바르지 않습니다.'); let r; try { r = await part(gen, off); } catch (e) { if (e && e.pdGone) return E('그사이 확정되었거나 계산이 정리되었습니다. 다시 불러와 주세요.', 409); throw e; } return J({ ok: true, n: r.n, next: off + LIM < P.length ? off + LIM : -1 }); }
      if (!Number.isInteger(b.g0)) return E('계산 세대가 올바르지 않습니다.'); return await fin(gen, b.g0); }
    if (step) return E('계산 단계가 올바르지 않습니다.');
    if (P.length > PD_LIM * 3) return E(`승무원이 ${P.length}명이라 한 번에 계산하지 않습니다. 화면의 「계산」으로 나눠서 계산해 주세요.`, 413);   // 한 요청의 DB 호출 수를 작게(W533-01)
    const s0 = await start(); try { for (let off = 0; off < Math.max(P.length, 1); off += LIM) await part(s0.gen, off); } catch (e) { await db.prepare(`DELETE FROM pd_month WHERE ym=?`).bind(syOf(s0.gen)).run().catch(() => {}); if (e && e.pdGone) return E('그사이 확정되었습니다. 다시 불러와 주세요.', 409); throw e; }   // W532-03: 실패하면 내 임시 줄 정리
    return await fin(s0.gen, s0.g0); }
  if (p[1] === 'adj') { const id = str(b.uid, 40), x = (await crew()).find(y => y.id === id); if (!x || !aclCan(G, u, 3, x)) return NF(); if (cl && cl.st === 'closed') return E('확정된 달은 조정할 수 없습니다.', 409);
    const a = b.adj, why = str(b.why, 100); if (typeof a !== 'number' || !Number.isFinite(a) || Math.abs(a) > 100000 || PDR.r2(a) !== a) return E('조정 금액(USD)은 소수 둘째 자리까지 숫자로 입력해 주세요.'); if (a && !why) return E('조정 사유를 입력해 주세요.'); if (!Number.isInteger(b.g)) return E('계산 세대(g)가 없습니다. 화면을 다시 불러와 주세요.');
    try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `COALESCE((SELECT g FROM pd_close WHERE ym=?), 0)=?`, ym, b.g), /* W532-04: 본 계산 세대와 같을 때만 */ db.prepare(`INSERT INTO pd_month(ym, uid, data, adj, why, adj_by, t) VALUES(?,?,'{"rows":[]}',?,?,?,?) ON CONFLICT(ym, uid) DO UPDATE SET adj=excluded.adj, why=excluded.why, adj_by=excluded.adj_by`).bind(ym, id, a, a ? why : '', u.id, t), db.prepare(`UPDATE pd_close SET n=(SELECT COUNT(*) FROM pd_month WHERE ym=?) WHERE ym=? AND g>0`).bind(ym, ym), bump(db)]); } catch (e) { if (crRace(e)) return E('그사이 확정되었거나 다시 계산되었습니다. 다시 불러와 조정해 주세요.', 409); throw e; }   // W532-04
    await audit(R, 'pd_adj', `${ym} ${id} ${a}`); return J({ ok: true }); }
  if (p[1] === 'close') { if (!adm) return NF(); if (cl && cl.st === 'closed') return E('이미 확정된 달입니다.', 409); if (!Number.isInteger(b.g)) return E('계산 세대(g)가 없습니다. 화면을 다시 불러와 주세요.'); if ((cl ? cl.g || 0 : 0) !== b.g) return E('확인 창을 연 후 다시 계산되었습니다. 변경된 인원과 금액을 다시 확인해 주세요.', 409);   /* W536-04 */ const cnt = (await db.prepare(`SELECT COUNT(*) AS n FROM pd_month WHERE ym=?`).bind(ym).first()).n, itN = (await db.prepare(`SELECT COUNT(*) AS n FROM pd_item WHERE ym=?`).bind(ym).first()).n; if (!cl || !cl.g) return E('먼저 「계산」해 주세요.', 409); if (!cnt && !itN) return E('계산된 내역이 없습니다. 먼저 「계산」해 주세요.', 409);   /* W537-03: 비행이 없어도 선지급 · 차액만 있으면 확정 */ if (cl && cl.g && cl.n !== cnt) return E(`계산 인원(${cl.n}명)과 내역(${cnt}명)이 올바르지 않습니다. 다시 「계산」해 주세요.`, 409);   // W532-03
    { const pr = await db.prepare(`SELECT COUNT(*) AS n FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'draft'`).bind(ym).first().catch(() => ({ n: 0 })); if (pr && pr.n) return E('이 달 정기 급여가 이미 확정 요청 이후 단계라 퍼듐이 들어가지 않습니다. 급여 작업을 「작성 중」으로 되돌린 뒤 확정하거나, 다음 달 급여의 추가 지급으로 처리해 주세요.', 409); }   // 확정해도 급여에 안 들어가는 일을 막음
    const curs = new Set(['USD']); ((await db.prepare(`SELECT tot, land FROM pd_month WHERE ym=?`).bind(ym).all()).results || []).forEach(x => { Object.keys(jp(x.tot, {})).forEach(k => curs.add(k)); const L = x.land ? jp(x.land, null) : null; if (L && L.cur) curs.add(L.cur); });
    const fx = {}, F = b.fx && typeof b.fx === 'object' ? b.fx : {}; for (const c of curs) { const f = F[c] || {}; for (const to of ['KRW', 'JPY']) { const v = c === to ? 1 : f[to]; if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > 1e6) return E(`${c} → ${to === 'KRW' ? '원' : '엔'} 환율(월말 고시)을 입력해 주세요.`); (fx[c] = fx[c] || {})[to] = v; } if (c !== 'USD' && f.USD != null) { if (typeof f.USD !== 'number' || !Number.isFinite(f.USD) || f.USD <= 0) return E(`${c} → USD 환율이 올바르지 않습니다.`); fx[c].USD = f.USD; } }
    { const C0 = await cfg(); fx._cfg = { oth: C0.oth, ntKR: C0.ntKR, ntJP: C0.ntJP, lnt: C0.land.nt }; }   /* W540-21 확정 때의 수당 단가 · 비과세 설정을 함께 보관 — 확정 뒤 설정을 바꿔도 그달 급여는 확정 당시 기준 */
    try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed')`, ym), crGuard(db, `COALESCE((SELECT g FROM pd_close WHERE ym=?), 0)=?`, ym, b.g), crGuard(db, `(SELECT COUNT(*) FROM pd_month WHERE ym=?)=?`, ym, cnt), crGuard(db, `NOT EXISTS (SELECT 1 FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'draft')`, ym), /* W533-22 */ crGuard(db, `COALESCE((SELECT rv FROM pd_close WHERE ym=?), -1) IN (-1, COALESCE((SELECT n FROM pd_rv WHERE k=1), 0))`, ym), /* W535-01: 계산 뒤 승무원 명단이 바뀌었으면 확정 막음 */ db.prepare(`DELETE FROM pd_month WHERE ym LIKE ?`).bind(ym + '#%'), /* W534-03: 확정하면 그달 임시 줄 정리 */ db.prepare(`INSERT INTO pd_close(ym, st, fx, by_uid, t, ct) VALUES(?, 'closed', ?, ?, ?, ?) ON CONFLICT(ym) DO UPDATE SET st='closed', fx=excluded.fx, by_uid=excluded.by_uid, t=excluded.t, ct=excluded.ct`).bind(ym, JSON.stringify(Object.assign({}, fx, { _d: (await cfg()).fxd })), u.id, t, t)   /* W533-08: 확정 당시 환율 기준일 */, bump(db)]); } catch (e) { if (crRace(e)) return E('그사이 확정 · 계산 · 조정이 있었거나 승무원 명단(직군 · 기지 · 직급 · 퇴직)이 바뀌었습니다. 다시 「계산」한 뒤 확정해 주세요.', 409); throw e; }
    await audit(R, 'pd_close', ym); return J({ ok: true }); }
  if (p[1] === 'reopen') { if (!adm) return NF(); if (!cl || cl.st !== 'closed') return E('확정된 달이 아닙니다.', 409); const pr = await db.prepare(`SELECT COUNT(*) AS n FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'draft'`).bind(ym).first().catch(() => ({ n: 0 }));
    if (pr && pr.n) return E('이 달 급여가 확정 요청 이후 단계입니다. 급여 작업을 「작성 중」으로 되돌린 뒤 확정을 취소해 주세요(이미 지급한 달은 다음 달 조정으로 처리).', 409);
    try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'draft')`, ym), crGuard(db, `EXISTS (SELECT 1 FROM pd_close WHERE ym=? AND st='closed' AND ct=?)`, ym, cl.ct), db.prepare(`UPDATE pd_close SET st='open', by_uid=?, t=? WHERE ym=?`).bind(u.id, t, ym), bump(db)]); } catch (e) { if (crRace(e)) return E('그사이 이 달 급여가 확정 요청되었거나 퍼듐이 바뀌었습니다. 다시 불러와 주세요.', 409); throw e; }   /* W533-22 */
    await audit(R, 'pd_reopen', ym); return J({ ok: true }); }
  return NF();
}
/* 급여 계산용: 확정된 달의 사람별 체재비(급여 통화로 환산) → { uid: { amt, usd } } */
/* W533-22: 급여 상태를 바꾸는 같은 문장 안에서 퍼듐 확정 판을 다시 대조(계산 때 판이 있는 정기 급여만) */
const PAY_PDQ = `(pay_runs.kind<>'reg' OR json_extract(pay_runs.cfg, '$.pdv') IS NULL OR json_extract(pay_runs.cfg, '$.pdv')=COALESCE((SELECT CASE WHEN c.st='closed' THEN CAST(c.ct AS TEXT) ELSE '' END FROM pd_close c WHERE c.ym=pay_runs.ym), ''))`;
async function pdVer(db, ym) { await pdTbl(db); const c = await db.prepare(`SELECT st, ct FROM pd_close WHERE ym=?`).bind(ym).first(); return c && c.st === 'closed' ? String(c.ct || 0) : ''; }   // W532-01: 급여 계산 때의 퍼듐 확정 판
/* W532-02: 조회 오류를 「미확정」으로 삼키지 않음 — 오류면 급여 계산이 실패하고 기존 명세는 그대로 */
async function pdForPay(db, ym) { await pdTbl(db); const c = await db.prepare(`SELECT fx FROM pd_close WHERE ym=? AND st='closed'`).bind(ym).first(); if (!c) return null; const fx = jp(c.fx, {}), C0 = PDR.cfgOf(await pdSet(db, 'pd_cfg', {})), S0 = fx._cfg, C = S0 ? Object.assign({}, C0, { oth: S0.oth || C0.oth, ntKR: S0.ntKR, ntJP: S0.ntJP, land: Object.assign({}, C0.land, { nt: S0.lnt }) }) : C0, O = {}; delete fx._cfg;   /* W540-21 */
  const I = {}; ((await db.prepare(`SELECT uid, kind, amt FROM pd_item WHERE ym=?`).bind(ym).all()).results || []).forEach(x => { const o = I[x.uid] || (I[x.uid] = { adv: 0, dif: 0 }); if (x.kind === 'adv') o.adv = PDR.r2(o.adv + x.amt); else o.dif = PDR.r2(o.dif + x.amt); });
  ((await db.prepare(`SELECT uid, tot, adj, land, oth FROM pd_month WHERE ym=?`).bind(ym).all()).results || []).forEach(x => { const T = jp(x.tot, {}); if (x.adj) T.USD = PDR.r2((T.USD || 0) + x.adj); O[x.uid] = { T, fx, ntKR: C.ntKR, ntJP: C.ntJP, L: x.land ? jp(x.land, null) : null, lnt: C.land.nt, O: x.oth ? jp(x.oth, null) : null, OT: C.oth }; });
  for (const [uid, v] of Object.entries(I)) { const o = O[uid] || (O[uid] = { T: {}, fx, ntKR: C.ntKR, ntJP: C.ntJP, L: null, lnt: C.land.nt }); o.adv = v.adv; o.dif = v.dif; } return O; }   /* 3.72.0 선지급 · 차액(USD) */
const pdAmt = (o, cur) => { if (!o) return null; let a = 0; for (const [c, v] of Object.entries(o.T)) a += v * ((o.fx[c] || {})[cur] || 0); const k = (o.fx.USD || {})[cur] || 0; a = Math.round(a) + Math.round((o.dif || 0) * k); const neg = a < 0 ? -a : 0, adv = Math.round((o.adv || 0) * k); if (neg) a = 0;   /* 3.72.0 차액은 체재비에 더하고, 체재비보다 크게 빼야 하면 남는 만큼 공제 · 선지급은 공제 */
  const L = o.L && o.L.amt ? Math.round(o.L.amt * (o.L.cur === cur ? 1 : (o.fx[o.L.cur] || {})[cur] || 0)) : 0; if (!a && !L && !neg && !adv && !o.O) return null; return { amt: a, nt: cur === 'JPY' ? !!o.ntJP : !!o.ntKR, src: Object.entries(o.T).map(([c, v]) => `${c} ${v}`).concat(o.dif ? [`차액 USD ${o.dif}`] : [], o.adv ? [`선지급 USD ${o.adv}`] : []).join(' · '), la: L ? { amt: L, n: o.L.n, nt: o.lnt ? 1 : 0 } : undefined, neg: neg || undefined, adv: adv || undefined, ot: o.O ? { c: o.O, t: o.OT } : undefined }; };
async function payApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), GP = await aclOf(db, u, 'pay'), mk = aclAll(GP, 3), boss = !!u.mk || aclAll(GP, 4), seeAll = aclAll(GP, 2);
  const userMap = async () => { const M = {}; ((await db.prepare(`SELECT id, nm, dept, hq FROM users WHERE bot=0 OR demo=1`).all()).results || []).forEach(x => M[x.id] = x); return M; };
  const runOut = (r, tot) => Object.assign({ id: r.id, ym: r.ym, kind: r.kind, seq: r.seq, st: r.st, year: r.year, madeBy: r.made_by || '', reqT: r.req_t || 0, okBy: r.ok_by || '', okT: r.ok_t || 0, openT: r.open_t || 0, n: r.n, rev: r.rev, note: r.note || '' }, r.kind === 'bon' && (jp(r.cfg, {}) || {}).cty === 'KR' ? { cty: 'KR' } : {}, r.kind === 'nen' && (jp(r.cfg, {}) || {}).re ? { re: 1 } : {}, tot ? { gross: r.gross, net: r.net, gj: r.gj || 0, nj: r.nj || 0, nJ: r.nJ || 0 } : {});
  const slipOut = (s, nm) => { const d = jp(s.data, {}); return Object.assign({ run: s.run, uid: s.uid, nm: nm || '', gross: s.gross, net: s.net, note: s.note || '', emp: d.emp || {}, inp: d.inp || {}, res: d.res || {} }, d.hold ? { hold: d.hold } : {}); };
  const totals = id => db.prepare(`UPDATE pay_runs SET n=(SELECT COUNT(*) FROM pay_slips WHERE run=?), gross=(SELECT COALESCE(SUM(gross),0) FROM pay_slips WHERE run=? AND COALESCE(json_extract(data, '$.res.cur'), 'KRW')='KRW'), net=(SELECT COALESCE(SUM(net),0) FROM pay_slips WHERE run=? AND COALESCE(json_extract(data, '$.res.cur'), 'KRW')='KRW'), rev=rev+1, u=? WHERE id=?`).bind(id, id, id, t, id);
  /* W529-09: 3.66.2 전에 계산한 정기 작업(일본 설정을 보관하지 않음)에 일본 명세가 있으면 「계산」(전원 재계산) 전에는 개인 수정 · 확정 요청을 막음 */
  const PAY_OLDJP = '이 작업은 일본 급여 설정을 보관하기 전에 계산되었습니다. 「계산」으로 전원을 다시 계산한 뒤 진행해 주세요.', PAY_OLDJP_B = '이 작업은 일본 급여 설정을 보관하기 전에 계산되어 일본 직원의 보험료 요율이 섞였을 수 있습니다. 「작성 중으로 되돌리기」 후 「계산」으로 전원을 다시 계산해 주세요.', payOldJp = async r => r.kind === 'reg' && !('jp' in (jp(r.cfg, {}) || {})) && !!(await db.prepare(`SELECT 1 AS x FROM pay_slips WHERE run=? AND json_extract(data, '$.res.cur')='JPY' LIMIT 1`).bind(r.id).first());
  const runTry = async st => { try { await db.batch(st.concat([bump(db)])); return null; } catch (e) { if (crRace(e)) return E(CR_RACE, 409); throw e; } }, draftG = r => crGuard(db, `EXISTS (SELECT 1 FROM pay_runs WHERE id=? AND st='draft' AND rev=?)`, r.id, r.rev);
  /* ── 설정(회사 수당 규칙 — 세금 · 보험 요율은 법정 값이라 여기서 바꾸지 않음) ── */
  if (p[1] === 'cfg' && m === 'GET') { if (!seeAll && !mk) return NF(); const y = /^\d{4}$/.test(q.get('y') || '') ? +q.get('y') : new Date(t + 9 * 3600e3).getUTCFullYear(), C = await payCfg(db, y); const ymJ = new Date(t + 9 * 3600e3).toISOString().slice(0, 7), RJ = PAYJ.rates(y === new Date(t + 9 * 3600e3).getUTCFullYear() ? ymJ : y + '-04'); return J({ ok: true, set: C.over, year: y, basis: C.cfg.basis, ins: C.cfg.ins, wage: C.cfg.wage, nontax: C.cfg.nontax, flight: C.cfg.flight, jp: { set: C.overJ, health: C.cfgJ.health, rates: RJ, wage: C.cfgJ.wage, nontax: C.cfgJ.nontax, basis: C.cfgJ.basis }, can: { set: boss ? 1 : 0 } }); }
  if (p[1] === 'cfg' && m === 'POST') { if (!boss) return NF();
    const oj = b.jp === undefined ? undefined : (b.jp == null ? {} : b.jp), o = b.set === undefined && b.jp !== undefined ? undefined : (b.set == null ? {} : b.set);   // W527-09: 둘 다 먼저 검사한 뒤 한 묶음으로 저장
    if (oj !== undefined && !payCfgJOk(oj)) return E('일본 급여 설정 값이 올바르지 않습니다(割増率은 法定 최소 이상).'); if (o !== undefined && !payCfgOk(o)) return E('설정 값이 올바르지 않습니다(연장 · 야간 · 휴일 가산율은 법정 최소 이상, 국외근로 비과세 한도는 월 100만원 이하).');
    const st = [], vj = oj !== undefined ? JSON.stringify(oj) : '', v = o !== undefined ? JSON.stringify(o) : ''; if (oj !== undefined) st.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('pay_cfg_jp', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(vj, t)); if (o !== undefined) st.push(db.prepare(`INSERT INTO settings(k, v, u) VALUES('pay_cfg', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(v, t));
    await db.batch(st.concat([bump(db)])); if (oj !== undefined) await audit(R, 'pay_cfg_jp', vj); if (o !== undefined) await audit(R, 'pay_cfg', v); return J({ ok: true }); }
  /* ── 급여 기준 ── */
  /* W533-15: 일괄 등록용 — 급여 편집(3) 범위 안 직원의 이름 · 부서 · 사번(인사 권한 없이도 동명이인 구분) */
  if (p[1] === 'who' && m === 'GET') { if (!aclTop(GP).lvl || aclTop(GP).lvl < 3) return NF(); const rows = ((await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, COALESCE(e.eno, '') AS eno FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND (u.bot=0 OR u.demo=1)`).all()).results || []).filter(x => aclCan(GP, u, 3, x)).map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', eno: x.eno })); return J({ ok: true, rows }); }
  if (p[1] === 'emp' && m === 'GET') { const UM = await userMap(), x = UM[q.get('uid') || '']; if (!x || !aclCan(GP, u, 2, x)) return NF(); return J({ ok: true, uid: x.id, rows: ((await db.prepare(`SELECT ym, data, by_uid, t FROM pay_emp WHERE uid=? ORDER BY ym DESC LIMIT 60`).bind(x.id).all()).results || []).map(r => ({ ym: r.ym, data: jp(r.data, {}), by: r.by_uid, t: r.t })), can: { edit: aclCan(GP, u, 3, x) ? 1 : 0 } }); }
  /* 3.78.0 算定基礎(일본 健康保険 · 厚生年金 標準報酬月額 정기 결정): 4 ~ 6월 정기 명세(확정 · 공개)의 報酬 평균 → 등급표 → 9월부터. 報酬 = 지급 합계 − 추가 지급(조정 · 체재비 — 臨時 · 実費). 支払基礎日数 17일 미만 달 제외, 6/1 이후 입사 제외. 적용은 급여 기준(pay/emp)으로 */
  if (p[1] === 'santei' && m === 'GET') { if (!aclTop(GP).lvl || aclTop(GP).lvl < 3) return NF(); const year = +(q.get('year') || ''); if (!Number.isInteger(year) || year < 2020 || year > 2100) return E('연도가 올바르지 않습니다.');
    const UM = await userMap(), E0 = {}, H = {}, has9 = new Set(); ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(year + '-08').all()).results || []).forEach(x => { const d = jp(x.data, null); if (d && d.cty === 'JP' && UM[x.uid] && aclCan(GP, u, 3, UM[x.uid])) E0[x.uid] = d; });
    ((await db.prepare(`SELECT uid, join_d, leave_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x); const S9 = {}, J9 = {}; ((await db.prepare(`SELECT uid, data FROM pay_emp WHERE ym=?`).bind(year + '-09').all()).results || []).forEach(x => { has9.add(x.uid); S9[x.uid] = (jp(x.data, {}) || {}).stdRem || 0; }); ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(year + '-09').all()).results || []).forEach(x => J9[x.uid] = (jp(x.data, {}) || {}).cty === 'JP' ? 1 : 0);
    const CL = new Set(((await db.prepare(`SELECT ym FROM pay_runs WHERE kind='reg' AND st IN ('done','open') AND ym IN (?,?,?)`).bind(year + '-04', year + '-05', year + '-06').all()).results || []).map(x => x.ym)), pend = CL.size < 3 ? 1 : 0;   /* W538-02: 4 ~ 6월 급여가 다 확정되기 전에는 자동 선택하지 않음 */
    const ids = Object.keys(E0).filter(id => !(H[id] && H[id].leave_d && H[id].leave_d < year + '-07-01')), MO = {}; if (ids.length) {
      ((await db.prepare(`SELECT s.uid, s.data, x.ym FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='reg' AND x.st IN ('done','open') AND x.ym IN (?,?,?) AND s.uid IN (SELECT value FROM json_each(?))`).bind(year + '-04', year + '-05', year + '-06', JSON.stringify(ids)).all()).results || []).forEach(x => { const d = jp(x.data, {}), rs = d.res || {}; if (rs.cur !== 'JPY') return; const inp = d.inp || {}, rem = (rs.items || []).filter(it => it.k !== 'extra').reduce((a, it) => a + (it.amt || 0), 0), days = inp.days != null ? inp.days : null;
        (MO[x.uid] = MO[x.uid] || []).push({ ym: x.ym, rem, days, use: days == null || days >= 17 ? 1 : 0 }); }); }
    const rows = ids.map(id => { const e = E0[id], h = H[id] || {}, M = (MO[id] || []).sort((a, c) => a.ym < c.ym ? -1 : 1), U = M.filter(x => x.use), late = !!(h.join_d && h.join_d >= year + '-06-01'), avg = U.length ? Math.floor(U.reduce((a, x) => a + x.rem, 0) / U.length) : 0, fixed = (e.base || 0) + (e.allow || []).reduce((a, x) => a + (x.amt || 0), 0) + (e.commute || 0), cur = e.stdRem || PAYJ.stdHealth(fixed);
      return { uid: id, nm: UM[id].nm, dept: UM[id].dept || '', months: M, n: U.length, avg, nu: late || !U.length || J9[id] === 0 ? 0 : PAYJ.stdHealth(avg), cur, auto: e.stdRem ? 0 : 1, late: late ? 1 : 0, has9: has9.has(id) ? 1 : 0, s9: S9[id] || 0, jp9: J9[id] === 0 ? 0 : 1, pend }; }).sort((a, c) => a.nm < c.nm ? -1 : 1);
    const lock = ((await db.prepare(`SELECT MAX(ym) AS ym FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open')`).first()) || {}).ym || ''; return J({ ok: true, year, rows, pend, lock9: lock && lock >= year + '-09' ? 1 : 0 }); }
  /* 3.79.0 月額変更(随時改定): 급여 기준의 고정급(기본급 · 수당 · 通勤手当)이 바뀐 달부터 3개월 정기 명세(확정 · 공개) 報酬 평균 → 健康保険 등급이 2등급 이상 같은 방향으로 바뀌면 4개월째부터. 3개월 모두 支払基礎日数 17일 이상. 최근 18개월 변동만 */
  if (p[1] === 'getsu' && m === 'GET') { if (!aclTop(GP).lvl || aclTop(GP).lvl < 3) return NF(); const ymA = (y0, n) => { const [y, mo] = y0.split('-').map(Number), k = y * 12 + mo - 1 + n; return `${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, '0')}`; };
    const nd = new Date(t + 9 * 3600e3), nowYm = `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, '0')}`, from = ymA(nowYm, -18), UM = await userMap(), EH = {}, fx = e => (e.base || 0) + (e.allow || []).reduce((a, x) => a + (x.amt || 0), 0) + (e.commute || 0);
    ((await db.prepare(`SELECT uid, ym, data FROM pay_emp WHERE uid IN (SELECT DISTINCT uid FROM pay_emp WHERE json_extract(data, '$.cty')='JP') ORDER BY uid, ym`).all()).results || []).forEach(x => { if (UM[x.uid] && aclCan(GP, u, 3, UM[x.uid])) (EH[x.uid] = EH[x.uid] || []).push({ ym: x.ym, d: jp(x.data, {}) }); });
    const C = []; for (const [uid, R] of Object.entries(EH)) for (let i = 1; i < R.length; i++) { const e0 = R[i - 1].d, e1 = R[i].d; if (e0.cty !== 'JP' || e1.cty !== 'JP' || R[i].ym < from || fx(e0) === fx(e1)) continue; C.push({ uid, c: R[i].ym, f0: fx(e0), f1: fx(e1), cur: e0.stdRem || PAYJ.stdHealth(fx(e0)), auto: e0.stdRem ? 0 : 1 }); }
    const ids = [...new Set(C.map(x => x.uid))], SL = {}; if (ids.length) {
      ((await db.prepare(`SELECT s.uid, s.data, x.ym FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='reg' AND x.st IN ('done','open') AND x.ym>=? AND s.uid IN (SELECT value FROM json_each(?))`).bind(from, JSON.stringify(ids)).all()).results || []).forEach(x => { const d = jp(x.data, {}), rs = d.res || {}; if (rs.cur !== 'JPY') return; const inp = d.inp || {}; SL[x.uid + '|' + x.ym] = { rem: (rs.items || []).filter(it => it.k !== 'extra').reduce((a, it) => a + (it.amt || 0), 0), days: inp.days != null ? inp.days : null }; }); }
    const lock = ((await db.prepare(`SELECT MAX(ym) AS ym FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open')`).first()) || {}).ym || '';
    const rows = C.map(x => { const M = [0, 1, 2].map(k => { const ym = ymA(x.c, k), v = SL[x.uid + '|' + ym]; return v ? { ym, rem: v.rem, days: v.days } : { ym, rem: null }; }), have = M.filter(m => m.rem != null), short = have.some(m => m.days != null && m.days < 17), ap = ymA(x.c, 3), R = EH[x.uid], ea = (R.filter(r => r.ym <= ap).pop() || {}).d || {};
      const avg = have.length === 3 ? Math.floor(have.reduce((a, m) => a + m.rem, 0) / 3) : 0, nu = avg ? PAYJ.stdHealth(avg) : 0, gd = nu ? PAYJ.gradeH(nu) - PAYJ.gradeH(x.cur) : 0, dir = Math.sign(x.f1 - x.f0);
      const st = ea.cty !== 'JP' ? 'notjp' : have.length < 3 ? 'wait' : short ? 'short' : Math.abs(gd) >= 2 && Math.sign(gd) === dir ? (ea.stdRem === nu ? 'done' : 'ok') : 'none';   /* W538-03: 적용 달에 일본 근무가 아니면 대상 아님 */
      return { uid: x.uid, nm: UM[x.uid].nm, dept: UM[x.uid].dept || '', c: x.c, f0: x.f0, f1: x.f1, cur: x.cur, auto: x.auto, months: M, avg, nu, gd, st, ap, lock: lock && lock >= ap ? 1 : 0 }; }).sort((a, c) => a.c < c.c ? 1 : a.c > c.c ? -1 : a.nm < c.nm ? -1 : 1);
    return J({ ok: true, rows, from }); }
  /* W538-01 · 03: 算定基礎 · 月額変更 적용 = 적용 달의 급여 기준에서 標準報酬月額(stdRem) 한 칸만 바꿈(그 달 행이 있으면 그 행, 없으면 직전 기준을 복사). 적용 달 근무 국가가 일본이 아니면 거절 */
  if (p[1] === 'stdrem' && m === 'POST') { const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) return E('넣을 줄이 없습니다.'); if (rows.length > 200) return E('한 번에 200명까지 보낼 수 있습니다.', 413);
    const UM = await userMap(), lock = ((await db.prepare(`SELECT MAX(ym) AS ym FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open')`).first()) || {}).ym || '', st = [], bad = [], seen = new Set();
    const ORD = rows.map((_, i) => i).sort((p1, p2) => str((rows[p1] || {}).ym, 7) < str((rows[p2] || {}).ym, 7) ? -1 : 1), PEND = {};   /* 같은 사람의 앞 달을 이 묶음에서 먼저 바꾸면 뒤 달은 바뀐 내용으로 복사 */
    const src=(await db.prepare(`SELECT j.key i,p.ym,p.data FROM json_each(?) j JOIN pay_emp p
      ON p.uid=j.value->>0 AND p.ym=(SELECT max(ym) FROM pay_emp WHERE uid=p.uid AND ym<=j.value->>1)`)
      .bind(JSON.stringify(rows.map(x=>[str(x?.uid,40),str(x?.ym,7)]))).all()).results;
    const prior=new Map(src.map(x=>[x.i,x]));
    for (const i of ORD) { const x = rows[i] || {}, tu = UM[str(x.uid, 40)], ym = str(x.ym, 7), v = x.stdRem, k = (tu ? tu.id : '') + '|' + ym;
      if (!tu || !aclCan(GP, u, 3, tu)) { bad.push([i, '권한 밖의 사람입니다.']); continue; } if (!ymOk(ym)) { bad.push([i, '적용 달은 YYYY-MM으로 입력해 주세요.']); continue; } if (seen.has(k)) { bad.push([i, '같은 직원 · 같은 달이 두 번 있습니다.']); continue; } seen.add(k);
      if (lock && ym <= lock) { bad.push([i, `${lock}까지는 급여가 확정(요청)되어 그 뒤 달부터 적용할 수 있습니다.`]); continue; } if (!Number.isInteger(v) || PAYJ.stdHealth(v) !== v) { bad.push([i, '標準報酬月額은 등급표의 금액이어야 합니다.']); continue; }
      let cur=prior.get(i); const pd0 = PEND[tu.id]; if (pd0 && pd0.ym <= ym && (!cur || pd0.ym >= cur.ym)) cur = pd0; const d = cur ? jp(cur.data, null) : null; if (!d) { bad.push([i, '적용 달의 급여 기준이 없습니다.']); continue; } if (d.cty !== 'JP') { bad.push([i, '적용 달의 근무 국가가 일본이 아니어서 標準報酬月額을 쓰지 않습니다.']); continue; }
      const nd = Object.assign({}, d, { stdRem: v });   /* W539-06 · 07: 쓰는 순간에도 원본(같은 달 또는 복사할 직전 달 행)이 그대로이고 사이에 새 달이 없을 때만 — 아니면 묶음 전체를 되돌리고 409 */
      st.push(cur.ym === ym ? crGuard(db, `EXISTS (SELECT 1 FROM pay_emp WHERE uid=? AND ym=? AND data=?)`, tu.id, ym, cur.data) : crGuard(db, `EXISTS (SELECT 1 FROM pay_emp WHERE uid=? AND ym=? AND data=?) AND NOT EXISTS (SELECT 1 FROM pay_emp WHERE uid=? AND ym>? AND ym<=?)`, tu.id, cur.ym, cur.data, tu.id, cur.ym, ym));
      if(cur.ym!==ym || d.stdRem!==v) st.push(cur.ym === ym ? db.prepare(`UPDATE pay_emp SET data=?, by_uid=?, t=? WHERE uid=? AND ym=? AND data=?`).bind(JSON.stringify(nd), u.id, t, tu.id, ym, cur.data) : db.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?,?,?,?,?)`).bind(tu.id, ym, JSON.stringify(nd), u.id, t)); PEND[tu.id] = { ym, data: JSON.stringify(nd) }; }
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad: bad.sort((a1, c1) => a1[0] - c1[0]) }, 400);
    const nS=rows.length; if(st.length>nS)st.push(bump(db),auditStmt(R,'pay_stdrem',String(nS)));
    try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open') AND ym>=?)`, rows.map(x => str(x.ym, 7)).sort()[0])].concat(st)); } catch (e) { if (crRace(e) || /UNIQUE|constraint/i.test(String(e && e.message))) return J({ ok: false, err: '그 사이 급여가 확정 요청되었거나 다른 담당자가 급여 기준을 바꿔 아무것도 저장하지 않았습니다. 다시 불러와 주세요.' }, 409); throw e; }
    return J({ ok: true, n: nS }); }
  if (p[1] === 'emp' && m === 'POST') {   // 여러 사람 · 적용 시작 달별. 이미 확정 요청 · 확정된 달부터 적용하는 기준은 넣을 수 없음(지난 명세서와 어긋나지 않게)
    const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) return E('넣을 줄이 없습니다.'); if (rows.length > 200) return E('한 번에 200줄까지 보낼 수 있습니다.', 413);   /* W533-16: 자르지 않고 거절 */
    const UM = await userMap(), st = [], bad = [], lock = ((await db.prepare(`SELECT MAX(ym) AS ym FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open')`).first()) || {}).ym || '';
    if (b.keep) {   /* W540-08: 일괄 등록 파일에 乙欄 칸이 없으면 적용 달 직전 기준의 乙欄 · 従たる給与 공제 인원을 그대로 둠 */
      const ids = [...new Set(rows.filter(x => x && x.otsu === undefined).map(x => (UM[str(x.uid, 40)] || {}).id).filter(Boolean))], CUR = {};
      for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); (((await db.prepare(`SELECT uid, ym, data FROM pay_emp WHERE uid IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results) || []).forEach(r => (CUR[r.uid] = CUR[r.uid] || []).push(r)); }
      rows.forEach(x => { if (!x || x.otsu !== undefined || x.cty !== 'JP') return; const tu = UM[str(x.uid, 40)]; if (!tu) return; const c = (CUR[tu.id] || []).filter(r => r.ym <= str(x.ym, 7)).sort((a2, c2) => a2.ym < c2.ym ? 1 : -1)[0], d = c ? jp(c.data, {}) : {}; if (d.otsu) { x.otsu = 1; x.otsuSub = d.otsuSub || 0; } }); }
    const KI = new Map(); rows.forEach((x, i) => { const k = str(x && x.uid, 40) + '|' + str(x && x.ym, 7); KI.set(k, (KI.get(k) || 0) + 1); });   /* W534-06: 금액 검사보다 먼저 같은 직원 · 같은 달을 모아 모두 보류 */
    rows.forEach((x, i) => { const tu = UM[str(x && x.uid, 40)], ym = str(x && x.ym, 7); if (KI.get(str(x && x.uid, 40) + '|' + ym) > 1) return bad.push([i, '같은 직원 · 같은 달이 두 번 있습니다.']); if (!tu || !aclCan(GP, u, 3, tu)) return bad.push([i, '권한 밖의 사람입니다.']); if (!ymOk(ym)) return bad.push([i, '적용 시작 달은 YYYY-MM으로 입력해 주세요.']); if (lock && ym <= lock) return bad.push([i, `${lock}까지는 급여가 확정(요청)되어 그 뒤 달부터 적용할 수 있습니다.`]); const v = payEmpParse(x); if (typeof v === 'string') return bad.push([i, v]);
      st.push(db.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open') AND ym>=?) ON CONFLICT(uid, ym) DO UPDATE SET data=excluded.data, by_uid=excluded.by_uid, t=excluded.t`).bind(tu.id, ym, JSON.stringify(v), u.id, t, ym)); });
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad: bad.sort((a, c) => a[0] - c[0]) }, 400);
    const y0 = rows.map(x => str(x.ym, 7)).sort()[0]; try { await db.batch([crGuard(db, `NOT EXISTS (SELECT 1 FROM pay_runs WHERE kind='reg' AND st IN ('req','done','open') AND ym>=?)`, y0)].concat(st, [bump(db)])); } catch (e) { if (crRace(e)) return J({ ok: false, err: '그 사이 급여가 확정 요청되어 아무것도 저장하지 않았습니다. 다시 확인해 주세요.', n: 0 }, 409); throw e; }   /* W533-16: 묶음 전체를 넣거나 하나도 안 넣음 */
    await audit(R, 'pay_emp', `${st.length}`); return J({ ok: true, n: st.length });
  }
  /* ── 본인: 공개된 내 명세서 ── */
  /* 3.77.0 年末調整 직원 본인 申告: 일본 근무 · 甲欄 직원이 그해 申告를 직접 입력 · 제출. 그해 年末調整이 확정 요청 · 확정 · 공개되면 잠김(작성 중이면 저장되고 급여 담당 화면에 「申告 바뀜」) */
  if (p[1] === 'nc' && p[2] === 'my') { await db.prepare(NC_TBL).run(); const ny = new Date(t + 9 * 3600e3).getUTCFullYear(), qy = m === 'GET' ? R.url.searchParams.get('year') : b.year, year = qy == null || qy === '' ? ny : +qy;
    if (!Number.isInteger(year) || year < ny - 1 || year > ny) return E(`申告할 수 있는 해는 ${ny - 1} · ${ny}년입니다.`);
    const e0 = await db.prepare(`SELECT data FROM pay_emp WHERE uid=? AND ym<=? ORDER BY ym DESC LIMIT 1`).bind(u.id, year + '-12').first(), emp = e0 ? jp(e0.data, {}) : {}, jpOk = emp.cty === 'JP' && !emp.otsu;
    const lk = await db.prepare(`SELECT st FROM pay_runs WHERE kind='nen' AND year=? AND st IN ('draft','req','done','open') ORDER BY CASE st WHEN 'open' THEN 0 WHEN 'done' THEN 1 WHEN 'req' THEN 2 ELSE 3 END LIMIT 1`).bind(year).first(), lock = lk && lk.st !== 'draft' ? lk.st : '';
    if (m === 'GET') { const x = await db.prepare(`SELECT data, by_uid, t FROM pay_nc WHERE uid=? AND year=?`).bind(u.id, year).first(); return J({ ok: true, year, years: [ny - 1, ny], jp: jpOk ? 1 : 0, otsu: emp.cty === 'JP' && emp.otsu ? 1 : 0, decl: x ? jp(x.data, {}) : {}, self: x && x.by_uid === u.id ? 1 : 0, t: x ? x.t : 0, lock, draft: lk && lk.st === 'draft' ? 1 : 0 }); }
    if (m !== 'POST') return NF(); if (!jpOk) return E('일본 근무(甲欄) 급여 기준이 있는 직원만 申告할 수 있습니다. 급여 담당에게 문의해 주세요.', 403);
    if (lock) return E(`${year}년 年末調整이 이미 ${lock === 'req' ? '확정 요청' : lock === 'done' ? '확정' : '공개'}되어 申告를 바꿀 수 없습니다. 고칠 내용은 급여 담당에게 알려 주세요.`, 409);
    const c = ncClean(b.decl); if (!c) return E('申告 값이 올바르지 않습니다(금액은 0 이상 정수 엔, 인원은 0 ~ 20).');
    await db.prepare(`INSERT INTO pay_nc(uid, year, data, by_uid, t) VALUES(?,?,?,?,?) ON CONFLICT(uid, year) DO UPDATE SET data=excluded.data, by_uid=excluded.by_uid, t=excluded.t`).bind(u.id, year, JSON.stringify(c), u.id, t).run();
    await audit(R, 'pay_nc_self', String(year)); return J({ ok: true, t, draft: lk && lk.st === 'draft' ? 1 : 0 }); }
  if (p[1] === 'my' && m === 'GET') { const rows = (await db.prepare(`SELECT s.*, r.ym, r.kind, r.seq, r.open_t FROM pay_slips s JOIN pay_runs r ON r.id=s.run WHERE s.uid=? AND r.st='open' ORDER BY r.ym DESC, r.seq DESC LIMIT 60`).bind(u.id).all()).results || []; return J({ ok: true, rows: rows.map(s => Object.assign(slipOut(s, u.nm), { ym: s.ym, kind: s.kind, seq: s.seq, openT: s.open_t })) }); }
  /* ── 급여 작업 ── */
  if (p[1] === 'runs' && !p[2] && m === 'GET') { if (!seeAll && !mk) return NF(); return J({ ok: true, rows: ((await db.prepare(`SELECT r.*, (SELECT COALESCE(SUM(s.gross),0) FROM pay_slips s WHERE s.run=r.id AND json_extract(s.data, '$.res.cur')='JPY') AS gj, (SELECT COALESCE(SUM(s.net),0) FROM pay_slips s WHERE s.run=r.id AND json_extract(s.data, '$.res.cur')='JPY') AS nj, (SELECT COUNT(*) FROM pay_slips s WHERE s.run=r.id AND json_extract(s.data, '$.res.cur')='JPY') AS nJ FROM pay_runs r WHERE r.st<>'void' ORDER BY r.ym DESC, r.seq DESC LIMIT 120`).all()).results || []).map(r => runOut(r, true)), can: { make: mk ? 1 : 0, ok: boss ? 1 : 0 } }); }
  if (p[1] === 'runs' && !p[2] && m === 'POST') {
    if (!mk) return NF(); const ym = str(b.ym, 7), kind = b.kind === 'fix' ? 'fix' : b.kind === 'bon' ? 'bon' : b.kind === 'nen' ? 'nen' : 'reg'; if (!ymOk(ym)) return E('달은 YYYY-MM으로 입력해 주세요.');
    if (kind === 'nen' && ym.slice(5) !== '12') return E('年末調整은 그해 12월로 만들어 주세요(12월 재직 · 그해 명세 기준).');   /* W537-10 */
    let reNen = 0; if (kind === 'nen') { const ex = (await db.prepare(`SELECT st FROM pay_runs WHERE kind='nen' AND year=? AND st<>'void'`).bind(+ym.slice(0, 4)).all()).results || []; if (ex.some(x => x.st !== 'open')) return E(`${ym.slice(0, 4)}년 年末調整 작업이 진행 중입니다(작성 · 확정 요청 · 확정). 그 작업을 끝내거나 되돌린 뒤 만들어 주세요.`, 409); reNen = ex.length ? 1 : 0; }   /* 3.92.0 再年末調整: 공개(open)된 年末調整이 있으면 새 작업은 再年末調整 */
    if (kind === 'bon' || kind === 'nen') { const C = await payCfg(db, +ym.slice(0, 4)), id = rid('pr');   /* 3.74.0 일본 賞与 작업 — 근태 마감과 무관, 한 달에 여러 번 가능 */
      const ins0 = await db.prepare(`INSERT INTO pay_runs(id, ym, kind, seq, st, cfg, year, made_by, made_t, n, gross, net, rev, note, u) SELECT ?,?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM pay_runs WHERE ym=?),'draft',?,?,?,?,0,0,0,1,?,? WHERE ?=0 OR NOT EXISTS (SELECT 1 FROM pay_runs WHERE kind='nen' AND year=? AND st NOT IN ('void','open'))`).bind(id, ym, kind, ym, JSON.stringify(kind === 'bon' ? { jp: C.overJ, mul: 0, months: 6 } : reNen ? { jp: C.overJ, re: 1 } : { jp: C.overJ }), +ym.slice(0, 4), u.id, t, str(b.note, 120), t, kind === 'nen' ? 1 : 0, +ym.slice(0, 4)).run();   /* W540-19: 그해 진행 중 年末調整은 하나만(동시 생성 막기) */
      if (!ins0.meta.changes) return E(`${ym.slice(0, 4)}년 年末調整 작업이 방금 만들어졌습니다. 목록을 새로 고쳐 주세요.`, 409);
      await bump(db).run(); await audit(R, 'pay_run_new', `${ym} ${kind}`); return J({ ok: true, id }); } if (!(await db.prepare(`SELECT 1 AS x FROM wk_close WHERE ym=? AND st='closed'`).bind(ym).first())) return E('근무 기록의 달 마감이 먼저입니다.', 409);
    const reg = await db.prepare(`SELECT id, st FROM pay_runs WHERE ym=? AND kind='reg' AND st<>'void'`).bind(ym).first(); if (kind === 'reg' && reg) return E('그달의 급여 작업이 이미 있습니다.', 409); if (kind === 'fix' && !(reg && (reg.st === 'done' || reg.st === 'open'))) return E('정정 작업은 그달 급여가 확정된 뒤에 만들 수 있습니다.', 409);
    const year = +ym.slice(0, 4), C = await payCfg(db, year), id = rid('pr');
    try { const r = await db.prepare(`INSERT INTO pay_runs(id, ym, kind, seq, st, cfg, year, made_by, made_t, n, gross, net, rev, note, u) SELECT ?,?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM pay_runs WHERE ym=?),'draft',?,?,?,?,0,0,0,1,?,? WHERE EXISTS (SELECT 1 FROM wk_close WHERE ym=? AND st='closed')`).bind(id, ym, kind, ym, JSON.stringify({ over: C.over, ins: C.cfg.ins, wage: C.cfg.wage, nontax: C.cfg.nontax, flight: C.cfg.flight, basis: C.cfg.basis }), year, u.id, t, str(b.note, 120), t, ym).run(); if (!r.meta.changes) return E('근무 기록의 달 마감이 먼저입니다.', 409); }
    catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return E('그달의 급여 작업이 이미 있습니다.', 409); throw e; }
    await bump(db).run(); await audit(R, 'pay_run_new', `${ym} ${kind}`); return J({ ok: true, id });
  }
  if (p[1] === 'runs' && p[2]) {
    const r = await db.prepare(`SELECT * FROM pay_runs WHERE id=? AND st<>'void'`).bind(p[2]).first(); if (!r) return NF();
    if (!p[3] && m === 'GET') {   // 볼 수 있는 사람의 명세만. 합계는 전사 범위일 때만
      const UM = await userMap(), rows = ((await db.prepare(`SELECT * FROM pay_slips WHERE run=?`).bind(r.id).all()).results || []).filter(s => UM[s.uid] && aclCan(GP, u, 2, UM[s.uid])); if (!rows.length && !seeAll && !mk) return NF();
      if (seeAll || mk) Object.assign(r, (await db.prepare(`SELECT COALESCE(SUM(CASE WHEN json_extract(data, '$.res.cur')='JPY' THEN gross END),0) AS gj, COALESCE(SUM(CASE WHEN json_extract(data, '$.res.cur')='JPY' THEN net END),0) AS nj, SUM(CASE WHEN json_extract(data, '$.res.cur')='JPY' THEN 1 ELSE 0 END) AS nJ FROM pay_slips WHERE run=?`).bind(r.id).first()) || {});   // W527-12: 목록과 같은 엔화 합계
      const NCM = {}; if (r.kind === 'nen' && rows.length) { await db.prepare(NC_TBL).run(); const ids = rows.map(s => s.uid); for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); ((await db.prepare(`SELECT uid, data, by_uid, t FROM pay_nc WHERE year=? AND uid IN (${part.map(() => '?').join(',')})`).bind(r.year, ...part).all()).results || []).forEach(x => NCM[x.uid] = x); } }
      const ncOf = s => { const x = NCM[s.uid], d = (jp(s.data, {}).inp || {}).decl || {}; return { self: x && x.by_uid === s.uid ? 1 : 0, t: x ? x.t : 0, chg: JSON.stringify(x ? jp(x.data, {}) : {}) !== JSON.stringify(d) ? 1 : 0 }; };   /* 3.77.0: 본인 제출 · 계산 뒤 申告 바뀜 */
      return J({ ok: true, run: Object.assign(runOut(r, seeAll || mk), { cfg: seeAll || mk ? jp(r.cfg, {}) : undefined }), slips: rows.map(s => r.kind === 'nen' ? Object.assign(slipOut(s, UM[s.uid].nm), { nc: ncOf(s) }) : slipOut(s, UM[s.uid].nm)).sort((a, c) => a.nm < c.nm ? -1 : 1), can: Object.assign({ edit: mk && r.st === 'draft' ? 1 : 0, req: mk && r.st === 'draft' && r.n > 0 ? 1 : 0, ok: boss && r.st === 'req' && (r.made_by !== u.id || !!u.mk) ? 1 : 0, open: boss && r.st === 'done' ? 1 : 0, back: (r.st === 'req' && (boss || (mk && r.made_by === u.id))) || (r.kind === 'nen' && r.st === 'done' && boss) ? 1 : 0 }, (seeAll || mk) && r.st !== 'open' && await payOldJp(r) ? { old: 1, ok: 0, open: 0, req: 0, back: (r.st === 'req' && (boss || (mk && r.made_by === u.id))) || (r.st === 'done' && boss) ? 1 : 0 } : {}) });   // W531-04: 되돌리기는 처리 API와 같은 조건(요청 중 = 책임자 · 원 요청자, 확정 · 미공개 옛 작업 = 책임자, 작성 중 = 없음)
    }
    if (m !== 'POST' && !(m === 'GET' && p[3] === 'hk' && r.kind === 'nen')) return NF(); const rev = b.rev, stale = () => E(CR_RACE, 409);
    /* 3.74.0 賞与: 前月(그 달 이전 가장 가까운 확정 정기 급여) 社保 뺀 給与 · 같은 年度(4월 ~) 앞 賞与의 標準賞与額(健保) · 같은 달 앞 賞与(厚年) — 확정 · 공개된 賞与만 셈 */
    const bonCtx = async (ids, months) => { const pd0 = new Date(Date.UTC(+r.ym.slice(0, 4), +r.ym.slice(5) - 2, 1)), pym = pd0.toISOString().slice(0, 7), O = {}, fy =   /* W537-06: 前月 = 이 賞与 달의 바로 앞 달 정기 급여만(없으면 備考4 月額表 방식) */ +r.ym.slice(5) >= 4 ? r.ym.slice(0, 4) + '-04' : (+r.ym.slice(0, 4) - 1) + '-04';
      { const part=[JSON.stringify(ids)], q='SELECT value FROM json_each(?)';
        ((await db.prepare(`SELECT s.uid, s.data, x.ym FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='reg' AND x.st IN ('done','open') AND x.ym=? AND s.uid IN (${q}) ORDER BY x.ym`).bind(pym, ...part).all()).results || []).forEach(x => { const d = jp(x.data, {}), rs = d.res || {}; if (rs.cur === 'JPY' && !rs.fix) O[x.uid] = Object.assign(O[x.uid] || {}, { prevA: Math.max(0, (rs.taxable || 0) - ((rs.ins || {}).sum || 0)), prevYm: x.ym }); });
        ((await db.prepare(`SELECT s.uid, s.data, x.ym FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='bon' AND x.st IN ('done','open') AND x.id<>? AND x.ym>=? AND x.ym<=? AND s.uid IN (${q})`).bind(r.id, fy, r.ym, ...part).all()).results || []).forEach(x => { const st = ((jp(x.data, {}).res || {}).ins || {}).std || {}, o = O[x.uid] || (O[x.uid] = {}); o.hiCum = (o.hiCum || 0) + (st.h || 0); if (x.ym === r.ym) o.npCum = (o.npCum || 0) + (st.p || 0); }); }
      for (const id of ids) O[id] = Object.assign({ prevA: null, prevYm: '', hiCum: 0, npCum: 0 }, O[id] || {}, { months }); return O; };
    /* 3.80.0 한국 상여 지급대상기간(소득세법 제136조 ①): krp 1 ~ 12 = 지급 달까지 그 개월 수, 0 = 정하지 않음 → 그해 1월(그해 앞선 상여가 있으면 그 다음 달)부터. 1년 넘지 않게 · 입사 달부터. 기간의 정기 급여(원, 확정 · 공개) 과세 합계 · 원천징수 소득세 */
    const krCtx = async (ids, krp) => { const ymA = (y0, n) => { const [y, mo] = y0.split('-').map(Number), k = y * 12 + mo - 1 + n; return `${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, '0')}`; }, y = r.ym.slice(0, 4), lo = ymA(r.ym, -11), H = {}, O = {}, P = {}, S = {};
      ((await db.prepare(`SELECT uid, join_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x.join_d || '');
      for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); ((await db.prepare(`SELECT s.uid, s.data, x.ym, x.kind FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind IN ('reg','bon','fix') AND x.st IN ('done','open') AND x.id<>? AND x.ym>=? AND x.ym<=? AND s.uid IN (${part.map(() => '?').join(',')})`).bind(r.id, lo, r.ym, ...part).all()).results || []).forEach(x => { const rs = jp(x.data, {}).res || {}; if (rs.cur === 'JPY') return;
        if (x.kind === 'bon') { const paid = (rs.taxable || 0) > 0 || (rs.items || []).some(it => it.k === 'bon' && (it.amt || 0) > 0);   /* W539-01: 추가 지급의 과세 상여도 앞선 상여(실제 지급 0원은 제외) */ if (paid && x.ym < r.ym && x.ym.slice(0, 4) === y && (!P[x.uid] || x.ym > P[x.uid])) P[x.uid] = x.ym; return; }   /* W538-04: 0원 상여는 앞선 지급으로 세지 않음 */
        if (x.kind === 'fix') { const nt = (rs.items || []).filter(q => q.nontax === true || q.nontax === 'all').reduce((a, q) => a + (q.amt || 0), 0); (S[x.uid] = S[x.uid] || []).push({ ym: x.ym, tx: (rs.gross || 0) - nt, it: rs.it || 0, fix: 1 }); return; }   /* W538-05: 정정 명세의 과세 지급(소득세는 정정에 있는 소득세만 — 일반 공제는 넣지 않음) */
        (S[x.uid] = S[x.uid] || []).push({ ym: x.ym, tx: rs.taxable || 0, it: rs.it || 0 }); }); }
      for (const id of ids) { let from = krp ? ymA(r.ym, -(krp - 1)) : P[id] ? ymA(P[id], 1) : y + '-01'; if (from < lo) from = lo; const jm = (H[id] || '').slice(0, 7); if (jm && jm > from && jm <= r.ym) from = jm; const [fy, fm] = from.split('-').map(Number), n = (+r.ym.slice(0, 4) - fy) * 12 + (+r.ym.slice(5) - fm) + 1;
        const L = (S[id] || []).filter(x => x.ym >= from), mo = new Set(L.filter(x => !x.fix).map(x => x.ym)); O[id] = { n, from, to: r.ym, sal: L.reduce((a, x) => a + x.tx, 0), wh: L.reduce((a, x) => a + x.it, 0), cnt: mo.size, prev: P[id] || '' }; } return O; };
    /* 3.75.0 年末調整: 그해(1 ~ 12월) 확정 · 공개된 정기 · 정정 · 賞与 명세(엔)의 과세 지급 · 源泉所得税 · 社会保険料 합계 + 申告(pay_nc) → PAYJ.nencho. 결과 명세: 過納은 지급(還付), 不足은 공제 */
    const ncTbl = async () => db.prepare(NC_TBL).run();
    const ncOne = (emp, Y, c) => { const o = PAYJ.nencho(Y, c), nen = Object.assign({ months: Y.months || [] }, o), ref = o.ng ? 0 : Math.max(0, o.diff), sh = o.ng ? 0 : Math.max(0, -o.diff);
      return { cur: 'JPY', nen, items: ref ? [{ k: 'nen', nm: '年末調整 還付(過納額)', amt: ref, nontax: true }] : [], gross: ref, nontax: ref, taxable: 0, ins: { hi: 0, child: 0, np: 0, ei: 0, sum: 0 }, it: sh, lit: 0, other: 0, dedSum: sh, net: ref - sh }; };
    /* 3.92.0 再年末調整: 같은 해 앞서 공개한 年末調整 명세의 還付(지급) · 徴収(공제)를 빼고 차액만 정산 */
    const ncPrev = async ids => { const P = {}; for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); ((await db.prepare(`SELECT s.uid, s.data FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='nen' AND x.year=? AND x.st='open' AND x.id<>? AND s.uid IN (${part.map(() => '?').join(',')})`).bind(r.year, r.id, ...part).all()).results || []).forEach(x => { const rs = jp(x.data, {}).res || {}, o = P[x.uid] || (P[x.uid] = { ref: 0, sh: 0, n: 0 }); o.ref += rs.gross || 0; o.sh += rs.it || 0; o.n++; }); } return P; };
    const ncAdj = (res, p) => { const want = res.nen.ng ? 0 : res.nen.diff, net0 = (p ? p.ref - p.sh : 0), adj = want - net0, ref = Math.max(0, adj), sh = Math.max(0, -adj);   // W540-09: 이번 정산 차액은 sdif — nen.adj(所得金額調整控除額)를 덮지 않음
      return Object.assign(res, { nen: Object.assign(res.nen, { re: 1, prev: p ? { ref: p.ref, sh: p.sh } : { ref: 0, sh: 0 }, sdif: adj }), items: ref ? [{ k: 'nen', nm: '再年末調整 還付(追加)', amt: ref, nontax: true }] : [], gross: ref, nontax: ref, it: sh, dedSum: sh, net: ref - sh }); };
    const ncRe = !!(jp(r.cfg, {}) || {}).re;
    const ncYear = async ids => { const Y = {}, y = String(r.year); if (ids.length) {
      ((await db.prepare(`SELECT s.uid, s.data, x.ym, x.kind FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind IN ('reg','fix','bon') AND x.st IN ('done','open') AND x.ym>=? AND x.ym<=? AND s.uid IN (SELECT value FROM json_each(?))`).bind(y + '-01', y + '-12', JSON.stringify(ids)).all()).results || []).forEach(x => { const rs = jp(x.data, {}).res || {}; if (rs.cur !== 'JPY') return; const o = Y[x.uid] || (Y[x.uid] = { gross: 0, wh: 0, si: 0, months: [] });
        const nt = (rs.items || []).filter(q => q.nontax === true || q.nontax === 'all').reduce((a, q) => a + (q.amt || 0), 0); o.gross += rs.fix ? (rs.gross || 0) - nt : (rs.taxable || 0); o.wh += rs.it || 0; o.si += (rs.ins || {}).sum || 0; o.months.push(x.ym + (x.kind === 'bon' ? '賞与' : x.kind === 'fix' ? '정정' : '')); }); }
      for (const id of ids) { const o = Y[id] || (Y[id] = { gross: 0, wh: 0, si: 0, months: [] }); o.months = [...new Set(o.months)].sort(); } return Y; };
    const ncTargets = async () => { const E0 = {}, H = {}, UM = await userMap(), dec = r.year + '-12-01'; ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(r.ym).all()).results || []).forEach(x => E0[x.uid] = jp(x.data, null)); ((await db.prepare(`SELECT uid, join_d, leave_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x);
      return { E0, ids: Object.keys(E0).filter(uid => { const e = E0[uid], h = H[uid] || {}; return e && e.cty === 'JP' && !e.otsu && UM[uid] && !(h.join_d && h.join_d > r.year + '-12-31') && !(h.leave_d && h.leave_d < dec); }) }; };   /* 그해 12월에 재직(年の中途 퇴직 · 乙欄은 대상 아님) — W538-10: 확정 직전에도 같은 판정 */
    if (p[3] === 'hk' && m === 'GET') {   /* W540-12: 給与支払報告書 — 그해 엔화 급여를 받았지만 이 年末調整에 없는 사람(乙欄 · 中途退職 등)도 보고 대상 */
      if (!seeAll && !mk) return NF(); const UM = await userMap(), y = String(r.year), inRun = new Set((((await db.prepare(`SELECT uid FROM pay_slips WHERE run=?`).bind(r.id).all()).results) || []).map(x => x.uid));
      const all = (((await db.prepare(`SELECT DISTINCT s.uid FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind IN ('reg','fix','bon') AND x.st IN ('done','open') AND x.ym>=? AND x.ym<=? AND json_extract(s.data, '$.res.cur')='JPY'`).bind(y + '-01', y + '-12').all()).results) || []).map(x => x.uid).filter(id => !inRun.has(id) && UM[id]);
      if (!all.length) return J({ ok: true, rows: [] }); if (all.length > 900) return E('보고 대상이 너무 많습니다.', 413);
      const Y = await ncYear(all), E0 = {}, H = {}; ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(y + '-12').all()).results || []).forEach(x => E0[x.uid] = jp(x.data, {}) || {}); ((await db.prepare(`SELECT uid, leave_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x.leave_d || '');
      return J({ ok: true, rows: all.map(id => { const o = Y[id], e = E0[id] || {}, lv = H[id]; return { uid: id, nm: UM[id].nm, gross: o.gross, wh: o.wh, si: o.si, months: o.months, why: e.otsu ? 'otsu' : lv && lv < y + '-12-01' ? 'left' : e.cty !== 'JP' ? 'cty' : 'none', leave: lv || '' }; }).filter(x => x.gross > 0 || x.wh > 0).sort((a, c) => a.nm < c.nm ? -1 : 1) }); }
    if (p[3] === 'calc' && r.kind === 'nen') { if (!mk) return NF(); if (r.st !== 'draft') return E('작성 중인 작업만 계산할 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale(); await ncTbl();
      const { E0, ids } = await ncTargets();
      if (!ids.length) return E('年末調整 대상(일본 근무 · 12월 재직)이 없습니다.', 409); if (ids.length > 900) return E('한 번에 계산할 수 있는 인원을 넘었습니다.', 413);
      const Y = await ncYear(ids), C = {}; for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); ((await db.prepare(`SELECT uid, data FROM pay_nc WHERE year=? AND uid IN (${part.map(() => '?').join(',')})`).bind(r.year, ...part).all()).results || []).forEach(x => C[x.uid] = jp(x.data, {})); }
      const PV = ncRe ? await ncPrev(ids) : null;
      const ins = ids.map(uid => { const res = PV ? ncAdj(ncOne(E0[uid], Y[uid], C[uid] || {}), PV[uid]) : ncOne(E0[uid], Y[uid], C[uid] || {}); return db.prepare(`INSERT INTO pay_slips(run, uid, data, gross, net, note) VALUES(?,?,?,?,?,?)`).bind(r.id, uid, JSON.stringify({ emp: E0[uid], inp: { decl: C[uid] || {} }, res }), res.gross, res.net, ''); });
      const r0 = await runTry([draftG(r), db.prepare(`DELETE FROM pay_slips WHERE run=?`).bind(r.id)].concat(ins, [totals(r.id)])); if (r0) return r0; await audit(R, 'pay_calc', `${r.year} 年末調整 ${ins.length}명`);
      const x = await db.prepare(`SELECT n, gross, net, rev FROM pay_runs WHERE id=?`).bind(r.id).first(); return J({ ok: true, n: x.n, gross: x.gross, net: x.net, rev: x.rev, noDecl: ids.filter(id => !C[id]).length }); }
    if (p[3] === 'slip' && r.kind === 'nen') { if (!mk) return NF(); if (r.st !== 'draft') return E('작성 중인 작업만 고칠 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale(); await ncTbl(); const uid = str(b.uid, 40), c = ncClean(b.decl); if (!c) return E('申告 값이 올바르지 않습니다(금액은 0 이상 정수 엔, 인원은 0 ~ 20).');
      const s0 = await db.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).bind(r.id, uid).first(); if (!s0) return E('이 작업에 없는 사람입니다. 먼저 계산해 주세요.', 409); const d = jp(s0.data, {}), res0 = ncOne(d.emp, (await ncYear([uid]))[uid], c), res = ncRe ? ncAdj(res0, (await ncPrev([uid]))[uid]) : res0;
      const r0 = await runTry([draftG(r), db.prepare(`INSERT INTO pay_nc(uid, year, data, by_uid, t) VALUES(?,?,?,?,?) ON CONFLICT(uid, year) DO UPDATE SET data=excluded.data, by_uid=excluded.by_uid, t=excluded.t`).bind(uid, r.year, JSON.stringify(c), u.id, t), db.prepare(`UPDATE pay_slips SET data=?, gross=?, net=?, note=? WHERE run=? AND uid=?`).bind(JSON.stringify({ emp: d.emp, inp: { decl: c }, res }), res.gross, res.net, str(b.note, 120), r.id, uid), totals(r.id)]); if (r0) return r0;
      await audit(R, 'pay_nc', `${r.year} ${uid}`); return J({ ok: true, gross: res.gross, net: res.net, rev: r.rev + 1 }); }
    if (p[3] === 'calc' && r.kind === 'bon') { if (!mk) return NF(); if (r.st !== 'draft') return E('작성 중인 작업만 계산할 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale();
      const KR = b.cty === 'KR', krp = KR ? b.krp : 0; { const c0 = (jp(r.cfg, {}) || {}).cty === 'KR' ? 'KR' : 'JP'; if (r.n > 0 && c0 !== (KR ? 'KR' : 'JP')) return E(`이 작업은 ${c0 === 'KR' ? '한국 근무 상여' : '일본 근무 賞与'}로 계산되어 있습니다. 다른 나라 상여는 새 작업으로 만들어 주세요(직접 넣은 금액 · 통화가 섞이지 않게).`, 409); }   /* W538-11 */ if (KR && !(Number.isInteger(krp) && krp >= 0 && krp <= 12)) return E('지급대상기간은 0(정하지 않음) ~ 12개월로 선택해 주세요.');   /* 3.80.0 한국 상여 */
      const mul = b.mul, months = b.months === 12 ? 12 : 6; if (typeof mul !== 'number' || !Number.isFinite(mul) || mul < 0 || mul > 12 || Math.abs(mul * 100 - Math.round(mul * 100)) > 1e-6) return E('지급 개월 수는 0 ~ 12(소수 둘째 자리까지)로 입력해 주세요.');
      const C = await payCfg(db, r.year), E0 = {}, H = {}, A = {}, UM = await userMap(), y = +r.ym.slice(0, 4), mo = +r.ym.slice(5), last = r.ym + '-' + String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0'), first = r.ym + '-01';
      ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(r.ym).all()).results || []).forEach(x => E0[x.uid] = jp(x.data, null)); ((await db.prepare(`SELECT uid, join_d, leave_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x);
      ((await db.prepare(`SELECT uid, data, note FROM pay_slips WHERE run=?`).bind(r.id).all()).results || []).forEach(x => { const d = jp(x.data, {}); A[x.uid] = { inp: d.inp || {}, note: x.note || '' }; });
      const ids = Object.keys(E0).filter(uid => { const e = E0[uid], h = H[uid] || {}; return e && (KR ? e.cty !== 'JP' : e.cty === 'JP') && UM[uid] && !(h.join_d && h.join_d > last) && !(h.leave_d && h.leave_d < first); }); if (!ids.length) return E(KR ? '한국 근무 재직자(급여 기준이 있는 직원)가 없습니다.' : '일본 근무 재직자(급여 기준의 근무 국가 일본)가 없습니다.', 409); if (ids.length > 900) return E('한 번에 계산할 수 있는 인원을 넘었습니다.', 413);
      const X = KR ? await krCtx(ids, krp) : await bonCtx(ids, months), CJ = PAYJ.config(C.overJ), ins = [];
      for (const uid of ids) { const a0 = A[uid], man = a0 && a0.inp.man, inp = { bon: man ? a0.inp.bon || 0 : Math.round((E0[uid].base || 0) * mul), extra: a0 ? a0.inp.extra || [] : [], ded: a0 ? a0.inp.ded || [] : [] }; if (man) inp.man = 1; const res = KR ? PAYR.bonus(E0[uid], inp, C.cfg, X[uid]) : PAYJ.bonus(E0[uid], inp, CJ, r.ym, X[uid]);
        ins.push(db.prepare(`INSERT INTO pay_slips(run, uid, data, gross, net, note) VALUES(?,?,?,?,?,?)`).bind(r.id, uid, JSON.stringify({ emp: E0[uid], inp, res, ctx: X[uid] }), res.gross, res.net, (a0 && a0.note) || '')); }
      const r0 = await runTry([draftG(r), db.prepare(`DELETE FROM pay_slips WHERE run=?`).bind(r.id)].concat(ins, [db.prepare(`UPDATE pay_runs SET cfg=? WHERE id=?`).bind(JSON.stringify(KR ? { cty: 'KR', ins: C.cfg.ins, over: C.over, mul, krp } : { jp: C.overJ, mul, months }), r.id), totals(r.id)])); if (r0) return r0;
      await audit(R, 'pay_calc', `${r.ym} ${KR ? '상여(한국)' : '賞与'} ${ins.length}명`); const x = await db.prepare(`SELECT n, gross, net, rev FROM pay_runs WHERE id=?`).bind(r.id).first(); return J({ ok: true, n: x.n, gross: x.gross, net: x.net, rev: x.rev }); }
    if (p[3] === 'slip' && r.kind === 'bon') { if (!mk) return NF(); if (r.st !== 'draft') return E('작성 중인 작업만 고칠 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale(); const uid = str(b.uid, 40), adj = payAdj(b, false), note = str(b.note, 120); if (!adj) return E('추가 지급 · 공제는 이름과 금액(엔, 정수)으로 10줄까지 입력해 주세요.');
      if (b.bon != null && (!Number.isInteger(b.bon) || b.bon < 0 || b.bon > 1e10)) return E('상여(賞与) 금액은 0 이상의 정수로 입력해 주세요.'); const s0 = await db.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).bind(r.id, uid).first(); if (!s0) return E('이 작업에 없는 사람입니다. 먼저 계산해 주세요.', 409);
      const d = jp(s0.data, {}), RC = jp(r.cfg, {}) || {}, KR = RC.cty === 'KR', X = KR ? (await krCtx([uid], RC.krp || 0))[uid] : (await bonCtx([uid], RC.months === 12 ? 12 : 6))[uid], inp = { bon: b.bon != null ? b.bon : (d.inp || {}).bon || 0, extra: adj.extra, ded: adj.ded }; if (b.bon != null || (d.inp || {}).man) inp.man = 1; const res = KR ? PAYR.bonus(d.emp, inp, payRunCfg(r, await payCfg(db, r.year)).cfg, X) : PAYJ.bonus(d.emp, inp, PAYJ.config(RC.jp || {}), r.ym, X);
      const r0 = await runTry([draftG(r), db.prepare(`UPDATE pay_slips SET data=?, gross=?, net=?, note=? WHERE run=? AND uid=?`).bind(JSON.stringify({ emp: d.emp, inp, res, ctx: X }), res.gross, res.net, note, r.id, uid), totals(r.id)]); if (r0) return r0;
      await audit(R, 'pay_slip', `${r.ym} 賞与 ${uid}`); return J({ ok: true, gross: res.gross, net: res.net, rev: r.rev + 1 }); }
    if (p[3] === 'calc') {   // 정기 작업: 급여 기준이 있는 재직자 전원을 다시 계산(손으로 넣은 추가 지급 · 공제는 유지)
      if (!mk) return NF(); if (r.kind !== 'reg') return E('정정 작업은 직원별로 정정 항목을 입력합니다.'); if (r.st !== 'draft') return E('작성 중인 작업만 계산할 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale();
      const C = await payCfg(db, r.year), E0 = {}, W = {}, H = {}, A = {}, UM = await userMap(), PDv = await pdVer(db, r.ym), PDp = await pdForPay(db, r.ym) || {};   // 3.68.0 확정된 퍼듐
      ((await db.prepare(`SELECT p.uid, p.data FROM pay_emp p WHERE p.ym=(SELECT MAX(x.ym) FROM pay_emp x WHERE x.uid=p.uid AND x.ym<=?)`).bind(r.ym).all()).results || []).forEach(x => E0[x.uid] = jp(x.data, null));
      ((await db.prepare(`SELECT * FROM wk_month WHERE ym=?`).bind(r.ym).all()).results || []).forEach(x => W[x.uid] = x); ((await db.prepare(`SELECT uid, join_d, leave_d FROM hr_emp`).all()).results || []).forEach(x => H[x.uid] = x);
      ((await db.prepare(`SELECT uid, data, note FROM pay_slips WHERE run=?`).bind(r.id).all()).results || []).forEach(x => { const d = jp(x.data, {}); A[x.uid] = { extra: (d.inp && d.inp.extra) || [], ded: (d.inp && d.inp.ded) || [], note: x.note || '', cur: (d.res && d.res.cur) || 'KRW', hold: d.hold || null }; });
      const ins = []; let held = 0, back = 0; for (const uid of Object.keys(E0)) { if (!E0[uid] || !UM[uid]) continue; const cur1 = E0[uid].cty === 'JP' ? 'JPY' : 'KRW', a0 = A[uid], pool = [];   // W527-04 · W529-08: 통화별 조정액 — 지금 통화 것만 계산에 쓰고 나머지는 보류(원래 통화로 돌아오면 자동 복원, 폐기는 명세 창에서)
        if (a0) { if (a0.extra.length || a0.ded.length) pool.push({ cur: a0.cur, extra: a0.extra, ded: a0.ded }); (Array.isArray(a0.hold) ? a0.hold : a0.hold ? [a0.hold] : []).forEach(h => { if (h && h.cur && !pool.some(x => x.cur === h.cur)) pool.push(h); }); }
        const use = pool.find(h => h.cur === cur1), rest = pool.filter(h => h !== use), adj = use ? { extra: use.extra || [], ded: use.ded || [] } : { extra: [], ded: [] }, o = payOne(E0[uid], W[uid], H[uid], r.ym, C.cfg, adj, C.cfgJ, pdAmt(PDp[uid], cur1)); if (!o) continue;
        const hold = rest.length ? rest : null; if (hold) held++; if (use && a0 && a0.cur !== cur1) back++; ins.push(db.prepare(`INSERT INTO pay_slips(run, uid, data, gross, net, note) VALUES(?,?,?,?,?,?)`).bind(r.id, uid, JSON.stringify(Object.assign({ emp: E0[uid], inp: o.inp, res: o.res }, hold ? { hold } : {})), o.res.gross, o.res.net, (a0 && a0.note) || '')); }
      if (!ins.length) return E('급여 기준이 있는 재직자가 없습니다.', 409); if (ins.length > 900) return E('한 번에 계산할 수 있는 인원을 넘었습니다.', 413);
      const cf = JSON.stringify({ over: C.over, ins: C.cfg.ins, wage: C.cfg.wage, nontax: C.cfg.nontax, flight: C.cfg.flight, basis: C.cfg.basis, jp: C.overJ, pdv: PDv });   // W532-01: 퍼듐 확정 판   // W527-07: 일본 설정도 작업에 보관
      const r0 = await runTry([draftG(r), crGuard(db, `EXISTS (SELECT 1 FROM wk_close WHERE ym=? AND st='closed')`, r.ym), db.prepare(`DELETE FROM pay_slips WHERE run=?`).bind(r.id)].concat(ins, [db.prepare(`UPDATE pay_runs SET cfg=? WHERE id=?`).bind(cf, r.id), totals(r.id)])); if (r0) return r0;
      await audit(R, 'pay_calc', `${r.ym} ${ins.length}명`); const x = await db.prepare(`SELECT n, gross, net, rev FROM pay_runs WHERE id=?`).bind(r.id).first(); return J({ ok: true, n: x.n, gross: x.gross, net: x.net, rev: x.rev, held, back });
    }
    if (p[3] === 'slip') {   // 한 사람의 추가 지급 · 공제(작성 중일 때만). 정기 = 그 사람 명세를 다시 계산, 정정 = 그 줄만으로 된 명세
      if (!mk) return NF(); if (r.st !== 'draft') return E('작성 중인 작업만 고칠 수 있습니다.', 409); if (rev != null && rev !== r.rev) return stale(); if (await payOldJp(r)) return E(PAY_OLDJP, 409); if (b.dropHold !== undefined && ![true, false, 0, 1].includes(b.dropHold)) return E('보류 내용 폐기 값은 true · false(또는 0 · 1)로 보내 주세요.'); const uid = str(b.uid, 40), adj = payAdj(b, r.kind === 'fix'), note = str(b.note, 120); /* W530-03 */ if (!adj) return E('추가 지급 · 공제는 이름과 금액(원, 정수)으로 10줄까지 입력해 주세요.');
      let data, gross, net;
      if (r.kind === 'reg') { const s = await db.prepare(`SELECT data FROM pay_slips WHERE run=? AND uid=?`).bind(r.id, uid).first(); if (!s) return E('이 작업에 없는 사람입니다. 먼저 계산해 주세요.', 409); const d = jp(s.data, {}), C = payRunCfg(r, await payCfg(db, r.year)), W = await db.prepare(`SELECT * FROM wk_month WHERE ym=? AND uid=?`).bind(r.ym, uid).first(), H = await db.prepare(`SELECT join_d, leave_d FROM hr_emp WHERE uid=?`).bind(uid).first(), o = payOne(d.emp, W, H, r.ym, C.cfg, adj, C.cfgJ, d.inp && d.inp.pd); if (!o) return E('그달에 재직하지 않은 사람입니다.', 409); if (b.cur && b.cur !== ((d.res && d.res.cur) || 'KRW')) return E('명세의 통화가 바뀌었습니다. 다시 열어 금액을 확인해 주세요.', 409); data = { emp: d.emp, inp: o.inp, res: o.res }; if (d.hold && !(b.dropHold === true || b.dropHold === 1)) data.hold = d.hold; gross = o.res.gross; net = o.res.net; }   // W529-08: 보류 자료는 「보류 폐기」 전까지 유지   // W527-03 · 07
      else { const rg = await db.prepare(`SELECT s.data FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.ym=? AND x.kind='reg' AND x.st IN ('done','open') AND s.uid=?`).bind(r.ym, uid).first(); if (!rg) return E('그달 급여 명세가 있는 사람만 정정할 수 있습니다.', 409); const cur0 = ((jp(rg.data, {}) || {}).res || {}).cur; if (b.cur && b.cur !== (cur0 || 'KRW')) return E('정기 명세의 통화와 다릅니다. 다시 열어 금액을 확인해 주세요.', 409); const tx = k => b[k] == null || b[k] === '' ? 0 : b[k];   /* W538-05: 정정의 원천징수 소득세 · 지방소득세 증감(정수, 음수 = 환급) — 일반 공제와 따로 저장해 한국 상여 기납부 세액에 들어감 */
        const fit = tx('it'), flit = tx('lit'); if (![fit, flit].every(v => Number.isInteger(v) && Math.abs(v) <= 1e9)) return E('정정 소득세 · 지방소득세는 정수(원, 환급은 음수)로 입력해 주세요.');
        if (!adj.extra.length && !adj.ded.length && !fit && !flit) return E('정정할 줄을 입력해 주세요.'); if (note.length < 2) return E('정정 사유를 입력해 주세요.');
        gross = adj.extra.reduce((s, x) => s + x.amt, 0); const ded = adj.ded.reduce((s, x) => s + x.amt, 0); net = gross - ded - fit - flit; data = { emp: {}, inp: Object.assign({}, adj, { it: fit, lit: flit }), res: { items: adj.extra.map(x => ({ k: 'fix', nm: x.nm, amt: x.amt, nontax: x.nontax || '' })), gross, it: fit, lit: flit, other: ded, dedSum: ded + fit + flit, net, fix: 1 } }; if (cur0 === 'JPY') data.res.cur = 'JPY'; }   // 3.66.0 정정도 원래 명세의 통화
      const r0 = await runTry([draftG(r), db.prepare(`INSERT INTO pay_slips(run, uid, data, gross, net, note) VALUES(?,?,?,?,?,?) ON CONFLICT(run, uid) DO UPDATE SET data=excluded.data, gross=excluded.gross, net=excluded.net, note=excluded.note`).bind(r.id, uid, JSON.stringify(data), gross, net, note), totals(r.id)]); if (r0) return r0;
      await audit(R, 'pay_slip', `${r.ym} ${uid}`); return J({ ok: true, gross, net, rev: r.rev + 1 });
    }
    /* W537-07 · 08: 賞与 · 年末調整은 확정 요청 · 확정 직전에 근거를 다시 계산해 대조 — 같은 달 다른 賞与가 먼저 확정됐거나 그해 명세가 바뀌었으면 409(다시 계산) */
    const srcStale = async () => { if (r.kind !== 'bon' && r.kind !== 'nen') return ''; const S = ((await db.prepare(`SELECT uid, data FROM pay_slips WHERE run=?`).bind(r.id).all()).results || []).map(x => Object.assign({ uid: x.uid }, jp(x.data, {}))); if (!S.length) return ''; const ids = S.map(x => x.uid);
      if (r.kind === 'bon' && (jp(r.cfg, {}) || {}).cty === 'KR') { const X = await krCtx(ids, (jp(r.cfg, {}) || {}).krp || 0), bad = S.filter(x => { const a = x.ctx || {}, b2 = X[x.uid]; return a.n !== b2.n || a.sal !== b2.sal || a.wh !== b2.wh || a.cnt !== b2.cnt; }); return bad.length ? `계산한 뒤 지급대상기간의 급여 명세 · 앞선 상여가 바뀌어 ${bad.length}명의 상여 원천징수 근거가 달라졌습니다. 「계산」으로 다시 계산해 주세요.` : ''; }
      if (r.kind === 'bon') { const fy0 = +r.ym.slice(5) >= 4 ? +r.ym.slice(0, 4) : +r.ym.slice(0, 4) - 1, fyEnd = `${fy0 + 1}-03`, LT = new Set(); { const part=[JSON.stringify(ids)]; ((await db.prepare(`SELECT s.uid, s.data FROM pay_slips s JOIN pay_runs x ON x.id=s.run WHERE x.kind='bon' AND x.st IN ('done','open') AND x.id<>? AND x.ym>? AND x.ym<=? AND s.uid IN (SELECT value FROM json_each(?))`).bind(r.id, r.ym, fyEnd, ...part).all()).results || []).forEach(x => { const rs = jp(x.data, {}).res || {}; if (rs.cur === 'JPY' && (rs.gross || 0) > 0) LT.add(x.uid); }); }   /* W539-11(사장님 12/16): 뒤 달 0엔 賞与는 標準賞与額 누계에 영향이 없으므로 소급 확정을 막지 않음 */
        if (LT.size) return `같은 年度(4월 ~ 다음 해 3월)에 이 달보다 뒤 달의 賞与가 이미 확정되어 있어 ${LT.size}명의 標準賞与額 누계(健保 年度 상한)가 맞지 않게 됩니다. 뒤 달 賞与를 「작성 중으로 되돌리기」 한 뒤 이 작업부터 확정하고, 뒤 달 것을 다시 계산해 주세요.`; }   /* W538-07: 소급 확정 막기 */
      if (r.kind === 'bon') { const X = await bonCtx(ids, ((jp(r.cfg, {}) || {}).months) === 12 ? 12 : 6), bad = S.filter(x => { const a = x.ctx || {}, b2 = X[x.uid]; return (a.prevA || 0) !== (b2.prevA || 0) || (a.hiCum || 0) !== b2.hiCum || (a.npCum || 0) !== b2.npCum; }); return bad.length ? `계산한 뒤 같은 해 · 같은 달의 다른 賞与가 확정되었거나 前月 급여가 바뀌어 ${bad.length}명의 보험료 상한 · 세율 근거가 달라졌습니다. 「계산」으로 다시 계산해 주세요.` : ''; }
      { const PV = await ncPrev(ids), dif = S.filter(x => { const pv = ((x.res || {}).nen || {}).prev, q = PV[x.uid] || { ref: 0, sh: 0, n: 0 }; return ncRe ? !pv || pv.ref !== q.ref || pv.sh !== q.sh : q.n > 0; }).length; if (dif) return `계산한 뒤 같은 해의 다른 年末調整(再年末調整)이 공개되어 ${dif}명의 앞선 정산액이 달라졌습니다. 「계산」으로 다시 계산해 주세요.`; }   /* W540-19: 중복 환급 막기 */
      { const T = new Set((await ncTargets()).ids), have = new Set(ids), add = [...T].filter(x => !have.has(x)).length, gone = ids.filter(x => !T.has(x)).length; if (add || gone) return `계산한 뒤 年末調整 대상자가 바뀌었습니다(근무 국가 · 甲乙 · 입퇴사 — 새 대상 ${add}명 · 빠진 사람 ${gone}명). 「계산」으로 다시 계산해 주세요.`; }   /* W538-10 */
      const Y = await ncYear(ids), bad = S.filter(x => { const N = (x.res || {}).nen || {}, P = ((x.inp || {}).decl || {}).prev || {}, y = Y[x.uid]; return N.gross !== y.gross + (P.gross || 0) || N.wh !== y.wh + (P.wh || 0) || (N.months || []).join() !== y.months.join(); }); if (bad.length) return `계산한 뒤 그해 급여 · 賞与 · 정정 명세가 바뀌어 ${bad.length}명의 年末調整 근거가 달라졌습니다. 「계산」으로 다시 계산해 주세요.`;
      await db.prepare(NC_TBL).run(); const NC = {}; for (let i = 0; i < ids.length; i += 90) { const part = ids.slice(i, i + 90); ((await db.prepare(`SELECT uid, data FROM pay_nc WHERE year=? AND uid IN (${part.map(() => '?').join(',')})`).bind(r.year, ...part).all()).results || []).forEach(x => NC[x.uid] = x.data); }
      const chg = S.filter(x => JSON.stringify(NC[x.uid] ? jp(NC[x.uid], {}) : {}) !== JSON.stringify((x.inp || {}).decl || {})).length; return chg ? `계산한 뒤 ${chg}명의 申告(본인 제출 포함)가 바뀌었습니다. 「계산」으로 다시 계산해 주세요.` : ''; };   /* 3.77.0 */
    if (['req', 'ok'].includes(p[3]) && m === 'POST') { const sm = await srcStale(); if (sm) return E(sm, 409); let nenSt = '';
      if (r.kind !== 'nen' && (nenSt = ((await db.prepare(`SELECT st FROM pay_runs WHERE kind='nen' AND year=? AND st IN ('req','done') LIMIT 1`).bind(+r.ym.slice(0, 4)).first()) || {}).st) && (await db.prepare(`SELECT 1 FROM pay_slips WHERE run=? AND json_extract(data, '$.res.cur')='JPY' LIMIT 1`).bind(r.id).first())) return E(nenSt === 'open' ? `${r.ym.slice(0, 4)}년 年末調整이 이미 공개되어 그해 일본 급여 · 賞与를 더 확정할 수 없습니다(源泉徴収票와 어긋남). 再年末調整 기능 전이라, 지급은 다음 해 명세로 처리하거나 급여 담당 책임자와 정정 방법을 정해 주세요.` : `${r.ym.slice(0, 4)}년 年末調整이 확정 요청 · 확정(공개 전) 상태입니다. 年末調整 작업을 「작성 중으로 되돌리기」 한 뒤 이 작업을 진행하고, 年末調整을 다시 계산해 주세요.`, 409); }   /* W538-06 */   /* W537-08: 年末調整 뒤 그해 일본 명세가 늘어나지 않게 */   // 공개는 막지 않음(먼저 확정된 賞与가 나중 賞与 때문에 막히지 않게)
    /* 상태 바꾸기 — 모두 「지금 상태 · 본 판이 그대로일 때」만 되는 한 문장 */
    let pdHit = 0; const move = async (sql, ...bind) => { if (rev !== r.rev) return 0; if (/pd_close/.test(sql)) await pdTbl(db); const x = await db.prepare(sql).bind(...bind).run(); if (x.meta.changes) await bump(db).run(); else if (/PAY_PDQ|pd_close/.test(sql) && await pdStale()) pdHit = 1; return x.meta.changes; };   /* W533-22: 문장 안 대조로 막혔으면 퍼듐 안내 */
    const pdStale = async () => { if (r.kind !== 'reg') return false; const cf = jp(r.cfg, {}) || {}; return Object.prototype.hasOwnProperty.call(cf, 'pdv') && (await pdVer(db, r.ym)) !== cf.pdv; };   // W532-01: 계산 뒤 퍼듐 확정이 바뀌면 다시 계산
    const PD_STALE = '계산한 뒤 이 달 퍼듐(해외 체재비) 확정이 바뀌었습니다. 작업을 다시 계산해 주세요(확정 요청 · 확정된 작업은 「작성 중으로 되돌리기」 뒤).';
    if (p[3] === 'req') { if (!mk) return NF(); if (await payOldJp(r)) return E(PAY_OLDJP, 409); if (await pdStale()) return E(PD_STALE, 409); if (!(await move(`UPDATE pay_runs SET st='req', made_by=?, req_t=?, rev=rev+1, u=? WHERE id=? AND st='draft' AND rev=? AND n>0 AND (pay_runs.kind IN ('bon','nen') OR EXISTS (SELECT 1 FROM wk_close WHERE ym=pay_runs.ym AND st='closed')) AND ${PAY_PDQ}`, u.id, t, t, r.id, r.rev))) return E(pdHit ? PD_STALE : r.st !== 'draft' ? '작성 중인 작업이 아닙니다.' : !r.n ? '명세서가 없습니다. 먼저 계산해 주세요.' : CR_RACE, 409); await audit(R, 'pay_req', `${r.ym} ${r.kind} ${r.n}명 실지급 ${r.net}`); return J({ ok: true }); }
    if (p[3] === 'back') { if (!(boss || (mk && r.made_by === u.id))) return NF(); const oldDone = r.st === 'done' && boss && (r.kind === 'nen' || await payOldJp(r));   /* W537-08: 확정(공개 전) 年末調整은 책임자가 되돌려 다시 계산 */   // W530-01: 일본 설정 보관 전에 계산된 확정(미공개) 작업은 급여 책임자가 작성 중으로 되돌려 전원 재계산
      if (!(await move(`UPDATE pay_runs SET st='draft', ok_by='', ok_t=0, rev=rev+1, u=? WHERE id=? AND st IN (${oldDone ? `'req','done'` : `'req'`}) AND rev=?`, t, r.id, r.rev))) return E(r.st !== 'req' && !oldDone ? '확정 요청 상태가 아닙니다.' : CR_RACE, 409); await audit(R, 'pay_back', `${r.ym} ${str(b.memo, 80)}`); return J({ ok: true }); }
    if (p[3] === 'ok') { if (!boss) return NF(); if (await payOldJp(r)) return E(PAY_OLDJP_B, 409); /* W530-01 */ if (await pdStale()) return E(PD_STALE, 409); if (r.st === 'req' && r.made_by === u.id && !u.mk) return E('확정 요청자는 확정할 수 없습니다. 다른 급여 책임자가 확정해 주세요.', 403);
      if (!(await move(`UPDATE pay_runs SET st='done', ok_by=?, ok_t=?, rev=rev+1, u=? WHERE id=? AND st='req' AND rev=? AND (made_by<>? OR ?=1) AND ${PAY_PDQ}`, u.id, t, t, r.id, r.rev, u.id, u.mk ? 1 : 0))) return E(pdHit ? PD_STALE : r.st !== 'req' ? '확정 요청 상태가 아닙니다.' : CR_RACE, 409); await audit(R, 'pay_ok', `${r.ym} ${r.kind} ${r.n}명 총액 ${r.gross} 실지급 ${r.net}${r.made_by === u.id ? ' (메이커 단독 확정)' : ''}`); return J({ ok: true }); }
    if (p[3] === 'open') { if (!boss) return NF(); if (await payOldJp(r)) return E(PAY_OLDJP_B, 409); /* W530-01: 공개 전 점검 */ if (await pdStale()) return E(PD_STALE, 409);
      if (rev!==r.rev || r.st!=='done') return E(r.st!=='done'?'확정된 작업만 공개할 수 있습니다.':CR_RACE,409);
      await pdTbl(db);
      const st=[crGuard(db,`EXISTS(SELECT 1 FROM pay_runs WHERE id=? AND st='done' AND rev=? AND ${PAY_PDQ})`,r.id,r.rev),
        db.prepare(`UPDATE pay_runs SET st='open',open_t=?,rev=rev+1,u=? WHERE id=?`).bind(t,t,r.id),
        bump(db),auditStmt(R,'pay_open',`${r.ym} ${r.kind}`)];
      fanPlan(R, st, ((await db.prepare(`SELECT uid FROM pay_slips WHERE run=?`).bind(r.id).all()).results || []).map(s => ({ uid: s.uid, k: 'pay', ttl: `[급여 명세서] ${r.ym}${r.kind === 'fix' ? ' 정정' : r.kind === 'bon' ? ((jp(r.cfg, {}) || {}).cty === 'KR' ? ' 상여' : ' 賞与') : r.kind === 'nen' ? ' 年末調整' : ''}`, ln: ['내 급여에서 확인할 수 있습니다.'] })));
      const sent=await crBatch(db,st);
      if (sent.err) return await pdStale()?E(PD_STALE,409):sent.err;
      return J({ok:true}); }
    if (p[3] === 'void') { if (!(boss || mk)) return NF(); if (!(await move(`UPDATE pay_runs SET st='void', rev=rev+1, u=? WHERE id=? AND st IN ('draft','req') AND rev=?`, t, r.id, r.rev))) return E(r.st === 'done' || r.st === 'open' ? '확정된 작업은 없앨 수 없습니다. 정정 작업을 만들어 주세요.' : CR_RACE, 409); await db.prepare(`DELETE FROM pay_slips WHERE run=?`).bind(r.id).run(); await audit(R, 'pay_void', `${r.ym} ${r.kind}`); return J({ ok: true }); }
  }
  return NF();
}
/* ── 판 14: 문서 공간 — 묶음(사규 · 교범 · 부서 문서 · 계약 …) 안의 쪽. 쪽 = 작업본(ttl · body · rev) + 판 기록(doc_vers) + 공개된 판(pub_rev) ──
   읽는 사람은 「공개된 판」만 봄. 고치는 사람이 저장할 때마다 판이 하나 쌓이고, 공개(개정 사유와 함께)를 눌러야 읽는 사람에게 바뀜 — 사규 · 교범의 개정 현황이 그대로 남음.
   동시 편집: 저장은 「내가 보고 고친 판(rev)이 지금도 최신일 때」만 되는 한 문장. 그 사이 남이 저장했으면 409 + 최신 판을 돌려줘 화면이 합치게 함. 누가 지금 고치는 중인지는 2분짜리 표시(doc_locks)로 알림(잠그지는 않음).
   권한: 묶음마다 읽는 부서 · 고치는 부서. doc 2(전사) = 모든 묶음 읽기, doc 3(전사) = 모든 묶음 고치기, doc 4(전사) = 묶음 만들기 · 권한 · 지우기.
   기록: 누가 어느 판을 열었는지(doc_reads) · 확인을 눌렀는지(ack_t) · 누가 첨부를 내려받았는지(doc_dl). 쪽마다 「확인 필요」 · 「읽는 사람의 내려받기 금지」를 켤 수 있음 */
const DOC_KIND = ['wiki', 'rule', 'manual', 'ctr'];
async function docCtx(R) { const G = await aclOf(R.db, R.me, 'doc'); return { adm: aclAll(G, 4), ed: aclAll(G, 3), rd: aclAll(G, 2) }; }
function docCan(X, u, sp) { const r = jp(sp.rd, {}) || {}, w = jp(sp.wr, {}) || {}, wd = Array.isArray(w.depts) ? w.depts : [], rdp = Array.isArray(r.depts) ? r.depts : [], write = u.role !== 'V' && (X.ed || (!!u.dept && wd.includes(u.dept))); return { write, read: write || X.rd || !!r.all || (!!u.dept && (rdp.includes(u.dept) || wd.includes(u.dept))) }; }
async function docPageCan(R, pg, X) { const sp = pg ? await R.db.prepare(`SELECT * FROM doc_spaces WHERE id=? AND del=0`).bind(pg.space).first() : null; return sp ? Object.assign(docCan(X || await docCtx(R), R.me, sp), { sp }) : { read: false, write: false }; }
/* 할 일: 「확인 필요」 쪽 가운데 내가 읽을 수 있고 아직 지금 공개된 판을 확인하지 않은 것 */
async function docTodoN(R) { const db = R.db, u = R.me, X = await docCtx(R), ok = ((await db.prepare(`SELECT * FROM doc_spaces WHERE del=0`).all()).results || []).filter(sp => docCan(X, u, sp).read).map(sp => sp.id); if (!ok.length) return 0;
  return (await db.prepare(`SELECT COUNT(*) AS n FROM doc_pages p WHERE p.del=0 AND p.st='pub' AND p.ack=1 AND p.pub_rev>0 AND p.space IN (${ok.map(() => '?').join(',')}) AND NOT EXISTS (SELECT 1 FROM doc_reads r WHERE r.page=p.id AND r.uid=? AND r.ack_rev>=p.pub_rev)`).bind(...ok, u.id).first()).n; }
async function docApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), X = await docCtx(R);
  const spaces = async () => (await db.prepare(`SELECT * FROM doc_spaces WHERE del=0 ORDER BY ord, nm`).all()).results || [], deptList = v => Array.isArray(v) ? [...new Set(v.map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 60) : [];
  const pgRow = (g, mine) => ({ id: g.id, space: g.space, parent: g.parent || '', ttl: g.ttl, st: g.st, rev: g.rev, pubRev: g.pub_rev, ack: g.ack ? 1 : 0, dl: g.dl ? 1 : 0, tags: g.tags || '', ord: g.ord, by: g.by_uid, u: g.u, pubT: g.pub_t || 0, myRev: mine ? mine.rev : 0, myAck: mine ? mine.ack_rev : 0 });
  if (p[1] === 'spaces') {
    if (!p[2] && m === 'GET') return J({ ok: true, rows: (await spaces()).map(sp => ({ sp, c: docCan(X, u, sp) })).filter(x => x.c.read).map(x => ({ id: x.sp.id, nm: x.sp.nm, kind: x.sp.kind, ord: x.sp.ord, read: X.adm ? jp(x.sp.rd, {}) : undefined, write: X.adm ? jp(x.sp.wr, {}) : undefined, can: { write: x.c.write ? 1 : 0 } })), can: { admin: X.adm ? 1 : 0 } });
    if (!X.adm || m !== 'POST') return NF();
    if (!p[2]) { const nm = str(b.nm, 30), kind = DOC_KIND.includes(b.kind) ? b.kind : 'wiki'; if (!nm) return E('분류 이름을 입력해 주세요.'); const cur = b.id ? await db.prepare(`SELECT id FROM doc_spaces WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
      if (await db.prepare(`SELECT 1 AS x FROM doc_spaces WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first()) return E('같은 이름의 분류가 이미 있습니다.'); if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM doc_spaces WHERE del=0`).first()).n >= 60) return E('분류는 최대 60개까지 등록할 수 있습니다.');
      const rd = JSON.stringify(b.read && b.read.all ? { all: 1 } : { depts: deptList(b.read && b.read.depts) }), wr = JSON.stringify({ depts: deptList(b.write && b.write.depts) }), id = cur ? cur.id : rid('ds');
      await db.batch([db.prepare(`INSERT INTO doc_spaces(id, nm, kind, rd, wr, ord, del, u) VALUES(?,?,?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, kind=excluded.kind, rd=excluded.rd, wr=excluded.wr, ord=excluded.ord, u=excluded.u`).bind(id, nm, kind, rd, wr, Math.min(999, Math.max(0, parseInt(b.ord, 10) || 0)), t), bump(db)]); await audit(R, 'doc_space', `${nm} ${rd} ${wr}`); return J({ ok: true, id }); }
    if (p[3] === 'del') { const r = await db.prepare(`UPDATE doc_spaces SET del=1, u=? WHERE id=? AND del=0 AND NOT EXISTS (SELECT 1 FROM doc_pages WHERE space=doc_spaces.id AND del=0)`).bind(t, p[2]).run(); if (!r.meta.changes) return E('문서가 있는 분류는 삭제할 수 없습니다.', 409); await bump(db).run(); await audit(R, 'doc_space_del', p[2]); return J({ ok: true }); }
    return NF();
  }
  if (p[1] === 'search' && m === 'GET') { const s = str(q.get('q') || '', 40); if (s.length < 2) return E('검색어를 2자 이상 입력해 주세요.'); const SP = (await spaces()).filter(sp => docCan(X, u, sp).read), ids = SP.map(sp => sp.id); if (!ids.length) return J({ ok: true, rows: [] });
    const rows = (await db.prepare(`SELECT p.id, p.space, p.ttl, p.u, p.pub_t, CASE WHEN instr(v.ttl, ?)>0 THEN 1 ELSE 0 END AS hit FROM doc_pages p JOIN doc_vers v ON v.page=p.id AND v.rev=p.pub_rev WHERE p.del=0 AND p.st='pub' AND p.pub_rev>0 AND p.space IN (${ids.map(() => '?').join(',')}) AND (instr(v.ttl, ?)>0 OR instr(v.body, ?)>0 OR instr(p.tags, ?)>0) ORDER BY hit DESC, p.pub_t DESC LIMIT 50`).bind(s, ...ids, s, s, s).all()).results || [];
    return J({ ok: true, rows: rows.map(r => ({ id: r.id, space: r.space, ttl: r.ttl, pubT: r.pub_t || 0, inTitle: r.hit })) }); }
  if (p[1] === 'box' && m === 'GET') {   // 판 18 · B7: 보관함 — ack(확인이 필요한 공개 문서) · draft(쓸 수 있는 분류의 작성 중 · 미공개 수정) · old(폐지 문서)
    const k = ['ack', 'draft', 'old'].includes(q.get('k')) ? q.get('k') : 'ack', SP = (await spaces()).map(sp => ({ sp, c: docCan(X, u, sp) })).filter(x => k === 'draft' ? x.c.write : x.c.read), ids = SP.map(x => x.sp.id); if (!ids.length) return J({ ok: true, rows: [] });
    const IN = ids.map(() => '?').join(','), sql = k === 'ack' ? `SELECT p.* FROM doc_pages p LEFT JOIN doc_reads r ON r.page=p.id AND r.uid=? WHERE p.del=0 AND p.st='pub' AND p.ack=1 AND p.pub_rev>0 AND COALESCE(r.ack_rev,0)<p.pub_rev AND p.space IN (${IN}) ORDER BY p.pub_t DESC LIMIT 300`
      : k === 'draft' ? `SELECT p.* FROM doc_pages p WHERE p.del=0 AND p.st<>'old' AND p.rev>p.pub_rev AND p.space IN (${IN}) ORDER BY p.u DESC LIMIT 300` : `SELECT p.* FROM doc_pages p WHERE p.del=0 AND p.st='old' AND p.pub_rev>0 AND p.space IN (${IN}) ORDER BY p.u DESC LIMIT 300`;
    const rows = (await db.prepare(sql).bind(...(k === 'ack' ? [u.id] : []), ...ids).all()).results || [];
    return J({ ok: true, rows: rows.map(g => ({ id: g.id, space: g.space, ttl: k === 'draft' ? g.ttl : (g.pub_ttl || g.ttl), pubT: k === 'draft' ? g.u : (g.pub_t || g.u), by: g.by_uid, st: g.st, rev: g.rev, pubRev: g.pub_rev })) });
  }
  if (p[1] !== 'pages') return NF();
  if (!p[2] && m === 'GET') {   // 묶음의 쪽 목록: 읽는 사람 = 공개된 쪽(폐지 포함), 고치는 사람 = 전부
    const sp = await db.prepare(`SELECT * FROM doc_spaces WHERE id=? AND del=0`).bind(q.get('space') || '').first(), c = sp ? docCan(X, u, sp) : { read: false }; if (!c.read) return NF(); const M = {};
    ((await db.prepare(`SELECT page, rev, ack_rev FROM doc_reads WHERE uid=? AND page IN (SELECT id FROM doc_pages WHERE space=?)`).bind(u.id, sp.id).all()).results || []).forEach(r => M[r.page] = r);
    const rows = (await db.prepare(`SELECT id, space, parent, ttl, st, rev, pub_rev, pub_ttl, ack, dl, tags, ord, by_uid, u, pub_t FROM doc_pages WHERE space=? AND del=0 ORDER BY ord, ttl LIMIT 2000`).bind(sp.id).all()).results || [];
    return J({ ok: true, space: { id: sp.id, nm: sp.nm, kind: sp.kind }, can: { write: c.write ? 1 : 0 }, rows: rows.filter(g => c.write || g.pub_rev > 0).map(g => Object.assign(pgRow(g, M[g.id]), c.write ? {} : { ttl: g.pub_ttl || g.ttl, rev: g.pub_rev })) });
  }
  const body = () => { const ttl = str(b.ttl, 80), r = gwRich(b.body == null ? { b: [] } : b.body), tags = str(b.tags, 80); return !ttl ? '제목을 입력해 주세요.' : !r ? '본문의 형식이 올바르지 않습니다(너무 길거나 지원하지 않는 서식).' : { ttl, body: JSON.stringify({ b: r.b }), tags }; };
  if (!p[2] && m === 'POST') {   // 새 쪽(작성 중)
    const sp = await db.prepare(`SELECT * FROM doc_spaces WHERE id=? AND del=0`).bind(str(b.space, 40)).first(); if (!sp || !docCan(X, u, sp).write) return NF(); const v = body(); if (typeof v === 'string') return E(v);
    const par = b.parent ? await db.prepare(`SELECT id FROM doc_pages WHERE id=? AND space=? AND del=0`).bind(str(b.parent, 40), sp.id).first() : null; if (b.parent && !par) return E('상위 문서를 찾을 수 없습니다.'); if ((await db.prepare(`SELECT COUNT(*) AS n FROM doc_pages WHERE space=? AND del=0`).bind(sp.id).first()).n >= 2000) return E('분류당 문서는 최대 2,000건까지 등록할 수 있습니다.');
    const id = rid('dp', 12); await db.batch([db.prepare(`INSERT INTO doc_pages(id, space, parent, ttl, body, st, rev, pub_rev, ack, dl, tags, ord, by_uid, t, u, del) VALUES(?,?,?,?,?,'draft',1,0,?,?,?,?,?,?,?,0)`).bind(id, sp.id, par ? par.id : '', v.ttl, v.body, b.ack ? 1 : 0, b.dl === 0 || b.dl === false ? 0 : 1, v.tags, Math.min(9999, Math.max(0, parseInt(b.ord, 10) || 0)), u.id, t, t),
      db.prepare(`INSERT INTO doc_vers(page, rev, ttl, body, by_uid, t) VALUES(?,?,?,?,?,?)`).bind(id, 1, v.ttl, v.body, u.id, t), bump(db)]); await audit(R, 'doc_new', `${sp.nm} / ${v.ttl}`); return J({ ok: true, id, rev: 1 });
  }
  const pg = await db.prepare(`SELECT * FROM doc_pages WHERE id=? AND del=0`).bind(p[2]).first(), C = await docPageCan(R, pg, X); if (!pg || !C.read || (!C.write && !(pg.pub_rev > 0))) return NF();
  const files = async () => (await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY t`).bind('doc:' + pg.id).all()).results || [];
  if (!p[3] && m === 'GET') {   // 읽는 사람 = 공개된 판, 고치는 사람 = 작업본(?pub=1이면 공개된 판). 열면 조회 기록이 남음
    const pubV = pg.pub_rev > 0 ? await db.prepare(`SELECT rev, ttl, body, by_uid, t, pub_t, note FROM doc_vers WHERE page=? AND rev=?`).bind(pg.id, pg.pub_rev).first() : null, work = C.write && q.get('pub') !== '1';
    if (pubV && !work) await db.prepare(`INSERT INTO doc_reads(page, uid, rev, t, ack_rev, ack_t) VALUES(?,?,?,?,0,0) ON CONFLICT(page, uid) DO UPDATE SET rev=MAX(doc_reads.rev, excluded.rev), t=excluded.t`).bind(pg.id, u.id, pg.pub_rev, t).run();
    const mine = await db.prepare(`SELECT rev, ack_rev FROM doc_reads WHERE page=? AND uid=?`).bind(pg.id, u.id).first(), lk = C.write ? (await db.prepare(`SELECT l.uid, x.nm FROM doc_locks l JOIN users x ON x.id=l.uid WHERE l.page=? AND l.t>? AND l.uid<>?`).bind(pg.id, t - 120e3, u.id).all()).results || [] : [];
    return J({ ok: true, page: Object.assign(pgRow(pg, mine), work ? { ttl: pg.ttl, body: jp(pg.body, { b: [] }) } : { ttl: pubV.ttl, body: jp(pubV.body, { b: [] }), rev: pubV.rev, note: pubV.note || '', pubBy: pubV.by_uid }), work: work ? 1 : 0, files: await files(), editing: lk.map(x => ({ uid: x.uid, nm: x.nm })), can: { write: C.write ? 1 : 0, dl: C.write || pg.dl ? 1 : 0, ack: pg.ack && pg.st === 'pub' && pg.pub_rev > 0 && (!mine || mine.ack_rev < pg.pub_rev) ? 1 : 0 } });
  }
  if (p[3] === 'vers' && m === 'GET') {   // 판 기록: 읽는 사람에게는 공개됐던 판만
    if (p[4]) { const v = await db.prepare(`SELECT * FROM doc_vers WHERE page=? AND rev=?`).bind(pg.id, parseInt(p[4], 10) || 0).first(); if (!v || (!C.write && !v.pub_t)) return NF(); return J({ ok: true, rev: v.rev, ttl: v.ttl, body: jp(v.body, { b: [] }), by: v.by_uid, t: v.t, pubT: v.pub_t || 0, note: v.note || '' }); }
    return J({ ok: true, rows: ((await db.prepare(`SELECT v.rev, v.ttl, v.by_uid, v.t, v.pub_t, v.note, x.nm FROM doc_vers v LEFT JOIN users x ON x.id=v.by_uid WHERE v.page=?${C.write ? '' : ' AND v.pub_t>0'} ORDER BY v.rev DESC LIMIT 300`).bind(pg.id).all()).results || []).map(v => ({ rev: v.rev, ttl: v.ttl, by: v.by_uid, byNm: v.nm || '', t: v.t, pubT: v.pub_t || 0, note: v.note || '', cur: v.rev === pg.pub_rev ? 1 : 0 })) });
  }
  if (p[3] === 'ack' && m === 'POST') { if (!(pg.pub_rev > 0) || pg.st !== 'pub') return E('게시된 문서만 열람 확인할 수 있습니다.', 409); await db.batch([db.prepare(`INSERT INTO doc_reads(page, uid, rev, t, ack_rev, ack_t) VALUES(?,?,?,?,?,?) ON CONFLICT(page, uid) DO UPDATE SET rev=MAX(doc_reads.rev, excluded.rev), ack_rev=excluded.ack_rev, ack_t=excluded.ack_t`).bind(pg.id, u.id, pg.pub_rev, t, pg.pub_rev, t), bump(db)]); return J({ ok: true, rev: pg.pub_rev }); }
  if (p[3] === 'dl' && p[4] && m === 'POST') {   // 첨부 내려받기 전에 부름: 권한을 보고 기록을 남긴 뒤 파일 주소를 내줌(파일 자체는 gw/files가 같은 권한으로 다시 확인)
    const f = await db.prepare(`SELECT id, nm FROM gw_files WHERE id=? AND own=? AND del=0`).bind(p[4], 'doc:' + pg.id).first(); if (!f) return NF(); if (!C.write && !pg.dl) return E('이 문서의 첨부 파일은 다운로드가 제한되어 있습니다.', 403);
    await db.prepare(`INSERT INTO doc_dl(page, fid, uid, t) VALUES(?,?,?,?)`).bind(pg.id, f.id, u.id, t).run(); return J({ ok: true, url: 'gw/files/' + f.id }); }
  if (!C.write) return NF();
  /* ── 여기부터 고치는 사람 ── */
  if (p[3] === 'reads' && m === 'GET') { const rd = (await db.prepare(`SELECT r.uid, r.rev, r.t, r.ack_rev, r.ack_t, x.nm, x.dept FROM doc_reads r JOIN users x ON x.id=r.uid WHERE r.page=? ORDER BY r.t DESC LIMIT 2000`).bind(pg.id).all()).results || [], dl = (await db.prepare(`SELECT d.fid, d.uid, d.t, x.nm, f.nm AS fnm FROM doc_dl d JOIN users x ON x.id=d.uid LEFT JOIN gw_files f ON f.id=d.fid WHERE d.page=? ORDER BY d.t DESC LIMIT 500`).bind(pg.id).all()).results || [];
    return J({ ok: true, pubRev: pg.pub_rev, reads: rd.map(r => ({ uid: r.uid, nm: r.nm, dept: r.dept || '', rev: r.rev, t: r.t, ackRev: r.ack_rev, ackT: r.ack_t })), acked: rd.filter(r => r.ack_rev >= pg.pub_rev && pg.pub_rev > 0).length, dls: dl.map(d => ({ fid: d.fid, file: d.fnm || '', uid: d.uid, nm: d.nm, t: d.t })) }); }
  if (m !== 'POST') return NF();
  if (p[3] === 'edit') { await db.prepare(`INSERT INTO doc_locks(page, uid, t) VALUES(?,?,?) ON CONFLICT(page, uid) DO UPDATE SET t=excluded.t`).bind(pg.id, u.id, b.off ? 0 : t).run(); return J({ ok: true, rev: pg.rev, editing: ((await db.prepare(`SELECT l.uid, x.nm FROM doc_locks l JOIN users x ON x.id=l.uid WHERE l.page=? AND l.t>? AND l.uid<>?`).bind(pg.id, t - 120e3, u.id).all()).results || []).map(x => ({ uid: x.uid, nm: x.nm })) }); }
  const conflict = async () => { const c = await db.prepare(`SELECT p.rev, p.ttl, p.body, p.u, p.by_uid, x.nm FROM doc_pages p LEFT JOIN users x ON x.id=p.by_uid WHERE p.id=?`).bind(pg.id).first(); return J({ ok: false, err: '다른 사용자가 먼저 저장하였습니다. 변경 내용을 확인한 후 다시 수정해 주세요.', cur: c ? { rev: c.rev, ttl: c.ttl, body: jp(c.body, { b: [] }), by: c.by_uid, byNm: c.nm || '', u: c.u } : null }, 409); };
  const save = async (v, note) => {   // 내가 본 판(b.rev)이 지금도 최신일 때만 — 판 기록 넣기와 작업본 바꾸기가 한 묶음
    if (!Number.isInteger(b.rev)) return E('수정 대상 판 번호(rev)가 필요합니다.'); if (b.rev !== pg.rev) return conflict(); if (pg.rev >= 5000) return E('개정 이력이 최대치에 도달했습니다. 새 문서로 분리해 주세요.', 409);
    try { await db.batch([crGuard(db, `EXISTS (SELECT 1 FROM doc_pages WHERE id=? AND del=0 AND rev=?)`, pg.id, pg.rev), db.prepare(`INSERT INTO doc_vers(page, rev, ttl, body, by_uid, t, note) VALUES(?,?,?,?,?,?,?)`).bind(pg.id, pg.rev + 1, v.ttl, v.body, u.id, t, note || ''),
      db.prepare(`UPDATE doc_pages SET ttl=?, body=?, tags=?, ack=?, dl=?, ord=?, parent=?, rev=rev+1, by_uid=?, u=? WHERE id=?`).bind(v.ttl, v.body, v.tags == null ? pg.tags : v.tags, v.ack == null ? pg.ack : v.ack, v.dl == null ? pg.dl : v.dl, v.ord == null ? pg.ord : v.ord, v.parent == null ? pg.parent : v.parent, u.id, t, pg.id), bump(db)]); }
    catch (e) { if (crRace(e) || /UNIQUE/i.test(String(e && e.message))) return conflict(); throw e; } return null; };
  if (!p[3]) { const v = body(); if (typeof v === 'string') return E(v); if (b.ack != null) v.ack = b.ack ? 1 : 0; if (b.dl != null) v.dl = b.dl ? 1 : 0; if (b.ord != null) v.ord = Math.min(9999, Math.max(0, parseInt(b.ord, 10) || 0));
    if(b.parent!=null){
      const pid=str(b.parent,40);
      if(pid){
        const parents=(await db.prepare(`WITH RECURSIVE up(id,parent) AS (
          SELECT id,parent FROM doc_pages WHERE id=? AND space=? AND del=0 UNION
          SELECT d.id,d.parent FROM doc_pages d JOIN up ON d.id=up.parent)
          SELECT id FROM up`).bind(pid,pg.space).all()).results;
        if(!parents.length)return E('상위 문서를 찾을 수 없습니다.');
        if(parents.some(x=>x.id===pg.id))return E('하위 문서를 상위 문서로 지정할 수 없습니다.');
      }
      v.parent=pid;
    }
    const r0 = await save(v); if (r0) return r0; return J({ ok: true, rev: pg.rev + 1 }); }
  if (p[3] === 'restore') { const o = await db.prepare(`SELECT ttl, body FROM doc_vers WHERE page=? AND rev=?`).bind(pg.id, parseInt(b.from, 10) || 0).first(); if (!o) return NF(); const r0 = await save({ ttl: o.ttl, body: o.body }, `${parseInt(b.from, 10)}판으로 복원`); if (r0) return r0; await audit(R, 'doc_restore', `${pg.ttl} ← ${parseInt(b.from, 10)}판`); return J({ ok: true, rev: pg.rev + 1 }); }
  if (p[3] === 'pub') {   // 작업본의 지금 판을 공개. 사규 · 교범은 개정 사유가 있어야 함(첫 공개는 「제정」)
    if (b.rev !== pg.rev) return conflict(); const note = str(b.note, 200) || (pg.pub_rev ? '' : '제정'); if ((C.sp.kind === 'rule' || C.sp.kind === 'manual') && note.length < 2) return E('개정 사유를 입력해 주세요.'); if (pg.pub_rev === pg.rev && pg.st === 'pub') return E('이미 게시된 판입니다.', 409);
    try { await db.batch([crGuard(db, `EXISTS (SELECT 1 FROM doc_pages WHERE id=? AND del=0 AND rev=?)`, pg.id, pg.rev), db.prepare(`UPDATE doc_vers SET pub_t=?, note=? WHERE page=? AND rev=?`).bind(t, note, pg.id, pg.rev), db.prepare(`UPDATE doc_pages SET st='pub', pub_rev=rev, pub_ttl=ttl, pub_t=?, u=? WHERE id=?`).bind(t, t, pg.id), bump(db)]); } catch (e) { if (crRace(e)) return conflict(); throw e; }
    await audit(R, 'doc_pub', `${C.sp.nm} / ${pg.ttl} ${pg.rev}판 — ${note}`); return J({ ok: true, pubRev: pg.rev }); }
  if (p[3] === 'old' || p[3] === 'live') { if (!(pg.pub_rev > 0)) return E('게시된 적이 없는 문서입니다.', 409); const r = await db.prepare(`UPDATE doc_pages SET st=?, u=? WHERE id=? AND st=?`).bind(p[3] === 'old' ? 'old' : 'pub', t, pg.id, p[3] === 'old' ? 'pub' : 'old').run(); if (!r.meta.changes) return E('이미 해당 상태입니다.', 409); await bump(db).run(); await audit(R, 'doc_' + p[3], `${pg.ttl} ${str(b.note, 120)}`); return J({ ok: true }); }   // 폐지 · 되살리기(폐지된 쪽도 읽을 수는 있음)
  if (p[3] === 'del') { if (pg.pub_rev > 0 && !X.adm) return E('게시 이력이 있는 문서는 문서 관리자만 삭제할 수 있습니다(폐지 처리는 가능합니다).', 403); if (await db.prepare(`SELECT 1 AS x FROM doc_pages WHERE parent=? AND del=0`).bind(pg.id).first()) return E('하위 문서가 있는 문서는 삭제할 수 없습니다.', 409); await db.batch([db.prepare(`UPDATE doc_pages SET del=1, u=? WHERE id=?`).bind(t, pg.id), bump(db)]); await audit(R, 'doc_del', pg.ttl); return J({ ok: true }); }
  if (p[3] === 'files' && !p[4]) { const ids = [...new Set((Array.isArray(b.files) ? b.files : []).map(x => str(x, 40)).filter(Boolean))]; if (!ids.length || ids.length > GW_FN) return E(`한 번에 최대 ${GW_FN}개까지 첨부할 수 있습니다.`); { const N = await fcN(db, 30); if ((await files()).length + ids.length > N) return E(`첨부 파일은 문서당 최대 ${N}개까지 등록할 수 있습니다.`); }   // W526-05
    const r = await db.batch([db.prepare(`UPDATE gw_files SET own=? WHERE own=? AND by_uid=? AND del=0 AND id IN (${ids.map(() => '?').join(',')})`).bind('doc:' + pg.id, 'tmp:' + u.id, u.id, ...ids), bump(db)]); if (r[0].meta.changes !== ids.length) return J({ ok: false, err: '일부 파일을 찾을 수 없습니다. 다시 업로드해 주세요.', n: r[0].meta.changes }, 409); await audit(R, 'doc_file', `${pg.ttl} +${ids.length}`); return J({ ok: true, files: await files() }); }
  if (p[3] === 'files' && p[4] && p[5] === 'del') { const r = await db.prepare(`UPDATE gw_files SET del=1 WHERE id=? AND own=? AND del=0`).bind(p[4], 'doc:' + pg.id).run(); if (!r.meta.changes) return NF(); await bump(db).run(); await audit(R, 'doc_file_del', `${pg.ttl} ${p[4]}`); return J({ ok: true }); }
  return NF();
}
/* ── 판 15: 자원 예약 — 회의실 · 차량 · 장비 ──
   겹침 막기: 예약을 넣는 문장 하나가 「그 자원 · 그 시간에 살아 있는 예약(승인 대기 · 확정)이 없을 때만」 넣음 → 두 사람이 같은 순간에 잡아도 하나만 들어감(묶음 · 잠금에 기대지 않음).
   끝 시각 = 다음 예약의 시작 시각은 겹침이 아님. 승인 대기도 자리를 잡고 있음(반려 · 취소되면 풀림).
   승인: 자원마다 「승인 필요」와 담당자(여러 명). 담당자가 없으면 관리자가 승인. 담당자 본인의 예약은 바로 확정. 승인 · 반려 · 취소 · 옮기기는 모두 「지금 상태가 그대로일 때만」 되는 한 문장.
   반복: 매일 · 매주 최대 30회 — 회차마다 따로 넣어, 겹치는 회차만 빠지고 나머지는 잡힘(어느 날이 빠졌는지 돌려줌) */
const RES_KIND = ['room', 'car', 'etc'], RES_STEP = 5 * 60e3, RES_MAX = 14 * 864e5, RES_AHEAD = 366 * 864e5, RES_LIVE = `('req','ok')`;
const RES_MINE = `(EXISTS (SELECT 1 FROM json_each(i.mgr) WHERE value=?) OR (?=1 AND i.mgr='[]'))`;   // 내가 승인하는 자원: 담당자이거나, 담당자가 없는 자원의 관리자. 묶는 값: 나, 관리자 여부(1/0)
async function resApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), adm = u.role === 'A' || !!u.mk;
  const mgrOf = it => { const a = jp(it.mgr, []); return Array.isArray(a) ? a : []; }, isMgr = it => { const a = mgrOf(it); return a.includes(u.id) || (adm && !a.length) || !!u.mk; };
  const itemOut = it => ({ id: it.id, kind: it.kind, nm: it.nm, note: it.note || '', appr: it.appr ? 1 : 0, mgr: mgrOf(it), maxh: it.maxh || 0, ord: it.ord || 0, can: { approve: isMgr(it) ? 1 : 0 } });
  const tz = await coTz(db), when = (s, e) => { const f = x => { const d = new Date(x + tz * 3600e3), z = n => String(n).padStart(2, '0'); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; }, a = f(s), c = f(e); return a.split(' ')[0] === c.split(' ')[0] ? `${a} ~ ${c.split(' ')[1]}` : `${a} ~ ${c}`; };
  const span = (s, e, it, free) => !Number.isInteger(s) || !Number.isInteger(e) || s % RES_STEP || e % RES_STEP ? '시각은 5분 단위로 지정해 주세요.' : e <= s ? '끝 시각이 시작 시각보다 늦어야 합니다.' : e - s > RES_MAX ? '한 번에 14일까지 예약할 수 있습니다.' : it.maxh && e - s > it.maxh * 3600e3 ? `이 자원은 한 번에 ${it.maxh}시간까지 예약할 수 있습니다.` : !free && s < t - 10 * 60e3 ? '지난 시간은 예약할 수 없습니다.' : s > t + RES_AHEAD ? '1년 뒤까지만 예약할 수 있습니다.' : '';
  const clash = async (item, s, e, skip) => { const c = await db.prepare(`SELECT b.id, b.uid, b.s, b.e, b.st, x.nm FROM res_books b LEFT JOIN users x ON x.id=b.uid WHERE b.item=? AND b.id<>? AND b.st IN ${RES_LIVE} AND b.s<? AND b.e>? ORDER BY b.s LIMIT 1`).bind(item, skip || '', e, s).first(); return c ? { id: c.id, uid: c.uid, nm: c.nm || '', s: c.s, e: c.e, st: c.st } : null; };
  const row = (r, full) => Object.assign({ id: r.id, item: r.item, uid: r.uid, s: r.s, e: r.e, ttl: r.ttl, st: r.st, grp: r.grp || '', t: r.t }, full ? { memo: r.memo || '', by: r.by_uid || '', decT: r.dec_t || 0, decMemo: r.dec_memo || '' } : {});
  /* 자원 */
  if (p[1] === 'items') {
    if (!p[2] && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT * FROM res_items WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(itemOut), can: { admin: adm ? 1 : 0 } });
    if (!adm || m !== 'POST') return NF();
    if (!p[2]) { const nm = str(b.nm, 30), kind = RES_KIND.includes(b.kind) ? b.kind : 'room'; if (!nm) return E('자원 이름을 입력해 주세요.'); const cur = b.id ? await db.prepare(`SELECT id FROM res_items WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
      if (await db.prepare(`SELECT 1 AS x FROM res_items WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first()) return E('같은 이름의 자원이 있습니다.'); if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM res_items WHERE del=0`).first()).n >= 200) return E('자원은 200개까지 만들 수 있습니다.');
      const ids = [...new Set((Array.isArray(b.mgr) ? b.mgr : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 10); let mgr = [];
      if (ids.length) { mgr = ((await db.prepare(`SELECT id FROM users WHERE del=0 AND role<>'V' AND (bot=0 OR demo=1) AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).map(x => x.id); if (mgr.length !== ids.length) return E('담당자는 승인 권한이 있는 사용자(조회 전용 제외)로 지정해 주세요.'); }
      const maxh = Math.min(336, Math.max(0, parseInt(b.maxh, 10) || 0)), id = cur ? cur.id : rid('ri');
      await db.batch([db.prepare(`INSERT INTO res_items(id, kind, nm, note, appr, mgr, maxh, ord, del, u) VALUES(?,?,?,?,?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, nm=excluded.nm, note=excluded.note, appr=excluded.appr, mgr=excluded.mgr, maxh=excluded.maxh, ord=excluded.ord, u=excluded.u`).bind(id, kind, nm, str(b.note, 120), b.appr ? 1 : 0, JSON.stringify(mgr), maxh, Math.min(999, Math.max(0, parseInt(b.ord, 10) || 0)), t), bump(db)]);
      await audit(R, 'res_item', `${nm} ${kind}${b.appr ? ' 승인 필요' : ''}`); return J({ ok: true, id }); }
    if (p[3] === 'del') { const r = await db.prepare(`UPDATE res_items SET del=1, u=? WHERE id=? AND del=0 AND NOT EXISTS (SELECT 1 FROM res_books WHERE item=res_items.id AND st IN ${RES_LIVE} AND e>?)`).bind(t, p[2], t).run(); if (!r.meta.changes) return E('예정된 예약이 있는 자원은 삭제할 수 없습니다. 예약을 먼저 취소해 주세요.', 409); await bump(db).run(); await audit(R, 'res_item_del', p[2]); return J({ ok: true }); }
    return NF();
  }
  /* 내 예약 · 내가 승인할 예약 */
  if (p[1] === 'my' && m === 'GET') {
    const mine = (await db.prepare(`SELECT * FROM res_books WHERE uid=? AND e>? ORDER BY s LIMIT 200`).bind(u.id, t - 30 * 864e5).all()).results || [];
    const todo = u.role === 'V' ? [] : (await db.prepare(`SELECT b.* FROM res_books b JOIN res_items i ON i.id=b.item WHERE b.st='req' AND b.e>? AND i.del=0 AND ${RES_MINE} ORDER BY b.s LIMIT 100`).bind(t, u.id, adm ? 1 : 0).all()).results || [];
    return J({ ok: true, t, mine: mine.map(r => row(r, 1)), todo: todo.map(r => row(r, 1)) });
  }
  if (p[1] !== 'books') return NF();
  /* 기간의 예약 현황: 누가 · 언제 · 무슨 일로(메모는 본인 · 담당자만). 자원 하나 또는 전체, 62일까지 */
  if (!p[2] && m === 'GET') {
    const from = parseInt(q.get('from'), 10), to = parseInt(q.get('to'), 10), item = q.get('item') || ''; if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from || to - from > 62 * 864e5) return E('기간은 최대 62일까지 지정해 주세요.');
    const I = {}; ((await db.prepare(`SELECT * FROM res_items WHERE del=0`).all()).results || []).forEach(it => I[it.id] = it); if (item && !I[item]) return NF();
    const rows = (await db.prepare(`SELECT * FROM res_books WHERE st IN ${RES_LIVE} AND s<? AND e>?${item ? ' AND item=?' : ''} ORDER BY s LIMIT 3000`).bind(to, from, ...(item ? [item] : [])).all()).results || [];
    return J({ ok: true, t, rows: rows.filter(r => I[r.item]).map(r => row(r, r.uid === u.id || isMgr(I[r.item]))) });
  }
  /* 예약하기(반복 포함) */
  if (!p[2] && m === 'POST') {
    if (u.role === 'V') return E('조회 권한으로는 예약할 수 없습니다.', 403);
    const it = await db.prepare(`SELECT * FROM res_items WHERE id=? AND del=0`).bind(str(b.item, 40)).first(); if (!it) return E('자원을 찾을 수 없습니다.');
    const ttl = str(b.ttl, 60), memo = str(b.memo, 300); if (!ttl) return E('사용 목적을 입력해 주세요.');
    const mg = isMgr(it), e0 = span(b.s, b.e, it, false); if (e0) return E(e0);
    const rep = b.rep && typeof b.rep === 'object' ? b.rep : null, every = rep ? (rep.every === 'd' ? 864e5 : rep.every === 'w' ? 7 * 864e5 : 0) : 0, n = rep ? parseInt(rep.n, 10) : 1; if (rep && (!every || !Number.isInteger(n) || n < 2 || n > 30)) return E('반복은 매일 · 매주, 2 ~ 30회로 지정해 주세요.'); if (rep && b.e - b.s > every) return E('반복 간격보다 긴 예약은 반복할 수 없습니다.');
    if (b.s + every * ((rep ? n : 1) - 1) > t + RES_AHEAD) return E('1년 뒤까지만 예약할 수 있습니다.');
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM res_books WHERE uid=? AND st IN ${RES_LIVE} AND e>?`).bind(u.id, t).first()).n + (rep ? n : 1) > 60) return E('예정된 예약은 1인당 최대 60건까지 가능합니다. 불필요한 예약을 취소한 후 다시 시도해 주세요.', 429);
    const st=it.appr&&!mg?'req':'ok',grp=rep?rid('rg'):'',dbs=[],miss=[];
    const books=Array.from({length:n},(_,i)=>({s:b.s+i*every,e:b.e+i*every,id:rid('rb',12)}));
    const list=JSON.stringify(books);
    const overlaps=async()=>{
      miss.length=0;
      const rows=await db.prepare(`SELECT j.key i,b.id,b.uid,b.s,b.e,b.st,x.nm
        FROM json_each(?) j JOIN res_books b ON b.item=? AND b.st IN ${RES_LIVE}
          AND b.s<json_extract(j.value,'$.e') AND b.e>json_extract(j.value,'$.s')
        LEFT JOIN users x ON x.id=b.uid ORDER BY j.key,b.s`).bind(list,it.id).all();
      let prev=-1;
      for(const {i,...by} of rows.results)if(i!==prev){
        prev=i;miss.push({s:books[i].s,e:books[i].e,by});
      }
      if(miss.length)return J({ok:false,books:[],miss,clash:miss[0].by,
        err:rep?'겹치는 회차가 있어 전체 예약을 저장하지 않았습니다.':'그 시간에는 이미 다른 예약이 있습니다.'},409);
    };
    /* 3.126.10: 반복 예약이 일부 겹치면 먼저 겹친 날짜를 알려 주고, 사용자가 「겹친 날 빼고 예약」(skip)을 고르면 나머지만 한 거래로 저장 */
    let conflict=await overlaps(),use=books;
    if(conflict&&rep&&b.skip===1&&miss.length<n){const bad=new Set(miss.map(x=>x.s));use=books.filter(x=>!bad.has(x.s));conflict=null;}
    if(conflict)return conflict;
    const n2=use.length,list2=JSON.stringify(use),skipped=miss.slice();
    dbs.push(crGuard(db,`EXISTS(SELECT 1 FROM res_items WHERE id=? AND del=0 AND u IS ?)
      AND (SELECT COUNT(*) FROM res_books WHERE uid=? AND st IN ${RES_LIVE} AND e>?)+?<=60`,it.id,it.u,u.id,t,n2),
      db.prepare(`INSERT INTO res_books(id,item,uid,s,e,ttl,memo,st,grp,t,u)
        SELECT j.value->>'id',?,?,j.value->>'s',j.value->>'e',?,?,?,?,?,?
        FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM res_books b WHERE b.item=?
          AND b.st IN ${RES_LIVE} AND b.s<(j.value->>'e') AND b.e>(j.value->>'s'))`)
        .bind(it.id,u.id,ttl,memo,st,grp,t,t,list2,it.id),crGuard(db,'changes()=?',n2),
      bump(db),auditStmt(R,'res_book',it.nm+' '+when(use[0].s,use[0].e)+(rep?' ×'+n2+'/'+n:'')+' '+st));
    if(st==='req'){
      const to=mgrOf(it).length?mgrOf(it):(await db.prepare("SELECT id FROM users WHERE role='A' AND del=0 AND bot=0 LIMIT 10").all()).results.map(x=>x.id);
      fanPlan(R,dbs,[...new Set(to)].filter(x=>x!==u.id).map(uid=>({uid,k:'res',op:{pg:'rs',id:use[0].id},
        ttl:'[자원 예약 승인 요청] '+it.nm,ln:[u.nm+' · '+when(use[0].s,use[0].e)+(n2>1?' 외 '+(n2-1)+'회':''),ttl]})));
    }
    const z=await crBatch(db,dbs);if(z.err)return await overlaps()||z.err;
    return J({ok:true,st,grp,books:use,miss:skipped});
  }
  const bk = await db.prepare(`SELECT * FROM res_books WHERE id=?`).bind(p[2]).first(), it = bk ? await db.prepare(`SELECT * FROM res_items WHERE id=?`).bind(bk.item).first() : null; if (!bk || !it) return NF();
  const mg = u.role !== 'V' && isMgr(it), own = bk.uid === u.id;
  if (!p[3] && m === 'GET') { if (!own && !mg) return NF(); return J({ ok: true, book: row(bk, 1), item: itemOut(it) }); }
  if (m !== 'POST') return NF();
  const memo = str(b.memo, 200), tell = async (ttl, ln) => { if (bk.uid !== u.id) await crNote(R, [{ uid: bk.uid, k: 'res', op: { pg: 'rs', id: bk.id }, ttl, ln }]); };
  if (p[3] === 'ok' || p[3] === 'rej') {   // 승인 · 반려: 담당자만, 승인 대기일 때만
    if (!mg) return NF(); if (p[3] === 'rej' && memo.length < 2) return E('반려 사유를 입력해 주세요.');
    const r = await db.prepare(`UPDATE res_books SET st=?, by_uid=?, dec_t=?, dec_memo=?, u=? WHERE id=? AND st='req'`).bind(p[3], u.id, t, memo, t, bk.id).run(); if (!r.meta.changes) return E(bk.st === 'req' ? CR_RACE : '승인 대기 중인 예약이 아닙니다.', 409);
    await bump(db).run(); await audit(R, 'res_' + p[3], `${it.nm} ${when(bk.s, bk.e)} ${memo}`); await tell(`[자원 예약 ${p[3] === 'ok' ? '승인' : '반려'}] ${it.nm}`, [when(bk.s, bk.e) + ' · ' + bk.ttl, memo ? `${p[3] === 'ok' ? '메모' : '사유'}: ${memo}` : '']); return J({ ok: true, st: p[3] });
  }
  if (p[3] === 'cancel') {   // 취소: 본인(끝나기 전까지) 또는 담당자. 같은 반복의 뒤 회차까지 함께(all=1)
    if (!own && !mg) return NF(); if (!mg && bk.e <= t) return E('이미 종료된 예약은 취소할 수 없습니다.', 409); if (!own && memo.length < 2) return E('취소 사유를 입력해 주세요.');
    const all = b.all && bk.grp ? 1 : 0, r = await db.prepare(`UPDATE res_books SET st='cancel', by_uid=?, dec_t=?, dec_memo=?, u=? WHERE st IN ${RES_LIVE} AND ${all ? `grp=? AND uid=? AND s>=?` : `id=?`}`).bind(u.id, t, memo, t, ...(all ? [bk.grp, bk.uid, bk.s] : [bk.id])).run();
    if (!r.meta.changes) return E('이미 취소 또는 반려된 예약입니다.', 409); await bump(db).run(); await audit(R, 'res_cancel', `${it.nm} ${when(bk.s, bk.e)}${all ? ` 외 ${r.meta.changes - 1}건` : ''} ${memo}`);
    await tell(`[자원 예약 취소] ${it.nm}`, [when(bk.s, bk.e) + ' · ' + bk.ttl, memo ? `사유: ${memo}` : '']); return J({ ok: true, n: r.meta.changes });
  }
  if (p[3] === 'move') {   // 시간 옮기기 · 용도 고치기: 본인(시작 전) 또는 담당자. 옮긴 자리가 비어 있을 때만 되는 한 문장. 승인이 필요한 자원을 본인이 옮기면 다시 승인 대기
    if (!own && !mg) return NF(); if (bk.st !== 'req' && bk.st !== 'ok') return E('취소 또는 반려된 예약은 변경할 수 없습니다.', 409); if (!mg && bk.e <= t) return E('이미 종료된 예약은 변경할 수 없습니다.', 409);
    const s = b.s == null ? bk.s : b.s, e = b.e == null ? bk.e : b.e, same = s === bk.s && e === bk.e, e0 = same ? '' : span(s, e, it, mg); if (e0) return E(e0); const ttl = b.ttl == null ? bk.ttl : str(b.ttl, 60); if (!ttl) return E('사용 목적을 입력해 주세요.');
    const st = same ? bk.st : it.appr && !mg ? 'req' : 'ok';
    const ops = [db.prepare(`UPDATE res_books SET s=?, e=?, ttl=?, memo=?, st=?, u=? WHERE id=? AND st=? AND s=? AND e=? AND NOT EXISTS (SELECT 1 FROM res_books o WHERE o.item=res_books.item AND o.id<>res_books.id AND o.st IN ${RES_LIVE} AND o.s<? AND o.e>?)`).bind(s, e, ttl, b.memo == null ? bk.memo : str(b.memo, 300), st, t, bk.id, bk.st, bk.s, bk.e, e, s), crGuard(db,'changes()=1'),bump(db),auditStmt(R,'res_move',`${it.nm} ${when(bk.s,bk.e)} → ${when(s,e)}`)];
    if(!same&&bk.uid!==u.id)fanPlan(R,ops,[{uid:bk.uid,k:'res',op:{pg:'rs',id:bk.id},
      ttl:`[자원 예약 변경] ${it.nm}`,ln:[`${when(bk.s,bk.e)} → ${when(s,e)}`,bk.ttl]}]);
    if (st === 'req' && bk.st !== 'req') fanPlan(R,ops, mgrOf(it).filter(x => x !== u.id).map(uid => ({ uid, k: 'res', op: { pg: 'rs', id: bk.id }, ttl: `[자원 예약 승인 요청] ${it.nm}`, ln: [`${u.nm} · ${when(s, e)} (시간 변경)`, ttl] })));
    if ((await crBatch(db,ops)).err) { const c = await clash(it.id, s, e, bk.id); return J({ ok: false, err: c ? '변경하려는 시간에 이미 다른 예약이 있습니다.' : CR_RACE, clash: c }, 409); }
    return J({ ok: true, st });
  }
  return NF();
}
/* ── 판 16: 계약 · 전자서명 ──
   흐름: 작성(draft) → 보내기(run: 순서대로 검토 rev · 서명 sign · 열람 view) → 완료(done) / 반려(rej) / 무효(void). 반려 · 무효는 고쳐서 다시 보낼 수 있음(판 rev이 오르고 순서가 처음부터).
   지문: 보낼 때 「계약의 고유 id · 제목 · 종류 · 상대방 · 금액 · 기간 · 본문 · 첨부(파일마다 SHA-256) · 처리 순서」를 정해진 순서의 글로 만들어 SHA-256을 굳힘. 보낸 뒤에는 내용을 고칠 수 없음.
         처리하는 사람은 자기가 본 지문을 함께 내야 하고(다르면 거절), 그 지문이 단계에 남음 → 「누가 · 언제 · 어느 내용에」 서명했는지 뒤에 대조할 수 있음. verify가 지금 저장된 내용으로 다시 계산해 대조함.
   본인 확인: 서명 단계는 비밀번호를 다시 넣고 이름을 그대로 적어야 함(10분에 5번 틀리면 잠시 막음). 검토 · 열람은 로그인만.
   동시 처리: 단계 처리 = 「내 차례 · 대기 · 문서가 진행 중 · 지문이 같을 때만」 되는 한 문장, 다음 단계로 넘기기 = 「그 처리가 방금 들어갔을 때만」 되는 한 문장(한 묶음). 넘기기만 빠진 경우는 문서를 열 때 바로잡음(ctrHeal).
   권한: 누구나(조회 전용 제외) 계약을 올릴 수 있음. 읽기 = 올린 사람 · 순서에 있는 사람 · 참조 · ctr 2단계(범위). 무효 · 종료 기록 = 올린 사람 · ctr 3단계. 기록(ctr_log)은 올린 사람 · ctr 3단계가 봄 */
const CTR_KIND = ['rev', 'sign', 'view', 'ext'], CTR_KNM = { rev: '검토', sign: '서명', view: '열람', ext: '외부 서명' }, CTR_CCY = ['KRW', 'JPY', 'USD', 'EUR', 'CNY'];
/* ══════════ 판 18: 게시판 ══════════
   게시판 종류: notice(공지 — wr 'adm'이면 관리자 · 게시판 담당자만 작성) · dept(글마다 작성자 부서, 같은 부서 + 관리자만 읽음) · free(전 직원). 조회 전용(V)은 읽기만.
   필독: 담당자 · 관리자만 지정, 기한(pin_until, 빈 값 = 계속). 필독 글은 열람 현황(읽은 사람 · 안 읽은 사람)을 작성자 · 담당자가 봄 */
const BRD_KIND = ['notice', 'dept', 'free'];
async function brdBoard(db, id) { return id ? await db.prepare(`SELECT * FROM brd_boards WHERE id=? AND del=0`).bind(id).first() : null; }
async function brdCan(R, p, bd) {
  const u = R.me, adm = u.role === 'A' || !!u.mk; bd = bd || await brdBoard(R.db, p ? p.board : ''); if (!bd) return { read: false };
  const mgr = (jp(bd.mgr, []) || []).includes(u.id) || adm, read = bd.kind !== 'dept' || adm || !p || (p.dept && p.dept === (u.dept || ''));
  const write = u.role !== 'V' && (bd.wr === 'adm' ? mgr : bd.wr === 'dept' ? !!u.dept || adm : true) && (bd.kind !== 'dept' || !!u.dept || adm);
  return { read, write, mgr, edit: !!p && read && u.role !== 'V' && (p.by_uid === u.id || mgr), cmt: read && u.role !== 'V' && !!bd.cmt };
}
async function brdApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), adm = u.role === 'A' || !!u.mk;
  const td = await today(db), live = x => x.pin && (!x.pin_until || x.pin_until >= td);
  const deptOk = `(bd.kind<>'dept' OR ?=1 OR p.dept=?)`;   // 부서 게시판은 같은 부서 글만(관리자는 전부)
  const pubOk = `(p.by_uid=? OR ?=1 OR bd.mgr LIKE ? OR (p.pub<=? AND (p.end_d='' OR p.end_d>=?)))`, pubA = () => [u.id, adm ? 1 : 0, '%"' + u.id + '"%', t, td];   // 예약 게시 · 게시 기간: 작성자 · 담당자 · 관리자는 미리 봄
  const rowOut = (x, rd) => ({ id: x.id, board: x.board, ttl: x.ttl, by: x.by_uid, dept: x.dept || '', t: x.pub > x.t ? x.pub : x.t, u: x.u, pin: live(x) ? 1 : 0, pinUntil: x.pin_until || '', imp: x.imp ? 1 : 0, cmts: x.cmts || 0, views: x.views || 0, nf: x.nf || 0, likes: x.likes || 0, pub: x.pub || 0, endD: x.end_d || '', pop: x.pop ? 1 : 0, sched: x.pub > t ? 1 : 0, ended: x.end_d && x.end_d < td ? 1 : 0, read: rd ? 1 : 0 });
  /* 게시판 목록(안 읽은 글 수) */
  if (p[1] === 'boards') {
    if (!p[2] && m === 'GET') {
      const B = (await db.prepare(`SELECT * FROM brd_boards WHERE del=0 ORDER BY ord, nm`).all()).results || [], out = [];
      const totals = new Map((await db.prepare(`SELECT p.board, COUNT(*) AS n, SUM(CASE WHEN r.uid IS NULL THEN 1 ELSE 0 END) AS un FROM brd_posts p JOIN brd_boards bd ON bd.id=p.board LEFT JOIN brd_reads r ON r.post=p.id AND r.uid=? WHERE bd.del=0 AND p.del=0 AND p.t>? AND ${deptOk} AND ${pubOk} GROUP BY p.board`).bind(u.id, t - 30 * 864e5, adm ? 1 : 0, u.dept || '', ...pubA()).all()).results.map(x=>[x.board,x]));
      for (const bd of B) { const c = await brdCan(R, null, bd), n = totals.get(bd.id)||{};
        out.push({ id: bd.id, nm: bd.nm, kind: bd.kind, wr: bd.wr, mgr: jp(bd.mgr, []) || [], cmt: bd.cmt ? 1 : 0, ord: bd.ord || 0, n30: n.n || 0, unread: n.un || 0, can: { write: c.write ? 1 : 0, mgr: c.mgr ? 1 : 0 } }); }
      return J({ ok: true, rows: out, can: { admin: adm ? 1 : 0 } });
    }
    if (!adm || m !== 'POST') return NF();
    if (!p[2]) { const nm = str(b.nm, 30), kind = BRD_KIND.includes(b.kind) ? b.kind : 'free', wr = ['adm', 'all'].includes(b.wr) ? b.wr : 'all'; if (!nm) return E('게시판 이름을 입력해 주세요.');
      const cur = b.id ? await brdBoard(db, str(b.id, 40)) : null; if (b.id && !cur) return NF(); if (await db.prepare(`SELECT 1 AS x FROM brd_boards WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first()) return E('같은 이름의 게시판이 있습니다.');
      if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM brd_boards WHERE del=0`).first()).n >= 40) return E('게시판은 최대 40개까지 등록할 수 있습니다.');
      const ids = [...new Set((Array.isArray(b.mgr) ? b.mgr : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 10); let mgr = [];
      if (ids.length) { mgr = ((await db.prepare(`SELECT id FROM users WHERE del=0 AND role<>'V' AND (bot=0 OR demo=1) AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).map(x => x.id); if (mgr.length !== ids.length) return E('담당자는 조회 전용이 아닌 사용자로 지정해 주세요.'); }
      const id = cur ? cur.id : rid('bd'), ord = Math.max(0, Math.min(999, parseInt(b.ord, 10) || (cur ? cur.ord : 50)));
      await db.prepare(`INSERT INTO brd_boards(id, nm, kind, wr, mgr, cmt, ord, del, u) VALUES(?,?,?,?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, kind=excluded.kind, wr=excluded.wr, mgr=excluded.mgr, cmt=excluded.cmt, ord=excluded.ord, u=excluded.u`).bind(id, nm, cur ? cur.kind : kind, wr, JSON.stringify(mgr), b.cmt === 0 || b.cmt === false ? 0 : 1, ord, t).run();
      await audit(R, 'brd_board', `${nm} ${kind}/${wr}`); return J({ ok: true, id }); }
    if (p[3] === 'del') { const r = await db.prepare(`UPDATE brd_boards SET del=1, u=? WHERE id=? AND del=0 AND NOT EXISTS (SELECT 1 FROM brd_posts WHERE board=brd_boards.id AND del=0)`).bind(t, p[2]).run(); if (!r.meta.changes) return E('게시글이 있는 게시판은 삭제할 수 없습니다. 게시글을 먼저 삭제해 주세요.', 409); await audit(R, 'brd_board_del', p[2]); return J({ ok: true }); }
    return NF();
  }
  /* 홈: 최근 공지 · 안 읽은 필독 */
  if (p[1] === 'home' && m === 'GET') {
    const R1 = (await db.prepare(`SELECT p.*, bd.nm AS bnm, r.uid AS rd FROM brd_posts p JOIN brd_boards bd ON bd.id=p.board AND bd.del=0 LEFT JOIN brd_reads r ON r.post=p.id AND r.uid=? WHERE p.del=0 AND bd.kind='notice' AND p.pub<=? AND (p.end_d='' OR p.end_d>=?) ORDER BY MAX(p.t, p.pub) DESC LIMIT 5`).bind(u.id, t, td).all()).results || [];
    const R2 = (await db.prepare(`SELECT p.*, bd.nm AS bnm FROM brd_posts p JOIN brd_boards bd ON bd.id=p.board AND bd.del=0 WHERE p.del=0 AND (p.pin=1 AND (p.pin_until='' OR p.pin_until>=?) OR p.pop=1) AND p.pub<=? AND (p.end_d='' OR p.end_d>=?) AND ${deptOk} AND NOT EXISTS (SELECT 1 FROM brd_reads r WHERE r.post=p.id AND r.uid=?) ORDER BY p.pop DESC, MAX(p.t, p.pub) DESC LIMIT 20`).bind(td, t, td, adm ? 1 : 0, u.dept || '', u.id).all()).results || [];
    return J({ ok: true, notice: R1.map(x => Object.assign(rowOut(x, x.rd), { bnm: x.bnm })), must: R2.map(x => Object.assign(rowOut(x, 0), { bnm: x.bnm })) });
  }
  if (p[1] !== 'posts') return NF();
  /* 목록 */
  if (!p[2] && m === 'GET') {
    const bd = await brdBoard(db, str(q.get('board'), 40)); if (!bd) return NF(); const c = await brdCan(R, null, bd);
    const kw = str(q.get('q'), 40), pg = Math.max(0, Math.min(200, parseInt(q.get('p'), 10) || 0)), N = 20, w = [`p.board=?`, `p.del=0`, deptOk, pubOk], a = [bd.id, adm ? 1 : 0, u.dept || '', ...pubA()];
    if (kw) { w.push(`(p.ttl LIKE ? ESCAPE '\\' OR x.nm LIKE ? ESCAPE '\\')`); const k = '%' + kw.replace(/[\\%_]/g, s => '\\' + s) + '%'; a.push(k, k); }
    const base = `FROM brd_posts p JOIN brd_boards bd ON bd.id=p.board LEFT JOIN users x ON x.id=p.by_uid WHERE ${w.join(' AND ')}`;
    const tot = (await db.prepare(`SELECT COUNT(*) AS n ${base}`).bind(...a).first()).n || 0;
    const pins = pg || kw ? [] : (await db.prepare(`SELECT p.*, r.uid AS rd ${base} AND p.pin=1 AND (p.pin_until='' OR p.pin_until>=?) AND p.pub<=? ORDER BY MAX(p.t, p.pub) DESC LIMIT 10`.replace('FROM brd_posts p', 'FROM brd_posts p LEFT JOIN brd_reads r ON r.post=p.id AND r.uid=?')).bind(u.id, ...a, td, t).all()).results || [];
    const rows = (await db.prepare(`SELECT p.*, r.uid AS rd ${base.replace('FROM brd_posts p', 'FROM brd_posts p LEFT JOIN brd_reads r ON r.post=p.id AND r.uid=?')} ORDER BY MAX(p.t, p.pub) DESC LIMIT ? OFFSET ?`).bind(u.id, ...a, N, pg * N).all()).results || [];
    return J({ ok: true, board: { id: bd.id, nm: bd.nm, kind: bd.kind }, pins: pins.map(x => rowOut(x, x.rd)), rows: rows.map(x => rowOut(x, x.rd)), total: tot, page: pg, per: N, can: { write: c.write ? 1 : 0, mgr: c.mgr ? 1 : 0 } });
  }
  /* 등록 */
  const parse = async (bd, cur) => {
    const ttl = str(b.ttl, 120); if (!ttl) return [null, '제목을 입력해 주세요.']; const body = gwRich(b.body == null ? { b: [] } : b.body); if (!body) return [null, '본문 형식이 올바르지 않습니다.'];
    if (JSON.stringify(body).length > 60000) return [null, '본문은 최대 40,000자까지 입력할 수 있습니다.'];
    const c = await brdCan(R, cur, bd), pin = b.pin ? 1 : 0, pu = str(b.pinUntil, 10); if (pin && !c.mgr) return [null, '필독 지정은 게시판 담당자 · 관리자만 할 수 있습니다.']; if (pu && !dOk(pu)) return [null, '필독 기한은 날짜(YYYY-MM-DD)로 입력해 주세요.'];
    const pop = b.pop ? 1 : 0; if (pop && !c.mgr) return [null, '팝업 공지는 게시판 담당자 · 관리자만 지정할 수 있습니다.'];
    const ed = str(b.endD, 10); if (ed && !dOk(ed)) return [null, '게시 종료일은 날짜(YYYY-MM-DD)로 입력해 주세요.']; if (ed && ed < td) return [null, '게시 종료일은 오늘 이후로 입력해 주세요.'];
    let pub = Number(b.pub) || 0; if (pub && (!Number.isFinite(pub) || pub > t + 90 * 864e5)) return [null, '예약 게시는 90일 이내로 지정해 주세요.']; if (cur && (cur.pub || 0) <= t) pub = cur.pub || 0; else if (pub <= t) pub = 0;   // 이미 게시된 글은 게시 시각을 바꾸지 않음
    if (pub && ed && new Date(pub + 9 * 3600e3).toISOString().slice(0, 10) > ed) return [null, '게시 종료일이 예약 게시일보다 빠릅니다.'];
    return [{ ttl, body: JSON.stringify(body), pin, pu: pin ? pu : '', imp: b.imp ? 1 : 0, pub, ed, pop }, ''];
  };
  if (!p[2] && m === 'POST') {
    const bd = await brdBoard(db, str(b.board, 40)); if (!bd) return NF(); const c = await brdCan(R, null, bd); if (!c.write) return E(bd.wr === 'adm' ? '이 게시판은 게시판 담당자 · 관리자만 작성할 수 있습니다.' : '게시글을 작성할 권한이 없습니다.', 403);
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM brd_posts WHERE by_uid=? AND t>?`).bind(u.id, t - 3600e3).first()).n >= 30) return E('게시글은 1시간에 최대 30건까지 등록할 수 있습니다.', 429);
    const [v, e] = await parse(bd, null); if (!v) return E(e); const id = rid('bp'), ids = [...new Set((Array.isArray(b.files) ? b.files : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 20); { const N = await fcN(db, 20); if (ids.length > N) return E(`첨부 파일은 게시글당 최대 ${N}개까지 등록할 수 있습니다.`); }   // W526-05
    const st = [db.prepare(`INSERT INTO brd_posts(id, board, dept, ttl, body, by_uid, pin, pin_until, imp, nf, pub, end_d, pop, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, bd.id, bd.kind === 'dept' ? (u.dept || '') : '', v.ttl, v.body, u.id, v.pin, v.pu, v.imp, 0, v.pub, v.ed, v.pop, t, t),
      db.prepare(`INSERT INTO brd_reads(post, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(id, u.id, t)];
    if (ids.length) st.push(db.prepare(`UPDATE gw_files SET own=? WHERE own=? AND by_uid=? AND del=0 AND id IN (${ids.map(() => '?').join(',')})`).bind('brd:' + id, 'tmp:' + u.id, u.id, ...ids));
    await db.batch(st); if (ids.length) await db.prepare(`UPDATE brd_posts SET nf=(SELECT COUNT(*) FROM gw_files WHERE own=? AND del=0) WHERE id=?`).bind('brd:' + id, id).run();
    await audit(R, 'brd_post', `${bd.nm} ${v.ttl}${v.pin ? ' 필독' : ''}`); return J({ ok: true, id });
  }
  const x = await db.prepare(`SELECT * FROM brd_posts WHERE id=? AND del=0`).bind(p[2]).first(); if (!x) return NF(); const bd = await brdBoard(db, x.board); if (!bd) return NF(); const c = await brdCan(R, x, bd); if (!c.read) return NF();
  if (x.by_uid !== u.id && !c.mgr && (x.pub > t || (x.end_d && x.end_d < td))) return NF();   // 예약 게시 전 · 게시 종료 후에는 작성자 · 담당자만
  const files = async () => (await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY t`).bind('brd:' + x.id).all()).results || [];
  if (!p[3] && m === 'GET') {
    const first = !(await db.prepare(`SELECT 1 AS y FROM brd_reads WHERE post=? AND uid=?`).bind(x.id, u.id).first());
    if (first) await db.batch([db.prepare(`INSERT INTO brd_reads(post, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(x.id, u.id, t), db.prepare(`UPDATE brd_posts SET views=views+1 WHERE id=?`).bind(x.id)]);
    const cm = (await db.prepare(`SELECT id, uid, body, t FROM brd_cmts WHERE post=? AND del=0 ORDER BY t LIMIT 300`).bind(x.id).all()).results || [];
    const nr = (await db.prepare(`SELECT COUNT(*) AS n FROM brd_reads WHERE post=?`).bind(x.id).first()).n || 0;
    const lk = !!(await db.prepare(`SELECT 1 AS y FROM brd_likes WHERE post=? AND uid=?`).bind(x.id, u.id).first());
    return J({ ok: true, post: Object.assign(rowOut(x, 1), { views: (x.views || 0) + (first ? 1 : 0), body: jp(x.body, { b: [] }), board: bd.id, bnm: bd.nm, kind: bd.kind, reads: nr, liked: lk ? 1 : 0 }), files: await files(), cmts: cm.map(k => ({ id: k.id, uid: k.uid, x: k.body, t: k.t, mine: k.uid === u.id ? 1 : 0 })), can: { edit: c.edit ? 1 : 0, mgr: c.mgr ? 1 : 0, cmt: c.cmt ? 1 : 0, reads: (c.mgr || x.by_uid === u.id) ? 1 : 0 } });
  }
  if (p[3] === 'reads' && m === 'GET') {
    if (!c.mgr && x.by_uid !== u.id) return E('열람 현황은 작성자 · 게시판 담당자만 볼 수 있습니다.', 403);
    const rd = (await db.prepare(`SELECT r.uid, r.t FROM brd_reads r JOIN users x ON x.id=r.uid WHERE r.post=? AND x.del=0 ORDER BY r.t`).bind(x.id).all()).results || [];
    const aud = (await db.prepare(`SELECT id FROM users WHERE del=0 AND (bot=0 OR demo=1) ${bd.kind === 'dept' ? 'AND dept=?' : ''} ORDER BY dept, nm`).bind(...(bd.kind === 'dept' ? [x.dept || ''] : [])).all()).results || [], rs = new Set(rd.map(y => y.uid));
    return J({ ok: true, read: rd, unread: aud.map(y => y.id).filter(id => !rs.has(id)) });
  }
  if (m !== 'POST') return NF();
  if (p[3] === 'like') {   // 좋아요: 누르면 켜고, 다시 누르면 끔
    if (u.role === 'V') return E('조회 전용 사용자는 좋아요를 누를 수 없습니다.', 403); const on = !!(await db.prepare(`SELECT 1 AS y FROM brd_likes WHERE post=? AND uid=?`).bind(x.id, u.id).first());
    await db.batch([on ? db.prepare(`DELETE FROM brd_likes WHERE post=? AND uid=?`).bind(x.id, u.id) : db.prepare(`INSERT INTO brd_likes(post, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(x.id, u.id, t), db.prepare(`UPDATE brd_posts SET likes=(SELECT COUNT(*) FROM brd_likes WHERE post=?) WHERE id=?`).bind(x.id, x.id)]);
    return J({ ok: true, liked: on ? 0 : 1, likes: (await db.prepare(`SELECT likes FROM brd_posts WHERE id=?`).bind(x.id).first()).likes });
  }
  if (p[3] === 'cmt') {
    if (p[4] && p[5] === 'del') { const k = await db.prepare(`SELECT * FROM brd_cmts WHERE id=? AND post=? AND del=0`).bind(p[4], x.id).first(); if (!k) return NF(); if (k.uid !== u.id && !c.mgr) return E('본인 댓글만 삭제할 수 있습니다.', 403);
      await db.batch([db.prepare(`UPDATE brd_cmts SET del=1 WHERE id=?`).bind(k.id), db.prepare(`UPDATE brd_posts SET cmts=(SELECT COUNT(*) FROM brd_cmts WHERE post=? AND del=0) WHERE id=?`).bind(x.id, x.id)]); return J({ ok: true }); }
    if (!c.cmt) return E(bd.cmt ? '댓글을 작성할 권한이 없습니다.' : '이 게시판은 댓글을 사용하지 않습니다.', 403); const v = str(b.x, 1000); if (!v) return E('댓글 내용을 입력해 주세요.');
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM brd_cmts WHERE uid=? AND t>?`).bind(u.id, t - 600e3).first()).n >= 30) return E('잠시 후 다시 시도해 주세요.', 429);
    const id = rid('bc'); await db.batch([db.prepare(`INSERT INTO brd_cmts(id, post, uid, body, t) VALUES(?,?,?,?,?)`).bind(id, x.id, u.id, v, t), db.prepare(`UPDATE brd_posts SET cmts=(SELECT COUNT(*) FROM brd_cmts WHERE post=? AND del=0) WHERE id=?`).bind(x.id, x.id)]);
    return J({ ok: true, id });
  }
  if (!c.edit) return E('작성자 · 게시판 담당자만 수정 · 삭제할 수 있습니다.', 403);
  if (p[3] === 'del') { await db.prepare(`UPDATE brd_posts SET del=1, u=? WHERE id=?`).bind(t, x.id).run(); await audit(R, 'brd_post_del', `${bd.nm} ${x.ttl}`); return J({ ok: true }); }
  if (p[3] === 'files') {
    if (p[4] && p[5] === 'del') { const r = await db.prepare(`UPDATE gw_files SET del=1 WHERE id=? AND own=? AND del=0`).bind(p[4], 'brd:' + x.id).run(); if (!r.meta.changes) return NF(); }
    else { const ids = [...new Set((Array.isArray(b.files) ? b.files : []).map(y => str(y, 40)).filter(Boolean))].slice(0, 20); if (!ids.length) return E('첨부할 파일을 선택해 주세요.');
      { const N = await fcN(db, 20); if ((await files()).length + ids.length > N) return E(`첨부 파일은 게시글당 최대 ${N}개까지 등록할 수 있습니다.`); }   // W526-05: 회사 첨부 개수 한도
      const r = await db.prepare(`UPDATE gw_files SET own=? WHERE own=? AND by_uid=? AND del=0 AND id IN (${ids.map(() => '?').join(',')})`).bind('brd:' + x.id, 'tmp:' + u.id, u.id, ...ids).run(); if (r.meta.changes !== ids.length) return E('일부 파일을 찾을 수 없습니다. 다시 업로드해 주세요.'); }
    await db.prepare(`UPDATE brd_posts SET nf=(SELECT COUNT(*) FROM gw_files WHERE own=? AND del=0), u=? WHERE id=?`).bind('brd:' + x.id, t, x.id).run(); return J({ ok: true, files: await files() });
  }
  if (!p[3]) {   // 수정 — 다른 사람이 먼저 고쳤으면(u가 다르면) 되돌림
    const [v, e] = await parse(bd, x); if (!v) return E(e);
    const r = await db.prepare(`UPDATE brd_posts SET ttl=?, body=?, pin=?, pin_until=?, imp=?, pub=?, end_d=?, pop=?, u=? WHERE id=? AND u=? AND del=0`).bind(v.ttl, v.body, v.pin, v.pu, v.imp, v.pub, v.ed, v.pop, t, x.id, Number(b.u) || 0).run();
    if (!r.meta.changes) return E('다른 사용자가 먼저 수정하였습니다. 새로 고침 후 다시 시도해 주세요.', 409); await audit(R, 'brd_post_edit', `${bd.nm} ${v.ttl}`); return J({ ok: true });
  }
  return NF();
}

/* ══════════ 판 18: 설문 ══════════
   만든 사람(작성 중 → 시작 → 마감). 대상: {all:1} 또는 {depts:[...], uids:[...]}. 익명이면 응답(sv_ans)에 사람을 남기지 않고, 참여 여부(sv_done)만 따로 둠.
   결과: 만든 사람 · 관리자는 언제나, res='all'이면 대상자도(응답했거나 마감 후). 마감일이 지나면 자동으로 응답을 받지 않음 */
const SV_T = ['one', 'multi', 'text', 'score'];
function svQs(Q) {
  if (!Array.isArray(Q) || !Q.length || Q.length > 30) return { err: '질문은 1 ~ 30개로 입력해 주세요.' }; const out = [], seen = new Set();
  for (const q of Q) { const t = SV_T.includes(q && q.type) ? q.type : '', x = str(q && q.q, 200), k = str(q && q.k, 12) || 'q' + (out.length + 1);
    if (!t || !x) return { err: '질문 내용과 유형을 모두 입력해 주세요.' }; if (seen.has(k) || !/^[a-z0-9_]{1,12}$/.test(k)) return { err: '질문 번호가 올바르지 않습니다.' }; seen.add(k);
    const o = { k, q: x, type: t }; if (q.req) o.req = 1;
    if (t === 'one' || t === 'multi') { const op = Array.isArray(q.opts) ? q.opts.map(v => str(v, 80)).filter(Boolean) : []; if (op.length < 2 || op.length > 20 || new Set(op).size !== op.length) return { err: `「${x}」의 보기는 서로 다르게 2 ~ 20개로 입력해 주세요.` }; o.opts = op; if (q.etc) o.etc = 1; }
    if (t === 'score') o.max = [5, 10].includes(+q.max) ? +q.max : 5;
    out.push(o); }
  return { qs: out };
}
function svAud(a) { if (!a || typeof a !== 'object' || a.all) return { all: 1 }; const depts = Array.isArray(a.depts) ? [...new Set(a.depts.map(x => str(x, 40)).filter(Boolean))].slice(0, 60) : [], uids = Array.isArray(a.uids) ? [...new Set(a.uids.map(x => str(x, 40)).filter(Boolean))].slice(0, 300) : []; return depts.length || uids.length ? { depts, uids } : { all: 1 }; }
const svIn = (a, u) => a.all ? true : (a.depts || []).includes(u.dept || '') || (a.uids || []).includes(u.id);
async function svPeople(db, a) { const R = (await db.prepare(`SELECT id, dept FROM users WHERE del=0 AND (bot=0 OR demo=1)`).all()).results || []; return R.filter(u => svIn(a, u)).map(u => u.id); }
async function svApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), adm = u.role === 'A' || !!u.mk, td = await today(db);
  const live = x => x.st === 'open' && (!x.due || x.due >= td), stOf = x => x.st === 'open' && x.due && x.due < td ? 'closed' : x.st;
  const out = (x, done) => { const a = jp(x.aud, { all: 1 }); return { id: x.id, ttl: x.ttl, by: x.by_uid, st: stOf(x), due: x.due || '', anon: x.anon ? 1 : 0, res: x.res, n: x.n || 0, nq: (jp(x.qs, []) || []).length, aud: a, t: x.open_t || x.t, done: done ? 1 : 0 }; };
  if (p[1] === 'list' && m === 'GET') {
    const box = ['todo', 'all', 'mine'].includes(q.get('box')) ? q.get('box') : 'todo';
    const rows = (await db.prepare(box === 'mine' ? `SELECT s.*, d.uid AS dn FROM sv_surveys s LEFT JOIN sv_done d ON d.sv=s.id AND d.uid=? WHERE s.del=0 AND s.by_uid=? ORDER BY s.u DESC LIMIT 200` : `SELECT s.*, d.uid AS dn FROM sv_surveys s LEFT JOIN sv_done d ON d.sv=s.id AND d.uid=? WHERE s.del=0 AND s.st<>'draft' ORDER BY s.open_t DESC LIMIT 300`).bind(...(box === 'mine' ? [u.id, u.id] : [u.id])).all()).results || [];
    let L = box === 'mine' ? rows : rows.filter(x => svIn(jp(x.aud, { all: 1 }), u) || x.by_uid === u.id || adm); if (box === 'todo') L = L.filter(x => live(x) && !x.dn && svIn(jp(x.aud, { all: 1 }), u));
    return J({ ok: true, rows: L.map(x => out(x, x.dn)) });
  }
  if (!p[1] && m === 'POST') {   // 등록 · 수정(작성 중일 때만)
    if (u.role === 'V') return E('조회 전용 사용자는 설문을 만들 수 없습니다.', 403); const ttl = str(b.ttl, 100); if (!ttl) return E('설문 제목을 입력해 주세요.');
    const Q = svQs(b.qs); if (Q.err) return E(Q.err); const due = str(b.due, 10); if (due && (!dOk(due) || due < td)) return E('마감일은 오늘 이후 날짜로 입력해 주세요.');
    const cur = b.id ? await db.prepare(`SELECT * FROM sv_surveys WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
    if (cur && cur.by_uid !== u.id && !adm) return E('만든 사람만 수정할 수 있습니다.', 403); if (cur && cur.st !== 'draft') return E('시작한 설문은 수정할 수 없습니다. 마감일만 바꿀 수 있습니다.', 409);
    if (!cur && (await db.prepare(`SELECT COUNT(*) AS n FROM sv_surveys WHERE by_uid=? AND t>?`).bind(u.id, t - 864e5).first()).n >= 20) return E('설문은 하루 20개까지 만들 수 있습니다.', 429);
    const id = cur ? cur.id : rid('sv'), aud = svAud(b.aud);
    await db.prepare(`INSERT INTO sv_surveys(id, ttl, intro, by_uid, aud, anon, res, due, qs, st, t, u) VALUES(?,?,?,?,?,?,?,?,?,'draft',?,?) ON CONFLICT(id) DO UPDATE SET ttl=excluded.ttl, intro=excluded.intro, aud=excluded.aud, anon=excluded.anon, res=excluded.res, due=excluded.due, qs=excluded.qs, u=excluded.u`)
      .bind(id, ttl, str(b.intro, 1000), cur ? cur.by_uid : u.id, JSON.stringify(aud), b.anon ? 1 : 0, b.res === 'all' ? 'all' : 'owner', due, JSON.stringify(Q.qs), cur ? cur.t : t, t).run();
    return J({ ok: true, id });
  }
  const x = p[1] ? await db.prepare(`SELECT * FROM sv_surveys WHERE id=? AND del=0`).bind(p[1]).first() : null; if (!x) return NF();
  const own = x.by_uid === u.id || adm, aud = jp(x.aud, { all: 1 }), inA = svIn(aud, u); if (!own && (x.st === 'draft' || !inA)) return NF();
  const done = !!(await db.prepare(`SELECT 1 AS y FROM sv_done WHERE sv=? AND uid=?`).bind(x.id, u.id).first()), st = stOf(x), canRes = own || (x.res === 'all' && (done || st === 'closed'));
  if (!p[2] && m === 'GET') { const mine = done && !x.anon ? await db.prepare(`SELECT ans FROM sv_ans WHERE sv=? AND uid=?`).bind(x.id, u.id).first() : null; const N = st === 'draft' ? 0 : (await svPeople(db, aud)).length;
    return J({ ok: true, sv: Object.assign(out(x, done), { intro: x.intro || '', qs: jp(x.qs, []), total: N }), mine: mine ? jp(mine.ans, {}) : null, can: { edit: own && x.st === 'draft' ? 1 : 0, own: own ? 1 : 0, ans: live(x) && inA && !done && u.role !== 'V' ? 1 : 0, res: canRes ? 1 : 0 } }); }
  if (p[2] === 'result' && m === 'GET') {
    if (!canRes) return E(x.res === 'all' ? '응답한 뒤 또는 마감 후에 결과를 볼 수 있습니다.' : '결과는 만든 사람만 볼 수 있습니다.', 403);
    const Q = jp(x.qs, []), A = ((await db.prepare(`SELECT uid, ans, t FROM sv_ans WHERE sv=? ORDER BY t`).bind(x.id).all()).results || []).map(r => ({ uid: x.anon ? '' : r.uid, a: jp(r.ans, {}) }));
    const res = Q.map(qq => { const o = { k: qq.k, q: qq.q, type: qq.type, n: 0 }; const V = A.map(r => r.a[qq.k]).filter(v => v != null && v !== '' && !(Array.isArray(v) && !v.length)); o.n = V.length;
      if (qq.type === 'one' || qq.type === 'multi') { o.opts = qq.opts.map(op => ({ op, c: V.filter(v => Array.isArray(v) ? v.includes(op) : v === op).length })); if (qq.etc) o.etc = A.filter(r => r.a[qq.k + '_etc']).map(r => ({ uid: r.uid, x: r.a[qq.k + '_etc'] })); }
      if (qq.type === 'score') { o.max = qq.max; o.avg = V.length ? Math.round(V.reduce((s2, v) => s2 + +v, 0) / V.length * 100) / 100 : 0; o.dist = Array.from({ length: qq.max }, (_, i) => V.filter(v => +v === i + 1).length); }
      if (qq.type === 'text') o.texts = A.filter(r => r.a[qq.k]).map(r => ({ uid: r.uid, x: r.a[qq.k] }));
      return o; });
    const ppl = await svPeople(db, aud), dn = new Set(((await db.prepare(`SELECT uid FROM sv_done WHERE sv=?`).bind(x.id).all()).results || []).map(r => r.uid));
    return J({ ok: true, n: A.length, total: ppl.length, res, missing: own ? ppl.filter(id => !dn.has(id)) : [] });
  }
  if (m !== 'POST') return NF();
  if (p[2] === 'ans') {
    if (u.role === 'V') return E('조회 전용 사용자는 응답할 수 없습니다.', 403); if (!inA) return E('이 설문의 대상자가 아닙니다.', 403); if (!live(x)) return E('응답 기간이 아닙니다.', 409); if (done) return E('이미 응답하였습니다.', 409);
    const Q = jp(x.qs, []), a = b.ans && typeof b.ans === 'object' ? b.ans : {}, o = {};
    for (const qq of Q) { let v = a[qq.k];
      if (qq.type === 'one') { if (v != null && v !== '' && !qq.opts.includes(v) && !(qq.etc && v === '__etc')) return E(`「${qq.q}」 보기를 다시 선택해 주세요.`); if (v) o[qq.k] = v; }
      else if (qq.type === 'multi') { v = Array.isArray(v) ? [...new Set(v)] : []; if (v.some(y => !qq.opts.includes(y) && !(qq.etc && y === '__etc'))) return E(`「${qq.q}」 보기를 다시 선택해 주세요.`); if (v.length) o[qq.k] = v; }
      else if (qq.type === 'score') { if (v != null && v !== '') { const n = parseInt(v, 10); if (!(n >= 1 && n <= qq.max)) return E(`「${qq.q}」 점수는 1 ~ ${qq.max}로 선택해 주세요.`); o[qq.k] = n; } }
      else { const s2 = str(v, 2000); if (s2) o[qq.k] = s2; }
      if (qq.etc) { const e2 = str(a[qq.k + '_etc'], 200); const picked = Array.isArray(o[qq.k]) ? o[qq.k].includes('__etc') : o[qq.k] === '__etc'; if (picked) { if (!e2) return E(`「${qq.q}」 기타 내용을 입력해 주세요.`); o[qq.k + '_etc'] = e2; } }
      if (qq.req && o[qq.k] == null) return E(`「${qq.q}」은(는) 필수 질문입니다.`); }
    const r = await db.prepare(`INSERT INTO sv_done(sv, uid, t) VALUES(?,?,?) ON CONFLICT DO NOTHING`).bind(x.id, u.id, t).run(); if (!r.meta.changes) return E('이미 응답하였습니다.', 409);
    await db.batch([db.prepare(`INSERT INTO sv_ans(id, sv, uid, ans, t) VALUES(?,?,?,?,?)`).bind(rid('sa'), x.id, x.anon ? '' : u.id, JSON.stringify(o), x.anon ? 0 : t), db.prepare(`UPDATE sv_surveys SET n=(SELECT COUNT(*) FROM sv_done WHERE sv=?) WHERE id=?`).bind(x.id, x.id)]);
    return J({ ok: true });
  }
  if (!own) return E('만든 사람만 처리할 수 있습니다.', 403);
  if (p[2] === 'open') { if (x.st !== 'draft') return E('이미 시작한 설문입니다.', 409); if (x.due && x.due < td) return E('마감일이 지났습니다. 마감일을 고친 뒤 시작해 주세요.');
    await db.prepare(`UPDATE sv_surveys SET st='open', open_t=?, u=? WHERE id=?`).bind(t, t, x.id).run(); await audit(R, 'sv_open', x.ttl); return J({ ok: true }); }
  if (p[2] === 'close') { if (x.st !== 'open') return E('진행 중인 설문이 아닙니다.', 409); await db.prepare(`UPDATE sv_surveys SET st='closed', u=? WHERE id=?`).bind(t, x.id).run(); await audit(R, 'sv_close', x.ttl); return J({ ok: true }); }
  if (p[2] === 'due') { const due = str(b.due, 10); if (due && (!dOk(due) || due < td)) return E('마감일은 오늘 이후 날짜로 입력해 주세요.'); await db.prepare(`UPDATE sv_surveys SET due=?, st=CASE WHEN st='closed' THEN 'open' ELSE st END, u=? WHERE id=?`).bind(due, t, x.id).run(); return J({ ok: true }); }
  if (p[2] === 'del') { await db.batch([db.prepare(`UPDATE sv_surveys SET del=1, u=? WHERE id=?`).bind(t, x.id), db.prepare(`DELETE FROM sv_ans WHERE sv=?`).bind(x.id), db.prepare(`DELETE FROM sv_done WHERE sv=?`).bind(x.id)]); await audit(R, 'sv_del', x.ttl); return J({ ok: true }); }
  return NF();
}

/* ══════════ 판 18: 제증명 ══════════
   종류: 재직증명서(emp) · 경력증명서(career, 발령 이력 포함). 본인이 신청 → 인사 담당(hr 3 · 범위 안)이 발급 또는 반려.
   발급 시 그때의 인사 정보 · 회사 정보를 data에 남기고, 발급 번호와 내용 지문(SHA-256)을 붙임 — 진위 확인은 번호 + 지문 앞 12자리. 회사 정보는 관리자가 입력 */
const CERT_K = { emp: '재직증명서', career: '경력증명서' };
async function certCo(db) { const R = (await db.prepare(`SELECT k, v FROM settings WHERE k IN ('co_nm','co_ceo','co_addr','co_tel','co_nm_en','co_ceo_en','co_addr_en')`).all()).results || [], o = { co_nm: '', co_ceo: '', co_addr: '', co_tel: '', co_nm_en: '', co_ceo_en: '', co_addr_en: '' };   /* 3.133.0 G3: 영문 증명서용 회사 영문 이름 · 대표자 · 주소 */ R.forEach(x => o[x.k] = x.v || ''); return o; }
const certCanon = d => JSON.stringify([d.no, d.kind, d.nm, d.eno, d.dept, d.ttl, d.join_d, d.leave_d || '', d.purpose, d.sub, d.issued, d.co_nm, d.co_ceo, (d.hist || []).map(h => [h.d, h.kind, h.dept || '', h.ttl || ''])].concat(d.cv >= 2 ? [d.co_addr || '', d.co_tel || ''] : []));   // W461-03: 2판부터 주소 · 대표 전화도 지문에(이미 발급된 1판은 그대로 유효)
async function certApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), adm = u.role === 'A' || !!u.mk, G = await aclOf(db, u, 'hr');
  const usr = async id => await db.prepare(`SELECT * FROM users WHERE id=? AND (bot=0 OR demo=1)`).bind(id).first();
  const out = (x, full) => { const o = { id: x.id, uid: x.uid, kind: x.kind, knm: CERT_K[x.kind] || x.kind, purpose: x.purpose, sub: x.sub, st: x.st, no: x.no, by: x.by_uid, memo: x.memo, prints: x.prints || 0, t: x.t, decT: x.dec_t || 0 }; if (full) { o.data = jp(x.data, {}); o.hash = x.hash; } return o; };
  if (p[1] === 'co') {
    if (m === 'GET') return J({ ok: true, co: await certCo(db), can: { edit: adm ? 1 : 0 } });
    if (m !== 'POST' || !adm) return NF();
    const V={};
    for(const [k,n] of Object.entries({co_nm:60,co_ceo:30,co_addr:120,co_tel:30,co_nm_en:80,co_ceo_en:40,co_addr_en:160}))
      if(typeof b[k]==='string') V[k]=str(b[k],n);
    if(!Object.keys(V).length) return E('저장할 회사 정보가 없습니다.');
    await db.batch(Object.entries(V).map(([k, v]) => db.prepare(`INSERT INTO settings(k, v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k, v)).concat([db.prepare(`DELETE FROM settings WHERE k='co_demo'`)])); await audit(R, 'cert_co', V.co_nm || ''); return J({ ok: true });   // W461-02: 직접 저장하면 시연 표시를 지움(빼기에서 지우지 않음)
  }
  if (p[1]==='my' && m==='GET' && q.get('summary')==='1')
    return J({ok:true,summary:await db.prepare(`SELECT COUNT(*) FILTER(WHERE st='req') AS req, COUNT(*) FILTER(WHERE st='ok' AND coalesce(nullif(dec_t,0),t)>=?) AS ok FROM cert_reqs WHERE uid=?`).bind(t-30*864e5,u.id).first()});
  if (p[1] === 'my' && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT * FROM cert_reqs WHERE uid=? ORDER BY t DESC LIMIT 100`).bind(u.id).all()).results || []).map(x => out(x)), kinds: CERT_K, handler: aclTop(G).lvl >= 3 ? 1 : 0 });
  if (p[1] === 'todo' && m === 'GET') {   // 처리할 신청(대기) + 최근 처리분
    const st = q.get('st') === 'done' ? 'done' : 'req', rows = (await db.prepare(`SELECT c.*, x.dept AS udept, x.hq AS uhq FROM cert_reqs c JOIN users x ON x.id=c.uid WHERE ${st === 'req' ? "c.st='req'" : "c.st<>'req'"} ORDER BY c.t DESC LIMIT 300`).all()).results || [];
    return J({ ok: true, rows: rows.filter(x => aclCan(G, u, 3, { id: x.uid, dept: x.udept, hq: x.uhq })).map(x => out(x)) });
  }
  if (p[1] === 'verify' && m === 'GET') {
    const no = str(q.get('no'), 30), h = str(q.get('h'), 64).toLowerCase(); if (!no || h.length < 12) return E('발급 번호와 확인 코드(12자리)를 입력해 주세요.');
    const x = await db.prepare(`SELECT * FROM cert_reqs WHERE no=? AND st='ok'`).bind(no).first(); await audit(R, 'cert_verify', no);
    if (!x || x.hash.slice(0, h.length) !== h) return J({ ok: true, valid: 0 }); const d = jp(x.data, {});
    return J({ ok: true, valid: (await sha(certCanon(d))) === x.hash ? 1 : 0, no: x.no, knm: CERT_K[x.kind], nm: d.nm, issued: d.issued });
  }
  if (!p[1] && m === 'POST') {
    if (b.uid && b.uid !== u.id) {   // 3.67.0: 퇴직자(로그인 불가)는 인사 담당이 대신 신청 · 발급 · 인쇄
      const tu = await usr(str(b.uid, 40)), te = tu && await db.prepare(`SELECT st FROM hr_emp WHERE uid=?`).bind(tu.id).first(); if (!tu || !aclCan(G, u, 3, tu)) return NF(); if (!(te && te.st === 'out')) return E('대신 신청은 퇴직자만 할 수 있습니다. 재직자는 본인이 「제증명」에서 신청합니다.', 409);   // W532-07: 인사 상태가 퇴직일 때만
      const kind = b.kind === 'career' ? 'career' : '', purpose = str(b.purpose, 60), sub = str(b.sub, 60); if (!kind) return E('퇴직자에게는 경력증명서만 대신 신청할 수 있습니다.'); if (!purpose) return E('용도를 입력해 주세요.');
      const id = rid('ce'); await db.prepare(`INSERT INTO cert_reqs(id, uid, kind, purpose, sub, st, t) VALUES(?,?,?,?,?,'req',?)`).bind(id, tu.id, kind, purpose, sub, t).run(); await audit(R, 'cert_req_for', `${tu.id} ${CERT_K[kind]}`); return J({ ok: true, id }); }
    if (u.role === 'V') return E('조회 전용 사용자는 신청할 수 없습니다.', 403); const kind = CERT_K[b.kind] ? b.kind : ''; if (!kind) return E('증명서 종류를 선택해 주세요.');
    const purpose = str(b.purpose, 60), sub = str(b.sub, 60); if (!purpose) return E('용도를 입력해 주세요.');
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM cert_reqs WHERE uid=? AND st='req'`).bind(u.id).first()).n >= 5) return E('처리 대기 중인 신청이 5건 있습니다. 처리된 뒤 다시 신청해 주세요.', 429);
    const id = rid('ce'); await db.prepare(`INSERT INTO cert_reqs(id, uid, kind, purpose, sub, st, t) VALUES(?,?,?,?,?,'req',?)`).bind(id, u.id, kind, purpose, sub, t).run(); await audit(R, 'cert_req', CERT_K[kind]); return J({ ok: true, id });
  }
  const x = p[1] ? await db.prepare(`SELECT * FROM cert_reqs WHERE id=?`).bind(p[1]).first() : null; if (!x) return NF(); const tu = await usr(x.uid); if (!tu) return NF();
  const mine = x.uid === u.id, hand = aclCan(G, u, 3, tu); if (!mine && !hand) return NF(); const gone = hand && !mine && x.kind === 'career' && ((await db.prepare(`SELECT st FROM hr_emp WHERE uid=?`).bind(tu.id).first()) || {}).st === 'out';   // W532-07   // 3.67.0: 퇴직자 증명은 담당이 인쇄
  if (!p[2] && m === 'GET') return J({ ok: true, c: out(x, x.st === 'ok'), who: { nm: tu.nm, dept: tu.dept || '', ttl: tu.ttl || '' }, can: { dec: hand && x.st === 'req' && (!mine || adm) ? 1 : 0, cancel: mine && x.st === 'req' ? 1 : 0, print: (mine || gone) && x.st === 'ok' ? 1 : 0 } });
  if (m !== 'POST') return NF();
  if (p[2] === 'cancel') { if (!mine || x.st !== 'req') return E('처리 대기 중인 본인 신청만 취소할 수 있습니다.', 409); await db.prepare(`UPDATE cert_reqs SET st='cancel', dec_t=? WHERE id=?`).bind(t, x.id).run(); return J({ ok: true }); }
  if (p[2] === 'print') { if (!(mine || gone) || x.st !== 'ok') return NF(); await db.prepare(`UPDATE cert_reqs SET prints=prints+1 WHERE id=?`).bind(x.id).run(); await audit(R, 'cert_print', x.no); return J({ ok: true }); }
  if (p[2] === 'rej' || p[2] === 'ok') {
    if (!hand) return E('인사 담당자만 처리할 수 있습니다.', 403); if (x.st !== 'req') return E('이미 처리된 신청입니다.', 409); if (mine && !adm) return E('본인 신청은 다른 담당자가 처리해야 합니다.', 403);
    if (p[2] === 'ok' && x.kind === 'emp' && ((await db.prepare(`SELECT st FROM hr_emp WHERE uid=?`).bind(tu.id).first()) || {}).st === 'out') return E('퇴직자에게는 재직증명서를 발급할 수 없습니다. 반려 뒤 경력증명서로 신청해 주세요.', 409);   // W532-07
    if (p[2] === 'rej') { const memo = str(b.memo, 200); if (!memo) return E('반려 사유를 입력해 주세요.'); const r = await db.prepare(`UPDATE cert_reqs SET st='rej', memo=?, by_uid=?, dec_t=? WHERE id=? AND st='req'`).bind(memo, u.id, t, x.id).run(); if (!r.meta.changes) return E('이미 처리된 신청입니다.', 409); await audit(R, 'cert_rej', x.id); return J({ ok: true }); }
    const co = await certCo(db); if (!co.co_nm || !co.co_ceo) return E('회사 정보(회사명 · 대표자)가 입력되지 않았습니다. 「회사 정보」에서 먼저 입력해 주세요.');
    const e = await db.prepare(`SELECT * FROM hr_emp WHERE uid=?`).bind(tu.id).first() || {}; if (!e.join_d) return E('인사 카드에 입사일이 없습니다. 인사 카드를 먼저 확인해 주세요.');
    const td = await today(db), yr = td.slice(0, 4);
    const hist = x.kind === 'career' ? ((await db.prepare(`SELECT d, kind, chg FROM hr_moves WHERE uid=? AND applied=1 AND kind NOT IN ('fix', 'disc') ORDER BY d, t`).bind(tu.id).all()).results || []).map(h => { const c = jp(h.chg, {}); return { d: h.d, kind: h.kind, dept: c.dept || '', ttl: c.ttl || '' }; }) : [];
    for (let k = 0; k < 6; k++) {   // W461-01: 번호는 그해 가장 큰 번호 + 1, 같은 번호가 이미 있으면(동시 발급) 다시 계산
      const sq = await db.prepare(`INSERT INTO cert_seq(y, n) VALUES(?1, COALESCE((SELECT MAX(CAST(substr(no, 11) AS INTEGER)) FROM cert_reqs WHERE no LIKE ?2), 0) + 1) ON CONFLICT(y) DO UPDATE SET n = MAX(cert_seq.n, COALESCE((SELECT MAX(CAST(substr(no, 11) AS INTEGER)) FROM cert_reqs WHERE no LIKE ?2), 0)) + 1 RETURNING n`).bind(yr, `CERT-${yr}-%`).first(), no = `CERT-${yr}-${String(sq.n).padStart(4, '0')}`;   // W463-01
      const d = { cv: 2, no, kind: x.kind, nm: tu.nm, eno: e.eno || '', dept: tu.dept || '', ttl: tu.ttl || '', join_d: e.join_d, leave_d: e.leave_d || '', purpose: x.purpose, sub: x.sub, issued: td, co_nm: co.co_nm, co_ceo: co.co_ceo, co_addr: co.co_addr, co_tel: co.co_tel, hist };
      const h = await sha(certCanon(d)); let r;
      try { r = await db.prepare(`UPDATE cert_reqs SET st='ok', no=?, hash=?, data=?, by_uid=?, dec_t=? WHERE id=? AND st='req'`).bind(no, h, JSON.stringify(d), u.id, t, x.id).run(); }
      catch (er) { if (/UNIQUE/i.test(String(er && er.message))) continue; throw er; }
      if (!r.meta.changes) return E('이미 처리된 신청입니다.', 409); await audit(R, 'cert_ok', no); return J({ ok: true, no });
    }
    return E('다른 증명서가 동시에 발급되고 있습니다. 잠시 후 다시 시도해 주세요.', 409);
  }
  return NF();
}

/* ══════════ 판 18: 교육 관리대장 ══════════
   과정: cat law(법정 의무) · safety(안전 · 보안) · job(직무) · qual(자격 · 정기 훈련), valid_m = 유효 개월(0 = 한 번 이수로 끝), tgt = {all:1} 또는 {jobs:[], depts:[]}.
   상태: ok(유효) · soon(만료 60일 이내) · exp(만료) · none(대상인데 이수 기록 없음). 최신 「합격 · 확인됨」 기록 기준.
   권한: 본인 기록은 누구나 열람(ACL_SELF trn), 대장 열람 trn 2, 이수 등록 · 확인 · 삭제 trn 3(범위 안), 과정 관리는 관리자 또는 trn 3 전사 범위 */
const TRN_CAT = { law: '법정 의무', safety: '안전 · 보안', job: '직무', qual: '자격 · 정기 훈련' };
const trnAdd = (d, m) => { if (!m) return ''; const [y, mo, dd] = d.split('-').map(Number), x = new Date(Date.UTC(y, mo - 1 + m, dd)); if (x.getUTCDate() !== dd) x.setUTCDate(0); return x.toISOString().slice(0, 10); };
const trnTgt = (c, x) => { const g = jp(c.tgt, { all: 1 }); return g.all || (g.jobs || []).includes(x.job || 'gen') || (g.depts || []).includes(x.dept || ''); };
/* 3.47.0 개인 교육대장 확인 코드: 사람 · 출력일 · 그날까지의 확정 이수 기록(과정 · 이수일 · 만료일 · 결과)으로 계산 — 출력 뒤 기록이 바뀌면 다른 값 */
async function trnFp(uid, d, recs, C) {   // W473-01 3판(t3…): 카드에 찍히는 값 그대로 — 등록 과정은 과정 이름 · 근거 법령까지, 직접 입력은 교육 이름. 값을 바꾸거나 치환하지 않고 고정 순서 JSON 배열로 계산
  const CM = {}; (C || []).forEach(c => CM[c.id] = c);
  const row = r => { const c = r.course ? CM[r.course] || {} : {}; return JSON.stringify([r.course || '', r.course ? c.nm || '' : '', r.course ? c.law || '' : '', r.title || '', r.d, r.d2 || '', r.exp || '', r.res, r.hours == null ? '' : String(+r.hours), r.unit === 'd' ? 'd' : 'h', r.place || '', r.instr || '', r.area || '', r.kind || '', r.note || '']); };
  return 't3' + (await sha('trn3|' + JSON.stringify([uid, d, recs.filter(r => r.st === 'ok' && r.d <= d).map(row).sort()]))).slice(0, 10); }
const trnRec = (r, C) => ({ id: r.id, course: r.course, cnm: r.course ? (C.find(c => c.id === r.course) || {}).nm || '(삭제된 과정)' : r.title || '(기타 교육)', title: r.title || '', d: r.d, d2: r.d2 || '', exp: r.exp, hours: r.hours, unit: r.unit === 'd' ? 'd' : 'h', res: r.res, note: r.note, st: r.st, place: r.place || '', instr: r.instr || '', area: r.area || '', kind: r.kind || '' });
function trnSt(c, recs, td, soon) { const r = recs.filter(y => y.course === c.id && y.st === 'ok' && y.res === 'pass' && !y.del).sort((a, b) => a.d < b.d ? 1 : -1)[0]; if (!r) return { st: 'none' };
  return { st: !r.exp ? 'ok' : r.exp < td ? 'exp' : r.exp <= soon ? 'soon' : 'ok', d: r.d, exp: r.exp, rid: r.id }; }
async function trnApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), adm = u.role === 'A' || !!u.mk, G = await aclOf(db, u, 'trn'), top = aclTop(G);
  const td = await today(db), soon = (() => { const x = new Date(Date.parse(td + 'T00:00:00Z') + 60 * 864e5); return x.toISOString().slice(0, 10); })(), mgr = adm || (top.lvl >= 3 && top.scope === 'all');
  const om = await db.prepare(`SELECT v FROM meta WHERE k='trn_open'`).first(), open = !om || om.v !== '0';   // 3.46.3: 교육 관리대장 전사원 열람(감사 대비, 기본 켬) — 끄면 교육 담당만
  const courses = async () => ((await db.prepare(`SELECT * FROM trn_courses WHERE del=0 ORDER BY ord, nm`).all()).results || []);
  const cOut = c => ({ id: c.id, nm: c.nm, cat: c.cat, valid_m: c.valid_m, tgt: jp(c.tgt, { all: 1 }), hours: c.hours, prov: c.prov, law: c.law, ord: c.ord });
  const people = async () => ((await db.prepare(`SELECT x.id, x.nm, x.dept, x.hq, x.ttl, COALESCE(e.job,'gen') AS job FROM users x LEFT JOIN hr_emp e ON e.uid=x.id WHERE x.del=0 AND (x.bot=0 OR x.demo=1) ORDER BY x.hq, x.dept, x.nm`).all()).results || []);
  if (p[1] === 'my' && m === 'GET') {
    const me = (await people()).find(x => x.id === u.id) || { id: u.id, job: 'gen', dept: u.dept }, C = await courses(), recs = (await db.prepare(`SELECT * FROM trn_recs WHERE uid=? AND del=0 ORDER BY d DESC`).bind(u.id).all()).results || [];
    return J({ ok: true, req: C.filter(c => trnTgt(c, me)).map(c => Object.assign(cOut(c), trnSt(c, recs, td, soon))), recs: recs.map(r => trnRec(r, C)), courses: C.map(cOut), can: { ledger: (open || top.lvl >= 2) ? 1 : 0, open: open ? 1 : 0, edit: top.lvl >= 3 ? 1 : 0, mgr: mgr ? 1 : 0 } });
  }
  if (p[1] === 'courses') {
    if (m === 'GET') return J({ ok: true, rows: (await courses()).map(cOut), cats: TRN_CAT });
    if (m !== 'POST' || !mgr) return E('과정 관리는 관리자 또는 전사 교육 담당만 할 수 있습니다.', 403);
    if (p[2] && p[3] === 'del') { const r = await db.prepare(`UPDATE trn_courses SET del=1, u=? WHERE id=? AND del=0`).bind(t, p[2]).run(); if (!r.meta.changes) return NF(); await audit(R, 'trn_course_del', p[2]); return J({ ok: true }); }
    const nm = str(b.nm, 60); if (!nm) return E('과정 이름을 입력해 주세요.'); const cat = TRN_CAT[b.cat] ? b.cat : 'job', vm = parseInt(b.valid_m, 10) || 0; if (vm < 0 || vm > 120) return E('유효 기간은 0 ~ 120개월로 입력해 주세요.');
    const g = b.tgt && !b.tgt.all ? { jobs: (Array.isArray(b.tgt.jobs) ? b.tgt.jobs : []).filter(j => HR_JOB.includes(j)), depts: (Array.isArray(b.tgt.depts) ? b.tgt.depts : []).map(x => str(x, 40)).filter(Boolean).slice(0, 60) } : { all: 1 };
    if (!g.all && !g.jobs.length && !g.depts.length) return E('대상 직군이나 부서를 한 가지 이상 지정해 주세요.');
    if (b.crew) g.crew = 1;   // 3.59.0 승무 배정 필수(만료 · 미이수면 승무 배정에서 뺌)
    const cur = b.id ? await db.prepare(`SELECT id FROM trn_courses WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
    if (await db.prepare(`SELECT 1 AS x FROM trn_courses WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first()) return E('같은 이름의 과정이 있습니다.');
    const id = cur ? cur.id : rid('tc'), hours = Math.max(0, Math.min(999, +b.hours || 0));
    const op=db.prepare(`INSERT INTO trn_courses(id, nm, cat, valid_m, tgt, hours, prov, law, ord, u) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, cat=excluded.cat, valid_m=excluded.valid_m, tgt=excluded.tgt, hours=excluded.hours, prov=excluded.prov, law=excluded.law, ord=excluded.ord, u=excluded.u`)
      .bind(id, nm, cat, vm, JSON.stringify(g), hours, str(b.prov, 60), str(b.law, 80), Math.max(0, Math.min(999, parseInt(b.ord, 10) || 0)), t);
    const ops=[op];
    if(cur&&b.reapply){
      const start="date(coalesce(nullif(d2,''),d),'start of month','+'||?1||' months')";
      const exp=`CASE WHEN ?1=0 THEN '' ELSE min(strftime('%Y-%m-',${start})||substr(coalesce(nullif(d2,''),d),9,2),
        date(${start},'+1 month','-1 day')) END`;
      ops.push(db.prepare(`UPDATE trn_recs SET exp=${exp} WHERE course=?2 AND del=0 AND res='pass'
        AND coalesce(exp,'')<>${exp}`).bind(vm,id));
    }
    ops.push(db.prepare(`INSERT INTO audit(t,uid,act,tgt,ip_h,ua) VALUES(?,?,'trn_course',
      ?||CASE WHEN ? AND changes()>0 THEN ' 만료일 다시 계산 '||changes()||'건' ELSE '' END,?,?)`)
      .bind(t,u.id,nm,+(ops.length===2),R.ip,R.ua));
    const rr=await db.batch(ops);
    return J({ok:true,id,re:ops.length===3?rr[1].meta.changes:0}); }
  if (p[1] === 'ledger' && m === 'GET') {   // 대장: 범위 안 사람 × 과정 상태
    if (top.lvl < 2 && !open) return E('교육 관리대장은 교육 담당(열람 권한)만 볼 수 있습니다.', 403);
    const C = await courses(), P = (await people()).filter(x => open || aclCan(G, u, 2, x)), ids = new Set(P.map(x => x.id));
    const recs = ((await db.prepare(`SELECT * FROM trn_recs WHERE del=0`).all()).results || []).filter(r => ids.has(r.uid)), by = {}; recs.forEach(r => (by[r.uid] = by[r.uid] || []).push(r));
    const rows = P.map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', ttl: x.ttl || '', job: x.job, c: Object.fromEntries(C.filter(c => trnTgt(c, x)).map(c => [c.id, trnSt(c, by[x.id] || [], td, soon)])) }));
    const pend = recs.filter(r => r.st === 'req' && top.lvl >= 3 && P.some(x => x.id === r.uid && aclCan(G, u, 3, x))).map(r => ({ id: r.id, uid: r.uid, course: r.course, title: r.title || '', d: r.d, d2: r.d2 || '', hours: r.hours, unit: r.unit === 'd' ? 'd' : 'h', place: r.place || '', area: r.area || '', note: r.note || '', t: r.t }));
    return J({ ok: true, courses: C.map(cOut), rows, pend, td, open: open ? 1 : 0, can: { edit: top.lvl >= 3 ? 1 : 0, mgr: mgr ? 1 : 0 } });
  }
  if (p[1] === 'person' && p[2] && m === 'GET') {   // 3.47.0 개인 교육대장: 한 사람의 과정별 상태 + 전체 이수 이력(감사 대비 출력용). 본인 · 전 직원 열람이 켜져 있으면 누구나 · 꺼져 있으면 교육 담당(범위 안)
    const x = (await people()).find(y => y.id === p[2]); if (!x || (x.id !== u.id && !open && !aclCan(G, u, 2, x))) return NF();
    const e = await db.prepare(`SELECT eno, join_d, etype, grade, base FROM hr_emp WHERE uid=?`).bind(x.id).first() || {}, C = await courses(), recs = (await db.prepare(`SELECT * FROM trn_recs WHERE uid=? AND del=0 ORDER BY d DESC, t DESC`).bind(x.id).all()).results || [];
    const fp = await trnFp(x.id, td, recs, C), out = { ok: true, td, at: t, code: fp, can: { edit: aclCan(G, u, 3, x) ? 1 : 0 }, person: { uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', ttl: x.ttl || '', job: x.job, eno: e.eno || '', join_d: e.join_d || '', base: e.base || '' },
      req: C.filter(c => trnTgt(c, x)).map(c => Object.assign(cOut(c), trnSt(c, recs, td, soon))), recs: recs.map(r => trnRec(r, C)) };
    await audit(R, 'trn_person', x.id === u.id ? 'self' : x.nm); return J(out);
  }
  if (p[1] === 'verify' && m === 'GET') {   // 출력본 확인: 출력일 · 확인 코드가 지금 기록으로 다시 계산한 값과 같은지(기록이 바뀌었으면 다름)
    const uid = str(q.get('uid'), 40), d = str(q.get('d'), 10), code = str(q.get('code'), 20).toLowerCase(); if (!uid || !dOk(d) || !code) return E('사람 · 출력일 · 확인 코드를 모두 입력해 주세요.');
    const x = (await people()).find(y => y.id === uid); if (!x || (x.id !== u.id && !open && !aclCan(G, u, 2, x))) return NF();
    const recs = (await db.prepare(`SELECT * FROM trn_recs WHERE uid=? AND del=0 ORDER BY d DESC, t DESC`).bind(uid).all()).results || []; if (!code.startsWith('t3')) return J({ ok: true, same: 0, old: 1 });   // 이전 방식(t2 · 12/14 3.47.3 이전 출력본)은 과정 이름 변경을 못 잡아 다시 출력을 안내
    return J({ ok: true, same: (await trnFp(uid, d, recs, await courses())) === code ? 1 : 0 });
  }
  if (p[1] === 'open' && m === 'POST') {   // 전사원 열람 켜기 · 끄기(과정 관리 권한)
    if (!mgr) return E('설정은 관리자 또는 전사 교육 담당만 바꿀 수 있습니다.', 403);
    const on = b.on ? '1' : '0'; await db.prepare(`INSERT INTO meta(k, v) VALUES('trn_open', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(on).run(); await audit(R, 'trn_open', on); return J({ ok: true, open: +on });
  }
  if (p[1] === 'recs' && !p[2] && m === 'POST') {   // 이수 등록(여러 명 한 번에) 또는 본인 신고
    const title = b.course ? '' : str(b.title, 60), c = b.course ? await db.prepare(`SELECT * FROM trn_courses WHERE id=? AND del=0`).bind(str(b.course, 40)).first() : title ? { id: '', nm: title, hours: 0, valid_m: Math.max(0, Math.min(120, parseInt(b.valid_m, 10) || 0)) } : null;   // 3.47.1 과정 목록에 없는 교육: 교육 이름 · 유효 기간(선택)
    if (!c) return E(b.course ? '과정을 선택해 주세요.' : '과정을 고르거나 교육 이름을 입력해 주세요.');
    const d = str(b.d, 10); if (!dOk(d) || d > td) return E('이수일은 오늘 이전 날짜로 입력해 주세요.'); const res = b.res === 'fail' ? 'fail' : 'pass', hours = Math.max(0, Math.min(999, b.hours == null ? c.hours : +b.hours || 0)), note = str(b.note, 200);
    const d2 = b.d2 ? str(b.d2, 10) : ''; if (d2 && (!dOk(d2) || d2 < d || d2 > td || Date.parse(d2) - Date.parse(d) > 90 * 864e5)) return E('종료일은 시작일부터 90일 안, 오늘 이전 날짜로 입력해 주세요.');
    const place = str(b.place, 40), instr = str(b.instr, 40), area = ['dom', 'ovs'].includes(b.area) ? b.area : '', unit = b.unit === 'd' ? 'd' : 'h', kind0 = ['init', 'recur'].includes(b.kind) ? b.kind : '';

    const uids = [...new Set((Array.isArray(b.uids) ? b.uids : [u.id]).map(x => str(x, 40)).filter(Boolean))]; if (!uids.length) return E('대상자를 선택해 주세요.'); if (uids.length > 300) return E('한 번에 300명까지 등록할 수 있습니다. 나눠서 등록해 주세요.');   // W463-07: 넘치는 인원을 몰래 빼지 않음
    const self = uids.length === 1 && uids[0] === u.id && top.lvl < 3; const P = await people(), st = [];
    { const have = new Set(P.map(y => y.id)), miss = uids.filter(id => !have.has(id)); for (let i = 0; i < miss.length; i += 80) { const part = miss.slice(i, i + 80); ((await db.prepare(`SELECT x.id, x.nm, x.dept, x.hq, x.ttl, COALESCE(e.job,'gen') AS job FROM users x LEFT JOIN hr_emp e ON e.uid=x.id WHERE x.del=0 AND x.demo=2 AND x.id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(y => P.push(y)); } }   // W526-08: 가상 승무원(명부 전용)도 이수 등록 대상 — 배정 검사와 맞춤
    for (const id of uids) { const x = P.find(y => y.id === id); if (!x) return E('대상자를 찾을 수 없습니다.'); if (!self && !aclCan(G, u, 3, x)) return E(`${x.nm}님의 교육 기록을 등록할 권한이 없습니다.`, 403);
      st.push(db.prepare(`INSERT INTO trn_recs(id, uid, course, d, exp, hours, res, note, st, by_uid, t, place, instr, area, kind, d2, unit, title) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(rid('tr'), id, c.id, d, res === 'pass' ? trnAdd(d2 || d, c.valid_m) : '', hours, res, note, self ? 'req' : 'ok', u.id, t, place, instr, area, kind0, d2, unit, title)); }   // 초기/보수를 지정하지 않으면 비워 둠 — 화면이 날짜순으로 판단(그 과정의 가장 이른 기록 = 초기)
    await db.batch(st); await audit(R, self ? 'trn_self' : 'trn_rec', `${c.nm} ${uids.length}명 ${d}`); return J({ ok: true, n: uids.length, st: self ? 'req' : 'ok' });
  }
  if (p[1] === 'recs' && p[2] && m === 'POST') {
    const r = await db.prepare(`SELECT * FROM trn_recs WHERE id=? AND del=0`).bind(p[2]).first(); if (!r) return NF(); const x = (await people()).find(y => y.id === r.uid); if (!x) return NF();
    const own = r.uid === u.id && r.st === 'req';
    if (p[3] === 'del') { if (!own && !aclCan(G, u, 3, x)) return NF(); await db.prepare(`UPDATE trn_recs SET del=1 WHERE id=?`).bind(r.id).run(); await audit(R, 'trn_del', r.id); return J({ ok: true }); }
    if (p[3] === 'ok' || p[3] === 'rej') { if (!aclCan(G, u, 3, x)) return NF(); if (r.st !== 'req') return E('확인 대기 중인 기록이 아닙니다.', 409); if (r.uid === u.id && !adm) return E('본인 신고는 다른 담당자가 확인해야 합니다.', 403);
      await db.prepare(`UPDATE trn_recs SET st=?, by_uid=?, note=CASE WHEN ?='' THEN note ELSE ? END WHERE id=? AND st='req'`).bind(p[3] === 'ok' ? 'ok' : 'rej', u.id, str(b.memo, 200), str(b.memo, 200), r.id).run(); await audit(R, 'trn_' + p[3], r.id); return J({ ok: true }); }
  }
  return NF();
}

async function ctrFilesH(db, id) { const F = (await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY id`).bind('ctr:' + id).all()).results || [], out = [];
  for(let i=0;i<F.length;i+=2){
    const rows=(await db.prepare(`SELECT fid,data FROM gw_blobs WHERE fid IN (?,?) ORDER BY fid,no`)
      .bind(F[i].id,F[i+1]?.id??null).all()).results;
    for(const f of F.slice(i,i+2))out.push({...f,sha:await sha(rows.filter(r=>r.fid===f.id).map(r=>r.data).join(''))});
  }return out;}
const ctrCanon = (d, steps, fh) => JSON.stringify(['ctr1', d.id, d.ttl, d.kind, d.party, d.amt, d.ccy, d.s_d, d.e_d, d.auto ? 1 : 0, d.notice || 0, d.body, fh.map(f => [f.id, f.nm, f.size, f.sha]), steps.map(s => s.kind === 'ext' ? [s.no, s.kind, s.uid, ctrX(s).nm, ctrX(s).org] : [s.no, s.kind, s.uid])]);
/* E5(3.146.0) 회사 밖 상대방 서명 — 표를 늘리지 않고 ctr_steps 한 줄로 둠: kind='ext', uid='x:'+무작위(직원 아님), sig(JSON)에 상대방(nm · org · email)과 링크 상태(th 링크 지문 · ch 확인 코드 지문 · exp 만료 · lt 발급 시각 · vh/vx 열람 세션)를 담음.
   링크 = /sign/#문서.단계.비밀값(43자, 256비트) — 비밀값과 확인 코드는 저장하지 않고 지문만 둠. 화면 · 응답에는 th · ch · vh를 내보내지 않음(ctrXPub) */
const ctrX = s => { const x = s && s.sig ? jp(s.sig, {}) : {}; return x && typeof x === 'object' ? { nm: String(x.nm || ''), org: String(x.org || ''), email: String(x.email || ''), th: x.th || '', ch: x.ch || '', exp: +x.exp || 0, lt: +x.lt || 0, vh: x.vh || '', vx: +x.vx || 0, how: x.how || '', ua: x.ua || '' } : { nm: '', org: '', email: '', th: '', ch: '', exp: 0, lt: 0, vh: '', vx: 0, how: '', ua: '' }; };
const ctrXPub = s => { const x = ctrX(s); return { nm: x.nm, org: x.org, email: x.email, link: s.st === 'wait' && x.th ? 1 : 0, exp: s.st === 'wait' && x.th ? x.exp : 0 }; };
const ctrXBase = x => JSON.stringify({ x: 1, nm: x.nm, org: x.org, email: x.email });
const ctrIn = id => typeof id === 'string' && id.slice(0, 2) !== 'x:';   // 직원(알림 · 사용자 조회 대상)인지
const ctrSteps = async (db, id) => (await db.prepare(`SELECT * FROM ctr_steps WHERE doc=? ORDER BY no`).bind(id).all()).results || [];
const ctrLog = (R, id, act, note, hash) => R.db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,?,?,?,?,?)`).bind(id, R.me.id, act, now(), str(note || '', 300), hash || '', R.ip || '');
async function ctrCan(R, d, X0) { const u = R.me, db = R.db, X = X0 || await aclOf(db, u, 'ctr'), tu = { id: d.by_uid, dept: d.dept || '', hq: d.hq || '' }, own = d.by_uid === u.id, mgr = u.role !== 'V' && aclCan(X, u, 3, tu);
  let read = own || aclCan(X, u, 2, tu); if (!read && d.st !== 'draft') read = !!(await db.prepare(`SELECT 1 AS x FROM ctr_steps WHERE doc=? AND uid=? UNION ALL SELECT 1 FROM ctr_cc WHERE doc=? AND uid=? LIMIT 1`).bind(d.id, u.id, d.id, u.id).first()); return { read, own, mgr }; }
/* 처리는 들어갔는데 넘기기만 빠진 문서를 바로잡음(같은 조건의 한 문장이라 여러 번 불러도 한 번만 바뀜) */
/* 계약 번호 CT-연도-일련: 보내기에 성공한 쪽만 받음(동시에 두 번 눌러도 번호가 비지 않게). 번호 넣기가 빠졌으면 열 때 채움 */
async function ctrNo(db, d, t) { const y = new Date(t + (await coTz(db)) * 3600e3).getUTCFullYear(), sq = await db.prepare(`INSERT INTO gw_seq(k, n) VALUES(?, 1) ON CONFLICT(k) DO UPDATE SET n=gw_seq.n+1 RETURNING n`).bind('ctr|' + y).first(), dno = `CT-${y}-${String(sq ? sq.n : 0).padStart(4, '0')}`;
  await db.prepare(`UPDATE ctr_docs SET dno=? WHERE id=? AND dno=''`).bind(dno, d.id).run(); return (await db.prepare(`SELECT dno FROM ctr_docs WHERE id=?`).bind(d.id).first()).dno; }
async function ctrHeal(db, d) { if (d.st !== 'draft' && !d.dno) { await ctrNo(db, d, d.sent_t || now()); d = await db.prepare(`SELECT * FROM ctr_docs WHERE id=?`).bind(d.id).first(); } if (d.st !== 'run') return d; const s = await db.prepare(`SELECT st, t FROM ctr_steps WHERE doc=? AND no=?`).bind(d.id, d.cur).first(); if (!s || s.st === 'wait') return d;
  if (s.st === 'rej') await db.prepare(`UPDATE ctr_docs SET st='rej', u=? WHERE id=? AND st='run' AND cur=?`).bind(s.t, d.id, d.cur).run();
  else await db.prepare(`UPDATE ctr_docs SET st=CASE WHEN cur>=(SELECT MAX(no) FROM ctr_steps WHERE doc=ctr_docs.id) THEN 'done' ELSE 'run' END, done_t=CASE WHEN cur>=(SELECT MAX(no) FROM ctr_steps WHERE doc=ctr_docs.id) THEN ? ELSE 0 END, cur=CASE WHEN cur>=(SELECT MAX(no) FROM ctr_steps WHERE doc=ctr_docs.id) THEN cur ELSE cur+1 END, u=? WHERE id=? AND st='run' AND cur=?`).bind(s.t, s.t, d.id, d.cur).run();
  return await db.prepare(`SELECT * FROM ctr_docs WHERE id=?`).bind(d.id).first(); }
/* ══════════ 3.95.0 D2 홍보 · 마케팅 — 캠페인(특가 · 프로모션) · 콘텐츠 일정(작성 → 결재 → 게시) ══════════
   권한: 시스템 mkt — 2 조회 · 3 편집 · 4 관리(콘텐츠 승인 · 반려). 표는 처음 쓸 때 만듦(mk_rows). 시연 자료는 demo=1 */
let MK_TBL = 0; async function mkTbl(db) { if (MK_TBL) return; await db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS mk_rows(id TEXT PRIMARY KEY, kind TEXT, d0 TEXT DEFAULT '', d1 TEXT DEFAULT '', st TEXT DEFAULT '', data TEXT DEFAULT '{}', by_uid TEXT DEFAULT '', ok_by TEXT DEFAULT '', ok_t INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, t INTEGER, u INTEGER)`), db.prepare(`CREATE INDEX IF NOT EXISTS mk_rows_k ON mk_rows(kind, d0)`), db.prepare(`CREATE TABLE IF NOT EXISTS mk_px(d TEXT, k TEXT, p TEXT, src TEXT, med TEXT, camp TEXT, pv INTEGER DEFAULT 0, ses INTEGER DEFAULT 0, cv INTEGER DEFAULT 0, amt REAL DEFAULT 0, PRIMARY KEY(d, k, p, src, med, camp))`)]); MK_TBL = 1; }   /* 3.97.0 mk_px = 날짜 · 페이지 · 유입 경로별 합계만(사람 · IP는 남기지 않음) */
const MK_KIND = { camp: ['plan', 'run', 'done', 'cancel'], cont: ['draft', 'req', 'ok', 'rej', 'pub'], bud: [''], exp: [''], ptn: ['act', 'end'], pp: [''], voc: ['open', 'doing', 'done'], nps: [''], clip: [''] };   // 3.97.0 clip = 업계 동향 스크랩   // 3.96.0 예산 · 집행 · 제휴 · 제휴 실적 · 고객의 소리 · NPS
const MK_BC = ['online', 'sns', 'tv', 'print', 'ooh', 'event', 'tie', 'prod', 'etc'], MK_PK = ['card', 'agt', 'hotel', 'rent', 'etc'], MK_VCH = ['call', 'mail', 'web', 'sns', 'apt', 'cabin', 'etc'], MK_VTY = ['comp', 'praise', 'sug', 'ask'], MK_VCAT = ['fare', 'book', 'bag', 'delay', 'cabin', 'ground', 'refund', 'mile', 'etc'];
const MK_CK = ['sale', 'promo', 'event', 'tie'], MK_CH = ['web', 'app', 'ota', 'agt', 'gds', 'call', 'apt'], MK_CUR = ['KRW', 'JPY', 'USD'];
const MK_CT = ['pr', 'sns', 'news'], MK_SNS = ['ig', 'x', 'fb', 'yt', 'blog', 'line', 'kakao', 'tiktok'], MK_LANG = ['ko', 'ja', 'en', 'zh'];
const mkUrl = v => v === '' || (typeof v === 'string' && v.length <= 300 && /^https?:\/\/[^\s<>"']+$/.test(v));
function mkClean(kind, x) { if (!x || typeof x !== 'object' || Array.isArray(x) || JSON.stringify(x).length > 9000) return '내용이 너무 길거나 형식이 올바르지 않습니다.';
  const o = {}, s = (k, n) => typeof x[k] === 'string' ? x[k].trim().slice(0, n) : '', num = (v, hi) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= hi;
  if (kind === 'camp') { o.nm = s('nm', 60); if (!o.nm) return '캠페인 이름을 입력해 주세요.'; o.ck = MK_CK.includes(x.ck) ? x.ck : 'sale';
    for (const k of ['sd0', 'sd1', 'td0', 'td1']) { o[k] = s(k, 10); if (o[k] && !dOk(o[k])) return '날짜가 올바르지 않습니다(YYYY-MM-DD).'; }
    if (!o.sd0 || !o.sd1) return '판매 기간(시작 · 끝)을 입력해 주세요.'; if (o.sd1 < o.sd0) return '판매 기간의 끝이 시작보다 빠릅니다.'; if ((o.td0 && !o.td1) || (!o.td0 && o.td1)) return '탑승 기간은 시작과 끝을 함께 입력해 주세요.'; if (o.td0 && o.td1 < o.td0) return '탑승 기간의 끝이 시작보다 빠릅니다.';
    const R = Array.isArray(x.rts) ? x.rts : []; if (R.length > 30) return '노선은 30개까지 넣을 수 있습니다.'; o.rts = [...new Set(R.map(v => String(v || '').trim().toUpperCase()))].filter(Boolean); if (o.rts.some(v => !/^[A-Z]{3}-[A-Z]{3}$/.test(v))) return '노선은 ICN-NRT처럼 공항 코드 3자리 두 개로 입력해 주세요.';
    const F = Array.isArray(x.fares) ? x.fares : []; if (F.length > 10) return '운임은 10줄까지 넣을 수 있습니다.'; o.fares = [];
    for (const f of F) { if (!f || typeof f !== 'object') return '운임 줄이 올바르지 않습니다.'; const cls = typeof f.cls === 'string' ? f.cls.trim().slice(0, 20) : ''; if (!cls || !num(f.amt, 1e8) || !MK_CUR.includes(f.cur)) return '운임은 구분 · 금액(0 이상) · 통화(KRW · JPY · USD)를 입력해 주세요.'; o.fares.push({ cls, amt: f.amt, cur: f.cur, ow: f.ow ? 1 : 0 }); }
    if (x.seats != null && x.seats !== '' && !(Number.isInteger(x.seats) && x.seats >= 0 && x.seats <= 1e6)) return '좌석 수는 0 이상 정수로 입력해 주세요.'; o.seats = x.seats || 0;
    o.ch = Array.isArray(x.ch) ? [...new Set(x.ch.filter(v => MK_CH.includes(v)))] : []; o.code = s('code', 30); if (o.code && !/^[A-Za-z0-9_-]+$/.test(o.code)) return '캠페인 코드는 영문 · 숫자 · - · _ 만 씁니다(유입 경로 집계에 씀).';
    for (const k of ['bud', 'gPax', 'gRev']) { if (x[k] != null && x[k] !== '' && !num(x[k], 1e13)) return '예산 · 목표는 0 이상 숫자로 입력해 주세요.'; o[k] = x[k] || 0; } o.memo = s('memo', 500); o.land = s('land', 300); if (!mkUrl(o.land)) return '랜딩 페이지 주소는 http(s)://로 시작해야 합니다.'; return { o, d0: o.sd0, d1: o.sd1 }; }
  if (kind === 'cont') { o.ttl = s('ttl', 80); if (!o.ttl) return '제목을 입력해 주세요.'; o.ck = MK_CT.includes(x.ck) ? x.ck : 'sns'; o.d = s('d', 10); if (!dOk(o.d)) return '게시 예정일을 입력해 주세요.'; o.tm = s('tm', 5); if (o.tm && !/^([01]\d|2[0-3]):[0-5]\d$/.test(o.tm)) return '게시 시각은 HH:MM으로 입력해 주세요.';
    o.ch = Array.isArray(x.ch) ? [...new Set(x.ch.filter(v => MK_SNS.includes(v)))] : []; if (o.ck === 'sns' && !o.ch.length) return 'SNS 채널을 하나 이상 골라 주세요.'; if (o.ck !== 'sns') o.ch = [];
    o.lang = Array.isArray(x.lang) ? [...new Set(x.lang.filter(v => MK_LANG.includes(v)))] : []; o.body = s('body', 4000); o.camp = s('camp', 40); o.link = s('link', 300); if (!mkUrl(o.link)) return '게시 주소는 http(s)://로 시작해야 합니다.'; o.memo = s('memo', 300); return { o, d0: o.d, d1: o.d }; }
  if (kind === 'bud') { if (!(Number.isInteger(x.yr) && x.yr >= 2000 && x.yr <= 2100)) return '연도가 올바르지 않습니다.'; o.yr = x.yr; o.cat = MK_BC.includes(x.cat) ? x.cat : 'etc'; o.nm = s('nm', 60); if (!o.nm) return '예산 항목 이름을 입력해 주세요.'; if (!num(x.plan, 1e13)) return '예산 금액은 0 이상 숫자로 입력해 주세요.'; o.plan = x.plan; o.memo = s('memo', 300); return { o, d0: o.yr + '-01-01', d1: o.yr + '-12-31' }; }
  if (kind === 'exp') { o.bud = s('bud', 40); if (!o.bud) return '예산 항목을 골라 주세요.'; o.d = s('d', 10); if (!dOk(o.d)) return '집행일을 입력해 주세요.'; if (!num(x.amt, 1e12) || !x.amt) return '집행 금액은 0보다 큰 숫자로 입력해 주세요.'; o.amt = x.amt; o.vendor = s('vendor', 60); o.camp = s('camp', 40); o.memo = s('memo', 200); return { o, d0: o.d, d1: o.d }; }
  if (kind === 'ptn') { o.ck = MK_PK.includes(x.ck) ? x.ck : 'etc'; o.nm = s('nm', 60); if (!o.nm) return '제휴사 이름을 입력해 주세요.'; o.d0 = s('d0', 10); o.d1 = s('d1', 10); if (!dOk(o.d0) || !dOk(o.d1)) return '계약 기간(시작 · 끝)을 입력해 주세요.'; if (o.d1 < o.d0) return '계약 기간의 끝이 시작보다 빠릅니다.';
    if (x.rate != null && x.rate !== '' && !num(x.rate, 100)) return '수수료 · 할인율은 0 ~ 100(%)으로 입력해 주세요.'; o.rate = x.rate || 0; o.terms = s('terms', 500); o.ctr = s('ctr', 40); o.who = s('who', 40); o.memo = s('memo', 300); return { o, d0: o.d0, d1: o.d1 }; }
  if (kind === 'pp') { o.ptn = s('ptn', 40); if (!o.ptn) return '제휴사를 골라 주세요.'; o.ym = s('ym', 7); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.ym)) return '실적 월을 YYYY-MM으로 입력해 주세요.'; for (const k of ['n', 'amt', 'fee']) { if (x[k] != null && x[k] !== '' && !num(x[k], 1e13)) return '건수 · 매출 · 수수료는 0 이상 숫자로 입력해 주세요.'; o[k] = x[k] || 0; } if (!Number.isInteger(o.n)) return '건수는 정수로 입력해 주세요.'; o.memo = s('memo', 200); return { o, d0: o.ym + '-01', d1: o.ym + '-01' }; }
  if (kind === 'voc') { o.d = s('d', 10); if (!dOk(o.d)) return '접수일을 입력해 주세요.'; o.ch = MK_VCH.includes(x.ch) ? x.ch : 'etc'; o.ty = MK_VTY.includes(x.ty) ? x.ty : 'comp'; o.cat = MK_VCAT.includes(x.cat) ? x.cat : 'etc'; o.rt = s('rt', 7).toUpperCase(); if (o.rt && !/^[A-Z]{3}-[A-Z]{3}$/.test(o.rt)) return '노선은 ICN-NRT처럼 입력해 주세요.';
    o.flt = s('flt', 8).toUpperCase(); if (o.flt && !/^[A-Z0-9]{2}\d{1,4}$/.test(o.flt)) return '편명은 TW301처럼 입력해 주세요.'; o.body = s('body', 2000); if (!o.body) return '내용을 입력해 주세요.'; o.ans = s('ans', 1000); o.own = s('own', 40); return { o, d0: o.d, d1: o.d }; }
  if (kind === 'nps') { o.ym = s('ym', 7); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.ym)) return '조사 월을 YYYY-MM으로 입력해 주세요.'; o.src = s('src', 40) || '고객 만족도 조사'; if (!Array.isArray(x.c) || x.c.length !== 11 || !x.c.every(v => Number.isInteger(v) && v >= 0 && v <= 1e6) || !x.c.some(v => v > 0)) return '0 ~ 10점 응답 수 11칸을 0 이상 정수로 입력해 주세요(하나 이상은 1 이상).'; o.c = x.c; o.memo = s('memo', 200); return { o, d0: o.ym + '-01', d1: o.ym + '-01' }; }
  if (kind === 'clip') { o.ttl = s('ttl', 200); o.link = s('link', 600); if (!o.ttl || !o.link || !mkUrl(o.link)) return '기사 제목과 주소(http(s)://)가 필요합니다.'; o.src = s('src', 60); o.d = s('d', 10); if (!dOk(o.d)) return '기사 날짜가 올바르지 않습니다.'; o.nk = ['promo', 'route', 'ind'].includes(x.nk) ? x.nk : 'ind';   /* kind는 줄 종류와 겹치므로 nk */ o.al = Array.isArray(x.al) ? x.al.filter(v => typeof v === 'string').slice(0, 8).map(v => v.slice(0, 30)) : []; o.nid = s('nid', 20); o.lang = /^[a-z]{2}$/.test(x.lang || '') ? x.lang : ''; o.t = s('t', 30); o.memo = s('memo', 300); return { o, d0: o.d, d1: o.d }; }   /* W540-40 원래 언어 · 발행 시각 */
  return '종류가 올바르지 않습니다.'; }
/* 3.97.0 방문 집계(공개): 회사 홈페이지의 수집 코드가 보내는 페이지 보기 · 전환 → 날짜 · 페이지 · 유입 경로별 합계만 더함. 사이트 키 · 허용 주소가 맞지 않으면 조용히 무시 */
const MK_SE = /(^|\.)(google|naver|yahoo|bing|daum|baidu|duckduckgo|yandex|ecosia)\./i, MK_SO = /(^|\.)(instagram\.com|facebook\.com|fb\.com|t\.co|x\.com|twitter\.com|youtube\.com|youtu\.be|line\.me|kakao\.com|tiktok\.com|threads\.net|band\.us)$/i, MK_BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;
async function mkPx(req, db) {
  const o = req.headers.get('Origin') || '', H = { 'Cache-Control': 'no-store' }, done = ok => new Response(null, { status: 204, headers: Object.assign(H, ok && o ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {}) });
  if (req.method === 'OPTIONS') return done(1); if (req.method !== 'POST') return E('허용되지 않은 요청입니다.', 405);
  const t = await req.text(); if (new TextEncoder().encode(t).length > 1500) return E('요청이 너무 큽니다.', 413);   /* W540-42 UTF-8 바이트 기준 */ let b; try { b = JSON.parse(t); } catch (e) { return done(0); } if (!b || typeof b !== 'object') return done(0);
  if (MK_BOT.test(req.headers.get('User-Agent') || '')) return done(0);
  await mkTbl(db); const c = await db.prepare(`SELECT v FROM settings WHERE k='mk_px'`).first(), C = c ? jp(c.v, null) : null; if (!C || !C.key || b.k !== C.key) return done(0);
  if (Array.isArray(C.org) && C.org.length && !C.org.includes(o)) return done(0);
  const tx = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', cd = v => /^[A-Za-z0-9_.\-]{1,40}$/.test(v) ? v.toLowerCase() : '';
  let p = tx(b.p, 300).split(/[?#]/)[0].toLowerCase().replace(/\/\d{3,}(?=\/|$)/g, '/:n').replace(/\/(?=[^/]*[0-9])[a-z0-9_\-]{16,}(?=\/|$)/g, '/:id').replace(/\/[^/]*(%40|@)[^/]*(?=\/|$)/g, '/:x').replace(/[^a-z0-9/_.\-:%]/g, '').slice(0, 80) || '/';
  const us = cd(tx(b.us, 40)), um = cd(tx(b.um, 40)), camp = cd(tx(b.uc, 40)), ref = tx(b.r, 100).toLowerCase().replace(/^www\./, '');
  let src, med; if (us) { src = us; med = um || 'utm'; } else if (!ref) { src = '(direct)'; med = 'direct'; } else if (MK_SE.test(ref)) { src = ref.match(MK_SE)[2].toLowerCase(); med = 'organic'; } else if (MK_SO.test(ref)) { src = ref; med = 'social'; } else { src = /^[a-z0-9.\-]{1,60}$/.test(ref) ? ref : '(other)'; med = 'referral'; }
  const cv = b.ev === 'cv' ? 1 : 0, amt = cv && typeof b.v === 'number' && Number.isFinite(b.v) && b.v > 0 && b.v < 1e9 ? b.v : 0, ses = !cv && (b.n === 1 || b.n === true) ? 1 : 0, d = new Date(now() + 9 * 3600e3).toISOString().slice(0, 10);
  let pp = p, sr = src, md = med, cp = camp; const SID = C.sid || C.key, nr = await db.prepare(`SELECT COUNT(*) AS n FROM mk_px WHERE d=? AND k=?`).bind(d, SID).first(); if (nr && nr.n >= 3000) { pp = '(other)'; sr = '(other)'; md = 'other'; cp = ''; }   /* W540-31: 합계는 사이트 고정 식별자(sid)로 — 수집 키를 바꿔도 지난 통계가 이어짐 */   /* 하루 3,000줄이 넘으면 「기타」 한 줄로(마구 보낸 주소로 표가 불어나지 않게) */
  await db.prepare(`INSERT INTO mk_px(d, k, p, src, med, camp, pv, ses, cv, amt) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(d, k, p, src, med, camp) DO UPDATE SET pv=pv+excluded.pv, ses=ses+excluded.ses, cv=cv+excluded.cv, amt=amt+excluded.amt`).bind(d, SID, pp, sr, md, cp, cv ? 0 : 1, ses, cv, amt).run();
  return done(1); }
async function mkApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, t = now(), G = await aclOf(db, u, 'mkt'), lv = aclTop(G).lvl; await mkTbl(db);
  if (lv < 2) return NF();
  const out = x => Object.assign({ id: x.id, kind: x.kind, st: x.st, by: x.by_uid, okBy: x.ok_by || '', okT: x.ok_t || 0, demo: x.demo ? 1 : 0, t: x.t, u: x.u }, jp(x.data, {}));
  if (p[1] === 'list' && m === 'GET') { const kind = R.url.searchParams.get('kind'); if (kind !== 'all' && !MK_KIND[kind]) return E('종류가 올바르지 않습니다.'); let rows = [], cnt = {}, cut = [];   /* W540-29: 종류마다 따로 최근 순 한도(한 종류가 많아도 다른 종류가 사라지지 않게) · 전체 건수와 잘린 종류를 알려 줌 */
    const KS = kind === 'all' ? Object.keys(MK_KIND) : [kind], LIM = kind === 'all' ? 2000 : 5000, RS = await db.batch(KS.map(k => db.prepare(`SELECT * FROM mk_rows WHERE kind=? ORDER BY d0 DESC, t DESC LIMIT ?`).bind(k, LIM)).concat([db.prepare(`SELECT kind, COUNT(*) AS n FROM mk_rows GROUP BY kind`), db.prepare(`SELECT json_extract(e.data, '$.bud') AS b, SUM(json_extract(e.data, '$.amt')) AS a FROM mk_rows e JOIN mk_rows g ON g.kind='bud' AND g.id=json_extract(e.data, '$.bud') WHERE e.kind='exp' AND substr(json_extract(e.data, '$.d'), 1, 4)=CAST(json_extract(g.data, '$.yr') AS TEXT) GROUP BY b`), db.prepare(`SELECT e.id AS id, json_extract(e.data, '$.bud') AS bud, json_extract(e.data, '$.d') AS d, json_extract(e.data, '$.amt') AS amt, json_extract(g.data, '$.yr') AS yr, json_extract(g.data, '$.nm') AS nm FROM mk_rows e JOIN mk_rows g ON g.kind='bud' AND g.id=json_extract(e.data, '$.bud') WHERE e.kind='exp' AND substr(json_extract(e.data, '$.d'), 1, 4)<>CAST(json_extract(g.data, '$.yr') AS TEXT) ORDER BY d LIMIT 200`)]));   /* W540-34: 예산 합계는 예산 연도와 같은 해의 집행만 — 연도가 다른 옛 연결은 따로 목록(eyr)으로 */
    KS.forEach((k, i) => { rows = rows.concat(RS[i].results || []); }); (RS[KS.length].results || []).forEach(x => { cnt[x.kind] = x.n; }); KS.forEach(k => { if ((cnt[k] || 0) > LIM) cut.push(k); }); const esum = {}; (RS[KS.length + 1].results || []).forEach(x => { if (x.b) esum[x.b] = x.a || 0; }); const eyr = (RS[KS.length + 2].results || []).map(x => ({ id: x.id, bud: x.bud, d: x.d, amt: +x.amt || 0, yr: +x.yr || 0, nm: x.nm || '' }));
    const N = new Map(); const ids = [...new Set(rows.flatMap(x => [x.by_uid, x.ok_by]).filter(Boolean))]; if (ids.length) { ((await db.prepare(`SELECT id, nm FROM users WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results || []).forEach(x => N.set(x.id, x.nm)); }
    return J({ ok: true, lv, me: u.id, cnt, cut, lim: LIM, esum, eyr, rows: rows.map(x => Object.assign(out(x), { byNm: N.get(x.by_uid) || '', okNm: N.get(x.ok_by) || '' })) }); }
  if (p[1] === 'seed' && m === 'POST') { if (!(lv >= 4 || u.mk)) return NF();   /* 3.97.2 마케팅 가상 자료만 넣기 — 마케팅 자료가 하나도 없을 때만(실제 자료와 섞이지 않게) */
    const n = await db.prepare(`SELECT COUNT(*) n FROM mk_rows`).first(); if (n && n.n > 0) return E('이미 마케팅 자료가 있어 가상 자료를 넣지 않았습니다.', 409);
    const D = ((await db.prepare(`SELECT id FROM users WHERE id IN ('b_P108','b_P110','b_P111','b_P109')`).all()).results || []).map(x => x.id), U = ['b_P108', 'b_P110', 'b_P111', 'b_P109'].filter(x => D.includes(x));
    await mkSeed(db, U.length ? U : [u.id]); await audit(R, 'mk_seed', ''); return J({ ok: true }); }
  if (p[1] === 'px' && m === 'GET') { const q = R.url.searchParams, a = str(q.get('from'), 10), z = str(q.get('to'), 10); if (!dOk(a) || !dOk(z) || z < a || (Date.parse(z) - Date.parse(a)) > 400 * 864e5) return E('기간이 올바르지 않습니다(최대 400일).');
    const c = await db.prepare(`SELECT v FROM settings WHERE k='mk_px'`).first(), C = c ? jp(c.v, {}) : {}, SID = C.sid || C.key; if (!SID) return J({ ok: true, on: 0, rows: [], pages: [], tot: null });
    /* W540-30: 합계는 서버 SQL로(한도 없이) · 날짜 × 유입 경로 × 캠페인은 페이지를 뺀 묶음 · 페이지는 상위 200 */
    const W = `FROM mk_px WHERE k=? AND d>=? AND d<=?`, S = `SUM(pv) AS pv, SUM(ses) AS ses, SUM(cv) AS cv, SUM(amt) AS amt`;
    const [T0, G, P] = await db.batch([db.prepare(`SELECT ${S}, COUNT(*) AS n ${W}`).bind(SID, a, z), db.prepare(`SELECT d, src, med, camp, ${S} ${W} GROUP BY d, src, med, camp ORDER BY d LIMIT 20001`).bind(SID, a, z), db.prepare(`SELECT p, ${S} ${W} GROUP BY p ORDER BY SUM(pv) DESC LIMIT 200`).bind(SID, a, z)]);
    const t0 = (T0.results || [])[0] || {}, rows = (G.results || []).map(x => Object.assign({ p: '' }, x)), cut = rows.length > 20000 ? 1 : 0; if (cut) rows.length = 20000;
    return J({ ok: true, on: 1, rows, pages: P.results || [], tot: { pv: t0.pv || 0, ses: t0.ses || 0, cv: t0.cv || 0, amt: t0.amt || 0, n: t0.n || 0 }, cut }); }
  if (p[1] === 'pxcfg' && m === 'GET') { const c = await db.prepare(`SELECT v FROM settings WHERE k='mk_px'`).first(), C = c ? jp(c.v, {}) : {}; return J({ ok: true, key: C.key || '', org: C.org || [], lv }); }
  if (p[1] === 'pxcfg' && m === 'POST') { if (lv < 4) return E('수집 설정은 홍보 · 마케팅 관리 권한(4단계)이 필요합니다.', 403); const c = await db.prepare(`SELECT v FROM settings WHERE k='mk_px'`).first(), C = c ? jp(c.v, {}) : {};
    const org = Array.isArray(b.org) ? [...new Set(b.org.map(v => String(v || '').trim().replace(/\/+$/, '')).filter(Boolean))] : C.org || []; if (org.length > 10 || org.some(v => !/^https?:\/\/[a-z0-9.\-]+(:\d{1,5})?$/i.test(v))) return E('허용 주소는 https://www.example.com 형식으로 10개까지 입력해 주세요.');
    const key = b.newKey || !C.key ? 'px' + [...crypto.getRandomValues(new Uint8Array(9))].map(x => x.toString(16).padStart(2, '0')).join('') : C.key, sid = C.sid || C.key || key;   /* W540-31 sid = 처음 키(지난 통계 그대로) */
    await db.prepare(`INSERT INTO settings(k, v, u) VALUES('mk_px', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(JSON.stringify({ key, org, sid }), t).run(); await audit(R, 'mk_pxcfg', b.newKey ? 'newkey' : ''); return J({ ok: true, key, org }); }
  if (p[1] === 'save' && m === 'POST') { if (lv < 3) return E('홍보 · 마케팅 편집 권한(3단계 이상)이 필요합니다.', 403); const kind = b.kind; if (!MK_KIND[kind]) return E('종류가 올바르지 않습니다.'); const v = mkClean(kind, b.data); if (typeof v === 'string') return E(v);
    if (kind === 'exp') { const bd = await db.prepare(`SELECT data FROM mk_rows WHERE id=? AND kind='bud'`).bind(v.o.bud).first(); if (!bd) return E('예산 항목을 찾을 수 없습니다.', 404); const yr = (jp(bd.data, {}) || {}).yr; if (yr && v.o.d.slice(0, 4) !== String(yr)) return E(`집행일(${v.o.d})이 예산 연도(${yr}년)와 다릅니다. 그해 예산 항목을 골라 주세요.`); }   /* W540-34 */
    if (kind === 'camp' && v.o.code) { v.o.code = v.o.code.toLowerCase(); if (await db.prepare(`SELECT 1 FROM mk_rows WHERE kind='camp' AND lower(json_extract(data, '$.code'))=? AND id<>?`).bind(v.o.code, str(b.id || '', 40)).first()) return E(`캠페인 코드 「${v.o.code}」는 다른 캠페인이 쓰고 있습니다(대소문자 구분 없음). 다른 코드를 입력해 주세요.`, 409); }   /* W540-36 */
    if (b.id) { const id = str(b.id, 40), cur = await db.prepare(`SELECT * FROM mk_rows WHERE id=? AND kind=?`).bind(id, kind).first(); if (!cur) return NF(); if (typeof b.u !== 'number') return E('판 정보가 없어 저장하지 않았습니다. 다시 불러와 주세요.', 409);   /* W540-43 */
      if (kind === 'cont' && !['draft', 'rej'].includes(cur.st)) return E('결재 요청 · 승인 · 게시된 콘텐츠는 고칠 수 없습니다. 반려되었거나 작성 중일 때만 고칩니다.', 409);
      if (kind === 'pp') { const o0 = jp(cur.data, {}); if (o0.ptn !== v.o.ptn) return E('실적의 제휴사는 바꿀 수 없습니다.'); if (cur.d0 !== v.d0 && await db.prepare(`SELECT 1 FROM mk_rows WHERE kind='pp' AND d0=? AND json_extract(data, '$.ptn')=? AND id<>?`).bind(v.d0, v.o.ptn, id).first()) return E('이 제휴사의 그달 실적이 이미 있습니다.', 409); }
      let st = cur.st; if (kind !== 'cont') { st = MK_KIND[kind].includes(b.st) ? b.st : cur.st; }
      const r = await db.prepare(`UPDATE mk_rows SET d0=?, d1=?, st=?, data=?, u=? WHERE id=? AND u=? AND (?<>'exp' OR EXISTS (SELECT 1 FROM mk_rows x WHERE x.id=? AND x.kind='bud')) AND (?<>'pp' OR NOT EXISTS (SELECT 1 FROM mk_rows x WHERE x.kind='pp' AND x.d0=? AND json_extract(x.data, '$.ptn')=? AND x.id<>?))`).bind(v.d0, v.d1, st, JSON.stringify(v.o), t, id, b.u, kind, v.o.bud || '', kind, v.d0, v.o.ptn || '', id).run();   /* W540-44 · 45 저장 순간에 다시 대조 */ if (!r.meta.changes) return E('그사이 다른 사람이 고쳤습니다. 다시 불러와 주세요.', 409);
      await audit(R, 'mk_' + kind + '_edit', id); return J({ ok: true, id, u: t }); }
    if (kind === 'pp') { if (!(await db.prepare(`SELECT 1 FROM mk_rows WHERE id=? AND kind='ptn'`).bind(v.o.ptn).first())) return E('제휴사를 찾을 수 없습니다.', 404); if (await db.prepare(`SELECT 1 FROM mk_rows WHERE kind='pp' AND d0=? AND json_extract(data, '$.ptn')=?`).bind(v.d0, v.o.ptn).first()) return E('이 제휴사의 그달 실적이 이미 있습니다. 목록에서 고쳐 주세요.', 409); }
    const id = rid('mk'), st = kind === 'cont' ? 'draft' : MK_KIND[kind].includes(b.st) ? b.st : MK_KIND[kind][0];
    const ins = await db.prepare(`INSERT INTO mk_rows(id, kind, d0, d1, st, data, by_uid, t, u) SELECT ?,?,?,?,?,?,?,?,? WHERE (?<>'exp' OR EXISTS (SELECT 1 FROM mk_rows x WHERE x.id=? AND x.kind='bud')) AND (?<>'pp' OR (EXISTS (SELECT 1 FROM mk_rows x WHERE x.id=? AND x.kind='ptn') AND NOT EXISTS (SELECT 1 FROM mk_rows x WHERE x.kind='pp' AND x.d0=? AND json_extract(x.data, '$.ptn')=?)))`).bind(id, kind, v.d0, v.d1, st, JSON.stringify(v.o), u.id, t, t, kind, v.o.bud || '', kind, v.o.ptn || '', v.d0, v.o.ptn || '').run();   /* W540-44 · 45: 동시 등록 · 삭제와 겹쳐도 연결이 끊기거나 중복되지 않게 */
    if (!ins.meta.changes) return E(kind === 'pp' ? '이 제휴사의 그달 실적이 그사이 등록되었거나 제휴사가 지워졌습니다. 다시 불러와 주세요.' : '예산 항목이 그사이 지워졌습니다. 다시 불러와 주세요.', 409);
    await audit(R, 'mk_' + kind + '_add', id); return J({ ok: true, id, u: t }); }
  if (p[1] === 'st' && m === 'POST') { const id = str(b.id, 40), to = b.st, cur = await db.prepare(`SELECT * FROM mk_rows WHERE id=?`).bind(id).first(); if (!cur) return NF(); if (typeof b.u !== 'number') return E('판 정보가 없어 처리하지 않았습니다. 다시 불러와 주세요.', 409); if (b.u !== cur.u) return E('그사이 내용이 바뀌었습니다. 다시 열어 최신 본문을 확인한 뒤 처리해 주세요.', 409);   /* W540-32 · 33 본 판 그대로일 때만 */
    const L = MK_KIND[cur.kind]; if (!L.includes(to)) return E('상태가 올바르지 않습니다.');
    if (cur.kind === 'camp') { if (lv < 3) return E('홍보 · 마케팅 편집 권한(3단계 이상)이 필요합니다.', 403); }
    else { const ok = { draft: ['req'], rej: ['draft', 'req'], req: ['ok', 'rej', 'draft'], ok: ['pub', 'draft'], pub: [] }[cur.st] || [];
      if (!ok.includes(to)) return E('이 단계에서는 그렇게 바꿀 수 없습니다(작성 → 결재 요청 → 승인 → 게시).', 409);
      if ((to === 'ok' || to === 'rej') && lv < 4) return E('승인 · 반려는 홍보 · 마케팅 관리 권한(4단계)이 필요합니다.', 403);
      if ((to === 'ok' || to === 'rej') && cur.by_uid === u.id && !u.mk) return E('본인이 작성한 콘텐츠는 직접 승인 · 반려할 수 없습니다.', 403);
      if (cur.st === 'ok' && to === 'draft' && lv < 4) return E('승인된 콘텐츠를 되돌리려면 관리 권한(4단계)이 필요합니다.', 403);
      if (lv < 3) return E('홍보 · 마케팅 편집 권한(3단계 이상)이 필요합니다.', 403);
      if (to === 'rej' && !(typeof b.why === 'string' && b.why.trim())) return E('반려 사유를 입력해 주세요.'); }
    const D = jp(cur.data, {}); if (to === 'rej') D.rejWhy = str(b.why, 300); if (to === 'pub') { const lk = typeof b.link === 'string' ? b.link.trim() : ''; if (lk && !mkUrl(lk)) return E('게시 주소는 http(s)://로 시작해야 합니다.'); if (lk) D.link = lk; D.pubT = t; } if (to === 'draft' || to === 'req') delete D.rejWhy;
    const okSet = to === 'ok' || to === 'rej', r = await db.prepare(`UPDATE mk_rows SET st=?, data=?, ok_by=CASE WHEN ? THEN ? WHEN ?='draft' THEN '' ELSE ok_by END, ok_t=CASE WHEN ? THEN ? WHEN ?='draft' THEN 0 ELSE ok_t END, u=? WHERE id=? AND st=? AND u=?`).bind(to, JSON.stringify(D), okSet ? 1 : 0, u.id, to, okSet ? 1 : 0, t, to, t, id, cur.st, cur.u).run();
    if (!r.meta.changes) return E('그사이 내용이나 상태가 바뀌었습니다. 다시 불러와 주세요.', 409); await audit(R, 'mk_st_' + to, id); return J({ ok: true, st: to, u: t }); }
  if (p[1] === 'del' && m === 'POST') { if (lv < 3) return E('홍보 · 마케팅 편집 권한(3단계 이상)이 필요합니다.', 403); const id = str(b.id, 40), cur = await db.prepare(`SELECT * FROM mk_rows WHERE id=?`).bind(id).first(); if (!cur) return NF();
    if (cur.kind === 'cont' && !['draft', 'rej'].includes(cur.st) && lv < 4) return E('결재 요청 이후의 콘텐츠는 관리 권한(4단계)이 있어야 지울 수 있습니다.', 403);
    if (cur.kind === 'camp' && cur.st !== 'plan' && lv < 4) return E('진행 · 종료된 캠페인은 관리 권한(4단계)이 있어야 지울 수 있습니다.', 403);
    if (cur.kind === 'camp') { const lk = await db.prepare(`SELECT SUM(kind='cont') AS c, SUM(kind='exp') AS e FROM mk_rows WHERE kind IN ('cont','exp') AND json_extract(data, '$.camp')=?`).bind(id).first() || {}; if ((lk.c || 0) + (lk.e || 0)) return E(`이 캠페인에 연결된 콘텐츠 ${lk.c || 0}건 · 집행 ${lk.e || 0}건이 있어 삭제할 수 없습니다. 상태를 「취소」나 「종료」로 바꿔 보관해 주세요.`, 409); }   /* W540-46 */
    if ((cur.kind === 'bud' || cur.kind === 'ptn') && await db.prepare(`SELECT 1 FROM mk_rows WHERE kind=? AND json_extract(data, ?)=?`).bind(cur.kind === 'bud' ? 'exp' : 'pp', cur.kind === 'bud' ? '$.bud' : '$.ptn', id).first()) return E(cur.kind === 'bud' ? '집행 내역이 있는 예산 항목은 지울 수 없습니다. 집행 내역을 먼저 지워 주세요.' : '실적이 있는 제휴사는 지울 수 없습니다. 「종료」로 바꿔 주세요.', 409);
    const dr = await db.prepare(`DELETE FROM mk_rows WHERE id=? AND NOT (kind IN ('bud','ptn') AND EXISTS (SELECT 1 FROM mk_rows x WHERE (x.kind='exp' AND json_extract(x.data, '$.bud')=mk_rows.id) OR (x.kind='pp' AND json_extract(x.data, '$.ptn')=mk_rows.id)))`).bind(id).run();   /* W540-45 */
    if (!dr.meta.changes) return E('그사이 연결된 집행 · 실적이 등록되어 지우지 않았습니다.', 409); await audit(R, 'mk_del', cur.kind + ':' + id); return J({ ok: true }); }
  return NF();
}
/* 시연: 가상 캠페인 · 콘텐츠(오늘 날짜 기준) */
async function mkSeed(db, uids, ops) { await mkTbl(db); const t0 = now(), td = new Date(t0 + 9 * 3600e3).toISOString().slice(0, 10), D = (n) => new Date(Date.parse(td + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), q = [];
  const by = i => uids[i % uids.length] || '', V = [], put = (id, kind, d0, d1, st, data, bu, ok, okt) => V.push([id, kind, d0, d1, st, typeof data === 'string' ? data : JSON.stringify(data), bu, ok || '', okt || 0, t0, t0]);
  const C = [['c1', '(가상) 가을 일본 노선 특가', 'sale', '2026-08-18', '2026-08-31', '2026-09-15', '2026-11-30', ['ICN-NRT', 'ICN-KIX', 'ICN-FUK'], [{ cls: '특가 운임', amt: 89000, cur: 'KRW', ow: 1 }, { cls: '할인 운임', amt: 119000, cur: 'KRW', ow: 1 }], 12000, ['web', 'app', 'ota'], 'JP_AUTUMN26', 60000000, 18000, 2400000000, 'done'],
    ['c2', '(가상) 제주 한 달 살기 왕복 묶음', 'promo', '2026-09-01', '2026-10-15', '2026-10-01', '2026-11-30', ['GMP-CJU', 'CJJ-CJU', 'TAE-CJU'], [{ cls: '왕복 묶음', amt: 99000, cur: 'KRW', ow: 0 }], 8000, ['web', 'app', 'call'], 'JEJU_STAY', 25000000, 9000, 800000000, 'done'],
    ['c3', '(가상) 연말연시 동남아 얼리버드', 'sale', D(-20), D(10), D(14), D(75), ['ICN-BKK', 'ICN-DAD'], [{ cls: '얼리버드', amt: 179000, cur: 'KRW', ow: 1 }], 6000, ['web', 'app', 'ota', 'agt'], 'SEA_EARLY', 45000000, 7000, 1500000000, 'run'],
    ['c4', '(가상) 日本発 ソウル週末セール', 'sale', D(-5), D(9), D(20), D(80), ['ICN-NRT', 'ICN-KIX'], [{ cls: 'セール運賃', amt: 9800, cur: 'JPY', ow: 1 }], 4000, ['web', 'ota'], 'JP_WEEKEND', 30000000, 5000, 600000000, 'run'],
    ['c5', '(가상) 봄 신규 노선 취항 기념', 'event', D(30), D(60), D(45), D(120), ['ICN-OKA'], [{ cls: '취항 기념', amt: 69000, cur: 'KRW', ow: 1 }], 3000, ['web', 'app'], 'NEW_OKA', 20000000, 3500, 300000000, 'plan'],
    ['c6', '(가상) 카드사 제휴 왕복 10% 할인', 'tie', D(-40), D(50), D(-40), D(90), [], [], 0, ['web', 'app'], 'CARD10', 15000000, 0, 0, 'run'],
    ['c7', '(가상) 설 연휴 국내선 특가', 'sale', '2026-01-05', '2026-01-18', '2026-02-13', '2026-02-18', ['GMP-CJU', 'CJJ-CJU', 'PUS-CJU'], [{ cls: '설 특가', amt: 39000, cur: 'KRW', ow: 1 }], 15000, ['web', 'app', 'ota'], 'NEWYEAR_DOM', 35000000, 20000, 900000000, 'done'],
    ['c8', '(가상) 봄 벚꽃 일본 노선', 'sale', '2026-02-02', '2026-02-20', '2026-03-20', '2026-04-15', ['ICN-NRT', 'ICN-KIX', 'ICN-FUK', 'PUS-FUK'], [{ cls: '벚꽃 특가', amt: 99000, cur: 'KRW', ow: 1 }], 14000, ['web', 'app', 'ota', 'agt'], 'SAKURA26', 55000000, 21000, 2700000000, 'done'],
    ['c9', '(가상) 가정의 달 가족 왕복 할인', 'promo', '2026-04-01', '2026-04-20', '2026-05-01', '2026-05-31', ['ICN-OKA', 'ICN-DAD', 'ICN-TPE'], [{ cls: '가족 왕복', amt: 259000, cur: 'KRW', ow: 0 }], 6000, ['web', 'app', 'agt'], 'FAMILY_MAY', 30000000, 8000, 1300000000, 'done'],
    ['c10', '(가상) 여름 성수기 얼리버드', 'sale', '2026-04-20', '2026-05-15', '2026-07-15', '2026-08-25', ['ICN-BKK', 'ICN-DAD', 'ICN-CTS', 'ICN-OKA'], [{ cls: '얼리버드', amt: 169000, cur: 'KRW', ow: 1 }], 16000, ['web', 'app', 'ota', 'agt', 'gds'], 'SUMMER_EB', 80000000, 24000, 4100000000, 'done'],
    ['c11', '(가상) 추석 연휴 귀성 · 여행 특가', 'sale', '2026-08-25', '2026-09-08', '2026-09-23', '2026-09-29', ['GMP-CJU', 'TAE-CJU', 'ICN-FUK'], [{ cls: '추석 특가', amt: 49000, cur: 'KRW', ow: 1 }], 9000, ['web', 'app', 'call'], 'CHUSEOK26', 28000000, 12000, 700000000, 'done'],
    ['c12', '(가상) 블랙프라이데이 전 노선 세일', 'sale', '2026-11-23', '2026-11-30', '2027-01-05', '2027-03-31', [], [{ cls: 'BF 특가', amt: 59000, cur: 'KRW', ow: 1 }, { cls: 'BF 特価', amt: 6900, cur: 'JPY', ow: 1 }], 20000, ['web', 'app', 'ota'], 'BLACKFRI', 70000000, 26000, 3200000000, 'done'],
    ['c13', '(가상) 中国ビザ免除記念 上海路線', 'promo', D(-10), D(20), D(5), D(70), ['ICN-PVG', 'ICN-TAO'], [{ cls: '무비자 기념', amt: 119000, cur: 'KRW', ow: 1 }], 5000, ['web', 'app', 'agt'], 'CN_VISA', 25000000, 6000, 700000000, 'run'],
    ['c14', '(가상) 졸업 · 입학 시즌 학생 할인', 'promo', D(45), D(75), D(60), D(120), ['ICN-NRT', 'ICN-TPE', 'ICN-BKK'], [{ cls: '학생 할인', amt: 129000, cur: 'KRW', ow: 1 }], 4000, ['web', 'app'], 'STUDENT27', 18000000, 4500, 520000000, 'plan']];
  C.forEach(([id, nm, ck, sd0, sd1, td0, td1, rts, fares, seats, ch, code, bud, gPax, gRev, st]) => put('demo_' + id, 'camp', sd0, sd1, st, { nm, ck, sd0, sd1, td0, td1, rts, fares, seats, ch, code, bud, gPax, gRev, memo: '시연용 가상 캠페인입니다.', land: '' }, by(0)));
  const T = [['t1', '(가상) 동남아 얼리버드 특가 보도자료', 'pr', D(-18), '10:00', [], ['ko'], 'c3', 'pub', '연말연시 동남아 노선 얼리버드 특가를 시작합니다. 판매 기간과 운임은 홈페이지에서 확인할 수 있습니다.'],
    ['t2', '(가상) 얼리버드 마감 임박 안내', 'sns', D(2), '19:00', ['ig', 'x', 'kakao'], ['ko'], 'c3', 'ok', '얼리버드 특가 판매가 곧 끝납니다.'],
    ['t3', '(가상) 週末セール開始のお知らせ', 'sns', D(-4), '12:00', ['x', 'line'], ['ja'], 'c4', 'pub', 'ソウル週末セールを開始しました。'],
    ['t4', '(가상) 12월 뉴스레터 — 연말 여행 준비', 'news', D(5), '09:00', [], ['ko'], '', 'req', '연말 공항 혼잡 안내, 수하물 규정, 얼리버드 특가 소식'],
    ['t5', '(가상) 오키나와 취항 예고 영상', 'sns', D(12), '18:00', ['yt', 'ig', 'tiktok'], ['ko', 'ja'], 'c5', 'draft', '신규 노선 취항 예고 영상(30초)'],
    ['t6', '(가상) 겨울 성수기 안전 운항 보도자료', 'pr', D(8), '10:00', [], ['ko', 'en'], '', 'rej', '겨울철 제·방빙 작업과 지연 안내'],
    ['t7', '(가상) 카드 제휴 할인 안내', 'sns', D(-1), '11:00', ['ig', 'fb', 'blog'], ['ko'], 'c6', 'pub', '제휴 카드 결제 시 왕복 10% 할인'],
    ['t8', '(가상) 상하이 노선 무비자 기념 보도자료', 'pr', D(-9), '10:00', [], ['ko', 'zh'], 'c13', 'pub', '중국 무비자 입국 기념 상하이 · 칭다오 노선 프로모션'], ['t9', '(가상) 상하이 야경 릴스', 'sns', D(-6), '20:00', ['ig', 'tiktok'], ['ko'], 'c13', 'pub', '상하이 와이탄 야경 15초 영상'],
    ['t10', '(가상) 연말 공항 혼잡 안내', 'sns', D(1), '09:00', ['x', 'kakao', 'line'], ['ko', 'ja'], '', 'ok', '연말 출국 시 3시간 전 도착 안내'], ['t11', '(가상) 동계 시즌 기내식 신메뉴', 'sns', D(3), '12:00', ['ig', 'blog'], ['ko'], '', 'req', '겨울 한정 기내식 소개'],
    ['t12', '(가상) 신년 인사 영상', 'sns', D(14), '00:00', ['yt', 'ig', 'x', 'line'], ['ko', 'ja', 'en'], '', 'draft', '대표이사 신년 인사(1분)'], ['t13', '(가상) 1월 뉴스레터 — 겨울 여행지 추천', 'news', D(16), '09:00', [], ['ko'], 'c14', 'draft', '삿포로 눈축제 · 타이베이 · 방콕'],
    ['t14', '(가상) 週末セール第2弾', 'sns', D(6), '12:00', ['x', 'line'], ['ja'], 'c4', 'req', 'ソウル週末セール第2弾'], ['t15', '(가상) 승무원 브이로그 — 다낭 비행', 'sns', D(9), '19:00', ['yt'], ['ko'], 'c3', 'ok', '객실승무원 하루 브이로그'],
    ['t16', '(가상) 오키나와 취항 기자 간담회 안내', 'pr', D(20), '14:00', [], ['ko'], 'c5', 'draft', '취항 기념 간담회 일정'], ['t17', '(가상) 고객 만족도 조사 결과 공유', 'news', D(-12), '09:00', [], ['ko'], '', 'pub', '11월 NPS 결과와 개선 계획'],
    ['t18', '(가상) 블랙프라이데이 결과 감사 인사', 'sns', D(-15), '18:00', ['ig', 'x'], ['ko'], 'c12', 'pub', '참여해 주셔서 감사합니다'], ['t19', '(가상) 크리스마스 이벤트 응모 안내', 'sns', D(4), '10:00', ['ig', 'kakao'], ['ko'], '', 'ok', '탑승권 인증 이벤트'],
    ['t20', '(가상) 학생 할인 사전 알림', 'sns', D(40), '11:00', ['ig', 'tiktok'], ['ko'], 'c14', 'draft', '학생 할인 사전 알림 신청']];
  T.forEach(([id, ttl, ck, d, tm, ch, lang, camp, st, body], i) => put('demo_' + id, 'cont', d, d, st, Object.assign({ ttl, ck, d, tm, ch, lang, camp: camp ? 'demo_' + camp : '', body, link: st === 'pub' ? 'https://example.com/' : '', memo: '' }, st === 'rej' ? { rejWhy: '(가상) 지연 보상 기준 문구를 법무팀과 확인한 뒤 다시 올려 주세요.' } : {}), by(i + 1), ['ok', 'rej', 'pub'].includes(st) ? by(0) : '', ['ok', 'rej', 'pub'].includes(st) ? t0 : 0));
  /* 3.96.0 예산 · 집행 · 제휴 · 고객의 소리 · NPS(가상) */
  const Y = +td.slice(0, 4), rnd = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); }, ins = (id, kind, d0, d1, st, data, i) => put('demo_' + id, kind, d0, d1, st, data, by(i));
  const BG = [['b1', 'online', '검색 · 디스플레이 광고', 480000000], ['b2', 'sns', 'SNS 광고(인스타그램 · 유튜브)', 360000000], ['b3', 'tv', '방송 광고(라디오 · 케이블)', 250000000], ['b4', 'ooh', '공항 · 지하철 옥외 광고', 180000000], ['b5', 'print', '인쇄물 · 리플릿', 40000000], ['b6', 'event', '특가 · 판촉 이벤트', 220000000], ['b7', 'tie', '제휴 마케팅(카드 · 여행사)', 150000000], ['b8', 'prod', '광고 제작비', 120000000]];
  BG.forEach(([id, cat, nm, plan], i) => ins(id, 'bud', Y + '-01-01', Y + '-12-31', '', { yr: Y, cat, nm: '(가상) ' + nm, plan, memo: '' }, i));
  const mo = +td.slice(5, 7), VN = { online: ['(가상) 검색광고 대행사', '(가상) 디스플레이 네트워크'], sns: ['(가상) SNS 광고 대행사'], tv: ['(가상) 라디오 광고 대행'], ooh: ['(가상) 공항 광고 운영사'], print: ['(가상) 인쇄소'], event: ['(가상) 이벤트 대행사'], tie: ['(가상) 제휴 정산'], prod: ['(가상) 영상 제작사'] }, CPI = { b6: 'demo_c1', b2: 'demo_c3', b1: 'demo_c4' };
  BG.forEach(([id, cat, , plan], i) => { for (let m = 1; m <= mo; m++) { if (rnd(i, m) < (cat === 'tv' ? .35 : .08)) continue; const amt = Math.round(plan / 12 * (.6 + rnd(m, i) * .8) / 10000) * 10000, d = `${Y}-${String(m).padStart(2, '0')}-${String(5 + Math.floor(rnd(i * 3, m) * 20)).padStart(2, '0')}`; if (d > td) continue; ins(`e${id}_${m}`, 'exp', d, d, '', { bud: 'demo_' + id, d, amt, vendor: VN[cat][m % VN[cat].length], camp: m >= mo - 1 ? CPI[id] || '' : m >= 8 && m <= 9 && id === 'b6' ? 'demo_c1' : '', memo: '' }, i); } });
  const PT = [['p1', 'card', '하늘카드', `${Y - 1}-04-01`, `${Y + 1}-03-31`, 3, '제휴 카드 결제 시 왕복 10% 할인, 회사 부담 5% · 카드사 부담 5%', 'CT-2025-041'], ['p2', 'card', '바다카드', `${Y - 2}-01-01`, prmD(td, 40), 2.5, '마일리지 1.5배 적립, 카드사 정산 월 1회', 'CT-2024-003'],
    ['p3', 'agt', '푸른여행사', `${Y}-01-01`, `${Y}-12-31`, 7, '단체 · 패키지 좌석 블록, 발권 수수료 7%', 'CT-2026-012'], ['p4', 'agt', '세계로투어(온라인)', `${Y - 1}-07-01`, `${Y + 1}-06-30`, 5, 'OTA 판매 수수료 5%, 특가 우선 노출', 'CT-2025-077'], ['p5', 'hotel', '오션뷰 호텔 그룹', `${Y}-03-01`, prmD(td, 20), 10, '항공 + 호텔 묶음 할인 10%, 송객 실적 분기 정산', 'CT-2026-030'],
    ['p6', 'rent', '제주 그린렌터카', `${Y - 1}-03-01`, `${Y + 1}-02-28`, 8, '제주 노선 탑승객 렌터카 20% 할인, 송객 수수료 8%', 'CT-2025-022'], ['p7', 'card', '별빛카드', `${Y}-06-01`, `${Y + 2}-05-31`, 1.5, '항공권 결제 시 청구 할인 7%, 무이자 할부 6개월', 'CT-2026-051'], ['p8', 'hotel', '도쿄 스테이 호텔', `${Y - 1}-10-01`, `${Y}-09-30`, 12, '도쿄 노선 묶음 상품, 객실 블록 월 300실', 'CT-2025-090']];
  PT.forEach(([id, ck, nm, d0, d1, rate, terms, ctr], i) => { ins(id, 'ptn', d0, d1, 'act', { ck, nm: '(가상) ' + nm, d0, d1, rate, terms, ctr: '(가상) ' + ctr, who: '(가상) 담당자', memo: '' }, i);
    for (let k = 11; k >= 0; k--) { const dt = new Date(Date.UTC(Y, mo - 1 - k, 1)), ym = dt.toISOString().slice(0, 7); if (ym < d0.slice(0, 7) || ym >= td.slice(0, 7)) continue; const base = { card: 1800, agt: 3200, hotel: 420 }[ck] || 500, n = Math.round(base * (.7 + rnd(i, k) * .6) * (i === 3 ? 1.6 : 1)), amt = n * ({ card: 310000, agt: 265000, hotel: 520000 }[ck] || 300000) * (.9 + rnd(k, i) * .2);
      ins(`pp${id}_${ym}`, 'pp', ym + '-01', ym + '-01', '', { ptn: 'demo_' + id, ym, n, amt: Math.round(amt / 1000) * 1000, fee: Math.round(amt * rate / 100 / 1000) * 1000, memo: '' }, i); } });
  const VC = [['comp', 'delay', 'apt', 'ICN-NRT', '출발이 2시간 지연되었는데 안내 방송이 늦었습니다. 대체 식사 쿠폰 기준을 알려 주세요.'], ['comp', 'bag', 'call', 'ICN-KIX', '도착 후 수하물 손잡이가 파손되어 있었습니다. 보상 절차를 알고 싶습니다.'], ['praise', 'cabin', 'web', 'ICN-FUK', '아이와 함께 탔는데 승무원분이 세심하게 도와주셔서 감사했습니다.'], ['comp', 'refund', 'mail', '', '특가 항공권 환불 수수료가 안내와 달랐습니다.'],
    ['sug', 'book', 'web', '', '앱에서 좌석 지정 화면이 느립니다. 가족 좌석을 한 번에 고를 수 있으면 좋겠습니다.'], ['ask', 'fare', 'call', 'ICN-BKK', '얼리버드 특가 운임에 위탁 수하물이 포함되는지 궁금합니다.'], ['comp', 'ground', 'apt', 'GMP-CJU', '체크인 카운터 대기 줄이 길었습니다.'], ['praise', 'ground', 'sns', 'ICN-DAD', '공항 직원분이 탑승구 변경을 친절하게 안내해 주셨습니다.'], ['comp', 'mile', 'call', '', '제휴 카드 마일리지가 아직 적립되지 않았습니다.'], ['sug', 'cabin', 'cabin', 'ICN-NRT', '기내 판매 상품에 일본 과자를 더 넣어 주세요.'], ['comp', 'delay', 'sns', 'TAE-CJU', '결항 안내 문자가 출발 1시간 전에 와서 불편했습니다.'], ['ask', 'book', 'mail', '', '단체(20명) 예약은 어디로 문의하면 되나요?']];
  for (let i = 0; i < 60; i++) { const v = VC[(i * 5) % VC.length], d = prmD(td, -Math.floor(i * 1.4 + rnd(i, 7) * 2)), st = i < 6 ? 'open' : i < 11 ? 'doing' : 'done'; ins(`v${i}`, 'voc', d, d, st, { d, ty: v[0], cat: v[1], ch: v[2], rt: v[3], flt: v[3] ? 'TW' + (300 + (i * 7) % 90) : '', body: '(가상) ' + v[4], ans: st === 'done' ? '(가상) 확인 후 안내드렸습니다.' : '', own: st === 'open' ? '' : '(가상) 고객지원팀' }, i); }
  for (let k = 12; k >= 1; k--) { const ym = new Date(Date.UTC(Y, mo - 1 - k, 1)).toISOString().slice(0, 7), n = 380 + Math.round(rnd(k, 3) * 120), w = [.02, .01, .02, .03, .04, .07, .09, .16, .2, .17, .19].map((x, j) => x * (1 + (j >= 9 ? (12 - k) * .012 : j <= 6 ? -(12 - k) * .01 : 0))), sw = w.reduce((a, x) => a + x, 0);
    ins(`n${k}`, 'nps', ym + '-01', ym + '-01', '', { ym, src: '(가상) 탑승 후 만족도 조사', c: w.map(x => Math.max(0, Math.round(n * x / sw))), memo: '' }, k); }
  for (let i = 0; i < V.length; i += 9) { const G = V.slice(i, i + 9); q.push(db.prepare(`INSERT INTO mk_rows(id, kind, d0, d1, st, data, by_uid, ok_by, ok_t, t, u, demo) VALUES ${G.map(() => '(?,?,?,?,?,?,?,?,?,?,?,1)').join(',')} ON CONFLICT(id) DO NOTHING`).bind(...G.flat())); }   /* 9줄씩 한 문장(무료 요금제 요청당 조회 수 한도) */
  if (ops) ops.push(...q); else await db.batch(q); }
const prmD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
async function ctrApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body || {}, q = R.url.searchParams, t = now(), X = await aclOf(db, u, 'ctr');
  const rowOut = (d, n, my) => ({ id: d.id, no: d.dno || '', ttl: d.ttl, kind: d.kind || '', party: d.party || '', amt: d.amt || '', ccy: d.ccy || 'KRW', sd: d.s_d || '', ed: d.e_d || '', auto: d.auto ? 1 : 0, notice: d.notice || 0, st: d.st, cur: d.cur, n: n || 0, rev: d.rev, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, sentT: d.sent_t || 0, doneT: d.done_t || 0, endD: d.end_d || '', my: my || '' });
  const counts = async ids => { const N = {}; for (let i = 0; i < ids.length; i += 80) { const part = ids.slice(i, i + 80); ((await db.prepare(`SELECT doc, COUNT(*) AS n FROM ctr_steps WHERE doc IN (${part.map(() => '?').join(',')}) GROUP BY doc`).bind(...part).all()).results || []).forEach(x => N[x.doc] = x.n); } return N; };
  /* 받은 값 → 저장할 값(작성 중일 때만 씀) */
  const parse = async () => { const ttl = str(b.ttl, 80); if (!ttl) return '계약 제목을 입력해 주세요.'; const party = str(b.party, 80); if (!party) return '계약 상대방을 입력해 주세요.';
    const r = gwRich(b.body == null ? { b: [] } : b.body); if (!r) return '본문의 형식이 올바르지 않습니다(너무 길거나 지원하지 않는 서식).';
    let amt = ''; if (b.amt != null && b.amt !== '') { amt = apvDec(b.amt); if (amt === null) return '계약 금액은 0 이상의 숫자로 입력해 주세요.'; } const ccy = CTR_CCY.includes(b.ccy) ? b.ccy : 'KRW';
    const sd = str(b.sd, 10), ed = str(b.ed, 10); if ((sd && !dOk(sd)) || (ed && !dOk(ed))) return '계약 기간의 날짜가 올바르지 않습니다.'; if (sd && ed && ed < sd) return '계약 종료일이 시작일보다 빠릅니다.';
    const notice = Math.min(365, Math.max(0, parseInt(b.notice, 10) || 0)), S0 = Array.isArray(b.steps) ? b.steps : [], steps = [], seen = new Set(); if (S0.length > 12) return '처리 순서는 12단계까지 정할 수 있습니다.';
    let xn = 0; for (const x of S0) { const kind = x && CTR_KIND.includes(x.kind) ? x.kind : ''; let uid = str(x && x.uid, 40);
      if (kind === 'ext') {   // 회사 밖 상대방: 이름 필수 · 소속 · 전자우편(선택). uid는 서버가 정함(받은 값은 형식이 맞을 때만 유지)
        const nm = str(x.nm, 40).normalize('NFC').replace(/\s+/g, ' '), org = str(x.org, 80), email = str(x.email, 120); if (nm.length < 2) return '외부 서명자의 이름을 입력해 주세요.'; if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '외부 서명자의 전자우편 형식이 올바르지 않습니다.'; if (++xn > 4) return '외부 서명자는 4명까지 지정할 수 있습니다.';
        if (!/^x:[0-9a-f]{12}$/.test(uid) || seen.has(uid)) uid = 'x:' + hex(rnd(6)); seen.add(uid); steps.push({ kind, uid, sig: ctrXBase({ nm, org, email }) }); continue; }
      if (!kind || !uid || !ctrIn(uid)) return '처리 순서의 형식이 올바르지 않습니다.'; if (seen.has(uid)) return '동일한 사용자를 처리 순서에 중복 지정할 수 없습니다.'; seen.add(uid); steps.push({ kind, uid }); }
    const cc = [...new Set((Array.isArray(b.cc) ? b.cc : []).map(x => str(x, 40)).filter(x => x && ctrIn(x) && !seen.has(x) && x !== u.id))].slice(0, 20), ids = [...seen, ...cc].filter(ctrIn);
    if (ids.length) { const ok = new Set(((await db.prepare(`SELECT id, role FROM users WHERE del=0 AND (bot=0 OR demo=1) AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).filter(w => w.role !== 'V' || cc.includes(w.id)).map(w => w.id)); if (ids.some(x => !ok.has(x))) return '순서 · 참조에 없는 사람이거나 조회 전용 계정이 있습니다.'; }
    return { ttl, kind: str(b.kind, 30), party, amt, ccy, sd, ed, auto: b.auto ? 1 : 0, notice, body: JSON.stringify({ b: r.b }), steps, cc }; };
  const lineSt = (id, v) => [db.prepare(`DELETE FROM ctr_steps WHERE doc=?`).bind(id), db.prepare(`DELETE FROM ctr_cc WHERE doc=?`).bind(id)].concat(v.steps.map((s, i) => db.prepare(`INSERT INTO ctr_steps(doc, no, kind, uid, sig) VALUES(?,?,?,?,?)`).bind(id, i + 1, s.kind, s.uid, s.sig || '')), v.cc.map(x => db.prepare(`INSERT INTO ctr_cc(doc, uid) VALUES(?,?)`).bind(id, x)));
  /* 목록 */
  if (p[1] === 'list' && m === 'GET') {
    const box = q.get('box') || 'todo', find = str(q.get('q') || '', 40), like = find ? ` AND (instr(d.ttl, ?)>0 OR instr(d.party, ?)>0 OR instr(d.dno, ?)>0)` : '', fb = find ? [find, find, find] : []; let rows;
    if (box === 'todo') rows = u.role === 'V' ? [] : (await db.prepare(`SELECT d.*, s.kind AS my FROM ctr_docs d JOIN ctr_steps s ON s.doc=d.id AND s.no=d.cur WHERE d.st='run' AND s.uid=? AND s.st='wait'${like} ORDER BY d.u LIMIT 200`).bind(u.id, ...fb).all()).results || [];
    else if (box === 'mine') rows = (await db.prepare(`SELECT d.* FROM ctr_docs d WHERE d.by_uid=?${like} ORDER BY d.u DESC LIMIT 300`).bind(u.id, ...fb).all()).results || [];
    else if (box === 'part') rows = (await db.prepare(`SELECT d.* FROM ctr_docs d WHERE d.st<>'draft' AND d.by_uid<>? AND (EXISTS (SELECT 1 FROM ctr_steps s WHERE s.doc=d.id AND s.uid=?) OR EXISTS (SELECT 1 FROM ctr_cc c WHERE c.doc=d.id AND c.uid=?))${like} ORDER BY d.u DESC LIMIT 300`).bind(u.id, u.id, u.id, ...fb).all()).results || [];
    else if (box === 'all' || box === 'exp') {   // 대장: ctr 2단계(범위). exp = 끝난 계약 가운데 종료일이 가까운 것(기본 90일, 해지 통보 기한이 있으면 그만큼 앞당겨 봄)
      const st = ['draft', 'run', 'done', 'rej', 'void'].includes(q.get('st')) ? q.get('st') : '', all = (await db.prepare(`SELECT d.* FROM ctr_docs d WHERE d.st<>'draft'${st ? ' AND d.st=?' : ''}${like} ORDER BY d.u DESC LIMIT 1000`).bind(...(st ? [st] : []), ...fb).all()).results || [];
      rows = all.filter(d => d.by_uid === u.id || aclCan(X, u, 2, { id: d.by_uid, dept: d.dept || '', hq: d.hq || '' }));
      if (box === 'exp') { const days = Math.min(366, Math.max(1, parseInt(q.get('days'), 10) || 90)), td = await today(db), lim = new Date(Date.parse(td + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10); rows = rows.filter(d => d.st === 'done' && !d.end_d && d.e_d && d.e_d >= td && d.e_d <= lim).sort((a, c) => a.e_d < c.e_d ? -1 : 1); }
    } else return NF();
    const N = await counts(rows.map(r => r.id)); return J({ ok: true, box, rows: rows.map(d => rowOut(d, N[d.id], d.my)), can: { all: aclCan(X, u, 2, null) ? 1 : 0 } });
  }
  if (p[1] !== 'docs') return NF();
  if (!p[2] && m === 'POST') {   // 새 계약(작성 중)
    if (u.role === 'V') return E('조회 전용 권한으로는 계약을 등록할 수 없습니다.', 403); const v = await parse(); if (typeof v === 'string') return E(v);
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM ctr_docs WHERE by_uid=? AND st='draft'`).bind(u.id).first()).n >= 50) return E('작성 중인 계약이 너무 많습니다. 불필요한 계약을 삭제해 주세요.', 429);
    const id = rid('ct', 12); await db.batch([db.prepare(`INSERT INTO ctr_docs(id, ttl, kind, party, amt, ccy, s_d, e_d, auto, notice, body, st, cur, rev, by_uid, dept, hq, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,'draft',0,1,?,?,?,?,?)`).bind(id, v.ttl, v.kind, v.party, v.amt, v.ccy, v.sd, v.ed, v.auto, v.notice, v.body, u.id, u.dept || '', u.hq || '', t, t)].concat(lineSt(id, v), [ctrLog(R, id, 'new', v.ttl), bump(db)])); return J({ ok: true, id, rev: 1 });
  }
  let d = p[2] ? await db.prepare(`SELECT * FROM ctr_docs WHERE id=?`).bind(p[2]).first() : null; if (!d) return NF(); const C = await ctrCan(R, d, X); if (!C.read) return NF(); d = await ctrHeal(db, d);
  const S = await ctrSteps(db, d.id), curS = S.find(s => s.no === d.cur), myTurn = d.st === 'run' && u.role !== 'V' && curS && curS.uid === u.id && curS.st === 'wait';
  const files = async () => (await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY t`).bind('ctr:' + d.id).all()).results || [];
  if (!p[3] && m === 'GET') {
    const cc = ((await db.prepare(`SELECT uid FROM ctr_cc WHERE doc=?`).bind(d.id).all()).results || []).map(x => x.uid), ids = [...new Set([d.by_uid, ...S.map(s => s.uid), ...cc])].filter(ctrIn), who = {};
    if (ids.length) ((await db.prepare(`SELECT id, nm, dept, ttl, del, role FROM users WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).forEach(w => who[w.id] = { nm: w.nm, dept: w.dept || '', ttl: w.ttl || '', gone: w.del || w.role === 'V' ? 1 : 0 });
    S.filter(s => s.kind === 'ext').forEach(s => { const x = ctrX(s); who[s.uid] = { nm: x.nm, dept: x.org, ttl: '', gone: 0, ext: 1 }; });
    const log = C.own || C.mgr ? ((await db.prepare(`SELECT l.uid, l.act, l.t, l.note, l.hash, x.nm FROM ctr_log l LEFT JOIN users x ON x.id=l.uid WHERE l.doc=? ORDER BY l.id DESC LIMIT 300`).bind(d.id).all()).results || []).map(l => ({ uid: l.uid, nm: l.nm || (who[l.uid] || {}).nm || '', act: l.act, t: l.t, note: l.note || '', hash: l.hash || '' })) : undefined;
    if (d.st !== 'draft' && !C.own) await ctrLog(R, d.id, 'open', '', d.hash).run();   // 누가 열어 봤는지(작성자 본인 제외)
    return J({ ok: true, doc: Object.assign(rowOut(d, S.length, myTurn ? curS.kind : ''), { body: jp(d.body, { b: [] }), hash: d.hash || '', endMemo: d.end_memo || '', filesH: d.st === 'draft' ? undefined : jp(d.files_h, []) }),
      steps: S.map(s => s.kind === 'ext' ? { no: s.no, kind: s.kind, uid: s.uid, st: s.st, t: s.t || 0, memo: s.memo || '', hash: s.hash || '', sig: s.st === 'ok' ? { nm: ctrX(s).nm, org: ctrX(s).org, how: 'link' } : null, ext: ctrXPub(s) }
        : { no: s.no, kind: s.kind, uid: s.uid, st: s.st, t: s.t || 0, memo: s.memo || '', hash: s.hash || '', sig: s.sig ? jp(s.sig, null) : null }), cc, who, files: await files(), log,
      blocked: d.st === 'run' && curS && who[curS.uid] && who[curS.uid].gone ? 1 : 0,
      can: { edit: C.own && d.st === 'draft' ? 1 : 0, send: C.own && d.st === 'draft' ? 1 : 0, act: myTurn ? curS.kind : '', ext: (C.own || C.mgr) && u.role !== 'V' && d.st === 'run' && curS && curS.kind === 'ext' && curS.st === 'wait' ? 1 : 0, void: (C.own || C.mgr) && d.st === 'run' ? 1 : 0, redo: C.own && (d.st === 'rej' || d.st === 'void') ? 1 : 0, end: (C.own || C.mgr) && d.st === 'done' && !d.end_d ? 1 : 0, del: C.own && d.st === 'draft' && !d.sent_t ? 1 : 0 } });
  }
  if (p[3] === 'verify' && m === 'GET') {   // 지금 저장된 내용으로 지문을 다시 계산해, 보낼 때 굳힌 지문 · 서명마다 남은 지문과 대조
    if (d.st === 'draft') return E('아직 보내지 않은 계약입니다.', 409); const fh = await ctrFilesH(db, d.id), calc = await sha(ctrCanon(d, S, fh)), F0 = jp(d.files_h, []);
    return J({ ok: true, same: calc === d.hash ? 1 : 0, hash: d.hash, calc, steps: S.filter(s => s.st === 'ok' || s.st === 'rej').map(s => ({ no: s.no, kind: s.kind, uid: s.uid, same: s.hash === d.hash && calc === d.hash ? 1 : 0 })), files: F0.map(f => { const n = fh.find(x => x.id === f.id); return { id: f.id, nm: f.nm, same: n && n.sha === f.sha && n.size === f.size ? 1 : 0 }; }), extra: fh.filter(x => !F0.some(f => f.id === x.id)).map(x => x.nm) });
  }
  if (m !== 'POST') return NF();
  const stale = () => E('그 사이 내용이 변경되었습니다. 새로 고침 후 다시 시도해 주세요.', 409);
  /* ── 작성 중: 고치기 · 첨부 · 지우기 · 보내기 ── */
  if (!p[3]) { if (!C.own) return NF(); if (d.st !== 'draft') return E('발송된 계약은 수정할 수 없습니다. 무효 처리한 후 수정하여 재발송해 주세요.', 409); const v = await parse(); if (typeof v === 'string') return E(v); if (b.rev !== d.rev) return stale();
    try { await db.batch([crGuard(db, `EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='draft' AND rev=?)`, d.id, d.rev), db.prepare(`UPDATE ctr_docs SET ttl=?, kind=?, party=?, amt=?, ccy=?, s_d=?, e_d=?, auto=?, notice=?, body=?, u=? WHERE id=? AND st='draft' AND rev=?`).bind(v.ttl, v.kind, v.party, v.amt, v.ccy, v.sd, v.ed, v.auto, v.notice, v.body, t, d.id, d.rev)].concat(lineSt(d.id, v), [bump(db)])); } catch (e) { if (crRace(e)) return stale(); throw e; }
    return J({ ok: true, rev: d.rev }); }
  if (p[3] === 'files') { if (!C.own) return NF(); if (d.st !== 'draft') return E('발송된 계약의 첨부 파일은 변경할 수 없습니다.', 409);
    if (p[4] && p[5] === 'del') { const r = await db.prepare(`UPDATE gw_files SET del=1 WHERE id=? AND own=? AND del=0 AND EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='draft')`).bind(p[4], 'ctr:' + d.id, d.id).run(); if (!r.meta.changes) return NF(); return J({ ok: true, files: await files() }); }
    const ids = [...new Set((Array.isArray(b.files) ? b.files : []).map(x => str(x, 40)).filter(Boolean))]; if (!ids.length || ids.length > GW_FN) return E(`한 번에 최대 ${GW_FN}개까지 첨부할 수 있습니다.`); { const N = await fcN(db, 20); if ((await files()).length + ids.length > N) return E(`한 계약에 첨부는 ${N}개까지입니다.`); }   // W526-05
    const r = await db.prepare(`UPDATE gw_files SET own=? WHERE own=? AND by_uid=? AND del=0 AND id IN (${ids.map(() => '?').join(',')}) AND EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='draft')`).bind('ctr:' + d.id, 'tmp:' + u.id, u.id, ...ids, d.id).run(); if (r.meta.changes !== ids.length) return J({ ok: false, err: '일부 파일을 찾을 수 없습니다. 다시 업로드해 주세요.', files: await files() }, 409); return J({ ok: true, files: await files() }); }
  if (p[3] === 'del') { if (!C.own) return NF(); const r = await db.prepare(`DELETE FROM ctr_docs WHERE id=? AND st='draft' AND sent_t=0 AND by_uid=?`).bind(d.id, u.id).run(); if (!r.meta.changes) return E('발송 이력이 있는 계약은 삭제할 수 없습니다(이력 보존).', 409);
    await db.batch([db.prepare(`DELETE FROM ctr_steps WHERE doc=?`).bind(d.id), db.prepare(`DELETE FROM ctr_cc WHERE doc=?`).bind(d.id), db.prepare(`DELETE FROM ctr_log WHERE doc=?`).bind(d.id), db.prepare(`UPDATE gw_files SET del=1 WHERE own=?`).bind('ctr:' + d.id), bump(db)]); return J({ ok: true }); }
  if (p[3] === 'send') {   // 보내기: 지문을 굳히고 첫 사람에게. 서명 단계가 하나는 있어야 함
    if (!C.own) return NF(); if (d.st !== 'draft') return E('이미 보낸 계약입니다.', 409); if (b.rev !== d.rev) return stale(); if (!S.some(s => s.kind === 'sign' || s.kind === 'ext')) return E('서명자를 1명 이상 지정해 주세요.'); if (!jp(d.body, { b: [] }).b.length && !(await files()).length) return E('본문을 입력하거나 계약서 파일을 첨부해 주세요.');
    const gone = (await db.prepare(`SELECT COUNT(*) AS n FROM ctr_steps s JOIN users x ON x.id=s.uid WHERE s.doc=? AND (x.del=1 OR x.role='V')`).bind(d.id).first()).n; if (gone) return E('처리 순서에 퇴사자 또는 조회 전용 계정이 포함되어 있습니다. 처리 순서를 수정해 주세요.');
    const fh = await ctrFilesH(db, d.id), hash = await sha(ctrCanon(d, S, fh));
    const y=new Date(t+await coTz(db)*3600e3).getUTCFullYear(), k='ctr|'+y, ops=[];
    let dno=d.dno;
    if(!dno){
      const n=((await db.prepare('SELECT n FROM gw_seq WHERE k=?').bind(k).first())?.n||0)+1;
      dno=`CT-${y}-${String(n).padStart(4,'0')}`;
      ops.push(db.prepare('INSERT INTO gw_seq(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1').bind(k),
        crGuard(db,'EXISTS(SELECT 1 FROM gw_seq WHERE k=? AND n=?)',k,n));
    }
    ops.push(db.prepare(`UPDATE ctr_docs SET dno=?,st='run',cur=1,hash=?,files_h=?,sent_t=?,done_t=0,u=?
      WHERE id=? AND st='draft' AND rev=? AND by_uid=?`).bind(dno,hash,JSON.stringify(fh),t,t,d.id,d.rev,u.id),
      crGuard(db,'changes()=1'),ctrLog(R,d.id,'send',`${dno} ${d.rev}판 · ${S.length}단계`,hash),
      bump(db),auditStmt(R,'ctr_send',`${dno} ${d.ttl}`));
    if(S[0].uid!==u.id&&ctrIn(S[0].uid))fanPlan(R,ops,[{uid:S[0].uid,k:'ctr',op:{pg:'ct',id:d.id},
      ttl:`[계약 ${CTR_KNM[S[0].kind]} 요청] ${d.ttl}`,ln:[`${dno} · ${d.party}`,`발신: ${u.nm}`]}]);
    return (await crBatch(db,ops)).err||J({ok:true,no:dno,hash});
  }
  /* ── 진행 중: 처리(검토 · 서명 · 열람) ── */
  if (p[3] === 'act') {
    if (!myTurn) return d.st === 'run' ? E('현재 처리 차례가 아닙니다.', 409) : E('진행 중인 계약이 아닙니다.', 409); const act = b.act === 'ok' ? 'ok' : b.act === 'rej' ? 'rej' : '', memo = str(b.memo, 500); if (!act) return E('처리 종류가 올바르지 않습니다.');
    if (act === 'rej' && curS.kind === 'view') return E('열람 단계는 확인만 할 수 있습니다.'); if (act === 'rej' && memo.length < 2) return E('반려 사유를 입력해 주세요.'); if (b.hash !== d.hash) return E('조회 이후 계약 내용이 변경되었습니다. 새로 고침 후 다시 확인해 주세요.', 409);
    let sig = '';
    if (curS.kind === 'sign' && act === 'ok') {   // 서명: 비밀번호 다시 확인 + 이름을 그대로 적기
      if ((await db.prepare(`SELECT COUNT(*) AS n FROM ctr_log WHERE uid=? AND act='pw_fail' AND t>?`).bind(u.id, t - 10 * 60e3).first()).n >= 5) return E('비밀번호 입력 오류 횟수를 초과했습니다. 10분 후 다시 시도해 주세요.', 429);
      if (!same(await pwHash(typeof b.pw === 'string' ? b.pw.slice(0, 200) : '', u.pw_salt, u.pw_iter), u.pw_hash)) { await ctrLog(R, d.id, 'pw_fail', '', d.hash).run(); return E('비밀번호가 일치하지 않습니다.', 403); }
      if (str(b.name, 40) !== u.nm) return E('서명란에 본인 이름을 정확히 입력해 주세요.'); sig = JSON.stringify({ nm: u.nm, lid: u.lid, dept: u.dept || '', ttl: u.ttl || '', how: 'pw' });
    }
    const last = `cur>=(SELECT MAX(no) FROM ctr_steps WHERE doc=ctr_docs.id)`, mine = `EXISTS (SELECT 1 FROM ctr_steps WHERE doc=? AND no=? AND uid=? AND st=? AND t=?)`, mb = [d.id, d.cur, u.id, act, t];
    const ops = [
      db.prepare(`UPDATE ctr_steps SET st=?, t=?, memo=?, hash=?, sig=? WHERE doc=? AND no=? AND uid=? AND st='wait' AND EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='run' AND cur=? AND hash=?)`).bind(act, t, memo, d.hash, sig, d.id, d.cur, u.id, d.id, d.cur, d.hash),
      crGuard(db,'changes()=1'),
      act === 'ok' ? db.prepare(`UPDATE ctr_docs SET st=CASE WHEN ${last} THEN 'done' ELSE 'run' END, done_t=CASE WHEN ${last} THEN ? ELSE 0 END, cur=CASE WHEN ${last} THEN cur ELSE cur+1 END, u=? WHERE id=? AND st='run' AND cur=? AND ${mine}`).bind(t, t, d.id, d.cur, ...mb)
        : db.prepare(`UPDATE ctr_docs SET st='rej', u=? WHERE id=? AND st='run' AND cur=? AND ${mine}`).bind(t, d.id, d.cur, ...mb),
      crGuard(db,'changes()=1'),
      db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) SELECT ?,?,?,?,?,?,? WHERE ${mine} AND NOT EXISTS (SELECT 1 FROM ctr_log WHERE doc=? AND uid=? AND act=? AND t=?)`).bind(d.id, u.id, curS.kind + '_' + act, t, `${d.cur}단계 ${memo}`.slice(0, 300), d.hash, R.ip || '', ...mb, d.id, u.id, curS.kind + '_' + act, t), bump(db)];   // 같은 순간에 두 번 눌러도 기록은 한 줄
    const nx=S.find(s=>s.no===d.cur+1);
    ops.push(auditStmt(R,'ctr_'+curS.kind+'_'+act,`${d.dno} ${d.cur}단계`));
    const N = []; if (act === 'rej') N.push({ uid: d.by_uid, k: 'ctr', op: { pg: 'ct', id: d.id }, ttl: `[계약 반려] ${d.ttl}`, ln: [`${d.dno} · ${u.nm} (${CTR_KNM[curS.kind]})`, `사유: ${memo}`] });
    else if (!nx) { const cc = ((await db.prepare(`SELECT uid FROM ctr_cc WHERE doc=?`).bind(d.id).all()).results || []).map(x => x.uid); [...new Set([d.by_uid, ...S.map(s => s.uid), ...cc])].filter(ctrIn).forEach(uid => N.push({ uid, k: 'ctr', op: { pg: 'ct', id: d.id }, ttl: `[계약 완료] ${d.ttl}`, ln: [`${d.dno} · ${d.party}`, '모든 서명이 완료되었습니다.'] })); }
    else if (nx.kind === 'ext') N.push({ uid: d.by_uid, k: 'ctr', op: { pg: 'ct', id: d.id }, ttl: `[계약 외부 서명 차례] ${d.ttl}`, ln: [`${d.dno} · ${d.party}`, `${nx.no}단계 ${ctrX(nx).nm} — 서명 링크를 발급해 전달해 주세요.`] });
    else N.push({ uid: nx.uid, k: 'ctr', op: { pg: 'ct', id: d.id }, ttl: `[계약 ${CTR_KNM[nx.kind]} 요청] ${d.ttl}`, ln: [`${d.dno} · ${d.party}`, `${d.cur}단계 ${u.nm} ${CTR_KNM[curS.kind]} 완료`] });
    fanPlan(R,ops, N.filter(n => n.uid !== u.id));
    return (await crBatch(db,ops)).err||J({ok:true,st:act==='rej'?'rej':nx?'run':'done',cur:act==='ok'&&nx?nx.no:d.cur});
  }
  if (p[3] === 'void') {   // 무효: 진행 중인 계약을 멈춤(올린 사람 · 계약 관리자). 끝난 계약은 무효로 돌릴 수 없음
    if (!(C.own || C.mgr)) return NF(); const memo = str(b.memo, 300); if (memo.length < 2) return E('무효 처리 사유를 입력해 주세요.');
    const ops = [db.prepare(`UPDATE ctr_docs SET st='void', u=? WHERE id=? AND st='run'`).bind(t, d.id),crGuard(db,'changes()=1'),
      ctrLog(R,d.id,'void',memo,d.hash),bump(db),auditStmt(R,'ctr_void',`${d.dno} ${memo}`)];
    fanPlan(R,ops, [...new Set([d.by_uid, ...S.filter(s => s.st !== 'wait' || s.no === d.cur).map(s => s.uid)])].filter(x => x !== u.id && ctrIn(x)).map(uid => ({ uid, k: 'ctr', op: { pg: 'ct', id: d.id }, ttl: `[계약 무효] ${d.ttl}`, ln: [`${d.dno} · ${u.nm}`, `사유: ${memo}`] }))); if ((await crBatch(db,ops)).err) return E(d.st === 'done' ? '서명 완료된 계약은 무효 처리할 수 없습니다. 종료(해지) 처리해 주세요.' : '진행 중인 계약이 아닙니다.', 409); return J({ ok: true });
  }
  if (p[3] === 'ext') {   // E5: 외부 서명 링크 발급 · 회수(올린 사람 · 계약 관리자, 그 단계 차례일 때만). 링크와 확인 코드는 이 응답에서 한 번만 나감
    if (!(C.own || C.mgr) || u.role === 'V') return NF(); if (d.st !== 'run' || !curS || curS.kind !== 'ext' || curS.st !== 'wait') return E('현재 외부 서명 차례가 아닙니다.', 409);
    const x = ctrX(curS), base = { x: 1, nm: x.nm, org: x.org, email: x.email }, cas = `UPDATE ctr_steps SET sig=? WHERE doc=? AND no=? AND kind='ext' AND st='wait' AND sig=? AND EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='run' AND cur=? AND hash=?)`;
    if (b.act === 'revoke') { if (!x.th) return E('발급된 링크가 없습니다.', 409);
      const r = await crBatch(db, [db.prepare(cas).bind(JSON.stringify(base), d.id, curS.no, curS.sig, d.id, d.cur, d.hash), crGuard(db, 'changes()=1'), ctrLog(R, d.id, 'x_revoke', `${curS.no}단계 ${x.nm}`, d.hash), bump(db), auditStmt(R, 'ctr_ext_revoke', `${d.dno} ${curS.no}단계`)]); return r.err || J({ ok: true }); }
    if (b.act !== 'link') return E('처리 종류가 올바르지 않습니다.');
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM ctr_log WHERE doc=? AND act='x_link' AND t>?`).bind(d.id, t - 864e5).first()).n >= 20) return E('링크 발급 횟수를 초과했습니다. 내일 다시 시도해 주세요.', 429);
    const days = Math.min(30, Math.max(1, parseInt(b.days, 10) || 7)), sec = b64u(rnd(32)), key = `${d.id}.${curS.no}.${sec}`, th = await sha('xs|' + key);
    let n; do { const a = rnd(4); n = ((a[0] << 24) | (a[1] << 16) | (a[2] << 8) | a[3]) >>> 0; } while (n >= 4294000000); const code = String(n % 1000000).padStart(6, '0'), exp = t + days * 864e5;
    const sig = JSON.stringify(Object.assign({}, base, { th, ch: await sha('xc|' + th + '|' + code), exp, lt: t }));
    const r = await crBatch(db, [db.prepare(cas).bind(sig, d.id, curS.no, curS.sig, d.id, d.cur, d.hash), crGuard(db, 'changes()=1'), ctrLog(R, d.id, 'x_link', `${curS.no}단계 ${x.nm} · ${days}일`, d.hash), bump(db), auditStmt(R, 'ctr_ext_link', `${d.dno} ${curS.no}단계`)]);
    return r.err || J({ ok: true, path: '/sign/#' + key, code, exp, nm: x.nm });
  }
  if (p[3] === 'redo') {   // 반려 · 무효된 계약을 다시 작성 중으로: 판이 오르고 순서가 처음부터(앞 판의 처리 기록은 ctr_log에 남아 있음)
    if (!C.own) return NF();
    if (!['rej', 'void'].includes(d.st)) return E('반려 또는 무효 처리된 계약만 수정할 수 있습니다.', 409);
    const r = await crBatch(db, [
      db.prepare(`UPDATE ctr_docs SET st='draft', cur=0, rev=rev+1, hash='', files_h='[]', u=? WHERE id=? AND st IN ('rej','void') AND rev=?`).bind(t, d.id, d.rev),
      crGuard(db, 'changes()=1'),
      db.prepare(`UPDATE ctr_steps SET st='wait', t=0, memo='', hash='', sig=CASE WHEN kind='ext' THEN json_object('x', 1, 'nm', COALESCE(json_extract(sig, '$.nm'), ''), 'org', COALESCE(json_extract(sig, '$.org'), ''), 'email', COALESCE(json_extract(sig, '$.email'), '')) ELSE '' END WHERE doc=?`).bind(d.id),
      ctrLog(R, d.id, 'redo', `${d.rev + 1}판`), bump(db)
    ]);
    return r.err || J({ ok: true, rev: d.rev + 1 });
  }
  if (p[3] === 'end') {   // 종료(만료 · 해지) 기록: 끝난 계약에 종료일과 사유를 남김(계약서 · 서명은 그대로)
    if (!(C.own || C.mgr)) return NF(); const ed = str(b.d, 10), memo = str(b.memo, 300); if (!dOk(ed)) return E('종료일을 입력해 주세요.'); if (memo.length < 2) return E('종료 사유를 입력해 주세요.');
    const r = await db.prepare(`UPDATE ctr_docs SET end_d=?, end_memo=?, u=? WHERE id=? AND st='done' AND end_d=''`).bind(ed, memo, t, d.id).run(); if (!r.meta.changes) return E('서명이 완료되고 종료 처리되지 않은 계약만 종료할 수 있습니다.', 409);
    await db.batch([ctrLog(R, d.id, 'end', `${ed} ${memo}`, d.hash), bump(db)]); await audit(R, 'ctr_end', `${d.dno} ${ed}`); return J({ ok: true });
  }
  return NF();
}
/* ── /api/g/xs/* — 회사 밖 상대방 서명(E5, 3.146.0). 로그인 없이 부름 → 여기서 내보내는 것은 그 계약 한 건의 서명에 필요한 것뿐(직원 연락처 · 처리 기록 · 참조 · 검토자 없음)
   open {k, code}: 링크(문서.단계.비밀값) 지문이 맞고 → 확인 코드가 맞으면 계약 내용 + 열람 세션(vk, 60분). 코드 시도는 「먼저 한 줄 잡고(한 문장) → 맞으면 지움」이라 동시에 여러 번 보내도 링크당 틀린 횟수가 5번을 넘지 못함(넘으면 잠김 → 다시 발급)
   file {k, vk, id, no}: 계약서 첨부를 조각으로. sign {k, vk, name, agree, hash}: 이름을 그대로 적고 동의 → 그 지문에 서명(내부 서명과 같은 한 묶음). rej {k, vk, memo}: 서명 거절 → 계약 반려
   링크가 틀리면 기록 없이 404(비밀값 256비트라 대입 불가 · 쓰기 0). 무효 · 반려 · 차례가 아님 · 만료 · 회수 → 열리지 않음. 서명 뒤 같은 링크는 확인서(번호 · 시각 · 지문)만 */
const CTR_XFAIL = 5, CTR_XVIEW = 60 * 60e3, CTR_XOPEN = 40, CTR_XFILE = 100;   // 링크 하나당: 틀린 코드 5번 · 열람 세션 60분 · 열기 40번 · 내려받기 기록 100줄(그 뒤는 기록 없이 내려줌)
async function ctrExt(R) {
  const db = R.db, b = R.body || {}, t = now(), act = R.path[1], X = (c, msg, st, o) => J(Object.assign({ ok: false, err: msg, c }, o || {}), st || 400), bad = () => X('link', '유효하지 않은 링크입니다. 만료 또는 회수되었거나 주소가 올바르지 않습니다.', 404);   // c = 화면이 언어별 문구를 고르는 구분값
  if (!['open', 'file', 'sign', 'rej'].includes(act)) return NF();
  const k = typeof b.k === 'string' ? b.k : '', mm = /^([A-Za-z0-9_]{3,40})\.(\d{1,2})\.([A-Za-z0-9_-]{43})$/.exec(k); if (!mm) return bad();
  const d = await db.prepare(`SELECT * FROM ctr_docs WHERE id=?`).bind(mm[1]).first(), no = +mm[2], s = await db.prepare(`SELECT * FROM ctr_steps WHERE doc=? AND no=? AND kind='ext'`).bind(mm[1], no).first(), x = ctrX(s), kh = await sha('xs|' + k);   // 3.146.4: 계약 · 단계 · 링크가 있든 없든 같은 조회 2번 + 지문 계산 1번(걸린 시간으로 「있는 계약인지」 짐작하지 못하게)
  if (!d || !s || !x.th || !same(kh, x.th)) return bad();
  const logX = (a, note) => db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) VALUES(?,?,?,?,?,?,?)`).bind(d.id, s.uid, a, t, str(note || '', 300), d.hash || '', R.ip || '');
  const live = d.st === 'run' && d.cur === no && s.st === 'wait';
  if (act === 'open') {
    const code = typeof b.code === 'string' ? b.code.replace(/\s/g, '') : ''; if (!/^\d{6}$/.test(code)) return X('fmt', '확인 코드 6자리를 입력해 주세요.');
    if (s.st === 'wait' && !live) return X('state', '현재 서명할 수 없는 계약입니다(무효 · 반려되었거나 아직 차례가 아닙니다). 계약 담당자에게 문의해 주세요.', 409);
    if (live && x.exp < t) return X('exp', '링크의 유효 기간이 지났습니다. 계약 담당자에게 새 링크를 요청해 주세요.', 410);
    const hold = await db.prepare(`INSERT INTO ctr_log(doc, uid, act, t, note, hash, ip_h) SELECT ?,?,'x_fail',?,?,?,? WHERE (SELECT COUNT(*) FROM ctr_log WHERE doc=? AND uid=? AND act='x_fail' AND t>=?) < ? RETURNING id`).bind(d.id, s.uid, t, `${no}단계`, d.hash || '', R.ip || '', d.id, s.uid, x.lt, CTR_XFAIL).first();
    if (!hold) return X('lock', '확인 코드 오류 횟수를 초과하여 링크가 잠겼습니다. 계약 담당자에게 새 링크를 요청해 주세요.', 429);
    if (!same(await sha('xc|' + x.th + '|' + code), x.ch)) { const left = CTR_XFAIL - (await db.prepare(`SELECT COUNT(*) AS n FROM ctr_log WHERE doc=? AND uid=? AND act='x_fail' AND t>=?`).bind(d.id, s.uid, x.lt).first()).n; return X('code', '확인 코드가 일치하지 않습니다.', 403, { left: Math.max(0, left) }); }
    await db.prepare(`DELETE FROM ctr_log WHERE id=? AND act='x_fail'`).bind(hold.id).run();
    if ((await db.prepare(`SELECT COUNT(*) AS n FROM ctr_log WHERE doc=? AND uid=? AND act='x_open' AND t>=?`).bind(d.id, s.uid, x.lt).first()).n >= CTR_XOPEN) return X('lock', '이 링크로 열 수 있는 횟수를 초과했습니다. 계약 담당자에게 새 링크를 요청해 주세요.', 429);   // 링크를 가진 쪽이 기록을 끝없이 늘리지 못하게
    const base = { no: d.dno || '', ttl: d.ttl, hash: d.hash || '' }, co = (await db.prepare(`SELECT v FROM settings WHERE k='co_nm'`).first() || {}).v || '';
    if (!live) return J({ ok: true, done: 1, st: s.st, t: s.t || 0, co, doc: base, me: { nm: x.nm, org: x.org } });   // 서명 · 거절 뒤: 확인서만
    const vk = b64u(rnd(32)), sig = JSON.stringify(Object.assign(jp(s.sig, {}), { vh: await sha('xv|' + vk), vx: t + CTR_XVIEW }));
    const r = await crBatch(db, [db.prepare(`UPDATE ctr_steps SET sig=? WHERE doc=? AND no=? AND st='wait' AND sig=?`).bind(sig, d.id, no, s.sig), crGuard(db, 'changes()=1'), logX('x_open', `${no}단계 ${x.nm}`)]); if (r.err) return X('busy', '잠시 후 다시 시도해 주세요.', 409);
    const S = await ctrSteps(db, d.id), ids = S.filter(z => z.kind === 'sign').map(z => z.uid), who = {};
    if (ids.length) ((await db.prepare(`SELECT id, nm, dept, ttl FROM users WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []).forEach(w => who[w.id] = w);
    const files = ((await db.prepare(`SELECT id, nm, size FROM gw_files WHERE own=? AND del=0 ORDER BY t`).bind('ctr:' + d.id).all()).results || []).map(f => ({ id: f.id, nm: f.nm, size: f.size, parts: gwParts(f.size) }));
    return J({ ok: true, vk, exp: x.exp, co, me: { nm: x.nm, org: x.org, no }, files,
      doc: Object.assign(base, { kind: d.kind || '', party: d.party || '', amt: d.amt || '', ccy: d.ccy || 'KRW', sd: d.s_d || '', ed: d.e_d || '', auto: d.auto ? 1 : 0, notice: d.notice || 0, rev: d.rev, sentT: d.sent_t || 0, body: jp(d.body, { b: [] }) }),
      steps: S.filter(z => z.kind === 'sign' || z.kind === 'ext').map(z => z.kind === 'ext' ? { no: z.no, kind: 'ext', st: z.st, t: z.t || 0, nm: ctrX(z).nm, org: ctrX(z).org } : { no: z.no, kind: 'sign', st: z.st, t: z.t || 0, nm: (who[z.uid] || {}).nm || '', org: [(who[z.uid] || {}).dept, (who[z.uid] || {}).ttl].filter(Boolean).join(' ') }) });
  }
  /* 아래는 열람 세션(vk)이 있어야 함 */
  if (!live) return X('state', '현재 서명할 수 없는 계약입니다. 계약 담당자에게 문의해 주세요.', 409); if (x.exp < t) return X('exp', '링크의 유효 기간이 지났습니다. 계약 담당자에게 새 링크를 요청해 주세요.', 410);
  if (typeof b.vk !== 'string' || !x.vh || x.vx < t || !same(await sha('xv|' + b.vk), x.vh)) return X('view', '열람 시간이 만료되었습니다. 확인 코드를 다시 입력해 주세요.', 401);
  if (act === 'file') {
    const f = await db.prepare(`SELECT id, nm, mime, size FROM gw_files WHERE id=? AND own=? AND del=0`).bind(str(b.id, 40), 'ctr:' + d.id).first(); if (!f) return NF();
    const pn = Math.floor(Number(b.no)), r = pn >= 0 ? await db.prepare(`SELECT data FROM gw_blobs WHERE fid=? AND no=?`).bind(f.id, pn).first() : null; if (!r) return NF(); if (pn === 0 && (await db.prepare(`SELECT COUNT(*) AS n FROM ctr_log WHERE doc=? AND uid=? AND act='x_file' AND t>=?`).bind(d.id, s.uid, x.lt).first()).n < CTR_XFILE) await logX('x_file', f.nm).run();
    return J({ ok: true, b64: r.data, nm: f.nm, mime: f.mime || 'application/octet-stream', parts: gwParts(f.size) });
  }
  if (b.hash !== d.hash) return X('hash', '조회 이후 계약 내용이 변경되었습니다. 처음부터 다시 확인해 주세요.', 409);
  const rej = act === 'rej', memo = rej ? str(b.memo, 300) : ''; let sig;
  if (rej) { if (memo.length < 2) return X('memo', '거절 사유를 입력해 주세요.'); sig = JSON.stringify({ x: 1, nm: x.nm, org: x.org, email: x.email, th: x.th, ch: x.ch, lt: x.lt, how: 'link' }); }
  else { if (b.agree !== 1 && b.agree !== true) return X('agree', '전자서명 동의에 표시해 주세요.'); if (str(b.name, 40).normalize('NFC').replace(/\s+/g, ' ') !== x.nm) return X('name', '서명란에 본인 이름을 정확히 입력해 주세요.');
    sig = JSON.stringify({ x: 1, nm: x.nm, org: x.org, email: x.email, th: x.th, ch: x.ch, lt: x.lt, how: 'link', ua: R.ua }); }
  const st = rej ? 'rej' : 'ok', last = `cur>=(SELECT MAX(no) FROM ctr_steps WHERE doc=ctr_docs.id)`, mine = `EXISTS (SELECT 1 FROM ctr_steps WHERE doc=? AND no=? AND uid=? AND st=? AND t=?)`, mb = [d.id, no, s.uid, st, t];
  const S = await ctrSteps(db, d.id), nx = S.find(z => z.no === no + 1);
  const ops = [
    db.prepare(`UPDATE ctr_steps SET st=?, t=?, memo=?, hash=?, sig=? WHERE doc=? AND no=? AND kind='ext' AND st='wait' AND sig=? AND EXISTS (SELECT 1 FROM ctr_docs WHERE id=? AND st='run' AND cur=? AND hash=?)`).bind(st, t, memo, d.hash, sig, d.id, no, s.sig, d.id, no, d.hash),
    crGuard(db, 'changes()=1'),
    rej ? db.prepare(`UPDATE ctr_docs SET st='rej', u=? WHERE id=? AND st='run' AND cur=? AND ${mine}`).bind(t, d.id, no, ...mb)
      : db.prepare(`UPDATE ctr_docs SET st=CASE WHEN ${last} THEN 'done' ELSE 'run' END, done_t=CASE WHEN ${last} THEN ? ELSE 0 END, cur=CASE WHEN ${last} THEN cur ELSE cur+1 END, u=? WHERE id=? AND st='run' AND cur=? AND ${mine}`).bind(t, t, d.id, no, ...mb),
    crGuard(db, 'changes()=1'), logX('ext_' + st, `${no}단계 ${x.nm}${memo ? ' ' + memo : ''}`), bump(db), auditStmt(R, 'ctr_ext_' + st, `${d.dno} ${no}단계`, s.uid)];
  const N = [], op = { pg: 'ct', id: d.id }, who = `${x.nm}${x.org ? ' (' + x.org + ')' : ''}`;
  if (rej) N.push({ uid: d.by_uid, k: 'ctr', op, ttl: `[계약 외부 서명 거절] ${d.ttl}`, ln: [`${d.dno} · ${who}`, `사유: ${memo}`] });
  else if (!nx) { const cc = ((await db.prepare(`SELECT uid FROM ctr_cc WHERE doc=?`).bind(d.id).all()).results || []).map(z => z.uid); [...new Set([d.by_uid, ...S.map(z => z.uid), ...cc])].filter(ctrIn).forEach(uid => N.push({ uid, k: 'ctr', op, ttl: `[계약 완료] ${d.ttl}`, ln: [`${d.dno} · ${d.party}`, '모든 서명이 완료되었습니다.'] })); }
  else { N.push({ uid: d.by_uid, k: 'ctr', op, ttl: nx.kind === 'ext' ? `[계약 외부 서명 차례] ${d.ttl}` : `[계약 외부 서명 완료] ${d.ttl}`, ln: [`${d.dno} · ${who} 서명 완료`, nx.kind === 'ext' ? `${nx.no}단계 ${ctrX(nx).nm} — 서명 링크를 발급해 전달해 주세요.` : ''] });
    if (nx.kind !== 'ext' && nx.uid !== d.by_uid) N.push({ uid: nx.uid, k: 'ctr', op, ttl: `[계약 ${CTR_KNM[nx.kind]} 요청] ${d.ttl}`, ln: [`${d.dno} · ${d.party}`, `${no}단계 ${x.nm} 외부 서명 완료`] }); }
  fanPlan(R, ops, N);
  const r = await crBatch(db, ops); if (r.err) return X('busy', '그 사이 계약 상태가 변경되었습니다. 처음부터 다시 확인해 주세요.', 409);
  return J({ ok: true, st: rej ? 'rej' : nx ? 'run' : 'done', t, no: d.dno || '', hash: d.hash });
}
onRequest._t = { CREWR, PAYR, payOne, pdAmt, pdForPay, gwRich, gwTable, ctrCanon, sha, apvSpec, pushEncrypt, vapidJwt, pushKey, b64u, ub64, aclOf, aclCan, aclTop, aclAll, hrDue, G };   // 시험에서 표준 문서의 값과 맞춰 보기 위한 손잡이(요청으로는 닿지 않음)

