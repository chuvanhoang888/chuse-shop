// The buyer's own place: orders and where they are, saved products, vouchers, sign-in.
import { S, $, acts, api, busy, byId, esc, field, flag, forms, load, main, money, nav, phoneOk, refresh, save, say, dayText } from './core.js';
import { dayKey, promoOn } from './price.js';
import { duck } from './art.js';
import { buyerCard, STATE, track } from './cart.js';
import { dateLine, toRate } from './after.js';
import { card, promoSay } from './shop.js';
import { tabs } from './sell.js';
import { check, pushOff } from './talk.js';
import { addCode, codeBox, codesFor } from './vouchers.js';
import { joinLikes, likedIds } from './likes.js';
import { joinPet } from './pet.js';
import { birthCard, forget } from './keep.js';

const TABS = [['', 'Tổng quan'], ['/don', 'Đơn hàng'], ['/yeu-thich', 'Yêu thích'], ['/voucher', 'Voucher']];
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const STAGES = [ // [address, label, which orders, picture]
  ['cho', 'Chờ nhận', o => o.state === 'new', 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'],
  ['goi', 'Đang gói', o => o.state === 'packing', 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9'],
  ['giao', 'Đang giao', o => o.state === 'shipping', 'M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20a2 2 0 100-4 2 2 0 000 4M18 20a2 2 0 100-4 2 2 0 000 4'],
  ['danh-gia', 'Cần đánh giá', toRate, 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z'],
  ['tra', 'Trả, hủy', o => o.ret || ['cancelled', 'returned'].includes(o.state), 'M4 9h11a5 5 0 010 10H8M8 5L4 9l4 4']];
const ve = () => new URLSearchParams(location.search).get('ve');
const here = () => location.pathname + location.search;
const seller = () => S.hasShop || S.settings.openShops;

async function myOrders() { // the account's orders, then those placed on this device without one
  const mine = S.me ? (await api('GET', 'bought')).orders : [], known = new Set(mine.map(o => o.grp));
  const rest = await Promise.all(load('orders', []).filter(g => !known.has(g)).slice(0, 10).map(g => api('GET', 'orders/' + g).then(d => d.orders, e => { if (e.status === 404) return []; throw e; })));
  return [...mine, ...rest.flat()].sort((a, b) => b.created - a.created);
}
const vouchers = () => S.me && S.wallet ? S.wallet.vouchers : [];
const unclaimed = () => S.settings.daily && !S.wallet?.today;
const frame = (sub, body) => { mode = 'login'; main.innerHTML = `<header class="shopBar meBar"><span class="face" aria-hidden="true">${esc((S.me?.name || 'B')[0].toUpperCase())}</span><div><h1>${S.me ? esc(S.me.name) : 'Chào bạn'}</h1><p>${S.me ? esc(S.me.phone) : 'Đăng nhập để giữ đơn và món đã lưu.'}</p></div>${S.me ? '' : '<a class="pill" href="/tai-khoan?ve=/tai-khoan">Đăng nhập</a>'}</header>${tabs(TABS, '/tai-khoan', sub)}${body}`; $('.sellNav').setAttribute('aria-label', 'Mục của tui'); };
const oops = e => `<p class="err" role="alert">${esc(e.message)}</p><button class="pill" data-act="redraw">Thử lại</button>`;
const blank = (text, href, go) => `<div class="empty">${duck('seek')}<p>${text}</p><a class="pill dark" href="${href}">${go}</a></div>`;

export function accountPage(sub) {
  if (ve() && !S.me) { main.innerHTML = `<section class="band"><div class="authWrap">${authHtml()}</div></section>`; return; }
  return ({ '/don': ordersPage, '/yeu-thich': likesPage, '/voucher': voucherPage }[sub] || hub)();
}
async function hub() {
  const at = here(), n = likedIds().length, v = vouchers().length;
  const tile = (href, name, note, count) => `<li><a href="${href}"><b>${name}${count ? ` <span class="num">${count}</span>` : ''}</b><span>${note}</span></a></li>`;
  frame('', `<section class="band"><div class="bandHead"><h2>Đơn hàng</h2><a class="pill" href="/tai-khoan/don">Xem tất cả</a></div>
      <ul class="stages">${STAGES.map(([k, t, , d]) => `<li><a href="/tai-khoan/don?loc=${k}">${svg(d)}<span>${t}</span><b class="need" data-stage="${k}" hidden></b></a></li>`).join('')}</ul><div id="going"></div></section>
    <section class="band"><ul class="meTiles">${tile('/tai-khoan/yeu-thich', 'Yêu thích', n ? `${n} món đã lưu` : 'Bấm trái tim ở món bạn thích')}${tile('/tai-khoan/voucher', 'Voucher', v ? `${v} voucher dùng được` : unclaimed() ? 'Hôm nay chưa nhận voucher' : 'Voucher của Chuse và các shop')}
      ${tile('/tin-nhan', 'Tin nhắn', 'Hỏi shop về món hàng, đơn hàng')}${tile('/thong-bao', 'Thông báo', 'Đơn, tin nhắn, trả hàng')}${seller() ? tile('/ban-hang', S.hasShop ? 'Shop của tui' : 'Mở shop bán hàng', S.hasShop ? 'Đăng hàng, xử lý đơn' : 'Đăng hàng lên Chuse', S.todo) : ''}${S.me?.role === 'admin' ? tile('/quan-tri', 'Quản trị Chuse', 'Shop, hàng, phí, cài đặt', S.desk) : ''}</ul>
      ${S.me ? `<div class="meEnd"><details class="pwBox"><summary>Đổi mật khẩu</summary><form id="passForm" class="stack" novalidate>${passBox('password', 'Mật khẩu đang dùng', 'current-password')}${passBox('next', 'Mật khẩu mới', 'new-password')}<button class="btn">Đổi mật khẩu</button></form></details><button class="pill" data-act="logout">Đăng xuất</button></div>` : ''}</section>`);
  let list; try { list = await myOrders(); } catch (e) { if (here() === at && $('#going')) $('#going').innerHTML = oops(e); return; }
  if (here() !== at || !$('#going')) return;
  for (const [k, , test] of STAGES) { const c = k === 'tra' ? list.filter(o => o.ret && ['ask', 'agreed', 'refused', 'chuse'].includes(o.ret.state)).length : list.filter(test).length, b = $(`[data-stage="${k}"]`); b.hidden = !c; b.textContent = c; }
  const live = list.filter(o => ['new', 'packing', 'shipping'].includes(o.state));
  $('#going').innerHTML = live.slice(0, 3).map(o => `<a class="order" href="/don/${o.grp}"><header><div><h3>Đơn ${o.code}</h3><p>${esc(o.shop)}, ${o.lines.reduce((n, l) => n + l.n, 0)} món, ${money(o.total)}</p></div><span class="state wait">${STATE[o.state]}</span></header>${track(o)}${dateLine(o)}</a>`).join('') || `<p class="hint">${list.length ? 'Không có đơn nào đang chờ giao.' : 'Chưa có đơn nào.'}</p>`;
}
async function ordersPage() {
  const at = here(), key = new URLSearchParams(location.search).get('loc'), on = STAGES.find(s => s[0] === key);
  frame('/don', '<section class="band orders"><h2 class="h1">Đơn hàng</h2><div id="mine"><p class="hint">Đang tải…</p></div></section>');
  let list; try { list = await myOrders(); } catch (e) { if (here() === at && $('#mine')) $('#mine').innerHTML = oops(e); return; }
  if (here() !== at || !$('#mine')) return;
  const chip = (href, t, n, cur) => `<a href="${href}" ${cur ? 'aria-current="true"' : ''}>${t}${n ? ` ${n}` : ''}</a>`, some = on ? list.filter(on[2]) : list;
  $('#mine').innerHTML = `<nav class="chips" aria-label="Lọc đơn">${chip('/tai-khoan/don', 'Tất cả', list.length, !on)}${STAGES.map(s => chip('/tai-khoan/don?loc=' + s[0], s[1], list.filter(s[2]).length, s === on)).join('')}</nav>${some.map(o => buyerCard(o, true)).join('') || blank(on ? 'Không có đơn nào ở mục này.' : 'Chưa có đơn nào.', on ? '/tai-khoan/don' : '/', on ? 'Xem tất cả đơn' : 'Xem đồ cho bé')}${S.me ? '' : '<p class="hint">Đây là đơn đặt trên máy này. Đăng nhập trước khi đặt thì xem được ở máy khác.</p>'}`;
  $('.chips [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
}
function likesPage() {
  const ids = likedIds(), list = ids.map(byId).filter(Boolean), gone = ids.length - list.length;
  frame('/yeu-thich', `<section class="band"><h2 class="h1">Yêu thích</h2>${gone ? `<p class="hint">${gone} món đã lưu hiện không bán.</p>` : ''}${list.length ? `<div class="grid four">${list.map(card).join('')}</div>` : blank('Chưa lưu món nào. Bấm trái tim ở món bạn thích để xem lại sau.', '/', 'Xem đồ cho bé')}${S.me || !list.length ? '' : '<p class="hint">Đang lưu trên máy này. Đăng nhập để giữ ở máy nào cũng xem được.</p>'}</section>`);
}
function voucherPage() {
  const ticket = (big, note, sub, href, go) => `<li class="ticket"><div><b>${big}</b><p>${note}</p><small>${sub}</small></div><a class="pill" href="${href}">${go}</a></li>`;
  const shops = Object.values(S.shops).flatMap(s => [...codesFor(s.id).map(c => ticket('Giảm ' + money(c.value), `Mã ${c.code}, đơn từ ${money(c.min)} hàng của ${esc(s.name)}`, c.till === dayKey() ? 'Hết hạn hôm nay' : `Dùng đến hết ${dayText(c.till)}`, '/shop/' + s.id, 'Dùng ngay')), ...['voucher', 'ship'].filter(k => promoOn(s.promos, k)).map(k => ticket(promoSay[k](s.promos[k]), `Hàng của ${esc(s.name)}`, 'Tự trừ khi đơn đủ mức', '/shop/' + s.id, 'Xem hàng'))]);
  frame('/voucher', `<section class="band"><h2 class="h1">Voucher</h2><p>Giỏ hàng tự chọn voucher lợi nhất. Muốn đổi thì bấm vào dòng voucher khi đặt hàng.</p>${codeBox('saveCodeForm')}
      ${unclaimed() ? `<div class="payBox"><b>Voucher hôm nay chưa nhận</b><p>${S.me ? 'Ghé mỗi ngày, voucher lớn dần.' : 'Đăng nhập để nhận và giữ voucher.'}</p><a class="pill dark" href="/sale">Nhận voucher</a></div>` : ''}
      ${birthCard(true)}<h3 class="part">Của tui</h3><ul class="tickets">${vouchers().map(v => ticket('Giảm ' + money(v.value), `${v.kind === 'gift' ? 'Quà sinh nhật bé, đơn' : 'Đơn'} từ ${money(v.min)} hàng của Chuse`, v.till === dayKey() ? 'Hết hạn hôm nay' : `Dùng đến hết ${dayText(v.till)}`, '/shop/chuse', 'Dùng ngay')).join('') || '<li class="hint">Chưa có voucher nào.</li>'}</ul>
      ${shops.length ? `<h3 class="part">Ưu đãi của shop</h3><ul class="tickets">${shops.join('')}</ul>` : ''}</section>`);
}

forms.saveCodeForm = (f, b) => f.code.value.trim() ? busy(b, async () => { try { const c = await addCode(f.code.value); voucherPage(); say(`Đã lưu mã giảm ${money(c.value)}`); } catch (e) { $('.err', f).textContent = e.message; f.code.focus(); } }) : f.code.focus();

/* ---------- Sign in ---------- */
let mode = 'login';
const passBox = (f, label, auto) => field(f, label, `<span class="pwEye"><input id="f-${f}" name="${f}" type="password" autocomplete="${auto}" maxlength="200"><button type="button" data-act="peek" aria-pressed="false" aria-label="Hiện mật khẩu">Hiện</button></span>`, auto === 'new-password' ? 'Ít nhất 8 ký tự.' : '');
acts.peek = b => { const x = b.previousElementSibling, on = x.type === 'password'; x.type = on ? 'text' : 'password'; b.textContent = on ? 'Ẩn' : 'Hiện'; b.setAttribute('aria-pressed', on); };
function authHtml() {
  return `<form id="${mode}Form" class="stack authBox" novalidate><h1>${mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</h1>${ve() && ve() !== '/tai-khoan' ? `<p>${mode === 'login' ? 'Đăng nhập' : 'Tạo'} xong sẽ quay lại trang đang xem.</p>` : '<p>Mua hàng không cần tài khoản. Có tài khoản thì giữ được voucher và xem đơn ở máy nào cũng được.</p>'}
      ${mode === 'login' ? '' : field('name', 'Tên của bạn', '<input id="f-name" name="name" maxlength="40" autocomplete="name">')}${field('phone', 'Số điện thoại', '<input id="f-phone" name="phone" type="tel" maxlength="16" autocomplete="username" placeholder="0901 234 567">')}${passBox('password', 'Mật khẩu', mode === 'login' ? 'current-password' : 'new-password')}
      <button class="btn">${mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button><button type="button" class="plainBtn" data-act="authMode">${mode === 'login' ? 'Chưa có tài khoản? Tạo mới' : 'Đã có tài khoản? Đăng nhập'}</button>${mode === 'login' ? `<small>Quên mật khẩu thì gọi Chuse${S.settings.phone ? ` số ${esc(S.settings.phone)}` : ''} để đặt lại.</small>` : ''}</form>`;
}
acts.authMode = () => { mode = mode === 'login' ? 'register' : 'login'; nav.draw(); $('.authBox input').focus(); };
async function entered(r) { S.me = r.me; await refresh(); await joinLikes(); await joinPet(); check(); const to = ve(); nav.go(to?.startsWith('/') && !to.startsWith('//') ? to : '/tai-khoan'); say(`Chào ${r.me.name}`); }
forms.loginForm = (f, b) => { const v = Object.fromEntries(new FormData(f)); if (!flag({ phone: !phoneOk(v.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.', password: !v.password && 'Nhập mật khẩu.' })) return busy(b, async () => entered(await api('POST', 'login', v))); };
forms.registerForm = (f, b) => { const v = Object.fromEntries(new FormData(f)); if (!flag({ name: v.name.trim().length < 2 && 'Nhập tên của bạn.', phone: !phoneOk(v.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.', password: v.password.length < 8 && 'Mật khẩu cần ít nhất 8 ký tự.' })) return busy(b, async () => entered(await api('POST', 'register', v))); };
forms.passForm = (f, b) => { const v = Object.fromEntries(new FormData(f)); if (!flag({ password: !v.password && 'Nhập mật khẩu đang dùng.', next: v.next.length < 8 && 'Mật khẩu cần ít nhất 8 ký tự.' })) return busy(b, async () => { await api('POST', 'password', v); nav.draw(); say('Đã đổi mật khẩu. Máy khác phải đăng nhập lại'); }); };
// The next person on this device must not see this account's orders or address.
acts.logout = b => busy(b, async () => { const own = new Set((await api('GET', 'bought').catch(() => ({ orders: [] }))).orders.map(o => o.grp)); await pushOff(); await api('POST', 'logout'); save('orders', load('orders', []).filter(g => !own.has(g))); save('to', {}); forget(); await refresh(); check(); nav.go('/tai-khoan'); });
