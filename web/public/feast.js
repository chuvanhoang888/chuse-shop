// The shop dresses for Christmas, New Year and each step of Tết by itself, from the date. /?mua=tao shows another time early, /?mua=thuong an ordinary day.
import { $, $$, S, acts, dayText, hasSize, main } from './core.js';
import { THEMES, ahead, daysTo, feastOf, lookOf, sampleDay, tetIn, vnToday } from './calendar.js';
import { SIZE_INFO, duckIn } from './art.js';
import { plain } from './find.js';

export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const at = (x, y, s, art, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
/* ---------- Pieces ---------- */
export const bloom = (c, mid) => `${many(5, i => `<ellipse cy="-11" rx="8" ry="11" fill="${c}" transform="rotate(${i * 72})"/>`)}<circle r="5" fill="${mid}"/>`;
const mai = bloom('#ffd43b', '#e08a1e'), dao = bloom('#ff8fa3', '#d9301a');
export const pocket = '<rect x="-17" y="-25" width="34" height="50" rx="4" fill="#d9301a" stroke="#ffd43b" stroke-width="2.500"/><path d="M-17-21q0-4 4-4h26q4 0 4 4L0-7z" fill="#b5240f"/><circle r="8" cy="4" fill="#ffd43b"/><path d="M-4 4h8M0 0v8" stroke="#b5240f" stroke-width="2.500"/>';
const lantern = '<path d="M0-30v8M0 22v14" stroke="#ffd43b" stroke-width="3"/><ellipse rx="22" ry="20" fill="#e2351f"/><path d="M0-20c-13 10-13 30 0 40M0-20c13 10 13 30 0 40" fill="none" stroke="#a81c0c" stroke-width="2.500"/><rect x="-11" y="-24" width="22" height="6" rx="2" fill="#ffd43b"/><rect x="-11" y="18" width="22" height="6" rx="2" fill="#ffd43b"/>';
const bulb = c => `<rect x="-5" y="-14" width="10" height="9" rx="2" fill="#5a648c"/><path class="glow" d="M0 18C-13 6-11-6 0-6S13 6 0 18z" fill="${c}"/>`;
export const gift = (c, r) => `<rect x="-26" y="-22" width="52" height="44" rx="3" fill="${c}"/><rect x="-31" y="-30" width="62" height="14" rx="3" fill="${c}"/><path d="M-5-30H5v52H-5z" fill="${r}"/><path d="M0-30c-22-20-26 2 0 0c26 2 22-20 0 0" fill="none" stroke="${r}" stroke-width="6"/>`;
const chung = '<rect x="-28" y="-28" width="56" height="56" rx="6" fill="#3f8f46"/><path d="M-28-28h56v56z" fill="#357b3c"/><path d="M-10-28v56M10-28v56M-28-10h56M-28 10h56" stroke="#f3e3ae" stroke-width="4"/>';
const fish = '<path d="M-58 0C-80-30-96-26-98-30C-92-8-92 8-98 30C-94 26-80 28-58 0z" fill="#ff9d3a"/><path d="M-66 0C-40-36 26-38 58-2C30 34-36 34-66 0z" fill="#ef5a24"/><path d="M-22-26C-8-48 18-46 26-24z" fill="#ff9d3a"/><path d="M-14 24q14 20 26 2z" fill="#ff9d3a"/><g fill="none" stroke="#ffc06a" stroke-width="3">' + many(3, i => `<path d="M${-38 + i * 18}-14q10 14 0 28"/>`) + '</g><path d="M26-24q-10 24 2 44" fill="none" stroke="#c43f10" stroke-width="3"/><circle cx="40" cy="-7" r="7" fill="#fff"/><circle cx="42" cy="-7" r="4" fill="#17224d"/><path d="M58 2q8 4 6 14M54 5q2 8-4 14" fill="none" stroke="#c43f10" stroke-width="3" stroke-linecap="round"/>';
const puff = '<path d="M-50 14q-8-22 16-22q8-24 32-14q24-10 30 12q24 0 18 24z" fill="#fff"/>';
const burst = c => many(10, i => `<path d="M0-12V-30" transform="rotate(${i * 36})" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`);
const bird = look => `<g class="duck">${duckIn(look)}</g>`;
const tree = `<rect x="-9" y="66" width="18" height="24" fill="#8f5a30"/>${[[-78, 74, 70], [-40, 62, 58], [-2, 48, 46]].reverse().map(([, w, b], i) => `<path d="M0 ${-92 + i * 38}L${w * .62 + i * 14} ${-22 + i * 44}H${-w * .62 - i * 14}z" fill="${['#3c9b56', '#338a4b', '#2b7a41'][i]}"/>`).join('')}<path d="M0-108l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd43b"/>${[[-12, -40, '#ff8fa3'], [14, -34, '#ffd43b'], [-24, 6, '#ffd43b'], [6, 10, '#d9301a'], [32, 14, '#8ed3f7'], [-40, 52, '#d9301a'], [-10, 48, '#8ed3f7'], [24, 54, '#ff8fa3'], [50, 58, '#ffd43b']].map(([x, y, c]) => `<circle class="glow" cx="${x}" cy="${y}" r="6" fill="${c}"/>`).join('')}`;
const branch = f => `<path d="M0 120C6 70-14 40 4-4C10-30-2-50 10-76M2 40C24 24 34 4 58-6M-2 70C-28 52-36 30-60 22M6-10C-14-26-20-44-40-52" fill="none" stroke="#7a4a2a" stroke-width="9" stroke-linecap="round"/>${[[10, -80, 1], [58, -10, 1], [32, 14, .8], [-60, 18, 1], [-30, 46, .8], [-42, -56, 1], [-14, -28, .8], [6, 0, .9], [44, -34, .7], [-52, -8, .7], [24, -50, .8]].map(([x, y, s], i) => at(x, y, s, f, i * 31)).join('')}`;
const altar = `<path d="M-92 44H92v12H-92z" fill="#8f4a20"/><path d="M-80 56h14v44h-14zM66 56h14v44H66z" fill="#74390f"/><path d="M-66 56H66v22q-66 20-132 0z" fill="#d9301a"/><path d="M-66 74q66 22 132 0" fill="none" stroke="#ffd43b" stroke-width="4"/>
  <ellipse cy="40" rx="40" ry="8" fill="#e8c98a"/><g><path d="M-34 32q2-44 14-46q-2 26 8 42z" fill="#8cbf3f"/><path d="M34 32q-2-44-14-46q2 26-8 42z" fill="#9ccc4a"/><circle cx="-16" cy="22" r="14" fill="#f59a2a"/><circle cx="14" cy="24" r="13" fill="#e2351f"/><circle cx="0" cy="4" r="16" fill="#ffce3a"/><path d="M0-12q-6-10 4-16" fill="none" stroke="#3f8f46" stroke-width="4"/></g>
  <g><rect x="-76" y="6" width="11" height="38" rx="2" fill="#d9301a"/><rect x="65" y="6" width="11" height="38" rx="2" fill="#d9301a"/><path class="glow" d="M-70.500 6q-8-10 0-20q8 10 0 20zM70.500 6q-8-10 0-20q8 10 0 20z" fill="#ffd43b"/></g>
  <path d="M44 26h16l-3 18H47z" fill="#c98b3f"/><path d="M48 26V-6M52 26V-10M56 26V-6" stroke="#b5240f" stroke-width="2.500"/><path class="smoke" d="M52-16q-9-12 0-22t0-22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
const view = (inner, box = '0 0 300 230') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
const SHOW = {
  noel: () => at(208, 132, 1.05, tree) + at(262, 200, .8, gift('#2f6fe4', '#ffd43b')) + at(160, 206, .62, gift('#d9301a', '#fff')) + at(-32, 31, .95, bird('noel')),
  moi: f => at(214, 62, 1.25, `<g class="glow">${burst('#ffd43b')}</g>`) + at(268, 112, .8, `<g class="glow">${burst('#ff8fa3')}</g>`) + at(150, 36, .7, `<g class="glow">${burst('#8ed3f7')}</g>`) + at(-6, 29, .95, bird('moi')) + `<text x="232" y="206" text-anchor="middle" font-family="Paytone One,Arial Rounded MT Bold,sans-serif" font-size="44" fill="#ffd43b" stroke="#17224d" stroke-width="7" paint-order="stroke">${f.year || ''}</text>`,
  sam: () => at(222, 106, 1, branch(dao)) + at(270, 200, .8, chung) + at(168, 204, .7, pocket, -12) + at(-34, 31, .95, bird('tet')),
  tao: () => at(214, 178, 1.05, puff) + `<g class="leap">${at(222, 84, .82, fish, -20)}</g>` + at(262, 146, .8, puff) + at(-30, 43, .9, bird('tet')),
  tatnien: () => at(196, 122, 1.05, altar) + at(118, 26, .7, lantern) + at(274, 26, .7, lantern) + at(-25, 83, .7, bird('tet')),
  tet: () => at(228, 108, 1, branch(mai)) + at(172, 196, .9, pocket, 10) + at(272, 204, .74, chung) + at(-34, 31, .95, bird('tet'))
};
const DRESS = { // what hangs on the line, what falls, what the page says
  noel: { hang: i => bulb(['#ffd43b', '#ff5a45', '#6fe08a', '#8ed3f7'][i % 4]), fall: ['<circle r="8" fill="#fff"/>', `<g stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none">${many(6, i => `<path d="M0 0V-20M-5-17L0-12L5-17" transform="rotate(${i * 60})"/>`)}</g>`], h: () => 'Giáng sinh này bé mặc gì?', p: () => 'Chọn cho bé một món ấm để đi chơi Noel.' },
  moi: { hang: i => bulb(['#ffd43b', '#ff8fa3', '#8ed3f7'][i % 3]), fall: ['#ffd43b', '#ff8fa3', '#8ed3f7'].map(c => `<rect x="-6" y="-10" width="12" height="20" rx="2" fill="${c}"/>`), h: f => `Chào ${f.year}, bé lại lớn thêm`, p: () => 'Năm mới, đo lại chiều cao cho bé rồi chọn đồ nhé.' },
  sam: { hang: (i, odd) => at(0, 8, .8, odd ? pocket : lantern), fall: dao, h: () => 'Sắm đồ Tết cho bé', p: (f, t) => `Còn ${t.days} ngày nữa là Tết ${t.name}.` },
  tao: { hang: (i, odd) => at(0, 8, .8, odd ? lantern : mai), fall: dao, h: () => 'Tiễn ông Táo về trời', p: (f, t) => `23 tháng Chạp, cá chép đưa ông Táo về trời. Còn ${t.days} ngày nữa là Tết.` },
  tatnien: { hang: (i, odd) => at(0, 8, .8, odd ? pocket : lantern), fall: mai, h: () => 'Tất niên, rước ông bà về ăn Tết', p: () => 'Bữa cơm cuối năm cả nhà sum họp, bé mặc gọn gàng đón ông bà.' },
  tet: { hang: (i, odd) => at(0, 8, .8, odd ? pocket : lantern), fall: mai, h: () => 'Bé mặc đồ mới, đi chúc Tết', p: (f, t, today) => `Mùng ${daysTo(f.day, today) + 1} Tết ${f.name}. Chúc cả nhà năm mới bình an.` }
};
const CARD = {
  noel: ['Đêm Noel', 'Tối đi chơi thường lạnh hơn. Ưu tiên đồ ấm, màu đỏ hoặc xanh lá cho hợp cây thông.', /len|khoac|ni\b|hoodie|am\b/, [0, 3]],
  moi: ['Năm mới', 'Đi chơi cả ngày nên chọn đồ dễ vận động, dễ giặt.', /bo\b|thun|khoac|quan/, [4, 2]],
  tao: ['Cúng ông Táo', 'Cả nhà dọn bếp, nấu mâm cúng. Bé mặc đồ thoải mái để phụ ba mẹ.', /do bo|thun|quan|bo\b/, [0, 2]],
  tatnien: ['Tất niên, rước ông bà', 'Bữa cơm cuối năm có ông bà, cô chú. Chọn đồ kín đáo, gọn gàng.', /ao dai(?! tay)|so mi|vay|dam|co sen|do bo|bo\b/, [0, 8, 6]],
  tet: ['Mùng 1 Tết', 'Mặc đồ mới đi chúc Tết. Đỏ, vàng, hồng là màu nhiều nhà chọn cho may mắn.', /ao dai(?! tay)|gam|vay|dam|so mi|co sen/, [0, 2, 1]]
};
/* ---------- On the page ---------- */
const today = () => { const t = vnToday(), k = new URLSearchParams(location.search).get('mua'); if (k === 'thuong') return t.slice(0, 4) + '-06-01'; return k && Object.hasOwn(DRESS, k) ? sampleDay(k, t) : t; };
// The admin's pick wins over the calendar. /?giaodien=tet shows a look before it is picked.
const picked = () => { const q = new URLSearchParams(location.search), k = q.get('giaodien'); return k && Object.hasOwn(THEMES, k) ? k : q.has('mua') ? 'auto' : S.settings?.theme || 'auto'; };
export const feastNow = () => lookOf(today(), picked());
// Words for a look worn ahead of its day.
const EARLY = {
  noel: 'Giáng sinh này bé mặc gì?', moi: 'Sắm đồ mới đón năm mới', sam: 'Sắm đồ Tết cho bé', tao: 'Sắp tới ngày tiễn ông Táo', tatnien: 'Sắp tới bữa cơm tất niên', tet: 'Sắm đồ mới cho bé đón Tết'
};
const DAYS = { noel: 'đêm Noel', moi: 'Năm mới', sam: 'Tết', tao: 'cúng ông Táo', tatnien: 'tất niên', tet: 'Tết' };
function words(f, t) {
  if (!f.early) return { h: DRESS[f.k].h(f, tetIn(t), t), p: DRESS[f.k].p(f, tetIn(t), t) };
  const n = f.day ? daysTo(t, f.day) : 0; return { h: EARLY[f.k], p: n > 0 && n <= 120 ? `Còn ${n} ngày nữa là ${DAYS[f.k]}. Chọn sớm cho đủ size.` : 'Chọn cho bé một món thật xinh nhé.' };
}
// A small picture of each look, for the admin's page.
export const themeArt = k => { const t = vnToday(), f = k === 'auto' ? feastOf(t) : k === 'plain' ? null : lookOf(t, k); return f ? view(SHOW[f.k](f.year ? f : { ...f, year: +t.slice(0, 4) + 1 })) : view(at(70, 14, 1, bird('plain'))); };
export const heroDress = () => {
  const t = today(), f = feastNow(); if (!f) return null; const d = DRESS[f.k], falls = [d.fall].flat();
  return { k: f.k, ...words(f, t), show: `<div class="show">${view(SHOW[f.k](f))}</div>`,
    fall: `<div class="fall" aria-hidden="true">${many(12, i => `<i style="left:${(i * 37 + 5) % 100}%;--s:${(.6 + (i * 29 % 10) / 14).toFixed(2)};--t:${9 + i * 5 % 7}s;--w:${-(i * 2.7 % 15).toFixed(1)}s"><svg viewBox="-24 -24 48 48">${falls[i % falls.length]}</svg></i>`)}</div>`,
    lights: `<div class="line bulbs" aria-hidden="true"><svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 2Q50 70 100 2" vector-effect="non-scaling-stroke"/></svg><div class="lights" aria-hidden="true">${many(7, i => { const x = Math.min(.985, Math.max(.015, i / 6)); // between the clothes, whether three or six hang
      return `<svg viewBox="-24 -32 48 72" style="left:${(x * 100).toFixed(1)}%;--k:${(1.13 / 40 * (2 + 136 * x * (1 - x))).toFixed(3)};--w:${-(i % 4) * .45}s">${d.hang(i, [0, 1, 0, 1, 1, 0, 1][i])}</svg>`; })}</div></div>` };
};
/* ---------- For the banners and the framed cards ---------- */
export const wall = () => 'w-' + (feastNow()?.k || 'plain');
/* ---------- Every other page of the shop wears the season too; the seller's and the admin's desks stay plain ---------- */
const DRESSED = ['sale', 'order', 'me', 'news', 'chat', 'policy', 'front', 'lost'];
export function dressPage(kind) {
  const f = kind === 'detail' || DRESSED.includes(kind) ? heroDress() : null, trim = $('#trim'), strip = f && kind !== 'detail';
  if (f) document.body.dataset.feast = f.k; else delete document.body.dataset.feast;
  trim.hidden = !strip; if (!strip) trim.innerHTML = ''; else if (trim.dataset.k !== f.k || !trim.innerHTML) { trim.dataset.k = f.k; trim.innerHTML = f.fall + f.lights + f.show; }
  if (f && kind === 'detail') $('.stage')?.insertAdjacentHTML('afterbegin', f.fall);
}
const giftArt = view(gift('#2f8650', '#ffd43b'), '-36 -50 72 76');
export const pocketArt = view(at(0, 0, 1, pocket, 8) + at(-24, 6, .8, pocket, -14), '-50 -36 88 72');
// What sits on top of every frame: fir and a bow at Christmas, then something of its own for each season, clothespins on an ordinary day.
const twig = (f, c) => `<path d="M8 20Q34 30 60 18T112 16M34 25l-8 7M50 22l6-13M78 14l8 12M96 15l-2-12" fill="none" stroke="${c}" stroke-width="4.500" stroke-linecap="round"/>${[[10, 18, .62], [27, 27, .8], [44, 20, .55], [57, 9, .85], [70, 18, .7], [86, 25, .8], [95, 5, .6], [110, 15, .7]].map(([x, y, s], i) => at(x, y, s, f, i * 25)).join('')}`;
const TOP = {
  noel: () => `${many(13, i => `<path d="M${8 + i * 8.6} ${14 + Math.sin(i * .52) * 7}l-9-9M${8 + i * 8.6} ${14 + Math.sin(i * .52) * 7}l9-9M${8 + i * 8.6} ${14 + Math.sin(i * .52) * 7}l0 11" stroke="${i % 2 ? '#2f8650' : '#1d6a3a'}" stroke-width="6" stroke-linecap="round"/>`)}<circle cx="30" cy="20" r="5" fill="#ffd43b"/><circle cx="90" cy="20" r="5" fill="#ffd43b"/><path d="M60 20C44 6 36 12 40 22S54 26 60 20C76 6 84 12 80 22S66 26 60 20z" fill="#d9301a" stroke="#fff" stroke-width="2"/><circle cx="60" cy="20" r="5" fill="#fff"/>`,
  moi: () => `<path d="M2 6Q60 26 118 6" fill="none" stroke="#fff" stroke-width="2.500"/>${many(7, i => { const x = 9 + i * 17, y = 7.500 + 9.500 * (1 - ((x - 60) / 58) ** 2); return `<path d="M${x - 7} ${y}h14l-7 17z" fill="${['#ffd43b', '#ff8fa3', '#8ed3f7', '#fff'][i % 4]}"/>`; })}`,
  sam: () => twig(dao, '#7a4a2a'),
  tao: () => at(26, 20, .4, puff) + at(96, 20, .4, puff) + at(61, 14, .36, fish, -12),
  tatnien: () => `<path d="M14 2Q60 18 106 2" fill="none" stroke="#ffce6a" stroke-width="2.500"/>` + at(24, 18, .5, lantern) + at(60, 23, .62, lantern) + at(96, 18, .5, lantern),
  tet: () => twig(mai, '#5b2c14') + at(60, 22, .56, pocket, 8),
  plain: () => [38, 82].map(x => `<rect x="${x - 6}" y="0" width="5.500" height="27" rx="2" fill="#e3ab63"/><rect x="${x + 1}" y="0" width="5.500" height="27" rx="2" fill="#c98b3f"/><path d="M${x - 7} 11h15" stroke="#7d86a8" stroke-width="3" stroke-linecap="round"/>`).join('')
};
export const garland = () => `<svg class="garland" viewBox="0 0 120 34" aria-hidden="true">${TOP[feastNow()?.k || 'plain']()}</svg>`;
// The handle under a row of goods
const THUMB = { moi: () => view(at(0, -8, 1.1, `${burst('#ffd43b')}<circle r="13" fill="#ff8fa3"/>`), '-36 -50 72 76'), sam: () => view(at(0, -10, 1.7, dao), '-36 -50 72 76'), tao: () => view(at(0, -8, .5, fish), '-52 -50 104 84'), tatnien: () => view(at(0, -8, 1, lantern), '-36 -50 72 84'), tet: () => view(at(0, -8, 1.1, chung), '-36 -50 72 84') };
export const thumbArt = () => (THUMB[feastNow()?.k] || (() => giftArt))();
const away = n => n > 0 ? `còn ${n} ngày` : n ? 'đang diễn ra' : 'hôm nay';
// This feast first, then the next one, then Tết.
export function feastSlides() {
  const t = today(), f = feastNow(), rest = ahead(t).filter(x => x.k !== f?.k), next = [...new Set([rest[0], rest.find(x => x.k === 'tet')])].filter(Boolean), name = k => CARD[k][0].replace(/^Đêm /, '');
  const own = f && { k: f.k, ...words(f, t), v: CARD[f.k] ? f.k : 'tet', art: view(SHOW[f.k](f)) };
  return [...(own ? [{ ...own, go: 'Xem đồ ' + name(own.v) }] : []), ...next.map(x => ({ k: x.k, v: x.k, h: CARD[x.k][0], p: `${dayText(x.day)}, ${away(daysTo(t, x.day))}. ${CARD[x.k][1]}`, go: 'Xem đồ ' + name(x.k), art: view(SHOW[x.k](x)) }))];
}
let open = '', draw, tall;
const goods = k => { const [, , words, colors] = CARD[k], s = Object.keys(SIZE_INFO).map(Number).find(z => tall() <= SIZE_INFO[z][1]) || 130, score = i => (words.test(plain(`${i.name} ${i.cat} ${i.note}`)) ? 2 : 0) + (i.colors.some(c => colors.includes(c)) ? 2 : 0) + (hasSize(i, s) ? 1 : 0); return S.items.map(i => [score(i), i]).filter(([n]) => n > 1).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]); };
const inside = () => { const list = goods(open); return `<p class="lead">${CARD[open][1]}</p>${list.length ? `<div class="grid four">${list.map(draw).join('')}</div>` : ''}`; };
export const feastGoods = () => goods(open);
// The coming feasts and what suits each. Empty when none is near.
export function feastInside(card, height) {
  draw = card; tall = height; const t = today(), list = ahead(t); if (!list.length || !S.items.length) return ''; if (!list.some(f => f.k === open)) open = list[0].k;
  const left = f => { const n = daysTo(t, f.day); return n > 1 ? `Còn ${n} ngày` : n === 1 ? 'Ngày mai' : n === 0 ? 'Hôm nay' : 'Đang diễn ra'; };
  return `<h2>Mấy dịp sắp tới, bé mặc gì?</h2><div class="days5" role="group" aria-label="Chọn dịp">${list.map(f => `<button data-act="feast" data-v="${f.k}" class="on-${f.k}" aria-pressed="${f.k === open}">${view(SHOW[f.k](f))}<b>${CARD[f.k][0]}</b><span>${dayText(f.day)}, ${left(f).toLowerCase()}</span></button>`).join('')}</div><div id="feastBox" aria-live="polite">${inside()}</div>`;
}
acts.feast = b => { open = b.dataset.v; $$('[data-act=feast]', main).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#feastBox').innerHTML = inside(); };
// Nothing keeps falling while the top of the page is out of sight.
const seen = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('rest', !e.isIntersecting)));
export const watchFall = () => { seen.disconnect(); $$('.hero,.feasts,.treeSide', main).forEach(x => seen.observe(x)); };
