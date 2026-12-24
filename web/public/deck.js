// The pile of cards on a product page: the video first, then the photos. Throw the top one aside to see the next.
import { calm, esc, media, tint } from './core.js';
import { isCut } from './rules.js';

export const cards = i => [...(i.video ? ['v'] : []), ...i.photos.map((_, k) => 'p' + k)];
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const playIcon = icon('M8 5l11 7-11 7z');
const lens = icon('M4 10.500a6.500 6.500 0 1013 0a6.500 6.500 0 10-13 0M15.500 15.500L21 21M10.500 8v5M8 10.500h5');

let box = null, item, list = [], at = 0, side = 1, film = null, seen = false, drag = null, moved = false, turned = () => {};
const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; roll(); });
const wrap = k => (k + list.length) % list.length;
// Muted, only while it is the top card on screen, and never for people who ask for less motion or less data.
export const roll = (go = true) => { if (!film) return; go && seen && list[at] === 'v' && !calm.matches && !navigator.connection?.saveData ? film.play().catch(() => {}) : film.pause(); };

// The other cards fan out on both sides, as far as the room beside the top card allows: a tight pile on a phone, up to three a side on a wide screen.
const fit = new ResizeObserver(() => { if (box?.isConnected && !moved) arrange(); });
function room() {
  const w = box.clientWidth, half = box.parentElement.clientWidth / 2, n = Math.min(3, Math.max(1, Math.round((half - w / 2) / (w * .5))));
  const each = Math.min(n, (list.length - 1) / 2) || 1; // cards a side, on average: one card beside the top one may slide out twice as far
  return { w, n, step: Math.max(w * .07, Math.min(w * .62, (half - 12 - w * .53) / each)) };
}
// side 1 keeps the next card right under the top one, side -1 keeps the previous one there.
function arrange() {
  const { n, step } = room(), len = list.length, away = k => { const o = k - at; return o > len / 2 ? o - len : o < -len / 2 ? o + len : o; };
  const spots = list.map((_, k) => away(k)), right = Math.min(n, Math.max(...spots)), left = Math.min(n, -Math.min(...spots));
  box.style.translate = `${((left - right) * step / 2).toFixed(1)}px`; // keeps an uneven fan in the middle
  [...box.children].forEach((el, k) => {
    const o = spots[k], d = Math.abs(o), top = !o, v = list[k], s = Math.sign(o) * Math.min(d, n);
    el.classList.toggle('top', top); el.style.zIndex = top ? 20 : 12 - 2 * d + (Math.sign(o) === side ? 1 : 0); el.style.opacity = d > n ? 0 : 1; el.style.pointerEvents = d > n ? 'none' : '';
    el.style.transform = top ? 'none' : `translate(${(s * step).toFixed(1)}px,${Math.abs(s) * 1.5}%) rotate(${s * 4}deg) scale(${1 - Math.abs(s) * .06})`;
    el.dataset.act = !top ? 'view' : v === 'v' ? 'feed' : 'look';
    top ? el.removeAttribute('tabindex') : el.tabIndex = -1; el.ariaHidden = String(!top);
  });
}
export function deck(host, i, clip, view, onTurn) {
  const key = [i.id, i.video, ...i.photos].join(), next = Math.max(0, cards(i).indexOf(view)); turned = onTurn;
  if (host.firstElementChild?.dataset.key === key) return show(next);
  item = i; list = cards(i); at = next; side = 1; drag = null; eye.disconnect(); seen = false;
  host.innerHTML = `<div class="deck">${list.map((v, k) => {
    if (v === 'v') return `<button class="leaf" data-v="v" data-i="${clip}" aria-label="Xem video ${esc(i.name)}"><video src="${media(i.video)}" poster="${media(i.photos[0])}" muted loop playsinline preload="metadata"></video><span class="closer">${playIcon}Xem video</span></button>`;
    const f = i.photos[+v.slice(1)], c = i.shades[f];
    return `<button class="leaf" data-v="${v}" aria-label="Xem ảnh lớn"><img src="${media(f)}" alt="${esc(i.name)}" draggable="false" decoding="${k === at ? 'sync' : 'async'}" ${isCut(f) ? `style="background:${tint(i, c ?? i.colors[0])}"` : ''}><span class="closer">${lens}Phóng to</span></button>`;
  }).join('')}</div>`;
  box = host.firstElementChild; box.dataset.key = key; film = box.querySelector('video'); if (film) film.muted = true;
  arrange(); eye.observe(box); fit.disconnect(); fit.observe(host);
  box.addEventListener('pointerdown', e => { moved = false; drag = null; if (!e.isPrimary || e.button || list.length < 2 || !e.target.closest('.top')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, el: box.children[at] }; });
  box.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return; if (!moved && !e.buttons) { drag = null; return; } const d = drag; d.dx = e.clientX - d.x;
    if (!moved) { if (Math.abs(d.dx) < 8) return; moved = true; box.setPointerCapture(e.pointerId); d.el.style.transition = 'none'; }
    const now = d.dx > 0 ? -1 : 1; if (now !== side) { side = now; arrange(); }
    d.el.style.transform = hold(d.dx);
  });
  const lift = e => {
    if (e.pointerId !== drag?.id) return; const d = drag; drag = null; d.el.style.transition = '';
    if (!moved) return; setTimeout(() => moved = false, 60); // the click that ends a drag comes right after this
    const quick = Math.abs(d.dx) / Math.max(1, e.timeStamp - d.t) > .5 && Math.abs(d.dx) > 24;
    if (e.type === 'pointercancel' || !quick && Math.abs(d.dx) < Math.min(90, box.clientWidth * .25)) return arrange();
    show(wrap(at + side), d.dx); turned(list[at]);
  };
  box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
  box.addEventListener('click', e => { if (moved) { e.stopPropagation(); moved = false; } }); // letting go of a card is not a tap on it
  box.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || list.length < 2) return; e.preventDefault(); show(wrap(at + d)); turned(list[at]); box.children[at].focus({ preventScroll: true }); });
}
const hold = dx => `translateX(${dx}px) rotate(${(dx / 22).toFixed(2)}deg)`;
function show(next, dx) {
  if (next === at) return; const old = box.children[at];
  if (dx === undefined) side = next > at ? 1 : -1;
  at = next; const out = -side; side = 1; arrange(); roll();
  const { w, step } = room(); if (calm.matches || step > w * .3) return; // fanned out, the cards just slide over; in a tight pile the old one is thrown aside
  const far = hold(out * w * 1.3), back = old.style.transform, low = old.style.zIndex, end = +old.style.opacity;
  old.animate([{ transform: hold(dx || 0), opacity: 1, zIndex: 20 }, { transform: far, opacity: 0, zIndex: 20, offset: .6 }, { transform: back, opacity: 0, zIndex: low, offset: .61 }, { transform: back, opacity: end, zIndex: low }], { duration: 420, easing: 'ease-out' });
}
