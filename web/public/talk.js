// Notices and chat.
import { S, $, acts, api, busy, esc, forms, inputs, load, main, media, nav, refresh, save, say, sendFile, show, when } from './core.js';

import { allowSteps } from './allow.js';
import { ACCEPT } from './rules.js';

/* ---------- Notices ---------- */
let unread = 0, last = 0;
const bell = n => { unread = n; const b = $('.bell'); b.hidden = !S.me; const c = $('.need', b); c.hidden = !n; c.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-label', n ? `Thông báo, ${n} tin mới` : 'Thông báo'); };
const runs = () => S.hasShop || S.me?.role === 'admin', urgent = n => /^\/(ban-hang|quan-tri)\/don/.test(n.url) && /^Đơn mới|chờ shop nhận|xin hủy/.test(n.title); // orders a shop has to act on
export async function check() { // quiet: a failed look is simply tried again
  if (!S.me) return bell(0);
  try {
    const d = await api('GET', 'news'), fresh = last ? d.notices.filter(n => !n.seen && n.created > last) : [], job = fresh.find(urgent), top = fresh[0]; last = Math.max(last || 1, d.notices[0]?.created || 0); bell(d.unread);
    if (job) orderIn(job, fresh.filter(urgent).length); else if (top && location.pathname !== '/thong-bao' && !location.pathname.startsWith(top.url)) say(top.title);
    if (top) refresh().then(nav.badges, () => {}); return d;
  } catch { return null; }
}
setInterval(() => { if (runs()) check(); }, 3e4); // a shop's tab keeps listening in the background
setInterval(() => { if (!document.hidden && !runs()) check(); }, 6e4);
addEventListener('visibilitychange', () => { if (!document.hidden) check(); });

/* ---------- A new order: a sound and a card that stays until it is dealt with ---------- */
let audio = null; const loud = () => load('ting', true);
document.addEventListener('pointerdown', () => { if (!runs()) return; try { audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume(); } catch { /* no sound on this device */ } }); // browsers stay silent until the first touch
function ting() {
  if (!audio || audio.state !== 'running') return;
  [[1319, 0], [1760, .16]].forEach(([hz, at]) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .95); });
}
async function orderIn(n, count) {
  if (loud()) ting(); const box = $('#orderPop');
  box.innerHTML = `<div><b>${count > 1 ? `${count} tin về đơn hàng` : esc(n.title)}</b><p>${/xin hủy/.test(n.title) ? 'Khoan giao cho shipper, trả lời khách trước nhé.' : 'Nhận sớm, khách yên tâm hơn.'}</p></div><a class="pill dark" href="${esc(n.url)}" data-act="popOff">Xem đơn</a><button class="x" data-act="popOff" aria-label="Đóng">×</button>`;
  if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); }
  if (location.pathname === n.url && !document.activeElement?.matches('input,textarea') && !$('#refuseForm') && !$('dialog[open]')) { const y = scrollY; await nav.draw(); scrollTo(0, y); }
}
acts.popOff = () => $('#orderPop').hidePopover?.();
acts.ting = b => { const on = !loud(); save('ting', on); if (on) ting(); fillPush(); };

