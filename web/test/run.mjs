// Starts the real Worker on a throwaway database and walks through buying, selling and running the site.
import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { isLocal, photoFor } from '../public/rules.js';
import { plainCut } from '../public/cutout.js';
import { find, readQuery } from '../public/find.js';
import { allowSteps } from '../public/allow.js';
import { GUEST_FED, SHOWS, STAGES, WEAR, canWear, fullShows, stageOf, stateOf } from '../public/shows.js';
import { THEMES, ahead, feastOf, lookOf, plus, tetIn, vnToday } from '../public/calendar.js';

const DIR = '.wrangler/test', PORT = 8799, BASE = `http://localhost:${PORT}`, W = 'node_modules/wrangler/bin/wrangler.js';
rmSync(DIR, { recursive: true, force: true });
const run = (...a) => { const r = spawnSync(process.execPath, [W, ...a, '--persist-to', DIR], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr + r.stdout); return r.stdout; };
run('d1', 'migrations', 'apply', 'DB', '--local');
const server = spawn(process.execPath, [W, 'dev', '--port', PORT, '--persist-to', DIR, '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; server.stdout.on('data', d => log += d); server.stderr.on('data', d => log += d);

function person() {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const raw = body instanceof Uint8Array;
    const r = await fetch(BASE + path, { method, headers: { origin: BASE, cookie, ...(body && !raw ? { 'content-type': 'application/json' } : {}), ...headers }, body: raw ? body : body && JSON.stringify(body) });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const t = await r.text(); let data; try { data = JSON.parse(t); } catch { data = t; }
    return { status: r.status, data, headers: r.headers };
  };
}
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...Array(200).fill(7)]), mp4 = new Uint8Array([0, 0, 0, 24, ...Buffer.from('ftypisom'), ...Array(5000).fill(9)]);
let n = 0; const check = async (name, f) => { await f(); n++; console.log('ok  ' + name); };

