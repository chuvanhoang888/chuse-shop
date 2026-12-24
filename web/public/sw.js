// Woken by a push, asks the site what is new, shows it. No caching, no offline copy.
addEventListener('push', e => e.waitUntil((async () => {
  let title = 'Chuse có tin mới', url = '/thong-bao', tag = 'chuse';
  try { const r = await fetch('/api/news'), n = r.ok && (await r.json()).notices.find(n => !n.seen); if (n) { title = n.title; url = n.url; tag = n.id; } } catch { /* offline again: the plain title still helps */ }
  await registration.showNotification(title, { tag, renotify: true, icon: '/icon.png', data: url });
})()));
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const url = new URL(e.notification.data, location.origin).href, open = (await clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
  if (open) { await open.focus(); open.postMessage({ go: e.notification.data }); } else await clients.openWindow(url);
})()); });
