// After the sale: received, returns, reviews, money, and the clock that keeps shops to their deadlines.
import { Fail, bad, body, json, settings, text, uid, whole } from './lib.js';
import { feeRows } from './fees.js';
import { move } from './orders.js';
import { myShop } from './shop.js';
import { owned } from './media.js';
import { tell, tellDesk, tellShop } from './notify.js';
import { strike } from './strikes.js';
import { ACCEPT, ANSWER, ASKED, ASK_CANCEL, AUTO_DONE, AWAKE, DAY, FITS, HANDOVER, NUDGE, handover, RETURN, REVIEW, STRIKES, WHY_RETURN } from '../public/rules.js';

const mineOf = async (env, grp, id) => { const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND grp = ?').bind(String(id), grp).first(); if (!o) throw new Fail(404, 'Không tìm thấy đơn này.'); return o; };
const late = () => new Fail(409, 'Yêu cầu này vừa đổi trạng thái. Tải lại nhé.');
// Changes a return only if it is still where the person saw it.
async function turn(env, id, from, to, answer) {
  const r = await env.DB.prepare('UPDATE returns SET state = ?, answer = COALESCE(?, answer), updated = ? WHERE order_id = ? AND state IN (SELECT value FROM json_each(?))').bind(to, answer ?? null, Date.now(), id, JSON.stringify(from)).run();
  if (!r.meta.changes) throw late();
}

const shots = async (env, grp, list) => { const p = Array.isArray(list) ? list.slice(0, 3) : []; await owned(env, { id: 'order:' + grp }, p, 'proof'); return p; };
const tellBuyer = async (env, id, title) => { const o = await env.DB.prepare('SELECT user_id, grp, code FROM orders WHERE id = ?').bind(id).first(); await tell(env, [o.user_id], 'return:' + id, `Đơn ${o.code}: ${title}`, '/don/' + o.grp); };

export async function received(request, env, grp) {
  const o = await mineOf(env, grp, (await body(request)).id);
  if (o.state !== 'shipping') throw new Fail(409, 'Đơn này chưa giao hoặc đã xong rồi.');
  return move(env, o, 'done', '');
}
export async function askReturn(request, env, grp) {
  const b = await body(request), o = await mineOf(env, grp, b.id), now = Date.now();
  if (o.state !== 'done') throw bad('Đơn giao xong mới yêu cầu trả hàng được.');
  if (now - o.updated > RETURN * DAY) throw bad(`Đã quá ${RETURN} ngày từ lúc nhận hàng.`);
  if (!WHY_RETURN.includes(b.reason)) throw bad('Chọn lý do trả hàng.');
  const photos = JSON.stringify(await shots(env, grp, b.photos));
  const r = await env.DB.prepare('INSERT INTO returns (order_id, shop_id, reason, photos, note, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(o.id, o.shop_id, b.reason, photos, text(b.note, 300, 10, 'Tả rõ hơn một chút, ít nhất 10 chữ cái.'), now, now).run();
  if (!r.meta.changes) throw late();
  await tellShop(env, o.shop_id, 'return:' + o.id, `Khách xin trả hàng, đơn ${o.code}`, '/don');
  return json({ ok: true });
}
export async function escalate(request, env, grp) {
  const o = await mineOf(env, grp, (await body(request)).id);
  await turn(env, o.id, ['refused', 'agreed'], 'chuse'); await tellDesk(env, 'desk:' + o.id, `Cần xử trả hàng, đơn ${o.code}`, '/tra-hang'); return json({ ok: true });
}
export async function answerReturn(request, env, me, which, id) {
  const s = await myShop(env, me, which), b = await body(request), r = await env.DB.prepare('SELECT * FROM returns WHERE order_id = ? AND shop_id = ?').bind(id, s.id).first();
  if (!r) throw new Fail(404, 'Không tìm thấy yêu cầu này.');
  if (b.refunded === true) {
    const [a] = await env.DB.batch([env.DB.prepare("UPDATE returns SET state = 'refunded', updated = ? WHERE order_id = ? AND state = 'agreed'").bind(Date.now(), id),
      env.DB.prepare("UPDATE orders SET state = 'returned', reason = 'Đã trả hàng, hoàn tiền' WHERE id = ? AND state = 'done' AND (SELECT state FROM returns WHERE order_id = ?1) = 'refunded'").bind(id)]);
    if (!a.meta.changes) throw late(); await tellBuyer(env, id, 'shop báo đã hoàn tiền');
  } else if (b.ok === true) { await turn(env, id, ['ask'], 'agreed', ''); await tellBuyer(env, id, 'shop đồng ý nhận trả hàng'); }
  else { await turn(env, id, ['ask'], 'refused', text(b.reason, 200, 5, 'Ghi lý do để khách biết.')); await tellBuyer(env, id, 'shop từ chối trả hàng'); }
  return json({ ok: true });
}
export async function decideReturn(request, env, id) {
  const b = await body(request), r = await env.DB.prepare('SELECT * FROM returns WHERE order_id = ?').bind(id).first(); if (!r) throw new Fail(404, 'Không tìm thấy yêu cầu này.');
  await turn(env, id, ['chuse'], b.ok === true ? 'agreed' : 'closed', text(b.reason, 200, 5, 'Ghi lý do để hai bên biết.'));
  await tellBuyer(env, id, b.ok === true ? 'Chuse đồng ý cho trả hàng' : 'Chuse không đồng ý trả hàng'); await tellShop(env, r.shop_id, 'return:' + id, b.ok === true ? 'Chuse xử khách đúng, shop nhận trả hàng nhé' : 'Chuse xử shop đúng', '/don');
  if (b.ok === true) await strike(env, r.shop_id, STRIKES.lost, 'Khiếu nại trả hàng, Chuse xử khách đúng');
  return json({ ok: true });
}
export const openReturns = async env => (await env.DB.prepare("SELECT r.*, o.code, o.name, o.phone, o.total, s.name AS shop, s.phone AS shop_phone, (SELECT GROUP_CONCAT(l.name || ' x' || l.n, ', ') FROM order_lines l WHERE l.order_id = o.id) AS goods FROM returns r JOIN orders o ON o.id = r.order_id JOIN shops s ON s.id = r.shop_id WHERE r.state = 'chuse' ORDER BY r.updated").all()).results.map(r => ({ ...r, photos: JSON.parse(r.photos) }));

/* ---------- Reviews: only from a delivered order, one per item, one change allowed ---------- */
export async function review(request, env, grp) {
  const b = await body(request), o = await mineOf(env, grp, b.id), item = String(b.item), now = Date.now();
  const l = await env.DB.prepare('SELECT size FROM order_lines WHERE order_id = ? AND item_id = ?').bind(o.id, item).all();
  if (!l.results.length || (o.state !== 'done' && o.state !== 'returned')) throw bad('Nhận hàng xong mới đánh giá được.');
  if (now - o.updated > REVIEW * DAY) throw bad(`Đã quá ${REVIEW} ngày từ lúc nhận hàng.`);
  const stars = whole(b.stars, 1, 5, 'Chọn số sao.'), fit = FITS.includes(b.fit) ? b.fit : '', words = text(b.body, 500), sizes = [...new Set(l.results.map(x => x.size))].join(', '), photos = JSON.stringify(await shots(env, grp, b.photos));
  const r = await env.DB.prepare('INSERT INTO reviews (id, order_id, item_id, shop_id, who, stars, fit, body, bought, photos, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (order_id, item_id) DO UPDATE SET stars = excluded.stars, fit = excluded.fit, body = excluded.body, photos = CASE WHEN length(excluded.photos) < 3 THEN photos ELSE excluded.photos END, edited = 1 WHERE edited = 0')
    .bind(uid(), o.id, item, o.shop_id, [...o.name][0] + '***', stars, fit, words, sizes, photos, now).run();
  if (!r.meta.changes) throw bad('Đánh giá chỉ sửa được một lần.');
  return json({ ok: true });
}
const seen = r => r.results.map(x => ({ ...x, photos: JSON.parse(x.photos) }));
export const reviewsOf = async (env, item) => json({ reviews: seen(await env.DB.prepare('SELECT id, who, stars, fit, body, bought, photos, reply, created FROM reviews WHERE item_id = ? AND hidden = 0 ORDER BY created DESC LIMIT 50').bind(item).all()) });
export async function shopReviews(env, me, which) {
  const s = await myShop(env, me, which);
  return json({ reviews: seen(await env.DB.prepare('SELECT r.photos, r.id, r.who, r.stars, r.fit, r.body, r.bought, r.reply, r.created, i.name AS item FROM reviews r JOIN items i ON i.id = r.item_id WHERE r.shop_id = ? AND r.hidden = 0 ORDER BY r.created DESC LIMIT 200').bind(s.id).all()) });
}
export async function reply(request, env, me, which, id) {
  const s = await myShop(env, me, which), words = text((await body(request)).text, 300, 2, 'Viết câu trả lời đã nhé.');
  const r = await env.DB.prepare('UPDATE reviews SET reply = ? WHERE id = ? AND shop_id = ?').bind(words, id, s.id).run(); if (!r.meta.changes) throw new Fail(404, 'Không tìm thấy đánh giá này.');
  return json({ reply: words });
}
export async function hideReview(env, id) { await env.DB.prepare('UPDATE reviews SET hidden = 1 WHERE id = ?').bind(id).run(); return json({ ok: true }); }
// Stars and pieces sold for every item, for cards and product pages.
export async function scores(env) {
  const [a, b] = await env.DB.batch([env.DB.prepare('SELECT item_id, COUNT(*) AS n, AVG(stars) AS avg FROM reviews WHERE hidden = 0 GROUP BY item_id'), env.DB.prepare("SELECT l.item_id, SUM(l.n) AS n FROM order_lines l JOIN orders o ON o.id = l.order_id WHERE o.state = 'done' GROUP BY l.item_id")]);
  const out = {}; for (const r of a.results) out[r.item_id] = { stars: Math.round(r.avg * 10) / 10, votes: r.n }; for (const r of b.results) (out[r.item_id] ??= {}).sold = r.n; return out;
}

/* ---------- Money by month, in Viet Nam time ---------- */
export async function money(env, me, which) {
  const s = await myShop(env, me, which);
  const { results } = await env.DB.prepare("SELECT strftime('%Y-%m', updated / 1000 + 25200, 'unixepoch') AS month, COUNT(*) AS orders, SUM(goods - cut) AS goods, SUM(ship) AS ship, SUM(fee) AS fee FROM orders WHERE shop_id = ? AND state = 'done' GROUP BY month ORDER BY month DESC LIMIT 24").bind(s.id).all();
  const wait = await env.DB.prepare("SELECT COUNT(*) AS orders, COALESCE(SUM(goods - cut), 0) AS goods FROM orders WHERE shop_id = ? AND state IN ('new', 'packing', 'shipping')").bind(s.id).first();
  const paid = Object.fromEntries((await feeRows(env, s.id)).map(r => [r.month, r.paid]));
  return json({ months: results.map(m => ({ ...m, paid: paid[m.month] || 0 })), wait, bank: s.id === 'chuse' ? '' : (await settings(env)).bank || '' });
}

/* ---------- Runs every hour ---------- */
// One reminder per shop however many orders wait, so a busy shop is not buzzed twenty times.
async function nudge(env, now) {
  const ago = NUDGE.map(h => now - h * 36e5), step = 'CASE WHEN created < ?2 THEN 2 ELSE 1 END';
  const { results } = await env.DB.prepare(`UPDATE orders SET nudged = ${step} WHERE state = 'new' AND created < ?1 AND nudged < ${step} RETURNING shop_id`).bind(...ago).all();
  for (const shop of new Set(results.map(r => r.shop_id))) {
    const { results: w } = await env.DB.prepare("SELECT code, created FROM orders WHERE shop_id = ? AND state = 'new' AND created < ? ORDER BY created").bind(shop, ago[0]).all(); if (!w.length) continue;
    await tellShop(env, shop, 'wait', w.length > 1 ? `${w.length} đơn đang chờ shop nhận` : `Đơn ${w[0].code} chờ shop nhận đã ${Math.floor((now - w[0].created) / 36e5)} giờ`, '/don');
  }
}
export async function tidy(env, at = Date.now()) {
  const now = Date.now(), hour = new Date(at + 7 * 36e5).getUTCHours(), awake = hour >= AWAKE[0] && hour < AWAKE[1]; // nobody is woken at night
  const old = async (state, days) => (await env.DB.prepare('SELECT * FROM orders WHERE state = ? AND updated < ? ORDER BY updated LIMIT 100').bind(state, now - days * DAY).all()).results;
  const each = async (list, f) => { for (const o of list) try { await f(o); } catch (e) { if (!(e instanceof Fail)) console.error(e); } }; // someone acted a moment earlier: leave it
  await each(await old('new', ACCEPT), async o => { await move(env, o, 'cancelled', `Shop không nhận đơn trong ${ACCEPT} ngày`); await strike(env, o.shop_id, STRIKES.late, `Đơn ${o.code} quá hạn nhận`); });
  await each((await env.DB.prepare("SELECT * FROM orders WHERE state = 'packing' AND ask = 'ask' AND ask_at < ? LIMIT 100").bind(now - ASK_CANCEL * DAY).all()).results, o => move(env, o, 'cancelled', ASKED));
  const slow = (await env.DB.prepare("SELECT * FROM orders WHERE state = 'packing' AND ask <> 'ask' AND updated + (CASE WHEN prep > 0 THEN prep ELSE ? END) * ? < ? ORDER BY updated LIMIT 100").bind(HANDOVER, DAY, now).all()).results;
  await each(slow, async o => { await move(env, o, 'cancelled', `Shop không giao hàng trong ${handover(o)} ngày`); await strike(env, o.shop_id, STRIKES.late, `Đơn ${o.code} quá hạn giao`); });
  if (awake) await nudge(env, now);
  // A day's warning before an order is lost. Sent once per order.
  if (awake) for (const o of await old('new', ACCEPT - 1)) await tellShop(env, o.shop_id, 'late:' + o.id, `Đơn ${o.code} sắp hết hạn nhận`, '/don', true);
  const near = (await env.DB.prepare("SELECT * FROM orders WHERE state = 'packing' AND updated + ((CASE WHEN prep > 0 THEN prep ELSE ? END) - 1) * ? < ? LIMIT 100").bind(HANDOVER, DAY, now).all()).results;
  if (awake) for (const o of near) await tellShop(env, o.shop_id, 'ship:' + o.id, `Đơn ${o.code} sắp hết hạn giao cho shipper`, '/don', true);
  await each(await old('shipping', AUTO_DONE), o => move(env, o, 'done', ''));
  await env.DB.prepare("UPDATE returns SET state = 'chuse', answer = ?, updated = ? WHERE state = 'ask' AND updated < ?").bind(`Shop không trả lời trong ${ANSWER} ngày`, now, now - ANSWER * DAY).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now).run();
}
