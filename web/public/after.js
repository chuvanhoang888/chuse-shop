// Everything after an order is placed: received, returns, reviews, money, penalty points.
import { S, $, acts, api, busy, closeBtn, esc, field, forms, main, money, media, nav, inputs, refresh, say, sendFile, sheet, show, when } from './core.js';
import { ACCEPT, ANSWER, ASK_CANCEL, AUTO_DONE, DAY, FITS, RET, RETURN, REVIEW, STRIKES, WHY_CANCEL, WHY_RETURN, handover } from './rules.js';
import { span } from './places.js';
import { dayKey } from './price.js';

const one = n => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const stars = n => `<span class="stars" role="img" aria-label="${n} trên 5 sao">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
export const scoreLine = i => i.votes || i.sold ? `<p class="score">${[i.votes && `<b>★ ${one(i.stars)}</b> (${i.votes})`, i.sold && `Đã bán ${i.sold}`].filter(Boolean).join(' · ')}</p>` : '';
const again = async text => { await refresh(); nav.badges(); const y = scrollY; await nav.draw(); scrollTo(0, y); say(text); };
const sure = (b, t) => { if (b.classList.contains('sure')) return true; b.classList.add('sure'); b.textContent = t; return false; };

const shotsRow = list => list?.length ? `<div class="proofs">${list.map((k, n) => `<a href="${media(k)}" target="_blank" rel="noopener"><img src="${media(k)}" alt="Ảnh ${n + 1}" loading="lazy"></a>`).join('')}</div>` : '';
// Up to three photos for a return or a review. Sent under the order, so no account is needed.
let pics = [], going = 0;
const picsHtml = () => pics.map((k, i) => `<span class="picked"><img src="${media(k)}" alt="Ảnh ${i + 1}"><button type="button" class="x" data-act="dropProof" data-i="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></span>`).join('') + (going ? '<span class="hint">Đang tải ảnh…</span>' : '') + (pics.length + going < 3 ? '<label class="pill addProof">Thêm ảnh<input id="f-proof" type="file" accept="image/*" multiple></label>' : '');
const picBox = hint => { pics = []; going = 0; return `<div class="fld"><b>Ảnh, tối đa 3</b><div class="proofs" id="proofs">${picsHtml()}</div><small>${hint}</small></div>`; };
acts.dropProof = b => { pics.splice(b.dataset.i, 1); show('#proofs', picsHtml()); };
inputs.push(async e => { const t = e.target; if (t.id !== 'f-proof') return; const mine = pics, grp = t.form.dataset.v, files = [...t.files].slice(0, 3 - pics.length - going); going += files.length; show('#proofs', picsHtml());
  for (const f of files) { try { const k = await sendFile('proof', f, null, `orders/${grp}/photo`); mine.push(k); } catch (err) { say(err.message); } if (mine === pics) { going--; show('#proofs', picsHtml()); } } });

/* ---------- Buyer: on the order page ---------- */
export const asking = o => o.state === 'packing' && o.ask === 'ask';
const askBox = o => o.state !== 'packing' || !o.ask ? '' : `<div class="warn"><b>${o.ask === 'ask' ? 'Đã xin hủy, chờ shop trả lời' : 'Shop chưa đồng ý hủy'}</b><p>${o.ask === 'ask' ? `Lý do: ${esc(o.ask_why)}. Shop không trả lời trước ${when(o.ask_at + ASK_CANCEL * DAY)} thì đơn tự hủy.` : esc(o.ask_answer)}</p></div>`;
const LIMIT = { new: [() => ACCEPT, 'Shop nhận đơn trước'], packing: [handover, 'Shop giao cho shipper trước'], shipping: [() => AUTO_DONE, 'Đơn tự hoàn thành lúc'] };
export const dateLine = o => !LIMIT[o.state] || !o.eta_to ? '' : `<p>${Date.now() > o.eta_to + DAY ? `Trễ hơn ngày dự kiến (${span([o.eta_from, o.eta_to])}). Gọi shop hỏi thử nhé.` : `Nhận khoảng <b>${span([o.eta_from, o.eta_to])}</b>`}${o.prep ? `, gồm ${o.prep} ngày shop đặt hàng về` : ''}</p>`;
const inTime = (o, days) => Date.now() - o.updated < days * DAY;
export const toRate = o => o.state === 'done' && !o.ret && inTime(o, REVIEW) && new Set(o.lines.map(l => l.item_id)).size > o.reviews.length;
export const dueLine = o => LIMIT[o.state] && !asking(o) ? `<p class="hint">${LIMIT[o.state][1]} ${when(o.updated + LIMIT[o.state][0](o) * DAY)}${o.state === 'shipping' ? '' : ', quá hạn thì đơn tự hủy'}.</p>` : '';
const retBox = r => r ? `<div class="warn"><b>${RET[r.state]}</b><p>${esc(r.reason)}: ${esc(r.note)}</p>${shotsRow(r.photos)}${r.answer ? `<p>Trả lời: ${esc(r.answer)}</p>` : ''}</div>` : '';
export function buyerAfter(o, grp) {
  const id = `data-id="${o.id}" data-v="${esc(grp)}"`, over = o.state === 'done' || o.state === 'returned', r = o.ret;
  const items = [...new Map(o.lines.map(l => [l.item_id, l])).values()];
  const rows = over ? items.map(l => { const v = o.reviews.find(x => x.item_id === l.item_id); return v || inTime(o, REVIEW) ? `<div class="rateRow"><span>${esc(l.name)}</span>${v ? stars(v.stars) : ''}${inTime(o, REVIEW) && !v?.edited ? `<button class="pill" data-act="rate" ${id} data-item="${esc(l.item_id)}" data-stars="${v?.stars || ''}" data-fit="${esc(v?.fit)}" data-body="${esc(v?.body)}">${v ? 'Sửa' : 'Đánh giá'}</button>` : ''}</div>` : ''; }).join('') : '';
  const does = [o.state === 'packing' && !o.ask && `<button data-act="askCancel" ${id}>Xin hủy đơn</button>`, o.state === 'shipping' && `<button class="ok" data-act="received" ${id}>Đã nhận được hàng</button>`, o.state === 'done' && !r && inTime(o, RETURN) && `<button data-act="askReturn" ${id}>Trả hàng, hoàn tiền</button>`, r && ['refused', 'agreed'].includes(r.state) && `<button data-act="escalate" ${id}>${r.state === 'refused' ? 'Nhờ Chuse xử' : 'Shop chưa hoàn tiền'}</button>`].filter(Boolean).join('');
  return { box: dateLine(o) + askBox(o) + dueLine(o) + retBox(r) + rows, does };
}
const open = html => { sheet.className = 'sheet'; sheet.innerHTML = closeBtn + html; sheet.showModal(); };
const pick = (name, list, now, label = x => x) => list.map(x => `<label><input type="radio" name="${name}" value="${x}" ${String(x) === String(now) ? 'checked' : ''}><span><b>${label(x)}</b></span></label>`).join('');
const sent = (f, b, what, v, text) => busy(b, async () => { await api('POST', `orders/${f.dataset.v}/${what}`, { id: f.dataset.id, ...v }); if (sheet.open) sheet.close(); await again(text); });
acts.received = b => sure(b, 'Đã nhận đủ hàng?') && sent(b, b, 'received', {}, 'Cảm ơn bạn. Đánh giá món hàng nhé');
acts.escalate = b => sent(b, b, 'escalate', {}, 'Chuse đã nhận, sẽ xem và trả lời');
acts.askCancel = b => open(`<form id="askCancelForm" class="stack" data-id="${b.dataset.id}" data-v="${b.dataset.v}" novalidate><h2>Xin hủy đơn</h2><p>Shop đang gói hàng nên cần shop đồng ý. Shop không trả lời trong ${ASK_CANCEL * 24} giờ thì đơn tự hủy.</p><fieldset class="types whys"><legend>Vì sao bạn muốn hủy?</legend>${pick('reason', WHY_CANCEL)}</fieldset><p class="err" id="e-ask" role="alert"></p><button class="btn wide">Gửi cho shop</button></form>`);
forms.askCancelForm = (f, b) => { const reason = new FormData(f).get('reason'); if (!reason) return void ($('#e-ask').textContent = 'Chọn một lý do.'); return sent(f, b, 'askcancel', { reason }, 'Đã gửi cho shop'); };
acts.askReturn = b => open(`<form id="returnForm" class="stack" data-id="${b.dataset.id}" data-v="${b.dataset.v}" novalidate><h2>Trả hàng, hoàn tiền</h2><fieldset class="types whys"><legend>Shop trả lời trong ${ANSWER} ngày. Không trả lời thì Chuse xử.</legend>${pick('reason', WHY_RETURN)}</fieldset>${field('rtnote', 'Tả rõ vấn đề', '<textarea id="f-rtnote" name="note" rows="3" maxlength="300" placeholder="Rách đường chỉ ở vai áo"></textarea>')}${picBox('Có ảnh thì shop và Chuse xử nhanh hơn.')}<p class="err" id="e-return" role="alert"></p><button class="btn wide">Gửi yêu cầu</button></form>`);
forms.returnForm = (f, b) => { const v = Object.fromEntries(new FormData(f)), bad = !v.reason ? 'Chọn một lý do.' : v.note.trim().length < 10 ? 'Tả rõ hơn một chút, ít nhất 10 chữ cái.' : going ? 'Chờ ảnh tải lên xong nhé.' : ''; $('#e-return').textContent = bad; return bad ? undefined : sent(f, b, 'return', { ...v, photos: pics }, 'Đã gửi cho shop'); };
acts.rate = b => { const d = b.dataset; open(`<form id="rateForm" class="stack" data-id="${d.id}" data-v="${d.v}" data-item="${esc(d.item)}" novalidate><h2>Món này thế nào?</h2><fieldset class="types rate"><legend>Số sao</legend>${pick('stars', [1, 2, 3, 4, 5], d.stars, n => n + ' ★')}</fieldset><fieldset class="types rate"><legend>Bé mặc size này</legend>${pick('fit', FITS, d.fit)}</fieldset>${field('rbody', 'Nói thêm, nếu muốn', `<textarea id="f-rbody" name="body" rows="3" maxlength="500">${esc(d.body)}</textarea>`, d.stars ? 'Chỉ sửa được một lần.' : 'Ai xem món này cũng đọc được.')}${picBox('Chụp món đồ, đừng chụp rõ mặt bé.')}<p class="err" id="e-rate" role="alert"></p><button class="btn wide">Gửi đánh giá</button></form>`); };
forms.rateForm = (f, b) => { const v = Object.fromEntries(new FormData(f)); if (!v.stars) return void ($('#e-rate').textContent = 'Chọn số sao.'); if (going) return void ($('#e-rate').textContent = 'Chờ ảnh tải lên xong nhé.'); return sent(f, b, 'review', { ...v, photos: pics, stars: +v.stars, item: f.dataset.item }, 'Đã đăng đánh giá'); };

