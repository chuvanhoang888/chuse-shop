// Admin pages. Chuse's own goods and orders reuse the seller centre with ?shop=chuse.
import { S, $, acts, amount, api, busy, digits, esc, field, flag, forms, inputs, main, media, money, nav, phoneOk, plain, refocus, refresh, say, when } from './core.js';
import { PALETTE } from './art.js';
import { risks } from './risk.js';
import { B, benchPages, failed, loadBench, loading, tabs } from './sell.js';
import { fillPush, pushBox } from './talk.js';
import { THEMES, feastOf, vnToday } from './calendar.js';
import { giftOf, showsHtml, startNow } from './deskshow.js';
import { themeArt } from './feast.js';
import { worlds } from './worlds.js';
import { deskFees, deskReturns } from './after.js';

const TABS = [['/hang', 'Hàng của Chuse'], ['/don', 'Đơn của Chuse'], ['/tin-nhan', 'Tin nhắn'], ['/tra-hang', 'Trả hàng'], ['/danh-gia', 'Đánh giá'], ['/doanh-thu', 'Doanh thu'], ['/khuyen-mai', 'Khuyến mãi'], ['/giao-hang', 'Giao hàng'], ['', 'Kiểm tra hàng'], ['/shop', 'Shop'], ['/thu-phi', 'Thu phí shop'], ['/chuong-trinh', 'Chương trình'], ['/giao-dien', 'Giao diện'], ['/cai-dat', 'Cài đặt']];
// While Chuse sells alone, the pages about other shops stay out of the menu and the desk opens on Chuse's own goods.
const OTHERS = ['', '/shop', '/thu-phi'], alone = () => !S.settings.openShops && !A.shops.length;
let A = { items: [], shops: [], settings: {} }, count = {}, only = 'todo', ask = null, tint = 0;
const shell = (sub, body) => { main.innerHTML = `<header class="deskBar"><a class="logo" href="/">chuse</a><h1>Quản trị</h1>${sub === '/hang' ? '' : '<a class="btn" href="/quan-tri/them">Đăng món mới</a>'}<a class="pill" href="/">Về cửa hàng</a></header>${tabs(TABS.filter(([p]) => p === sub || !alone() || !OTHERS.includes(p)), '/quan-tri', sub, count)}<div class="pushTop">${pushBox()}</div>${body}`; fillPush(); };
export async function deskPage(sub) {
  if (S.me?.role !== 'admin') return nav.go('/tai-khoan?ve=/quan-tri', true);
  Object.assign(B, { base: '/quan-tri', q: '?shop=chuse', shell }); if (B.shop?.id !== 'chuse') loading();
  const at = location.pathname, bench = sub && benchPages(sub);
  try { [A] = await Promise.all([api('GET', 'admin'), bench && loadBench()]); } catch (e) { return failed(e); }
  if (location.pathname !== at) return;
  if (!sub && alone()) return nav.go('/quan-tri/hang', true);
  count = { '': A.items.filter(need).length, '/shop': A.shops.filter(s => s.state === 'wait').length, '/tra-hang': A.returns.length, '/thu-phi': A.fees.filter(f => !f.open && f.fee > f.paid).length };
  count['/don'] = Math.max(0, S.desk - count[''] - count['/shop'] - count['/tra-hang']);
  (bench || { '/shop': shopsPage, '/thu-phi': () => shell('/thu-phi', deskFees(A.fees, A.shops)), '/tra-hang': () => shell('/tra-hang', deskReturns(A.returns)), '/giao-dien': themePage, '/chuong-trinh': showsPage, '/cai-dat': settingsPage }[sub] || queuePage)();
}
const REASONS = { item: ['Ảnh mờ hoặc không phải ảnh thật', 'Có số điện thoại hoặc link ngoài', 'Hình nhân vật chưa có bản quyền', 'Giá không hợp lý'], shop: ['Ảnh giấy tờ mờ, chụp lại nhé', 'Tên trên giấy tờ không khớp', 'Thiếu mặt sau căn cước'] };
const askHtml = (kind, id, verb) => `<form id="askForm" data-kind="${kind}" data-id="${id}"><label for="why">Lý do, shop sẽ thấy</label><div class="chips">${REASONS[kind].map(r => `<button type="button" data-act="reason" data-v="${r}">${r}</button>`).join('')}</div><textarea id="why" rows="2" maxlength="200"></textarea><p class="err" id="e-why"></p><div class="doing"><button class="sure">${verb}</button><button type="button" data-act="ask">Thôi</button></div></form>`;
const TOLD = i => i.reports.length ? `<div class="warn told"><b>${i.reports.length} khách báo cáo</b><ul>${i.reports.slice(0, 5).map(r => `<li>${esc(r.reason)}${r.note ? `: ${esc(r.note)}` : ''} <small>${when(r.created)}</small></li>`).join('')}</ul></div>` : '';
function warnings(i) { // prompts for a person, never verdicts
  const { hold, soft } = risks(i), w = [i.status === 'wait' && i.reason && `Shop đã sửa sau khi bị trả lại: ${esc(i.reason)}`, ...hold, ...soft].filter(Boolean);
  return TOLD(i) + (w.length ? `<div class="warn"><b>Nên xem kỹ</b><ul>${w.map(x => `<li>${x}</li>`).join('')}</ul></div>` : '');
}
const chips = (list) => `<div class="chips" role="group" aria-label="Lọc">${list.map(([k, t, n]) => `<button data-act="deskOnly" data-v="${k}" aria-pressed="${k === only}">${t} ${n}</button>`).join('')}</div>`;
const need = i => i.status === 'wait' || (i.status === 'live' && i.reports.length > 0);
const IN = { todo: need, fresh: i => i.status === 'live' && !i.checked && !need(i), live: i => i.status === 'live', back: i => i.status === 'back' };
function queuePage() {
  const list = A.items.filter(IN[only]), of = id => A.shops.find(s => s.id === id), n = k => A.items.filter(IN[k]).length;
  shell('', `<section class="band checks"><div class="bandHead"><div><h2>Kiểm tra hàng</h2><p>Shop đã duyệt thì hàng lên bán ngay. Món đáng ngờ và món bị báo cáo nằm ở “Cần xem”.</p></div></div>${chips([['todo', 'Cần xem', n('todo')], ['fresh', 'Mới đăng', n('fresh')], ['live', 'Đang bán', n('live')], ['back', 'Đã gỡ', n('back')]])}
    <ul>${list.map(i => { const s = of(i.shop); return `<li><div class="shotsRow">${i.photos.map((k, n) => `<a class="thumb" href="${media(k)}" target="_blank" rel="noopener" style="background:${PALETTE[i.colors[0]][3]}"><img class="garment" src="${media(k)}" alt="Ảnh ${n + 1} của ${esc(i.name)}" loading="lazy"></a>`).join('')}</div>
      <div class="about"><h3>${esc(i.name)}</h3><p>${esc(s.name)}${s.state === 'ok' ? '' : ', hồ sơ shop chưa duyệt'}</p><dl><dt>Giá</dt><dd>${money(i.price)}</dd><dt>Loại</dt><dd>${i.cat}</dd><dt>Màu</dt><dd>${i.colors.map(c => PALETTE[c][0]).join(', ')}</dd><dt>Kho</dt><dd>${Object.values(i.stock).reduce((a, b) => a + b, 0)} cái</dd>${i.prep ? `<dt>Đặt trước</dt><dd>${i.prep} ngày</dd>` : ''}<dt>Chất liệu</dt><dd>${esc(i.fabric) || 'Chưa ghi'}</dd></dl><p>${esc(i.note)}</p>${i.video ? `<video class="deskClip" src="${media(i.video)}" controls muted playsinline preload="metadata"></video>` : ''}</div>
      <div class="verdict">${i.status === 'back' ? `<p>${esc(i.reason)}</p>` : warnings(i)}${ask === i.id ? askHtml('item', i.id, i.status === 'live' ? 'Gỡ xuống' : 'Trả lại') : i.status === 'back' ? '' : `<div class="doing">${need(i) || !i.checked ? `<button class="ok" data-act="okItem" data-id="${i.id}">${i.status === 'wait' ? 'Cho bán' : need(i) ? 'Bỏ qua báo cáo' : 'Đã xem'}</button>` : ''}<button data-act="ask" data-id="${i.id}">${i.status === 'live' ? 'Gỡ xuống' : 'Trả lại'}</button></div>`}</div></li>`; }).join('') || `<li class="none"><p>${only === 'todo' ? 'Không có món nào cần xem.' : 'Chưa có món nào.'}</p></li>`}</ul></section>`);
}
const SHOP = { wait: 'Chờ duyệt', ok: 'Đang hoạt động', back: 'Đã trả lại', locked: 'Đang khóa' }, TYPE = { person: 'Cá nhân', house: 'Hộ kinh doanh', firm: 'Công ty' };
function shopsPage() {
  shell('/shop', `<section class="band checks shops"><h2>Shop bán cùng Chuse</h2>${S.settings.openShops ? '' : '<p class="hint">Đang đóng đăng ký shop mới. <a href="/quan-tri/cai-dat">Mở ở Cài đặt</a>.</p>'}<ul>${A.shops.map(s => `<li><div class="about"><h3>${esc(s.name)} <span class="state ${{ ok: 'live', wait: 'wait' }[s.state] || 'back'}">${SHOP[s.state]}</span></h3><dl><dt>Tư cách</dt><dd>${TYPE[s.type]}</dd><dt>Điện thoại</dt><dd><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></dd><dt>Lấy hàng</dt><dd>${esc(s.street)}, ${esc(s.area)}</dd><dt>Gửi lúc</dt><dd>${when(s.created)}</dd><dt>Đơn hàng</dt><dd>${s.orders}, phí đã phát sinh ${money(s.fees)}</dd><dt>Điểm phạt</dt><dd>${s.points}${s.points ? ` <button class="plainBtn" data-act="points" data-id="${s.id}">Xem</button> <button class="plainBtn" data-act="forgive" data-id="${s.id}">Xóa điểm</button>` : ''}</dd></dl><div id="pt-${s.id}"></div></div>
      <div><b>Giấy tờ</b><div class="shotsRow">${s.docs.map((k, n) => `<a class="thumb" href="${media(k)}" target="_blank" rel="noopener"><img class="garment" src="${media(k)}" alt="Giấy tờ ${n + 1}" loading="lazy"></a>`).join('')}</div></div>
      <div class="verdict">${s.reason ? `<p class="err">${esc(s.reason)}</p>` : ''}${ask === s.id ? askHtml('shop', s.id, s.state === 'ok' ? 'Khóa shop' : 'Trả lại') : `<div class="doing">${s.state === 'ok' ? '' : `<button class="ok" data-act="okShop" data-id="${s.id}">${s.state === 'locked' ? 'Mở khóa' : 'Duyệt shop'}</button>`}${['ok', 'wait'].includes(s.state) ? `<button data-act="ask" data-id="${s.id}">${s.state === 'ok' ? 'Khóa shop' : 'Trả lại'}</button>` : ''}</div>`}</div></li>`).join('') || '<li class="none"><p>Chưa có shop nào đăng ký.</p></li>'}</ul></section>`);
}
const again = async () => { await refresh(); nav.badges(); const y = scrollY; await nav.draw(); scrollTo(0, y); };
Object.assign(acts, {
  deskOnly: b => { only = b.dataset.v; ask = null; queuePage(); refocus(b); },
  ask: b => { ask = b.dataset.id || null; location.pathname.endsWith('/shop') ? shopsPage() : queuePage(); $('#why')?.focus(); },
  reason: b => { $('#why').value = b.dataset.v; $('#why').focus(); },
  okItem: b => busy(b, async () => { await api('POST', 'admin/items/' + b.dataset.id, { ok: true }); await again(); say('Đã xong món này'); }),
  okShop: b => busy(b, async () => { await api('POST', 'admin/shops/' + b.dataset.id, { ok: true }); await again(); say('Shop đã hoạt động'); }),
  lineTint: b => { tint = +b.dataset.i; settingsPage(); refocus(b); },
  dropLine: b => busy(b, () => put({ lines: S.settings.lines.filter(l => l.id !== b.dataset.id) }))
});
forms.askForm = (f, b) => { const reason = $('#why').value.trim(); if (reason.length < 5) { $('#e-why').textContent = 'Ghi lý do để shop biết đường sửa.'; return $('#why').focus(); } return busy(b, async () => { await api('POST', `admin/${f.dataset.kind}s/${f.dataset.id}`, { reason }); ask = null; await again(); say('Đã lưu, shop thấy lý do'); }); };

