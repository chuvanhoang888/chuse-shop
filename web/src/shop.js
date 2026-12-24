import { Fail, bad, body, ip, itemsOf, json, limit, phone, settings, text, uid, unpackShop, whole } from './lib.js';
import { owned } from './media.js';
import { LOW, risks } from '../public/risk.js';
import { strikesOf } from './strikes.js';
import { codesOf } from './codes.js';
import { fullDeliver, provinceOf } from '../public/places.js';
import { PHOTOS, PREP, STRIKES, TRANSIT } from '../public/rules.js';
import { COLORS, NO_PROMOS, SIZES, TYPES, fullPromos, promoErr } from '../public/price.js';

export const shopBy = async (env, where, v) => unpackShop(await env.DB.prepare(`SELECT * FROM shops WHERE ${where} = ?`).bind(v).first());
// The shop this person may run: their own, or Chuse's when an admin asks for it.
export async function myShop(env, me, which) {
  if (which === 'chuse') { if (me.role !== 'admin') throw new Fail(403, 'Chỉ quản trị viên quản lý hàng của Chuse.'); return shopBy(env, 'id', 'chuse'); }
  const s = await shopBy(env, 'owner', me.id); if (!s) throw new Fail(404, 'Bạn chưa mở shop.'); return s;
}
const notLocked = s => { if (s.state === 'locked') throw new Fail(403, 'Shop đang bị khóa, chưa đổi được gì.'); return s; };