const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, phone = /iPhone|iPad/.test(navigator.userAgent);
const sub = async () => can ? (await navigator.serviceWorker.getRegistration('/sw.js'))?.pushManager.getSubscription() : null;
let boxHtml = ''; // kept, so redrawing a page does not make the box blink
const rest = () => seller() && !location.pathname.endsWith('/don') && load('pushLater', 0) > Date.now(); // "later" lasts a day, and never on the orders page
export const pushBox = () => `<div id="pushBox">${rest() ? '' : boxHtml}</div>`;
export async function fillPush() {
  if (!$('#pushBox')) return; const on = await sub().catch(() => null), shop = seller(), orders = shop && location.pathname.endsWith('/don');
  const more = shop && !orders ? '<button class="plainBtn" data-act="pushLater">Để sau</button>' : '', ask = shop ? 'Bật báo tin để không lỡ đơn' : 'Báo về máy khi có đơn hoặc tin nhắn mới';
  const sound = orders ? `<button class="plainBtn" data-act="ting" aria-pressed="${loud()}">Tiếng “ting” khi có đơn: ${loud() ? 'bật' : 'tắt'}</button>` : '';
  boxHtml = !can ? `<div class="payBox"><b>${shop ? ask : 'Muốn điện thoại báo khi có tin mới?'}</b><p>${phone ? 'Bấm Chia sẻ, chọn “Thêm vào MH chính”, rồi mở Chuse từ biểu tượng đó.' : 'Trình duyệt này chưa hỗ trợ. Dùng Chrome, Edge hoặc Firefox nhé.'}</p>${more}</div>`
    : on ? (shop && !orders ? '' : '<p class="pushOn">Máy này đang nhận báo. <button class="pill" data-act="pushTry">Gửi thử</button> <button class="plainBtn" data-act="pushOff">Tắt</button></p>')
    : Notification.permission === 'denied' ? `<div class="payBox"><b>Trình duyệt đang chặn báo tin từ Chuse</b><p>Mở lại theo ${allowSteps(navigator.userAgent).length} bước:</p><ol>${allowSteps(navigator.userAgent).map(s => `<li>${s}</li>`).join('')}</ol>${more}</div>`
    : `<div class="payBox"><b>${ask}</b><p>${shop ? `Có đơn là máy báo ngay, không cần mở sẵn web. Quá ${ACCEPT} ngày không nhận thì đơn tự hủy.` : 'Không cần mở sẵn web.'}</p><span><button class="pill dark" data-act="pushOn">Bật báo tin</button> ${more}</span></div>`;
  boxHtml += sound; if (rest()) boxHtml = ''; show('#pushBox', boxHtml);
}
let perm = can ? Notification.permission : ''; // the box follows a change made in the browser's own settings, without a reload
const recheck = () => { if (!can || Notification.permission === perm) return; const was = perm; perm = Notification.permission; if ($('#pushBox')) { fillPush(); if (was === 'denied') say('Đã mở quyền. Bấm “Bật báo tin” là xong'); } };
if (can) { navigator.permissions?.query({ name: 'notifications' }).then(p => { p.onchange = recheck; }, () => {}); addEventListener('focus', recheck); addEventListener('visibilitychange', recheck); }
acts.pushLater = () => { save('pushLater', Date.now() + 864e5); fillPush(); };
acts.pushTry = b => busy(b, async () => { const { sent } = await api('POST', 'push/test'); say(sent ? 'Đã gửi. Chờ vài giây; không thấy thì xem cài đặt thông báo của máy' : 'Chưa gửi được. Tắt rồi bật lại báo tin nhé'); });
const key = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
acts.pushOn = b => busy(b, async () => {
  if (await Notification.requestPermission() !== 'granted') { fillPush(); return say('Bạn chưa cho phép báo tin'); }
  await navigator.serviceWorker.register('/sw.js'); const reg = await navigator.serviceWorker.ready;
  let s; try { s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key((await api('GET', 'push')).key) }); } catch (e) { throw e.status ? e : new Error('Trình duyệt chưa bật được báo tin. Thử lại sau nhé.'); }
  await api('POST', 'push', { endpoint: s.endpoint }); await fillPush(); if ($('[data-act=pushTry]')) return say('Đã bật. Bấm “Gửi thử” để kiểm tra'); const { sent } = await api('POST', 'push/test'); say(sent ? 'Đã bật và gửi một tin thử tới máy này' : 'Đã bật báo tin trên máy này');
});
export async function pushOff() { const s = await sub().catch(() => null); if (!s) return; await api('DELETE', 'push', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe().catch(() => {}); }
acts.pushOff = b => busy(b, async () => { await pushOff(); fillPush(); say('Đã tắt báo tin trên máy này'); });
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (typeof e.data?.go === 'string' && e.data.go.startsWith('/')) nav.go(e.data.go); });

export async function newsPage() {
  if (!S.me) return nav.go('/tai-khoan?ve=/thong-bao', true);
  main.innerHTML = '<p class="loading">Đang tải…</p>'; const d = await check(); if (location.pathname !== '/thong-bao') return;
  if (!d) { main.innerHTML = '<section class="band"><h1>Chưa tải được thông báo</h1><button class="pill dark gap" data-act="redraw">Thử lại</button></section>'; return; }
  main.innerHTML = `<section class="band news"><div class="bandHead"><h1>Thông báo</h1>${d.unread ? '<button class="pill" data-act="allSeen">Đánh dấu đã xem hết</button>' : ''}</div>${pushBox()}<ul>${d.notices.map(n => `<li class="${n.seen ? '' : 'new'}"><a href="${esc(n.url)}" data-act="seen" data-id="${n.id}"><b>${esc(n.title)}</b><small>${when(n.created)}</small></a></li>`).join('') || '<li>Chưa có thông báo nào.</li>'}</ul></section>`; fillPush();
}
acts.redraw = () => nav.draw();
acts.seen = b => { api('POST', 'news', { id: b.dataset.id }).then(check, () => {}); }; // the link itself still opens
acts.allSeen = b => busy(b, async () => { await api('POST', 'news', {}); await newsPage(); });

