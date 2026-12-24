// Starts the site: routes, menu, washing-line motion and one set of event listeners for every page.
import { S, $, $$, acts, busy, calm, esc, forms, inputs, main, nav, refresh } from './core.js';
import { detail, home, nail, salePage, shopPage, soonPage, st, untilMidnight } from './shop.js';
import { checkout, orderPage, sync } from './cart.js';
import { accountPage } from './me.js';
import { joinLikes } from './likes.js';
import { joinPet } from './pet.js';
import { sellPage } from './sell.js';
import { deskPage } from './desk.js';
import { chatPage, check, newsPage } from './talk.js';
import { policyPage } from './policy.js';
import { worlds } from './worlds.js';
import { isLocal } from './rules.js';
import './look.js';
import { dressPage } from './feast.js';
import './pull.js';
import { DRAWN, drawn, duck, handSvg } from './art.js';

if (location.protocol === 'http:' && !isLocal(location.hostname)) location.replace('https:' + location.href.slice(5));

const lost = () => { main.innerHTML = `<section class="band lost">${duck('seek')}<h1>Không tìm thấy trang này</h1><p>Món đồ có thể đã ngừng bán.</p><a class="pill dark" href="/">Xem đồ cho bé</a></section>`; };
function match(path) { // [kind, page, world]
  const p = path.replace(/\/+$/, '') || '/', x = p.split('/');
  if (p === '/') return ['home', home];
  if (p === '/sale') return ['sale', salePage];
  if (p === '/dat-hang') return ['order', checkout];
  if (x[1] === 'tai-khoan') return ['me', () => accountPage(p.slice(10))];
  if (p === '/thong-bao') return ['news', newsPage];
  if (p === '/chinh-sach') return ['policy', policyPage];
  if (x[1] === 'tin-nhan') return ['chat', () => chatPage(x[2] || '')];
  if (x[1] === 'ban-hang') return ['sell', () => sellPage(p.slice(9))];
  if (x[1] === 'quan-tri') return ['admin', () => deskPage(p.slice(9))];
  if (x[1] === 'don' && x[2]) return ['me', () => orderPage(x[2])];
  if (x[1] === 'sp') { const i = S.items.find(i => i.id === x[2]); return i ? ['detail', () => detail(i, new URLSearchParams(location.search)), 'kids', i] : ['lost', lost]; }
  if (x[1] === 'shop' && S.shops[x[2]]) return ['front', () => shopPage(S.shops[x[2]])];
  const w = worlds().find(w => w.path === p); if (w) return [w.id, w.id === 'nail' ? nail : () => soonPage(w), w.id];
  return ['lost', lost];
}
let kind = null, item = null;
function render(keepPlace) {
  const [k, page, world = 'kids', i] = match(location.pathname), known = worlds().some(w => w.id === world); kind = k; item = i || null;
  document.body.dataset.world = world === 'nail' ? 'nail' : 'kids'; document.body.dataset.page = k === 'admin' ? 'admin' : k === 'detail' ? 'detail' : 'list'; document.body.classList.remove('tinting'); document.body.style.removeProperty('--ground');
  menu(known ? world : 'kids'); badges(); bobs = [];
  const done = page(); dressPage(kind);
  document.title = (i ? i.name + ' · ' : { sale: 'Săn sale · ', order: 'Đặt hàng · ', me: 'Tài khoản · ', sell: 'Bán hàng · ', news: 'Thông báo · ', chat: 'Tin nhắn · ', policy: 'Chính sách · ', admin: 'Quản trị · ' }[k] || '') + 'Chuse Shop';
  $$('.top a,.dock a').forEach(a => { const h = a.getAttribute('href'); if (!a.closest('.worlds')) (h === '/' ? k === 'home' : location.pathname.startsWith(h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  sway();
  if (!keepPlace) scrollTo(0, k === 'home' ? st.homeScroll : 0);
  if (st.toShop) { st.toShop = false; $('#shop')?.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  lastY = scrollY; return done;
}
const morph = id => { const el = $$(`#main a[data-id="${id}"] .garment`).find(g => { const r = g.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }); if (el) el.style.viewTransitionName = 'gar'; };
function turn() {
  const from = item, next = match(location.pathname)[3];
  if (!document.startViewTransition || calm.matches || ['sell', 'admin'].includes(kind)) return render();
  if (next && !from) morph(next.id);
  document.startViewTransition(() => { render(); if (!next && from) morph(from.id); }).finished.finally(() => $$('a .garment').forEach(g => g.style.viewTransitionName = ''));
}
nav.go = (path, replace) => { if (kind === 'home' && path !== '/') st.homeScroll = scrollY; history[replace ? 'replaceState' : 'pushState'](null, '', path); turn(); };
nav.draw = () => render(true);
addEventListener('popstate', () => { $$('dialog[open]').forEach(x => x.close()); turn(); });
history.scrollRestoration = 'manual';

/* ---------- Menu and header ---------- */
const menuBox = $('#menuBox'), chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'; let world = 'kids';
function menu(now = world) {
  world = now; const all = worlds(), cur = all.find(w => w.id === now) || all[0], box = $('.worlds'), tabs = all.length > 3 ? [cur, ...all.filter(w => w !== cur)].slice(0, 3).sort((a, b) => all.indexOf(a) - all.indexOf(b)) : all;
  box.hidden = all.length < 2; box.dataset.size = all.length > 3 ? 'many' : all.length > 2 ? 'some' : 'few';
  box.innerHTML = tabs.map(w => `<a href="${w.path}" ${w === cur ? 'aria-current="page"' : ''}>${esc(w.name)}</a>`).join('') + `<button class="all" data-act="menu" aria-haspopup="dialog">Tất cả${chevron}</button><button class="now" data-act="menu" aria-haspopup="dialog">${esc(cur.name)}${chevron}</button>`;
  $('#footWorlds').innerHTML = all.length > 1 ? all.map(w => `<a href="${w.path}">${esc(w.name)}</a>`).join('') : '';
}
nav.menu = () => menu();
function badges() {
  const admin = S.me?.role === 'admin', sell = S.hasShop || S.settings.openShops;
  $('.deskLink').hidden = !admin; $$('.shopLink,.dockSell,.sellFoot').forEach(a => a.hidden = !sell); $('.shopLink span').textContent = S.hasShop ? 'Shop của tui' : 'Bán hàng';
  document.body.classList.toggle('noSell', !sell);
  const put = (b, n) => { b.hidden = !n; b.textContent = n; }; $$('.deskLink .need').forEach(b => put(b, S.desk)); $$('.shopLink .need,.dockSell .need').forEach(b => put(b, S.todo));
  $$('[data-video]').forEach(b => b.hidden = !S.items.some(i => i.video)); // no video yet, no button that leads nowhere
}
nav.badges = badges;
Object.assign(acts, {
  skip: (b, e) => { e.preventDefault(); main.focus(); }, close: b => b.closest('dialog').close(),
  menu: () => { menuBox.innerHTML = `<button class="close" data-act="close" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2>Ngành hàng</h2><div class="tiles">${worlds().map(w => `<section class="tile ${w.id}" style="background:${w.bg}"><a class="big" href="${w.path}" ${w.id === world ? 'aria-current="page"' : ''}><h3>${esc(w.name)}</h3>${w.id === 'kids' ? drawn(DRAWN[1]) : w.id === 'nail' ? handSvg() : ''}</a><ul>${w.types.map(t => `<li><a href="${w.path}" data-type="${esc(t)}">${esc(t)}</a></li>`).join('')}</ul></section>`).join('')}</div>`; menuBox.showModal(); }
});

/* ---------- Washing line: garments swing with scroll, breeze and pointer ---------- */
// The breeze is a style animation, which the graphics card runs by itself. This loop only adds the push from scrolling
// or a finger, for clothes on screen, and stops once they hang still.
let bobs = [], running = false, lastY = 0, px = 0;
const inView = new IntersectionObserver(es => es.forEach(e => { const b = bobs.find(b => b.el === e.target); if (b) b.seen = e.isIntersecting; e.target.classList.toggle('still', !e.isIntersecting); }));
function sway() { inView.disconnect(); bobs = $$('[data-swing]').map(el => ({ el, a: 0, v: 0, seen: false })); if (!calm.matches) bobs.forEach(b => inView.observe(b.el)); }
nav.sway = sway;
const wake = () => { if (!running && !calm.matches && bobs.some(b => b.seen)) { running = true; requestAnimationFrame(tick); } };
function tick() {
  running = false; let moving = false;
  for (const b of bobs) {
    if (!b.a && !b.v) continue;
    b.v = (b.v - b.a * .012) * .972; b.a = Math.max(-28, Math.min(28, b.a + b.v));
    if (!b.seen || (Math.abs(b.a) < .06 && Math.abs(b.v) < .02)) b.a = b.v = 0; else moving = true;
    b.el.style.transform = b.a ? `rotate(${b.a.toFixed(2)}deg)` : '';
  }
  if (moving) wake();
}
addEventListener('scroll', () => { const dy = Math.max(-60, Math.min(60, scrollY - lastY)); lastY = scrollY; if (!dy) return; for (const b of bobs) if (b.seen) b.v += dy * .012; wake(); }, { passive: true });
addEventListener('pointermove', e => {
  const dx = e.clientX - px; px = e.clientX;
  if (kind === 'nail') { if (!calm.matches) main.style.setProperty('--light', (e.clientX / innerWidth * 90 - 20).toFixed(1) + 'px'); return; }
  if (Math.abs(dx) > 80 || !e.target.closest?.('.hero,.stage,.pockets')) return;
  for (const b of bobs) { if (!b.seen) continue; const r = b.el.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); if (d < r.width * .8) b.v -= dx * .035 * (1 - d / r.width); }
  wake();
}, { passive: true });

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  if (e.target.matches('dialog.drawer,dialog.sheet,#menuBox')) return e.target.close(); // the backdrop
  const b = e.target.closest('[data-act]'), a = e.target.closest('a[href]');
  if (b && !b.disabled) acts[b.dataset.act]?.(b, e);
  if (!a || a.target || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !a.getAttribute('href').startsWith('/')) return;
  e.preventDefault(); $$('dialog[open]').forEach(x => x.close());
  if (a.closest('#menuBox')) { st.query = $('#q').value = ''; st.homeScroll = 0; st.cat = a.dataset.type && a.pathname === '/' ? a.dataset.type : 'Tất cả'; st.toShop = st.cat !== 'Tất cả'; }
  if (a.pathname === '/' && kind === 'home' && !a.closest('#menuBox')) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  nav.go(a.getAttribute('href'));
});
document.addEventListener('submit', e => { e.preventDefault(); forms[e.target.id]?.(e.target, e.submitter || $('button:not([type=button])', e.target)); });
document.addEventListener('input', e => inputs.forEach(f => f(e)));
setInterval(() => $$('[data-clock]').forEach(c => c.textContent = untilMidnight()), 1000);
// Coming back to the tab after a while: fetch prices and stock again, but leave half-filled forms alone.
let seen = Date.now();
addEventListener('visibilitychange', async () => { if (document.hidden) { seen = Date.now(); return; } if (Date.now() - seen < 12e4) return; try { await refresh(); sync(); badges(); if (['home', 'sale', 'detail', 'front'].includes(kind) && !$('dialog[open]')) render(true); } catch { /* next visit */ } });
matchMedia('(max-width:700px)').addEventListener('change', () => { if (kind === 'home') render(true); });

async function start() { try { await refresh(); await joinLikes(); await joinPet(); render(); sync(); check(); } catch (e) { main.innerHTML = `<section class="band"><h1>Chưa vào được Chuse</h1><p>${esc(e.message)}</p><button class="pill dark gap" data-act="start">Thử lại</button></section>`; } }
acts.start = b => busy(b, start);
window.chuseUp?.(); // every file arrived and fits together, see start.js
start();
