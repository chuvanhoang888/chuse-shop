// Shared by every page: the data from the server, small DOM helpers, and the table of button actions.
import { money, priceOf, saleOf, SIZES } from './price.js';
import { PALETTE } from './art.js';
import { photoFor } from './rules.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const main = $('#main'), cartBox = $('#cart'), sheet = $('#sheet'), toast = $('#toast');
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export { plain } from './find.js';
export const load = (k, d) => { try { return JSON.parse(localStorage.getItem('chuse.' + k)) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem('chuse.' + k, JSON.stringify(v)); } catch { /* private mode */ } };
export const digits = v => +String(v).replace(/\D/g, '').slice(0, 9);
export const amount = n => n ? n.toLocaleString('vi-VN') : '';
export { money };

export const S = { me: null, items: [], shops: {}, settings: { fee: 6, ship: 25000, off: [], lines: [], openShops: false, daily: false }, wallet: null, likes: [], codes: [], pet: null, birth: null, hasShop: false, todo: 0, desk: 0 };
export async function api(method, path, data) {
  let r; try { r = await fetch('/api/' + path, { method, headers: data ? { 'content-type': 'application/json' } : {}, body: data && JSON.stringify(data) }); } catch { throw Object.assign(new Error('Mất mạng rồi. Kiểm tra kết nối rồi thử lại nhé.'), { data: {} }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Có lỗi, thử lại nhé.'), { status: r.status, data: d });
  return d;
}
export async function refresh() {
  const d = await api('GET', 'boot');
  Object.assign(S, d, { shops: Object.fromEntries(d.shops.map(s => [s.id, s])) });
  S.items = d.items.filter(i => S.shops[i.shop]);
}

/* ---------- Goods ---------- */
export const byId = id => S.items.find(i => i.id === id);
export const promosOf = i => S.shops[i.shop].promos;
export const price = i => priceOf(i, promosOf(i)), off = i => saleOf(i, promosOf(i));
export const priceHtml = i => off(i) ? `${money(price(i))} <s>${money(i.price)}</s>` : money(i.price);
export const left = (i, color, size) => i.stock[`${color}-${size}`] || 0;
export const sizesOf = i => SIZES.filter(z => i.colors.some(c => `${c}-${z}` in i.stock));
export const hasSize = (i, z, color) => (color == null ? i.colors : [color]).some(c => left(i, c, z) > 0);
export const tint = (i, c = i.colors[0]) => PALETTE[c][3];
export const media = k => '/media/' + k;
export const pic = (i, n = 0) => i.photos[n] ? `<img class="garment" src="${media(i.photos[n])}" alt="${esc(i.name)}" loading="lazy" decoding="async">` : '<span class="noPic">Chưa có ảnh</span>';
export const picIn = (i, color) => pic(i, photoFor(i, color)); // the item in one colour
export const feeText = () => S.settings.fee.toLocaleString('vi-VN') + '%';

/* ---------- Page helpers ---------- */
export const acts = {}, forms = {}, inputs = []; // filled by each page module
export const closeBtn = '<button class="close" data-act="close" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
export const show = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
let toastTimer;
export function say(text, scene = '') {
  toast.textContent = text;
  if (scene) toast.insertAdjacentHTML('afterbegin', `<span aria-hidden="true">${scene}</span>`);
  if (!toast.showPopover) return;
  if (toast.matches(':popover-open')) toast.hidePopover();
  toast.showPopover(); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.hidePopover(), Math.max(2400, text.length * 70));
}
export const nav = { go: null, draw: null }; // set by app.js: go(path) opens a page, draw() redraws the current one in place
// Redrawing replaces the pressed button, so give focus back to its twin.
export const refocus = b => { const d = b.dataset, root = sheet.open ? sheet : main; $(`[data-act=${d.act}]${['i', 's', 'v', 'id'].filter(k => d[k]).map(k => `[data-${k}="${CSS.escape(d[k])}"]`).join('')}`, root)?.focus({ preventScroll: true }); };
// Runs a request with its button switched off, so a slow line cannot send it twice.
export async function busy(b, f) {
  if (b?.disabled) return; if (b) { b.disabled = true; b.setAttribute('aria-busy', 'true'); }
  try { return await f(); } catch (e) { if (e.status === 401 && S.me) { S.me = null; say('Phiên đăng nhập đã hết. Đăng nhập lại nhé'); nav.go('/tai-khoan'); } else say(e.message); }
  finally { if (b?.isConnected) { b.disabled = false; b.removeAttribute('aria-busy'); } }
}
export const field = (f, label, html, hint = '') => `<div class="fld" data-err="${f}"><label for="f-${f}">${label}</label>${html}${hint ? `<small>${hint}</small>` : ''}<p class="err" id="e-${f}"></p></div>`;
export const fine = k => { const box = $(`[data-err="${k}"]`); if (box?.classList.contains('bad')) { box.classList.remove('bad'); $('#e-' + k).textContent = ''; } };
export function flag(errs) { // shows every problem and moves to the first; true when there is one
  let first = null;
  for (const k in errs) { const box = $(`[data-err="${k}"]`); if (!box) continue; $('#e-' + k).textContent = errs[k] || ''; box.classList.toggle('bad', !!errs[k]); if (errs[k] && !first) first = box; }
  if (first) { first.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); $('input,button,select,textarea', first)?.focus({ preventScroll: true }); }
  return !!first;
}
export const phoneOk = v => /^0\d{9}$/.test(String(v).replace(/[\s.-]/g, '').replace(/^\+?84/, '0'));
export const when = t => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' });
export const dayText = k => k.split('-').reverse().slice(0, 2).map(Number).join('/');

/* ---------- Files: photos are shrunk on the phone, videos go up as they are with a progress count ---------- */
async function shrink(file, square) {
  const img = await createImageBitmap(file), side = Math.min(img.width, img.height), c = document.createElement('canvas'), k = Math.min(1, (square ? 1200 : 2000) / (square ? side : Math.max(img.width, img.height)));
  const w = square ? side : img.width, h = square ? side : img.height; c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, c.width, c.height); img.close();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Ảnh không đọc được.')), 'image/jpeg', .84));
}
export async function sendFile(kind, file, progress, path = 'media', asIs) {
  let blob = file;
  if (asIs) { /* already the right size */ }
  else if (kind !== 'video') { try { blob = await shrink(file, kind === 'photo'); } catch { throw new Error('Ảnh không đọc được. Dùng ảnh JPG hoặc PNG nhé.'); } }
  else if (file.size > 6e7) throw new Error('Video nặng quá, tối đa 60 MB. Quay ngắn lại khoảng 15–30 giây nhé.');
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', `/api/${path}?kind=${kind}`);
    x.upload.onprogress = e => progress?.(Math.round(e.loaded / e.total * 100));
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* not ours */ } x.status === 200 ? ok(d.key) : no(new Error(d.error || 'Tải lên chưa được, thử lại nhé.')); };
    x.onerror = () => no(new Error('Mất mạng khi tải lên. Thử lại nhé.')); x.send(blob);
  });
}
