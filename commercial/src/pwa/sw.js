/* Liberaura Works · Garrula 알림 서비스 워커(3.87.0) — 알림만 다룸. 화면 · 업무 자료 · 글은 보관하지 않음 */
const b64u = s => { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const ub64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  const t = String(d.t || '새 알림이 있습니다').slice(0, 120), o = { body: String(d.b || '').slice(0, 300), tag: d.ch ? 'ch:' + d.ch : (d.k === 'apv' && d.m ? 'apv:' + d.m : (d.k || 'sd')), renotify: true, data: { ch: d.ch || '', m: d.m || '', k: d.k || '' }, icon: '/assets/icon-192.png?v=lb', badge: '/assets/badge-96.png' };
  e.waitUntil(self.registration.showNotification(t, o));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const d = e.notification.data || {}, q = d.k === 'apv' ? '?g=apv' : d.ch ? '?ch=' + encodeURIComponent(d.ch) : '';
  /* 3.87.0: Garrula 앱(/garrula/) 창이 있으면 그쪽, 없으면 Liberaura 창. 둘 다 없으면 마지막에 쓴 쪽을 새로 엶 */
  const app = () => caches.open('sd-app').then(c => c.match('/__sd_app')).then(r => r ? r.text() : 'w').catch(() => 'w');
  e.waitUntil(Promise.all([self.clients.matchAll({ type: 'window', includeUncontrolled: true }), app()]).then(([L, a]) => {
    const at = p => L.find(c => { try { const u = new URL(c.url); return u.origin === self.location.origin && u.pathname.replace(/index\.html$/, '') === p && !u.searchParams.get('pop');   /* W540-23 /index.html도 같은 창 */ } catch (_) { return false; } });
    const w = a === 'g' ? at('/garrula/') || at('/') : at('/') || at('/garrula/');
    if (w) { w.postMessage({ sdpush: 1, ch: d.ch || '', k: d.k || '' }); return w.focus(); } return self.clients.openWindow((a === 'g' ? '/garrula/' : '/') + q);
  }));
});
/* 브라우저가 알림 주소를 바꾸면 새 주소를 서버에 다시 등록(로그인 쿠키로) */
self.addEventListener('pushsubscriptionchange', e => {
  const op = e.oldSubscription && e.oldSubscription.options;
  e.waitUntil((op ? self.registration.pushManager.subscribe(op) : Promise.reject()).then(s => fetch('/api/g/push/sub', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-G': '1' }, body: JSON.stringify({ ep: s.endpoint, p256dh: ub64(s.getKey('p256dh')), auth: ub64(s.getKey('auth')) }) })).catch(() => self.clients.matchAll({ type: 'window' }).then(L => L.forEach(c => c.postMessage({ sdpush: 'resub' })))));
});
void b64u;
