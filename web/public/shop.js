// What buyers see: home, sale, product, a seller's front, videos and the pick-a-favourite game.
import { S, $, $$, acts, api, byId, busy, calm, closeBtn, dayText, esc, field, forms, hasSize, inputs, left, load, main, media, money, nav, off, pic, picIn, plain, price, priceHtml, promosOf, refocus, save, say, sheet, sizesOf, tint } from './core.js';
import { photoFor } from './rules.js';
import { DAILY, DAILY_MIN, TYPES, dayKey, promoOn } from './price.js';
import { REPORTS } from './risk.js';
import { PROVINCES, eta, isNear, provinceOf, span } from './places.js';
import { DRAWN, PALETTE, POLISH, SIZE_INFO, basket, bottleSvg, drawn, duck, handSvg } from './art.js';
import { put, sync } from './cart.js';
import { codesFor } from './vouchers.js';
import { KID, find, isFor } from './find.js';
import { kidNow, kidTall, kidsRow } from './kids.js';
import { heroDress, watchFall } from './feast.js';
import { drawTree, treeBand } from './tree.js';
import { drawGrow, giraffeBand, outings, parentCorner, playroom, wardrobe } from './play.js';
import { heart, heartBtn, isLiked, like } from './likes.js';
import { fillReviews, reviewsBox, scoreLine } from './after.js';

