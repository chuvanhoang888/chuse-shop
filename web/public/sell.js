// The seller centre. A shop owner opens it at /ban-hang; admins run Chuse's own goods with the same pages at /quan-tri.
import { S, $, acts, amount, api, busy, closeBtn, dayText, digits, esc, feeText, field, fine, flag, forms, inputs, load, main, media, money, nav, phoneOk, plain, refocus, refresh, save, say, sendFile, sheet, show, when } from './core.js';
import { SIZES, TYPES, cut, dayKey, fullPromos, promoErr, promoOn } from './price.js';
import { risks } from './risk.js';
import { cutOut, packed } from './cutout.js';
import { ASKED, HANDOVER, PHOTOS, PREP, STRIKES, TRANSIT, isCut } from './rules.js';
import { PROVINCES, eta, provinceOf, span } from './places.js';
import { PALETTE } from './art.js';
import { KID } from './find.js';
import { STATE, orderLines } from './cart.js';
import { promoSay } from './shop.js';
import { chatPage, fillPush, pushBox } from './talk.js';
import { asking, openRet, sellerAfter, sellerMoney, sellerReviews, strikesHtml } from './after.js';

export const B = { base: '/ban-hang', q: '', shop: null, items: [], shell: null, strikes: [], codes: [] }; // whose goods are on the bench
const STATUS = { wait: 'Chuse đang xem', live: 'Đang bán', off: 'Đang ẩn', back: 'Bị gỡ' };
const pieces = i => Object.values(i.stock).reduce((a, b) => a + b, 0);
const own = () => B.shop.id === 'chuse';
export const loadBench = async () => { const d = await api('GET', 'mine' + B.q); B.shop = d.shop; B.items = d.items; B.strikes = d.strikes; B.codes = d.codes; };
export const loading = () => { main.innerHTML = '<p class="loading">Đang tải…</p>'; };
export const failed = e => { main.innerHTML = `<section class="band"><h1>${esc(e.message)}</h1><button class="pill dark gap" data-act="again">Thử lại</button></section>`; };
acts.again = () => nav.draw();

/* ---------- Shell for shop owners ---------- */
const TABS = [['', 'Món đang bán'], ['/don', 'Đơn hàng'], ['/tin-nhan', 'Tin nhắn'], ['/danh-gia', 'Đánh giá'], ['/doanh-thu', 'Doanh thu'], ['/khuyen-mai', 'Khuyến mãi'], ['/giao-hang', 'Giao hàng'], ['/thong-tin', 'Thông tin shop']];
export const tabs = (list, base, sub, count = {}) => `<nav class="sellNav" aria-label="Mục quản lý">${list.map(([p, t]) => `<a href="${base}${p}" ${p === sub ? 'aria-current="page"' : ''}>${t}${count[p] ? ` <b class="num">${count[p]}</b>` : ''}</a>`).join('')}</nav>`;
const NOTE = { wait: ['Hồ sơ đang chờ Chuse duyệt', 'Đăng hàng trước được luôn. Hồ sơ duyệt xong là khách thấy.'], back: ['Hồ sơ cần sửa', ''], locked: ['Shop đang bị khóa', ''] };
const shell = (sub, body) => {
  const s = B.shop, n = NOTE[s.state];
  main.innerHTML = `<header class="shopBar"><span class="face" aria-hidden="true">${esc(s.name[0].toUpperCase())}</span><h1>${esc(s.name)}</h1>${s.state === 'ok' ? `<a class="pill" href="/shop/${s.id}">Xem gian hàng</a>` : ''}</header>${tabs(TABS, '/ban-hang', sub)}
    ${n ? `<section class="sentBox ${s.state}"><div><h2>${n[0]}</h2><p>${esc(s.reason || n[1])}</p></div>${s.state === 'back' ? '<a class="pill" href="/ban-hang/thong-tin">Sửa hồ sơ</a>' : ''}</section>` : ''}${strikesHtml(B.strikes)}<div class="pushTop">${pushBox()}</div>${body}`; fillPush();
};
export async function sellPage(sub) {
  if (!S.me) return nav.go('/tai-khoan?ve=/ban-hang', true);
  Object.assign(B, { base: '/ban-hang', q: '', shell });
  if (!S.hasShop) return openPage();
  if (B.shop?.id === 'chuse' || !B.shop) loading();
  const at = location.pathname; try { await loadBench(); } catch (e) { return failed(e); }
  if (location.pathname === at) (benchPages(sub) || infoPage)();
}
export const benchPages = sub => sub === '' || sub === '/hang' ? itemsPage : sub === '/don' ? ordersPage : sub.startsWith('/tin-nhan') ? () => chatPage(sub.slice(10), B.shell, '/tin-nhan') : sub === '/danh-gia' ? () => sellerReviews(B.shell, sub).catch(failed) : sub === '/doanh-thu' ? () => sellerMoney(B.shell, sub).catch(failed) : sub === '/khuyen-mai' ? promoPage : sub === '/giao-hang' ? deliverPage : sub === '/them' ? () => formPage(null) : sub.startsWith('/sua/') ? () => formPage(sub.slice(5)) : null;