/* ---------- Reviews on the product page ---------- */
const says = (r, more = '') => `<li><p>${stars(r.stars)} <b>${esc(r.who)}</b> <small>${when(r.created)}</small></p><small>Size ${esc(r.bought)}${r.fit ? `, mặc ${r.fit.toLowerCase()}` : ''}</small>${r.body ? `<p>${esc(r.body)}</p>` : ''}${shotsRow(r.photos)}${r.reply ? `<p class="replied"><b>Shop trả lời</b> ${esc(r.reply)}</p>` : ''}${more}</li>`;
export const reviewsBox = i => i.votes ? `<section class="band"><h2>Đánh giá</h2>${scoreLine(i)}<div id="says"><p class="hint">Đang tải…</p></div></section>` : '';
export async function fillReviews(i) {
  if (!i.votes) return;
  let list; try { list = (await api('GET', `items/${i.id}/reviews`)).reviews; } catch (e) { if (location.pathname === '/sp/' + i.id) show('#says', `<p class="err">${esc(e.message)}</p>`); return; }
  if (location.pathname !== '/sp/' + i.id) return;
  const fits = list.filter(r => r.fit), top = FITS.map(t => [t, fits.filter(r => r.fit === t).length]).sort((a, b) => b[1] - a[1])[0];
  show('#says', `${fits.length > 2 ? `<p><b>${top[1]}/${fits.length}</b> khách nói mặc ${top[0].toLowerCase()}.</p>` : ''}<ul class="says">${list.map(r => says(r, S.me?.role === 'admin' ? `<button class="plainBtn" data-act="hideReview" data-id="${r.id}">Ẩn đánh giá</button>` : '')).join('')}</ul>`);
}
acts.hideReview = b => sure(b, 'Ẩn thật?') && busy(b, async () => { await api('DELETE', 'admin/reviews/' + b.dataset.id); await again('Đã ẩn đánh giá'); });

