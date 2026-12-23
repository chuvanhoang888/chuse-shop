// Sample data and SVG illustrations. Replace drawings with real photos/videos later:
// give a clip a `video: 'path.mp4'` and the feed plays it instead of the drawn scene.

// colour: [name, main, detail, stage background]
const PRODUCTS = [
  { id: 'ao-dai', kind: 'aodai', cat: 'Váy', name: 'Áo dài cách tân Tết', price: 289000,
    colors: [['Đỏ', '#e23a26', '#ffd43b', '#ffc9b5'], ['Vàng mai', '#ffc928', '#e23a26', '#fff0b3'], ['Xanh ngọc', '#1fa79a', '#ffe38a', '#bfeee4']],
    sizes: [90, 100, 110, 120, 130], out: [130],
    fabric: 'Gấm lụa mềm, lót cotton', note: 'Tà ngắn trên gối nên bé chạy không vướng. Cổ thấp, cài bằng nút bấm.', wash: 'Giặt tay nước lạnh, phơi trong bóng râm' },
  { id: 'vay-co-sen', kind: 'dress', cat: 'Váy', name: 'Váy xòe cổ sen', price: 219000,
    colors: [['Xanh dương', '#2f6fe4', '#ffffff', '#c9e2ff'], ['Hồng đào', '#ff8fa3', '#ffffff', '#ffe0e2'], ['Vàng', '#ffce3a', '#ffffff', '#fff1bd']],
    sizes: [80, 90, 100, 110, 120], out: [],
    fabric: 'Cotton poplin 100%', note: 'Chân váy cắt xòe tròn, có quần lót trong liền thân. Khóa kéo giấu sau lưng.', wash: 'Giặt máy chế độ nhẹ, lộn trái khi phơi' },
  { id: 'ao-khung-long', kind: 'tee', cat: 'Áo', name: 'Áo thun khủng long', price: 129000,
    colors: [['Xanh lá', '#3fae5a', '#ffe066', '#cdf0cf'], ['Cam', '#ff8a34', '#fff1bd', '#ffdcbd'], ['Trắng', '#ffffff', '#3fae5a', '#ffd9a8']],
    sizes: [80, 90, 100, 110, 120, 130], out: [90],
    fabric: 'Cotton co giãn hai chiều', note: 'Hình khủng long thêu nổi, không bong khi giặt. Cổ bo rộng, mặc qua đầu dễ.', wash: 'Giặt máy, không dùng thuốc tẩy' },
  { id: 'yem-gau', kind: 'overall', cat: 'Quần', name: 'Yếm jean túi gấu', price: 259000,
    colors: [['Jean xanh', '#4673b8', '#c98a55', '#d5e4f7'], ['Nâu quế', '#b06a3b', '#ffe0b8', '#f8dcc0']],
    sizes: [80, 90, 100, 110, 120], out: [80],
    fabric: 'Denim mềm đã giặt sẵn', note: 'Dây yếm chỉnh được ba nấc nên mặc lâu hơn khi bé cao lên. Đũng có nút bấm.', wash: 'Giặt riêng lần đầu, lộn trái' },
  { id: 'ao-mua-vit', kind: 'rain', cat: 'Áo', name: 'Áo mưa mũ thú', price: 175000,
    colors: [['Vàng', '#ffcf2e', '#ff7a2b', '#bfe5f7'], ['Xanh ếch', '#5cc26a', '#ffffff', '#ffe9a8']],
    sizes: [90, 100, 110, 120, 130], out: [],
    fabric: 'EVA không mùi, chống nước', note: 'Mũ liền che kín trán. Viền phản quang ở lưng để dễ thấy khi trời tối.', wash: 'Lau bằng khăn ẩm, treo khô' },
  { id: 'do-ngu-trang-sao', kind: 'pj', cat: 'Đồ ngủ', name: 'Đồ ngủ trăng sao', price: 199000,
    colors: [['Xanh đêm', '#34448f', '#ffe066', '#c8cdf3'], ['Tím nhạt', '#a48be0', '#fff3b0', '#e8defc']],
    sizes: [80, 90, 100, 110, 120, 130], out: [],
    fabric: 'Cotton modal mát', note: 'Đường may phẳng, không có mác cổ gây ngứa. Lưng thun bản mềm.', wash: 'Giặt máy dưới 30 độ' },
  { id: 'ao-len-soc', kind: 'knit', cat: 'Áo', name: 'Áo len sọc', price: 239000,
    colors: [['Đỏ kem', '#df4330', '#fff0d9', '#ffd6cc'], ['Xanh kem', '#1c7f8c', '#fff0d9', '#c5ebec']],
    sizes: [90, 100, 110, 120, 130], out: [110],
    fabric: 'Len cotton, không xù', note: 'Mặc được trực tiếp không ngứa. Cổ tay bo co giãn, xắn lên không tuột.', wash: 'Giặt tay, trải phẳng khi phơi' },
  { id: 'bo-dua-hau', kind: 'set', cat: 'Đồ bộ', name: 'Bộ cộc tay dưa hấu', price: 169000,
    colors: [['Đỏ dưa', '#ff5a5f', '#2f9e55', '#d3f3c9'], ['Vàng chanh', '#ffd93b', '#2f9e55', '#ffe3cc']],
    sizes: [80, 90, 100, 110, 120], out: [],
    fabric: 'Cotton lỗ thoáng khí', note: 'Áo và quần bán theo bộ. Vải mỏng nhẹ, hợp ngày nóng và đi biển.', wash: 'Giặt máy, nhanh khô' },
  // Adult pieces sold only in the Tet family set, so they stay out of the kids' grid.
  { id: 'ao-dai-bo', kind: 'aodaiMan', hidden: true, cat: 'Người lớn', name: 'Áo dài nam', price: 459000, sizes: ['S', 'M', 'L', 'XL'], out: [] },
  { id: 'ao-dai-me', kind: 'aodaiMom', hidden: true, cat: 'Người lớn', name: 'Áo dài nữ', price: 519000, sizes: ['S', 'M', 'L', 'XL'], out: [] }
];
PRODUCTS.filter(p => p.hidden).forEach(p => p.colors = PRODUCTS[0].colors);
// Sale windows by hour. Each item: [product, percent off, pieces for the window, pieces left]. Sample numbers.
// Keep every discount at or under 50% of the price just before the sale.
const SALES = [
  { from: 0, to: 12, items: [['ao-khung-long', 30, 40, 17], ['bo-dua-hau', 25, 30, 21], ['ao-mua-vit', 20, 25, 6]] },
  { from: 12, to: 18, items: [['vay-co-sen', 30, 30, 11], ['do-ngu-trang-sao', 35, 40, 24], ['ao-len-soc', 25, 20, 5]] },
  { from: 18, to: 24, items: [['yem-gau', 30, 25, 9], ['ao-khung-long', 35, 40, 28], ['ao-mua-vit', 30, 30, 14]] }
];
// Sample shop rules, in dong
const DAILY = [5000, 5000, 10000, 10000, 15000, 20000, 50000]; // voucher for each day in a row
const VOUCHER_MIN = 149000, SHIP = 25000, FREE_SHIP = 299000;
// Selling on Chuse. The 6% fee is a proposal. Shopee: 6% transaction + from 15.5% fixed (kids' fashion) + 3.000đ an order, GHN summary, 12/2026.
const CHUSE_FEE = .06, SHOPEE_FEE = .06 + .155, SHOPEE_ORDER = 3000;
const PALETTE = [['Đỏ', '#df4330', '#fff0d9', '#ffd6cc'], ['Hồng', '#ff8fa3', '#ffffff', '#ffe0e2'], ['Vàng', '#ffce3a', '#ffffff', '#fff1bd'], ['Xanh lá', '#3fae5a', '#ffe066', '#cdf0cf'], ['Xanh dương', '#2f6fe4', '#ffffff', '#c9e2ff'], ['Tím', '#8f6fd6', '#fff3b0', '#e8defc'], ['Nâu', '#b06a3b', '#ffe0b8', '#f8dcc0'], ['Đen', '#2b2f3a', '#ffffff', '#dfe3ec'], ['Trắng', '#ffffff', '#2f6fe4', '#ffd9a8']];
/* Every line Chuse sells. The menu, footer and search are drawn from this list.
   To add one: put it here, write its page in PAGES (app.js), style it under [data-world=<id>] (style.css), and give its products world: '<id>'. */