/* ---------- The look of the shop ---------- */
function themePage() {
  const on = S.settings.theme || 'auto', now = feastOf(vnToday())?.k || 'plain', WHEN = { plain: 'Màu xanh trời, không trang trí', noel: '1/12 đến 25/12', moi: '26/12 đến 2/1', sam: '3/1 tới gần ngày ông Táo', tao: '3 ngày trước 23 tháng Chạp tới hết ngày đó', tatnien: 'Sau ông Táo tới 30 Tết', tet: 'Từ mùng 1 Tết' };
  shell('/giao-dien', `<section class="band looks"><h2>Giao diện cửa hàng</h2><p>${on === 'auto' ? `Đang tự động: web đổi theo ngày, hôm nay là <b>${THEMES[now]}</b>.` : `Đang giữ <b>${THEMES[on]}</b> cho tới khi bạn đổi. Muốn web tự đổi theo ngày thì chọn “Tự động”.`}</p>
    <ul>${Object.keys(THEMES).map(k => `<li class="${k === on ? 'on' : ''}"><div class="lookArt on-${k === 'auto' ? now : k}">${themeArt(k)}</div><h3>${THEMES[k]}</h3><p>${k === 'auto' ? 'Tự đổi theo dịp lễ trong năm' : WHEN[k]}</p><div class="doing">${k === on ? '<span class="state live">Đang dùng</span>' : `<button class="btn" data-act="theme" data-v="${k}">Dùng</button>`}<a class="pill" href="/?giaodien=${k}" target="_blank" rel="noopener">Xem thử</a></div></li>`).join('')}</ul></section>`);
}
const showsPage = () => shell('/chuong-trinh', showsHtml(A.stats));
const setShow = shows => put({ shows });
Object.assign(acts, { showSet: b => busy(b, async () => { await setShow(startNow(b.dataset.id, b.dataset.v)); $(`[data-act=showSet][data-id=${b.dataset.id}]`)?.focus({ preventScroll: true }); }), dailySet: b => busy(b, () => put({ daily: !!b.dataset.v })) });
forms.giftForm = (f, b) => { const g = giftOf(); if (g) return busy(b, () => setShow({ birth: g })); };
acts.theme = b => busy(b, () => put({ theme: b.dataset.v }));

