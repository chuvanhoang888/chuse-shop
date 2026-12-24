import { strike, strikesOf } from './strikes.js';
import { tell, tellShop } from './notify.js';
import { feeRows } from './fees.js';
import { openReturns } from './after.js';
import { THEMES } from '../public/calendar.js';
import { DAY, STRIKES } from '../public/rules.js';
import { SHOWS, fullShows } from '../public/shows.js';
import { promoErr } from '../public/price.js';
import { showStats } from './keep.js';
import { Fail, bad, body, itemsOf, json, phone, settings, text, unpackShop, whole } from './lib.js';

export async function overview(env) {
  const [items, shops, n, reports] = await Promise.all([itemsOf(env, "i.shop_id != 'chuse' AND i.status IN ('wait', 'live', 'back')"),
    env.DB.prepare("SELECT s.*, (SELECT COUNT(*) FROM orders o WHERE o.shop_id = s.id) AS orders, (SELECT COALESCE(SUM(points), 0) FROM strikes k WHERE k.shop_id = s.id AND k.created > ?) AS points, (SELECT COALESCE(SUM(fee), 0) FROM orders o WHERE o.shop_id = s.id AND o.state = 'done') AS fees FROM shops s WHERE s.id != 'chuse' ORDER BY s.state = 'wait' DESC, s.created DESC").bind(Date.now() - STRIKES.days * DAY).all(), settings(env), env.DB.prepare('SELECT item_id, reason, note, created FROM reports WHERE open = 1 ORDER BY created DESC LIMIT 1000').all()]);
  return json({ fees: await feeRows(env), returns: await openReturns(env), stats: await showStats(env), items: items.map(i => ({ ...i, reports: reports.results.filter(r => r.item_id === i.id) })), shops: shops.results.map(unpackShop), settings: n });
}
export async function judgeItem(request, env, id) {
  const b = await body(request), ok = b.ok === true, reason = ok ? '' : text(b.reason, 200, 5, 'Ghi lý do để shop biết đường sửa.');
  const was = await env.DB.prepare('SELECT status, shop_id, name FROM items WHERE id = ?').bind(id).first();
  const [r] = await env.DB.batch([env.DB.prepare(`UPDATE items SET status = ?, reason = ?, checked = 1 WHERE id = ? AND shop_id != 'chuse' AND status IN (${ok ? "'wait', 'live'" : "'wait', 'live', 'off'"})`).bind(ok ? 'live' : 'back', reason, id),
    env.DB.prepare('UPDATE reports SET open = 0 WHERE item_id = ?').bind(id)]);
  if (!r.meta.changes) throw new Fail(409, 'Món này vừa đổi trạng thái. Tải lại nhé.');
  if (!ok || was.status === 'wait') await tellShop(env, was.shop_id, 'item:' + id, ok ? `Món “${was.name}” đã được bán` : `Món “${was.name}” cần sửa: ${reason}`, '');
  if (!ok && was.status !== 'wait') await strike(env, was.shop_id, STRIKES.take, `Món “${was.name}” bị gỡ: ${reason}`);
  return json({ status: ok ? 'live' : 'back', reason });
}
export async function judgeShop(request, env, id) {
  const b = await body(request), ok = b.ok === true, reason = ok ? '' : text(b.reason, 200, 5, 'Ghi lý do để shop biết đường sửa.');
  const s = await env.DB.prepare("SELECT state FROM shops WHERE id = ? AND id != 'chuse'").bind(id).first(); if (!s) throw new Fail(404, 'Không tìm thấy shop này.');
  const state = ok ? 'ok' : s.state === 'ok' ? 'locked' : 'back';
  await env.DB.prepare('UPDATE shops SET state = ?, reason = ? WHERE id = ?').bind(state, reason, id).run();
  await tellShop(env, id, 'shop', ok ? 'Shop đã được duyệt, hàng đang bán' : state === 'locked' ? `Shop bị khóa: ${reason}` : `Hồ sơ shop cần sửa: ${reason}`, '');
  return json({ state, reason });
}
export const shopStrikes = async (env, id) => json({ strikes: await strikesOf(env, id) });
export async function forgive(env, id) { await env.DB.prepare('DELETE FROM strikes WHERE shop_id = ?').bind(id).run(); return json({ ok: true }); }
export async function saveSettings(request, env) {
  const b = await body(request), next = {}, num = (v, max, m) => { if (typeof v !== 'number' || !(v >= 0 && v <= max)) throw bad(m); return v; };
  if ('fee' in b) next.fee = Math.round(num(b.fee, 30, 'Mức phí từ 0% đến 30%.') * 10) / 10;
  if ('ship' in b) next.ship = Math.round(num(b.ship, 500000, 'Phí ship từ 0đ đến 500.000đ.'));
  for (const k of ['openShops', 'daily']) if (k in b) next[k] = b[k] === true;
  if ('off' in b) next.off = (Array.isArray(b.off) ? b.off : []).filter(x => /^[a-z0-9]{1,20}$/.test(x) && x !== 'kids').slice(0, 50);
  if ('lines' in b) next.lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20).map(l => {
    if (!/^n[a-z0-9]{1,19}$/.test(l?.id) || !/^#[0-9a-f]{6}$/.test(l?.bg)) throw bad('Ngành hàng chưa đúng.');
    return { id: l.id, bg: l.bg, name: text(l.name, 20, 2, 'Tên ngành cần ít nhất 2 chữ cái.'), types: (Array.isArray(l.types) ? l.types : []).map(t => text(t, 30)).filter(Boolean).slice(0, 6) };
  });
  if ('theme' in b) { if (typeof b.theme !== 'string' || !Object.hasOwn(THEMES, b.theme)) throw bad('Chưa có giao diện này.'); next.theme = b.theme; }
  if ('shows' in b) { // only the programmes sent are changed
    next.shows = fullShows((await settings(env)).shows); const day = v => { if (v !== '' && (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)))) throw bad('Ngày chưa đúng.'); return v; };
    for (const [k, v] of Object.entries(b.shows && typeof b.shows === 'object' ? b.shows : {})) {
      if (!Object.hasOwn(SHOWS, k) || !v || typeof v !== 'object') throw bad('Không có chương trình này.'); const s = next.shows[k];
      if ('state' in v) { if (!['run', 'hide', SHOWS[k].rest && 'rest'].includes(v.state)) throw bad('Trạng thái chưa đúng.'); s.state = v.state; }
      for (const d of ['from', 'till']) if (d in v) s[d] = day(v[d]);
      if (s.from && s.till && s.till < s.from) throw bad('Ngày kết thúc phải sau ngày bắt đầu.');
      if (k === 'birth' && ('value' in v || 'min' in v)) { Object.assign(s, { value: whole(v.value ?? s.value, 1000, 500000, 'Quà từ 1.000đ đến 500.000đ.'), min: whole(v.min ?? s.min, 0, 1e8, 'Ghi đơn tối thiểu.') }); const wrong = promoErr.voucher(s); if (wrong) throw bad(wrong); }
    }
  }
  if ('phone' in b) next.phone = b.phone ? phone(b.phone) : ''; // the number buyers see on Chuse's own orders
  if ('phone' in next) await env.DB.prepare("UPDATE shops SET phone = ? WHERE id = 'chuse'").bind(next.phone).run();
  if ('bank' in b) next.bank = text(b.bank, 200); // where shops send the fee; only shops see it
  if ('owner' in b) next.owner = text(b.owner, 500); // who runs the site, on the policy page
  const was = (await settings(env)).fee, rows = Object.entries(next); if (rows.length) await env.DB.batch(rows.map(([k, v]) => env.DB.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').bind(k, JSON.stringify(v))));
  if ('fee' in next && next.fee !== was) await tell(env, (await env.DB.prepare("SELECT owner FROM shops WHERE owner IS NOT NULL AND state = 'ok'").all()).results.map(r => r.owner), 'rate', `Phí Chuse đổi từ ${was}% thành ${next.fee}%, tính cho đơn đặt từ bây giờ`, '/ban-hang/doanh-thu');
  return json({ settings: await settings(env) });
}