const WORLDS = [
  { id: 'kids', name: 'Đồ trẻ em', hash: '#home', bg: '#8ed3f7', types: ['Áo', 'Váy', 'Quần', 'Đồ bộ', 'Đồ ngủ'] },
  { id: 'nail', name: 'Nail & Spa', hash: '#nail', bg: '#2c0812', types: ['Sơn gel', 'Vẽ móng', 'Dưỡng tay', 'Gội dưỡng sinh'] }
];
// Only to preview the menu with many lines. Nothing is sold here.
const SAMPLE_WORLDS = [['Đồ người lớn', '#e9e2d6'], ['Điện tử', '#dfe5ee'], ['Đồ chơi', '#ffe28a'], ['Mẹ và bé', '#ffd9cf']].map(([name, bg]) => ({ name, bg, sample: true, types: [] }));

/* The Chuse duck: our own character, for the kids' world only. The clothespin on its head comes from the washing line. */
const duck = pose => `<svg class="duck ${pose}" viewBox="0 0 200 210" aria-hidden="true">
  <path d="M80 184v18h18M112 184v18h18" fill="none" stroke="#f07f1a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 116C8 98 16 88 28 98C42 110 56 106 72 100C104 88 152 100 153 140C154 176 122 192 92 192C52 192 30 158 20 116Z" fill="#ffce3a"/>
  <path d="M38 160C52 184 72 192 92 192C122 192 154 176 153 138C142 164 118 174 92 174C70 174 50 170 38 160Z" fill="#f2b32a"/>
  <g class="wing"><path d="M56 124C72 108 108 112 113 132C112 156 78 166 62 150C52 142 50 132 56 124Z" fill="#eea51f"/><path d="M68 140q12 10 28 4" fill="none" stroke="#ffce3a" stroke-width="4" stroke-linecap="round"/></g>
  <g class="head">
    <g transform="rotate(-20 106 24)"><rect x="96" y="-2" width="10" height="38" rx="3" fill="#e3ab63"/><rect x="108" y="-2" width="10" height="38" rx="3" fill="#c98b3f"/><path d="M95 16h24" stroke="#7d86a8" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="120" cy="64" r="42" fill="#ffce3a"/><circle cx="106" cy="80" r="8" fill="#ff9f6b" opacity=".75"/>
    <g class="eyes"><ellipse cx="122" cy="56" rx="6" ry="8" fill="#17224d"/><ellipse cx="148" cy="56" rx="5" ry="7.500" fill="#17224d"/><circle cx="124" cy="53" r="2.200" fill="#fff"/><circle cx="150" cy="53" r="2" fill="#fff"/></g>
    <path class="jaw" d="M136 76Q156 86 168 79Q160 95 138 88Z" fill="#d9661a"/><path d="M132 68Q160 56 184 72Q162 84 134 80Q128 74 132 68Z" fill="#f07f1a"/>
  </g>
  <path d="M82 98Q118 122 155 98L156 112Q118 138 81 113Z" fill="#d9301a"/><path d="M92 114l-8 28 18-4 4-18z" fill="#b5240f"/><g fill="#fff"><circle cx="100" cy="116" r="3"/><circle cx="118" cy="121" r="3"/><circle cx="136" cy="116" r="3"/></g>
</svg>`;
const basket = `<svg class="basket" viewBox="0 0 100 74" aria-hidden="true"><path d="M4 8h92l-10 58q-1 6-7 6H21q-6 0-7-6z" fill="#2f6fe4"/><path d="M0 4h100v14H0z" fill="#1f53b5"/><path d="M28 30v30M50 30v30M72 30v30" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`;

