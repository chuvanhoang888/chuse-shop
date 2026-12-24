// The top of the home page: big banners that slide, two small ones beside them, and the row of new clothes.
import { $, S, acts, calm, off, pic } from './core.js';
import { basket, duck } from './art.js';
import { feastSlides, garland, pocketArt, thumbArt, wall } from './feast.js';
import { slider, watchSlides } from './slide.js';

// The pictures come from tools/banners. The first one is what people see first, so it is not left for later.
const banner = (k, h, p, button) => `<div class="slide in-${k}"><picture><source media="(max-width:700px)" srcset="/banner/${k}-tall.webp"><img src="/banner/${k}-wide.webp" alt="" fetchpriority="low"></picture><div class="slideText"><h2>${h}</h2><p>${p}</p>${button}</div></div>`;
export function banners(f, vids, sale) {
  const list = feastSlides().map(x => banner(x.k, x.h, x.p, `<button class="btn" data-act="toFeast" data-v="${x.v}">${x.go}</button>`));
  if (vids.length) list.splice(1, 0, banner('films', 'Lướt video, thích thì mua', `${vids.length} video quần áo thật, bấm là chọn size được liền.`, '<button class="btn" data-act="feed">Mở video</button>'));
  if (!f) list.unshift(banner('plain', 'Quần áo vừa chiều cao của bé', 'Kéo thước dây tới chiều cao của bé. Chuse chọn sẵn size cho mọi món.', '<button class="btn" data-act="toShelf">Xem đồ cho bé</button>'));
  if (list.length) list[0] = list[0].replace('"low"', '"high"');
  const side = [
    sale.length && `<a class="side cut" href="/sale"><span><b>Săn sale</b><small>${sale.length} món đang giảm</small><em>Giảm tới ${Math.max(...sale.map(off))}%</em></span><span class="sidePic">${pic(sale[0])}</span></a>`,
    S.settings.daily && `<a class="side daily" href="/sale"><span><b>Mỗi ngày một voucher</b><small>Lục túi áo, ghé liên tục voucher lớn dần</small><em>Lục túi</em></span><span class="sidePic">${pocketArt}</span></a>`
  ].filter(Boolean);
  return `<section class="hero wall ${wall()}">${f ? f.fall : ''}<h1 class="unseen">${f ? f.h : 'Quần áo trẻ em Chuse Shop'}</h1><div class="heroBox ${side.length ? '' : 'alone'}"><div class="candy">${slider(list, { name: 'Tin nổi bật', turn: true })}</div>${side.length ? `<div class="sides">${side.map(s => `<div class="candy">${s}</div>`).join('')}</div>` : ''}</div></section>`;
}
export function newIn(f, card) {
  const list = S.items.slice(0, 10); if (list.length < 3) return '';
  const poster = `<div class="candy"><button class="poster" data-act="toShelf"><b>Đồ mới<br>cho bé</b>${f ? f.show : `<div class="show">${duck('')}${basket}</div>`}<span class="pill">Xem tất cả</span></button></div>`;
  return `<section class="newIn wall ${wall()}">${f ? f.lights : ''}<div class="wallHead"><h2>Đồ mới về</h2><button class="pill" data-act="toShelf">Xem thêm</button></div>${slider([poster, ...list.map(i => `<div class="candy">${garland()}${card(i)}</div>`)], { name: 'Đồ mới về', thumb: thumbArt() })}</section>`;
}
const down = el => el?.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
Object.assign(acts, {
  toShelf: () => down($('#shop')),
  toFeast: b => { const tab = $(`[data-act=feast][data-v="${b.dataset.v}"]`); tab?.click(); down($('.feasts') || $('#shop')); }
});
export { watchSlides };
