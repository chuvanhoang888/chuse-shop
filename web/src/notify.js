// Notices: a list on the site, plus a push to every device where the person turned it on.
import { bad, body, json, limit, uid } from './lib.js';
import { goodEndpoint, keys, pushRequest } from './push.js';

const runners = async (env, shop) => (await (shop === 'chuse' ? env.DB.prepare("SELECT id FROM users WHERE role = 'admin'") : env.DB.prepare('SELECT owner AS id FROM shops WHERE id = ? AND owner IS NOT NULL').bind(shop)).all()).results.map(r => r.id);
async function push(env, ids) {
  const { results } = await env.DB.prepare('SELECT endpoint FROM pushes WHERE user_id IN (SELECT value FROM json_each(?)) ORDER BY created DESC LIMIT 20').bind(JSON.stringify(ids)).all(); if (!results.length) return 0;
  // Push services want an address of the sender. The hourly job has no request to read it from, so the last known one is kept.
  const k = await keys(env), site = env.site || await env.DB.prepare("SELECT v FROM secrets WHERE k = 'site'").first('v') || 'https://localhost';
  const all = await Promise.allSettled(results.map(async ({ endpoint }) => { const r = await fetch(...await pushRequest(endpoint, k, site)); if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM pushes WHERE endpoint = ?').bind(endpoint).run(); else if (!r.ok) console.warn('push', r.status); return r.ok; }));
  return all.filter(r => r.value).length; // devices whose push service took it
}
// k: what it is about. A second notice with the same k replaces the first, or is dropped when `once` is set.
// A notice that fails must never undo the order or message it is about.
export async function tell(env, ids, k, title, url, once = false) {
  try {
    ids = [...new Set(ids.filter(Boolean))]; if (!ids.length) return;
    const now = Date.now(), done = await env.DB.batch(ids.map(id => env.DB.prepare(`INSERT INTO notices (id, user_id, k, title, url, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, k) DO ${once ? 'NOTHING' : 'UPDATE SET title = excluded.title, url = excluded.url, created = excluded.created, seen = 0'}`).bind(uid(), id, k, title, url, now)));
    if (!done.some(r => r.meta.changes)) return;
    const job = push(env, ids).catch(e => console.error(e)); if (env.later) env.later(job); else await job;
  } catch (e) { console.error(e); }
}
export const tellShop = async (env, shop, k, title, path, once) => tell(env, await runners(env, shop).catch(() => []), k, title, (shop === 'chuse' ? '/quan-tri' : '/ban-hang') + path, once);
export const tellDesk = async (env, k, title, path) => tellShop(env, 'chuse', k, title, path);

export async function news(env, me) {
  const [a, b] = await env.DB.batch([env.DB.prepare('SELECT id, title, url, seen, created FROM notices WHERE user_id = ? ORDER BY created DESC LIMIT 40').bind(me.id), env.DB.prepare('SELECT COUNT(*) AS n FROM notices WHERE user_id = ? AND seen = 0').bind(me.id)]);
  return json({ notices: a.results, unread: b.results[0].n });
}
export async function readNews(request, env, me) { const { id } = await body(request); await env.DB.prepare(`UPDATE notices SET seen = 1 WHERE user_id = ?${id ? ' AND id = ?' : ''}`).bind(...[me.id, id && String(id)].filter(Boolean)).run(); return json({ ok: true }); }
export async function pushKey(env) { if (env.site) await env.DB.prepare("INSERT INTO secrets (k, v) VALUES ('site', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v").bind(env.site).run(); return json({ key: (await keys(env)).pub }); }
export async function addPush(request, env, me) {
  const { endpoint } = await body(request); if (!goodEndpoint(endpoint)) throw bad('Trình duyệt này chưa hỗ trợ báo tin.');
  await env.DB.batch([env.DB.prepare('INSERT INTO pushes (endpoint, user_id, created) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id').bind(endpoint, me.id, Date.now()),
    env.DB.prepare('DELETE FROM pushes WHERE user_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM pushes WHERE user_id = ?1 ORDER BY created DESC LIMIT 10)').bind(me.id)]);
  return json({ ok: true });
}
// Lets a person see for themselves that this device really gets notices.
export async function tryPush(env, me) {
  await limit(env, 'try:' + me.id, 6, 10); const now = Date.now();
  await env.DB.prepare("INSERT INTO notices (id, user_id, k, title, url, created) VALUES (?, ?, 'try', 'Báo thử: máy này nhận được tin của Chuse', '/thong-bao', ?) ON CONFLICT (user_id, k) DO UPDATE SET created = excluded.created, seen = 0").bind(uid(), me.id, now).run();
  return json({ sent: await push(env, [me.id]).catch(e => { console.error(e); return 0; }) });
}
export async function dropPush(request, env, me) { await env.DB.prepare('DELETE FROM pushes WHERE endpoint = ? AND user_id = ?').bind(String((await body(request)).endpoint), me.id).run(); return json({ ok: true }); }
