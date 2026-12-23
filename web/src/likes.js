import { bad, body, json } from './lib.js';
const MOST = 300;
export const likesOf = async (env, me) => (await env.DB.prepare('SELECT item_id FROM likes WHERE user_id = ? ORDER BY created DESC LIMIT ?').bind(me.id, MOST).all()).results.map(r => r.item_id);
// ids come newest first: one id for a tap on a heart, many when a device's list joins the account.
export async function setLikes(request, env, me) {
  const b = await body(request), ids = Array.isArray(b.ids) ? b.ids.filter(x => typeof x === 'string').slice(0, MOST) : []; if (!ids.length) throw bad('Chưa chọn món nào.');
  const list = JSON.stringify(ids);
  if (b.on) await env.DB.prepare("INSERT INTO likes (user_id, item_id, created) SELECT ?1, i.id, ?2 - j.key FROM json_each(?3) j JOIN items i ON i.id = j.value WHERE i.status != 'gone' ON CONFLICT DO NOTHING").bind(me.id, Date.now(), list).run();
  else await env.DB.prepare('DELETE FROM likes WHERE user_id = ? AND item_id IN (SELECT value FROM json_each(?))').bind(me.id, list).run();
  await env.DB.prepare('DELETE FROM likes WHERE user_id = ?1 AND item_id NOT IN (SELECT item_id FROM likes WHERE user_id = ?1 ORDER BY created DESC LIMIT ?2)').bind(me.id, MOST).run();
  return json({ likes: await likesOf(env, me) });
}