// Programmes a shop can switch on. The shop pays for them, so they only touch its own goods.
const PROMOS = { sale: { on: false, off: 20, till: '', items: [] }, combo: { on: false, two: 5, three: 10 }, voucher: { on: false, value: 20000, min: 200000 }, ship: { on: false, min: 300000 } };
const SAMPLE_SHOP = { name: 'Tiệm Mây', state: 'ok', info: { phone: '0900 000 000', type: 'person', area: 'TP. Hồ Chí Minh', street: 'Địa chỉ mẫu' }, promos: { ...PROMOS, combo: { on: true, two: 5, three: 8 } }, cats: ['Đồ mùa lạnh', 'Đồ đi chơi'], items: [
  { id: 'shopmau1', name: 'Áo len kẻ tím', price: 185000, cat: 'Áo', own: 'Đồ mùa lạnh', note: 'Len mềm, cổ tròn, tay bo.', fabric: 'Len pha cotton', wash: 'Giặt tay', colors: [5, 3], stock: { 90: 4, 100: 6, 110: 3 }, photos: [], kind: 'knit', ok: true, status: 'live' },
  { id: 'shopmau2', name: 'Váy chấm bi đỏ', price: 149000, cat: 'Váy', own: 'Đồ đi chơi', note: 'Váy xòe, cổ sen trắng.', fabric: 'Cotton', wash: '', colors: [0], stock: { 80: 2, 90: 5, 100: 5 }, photos: [], kind: 'dress', ok: true, status: 'wait' }] };
// Other sellers, made up, so the admin pages have something to check.
const SAMPLE_SHOPS = [
  { id: 'bong', name: 'Nhà Bống', state: 'ok', info: { phone: '0900 000 001', type: 'house', area: 'Đà Nẵng', street: 'Địa chỉ mẫu' }, items: [
    { id: 'bong1', name: 'Bộ thun cộc tay', price: 119000, cat: 'Đồ bộ', note: 'Áo và quần cùng vải, mặc nhà hay đi chơi đều được.', fabric: 'Cotton pha thun', wash: 'Giặt máy, lộn trái', colors: [4, 1], stock: { 80: 6, 90: 8, 100: 8, 110: 4 }, photos: [], kind: 'set', ok: true, status: 'live' },
    { id: 'bong2', name: 'Đồ ngủ dài tay', price: 159000, cat: 'Đồ ngủ', note: 'Vải mỏng vừa, hợp phòng máy lạnh.', fabric: 'Cotton 100%', wash: 'Giặt máy nước lạnh', colors: [1, 5], stock: { 90: 5, 100: 5, 110: 5 }, photos: [], kind: 'pj', ok: true, status: 'wait' }] },
  { id: 'tomtep', name: 'Tôm Tép Kids', state: 'wait', info: { phone: '0900 000 002', type: 'person', area: 'Cần Thơ', street: 'Địa chỉ mẫu' }, items: [
    { id: 'tomtep1', name: 'Áo thun in Elsa', price: 45000, cat: 'Áo', note: '', fabric: '', wash: '', colors: [4], stock: { 90: 20, 100: 20, 110: 20 }, photos: [], kind: 'tee', ok: true, status: 'wait' }] }
];
const TET = new Date(2027, 1, 6); // first day of the lunar new year

// size (cm) -> [from, to, about age, about weight]
const SIZES = {
  80: [75, 84, '1 tuổi', '9–11 kg'], 90: [85, 94, '2 tuổi', '11–13 kg'], 100: [95, 104, '3–4 tuổi', '13–16 kg'],
  110: [105, 114, '4–5 tuổi', '16–19 kg'], 120: [115, 124, '6–7 tuổi', '19–23 kg'], 130: [125, 134, '8–9 tuổi', '23–28 kg']
};

const CLIPS = [
  { product: 'ao-dai', scene: 'tet', lines: ['Tết này bé mặc gì?', 'Tà ngắn, chạy không vướng', 'Cổ thấp, nút bấm dễ cài'] },
  { product: 'ao-mua-vit', scene: 'rain', lines: ['Mưa thì mưa', 'Mũ che kín trán', 'Nhảy vũng nước vẫn khô'] },
  { product: 'vay-co-sen', scene: 'spin', lines: ['Xoay một vòng', 'Chân váy xòe tròn', 'Có quần lót trong'] },
  { product: 'yem-gau', scene: 'walk', lines: ['Túi gấu trước ngực', 'Dây chỉnh ba nấc', 'Bé cao lên vẫn mặc'] },
  { product: 'do-ngu-trang-sao', scene: 'night', lines: ['Tới giờ ngủ rồi', 'Vải modal mát', 'Không mác cổ, không ngứa'] },
  { product: 'ao-khung-long', scene: 'stomp', lines: ['Khủng long tới!', 'Hình thêu nổi', 'Giặt không bong'] }
];

let uid = 0;
const mirror = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;

const BODY = {
  tee: 'M70 22Q100 44 130 22L150 28L186 70L160 92L146 78L148 172Q100 180 52 172L54 78L40 92L14 70L50 28Z',
  dress: 'M74 22Q100 42 126 22L142 26L164 56L144 72L136 62L136 92Q150 130 174 186Q100 208 26 186Q50 130 64 92L64 62L56 72L36 56L58 26Z',
  knit: 'M72 24Q100 38 128 24L150 30Q174 66 184 142L158 148L146 88L148 172Q100 178 52 172L54 88L42 148L16 142Q26 66 50 30Z',
  aodai: 'M84 18L116 18L118 30L144 36Q166 72 178 134L154 140L140 86L137 108L158 194Q100 206 42 194L63 108L60 86L46 140L22 134Q34 72 56 36L82 30Z',
  aodaiMom: 'M84 18L116 18L118 30L146 36Q170 80 186 168L162 174L142 92Q134 112 140 132L160 268Q100 280 40 268L60 132Q66 112 58 92L38 174L14 168Q30 80 54 36L82 30Z',
  aodaiMan: 'M82 18L118 18L120 30L152 36Q174 84 186 172L160 178L147 98L150 240Q100 250 50 240L53 98L40 178L14 172Q26 84 48 36L80 30Z',
  overall: 'M68 70Q100 76 132 70L137 112L150 122L154 206L110 208L100 156L90 208L46 206L50 122L63 112Z',
  rain: 'M64 44Q62 4 100 4Q138 4 136 44L152 48L186 112L160 124L146 94L160 186Q100 200 40 186L54 94L40 124L14 112L48 48Z',
  pjTop: 'M72 22Q100 40 128 22L150 28Q172 60 182 118L158 124L146 82L147 124Q100 130 53 124L54 82L42 124L18 118Q28 60 50 28Z',
  pjPants: 'M60 122L140 122L150 206L110 208L100 158L90 208L50 206Z',
  setTop: 'M70 22Q100 42 130 22L150 28L182 66L158 86L146 74L147 122Q100 128 53 122L54 74L42 86L18 66L50 28Z',
  setPants: 'M56 122L144 122L156 180L106 186L100 158L94 186L44 180Z'
};

