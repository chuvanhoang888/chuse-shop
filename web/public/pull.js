// For people with a mouse: every row that slides sideways can be pulled along, and shows a button at the side that has more. The present on a slider's bar can be dragged too.
import { $, calm } from './core.js';

const OWN = 'input,select,textarea,.deck,#look'; // things that use the press themselves
function rowOf(el) {
  for (let e = el instanceof Element && !el.closest(OWN) ? el : null; e && e !== document.body; e = e.parentElement)
    if (e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return e;
  return null;
}
const behavior = () => calm.matches ? 'auto' : 'smooth';
let pull = null, bar = null, eatClick = false;

function slideTo(x) { // the bar: the middle of the present follows the pointer
  const r = bar.el.getBoundingClientRect(); bar.row.scrollLeft = Math.min(1, Math.max(0, (x - r.left) / r.width)) * (bar.row.scrollWidth - bar.row.clientWidth);
}
function hold(row, on) { row.classList.toggle('pulled', on); document.documentElement.classList.toggle('pulling', on); }
// Glide on a little, then let the row settle on a card again.
function settle(row, speed, by = 0) {
  const cells = [...row.children], page = by && row.closest('.turns') && Math.abs(by) > 50, // a banner turns one whole page
    want = page ? row.scrollLeft + by - Math.sign(by) * row.clientWidth : row.scrollLeft - speed * 180, base = cells[0]?.offsetLeft || 0, end = row.scrollWidth - row.clientWidth;
  const snaps = getComputedStyle(row).scrollSnapType !== 'none' || row.classList.contains('slideRow');
  const to = snaps ? cells.map(c => Math.min(end, c.offsetLeft - base)).reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a, end) : want;
  let done = false; const free = () => { if (done) return; done = true; row.removeEventListener('scrollend', free); if (pull?.row !== row && bar?.row !== row) row.classList.remove('pulled'); };
  document.documentElement.classList.remove('pulling'); row.addEventListener('scrollend', free); setTimeout(free, 700); row.scrollTo({ left: to, behavior: behavior() });
}
addEventListener('pointerdown', e => {
  eatClick = false; if (!e.isPrimary || e.button) return;
  const el = e.target.closest?.('.slideBar');
  if (el) { const box = el.closest('.slider'); e.preventDefault(); box.dataset.held = '1'; bar = { id: e.pointerId, el, row: $('.slideRow', box) }; el.setPointerCapture(e.pointerId); hold(bar.row, true); return slideTo(e.clientX); }
  const row = e.pointerType === 'mouse' && rowOf(e.target); if (row) pull = { id: e.pointerId, row, x: e.clientX, from: row.scrollLeft, on: false, last: e.clientX, t: e.timeStamp, speed: 0 };
});
addEventListener('pointermove', e => {
  if (bar?.id === e.pointerId) return slideTo(e.clientX);
  if (pull?.id !== e.pointerId) return; const p = pull; if (!e.buttons) { pull = null; if (p.on) settle(p.row, 0); return; }
  if (!p.on) { if (Math.abs(e.clientX - p.x) < 6) return; p.on = true; hold(p.row, true); p.row.setPointerCapture(e.pointerId); hide(); }
  p.speed = (e.clientX - p.last) / Math.max(1, e.timeStamp - p.t); p.last = e.clientX; p.t = e.timeStamp; p.row.scrollLeft = p.from - (e.clientX - p.x);
});
const drop = e => {
  if (bar?.id === e.pointerId) { const { row } = bar; bar = null; settle(row, 0); }
  if (pull?.id === e.pointerId) { const p = pull; pull = null; if (p.on) { eatClick = true; setTimeout(() => eatClick = false, 60); settle(p.row, e.timeStamp - p.t > 80 ? 0 : p.speed, e.clientX - p.x); } }
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
addEventListener('click', e => { if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); } }, true); // letting go of a row is not a tap on a card
addEventListener('dragstart', e => { if (rowOf(e.target)) e.preventDefault(); }); // no ghost of a photo or link under the pointer

/* ---------- Side buttons for rows that have no arrows of their own ---------- */
let at = null; const btns = [-1, 1].map(d => {
  const b = document.createElement('button'); b.className = 'pullBtn'; b.hidden = true; b.tabIndex = -1; b.ariaHidden = 'true'; b.dataset.d = d;
  b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  b.addEventListener('click', e => { e.stopPropagation(); at?.scrollBy({ left: d * Math.max(140, at.clientWidth * .7), behavior: behavior() }); }); return b;
});
function hide() { at?.removeEventListener('scroll', place); at = null; btns.forEach(b => b.hidden = true); }
function place() {
  if (!at?.isConnected) return hide(); const r = at.getBoundingClientRect(), end = at.scrollWidth - at.clientWidth;
  btns.forEach(b => { const left = +b.dataset.d < 0; b.hidden = left ? at.scrollLeft < 6 : at.scrollLeft > end - 6; b.style.top = `${r.top + r.height / 2}px`; b.style.left = `${left ? Math.max(6, r.left + 2) : Math.min(innerWidth - 46, r.right - 42)}px`; });
}
addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || pull?.on || bar || btns.some(b => b.contains(e.target))) return;
  const row = rowOf(e.target); if (!row || row.closest('.slider')) return hide(); if (row === at) return;
  hide(); at = row; (row.closest('dialog') || document.body).append(...btns); row.addEventListener('scroll', place, { passive: true }); place();
});
addEventListener('scroll', () => { if (at) hide(); }, { passive: true });
