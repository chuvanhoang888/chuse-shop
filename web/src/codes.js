// Voucher codes: made by a shop, paid for by that shop, valid on that shop's goods only.
import { Fail, bad, body, ip, json, limit, whole } from './lib.js';
import { myShop } from './shop.js';
import { dayKey, promoErr } from '../public/price.js';
const CODE = /^[A-Z0-9]{4,15}$/, MOST = 20;
export const clean = v => String(v ?? '').toUpperCase().replace(/[\s-]/g, '').slice(0, 20);
const forBuyer = c => ({ code: c.code, shop: c.shop_id, value: c.value, min: c.min, till: c.till });
const USED = 'EXISTS (SELECT 1 FROM orders o WHERE o.promo = c.code AND o.user_id = ?)';

export const openCodes = async (env, me) => (await env.DB.prepare(`SELECT c.* FROM codes c JOIN shops s ON s.id = c.shop_id WHERE c.live = 1 AND c.shown = 1 AND c.rest > 0 AND c.till >= ? AND s.state = 'ok' AND NOT ${USED} ORDER BY c.value DESC LIMIT 200`).bind(dayKey(), me?.id ?? '').all()).results.map(forBuyer);
// Says exactly why a code cannot be used, or returns it.
export async function findCode(env, raw, me, phone = '') {
  const code = clean(raw), c = CODE.test(code) && await env.DB.prepare("SELECT c.* FROM codes c JOIN shops s ON s.id = c.shop_id WHERE c.code = ? AND s.state = 'ok'").bind(code).first();
  if (!c || !c.live) throw new Fail(404, 'Không có mã này. Xem lại từng chữ nhé.');
  if (c.till < dayKey()) throw new Fail(409, 'Mã này hết hạn rồi.');
  if (await env.DB.prepare("SELECT 1 FROM orders WHERE promo = ? AND (user_id = ? OR phone = ?)").bind(code, me?.id ?? '', phone).first()) throw new Fail(409, 'Mã này bạn dùng rồi, mỗi người một lần.');
  if (!c.rest) throw new Fail(409, 'Mã này đã hết lượt.');
  return forBuyer(c);
}
export async function lookUp(request, env, me, raw) { await limit(env, 'code:' + ip(request), 30, 10); return json({ code: await findCode(env, raw, me) }); }

export const codesOf = async (env, shop) => (await env.DB.prepare('SELECT * FROM codes WHERE shop_id = ? ORDER BY live DESC, created DESC LIMIT 100').bind(shop).all()).results.map(({ shop_id, ...c }) => c);
export async function addCode(request, env, me, which) {
  const s = await myShop(env, me, which); if (s.state === 'locked') throw new Fail(403, 'Shop đang bị khóa, chưa đổi được gì.');
  const b = await body(request), code = clean(b.code); if (!CODE.test(code)) throw bad('Mã gồm 4 đến 15 chữ không dấu hoặc số.');
  const value = whole(b.value, 1000, 1e7, 'Mức giảm từ 1.000đ trở lên.'), min = whole(b.min, 0, 1e8, 'Ghi đơn tối thiểu.'), wrong = promoErr.voucher({ value, min }); if (wrong) throw bad(wrong);
  const total = whole(b.total, 1, 100000, 'Số lượt từ 1 đến 100.000.'), till = String(b.till); if (!/^\d{4}-\d\d-\d\d$/.test(till) || till < dayKey() || till > dayKey(366)) throw bad('Chọn ngày hết hạn từ hôm nay, trong vòng một năm.');
  if ((await codesOf(env, s.id)).filter(c => c.live && c.till >= dayKey()).length >= MOST) throw bad(`Tối đa ${MOST} mã đang chạy. Dừng bớt mã cũ trước nhé.`);
  await limit(env, 'newcode:' + s.id, 30, 1440);
  const r = await env.DB.prepare('INSERT INTO codes (code, shop_id, value, min, total, rest, till, shown, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (code) DO NOTHING').bind(code, s.id, value, min, total, total, till, b.shown === false ? 0 : 1, Date.now()).run();
  if (!r.meta.changes) throw new Fail(409, 'Mã này có người đặt rồi. Chọn mã khác nhé.');
  return json({ codes: await codesOf(env, s.id) });
}
export async function stopCode(env, me, which, code) { // orders already placed keep their discount
  const s = await myShop(env, me, which); await env.DB.prepare('UPDATE codes SET live = 0 WHERE code = ? AND shop_id = ?').bind(clean(code), s.id).run();
  return json({ codes: await codesOf(env, s.id) });
}