/* ---------- Opening a shop, and changing its papers later ---------- */
let reg = null, docUp = 0;
const KINDS = { person: ['Cá nhân', 'Bán tại nhà, chưa đăng ký kinh doanh', 'Ảnh hai mặt căn cước'], house: ['Hộ kinh doanh', 'Có giấy đăng ký hộ kinh doanh', 'Giấy đăng ký hộ kinh doanh và căn cước chủ hộ'], firm: ['Công ty', 'Có giấy đăng ký doanh nghiệp', 'Giấy đăng ký doanh nghiệp'] };
const docsHtml = () => reg.docs.map((k, i) => `<div><img src="${media(k)}" alt="Giấy tờ ${i + 1}"><button type="button" class="x" data-act="dropDoc" data-i="${i}" aria-label="Bỏ giấy tờ ${i + 1}">×</button></div>`).join('') + (reg.docs.length < 8 ? `<label class="addShot"><b aria-hidden="true">+</b>${docUp ? 'Đang tải…' : 'Thêm ảnh'}<input id="f-docs" type="file" accept="image/*" multiple></label>` : '');
const regForm = (old) => `<form id="regForm" class="stack" novalidate>
    ${field('name', 'Tên shop', `<input id="f-name" name="name" maxlength="40" value="${esc(reg.name)}" placeholder="Tiệm Mây">`)}
    <fieldset class="types"><legend>Bạn bán với tư cách</legend>${Object.entries(KINDS).map(([k, [t, d]]) => `<label><input type="radio" name="type" value="${k}" ${reg.type === k ? 'checked' : ''}><span><b>${t}</b>${d}</span></label>`).join('')}</fieldset>
    <div class="two">${field('phone', 'Số điện thoại nhận đơn', `<input id="f-phone" name="phone" type="tel" maxlength="16" value="${esc(reg.phone)}">`)}${field('area', 'Tỉnh hoặc thành phố', `<input id="f-area" name="area" maxlength="40" value="${esc(reg.area)}">`)}</div>
    ${field('street', 'Địa chỉ lấy hàng', `<input id="f-street" name="street" maxlength="120" value="${esc(reg.street)}" placeholder="Số nhà, tên đường, phường xã">`)}
    <div class="fld" data-err="docs"><b>Giấy tờ: <span id="docWant">${KINDS[reg.type][2]}</span></b><div class="shots" id="docs">${docsHtml()}</div><small>Chỉ bạn và người duyệt của Chuse xem được ảnh này.</small><p class="err" id="e-docs"></p></div>
    <button class="btn">${old ? 'Lưu thông tin' : 'Gửi hồ sơ'}</button>${old ? '<small>Đổi tên, tư cách hoặc giấy tờ thì Chuse duyệt lại hồ sơ.</small>' : ''}</form>`;