/* ---------- Chat: buyers use the site page, shops the same page inside their own frame ---------- */
let c = null, timer = 0;
const seller = () => /^\/(ban-hang|quan-tri)/.test(location.pathname), desk = () => location.pathname.startsWith('/quan-tri'), q = (more = '') => '?' + [desk() && 'shop=chuse', more].filter(Boolean).join('&');
const listHtml = (list, base) => `<ul class="chatList">${list.map(x => `<li class="${x.fresh ? 'new' : ''}"><a href="${base}/${x.id}"><b>${esc(x.name)}</b>${x.fresh ? ` <b class="num">${x.fresh}</b>` : ''}<span>${esc(x.last)}</span><small>${when(x.updated)}</small></a></li>`).join('') || '<li>Chưa có tin nhắn nào.</li>'}</ul>`;
const bubble = m => `<li class="${m.mine ? 'out' : ''}">${m.item ? `<a class="about" href="/sp/${m.item_id}">Về món: ${esc(m.item)}</a>` : ''}${m.photo ? `<a href="${media(m.photo)}" target="_blank" rel="noopener"><img src="${media(m.photo)}" alt="Ảnh đã gửi" loading="lazy"></a>` : ''}${m.body ? `<p>${esc(m.body)}</p>` : ''}<small>${when(m.created)}</small></li>`;
export async function chatPage(ref, put, sub) { // ref: '' for the list
  const at = location.pathname, base = at.match(/^(.*\/tin-nhan)/)[1], frame = html => { if (put) put(sub, html); else main.innerHTML = html; }; clearTimeout(timer);
  if (!S.me) return nav.go('/tai-khoan?ve=' + encodeURIComponent(at + location.search), true);
  frame('<p class="loading">Đang tải…</p>');
  try {
    if (!ref) { const { chats } = await api('GET', 'chats' + q(seller() ? 'side=shop' : '')); if (location.pathname === at) { frame(`<section class="band"><h2 class="h1">Tin nhắn</h2>${put ? '' : pushBox()}${listHtml(chats, base)}</section>`); fillPush(); } return; }
    c = { at, path: 'chats/' + (seller() ? ref : 's-' + ref), n: 0, photo: '', item: new URLSearchParams(location.search).get('mon') || '' };
    const mine = c, d = await api('GET', c.path + q()); if (location.pathname !== at || c !== mine) return;
    const item = c.item && S.items.find(i => i.id === c.item && i.shop === ref); if (!item) c.item = '';
    frame(`<section class="band chat"><div class="bandHead"><h2 class="h1">${esc(d.name)}</h2><a class="pill" href="${base}">Tất cả tin nhắn</a></div><p class="hint">${seller() ? 'Trả lời nhanh giúp khách yên tâm đặt hàng.' : 'Đừng chuyển khoản trước hay mua ngoài Chuse. Chuse không giúp được khi có chuyện.'}</p><ol id="talk" aria-live="polite" tabindex="0" aria-label="Nội dung trò chuyện"></ol>
      <form id="chatForm">${item ? `<p class="hint" id="chatItem">Hỏi về món: <b>${esc(item.name)}</b></p>` : ''}<div id="chatPic"></div><label class="addPic" aria-label="Gửi ảnh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg><input id="f-chatpic" type="file" accept="image/*"></label><textarea name="text" rows="1" maxlength="1000" aria-label="Tin nhắn" placeholder="Nhắn gì đó"></textarea><button class="btn">Gửi</button></form></section>`);
    add(d.messages); $('#chatForm').scrollIntoView({ block: 'end' }); check(); loop(mine);
  } catch (e) { if (location.pathname === at) frame(`<section class="band"><h1>${esc(e.message)}</h1><a class="pill dark gap" href="${base}">Tất cả tin nhắn</a></section>`); }
}
function add(list) {
  const box = $('#talk'); if (!box) return; const fresh = list.filter(m => m.n > c.n), low = box.scrollHeight - box.scrollTop - box.clientHeight < 80; if (!fresh.length) return;
  c.n = fresh.at(-1).n; box.insertAdjacentHTML('beforeend', fresh.map(bubble).join('')); if (low || fresh.some(m => m.mine)) box.scrollTop = box.scrollHeight;
}
const pull = async mine => { const d = await api('GET', mine.path + q('since=' + mine.n)); if (c === mine && location.pathname === mine.at) add(d.messages); };
function loop(mine) { clearTimeout(timer); timer = setTimeout(async () => { if (c !== mine || location.pathname !== mine.at || !$('#talk')) return; if (!document.hidden) await pull(mine).catch(() => {}); loop(mine); }, 5000); }
const picHtml = () => show('#chatPic', c.photo ? `<span class="picked"><img src="${media(c.photo)}" alt="Ảnh sắp gửi"><button type="button" class="x" data-act="dropChatPic" aria-label="Bỏ ảnh">×</button></span>` : '');
acts.dropChatPic = () => { c.photo = ''; picHtml(); };
forms.chatForm = (f, b) => { const text = f.text.value.trim(), mine = c; if (mine.up) return say('Chờ ảnh tải lên xong nhé'); if (!text && !mine.photo) return f.text.focus(); return busy(b, async () => { await api('POST', mine.path + q(), { text, photo: mine.photo, item: mine.item }); mine.photo = mine.item = ''; if (c !== mine || !f.isConnected) return; f.text.value = ''; $('#chatItem')?.remove(); picHtml(); f.text.focus(); await pull(mine); }); };
inputs.push(async e => { const t = e.target; if (t.id !== 'f-chatpic' || !t.files[0]) return; const mine = c; mine.up = true; show('#chatPic', '<p class="hint">Đang tải ảnh…</p>'); try { mine.photo = await sendFile('proof', t.files[0]); } catch (err) { say(err.message); } mine.up = false; t.value = ''; if (c === mine) picHtml(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.form?.id === 'chatForm' && e.target.name === 'text' && matchMedia('(hover:hover)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } });
