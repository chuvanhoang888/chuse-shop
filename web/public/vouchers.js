// One voucher per parcel. The best one is chosen for the buyer; they can open the sheet to change it or type a code.
import { S, $, acts, api, busy, calm, closeBtn, dayText, esc, forms, inputs, load, money, save, say, sheet, show } from './core.js';
import { dayKey } from './price.js';
import { duck } from './art.js';

export const hooks = { part: null, paint: null }; // set by cart.js: the parcel on screen, and how to redraw it
let typed = load('codes', []), spent = load('spent', []);
const picks = {}; // shop id: chosen voucher id, or 'none'. Missing means "the best one"
export const pickOf = shop => picks[shop];
const usable = c => c.till >= dayKey() && !spent.includes(c.code);
export const codesFor = shop => [...new Map([...typed, ...S.codes].filter(c => c.shop === shop && usable(c)).map(c => [c.code, c])).values()];
export const extras = shop => [...(shop === 'chuse' && S.wallet ? S.wallet.vouchers.map(v => ({ ...v, kind: 'day', gift: v.kind === 'gift' })) : []), ...codesFor(shop).map(c => ({ ...c, id: 'ma:' + c.code, kind: 'code' }))];
export function refused(shop, id) { // the server said no: stop offering it here
  delete picks[shop]; if (id?.startsWith('ma:')) used(id);
}
export function used(id) { if (id?.startsWith('ma:')) { spent = [...new Set([...spent, id.slice(3)])]; save('spent', spent); typed = typed.filter(c => c.code !== id.slice(3)); save('codes', typed); } }
export function placed(parts) { parts.forEach(a => { used(a.voucherId); delete picks[a.id]; }); }
export const forgetSpent = () => save('spent', spent = []); // a cancelled order gives its code back; the server still has the last word
export async function addCode(raw) {
  const { code } = await api('GET', 'codes/' + encodeURIComponent(raw.toUpperCase().replace(/[^A-Z0-9]/g, '') || '-'));
  typed = [code, ...typed.filter(c => c.code !== code.code)].slice(0, 30); save('codes', typed); save('spent', spent = spent.filter(c => c !== code.code)); return code;
}
export const codeBox = (id, more = '') => `<form id="${id}" class="codeBox" ${more} novalidate><input name="code" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Nhập mã voucher" placeholder="Nhập mã"><button class="btn">Áp dụng</button><p class="err" role="alert"></p></form>`;
inputs.push(e => { if (e.target.closest('.codeBox') && e.target.name === 'code') { e.target.value = e.target.value.toUpperCase(); $('.err', e.target.form).textContent = ''; } });

const ticket = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4zM14 6v12"/></svg>';
export const big = v => v % 1000 ? money(v) : v / 1000 + 'k';
const KIND = { shop: 'Voucher của shop', day: 'Voucher mỗi ngày' };
export function vouRow(a, named) { // the line in the cart and at checkout that opens the sheet
  const best = a.offers.find(v => v.id === a.best), name = named ? `${esc(a.name)}: ` : '';
  const note = a.voucher ? a.voucherId === a.best ? 'Đã chọn voucher lợi nhất' : a.voucher < best.save ? `Có voucher giảm tới ${money(best.save)}` : 'Bạn tự chọn' : best ? `Đang bỏ qua voucher ${money(best.save)}` : a.tease ? `Thêm ${money(a.tease.need)} để giảm ${money(a.tease.value)}` : 'Có mã thì nhập ở đây';
  return `<button type="button" class="vouRow ${a.voucher ? 'on' : ''}" data-act="vouchers" data-id="${a.id}" aria-haspopup="dialog">${ticket}<span><b>${name}${a.voucher ? `Giảm ${money(a.voucher)}` : 'Chọn hoặc nhập voucher'}</b><small>${note}</small></span><em>${a.voucher ? 'Đổi' : 'Chọn'}</em></button>`;
}
const card = (a, v) => { const on = v.id === a.voucherId, had = v.min - v.need;
  return `<button type="button" class="vou" data-act="useV" data-id="${a.id}" data-v="${v.id}" aria-pressed="${on}" ${v.save ? '' : 'disabled'}><span class="vouBig"><small>Giảm</small>${big(v.value)}</span><span class="vouText"><b>Đơn từ ${money(v.min)}${v.id === a.best ? ' <mark>Lợi nhất</mark>' : ''}</b><span>${v.kind === 'code' ? `Mã ${v.code}` : v.gift ? 'Quà sinh nhật bé' : KIND[v.kind]}${v.till ? `, ${v.till === dayKey() ? 'hết hạn hôm nay' : 'đến ' + dayText(v.till)}` : ''}</span>${v.need ? `<small>Thêm ${money(v.need)} nữa là dùng được</small><i class="vouBar"><i style="width:${Math.max(4, had / v.min * 100)}%"></i></i>` : ''}</span><i class="dot"></i></button>`; };