function openPage() {
  if (!S.settings.openShops) { main.innerHTML = '<section class="shopTop"><h1>Chuse chưa nhận shop mới</h1><p>Phần bán cùng Chuse sẽ mở sau. Ghé lại nhé.</p></section>'; return; }
  reg ??= load('reg', { name: '', type: 'person', phone: S.me.phone, area: '', street: '', docs: [] });
  main.innerHTML = `<div class="sell"><div class="stack"><h1>Mở shop trên Chuse</h1><p>Phí ${feeText()} trên mỗi món giao thành công. Không phí mở shop, không phí tháng.</p>${regForm()}</div>
    <aside class="keepBox"><h2>Sau khi gửi</h2><ul class="docs"><li>Đăng hàng được ngay, không cần chờ.</li><li>Chuse xem hồ sơ rồi báo kết quả ngay trong trang này.</li><li>Hồ sơ được duyệt là hàng lên bán. Từ đó đăng món nào bán ngay món đó.</li></ul></aside></div>`;
}
function infoPage() {
  const s = B.shop; reg = { name: s.name, type: s.type, phone: s.phone, area: s.area, street: s.street, docs: [...s.docs] };
  B.shell('/thong-tin', `<div class="sell"><div class="stack"><h2>Thông tin shop</h2>${regForm(true)}</div></div>${catsHtml()}`);
}
const keepReg = () => { if (!S.hasShop) save('reg', reg); };
acts.dropDoc = b => { reg.docs.splice(b.dataset.i, 1); keepReg(); show('#docs', docsHtml()); };
forms.regForm = (f, b) => {
  if (docUp) return say('Chờ ảnh tải lên xong nhé');
  if (flag({ name: reg.name.trim().length < 3 && 'Tên shop cần ít nhất 3 chữ cái.', phone: !phoneOk(reg.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.', area: reg.area.trim().length < 2 && 'Nhập tỉnh hoặc thành phố.', street: reg.street.trim().length < 5 && 'Nhập số nhà, tên đường, phường xã.', docs: !reg.docs.length && 'Thêm ít nhất một ảnh giấy tờ.' })) return;
  return busy(b, async () => { const first = !S.hasShop; await api('POST', 'shop', reg); reg = null; localStorage.removeItem('chuse.reg'); await refresh(); nav.go('/ban-hang'); say(first ? 'Đã gửi hồ sơ. Đăng món đầu tiên nhé' : 'Đã lưu'); });
};

/* ---------- Shop categories ---------- */
export const catsHtml = () => `<section class="band cats"><div><h2>Danh mục của shop</h2><p>Chia hàng thành nhóm cho khách dễ tìm trong gian hàng.</p></div><div><ul>${B.shop.cats.map((c, i) => `<li><span>${esc(c)}</span><span>${B.items.filter(x => x.own === c).length} món</span><button data-act="dropCat" data-i="${i}">Xóa</button></li>`).join('')}</ul><form id="catForm"><input id="newCat" maxlength="30" aria-label="Tên danh mục mới" placeholder="Đồ đi biển"><button class="btn">Thêm</button></form></div></section>`;
const saveCats = async cats => { const r = await api('POST', 'cats' + B.q, { cats }); B.shop.cats = r.cats; await refresh(); nav.draw(); };
acts.dropCat = b => sure(b, 'Xóa thật?') && busy(b, () => saveCats(B.shop.cats.filter((_, i) => i !== +b.dataset.i)));
forms.catForm = (f, b) => { const v = $('#newCat').value.trim(); if (!v) return; if (B.shop.cats.some(c => plain(c) === plain(v))) return say('Danh mục này có rồi'); return busy(b, () => saveCats([...B.shop.cats, v])); };
export const sure = (b, t) => { if (b.classList.contains('sure')) return true; b.classList.add('sure'); b.textContent = t; return false; }; // second press does it

/* ---------- Goods ---------- */
let only = 'all', tune = null;
function itemsPage() {
  const list = B.items.filter(i => only === 'all' || i.status === only || (only === 'low' && pieces(i) < 3));
  const chip = (k, t, n) => n || k === 'all' ? `<button data-act="only" data-v="${k}" aria-pressed="${k === only}">${t} ${n}</button>` : '';
  B.shell(own() ? '/hang' : '', `<section class="band stockList"><div class="bandHead"><h2>${own() ? 'Hàng của Chuse' : 'Món của shop'}</h2><a class="btn" href="${B.base}/them">Đăng món mới</a></div>
    <div class="chips" role="group" aria-label="Lọc món">${chip('all', 'Tất cả', B.items.length)}${Object.entries(STATUS).map(([k, t]) => chip(k, t, B.items.filter(i => i.status === k).length)).join('')}${chip('low', 'Sắp hết', B.items.filter(i => pieces(i) < 3).length)}</div>
    <ul>${list.map(itemRow).join('') || `<li class="none"><p>${B.items.length ? 'Không có món nào ở mục này.' : 'Chưa có món nào. Đăng món đầu tiên, mất chừng hai phút.'}</p></li>`}</ul></section>${own() ? catsHtml() : ''}`);
}
const told = i => i.status === 'wait' ? 'Đã lưu. Chuse xem món này rồi mới bán' : i.status !== 'live' ? 'Đã lưu' : B.shop.state === 'ok' ? 'Đã lưu, khách thấy ngay' : 'Đã lưu. Hồ sơ duyệt xong là khách thấy';
const itemRow = i => `<li><span class="thumb" style="background:${PALETTE[i.colors[0]][3]}"><img class="garment" src="${media(i.photos[0])}" alt="" loading="lazy"></span>
    <div class="what"><h3>${esc(i.name)}</h3><p>${money(i.price)}, còn ${pieces(i)} cái${i.prep ? `, đặt trước ${i.prep} ngày` : ''}${i.video ? ', có video' : ''}</p>${i.status === 'back' ? `<p class="err">${esc(i.reason)}</p>` : ''}</div><span class="state ${i.status}">${STATUS[i.status]}</span>
    <div class="doing"><button data-act="tune" data-id="${i.id}" aria-expanded="${tune?.id === i.id}">Giá, kho</button><a href="${B.base}/sua/${i.id}">Sửa</a>${['live', 'off'].includes(i.status) ? `<button data-act="hide" data-id="${i.id}">${i.status === 'live' ? 'Ẩn' : 'Bán lại'}</button>` : ''}<button data-act="dropItem" data-id="${i.id}">Xóa</button></div>
    ${tune?.id === i.id ? `<form id="tuneForm" class="tune stack"><div class="fld" data-err="tprice"><label for="f-tprice">Giá bán</label><input id="f-tprice" inputmode="numeric" value="${amount(tune.price)}"><p class="err" id="e-tprice"></p></div>${stockGrid(i.colors, tune.stock, 't')}<button class="btn">Lưu giá và kho</button></form>` : ''}</li>`;
Object.assign(acts, {
  only: b => { only = b.dataset.v; itemsPage(); refocus(b); },
  tune: b => { const i = B.items.find(x => x.id === b.dataset.id); tune = tune?.id === i.id ? null : { id: i.id, price: i.price, stock: { ...i.stock }, was: { ...i.stock } }; itemsPage(); (tune ? $('#f-tprice') : $(`[data-act=tune][data-id="${i.id}"]`)).focus(); },
  hide: b => busy(b, async () => { const i = B.items.find(x => x.id === b.dataset.id), r = await api('PATCH', `items/${i.id}${B.q}`, { status: i.status === 'live' ? 'off' : 'live' }); Object.assign(i, r.item); refresh(); itemsPage(); say(i.status === 'live' ? 'Đã bán lại' : 'Đã ẩn, khách không thấy nữa'); }),
  dropItem: b => sure(b, 'Xóa thật?') && busy(b, async () => { await api('DELETE', `items/${b.dataset.id}${B.q}`); B.items = B.items.filter(x => x.id !== b.dataset.id); refresh(); itemsPage(); say('Đã xóa món'); })
});
forms.tuneForm = (f, b) => { if (!flag({ tprice: !(tune.price >= 10000 && tune.price <= 1e7) && 'Giá từ 10.000đ đến 10.000.000đ.' })) return busy(b, async () => { const r = await api('PATCH', `items/${tune.id}${B.q}`, { price: tune.price, stock: tune.stock, was: tune.was }); Object.assign(B.items.find(x => x.id === tune.id), r.item); tune = null; refresh(); itemsPage(); say(told(r.item)); }); };

// Pieces for every colour and size. An empty box means that size is not sold.
const stockGrid = (colors, stock, who) => colors.map(c => `<fieldset class="stockRow"><legend><i style="background:${PALETTE[c][1]}"></i>${PALETTE[c][0]}</legend>${SIZES.map(z => `<label>${z}<input inputmode="numeric" data-stock="${who}" data-k="${c}-${z}" value="${stock[`${c}-${z}`] ?? ''}" placeholder="–" aria-label="${PALETTE[c][0]}, size ${z}, số cái"></label>`).join('')}</fieldset>`).join('');

/* ---------- Posting and editing one item ---------- */
let d = null, up = []; // up: files still on their way
const EMPTY = { id: '', name: '', price: 0, cat: '', kid: '', own: '', note: '', fabric: '', wash: '', colors: [], photos: [], shades: {}, video: '', prep: 0, stock: {}, ok: false };
const draftKey = () => 'draft.' + B.shop.id, keep = () => { if (!d.id) save(draftKey(), d); };
const guess = n => { const p = ' ' + plain(n) + ' '; return / ao dai (?!tay)/.test(p) ? 'Áo dài' : / (vay|dam) /.test(p) ? 'Váy' : / (do ngu|pijama|pyjama) /.test(p) ? 'Đồ ngủ' : / (bo|set|yem) /.test(p) ? 'Đồ bộ' : / (quan|short|legging) /.test(p) ? 'Quần' : / (ao|khoac|hoodie|len) /.test(p) ? 'Áo' : ''; };
const sent = () => d.photos.length + up.filter(u => u.kind === 'photo').length;
const shotsHtml = () => d.photos.map((k, i) => `<div class="shot"><div style="background:${PALETTE[d.shades[k] ?? d.colors[0] ?? 4][3]}"><img src="${media(k)}" alt="Ảnh ${i + 1}">${i ? `<button type="button" data-act="cover" data-i="${i}">Làm bìa</button>` : '<span>Ảnh bìa</span>'}<button type="button" class="x" data-act="dropShot" data-i="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></div>${d.colors.length > 1 ? `<select data-shade="${k}" aria-label="Màu trong ảnh ${i + 1}"><option value="">Mọi màu</option>${d.colors.map(c => `<option value="${c}" ${d.shades[k] === c ? 'selected' : ''}>${PALETTE[c][0]}</option>`).join('')}</select>` : ''}${d.raws?.[k] ? `<button type="button" class="cutBtn" data-act="uncut" data-id="${k}">Ảnh gốc</button>` : isCut(k) ? '' : `<button type="button" class="cutBtn" data-act="cut" data-id="${k}">Tách nền</button>`}</div>`).join('') + up.filter(u => u.kind === 'photo').map(u => `<div class="going"><progress max="100" value="${u.pct}" data-up="${u.id}"></progress></div>`).join('') + (sent() < PHOTOS ? '<label class="addShot"><b aria-hidden="true">+</b>Thêm ảnh<input id="f-photos" type="file" accept="image/*" multiple></label>' : '');
const shadeSay = () => { const bare = d.colors.filter(c => !Object.values(d.shades).includes(c)).map(c => PALETTE[c][0]); return d.colors.length < 2 || !d.photos.length ? '' : bare.length ? `Chọn màu dưới mỗi ảnh, khách bấm màu nào hiện ảnh đó. Chưa có ảnh riêng: ${bare.join(', ')}.` : 'Màu nào cũng có ảnh riêng rồi.'; };
const drawShots = () => { show('#shots', shotsHtml()); show('#shadeSay', shadeSay()); };
const clipHtml = () => { const u = up.find(u => u.kind === 'video'); return u ? `<div class="clipUp"><b>Đang tải video</b><progress max="100" value="${u.pct}" data-up="${u.id}"></progress><small>Đừng đóng trang này.</small></div>` : d.video ? `<div class="clipOk"><video src="${media(d.video)}" controls muted playsinline preload="metadata"></video><button type="button" class="pill" data-act="dropClip">Bỏ video</button></div>` : '<label class="addShot wideShot"><b aria-hidden="true">+</b>Thêm video quay dọc<input id="f-video" type="file" accept="video/mp4,video/quicktime,video/webm"></label>'; };
const colorsHtml = () => PALETTE.map((p, i) => `<button type="button" data-act="ink" data-i="${i}" aria-pressed="${d.colors.includes(i)}"><i style="background:${p[1]}"></i>${p[0]}</button>`).join('');
const stockHtml = () => d.colors.length ? stockGrid(d.colors, d.stock, 'd') : '<p class="hint">Chọn màu trước, rồi ghi số cái cho từng size.</p>';
const getsHtml = () => own() ? '' : d.price ? `Shop nhận ${money(d.price - Math.round(d.price * S.settings.fee / 100))} mỗi cái, sau phí ${feeText()}` : `Phí Chuse ${feeText()}, tính khi giao xong`;
const previewHtml = () => `<h2>Khách sẽ thấy</h2><article class="card"><div class="pic" style="background:${PALETTE[d.colors[0] ?? 4][3]}">${d.photos[0] ? `<img class="garment" src="${media(d.photos[0])}" alt="">` : '<span class="noPic">Ảnh bìa hiện ở đây</span>'}</div><div class="cardText"><h3>${esc(d.name) || 'Tên món đồ'}</h3><p class="price">${money(d.price)}</p>${own() ? '' : `<p class="by">${esc(B.shop.name)}</p>`}</div></article>`;
// Said before sending, so nobody wonders why an item is not up yet.
const riskHtml = () => { const h = own() || !d.price ? [] : risks(d).hold; return d.status === 'back' ? '<p class="note">Món này từng bị gỡ, Chuse sẽ xem lại trước khi bán.</p>' : h.length ? `<div class="warn"><b>Món này Chuse phải xem trước khi bán</b><ul>${h.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''; };
const prepHtml = () => `<fieldset class="types two2"><legend>Nguồn hàng</legend>${[[0, 'Có sẵn', `Gửi trong ${HANDOVER} ngày`], [7, 'Đặt trước', 'Shop nhập về rồi mới gửi']].map(([v, t, s]) => `<label><input type="radio" name="src" data-src="${v}" ${!d.prep === !v ? 'checked' : ''}><span><b>${t}</b>${s}</span></label>`).join('')}</fieldset>${d.prep ? field('prep', 'Cần mấy ngày để có hàng', `<span class="unit"><input id="f-prep" data-prep inputmode="numeric" value="${d.prep}"><i>ngày</i></span>`, `Từ ${PREP.min} đến ${PREP.max} ngày. Ghi dư một chút, trễ thì đơn tự hủy và bị điểm phạt.`) : ''}`;
function formPage(id) {
  if (!d || d.id !== (id || '') || d.who !== B.shop.id) {
    const i = id && B.items.find(x => x.id === id); if (id && !i) return failed(new Error('Không tìm thấy món này.'));
    d = i ? structuredClone({ ...i, was: i.stock, ok: true }) : { ...structuredClone(EMPTY), ...load(draftKey(), {}) }; d.who = B.shop.id; up = [];
  }
  const sel = (f, list) => `<select id="f-${f}" data-f="${f}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === d[f] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`, input = (f, more) => `<input id="f-${f}" data-f="${f}" value="${esc(d[f])}" ${more}>`;
  B.shell(own() ? '/hang' : '', `<div class="sell"><form id="itemForm" class="stack" novalidate><h2>${id ? 'Sửa món' : 'Đăng món mới'}</h2>
      <div class="fld" data-err="photos"><b>Ảnh, tối đa ${PHOTOS}</b><div class="shots" id="shots">${shotsHtml()}</div><small>Ảnh tự cắt vuông và thu nhỏ. Chụp nơi đủ sáng, nền trơn. Nên có mặt trước, mặt sau, chất vải và ảnh bé mặc. Ảnh bìa tách nền nhìn gọn hơn, ảnh chất vải thì nên để nguyên.</small><p class="hint" id="shadeSay" aria-live="polite">${shadeSay()}</p><p class="err" id="e-photos"></p></div>
      <div class="fld"><b>Video, nếu có</b><div id="clip">${clipHtml()}</div><small>MP4 hoặc MOV, tối đa 60 MB, chừng 15–30 giây. Video sẽ vào phần Lướt video.</small></div>
      ${field('name', 'Tên món', input('name', 'maxlength="60" placeholder="Váy cổ sen hoa nhí"'))}
      <div class="two">${field('price', 'Giá bán', `<input id="f-price" data-f="price" inputmode="numeric" value="${amount(d.price)}" placeholder="159.000">`, `<span id="gets">${getsHtml()}</span>`)}${field('cat', 'Loại đồ', sel('cat', [['', 'Chọn loại'], ...TYPES.map(t => [t, t])]))}</div>
      ${field('kid', 'Dành cho', sel('kid', [['', 'Cả bé trai và bé gái'], ...Object.entries(KID)]))}
      <div class="fld" data-err="colors"><b>Màu đang có</b><div class="chips inks" id="inks">${colorsHtml()}</div><p class="err" id="e-colors"></p></div>
      <div class="fld" data-err="stock"><b>Số cái theo size</b><small>Bỏ trống size không bán. Size là chiều cao của bé tính bằng cm.</small><div id="stock">${stockHtml()}</div><p class="err" id="e-stock"></p></div>
      <div id="prepBox" class="stack">${prepHtml()}</div>
      ${field('note', 'Mô tả ngắn', `<textarea id="f-note" data-f="note" maxlength="240" rows="3" placeholder="Vải mềm, cổ rộng dễ mặc.">${esc(d.note)}</textarea>`)}
      <div class="two">${field('fabric', 'Chất liệu', input('fabric', 'maxlength="60" placeholder="100% cotton"'))}${field('wash', 'Cách giặt', input('wash', 'maxlength="60" placeholder="Giặt máy nước lạnh"'))}</div>
      ${B.shop.cats.length ? field('own', 'Danh mục của shop', sel('own', [['', 'Không xếp'], ...B.shop.cats.map(c => [c, c])])) : ''}
      <div class="fld" data-err="ok"><label class="agree"><input type="checkbox" id="f-ok" data-f="ok" ${d.ok ? 'checked' : ''}><span>Món này có giấy công bố hợp quy và nhãn hàng hóa đúng quy định.</span></label><p class="err" id="e-ok"></p></div>
      <div id="risk">${riskHtml()}</div><div class="sendRow"><button class="btn">${id ? 'Lưu' : 'Đăng bán'}</button><a class="pill" href="${B.base}${own() ? '/hang' : ''}">${id ? 'Bỏ sửa' : 'Để sau'}</a></div>${id && !own() ? '<small>Chỉ đổi giá hoặc kho thì dùng nút “Giá, kho” ở danh sách cho nhanh.</small>' : ''}</form>
      <aside id="preview">${previewHtml()}</aside></div>`);
}
const preview = () => { show('#preview', previewHtml()); show('#risk', riskHtml()); };
async function take(kind, files) { // keeps going when one file fails, and tells which
  const mine = d;
  for (const f of files) {
    const u = { id: Math.random().toString(36).slice(2), kind, pct: 0 }; up.push(u); const draw = () => { if (d !== mine) return; drawShots(); show('#clip', clipHtml()); preview(); }; draw();
    try { const k = await sendFile(kind, f, p => { u.pct = p; const bar = $(`[data-up="${u.id}"]`); if (bar) bar.value = p; }); kind === 'video' ? mine.video = k : mine.photos.push(k); fine('photos'); } catch (e) { say(e.message); }
    up = up.filter(x => x !== u); if (d === mine) keep(); draw();
  }
}
let trial = null; // the cut-out being looked at, not yet part of the item
function swap(old, now) { d.photos[d.photos.indexOf(old)] = now; if (old in d.shades) { d.shades[now] = d.shades[old]; delete d.shades[old]; } keep(); drawShots(); preview(); $(`.cutBtn[data-id="${now}"]`)?.focus({ preventScroll: true }); }
Object.assign(acts, {
  cut: b => busy(b, async () => { const mine = d, key = b.dataset.id, r = await cutOut(key); if (d !== mine || !d.photos.includes(key) || sheet.open || !b.isConnected && !$('#shots')) return; trial = { ...r, key, mine };
    sheet.className = 'sheet'; sheet.innerHTML = closeBtn + `<h2>Xem ảnh đã tách nền</h2><div class="cutPair"><figure><img src="${media(key)}" alt="Ảnh gốc"><figcaption>Ảnh gốc</figcaption></figure><figure><div id="cutNew" role="img" aria-label="Ảnh đã tách nền" style="background:${PALETTE[d.shades[key] ?? d.colors[0] ?? 4][3]}"></div><figcaption>Đã tách nền</figcaption></figure></div><p class="hint">${r.good ? 'Xem kỹ viền áo, ren và quai trước khi dùng.' : 'Đây là bản tách nhanh, hợp với nền trơn. Xem kỹ viền áo, thấy lẹm thì giữ ảnh gốc.'}</p><div class="sendRow"><button class="btn" data-act="useCut">Dùng ảnh này</button><button class="pill" data-act="close">Giữ ảnh gốc</button></div>`; $('#cutNew').append(r.c); sheet.showModal(); }),
  useCut: b => busy(b, async () => { const t = trial, k = await sendFile('photo', await packed(t.c), null, 'media', true); sheet.close(); if (d !== t.mine || !d.photos.includes(t.key)) return; (d.raws ??= {})[k] = t.key; swap(t.key, k); say('Đã tách nền'); }),
  uncut: b => { const k = b.dataset.id, raw = d.raws[k]; delete d.raws[k]; swap(k, raw); say('Đã trả lại ảnh gốc'); },
  dropShot: b => { delete d.shades[d.photos.splice(b.dataset.i, 1)[0]]; keep(); drawShots(); preview(); },
  cover: b => { d.photos.unshift(...d.photos.splice(b.dataset.i, 1)); keep(); drawShots(); preview(); },
  dropClip: () => { d.video = ''; keep(); show('#clip', clipHtml()); },
  ink: b => { const c = +b.dataset.i; if (d.colors.includes(c)) { d.colors = d.colors.filter(x => x !== c); for (const k in d.stock) if (k.startsWith(c + '-')) delete d.stock[k]; for (const k in d.shades) if (d.shades[k] === c) delete d.shades[k]; } else d.colors.push(c); fine('colors'); keep(); show('#inks', colorsHtml()); show('#stock', stockHtml()); drawShots(); preview(); refocus(b); }
});
forms.itemForm = (f, b) => {
  if (up.length) return say('Chờ ảnh và video tải lên xong nhé');
  if (flag({ photos: !d.photos.length && 'Thêm ít nhất một ảnh.', name: d.name.trim().length < 5 && 'Tên cần ít nhất 5 chữ cái.', price: !(d.price >= 10000 && d.price <= 1e7) && 'Giá từ 10.000đ đến 10.000.000đ.', cat: !d.cat && 'Chọn loại đồ.', colors: !d.colors.length && 'Chọn ít nhất một màu.', stock: d.colors.length && !Object.keys(d.stock).length && 'Ghi số cái cho ít nhất một size.', prep: d.prep && !(d.prep >= PREP.min && d.prep <= PREP.max) && `Từ ${PREP.min} đến ${PREP.max} ngày.`, ok: !d.ok && 'Cần có giấy công bố hợp quy mới đăng được.' })) return;
  return busy(b, async () => { const isNew = !d.id, { item } = await api('POST', 'items' + B.q, d); if (isNew) localStorage.removeItem('chuse.' + draftKey()); d = null; await refresh(); only = 'all'; nav.go(B.base + (own() ? '/hang' : '')); say(told(item)); });
};

/* ---------- Orders ---------- */
let oOnly = 'new', orders = [], refuse = null;
const NEXT = { new: ['packing', 'Nhận đơn'], packing: ['shipping', 'Đã giao cho shipper'], shipping: ['done', 'Khách đã nhận'] };
async function ordersPage() {
  B.shell('/don', '<p class="loading">Đang tải đơn…</p>'); const at = location.pathname;
  try { orders = (await api('GET', 'sold' + B.q)).orders; } catch (e) { return failed(e); }
  if (location.pathname !== at) return;
  if (orders.some(asking)) oOnly = 'ask'; else if (!orders.some(IN(oOnly))) oOnly = orders.some(o => o.state === 'new') ? 'new' : 'all'; drawOrders();
}
const IN = k => o => k === 'all' || (k === 'ask' ? asking(o) : k === 'ret' ? openRet(o) : o.state === k);
function drawOrders() {
  const list = orders.filter(IN(oOnly));
  B.shell('/don', `<section class="band orders"><div class="bandHead"><h2>Đơn hàng</h2><button class="pill" data-act="again">Tải lại</button></div><div class="chips" role="group" aria-label="Lọc đơn">${[['all', 'Tất cả'], ['ask', 'Khách xin hủy'], ['ret', 'Cần xử trả hàng'], ...Object.entries(STATE)].map(([k, t]) => [k, t, orders.filter(IN(k)).length]).filter(x => x[2] || x[0] === 'all').map(([k, t, n]) => `<button data-act="oOnly" data-v="${k}" aria-pressed="${k === oOnly}">${t} ${n}</button>`).join('')}</div>
    ${list.map(o => `<article class="order"><header><div><h3>Đơn ${o.code}</h3><p>${when(o.created)}</p></div><span class="state ${o.state === 'done' ? 'live' : ['cancelled', 'returned'].includes(o.state) ? 'back' : 'wait'}">${STATE[o.state]}</span></header>
      <p><b>${esc(o.name)}</b>, <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.street)}, ${esc(o.area)}</p>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}${o.reason ? `<p class="err">${esc(o.reason)}</p>` : ''}${orderLines(o)}${sellerAfter(o)}
      <div class="total"><span>Thu của khách</span><b>${money(o.total)}</b></div><small>Tiền hàng ${money(o.goods - o.cut)}, ship ${money(o.ship)}${o.fee ? `, phí Chuse ${money(o.fee)}` : ''}</small>
      ${refuse === o.id ? `<form id="refuseForm" class="stack" data-id="${o.id}">${field('why', 'Lý do hủy, khách sẽ thấy', '<input id="f-why" maxlength="200" placeholder="Hết size này, shop xin lỗi">', B.shop.id === 'chuse' ? '' : `Shop tự hủy bị ${STRIKES.cancel} điểm phạt. Khách nhờ hủy thì ghi “${ASKED}”.`)}<div class="sendRow"><button class="btn">Hủy đơn</button><button type="button" class="pill" data-act="refuse" data-id="${o.id}">Thôi</button></div></form>`
        : NEXT[o.state] && !asking(o) ? `<div class="doing"><button class="ok" data-act="move" data-id="${o.id}" data-v="${NEXT[o.state][0]}">${NEXT[o.state][1]}</button>${o.state === 'shipping' ? `<button data-act="move" data-id="${o.id}" data-v="returned">Khách không nhận</button>` : `<button data-act="refuse" data-id="${o.id}">Hủy đơn</button>`}</div>` : ''}</article>`).join('') || '<p class="gap">Chưa có đơn nào ở mục này.</p>'}</section>`);
}
const moved = async (id, state, reason) => { try { Object.assign(orders.find(o => o.id === id), await api('POST', `sold/${id}${B.q}`, { state, reason })); refuse = null; refresh().then(nav.badges); drawOrders(); say(`Đơn chuyển sang: ${STATE[state]}`); } catch (e) { if (e.status === 409) ordersPage(); throw e; } };
Object.assign(acts, {
  oOnly: b => { oOnly = b.dataset.v; drawOrders(); refocus(b); },
  move: b => (b.dataset.v !== 'returned' || sure(b, 'Hàng về lại kho?')) && busy(b, () => moved(b.dataset.id, b.dataset.v)),
  refuse: b => { refuse = refuse === b.dataset.id ? null : b.dataset.id; drawOrders(); $('#f-why')?.focus(); }
});
forms.refuseForm = (f, b) => { const why = $('#f-why').value.trim(); if (!flag({ why: why.length < 5 && 'Ghi lý do để khách biết.' })) return busy(b, () => moved(f.dataset.id, 'cancelled', why)); };

/* ---------- Days on the road ---------- */
const dayIn = () => ({ near: [0, 1].map(k => +$(`[data-day=near${k}]`).value), far: [0, 1].map(k => +$(`[data-day=far${k}]`).value) }), dayBad = ([a, b]) => !(a >= 1 && b >= 1 && a <= TRANSIT && b <= TRANSIT) ? `Số ngày từ 1 đến ${TRANSIT}.` : a > b ? 'Số đầu phải nhỏ hơn hoặc bằng số sau.' : '';
const deliverSay = (v = dayIn()) => dayBad(v.near) || dayBad(v.far) ? '' : `Khách đặt món có sẵn hôm nay sẽ thấy: cùng tỉnh <b>${span(eta(v, 0, true))}</b>, tỉnh khác <b>${span(eta(v, 0, false))}</b>. Đã cộng thời gian gói hàng.`;
function deliverPage() {
  const s = B.shop, v = s.deliver, from = provinceOf(s.area), two = (k, label) => `<div class="fld" data-err="${k}"><b>${label}</b><div class="unit">${[0, 1].map(n => `<input inputmode="numeric" data-day="${k}${n}" value="${v[k][n]}" aria-label="${label}, ${n ? 'nhiều nhất' : 'ít nhất'}">`).join('<i>đến</i>')}<i>ngày</i></div><p class="err" id="e-${k}"></p></div>`;
  B.shell('/giao-hang', `<div class="sell"><form id="deliverForm" class="stack" novalidate><h2>Thời gian giao hàng</h2><p>Tính từ lúc đưa cho shipper tới lúc khách nhận.</p>
    ${own() ? field('from', 'Gửi hàng từ', `<select id="f-from"><option value="">Chọn tỉnh</option>${PROVINCES.map(p => `<option ${p === from ? 'selected' : ''}>${p}</option>`).join('')}</select>`) : `<p>Gửi từ <b>${esc(from || s.area)}</b>. <a href="/ban-hang/thong-tin">Đổi địa chỉ</a></p>${from ? '' : '<p class="note">Chuse chưa nhận ra tỉnh này nên tính mọi nơi là tỉnh khác. Sửa lại tên tỉnh nhé.</p>'}`}
    ${two('near', 'Khách cùng tỉnh')}${two('far', 'Khách tỉnh khác')}<p id="deliverSay" class="hint">${deliverSay(v)}</p><button class="btn">Lưu</button><small>Đơn đã đặt giữ nguyên ngày hẹn cũ. Món nào phải nhập về thì chọn “Đặt trước” khi đăng món đó.</small></form></div>`);
}
forms.deliverForm = (f, b) => { const v = dayIn(), area = $('#f-from')?.value; if (!flag({ from: area === '' && 'Chọn tỉnh gửi hàng.', near: dayBad(v.near), far: dayBad(v.far) })) return busy(b, async () => { Object.assign(B.shop, await api('POST', 'deliver' + B.q, { ...v, area })); await refresh(); deliverPage(); say('Đã lưu thời gian giao'); }); };

/* ---------- Programmes: every one is optional, and the shop pays for its own ---------- */
let pr = null, prOf = '';
const PROMO = { sale: ['Giảm giá món', 'Chọn món, mức giảm và ngày kết thúc'], combo: ['Mua nhiều giảm nhiều', 'Tính trên món không đang giảm giá'], voucher: ['Voucher của shop', 'Tự trừ khi đơn đủ mức'], ship: ['Freeship', 'Shop trả phí ship thay khách'] };
const nIn = (k, f, label, unit) => `<label>${label}<span class="unit"><input inputmode="numeric" data-p="${k}.${f}" value="${amount(pr[k][f]) || 0}"><i>${unit}</i></span></label>`;
const setHtml = { sale: () => `${nIn('sale', 'off', 'Giảm', '%')}<label>Đến hết ngày<input type="date" data-p="sale.till" min="${dayKey()}" value="${pr.sale.till}"></label><fieldset><legend>Món giảm giá</legend><div class="tick">${B.items.map(i => `<label><input type="checkbox" data-sale="${i.id}" ${pr.sale.items.includes(i.id) ? 'checked' : ''}><span>${esc(i.name)}, còn ${money(cut(i.price, pr.sale.off))}</span></label>`).join('') || '<p>Chưa có món nào.</p>'}</div></fieldset>`, combo: () => nIn('combo', 'two', 'Mua 2 món giảm', '%') + nIn('combo', 'three', 'Mua từ 3 món giảm', '%'), voucher: () => nIn('voucher', 'value', 'Giảm', 'đ') + nIn('voucher', 'min', 'Cho đơn từ', 'đ'), ship: () => nIn('ship', 'min', 'Cho đơn từ', 'đ') + '<small>Ghi 0 để freeship mọi đơn.</small>' };
const promoNote = k => pr[k].on ? promoOn(pr, k) ? `<b class="live">${promoSay[k](pr[k])}</b>` : `<span class="err">${promoErr[k](pr[k])}</span>` : 'Đang tắt';
function promoPage() {
  if (!pr || prOf !== B.shop.id) { pr = structuredClone(fullPromos(B.shop.promos)); prOf = B.shop.id; } drawPromos();
}
const deep = () => { const worst = [pr.combo.on ? Math.max(pr.combo.two, pr.combo.three) : 0, promoOn(pr, 'voucher') ? pr.voucher.value / Math.max(1, pr.voucher.min) * 100 : 0].reduce((a, b) => a + b, 0); return worst > 50 ? '<p class="note">Mua nhiều cộng voucher có thể giảm quá 50%. Luật khuyến mãi thường giới hạn 50%, xem lại nhé.</p>' : ''; };
function drawPromos() {
  B.shell('/khuyen-mai', `<section class="band promos"><div class="bandHead"><div><h2>Khuyến mãi</h2><p>${own() ? 'Chỉ áp cho hàng của Chuse.' : 'Bật cái nào dùng cái đó. Shop tự chịu phần giảm.'}</p></div></div><form id="promoForm"><ul id="promoList">${Object.entries(PROMO).map(([k, [t, s]]) => `<li><label class="switch"><input type="checkbox" role="switch" data-promo="${k}" ${pr[k].on ? 'checked' : ''}><i></i><span><b>${t}</b>${s}</span></label><p class="promoState" id="ps-${k}">${promoNote(k)}</p>${pr[k].on ? `<div class="promoSet">${setHtml[k]()}</div>` : ''}</li>`).join('')}</ul><div id="deep">${deep()}</div><button class="btn gap">Lưu khuyến mãi</button></form></section>${codesHtml()}`);
}
const codesHtml = () => `<section class="band"><h2>Mã giảm giá</h2><p>Khách nhập mã khi đặt hàng. Mỗi người dùng một lần. ${own() ? 'Chỉ áp cho hàng của Chuse.' : 'Shop tự chịu phần giảm.'}</p>
    ${B.codes.length ? `<ul class="codeList">${B.codes.map(c => { const over = !c.live ? 'Đã dừng' : c.till < dayKey() ? 'Hết hạn' : !c.rest ? 'Hết lượt' : ''; return `<li class="${over ? 'over' : ''}"><div><b>${c.code}</b><p>Giảm ${money(c.value)}, đơn từ ${money(c.min)}</p><small>Đã dùng ${c.total - c.rest} trên ${c.total}, đến hết ${dayText(c.till)}${c.shown ? '' : ', mã kín'}</small></div>${over ? `<span>${over}</span>` : `<button class="plainBtn" data-act="stopCode" data-id="${c.code}">Dừng mã</button>`}</li>`; }).join('')}</ul>` : ''}
    <form id="newCodeForm" class="stack" novalidate><h3>Tạo mã mới</h3><div class="two">${field('ncode', 'Mã', '<input id="f-ncode" maxlength="15" autocapitalize="characters" autocomplete="off" placeholder="BEXINH20">', '4 đến 15 chữ không dấu hoặc số.')}${field('nvalue', 'Giảm, đồng', '<input id="f-nvalue" inputmode="numeric" placeholder="20.000">')}</div><div class="two">${field('nmin', 'Cho đơn từ, đồng', '<input id="f-nmin" inputmode="numeric" placeholder="200.000">', 'Ít nhất gấp đôi mức giảm.')}${field('ntotal', 'Số lượt', '<input id="f-ntotal" inputmode="numeric" value="100">')}</div>${field('ntill', 'Dùng đến hết ngày', `<input id="f-ntill" type="date" min="${dayKey()}" value="${dayKey(30)}">`)}
      <label class="switch"><input type="checkbox" role="switch" id="f-nshown" checked><i></i><span><b>Hiện cho mọi khách</b>Tắt thì chỉ người biết mã mới dùng được.</span></label><button class="btn">Tạo mã</button></form></section>`;
forms.newCodeForm = (f, b) => { const v = k => $('#f-n' + k).value, code = v('code').toUpperCase().replace(/[\s-]/g, ''), value = digits(v('value')), min = digits(v('min')), total = digits(v('total')), bad = promoErr.voucher({ value, min });
  if (!flag({ ncode: !/^[A-Z0-9]{4,15}$/.test(code) && 'Mã gồm 4 đến 15 chữ không dấu hoặc số.', nvalue: value < 1000 && bad, nmin: value >= 1000 && bad, ntotal: !total && 'Ghi số lượt.', ntill: v('till') < dayKey() && 'Chọn từ hôm nay trở đi.' })) return busy(b, async () => { B.codes = (await api('POST', 'codes' + B.q, { code, value, min, total, till: v('till'), shown: $('#f-nshown').checked })).codes; await refresh(); drawPromos(); say(`Đã tạo mã ${code}`); }); };
acts.stopCode = b => { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Dừng thật?'; return; } return busy(b, async () => { B.codes = (await api('DELETE', `codes/${b.dataset.id}${B.q}`)).codes; await refresh(); drawPromos(); say('Đã dừng mã'); }); };
forms.promoForm = (f, b) => { for (const k in PROMO) if (pr[k].on && promoErr[k](pr[k])) { say(`${PROMO[k][0]}: ${promoErr[k](pr[k])}`); return $(`#ps-${k}`).scrollIntoView({ block: 'center' }); } return busy(b, async () => { const r = await api('POST', 'promos' + B.q, pr); B.shop.promos = r.promos; pr = null; await refresh(); promoPage(); say('Đã lưu, giá mới áp dụng ngay'); }); };

inputs.push(e => {
  const t = e.target, x = t.dataset;
  if (t.id === 'f-photos') { const n = PHOTOS - sent(), files = [...t.files]; if (files.length > n) say(`Chỉ thêm được ${n} ảnh nữa`); return take('photo', files.slice(0, n)); }
  if (x.shade) { if (t.value === '') delete d.shades[x.shade]; else d.shades[x.shade] = +t.value; keep(); return show('#shadeSay', shadeSay()); }
  if (t.id === 'f-video' && t.files[0]) return take('video', [t.files[0]]);
  if (t.id === 'f-docs') return (async () => { const mine = reg, files = [...t.files].slice(0, 8 - reg.docs.length); docUp++; show('#docs', docsHtml()); for (const f of files) try { mine.docs.push(await sendFile('doc', f)); fine('docs'); } catch (err) { say(err.message); } docUp--; if (reg === mine) { keepReg(); show('#docs', docsHtml()); } })();
  if (t.form?.id === 'regForm' && t.name) { reg[t.name] = t.value; keepReg(); if (t.name === 'type') show('#docWant', KINDS[reg.type][2]); }
  if (x.f) {
    if (x.f === 'price') { d.price = digits(t.value); t.value = amount(d.price); show('#gets', getsHtml()); } else d[x.f] = x.f === 'ok' ? t.checked : t.value;
    if (x.f === 'cat') d.catSet = true; if (x.f === 'name' && !d.catSet && !d.id && guess(d.name)) { $('#f-cat').value = d.cat = guess(d.name); fine('cat'); }
    keep(); preview();
  }
  if (x.src) { d.prep = +x.src; keep(); show('#prepBox', prepHtml()); $(`[data-src="${x.src}"]`).focus(); }
  if ('prep' in x) { t.value = t.value.replace(/\D/g, '').slice(0, 2); d.prep = +t.value || 1; keep(); }
  if (t.form?.id === 'deliverForm') { if (t.dataset.day) t.value = t.value.replace(/\D/g, '').slice(0, 2); show('#deliverSay', deliverSay()); }
  if (t.id === 'f-tprice') { tune.price = digits(t.value); t.value = amount(tune.price); }
  if (x.stock) { const s = x.stock === 'd' ? d.stock : tune.stock, v = t.value.replace(/\D/g, '').slice(0, 4); t.value = v; if (v === '') delete s[x.k]; else s[x.k] = +v; if (x.stock === 'd') { fine('stock'); keep(); } }
  if (['f-nvalue', 'f-nmin', 'f-ntotal'].includes(t.id)) t.value = amount(digits(t.value)); if (t.id === 'f-ncode') t.value = t.value.toUpperCase();
  if (x.promo) { const p = pr[x.promo]; p.on = t.checked; if (x.promo === 'sale' && p.on && (!p.till || p.till < dayKey())) p.till = dayKey(7); drawPromos(); $(`[data-promo=${x.promo}]`).focus(); }
  if (x.sale) { const s = pr.sale; s.items = t.checked ? [...s.items, x.sale] : s.items.filter(i => i !== x.sale); show('#ps-sale', promoNote('sale')); }
  if (x.p) { const [k, f] = x.p.split('.'); if (f === 'till') pr[k].till = t.value; else { pr[k][f] = digits(t.value); t.value = amount(pr[k][f]) || 0; } show('#ps-' + k, promoNote(k)); show('#deep', deep()); }
  const box = t.closest('.bad'); if (box) fine(box.dataset.err);
});
addEventListener('beforeunload', e => { if (up.length) e.preventDefault(); });
