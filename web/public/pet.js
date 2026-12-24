// The duck a buyer raises: fed once a day, never lost by staying away. Signed in it lives on the account, otherwise on this device.
import { $, S, acts, api, busy, byId, calm, esc, forms, hasSize, left, load, media, money, nav, price, save, say, tint } from './core.js';
import { duckIn } from './art.js';
import { dayKey } from './price.js';
import { photoFor } from './rules.js';
import { SHOWS, STAGES, WEAR, canWear, seenBy, stageOf, stateIn } from './shows.js';
import { kidNow } from './kids.js';
import { sizeFor, st } from './shop.js';

const NEW = { name: '', fed: 0, last: '', wear: 'plain' };
let local = { ...NEW, ...load('pet', {}) }, naming = false, bite = 0;
const pet = () => S.me ? S.pet || NEW : local;
const state = () => stateIn(S.settings, 'pet', dayKey());
export async function joinPet() { // like saved products: what was raised here moves into the account
  if (!S.me || !local.fed || state() !== 'run') return;
  try { S.pet = (await api('POST', 'pet/join', local)).pet; save('pet', local = { ...NEW }); } catch { /* tried again on the next visit */ }
}

/* Hats are drawn for a head whose middle is x 100 and whose top is y -72, and moved onto the duck. The Noel, party and Tết looks are pictures of their own. */
const HATS = {
  no: '<path d="M100 -88Q70 -112 66 -92Q62 -68 100 -82Q138 -68 134 -92Q130 -112 100 -88Z" fill="#ff5d7a"/><circle cx="100" cy="-86" r="9" fill="#d93a59"/>',
  mu: '<ellipse cx="100" cy="-72" rx="74" ry="14" fill="#f2c65a"/><path d="M60 -74Q60 -118 100 -118Q140 -118 140 -74Q100 -62 60 -74Z" fill="#ffdb7d"/><path d="M60 -84Q100 -72 140 -84V-74Q100 -62 60 -74Z" fill="#d9301a"/>',
  nonla: '<path d="M22 -62Q60 -92 100 -128Q140 -92 178 -62Q100 -44 22 -62Z" fill="#f4deaa"/><path d="M42 -70Q100 -56 158 -70M62 -87Q100 -76 138 -87M80 -106Q100 -99 120 -106M100 -128V-54M100 -128L64 -57M100 -128L136 -57" fill="none" stroke="#d3b26c" stroke-width="2"/><path d="M22 -62Q100 -44 178 -62" fill="none" stroke="#b98f45" stroke-width="4" stroke-linecap="round"/>',
  mien: '<path d="M64 -72L58 -112L82 -94L100 -122L118 -94L142 -112L136 -72Q100 -62 64 -72Z" fill="#ffd43b"/><g fill="#d9301a"><circle cx="100" cy="-82" r="5"/><circle cx="78" cy="-83" r="4"/><circle cx="122" cy="-83" r="4"/></g>'
};
const GLASSES = '<g transform="rotate(-6 140 70)"><rect x="110" y="58" width="31" height="25" rx="10" fill="#17224d"/><rect x="145" y="58" width="23" height="25" rx="9" fill="#17224d"/><path d="M141 67h5M110 66l-26 -3" stroke="#17224d" stroke-width="4" stroke-linecap="round"/><path d="M116 65l7 -3M150 65l5 -2" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>';
const FULL = ['noel', 'moi', 'tet'];
const extra = w => w === 'kinh' ? GLASSES : HATS[w] ? `<g transform="translate(36 91) scale(.8)">${HATS[w]}</g>` : '';
const shell = '<g><path d="M82 40Q86 2 116 2Q148 2 152 40L142 32L132 42L120 32L108 42L96 32Z" fill="#fff6df" stroke="#e6d3a5" stroke-width="2" stroke-linejoin="round"/><circle cx="104" cy="18" r="4" fill="#ffd9a0"/><circle cx="128" cy="14" r="3" fill="#ffd9a0"/></g>';
const egg = '<g class="egg"><ellipse cx="100" cy="206" rx="78" ry="13" fill="#c98b3f"/><path d="M100 30C62 30 40 98 40 138C40 180 66 204 100 204C134 204 160 180 160 138C160 98 138 30 100 30Z" fill="#fff6df" stroke="#e6d3a5" stroke-width="3"/><g fill="#ffd9a0"><circle cx="78" cy="96" r="9"/><circle cx="126" cy="120" r="12"/><circle cx="86" cy="154" r="8"/><circle cx="112" cy="70" r="6"/></g><path d="M22 206Q30 186 56 196Q100 214 144 196Q170 186 178 206Q176 226 100 226Q24 226 22 206Z" fill="#e3ab63"/><path d="M34 208q18 8 34 4M80 216q22 4 42 0M136 210q16 0 28 -6" stroke="#c98b3f" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
const drawPet = (p, asleep) => p.fed ? `<svg class="duck ${asleep ? 'happy' : ''}" viewBox="0 -22 200 236" aria-hidden="true">${duckIn(FULL.includes(p.wear) ? p.wear : 'plain').replace('</g>', (p.fed === 1 && p.wear === 'plain' ? shell : extra(p.wear)) + '</g>')}</svg>` : `<svg viewBox="0 0 200 230" aria-hidden="true">${egg}</svg>`;
const thumb = id => FULL.includes(id) || id === 'plain' ? `<svg class="duck still" viewBox="70 -16 100 100" aria-hidden="true"><image href="/duck/${id}.webp" x="15" y="-15.700" width="178" height="226"/></svg>` : id === 'kinh' ? `<svg viewBox="76 40 100 60" aria-hidden="true">${GLASSES}</svg>` : `<svg viewBox="16 -132 168 90" aria-hidden="true">${HATS[id]}</svg>`;