/* ---------- Settings ---------- */
const put = async v => { S.settings = A.settings = (await api('POST', 'admin/settings', v)).settings; nav.menu(); const y = scrollY; ({ 'giao-dien': themePage, 'chuong-trinh': showsPage }[location.pathname.split('/')[2]] || settingsPage)(); scrollTo(0, y); say('Đã lưu'); };
const flip = (k, on, t, s) => `<li><label class="switch"><input type="checkbox" role="switch" data-set="${k}" ${on ? 'checked' : ''}><i></i><span><b>${t}</b>${s}</span></label></li>`;
function settingsPage() {
  const c = S.settings, tints = [2, 4, 5, 6, 7, 1];
  shell('/cai-dat', `<div class="sell"><div class="stack"><form id="setForm" class="stack" novalidate><h2>Phí và liên hệ</h2><div class="two">${field('fee', 'Phí thu của shop, %', `<input id="f-fee" inputmode="decimal" value="${String(c.fee).replace('.', ',')}">`, 'Tính trên tiền hàng, áp cho đơn đặt từ lúc lưu.')}${field('ship', 'Phí ship mỗi gói', `<input id="f-ship" inputmode="numeric" data-money value="${amount(c.ship)}">`, 'Một mức cho mọi nơi.')}</div>${field('phone', 'Số điện thoại Chuse', `<input id="f-phone" type="tel" value="${esc(c.phone || '')}">`, 'Khách thấy số này trong đơn và khi quên mật khẩu.')}${field('bank', 'Tài khoản nhận phí', `<input id="f-bank" maxlength="200" value="${esc(A.settings.bank || '')}" placeholder="Ngân hàng, số tài khoản, tên">`, 'Chỉ shop đang bán thấy, ở trang Doanh thu.')}${field('owner', 'Chủ quản trang web', `<textarea id="f-owner" rows="4" maxlength="500" placeholder="Tên hộ kinh doanh hoặc công ty, mã số thuế, địa chỉ, email">${esc(c.owner || '')}</textarea>`, 'Hiện ở trang Chính sách.')}<button class="btn">Lưu</button></form>
      <div><h2>Bật tắt</h2><ul class="flips">${flip('openShops', c.openShops, 'Nhận shop mới', 'Chỉ bật khi đã xong thủ tục đăng ký sàn với Bộ Công Thương.')}${flip('daily', c.daily, 'Voucher mỗi ngày', 'Chuse chịu phần giảm này.')}${worlds(true).filter(w => w.id !== 'kids').map(w => `<li><label class="switch"><input type="checkbox" role="switch" data-line="${w.id}" ${c.off.includes(w.id) ? '' : 'checked'}><i></i><span><b>Hiện ngành ${esc(w.name)}</b>Khách thấy trang “sắp mở”.</span></label>${w.own ? `<button class="plainBtn" data-act="dropLine" data-id="${w.id}">Xóa</button>` : ''}</li>`).join('')}</ul></div>
      <form id="lineForm" class="stack" novalidate><h2>Thêm ngành hàng</h2>${field('line', 'Tên ngành', '<input id="f-line" maxlength="20" placeholder="Đồ chơi">')}${field('types', 'Các loại, cách nhau bằng dấu phẩy', '<input id="f-types" maxlength="200" placeholder="Xếp hình, Thú bông">')}<div class="chips" role="group" aria-label="Màu nền">${tints.map(i => `<button type="button" data-act="lineTint" data-i="${i}" aria-pressed="${i === (tint || 2)}" style="background:${PALETTE[i][3]};color:#17224d">${PALETTE[i][0]}</button>`).join('')}</div><button class="btn">Thêm ngành</button></form></div>
      <aside class="keepBox"><h2>Đặt lại mật khẩu cho khách</h2><p>Gọi lại đúng số đã đăng ký để chắc là chính chủ rồi mới đặt.</p><form id="pwForm" class="stack" novalidate>${field('who', 'Số điện thoại tài khoản', '<input id="f-who" type="tel" maxlength="16">')}<button class="btn">Tạo mật khẩu tạm</button></form><p id="tempPw" aria-live="polite"></p></aside></div>`);
}
forms.setForm = (f, b) => { const raw = $('#f-fee').value.trim().replace(',', '.'), fee = raw === '' ? NaN : +raw, tel = $('#f-phone').value.trim(); if (!flag({ fee: !(fee >= 0 && fee <= 30) && 'Mức phí từ 0% đến 30%.', phone: tel && !phoneOk(tel) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.' })) return busy(b, () => put({ fee, ship: digits($('#f-ship').value), phone: tel, bank: $('#f-bank').value, owner: $('#f-owner').value })); };
forms.lineForm = (f, b) => { const name = $('#f-line').value.trim(), types = $('#f-types').value.split(',').map(t => t.trim()).filter(Boolean); if (!flag({ line: name.length < 2 ? 'Tên ngành cần ít nhất 2 chữ cái.' : worlds(true).some(w => plain(w.name) === plain(name)) && 'Ngành này có rồi.' })) return busy(b, () => put({ lines: [...S.settings.lines, { id: 'n' + Date.now().toString(36), name, types, bg: PALETTE[tint || 2][3] }] })); };
forms.pwForm = (f, b) => { const phone = $('#f-who').value; if (!flag({ who: !phoneOk(phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.' })) return busy(b, async () => { const r = await api('POST', 'admin/password', { phone }); $('#tempPw').innerHTML = `Mật khẩu tạm: <b>${esc(r.password)}</b>. Đọc cho khách rồi nhắc họ đổi ngay.`; }); };
inputs.push(e => {
  const t = e.target, x = t.dataset;
  if ('money' in x) t.value = amount(digits(t.value));
  const flick = v => { t.disabled = true; return put(v).catch(err => { say(err.message); settingsPage(); }); };
  if (x.set) flick({ [x.set]: t.checked });
  if (x.line) flick({ off: t.checked ? S.settings.off.filter(i => i !== x.line) : [...S.settings.off, x.line] });
});
main.addEventListener('change', e => { const t = e.target, { show, day } = t.dataset; if (show && t.validity.valid) setShow({ [show]: { [day]: t.value } }).catch(err => { say(err.message); showsPage(); }); });
