// The duck a buyer raises, and the gift in the month a child was born.
import { Fail, bad, body, json, settings, text, uid, whole } from './lib.js';
import { wallet } from './orders.js';
import { tell } from './notify.js';
import { dayKey, money } from '../public/price.js';
import { GUEST_FED, canWear, fullShows, seenBy, stateIn } from '../public/shows.js';

const NAME = 14, DAY_KEY = /^\d{4}-\d\d-\d\d$/, giftKey = () => 'sn' + dayKey().slice(0, 4);
export const petOf = async (env, me) => await env.DB.prepare('SELECT name, fed, last, wear FROM pets WHERE user_id = ?').bind(me.id).first() || { name: '', fed: 0, last: '', wear: 'plain' };
export async function birthOf(env, me) {
  const r = await env.DB.prepare("SELECT (SELECT month FROM births WHERE user_id = ?1) AS month, EXISTS (SELECT 1 FROM vouchers WHERE user_id = ?1 AND day = ?2) AS given").bind(me.id, giftKey()).first();
  return { month: r.month || 0, given: !!r.given };
}
// What boot sends. The birth month always goes along, so a parent can erase it while the programme is hidden.
export const keepOf = async (env, me, conf) => { const on = k => me && seenBy(stateIn(conf, k, dayKey())); const [pet, birth] = await Promise.all([on('pet') ? petOf(env, me) : null, me ? birthOf(env, me) : null]); return { pet, birth }; };
async function running(env, k, sorry) { const conf = await settings(env); if (stateIn(conf, k, dayKey()) !== 'run') throw new Fail(409, sorry); return fullShows(conf.shows)[k]; }

export async function feed(env, me) {
  await running(env, 'pet', 'Vịt đang ngủ. Chuse tạm dừng chương trình này.');
  const r = await env.DB.prepare('INSERT INTO pets (user_id, fed, last) VALUES (?1, 1, ?2) ON CONFLICT (user_id) DO UPDATE SET fed = fed + 1, last = excluded.last WHERE last < excluded.last').bind(me.id, dayKey()).run();
  if (!r.meta.changes) throw new Fail(409, 'Hôm nay vịt no rồi. Mai cho ăn tiếp nhé.', { pet: await petOf(env, me) });
  return json({ pet: await petOf(env, me) });
}
export async function savePet(request, env, me) {
  await running(env, 'pet', 'Vịt đang ngủ. Chuse tạm dừng chương trình này.');
  const b = await body(request), p = await petOf(env, me), name = 'name' in b ? text(b.name, NAME) : p.name, wear = 'wear' in b ? String(b.wear) : p.wear;
  if (wear !== p.wear && !canWear(wear, p.fed)) throw bad('Món này chưa mở. Cho vịt ăn thêm nhé.');
  await env.DB.prepare('INSERT INTO pets (user_id, name, wear) VALUES (?1, ?2, ?3) ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, wear = excluded.wear').bind(me.id, name, wear).run();
  return json({ pet: await petOf(env, me) });
}
// A duck raised before signing in moves into the account. It wins nothing worth money, so the count from the phone is trusted up to a limit.
export async function joinPet(request, env, me) {
  await running(env, 'pet', 'Chương trình đang tạm dừng.');
  const b = await body(request), fed = whole(b.fed, 0, 1e6, 'Vịt này chưa đúng.'), last = DAY_KEY.test(b.last) && b.last <= dayKey() ? b.last : '';
  await env.DB.prepare("INSERT INTO pets (user_id, name, fed, last) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (user_id) DO UPDATE SET fed = MAX(fed, excluded.fed), last = MAX(last, excluded.last), name = CASE name WHEN '' THEN excluded.name ELSE name END").bind(me.id, text(b.name, NAME), Math.min(fed, GUEST_FED), last).run();
  return json({ pet: await petOf(env, me) });
}

export async function saveBirth(request, env, me) { // 0 forgets the month, and that works while the programme is off
  const month = whole((await body(request)).month, 0, 12, 'Chọn tháng sinh của bé.');
  if (!month) await env.DB.prepare('DELETE FROM births WHERE user_id = ?').bind(me.id).run();
  else { await running(env, 'birth', 'Quà sinh nhật đang tạm dừng.'); await env.DB.prepare('INSERT INTO births (user_id, month) VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET month = excluded.month').bind(me.id, month).run(); }
  return json({ birth: await birthOf(env, me) });
}
export async function takeGift(env, me) {
  const show = await running(env, 'birth', 'Quà sinh nhật đang tạm dừng.'), b = await birthOf(env, me);
  if (b.month !== +dayKey().slice(5, 7)) throw new Fail(409, b.month ? `Quà mở vào tháng ${b.month}. Tới lúc đó ghé nhận nhé.` : 'Chọn tháng sinh của bé trước nhé.');
  const r = await env.DB.prepare("INSERT INTO vouchers (id, user_id, day, run, value, till, kind, min) VALUES (?, ?, ?, 0, ?, ?, 'gift', ?) ON CONFLICT (user_id, day) DO NOTHING").bind(uid(), me.id, giftKey(), show.value, dayKey(30), show.min).run();
  if (!r.meta.changes) throw new Fail(409, 'Năm nay bạn nhận quà này rồi.');
  return json({ value: show.value, birth: await birthOf(env, me), wallet: await wallet(env, me) });
}
// Once a day in the morning: parents whose child has a birthday this month hear about the gift, one time a year.
export async function tellBirths(env) {
  const conf = await settings(env); if (stateIn(conf, 'birth', dayKey()) !== 'run') return;
  const [year, month] = dayKey().split('-').map(Number), { results } = await env.DB.prepare('SELECT user_id FROM births b WHERE month = ?1 AND told < ?2 AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.user_id = b.user_id AND v.day = ?3) LIMIT 200').bind(month, year, giftKey()).all();
  if (!results.length) return; const ids = results.map(r => r.user_id);
  await env.DB.prepare('UPDATE births SET told = ? WHERE user_id IN (SELECT value FROM json_each(?))').bind(year, JSON.stringify(ids)).run();
  await tell(env, ids, 'birth', `Tháng sinh nhật bé, Chuse tặng voucher ${money(fullShows(conf.shows).birth.value)}`, '/tai-khoan/voucher');
}
export const showStats = env => env.DB.prepare("SELECT (SELECT COUNT(*) FROM pets WHERE fed > 0) AS pets, (SELECT COUNT(*) FROM pets WHERE last = ?1) AS fedToday, (SELECT COUNT(*) FROM births) AS births, (SELECT COUNT(*) FROM vouchers WHERE kind = 'gift') AS gifts, (SELECT COUNT(*) FROM orders o JOIN vouchers v ON v.id = o.voucher_id WHERE v.kind = 'gift') AS used").bind(dayKey()).first();