try {
  for (let i = 0; ; i++) { try { await fetch(BASE + '/api/boot', { signal: AbortSignal.timeout(2000) }); break; } catch { if (i > 60) throw new Error('Worker chưa chạy\n' + log); await new Promise(r => setTimeout(r, 300)); } }
  const admin = person(), seller = person(), buyer = person(), guest = person(), other = person();
  const to = { name: 'Lan', phone: '0912345678', area: 'Huế', street: '12 Lê Lợi, phường 1' };
  const order = (lines, expected, more = {}) => ({ grp: randomUUID(), lines, expected, ...to, ...more });
  let A, S, photo, video;

  await check('đăng ký, đăng nhập, đăng xuất', async () => {
    assert.equal((await admin('POST', '/api/register', { phone: '0900000001', name: 'Chủ', password: 'short' })).status, 400);
    assert.equal((await admin('POST', '/api/register', { phone: '0900 000 001', name: 'Chủ', password: 'matkhau-dai' })).status, 200);
    assert.equal((await guest('POST', '/api/register', { phone: '+84900000001', name: 'Giả', password: 'matkhau-dai' })).status, 409);
    assert.equal((await admin('POST', '/api/logout')).status, 200);
    assert.equal((await admin('GET', '/api/boot')).data.me, null);
    assert.equal((await admin('POST', '/api/login', { phone: '0900000001', password: 'sai-mat-khau' })).status, 401);
    assert.equal((await admin('POST', '/api/login', { phone: '0900000001', password: 'matkhau-dai' })).status, 200);
    for (const [p, ph] of [[seller, '0900000002'], [buyer, '0900000003'], [other, '0900000004']]) assert.equal((await p('POST', '/api/register', { phone: ph, name: 'Người thử', password: 'matkhau-dai' })).status, 200);
  });
  await check('người thường không vào được quản trị', async () => {
    assert.equal((await seller('GET', '/api/admin')).status, 403); assert.equal((await guest('GET', '/api/admin')).status, 401);
    assert.equal((await seller('GET', '/api/mine?shop=chuse')).status, 403);
    assert.equal((await seller('POST', '/api/admin/settings', { fee: 0 })).status, 403);
    assert.equal((await seller('POST', '/api/logout', null, { origin: 'https://xau.example' })).status, 403);
    run('d1', 'execute', 'DB', '--local', '--command', "UPDATE users SET role = 'admin' WHERE phone = '0900000001'");
    assert.equal((await admin('GET', '/api/admin')).status, 200);
  });
  await check('tải ảnh và video, chặn file lạ', async () => {
    assert.equal((await guest('POST', '/api/media?kind=photo', png)).status, 401);
    assert.equal((await admin('POST', '/api/media?kind=photo', new Uint8Array(Buffer.from('<svg onload=alert(1)></svg>')))).status, 415);
    assert.equal((await admin('POST', '/api/media?kind=photo', mp4)).status, 415);
    assert.equal((await admin('POST', '/api/media?kind=photo', new Uint8Array(4000001))).status, 413);
    photo = (await admin('POST', '/api/media?kind=photo', png)).data.key; video = (await admin('POST', '/api/media?kind=video', mp4)).data.key;
    const whole = await fetch(`${BASE}/media/${video}`); assert.equal(whole.status, 200); assert.equal(whole.headers.get('content-type'), 'video/mp4'); assert.equal((await whole.arrayBuffer()).byteLength, mp4.length);
    const part = await fetch(`${BASE}/media/${video}`, { headers: { range: 'bytes=0-1' } }); assert.equal(part.status, 206); assert.equal(part.headers.get('content-range'), `bytes 0-1/${mp4.length}`); assert.equal((await part.arrayBuffer()).byteLength, 2);
  });
  const good = { name: 'Áo thun mèo', price: 100000, cat: 'Áo', colors: [0, 4], photos: [], ok: true, stock: { '0-100': 3, '4-100': 5 } };
  await check('Chuse đăng hàng, lên trang ngay', async () => {
    assert.equal((await admin('POST', '/api/items?shop=chuse', { ...good, photos: ['photo/bia.png'] })).status, 400);
    const r = await admin('POST', '/api/items?shop=chuse', { ...good, photos: [photo], video }); assert.equal(r.status, 200, JSON.stringify(r.data)); A = r.data.item;
    const b = (await guest('GET', '/api/boot')).data; assert.equal(b.items.length, 1); assert.equal(b.items[0].stock['0-100'], 3);
    const page = (await guest('GET', '/sp/' + A.id)).data; assert.match(page, /og:title" content="Áo thun mèo, 100.000đ"/); assert.match(page, /og:image" content="http/);
    assert.equal((await guest('GET', '/sp/khongco')).status, 404);
  });
  await check('tách nền', async () => {
    assert.equal((await guest('POST', '/api/cut?key=' + photo)).status, 401); const nosy = person(); await nosy('POST', '/api/register', { phone: '0977000111', name: 'Thử', password: 'thu-nghiem-1' });
    assert.equal((await nosy('POST', '/api/cut?key=' + photo)).status, 400, 'không tách ảnh của người khác'); assert.equal((await admin('POST', '/api/cut?key=' + video)).status, 400); assert.ok([200, 502].includes((await admin('POST', '/api/cut?key=' + photo)).status));
    const w = 120, scene = paint => { const p = new Uint8ClampedArray(w * w * 4); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) p.set([...paint(x, y), 255], (y * w + x) * 4); return p; }, shirt = (x, y) => x > 35 && x < 85 && y > 30 && y < 100, at = (a, x, y) => a[y * w + x];
    const a = plainCut(scene((x, y) => shirt(x, y) ? (x > 55 && x < 65 && y > 60 && y < 70 ? [240, 240, 240] : [200, 40, 40]) : [225 + x / 6, 225 + x / 6, 230 + (x * 7 + y * 13) % 5]), w, w);
    assert.equal(at(a, 60, 40), 255); assert.equal(at(a, 60, 65), 255, 'hình in trắng trên áo vẫn còn'); assert.equal(at(a, 5, 5), 0); assert.equal(at(a, 110, 60), 0);
    const grey = plainCut(scene((x, y) => { if (shirt(x, y)) return [185, 185, 185]; const far = Math.max(0, x - 84, 36 - x, y - 99, 31 - y), v = 240 - Math.max(0, 45 - far * 4); return [v, v, v]; }), w, w);
    assert.equal(at(grey, 60, 60), 255, 'áo xám trên nền trắng'); assert.equal(at(grey, 89, 60), 0, 'bóng mờ quanh áo được bỏ');
    assert.equal(plainCut(scene((x, y) => shirt(x, y) ? [200, 40, 40] : (x >> 3) + (y >> 3) & 1 ? [20, 90, 40] : [230, 200, 90]), w, w), null, 'nền rối thì báo không tách được'); assert.equal(plainCut(scene(() => [240, 240, 240]), w, w), null);
  });
  await check('trang chủ đổi theo dịp lễ', async () => {
    for (const [d, k] of [['2026-11-30', undefined], ['2026-12-24', 'noel'], ['2026-12-25', 'noel'], ['2026-12-26', 'moi'], ['2027-01-02', 'moi'], ['2027-01-03', 'sam'], ['2027-01-26', 'sam'], ['2027-01-27', 'tao'], ['2027-01-30', 'tao'], ['2027-01-31', 'tatnien'], ['2027-02-05', 'tatnien'], ['2027-02-06', 'tet'], ['2027-02-12', 'tet'], ['2027-02-13', undefined], ['2027-08-01', undefined], ['2028-01-19', 'tao'], ['2028-01-26', 'tet'], ['2031-01-20', undefined]]) assert.equal(feastOf(d)?.k, k, d);
    assert.deepEqual(ahead('2026-12-24').map(f => f.k + ' ' + f.day), ['noel 2026-12-24', 'moi 2027-01-01', 'tao 2027-01-30', 'tatnien 2027-02-05', 'tet 2027-02-06']); assert.deepEqual(ahead('2027-06-01'), []);
    assert.equal(lookOf('2026-12-24').early, undefined); assert.equal(lookOf('2026-12-24', 'noel').early, undefined); assert.equal(lookOf('2026-12-24', 'plain'), null);
    const soon = lookOf('2026-12-24', 'tet'); assert.deepEqual([soon.k, soon.day, soon.early], ['tet', '2027-02-06', true], 'chọn Tết sớm thì vẫn biết chưa tới Tết'); assert.equal(lookOf('2027-08-01', 'noel').day, '2027-12-24'); assert.equal(lookOf('2031-01-20', 'tet').k, 'tet'); assert.equal(lookOf('2026-12-24', 'constructor').k, 'noel');
    for (const theme of Object.keys(THEMES)) { assert.equal((await admin('POST', '/api/admin/settings', { theme })).status, 200); assert.equal((await guest('GET', '/api/boot')).data.settings.theme, theme); }
    for (const theme of ['la', 'constructor', '', 5, ['tet'], null]) assert.equal((await admin('POST', '/api/admin/settings', { theme })).status, 400); assert.equal((await seller('POST', '/api/admin/settings', { theme: 'tet' })).status, 403); await admin('POST', '/api/admin/settings', { theme: 'auto' });
    assert.equal(tetIn('2027-01-30').days, 7); assert.equal(plus('2026-12-31', 1), '2027-01-01'); assert.equal(vnToday(Date.parse('2026-12-24T18:00:00Z')), '2026-12-25');
    const lunar = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' }); /* 2027-02-06 is left out: that new moon falls minutes before midnight in China and this calendar puts it a day late */ for (const [d, want] of [['2027-01-30', '12/23'], ['2028-01-26', '1/1'], ['2028-01-19', '12/23']]) assert.equal(lunar.format(new Date(d + 'T12:00:00Z')).replace(/\/\d{4}$/, ''), want, d);
  });
  await check('tìm kiếm hiểu tuổi, màu, giá, bé trai bé gái', async () => {
    const it = (id, name, cat, price0, more = {}) => ({ id, name, cat, price0, note: '', fabric: '', own: '', kid: '', colors: [0], stock: { '0-90': 2, '0-100': 1 }, ...more });
    const goods = [it('mua', 'Áo khoác mưa', 'Áo', 174000, { colors: [2], stock: { '2-110': 3 } }), it('vay', 'Váy cổ sen', 'Váy', 132000, { kid: 'gai', colors: [4, 0], stock: { '4-90': 1, '0-100': 0 }, fabric: '100% cotton' }), it('len', 'Áo len sọc', 'Áo', 199000), it('ngu', 'Đồ ngủ trăng sao', 'Đồ ngủ', 159000, { colors: [5], stock: { '5-90': 0, '5-120': 2 } }), it('thun', 'Áo thun khủng long', 'Áo', 119000, { kid: 'trai', note: 'Mặc mùa hè mát.' })], tet = [it('dai', 'Áo dài gấm đỏ', 'Áo dài', 219000), it('tay', 'Áo thun dài tay', 'Áo', 99000), it('tay2', 'Áo dài tay cổ tròn', 'Áo', 99000)];
    for (const q of ['áo dài', 'ao dai', 'áo dài đỏ', 'áo dài tết', 'bé gái áo dài']) assert.deepEqual(find(tet, q).list.map(i => i.id), ['dai'], q); assert.deepEqual(find(tet, 'áo dài tay').list.map(i => i.id).sort(), ['tay', 'tay2']);
    const is = (q, want) => assert.deepEqual(find(goods, q).list.map(i => i.id).sort(), want.sort(), q);
    is('áo mưa', ['mua']); is('ao mua', ['mua']); is('khủng long', ['thun']); is('khung long', ['thun']); is('đầm', ['vay']); is('pijama', ['ngu']); is('cotton', ['vay']); is('trời lạnh', ['mua', 'len']);
    is('bé gái', ['mua', 'vay', 'len', 'ngu']); is('áo bé trai', ['mua', 'len', 'thun']); is('2 tuổi', ['vay', 'len', 'thun']); is('size 90', ['vay', 'len', 'thun']); is('bé cao 98cm', ['len', 'thun']); is('12kg', ['vay', 'len', 'thun']);
    is('màu đỏ', ['vay', 'len', 'thun']); is('mau do', ['vay', 'len', 'thun']); is('váy đỏ size 100', []); is('dưới 150k', ['vay', 'thun']); is('từ 150k đến 180k', ['mua', 'ngu']); is('100-140k', ['vay', 'thun']); is('váy bé gái 2 tuổi dưới 150.000đ', ['vay']);
    const near = find(goods, 'áo khoác siêu nhân'); assert.ok(near.near); assert.equal(near.list[0].id, 'mua'); assert.deepEqual(find(goods, 'xe đạp').list, []); assert.equal(find(goods, 'xe đạp').near, false); assert.deepEqual(find(goods, '((*').list.length, 0);
    assert.equal(readQuery('áo trái tim').kid, ''); assert.equal(readQuery('đồ bộ').colors, null);
    const b = { ...good, name: 'Váy hoa nhí', cat: 'Váy', photos: [photo] }, r = await admin('POST', '/api/items?shop=chuse', { ...b, kid: 'gai' }); assert.equal(r.data.item.kid, 'gai', JSON.stringify(r.data)); assert.equal((await admin('POST', '/api/items?shop=chuse', { ...b, id: r.data.item.id, cat: 'Áo dài' })).data.item.cat, 'Áo dài'); assert.equal((await admin('POST', '/api/items?shop=chuse', { ...b, id: r.data.item.id, kid: 'x' })).data.item.kid, ''); await admin('DELETE', `/api/items/${r.data.item.id}?shop=chuse`);
  });
  await check('chín ảnh, ảnh theo màu', async () => {
    const up = await Promise.all(Array.from({ length: 10 }, () => admin('POST', '/api/media?kind=photo', png).then(r => r.data.key))), [bia, do_, xanh] = up;
    const r = await admin('POST', '/api/items?shop=chuse', { ...good, name: 'Áo nhiều màu', photos: up, shades: { [do_]: 0, [xanh]: 4, [bia]: 7, [up[3]]: '4', [up[9]]: 0, la: 0 } }); assert.equal(r.status, 200, JSON.stringify(r.data));
    const i = r.data.item; assert.equal(i.photos.length, 9); assert.deepEqual(i.shades, { [do_]: 0, [xanh]: 4 }, 'chỉ giữ ảnh và màu có thật');
    assert.equal(photoFor(i, 4), 2); assert.equal(photoFor(i, 5), 0); assert.equal(photoFor({ photos: ['a', 'b'], shades: { a: 1 } }, 2), 1, 'màu chưa có ảnh thì lấy ảnh chung'); assert.equal(photoFor({ photos: ['a'], shades: { a: 1 } }, 2), 0);
    assert.ok((await guest('GET', `/sp/${i.id}?mau=4`)).data.includes(`/media/${xanh}"`)); assert.ok((await guest('GET', '/sp/' + i.id)).data.includes(`/media/${bia}"`));
    const o = await guest('POST', '/api/orders', { ...to, grp: crypto.randomUUID(), expected: 125000, lines: [{ id: i.id, color: 4, size: 100, n: 1 }] }); assert.equal(o.status, 200, JSON.stringify(o.data)); assert.equal(o.data.orders[0].lines[0].photo, xanh); assert.equal((await guest('POST', `/api/orders/${o.data.grp}/cancel`, { id: o.data.orders[0].id })).status, 200); run('d1', 'execute', 'DB', '--local', '--command', 'DELETE FROM attempts');
    const e = await admin('POST', '/api/items?shop=chuse', { ...good, id: i.id, name: 'Áo nhiều màu', photos: [bia, xanh], shades: null }); assert.deepEqual(e.data.item.shades, {}); assert.equal((await admin('DELETE', `/api/items/${i.id}?shop=chuse`)).status, 200);
  });
  await check('shop mới: đóng cửa đăng ký, giấy tờ riêng tư, duyệt', async () => {
    const form = { name: 'Tiệm Na', phone: '0900000002', type: 'person', area: 'Huế', street: '1 Trần Phú', docs: ['doc/chua-co.png'] };
    assert.equal((await seller('POST', '/api/media?kind=doc', png)).status, 403); assert.equal((await seller('POST', '/api/shop', form)).status, 403);
    assert.equal((await admin('POST', '/api/admin/settings', { openShops: true })).status, 200);
    const doc = (await seller('POST', '/api/media?kind=doc', png)).data.key; form.docs = [doc];
    assert.equal((await other('POST', '/api/shop', form)).status, 400, 'không dùng được giấy tờ của người khác');
    assert.equal((await seller('POST', '/api/shop', form)).status, 200);
    assert.equal((await guest('GET', '/media/' + doc)).status, 404); assert.equal((await other('GET', '/media/' + doc)).status, 404);
    assert.equal((await admin('GET', '/media/' + doc)).status, 200); assert.equal((await seller('GET', '/media/' + doc)).status, 200);
    const p = (await seller('POST', '/api/media?kind=photo', png)).data.key, r = await seller('POST', '/api/items', { ...good, name: 'Váy hoa nhí', cat: 'Váy', photos: [p], price: 200000 });
    S = r.data.item; assert.equal(S.status, 'live');
    const live = async () => (await guest('GET', '/api/boot')).data.items.some(i => i.id === S.id);
    assert.equal(await live(), false, 'shop chưa duyệt thì khách chưa thấy');
    const shop = (await admin('GET', '/api/admin')).data.shops[0];
    assert.equal((await admin('POST', '/api/admin/shops/' + shop.id, { ok: true })).status, 200); assert.equal(await live(), true);
    assert.equal((await admin('POST', '/api/admin/shops/' + shop.id, { reason: 'x' })).status, 400);
    assert.equal((await admin('POST', '/api/admin/shops/' + shop.id, { reason: 'Bán hàng nhái' })).data.state, 'locked'); assert.equal(await live(), false);
    assert.equal((await seller('PATCH', '/api/items/' + S.id, { price: 50000 })).status, 403);
    await admin('POST', '/api/admin/shops/' + shop.id, { ok: true });
    assert.equal((await other('PATCH', '/api/items/' + S.id, { price: 50000 })).status, 404);
  });
  await check('shop đã duyệt bán ngay, món đáng ngờ phải chờ', async () => {
    const mk = more => seller('POST', '/api/items', { ...good, photos: S.photos, price: 90000, ...more }).then(r => { assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data.item; }), judge = (i, b) => admin('POST', '/api/admin/items/' + i.id, b);
    const live = async i => (await guest('GET', '/api/boot')).data.items.some(x => x.id === i.id);
    const a = await mk({ name: 'Quần thun', note: 'Size 90 100 110 120 130, giá 90.000đ' }); assert.equal(a.status, 'live'); assert.equal(await live(a), true);
    for (const more of [{ name: 'Áo thun Elsa' }, { note: 'Gọi 0912 345 678' }, { note: 'Nhắn Zalo nhé' }, { price: 20000 }]) assert.equal((await mk({ name: 'Áo thun hồng', ...more })).status, 'wait', JSON.stringify(more));
    assert.equal((await mk({ ...a, ok: true, note: 'Vải dày hơn' })).status, 'live');
    let e = await mk({ ...a, ok: true, name: 'Quần thun Nike' }); assert.equal(e.status, 'wait'); assert.equal(await live(a), false);
    assert.equal((await seller('PATCH', '/api/items/' + a.id, { status: 'live' })).status, 400, 'shop không tự cho bán');
    await judge(a, { ok: true }); assert.equal((await mk({ ...e, ok: true, note: 'Có giấy phép' })).status, 'live', 'điều đã cho qua thì không hỏi lại');
    assert.equal((await seller('PATCH', '/api/items/' + a.id, { price: 15000 })).data.item.status, 'wait');
    await judge(a, { reason: 'Giá không thật' }); e = await mk({ ...a, ok: true }); assert.equal(e.status, 'wait'); assert.equal((await mk({ ...a, ok: true })).status, 'wait', 'bị gỡ rồi thì sửa mấy lần vẫn phải chờ');
    await judge(a, { ok: true }); assert.equal(await live(a), true);
    for (const x of (await seller('GET', '/api/mine')).data.items) if (x.id !== S.id && x.id !== a.id) await seller('DELETE', '/api/items/' + x.id);
    const told = async () => (await admin('GET', '/api/admin')).data.items.find(i => i.id === a.id).reports.length;
    for (let i = 0; i < 3; i++) assert.equal((await guest('POST', `/api/items/${a.id}/report`, { reason: 'Hàng nhái', note: 'x' })).status, 200);
    assert.equal(await told(), 1, 'một người một ngày tính một lần'); assert.equal(await live(a), true, 'báo cáo không tự gỡ hàng'); assert.equal((await admin('GET', '/api/boot')).data.desk, 1);
    assert.equal((await guest('POST', `/api/items/${A.id}/report`, { reason: 'Hàng nhái' })).status, 404);
    await judge(a, { ok: true }); assert.equal(await told(), 0); assert.equal((await admin('GET', '/api/boot')).data.desk, 0);
    await seller('DELETE', '/api/items/' + a.id);
  });
  let grp;
  await check('đặt hàng: tính tiền ở máy chủ, tách theo shop, trừ kho', async () => {
    const lines = [{ id: A.id, color: 0, size: 100, n: 2 }, { id: S.id, color: 4, size: 100, n: 1 }];
    // Chuse: 200k less 5% = 190k, ship 25k. Tiệm Na: 200k, ship 25k.
    const low = await guest('POST', '/api/orders', order(lines, 1000)); assert.equal(low.status, 409); assert.equal(low.data.total, 440000);
    const o = order(lines, 440000), r = await guest('POST', '/api/orders', o); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.orders.length, 2); grp = o.grp;
    assert.equal('fee' in r.data.orders[0], false);
    assert.equal((await guest('POST', '/api/orders', o)).data.orders.length, 2, 'bấm hai lần chỉ ra một đơn');
    const b = (await guest('GET', '/api/boot')).data.items; assert.equal(b.find(i => i.id === A.id).stock['0-100'], 1); assert.equal(b.find(i => i.id === S.id).stock['4-100'], 4);
    const mine = (await seller('GET', '/api/sold')).data.orders; assert.equal(mine.length, 1); assert.equal(mine[0].fee, 12000); assert.equal(mine[0].lines[0].price, 200000);
    for (const n of [-1, 0, 1.5, '1', 100]) assert.equal((await guest('POST', '/api/orders', order([{ ...lines[0], n }], 1))).status, 400);
  });
  await check('món cuối: hai người cùng mua, chỉ một người được', async () => {
    const buy = p => p('POST', '/api/orders', order([{ id: A.id, color: 0, size: 100, n: 1 }], 125000));
    const r = await Promise.all([buy(guest), buy(buyer), buy(other)]); assert.deepEqual(r.map(x => x.status).sort(), [200, 409, 409]);
    assert.equal((await guest('GET', '/api/boot')).data.items.find(i => i.id === A.id).stock['0-100'], 0);
  });
  await check('hủy và hoàn trả kho đúng một lần', async () => {
    const os = (await guest('GET', '/api/orders/' + grp)).data.orders, c = os.find(o => o.shop === 'Chuse'), s = os.find(o => o.shop !== 'Chuse');
    const both = await Promise.all([1, 2].map(() => guest('POST', `/api/orders/${grp}/cancel`, { id: c.id }))); assert.deepEqual(both.map(x => x.status).sort(), [200, 409]);
    assert.equal((await guest('GET', '/api/boot')).data.items.find(i => i.id === A.id).stock['0-100'], 2);
    assert.equal((await other('POST', '/api/sold/' + s.id, { state: 'packing' })).status, 404);
    assert.equal((await seller('POST', '/api/sold/' + s.id, { state: 'done' })).status, 409);
    for (const state of ['packing', 'shipping', 'returned']) assert.equal((await seller('POST', '/api/sold/' + s.id, { state })).status, 200);
    assert.equal((await guest('GET', '/api/boot')).data.items.find(i => i.id === S.id).stock['4-100'], 5);
    assert.equal((await guest('POST', `/api/orders/${grp}/cancel`, { id: s.id })).status, 409);
  });
  await check('voucher mỗi ngày: một lần, dùng một lần', async () => {
    assert.equal((await guest('POST', '/api/voucher')).status, 401);
    const r = await buyer('POST', '/api/voucher'); assert.equal(r.data.value, 5000); assert.equal((await buyer('POST', '/api/voucher')).status, 409);
    const v = r.data.wallet.vouchers[0].id, line = [{ id: A.id, color: 4, size: 100, n: 2 }];
    assert.equal((await other('POST', '/api/orders', order(line, 210000, { picks: { chuse: v } }))).status, 409, 'voucher của người khác');
    const o = await buyer('POST', '/api/orders', order(line, 210000, { picks: { chuse: v } })); assert.equal(o.status, 200, JSON.stringify(o.data));
    assert.equal((await buyer('GET', '/api/boot')).data.wallet.vouchers.length, 0);
    await buyer('POST', `/api/orders/${o.data.grp}/cancel`, { id: o.data.orders[0].id }); assert.equal((await buyer('GET', '/api/boot')).data.wallet.vouchers.length, 1, 'hủy đơn thì trả voucher');
  });
  await check('chương trình cho khách: bật, dừng, ẩn, hẹn ngày', async () => {
    const D = '2027-03-10', at = o => stateOf({ state: 'run', from: '', till: '', ...o }, D);
    assert.deepEqual([at({}), at({ state: 'rest' }), at({ state: 'hide', from: '2027-03-01' }), at({ from: '2027-03-11' }), at({ from: D }), at({ till: D }), at({ till: '2027-03-09' })], ['run', 'rest', 'hide', 'soon', 'run', 'run', 'over']);
    assert.equal(stageOf(0)[1], STAGES[0][1]); assert.equal(stageOf(4)[1], STAGES[1][1]); assert.equal(stageOf(999)[1], STAGES.at(-1)[1]); assert.equal(canWear('no', 1), false); assert.equal(canWear('no', 2), true); assert.equal(canWear('constructor', 99), false); assert.equal(fullShows().birth.state, 'hide', 'quà tốn tiền thì chờ admin bật');
    const set = shows => admin('POST', '/api/admin/settings', { shows });
    for (const bad of [{ la: { state: 'run' } }, { constructor: { state: 'run' } }, { pet: { state: 'x' } }, { grow: { state: 'rest' } }, { pet: { from: '2027-13-40' } }, { pet: { till: 5 } }, { pet: { from: '2027-02-02', till: '2027-01-01' } }, { birth: { value: 100 } }, { birth: { value: 900000, min: 9000000 } }, { birth: { value: 50000, min: 60000 } }, { pet: 1 }]) assert.equal((await set(bad)).status, 400, JSON.stringify(bad));
    assert.equal((await seller('POST', '/api/admin/settings', { shows: { pet: { state: 'hide' } } })).status, 403);
    const r = await set({ pet: { state: 'hide' } }); assert.equal(r.data.settings.shows.pet.state, 'hide'); assert.equal(r.data.settings.shows.seen.state, 'run', 'chỉ đổi chương trình được gửi'); assert.deepEqual(Object.keys(r.data.settings.shows), Object.keys(SHOWS));
    assert.equal((await buyer('GET', '/api/boot')).data.pet, null); assert.equal((await buyer('POST', '/api/pet/feed')).status, 409); await set({ pet: { state: 'run' } });
  });
  await check('chỉ cách mở lại thông báo theo loại máy', () => {
    const W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ', K = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ';
    for (const [ua, re] of [[W + K, /Cài đặt trang web/], [W + K + ' Edg/143.0', /Cài đặt trang web/], [mac + K, /Cài đặt trang web/], [mac + 'AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', /Safari/], [W + 'Gecko/20100101 Firefox/145.0', /dấu ×/], ['Mozilla/5.0 (Linux; Android 15) ' + K, /Quyền/], ['Mozilla/5.0 (Android 15; Mobile) Firefox/145.0', /ổ khóa/], ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', /Cài đặt của máy/], ['', /Cài đặt trang web/]]) { const s = allowSteps(ua); assert.equal(s.length, 3); assert.match(s.join(' '), re, ua); }
  });
  await check('nuôi vịt: mỗi ngày một lần, mở đồ theo số ngày', async () => {
    assert.equal((await guest('POST', '/api/pet/feed')).status, 401); assert.equal((await buyer('GET', '/api/boot')).data.pet.fed, 0);
    const many = await Promise.all([1, 2, 3, 4].map(() => buyer('POST', '/api/pet/feed'))); assert.deepEqual(many.map(r => r.status).sort(), [200, 409, 409, 409]); assert.equal((await buyer('GET', '/api/boot')).data.pet.fed, 1);
    assert.equal((await buyer('POST', '/api/pet', { wear: 'mien' })).status, 400); assert.equal((await buyer('POST', '/api/pet', { name: 'Bông', wear: 'plain' })).data.pet.name, 'Bông');
    const j = await other('POST', '/api/pet/join', { name: 'Na', fed: 5000, last: '2099-01-01', wear: 'mien' }); assert.deepEqual([j.data.pet.fed, j.data.pet.last, j.data.pet.wear], [GUEST_FED, '', 'plain']); assert.equal((await other('POST', '/api/pet', { wear: WEAR.at(-1)[0] })).status, 200);
    assert.equal((await other('POST', '/api/pet/join', { name: 'Khác', fed: 2, last: '' })).data.pet.fed, GUEST_FED, 'không mất ngày đã nuôi'); assert.equal((await other('POST', '/api/pet/join', { fed: -1 })).status, 400);
    await admin('POST', '/api/admin/settings', { shows: { pet: { state: 'rest' } } }); assert.equal((await other('GET', '/api/boot')).data.pet.fed, GUEST_FED, 'tạm dừng vẫn thấy vịt'); assert.equal((await other('POST', '/api/pet/feed')).status, 409); await admin('POST', '/api/admin/settings', { shows: { pet: { state: 'run' } } });
  });
  await check('quà sinh nhật: đúng tháng, mỗi năm một lần, mức do admin đặt', async () => {
    const m = +new Date(Date.now() + 7 * 36e5).toISOString().slice(5, 7), birth = (p, month) => p('POST', '/api/birth', { month }), gift = p => p('POST', '/api/birth/gift');
    assert.equal((await birth(buyer, m)).status, 409, 'chưa bật'); await admin('POST', '/api/admin/settings', { shows: { birth: { state: 'run', value: 40000, min: 200000 } } });
    assert.equal((await gift(buyer)).status, 409, 'chưa chọn tháng'); assert.equal((await birth(buyer, 13)).status, 400); assert.equal((await birth(buyer, m % 12 + 1)).data.birth.month, m % 12 + 1); assert.equal((await gift(buyer)).status, 409, 'chưa tới tháng');
    await birth(buyer, m); const all = await Promise.all([1, 2, 3].map(() => gift(buyer))); assert.deepEqual(all.map(r => r.status).sort(), [200, 409, 409]);
    const w = (await buyer('GET', '/api/boot')).data.wallet, v = w.vouchers.find(v => v.kind === 'gift'); assert.deepEqual([v.value, v.min, w.today, w.run], [40000, 200000, true, 1], 'không làm hỏng chuỗi voucher mỗi ngày');
    const line = n => [{ id: A.id, color: 4, size: 100, n }]; assert.equal((await other('POST', '/api/orders', order(line(2), 1, { picks: { chuse: v.id } }))).status, 409, 'voucher của người khác');
    await birth(buyer, 0); assert.equal((await buyer('GET', '/api/boot')).data.birth.month, 0); await birth(buyer, m); assert.equal((await gift(buyer)).status, 409, 'xóa rồi khai lại không được thêm quà');
    await birth(other, m); const clock = h => fetch(`${BASE}/cdn-cgi/local/scheduled?time=${Date.UTC(2026, 11, 23, h)}`), told = async p => (await p('GET', '/api/news')).data.notices.filter(x => /sinh nhật bé/.test(x.title)).length;
    await clock(3); assert.equal(await told(other), 0); await clock(2); await clock(2); assert.equal(await told(other), 1, 'báo một lần mỗi năm'); assert.equal(await told(buyer), 0, 'nhận quà rồi thì không báo');
    await admin('POST', '/api/admin/settings', { shows: { birth: { state: 'hide' } } }); assert.equal((await gift(other)).status, 409); assert.equal((await birth(other, 0)).status, 200, 'đóng rồi vẫn xóa được tháng sinh'); assert.ok((await buyer('GET', '/api/boot')).data.wallet.vouchers.some(x => x.id === v.id), 'quà đã tặng vẫn còn');
    const s = (await admin('GET', '/api/admin')).data.stats; assert.deepEqual([s.gifts, s.used, s.fedToday], [1, 0, 1]);
  });
  await check('sửa kho trong lúc có người mua', async () => {
    const n = async () => (await guest('GET', '/api/boot')).data.items.find(i => i.id === A.id).stock, was = await n(); assert.equal(was['4-100'], 5);
    assert.equal((await buyer('POST', '/api/orders', order([{ id: A.id, color: 4, size: 100, n: 1 }], 125000))).status, 200);
    assert.equal((await admin('PATCH', `/api/items/${A.id}?shop=chuse`, { stock: { '0-100': 7, '4-100': 6, '0-110': 2 }, was })).status, 200);
    assert.deepEqual(await n(), { '0-100': 7, '0-110': 2, '4-100': 5 });
    await admin('PATCH', `/api/items/${A.id}?shop=chuse`, { stock: { '4-100': 5 }, was: await n() }); assert.deepEqual(await n(), { '4-100': 5 });
  });
  await check('khuyến mãi, danh mục, xóa món', async () => {
    const till = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
    assert.equal((await admin('POST', '/api/promos?shop=chuse', { sale: { on: true, off: 30, till, items: [A.id, S.id] } })).data.promos.sale.items.length, 1);
    assert.equal((await guest('POST', '/api/orders', order([{ id: A.id, color: 4, size: 100, n: 1 }], 95000))).status, 200);
    await seller('POST', '/api/cats', { cats: ['Đồ hè'] }); assert.equal((await seller('DELETE', '/api/items/' + S.id)).status, 200);
    assert.equal((await seller('GET', '/api/mine')).data.items.length, 0); assert.equal((await seller('GET', '/api/sold')).data.orders.length, 1);
  });
  await check('sau khi mua: nhận hàng, trả hàng, đánh giá, điểm phạt, quá hạn', async () => {
    const sql = q => run('d1', 'execute', 'DB', '--local', '--command', q), clock = async () => assert.equal((await fetch(BASE + '/cdn-cgi/local/scheduled')).status, 200);
    const p = (await seller('POST', '/api/media?kind=photo', png)).data.key, it = (await seller('POST', '/api/items', { ...good, name: 'Áo khoác nỉ', photos: [p], stock: { '0-100': 9 } })).data.item;
    const stock = async () => (await guest('GET', '/api/boot')).data.items.find(i => i.id === it.id).stock['0-100'];
    const buy = async () => { const r = await person()('POST', '/api/orders', order([{ id: it.id, color: 0, size: 100, n: 1 }], 125000, { phone: '09' + String(Math.random()).slice(2, 10) })); assert.equal(r.status, 200, JSON.stringify(r.data)); return { g: r.data.grp, id: r.data.orders[0].id }; };
    const go = async (o, ...states) => { for (const state of states) assert.equal((await seller('POST', '/api/sold/' + o.id, { state })).status, 200); };
    const act = (o, what, more = {}) => guest('POST', `/api/orders/${o.g}/${what}`, { id: o.id, ...more }), see = async o => (await guest('GET', '/api/orders/' + o.g)).data.orders[0];
    const points = async () => (await seller('GET', '/api/mine')).data.strikes.reduce((n, x) => n + x.points, 0), start = await points();

    const a = await buy(), star = { item: it.id, stars: 4, fit: 'Vừa', body: 'Vải mềm' };
    assert.equal((await act(a, 'received')).status, 409); assert.equal((await act(a, 'review', star)).status, 400, 'chưa nhận thì chưa đánh giá');
    await go(a, 'packing', 'shipping'); assert.equal((await act(a, 'received')).status, 200); assert.equal((await see(a)).state, 'done');
    assert.equal((await act(a, 'review', { ...star, item: A.id })).status, 400, 'chỉ đánh giá món đã mua'); assert.equal((await act(a, 'review', { ...star, stars: 6 })).status, 400);
    assert.equal((await act(a, 'review', star)).status, 200); assert.equal((await act(a, 'review', { ...star, stars: 5 })).status, 200); assert.equal((await act(a, 'review', { ...star, stars: 1 })).status, 400, 'sửa một lần thôi');
    let b = (await guest('GET', '/api/boot')).data.items.find(i => i.id === it.id); assert.deepEqual([b.stars, b.votes, b.sold], [5, 1, 1]);
    const rv = (await guest('GET', `/api/items/${it.id}/reviews`)).data.reviews[0]; assert.equal(rv.who, 'L***'); assert.equal('order_id' in rv, false);
    assert.equal((await admin('POST', `/api/reviews/${rv.id}?shop=chuse`, { text: 'Cảm ơn' })).status, 404); assert.equal((await seller('POST', '/api/reviews/' + rv.id, { text: 'Cảm ơn bạn' })).status, 200);
    assert.equal((await seller('DELETE', '/api/admin/reviews/' + rv.id)).status, 403, 'shop không tự ẩn đánh giá');

    const why = { reason: 'Hàng lỗi, rách, bẩn', note: 'Rách đường chỉ ở vai' }, fee = async () => (await seller('GET', '/api/money')).data.months.reduce((n, m) => n + m.fee, 0); assert.equal(await fee(), 6000);
    assert.equal((await act(a, 'return', { reason: 'Bịa', note: why.note })).status, 400); assert.equal((await act(a, 'return', why)).status, 200); assert.equal((await act(a, 'return', why)).status, 409);
    assert.equal((await seller('POST', '/api/returns/' + a.id, { refunded: true })).status, 409); assert.equal((await other('POST', '/api/returns/' + a.id, { ok: true })).status, 404);
    assert.equal((await seller('POST', '/api/returns/' + a.id, { reason: 'Lỗi do khách' })).status, 200); assert.equal((await act(a, 'escalate')).status, 200);
    assert.equal((await admin('GET', '/api/admin')).data.returns.length, 1); assert.equal((await admin('POST', '/api/admin/returns/' + a.id, { ok: true, reason: 'Ảnh cho thấy lỗi may' })).status, 200); assert.equal(await points(), start + 1);
    assert.equal((await seller('POST', '/api/returns/' + a.id, { refunded: true })).status, 200); assert.equal((await see(a)).state, 'returned'); assert.equal(await fee(), 0, 'hoàn tiền thì không thu phí');

    const n0 = await stock(), c = await buy(), d = await buy(), e = await buy(), f = await buy(), g = await buy(); await go(d, 'packing'); await go(e, 'packing', 'shipping'); await go(f, 'packing', 'shipping', 'done'); assert.equal((await act(f, 'return', why)).status, 200);
    await clock(); assert.equal((await see(c)).state, 'new', 'chưa tới hạn thì không đụng');
    sql(`UPDATE orders SET updated = updated - ${15 * 864e5} WHERE id IN ('${c.id}', '${d.id}', '${e.id}')`); sql(`UPDATE returns SET updated = updated - ${4 * 864e5} WHERE order_id = '${f.id}'`);
    await clock(); await clock(); assert.deepEqual(await Promise.all([c, d, e, g].map(async o => (await see(o)).state)), ['cancelled', 'cancelled', 'done', 'new']); assert.equal((await see(f)).ret.state, 'chuse');
    assert.equal(await stock(), n0 - 3); assert.equal(await points(), start + 3);
    assert.equal((await seller('POST', '/api/sold/' + g.id, { state: 'cancelled', reason: 'Khách nhờ hủy' })).status, 200); assert.equal(await points(), start + 3);

    // Asking to cancel while the shop is packing.
    sql('DELETE FROM attempts'); const [h, i, j] = [await buy(), await buy(), await buy()], m0 = await stock(), p0 = await points(), late = { reason: 'Không muốn mua nữa' }, ans = (p, o, b) => p('POST', `/api/sold/${o.id}/askcancel`, b);
    assert.equal((await act(h, 'askcancel', late)).status, 409, 'shop chưa nhận thì hủy thẳng'); for (const o of [h, i, j]) await go(o, 'packing');
    assert.equal((await act(h, 'askcancel', { reason: 'Bịa' })).status, 400); assert.equal((await act({ g: randomUUID(), id: h.id }, 'askcancel', late)).status, 404);
    assert.deepEqual((await Promise.all([1, 2].map(() => act(h, 'askcancel', late)))).map(x => x.status).sort(), [200, 409], 'chỉ xin một lần'); assert.equal((await seller('GET', '/api/boot')).data.todo > 0, true);
    assert.equal((await seller('GET', '/api/news')).data.notices.some(x => /^Khách xin hủy đơn/.test(x.title)), true); assert.equal((await seller('POST', '/api/sold/' + h.id, { state: 'shipping' })).status, 409, 'trả lời khách trước rồi mới giao');
    assert.equal((await ans(other, h, { ok: true })).status, 404); assert.equal((await ans(guest, h, { ok: true })).status, 401); assert.equal((await ans(seller, h, { reason: '' })).status, 400);
    assert.deepEqual((await Promise.all([1, 2].map(() => ans(seller, h, { ok: true })))).map(x => x.status).sort(), [200, 409]); assert.equal((await see(h)).state, 'cancelled'); assert.equal(await stock(), m0 + 1, 'hàng về kho đúng một lần');
    assert.equal((await act(i, 'askcancel', late)).status, 200); assert.equal((await ans(seller, i, { reason: 'Đã đưa cho shipper' })).status, 200); assert.deepEqual([(await see(i)).ask, (await see(i)).ask_answer], ['no', 'Đã đưa cho shipper']); assert.equal((await act(i, 'askcancel', late)).status, 409); await go(i, 'shipping');
    assert.equal((await act(j, 'askcancel', late)).status, 200); await clock(); assert.equal((await see(j)).state, 'packing'); sql(`UPDATE orders SET ask_at = ask_at - ${25 * 36e5} WHERE id = '${j.id}'`); await clock(); assert.equal((await see(j)).state, 'cancelled'); assert.equal(await points(), p0, 'khách xin hủy thì shop không bị phạt');
    sql(`UPDATE orders SET updated = updated - ${31 * 864e5} WHERE id = '${e.id}'`); assert.equal((await act(e, 'return', why)).status, 400); assert.equal((await act(e, 'review', star)).status, 400);

    const shop = (await admin('GET', '/api/admin')).data.shops[0]; assert.equal(shop.points, start + 3); sql(`INSERT INTO strikes VALUES ('x', '${shop.id}', 12, 'thử', ${Date.now()})`);
    assert.equal((await seller('POST', '/api/items', { ...good, photos: [p] })).status, 403); assert.equal((await seller('PATCH', '/api/items/' + it.id, { price: 110000 })).status, 200);
    assert.equal((await admin('DELETE', '/api/admin/strikes/' + shop.id)).status, 200); assert.equal((await seller('POST', '/api/items', { ...good, photos: [p] })).status, 200);
    assert.equal((await admin('DELETE', '/api/admin/reviews/' + rv.id)).status, 200); assert.equal((await guest('GET', `/api/items/${it.id}/reviews`)).data.reviews.length, 0);
  });
  await check('nguồn hàng và thời gian giao theo nơi nhận', async () => {
    const { eta, isNear, provinceOf, PROVINCES, span } = await import('../public/places.js'), D = 864e5; assert.equal(PROVINCES.length, 34);
    for (const [a, b] of [['tp.hcm', 'TP Hồ Chí Minh'], ['Bình Dương', 'TP Hồ Chí Minh'], ['Thành phố Huế', 'Huế'], ['Tỉnh Đắc Lắc', 'Đắk Lắk'], ['Thủ Đức, TP HCM', 'TP Hồ Chí Minh'], ['đâu đó', '']]) assert.equal(provinceOf(a), b, a);
    assert.equal(isNear('đâu đó', 'đâu đó'), false); assert.equal(span([Date.UTC(2026, 11, 30), Date.UTC(2027, 0, 2)]), '30/12 đến 2/1');
    const p = (await seller('POST', '/api/media?kind=photo', png)).data.key, post = (prep, name) => seller('POST', '/api/items', { ...good, name, prep, photos: [p], stock: { '0-100': 9 } });
    assert.equal((await post(3, 'Áo đặt trước')).status, 400); assert.equal((await post(16, 'Áo đặt trước')).status, 400);
    const now = (await post(0, 'Áo có sẵn')).data.item, late = (await post(10, 'Áo đặt trước')).data.item; assert.deepEqual([now.prep, late.prep], [0, 10]);
    const set = b => seller('POST', '/api/deliver', b); assert.equal((await set({ near: [3, 1], far: [3, 5] })).status, 400); assert.equal((await set({ near: [1, 2], far: [3, 11] })).status, 400); assert.equal((await guest('POST', '/api/deliver', {})).status, 401);
    assert.equal((await set({ near: [1, 1], far: [4, 6] })).status, 200); assert.equal((await admin('POST', '/api/deliver?shop=chuse', { near: [1, 2], far: [3, 5], area: 'xx' })).status, 400);
    assert.equal((await admin('POST', '/api/deliver?shop=chuse', { near: [1, 2], far: [3, 5], area: 'Đà Nẵng' })).data.area, 'Đà Nẵng');
    const s = (await guest('GET', '/api/boot')).data.shops.find(s => s.id === now.shop); assert.deepEqual(s.deliver, { near: [1, 1], far: [4, 6] });
    const buy = async (area, ...items) => { const r = await person()('POST', '/api/orders', order(items.map(i => ({ id: i.id, color: 0, size: 100, n: 1 })), items.length * 100000 + 25000, { area, phone: '09' + String(Math.random()).slice(2, 10) })); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data.orders[0]; };
    const days = o => [o.prep, Math.round((o.eta_from - o.created) / D), Math.round((o.eta_to - o.created) / D)], far = s.area && provinceOf(s.area) === 'Cà Mau' ? 'Huế' : 'Cà Mau';
    const a = await buy(s.area, now), b = await buy(far, now), c = await buy(far, now, late); assert.deepEqual([a, b, c].map(days), [[0, 2, 3], [0, 5, 8], [10, 14, 17]]);
    await set({ near: [2, 2], far: [9, 9] }); assert.deepEqual(days((await guest('GET', '/api/orders/' + b.grp)).data.orders[0]), [0, 5, 8], 'đơn cũ giữ ngày đã hứa');
    for (const o of [b, c]) assert.equal((await seller('POST', '/api/sold/' + o.id, { state: 'packing' })).status, 200);
    const age = n => run('d1', 'execute', 'DB', '--local', '--command', `UPDATE orders SET updated = updated - ${n * D} WHERE id IN ('${b.id}', '${c.id}')`), clock = () => fetch(BASE + '/cdn-cgi/local/scheduled'), state = async o => (await guest('GET', '/api/orders/' + o.grp)).data.orders[0].state;
    age(4); await clock(); assert.deepEqual([await state(b), await state(c)], ['cancelled', 'packing'], 'hàng đặt trước có hạn dài hơn'); run('d1', 'execute', 'DB', '--local', '--command', `UPDATE orders SET updated = updated - ${7 * D} WHERE id = '${c.id}'`); await clock(); assert.equal(await state(c), 'cancelled');
  });
  await check('ảnh trả hàng, chat, thông báo, thu phí, dọn ảnh', async () => {
    const D = 864e5, sql = q => run('d1', 'execute', 'DB', '--local', '--command', q), clock = (t = Date.UTC(2026, 11, 23, 5)) => fetch(`${BASE}/cdn-cgi/local/scheduled?time=${t}`), news = async who => (await who('GET', '/api/news')).data, titles = async who => (await news(who)).notices.map(x => x.title);
    const p = (await seller('POST', '/api/media?kind=photo', png)).data.key, it = (await seller('POST', '/api/items', { ...good, name: 'Áo gió xanh', photos: [p], stock: { '0-100': 9 } })).data.item, fan = person();
    assert.equal((await fan('POST', '/api/register', { phone: '0900000077', name: 'Hoa', password: 'mat-khau-dai-1' })).status, 200);
    const buy = async who => { const r = await who('POST', '/api/orders', order([{ id: it.id, color: 0, size: 100, n: 1 }], 125000, { phone: '0900000077' })); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data.orders[0]; }, go = async (o, ...l) => { for (const state of l) assert.equal((await seller('POST', '/api/sold/' + o.id, { state })).status, 200); };

    const o = await buy(fan); assert.ok((await titles(seller)).some(t => t.includes(o.code) && t.startsWith('Đơn mới'))); await go(o, 'packing', 'shipping', 'done'); assert.ok((await titles(fan)).includes(`Đơn ${o.code} đang giao tới bạn`));
    assert.equal((await titles(fan)).filter(t => t.includes(o.code)).length, 1, 'một đơn một dòng'); assert.equal((await guest('GET', '/api/news')).status, 401);
    const shot = (await guest('POST', `/api/orders/${o.grp}/photo`, png)).data.key; assert.match(shot, /^proof\//); assert.equal((await guest('POST', `/api/orders/${randomUUID()}/photo`, png)).status, 404); assert.equal((await guest('POST', '/api/media?kind=proof', png)).status, 401);
    const why = { id: o.id, reason: 'Hàng lỗi, rách, bẩn', note: 'Rách đường chỉ ở vai' }; assert.equal((await guest('POST', `/api/orders/${o.grp}/return`, { ...why, photos: [p] })).status, 400, 'ảnh của người khác');
    assert.equal((await guest('POST', `/api/orders/${o.grp}/return`, { ...why, photos: [shot] })).status, 200); assert.deepEqual((await guest('GET', '/api/orders/' + o.grp)).data.orders[0].ret.photos, [shot]);
    assert.equal((await guest('POST', `/api/orders/${o.grp}/review`, { id: o.id, item: it.id, stars: 5, photos: [shot] })).status, 200); assert.deepEqual((await guest('GET', `/api/items/${it.id}/reviews`)).data.reviews[0].photos, [shot]);
    assert.equal((await seller('POST', '/api/returns/' + o.id, { ok: true })).status, 200); assert.ok((await titles(fan)).some(t => t.includes('đồng ý nhận trả hàng')));

    const at = '/api/chats/s-' + it.shop; assert.equal((await fan('POST', at, { text: ' ' })).status, 400); assert.equal((await fan('POST', at, { text: 'Áo này còn size 110 không?', item: it.id })).status, 200); assert.equal((await fan('POST', at, { text: 'Shop ơi' })).status, 200);
    assert.equal((await seller('POST', at, { text: 'tự nhắn' })).status, 400); const box = (await seller('GET', '/api/chats?side=shop')).data.chats; assert.deepEqual([box.length, box[0].name, box[0].fresh], [1, 'Hoa', 2]); assert.equal((await titles(seller)).filter(t => t.includes('Hoa nhắn')).length, 1);
    const talk = '/api/chats/' + box[0].id, got = (await seller('GET', talk)).data; assert.deepEqual(got.messages.map(m => [m.mine, m.item]), [[false, 'Áo gió xanh'], [false, null]]); assert.equal((await seller('GET', '/api/chats?side=shop')).data.chats[0].fresh, 0);
    assert.equal((await other('GET', talk)).status, 404); assert.equal((await fan('GET', talk)).status, 404); assert.equal((await admin('GET', talk + '?shop=chuse')).status, 404); assert.equal((await guest('GET', at)).status, 401);
    assert.equal((await seller('POST', talk, { text: 'Còn bạn nhé' })).status, 200); assert.deepEqual((await fan('GET', `${at}?since=${got.messages.at(-1).n}`)).data.messages.map(m => [m.mine, m.body]), [[false, 'Còn bạn nhé']]);
    const before = (await news(fan)).unread; assert.ok(before > 0); await fan('POST', '/api/news', {}); assert.equal((await news(fan)).unread, 0);

    const { goodEndpoint, makeKeys, pushRequest } = await import('../src/push.js'); for (const u of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://127.0.0.1/', 'https://a@fcm.googleapis.com/x', null]) assert.equal(goodEndpoint(u), false, String(u));
    assert.equal(goodEndpoint('https://web.push.apple.com/abc'), true); assert.equal((await fan('POST', '/api/push', { endpoint: 'https://evil.com/x' })).status, 400);
    const k = await makeKeys(), [, req] = await pushRequest('https://fcm.googleapis.com/fcm/send/abc', k, 'https://shop.example'), [h, c, s] = req.headers.authorization.match(/t=([^,]+)/)[1].split('.'), raw = v => Buffer.from(v, 'base64url'), claims = JSON.parse(raw(c));
    assert.equal(claims.aud, 'https://fcm.googleapis.com'); assert.ok(claims.exp - Date.now() / 1000 < 86400); const pub = await crypto.subtle.importKey('raw', raw(k.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    assert.equal(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, raw(s), Buffer.from(`${h}.${c}`)), true); assert.equal(raw((await fan('GET', '/api/push')).data.key).length, 65); assert.equal(JSON.stringify((await guest('GET', '/api/boot')).data).includes('jwk'), false);

    sql('DELETE FROM attempts'); const w = await buy(guest); sql(`UPDATE orders SET updated = updated - ${1.5 * D} WHERE id = '${w.id}'`); await clock(); await clock(); assert.equal((await titles(seller)).filter(t => t === `Đơn ${w.code} sắp hết hạn nhận`).length, 1); assert.equal((await guest('GET', '/api/orders/' + w.grp)).data.orders[0].state, 'new');
    const noon = Date.UTC(2026, 11, 23, 5), night = Date.UTC(2026, 11, 23, 17), old = (o, h) => sql(`UPDATE orders SET created = ${Date.now()} - ${h * 36e5 + 6e4} WHERE id = '${o.id}'`), calls = async () => (await news(seller)).notices.filter(x => x.title.includes('chờ shop nhận') && !x.seen).map(x => x.title);
    sql("UPDATE orders SET nudged = 2"); sql(`UPDATE notices SET seen = 1 WHERE k = 'wait'`); const n1 = await buy(guest); await clock(noon); assert.deepEqual(await calls(), [], 'đơn vừa đặt thì chưa nhắc');
    sql("UPDATE orders SET state = 'cancelled' WHERE state = 'new' AND id NOT IN ('" + n1.id + "')"); old(n1, 2); await clock(night); assert.deepEqual(await calls(), [], 'đêm không nhắc'); await clock(noon); assert.deepEqual(await calls(), [`Đơn ${n1.code} chờ shop nhận đã 2 giờ`]);
    await seller('POST', '/api/news', {}); await clock(noon); assert.deepEqual(await calls(), [], 'mỗi mốc nhắc một lần'); const n2 = await buy(guest); old(n2, 3); old(n1, 12); await clock(noon); assert.deepEqual(await calls(), ['2 đơn đang chờ shop nhận']); assert.ok(!('nudged' in (await guest('GET', '/api/orders/' + n1.grp)).data.orders[0]));
    await seller('POST', '/api/news', {}); await clock(noon); assert.deepEqual(await calls(), []); for (const x of [n1, n2]) assert.equal((await guest('POST', `/api/orders/${x.grp}/cancel`, { id: x.id })).status, 200);
    assert.equal((await guest('POST', '/api/push/test')).status, 401); assert.equal((await seller('POST', '/api/push/test')).data.sent, 0); assert.ok((await titles(seller)).some(t => t.startsWith('Báo thử')));
    sql(`UPDATE orders SET state = 'new' WHERE id = '${w.id}'`); await go(w, 'packing', 'shipping', 'done'); sql(`UPDATE orders SET updated = ${Date.UTC(2026, 0, 31, 18)} WHERE id = '${w.id}'`);
    await admin('POST', '/api/admin/settings', { bank: 'Ngân hàng thử 123' }); assert.equal(JSON.stringify((await guest('GET', '/api/boot')).data).includes('Ngân hàng thử'), false); assert.equal((await seller('GET', '/api/money')).data.bank, 'Ngân hàng thử 123');
    const fees = async () => (await admin('GET', '/api/admin')).data.fees, f = (await fees()).find(r => r.month === '2026-02'); assert.deepEqual([f.fee, f.paid, f.open], [6000, 0, false], 'tháng tính theo giờ Việt Nam');
    const pay = (month, amount) => admin('POST', '/api/admin/fees', { shop: it.shop, month, amount }); assert.equal((await seller('POST', '/api/admin/fees', {})).status, 403); assert.equal((await pay('2026-02', 5000)).status, 409); assert.equal((await pay('2026-02', 6000)).status, 200); assert.equal((await pay('2026-02', 6000)).status, 409);
    const cur = (await fees()).find(r => r.open); if (cur) assert.equal((await pay(cur.month, cur.fee)).status, 400); assert.equal((await seller('GET', '/api/money')).data.months.find(m => m.month === '2026-02').paid, 6000);

    const junk = (await seller('POST', '/api/media?kind=photo', png)).data.key; sql(`UPDATE media SET created = created - ${31 * D}`); await clock(Date.UTC(2026, 11, 23, 10)); assert.equal((await guest('GET', '/media/' + junk)).status, 200); await clock(Date.UTC(2026, 11, 23, 19));
    assert.equal((await guest('GET', '/media/' + junk)).status, 404); for (const key of [p, shot]) assert.equal((await guest('GET', '/media/' + key)).status, 200, 'ảnh còn dùng thì giữ'); assert.equal((await seller('GET', '/api/mine')).data.shop.docs.length > 0, true);
  });
  await check('mã voucher: tự chọn, nhập mã, hết lượt, mỗi người một lần', async () => {
    const { account, fullPromos } = await import('../public/price.js'), item = { id: 'x', price: 100000 }, P = fullPromos({ voucher: { on: true, value: 10000, min: 100000 } }), big = { id: 'ma:BIG', kind: 'code', value: 30000, min: 200000 }, same = { id: 'day', kind: 'day', value: 10000, min: 0 };
    const of = (n, pick, extra = [same, big]) => { const a = account([{ item, n }], P, 0, extra, pick); return [a.voucherId, a.voucher, a.best]; };
    assert.deepEqual(of(1), ['shop', 10000, 'shop'], 'bằng nhau thì giữ voucher của khách'); assert.deepEqual(of(2), ['ma:BIG', 30000, 'ma:BIG']); assert.deepEqual(of(2, 'day'), ['day', 10000, 'ma:BIG']); assert.deepEqual(of(2, 'none'), [null, 0, 'ma:BIG']); assert.deepEqual(of(1, 'ma:BIG'), ['shop', 10000, 'shop'], 'chưa đủ mức thì dùng cái khác');
    assert.deepEqual(account([{ item, n: 1 }], P, 0, [big]).tease, { value: 30000, need: 100000 });

    run('d1', 'execute', 'DB', '--local', '--command', 'DELETE FROM attempts'); const p = (await seller('POST', '/api/media?kind=photo', png)).data.key, it = (await seller('POST', '/api/items', { name: 'Áo thử mã', price: 100000, cat: 'Áo', colors: [4], photos: [p], ok: true, stock: { '4-100': 50 } })).data.item; assert.equal(it.status, 'live');
    const till = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), make = (v, who = seller) => who('POST', '/api/codes', { code: 'BE20', value: 20000, min: 100000, total: 2, till, ...v });
    for (const v of [{ code: 'a b' }, { code: 'mã' }, { min: 30000 }, { total: 0 }, { till: '2020-01-01' }, { value: 0 }]) assert.equal((await make(v)).status, 400, JSON.stringify(v)); assert.equal((await make({}, guest)).status, 401);
    assert.equal((await make({ code: 'be-20' })).data.codes[0].code, 'BE20'); assert.equal((await make({ shown: false, code: 'KIN50', value: 50000 })).status, 200); assert.equal((await make({ code: 'BE20' })).status, 409);
    assert.equal((await admin('POST', '/api/codes?shop=chuse', { code: 'CHUSE9', value: 9000, min: 50000, total: 5, till })).status, 200); assert.equal((await seller('DELETE', '/api/codes/CHUSE9')).status, 200); assert.equal((await guest('GET', '/api/codes/chuse9')).status, 200, 'shop khác không dừng được');
    const seen = async who => (await who('GET', '/api/boot')).data.codes.map(c => c.code).sort(); assert.deepEqual(await seen(guest), ['BE20', 'CHUSE9'], 'mã kín không lộ'); assert.equal((await guest('GET', '/api/codes/kin50')).data.code.value, 50000); assert.equal((await guest('GET', '/api/codes/SAIMA')).status, 404);
    const buy = (who, phone, pick, total, n = 1) => who('POST', '/api/orders', { ...order([{ id: it.id, color: 4, size: 100, n }], total, { picks: { [it.shop]: pick } }), phone });
    const rest = async () => (await seller('GET', '/api/mine')).data.codes.find(c => c.code === 'BE20').rest;
    assert.equal((await buy(guest, '0911000001', 'ma:CHUSE9', 116000)).data.code, 'voucher', 'mã của shop khác'); assert.equal((await buy(guest, '0911000001', 'ma:BE20', 125000)).data.total, 105000);
    const a = await buy(buyer, '0911000001', 'ma:BE20', 105000); assert.equal(a.status, 200, JSON.stringify(a.data)); assert.equal(await rest(), 1); assert.deepEqual(await seen(buyer), ['CHUSE9']);
    assert.equal((await buy(guest, '0911000001', 'ma:BE20', 105000)).data.drop, 'ma:BE20', 'cùng số điện thoại'); assert.equal((await buy(buyer, '0911000002', 'ma:BE20', 105000)).status, 409, 'cùng tài khoản'); assert.equal((await buy(guest, '0911000001', 'none', 125000)).status, 200);
    const race = await Promise.all(['0911000003', '0911000004', '0911000005'].map(t => buy(guest, t, 'ma:BE20', 105000))); assert.deepEqual(race.map(r => r.status).sort(), [200, 409, 409]); assert.ok(race.filter(r => r.status === 409).every(r => r.data.code === 'voucher')); assert.equal(await rest(), 0);
    await Promise.all([1, 2].map(() => buyer('POST', `/api/orders/${a.data.grp}/cancel`, { id: a.data.orders[0].id }))); assert.equal(await rest(), 1, 'hủy đơn trả mã đúng một lần'); assert.equal((await buy(buyer, '0911000001', 'ma:BE20', 105000)).status, 200);
    assert.equal((await seller('DELETE', '/api/codes/KIN50')).status, 200); assert.equal((await guest('GET', '/api/codes/KIN50')).status, 404);
  });
  await check('yêu thích theo tài khoản', async () => {
    const ids = (await guest('GET', '/api/boot')).data.items.map(i => i.id).slice(0, 2), mine = async () => (await buyer('GET', '/api/boot')).data.likes; assert.equal(ids.length, 2);
    assert.equal((await guest('POST', '/api/likes', { ids, on: true })).status, 401); assert.equal((await buyer('POST', '/api/likes', { ids: [], on: true })).status, 400);
    assert.deepEqual((await buyer('POST', '/api/likes', { ids: [...ids, 'khong-co', 5], on: true })).data.likes, ids); assert.equal((await buyer('POST', '/api/likes', { ids, on: true })).status, 200); assert.deepEqual(await mine(), ids);
    assert.deepEqual((await buyer('POST', '/api/likes', { ids: [ids[0]], on: false })).data.likes, [ids[1]]); assert.deepEqual((await seller('GET', '/api/boot')).data.likes, []); assert.deepEqual((await guest('GET', '/api/boot')).data.likes, []);
  });
  await check('chống tấn công', async () => {
    for (const h of ['localhost', '127.0.0.1', '[::1]']) assert.equal(isLocal(h), true); for (const h of ['chuse.vn', '1a.example.com', 'localhost.example.com']) assert.equal(isLocal(h), false);
    const wipe = () => run('d1', 'execute', 'DB', '--local', '--command', 'DELETE FROM attempts'); wipe();
    const { ip, text } = await import('../src/lib.js'), { logout } = await import('../src/auth.js'), { risks } = await import('../public/risk.js'), from = a => ip({ headers: new Headers({ 'cf-connecting-ip': a }) });
    assert.equal(from('2001:db8:1:2:aaaa::1'), from('2001:0db8:1:2:bbbb:cccc:0:9')); assert.notEqual(from('2001:db8:1:2::1'), from('2001:db8:1:3::1')); assert.equal(from('2001:db8::1'), '2001:db8:0:0::/64'); assert.equal(from('1.2.3.4'), '1.2.3.4');
    assert.equal(text('a\u202eb\u200bc\u0000', 9), 'abc'); assert.equal(risks({ name: 'Áo ０９０１２３４５６７', note: '', price: 1e5, photos: [1, 2], fabric: 'x' }).hold.length, 1, 'số điện thoại viết kiểu khác');
    assert.match((await logout(new Request('https://chuse.example/api/logout', { method: 'POST' }), {})).headers.get('set-cookie'), /^__Host-chuse=; Path=\/; HttpOnly; SameSite=Lax; Max-Age=0; Secure$/);

    for (const [i, pw] of ['12345678', 'aaaaaaaa', 'Password123', 'matkhau123', '0900000090', 'chuse2026', '12121212'].entries()) assert.equal((await person()('POST', '/api/register', { phone: '0900000090', name: 'Thử', password: pw })).status, 400, pw + i); wipe();
    const thief = person(); assert.equal((await thief('POST', '/api/register', { phone: '0900000091', name: '<img src=x onerror=alert(1)>', password: 'con meo an com' })).status, 200);
    for (const kind of ['photo', 'video']) assert.equal((await thief('POST', '/api/media?kind=' + kind, kind === 'photo' ? png : mp4)).status, 403, 'không có shop mà tải ' + kind);
    for (const [m, p, b] of [['GET', '/api/admin'], ['POST', '/api/admin/settings', { fee: 0 }], ['POST', '/api/admin/password', { phone: '0900000001' }], ['GET', '/api/sold?shop=chuse'], ['GET', '/api/mine?shop=chuse'], ['POST', '/api/codes?shop=chuse', { code: 'HACK1' }]]) assert.equal((await thief(m, p, b)).status, 403, p);
    const it = (await seller('GET', '/api/mine')).data.items.find(i => i.status === 'live'), sold = (await seller('GET', '/api/sold')).data.orders[0];
    for (const [m, p, b] of [['PATCH', '/api/items/' + it.id, { price: 10000 }], ['DELETE', '/api/items/' + it.id], ['POST', '/api/sold/' + sold.id, { state: 'cancelled', reason: 'phá chơi' }], ['POST', '/api/returns/' + sold.id, { ok: true }]]) assert.equal((await thief(m, p, b)).status, 404, p);
    assert.ok(!('grp' in sold), 'shop không có link đơn của khách');
    for (const p of ["/api/orders/' OR 1=1--", '/api/codes/%27%20OR%201=1', "/api/items/x' OR '1'='1/reviews"]) assert.ok([400, 401, 404].includes((await thief('GET', p)).status), p);
    assert.equal((await thief('POST', '/api/login', { phone: "0900000001' OR '1'='1", password: 'x' })).status, 400);
    assert.equal((await thief('POST', '/api/likes', { ids: [it.id], on: true }, { origin: 'https://evil.example' })).status, 403);

    const [c, z] = Object.keys(it.stock)[0].split('-').map(Number); assert.match((await guest('POST', '/api/orders', order([{ id: it.id, color: c, size: z, n: 31 }], 1))).data.error, /tối đa 30/);
    assert.equal((await guest('POST', '/api/orders', order([{ id: it.id, color: c, size: z, n: 1 }], 1))).data.code, it.stock[`${c}-${z}`] ? 'price' : 'stock', 'tự sửa giá');
    const flood = await fetch(BASE + '/api/login', { method: 'POST', duplex: 'half', headers: { origin: BASE }, body: new ReadableStream({ start(s) { for (let i = 0; i < 5; i++) s.enqueue(new Uint8Array(50000).fill(32)); s.close(); } }) }); assert.equal(flood.status, 413, 'không khai dung lượng');

    const html = '"><script>alert(1)</script>', evil = (await seller('PATCH', '/api/items/' + it.id, {})).data.item; assert.equal((await seller('POST', '/api/items', { ...evil, was: evil.stock, ok: true, note: html })).status, 200);
    for (const path of ['/sp/' + it.id, '/sp/khongco', '/', '/tai-khoan']) { const r = await guest('GET', path), h = r.headers; assert.deepEqual([r.data.replace(/"[^"]*"/g, '""').match(/<script/g).length, ...r.data.match(/<script src="[^"]*"|<script type="module" src="[^"]*"/g)], [2, '<script src="/start.js"', '<script type="module" src="/app.js"'], path + ' ' + r.data.match(/.{90}<script>alert.{30}/)?.[0]); assert.match(h.get('content-security-policy') || '', /default-src 'self'.*frame-ancestors 'none'/, path); assert.equal(h.get('x-frame-options'), 'DENY'); assert.ok(h.get('strict-transport-security')); }

    wipe(); const guess = await Promise.all(Array.from({ length: 25 }, (_, i) => person()('POST', '/api/login', { phone: '0900000091', password: 'doan-mo-' + i }))); assert.equal(guess.filter(r => r.status === 401).length, 10, 'đoán song song'); assert.equal(guess.filter(r => r.status === 429).length, 15);
    const rows = JSON.parse(run('d1', 'execute', 'DB', '--local', '--json', '--command', "SELECT COUNT(*) AS n FROM attempts WHERE k = 'in:0900000091'"))[0].results[0].n; assert.equal(rows, 10, 'dội liên tục không làm phình bảng'); wipe();
  });
  await check('đổi và đặt lại mật khẩu đăng xuất máy khác', async () => {
    const twin = person(); await twin('POST', '/api/login', { phone: '0900000003', password: 'matkhau-dai' });
    assert.equal((await buyer('POST', '/api/password', { password: 'sai', next: 'matkhau-moi-1' })).status, 400);
    assert.equal((await buyer('POST', '/api/password', { password: 'matkhau-dai', next: 'matkhau-moi-1' })).status, 200);
    assert.equal((await twin('GET', '/api/boot')).data.me, null); assert.ok((await buyer('GET', '/api/boot')).data.me);
    const p = (await admin('POST', '/api/admin/password', { phone: '0900000003' })).data.password; assert.equal((await buyer('GET', '/api/boot')).data.me, null);
    assert.equal((await buyer('POST', '/api/login', { phone: '0900000003', password: p })).status, 200);
  });
  await check('đoán mật khẩu bị chặn', async () => {
    let last; for (let i = 0; i < 11; i++) last = await guest('POST', '/api/login', { phone: '0900000004', password: 'doan-' + i }); assert.equal(last.status, 429);
  });
  console.log(`\n${n} nhóm đều qua.`);
} catch (e) { console.error('\nHỎNG:', e.message, e.stack?.split('\n').find(l => l.includes('run.mjs'))); console.error(log.slice(-1500)); process.exitCode = 1; }
finally {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', server.pid, '/t', '/f']); else server.kill();
}
