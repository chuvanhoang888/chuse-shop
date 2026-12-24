import { fullDeliver } from '../public/places.js';
// Small helpers shared by every route.
export class Fail extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }
export const bad = (message, extra) => new Fail(400, message, extra);
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export const uid = () => crypto.randomUUID().replaceAll('-', '');

export async function body(request) {
  // Counted as it arrives: a body can be sent without saying how long it is.
  const parts = []; let size = 0;
  if (request.body) for await (const part of request.body) { size += part.length; if (size > 100000) throw new Fail(413, 'Nội dung quá dài.'); parts.push(part); }
  try { const b = JSON.parse(await new Blob(parts).text()); if (b && typeof b === 'object' && !Array.isArray(b)) return b; } catch { /* reported below */ }
  throw bad('Dữ liệu gửi lên không đọc được.');
}
// Control characters, and the invisible ones that flip text direction or split a word to fool a reader or the word check.
const HIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
export const text = (v, max, min = 0, message = 'Thiếu thông tin.') => { const s = String(v ?? '').normalize('NFC').replace(HIDDEN, '').trim(); if (s.length < min) throw bad(message); return s.slice(0, max); };
export const whole = (v, min, max, message) => { if (!Number.isInteger(v) || v < min || v > max) throw bad(message); return v; };
export const phone = v => { const s = String(v ?? '').replace(/[\s.-]/g, '').replace(/^\+?84/, '0'); if (!/^0\d{9}$/.test(s)) throw bad('Số điện thoại gồm 10 số, bắt đầu bằng 0.'); return s; };

// Throws once a key has been tried `max` times within `minutes`. Checks and counts in one step, so parallel tries cannot
// slip through, and stops writing once the key is full, so a flood cannot fill the table.
export async function limit(env, k, max, minutes) {
  const now = Date.now(), since = now - minutes * 6e4;
  const [, r] = await env.DB.batch([
    env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now - 864e5),
    env.DB.prepare('INSERT INTO attempts (k, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM attempts WHERE k = ?1 AND at > ?3) < ?4').bind(k, now, since, max)]);
  if (!r.meta.changes) throw new Fail(429, 'Thử nhiều lần quá. Chờ một lúc rồi làm lại nhé.');
}
// One home line owns a whole /64 of IPv6 addresses, so those count as one visitor.
export function ip(request) {
  const a = request.headers.get('cf-connecting-ip') || 'local'; if (!a.includes(':') || a.includes('.')) return a;
  const [head, tail] = a.toLowerCase().split('::'), h = head ? head.split(':') : [], t = tail ? tail.split(':') : [];
  return [...h, ...Array(tail === undefined ? 0 : Math.max(0, 8 - h.length - t.length)).fill('0'), ...t].slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

export async function settings(env) {
  const { results } = await env.DB.prepare('SELECT k, v FROM settings').all();
  return Object.fromEntries(results.map(r => [r.k, JSON.parse(r.v)]));
}
export const unpackShop = s => s && ({ ...s, promos: JSON.parse(s.promos), cats: JSON.parse(s.cats), docs: JSON.parse(s.docs), deliver: fullDeliver(JSON.parse(s.deliver)) });
export const publicShop = s => ({ id: s.id, name: s.name, area: s.area, promos: s.promos, cats: s.cats, deliver: s.deliver });

export async function itemsOf(env, where, ...args) {
  const q = `FROM items i JOIN shops s ON s.id = i.shop_id WHERE ${where}`;
  const [a, b] = await env.DB.batch([
    env.DB.prepare(`SELECT i.* ${q} ORDER BY i.created DESC LIMIT 1000`).bind(...args),
    env.DB.prepare(`SELECT k.* FROM stock k WHERE k.item_id IN (SELECT i.id ${q} ORDER BY i.created DESC LIMIT 1000)`).bind(...args)]);
  const stock = {};
  for (const k of b.results) (stock[k.item_id] ??= {})[`${k.color}-${k.size}`] = k.n;
  return a.results.map(i => ({ id: i.id, shop: i.shop_id, name: i.name, price: i.price, cat: i.cat, kid: i.kid, own: i.own, note: i.note, fabric: i.fabric, wash: i.wash, colors: JSON.parse(i.colors), photos: JSON.parse(i.photos), shades: JSON.parse(i.shades), video: i.video, prep: i.prep, status: i.status, reason: i.reason, checked: !!i.checked, created: i.created, stock: stock[i.id] || {} }));
}
