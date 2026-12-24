// The children of this family, kept on this phone only: a nickname, an animal, a height. Tapping one fits the whole shop to that child.
import { $, acts, closeBtn, esc, field, flag, forms, load, nav, save, say, sheet } from './core.js';
import { KID } from './find.js';
import { petHead } from './play.js';
import { st } from './shop.js';

const PETS = { gau: 'Gấu', tho: 'Thỏ', meo: 'Mèo' }, MOST = 5;
const read = () => { const l = load('kids', []); return Array.isArray(l) ? l.filter(k => k && typeof k.id === 'string' && typeof k.name === 'string' && k.h >= 75 && k.h <= 134 && Object.hasOwn(PETS, k.pet)).slice(0, MOST) : []; };
let kids = read(), now = load('kid', ''), editing = null;
export const kidsAll = () => kids;
export const growRate = h => h < 85 ? 10 : 6; // cm a year, roughly
export const kidNow = () => kids.find(k => k.id === now) || null;
export const growKey = () => kidNow() ? 'grow.' + now : 'grow';
export const kidTall = h => { const k = kidNow(); if (k) { k.h = h; k.at = Date.now(); save('kids', kids); } }; // the ruler moves the child it is set to
export const kidsRow = () => `<div class="kidsRow" role="group" aria-label="Bé nhà mình">${kids.map(k => `<button data-act="kid" data-id="${k.id}" aria-pressed="${k.id === now}">${petHead(k.pet)}<span><b>${esc(k.name)}</b>${k.h} cm</span></button>`).join('')}${kidNow() ? `<button class="plainBtn" data-act="editKid" data-id="${now}">Sửa</button>` : ''}${kids.length < MOST ? `<button class="plainBtn" data-act="editKid" data-id="">${kids.length ? 'Thêm bé' : 'Lưu bé nhà mình'}</button>` : ''}</div>`;
function wear(k) { now = k?.id || ''; save('kid', now); if (k) { st.height = k.h; save('height', k.h); } st.kid = k?.who || ''; st.choice = null; nav.draw(); }
{ const k = kidNow(); if (k) queueMicrotask(() => { st.height = k.h; st.kid = k.who || ''; }); }
Object.assign(acts, {
  kid: b => { wear(b.dataset.id === now ? null : kids.find(k => k.id === b.dataset.id)); $(`[data-act=kid][data-id="${b.dataset.id}"]`)?.focus({ preventScroll: true }); },
  editKid: b => { editing = kids.find(k => k.id === b.dataset.id) || null; const k = editing || { name: '', pet: ['gau', 'tho', 'meo'][kids.length % 3], h: st.height, who: '' };
    sheet.className = 'sheet'; sheet.innerHTML = closeBtn + `<form id="kidForm" class="stack" novalidate><h2>${editing ? 'Sửa thông tin bé' : 'Bé nhà mình'}</h2>${field('kname', 'Gọi bé là', `<input id="f-kname" name="name" maxlength="14" autocomplete="off" placeholder="Na, Bi, Sóc" value="${esc(k.name)}">`)}
      <fieldset class="pets"><legend>Bạn thú của bé</legend>${Object.entries(PETS).map(([p, n]) => `<label><input type="radio" name="pet" value="${p}" ${p === k.pet ? 'checked' : ''}>${petHead(p)}<span>${n}</span></label>`).join('')}</fieldset>
      ${field('kh', 'Chiều cao', `<span class="unit"><input id="f-kh" name="h" inputmode="numeric" value="${k.h}"><i>cm</i></span>`)}
      <fieldset class="pets who"><legend>Xem đồ cho</legend>${[['', 'Cả hai'], ...Object.entries(KID)].map(([v, n]) => `<label><input type="radio" name="who" value="${v}" ${v === (k.who || '') ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      <small>Chỉ lưu trên máy này, Chuse không nhận được.</small><div class="sendRow"><button class="btn">Lưu</button>${editing ? '<button type="button" class="pill" data-act="dropKid">Xóa bé này</button>' : ''}</div></form>`; if (!sheet.open) sheet.showModal(); },
  dropKid: b => { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Xóa thật?'; return; } const id = editing.id; kids = kids.filter(k => k.id !== id); save('kids', kids); try { localStorage.removeItem('chuse.grow.' + id); } catch { /* private mode */ } sheet.close(); wear(kids[0]); say('Đã xóa'); }
});
forms.kidForm = f => { const v = Object.fromEntries(new FormData(f)), name = v.name.trim(), h = +v.h;
  if (flag({ kname: !name && 'Ghi tên gọi ở nhà của bé.', kh: !(Number.isInteger(h) && h >= 75 && h <= 134) && 'Từ 75 đến 134 cm.' })) return;
  const k = editing || { id: Math.random().toString(36).slice(2, 10) }, first = !editing && !kids.length; Object.assign(k, { name, h, at: Date.now(), pet: v.pet, who: v.who }); if (!editing) kids.push(k); save('kids', kids);
  if (first && load('grow', []).length) save('grow.' + k.id, load('grow', [])); // heights kept before the child had a name
  sheet.close(); wear(k); say(`Đã chọn đồ theo ${name}`); };
