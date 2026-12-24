// Small reasons to look around and come back: clothes about to be too small, a birthday gift, a whole outfit, products seen before.
import { $, S, acts, api, busy, byId, esc, forms, hasSize, left, load, media, money, nav, price, priceHtml, promosOf, save, say, sheet, tint } from './core.js';
import { PALETTE, SIZE_INFO } from './art.js';
import { account, dayKey } from './price.js';
import { photoFor } from './rules.js';
import { fullShows, seenBy, stateIn } from './shows.js';
import { put, sync } from './cart.js';
import { growRate, kidsAll } from './kids.js';
import { pocketArt } from './feast.js';
import { sizeFor, st } from './shop.js';

const state = k => stateIn(S.settings, k, dayKey()), runs = k => state(k) === 'run';
const colorFor = (i, z) => i.colors.find(c => left(i, c, z) > 0);
const mini = (i, note, z) => { const c = z ? colorFor(i, z) : i.colors[0]; return `<a class="mini4" href="/sp/${i.id}${z ? `?mau=${c}&size=${z}` : ''}"><span class="thumb" style="background:${tint(i, c)}">${i.photos.length ? `<img class="garment" src="${media(i.photos[z ? photoFor(i, c) : 0])}" alt="" loading="lazy">` : ''}</span><b>${esc(i.name)}</b><span class="price">${priceHtml(i)}</span>${note ? `<small>${note}</small>` : ''}</a>`; };

/* ---------- Seen a moment ago, kept on this device ---------- */
let seen = load('seen', []); if (!Array.isArray(seen)) seen = [];
export const forget = () => save('seen', seen = []);
export function see(id) { if (runs('seen')) save('seen', seen = [id, ...seen.filter(x => x !== id)].slice(0, 20)); }
export function seenRow(but) {
  const list = runs('seen') ? seen.filter(id => id !== but).map(byId).filter(Boolean).slice(0, 10) : []; if (!list.length) return '';
  return `<section class="band seenRow"><div class="bandHead"><h2>Bạn vừa xem</h2><button class="plainBtn" data-act="forget">Xóa danh sách</button></div><div class="row4">${list.map(i => mini(i)).join('')}</div></section>`;
}
acts.forget = () => { forget(); document.querySelectorAll('.seenRow').forEach(x => x.remove()); say('Đã xóa danh sách vừa xem'); };

/* ---------- Clothes about to be too small ---------- */
const AHEAD = 4, LATER = 30, YEAR = 365 * 864e5; // months of notice, days a "later" lasts
let off = load('growOff', {});
function growing(k) { // only an estimate, from the last height the parent gave
  const z = sizeFor(k.h), rate = growRate(k.h), now = k.h + rate * Math.max(0, Date.now() - (k.at || Date.now())) / YEAR, months = Math.ceil((SIZE_INFO[z][1] + 1 - now) / rate * 12);
  return z < 130 && months <= AHEAD && !(off[k.id] > Date.now()) ? { k, z, next: z + 10, now: Math.round(now), months } : null;
}
export function growSoon() {
  const list = runs('grow') ? kidsAll().map(growing).filter(Boolean).slice(0, 2) : [];
  return `<div id="growSoon">${list.map(({ k, z, next, now, months }) => {
    const goods = S.items.filter(i => hasSize(i, next) && (!k.who || !i.kid || i.kid === k.who)).slice(0, 4);
    return `<section class="band soonBand"><div class="soonSay"><h2>${esc(k.name)} sắp lên size ${next}</h2><p>${months > 0 ? `${esc(k.name)} cao khoảng ${now} cm, chừng ${months} tháng nữa là chật size ${z}.` : `Lần đo trước ${esc(k.name)} cao ${k.h} cm, giờ chắc đã qua size ${next}.`} Ước tính thôi, đo lại cho chắc nhé.</p><div class="soonDo"><button class="pill dark" data-act="editKid" data-id="${k.id}">Đo lại cho ${esc(k.name)}</button><button class="plainBtn" data-act="growLater" data-id="${k.id}">Để sau</button></div></div>
      ${goods.length ? `<div class="row4">${goods.map(i => mini(i, `Còn size ${next}`, next)).join('')}</div>` : `<p class="hint">Hiện chưa có món nào còn size ${next}.</p>`}</section>`; }).join('')}</div>`;
}
export const drawSoon = () => { const box = $('#growSoon'); if (box) box.outerHTML = growSoon(); };
acts.growLater = b => { save('growOff', off = { ...off, [b.dataset.id]: Date.now() + LATER * 864e5 }); drawSoon(); say(`${LATER} ngày nữa tui nhắc lại`); };

