// A big tree beside the first row of goods, with clothes hanging from it. The kind of tree follows the calendar.
import { $, S, esc, hasSize, money, pic, price, tint } from './core.js';
import { at, bloom, feastGoods, feastInside, feastNow, gift, many, pocket } from './feast.js';
import { SIZE_INFO } from './art.js';

// The same "random" numbers every time, so a tree does not change shape when the page is drawn again.
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n1 = n => n.toFixed(1);
const use = (id, x, y, s, r = 0) => `<use href="#${id}" transform="translate(${n1(x)} ${n1(y)}) rotate(${Math.round(r)}) scale(${s.toFixed(2)})"/>`;

// Points spread evenly over a round clump, a little out of line so they look grown.
const strew = ([x, y, s], n, r) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + s + r() * .7, d = Math.sqrt((i + .5) / n) * s * .95; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });

/* ---------- Drawing. Every tree fills a 600 by 760 box and stands on y = 740 ---------- */
// Limbs that fork again and again. Limbs of one thickness share a path, so the page stays light.
function grow(seed, start, depth, spread, shrink = .76) {
  const r = dice(seed), limbs = {}, tips = [];
  const limb = (x, y, a, len, w, d) => {
    const bend = (r() - .5) * .7, x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, cx = x + Math.cos(a + bend) * len * .55, cy = y + Math.sin(a + bend) * len * .55;
    (limbs[Math.round(w)] ||= []).push(`M${n1(x)} ${n1(y)}Q${n1(cx)} ${n1(cy)} ${n1(x2)} ${n1(y2)}`);
    if (d < depth - 1) tips.push([x2, y2, d], [cx, cy, d]);
    if (d) for (const k of d > 2 || r() > .55 ? [-1, 1] : [-1, .1, 1]) limb(x2, y2, a + k * spread * (.7 + r() * .6), len * (shrink + (r() - .5) * .16), Math.max(3, w * .64), d - 1);
  };
  for (const [x, y, a, len, w] of start) limb(x, y, a, len, w, depth);
  return { tips, wood: c => Object.entries(limbs).sort((a, b) => b[0] - a[0]).map(([w, p]) => `<path d="${p.join('')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('') };
}
const puff = (seed, list, colors) => { const r = dice(seed); return colors.map((c, k) => `<path fill="${c}" d="${list.map(([x, y, s]) => many(7, i => { const a = i * .9 + r(), d = s * (.62 - k * .13), q = s * (.52 - k * .1) * (.8 + r() * .4), cx = x + Math.cos(a) * d - k * s * .1, cy = y + Math.sin(a) * d - k * s * .2; return `M${n1(cx - q)} ${n1(cy)}a${n1(q)} ${n1(q)} 0 1 0 ${n1(q * 2)} 0a${n1(q)} ${n1(q)} 0 1 0 ${n1(-q * 2)} 0`; })).join('')}"/>`).join(''); };
const pot = (a, b) => `<path d="M196 640H404L382 736Q380 744 372 744H228Q220 744 218 736z" fill="${a}"/><rect x="184" y="620" width="232" height="28" rx="8" fill="${b}"/><path d="M222 676H378" stroke="${b}" stroke-width="6"/><circle cx="300" cy="700" r="16" fill="none" stroke="${b}" stroke-width="6"/>`;
const bow = '<path d="M0 0C-34-26-46 20 0 0C34-26 46 20 0 0M-4 2L-20 40M4 2L20 40" fill="#d9301a" stroke="#d9301a" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><circle r="7" fill="#ffd43b"/>';
const shade = '<ellipse cx="300" cy="744" rx="210" ry="13" fill="#17224d" opacity=".12"/>';

function cherry() {
  const back = [[128, 300, 92], [215, 190, 100], [330, 140, 108], [440, 205, 100], [505, 318, 84], [300, 280, 104]], front = [[92, 356, 52], [180, 330, 58], [262, 210, 64], [395, 300, 66], [455, 360, 50], [540, 372, 46], [340, 190, 56]], r = dice(11);
  const flower = `<g id="tb">${many(5, i => `<path d="M0 0C-14-5-13-19-4-20L0-17L4-20C13-19 14-5 0 0z" transform="rotate(${i * 72})" fill="#fff0f5"/>`)}<circle r="3.500" fill="#e0648c"/></g>`;
  const spots = [...back, ...front].flatMap(b => strew(b, Math.round(b[2] / 9), r).map(([x, y]) => use('tb', x, y, .5 + r() * .5, r() * 72))).join('');
  return `<defs>${flower}</defs>${shade}${puff(3, back, ['#ee8fb0', '#f6a9c3'])}
    <path d="M256 744C276 690 262 640 270 580C276 520 250 480 214 428L160 352L178 344L236 410C262 436 280 446 290 452C296 400 290 330 268 240L286 236C308 310 318 370 318 420C346 398 372 366 392 300L410 304C400 372 372 420 340 456C388 442 430 420 470 366L484 376C444 446 396 476 344 500C330 560 336 660 366 744z" fill="#6b4335"/><path d="M292 740C296 680 286 620 296 540M318 730C314 690 312 640 316 600" fill="none" stroke="#8a5a47" stroke-width="7" stroke-linecap="round"/>
    ${puff(8, front, ['#f6a9c3', '#fcc6d7', '#ffdfe9'])}${spots}<path d="M120 744q12-16 30-8t34-4 30 12zM400 744q16-18 40-8t50 8z" fill="#f9b9cd"/>`;
}
function potted(seed, petals, mid, leaf, clay, rim) { // peach and apricot: bare limbs, flowers all along them
  const g = grow(seed, [[300, 634, -1.75, 128, 30]], 6, .52), r = dice(seed + 1), inside = g.tips.filter(([x, y]) => x > 20 && x < 580 && y > 24 && y < 560);
  return `<defs><g id="tb">${bloom(petals, mid)}</g><path id="tl" d="M0 0C8-7 8-18 0-26C-8-18-8-7 0 0z" fill="${leaf}"/><circle id="tn" r="5" fill="${petals}"/></defs>${shade}${pot(clay, rim)}<ellipse cx="300" cy="622" rx="96" ry="12" fill="#5b4030"/>${g.wood('#6e4a33')}
    ${inside.filter((_, i) => i % 4 === 1).map(([x, y]) => use('tl', x, y, .8 + r() * .4, r() * 360)).join('')}${inside.filter((_, i) => i % 5 === 2).map(([x, y]) => use('tn', x + r() * 16 - 8, y + r() * 16 - 8, 1)).join('')}${inside.filter((_, i) => i % 5 !== 2).map(([x, y]) => use('tb', x + r() * 14 - 7, y + r() * 14 - 7, .5 + r() * .5, r() * 72)).join('')}${at(300, 634, 1.1, bow)}`;
}
function kumquat() {
  const leaves = [[300, 120, 70], [240, 200, 82], [360, 205, 84], [190, 300, 88], [300, 290, 100], [410, 300, 90], [160, 410, 86], [270, 410, 100], [370, 415, 96], [445, 415, 80], [230, 500, 74], [330, 505, 84], [400, 490, 66]], r = dice(21);
  const put = (n, f) => leaves.flatMap(b => strew(b, n, r).map(p => f(...p))).join('');
  return `<defs><path id="tl" d="M0 0C10-8 10-24 0-34C-10-24-10-8 0 0z" fill="#5fae4e"/><g id="tb"><circle r="13" fill="#f58a1f"/><circle cx="-4" cy="-4" r="5" fill="#ffc05a"/><path d="M-4-13L0-9L5-14" fill="none" stroke="#2f7a3c" stroke-width="4" stroke-linecap="round"/></g></defs>${shade}
    <path d="M286 630L282 520H318L314 630z" fill="#6e4a33"/>${puff(5, leaves, ['#2c7038', '#378444', '#43964e'])}${put(8, (x, y) => use('tl', x, y, .7 + r() * .4, r() * 360))}${put(6, (x, y) => use('tb', x, y, .75 + r() * .4, r() * 40 - 20))}
    ${pot('#c9281a', '#ffce3a')}<ellipse cx="300" cy="622" rx="96" ry="11" fill="#5b4030"/>${at(300, 640, 1.3, bow)}${at(142, 470, .8, pocket, -8)}${at(462, 480, .8, pocket, 8)}${at(300, 214, .7, pocket)}`;
}
function pine() {
  const tiers = [[96, 250, 92], [170, 350, 142], [260, 450, 190], [350, 552, 236], [440, 660, 276]], r = dice(5);
  const tier = ([top, low, w], i) => { const n = 5 + i, step = w * 2 / n; return `<path d="M300 ${top}C${300 + w * .3} ${top + (low - top) * .5} ${300 + w * .7} ${low - 34} ${300 + w} ${low}${many(n, k => `q${n1(-step / 2)} ${26 + k % 2 * 8} ${n1(-step)} 0`)}C${300 - w * .7} ${low - 34} ${300 - w * .3} ${top + (low - top) * .5} 300 ${top}z" fill="${['#3fa060', '#37935a', '#2f8650', '#287847', '#216a3e'][i]}"/><path d="M300 ${top + 18}C${300 - w * .2} ${top + (low - top) * .5} ${300 - w * .55} ${low - 40} ${300 - w * .84} ${low - 8}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="12" stroke-linecap="round"/>`; };
  const swag = ([, low, w], i) => { const y = low - 34 - i * 4, q = w * .74; return `<path d="M${300 - q} ${y - 12}Q300 ${y + 54} ${300 + q} ${y - 12}" fill="none" stroke="#ffd43b" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 13"/>`; };
  const ball = tiers.flatMap(([top, low, w], i) => Array.from({ length: 3 + i }, (_, k) => { const x = 300 + ((k + .5) / (3 + i) * 2 - 1) * w * .78, y = low - 14 + (r() - .5) * 20, c = ['#e2351f', '#ffd43b', '#8ed3f7', '#ff8fa3'][(i + k) % 4]; return `<g class="${(i + k) % 3 ? '' : 'glow'}" style="--w:-${n1(r() * 2)}s"><circle cx="${n1(x)}" cy="${n1(y)}" r="${11 + i}" fill="${c}"/><circle cx="${n1(x - 4)}" cy="${n1(y - 4)}" r="3.500" fill="#fff" opacity=".75"/></g>`; })).join('');
  return `${shade}<rect x="272" y="640" width="56" height="102" rx="6" fill="#7a4a2a"/>${tiers.map((t, i) => tier(t, i)).reverse().join('')}${tiers.map(swag).join('')}${ball}<path class="glow" d="M300 34l14 32 35 4-26 23 7 34-30-17-30 17 7-34-26-23 35-4z" fill="#ffd43b"/>
    ${at(150, 716, 1.15, gift('#d9301a', '#fff'))}${at(450, 712, 1.3, gift('#2f6fe4', '#ffd43b'))}${at(388, 724, .8, gift('#ffd43b', '#d9301a'))}`;
}
// Where clothes hang, in percent of the box. Two rows of three stand clear of each other on every tree.
const WIDE = [[25, 40], [50, 31], [75, 39], [16, 60], [84, 59], [50, 56]], CONE = [[50, 21], [33, 41], [67, 41], [18, 62], [50, 62], [82, 62]];
const TREES = {
  anhdao: { name: 'Cây anh đào', draw: cherry, spots: [[13, 47], [38, 36], [63, 36], [87, 47], [27, 67], [73, 67]], fall: true },
  thong: { name: 'Cây thông Noel', draw: pine, spots: CONE },
  quat: { name: 'Cây quất Tết', draw: kumquat, spots: [[50, 13], [32, 33], [68, 33], [21, 54], [50, 53], [79, 54]] },
  dao: { name: 'Cây đào Tết', draw: () => potted(4, '#ff8fa3', '#d9301a', '#7fae5a', '#3f6fae', '#dfeaf7'), spots: WIDE },
  mai: { name: 'Cây mai Tết', draw: () => potted(9, '#ffd43b', '#e08a1e', '#7fae5a', '#a8361f', '#ffce3a'), spots: WIDE }
};
export const TREE_OF = { noel: 'thong', moi: 'thong', sam: 'quat', tao: 'dao', tatnien: 'mai', tet: 'quat' };

/* ---------- On the page ---------- */
let draw, tall, last = 0;
const size = () => Object.keys(SIZE_INFO).map(Number).find(z => tall() <= SIZE_INFO[z][1]) || 130;
const fits = () => [...S.items].sort((a, b) => hasSize(b, size()) - hasSize(a, size())).slice(0, 6);
const usual = () => `<h2>Dưới tán cây, chọn đồ cho bé</h2><p class="lead">Mấy món này xếp theo chiều cao bé, đổi thước là đổi theo.</p><div class="grid three" id="treeFit">${fits().map(draw).join('')}</div>`;
export function treeBand(card, height) {
  if (!S.items.length) return ''; draw = card; tall = height; last = size();
  const k = TREE_OF[feastNow()?.k] || 'anhdao', t = TREES[k], side = feastInside(card, height), beside = side ? feastGoods() : fits(), rest = S.items.filter(i => i.photos.length && !beside.includes(i));
  const hung = [...rest, ...S.items.filter(i => i.photos.length && !rest.includes(i))].slice(0, t.spots.length);
  return `<section class="treeBand of-${k}"><div class="treeSide">${t.fall ? `<div class="fall" aria-hidden="true">${many(9, i => `<i style="left:${(i * 41 + 8) % 100}%;--s:${(.5 + i % 4 * .12).toFixed(2)};--t:${10 + i * 3 % 7}s;--w:${-(i * 2.3 % 14).toFixed(1)}s"><svg viewBox="-24 -24 48 48"><path d="M0 18C-16 6-12-14-4-18L0-12L4-18C12-14 16 6 0 18z" fill="#f6a9c3"/></svg></i>`)}</div>` : ''}
      <div class="treeName"><h2>${t.name}</h2><p>Bấm món treo trên cây để xem.</p></div><div class="treeBox"><svg viewBox="0 0 600 760" aria-hidden="true">${t.draw()}</svg>${hung.map((i, n) => `<a class="fruit" data-swing href="/sp/${i.id}" data-id="${i.id}" style="left:${t.spots[n][0]}%;top:${t.spots[n][1]}%" aria-label="${esc(i.name)}, ${money(price(i))}"><span style="background:${tint(i)}">${pic(i)}</span><b>${money(price(i))}</b></a>`).join('')}</div></div><div class="treeGoods feasts">${side || usual()}</div></section>`;
}
export function drawTree() { const box = $('#treeFit'); if (!box || last === size()) return; last = size(); box.innerHTML = fits().map(draw).join(''); }
