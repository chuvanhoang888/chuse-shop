// Prices and programmes. The browser shows them and the server charges them from this same file, so the two cannot drift apart.
export const DAILY = [5000, 5000, 10000, 10000, 15000, 20000, 50000]; // voucher for each day in a row
export const DAILY_MIN = 149000; // goods needed before a daily voucher counts
export const SIZES = [80, 90, 100, 110, 120, 130];
export const COLORS = 9; // length of PALETTE in art.js
export const TYPES = ['Áo', 'Váy', 'Quần', 'Áo dài', 'Đồ bộ', 'Đồ ngủ'];

export const money = n => n.toLocaleString('vi-VN') + 'đ';
// The day in Viet Nam (UTC+7, no summer time), wherever the server or the phone is.
export const dayKey = (shift = 0, now = Date.now()) => new Date(now + 7 * 36e5 + shift * 864e5).toISOString().slice(0, 10);
export const cut = (price, off) => Math.round(price * (1 - off / 100) / 1000) * 1000;

export const NO_PROMOS = { sale: { on: false, off: 20, till: '', items: [] }, combo: { on: false, two: 5, three: 10 }, voucher: { on: false, value: 20000, min: 200000 }, ship: { on: false, min: 300000 } };
export const fullPromos = p => Object.fromEntries(Object.entries(NO_PROMOS).map(([k, v]) => [k, { ...structuredClone(v), ...p?.[k] }]));
export const promoErr = { // a programme with an error stays off for buyers
  sale: s => !s.items.length ? 'Chọn ít nhất một món.' : !(s.off >= 1 && s.off <= 50) ? 'Mức giảm từ 1% đến 50%.' : !s.till || s.till < dayKey() ? 'Chọn ngày kết thúc từ hôm nay trở đi.' : '',
  combo: c => !(c.two >= 1 && c.two <= 50 && c.three <= 50) ? 'Mức giảm từ 1% đến 50%.' : c.three < c.two ? 'Mua 3 phải giảm bằng hoặc hơn mua 2.' : '',
  voucher: v => v.value < 1000 ? 'Voucher từ 1.000đ trở lên.' : v.min < v.value * 2 ? `Đơn tối thiểu phải từ ${money(v.value * 2)}, gấp đôi voucher.` : '',
  ship: () => ''
};
export const promoOn = (promos, k) => promos[k].on && !promoErr[k](promos[k]);
export const saleOf = (item, promos) => promoOn(promos, 'sale') && promos.sale.items.includes(item.id) ? promos.sale.off : 0;
export const priceOf = (item, promos) => { const off = saleOf(item, promos); return off ? cut(item.price, off) : item.price; };

// One seller's part of the cart: its goods, its programmes, its parcel. lines: [{ item, n }].
// extra: vouchers beyond the shop's own, [{ id, kind, value, min }]. pick: the buyer's choice, 'none', or nothing for the best one.
export function account(lines, promos, shipFee, extra = [], pick) {
  const sum = lines.reduce((t, l) => t + l.n * priceOf(l.item, promos), 0), full = lines.filter(l => !saleOf(l.item, promos)), pieces = full.reduce((t, l) => t + l.n, 0);
  const c = promoOn(promos, 'combo') && promos.combo, rate = !c || pieces < 2 ? 0 : pieces > 2 ? c.three : c.two;
  const next = c ? pieces === 1 ? c.two : pieces === 2 && c.three > c.two ? c.three : 0 : 0;
  const combo = Math.round(full.reduce((t, l) => t + l.n * l.item.price, 0) * rate / 1e5) * 1000, after = sum - combo;
  // One voucher a parcel. Equal savings go to the shop's own first, so a buyer's daily voucher or code is kept for later.
  const offers = [promoOn(promos, 'voucher') && { id: 'shop', kind: 'shop', value: promos.voucher.value, min: promos.voucher.min }, ...extra].filter(Boolean).map(v => ({ ...v, save: after >= v.min ? Math.min(v.value, after) : 0, need: Math.max(0, v.min - after) }));
  const best = offers.reduce((b, v) => v.save > (b?.save || 0) ? v : b, null), used = pick === 'none' ? null : offers.find(v => v.id === pick && v.save) || best, voucher = used?.save || 0;
  const wish = pick === 'none' ? null : offers.filter(v => v.need && v.value > voucher).sort((a, b) => a.need - b.need)[0];
  const free = promoOn(promos, 'ship') ? promos.ship.min : null, ship = free != null && after >= free ? 0 : shipFee;
  return { sum, rate, combo, next, offers, best: best?.id || null, voucher, voucherId: used?.id || null, voucherKind: used?.kind || null, tease: wish ? { value: wish.value, need: wish.need } : null, goods: after - voucher, free, need: free == null ? 0 : Math.max(0, free - after), ship, total: after - voucher + ship };
}