const FOODS = { bap: ['Bắp', '<path d="M12 40Q4 22 18 10Q34 14 34 34Q30 48 20 50Z" fill="#59ab63"/><path d="M36 40Q44 22 30 10" fill="none"/><path d="M24 4Q38 10 36 30Q34 46 24 50Q14 46 12 30Q10 10 24 4Z" fill="#ffd43b"/><path d="M18 12v32M24 8v40M30 12v32M13 20h22M12 28h24M14 36h20" stroke="#e8a91c" stroke-width="2"/><path d="M8 30Q10 48 24 52Q38 48 40 30Q30 36 24 50Q18 36 8 30Z" fill="#59ab63"/>'],
  dua: ['Dưa hấu', '<path d="M4 18Q24 60 44 18Z" fill="#2f8650"/><path d="M8 18Q24 52 40 18Z" fill="#fff6df"/><path d="M10 18Q24 47 38 18Z" fill="#ff5d5d"/><g fill="#17224d"><circle cx="19" cy="24" r="1.800"/><circle cx="28" cy="25" r="1.800"/><circle cx="24" cy="32" r="1.800"/></g>'],
  rau: ['Rau xanh', '<path d="M24 52Q4 40 8 20Q14 4 24 8Q34 4 40 20Q44 40 24 52Z" fill="#7cc36a"/><path d="M24 50V16M24 30l-9 -8M24 30l9 -8M24 40l-10 -7M24 40l10 -7" stroke="#fff6df" stroke-width="2.500" fill="none" stroke-linecap="round"/>'] };