const star = (x, y, r, fill) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r;
    d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
};
const flower = (x, y, r, fill) => [0, 72, 144, 216, 288].map(a =>
  `<circle cx="${x}" cy="${y - r}" r="${r * .72}" fill="${fill}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#fff6d8"/>`;

// One garment in a 200 x 215 box, shoulders near y=22.
function garment(kind, color) {
  const [, c, e] = color, k = 'g' + (++uid), ink = '#17224d';
  const cut = (d, inner, fill = c) => {
    const id = k + (++uid);
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${inner}
      <path d="M122 0Q112 100 134 220H200V0Z" fill="${ink}" opacity=".13"/><path d="M0 0H58Q48 90 40 220H0Z" fill="#fff" opacity=".14"/></g>`;
  };
  const line = (d, o = .3, w = 2.5) => `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
  switch (kind) {
    case 'aodaiMom': case 'aodaiMan': {
      const man = kind === 'aodaiMan', ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${e}" stroke-width="2.5" opacity=".8"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="${e}" opacity=".8"/>`;
      return `<path d="M58 210H142L146 288H108L100 236L92 288H54Z" fill="#fff8ea"/>` +
        cut(BODY[kind], man ? [[74, 90], [126, 90], [100, 130], [74, 170], [126, 170], [100, 210], [38, 130], [164, 130]].map(a => ring(...a, 11)).join('')
          : flower(70, 246, 11, e) + flower(108, 254, 8, e) + flower(92, 222, 7, e) + flower(132, 236, 6, e) + flower(60, 212, 5, e) + flower(70, 66, 7, e) + flower(84, 84, 4, e)) +
        `<path d="M81 16Q100 24 119 16L120 31Q100 40 80 31Z" fill="${e}"/>` + line('M102 36Q116 52 141 62', .45) + `<circle cx="110" cy="44" r="3" fill="${e}"/><circle cx="124" cy="55" r="3" fill="${e}"/>` +
        line(man ? 'M147 130V200' : 'M140 134L150 226') + line(man ? 'M53 130V200' : 'M60 134L50 226');
    }
    case 'aodai':
      return `<path d="M58 180L142 180L146 213L108 213L100 190L92 213L54 213Z" fill="#fff8ea"/>` +
        cut(BODY.aodai, flower(76, 168, 9, e) + flower(118, 182, 7, e) + flower(98, 148, 5, e) + flower(66, 62, 6, e) + flower(54, 184, 5, e) +
          `<path d="M150 146L182 128L186 150Z M50 146L18 128L14 150Z" fill="${e}"/>`) +
        `<path d="M83 16Q100 24 117 16L118 31Q100 40 82 31Z" fill="${e}"/>` + line('M102 36Q116 52 139 62', .45) +
        `<circle cx="110" cy="44" r="3.4" fill="${e}"/><circle cx="124" cy="55" r="3.4" fill="${e}"/>` + line('M137 110L145 160') + line('M63 110L55 160');
    case 'dress': {
      let dots = '';
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) dots += `<circle cx="${20 + x * 20 + (y % 2) * 10}" cy="${64 + y * 17}" r="3" fill="${e}" opacity=".85"/>`;
      return cut(BODY.dress, dots + `<path d="M60 88H140V98H60Z" fill="${ink}" opacity=".18"/>`) +
        mirror(`<path d="M74 20Q86 36 100 40Q96 58 78 54Q64 46 66 24Z" fill="#fff"/>`) + `<circle cx="100" cy="62" r="3" fill="#fff"/><circle cx="100" cy="76" r="3" fill="#fff"/>` +
        line('M82 104Q74 150 66 190', .2) + line('M118 104Q128 150 136 190', .2);
    }
    case 'tee':
      return cut(BODY.tee, `<path d="M50 162H150V182H50Z" fill="${e}" opacity=".55"/>`) + `<path d="M70 22Q100 44 130 22" fill="none" stroke="${e}" stroke-width="8"/>` +
        `<g transform="translate(62 72)"><path d="M6 62Q0 40 16 34Q30 30 34 18Q36 2 54 2Q74 2 74 18Q74 28 60 28L56 30Q62 44 56 62H46V52H28V62Z" fill="${e}"/>
         <path d="M18 32L20 20L28 27L30 12L38 17L40 4L48 4Q36 8 34 20Q30 32 18 34Z" fill="${c === '#ffffff' ? '#ff8a34' : '#fff'}"/><circle cx="60" cy="12" r="3" fill="${ink}"/><path d="M62 21H72" stroke="${ink}" stroke-width="2"/></g>` +
        line('M54 78V120', .2) + line('M146 78V120', .2);
    case 'knit': {
      let s = '';
      for (let y = 50; y < 172; y += 26) s += `<path d="M0 ${y}Q100 ${y + 8} 200 ${y}V${y + 12}Q100 ${y + 20} 0 ${y + 12}Z" fill="${e}"/>`;
      return cut(BODY.knit, s + `<path d="M40 162H160V182H40ZM0 134L50 130V152H0ZM200 134L150 130V152H200Z" fill="${c}"/>`) +
        `<path d="M72 24Q100 40 128 24" fill="none" stroke="${c}" stroke-width="10"/>` + line('M72 29Q100 46 128 29', .25) + line('M54 90V150', .25) + line('M146 90V150', .25);
    }
    case 'overall':
      return mirror(`<path d="M72 78L58 20" stroke="${c}" stroke-width="12" stroke-linecap="round"/><circle cx="73" cy="80" r="5" fill="#ffd43b"/>`) +
        cut(BODY.overall, `<path d="M40 194H160V212H40Z" fill="#fff" opacity=".4"/>`) +
        `<circle cx="84" cy="90" r="7" fill="${e}"/><circle cx="116" cy="90" r="7" fill="${e}"/><path d="M78 92H122V108Q122 126 100 126Q78 126 78 108Z" fill="${e}"/><circle cx="91" cy="104" r="2.6" fill="${ink}"/><circle cx="109" cy="104" r="2.6" fill="${ink}"/><ellipse cx="100" cy="112" rx="7" ry="5" fill="#fff3e0"/><circle cx="100" cy="110" r="2.4" fill="${ink}"/>` +
        line('M56 130Q66 146 80 138', .35) + line('M144 130Q134 146 120 138', .35) + line('M100 134V156', .35);
    case 'rain':
      return cut(BODY.rain, `<path d="M20 174H180V200H20Z" fill="#fff" opacity=".6"/>`) + `<ellipse cx="100" cy="42" rx="25" ry="22" fill="${ink}" opacity=".35"/><path d="M78 24Q100 38 122 24L100 14Z" fill="${e}"/>` +
        `<circle cx="80" cy="16" r="4.5" fill="${ink}"/><circle cx="120" cy="16" r="4.5" fill="${ink}"/>` + line('M100 66V188') +
        [86, 114, 142].map(y => `<circle cx="108" cy="${y}" r="5" fill="${e}"/>`).join('') + line('M60 136H86', .4) + line('M122 136H144', .4);
    case 'pj':
      return cut(BODY.pjPants, star(74, 150, 8, e) + star(128, 172, 8, e) + star(68, 192, 6, e)) +
        cut(BODY.pjTop, star(72, 100, 7, e) + star(132, 96, 7, e) + star(40, 88, 6, e) + star(160, 92, 6, e)) +
        `<path d="M108 56A17 17 0 1 0 116 86A14 14 0 0 1 108 56Z" fill="${e}"/>` + `<path d="M72 22Q100 42 128 22" fill="none" stroke="${e}" stroke-width="6"/>` + line('M53 124Q100 131 147 124');
    default: {
      let seeds = '';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) seeds += `<ellipse cx="${24 + x * 24 + (y % 2) * 12}" cy="${56 + y * 18}" rx="2.4" ry="4.4" fill="${ink}"/>`;
      return cut(BODY.setPants, `<path d="M30 168H170V190H30Z" fill="#fff"/><path d="M30 174H170V190H30Z" fill="#7ed08e"/>`, e) +
        cut(BODY.setTop, seeds + `<path d="M40 112H160V130H40Z" fill="#fff"/><path d="M40 117H160V130H40Z" fill="${e}"/>`) + `<path d="M70 22Q100 42 130 22" fill="none" stroke="${e}" stroke-width="7"/>`;
    }
  }
}

