// Cart, checkout, orders and the account page.
import { S, $, $$, acts, api, busy, byId, cartBox, closeBtn, esc, flag, forms, inputs, calm, left, load, main, media, money, nav, phoneOk, picIn, price, priceHtml, refresh, save, say, show, field, tint, when } from './core.js';
import { account } from './price.js';
import { PALETTE, basket, duck } from './art.js';
import { extras, forgetSpent, hooks, pickOf, placed, refused, vouRow } from './vouchers.js';
import { buyerAfter } from './after.js';
import { ASKED } from './rules.js';
import { PROVINCES, eta, isNear, prepOf, provinceOf, span } from './places.js';

let cart = load('cart', []);
const valid = () => cart.filter(l => { const i = byId(l.id); return i && i.colors.includes(l.color) && `${l.color}-${l.size}` in i.stock; });
const count = () => valid().reduce((n, l) => n + l.n, 0);
export function sync(bump) {
  save('cart', cart);
  $$('.count').forEach(b => { b.hidden = !count(); b.textContent = count(); if (bump && !calm.matches) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1)' }], 350); });
  if (cartBox.open) drawCart();
}
export function put(c) { // false when the cart already holds every piece left
  const same = cart.find(l => l.id === c.id && l.color === c.color && l.size === c.size), room = left(byId(c.id), c.color, c.size);
  if ((same?.n || 0) >= Math.min(room, 99)) return false;
  same ? same.n++ : cart.push({ id: c.id, color: c.color, size: c.size, n: 1 }); return true;
}
// "Buy now" keeps its one item in the address, so the cart stays as it was and a reload changes nothing.
function only() {
  const q = new URLSearchParams(location.search), m = location.pathname === '/dat-hang' && q.get('mua')?.match(/^(\w+)\.(\d+)\.(\d+)$/); if (!m) return null;
  const l = { id: m[1], color: +m[2], size: +m[3] }, i = byId(l.id), room = i ? left(i, l.color, l.size) : 0;
  return room ? [{ ...l, n: Math.min(room, 99, Math.max(1, Math.floor(+q.get('sl')) || 1)), room }] : [];
}
// One account per seller, priced by the same code the server uses.
function bill(list = valid()) {
  const lines = list.map(l => ({ ...l, line: l, item: byId(l.id) }));
  return [...new Set(lines.map(l => l.item.shop))].sort((a, b) => (b === 'chuse') - (a === 'chuse')).map(id => { const own = lines.filter(l => l.item.shop === id); return { id, name: S.shops[id].name, lines: own, ...account(own, S.shops[id].promos, S.settings.ship, extras(id), pickOf(id)) }; });
}
const buying = () => only() || valid(), onScreen = () => bill(cartBox.open ? valid() : buying());
hooks.part = id => onScreen().find(a => a.id === id);
hooks.paint = () => { if (cartBox.open) drawCart(); paintBill(); };
const saved = parts => parts.reduce((t, a) => t + a.combo + a.voucher + a.lines.reduce((n, l) => n + l.n * (l.item.price - price(l.item)), 0), 0);
const totals = parts => `<div class="total"><span>Tổng</span><b>${money(parts.reduce((n, a) => n + a.total, 0))}</b></div>${saved(parts) ? `<p class="saved">Bạn tiết kiệm ${money(saved(parts))}</p>` : ''}`;
const row = (t, v, c = '') => `<div class="sumRow ${c}"><span>${t}</span><b>${v}</b></div>`;
const sums = a => `${row('Tiền hàng', money(a.sum))}${a.combo ? row(`Mua nhiều giảm ${a.rate}%`, '-' + money(a.combo), 'minus') : ''}${a.voucher ? row('Voucher', '-' + money(a.voucher), 'minus') : ''}${row('Phí ship', a.ship ? money(a.ship) : 'Miễn phí')}`;
const short = l => left(l.item, l.color, l.size) < l.n;
function drawCart() {
  const parts = bill(), stuck = parts.some(a => a.lines.some(short));
  const line = l => { const i = l.item, at = cart.indexOf(l.line), room = left(i, l.color, l.size);
    return `<li><div class="thumb" style="background:${tint(i, l.color)}">${picIn(i, l.color)}</div><div><h3>${esc(i.name)}</h3><p>${PALETTE[l.color][0]}, size ${l.size}</p><b>${priceHtml(i)}</b>${room < l.n ? `<p class="err">${room ? `Chỉ còn ${room} cái` : 'Vừa hết hàng, bỏ ra nhé'}</p>` : ''}</div><div class="qty"><button data-act="less" data-i="${at}" aria-label="Bớt một ${esc(i.name)}">−</button><span>${l.n}</span><button data-act="more" data-i="${at}" ${l.n >= Math.min(room, 99) ? 'disabled' : ''} aria-label="Thêm một ${esc(i.name)}">+</button></div></li>`; };
  cartBox.innerHTML = closeBtn + '<h2>Giỏ hàng</h2>' + (parts.length ? `${parts.map(a => `<section class="parcel">${parts.length > 1 || a.id !== 'chuse' ? `<h3 class="seller">${esc(a.name)} gửi</h3>` : ''}<ul class="items">${a.lines.map(line).join('')}</ul>
      <div class="ship">${a.free ? `<span>${a.need > 0 ? `Thêm ${money(a.need)} nữa để được freeship` : 'Đã được freeship'}</span><div><i style="width:${Math.max(4, Math.min(100, (a.free - a.need) / a.free * 100))}%"></i></div>` : ''}${a.next ? `<span>Thêm một món không sale để giảm ${a.next}%</span>` : ''}</div>${vouRow(a)}${sums(a)}</section>`).join('')}
      ${totals(parts)}<button class="btn wide" data-act="checkout" ${stuck ? 'disabled' : ''}>${stuck ? 'Sửa món thiếu hàng trước' : 'Đặt hàng'}</button>`
    : `<div class="empty"><div class="lonely">${duck('seek')}${basket}</div><p>Giỏ đang trống. Dạo một vòng tìm đồ cho bé nhé.</p><a class="pill dark" href="/" data-act="close">Xem đồ cho bé</a></div>`);
}
Object.assign(acts, {
  cart: () => { drawCart(); cartBox.showModal(); },
  more: b => { cart[b.dataset.i].n++; sync(); }, less: b => { if (!--cart[b.dataset.i].n) cart.splice(b.dataset.i, 1); sync(); },
  checkout: () => { cartBox.close(); nav.go('/dat-hang'); }
});

/* ---------- Checkout: one page, pay on delivery ---------- */
const arrives = (a, area) => { const s = S.shops[a.id], prep = prepOf(a.lines.map(l => l.item)), mixed = prep && a.lines.some(l => !l.item.prep);
  return `Nhận khoảng <b>${span(eta(s.deliver, prep, isNear(s.area, area)))}</b>${mixed ? '. Có món đặt trước nên cả gói gửi cùng lúc. Cần gấp thì đặt riêng món có sẵn' : prep ? ', gồm thời gian shop đặt hàng về' : ''}`; };
const arriveAll = area => { for (const a of bill(buying())) show('#at-' + a.id, arrives(a, area)); show('#areaHint', area.trim().length > 3 && !provinceOf(area) ? 'Chưa nhận ra tỉnh này, tạm tính như giao tỉnh khác.' : ''); };
inputs.push(e => { if (e.target.form?.id === 'orderForm' && e.target.name === 'area') arriveAll(e.target.value); });
let grp = null; // the same id is sent again if the first answer was lost, so nobody orders twice
export function checkout() {
  const one = only(), to = { name: S.me?.name || '', phone: S.me?.phone || '', area: '', street: '', ...load('to', {}) };
  if (!buying().length) { main.innerHTML = `<section class="band"><h1>Đặt hàng</h1><p class="gap">${one ? 'Size này vừa hết hàng.' : 'Giỏ đang trống.'}</p><a class="pill dark" href="/">Xem đồ cho bé</a></section>`; return; }
  const box = (f, label, more) => field(f, label, `<input id="f-${f}" name="${f}" value="${esc(to[f])}" ${more}>`);
  main.innerHTML = `<div class="sell"><form id="orderForm" class="stack" novalidate><h1>Giao tới đâu?</h1>
      <div class="two">${box('name', 'Người nhận', 'maxlength="60" autocomplete="name"')}${box('phone', 'Số điện thoại', 'type="tel" maxlength="16" autocomplete="tel" placeholder="0901 234 567"')}</div>
      ${box('area', 'Tỉnh hoặc thành phố', 'maxlength="40" autocomplete="address-level1" list="places"')}<datalist id="places">${PROVINCES.map(p => `<option value="${p}">`).join('')}</datalist><p class="hint" id="areaHint"></p>${box('street', 'Địa chỉ', 'maxlength="160" autocomplete="street-address" placeholder="Số nhà, tên đường, phường xã"')}
      ${field('note', 'Lời nhắn cho shop, nếu có', '<input id="f-note" name="note" maxlength="200" placeholder="Giao giờ hành chính">')}
      <div class="vouRows" id="vouRows"></div><div class="payBox" id="payBox"></div>
      <div class="payBar"><button class="btn" id="payBtn"></button></div><small>Chuse chỉ dùng tên, số điện thoại và địa chỉ này để giao đơn, và đưa cho shop bán cùng bên giao hàng. <a href="/chinh-sach">Chính sách mua hàng</a></small></form>
      <aside class="keepBox" id="bill"></aside></div>`;
  paintBill();
}
// Redraws the numbers only, so what the buyer typed stays.
function paintBill() {
  const f = $('#orderForm'); if (!f) return; const parts = bill(buying()), one = only(), total = parts.reduce((n, a) => n + a.total, 0), before = f.dataset.total; if (!parts.length) return checkout();
  const qty = l => one ? `<span class="qty"><button type="button" data-act="buyLess" ${l.n < 2 ? 'disabled' : ''} aria-label="Bớt một">−</button><span>${l.n}</span><button type="button" data-act="buyMore" ${l.n >= Math.min(l.line.room, 99) ? 'disabled' : ''} aria-label="Thêm một">+</button></span>` : '';
  f.dataset.total = total;
  show('#vouRows', parts.map(a => vouRow(a, parts.length > 1)).join(''));
  show('#payBox', `<b>Trả tiền khi nhận hàng</b><p>Xem hàng xong mới trả ${money(total)} cho shipper.${parts.length > 1 ? ` ${parts.length} shop gửi riêng nên có ${parts.length} gói hàng.` : ''}</p>${saved(parts) ? `<p class="saved">Bạn tiết kiệm ${money(saved(parts))}</p>` : ''}`);
  $('#payBtn').textContent = `Đặt hàng, ${money(total)}`;
  show('#bill', `<h2>Đơn của bạn</h2>${parts.map(a => `<section>${parts.length > 1 ? `<h3>${esc(a.name)}</h3>` : ''}<ul class="mini3">${a.lines.map(l => `<li><span class="thumb" style="background:${tint(l.item, l.color)}">${picIn(l.item, l.color)}</span><span>${esc(l.item.name)}<small>${PALETTE[l.color][0]}, size ${l.size}, ${l.n} cái</small>${qty(l)}</span><b>${money(price(l.item) * l.n)}</b></li>`).join('')}</ul><p class="arrive" id="at-${a.id}">${arrives(a, f.area.value)}</p>${sums(a)}</section>`).join('')}${totals(parts)}${one ? '' : '<button class="plainBtn" data-act="cart">Sửa giỏ hàng</button>'}`);
  if (before && +before !== total && !calm.matches) [$('#payBtn'), $('#bill .total b')].forEach(x => x.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], 320));
}
const buyMove = d => () => { const q = new URLSearchParams(location.search); q.set('sl', only()[0].n + d); history.replaceState(null, '', '/dat-hang?' + q); paintBill(); };
acts.buyMore = buyMove(1); acts.buyLess = buyMove(-1);
forms.orderForm = (f, b) => {
  const v = Object.fromEntries(new FormData(f)); save('to', { name: v.name, phone: v.phone, area: v.area, street: v.street });
  if (flag({ name: v.name.trim().length < 2 && 'Nhập tên người nhận.', phone: !phoneOk(v.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.', area: v.area.trim().length < 2 && 'Nhập tỉnh hoặc thành phố.', street: v.street.trim().length < 5 && 'Nhập số nhà, tên đường, phường xã.' })) return;
  return busy(b, async () => {
    grp ||= crypto.randomUUID(); const one = only(), list = buying(), parts = bill(list);
    try {
      const r = await api('POST', 'orders', { grp, ...v, expected: +f.dataset.total, picks: Object.fromEntries(parts.map(a => [a.id, a.voucherId || 'none'])), lines: list.map(({ id, color, size, n }) => ({ id, color, size, n })) });
      save('orders', [r.grp, ...load('orders', []).filter(g => g !== r.grp)].slice(0, 50)); grp = null; placed(parts); if (!one) cart = []; sync(); await refresh().catch(() => {}); nav.go('/don/' + r.grp); say('Đã đặt hàng', `<span class="cheer solo">${duck('happy')}</span>`);
    } catch (e) {
      if (e.status) grp = null; // refused, not lost: the next try is a new order
      if (e.data.code === 'voucher') { refused(e.data.shop, e.data.drop); await refresh(); paintBill(); }
      else if (e.data.code) { await refresh(); sync(); nav.draw(); if (e.data.code === 'stock' && !one) acts.cart(); }
      throw e;
    }
  });
};

/* ---------- Orders ---------- */
export const STATE = { new: 'Chờ shop nhận', packing: 'Đang gói hàng', shipping: 'Đang giao', done: 'Đã giao', cancelled: 'Đã hủy', returned: 'Hoàn về shop' };
const STEPS = ['new', 'packing', 'shipping', 'done'];
export const orderLines = o => `<ul class="mini3">${o.lines.map(l => `<li><span class="thumb">${l.photo ? `<img class="garment" src="${media(l.photo)}" alt="" loading="lazy">` : ''}</span><span>${esc(l.name)}<small>${PALETTE[l.color][0]}, size ${l.size}, ${l.n} cái</small></span><b>${money(l.price * l.n)}</b></li>`).join('')}</ul>`;
export const track = o => `<ol class="track">${STEPS.map((s, i) => `<li class="${i <= STEPS.indexOf(o.state) ? 'on' : ''}">${STATE[s]}</li>`).join('')}</ol>`;
const orderCard = (o, more = '') => `<article class="order"><header><div><h2>Đơn ${o.code}</h2><p>${esc(o.shop)}, đặt lúc ${when(o.created)}</p></div><span class="state ${o.state === 'done' ? 'live' : ['cancelled', 'returned'].includes(o.state) ? 'back' : 'wait'}">${STATE[o.state]}</span></header>
    ${STEPS.includes(o.state) ? track(o) : o.reason ? `<p>${o.reason === 'Khách hủy' ? 'Bạn đã hủy đơn này.' : o.reason === ASKED ? 'Đơn đã hủy theo yêu cầu của bạn.' : 'Lý do: ' + esc(o.reason)}</p>` : ''}
    ${orderLines(o)}${o.cut ? row('Giảm giá', '-' + money(o.cut), 'minus') : ''}${row('Phí ship', o.ship ? money(o.ship) : 'Miễn phí')}<div class="total"><span>${o.state === 'cancelled' ? 'Không phải trả' : o.state === 'done' ? 'Đã trả' : o.state === 'returned' ? 'Tổng đơn' : 'Trả khi nhận'}</span><b>${money(o.total)}</b></div>${more}</article>`;
export const buyerCard = (o, inList) => { const id = o.grp, a = buyerAfter(o, id); return orderCard(o, `${a.box}<div class="doing">${a.does}${o.state === 'new' ? `<button data-act="cancelOrder" data-id="${o.id}" data-v="${esc(id)}">Hủy đơn</button>` : ''}${['done', 'cancelled'].includes(o.state) && byId(o.lines[0].item_id) ? `<a href="/sp/${o.lines[0].item_id}">Mua lại</a>` : ''}${o.shop_phone ? `<a href="tel:${esc(o.shop_phone)}">Gọi shop</a>` : ''}<a href="/tin-nhan/${o.shop_id}">Nhắn shop</a>${inList ? `<a href="/don/${esc(id)}">Xem đơn</a>` : ''}</div>`); };
export async function orderPage(id) {
  main.innerHTML = '<p class="loading">Đang tải đơn…</p>';
  let d; try { d = await api('GET', 'orders/' + encodeURIComponent(id)); } catch (e) { main.innerHTML = `<section class="band"><h1>${esc(e.message)}</h1><a class="pill dark gap" href="/tai-khoan/don">Đơn của tui</a></section>`; return; }
  if (location.pathname !== '/don/' + id) return;
  paintOrder(d.orders); follow(id, mark(d.orders));
}
// While the page is open it looks again on its own, so nobody has to reload to see the order move.
const mark = list => list.map(o => o.state + o.ask + (o.ret?.state || '')).join();
let watching;
function follow(id, was) {
  clearTimeout(watching); watching = setTimeout(async () => {
    if (location.pathname !== '/don/' + id) return;
    if (!document.hidden && !$('dialog[open]')) try {
      const { orders } = await api('GET', 'orders/' + encodeURIComponent(id)), now = mark(orders); if (location.pathname !== '/don/' + id) return;
      if (now !== was && !$('dialog[open]')) { const y = scrollY; paintOrder(orders); scrollTo(0, y); say(orders.length > 1 ? 'Đơn vừa có tin mới' : STATE[orders[0].state]); was = now; }
    } catch { /* looks again next time */ }
    follow(id, was);
  }, 20000);
}
function paintOrder(orders) {
  sure = null; // the buttons are new, so a half-pressed "cancel" starts over
  const o = orders[0], all = (...s) => orders.every(x => s.includes(x.state)), over = all('cancelled', 'returned', 'done');
  const title = all('new') ? `Đặt hàng xong, cảm ơn ${esc(o.name)}` : all('cancelled') ? 'Đơn đã hủy' : all('done') ? 'Đơn đã giao xong' : 'Đơn của bạn';
  main.innerHTML = `<section class="band orders"><h1>${title}</h1>${over ? '' : `<p>Giao tới ${esc(o.street)}, ${esc(o.area)}. Shop gọi số ${esc(o.phone)} khi cần.</p>`}${orders.map(o => buyerCard(o)).join('')}<a class="pill gap" href="/tai-khoan/don">Tất cả đơn của tui</a><p class="hint">Giữ link trang này để xem lại đơn. Ai có link cũng xem được, đừng gửi cho người lạ.</p></section>`;
}
let sure = null;
acts.cancelOrder = b => { const id = b.dataset.id; if (sure !== id) { sure = id; b.textContent = 'Hủy thật?'; b.classList.add('sure'); return; } sure = null; return busy(b, async () => { await api('POST', `orders/${b.dataset.v}/cancel`, { id }); forgetSpent(); await refresh(); nav.badges(); await nav.draw(); say('Đã hủy đơn'); }); };
