// Once a day: files nobody uses any more. A month's grace, because half-written posts live only in the seller's browser.
import { DAY } from '../public/rules.js';
// Every place a file can be named. A new one must be added here, or its files are deleted after a month.
const USED = ['SELECT j.value FROM items, json_each(items.photos) j', 'SELECT video FROM items', 'SELECT photo FROM order_lines', 'SELECT j.value FROM shops, json_each(shops.docs) j',
  'SELECT j.value FROM returns, json_each(returns.photos) j', 'SELECT j.value FROM reviews, json_each(reviews.photos) j', 'SELECT photo FROM messages'];
export async function sweep(env, now = Date.now()) {
  const { results } = await env.DB.prepare(`SELECT key FROM media WHERE created < ? ${USED.map(q => `AND key NOT IN (${q})`).join(' ')} LIMIT 500`).bind(now - 30 * DAY).all(), list = results.map(r => r.key);
  if (list.length) { await env.MEDIA.delete(list); await env.DB.prepare('DELETE FROM media WHERE key IN (SELECT value FROM json_each(?))').bind(JSON.stringify(list)).run(); }
  await env.DB.prepare('DELETE FROM notices WHERE created < ?').bind(now - 60 * DAY).run();
}
