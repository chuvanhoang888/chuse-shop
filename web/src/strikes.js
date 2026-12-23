import { uid } from './lib.js';
import { tellShop } from './notify.js';
import { DAY, STRIKES } from '../public/rules.js';
export async function strike(env, shop, points, why) {
  if (shop === 'chuse') return;
  const id = uid(); await env.DB.prepare('INSERT INTO strikes (id, shop_id, points, why, created) VALUES (?, ?, ?, ?, ?)').bind(id, shop, points, why, Date.now()).run();
  await tellShop(env, shop, 'strike:' + id, `Shop bị ${points} điểm phạt: ${why}`, '');
}
export const strikesOf = async (env, shop) => (await env.DB.prepare('SELECT points, why, created FROM strikes WHERE shop_id = ? AND created > ? ORDER BY created DESC').bind(shop, Date.now() - STRIKES.days * DAY).all()).results;