/* ---------- Seller ---------- */
export const openRet = o => ['ask', 'agreed', 'chuse'].includes(o.ret?.state);
const askForm = o => asking(o) ? `<div class="warn"><b>Khách xin hủy đơn này</b><p>Lý do: ${esc(o.ask_why)}. Hủy theo ý khách thì shop không bị điểm phạt.</p></div><p class="hint">Trả lời trước ${when(o.ask_at + ASK_CANCEL * DAY)}, quá hạn thì đơn tự hủy.</p><form class="stack" id="askAnswerForm" data-id="${o.id}">${field('askno-' + o.id, 'Không đồng ý thì ghi lý do, khách sẽ thấy', `<input id="f-askno-${o.id}" name="reason" maxlength="200" placeholder="Hàng đã đưa cho shipper rồi">`)}<div class="doing"><button type="button" class="ok" data-act="askYes" data-id="${o.id}">Đồng ý hủy</button><button>Không đồng ý</button></div></form>` : '';
export const sellerAfter = o => askForm(o) + (LIMIT[o.state] && o.eta_to ? `<p>${o.prep ? `Đơn đặt trước ${o.prep} ngày. ` : ''}Khách được hẹn nhận ${span([o.eta_from, o.eta_to])}</p>` : '') + dueLine(o) + retBox(o.ret) + (o.ret?.state === 'ask' ? `<p class="hint">Trả lời trước ${when(o.ret.updated + ANSWER * DAY)}, quá hạn thì Chuse xử.</p><form class="stack" id="answerForm" data-id="${o.id}">${field('answer', 'Từ chối thì ghi lý do, khách sẽ thấy', '<input id="f-answer" name="reason" maxlength="200">')}<div class="doing"><button type="button" class="ok" data-act="agree" data-id="${o.id}">Đồng ý nhận trả hàng</button><button>Từ chối</button></div></form>`
  : o.ret?.state === 'agreed' ? `<p class="hint">Gọi khách hẹn lấy hàng về, rồi chuyển khoản hoàn ${money(o.total)}.</p><div class="doing"><button class="ok" data-act="refunded" data-id="${o.id}">Đã hoàn tiền cho khách</button></div>` : '');
