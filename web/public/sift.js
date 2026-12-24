// The filters beside the goods: price, age, boy or girl, colour. Each choice says how many goods it leads to.
import { $, S, acts, hasSize, inputs, price, sizesOf } from './core.js';
import { PALETTE, SIZE_INFO } from './art.js';
import { KID, isFor } from './find.js';

let st, fitSize, redraw;
const k = n => n.toLocaleString('vi-VN') + 'đ', COSTS = [[0, 1e5, `Dưới ${k(1e5)}`], [1e5, 2e5], [2e5, 3e5], [3e5, 5e5], [5e5, Infinity, `Từ ${k(5e5)}`]].map(([a, b, t], n) => [String(n), t || `${k(a)} - ${k(b)}`, i => price(i) >= a && price(i) < b]);
const GROUPS = {
  cost: ['Giá', () => COSTS],
  age: ['Tuổi', () => Object.keys(SIZE_INFO).map(s => [s, `${SIZE_INFO[s][2]}<small>size ${s}</small>`, i => sizesOf(i).includes(+s) && hasSize(i, +s)])],
  kid: ['Dành cho', () => Object.entries(KID).map(([v, t]) => [v, t, i => isFor(i, v)])],
  hue: ['Màu', () => PALETTE.map((p, n) => [String(n), `<i style="background:${p[1]}"></i>${p[0]}`, i => i.colors.includes(n)]).filter(([, , f]) => S.items.some(f))]
};
const picked = { cost: new Set(), age: new Set(), hue: new Set() };
const chosen = g => g === 'kid' ? new Set(st.kid ? [st.kid] : []) : picked[g];
const passes = (i, skip) => (st.cat === 'Tất cả' || i.cat === st.cat) && (!st.fit || hasSize(i, fitSize())) && Object.entries(GROUPS).every(([g, [, opts]]) => { const on = chosen(g); return g === skip || !on.size || opts().some(([v, , f]) => on.has(v) && f(i)); });
export const sifted = () => S.items.filter(i => passes(i));
export const sifting = () => st.fit || Object.keys(GROUPS).some(g => chosen(g).size);
export const unsift = () => { st.fit = false; st.kid = ''; Object.values(picked).forEach(s => s.clear()); };
export function siftBox(state, size, grid) {
  st = state; fitSize = size; redraw = grid;
  return `<aside class="sift" id="sift" aria-label="Bộ lọc"><label class="switch"><input type="checkbox" role="switch" id="onlyFit"><i></i><span>Chỉ đồ vừa bé</span></label>
    ${Object.entries(GROUPS).map(([g, [name, opts]]) => `<details open><summary>${name}</summary><ul>${opts().map(([v, t]) => `<li><label><input type="checkbox" data-sift="${g}" value="${v}"><span>${t}</span><em></em></label></li>`).join('')}</ul></details>`).join('')}
    <button class="btn siftDone" data-act="sift"></button></aside>`;
}
// Ticks, counts and the little tags above the goods. The boxes stay where they are, so a keyboard keeps its place.
export function markSift(count) {
  const box = $('#sift'); if (!box) return; $('#onlyFit').checked = st.fit;
  for (const g in GROUPS) { const on = chosen(g), pool = S.items.filter(i => passes(i, g)); for (const [v, , f] of GROUPS[g][1]()) { const el = $(`[data-sift=${g}][value="${v}"]`, box), n = pool.filter(f).length; el.checked = on.has(v); el.disabled = !n && !el.checked; el.nextElementSibling.nextElementSibling.textContent = `(${n})`; } }
  const tags = Object.entries(GROUPS).flatMap(([g, [, opts]]) => opts().filter(([v]) => chosen(g).has(v)).map(([v, t]) => `<button class="tagOff" data-act="unpick" data-id="${g}" data-v="${v}">${t}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`));
  if (st.fit) tags.unshift(`<button class="tagOff" data-act="unpick" data-id="fit">Vừa bé<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`);
  $('#tags').innerHTML = tags.length ? tags.join('') + '<button class="plainBtn" data-act="unsift">Bỏ hết</button>' : '';
  $('.siftDone').textContent = count ? `Xem ${count} món` : 'Đóng bộ lọc'; $('#siftBtn').textContent = tags.length ? `Bộ lọc (${tags.length})` : 'Bộ lọc';
}
const flip = (g, v, on) => { if (g === 'fit') st.fit = on; else if (g === 'kid') st.kid = on ? v : ''; else picked[g][on ? 'add' : 'delete'](v); redraw(); };
Object.assign(acts, {
  sift: () => { const open = $('#sift').classList.toggle('open'); $('#siftBtn').setAttribute('aria-expanded', open); if (!open) $('#shop').scrollIntoView({ block: 'start' }); },
  unpick: b => { flip(b.dataset.id, b.dataset.v, false); $('#gridTitle').focus({ preventScroll: true }); },
  unsift: () => { unsift(); redraw(); }
});
inputs.push(e => { if (e.target.id === 'onlyFit') flip('fit', '', e.target.checked); else if (e.target.dataset?.sift) flip(e.target.dataset.sift, e.target.value, e.target.checked); });