export const st = { height: load('height', 98), kid: '', fit: false, cost: '', cat: 'Tất cả', query: '', choice: null, view: 'p0', polish: 0, toShop: false, homeScroll: 0 };
const sizeFor = h => +Object.keys(SIZE_INFO).find(s => h <= SIZE_INFO[s][1]) || 130;
const pegs = '<i class="peg"></i><i class="peg r"></i>';
const badge = i => (off(i) ? `<span class="off">-${off(i)}%</span>` : '') + (i.prep ? '<span class="pre">Đặt trước</span>' : '');
// The province is remembered with the delivery address, so it is asked once.
function whenHtml(i) {
  const s = S.shops[i.shop], to = provinceOf(load('to', {}).area), days = near => span(eta(s.deliver, i.prep, near)), from = provinceOf(s.area);
  return `<label>Giao tới <select id="goTo"><option value="">Chọn tỉnh</option>${PROVINCES.map(p => `<option ${p === to ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    <p>${to ? `Nhận khoảng <b>${days(isNear(s.area, to))}</b>` : from ? `Nhận khoảng <b>${days(true)}</b> nếu ở ${from}, <b>${days(false)}</b> nếu ở tỉnh khác` : `Nhận khoảng <b>${days(false)}</b>`}</p>${i.prep ? `<p class="hint">Hàng đặt trước, shop cần ${i.prep} ngày chuẩn bị rồi mới gửi.</p>` : ''}`;
}
const now = img => img.replace('loading="lazy" decoding="async"', 'decoding="sync"'); // the first photos on a page: no empty frames
const lineUp = (items, draw, hung = '') => `<div class="line"><svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q50 70 100 2" vector-effect="non-scaling-stroke"/></svg>${hung}
    ${items.map((it, i) => { const t = (i + .5) / items.length; return `<div class="hang" style="--drop:${(4 * t * (1 - t)).toFixed(3)}">${draw(it, i)}</div>`; }).join('')}</div>`;
export const promoSay = {
  sale: s => `Giảm ${s.off}% cho ${s.items.length} món, đến hết ${s.till ? dayText(s.till) : 'ngày bạn chọn'}`,
  combo: c => c.three > c.two ? `Mua 2 giảm ${c.two}%, mua 3 giảm ${c.three}%` : `Mua từ 2 món giảm ${c.two}%`,
  voucher: v => `Giảm ${money(v.value)} cho đơn từ ${money(v.min)}`,
  ship: s => s.min ? `Freeship đơn từ ${money(s.min)}` : 'Freeship mọi đơn'
};
const offers = id => [...['combo', 'voucher', 'ship'].filter(k => promoOn(S.shops[id].promos, k)).map(k => promoSay[k](S.shops[id].promos[k])), ...codesFor(id).map(c => `Mã ${c.code}: giảm ${money(c.value)} đơn từ ${money(c.min)}`)];
const offersHtml = id => offers(id).length ? `<ul class="offers">${offers(id).map(o => `<li>${o}</li>`).join('')}</ul>` : '';
const ending = i => { const t = promosOf(i).sale.till; return t === dayKey() ? `hết sau <b class="clock" data-clock>${untilMidnight()}</b>` : `đến hết ${dayText(t)}`; };
export const untilMidnight = () => { const s = Math.floor((864e5 - (Date.now() + 7 * 36e5) % 864e5) / 1000); return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); };

let wanted = null; // the size asked for in a search, so cards speak of that one
export const card = i => {
  const s = wanted?.find(z => hasSize(i, z)) || sizeFor(st.height), ok = hasSize(i, s);
  return `<article class="card"><a href="/sp/${i.id}" data-id="${i.id}" class="pic" style="background:${tint(i)}">${pic(i)}${badge(i)}</a>${heartBtn(i, esc(i.name))}
      <div class="cardText"><h3><a href="/sp/${i.id}">${esc(i.name)}</a></h3><p class="price">${priceHtml(i)}</p>${i.shop === 'chuse' ? '' : `<p class="by">${esc(S.shops[i.shop].name)}</p>`}${scoreLine(i)}<p class="${ok ? 'fit' : 'nofit'}">${ok ? 'Còn' : 'Hết'} size ${s}</p>
      <button class="add" data-act="pick" data-id="${i.id}" aria-label="Chọn mua ${esc(i.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></article>`;
};
const dealCard = i => `<article class="deal"><a href="/sp/${i.id}" data-id="${i.id}" style="background:${tint(i)}">${pic(i)}${badge(i)}</a><h3><a href="/sp/${i.id}">${esc(i.name)}</a></h3><p class="price">${priceHtml(i)}</p><button class="btn" data-act="pick" data-id="${i.id}">Chọn size</button></article>`;
export const clips = () => S.items.filter(i => i.video);
const selling = id => !S.settings.off.includes(id);

/* ---------- Home ---------- */
const COSTS = { '': ['Mọi giá', 0, Infinity], duoi: ['Dưới 100.000đ', 0, 99999], giua: ['100.000 đến 200.000đ', 1e5, 2e5], tren: ['Trên 200.000đ', 200001, Infinity] };
const pickOne = (id, label, list, v) => `<select id="${id}" aria-label="${label}">${list.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const filters = () => `<div class="filters"><label class="switch"><input type="checkbox" role="switch" id="onlyFit" ${st.fit ? 'checked' : ''}><i></i><span>Chỉ đồ vừa bé</span></label>${pickOne('forKid', 'Đồ cho bé trai hay bé gái', [['', 'Bé trai và bé gái'], ...Object.entries(KID)], st.kid)}${pickOne('cost', 'Khoảng giá', Object.entries(COSTS).map(([k, c]) => [k, c[0]]), st.cost)}</div>`;
export function home() {
  const small = matchMedia('(max-width:700px)').matches, top = S.items.slice(0, small ? 3 : 6), sale = S.items.filter(off), vids = clips(), enough = S.items.length >= 3, f = heroDress();
  main.innerHTML = `
    <section class="hero ${f ? 'on-' + f.k : ''}">
      <svg class="clouds" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M90 250q0-46 52-44 22-44 76-26 60-12 62 40 0 30-32 30H118q-28 0-28 0zM820 130q2-34 42-32 22-36 66-16 52-8 52 34 0 22-26 22H842q-22 0-22-8zM620 330q0-30 34-28 18-26 52-12 42-6 42 26 0 18-20 18h-90q-18 0-18-4z"/></svg>
      ${f ? f.fall + f.show : ''}<div class="heroText"><h1>${f ? f.h : 'Quần áo vừa chiều cao của bé'}</h1><p>${f ? f.p + ' Kéo thước để xem đồ vừa size.' : 'Kéo thước dây tới chiều cao của bé. Chuse chọn sẵn size cho mọi món.'}</p></div>
      ${enough ? lineUp(top, i => `<a class="swing" data-swing href="/sp/${i.id}" data-id="${i.id}">${pegs}${now(pic(i))}<span class="tag">${money(price(i))}</span></a>`, f?.hang) : lineUp(DRAWN.slice(0, small ? 3 : 6), d => `<div class="swing" data-swing>${pegs}${drawn(d)}</div>`, f?.hang)}
    </section>
    <section class="tape" aria-label="Chọn chiều cao của bé">
      <div id="kidsRow">${kidsRow()}</div><div class="tapeInfo"><label for="h">${esc(kidNow()?.name || 'Bé')} cao</label> <output for="h" id="hOut"></output><p id="hNote"></p></div>
      <div class="ruler"><div class="marks" aria-hidden="true">${[80, 90, 100, 110, 120, 130].map(n => `<span style="left:${(n - 75) / 59 * 100}%">${n}</span>`).join('')}</div>
      <input id="h" type="range" min="75" max="134" value="${st.height}"></div>
    </section>
    ${treeBand(card, () => st.height)}${wardrobe()}${sale.length ? `<section class="saleStrip"><div><h2>Săn sale</h2><p>${sale.length} món đang giảm</p><a class="pill" href="/sale">Xem tất cả</a></div><div class="deals">${sale.slice(0, 3).map(dealCard).join('')}</div></section>` : ''}
    ${vids.length ? `<section class="band clips"><div class="bandHead"><h2>Lướt video, thấy thích thì mua</h2><button class="pill dark" data-act="feed">Mở toàn màn hình</button></div>
      <div class="strip">${vids.slice(0, 8).map((i, n) => `<button class="mini on" data-act="feed" data-i="${n}" aria-label="Xem video ${esc(i.name)}"><img src="${media(i.photos[0])}" alt="" loading="lazy"><span>${esc(i.name)}</span><b>${money(price(i))}</b></button>`).join('')}</div></section>` : ''}
    <section class="band" id="shop"><div class="bandHead"><h2 id="gridTitle"></h2><div class="chips" role="group" aria-label="Loại đồ">${['Tất cả', ...TYPES].map(c => `<button data-act="cat" data-v="${c}" aria-pressed="${c === st.cat}">${c}</button>`).join('')}</div></div>${filters()}<p class="found" id="found" aria-live="polite"></p><div class="grid" id="grid"></div></section>
    ${outings(card)}${playroom()}${giraffeBand(() => st.height)}${parentCorner()}
    ${S.settings.openShops && !S.hasShop ? `<section class="openShop"><div><h2>Shop bạn cũng bán đồ bé?</h2><p>Mở shop trong ba bước, tự đăng hàng. Phí ${S.settings.fee.toLocaleString('vi-VN')}% mỗi món bán được.</p></div><a class="pill dark" href="/ban-hang">Mở shop</a></section>` : ''}
    ${selling('nail') ? `<a class="nailBand" href="/nail"><div><h2>Nail &amp; Spa</h2><p>Một không gian khác của Chuse, sắp mở.</p><span>Vào xem trước</span></div>${handSvg()}</a>` : ''}`;
  measure(); watchFall();
}
export function measure() {
  const s = sizeFor(st.height), out = $('#hOut'); if (!out) return;
  out.textContent = st.height + ' cm'; const tag = $('.kidsRow [data-act=kid][aria-pressed=true] span'); if (tag) tag.lastChild.textContent = st.height + ' cm'; $('#hNote').textContent = `Size ${s}, khoảng ${SIZE_INFO[s][2]}`;
  $('#h').setAttribute('aria-valuetext', `${st.height} cm, size ${s}`);
  $('.hero').style.setProperty('--grow', (.8 + (st.height - 75) / 59 * .24).toFixed(3)); drawGrow(); drawTree(); grid();
}
export function grid() {
  const box = $('#grid'); if (!box) return;
  const s = sizeFor(st.height), q = st.query.trim(), [, low, high] = COSTS[st.cost], who = kidNow()?.name;
  let list = S.items.filter(i => (st.cat === 'Tất cả' || i.cat === st.cat) && isFor(i, st.kid) && price(i) >= low && price(i) <= high && (!st.fit || hasSize(i, s))), got = null;
  if (q) { got = find(list.map(i => ({ ...i, price0: price(i) })), q, i => S.shops[i.shop].name); list = got.list.map(i => byId(i.id)); wanted = got.sizes; } else { wanted = null; list.sort((a, b) => hasSize(b, s) - hasSize(a, s)); }
  $('#gridTitle').textContent = q ? got.near ? `Gần giống “${q}”` : `${list.length} kết quả cho “${q}”` : `Đồ cho ${who ? who + ', ' : 'bé '}cao ${st.height} cm`;
  $('#found').textContent = got?.said.length ? `Chuse hiểu là: ${got.said.join(', ')}.` : '';
  if (!list.length && S.items.length && !q && st.fit) { box.innerHTML = `<div class="empty"><p>Chưa có món nào còn size ${s} như bạn lọc.</p><button class="pill dark" data-act="reset">Bỏ lọc</button></div>`; return; }
  box.innerHTML = list.map(card).join('') || (S.items.length ? '<div class="empty"><p>Không tìm thấy món nào. Thử bớt chữ, hoặc xem lại tất cả.</p><button class="pill dark" data-act="reset">Xem tất cả</button></div>' : '<div class="empty"><p>Chuse đang chuẩn bị hàng. Ghé lại sau nhé.</p></div>');
  wanted = null;
}

/* ---------- Sale and the daily pocket ---------- */
let fresh = -1; // the pocket just opened: the duck pops out of it
export function salePage() {
  const list = S.items.filter(off), w = S.wallet, d = w?.run || 0, open = !w?.today;
  main.innerHTML = `<section class="saleHero"><div class="saleTop"><h1>Săn sale</h1><p>${list.length ? `${list.length} món đang giảm. Giá gạch là giá bán ngay trước đợt giảm.` : 'Hôm nay chưa có món nào giảm.'}</p></div></section>
    ${list.length ? `<section class="band"><div class="grid">${list.map(card).join('')}</div></section>` : ''}
    ${S.settings.daily ? `<section class="pockets"><div class="heroText"><h2>Lục túi áo, mỗi ngày một voucher</h2><p>Ghé liên tục thì voucher lớn dần. Bỏ một ngày thì bắt đầu lại từ đầu.</p></div>
      ${lineUp(DAILY.map((v, i) => [v, DRAWN[i % DRAWN.length]]), ([v, art], i) => { const c = i === fresh ? 'got fresh' : i < d ? 'got' : i === d && open ? 'today' : 'wait'; return `<button class="swing ${c}" data-swing data-act="pocket" ${c === 'today' ? '' : 'disabled'} aria-label="Ngày ${i + 1}, voucher ${money(v)}${i < d ? ', đã nhận' : ''}">${pegs}${drawn(art)}${i === fresh ? `<span class="peek"><span>${duck('happy')}<b>${v / 1000}k</b></span><i></i></span>` : ''}<span class="tag">${i < d ? 'Đã nhận' : v / 1000 + 'k'}</span></button>`; })}
      <p class="walletLine">${w?.vouchers.length ? `Bạn có ${w.vouchers.length} voucher, lớn nhất ${money(w.vouchers[0].value)}. Giỏ hàng tự dùng khi mua từ ${money(DAILY_MIN)} hàng của Chuse.` : `Dùng khi mua từ ${money(DAILY_MIN)} hàng của Chuse, trong 7 ngày.${S.me ? '' : ' Cần đăng nhập để giữ voucher.'}`}</p></section>` : ''}
    <section class="rules">${offers('chuse').map(o => `<div><h3>${o}</h3><p>Tính trên hàng của Chuse. Shop khác gửi hàng riêng.</p></div>`).join('')}</section>`;
}
acts.pocket = b => S.me ? busy(b, async () => {
  const at = S.wallet.run, r = await api('POST', 'voucher'); S.wallet = r.wallet;
  const y = scrollY; fresh = at; salePage(); fresh = -1; nav.sway(); scrollTo(0, y); say(`Trong túi có voucher ${money(r.value)}`);
}) : nav.go('/tai-khoan?ve=/sale');

/* ---------- Product ---------- */
const startChoice = i => { const s = sizeFor(st.height), sold = c => sizesOf(i).some(z => left(i, c, z)), cover = i.shades[i.photos[0]], c = (sold(cover) ? cover : undefined) ?? i.colors.find(c => left(i, c, s) > 0) ?? i.colors.find(sold) ?? i.colors[0]; return { id: i.id, color: c, size: left(i, c, s) > 0 ? s : null }; };
const fitNote = c => {
  const s = sizeFor(st.height);
  if (c.size === s) return `Vừa với bé cao ${st.height} cm.`;
  if (c.size) return c.size > s ? `Rộng hơn size ${s} của bé cao ${st.height} cm, để dành mặc sau.` : `Nhỏ hơn size ${s} của bé cao ${st.height} cm.`;
  if (left(byId(c.id), c.color, s) > 0) return `Chưa chọn size. Size ${s} vừa với bé cao ${st.height} cm.`;
  return `Size ${s} cho bé cao ${st.height} cm hiện không có. Chọn size lớn hơn để mặc lâu hơn.`;
};
const options = (i, c) => { const n = c.size && left(i, c.color, c.size); return `
    <fieldset><legend>Màu: <b>${PALETTE[c.color][0]}</b></legend><div class="swatches">${i.colors.map(k => `<button data-act="color" data-i="${k}" aria-pressed="${k === c.color}" aria-label="Màu ${PALETTE[k][0]}"><i style="background:${PALETTE[k][1]}"></i></button>`).join('')}</div></fieldset>
    <fieldset><legend>Size theo chiều cao: <b>${c.size ? SIZE_INFO[c.size][0] + '–' + SIZE_INFO[c.size][1] + ' cm' : 'chưa chọn'}</b></legend>
      <div class="sizes">${sizesOf(i).map(s => { const ok = left(i, c.color, s) > 0; return `<button data-act="size" data-s="${s}" aria-pressed="${s === c.size}" ${ok ? '' : 'disabled'}>${s}<small>${ok ? SIZE_INFO[s][2] : 'Hết'}</small></button>`; }).join('')}</div>
      <p class="hint">${fitNote(c)}${n && n < 4 ? ` Chỉ còn ${n} cái.` : ''}</p></fieldset>`; };
// Rough growth estimate: about 10 cm a year under 85 cm tall, about 6 cm a year after.
function lasting(i) {
  const h = st.height, rate = h < 85 ? 10 : 6, months = cm => Math.max(0, Math.round(cm / rate * 12)), span = 40;
  const rows = sizesOf(i).filter(s => hasSize(i, s) && SIZE_INFO[s][1] >= h).slice(0, 2).map(s => [s, months(SIZE_INFO[s][0] - h), months(SIZE_INFO[s][1] + 1 - h)]);
  return rows.length ? `<h2 class="later">Mặc được bao lâu</h2><div class="grow">${rows.map(([s, a, b]) => `<p><b>Size ${s}</b><span>${a ? `Vừa sau khoảng ${a} tháng nữa, mặc thêm ${b - a} tháng` : `Vừa ngay, mặc khoảng ${b} tháng`}</span><i style="margin-left:${Math.min(90, a / span * 100)}%;width:${Math.min(100 - Math.min(90, a / span * 100), (b - a) / span * 100)}%"></i></p>`).join('')}</div><p class="hint">Ước tính cho bé cao ${h} cm, lớn khoảng ${rate} cm mỗi năm. Mỗi bé lớn nhanh chậm khác nhau.</p>` : '';
}
export function detail(i, params) {
  if (st.choice?.id !== i.id) { st.choice = startChoice(i); st.view = 'p0'; }
  const c = +params?.get('mau'), z = +params?.get('size'); // from a shared link
  if (params?.has('mau') && i.colors.includes(c)) { st.choice = { id: i.id, color: c, size: [z, sizeFor(st.height)].find(s => left(i, c, s) > 0) ?? null }; st.view = 'p' + photoFor(i, c); }
  const s = S.shops[i.shop], also = S.items.filter(x => x.id !== i.id).sort((a, b) => (a.cat === i.cat) - (b.cat === i.cat)).slice(0, 4), clip = clips().indexOf(i), gone = !sizesOf(i).some(z => hasSize(i, z));
  main.innerHTML = `
    <div class="detail">
      <section class="stage" aria-label="Hình sản phẩm">
        <a class="back" href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Trang chính</a>
        <button class="shareBtn" data-act="share" data-id="${i.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/></svg>Chia sẻ</button>${heartBtn(i, esc(i.name), 'onStage')}
        <div id="art"></div><div class="views" id="views"></div>
      </section>
      <section class="buy">
        <h1>${esc(i.name)}</h1>${scoreLine(i)}<p class="bigPrice">${priceHtml(i)}</p>${off(i) ? `<p class="dealLine">Giảm ${off(i)}%, ${ending(i)}</p>` : ''}${i.shop === 'chuse' ? '' : `<p class="by">Bán bởi <a href="/shop/${s.id}">${esc(s.name)}</a>. Voucher và freeship của Chuse không áp cho món này.</p>`}${offersHtml(i.shop)}<p class="lead">${esc(i.note)}</p>
        <div id="opts"></div>
        <div id="when" class="whenBox">${whenHtml(i)}</div>
        <div class="actions"><button class="btn ghost" data-act="add" ${gone ? 'disabled' : ''}>${gone ? 'Hết hàng' : 'Thêm vào giỏ'}</button><button class="btn" data-act="buynow" ${gone ? 'disabled' : ''}>Mua ngay</button></div>
        <p class="hint">Nhận hàng, xem hàng rồi mới trả tiền.</p><div class="askRow"><a class="pill" href="/tin-nhan/${i.shop}?mon=${i.id}">Nhắn shop</a></div>${i.shop === 'chuse' ? '' : `<button class="plainBtn report" data-act="report" data-id="${i.id}">Báo cáo món này</button>`}
      </section>
    </div>
    <section class="band facts">
      <div><h2>Vải và cách giặt</h2><dl><dt>Chất liệu</dt><dd>${esc(i.fabric) || 'Chưa ghi'}</dd><dt>Giặt</dt><dd>${esc(i.wash) || 'Chưa ghi'}</dd><dt>Loại</dt><dd>${i.cat}</dd><dt>Dành cho</dt><dd>${KID[i.kid] || 'Bé trai và bé gái'}</dd></dl>${lasting(i)}</div>
      <div><h2>Bảng size</h2><table><thead><tr><th>Size</th><th>Cao</th><th>Nặng</th><th>Tuổi</th></tr></thead><tbody>${sizesOf(i).map(s => `<tr class="${s === sizeFor(st.height) ? 'mine' : ''}"><th>${s}</th><td>${SIZE_INFO[s][0]}–${SIZE_INFO[s][1]} cm</td><td>${SIZE_INFO[s][3]}</td><td>${SIZE_INFO[s][2]}</td></tr>`).join('')}</tbody></table><p class="hint">Hàng tô vàng là size của bé cao ${st.height} cm. Mỗi bé mỗi khác, đo bé trước khi chọn.</p></div>
    </section>
    ${clip < 0 ? '' : `<section class="watch" style="background:${tint(i)}"><button class="mini on" data-act="feed" data-i="${clip}" aria-label="Xem video ${esc(i.name)}"><img src="${media(i.photos[0])}" alt=""></button><div><h2>Xem video món này</h2><button class="pill dark" data-act="feed" data-i="${clip}">Xem video</button></div></section>`}
    ${reviewsBox(i)}${also.length ? `<section class="band"><div class="bandHead"><h2>Phối cùng</h2></div><div class="grid four">${also.map(card).join('')}</div></section>` : ''}
    <div class="sticky"><div><b>${money(price(i))}</b><span id="stickyNote"></span></div>${gone ? '<button class="btn" disabled>Hết hàng</button>' : '<div class="buyPair"><button class="btn ghost" data-act="add">Thêm vào giỏ</button><button class="btn" data-act="buynow">Mua ngay</button></div>'}</div>`;
  paint(); fillReviews(i);
}
// Redraws only what depends on the chosen colour, size and photo.
function paint() {
  const i = byId(st.choice.id), c = st.choice, n = +st.view.slice(1);
  if (sheet.open && $('#sheetBody')) $('#sheetBody').innerHTML = sheetBody(i);
  if (!$('#art') || location.pathname !== '/sp/' + i.id) return;
  $('.stage').style.background = tint(i, c.color);
  $('#art').innerHTML = lineUp([i], () => i.photos.length ? `<button class="swing" data-swing data-act="look" aria-label="Xem ảnh lớn">${pegs}${now(pic(i, n))}<span class="closer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M10.500 8v5M8 10.500h5"/></svg>Phóng to</span></button>` : `<div class="swing" data-swing>${pegs}${pic(i)}</div>`);
  $('#opts').innerHTML = options(i, c); $('#stickyNote').textContent = c.size ? `${PALETTE[c.color][0]}, size ${c.size}` : 'Chưa chọn size';
  const clip = clips().indexOf(i), many = i.photos.length > 1;
  $('#views').innerHTML = (many ? i.photos.map((f, k) => `<button data-act="view" data-v="p${k}" aria-pressed="${k === n}" aria-label="Ảnh ${k + 1}${f in i.shades ? `, màu ${PALETTE[i.shades[f]][0]}` : ''}"><img src="${media(f)}" alt=""></button>`).join('') : '') + (clip < 0 ? '' : `<button data-act="feed" data-i="${clip}">Video</button>`);
  $('#views').hidden = !many && clip < 0; const lit = $('#views [aria-pressed=true]'), row = $('#views'); if (lit) row.scrollLeft = lit.offsetLeft - (row.clientWidth - lit.offsetWidth) / 2; nav.sway();
}
const sheetBody = i => `<div class="sheetTop"><div class="thumb" style="background:${tint(i, st.choice.color)}">${picIn(i, st.choice.color)}</div><div><h2>${esc(i.name)}</h2><p class="price">${priceHtml(i)}</p></div></div>${options(i, st.choice)}<div class="buyPair"><button class="btn ghost" data-act="add">Thêm vào giỏ</button><button class="btn" data-act="buynow">Mua ngay</button></div>`;
const hasAny = (i, c) => sizesOf(i).some(z => left(i, c, z) > 0), wear = (i, color) => { const c = st.choice; c.color = color; if (c.size && !left(i, color, c.size)) c.size = null; };
const cheer = i => `<span class="cheer">${duck('happy')}<span class="drop">${picIn(i, st.choice.color)}</span>${basket}</span>`; // the duck catches what was just added
function add() {
  const c = st.choice; if (!c.size) { say('Chọn size cho bé trước nhé'); return false; }
  if (!put(c)) { say('Trong giỏ đã có hết số còn lại của size này'); return false; }
  sync(true); return true;
}
Object.assign(acts, {
  cat: b => { st.cat = b.dataset.v; $$('[data-act=cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); grid(); },
  reset: () => { st.query = $('#q').value = ''; st.cat = 'Tất cả'; st.fit = false; st.kid = st.cost = ''; $('#onlyFit').checked = false; $('#forKid').value = $('#cost').value = ''; $$('[data-act=cat]').forEach((x, i) => x.setAttribute('aria-pressed', !i)); grid(); },
  pick: b => { const i = byId(b.dataset.id); if (st.choice?.id !== i.id) st.choice = startChoice(i); sheet.className = 'sheet'; sheet.innerHTML = closeBtn + `<div id="sheetBody">${sheetBody(i)}</div>`; sheet.showModal(); },
  color: b => { const i = byId(st.choice.id); wear(i, +b.dataset.i); const shown = i.shades[i.photos[+st.view.slice(1)]], next = photoFor(i, st.choice.color); if (shown !== st.choice.color && (shown !== undefined || i.shades[i.photos[next]] === st.choice.color)) st.view = 'p' + next; paint(); refocus(b); },
  size: b => { st.choice.size = +b.dataset.s; paint(); refocus(b); },
  view: b => { const i = byId(st.choice.id), c = i.shades[i.photos[+b.dataset.v.slice(1)]]; st.view = b.dataset.v; if (c !== undefined && hasAny(i, c)) wear(i, c); paint(); refocus(b); }, // looking at a yellow photo means wanting the yellow one
  add: () => { if (add()) { if (sheet.open) sheet.close(); say('Đã thêm vào giỏ', cheer(byId(st.choice.id))); } },
  buynow: () => { const c = st.choice; if (!c.size) { if (!sheet.open) $('#opts')?.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return say('Chọn size cho bé trước nhé'); } $$('dialog[open]').forEach(x => x.close()); nav.go(`/dat-hang?mua=${c.id}.${c.color}.${c.size}`); },
  polish: b => { st.polish = +b.dataset.i; document.body.classList.add('tinting'); lacquer(); $$('[data-act=polish]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
});

/* ---------- Share: the link keeps the chosen colour and size ---------- */
let withPick = true;
const shareUrl = () => { const c = st.choice; return `${location.origin}/sp/${c.id}${withPick ? `?mau=${c.color}${c.size ? '&size=' + c.size : ''}` : ''}`; };
function drawShare() {
  const c = st.choice, i = byId(c.id), url = shareUrl();
  sheet.innerHTML = closeBtn + `<div class="shareBox"><h2>Gửi món này cho người khác</h2>
      <div class="sharePrev" style="background:${tint(i, c.color)}">${picIn(i, c.color)}<div><b>${esc(i.name)}</b><span>${priceHtml(i)}</span></div></div>
      <button class="who" data-act="withPick" aria-pressed="${withPick}"><i></i>Kèm màu ${PALETTE[c.color][0].toLowerCase()}${c.size ? `, size ${c.size}` : ''}</button>
      <div class="linkRow"><input id="shareUrl" readonly value="${esc(url)}" aria-label="Link sản phẩm"><button class="btn" data-act="copy">Chép link</button></div>
      <div class="shareTo">${navigator.share ? '<button class="pill" data-act="native">Zalo, Messenger, app khác</button>' : ''}<a class="pill" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a></div></div>`;
}
Object.assign(acts, {
  share: b => { const i = byId(b.dataset.id); if (st.choice?.id !== i.id) st.choice = startChoice(i); withPick = true; sheet.className = 'sheet'; drawShare(); sheet.showModal(); },
  withPick: b => { withPick = !withPick; drawShare(); refocus(b); },
  copy: async () => { const box = $('#shareUrl'); try { await navigator.clipboard.writeText(box.value); say('Đã chép link'); } catch { box.focus(); box.select(); say('Bấm giữ link để chép'); } },
  native: async () => { const i = byId(st.choice.id); try { await navigator.share({ title: i.name, text: `${i.name}, ${money(price(i))} ở Chuse`, url: shareUrl() }); } catch (e) { if (e.name !== 'AbortError') say('Máy này chưa chia sẻ được, chép link giúp tui nhé'); } }
});

/* ---------- Report another shop's item ---------- */
acts.report = b => {
  sheet.className = 'sheet'; sheet.innerHTML = closeBtn + `<form id="reportForm" class="stack" data-id="${b.dataset.id}" novalidate><h2>Món này có vấn đề gì?</h2><fieldset class="types whys"><legend>Chuse sẽ xem lại món này. Shop không biết ai báo.</legend>${REPORTS.map(r => `<label><input type="radio" name="reason" value="${r}"><span><b>${r}</b></span></label>`).join('')}</fieldset>${field('rnote', 'Nói thêm, nếu có', '<input id="f-rnote" name="note" maxlength="200">')}<p class="err" id="e-reason"></p><button class="btn wide">Gửi báo cáo</button></form>`; sheet.showModal();
};
forms.reportForm = (f, b) => { const v = Object.fromEntries(new FormData(f)); if (!v.reason) return void ($('#e-reason').textContent = 'Chọn một lý do.'); return busy(b, async () => { await api('POST', `items/${f.dataset.id}/report`, v); sheet.close(); say('Đã gửi. Cảm ơn bạn đã báo cho Chuse'); }); };

/* ---------- A seller's front, a line that is not open yet, nail & spa ---------- */
let shopCat = '';
export function shopPage(s) {
  const mine = S.items.filter(i => i.shop === s.id), cats = s.cats.filter(c => mine.some(i => i.own === c)); if (!cats.includes(shopCat)) shopCat = '';
  main.innerHTML = `<section class="shopTop"><h1>${esc(s.name)}</h1><p>${mine.length} món đang bán${s.area ? `, gửi từ ${esc(s.area)}` : ''}</p>${offersHtml(s.id)}</section><section class="band">${cats.length ? `<div class="bandHead"><div class="chips" role="group" aria-label="Danh mục của shop">${['', ...cats].map(c => `<button data-act="shopCat" data-v="${esc(c)}" aria-pressed="${c === shopCat}">${esc(c) || 'Tất cả'}</button>`).join('')}</div></div>` : ''}
      <div class="grid">${mine.filter(i => !shopCat || i.own === shopCat).map(card).join('') || '<div class="empty"><p>Gian hàng chưa có món nào đang bán.</p></div>'}</div></section>`;
}
acts.shopCat = b => { shopCat = b.dataset.v; nav.draw(); refocus(b); };
export const soonPage = w => { main.innerHTML = `<section class="shopTop" style="background:${w.bg}"><h1>${esc(w.name)}</h1><p>Ngành hàng này sắp mở.</p>${w.types.length ? `<ul class="offers">${w.types.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</section><section class="band"><a class="pill dark" href="/">Xem đồ trẻ em</a></section>`; };
const lacquer = () => { main.style.setProperty('--lacquer', POLISH[st.polish][1]); document.body.style.setProperty('--ground', POLISH[st.polish][2]); };
export function nail() {
  main.innerHTML = `<section class="lux"><div class="luxText"><h1>Màu sơn của riêng bạn</h1><p>Gian Nail &amp; Spa của Chuse sắp mở. Chọn một màu để xem trên móng.</p></div>
      <div class="luxBottle">${bottleSvg()}</div><div class="luxHand">${handSvg()}</div>
      <div class="shades" role="group" aria-label="Màu sơn">${POLISH.map(([n, c], i) => `<button data-act="polish" data-i="${i}" aria-pressed="${i === st.polish}"><i style="background:${c}"></i>${n}</button>`).join('')}</div></section>`;
  lacquer();
}

/* ---------- Vertical video feed ---------- */
const feed = $('#feed'); let watch, current = 0, loud = false, tapTimer;
const sound = () => loud ? 'Tắt tiếng' : 'Bật tiếng', soundIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/></svg>';
acts.feed = b => {
  const list = clips(); if ($('#cart').open) $('#cart').close();
  if (!list.length) return say('Chưa có video nào. Ghé lại sau nhé');
  feed.innerHTML = closeBtn + `<div class="reel">${list.map((i, n) => `<section class="clip" data-n="${n}" data-id="${i.id}" aria-label="Video ${n + 1} trên ${list.length}: ${esc(i.name)}" style="background:${tint(i)}">
        <video src="${media(i.video)}" poster="${media(i.photos[0])}" playsinline muted loop preload="none"></video><div class="tap"></div>
        <div class="rail"><button data-act="like" data-id="${i.id}" aria-pressed="${isLiked(i.id)}" aria-label="Thích ${esc(i.name)}">${heart}<span>Thích</span></button>
          <button data-act="share" data-id="${i.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5l7 7-7 7v-4c-5 0-8 1-10 4 0-6 4-10 10-10z" class="fill"/></svg><span>Chia sẻ</span></button>
          <button data-act="loud">${soundIcon}<span>${sound()}</span></button>
          <button data-act="pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><span>Dừng</span></button></div>
        <div class="offer"><a href="/sp/${i.id}" data-act="close"><span class="thumb" style="background:${tint(i)}">${pic(i)}</span><span><b>${esc(i.name)}</b><em>${priceHtml(i)}</em></span></a><button class="btn" data-act="pick" data-id="${i.id}">Chọn size</button></div></section>`).join('')}</div>
      <div class="arrows"><button data-act="prev" aria-label="Video trước"><svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg></button><button data-act="next" aria-label="Video sau"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button></div>`;
  feed.showModal(); document.documentElement.classList.add('locked');
  const reel = $('.reel', feed); reel.scrollTop = (+b?.dataset.i || 0) * reel.clientHeight;
  watch = new IntersectionObserver(es => es.forEach(e => {
    const v = $('video', e.target); e.target.classList.toggle('on', e.isIntersecting); e.target.classList.remove('paused');
    if (e.isIntersecting) { current = +e.target.dataset.n; v.muted = !loud; v.play().catch(() => {}); const next = $('video', e.target.nextElementSibling || e.target); next.preload = 'metadata'; } else v.pause();
  }), { root: reel, threshold: .6 });
  $$('.clip', feed).forEach(c => watch.observe(c));
};
const step = d => { const r = $('.reel', feed), n = clips().length; r.scrollTo({ top: (current + d + n) % n * r.clientHeight, behavior: calm.matches ? 'auto' : 'smooth' }); };
const pause = clip => { const p = clip.classList.toggle('paused'), v = $('video', clip); p ? v.pause() : v.play(); $('[data-act=pause] span', clip).textContent = p ? 'Phát' : 'Dừng'; };
Object.assign(acts, { prev: () => step(-1), next: () => step(1), pause: b => pause(b.closest('.clip')),
  loud: () => { loud = !loud; $$('video', feed).forEach(v => v.muted = !loud); $$('[data-act=loud] span', feed).forEach(s => s.textContent = sound()); } });
feed.addEventListener('close', () => { watch?.disconnect(); feed.innerHTML = ''; document.documentElement.classList.remove('locked'); });
feed.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); } });
feed.addEventListener('click', e => {
  if (!e.target.classList.contains('tap')) return; const clip = e.target.closest('.clip');
  if (tapTimer) { // double tap: like, with a heart where the finger landed
    clearTimeout(tapTimer); tapTimer = null; like(clip.dataset.id, true);
    const r = clip.getBoundingClientRect(), h = document.createElement('i'); h.className = 'pop'; h.innerHTML = heart; h.style.left = e.clientX - r.left + 'px'; h.style.top = e.clientY - r.top + 'px'; clip.append(h); setTimeout(() => h.remove(), 800);
  } else tapTimer = setTimeout(() => { tapTimer = null; pause(clip); }, 260);
});

