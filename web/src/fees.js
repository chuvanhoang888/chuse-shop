// What each shop owes Chuse by month, and what it has handed over. A month closes when it ends, in Viet Nam time.
import { Fail, bad, body, json, uid } from './lib.js';
import { tellShop } from './notify.js';
import { dayKey } from '../public/price.js';
const OWED = "SELECT o.shop_id AS shop, strftime('%Y-%m', o.updated / 1000 + 25200, 'unixepoch') AS month, SUM(o.fee) AS fee FROM orders o WHERE o.state = 'done' AND o.shop_id != 'chuse' GROUP BY 1, 2";
export async function feeRows(env, shop) {
  const [a, b] = await env.DB.batch([env.DB.prepare(OWED), env.DB.prepare('SELECT shop_id AS shop, month, SUM(amount) AS paid FROM fee_paid GROUP BY 1, 2')]), rows = {};
  for (const r of [...a.results, ...b.results]) if (!shop || r.shop === shop) Object.assign(rows[r.shop + r.month] ??= { fee: 0, paid: 0 }, r);
  return Object.values(rows).map(r => ({ ...r, open: r.month >= dayKey().slice(0, 7) })).sort((x, y) => y.month.localeCompare(x.month));
}
export async function markPaid(request, env) {
  const b = await body(request), r = (await feeRows(env, String(b.shop))).find(r => r.month === b.month); if (!r) throw new Fail(404, 'Không tìm thấy kỳ phí này.');
  if (r.open) throw bad('Tháng này chưa hết, phí còn thay đổi.');
  const due = r.fee - r.paid; if (due <= 0 || b.amount !== due) throw new Fail(409, 'Số phí vừa thay đổi. Tải lại nhé.');
  await env.DB.prepare('INSERT INTO fee_paid (id, shop_id, month, amount, created) VALUES (?, ?, ?, ?, ?)').bind(uid(), r.shop, r.month, due, Date.now()).run();
  await tellShop(env, r.shop, 'fee:' + r.month, `Chuse đã nhận phí tháng ${r.month.split('-').reverse().join('/')}`, '/doanh-thu'); return json({ ok: true });
}
export async function unmarkPaid(env, shop, month) { await env.DB.prepare('DELETE FROM fee_paid WHERE shop_id = ? AND month = ?').bind(shop, month).run(); return json({ ok: true }); }
