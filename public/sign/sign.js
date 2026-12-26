/* Liberaura Works — 회사 밖 상대방 계약 서명(E5, 3.146.0)
   주소: /sign/#문서.단계.비밀값 — # 뒤는 서버로 가지 않음(요청 본문으로만 보냄). 로그인 쿠키는 보내지 않음(credentials: 'omit').
   서버에서 온 글은 모두 textContent로만 넣음(innerHTML 없음). 한국어 · English · 日本語 */
(function () {
  'use strict';
  var T = {
    ko: { upT: '제출할 서류', upG: 'PDF · JPG · PNG, 파일당 최대 5MB. 제출한 파일은 계약 담당자만 볼 수 있습니다.', upB: '파일 선택', upReq: '필수', upOpt: '선택', upOk: '제출됨', upOther: '다른 서명자가 제출함', upDel: '삭제', upIng: '올리는 중… {0}%', declinedBy: '거절한 사람', copy: '계약서', docT: '계약서 확인', left1: '서명란에 서명해 주십시오.', ready: '서명이 입력되었습니다. 동의 후 완료해 주십시오.', here: '여기에 서명', redo: '서명 다시 입력', go: '서명하기', finish: '서명 완료', close: '닫기', need: '서명 필요', org0: '소속', stmt: '위 계약 내용에 동의하여 아래와 같이 서명합니다.', certT: '서명 확인서', method: '본인 확인 방법', methodV: '서명 링크 · 확인 코드', law: '이 확인서는 당사자가 합의한 전자서명의 기록입니다. 인증기관의 신원 확인이나 시점 확인(타임스탬프)은 포함하지 않습니다.', saveC: '계약서 PDF 저장', saveR: '서명 확인서 PDF 저장', filesG: '서명하기 전에 첨부 파일도 확인해 주십시오.', sg: '서명', language: '언어', declinedAt: '거절 일시', brand: '전자계약', foot: '이 페이지는 계약 서명 전용입니다. 링크와 확인 코드를 다른 사람에게 전달하지 마십시오.',
      cT: '확인 코드 입력', cL: '계약 담당자에게서 받은 6자리 확인 코드를 입력하면 계약 내용을 확인할 수 있습니다.', cF: '확인 코드(숫자 6자리)', cB: '계약 내용 확인', cN: '확인 코드는 링크와 다른 경로(전화 · 문자 등)로 전달됩니다. 받지 못한 경우 계약 담당자에게 문의해 주십시오.',
      noKey: '서명 링크가 올바르지 않습니다. 받은 링크 전체를 그대로 열어 주십시오.', left: '남은 입력 횟수: {0}회',
      no: '계약 번호', kind: '계약 종류', co: '계약 당사자', party: '계약 상대방', amt: '계약 금액', term: '계약 기간', renew: '연장', auto1: '자동 연장', auto0: '연장 없음', days: '종료 {0}일 전 통보', sent: '발송 일시', rev: '{0}판', fp: '내용 지문(SHA-256)', none: '—',
      body: '계약 본문', nobody: '본문은 첨부 파일로 제공됩니다.', files: '첨부 파일', dl: '내려받기', dling: '받는 중… {0}%', dlFail: '파일을 받지 못했습니다. 다시 시도해 주십시오.',
      signers: '서명자', wait: '서명 전', ok: '서명 완료', rejd: '거절', inhouse: '내부 서명',
      agree: '위 계약 내용과 첨부 파일을 모두 확인하였으며, 이 계약에 전자적 방법으로 서명하는 데 동의합니다. 서명 일시와 접속 정보가 기록됩니다.',
      signing: '처리 중…', until: '링크 유효 기간: {0}까지',
      rejB: '서명 거절', rejF: '거절 사유', rejGo: '거절 확정', rejQ: '서명을 거절하면 이 계약은 반려됩니다. 거절하시겠습니까?', cancel: '취소',
      doneT: '서명이 완료되었습니다', doneAll: '모든 서명 절차가 완료되었습니다.', doneRun: '남은 서명 절차가 끝나면 계약 담당자가 결과를 안내합니다.', ask: '계약서 완료본이 필요하면 계약 담당자에게 요청해 주십시오.', signedAt: '서명 일시',
      rejT: '서명을 거절하였습니다', rejL: '계약 담당자에게 거절 사유가 전달되었습니다.', title: '계약명',
      e: { link: '유효하지 않은 링크입니다. 만료 또는 회수되었거나 주소가 올바르지 않습니다.', fmt: '확인 코드 6자리를 입력해 주십시오.', state: '현재 서명할 수 없는 계약입니다. 계약 담당자에게 문의해 주십시오.', exp: '링크의 유효 기간이 지났습니다. 계약 담당자에게 새 링크를 요청해 주십시오.', lock: '확인 코드 오류 횟수를 초과하여 링크가 잠겼습니다. 계약 담당자에게 새 링크를 요청해 주십시오.', code: '확인 코드가 일치하지 않습니다.', view: '열람 시간이 만료되었습니다. 확인 코드를 다시 입력해 주십시오.', hash: '조회 이후 계약 내용이 변경되었습니다. 처음부터 다시 확인해 주십시오.', memo: '거절 사유를 입력해 주십시오.', agree: '전자서명 동의에 표시해 주십시오.', sig: '서명을 입력해 주십시오.', busy: '잠시 후 다시 시도해 주십시오.', up: '파일을 올리지 못했습니다. 다시 시도해 주십시오.', upT: 'PDF · JPG · PNG 파일만 제출할 수 있습니다.', upS: '파일당 최대 5MB까지 제출할 수 있습니다.', upN: '제출할 수 있는 횟수를 초과했습니다. 계약 담당자에게 문의해 주십시오.', upR: '필수 서류를 모두 제출해 주십시오.', net: '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주십시오.', etc: '처리하지 못했습니다. 잠시 후 다시 시도해 주십시오.' } },
    en: { upT: 'Documents to submit', upG: 'PDF, JPG or PNG, up to 5 MB each. Only the contract owner can see the files.', upB: 'Choose file', upReq: 'Required', upOpt: 'Optional', upOk: 'Submitted', upOther: 'Submitted by another signer', upDel: 'Remove', upIng: 'Uploading… {0}%', declinedBy: 'Declined by', copy: 'Contract', docT: 'Review contract', left1: 'Add your signature in the signature field.', ready: 'Signature added. Give your consent and finish.', here: 'Sign here', redo: 'Change signature', go: 'Sign', finish: 'Finish', close: 'Close', need: 'Signature needed', org0: 'Organization', stmt: 'The parties agree to the terms above and sign below.', certT: 'Signature record', method: 'Identity check', methodV: 'Signing link and verification code', law: 'This is a record of electronic signatures agreed on by the parties. It does not include identity verification or a timestamp issued by a certification authority.', saveC: 'Save contract as PDF', saveR: 'Save signature record as PDF', filesG: 'Review the attachments before you sign.', sg: 'Signature', language: 'Language', declinedAt: 'Declined at', brand: 'E-contract', foot: 'This page is for signing a contract only. Do not share the link or the verification code.',
      cT: 'Verification code', cL: 'Enter the 6-digit code you received from the contract owner to review the contract.', cF: 'Verification code (6 digits)', cB: 'Review the contract', cN: 'The code is delivered separately from the link (by phone or text, for example). If you have not received it, contact the contract owner.',
      noKey: 'The signing link is incomplete. Open the full link exactly as you received it.', left: 'Attempts left: {0}',
      no: 'Contract no.', kind: 'Type', co: 'Party', party: 'Counterparty', amt: 'Amount', term: 'Term', renew: 'Renewal', auto1: 'Renews automatically', auto0: 'No renewal', days: '{0} days notice before end', sent: 'Sent', rev: 'Rev. {0}', fp: 'Content fingerprint (SHA-256)', none: '—',
      body: 'Contract text', nobody: 'The contract text is provided as an attachment.', files: 'Attachments', dl: 'Download', dling: 'Downloading… {0}%', dlFail: 'Could not download the file. Try again.',
      signers: 'Signers', wait: 'Not signed', ok: 'Signed', rejd: 'Declined', inhouse: 'Internal signer',
      agree: 'I have reviewed the contract and all attachments, and I agree to sign this contract electronically. The time of signing and connection details are recorded.',
      signing: 'Processing…', until: 'Link valid until {0}',
      rejB: 'Decline to sign', rejF: 'Reason', rejGo: 'Confirm decline', rejQ: 'Declining returns this contract to its owner. Decline?', cancel: 'Cancel',
      doneT: 'Your signature has been recorded', doneAll: 'All required signatures have been recorded.', doneRun: 'The contract owner will let you know once the remaining signatures are complete.', ask: 'If you need the completed contract, contact the contract owner.', signedAt: 'Signed at',
      rejT: 'You declined to sign', rejL: 'Your reason has been sent to the contract owner.', title: 'Title',
      e: { link: 'This link is not valid. It has expired, been revoked, or the address is incomplete.', fmt: 'Enter the 6-digit verification code.', state: 'This contract cannot be signed right now. Contact the contract owner.', exp: 'This link has expired. Ask the contract owner for a new link.', lock: 'Too many incorrect codes. The link is locked; ask the contract owner for a new link.', code: 'The verification code is incorrect.', view: 'Your viewing session has expired. Enter the verification code again.', hash: 'The contract changed after you opened it. Start again from the beginning.', memo: 'Enter a reason for declining.', agree: 'Tick the consent box to sign.', sig: 'Add your signature.', busy: 'Try again in a moment.', up: 'Could not upload the file. Try again.', upT: 'Only PDF, JPG and PNG files can be submitted.', upS: 'Each file can be up to 5 MB.', upN: 'You have reached the upload limit. Contact the contract owner.', upR: 'Submit all required documents first.', net: 'Could not reach the server. Check your connection.', etc: 'Could not complete the request. Try again in a moment.' } },
    ja: { upT: '提出書類', upG: 'PDF・JPG・PNG、1ファイル5MBまで。提出したファイルは契約担当者のみ閲覧できます。', upB: 'ファイルを選択', upReq: '必須', upOpt: '任意', upOk: '提出済み', upOther: '他の署名者が提出済み', upDel: '削除', upIng: 'アップロード中… {0}%', declinedBy: '拒否者', copy: '契約書', docT: '契約書の確認', left1: '署名欄に署名してください。', ready: '署名が入力されました。同意のうえ完了してください。', here: 'ここに署名', redo: '署名を入力し直す', go: '署名する', finish: '署名を完了', close: '閉じる', need: '署名が必要', org0: '所属', stmt: '上記の契約内容に同意し、以下のとおり署名します。', certT: '署名確認書', method: '本人確認の方法', methodV: '署名リンク・確認コード', law: '本書は、当事者が合意した電子署名の記録です。認証局による本人確認およびタイムスタンプは含まれていません。', saveC: '契約書をPDFで保存', saveR: '署名確認書をPDFで保存', filesG: '署名の前に添付ファイルもご確認ください。', sg: '署名', language: '言語', declinedAt: '拒否日時', brand: '電子契約', foot: 'このページは契約署名専用です。リンクと確認コードを第三者に渡さないでください。',
      cT: '確認コードの入力', cL: '契約担当者から受け取った6桁の確認コードを入力すると、契約内容を確認できます。', cF: '確認コード(数字6桁)', cB: '契約内容を確認', cN: '確認コードはリンクとは別の方法(電話・SMSなど)で届きます。届いていない場合は契約担当者にお問い合わせください。',
      noKey: '署名リンクが正しくありません。受け取ったリンク全体をそのまま開いてください。', left: '残りの入力回数: {0}回',
      no: '契約番号', kind: '契約種別', co: '契約当事者', party: '契約の相手方', amt: '契約金額', term: '契約期間', renew: '更新', auto1: '自動更新', auto0: '更新なし', days: '終了{0}日前までに通知', sent: '送信日時', rev: '第{0}版', fp: '内容のハッシュ値(SHA-256)', none: '—',
      body: '契約本文', nobody: '本文は添付ファイルで提供されます。', files: '添付ファイル', dl: 'ダウンロード', dling: '取得中… {0}%', dlFail: 'ファイルを取得できませんでした。もう一度お試しください。',
      signers: '署名者', wait: '未署名', ok: '署名済み', rejd: '拒否', inhouse: '社内署名',
      agree: '上記の契約内容と添付ファイルをすべて確認し、本契約に電子的な方法で署名することに同意します。署名日時と接続情報が記録されます。',
      signing: '処理中…', until: 'リンクの有効期限: {0}まで',
      rejB: '署名を拒否', rejF: '拒否の理由', rejGo: '拒否を確定', rejQ: '署名を拒否すると、この契約は差し戻されます。拒否しますか?', cancel: 'キャンセル',
      doneT: '署名が完了しました', doneAll: '必要な署名がすべて完了しました。', doneRun: '残りの署名手続きが終わり次第、契約担当者から結果をご案内します。', ask: '契約書の完成版が必要な場合は、契約担当者にご依頼ください。', signedAt: '署名日時',
      rejT: '署名を拒否しました', rejL: '拒否の理由は契約担当者に送信されました。', title: '契約名',
      e: { link: '無効なリンクです。有効期限切れ・回収済み、またはアドレスが正しくありません。', fmt: '確認コード6桁を入力してください。', state: '現在この契約には署名できません。契約担当者にお問い合わせください。', exp: 'リンクの有効期限が切れました。契約担当者に新しいリンクを依頼してください。', lock: '確認コードの誤入力回数を超えたため、リンクがロックされました。契約担当者に新しいリンクを依頼してください。', code: '確認コードが一致しません。', view: '閲覧時間が終了しました。確認コードをもう一度入力してください。', hash: '表示後に契約内容が変更されました。最初から確認し直してください。', memo: '拒否の理由を入力してください。', agree: '電子署名への同意にチェックを入れてください。', sig: '署名を入力してください。', busy: 'しばらくしてからもう一度お試しください。', up: 'ファイルをアップロードできませんでした。もう一度お試しください。', upT: 'PDF・JPG・PNGのみ提出できます。', upS: '1ファイル5MBまで提出できます。', upN: '提出できる回数を超えました。契約担当者にお問い合わせください。', upR: '必須の書類をすべて提出してください。', net: 'サーバーに接続できませんでした。通信環境を確認してください。', etc: '処理できませんでした。しばらくしてからもう一度お試しください。' } }
  };
  var L = 'ko';
  try { var s0 = sessionStorage.getItem('sdSignL'), nl = (navigator.language || 'ko').slice(0, 2).toLowerCase(); L = T[s0] ? s0 : T[nl] ? nl : 'en'; } catch (e) { }
  var S = { view: 'code', key: '', vk: '', D: null, done: null, e: null, busy: false, sig: null, agree: false, memo: '' };
  var tx = function (k, a) { var v = T[L][k]; return a === undefined ? v : String(v).replace('{0}', a); };
  var $ = function (id) { return document.getElementById(id); };
  function h(tag, attrs) { var e = document.createElement(tag), i, k; if (attrs) for (k in attrs) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'cls') e.className = attrs[k]; else if (k === 'on') { for (i in attrs.on) e.addEventListener(i, attrs.on[i]); } else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    for (i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null || c === false) continue; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); } return e; }
  var z2 = function (n) { return String(n).padStart(2, '0'); };
  var dt = function (t) { if (!t) return tx('none'); var d = new Date(t); return d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate()) + ' ' + z2(d.getHours()) + ':' + z2(d.getMinutes()); };
  var amt = function (a, c) { if (a === '' || a == null) return tx('none'); var p = String(a).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p[1] ? '.' + p[1] : '') + ' ' + (c || 'KRW'); };
  async function api(act, body) { var r; try { r = await fetch('/api/g/xs/' + act, { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'X-G': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ k: S.key }, body || {})) }); } catch (e) { return { ok: false, c: 'net' }; }
    var j = {}; try { j = await r.json(); } catch (e) { } return Object.assign({ status: r.status }, j, { ok: r.ok && j.ok === true }); }
  var errOf = function (r) { var m = T[L].e[r.c] || T[L].e[r.status === 404 ? 'link' : 'etc']; if (r.c === 'code' && typeof r.left === 'number') m += ' ' + tx('left', r.left); return m; };
  /* ── 본문(서식 있는 글) ── */
  function runs(a, to) { (typeof a === 'string' ? [a] : Array.isArray(a) ? a : []).forEach(function (x) { var s = typeof x === 'string' ? x : Array.isArray(x) ? String(x[0] == null ? '' : x[0]) : '', mk = Array.isArray(x) && typeof x[1] === 'string' ? x[1] : ''; if (!s) return; var n = document.createTextNode(s), w;
      [['b', 'strong'], ['i', 'em'], ['u', 'u'], ['s', 's'], ['Y', 'mark']].forEach(function (p) { if (mk.indexOf(p[0]) >= 0) { w = document.createElement(p[1]); w.appendChild(n); n = w; } });
      var c = (/[RBGOM]/.exec(mk) || [''])[0], zz = (/[LS]/.exec(mk) || [''])[0]; if (c || zz) { w = h('span', { cls: (c ? 'c-' + c : '') + (zz ? ' z-' + zz : '') }); w.appendChild(n); n = w; } to.appendChild(n); }); return to; }
  function rich(body) { var box = h('div', { cls: 'paper' }), B = body && Array.isArray(body.b) ? body.b : [], tag = { h1: 'h3', h2: 'h4', h3: 'h5', p: 'p' };
    B.forEach(function (k) { if (!k || typeof k !== 'object') return; var e, cl = [];
      if (tag[k.t]) { e = runs(k.x, h(tag[k.t])); if (k.al === 'c' || k.al === 'r' || k.al === 'j') cl.push('al-' + k.al); if (k.t === 'p' && k.ind >= 1 && k.ind <= 4) cl.push('ind' + (k.ind | 0)); if (cl.length) e.className = cl.join(' '); if (k.t === 'p' && !e.firstChild) e.appendChild(document.createTextNode('\u00a0')); }
      else if (k.t === 'ul' || k.t === 'ol') { e = h(k.t); (Array.isArray(k.x) ? k.x : []).forEach(function (it, i) { var li = runs(it, h('li')), lv = Array.isArray(k.lv) ? k.lv[i] | 0 : 0; if (lv >= 1 && lv <= 3) li.className = 'lv' + lv; e.appendChild(li); }); }
      else if (k.t === 'tbl') { var tb = h('table'); (Array.isArray(k.x) ? k.x : []).forEach(function (r, i) { var tr = h('tr'); (Array.isArray(r) ? r : []).forEach(function (c) { tr.appendChild(runs(c, h(i === 0 && k.hd ? 'th' : 'td'))); }); tb.appendChild(tr); }); e = h('div', { cls: 'tblw' }, tb); }
      else if (k.t === 'hr') e = h('hr');
      if (e) box.appendChild(e); });
    if (!box.firstChild) box.appendChild(h('p', { cls: 'empty', text: tx('nobody') })); return box; }
  /* ── 첨부 내려받기(조각으로 받아 이 기기에서 합침) ── */
  async function download(f, btn) {
    if (S.busy) return;
    S.busy = true; btn.disabled = true; note('');
    var parts = [], size = 0, n = Math.max(1, f.parts | 0), mime, doc = S.D;
    try {
      for (var i = 0; i < n; i++) {
        btn.textContent = tx('dling', Math.round(i / n * 100));
        var r = await api('file', { vk: S.vk, id: f.id, no: i });
        if (S.view !== 'doc' || S.D !== doc) return;
        if (!r.ok) {
          if (r.c === 'view') { S.view = 'code'; S.e = r; S.D = null; S.vk = ''; return draw(); }
          return note(r.c ? errOf(r) : tx('dlFail'));
        }
        if (typeof r.b64 !== 'string') return note(tx('dlFail'));
        var bin = atob(r.b64);
        size += bin.length;
        if (size > f.size) return note(tx('dlFail'));
        var u = new Uint8Array(bin.length);
        for (var j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
        parts.push(u); mime = r.mime || mime;
      }
      if (size !== Number(f.size)) return note(tx('dlFail'));
      var url = URL.createObjectURL(new Blob(parts, { type: mime || 'application/octet-stream' }));
      try {
        var a = h('a', { href: url, download: f.nm });
        document.body.appendChild(a); a.click();
      } finally {
        if (a) a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      }
    } catch (e) { note(tx('dlFail')); }
    finally { S.busy = false; btn.disabled = false; btn.textContent = tx('dl'); }
  }
  function note(m, ok) { var e = $('sgMsg'); if (e) { e.textContent = m || '';  } }
  /* ── 화면 ── */
  var NS = 'http://www.w3.org/2000/svg';
  function icon(ds) { var g = document.createElementNS(NS, 'svg'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('fill', 'none'); g.setAttribute('stroke', 'currentColor'); g.setAttribute('stroke-width', '1.6'); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round'); g.setAttribute('aria-hidden', 'true'); ds.forEach(function (d) { var q = document.createElementNS(NS, 'path'); q.setAttribute('d', d); g.appendChild(q); }); return g; }
  var IC = { lock: ['M7 11V8a5 5 0 0 1 10 0v3', 'M5 11h14v9H5z', 'M12 15v2'], ok: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M8 12.5l2.8 2.8L16.2 9.7'], no: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z', 'M8 12h8'], pen: ['M4 20l1-4L16.5 4.5l3 3L8 19z', 'M14 7l3 3'] };
  function chrome() { document.documentElement.lang = L; document.title = tx('brand'); $('brand').textContent = S.D && S.D.co ? S.D.co : tx('brand'); $('foot').textContent = tx('foot'); document.body.className = 'v-' + S.view; document.querySelector('.lang').setAttribute('aria-label', tx('language'));
    [].forEach.call(document.querySelectorAll('.lang button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === L)); }); }
  function draw() { chrome(); var m = $('main'), keepY = S.keepScroll ? window.scrollY : 0; m.textContent = ''; $('bar').hidden = true; $('bar').textContent = ''; ({ code: vCode, doc: vDoc, done: vDone, err: vErr })[S.view](m); var f = m.querySelector('[data-focus]');
    if (!f && !S.keepScroll) { f = m.querySelector('h1'); if (f) f.tabIndex = -1; } if (f && !S.keepScroll) try { f.focus({ preventScroll: true }); } catch (e) { } window.scrollTo(0, keepY); S.keepScroll = false; }
  function vErr(m) { m.appendChild(h('div', { cls: 'card' }, h('div', { cls: 'ic' }, icon(IC.no)), h('h1', { text: tx('brand') }), h('p', { cls: 'msg', id: 'sgMsg', role: 'alert', text: S.noKey ? tx('noKey') : S.e ? errOf(S.e) : '' }))); }
  function vCode(m) { var inp = h('input', { type: 'tel', id: 'sgCode', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]{6}', 'data-focus': true, 'aria-label': tx('cF'), 'aria-describedby': 'sgMsg' }), cells = [0, 1, 2, 3, 4, 5].map(function () { return h('span', { 'aria-hidden': 'true' }); });
    var show = function () { var v = inp.value, on = document.activeElement === inp; cells.forEach(function (c, i) { c.textContent = v[i] || ''; c.className = on && i === Math.min(5, v.length) ? 'cur' : ''; }); };
    var go = async function (ev) { ev.preventDefault(); if (S.busy) return; var code = inp.value.replace(/\D/g, ''); if (code.length !== 6) return note(T[L].e.fmt); S.busy = true; btn.disabled = true; var r = await api('open', { code: code }); S.busy = false; btn.disabled = false;
      if (!r.ok) { if (r.c === 'link' || r.c === 'exp' || r.c === 'lock' || r.c === 'state' || (!r.c && r.status === 404)) { S.view = 'err'; S.e = r; return draw(); } inp.value = ''; inp.focus(); show(); return note(errOf(r)); }
      S.e = null; if (r.done) { S.done = { st: r.st, t: r.t, doc: r.doc, me: r.me, co: r.co, all: false, again: true }; S.D = { co: r.co }; S.view = 'done'; } else { S.vk = r.vk; S.D = r; S.sig = null; S.agree = false; S.view = 'doc'; } draw(); };
    var btn = h('button', { type: 'submit', cls: 'btn pri', text: tx('cB') });
    inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); show(); }); inp.addEventListener('focus', show); inp.addEventListener('blur', show);
    m.appendChild(h('div', { cls: 'card' }, h('div', { cls: 'ic' }, icon(IC.lock)), h('h1', { text: tx('cT') }), h('p', { text: tx('cL') }), h('form', { novalidate: true, on: { submit: go } }, h('div', { cls: 'otp' }, cells[0], cells[1], cells[2], cells[3], cells[4], cells[5], inp), h('p', { cls: 'msg', id: 'sgMsg', role: 'alert', text: S.e ? errOf(S.e) : '' }), btn), h('p', { cls: 'hint', text: tx('cN') }))); show(); }
  function metaRow(tb, k, v) { tb.appendChild(h('tr', null, h('th', { scope: 'row', text: tx(k) }), typeof v === 'string' ? h('td', { text: v }) : h('td', null, v))); }
  function sigImg(b, nm) { return h('img', { src: 'data:image/png;base64,' + b, alt: tx('sg') + ' ' + nm }); }
  /* 종이 모양 계약서 — 확인 화면 · 완료 화면 · 인쇄가 같은 모양 */
  function sheet(R, me, live) { var d = R.doc, tb = h('table', { cls: 'meta' }); if (R.co) metaRow(tb, 'co', R.co); if (!R.hs) { metaRow(tb, 'party', d.party || tx('none')); if (d.kind) metaRow(tb, 'kind', d.kind); metaRow(tb, 'amt', amt(d.amt, d.ccy));
    metaRow(tb, 'term', d.sd || d.ed ? (d.sd || '…') + ' ~ ' + (d.ed || '…') : tx('none')); metaRow(tb, 'renew', (d.auto ? tx('auto1') : tx('auto0')) + (d.notice ? ' · ' + tx('days', d.notice) : '')); }
    var a = h('article', { cls: 'sheet' }, h('p', { cls: 'no', text: tx('no') + ' ' + d.no + ' · ' + tx('rev', d.rev || 1) }), h('h1', { text: d.ttl }), tb, h('h2', { text: tx('body') }), rich(d.body));
    if (R.files && R.files.length) { a.appendChild(h('h2', { text: tx('files') })); a.appendChild(h('ul', { cls: 'lst' }, h('li', { text: R.files.map(function (f) { return f.nm; }).join(', ') }))); }
    var g = h('div', { cls: 'sgb-g' }); (R.steps || []).forEach(function (s) { var mine = s.kind === 'ext' && s.no === me.no, im = mine && S.sig ? S.sig.img : s.img, t = mine && S.done ? S.done.t : s.t, box;
      if (mine && live) { box = h('button', { type: 'button', cls: 'sgb-s' + (im ? ' set' : ''), id: 'sgField', 'aria-label': im ? tx('redo') : tx('here'), on: { click: pad } }); if (im) box.appendChild(sigImg(im, s.nm)); else { box.appendChild(icon(IC.pen)); box.appendChild(h('span', { text: tx('here') })); } }
      else box = h('div', { cls: 'sgb-s' }, im ? sigImg(im, s.nm) : s.st === 'ok' ? h('b', { text: s.nm }) : tx('wait'));
      g.appendChild(h('div', { cls: 'sgb-c' }, h('span', { cls: 'sgb-o', text: s.org || (s.kind === 'sign' ? tx('inhouse') : '') }), h('span', { cls: 'sgb-n', text: s.nm }), box, h('span', { cls: 'sgb-d', text: (s.st === 'ok' || (mine && S.done)) && t ? tx('signedAt') + ' ' + dt(t) : '\u00a0' }))); });
    a.appendChild(h('section', { cls: 'sgb' }, h('p', { cls: 'sgb-i', text: tx('stmt') }), g)); return a; }
  function pad() { window.SigPad.open({ lang: L, name: S.D.me.nm, org: S.D.me.org, onDone: function (r) { S.sig = r; S.keepScroll = true; draw(); var c = $('sgAg'); if (c) c.focus({ preventScroll: true }); } }); }
  /* ── 3.157.0 업체 서류: 고르면 바로 조각으로 나눠 올림. 서버가 돌려준 목록으로 이 칸만 다시 그림 ── */
  function ups() { var R = S.D, box = $('sgUp') || h('section', { cls: 'sheet ups', id: 'sgUp' }); box.textContent = ''; box.appendChild(h('h2', { text: tx('upT') })); box.appendChild(h('p', { cls: 'hint', text: tx('upG') }));
    R.up.forEach(function (it) { var row = h('div', { cls: 'upr' + (it.ok ? ' ok' : '') }, h('div', { cls: 'upn' }, h('b', { text: it.nm }), h('small', { text: tx(it.req ? 'upReq' : 'upOpt') + (it.ok ? ' · ' + tx(it.files.length ? 'upOk' : 'upOther') : '') }))), inp = h('input', { type: 'file', accept: '.pdf,.jpg,.jpeg,.png', 'aria-label': tx('upB') + ' ' + it.nm }), lb = h('label', { cls: 'btn sm' }, h('span', { text: tx('upB') }), inp);
      inp.addEventListener('change', function () { if (inp.files[0]) send(it, inp.files[0], lb.firstChild); }); row.appendChild(lb);
      it.files.forEach(function (f) { row.appendChild(h('div', { cls: 'upf' }, h('span', { text: f.nm }), h('button', { type: 'button', cls: 'btn txt', text: tx('upDel'), 'aria-label': tx('upDel') + ' ' + f.nm, on: { click: async function () { if (S.busy) return; S.busy = true; var r = await api('updel', { vk: S.vk, id: f.id }); S.busy = false; if (r.ok) { R.up = r.up; ups(); } else upErr(r); } } }))); }); box.appendChild(row); });
    box.appendChild(h('p', { cls: 'msg', id: 'sgUm', role: 'alert' })); return box; }
  function upErr(r) { if (r.c === 'view') { S.view = 'code'; S.e = r; S.D = null; S.vk = ''; return draw(); } var e = $('sgUm'); if (e) e.textContent = errOf(r); }
  async function send(it, f, lb) { if (S.busy) return; $('sgUm').textContent = ''; if (!/\.(pdf|jpe?g|png)$/i.test(f.name)) return upErr({ c: 'upT' }); if (f.size > 5e6 || !f.size) return upErr({ c: 'upS' }); S.busy = true; var R = S.D, C = 900000, r;
    try { var b64 = await new Promise(function (ok, no) { var q = new FileReader(); q.onload = function () { ok(String(q.result).split(',')[1] || ''); }; q.onerror = no; q.readAsDataURL(f); }), n = Math.ceil(b64.length / C), id = '';
      for (var i = 0; i < n; i++) { lb.textContent = tx('upIng', Math.round(i / n * 100)); r = await api('up', { vk: S.vk, item: it.nm, nm: i ? undefined : f.name, size: i ? undefined : f.size, id: id || undefined, no: i || undefined, b64: b64.slice(i * C, (i + 1) * C) }); if (!r.ok) break; id = r.id || id; } } catch (e) { r = { ok: false, c: 'up' }; }
    S.busy = false; if (S.view !== 'doc' || S.D !== R) return; if (r.ok && r.up) { R.up = r.up; ups(); note(''); } else { ups(); upErr(r); } }
  function vDoc(m) { var R = S.D, me = R.me, si = h('ul', { cls: 'lst' });
    (R.steps || []).forEach(function (s) { var mine = s.kind === 'ext' && s.no === me.no; si.appendChild(h('li', null, h('b', { text: s.nm }), h('small', { text: s.org || (s.kind === 'sign' ? tx('inhouse') : '') }), h('span', { cls: 'st' + (s.st === 'ok' ? ' ok' : mine ? ' me' : ''), text: s.st === 'ok' ? tx('ok') + ' · ' + dt(s.t) : s.st === 'rej' ? tx('rejd') : mine ? tx('need') : tx('wait') }))); });
    var side = h('aside', { cls: 'side' }, h('section', null, h('h2', { text: tx('signers') }), si));
    if (R.files && R.files.length) { var ul = h('ul', { cls: 'lst' }); R.files.forEach(function (f) { var b = h('button', { type: 'button', cls: 'btn sm', text: tx('dl'), 'aria-label': tx('dl') + ' ' + f.nm }); b.addEventListener('click', function () { download(f, b); }); ul.appendChild(h('li', null, h('b', { text: f.nm }), h('small', { text: Math.max(1, Math.round(f.size / 1024)).toLocaleString() + ' KB' }), b)); }); side.appendChild(h('section', null, h('h2', { text: tx('files') }), h('p', { cls: 'hint', text: tx('filesG') }), ul)); }
    side.appendChild(h('div', { cls: 'hint' }, h('p', { text: tx('until', dt(R.exp)) }), h('p', { text: tx('fp') }), h('p', { cls: 'fp', text: R.doc.hash })));
    m.appendChild(h('div', { cls: 'lay' }, h('div', { cls: 'col' }, sheet(R, me, true), R.up && R.up.length ? ups() : null), side)); bar(); }
  function bar() { var R = S.D, b = $('bar'), has = !!S.sig, ag = h('input', { type: 'checkbox', id: 'sgAg' }), fin = h('button', { type: 'button', cls: 'btn pri', id: 'sgGo', text: tx(has ? 'finish' : 'go') }); ag.checked = !!S.agree; ag.addEventListener('change', function () { S.agree = ag.checked; if (S.agree) note(''); });
    fin.addEventListener('click', async function () { if (S.busy) return; if ((R.up || []).some(function (z) { return z.req && !z.ok; })) { var u = $('sgUp'); u.scrollIntoView({ block: 'center' }); $('sgUm').textContent = T[L].e.upR; return note(T[L].e.upR); } if (!S.sig) { var f = $('sgField'); if (f) f.scrollIntoView({ block: 'center' }); return pad(); } if (!ag.checked) { ag.focus(); return note(T[L].e.agree); } S.busy = true; fin.disabled = true; fin.textContent = tx('signing'); var r = await api('sign', { vk: S.vk, agree: 1, hash: R.doc.hash, img: S.sig.img, m: S.sig.m }); S.busy = false; fin.disabled = false; fin.textContent = tx('finish'); end(r, false); });
    b.textContent = ''; b.appendChild(h('div', { cls: 'in' }, h('div', { cls: 'gr' }, has ? h('label', { cls: 'agree', for: 'sgAg' }, ag, h('span', { text: tx('agree') })) : h('p', { text: tx('left1') }), h('p', { cls: 'msg', id: 'sgMsg', role: 'alert' })), h('div', { cls: 'ac' }, h('button', { type: 'button', cls: 'btn txt', id: 'sgRej', text: tx('rejB'), on: { click: reject } }), fin))); b.hidden = false; }
  function end(r, rej) { var R = S.D; if (!r.ok) { if (r.c === 'view' || r.c === 'hash') { S.view = 'code'; S.e = r; return draw(); } if (r.c === 'link' || r.c === 'exp' || r.c === 'state' || r.c === 'busy') { S.view = 'err'; S.e = r; return draw(); } return note(errOf(r)); }
    S.done = { st: rej ? 'rej' : 'ok', t: r.t, doc: { no: R.doc.no, ttl: R.doc.ttl, hash: R.doc.hash }, me: R.me, co: R.co, all: r.st === 'done', again: false, D: rej ? null : R, img: rej ? '' : S.sig.img }; S.vk = ''; S.view = 'done'; draw(); }
  function reject() { var memo = h('textarea', { id: 'sgMemo', maxlength: '300' }), msg = h('p', { cls: 'msg', id: 'sgRm', role: 'alert' }), go = h('button', { type: 'button', cls: 'btn no', id: 'sgRgo', text: tx('rejGo') }), dl = h('dialog', { cls: 'dlg', 'aria-labelledby': 'sgRt' }, h('h2', { id: 'sgRt', text: tx('rejB') }), h('p', { text: tx('rejQ') }), h('label', null, tx('rejF'), memo), msg, h('div', { cls: 'ac' }, h('button', { type: 'button', cls: 'btn', text: tx('cancel'), on: { click: function () { dl.close(); } } }), go)); memo.value = S.memo || '';
    memo.addEventListener('input', function () { S.memo = memo.value; }); dl.addEventListener('close', function () { dl.remove(); var o = $('sgRej'); if (o) o.focus(); }); go.addEventListener('click', async function () { if (S.busy) return; var t = memo.value.trim(); if (t.length < 2) { msg.textContent = T[L].e.memo; return; } S.busy = true; go.disabled = true; var r = await api('rej', { vk: S.vk, memo: t, hash: S.D.doc.hash }); S.busy = false; go.disabled = false; if (!r.ok && r.c !== 'view' && r.c !== 'hash' && r.c !== 'link' && r.c !== 'exp' && r.c !== 'state' && r.c !== 'busy') { msg.textContent = errOf(r); return; } dl.close(); end(r, true); });
    document.body.appendChild(dl); dl.showModal(); memo.focus(); }
  function save() { var o = S.done, ti = document.title; document.title = (tx(o.D ? 'copy' : 'certT') + '_' + (o.doc.no || '') + '_' + (o.doc.ttl || '')).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 90); try { window.print(); } catch (e) { } setTimeout(function () { document.title = ti; }, 1000); }
  function vDone(m) { var o = S.done, rej = o.st === 'rej';
    m.appendChild(h('div', { cls: 'dn' }, h('div', { cls: 'ic' + (rej ? ' no' : '') }, icon(rej ? IC.no : IC.ok)), h('h1', { text: tx(rej ? 'rejT' : 'doneT') }), h('p', { text: rej ? tx('rejL') : o.again ? tx('ask') : o.all ? tx('doneAll') : tx('doneRun') }), rej ? null : h('div', { cls: 'ac' }, h('button', { type: 'button', cls: 'btn pri', id: 'sgSave', text: tx(o.D ? 'saveC' : 'saveR'), on: { click: save } }))));
    if (o.D) m.appendChild(h('div', { cls: 'fin' }, sheet(o.D, o.me, false)));
    var tb = h('table', { cls: 'meta' }); metaRow(tb, 'no', o.doc.no || tx('none')); metaRow(tb, 'title', o.doc.ttl || tx('none')); if (o.co) metaRow(tb, 'co', o.co); metaRow(tb, rej ? 'declinedBy' : 'signers', o.me.nm + (o.me.org ? ' (' + o.me.org + ')' : '')); if (!rej && (o.img || o.me.img)) metaRow(tb, 'sg', h('div', { cls: 'sg' }, sigImg(o.img || o.me.img, o.me.nm))); metaRow(tb, rej ? 'declinedAt' : 'signedAt', dt(o.t)); if (!rej) metaRow(tb, 'method', tx('methodV')); metaRow(tb, 'fp', h('span', { cls: 'fp', text: o.doc.hash }));
    m.appendChild(h('div', { cls: 'cert' }, h('article', { cls: 'sheet' }, rej ? null : h('h1', { text: tx('certT') }), tb, rej ? null : h('p', { cls: 'hint', text: tx('law') })))); }
  document.querySelector('.lang').addEventListener('click', function (e) { var b = e.target.closest('button[data-lang]'); if (!b || !T[b.dataset.lang]) return; L = b.dataset.lang; try { sessionStorage.setItem('sdSignL', L); } catch (x) { } S.keepScroll = true; draw(); });
  function boot() { var k = ''; try { k = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (e) { } if (!/^[A-Za-z0-9_]{3,40}\.\d{1,2}\.[A-Za-z0-9_-]{43}$/.test(k)) { S.view = 'err'; S.e = null; S.noKey = true; } else { S.key = k; S.noKey = false; S.view = 'code'; S.e = null; } draw(); }
  /* 3.154.0 브라우저가 종이 아래에 주소를 찍을 때 서명 링크의 비밀값이 나가지 않게, 인쇄하는 동안만 주소에서 뺌 */
  var held = ''; window.addEventListener('beforeprint', function () { if (location.hash) { held = location.hash; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } } });
  window.addEventListener('afterprint', function () { if (held) { try { history.replaceState(null, '', location.pathname + location.search + held); } catch (e) { } held = ''; } });
  window.addEventListener('hashchange', function () { S.vk = ''; S.D = null; S.done = null; S.sig = null; S.agree = false; S.memo = ''; boot(); });
  boot();
})();