const q = () => location.pathname.startsWith('/quan-tri') ? '?shop=chuse' : '';
acts.agree = b => sure(b, 'Đồng ý trả hàng?') && busy(b, async () => { await api('POST', `returns/${b.dataset.id}${q()}`, { ok: true }); await again('Đã báo khách'); });
acts.askYes = b => sure(b, 'Hủy đơn thật?') && busy(b, async () => { await api('POST', `sold/${b.dataset.id}/askcancel${q()}`, { ok: true }); await again('Đã hủy đơn, hàng về lại kho'); });
forms.askAnswerForm = (f, b) => { const reason = f.reason.value.trim(); if (reason.length < 5) { $('.err', f).textContent = 'Ghi lý do để khách biết.'; return f.reason.focus(); } return busy(b, async () => { await api('POST', `sold/${f.dataset.id}/askcancel${q()}`, { reason }); await again('Đã báo khách'); }); };
acts.refunded = b => sure(b, 'Đã chuyển tiền rồi?') && busy(b, async () => { await api('POST', `returns/${b.dataset.id}${q()}`, { refunded: true }); await again('Xong, đơn này không tính phí'); });
forms.answerForm = (f, b) => { const reason = f.reason.value.trim(); if (reason.length < 5) { $('.err', f).textContent = 'Ghi lý do để khách biết.'; return f.reason.focus(); } return busy(b, async () => { await api('POST', `returns/${f.dataset.id}${q()}`, { reason }); await again('Đã từ chối, khách có thể nhờ Chuse xử'); }); };

