/* SkyDesk Works — 회사 밖 상대방 계약 서명(E5, 3.146.0)
   주소: /sign/#문서.단계.비밀값 — # 뒤는 서버로 가지 않음(요청 본문으로만 보냄). 로그인 쿠키는 보내지 않음(credentials: 'omit').
   서버에서 온 글은 모두 textContent로만 넣음(innerHTML 없음). 한국어 · English · 日本語 */
(function () {
  'use strict';
  var T = {
    ko: { language: '언어', steps: '진행 순서', declinedAt: '거절 일시', declinedBy: '거절한 사람', brand: '계약 전자서명', s1: '확인 코드', s2: '내용 확인', s3: '서명', foot: '이 페이지는 계약 서명 전용입니다. 링크와 확인 코드를 다른 사람에게 전달하지 마십시오.',
      cT: '확인 코드를 입력해 주십시오', cL: '계약 담당자에게서 받은 6자리 확인 코드를 입력하면 계약 내용을 확인할 수 있습니다.', cF: '확인 코드(숫자 6자리)', cB: '계약 내용 확인', cN: '확인 코드는 링크와 다른 경로(전화 · 문자 등)로 전달됩니다. 받지 못한 경우 계약 담당자에게 문의해 주십시오.',
      noKey: '서명 링크가 올바르지 않습니다. 받은 링크 전체를 그대로 열어 주십시오.', left: '남은 입력 횟수: {0}회',
      no: '계약 번호', kind: '계약 종류', co: '계약 당사자', party: '계약 상대방', amt: '계약 금액', term: '계약 기간', renew: '연장', auto1: '자동 연장', auto0: '연장 없음', days: '종료 {0}일 전 통보', sent: '발송 일시', rev: '{0}판', fp: '내용 지문(SHA-256)', none: '—',
      body: '계약 본문', nobody: '본문은 첨부 파일로 제공됩니다.', files: '첨부 파일', dl: '내려받기', dling: '받는 중… {0}%', dlFail: '파일을 받지 못했습니다. 다시 시도해 주십시오.',
      signers: '서명자', me: '본인', wait: '서명 전', ok: '서명 완료', rejd: '거절', inhouse: '내부 서명',
      signT: '전자서명', who: '서명자: {0}', agree: '위 계약 내용과 첨부 파일을 모두 확인하였으며, 이 계약에 전자적 방법으로 서명하는 데 동의합니다. 서명 일시와 접속 정보가 기록됩니다.',
      nameF: '서명란에 이름을 그대로 입력해 주십시오', sign: '서명', signing: '처리 중…', until: '링크 유효 기간: {0}까지',
      rejB: '서명 거절', rejF: '거절 사유', rejGo: '거절 확정', rejQ: '서명을 거절하면 이 계약은 반려됩니다. 거절하시겠습니까?', cancel: '취소',
      doneT: '서명이 완료되었습니다', doneAll: '모든 서명 절차가 완료되었습니다.', doneRun: '남은 서명 절차가 끝나면 계약 담당자가 결과를 안내합니다.', seal: '서명 완료', keep: '이 확인서를 인쇄하거나 보관해 주십시오.', keepC: '지금 계약서와 확인서를 함께 보관해 주십시오. 이 화면을 닫으면 계약서 본문은 다시 표시되지 않습니다.', ask: '계약서 완료본이 필요하면 계약 담당자에게 요청해 주십시오.', print: '확인서 인쇄', printC: '계약서와 확인서 인쇄 · PDF 저장', copy: '계약서', copyRun: '서명 진행 중인 사본', signedAt: '서명 일시',
      rejT: '서명을 거절하였습니다', rejL: '계약 담당자에게 거절 사유가 전달되었습니다.', sealRej: '거절', title: '계약명',
      e: { link: '유효하지 않은 링크입니다. 만료 또는 회수되었거나 주소가 올바르지 않습니다.', fmt: '확인 코드 6자리를 입력해 주십시오.', state: '현재 서명할 수 없는 계약입니다. 계약 담당자에게 문의해 주십시오.', exp: '링크의 유효 기간이 지났습니다. 계약 담당자에게 새 링크를 요청해 주십시오.', lock: '확인 코드 오류 횟수를 초과하여 링크가 잠겼습니다. 계약 담당자에게 새 링크를 요청해 주십시오.', code: '확인 코드가 일치하지 않습니다.', view: '열람 시간이 만료되었습니다. 확인 코드를 다시 입력해 주십시오.', hash: '조회 이후 계약 내용이 변경되었습니다. 처음부터 다시 확인해 주십시오.', memo: '거절 사유를 입력해 주십시오.', agree: '전자서명 동의에 표시해 주십시오.', name: '서명란에 본인 이름을 정확히 입력해 주십시오.', busy: '잠시 후 다시 시도해 주십시오.', net: '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주십시오.', etc: '처리하지 못했습니다. 잠시 후 다시 시도해 주십시오.' } },
    en: { language: 'Language', steps: 'Signing steps', declinedAt: 'Declined at', declinedBy: 'Declined by', brand: 'Contract e-signature', s1: 'Verification code', s2: 'Review', s3: 'Sign', foot: 'This page is for signing a contract only. Do not share the link or the verification code.',
      cT: 'Enter your verification code', cL: 'Enter the 6-digit code you received from the contract owner to review the contract.', cF: 'Verification code (6 digits)', cB: 'Review the contract', cN: 'The code is delivered separately from the link (by phone or text, for example). If you have not received it, contact the contract owner.',
      noKey: 'The signing link is incomplete. Open the full link exactly as you received it.', left: 'Attempts left: {0}',
      no: 'Contract no.', kind: 'Type', co: 'Party', party: 'Counterparty', amt: 'Amount', term: 'Term', renew: 'Renewal', auto1: 'Renews automatically', auto0: 'No renewal', days: '{0} days notice before end', sent: 'Sent', rev: 'Rev. {0}', fp: 'Content fingerprint (SHA-256)', none: '—',
      body: 'Contract text', nobody: 'The contract text is provided as an attachment.', files: 'Attachments', dl: 'Download', dling: 'Downloading… {0}%', dlFail: 'Could not download the file. Try again.',
      signers: 'Signers', me: 'You', wait: 'Not signed', ok: 'Signed', rejd: 'Declined', inhouse: 'Internal signer',
      signT: 'E-signature', who: 'Signer: {0}', agree: 'I have reviewed the contract and all attachments, and I agree to sign this contract electronically. The time of signing and connection details are recorded.',
      nameF: 'Type your name exactly as shown', sign: 'Sign', signing: 'Processing…', until: 'Link valid until {0}',
      rejB: 'Decline to sign', rejF: 'Reason', rejGo: 'Confirm decline', rejQ: 'Declining returns this contract to its owner. Decline?', cancel: 'Cancel',
      doneT: 'Your signature has been recorded', doneAll: 'All required signatures have been recorded.', doneRun: 'The contract owner will let you know once the remaining signatures are complete.', seal: 'Signed', keep: 'Print or keep this confirmation.', keepC: 'Save the contract and this confirmation together now. The contract text is not shown again after you close this page.', ask: 'If you need the completed contract, contact the contract owner.', print: 'Print confirmation', printC: 'Print or save as PDF', copy: 'Contract', copyRun: 'Copy while signing is in progress', signedAt: 'Signed at',
      rejT: 'You declined to sign', rejL: 'Your reason has been sent to the contract owner.', sealRej: 'Declined', title: 'Title',
      e: { link: 'This link is not valid. It has expired, been revoked, or the address is incomplete.', fmt: 'Enter the 6-digit verification code.', state: 'This contract cannot be signed right now. Contact the contract owner.', exp: 'This link has expired. Ask the contract owner for a new link.', lock: 'Too many incorrect codes. The link is locked; ask the contract owner for a new link.', code: 'The verification code is incorrect.', view: 'Your viewing session has expired. Enter the verification code again.', hash: 'The contract changed after you opened it. Start again from the beginning.', memo: 'Enter a reason for declining.', agree: 'Tick the consent box to sign.', name: 'Type your name exactly as shown.', busy: 'Try again in a moment.', net: 'Could not reach the server. Check your connection.', etc: 'Could not complete the request. Try again in a moment.' } },
    ja: { language: '言語', steps: '手続きの流れ', declinedAt: '拒否日時', declinedBy: '拒否した方', brand: '契約の電子署名', s1: '確認コード', s2: '内容の確認', s3: '署名', foot: 'このページは契約署名専用です。リンクと確認コードを第三者に渡さないでください。',
      cT: '確認コードを入力してください', cL: '契約担当者から受け取った6桁の確認コードを入力すると、契約内容を確認できます。', cF: '確認コード(数字6桁)', cB: '契約内容を確認', cN: '確認コードはリンクとは別の方法(電話・SMSなど)で届きます。届いていない場合は契約担当者にお問い合わせください。',
      noKey: '署名リンクが正しくありません。受け取ったリンク全体をそのまま開いてください。', left: '残りの入力回数: {0}回',
      no: '契約番号', kind: '契約種別', co: '契約当事者', party: '契約の相手方', amt: '契約金額', term: '契約期間', renew: '更新', auto1: '自動更新', auto0: '更新なし', days: '終了{0}日前までに通知', sent: '送信日時', rev: '第{0}版', fp: '内容の指紋(SHA-256)', none: '—',
      body: '契約本文', nobody: '本文は添付ファイルで提供されます。', files: '添付ファイル', dl: 'ダウンロード', dling: '取得中… {0}%', dlFail: 'ファイルを取得できませんでした。もう一度お試しください。',
      signers: '署名者', me: 'ご本人', wait: '未署名', ok: '署名済み', rejd: '拒否', inhouse: '社内署名',
      signT: '電子署名', who: '署名者: {0}', agree: '上記の契約内容と添付ファイルをすべて確認し、本契約に電子的な方法で署名することに同意します。署名日時と接続情報が記録されます。',
      nameF: '署名欄にお名前をそのまま入力してください', sign: '署名する', signing: '処理中…', until: 'リンクの有効期限: {0}まで',
      rejB: '署名を拒否', rejF: '拒否の理由', rejGo: '拒否を確定', rejQ: '署名を拒否すると、この契約は差し戻されます。拒否しますか?', cancel: 'キャンセル',
      doneT: '署名が完了しました', doneAll: '必要な署名がすべて完了しました。', doneRun: '残りの署名手続きが終わり次第、契約担当者から結果をご案内します。', seal: '署名済', keep: 'この確認書を印刷または保管してください。', keepC: '契約書と確認書を今すぐ一緒に保管してください。この画面を閉じると、契約書の本文は再表示されません。', ask: '契約書の完成版が必要な場合は、契約担当者にご依頼ください。', print: '確認書を印刷', printC: '契約書と確認書を印刷・PDF保存', copy: '契約書', copyRun: '署名手続き中の写し', signedAt: '署名日時',
      rejT: '署名を拒否しました', rejL: '拒否の理由は契約担当者に送信されました。', sealRej: '拒否', title: '契約名',
      e: { link: '無効なリンクです。有効期限切れ・回収済み、またはアドレスが正しくありません。', fmt: '確認コード6桁を入力してください。', state: '現在この契約には署名できません。契約担当者にお問い合わせください。', exp: 'リンクの有効期限が切れました。契約担当者に新しいリンクを依頼してください。', lock: '確認コードの誤入力回数を超えたため、リンクがロックされました。契約担当者に新しいリンクを依頼してください。', code: '確認コードが一致しません。', view: '閲覧時間が終了しました。確認コードをもう一度入力してください。', hash: '表示後に契約内容が変更されました。最初から確認し直してください。', memo: '拒否の理由を入力してください。', agree: '電子署名への同意にチェックを入れてください。', name: '署名欄にご本人のお名前を正確に入力してください。', busy: 'しばらくしてからもう一度お試しください。', net: 'サーバーに接続できませんでした。通信環境を確認してください。', etc: '処理できませんでした。しばらくしてからもう一度お試しください。' } }
  };
  var L = 'ko';
  try { var s0 = sessionStorage.getItem('sdSignL'), nl = (navigator.language || 'ko').slice(0, 2).toLowerCase(); L = T[s0] ? s0 : T[nl] ? nl : 'en'; } catch (e) { }
  var S = { view: 'code', key: '', vk: '', D: null, done: null, e: null, rejOpen: false, busy: false, keep: { name: '', agree: false, memo: '' } };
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
  function note(m, ok) { var e = $('sgMsg'); if (e) { e.textContent = m || ''; e.className = 'msg' + (ok ? ' ok' : ''); if (m && !ok) e.scrollIntoView({block:'nearest'}); } }
  /* ── 화면 ── */
  function chrome() { document.documentElement.lang = L; document.title = tx('brand'); $('brand').textContent = S.D && S.D.co ? S.D.co + ' · ' + tx('brand') : tx('brand'); $('foot').textContent = tx('foot');
    $('steps').setAttribute('aria-label', tx('steps'));
    document.querySelector('.lang').setAttribute('aria-label', tx('language'));
    var st = S.view === 'code' || S.view === 'err' ? 0 : S.view === 'doc' ? 1 : 2; [].forEach.call($('steps').children, function (li, i) { li.textContent = tx('s' + (i + 1)); if (i === st) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.className = i < st ? 'past' : ''; });
    [].forEach.call(document.querySelectorAll('.lang button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === L)); }); }
  function draw() { chrome(); var m = $('main'); m.textContent = ''; ({ code: vCode, doc: vDoc, done: vDone, err: vErr })[S.view](m); var f = m.querySelector('[data-focus]');
    if (!f && !S.keepScroll) { f = m.querySelector('h1'); if (f) f.tabIndex = -1; }
    if (f) try { f.focus({ preventScroll: S.view === 'doc' }); } catch (e) { } if (S.view !== 'doc' || !S.keepScroll) window.scrollTo(0, 0); S.keepScroll = false; }
  function vErr(m) { m.appendChild(h('h1', { text: tx('brand') })); m.appendChild(h('p', { cls: 'msg', id: 'sgMsg', role: 'alert', text: S.noKey ? tx('noKey') : S.e ? errOf(S.e) : '' })); }
  function vCode(m) { var inp = h('input', { type: 'tel', id: 'sgCode', cls: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]{6}', 'data-focus': true, 'aria-describedby': 'sgMsg' });
    var go = async function (ev) { ev.preventDefault(); if (S.busy) return; var code = inp.value.replace(/\D/g, ''); if (code.length !== 6) return note(T[L].e.fmt); S.busy = true; btn.disabled = true; var r = await api('open', { code: code }); S.busy = false; btn.disabled = false;
      if (!r.ok) { if (r.c === 'link' || r.c === 'exp' || r.c === 'lock' || r.c === 'state' || (!r.c && r.status === 404)) { S.view = 'err'; S.e = r; return draw(); } inp.value = ''; inp.focus(); return note(errOf(r)); }
      S.e = null; if (r.done) { S.done = { st: r.st, t: r.t, doc: r.doc, me: r.me, co: r.co, all: false, again: true }; S.D = { co: r.co }; S.view = 'done'; } else { S.vk = r.vk; S.D = r; S.rejOpen = false; S.keep = { name: '', agree: false, memo: '' }; S.view = 'doc'; } draw(); };
    var btn = h('button', { type: 'submit', cls: 'btn pri', text: tx('cB') });
    inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); });
    m.appendChild(h('h1', { text: tx('cT') })); m.appendChild(h('p', { cls: 'lead', text: tx('cL') }));
    m.appendChild(h('form', { novalidate: true, on: { submit: go } }, h('label', { cls: 'fld' }, h('span', { text: tx('cF') }), inp), h('div', { cls: 'acts' }, btn), h('p', { cls: 'msg', id: 'sgMsg', role: 'alert', text: S.e ? errOf(S.e) : '' })));
    m.appendChild(h('p', { cls: 'note', text: tx('cN') })); }
  function metaRow(tb, k, v) { tb.appendChild(h('tr', null, h('th', { scope: 'row', text: tx(k) }), typeof v === 'string' ? h('td', { text: v }) : h('td', null, v))); }
  function vDoc(m) { var R = S.D, d = R.doc, me = R.me, tb = h('table', { cls: 'meta' });
    metaDoc(tb, R);
    m.appendChild(h('h1', { text: d.ttl })); m.appendChild(h('p', { cls: 'lead', text: tx('until', dt(R.exp)) })); m.appendChild(tb);
    m.appendChild(h('h2', { text: tx('body') })); m.appendChild(rich(d.body));
    if (R.files && R.files.length) { var ul = h('ul', { cls: 'rows' }); R.files.forEach(function (f) { var b = h('button', { type: 'button', cls: 'btn', text: tx('dl'), 'aria-label': tx('dl') + ' ' + f.nm }); b.addEventListener('click', function () { download(f, b); }); ul.appendChild(h('li', null, h('span', { cls: 'nm' }, f.nm + ' ', h('small', { text: Math.max(1, Math.round(f.size / 1024)).toLocaleString() + ' KB' })), b)); }); m.appendChild(h('h2', { text: tx('files') })); m.appendChild(ul); }
    var sl = h('ul', { cls: 'rows' }); (R.steps || []).forEach(function (s) { var mine = s.kind === 'ext' && s.no === me.no; sl.appendChild(h('li', { cls: mine ? 'me' : '' }, h('span', { cls: 'nm' }, s.nm + ' ', h('small', { text: s.org || (s.kind === 'sign' ? tx('inhouse') : '') })), h('span', { cls: 'st', text: (mine ? tx('me') + ' · ' : '') + (s.st === 'ok' ? tx('ok') + ' · ' + dt(s.t) : s.st === 'rej' ? tx('rejd') : tx('wait')) }))); });
    m.appendChild(h('h2', { text: tx('signers') })); m.appendChild(sl);
    /* 서명란 */
    var ag = h('input', { type: 'checkbox', id: 'sgAg' }), nm = h('input', { type: 'text', id: 'sgNm', maxlength: '40', autocomplete: 'off', placeholder: me.nm }), sb = h('button', { type: 'submit', cls: 'btn pri', text: tx('sign') }); ag.checked = !!S.keep.agree; nm.value = S.keep.name;
    ag.addEventListener('change', function () { S.keep.agree = ag.checked; }); nm.addEventListener('input', function () { S.keep.name = nm.value; });
    var fin = function (r, rej) { if (!r.ok) { if (r.c === 'view' || r.c === 'hash') { S.view = 'code'; S.e = r; return draw(); } if (r.c === 'link' || r.c === 'exp' || r.c === 'state' || r.c === 'busy') { S.view = 'err'; S.e = r; return draw(); } return note(errOf(r)); }
      S.done = { st: rej ? 'rej' : 'ok', t: r.t, doc: { no: d.no, ttl: d.ttl, hash: d.hash }, me: me, co: R.co, all: r.st === 'done', again: false, D: rej ? null : R }; S.vk = ''; S.view = 'done'; draw(); };
    var sign = async function (ev) { ev.preventDefault(); if (S.busy) return; if (!ag.checked) return note(T[L].e.agree); var name = nm.value.trim().replace(/\s+/g, ' '); if (name !== me.nm) return note(T[L].e.name); S.busy = true; sb.disabled = true; sb.textContent = tx('signing'); var r = await api('sign', { vk: S.vk, name: name, agree: 1, hash: d.hash }); S.busy = false; sb.disabled = false; sb.textContent = tx('sign'); fin(r, false); };
    var box = h('form', { cls: 'signbox', novalidate: true, on: { submit: sign } }, h('p', { text: tx('who', me.nm + (me.org ? ' (' + me.org + ')' : '')) }), h('label', { cls: 'agree', for: 'sgAg' }, ag, h('span', { text: tx('agree') })), h('label', { cls: 'fld sigline' }, h('span', { text: tx('nameF') + ': ' + me.nm }), nm), h('div', { cls: 'acts' }, sb), h('p', { cls: 'msg', id: 'sgMsg', role: 'alert' }));
    var rj = h('div', { cls: 'rej' });
    if (!S.rejOpen) rj.appendChild(h('button', { type: 'button', cls: 'btn warn', text: tx('rejB'), on: { click: function () { S.rejOpen = true; S.keepScroll = true; draw(); var t = $('sgMemo'); if (t) t.focus(); } } }));
    else { var memo = h('textarea', { id: 'sgMemo', maxlength: '300' }); memo.value = S.keep.memo; memo.addEventListener('input', function () { S.keep.memo = memo.value; });
      var rb = h('button', { type: 'button', cls: 'btn warn', text: tx('rejGo') }); rb.addEventListener('click', async function () { if (S.busy) return; var t = memo.value.trim(); if (t.length < 2) return note(T[L].e.memo); S.busy = true; rb.disabled = true; var r = await api('rej', { vk: S.vk, memo: t, hash: d.hash }); S.busy = false; rb.disabled = false; fin(r, true); });
      rj.appendChild(h('p', { text: tx('rejQ') })); rj.appendChild(h('label', { cls: 'fld' }, h('span', { text: tx('rejF') }), memo)); rj.appendChild(h('div', { cls: 'acts' }, rb, h('button', { type: 'button', cls: 'btn', text: tx('cancel'), on: { click: function () { S.rejOpen = false; S.keepScroll = true; draw(); var opener = m.querySelector('.rej button'); if (opener) opener.focus(); } } }))); }
    box.appendChild(rj); m.appendChild(h('h2', { text: tx('signT') })); m.appendChild(box); }
  function vDone(m) { var o = S.done, rej = o.st === 'rej', tb = h('table', { cls: 'meta' }), d = new Date(o.t || Date.now());
    metaRow(tb, 'no', o.doc.no || tx('none')); metaRow(tb, 'title', o.doc.ttl || tx('none')); if (o.co) metaRow(tb, 'co', o.co); metaRow(tb, rej ? 'declinedBy' : 'signers', o.me.nm + (o.me.org ? ' (' + o.me.org + ')' : '')); metaRow(tb, rej ? 'declinedAt' : 'signedAt', dt(o.t)); metaRow(tb, 'fp', h('span', { cls: 'fp', text: o.doc.hash }));
    m.appendChild(h('div', { cls: 'receipt' }, h('div', { cls: 'seal' + (rej ? ' rejd' : ''), role: 'img', 'aria-label': tx(rej ? 'sealRej' : 'seal') }, tx(rej ? 'sealRej' : 'seal'), h('small', { text: d.getFullYear() + '.' + z2(d.getMonth() + 1) + '.' + z2(d.getDate()) })),
      h('div', null, h('h1', { text: tx(rej ? 'rejT' : 'doneT') }), h('p', { cls: 'lead', text: rej ? tx('rejL') : o.all ? tx('doneAll') : o.again ? tx('keep') : tx('doneRun') }))));
    m.appendChild(tb); if (!rej) { m.appendChild(h('p', { cls: 'note', text: tx(o.D ? 'keepC' : o.again ? 'ask' : 'keep') })); m.appendChild(h('div', { cls: 'acts' }, h('button', { type: 'button', cls: o.D ? 'btn pri' : 'btn', text: tx(o.D ? 'printC' : 'print'), on: { click: function () { var ti = document.title; document.title = (tx('copy') + '_' + (o.doc.no || '') + '_' + (o.doc.ttl || '')).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 90); try { window.print(); } catch (e) { } setTimeout(function () { document.title = ti; }, 1000); } } }))); if (o.D) m.appendChild(copyOf(o)); } }
  /* 3.154.0 서명 직후 한 번: 방금 확인한 계약서를 확인서와 함께 인쇄 · PDF로 보관(인쇄할 때만 보임, 서버에 다시 묻지 않음) */
  function metaDoc(tb, R) { var d = R.doc; metaRow(tb, 'no', d.no + ' · ' + tx('rev', d.rev || 1)); if (d.kind) metaRow(tb, 'kind', d.kind); if (R.co) metaRow(tb, 'co', R.co); metaRow(tb, 'party', d.party || tx('none')); metaRow(tb, 'amt', amt(d.amt, d.ccy));
    metaRow(tb, 'term', d.sd || d.ed ? (d.sd || '…') + ' ~ ' + (d.ed || '…') : tx('none')); metaRow(tb, 'renew', (d.auto ? tx('auto1') : tx('auto0')) + (d.notice ? ' · ' + tx('days', d.notice) : '')); metaRow(tb, 'sent', dt(d.sentT)); metaRow(tb, 'fp', h('span', { cls: 'fp', text: d.hash })); return tb; }
  function copyOf(o) { var R = o.D, c = h('section', { cls: 'copy' }, o.all ? null : h('p', { cls: 'note', text: tx('copyRun') }), h('h1', { text: R.doc.ttl }), metaDoc(h('table', { cls: 'meta' }), R), h('h2', { text: tx('body') }), rich(R.doc.body)), ul;
    if (R.files && R.files.length) { ul = h('ul', { cls: 'rows' }); R.files.forEach(function (f) { ul.appendChild(h('li', null, h('span', { cls: 'nm' }, f.nm + ' ', h('small', { text: Math.max(1, Math.round(f.size / 1024)).toLocaleString() + ' KB' })))); }); c.appendChild(h('h2', { text: tx('files') })); c.appendChild(ul); }
    ul = h('ul', { cls: 'rows' }); (R.steps || []).forEach(function (s) { var mine = s.kind === 'ext' && s.no === o.me.no, st = mine ? 'ok' : s.st, t = mine ? o.t : s.t; ul.appendChild(h('li', null, h('span', { cls: 'nm' }, s.nm + ' ', h('small', { text: s.org || (s.kind === 'sign' ? tx('inhouse') : '') })), h('span', { cls: 'st', text: st === 'ok' ? tx('ok') + ' · ' + dt(t) : tx('wait') }))); });
    c.appendChild(h('h2', { text: tx('signers') })); c.appendChild(ul); return c; }
  document.querySelector('.lang').addEventListener('click', function (e) { var b = e.target.closest('button[data-lang]'); if (!b || !T[b.dataset.lang]) return; L = b.dataset.lang; try { sessionStorage.setItem('sdSignL', L); } catch (x) { } S.keepScroll = true; draw(); });
  function boot() { var k = ''; try { k = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (e) { } if (!/^[A-Za-z0-9_]{3,40}\.\d{1,2}\.[A-Za-z0-9_-]{43}$/.test(k)) { S.view = 'err'; S.e = null; S.noKey = true; } else { S.key = k; S.noKey = false; S.view = 'code'; S.e = null; } draw(); }
  /* 3.154.0 브라우저가 종이 아래에 주소를 찍을 때 서명 링크의 비밀값이 나가지 않게, 인쇄하는 동안만 주소에서 뺌 */
  var held = ''; window.addEventListener('beforeprint', function () { if (location.hash) { held = location.hash; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } } });
  window.addEventListener('afterprint', function () { if (held) { try { history.replaceState(null, '', location.pathname + location.search + held); } catch (e) { } held = ''; } });
  window.addEventListener('hashchange', function () { S.vk = ''; S.D = null; S.done = null; boot(); });
  boot();
})();