function draw(shop) {
  const a = hooks.part(shop); if (!a) return sheet.close();
  const list = [...a.offers].sort((x, y) => y.save - x.save || x.need - y.need), daily = shop === 'chuse' && S.settings.daily && !S.wallet?.today;
  show('#vouList', `${daily ? S.me ? '<button type="button" class="vouDay" data-act="dayV">Nhận thêm voucher hôm nay</button>' : '<a class="vouDay" href="/tai-khoan?ve=/dat-hang">Đăng nhập để nhận voucher mỗi ngày</a>' : ''}
    ${list.map(v => card(a, v)).join('') || '<p class="hint">Shop này chưa có voucher. Có mã thì nhập ở trên.</p>'}
    ${list.some(v => v.save) ? `<button type="button" class="plainBtn" data-act="useV" data-id="${shop}" data-v="none" aria-pressed="${pickOf(shop) === 'none'}">Không dùng voucher</button>` : ''}
    ${a.free != null ? `<p class="hint">${a.need ? `Thêm ${money(a.need)} để được freeship.` : 'Đơn này được freeship, tính thêm ngoài voucher.'}</p>` : ''}`);
}
let shopOn = '';
function choose(shop, id) { // returns what it saves
  const a = hooks.part(shop); id === a.best ? delete picks[shop] : picks[shop] = id;
  hooks.paint(); return hooks.part(shop).voucher;
}
const cheer = n => say(`Giảm ${money(n)}`, `<span class="cheer solo">${duck('happy')}</span>`);
Object.assign(acts, {
  vouchers: b => { const a = hooks.part(shopOn = b.dataset.id); if (!a) return; sheet.className = 'sheet vouSheet'; sheet.innerHTML = `${closeBtn}<h2>Chọn voucher</h2><p class="hint">Hàng của ${esc(a.name)}. Mỗi gói hàng dùng một voucher.</p>${codeBox('codeForm')}<div id="vouList"></div>`; draw(shopOn); sheet.showModal(); if (!calm.matches) $('#vouList').animate([{ opacity: 0, transform: 'translateY(14px)' }, {}], 260); },
  useV: b => { const n = choose(b.dataset.id, b.dataset.v); sheet.close(); n ? cheer(n) : say('Đã bỏ voucher'); },
  dayV: b => busy(b, async () => { const r = await api('POST', 'voucher'); S.wallet = r.wallet; hooks.paint(); draw(shopOn); say(`Nhận được voucher ${money(r.value)}`); })
});
forms.codeForm = (f, b) => f.code.value.trim() ? busy(b, async () => {
  const err = $('.err', f); let c; try { c = await addCode(f.code.value); } catch (e) { err.textContent = e.message; return f.code.focus(); }
  if (c.shop !== shopOn) { err.textContent = `Đã lưu. Mã này dùng cho hàng của ${S.shops[c.shop]?.name || 'shop khác'}.`; f.code.value = ''; return hooks.paint(); }
  const v = hooks.part(shopOn).offers.find(v => v.id === 'ma:' + c.code); f.code.value = '';
  if (v.save) { const n = choose(shopOn, v.id); sheet.close(); return cheer(n); }
  err.textContent = `Đã lưu mã. Mua thêm ${money(v.need)} là dùng được.`; hooks.paint(); draw(shopOn);
}) : f.code.focus();
