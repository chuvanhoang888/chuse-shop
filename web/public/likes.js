// Saved products: on the account when signed in, otherwise on this device. Newest first.
import { S, $$, acts, api, load, save, say } from './core.js';
let local = load('liked', []);
export const likedIds = () => S.me ? S.likes : local;
export const isLiked = id => likedIds().includes(id);
const put = (id, on) => { const list = [...(on ? [id] : []), ...likedIds().filter(x => x !== id)]; if (S.me) S.likes = list; else save('liked', local = list); $$(`[data-act=like][data-id="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', on)); };
export async function like(id, on) {
  if (isLiked(id) === on) return; put(id, on);
  if (S.me) try { await api('POST', 'likes', { ids: [id], on }); } catch (e) { put(id, !on); say(e.message); }
}
export async function joinLikes() { // the device's list moves into the account, so the next person on it does not see it
  if (!S.me || !local.length) return;
  try { S.likes = (await api('POST', 'likes', { ids: local, on: true })).likes; save('liked', local = []); } catch { /* tried again on the next visit */ }
}
export const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M12 21C5 16 2 12.500 2 8.500A5 5 0 0112 6.500 5 5 0 0122 8.500C22 12.500 19 16 12 21z"/></svg>';
export const heartBtn = (i, name, c) => `<button class="heart ${c || ''}" data-act="like" data-id="${i.id}" aria-pressed="${isLiked(i.id)}" aria-label="Lưu ${name} vào yêu thích">${heart}</button>`;
acts.like = b => { const on = b.getAttribute('aria-pressed') !== 'true'; if (on && !b.closest('#feed')) say('Đã lưu vào Yêu thích'); return like(b.dataset.id, on); };
