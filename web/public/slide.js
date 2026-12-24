// A row that slides sideways: arrows, dots or a bar, a finger, and for banners a slow turn by itself.
import { $, $$, acts, calm, main } from './core.js';

const arrow = d => `<button class="slideBtn ${d < 0 ? 'prev' : 'next'}" data-act="slide" data-d="${d}" aria-label="${d < 0 ? 'Xem trước đó' : 'Xem tiếp'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
export const slider = (kids, { name, turn = false, thumb = '' }) => `<div class="slider${turn ? ' turns' : ''}" role="group" aria-roledescription="băng trượt" aria-label="${name}"><div class="slideRow" tabindex="0">${kids.map(k => `<div class="cell">${k}</div>`).join('')}</div>${kids.length > 1 ? arrow(-1) + arrow(1) : ''}
  ${!turn ? `<div class="slideBar" aria-hidden="true"><i>${thumb}</i></div>` : kids.length > 1 ? `<div class="dots">${kids.map((_, n) => `<button data-act="slideTo" data-n="${n}" aria-label="Tấm ${n + 1} trên ${kids.length}"></button>`).join('')}</div>` : ''}</div>`;

const track = el => $('.slideRow', el.closest('.slider')), last = t => t.scrollWidth - t.clientWidth;
const go = (t, left) => t.scrollTo({ left, behavior: calm.matches ? 'auto' : 'smooth' });
function mark(box) {
  const t = $('.slideRow', box), end = last(t), turns = box.classList.contains('turns'); box.classList.toggle('whole', end < 4);
  if (turns) { const n = Math.round(t.scrollLeft / t.clientWidth); $$('.dots button', box).forEach((b, k) => k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); $$('.cell', box).forEach((c, k) => c.inert = k !== n); return; }
  $('.slideBar', box)?.style.setProperty('--p', end < 4 ? 0 : t.scrollLeft / end);
  $$('.slideBtn', box).forEach(b => b.disabled = +b.dataset.d < 0 ? t.scrollLeft < 4 : t.scrollLeft > end - 4);
}
const move = (el, d) => {
  const t = track(el), end = last(t), turns = el.closest('.turns'), step = turns ? t.clientWidth : Math.max(200, t.clientWidth * .8), to = t.scrollLeft + d * step;
  go(t, turns && to > end + 4 ? 0 : turns && to < -4 ? end : to);
};
// Someone who takes hold of a banner is reading it: it stops turning by itself.
Object.assign(acts, {
  slide: b => { b.closest('.slider').dataset.held = '1'; move(b, +b.dataset.d); },
  slideTo: b => { b.closest('.slider').dataset.held = '1'; const t = track(b); go(t, b.dataset.n * t.clientWidth); }
});
const near = new IntersectionObserver(es => es.forEach(e => e.target.dataset.near = e.isIntersecting ? '1' : ''), { threshold: .5 }), fit = new ResizeObserver(es => es.forEach(e => mark(e.target)));
export function watchSlides() {
  near.disconnect(); fit.disconnect();
  $$('.slider', main).forEach(box => { near.observe(box); fit.observe(box); const t = $('.slideRow', box); t.addEventListener('scroll', () => mark(box), { passive: true }); t.addEventListener('pointerdown', () => box.dataset.held = '1'); mark(box); });
}
setInterval(() => { if (calm.matches || document.hidden || $('dialog[open]')) return; const b = $('.turns', main); if (b && b.dataset.near && !b.dataset.held && !b.matches(':hover,:focus-within')) move(b.firstElementChild, 1); }, 6000);
