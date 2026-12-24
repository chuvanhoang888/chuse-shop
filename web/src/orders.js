import { Fail, bad, body, ip, itemsOf, json, limit, phone, settings, text, uid, unpackShop, whole } from './lib.js';
import { myShop } from './shop.js';
import { tell, tellShop } from './notify.js';
import { upload } from './media.js';
import { strike } from './strikes.js';
import { ASKED, STRIKES, WHY_CANCEL, photoFor } from '../public/rules.js';
import { eta, isNear, prepOf } from '../public/places.js';
import { findCode } from './codes.js';
import { DAILY, account, dayKey, fullPromos, money, priceOf } from '../public/price.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MOST = 30;
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // nothing that reads two ways over the phone
const code = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => LETTERS[b % LETTERS.length]).join('');

async function withLines(env, orders) {
  if (!orders.length) return [];
  const { results } = await env.DB.prepare('SELECT * FROM order_lines WHERE order_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(orders.map(o => o.id))).all();
  const ids = JSON.stringify(orders.map(o => o.id)), [ret, rev] = await env.DB.batch([env.DB.prepare('SELECT order_id, state, reason, note, answer, photos, updated FROM returns WHERE order_id IN (SELECT value FROM json_each(?))').bind(ids), env.DB.prepare('SELECT order_id, item_id, stars, fit, body, edited FROM reviews WHERE order_id IN (SELECT value FROM json_each(?))').bind(ids)]);
  return orders.map(o => ({ ...o, ret: ret.results.filter(r => r.order_id === o.id).map(r => ({ ...r, photos: JSON.parse(r.photos) }))[0] || null, reviews: rev.results.filter(r => r.order_id === o.id), lines: results.filter(l => l.order_id === o.id).map(({ order_id, ...l }) => l) }));
}
const forBuyer = ({ fee, nudged, voucher_id, user_id, ...o }) => o;
const group = async (env, grp) => (await withLines(env, (await env.DB.prepare('SELECT o.*, s.name AS shop, s.phone AS shop_phone FROM orders o JOIN shops s ON s.id = o.shop_id WHERE o.grp = ? ORDER BY o.created').bind(grp).all()).results)).map(forBuyer);

export async function place(request, env, me) {
  const b = await body(request), grp = String(b.grp || ''); if (!UUID.test(grp)) throw bad('Thiếu mã đơn. Tải lại trang rồi đặt lại nhé.');
  const before = await group(env, grp); if (before.length) return json({ grp, orders: before }); // the same tap sent twice
  const to = { name: text(b.name, 60, 2, 'Nhập tên người nhận.'), phone: phone(b.phone), area: text(b.area, 40, 2, 'Nhập tỉnh hoặc thành phố.'), street: text(b.street, 160, 5, 'Nhập số nhà, tên đường, phường xã.'), note: text(b.note, 200) };
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 50) throw bad('Giỏ hàng đang trống.');

  const picks = new Map();
  for (const l of b.lines) { const n = whole(l?.n, 1, 99, 'Số lượng chưa đúng.'), k = `${l.id}|${+l.color}-${+l.size}`; picks.set(k, { id: String(l.id), key: `${+l.color}-${+l.size}`, color: +l.color, size: +l.size, n: (picks.get(k)?.n || 0) + n }); }
  if ([...picks.values()].reduce((t, p) => t + p.n, 0) > MOST) throw bad(`Mỗi đơn tối đa ${MOST} món. Cần mua nhiều hơn thì nhắn shop nhé.`); // or one request could empty every shelf
  const [conf, items, shops] = await Promise.all([settings(env), itemsOf(env, "s.state = 'ok' AND i.status = 'live' AND i.id IN (SELECT value FROM json_each(?))", JSON.stringify([...picks.values()].map(p => p.id))), env.DB.prepare("SELECT * FROM shops WHERE state = 'ok'").all()]);
  const lines = [...picks.values()].map(p => ({ ...p, item: items.find(i => i.id === p.id) }));
  const short = lines.filter(l => !((l.item?.stock[l.key] ?? 0) >= l.n));
  if (short.length) throw new Fail(409, 'Có món vừa hết hàng hoặc không đủ số lượng. Xem lại giỏ nhé.', { code: 'stock', short: short.map(l => ({ id: l.id, color: l.color, size: l.size, left: l.item?.stock[l.key] ?? 0 })) });

  // The buyer's choice for each parcel. A voucher that no longer works stops the order, so nobody pays more than they saw.
  const chosen = b.picks && typeof b.picks === 'object' ? b.picks : {};
  const no = (id, why) => new Fail(409, why || 'Voucher này không dùng được nữa. Xem lại đơn nhé.', { code: 'voucher', shop: id, drop: chosen[id] });
  const extra = async id => {
    const p = chosen[id]; if (typeof p !== 'string' || p === 'none' || p === 'shop') return [];
    if (p.startsWith('ma:')) { await limit(env, 'code:' + ip(request), 30, 10); let c; try { c = await findCode(env, p.slice(3), me, to.phone); } catch (e) { throw no(id, e.message); } if (c.shop !== id) throw no(id); return [{ ...c, id: p, kind: 'code' }]; }
    const v = me && id === 'chuse' && await env.DB.prepare('SELECT v.id, v.value, v.min FROM vouchers v WHERE v.id = ? AND v.user_id = ? AND v.till >= ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.voucher_id = v.id)').bind(p, me.id, dayKey()).first(); if (!v) throw no(id);
    return [{ ...v, kind: 'day' }];
  };
  const now = Date.now(), jobs = []; let total = 0;
  for (const id of [...new Set(lines.map(l => l.item.shop))]) {
    const s = unpackShop(shops.results.find(x => x.id === id)), promos = fullPromos(s.promos), own = lines.filter(l => l.item.shop === id), a = account(own, promos, conf.ship, await extra(id), chosen[id]), oid = uid();
    if (typeof chosen[id] === 'string' && chosen[id] !== 'none' && a.voucherId !== chosen[id]) throw no(id);
    const promo = a.voucherKind === 'code' ? a.voucherId.slice(3) : ''; if (promo) jobs.push(env.DB.prepare('UPDATE codes SET rest = rest - 1 WHERE code = ?').bind(promo));
    const prep = prepOf(own.map(l => l.item)), due = eta(s.deliver, prep, isNear(s.area, to.area), now);
    total += a.total;
    jobs.push(env.DB.prepare('INSERT INTO orders (id, grp, code, shop_id, user_id, name, phone, area, street, note, goods, cut, ship, total, fee, voucher_id, promo, prep, eta_from, eta_to, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(oid, grp, code(), id, me?.id ?? null, to.name, to.phone, to.area, to.street, to.note, a.sum, a.sum - a.goods, a.ship, a.total, id === 'chuse' ? 0 : Math.round(a.goods * conf.fee / 100), a.voucherKind === 'day' ? a.voucherId : null, promo, prep, ...due, now, now));
    for (const l of own) jobs.push(
      env.DB.prepare('UPDATE stock SET n = n - ? WHERE item_id = ? AND color = ? AND size = ?').bind(l.n, l.id, l.color, l.size),
      env.DB.prepare('INSERT INTO order_lines (order_id, item_id, name, photo, color, size, n, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(oid, l.id, l.item.name, l.item.photos[photoFor(l.item, l.color)] || '', l.color, l.size, l.n, priceOf(l.item, promos)));
  }
  // The buyer agreed to one number. If anything moved since, show the new one instead of charging it.
  if (b.expected !== total) throw new Fail(409, 'Giá vừa thay đổi. Xem lại tổng tiền rồi đặt nhé.', { code: 'price', total });
  // Counted only here, so fixing a typo or a changed price never locks a buyer out.
  await limit(env, 'order:' + ip(request), 15, 60); await limit(env, 'order:' + to.phone, 10, 60);
  try { await env.DB.batch(jobs); } catch (e) {
    const again = await group(env, grp); if (again.length) return json({ grp, orders: again });
    if (/orders\.(promo|voucher_id)|rest >= 0/.test(String(e))) { for (const id of new Set(lines.map(l => l.item.shop))) await extra(id); throw no(); } // someone was faster: extra() names the voucher that is gone
    if (/constraint/i.test(String(e))) throw new Fail(409, 'Có người vừa mua món cuối. Xem lại giỏ nhé.', { code: 'stock', short: [] });
    throw e;
  }
  const made = await group(env, grp);
  for (const o of made) await tellShop(env, o.shop_id, 'order:' + o.id, `Đơn mới ${o.code}, ${money(o.total)}`, '/don');
  return json({ grp, orders: made });
}
// A buyer without an account can still send photos, but only for an order that exists.
export async function orderPhoto(request, env, grp) {
  if (!UUID.test(grp) || !await env.DB.prepare('SELECT 1 FROM orders WHERE grp = ?').bind(grp).first()) throw new Fail(404, 'Không tìm thấy đơn này.');
  return upload(request, env, 'order:' + grp, 'proof');
}

export async function show(env, grp) {
  const orders = UUID.test(grp) ? await group(env, grp) : []; if (!orders.length) throw new Fail(404, 'Không tìm thấy đơn này.');
  return json({ orders });
}
export async function bought(env, me) {
  const r = await env.DB.prepare('SELECT o.*, s.name AS shop, s.phone AS shop_phone FROM orders o JOIN shops s ON s.id = o.shop_id WHERE o.user_id = ? ORDER BY o.created DESC LIMIT 100').bind(me.id).all();
  return json({ orders: (await withLines(env, r.results)).map(forBuyer) });
}
export async function sold(env, me, which) {
  const s = await myShop(env, me, which), r = await env.DB.prepare('SELECT * FROM orders WHERE shop_id = ? ORDER BY created DESC LIMIT 300').bind(s.id).all();
  return json({ orders: (await withLines(env, r.results)).map(({ user_id, voucher_id, grp, ...o }) => o) });
}

const NEXT = { new: ['packing', 'cancelled'], packing: ['shipping', 'cancelled'], shipping: ['done', 'returned'] };
const SAID = { packing: 'đã được shop nhận', shipping: 'đang giao tới bạn', cancelled: 'đã bị hủy' };
export async function move(env, o, to, reason) {
  if (!NEXT[o.state]?.includes(to)) throw new Fail(409, 'Đơn đã đổi trạng thái. Tải lại nhé.');
  const back = to === 'cancelled' || to === 'returned', jobs = [];
  // Both statements check the old state inside one transaction, so stock can only come back once.
  if (back) jobs.push(env.DB.prepare('UPDATE stock SET n = n + (SELECT SUM(l.n) FROM order_lines l WHERE l.order_id = ?1 AND l.item_id = stock.item_id AND l.color = stock.color AND l.size = stock.size) WHERE EXISTS (SELECT 1 FROM order_lines l WHERE l.order_id = ?1 AND l.item_id = stock.item_id AND l.color = stock.color AND l.size = stock.size) AND (SELECT state FROM orders WHERE id = ?1) = ?2').bind(o.id, o.state));
  if (back && o.promo) jobs.push(env.DB.prepare('UPDATE codes SET rest = rest + 1 WHERE code = ? AND (SELECT state FROM orders WHERE id = ?) = ?').bind(o.promo, o.id, o.state));
  jobs.push(env.DB.prepare(`UPDATE orders SET state = ?, reason = ?, updated = ?${back ? ", voucher_id = NULL, promo = ''" : ''} WHERE id = ? AND state = ?${to === 'shipping' ? " AND ask <> 'ask'" : ''}`).bind(to, reason, Date.now(), o.id, o.state));
  const r = await env.DB.batch(jobs);
  if (!r.at(-1).meta.changes) throw new Fail(409, 'Đơn đã đổi trạng thái. Tải lại nhé.');
  if (to === 'cancelled' && reason === 'Khách hủy') await tellShop(env, o.shop_id, 'order:' + o.id, `Khách hủy đơn ${o.code}`, '/don');
  else if (SAID[to] && o.user_id) await tell(env, [o.user_id], 'order:' + o.id, `Đơn ${o.code} ${SAID[to]}`, '/don/' + o.grp);
  return json({ state: to, reason });
}
export async function sellerMove(request, env, me, which, id) {
  const s = await myShop(env, me, which), b = await body(request), o = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?').bind(id, s.id).first();
  if (!o) throw new Fail(404, 'Không tìm thấy đơn này.');
  if (b.state === 'shipping' && o.ask === 'ask') throw new Fail(409, 'Khách đang xin hủy đơn này. Trả lời khách trước nhé.');
  const why = b.state === 'cancelled' ? text(b.reason, 200, 5, 'Ghi lý do để khách biết.') : '', r = await move(env, o, b.state, why);
  if (b.state === 'cancelled' && o.ask !== 'ask' && !why.startsWith(ASKED)) await strike(env, s.id, STRIKES.cancel, `Shop hủy đơn ${o.code}`);
  return r;
}
export async function buyerCancel(request, env, grp) {
  const b = await body(request), o = UUID.test(grp) && await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND grp = ?').bind(String(b.id), grp).first();
  if (!o) throw new Fail(404, 'Không tìm thấy đơn này.');
  if (o.state !== 'new') throw new Fail(409, 'Shop đã nhận đơn. Tải lại trang rồi bấm Xin hủy đơn nhé.');
  return move(env, o, 'cancelled', 'Khách hủy');
}

// Once the shop is packing, the buyer can only ask. The shop answers, or the hourly job cancels for them.
export async function askCancel(request, env, grp) {
  const b = await body(request), o = UUID.test(grp) && await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND grp = ?').bind(String(b.id), grp).first();
  if (!o) throw new Fail(404, 'Không tìm thấy đơn này.');
  if (!WHY_CANCEL.includes(b.reason)) throw bad('Chọn một lý do.');
  const r = await env.DB.prepare("UPDATE orders SET ask = 'ask', ask_why = ?, ask_at = ? WHERE id = ? AND state = 'packing' AND ask = ''").bind(b.reason, Date.now(), o.id).run();
  if (!r.meta.changes) throw new Fail(409, o.ask ? 'Bạn đã xin hủy đơn này rồi.' : 'Đơn đã đổi trạng thái. Tải lại nhé.');
  await tellShop(env, o.shop_id, 'order:' + o.id, `Khách xin hủy đơn ${o.code}`, '/don');
  return json({ ask: 'ask' });
}
export async function answerCancel(request, env, me, which, id) {
  const s = await myShop(env, me, which), b = await body(request), o = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?').bind(id, s.id).first();
  if (!o) throw new Fail(404, 'Không tìm thấy đơn này.');
  if (o.state !== 'packing' || o.ask !== 'ask') throw new Fail(409, 'Yêu cầu này đã xử xong. Tải lại nhé.');
  if (b.ok === true) return move(env, o, 'cancelled', ASKED);
  const why = text(b.reason, 200, 5, 'Ghi lý do để khách biết.');
  const r = await env.DB.prepare("UPDATE orders SET ask = 'no', ask_answer = ? WHERE id = ? AND state = 'packing' AND ask = 'ask'").bind(why, o.id).run();
  if (!r.meta.changes) throw new Fail(409, 'Yêu cầu này đã xử xong. Tải lại nhé.');
  if (o.user_id) await tell(env, [o.user_id], 'order:' + o.id, `Shop chưa đồng ý hủy đơn ${o.code}`, '/don/' + o.grp);
  return json({ ask: 'no', ask_answer: why });
}

/* ---------- Daily voucher: one a day, bigger each day in a row. Needs an account, or people could farm it ---------- */
export async function wallet(env, me) {
  const last = await env.DB.prepare('SELECT day, run FROM vouchers WHERE user_id = ? AND kind = \'day\' ORDER BY day DESC LIMIT 1').bind(me.id).first();
  const { results } = await env.DB.prepare('SELECT id, value, till, kind, min FROM vouchers v WHERE user_id = ? AND till >= ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.voucher_id = v.id) ORDER BY value DESC, till').bind(me.id, dayKey()).all();
  const today = last?.day === dayKey(), on = today || last?.day === dayKey(-1);
  return { vouchers: results, today, run: on ? (today ? last.run : last.run % DAILY.length) : 0 }; // run: days already collected in a row
}
export async function claim(env, me) {
  if (!(await settings(env)).daily) throw bad('Voucher mỗi ngày đang tạm dừng.');
  const w = await wallet(env, me); if (w.today) throw new Fail(409, 'Hôm nay bạn nhận rồi. Mai ghé lại nhé.');
  await env.DB.prepare('INSERT INTO vouchers (id, user_id, day, run, value, till) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, day) DO NOTHING').bind(uid(), me.id, dayKey(), w.run + 1, DAILY[w.run], dayKey(7)).run();
  return json({ value: DAILY[w.run], wallet: await wallet(env, me) });
}
