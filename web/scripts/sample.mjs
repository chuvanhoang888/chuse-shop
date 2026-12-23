// Fills the LOCAL database with drawn goods so the pages have something to show. Never touches the live site.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { DRAWN, PALETTE, drawn } from '../public/art.js';
import { NO_PROMOS, dayKey } from '../public/price.js';
const W = 'node_modules/wrangler/bin/wrangler.js', tmp = '.wrangler/sample';
const run = (...a) => { const r = spawnSync(process.execPath, [W, ...a, '--local'], { encoding: 'utf8' }); if (r.status) { console.error(r.stderr || r.stdout); process.exit(1); } };
const GOODS = [['Áo thun mèo', 'Áo', 119000, 'Cotton co giãn nhẹ, cổ bo mềm.'], ['Váy cổ sen', 'Váy', 189000, 'Vải thô mềm, tay phồng.'], ['Quần yếm bò', 'Đồ bộ', 229000, 'Dây yếm chỉnh được hai nấc.'], ['Áo khoác mưa', 'Áo', 249000, 'Chống mưa nhẹ, có mũ.'], ['Áo len sọc', 'Áo', 199000, 'Len mịn, không ngứa.'], ['Đồ ngủ trăng sao', 'Đồ ngủ', 159000, 'Vải mỏng, mát.']];
mkdirSync(tmp, { recursive: true });
const q = s => `'${String(s).replaceAll("'", "''")}'`, sql = [];
GOODS.forEach(([name, cat, price, note], i) => {
  const id = `sample${i + 1}`, c = DRAWN[i][1], file = `${tmp}/${id}.svg`, key = `photo/${id}.svg`;
  writeFileSync(file, drawn(DRAWN[i]).replace(/<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -12 240 240" width="800" height="800"><rect x="-20" y="-12" width="240" height="240" fill="${PALETTE[c][3]}"/>`));
  run('r2', 'object', 'put', `chuse-shop-media/${key}`, '--file', file, '--content-type', 'image/svg+xml');
  sql.push(`INSERT OR REPLACE INTO items (id, shop_id, name, price, cat, own, note, fabric, wash, colors, photos, video, status, created) VALUES (${[id, 'chuse', name, price, cat, '', note, '100% cotton', 'Giặt máy nước lạnh', JSON.stringify([c]), JSON.stringify([key]), '', 'live', Date.now() - i * 1000].map(q).join(', ')});`);
  [90, 100, 110, 120].forEach((z, k) => sql.push(`INSERT OR REPLACE INTO stock (item_id, color, size, n) VALUES ('${id}', ${c}, ${z}, ${(i * 3 + k * 5) % 9});`));
});
const promos = { ...NO_PROMOS, sale: { on: true, off: 30, till: dayKey(5), items: ['sample2', 'sample4'] }, combo: { on: true, two: 5, three: 10 }, ship: { on: true, min: 299000 } };
sql.push(`UPDATE shops SET promos = ${q(JSON.stringify(promos))} WHERE id = 'chuse';`);
writeFileSync(`${tmp}/sample.sql`, sql.join('\n')); run('d1', 'execute', 'DB', '--yes', '--file', `${tmp}/sample.sql`); rmSync(tmp, { recursive: true });
console.log('Đã thêm 6 món mẫu vào máy này.');