/* ---------- "Let the child choose": keep the favourite of two, four times ---------- */
const game = $('#game'); let play = null;
function drawGame() {
  const win = play.pair.length === 1 && play.pair[0];
  game.innerHTML = closeBtn + (win
    ? `<div class="won" style="background:${tint(win)}">${Array.from({ length: 24 }, (_, i) => `<i class="bit" style="left:${(i * 37) % 100}%;background:${['#d9301a', '#ffd43b', '#2f6fe4', '#3fae5a'][i % 4]};--d:${-(i * .31) % 3}s"></i>`).join('')}<h2>Bé chọn ${esc(win.name)}</h2>${pic(win)}<div class="actions"><button class="btn ghost" data-act="game">Chơi lại</button><button class="btn" data-act="pick" data-id="${win.id}">Chọn size, ${money(price(win))}</button></div></div>`
    : `<div class="ask"><h2>Bé thích món nào?</h2><p>Lượt ${play.round} trên ${play.total}</p></div><div class="versus">${play.pair.map((p, i) => `<button data-act="fav" data-i="${i}" style="background:${tint(p)}">${pic(p)}<b>${esc(p.name)}</b></button>`).join('')}</div>`);
}
acts.game = () => { const s = sizeFor(st.height), all = S.items.filter(i => hasSize(i, s)), pool = (all.length > 1 ? all : [...S.items]).sort(() => Math.random() - .5).slice(0, 5); play = { pair: pool.slice(0, 2), rest: pool.slice(2), round: 1, total: pool.length - 1 }; drawGame(); if (!game.open) game.showModal(); };
acts.fav = b => { const keep = play.pair[b.dataset.i], next = play.rest.shift(); if (next) { play.round++; +b.dataset.i ? play.pair = [next, keep] : play.pair = [keep, next]; } else play.pair = [keep]; drawGame(); $('.versus button,.won .btn', game).focus({ preventScroll: true }); };

inputs.push(e => {
  if (e.target.id === 'h') { st.height = +e.target.value; save('height', st.height); kidTall(st.height); st.choice = null; measure(); }
  if (e.target.id === 'onlyFit') { st.fit = e.target.checked; grid(); }
  if (e.target.id === 'forKid') { st.kid = e.target.value; grid(); }
  if (e.target.id === 'cost') { st.cost = e.target.value; grid(); }
  if (e.target.id === 'goTo') { save('to', { name: S.me?.name || '', phone: S.me?.phone || '', street: '', ...load('to', {}), area: e.target.value }); $('#when').innerHTML = whenHtml(byId(st.choice.id)); $('#goTo').focus(); }
  if (e.target.id === 'q') {
    if (!st.query && st.cat !== 'Tất cả') { st.cat = 'Tất cả'; $$('[data-act=cat]').forEach((x, i) => x.setAttribute('aria-pressed', !i)); }
    st.query = e.target.value;
    if (location.pathname !== '/') { st.toShop = true; nav.go('/'); } else { grid(); if (st.query) $('#shop')?.scrollIntoView({ block: 'start' }); }
  }
});