export async function sellerReviews(shell, sub) {
  const at = location.pathname, { reviews } = await api('GET', 'reviews' + q()); if (location.pathname !== at) return;
  shell(sub, `<section class="band"><h2>Đánh giá của khách</h2><ul class="says">${reviews.map(r => says({ ...r, reply: '' }, `<small>${esc(r.item)}</small><form class="replyForm" id="replyForm" data-id="${r.id}"><label>Shop trả lời<input name="text" maxlength="300" value="${esc(r.reply)}"></label><button class="pill">Lưu</button></form>`)).join('') || '<li>Chưa có đánh giá nào.</li>'}</ul></section>`);
}
forms.replyForm = (f, b) => { const text = f.text.value.trim(); return text.length < 2 ? f.text.focus() : busy(b, async () => { await api('POST', `reviews/${f.dataset.id}${q()}`, { text }); say('Đã lưu câu trả lời'); }); };

export async function sellerMoney(shell, sub) {
  const at = location.pathname, { months, wait, bank } = await api('GET', 'money' + q()); if (location.pathname !== at) return;
  shell(sub, `<section class="band"><h2>Doanh thu</h2><p>Khách trả tiền mặt khi nhận, shipper đưa thẳng cho shop. Bảng này tính đơn đã giao xong, trừ đơn hoàn tiền.</p><p>Đang chờ giao: <b>${wait.orders} đơn, ${money(wait.goods)}</b></p>
    ${months.length ? `<div class="scrollX"><table class="cash"><thead><tr><th>Tháng</th><th>Đơn</th><th>Tiền hàng</th><th>Ship thu hộ</th><th>Phí Chuse</th><th>Còn lại</th><th>Đóng phí</th></tr></thead><tbody>${months.map(m => `<tr><th>${m.month.split('-').reverse().join('/')}</th><td>${m.orders}</td><td>${money(m.goods)}</td><td>${money(m.ship)}</td><td>${money(m.fee)}</td><td><b>${money(m.goods - m.fee)}</b></td><td>${!m.fee ? '' : m.paid >= m.fee ? 'Đã đóng' : m.month >= dayKey().slice(0, 7) ? 'Chưa chốt' : `Còn ${money(m.fee - m.paid)}`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="gap">Chưa có đơn nào giao xong.</p>'}${bank ? `<p>Hết tháng, chuyển phí tới: <b>${esc(bank)}</b>. Ghi tên shop trong nội dung.</p>` : ''}</section>`);
}
export function strikesHtml(list) {
  if (!list?.length) return '';
  const n = list.reduce((a, x) => a + x.points, 0);
  return `<details class="warn points"><summary><b>${n} điểm phạt</b> trong ${STRIKES.days} ngày qua${n >= STRIKES.stop ? ', shop tạm chưa đăng món mới được' : `. Tới ${STRIKES.stop} điểm thì ngưng đăng món mới`}</summary><ul>${list.map(x => `<li>${esc(x.why)}, ${x.points} điểm, ${when(x.created)}</li>`).join('')}</ul></details>`;
}

/* ---------- Admin: returns the shop and the buyer could not settle ---------- */
export const deskReturns = list => `<section class="band orders"><h2>Trả hàng chờ Chuse xử</h2>${list.map(r => `<article class="order"><header><div><h3>Đơn ${r.code}</h3><p>${esc(r.goods)}, ${money(r.total)}</p></div></header><p>Khách <b>${esc(r.name)}</b> <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a><br>Shop <b>${esc(r.shop)}</b>${r.shop_phone ? ` <a href="tel:${esc(r.shop_phone)}">${esc(r.shop_phone)}</a>` : ''}</p>${retBox(r)}<form class="stack" id="decideForm" data-id="${r.order_id}">${field('why-' + r.order_id, 'Lý do, hai bên sẽ thấy', `<input id="f-why-${r.order_id}" name="reason" maxlength="200">`)}<div class="doing"><button class="ok" value="yes">Khách đúng, cho trả hàng</button><button value="no">Shop đúng</button></div></form></article>`).join('') || '<p>Không có yêu cầu nào.</p>'}</section>`;
forms.decideForm = (f, b) => { const reason = f.reason.value.trim(); if (reason.length < 5) { $('.err', f).textContent = 'Ghi lý do để hai bên biết.'; return f.reason.focus(); } return busy(b, async () => { await api('POST', 'admin/returns/' + f.dataset.id, { ok: b.value === 'yes', reason }); await again('Đã xử xong'); }); };
export const deskFees = (fees, shops) => `<section class="band"><h2>Thu phí shop</h2><p>Phí tính theo đơn giao xong trong tháng, giờ Việt Nam. Hết tháng mới chốt. Nhận tiền rồi thì bấm “Đã thu”, shop sẽ được báo.</p>${fees.length ? `<div class="scrollX"><table class="cash"><thead><tr><th>Shop</th><th>Tháng</th><th>Phí</th><th>Đã thu</th><th></th></tr></thead><tbody>${fees.map(f => { const s = shops.find(s => s.id === f.shop), due = f.fee - f.paid; return `<tr><th>${esc(s?.name)}<br><a href="tel:${esc(s?.phone)}">${esc(s?.phone)}</a></th><td>${f.month.split('-').reverse().join('/')}</td><td>${money(f.fee)}</td><td>${money(f.paid)}</td><td>${f.open ? 'Chưa chốt' : due > 0 ? `<button class="pill dark" data-act="paid" data-id="${f.shop}" data-v="${f.month}" data-n="${due}">Đã thu ${money(due)}</button>` : `${due < 0 ? `Thu dư ${money(-due)}` : 'Xong'}`}${f.paid ? ` <button class="plainBtn" data-act="unpaid" data-id="${f.shop}" data-v="${f.month}">Bỏ đánh dấu</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="gap">Chưa có phí nào phát sinh.</p>'}</section>`;
acts.paid = b => sure(b, 'Đã nhận đủ tiền?') && busy(b, async () => { await api('POST', 'admin/fees', { shop: b.dataset.id, month: b.dataset.v, amount: +b.dataset.n }); await again('Đã ghi nhận'); });
acts.unpaid = b => sure(b, 'Bỏ thật?') && busy(b, async () => { await api('DELETE', `admin/fees/${b.dataset.id}/${b.dataset.v}`); await again('Đã bỏ đánh dấu'); });
acts.forgive = b => sure(b, 'Xóa hết điểm?') && busy(b, async () => { await api('DELETE', 'admin/strikes/' + b.dataset.id); await again('Đã xóa điểm phạt'); });
acts.points = b => busy(b, async () => { show('#pt-' + b.dataset.id, strikesHtml((await api('GET', 'admin/strikes/' + b.dataset.id)).strikes)); });