export async function saveShop(request, env, me) {
  const b = await body(request), old = await shopBy(env, 'owner', me.id);
  if (!old && !(await settings(env)).openShops) throw new Fail(403, 'Chuse chưa nhận shop mới. Quay lại sau nhé.');
  if (old) notLocked(old);
  const s = { name: text(b.name, 40, 3, 'Tên shop cần ít nhất 3 chữ cái.'), phone: phone(b.phone), type: ['person', 'house', 'firm'].includes(b.type) ? b.type : 'person', area: text(b.area, 40, 2, 'Nhập tỉnh hoặc thành phố.'), street: text(b.street, 120, 5, 'Nhập số nhà, tên đường, phường xã.') };
  const docs = Array.isArray(b.docs) ? b.docs.slice(0, 8) : old?.docs || [];
  if (!docs.length) throw bad('Thêm ít nhất một ảnh giấy tờ.');
  await owned(env, me, docs, 'doc', old?.docs);
  if (!old) {
    await env.DB.prepare('INSERT INTO shops (id, owner, name, phone, type, area, street, docs, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(uid().slice(0, 12), me.id, s.name, s.phone, s.type, s.area, s.street, JSON.stringify(docs), Date.now()).run();
  } else {
    // Changing who is selling needs a fresh look; a new phone number or pickup address does not.
    const again = old.state === 'back' || old.name !== s.name || old.type !== s.type || JSON.stringify(old.docs) !== JSON.stringify(docs);
    await env.DB.prepare("UPDATE shops SET name = ?, phone = ?, type = ?, area = ?, street = ?, docs = ?, state = ?, reason = '' WHERE id = ? AND state != 'locked'").bind(s.name, s.phone, s.type, s.area, s.street, JSON.stringify(docs), again ? 'wait' : old.state, old.id).run();
  }
  return json({ shop: await shopBy(env, 'owner', me.id) });
}

export async function mine(env, me, which) {
  const s = await myShop(env, me, which);
  return json({ codes: await codesOf(env, s.id), strikes: await strikesOf(env, s.id), shop: { ...s, promos: fullPromos(s.promos) }, items: await itemsOf(env, "i.shop_id = ? AND i.status != 'gone'", s.id) });
}

export async function savePromos(request, env, me, which) {
  const s = notLocked(await myShop(env, me, which)), b = await body(request), p = structuredClone(NO_PROMOS), int = (v, max) => Math.min(max, Math.max(0, Math.round(+v) || 0));
  const ids = new Set((await env.DB.prepare("SELECT id FROM items WHERE shop_id = ? AND status != 'gone'").bind(s.id).all()).results.map(r => r.id));
  p.sale = { on: !!b.sale?.on, off: int(b.sale?.off, 100), till: /^\d{4}-\d\d-\d\d$/.test(b.sale?.till) ? b.sale.till : '', items: [...new Set(Array.isArray(b.sale?.items) ? b.sale.items : [])].filter(i => ids.has(i)) };
  p.combo = { on: !!b.combo?.on, two: int(b.combo?.two, 100), three: int(b.combo?.three, 100) };
  p.voucher = { on: !!b.voucher?.on, value: int(b.voucher?.value, 1e7), min: int(b.voucher?.min, 1e8) };
  p.ship = { on: !!b.ship?.on, min: int(b.ship?.min, 1e8) };
  await env.DB.prepare('UPDATE shops SET promos = ? WHERE id = ?').bind(JSON.stringify(p), s.id).run();
  return json({ promos: p, errors: Object.fromEntries(Object.keys(p).map(k => [k, p[k].on ? promoErr[k](p[k]) : ''])) });
}
// Days on the road. A seller's pickup province comes from the shop profile; Chuse has no profile, so it is set here.
export async function saveDeliver(request, env, me, which) {
  const s = notLocked(await myShop(env, me, which)), b = await body(request), days = v => { const p = [0, 1].map(k => whole(v?.[k], 1, TRANSIT, `Số ngày giao từ 1 đến ${TRANSIT}.`)); if (p[0] > p[1]) throw bad('Số ngày đầu phải nhỏ hơn hoặc bằng số ngày sau.'); return p; };
  const deliver = fullDeliver({ near: days(b.near), far: days(b.far) }), area = s.id === 'chuse' ? provinceOf(b.area) : s.area; if (!area) throw bad('Chọn tỉnh gửi hàng.');
  await env.DB.prepare('UPDATE shops SET deliver = ?, area = ? WHERE id = ?').bind(JSON.stringify(deliver), area, s.id).run();
  return json({ deliver, area });
}
export async function saveCats(request, env, me, which) {
  const s = notLocked(await myShop(env, me, which)), b = await body(request), cats = [...new Set((Array.isArray(b.cats) ? b.cats : []).map(c => text(c, 30)).filter(Boolean))].slice(0, 30);
  const jobs = [env.DB.prepare('UPDATE shops SET cats = ? WHERE id = ?').bind(JSON.stringify(cats), s.id)];
  if (b.from && b.to) jobs.push(env.DB.prepare('UPDATE items SET own = ? WHERE shop_id = ? AND own = ?').bind(text(b.to, 30), s.id, text(b.from, 30)));
  jobs.push(env.DB.prepare("UPDATE items SET own = '' WHERE shop_id = ? AND own NOT IN (SELECT value FROM json_each(?))").bind(s.id, JSON.stringify(cats)));
  await env.DB.batch(jobs);
  return json({ cats });
}

function readStock(raw, colors) {
  const out = [];
  for (const [k, n] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
    const [c, z] = k.split('-').map(Number);
    if (colors.includes(c) && SIZES.includes(z)) out.push([c, z, whole(n, 0, 9999, 'Số cái từ 0 đến 9999.')]);
  }
  if (!out.length) throw bad('Chọn ít nhất một size và ghi số cái.');
  return out;
}
// Goods keep selling while someone types. `was` is what the form opened with, so only the difference is applied to today's count.
const stockJobs = (env, id, rows, was) => [env.DB.prepare("DELETE FROM stock WHERE item_id = ? AND color || '-' || size NOT IN (SELECT value FROM json_each(?))").bind(id, JSON.stringify(rows.map(([c, z]) => `${c}-${z}`))),
  ...rows.map(([c, z, n]) => { const old = was?.[`${c}-${z}`], move = Number.isInteger(old); return env.DB.prepare(`INSERT INTO stock (item_id, color, size, n) VALUES (?, ?, ?, ?) ON CONFLICT (item_id, color, size) DO UPDATE SET n = ${move ? 'MAX(0, n + ?)' : '?'}`).bind(id, c, z, n, move ? n - old : n); })];
const theItem = async (env, s, id) => { const i = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND shop_id = ? AND status != 'gone'").bind(id, s.id).first(); if (!i) throw new Fail(404, 'Không tìm thấy món này.'); return i; };
const priceIn = v => whole(v, 10000, 1e7, 'Giá từ 10.000đ đến 10.000.000đ.');
const one = async (env, id) => json({ item: (await itemsOf(env, 'i.id = ?', id))[0] });

// An approved shop's goods go on sale at once. Three things wait for a person: a new risk, an item an admin sent back, and any later edit of that item.
function statusFor(s, old, next) {
  if (s.id === 'chuse') return 'live';
  if (old && (old.status === 'back' || (old.status === 'wait' && old.reason))) return 'wait';
  const passed = old && ['live', 'off'].includes(old.status) ? risks({ ...old, photos: JSON.parse(old.photos) }).hold : [];
  return risks(next).hold.some(r => !passed.includes(r)) ? 'wait' : old?.status === 'off' ? 'off' : 'live';
}
export async function saveItem(request, env, me, which) {
  const s = notLocked(await myShop(env, me, which)), b = await body(request), old = b.id ? await theItem(env, s, b.id) : null;
  const colors = [...new Set(Array.isArray(b.colors) ? b.colors : [])].filter(c => Number.isInteger(c) && c >= 0 && c < COLORS); if (!colors.length) throw bad('Chọn ít nhất một màu.');
  const photos = Array.isArray(b.photos) ? [...new Set(b.photos)].slice(0, PHOTOS) : [], video = b.video ? String(b.video) : '';
  if (!photos.length) throw bad('Thêm ít nhất một ảnh.');
  if (b.ok !== true) throw bad('Cần có giấy công bố hợp quy mới đăng được.');
  if (!TYPES.includes(b.cat)) throw bad('Chọn loại đồ.');
  await owned(env, me, photos, 'photo', old ? JSON.parse(old.photos) : []); if (video) await owned(env, me, [video], 'video', old ? [old.video] : []);
  if (!old && (await strikesOf(env, s.id)).reduce((n, x) => n + x.points, 0) >= STRIKES.stop) throw new Fail(403, `Shop có từ ${STRIKES.stop} điểm phạt nên tạm chưa đăng món mới được.`);
  if (!old) await limit(env, 'item:' + s.id, 200, 1440);
  const id = old?.id || uid().slice(0, 12), rows = readStock(b.stock, colors), name = text(b.name, 60, 5, 'Tên cần ít nhất 5 chữ cái.'), price = priceIn(b.price), note = text(b.note, 240), fabric = text(b.fabric, 60), wash = text(b.wash, 60);
  const shades = JSON.stringify(Object.fromEntries(photos.filter(k => colors.includes(b.shades?.[k])).map(k => [k, b.shades[k]])));
  const prep = b.prep ? whole(b.prep, PREP.min, PREP.max, `Hàng đặt trước cần từ ${PREP.min} đến ${PREP.max} ngày.`) : 0;
  const status = statusFor(s, old, { name, price, note, fabric, wash, photos }), reason = status === 'wait' ? old?.reason || '' : '';
  const v = [name, price, b.cat, ['gai', 'trai'].includes(b.kid) ? b.kid : '', s.cats.includes(b.own) ? b.own : '', note, fabric, wash, JSON.stringify(colors), JSON.stringify(photos), shades, video, prep, status, reason];
  const [done] = await env.DB.batch([old
    ? env.DB.prepare("UPDATE items SET name = ?, price = ?, cat = ?, kid = ?, own = ?, note = ?, fabric = ?, wash = ?, colors = ?, photos = ?, shades = ?, video = ?, prep = ?, status = ?, reason = ?, checked = 0 WHERE id = ? AND status = ?").bind(...v, id, old.status)
    : env.DB.prepare('INSERT INTO items (name, price, cat, kid, own, note, fabric, wash, colors, photos, shades, video, prep, status, reason, id, shop_id, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...v, id, s.id, Date.now()), ...stockJobs(env, id, rows, b.was)]);
  if (!done.meta.changes) throw new Fail(409, 'Chuse vừa đổi trạng thái món này. Tải lại nhé.'); // an edit must not undo a takedown made meanwhile
  return one(env, id);
}
// Price and stock change every day. Only a price that drops suspiciously low waits for a person.
export async function quickItem(request, env, me, which, id) {
  const s = notLocked(await myShop(env, me, which)), i = await theItem(env, s, id), b = await body(request), jobs = [];
  if (b.price !== undefined) jobs.push(env.DB.prepare('UPDATE items SET price = ? WHERE id = ?').bind(priceIn(b.price), id));
  if (b.stock !== undefined) jobs.push(...stockJobs(env, id, readStock(b.stock, JSON.parse(i.colors)), b.was));
  if (b.status !== undefined) {
    if (!['live', 'off'].includes(b.status) || !['live', 'off'].includes(i.status)) throw bad('Chuse đang xem món này.');
    jobs.push(env.DB.prepare("UPDATE items SET status = ? WHERE id = ? AND status IN ('live', 'off')").bind(b.status, id));
  }
  if (s.id !== 'chuse' && b.price < LOW && i.price >= LOW) jobs.push(env.DB.prepare("UPDATE items SET status = 'wait', checked = 0 WHERE id = ? AND status IN ('live', 'off')").bind(id));
  if (jobs.length) await env.DB.batch(jobs);
  return one(env, id);
}
// Anyone may report another shop's item, signed in or not. A report never hides anything by itself, or rivals would use it.
export async function reportItem(request, env, id) {
  const b = await body(request), reason = text(b.reason, 60, 5, 'Chọn một lý do.'), who = ip(request);
  if (!(await itemsOf(env, "i.id = ? AND i.shop_id != 'chuse' AND i.status = 'live' AND s.state = 'ok'", id)).length) throw new Fail(404, 'Không tìm thấy món này.');
  await limit(env, 'report:' + who, 10, 1440);
  try { await limit(env, `report:${id}:${who}`, 1, 1440); } catch { return json({ ok: true }); } // already told us today
  await env.DB.prepare('INSERT INTO reports (id, item_id, reason, note, created) VALUES (?, ?, ?, ?, ?)').bind(uid(), id, reason, text(b.note, 200), Date.now()).run();
  return json({ ok: true });
}
export async function dropItem(env, me, which, id) {
  const s = notLocked(await myShop(env, me, which)); await theItem(env, s, id);
  await env.DB.prepare("UPDATE items SET status = 'gone' WHERE id = ?").bind(id).run(); // kept so past orders still make sense
  return json({ ok: true });
}