/* ---------- The birthday gift ---------- */
const month = () => +dayKey().slice(5, 7);
export function birthCard(all) { // on the home page only when there is something to do; on the voucher page always
  const s = state('birth'), b = S.birth, show = fullShows(S.settings.shows).birth;   const gift = `voucher ${money(show.value)} cho đơn từ ${money(show.min)}`, forgetIt = b?.month && all ? ' <button class="plainBtn" data-act="birthDrop">Xóa tháng sinh</button>' : '';
  const box = (h, p, more) => `<section class="giftBand${all ? ' small' : ''}" id="gift"><span class="giftArt">${pocketArt}</span><div><h2>${h}</h2><p>${p}</p></div><div class="giftDo">${more}</div></section>`;
  if (!seenBy(s)) return all && b?.month ? box('Quà sinh nhật bé', `Chương trình đang đóng. Bạn đã lưu tháng ${b.month}.`, forgetIt) : '';
  if (s === 'rest') return all || b?.month === month() ? box('Quà sinh nhật bé', 'Đang tạm dừng. Voucher đã nhận vẫn dùng được.', forgetIt) : '';
  if (!S.me) return box('Tháng sinh nhật bé có quà', `Đăng nhập, cho Chuse biết tháng sinh của bé. Tới tháng đó nhận ${gift}.`, '<a class="pill dark" href="/tai-khoan?ve=/tai-khoan/voucher">Đăng nhập</a>');
  if (!b?.month) return box('Tháng sinh nhật bé có quà', `Tới tháng sinh, nhận ${gift}. Chuse chỉ lưu tháng, không lưu tên hay ngày sinh, xóa lúc nào cũng được. Nhà có nhiều bé thì chọn một bé.`, `<form id="birthForm" novalidate><select name="month" aria-label="Tháng sinh của bé"><option value="">Chọn tháng</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">Tháng ${i + 1}</option>`).join('')}</select><button class="btn">Lưu</button></form>`);
  if (b.month === month() && !b.given) return box('Mừng tháng sinh nhật bé', `Chuse tặng ${gift}, dùng trong 30 ngày.`, '<button class="btn" data-act="birthGift">Nhận quà</button>' + forgetIt);
  return all ? box('Quà sinh nhật bé', b.given ? 'Năm nay bạn nhận quà rồi. Năm sau ghé nữa nhé.' : `Quà mở vào tháng ${b.month}. Tới lúc đó Chuse báo cho bạn.`, forgetIt) : '';
}
const redraw = () => { const y = scrollY; nav.draw(); scrollTo(0, y); };
Object.assign(acts, {
  birthGift: b => busy(b, async () => { const r = await api('POST', 'birth/gift'); Object.assign(S, { birth: r.birth, wallet: r.wallet }); redraw(); say(`Đã có voucher ${money(r.value)}, giỏ hàng tự dùng`); }),
  birthDrop: b => busy(b, async () => { S.birth = (await api('POST', 'birth', { month: 0 })).birth; redraw(); say('Đã xóa tháng sinh'); })
});
forms.birthForm = (f, b) => { const m = +f.elements.month.value; if (!m) { say('Chọn tháng sinh của bé nhé'); return f.elements.month.focus(); } return busy(b, async () => { S.birth = (await api('POST', 'birth', { month: m })).birth; redraw(); say(S.birth.month === month() && !S.birth.given ? 'Đúng tháng này luôn, nhận quà nhé' : `Đã lưu. Tháng ${m} ghé nhận quà nhé`); }); };

/* ---------- A whole outfit, from the same shop so its discounts count ---------- */
const PAIR = { 'Áo': ['Quần', 'Váy'], 'Váy': ['Áo'], 'Quần': ['Áo'], 'Áo dài': ['Quần', 'Áo'], 'Đồ bộ': ['Áo'], 'Đồ ngủ': ['Đồ ngủ', 'Đồ bộ'] };
let out = new Set(), outOf = ''; // the pieces the buyer took out, and of which product
function mates(i, z) {
  const fit = S.items.filter(x => x.id !== i.id && x.shop === i.shop && hasSize(x, z) && (!x.kid || !i.kid || x.kid === i.kid));
  return (PAIR[i.cat] || []).map(c => fit.find(x => x.cat === c)).filter(Boolean).slice(0, 2);
}
export function outfit() {
  const box = $('#outfit'), i = byId(st.choice?.id); if (!box || !i) return; if (outOf !== i.id) { outOf = i.id; out = new Set(); }
  const z = st.choice.size || sizeFor(st.height), own = left(i, st.choice.color, z) > 0, list = runs('outfit') && own ? mates(i, z) : []; if (!list.length) { box.innerHTML = ''; return; }
  const all = [{ i, c: st.choice.color }, ...list.map(x => ({ i: x, c: colorFor(x, z) }))], on = all.filter(x => !out.has(x.i.id)), a = account(on.map(x => ({ item: x.i, n: 1 })), promosOf(i), 0), cut = a.sum - a.goods;
  box.innerHTML = `<section class="band outfit"><div><h2>Phối cả bộ, size ${z}</h2><p>Bỏ chọn món nào không cần.</p></div><div class="fitRow">${all.map(x => `<div class="fitOne"><button data-act="fitPick" data-id="${x.i.id}" aria-pressed="${!out.has(x.i.id)}" aria-label="${esc(x.i.name)}, màu ${PALETTE[x.c][0]}"><span class="thumb" style="background:${tint(x.i, x.c)}">${x.i.photos.length ? `<img class="garment" src="${media(x.i.photos[photoFor(x.i, x.c)])}" alt="" loading="lazy">` : ''}</span></button>${x.i === i ? `<b>${esc(x.i.name)}</b>` : `<a href="/sp/${x.i.id}?mau=${x.c}&size=${z}"><b>${esc(x.i.name)}</b></a>`}<small>${PALETTE[x.c][0]}, ${money(price(x.i))}</small></div>`).join('')}</div>
    <div class="fitSum"><p>${on.length} món</p><b>${money(a.goods)}</b>${cut > 0 ? `<s>${money(a.sum)}</s><small>Mua chung giảm ${money(cut)}</small>` : ''}<button class="btn" data-act="fitAdd" data-v="${z}" ${on.length ? '' : 'disabled'}>Thêm vào giỏ</button></div></section>`;
}
Object.assign(acts, {
  fitPick: b => { const id = b.dataset.id; out.has(id) ? out.delete(id) : out.add(id); outfit(); $(`[data-act=fitPick][data-id="${id}"]`)?.focus({ preventScroll: true }); },
  fitAdd: b => { const i = byId(st.choice.id), z = +b.dataset.v, list = [{ i, c: st.choice.color }, ...mates(i, z).map(x => ({ i: x, c: colorFor(x, z) }))].filter(x => !out.has(x.i.id)), n = list.filter(x => put({ id: x.i.id, color: x.c, size: z })).length;
    if (!n) return say('Trong giỏ đã có hết số còn lại của các món này'); sync(true); say(n < list.length ? `Đã thêm ${n} món, có món trong giỏ đã lấy hết hàng` : `Đã thêm ${n} món vào giỏ`); }
});