const garmentSvg = (p, ci = 0, n = 0) => p.photos?.length ? `<img class="garment" src="${p.photos[n] || p.photos[0]}" alt="${p.name}">` : `<svg class="garment" viewBox="0 -4 200 ${p.hidden ? 286 : 222}" role="img" aria-label="${p.name}, màu ${p.colors[ci][0]}"><g transform="translate(0 ${p.kind.startsWith('aodai') ? -12 : 0})">${garment(p.kind, p.colors[ci])}</g></svg>`;

// A child wearing the garment, in a 200 x 330 box.
function kid(kind, color, hair = 0) {
  const skin = '#f3b98c', shade = '#e39f70', dark = '#2a1c1a';
  const long = ['aodai', 'knit', 'pj', 'rain'].includes(kind), pants = ['pj', 'overall', 'aodai'].includes(kind);
  const armY = kind === 'pj' ? 196 : 216;
  const arms = long
    ? `<circle cx="${kind === 'rain' ? 27 : 30}" cy="${kind === 'rain' ? 190 : armY - 4}" r="11" fill="${skin}"/>`
    : `<path d="M${kind === 'dress' ? 48 : 32} 142L16 192" stroke="${skin}" stroke-width="16" stroke-linecap="round"/>`;
  const leg = x => `<g class="leg l${x}"><path d="M${x} ${pants ? 268 : 236}V304" stroke="${pants ? shade : skin}" stroke-width="17" stroke-linecap="round"/><path d="M${x - 14} 318Q${x - 14} 300 ${x} 300Q${x + 13} 300 ${x + 13} 318Z" fill="${kind === 'rain' ? '#e23a26' : '#fff'}"/><path d="M${x - 15} 316H${x + 14}V322H${x - 15}Z" fill="#17224d"/></g>`;
  const under = kind === 'overall' ? `<g transform="translate(0 72)"><path d="${BODY.tee}" fill="#fff6e2"/></g>` : '';
  const hairs = [
    `<path d="M62 60Q58 18 100 18Q142 18 138 60Q124 36 100 40Q76 36 62 60Z" fill="${dark}"/>`,
    `<circle cx="58" cy="42" r="15" fill="${dark}"/><circle cx="142" cy="42" r="15" fill="${dark}"/><path d="M62 62Q56 18 100 18Q144 18 138 62Q132 40 100 34Q68 40 62 62Z" fill="${dark}"/>`
  ];
  return `<g class="kid"><g class="legs">${leg(82)}${leg(118)}</g>
    ${mirror(`<g class="arm">${arms}</g>`)}
    <path d="M90 84H110V106H90Z" fill="${shade}"/>${under}
    <g transform="translate(0 72)">${garment(kind, color)}</g>
    <g class="head">${kind === 'rain' ? `<circle cx="100" cy="58" r="48" fill="${color[1]}"/>` : ''}
      <circle cx="62" cy="62" r="7" fill="${shade}"/><circle cx="138" cy="62" r="7" fill="${shade}"/>
      <ellipse cx="100" cy="60" rx="38" ry="37" fill="${skin}"/>${hairs[hair]}
      ${kind === 'rain' ? `<path d="M58 50Q62 14 100 12Q138 14 142 50Q100 26 58 50Z" fill="${color[1]}"/><path d="M80 34Q100 50 120 34Q100 26 80 34Z" fill="${color[2]}"/><circle cx="84" cy="24" r="4" fill="${dark}"/><circle cx="116" cy="24" r="4" fill="${dark}"/>` : ''}
      <g class="eyes"><circle cx="86" cy="62" r="4" fill="${dark}"/><circle cx="114" cy="62" r="4" fill="${dark}"/></g>
      <circle cx="77" cy="73" r="6" fill="#f07f6a" opacity=".55"/><circle cx="123" cy="73" r="6" fill="#f07f6a" opacity=".55"/>
      <path d="M91 74Q100 84 109 74" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/></g></g>`;
}

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const SCENES = {
  tet: { hair: 1, bg: '#f7674f', back: `<circle cx="180" cy="300" r="190" fill="#ffb84d"/><path d="M-10 60Q90 70 150 20M60 52Q80 90 120 104M370 110Q300 100 262 40" stroke="#6b2a22" stroke-width="7" fill="none" stroke-linecap="round"/>` +
      [[30, 62], [76, 60], [112, 100], [140, 30], [276, 58], [320, 98], [96, 84]].map(([x, y]) => flower(x, y, 11, '#ffdf4f')).join('') + `<path d="M0 500Q180 466 360 500V640H0Z" fill="#b92b1c"/>`,
    front: many(9, i => `<g class="fall" style="--d:${-i * 1.1}s;--x:${(i * 47) % 350}px"><path d="M0 0Q9 -9 14 2Q8 12 0 0Z" fill="#ffe680"/></g>`) },
  rain: { hair: 0, bg: '#5aa9d6', back: `<path d="M30 90Q30 50 76 56Q96 20 140 44Q190 36 188 84Q188 104 160 104H60Q30 104 30 90Z" fill="#fff"/><path d="M220 140Q222 108 258 112Q280 88 312 110Q346 112 340 146Q336 158 316 158H240Q220 158 220 140Z" fill="#d8eefa"/><path d="M0 480Q180 450 360 480V640H0Z" fill="#2e7fb0"/><ellipse class="puddle" cx="180" cy="512" rx="124" ry="20" fill="#a9dcf5"/>`,
    front: many(22, i => `<path class="drop" style="--d:${-(i * .37) % 1.1}s" d="M${(i * 53) % 370} ${-20 - (i % 4) * 30}l-6 26" stroke="#e8f7ff" stroke-width="4" stroke-linecap="round"/>`) },
  spin: { hair: 1, bg: '#ffd43b', back: `<g class="rays">${many(12, i => `<path d="M180 300L140 -260L220 -260Z" fill="#ffe683" transform="rotate(${i * 30} 180 300)"/>`)}</g><path d="M0 490Q100 460 200 486T360 476V640H0Z" fill="#53b96a"/>`,
    front: many(6, i => `<g transform="translate(${20 + i * 64} ${540 + (i % 2) * 26})">${flower(0, 0, 9, i % 2 ? '#fff' : '#ff8fa3')}</g>`) },
  walk: { hair: 0, bg: '#9bdcf7', back: `<circle cx="286" cy="110" r="42" fill="#ffd43b"/><g class="hills far">${many(4, i => `<ellipse cx="${i * 240}" cy="500" rx="170" ry="120" fill="#a5dc9b"/>`)}</g><path d="M0 486H360V640H0Z" fill="#53b96a"/><g class="hills near">${many(8, i => `<g transform="translate(${i * 120} 470)"><path d="M0 26V-20" stroke="#8a5a3a" stroke-width="8"/><circle cy="-44" r="32" fill="#2f9e55"/><circle cx="-9" cy="-53" r="11" fill="#63c577"/></g>`)}</g>`, front: '' },
  night: { hair: 1, bg: '#232c66', back: `<circle cx="262" cy="118" r="54" fill="#ffe88a"/><circle cx="240" cy="104" r="46" fill="#232c66"/>` + many(14, i => `<g class="twinkle" style="--d:${-i * .4}s">${star((i * 83) % 350 + 6, 40 + (i * 57) % 330, 5 + i % 3 * 2, '#fff2ae')}</g>`) + `<path d="M0 484Q180 454 360 484V640H0Z" fill="#6a5fc0"/><path d="M0 520Q180 496 360 520V640H0Z" fill="#8f83de"/>`, front: '' },
  stomp: { hair: 0, bg: '#ff9a4a', back: `<path d="M-20 500L70 270L120 330L190 200L290 360L330 320L400 500Z" fill="#f2713a"/><path d="M190 200L160 256L190 246L216 264L226 258Z" fill="#fff0cf"/><path d="M0 486H360V640H0Z" fill="#8c3b2a"/><path d="M20 486Q0 420 30 390Q40 430 34 486ZM330 486Q300 440 340 400Q352 440 346 486Z" fill="#2f9e55"/>`, front: many(5, i => `<circle class="dust" style="--d:${-i * .12}s" cx="${100 + i * 40}" cy="506" r="9" fill="#ffd9b0"/>`) }
};