const food = k => `<svg viewBox="0 0 48 56" aria-hidden="true">${FOODS[k][1]}</svg>`;
// After a meal the duck shows one product that fits the child, a different one each day.
function found() {
  const z = sizeFor(st.height), who = kidNow()?.who, list = S.items.filter(i => hasSize(i, z) && (!who || !i.kid || i.kid === who)); if (!list.length) return '';
  const i = list[Math.floor(Date.parse(dayKey()) / 864e5) % list.length], c = i.colors.find(c => left(i, c, z) > 0);
  return `<a class="petFound" href="/sp/${i.id}?mau=${c}&size=${z}"><span class="thumb" style="background:${tint(i, c)}"><img class="garment" src="${media(i.photos[photoFor(i, c)])}" alt=""></span><span><small>Hôm nay vịt thích món này</small><b>${esc(i.name)}</b><em>${money(price(i))}</em></span></a>`;
}
function inside() {
  const p = pet(), rest = state() === 'rest', full = p.last >= dayKey(), next = WEAR.find(([, , n]) => n > p.fed), before = WEAR.findLast(([, , n]) => n <= p.fed)?.[2] || 0, [, stage, size] = stageOf(p.fed), name = p.name || (p.fed ? 'Vịt của bé' : 'Quả trứng của bé');
  const line = rest ? SHOWS.pet.name + ' đang tạm nghỉ. Vịt ngủ chờ, đồ của vịt vẫn còn nguyên.' : !p.fed ? 'Có gì đó cựa quậy trong trứng. Cho ăn lần đầu để trứng nở nhé.' : full ? 'Vịt no rồi. Mai ghé cho ăn tiếp nhé.' : 'Hôm nay bé cho vịt ăn gì?';
  return `<div class="petYard"><button data-act="petPat" style="--big:${size}" aria-label="${p.fed ? 'Vuốt ve vịt' : 'Chạm vào trứng'}">${drawPet(p, rest)}</button><span class="petFx" aria-hidden="true"></span></div>
    <div class="petSay">${naming ? `<form id="petForm" class="petName" novalidate><input name="name" maxlength="14" autocomplete="off" aria-label="Tên của vịt" placeholder="Đặt tên cho vịt" value="${esc(p.name)}"><button class="btn">Lưu</button></form>` : `<h2>${esc(name)}</h2>`}
      <p class="petStage">${stage}${p.fed ? `, đã ăn ${p.fed} ngày` : ''}${p.fed && !rest && !naming ? ' <button class="plainBtn" data-act="petName">Đổi tên</button>' : ''}</p><p aria-live="polite">${line}</p>
      ${rest || full ? '' : `<div class="petFoods" role="group" aria-label="Cho vịt ăn">${Object.entries(FOODS).map(([k, [n]]) => `<button data-act="petFeed" data-v="${k}">${food(k)}<b>${n}</b></button>`).join('')}</div>`}
      ${full && !rest ? found() : ''}
      ${next && p.fed && !rest ? `<div class="petNext"><span>Ăn thêm ${next[2] - p.fed} ngày nữa là có <b>${next[1]}</b></span><i><i style="width:${Math.max(6, (p.fed - before) / (next[2] - before) * 100)}%"></i></i></div>` : ''}
      ${p.fed ? `<div class="petWear" role="group" aria-label="Đồ của vịt">${WEAR.map(([k, n, need]) => { const ok = p.fed >= need; return `<button data-act="petWear" data-v="${k}" aria-pressed="${p.wear === k}" ${ok && !rest ? '' : 'disabled'} aria-label="${n}${ok ? '' : `, mở khi vịt ăn ${need} ngày`}">${thumb(k)}<small>${ok ? n : `${need} ngày`}</small></button>`; }).join('')}</div>` : ''}
      ${S.me || rest || !p.fed ? '' : '<small>Vịt đang ở trên máy này. <a href="/tai-khoan?ve=/">Đăng nhập</a> để nuôi tiếp ở máy khác.</small>'}</div>`;
}
export const petBand = () => seenBy(state()) ? `<section class="petBand" id="vit" aria-label="${SHOWS.pet.name}">${inside()}</section>` : '';
const draw = focus => { const box = $('#vit'); if (!box) return; const at = $('.petWear')?.scrollLeft; box.innerHTML = inside(); if (at) $('.petWear').scrollLeft = at; if (focus) $(focus, box)?.focus({ preventScroll: true }); };
const jump = () => { if (!calm.matches) $('.petYard svg')?.animate([{ transform: 'none' }, { transform: 'translateY(-12%) scale(.97,1.04)', offset: .35 }, { transform: 'scale(1.06,.93)', offset: .78 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); };
const heart = '<svg viewBox="0 0 24 24"><path d="M12 21C5 16 2 12.500 2 8.500A5 5 0 0112 6.500 5 5 0 0122 8.500C22 12.500 19 16 12 21z" fill="#ff5d7a"/></svg>';
function shower(art, n) { const box = $('.petFx'); if (!box || calm.matches) return; const mine = ++bite; box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${26 + (i * 37) % 50}%;animation-delay:${i * .09}s">${art}</i>`).join(''); setTimeout(() => { if (mine === bite) box.innerHTML = ''; }, 1700); }
async function change(path, data, here) { // the same change on the account or on this device
  if (S.me) S.pet = (await api('POST', path, data)).pet; else save('pet', local = { ...local, ...here });
}
Object.assign(acts, {
  petFeed: b => busy(b, async () => {
    const was = pet().fed, k = b.dataset.v, before = stageOf(was)[1];
    try { await change('pet/feed', undefined, { fed: was + 1, last: dayKey() }); } catch (e) { if (e.data?.pet) S.pet = e.data.pet; draw(); throw e; }
    const now = pet().fed, got = WEAR.find(([, , n]) => n === now && n > 1); draw('[data-act=petPat]'); shower(food(k), 6); jump();
    say(!was ? 'Trứng nở rồi, vịt con chào bé' : got ? `Vịt được tặng ${got[1]}` : before !== stageOf(now)[1] ? `Vịt lớn thêm rồi, thành ${stageOf(now)[1].toLowerCase()}` : 'Vịt ăn ngon lắm');
  }),
  petPat: () => { jump(); if (pet().fed) shower(heart, 4); },
  petWear: b => busy(b, async () => { const wear = b.dataset.v; if (!canWear(wear, pet().fed)) return; await change('pet', { wear }, { wear }); draw(`[data-act=petWear][data-v=${wear}]`); jump(); }),
  petName: () => { naming = true; draw('input'); }
});
forms.petForm = (f, b) => busy(b, async () => { const name = f.elements.name.value.trim().slice(0, 14); await change('pet', { name }, { name }); naming = false; draw('[data-act=petName]'); });
