// One chat per buyer and shop. The buyer names it by shop (s-<shop>), the shop by the chat's own id.
import { Fail, bad, body, json, limit, text, uid } from './lib.js';
import { owned } from './media.js';
import { tell, tellShop } from './notify.js';
import { myShop } from './shop.js';

async function open(env, me, which, ref) {
  if (!ref.startsWith('s-')) {
    const shop = await myShop(env, me, which), chat = await env.DB.prepare('SELECT c.*, u.name FROM chats c JOIN users u ON u.id = c.user_id WHERE c.id = ? AND c.shop_id = ?').bind(ref, shop.id).first();
    if (!chat) throw new Fail(404, 'Không tìm thấy cuộc trò chuyện này.'); return { shop, chat, side: 1, name: chat.name };
  }
  const shop = await env.DB.prepare("SELECT id, name, owner FROM shops WHERE id = ? AND state = 'ok'").bind(ref.slice(2)).first(); if (!shop) throw new Fail(404, 'Shop này không còn bán trên Chuse.');
  if (shop.owner === me.id || (shop.id === 'chuse' && me.role === 'admin')) throw bad('Đây là shop của bạn.');
  return { shop, side: 0, name: shop.name, chat: await env.DB.prepare('SELECT * FROM chats WHERE user_id = ? AND shop_id = ?').bind(me.id, shop.id).first() };
}
export async function readChat(env, me, which, ref, since) {
  const { chat, side, name } = await open(env, me, which, ref); if (!chat) return json({ name, messages: [] });
  const { results } = await env.DB.prepare('SELECT * FROM (SELECT m.n, m.from_shop, m.body, m.photo, m.item_id, i.name AS item, m.created FROM messages m LEFT JOIN items i ON i.id = m.item_id WHERE m.chat_id = ? AND m.n > ? ORDER BY m.n DESC LIMIT 100) ORDER BY n').bind(chat.id, Number(since) || 0).all();
  if (chat[side ? 'shop_new' : 'user_new']) await env.DB.batch([env.DB.prepare(`UPDATE chats SET ${side ? 'shop_new' : 'user_new'} = 0 WHERE id = ?`).bind(chat.id), env.DB.prepare('UPDATE notices SET seen = 1 WHERE user_id = ? AND k = ?').bind(me.id, 'chat:' + chat.id)]);
  return json({ name, messages: results.map(({ from_shop, ...m }) => ({ ...m, mine: from_shop === side })) });
}
export async function sendChat(request, env, me, which, ref) {
  const b = await body(request), o = await open(env, me, which, ref), words = text(b.text, 1000), photo = b.photo ? String(b.photo) : '', now = Date.now();
  if (!words && !photo) throw bad('Viết gì đó đã nhé.');
  if (photo) await owned(env, me, [photo], 'proof');
  const item = b.item && await env.DB.prepare('SELECT id FROM items WHERE id = ? AND shop_id = ?').bind(String(b.item), o.shop.id).first();
  await limit(env, 'chat:' + me.id, 60, 10);
  if (!o.chat) { await env.DB.prepare('INSERT INTO chats (id, user_id, shop_id, updated) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(uid(), me.id, o.shop.id, now).run(); o.chat = await env.DB.prepare('SELECT * FROM chats WHERE user_id = ? AND shop_id = ?').bind(me.id, o.shop.id).first(); }
  await env.DB.batch([env.DB.prepare('INSERT INTO messages (chat_id, from_shop, body, photo, item_id, created) VALUES (?, ?, ?, ?, ?, ?)').bind(o.chat.id, o.side, words, photo, item?.id || '', now),
    env.DB.prepare(`UPDATE chats SET last = ?, updated = ?, ${o.side ? 'user_new = user_new' : 'shop_new = shop_new'} + 1 WHERE id = ?`).bind(words.slice(0, 80) || 'Đã gửi ảnh', now, o.chat.id)]);
  const k = 'chat:' + o.chat.id;
  if (o.side) await tell(env, [o.chat.user_id], k, `${o.shop.name} nhắn cho bạn`, '/tin-nhan/' + o.shop.id); else await tellShop(env, o.shop.id, k, `${me.name} nhắn cho shop`, '/tin-nhan/' + o.chat.id);
  return json({ ok: true });
}
export async function listChats(env, me, which, side) {
  const q = side === 'shop' ? env.DB.prepare('SELECT c.id, u.name, c.last, c.updated, c.shop_new AS fresh FROM chats c JOIN users u ON u.id = c.user_id WHERE c.shop_id = ? ORDER BY c.updated DESC LIMIT 100').bind((await myShop(env, me, which)).id)
    : env.DB.prepare('SELECT c.shop_id AS id, s.name, c.last, c.updated, c.user_new AS fresh FROM chats c JOIN shops s ON s.id = c.shop_id WHERE c.user_id = ? ORDER BY c.updated DESC LIMIT 100').bind(me.id);
  return json({ chats: (await q.all()).results });
}