function sceneSvg(clip) {
  const p = PRODUCTS.find(x => x.id === clip.product), s = SCENES[clip.scene];
  return `<svg class="scene s-${clip.scene}" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="640" fill="${s.bg}"/>${s.back}
    <ellipse class="shadow" cx="180" cy="508" rx="74" ry="11" fill="#17224d" opacity=".25"/><g transform="translate(70 148) scale(1.1)">${kid(p.kind, p.colors[0], s.hair)}</g>${s.front}</svg>`;
}

// Nail & Spa art: slender forms, soft gradients, one light from the left.
const grad = (id, stops) => `<linearGradient id="${id}">${stops.map(([o, c, p = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${p}"/>`).join('')}</linearGradient>`;

const bottleSvg = () => `<svg class="bottle" viewBox="0 0 260 520" role="img" aria-label="Lọ sơn màu đang chọn">
  <defs>${grad('cap', [[0, '#0d0709'], [.18, '#6d5a5c'], [.3, '#1b1012'], [.8, '#0d0709'], [1, '#3a2a2d']])}${grad('glass', [[0, '#fff', .5], [.12, '#fff', .08], [.7, '#000', 0], [1, '#000', .45]])}${grad('sheen', [[0, '#fff', 0], [.5, '#fff', .55], [1, '#fff', 0]])}
  <clipPath id="body"><path d="M58 262Q58 248 74 248H186Q202 248 202 262V476Q202 494 184 494H76Q58 494 58 476Z"/></clipPath></defs>
  <ellipse cx="130" cy="500" rx="112" ry="13" fill="#000" opacity=".35"/>
  <path d="M96 20Q96 12 104 12H156Q164 12 164 20V226H96Z" fill="url(#cap)"/><path d="M96 206H164V211H96Z" fill="#e8d9cf" opacity=".7"/><path d="M104 226H156V250H104Z" fill="#160c0e"/>
  <path d="M46 262Q46 236 72 236H188Q214 236 214 262V480Q214 506 188 506H72Q46 506 46 480Z" fill="#fff" opacity=".16"/>
  <g clip-path="url(#body)"><path class="lacquer" d="M50 240H210V500H50Z"/><path d="M50 240H210V500H50Z" fill="url(#glass)"/><path class="sheen" d="M96 220H138L112 520H70Z" fill="url(#sheen)"/></g>
  <text x="130" y="384" text-anchor="middle" fill="#fff" font-family="Cormorant, serif" font-size="34" font-weight="500">chuse</text></svg>`;

const handSvg = () => {
  const f = [[70, 178, 46], [150, 84, 50], [234, 40, 52], [318, 78, 50], [396, 172, 42]];
  return `<svg class="nails" viewBox="0 0 470 420" role="img" aria-label="Năm móng tay sơn màu đang chọn"><defs>${grad('skin', [[0, '#f3cdb4'], [.45, '#e0a988'], [1, '#9c6250']])}${grad('gloss', [[0, '#fff', .55], [.35, '#fff', .05], [1, '#000', .35]])}</defs>` + f.map(([x, y, w]) => {
    const r = w * .33, nail = `M${x - r} ${y + 84}V${y + 24}C${x - r} ${y - 14} ${x - r * .6} ${y - 32} ${x} ${y - 32}C${x + r * .6} ${y - 32} ${x + r} ${y - 14} ${x + r} ${y + 24}V${y + 84}Q${x} ${y + 104} ${x - r} ${y + 84}Z`;
    return `<path d="M${x - w / 2} 430V${y + 34}Q${x - w / 2} ${y} ${x} ${y}T${x + w / 2} ${y + 34}V430Z" fill="url(#skin)"/><path class="lacquer" d="${nail}"/><path d="${nail}" fill="url(#gloss)"/><path d="M${x - r * .5} ${y + 66}V${y + 20}Q${x - r * .45} ${y - 4} ${x - r * .1} ${y - 14}" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }).join('') + `</svg>`;
};

// name, lacquer, page ground
const POLISH = [['Đỏ rượu', '#a3123a', '#2c0812'], ['Hồng sen', '#d01e62', '#430a25'], ['San hô', '#ee5f45', '#47140f'], ['Sữa dâu', '#eeb0b8', '#4c2530'], ['Tím khoai', '#7647b4', '#221338']];
// Sample services: name, detail, minutes, price
const SERVICES = [['Sơn gel một màu', 'Cắt da, dưỡng móng, sơn hai lớp', 60, 250000], ['Vẽ móng theo mẫu', 'Thợ vẽ tay từng ngón', 90, 420000], ['Dưỡng tay thảo mộc', 'Ngâm ấm, tẩy da chết, ủ sáp', 45, 320000], ['Gội dưỡng sinh', 'Gội thảo dược, xoa bóp vai cổ', 75, 380000]];
