// A photo filling the screen: tap or pinch to go closer, drag to move around, swipe for the next one.
import { $, acts, byId, closeBtn, esc, media, tint } from './core.js';
import { isCut } from './rules.js';
import { PALETTE } from './art.js';
import { st } from './shop.js';

const MOST = 4, box = $('#look'), fingers = new Map();
let item, at = 0, from = 0, z = 1, x = 0, y = 0, start = null, quiet = 0;
const img = () => $('.lookPic', box), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const place = (smooth = true) => {
  const el = img(); if (!el) return; const wide = Math.max(0, (el.offsetWidth * z - box.clientWidth) / 2), high = Math.max(0, (el.offsetHeight * z - box.clientHeight) / 2);
  if (z > 1) { x = Math.max(-wide, Math.min(wide, x)); y = Math.max(-high, Math.min(high, y)); }
  el.style.transition = smooth ? '' : 'none'; el.style.transform = `translate(${x}px,${y}px) scale(${z})`;
  box.classList.toggle('near', z > 1); $('[data-act=lookIn]', box).disabled = z >= MOST; $('[data-act=lookOut]', box).disabled = z <= 1;
};
// Keeps the spot under the finger where it is while the picture grows.
const zoom = (to, cx = innerWidth / 2, cy = innerHeight / 2, smooth = true) => {
  to = Math.max(1, Math.min(MOST, to)); const px = cx - innerWidth / 2, py = cy - innerHeight / 2;
  x = px - (px - x) * to / z; y = py - (py - y) * to / z; z = to; if (z === 1) x = y = 0; place(smooth);
};
function draw() {
  const f = item.photos[at], c = item.shades[f], many = item.photos.length > 1; z = 1; x = y = 0;
  box.innerHTML = closeBtn + `<img class="lookPic" src="${media(f)}" alt="${esc(item.name)}, ảnh ${at + 1}" draggable="false" style="background:${isCut(f) ? tint(item, c ?? item.colors[0]) : '#fff'}">
    <p class="lookSay" aria-live="polite">${many ? `Ảnh ${at + 1} trên ${item.photos.length}` : ''}${c === undefined ? '' : `${many ? ', ' : ''}màu ${PALETTE[c][0].toLowerCase()}`}</p>
    <div class="lookBar">${many ? '<button data-act="lookBy" data-d="-1" aria-label="Ảnh trước"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : ''}<button data-act="lookOut" aria-label="Thu nhỏ"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button data-act="lookIn" aria-label="Phóng to"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button>${many ? '<button data-act="lookBy" data-d="1" aria-label="Ảnh sau"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' : ''}</div>`;
  place(false);
}
const turn = d => { const n = item.photos.length; if (n < 2) return; at = (at + d + n) % n; draw(); };
Object.assign(acts, {
  look: () => { item = byId(st.choice.id); at = from = +st.view.slice(1); fingers.clear(); box.showModal(); draw(); document.documentElement.classList.add('locked'); },
  lookIn: () => zoom(z + 1), lookOut: () => zoom(z - 1),
  lookBy: b => { turn(+b.dataset.d); $(`[data-d="${b.dataset.d}"]`, box)?.focus(); }
});
box.addEventListener('close', () => { fingers.clear(); start = null; quiet = 0; document.documentElement.classList.remove('locked'); box.innerHTML = ''; if (at !== from) acts.view({ dataset: { act: 'view', v: 'p' + at } }); $('.stage [data-act=look]')?.focus({ preventScroll: true }); });
box.addEventListener('keydown', e => { const k = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), '+': acts.lookIn, '=': acts.lookIn, '-': acts.lookOut }[e.key]; if (k) { e.preventDefault(); k(); } });
box.addEventListener('wheel', e => { e.preventDefault(); if (img()) zoom(z * Math.exp(-e.deltaY / 400), e.clientX, e.clientY, false); }, { passive: false });

const grip = () => { const [a, b] = fingers.values(); start = { a: { ...a }, gap: b ? gap(a, b) : 0, mid: b ? mid(a, b) : a, x, y, z, t: performance.now(), moved: start?.moved && fingers.size > 0 }; };
box.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.button) return; if (!fingers.size) start = null; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); box.setPointerCapture(e.pointerId); if (fingers.size === 2) quiet = 1; grip(); if (quiet) start.moved = true; });
box.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId) || !start) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = fingers.values();
  if (b) { const m = mid(a, b), to = Math.max(1, Math.min(MOST, start.z * gap(a, b) / start.gap)), px = start.mid.x - innerWidth / 2, py = start.mid.y - innerHeight / 2; z = to; x = m.x - innerWidth / 2 - (px - start.x) * to / start.z; y = m.y - innerHeight / 2 - (py - start.y) * to / start.z; return place(false); }
  const dx = a.x - start.a.x, dy = a.y - start.a.y; if (Math.hypot(dx, dy) > 8) start.moved = true; if (!start.moved) return;
  x = start.x + dx; y = z > 1 ? start.y + dy : 0; place(false);
});
const lift = e => {
  if (!fingers.delete(e.pointerId) || !start) return; if (fingers.size) return grip();
  const s = start, dx = e.clientX - s.a.x, pinched = quiet; start = null; quiet = 0; if (e.type === 'pointercancel') return zoom(z);
  if (!s.moved) return e.target === box && !hit(e) ? box.close() : zoom(z > 1 ? 1 : 2.5, e.clientX, e.clientY);
  if (z === 1 && !pinched && Math.abs(dx) > 60 && item.photos.length > 1) return turn(dx < 0 ? 1 : -1);
  if (z === 1) x = y = 0; place();
};
const hit = e => { const r = img().getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
