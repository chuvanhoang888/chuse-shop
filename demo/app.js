{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), feed = $('#feed'), game = $('#game'), cartBox = $('#cart'), sheet = $('#sheet'), toast = $('#toast');
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), narrow = matchMedia('(max-width:700px)');
  const money = n => n.toLocaleString('vi-VN') + 'đ';
  const byId = id => PRODUCTS.find(p => p.id === id);
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('chuse.' + k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem('chuse.' + k, JSON.stringify(v)); } catch { /* private mode */ } };

  /* ---------- Shops: approved items join PRODUCTS, so grid, detail, cart and share treat them like any other ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const saved = load('seller', null), store = saved || structuredClone(SAMPLE_SHOP);
  store.open ??= !!saved; store.info ??= { ...SAMPLE_SHOP.info }; // until a shop is opened, the sample shop fills the shelves
  store.promos = { ...structuredClone(PROMOS), ...store.promos };
  store.state ??= 'ok'; // Chuse's verdict on the shop: wait, ok, back (papers sent back) or locked
  // What Chuse itself decides: fee, lines on the menu, its own goods, the other shops.
  const desk = { fee: Math.round(CHUSE_FEE * 1000) / 10, off: [], lines: [], goods: [], tweak: {}, shops: structuredClone(SAMPLE_SHOPS), ...load('admin', {}) };
  const fee = () => desk.fee / 100, feeText = () => desk.fee.toLocaleString('vi-VN') + '%';
  const BASE_WORLDS = [...WORLDS];
  const joinLines = () => WORLDS.splice(0, WORLDS.length, ...[...BASE_WORLDS, ...desk.lines.map(l => ({ ...l, hash: '#nganh-' + l.id }))].filter(w => !desk.off.includes(w.id)));
  joinLines();
  const selling = id => WORLDS.some(w => w.id === id);
  const blank = () => ({ id: null, name: '', price: 0, cat: 'Áo', own: '', note: '', fabric: '', wash: '', colors: [4], stock: {}, photos: [], kind: '', ok: false });
  let draft = load('draft', null) || blank();
  // s is the shop selling it; null means Chuse's own goods
  const asProduct = (it, s = store) => ({ id: it.id, kind: it.kind || 'tee', cat: it.cat, own: it.own, added: true, mine: s === store, seller: s?.id, shop: s && esc(s.name), title: it.name, name: esc(it.name), price: it.price,
    colors: it.colors.map(i => PALETTE[i]), sizes: Object.keys(it.stock).map(Number), out: Object.keys(it.stock).filter(s => !it.stock[s]).map(Number),
    photos: it.photos, fabric: esc(it.fabric || 'Shop chưa ghi'), wash: esc(it.wash || 'Shop chưa ghi'), note: esc(it.note) });
  function joinShop() {
    for (let i = PRODUCTS.length; i--;) if (PRODUCTS[i].added) PRODUCTS.splice(i, 1);
    for (const p of PRODUCTS) { // changes Chuse made to its built-in goods
      p.base ??= { price: p.price, out: p.out }; const t = desk.tweak[p.id] || {};
      p.price = t.price ?? p.base.price; p.out = t.off ? p.sizes : t.out ?? p.base.out;
    }
    for (const s of [null, store, ...desk.shops]) if (!s || s.state === 'ok') PRODUCTS.push(...(s ? s.items : desk.goods).filter(i => i.status === 'live').map(i => asProduct(i, s)));
  }
  joinShop();

  let height = load('height', 98), cart = load('cart', []).filter(i => byId(i.id)), liked = new Set(load('liked', []));
  let toShop = false; // scroll to the product grid after the next render
  let cat = 'Tất cả', query = '', homeScroll = 0, choice = null, view = 'hang', polish = 0;

  const sizeFor = h => +Object.keys(SIZES).find(s => h <= SIZES[s][1]) || 130;
  const inStock = (p, s) => p.sizes.includes(s) && !p.out.includes(s);
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M12 21C5 16 2 12.500 2 8.500A5 5 0 0112 6.500 5 5 0 0122 8.500C22 12.500 19 16 12 21z"/></svg>';

  /* ---------- Prices: every price on the page goes through priceOf ---------- */
  const slotNow = () => SALES.find(s => new Date().getHours() < s.to);
  const deal = p => p.mine ? (promoOn('sale') && store.promos.sale.items.includes(p.id) ? [p.id, store.promos.sale.off] : undefined) : slotNow().items.find(i => i[0] === p.id);
  const cut = (price, off) => Math.round(price * (1 - off / 100) / 1000) * 1000;
  const priceOf = p => { const d = deal(p); return d ? cut(p.price, d[1]) : p.price; };
  const priceHtml = p => deal(p) ? `${money(priceOf(p))} <s>${money(p.price)}</s>` : money(p.price);
  const badge = p => deal(p) ? `<span class="off">-${deal(p)[1]}%</span>` : '';
  const left = () => { const e = new Date(); e.setHours(slotNow().to, 0, 0, 0); const s = Math.max(0, Math.floor((e - Date.now()) / 1000)); return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); };
  const clock = () => `<b class="clock" data-clock role="timer" aria-label="Thời gian còn lại">${left()}</b>`;

  /* ---------- Vouchers: one a day, bigger each day in a row, no luck involved ---------- */
  const dayKey = (shift = 0) => { const d = new Date(); d.setDate(d.getDate() + shift); return d.toLocaleDateString('sv'); };
  let visit = load('visit', { last: '', run: 0 }), wallet = load('wallet', []).filter(v => v.till >= dayKey()), remind = load('remind', []);
  const doneToday = () => visit.last === dayKey();
  const run = () => doneToday() || visit.last === dayKey(-1) ? (doneToday() ? visit.run : visit.run % 7) : 0; // days already collected
  // One seller's part of the cart: its goods, its programmes, its parcel.
  function account(name, lines, { combo, voucher, ship }) {
    const sum = lines.reduce((n, i) => n + i.n * priceOf(i.p), 0), full = lines.filter(i => !deal(i.p)), pieces = full.reduce((n, i) => n + i.n, 0);
    const rate = !combo || pieces < 2 ? 0 : combo[pieces > 2 ? 1 : 0], next = combo && (pieces === 1 ? combo[0] : pieces === 2 && combo[1] > combo[0] ? combo[1] : 0);
    const off = Math.round(full.reduce((n, i) => n + i.n * i.p.price, 0) * rate / 1e5) * 1000, after = sum - off;
    const cutBy = voucher && after >= voucher.min ? voucher.value : 0, fee = ship != null && after >= ship ? 0 : SHIP;
    return { name, lines, sum, rate, combo: off, next, voucher: cutBy, tease: voucher && voucher.value && !cutBy ? { value: voucher.value, need: voucher.min - after } : null, goods: after - cutBy, ship: fee, free: ship, need: ship == null ? 0 : ship - after, total: after - cutBy + fee };
  }
  const chuseRules = () => ({ combo: [5, 10], voucher: { value: Math.max(0, ...wallet.map(v => v.value)), min: VOUCHER_MIN }, ship: FREE_SHIP });
  function bill() {
    const lines = cart.map((i, at) => ({ ...i, at, p: byId(i.id) })), ours = lines.filter(i => !i.p.shop), shop = lines.filter(i => i.p.mine);
    return [ours.length && account('Chuse', ours, chuseRules()), shop.length && account(esc(store.name), shop, shopRules()),
      ...desk.shops.map(s => { const theirs = lines.filter(i => i.p.seller === s.id); return theirs.length && account(esc(s.name), theirs, {}); })].filter(Boolean);
  }

  /* ---------- Shop programmes ---------- */
  const dayText = k => k.split('-').reverse().slice(0, 2).map(Number).join('/');
  const promoErr = { // a programme with an error stays off for buyers
    sale: s => !s.items.some(id => store.items.some(i => i.id === id)) ? 'Chọn ít nhất một món.' : s.off < 1 || s.off > 50 ? 'Mức giảm từ 1% đến 50%.' : !s.till || s.till < dayKey() ? 'Chọn ngày kết thúc từ hôm nay trở đi.' : '',
    combo: c => c.two < 1 || c.two > 50 || c.three > 50 ? 'Mức giảm từ 1% đến 50%.' : c.three < c.two ? 'Mua 3 phải giảm bằng hoặc hơn mua 2.' : '',
    voucher: v => v.value < 1000 ? 'Voucher từ 1.000đ trở lên.' : v.min < v.value * 2 ? `Đơn tối thiểu phải từ ${money(v.value * 2)}, gấp đôi voucher.` : '',
    ship: () => ''
  };
  const promoOn = k => store.promos[k].on && !promoErr[k](store.promos[k]);
  const promoSay = {
    sale: s => `Giảm ${s.off}% cho ${s.items.length} món, đến hết ${s.till ? dayText(s.till) : 'ngày bạn chọn'}`,
    combo: c => c.three > c.two ? `Mua 2 giảm ${c.two}%, mua 3 giảm ${c.three}%` : `Mua từ 2 món giảm ${c.two}%`,
    voucher: v => `Giảm ${money(v.value)} cho đơn từ ${money(v.min)}`,
    ship: s => s.min ? `Freeship đơn từ ${money(s.min)}` : 'Freeship mọi đơn'
  };
  const shopRules = () => { const { combo: c, voucher: v, ship: s } = store.promos; return { combo: promoOn('combo') ? [c.two, c.three] : null, voucher: promoOn('voucher') ? v : null, ship: promoOn('ship') ? s.min : null }; };
  const offers = () => ['combo', 'voucher', 'ship'].filter(promoOn).map(k => promoSay[k](store.promos[k]));

  /* ---------- Sale page ---------- */
  const dealCard = ([id, off, all, rest]) => { const p = byId(id); return `<article class="deal"><a href="#sp-${id}" data-id="${id}" style="background:${p.colors[0][3]}">${garmentSvg(p)}<span class="off">-${off}%</span></a>
      <h3><a href="#sp-${id}">${p.name}</a></h3><p class="price">${money(cut(p.price, off))} <s>${money(p.price)}</s></p><div class="stock"><i style="width:${rest / all * 100}%"></i><span>Còn ${rest} trên ${all} cái</span></div><button class="btn" data-act="pick" data-id="${id}">Chọn size</button></article>`; };
  const hours = s => `${s.from}:00–${s.to}:00`;
  let fresh = -1; // the pocket just opened: the duck pops out of it
  function salePage() {
    const now = slotNow(), later = SALES.filter(s => s.from >= now.to), next = later.length ? later : [SALES[0]], d = run();
    const week = ['bo-dua-hau', 'ao-khung-long', 'vay-co-sen', 'ao-mua-vit', 'do-ngu-trang-sao', 'yem-gau', 'ao-dai'].map(byId);
    main.innerHTML = `<section class="saleHero"><div class="saleTop"><h1>Săn sale</h1><p>Đang giảm, hết lúc ${now.to}:00</p>${clock()}</div><div class="deals">${now.items.map(dealCard).join('')}</div></section>
      <section class="pockets"><div class="heroText"><h2>Lục túi áo, mỗi ngày một voucher</h2><p>Ghé liên tục thì voucher lớn dần. Bỏ một ngày thì bắt đầu lại từ đầu.</p></div>
        ${lineUp(week, (p, i) => { const st = i === fresh ? 'got fresh' : i < d ? 'got' : i === d && !doneToday() ? 'today' : 'wait'; return `<button class="swing ${st}" data-swing data-act="pocket" ${st === 'today' ? '' : 'disabled'} aria-label="Ngày ${i + 1}, voucher ${money(DAILY[i])}${i < d ? ', đã nhận' : ''}"><i class="peg"></i><i class="peg r"></i>${garmentSvg(p)}${i === fresh ? `<span class="peek"><span>${duck('happy')}<b>${DAILY[i] / 1000}k</b></span><i></i></span>` : ''}<span class="tag">${i < d ? 'Đã nhận' : DAILY[i] / 1000 + 'k'}</span></button>`; })}
        <p class="walletLine">${wallet.length ? `Bạn có ${wallet.length} voucher, lớn nhất ${money(Math.max(...wallet.map(v => v.value)))}. Giỏ hàng tự dùng voucher lớn nhất khi mua từ ${money(VOUCHER_MIN)} hàng Chuse.` : `Voucher dùng khi mua từ ${money(VOUCHER_MIN)} hàng Chuse, trong 7 ngày.`}</p></section>
      <section class="band"><div class="bandHead"><h2>Sắp giảm</h2></div>${next.map(s => { const key = hours(s), on = remind.includes(key); return `<div class="nextSlot"><div><h3>${later.length ? 'Hôm nay' : 'Ngày mai'}, ${key}</h3><button class="pill" data-act="remind" data-v="${key}" aria-pressed="${on}">${on ? 'Sẽ nhắc bạn' : 'Nhắc tui'}</button></div><div class="soon">${s.items.map(([id, off]) => `<a href="#sp-${id}"><span class="thumb" style="background:${byId(id).colors[0][3]}">${garmentSvg(byId(id))}</span><span><b>${byId(id).name}</b>Giảm ${off}%, còn ${money(cut(byId(id).price, off))}</span></a>`).join('')}</div></div>`; }).join('')}</section>
      ${PRODUCTS.some(p => p.mine && deal(p)) ? `<section class="band"><div class="bandHead"><h2>Shop đang giảm</h2></div><div class="grid">${PRODUCTS.filter(p => p.mine && deal(p)).map(card).join('')}</div></section>` : ''}
      <section class="rules"><div><h3>Mua 2 giảm 5%, mua 3 giảm 10%</h3><p>Tự trừ trong giỏ, tính trên hàng Chuse không sale.</p></div><div><h3>Freeship từ ${money(FREE_SHIP)}</h3><p>Tính trên hàng của Chuse. Dưới mức đó phí ship ${money(SHIP)}. Shop khác gửi hàng riêng.</p></div><div><h3>Giá gạch là giá thật</h3><p>Chuse chỉ gạch đúng giá đang bán ngay trước giờ sale.</p></div></section>`;
  }

  /* ---------- Seller page ---------- */
  const keep = () => { // photos can fill the browser's storage, so this one reports failure
    try { localStorage.setItem('chuse.seller', JSON.stringify(store)); localStorage.setItem('chuse.draft' + (bench === 'chuse' ? 'Chuse' : ''), JSON.stringify(draft)); localStorage.setItem('chuse.admin', JSON.stringify(desk)); }
    catch { say('Trình duyệt hết chỗ lưu. Bớt ảnh rồi thử lại'); return false; }
    joinShop(); cart = cart.filter(i => byId(i.id)); sync(); return true;
  };
  // The posting form serves both shops and Chuse, each with its own draft.
  let bench = 'shop';
  const drafts = { chuse: load('draftChuse', null) || blank() };
  function useDraft(who) { if (bench === who) return; drafts[bench] = draft; draft = drafts[who]; bench = who; addStep = 1; }
  const digits = v => +String(v).replace(/\D/g, '').slice(0, 9);
  const field = (f, label, html, hint = '') => `<div class="fld" data-err="${f}"><label for="f-${f}">${label}</label>${html}${hint ? `<small>${hint}</small>` : ''}<p class="err" id="e-${f}"></p></div>`;
  const text = (f, ph, max) => `<input id="f-${f}" data-f="${f}" maxlength="${max}" placeholder="${ph}" value="${esc(draft[f])}" autocomplete="off">`;
  const pick = (f, list) => `<select id="f-${f}" data-f="${f}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === draft[f] ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const KINDS = [['tee', 'Áo thun'], ['knit', 'Áo len'], ['dress', 'Váy'], ['overall', 'Yếm'], ['set', 'Đồ bộ'], ['pj', 'Đồ ngủ']];

  const photosHtml = () => `<div class="shots">${draft.photos.map((src, i) => `<div><img src="${src}" alt="Ảnh ${i + 1}">${i ? `<button type="button" data-act="cover" data-i="${i}">Làm bìa</button>` : '<span>Ảnh bìa</span>'}<button type="button" class="x" data-act="dropPhoto" data-i="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></div>`).join('')}
      ${draft.photos.length < 5 ? `<label class="addShot"><input type="file" id="f-photos" accept="image/*" multiple><b>+</b>Thêm ảnh</label>` : ''}</div>
      ${draft.photos.length ? '' : `<p class="or">Chưa có ảnh? Mượn hình vẽ để thử:</p><div class="kinds" role="group" aria-label="Hình vẽ mẫu">${KINDS.map(([k, t]) => `<button type="button" data-act="kind" data-v="${k}" aria-pressed="${draft.kind === k}" aria-label="${t}">${garmentSvg({ kind: k, name: t, colors: [PALETTE[draft.colors[0] ?? 4]] })}</button>`).join('')}</div>`}`;
  const colorsHtml = () => `<div class="swatches">${PALETTE.map((k, i) => `<button type="button" data-act="hue" data-i="${i}" aria-pressed="${draft.colors.includes(i)}" aria-label="${k[0]}"><i style="background:${k[1]}"></i></button>`).join('')}</div><small>${draft.colors.map(i => PALETTE[i][0]).join(', ') || 'Chưa chọn màu'}</small>`;
  const sizesHtml = () => `<div class="sizeBoxes">${Object.keys(SIZES).map(s => { const on = s in draft.stock; return `<div class="sizeBox ${on ? 'on' : ''}"><button type="button" data-act="sizeOn" data-v="${s}" aria-pressed="${on}"><b>${s}</b><small>${SIZES[s][0]}–${SIZES[s][1]} cm, ${SIZES[s][2]}</small></button>${on ? `<div class="count3"><button type="button" data-act="sizeStep" data-v="${s}" data-i="-1" aria-label="Bớt một cái size ${s}">−</button><input data-size="${s}" inputmode="numeric" value="${draft.stock[s]}" aria-label="Số cái size ${s}"><button type="button" data-act="sizeStep" data-v="${s}" data-i="1" aria-label="Thêm một cái size ${s}">+</button></div>` : ''}</div>`; }).join('')}</div>
      <div class="chips fill">${Object.keys(draft.stock).length ? `<span>Đặt mỗi size đã chọn</span>${[5, 10, 20].map(n => `<button type="button" data-act="fillStock" data-v="${n}">${n} cái</button>`).join('')}` : '<button type="button" data-act="allSizes">Chọn hết size</button>'}</div>`;

  function previewHtml() {
    const own = bench === 'chuse', p = asProduct({ ...draft, id: 'xem-truoc', name: draft.name || 'Tên món đồ', colors: draft.colors.length ? draft.colors : [4] }, own ? null : store), empty = !draft.photos.length && !draft.kind;
    const shopee = Math.max(0, draft.price - Math.round(draft.price * SHOPEE_FEE) - SHOPEE_ORDER), chuse = Math.round(draft.price * (1 - fee()));
    const row = (t, v, c) => `<div class="keepRow ${c}"><span>${t}</span><b>${money(v)}</b><i style="width:${draft.price ? v / draft.price * 100 : 0}%"></i></div>`;
    return `<h2>Khách sẽ thấy</h2><article class="card"><div class="pic" style="background:${p.colors[0][3]}">${empty ? '<span class="noPic">Ảnh bìa hiện ở đây</span>' : garmentSvg(p)}</div>
        <div class="cardText"><h3>${p.name}</h3><p class="price">${money(draft.price)}</p>${own ? '' : `<p class="by">${p.shop}</p>`}</div></article>${own ? '' : `
      <div class="keepBox"><h3>Bán một cái, shop nhận</h3>${draft.price ? row(`Trên Chuse, phí ${feeText()}`, chuse, 'us') + row('Trên Shopee, khoảng', shopee, '') + `<p>Chênh khoảng <b>${money(chuse - shopee)}</b> mỗi cái.</p>` : '<p>Nhập giá bán để xem.</p>'}
        <small>Mức ${feeText()} của Chuse là dự kiến. Phí Shopee lấy mức thấp cho shop thường bán đồ trẻ em (6% + 15,5% + 3.000đ mỗi đơn) theo <a href="https://ghn.vn/blogs/tip-ban-hang/tong-hop-cac-loai-phi-ban-hang-tren-shopee-moi-nhat" target="_blank" rel="noopener">GHN</a>, chưa tính quảng cáo.</small></div>`}`;
  }
  const STATUS = { wait: 'Chờ duyệt', live: 'Đang bán', off: 'Đang ẩn', back: 'Bị trả lại' };
  let dropping = null;
  let only = 'all', sent = null;
  const pieces = it => Object.values(it.stock).reduce((a, b) => a + b, 0);
  const FILTERS = { all: ['Tất cả', () => true], live: ['Đang bán', i => i.status === 'live'], wait: ['Chờ duyệt', i => i.status === 'wait'], back: ['Bị trả lại', i => i.status === 'back'], out: ['Hết hàng', i => !pieces(i)], off: ['Đang ẩn', i => i.status === 'off'] };
  const filterHtml = () => Object.entries(FILTERS).map(([k, [t, f]]) => `<button data-act="only" data-v="${k}" aria-pressed="${k === only}">${t} ${store.items.filter(f).length}</button>`).join('');
  const listHtml = () => store.items.filter(FILTERS[only][1]).map(it => { const p = asProduct(it); return `<li><span class="thumb" style="background:${p.colors[0][3]}">${garmentSvg(p)}</span>
      <div class="what"><h3>${p.name}</h3><p>${priceHtml(p)}, ${pieces(it) ? `còn ${pieces(it)} cái` : 'hết hàng'}${it.own ? `, ${esc(it.own)}` : ''}</p>${it.status === 'back' ? `<p class="err">${esc(it.reason)}</p>` : ''}</div><span class="state ${it.status}">${STATUS[it.status]}</span>
      <div class="doing">${['live', 'off'].includes(it.status) ? `<button data-act="hide" data-id="${it.id}">${it.status === 'live' ? 'Ẩn' : 'Bán lại'}</button>` : ''}${byId(it.id) ? `<a href="#sp-${it.id}">Xem</a>` : ''}<button data-act="editItem" data-id="${it.id}" class="${it.status === 'back' ? 'ok' : ''}">${it.status === 'back' ? 'Sửa và gửi lại' : 'Sửa'}</button><button data-act="copyItem" data-id="${it.id}">Chép món</button><button data-act="removeItem" data-id="${it.id}" class="${dropping === it.id ? 'sure' : ''}">${dropping === it.id ? 'Xóa hẳn?' : 'Xóa'}</button></div></li>`; }).join('')
    || `<li class="none">${store.items.length ? 'Không có món nào ở mục này.' : 'Shop chưa có món nào. Bấm “Đăng món” để bắt đầu.'}</li>`;
  const catsHtml = () => store.cats.map((c, i) => `<li><input id="cat-${i}" data-cat-i="${i}" value="${esc(c)}" maxlength="30" aria-label="Tên danh mục ${i + 1}"><span>${store.items.filter(x => x.own === c).length} món</span><button data-act="dropCat" data-i="${i}" aria-label="Xóa danh mục ${esc(c)}">Xóa</button></li>`).join('');
  const ownList = () => [['', 'Không xếp vào danh mục riêng'], ...store.cats.map(c => [c, c])];

  const amount = n => n ? n.toLocaleString('vi-VN') : '';
  const PROMO_UI = {
    sale: ['Giảm giá theo đợt', 'Chọn món, chọn phần trăm. Khách thấy giá mới và giá cũ gạch ngang.', s => `<fieldset><legend>Món được giảm</legend><div class="tick">${store.items.map(i => `<label><input type="checkbox" data-sale="${i.id}" ${s.items.includes(i.id) ? 'checked' : ''}><span>${esc(i.name)}</span></label>`).join('') || 'Shop chưa có món nào.'}</div></fieldset>${num('sale.off', 'Giảm', '%')}<label><span>Đến hết ngày</span><input type="date" data-p="sale.till" min="${dayKey()}" value="${s.till}"></label><small>Tối đa 50% giá bán ngay trước đợt giảm, theo luật khuyến mại.</small>`],
    combo: ['Mua nhiều giảm', 'Khách lấy thêm món thì được bớt. Không tính món đang giảm giá.', () => num('combo.two', 'Mua 2 giảm', '%') + num('combo.three', 'Mua 3 trở lên giảm', '%')],
    voucher: ['Voucher của shop', 'Giỏ hàng tự trừ khi đủ tiền, khách không phải nhập mã.', () => num('voucher.value', 'Giảm', 'đ') + num('voucher.min', 'Cho đơn từ', 'đ')],
    ship: ['Freeship của shop', 'Shop trả phí ship thay khách.', () => num('ship.min', 'Cho đơn từ', 'đ') + '<small>Để trống là freeship mọi đơn.</small>']
  };
  const num = (key, label, unit) => { const [k, f] = key.split('.'); return `<label><span>${label}</span><span class="unit"><input data-p="${key}" inputmode="numeric" value="${amount(store.promos[k][f])}"><i>${unit}</i></span></label>`; };
  const promoState = k => { const p = store.promos[k], err = p.on && promoErr[k](p); return p.on ? err ? `<b class="err">${err}</b>` : `<b class="live">${promoSay[k](p)}</b>` : 'Đang tắt'; };
  const promosHtml = () => Object.entries(PROMO_UI).map(([k, [name, about, form]]) => { const p = store.promos[k]; return `<li class="${p.on ? 'on' : ''}"><label class="switch"><input type="checkbox" role="switch" data-promo="${k}" ${p.on ? 'checked' : ''}><i></i><span><b>${name}</b>${about}</span></label><p class="promoState" id="ps-${k}" aria-live="polite">${promoState(k)}</p>${p.on ? `<div class="promoSet">${form(p)}</div>` : ''}</li>`; }).join('');

  // Warn only, never block: the shop decides. Checks every item at 1 to 3 pieces, not just the one being tried.
  const tooDeep = () => store.items.flatMap(i => { const p = asProduct(i), n = [1, 2, 3].find(n => account('', [{ p, n }], shopRules()).goods < p.price * n / 2); return n ? [`${p.name} (mua ${n} cái)`] : []; });
  let trial = { id: '', n: 2 };
  function trialHtml() {
    const it = store.items.find(i => i.id === trial.id) || store.items[0];
    if (!it) return '<h3>Thử một đơn</h3><p>Đăng món đầu tiên để thử.</p>';
    const p = asProduct(it), a = account('', [{ p, n: trial.n }], shopRules()), list = p.price * trial.n, cost = Math.round(a.goods * fee()), pays = a.ship ? 0 : SHIP, gets = a.goods - cost - pays, deep = tooDeep();
    const row = (t, v, c = '') => `<div class="sumRow ${c}"><span>${t}</span><b>${v}</b></div>`;
    return `<h3>Thử một đơn</h3><div class="trialPick"><select id="trialItem" aria-label="Món để thử">${store.items.map(i => `<option value="${i.id}" ${i === it ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select><div class="chips" role="group" aria-label="Số cái">${[1, 2, 3].map(n => `<button type="button" data-act="trialN" data-v="${n}" aria-pressed="${n === trial.n}">${n} cái</button>`).join('')}</div></div>
      <div>${row('Giá niêm yết', money(list))}${list > a.sum ? row('Giảm giá theo đợt', '-' + money(list - a.sum), 'minus') : ''}${a.combo ? row(`Mua nhiều giảm ${a.rate}%`, '-' + money(a.combo), 'minus') : ''}${a.voucher ? row('Voucher của shop', '-' + money(a.voucher), 'minus') : ''}${row(`Phí Chuse ${feeText()}`, '-' + money(cost), 'minus')}${pays ? row('Shop trả ship', '-' + money(pays), 'minus') : ''}<div class="total"><span>Shop nhận</span><b>${money(gets)}</b></div></div>
      ${deep.length ? `<p class="err">Đang giảm hơn nửa giá: ${deep.join(', ')}. Xem lại kẻo lỗ.</p>` : ''}<small>Phí ${feeText()} tính trên tiền hàng sau giảm. Phí ship ${money(SHIP)} là số mẫu. Chưa trừ vốn.</small>`;
  }
  const promoChanged = k => { keep(); show('#ps-' + k, promoState(k)); show('#trial', trialHtml()); show('#mineList', listHtml()); };

  /* ---------- Opening a shop: three short steps ---------- */
  const TYPES = { person: ['Cá nhân', 'Tự bán, chưa đăng ký kinh doanh', ['CCCD gắn chip', 'Mã số thuế cá nhân', 'Tài khoản ngân hàng cùng tên']],
    house: ['Hộ kinh doanh', 'Có giấy đăng ký hộ kinh doanh', ['Giấy đăng ký hộ kinh doanh', 'CCCD của chủ hộ', 'Mã số thuế', 'Tài khoản ngân hàng cùng tên chủ hộ']],
    firm: ['Công ty', 'Có giấy đăng ký doanh nghiệp', ['Giấy đăng ký doanh nghiệp', 'CCCD người đại diện', 'Mã số thuế công ty', 'Tài khoản ngân hàng của công ty']] };
  const newReg = () => ({ step: 1, name: '', phone: '', type: 'person', area: '', street: '', id: false, agree: false });
  let reg = load('reg', null) || newReg();
  const phoneOk = v => /^0\d{9}$/.test(v.replace(/[\s.]/g, ''));
  const stepsHtml = (names, at, act) => `<ol class="steps">${names.map((t, i) => `<li class="${i + 1 < at ? 'done' : ''}"><button type="button" data-act="${act}" data-v="${i + 1}" ${i + 1 === at ? 'aria-current="step"' : ''}><i>${i + 1 < at ? '✓' : i + 1}</i>${t}</button></li>`).join('')}</ol>`;
  const regField = (f, label, ph, more = '', hint = '') => field(f, label, `<input id="f-${f}" data-r="${f}" placeholder="${ph}" value="${esc(reg[f])}" ${more}>`, hint);
  const regTick = (f, t) => `<div class="fld" data-err="${f}"><label class="agree"><input type="checkbox" id="f-${f}" data-r="${f}" ${reg[f] ? 'checked' : ''}><span>${t}</span></label><p class="err" id="e-${f}"></p></div>`;
  const regErrs = n => n === 1 ? { name: reg.name.trim().length < 3 && 'Tên shop cần ít nhất 3 chữ cái.', phone: !phoneOk(reg.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0.' }
    : n === 2 ? { area: reg.area.trim().length < 2 && 'Nhập tỉnh hoặc thành phố.', street: reg.street.trim().length < 5 && 'Nhập số nhà, tên đường, phường xã.' }
    : { id: !reg.id && 'Bấm chọn để xác thực thử.', agree: !reg.agree && 'Cần đồng ý mới mở shop được.' };
  const REG = {
    1: () => `<h2>Shop của bạn</h2>${regField('name', 'Tên shop', 'Tiệm đồ bé Na', 'maxlength="40" autocomplete="off"', 'Khách thấy tên này. Đổi lại lúc nào cũng được.')}
        ${regField('phone', 'Số điện thoại', '0901 234 567', 'type="tel" maxlength="13" autocomplete="tel"', 'Chuse gọi khi có đơn cần hỏi.')}
        <fieldset class="types"><legend>Bạn bán với tư cách</legend>${Object.entries(TYPES).map(([k, t]) => `<label><input type="radio" name="type" data-r="type" value="${k}" ${reg.type === k ? 'checked' : ''}><span><b>${t[0]}</b>${t[1]}</span></label>`).join('')}</fieldset>`,
    2: () => `<h2>Nơi lấy hàng</h2><p>Có đơn thì shipper tới đây lấy.</p>${regField('area', 'Tỉnh hoặc thành phố', 'TP. Hồ Chí Minh', 'maxlength="40" autocomplete="address-level1"')}
        ${regField('street', 'Địa chỉ', 'Số nhà, tên đường, phường xã', 'maxlength="120" autocomplete="street-address"')}`,
    3: () => `<h2>Xác thực người bán</h2><p>Luật yêu cầu sàn biết rõ ai đang bán. ${TYPES[reg.type][0]} cần các giấy này:</p><ul class="docs">${TYPES[reg.type][2].map(d => `<li>${d}</li>`).join('')}</ul>
        <p class="note">Bản demo không thu giấy tờ hay số tài khoản thật.</p>
        ${regTick('id', 'Dùng giấy tờ mẫu để xác thực thử')}${regTick('agree', `Tui đồng ý phí ${feeText()} mỗi món bán được, nhận lại hàng nếu giao sai mô tả, và chỉ bán đồ có giấy công bố hợp quy`)}`
  };
  function openPage() {
    main.innerHTML = `<section class="sellTop"><div><h1>Mở shop trên Chuse</h1><p>Ba bước ngắn, xong là đăng món được ngay.</p></div><button class="pill dark" data-act="tryShop">Xem thử bằng shop mẫu</button></section>
      <div class="sell"><form id="regForm" novalidate>${stepsHtml(['Shop của bạn', 'Nơi lấy hàng', 'Xác thực'], reg.step, 'regStep')}${REG[reg.step]()}
        <div class="sendRow">${reg.step > 1 ? `<button class="pill" type="button" data-act="regStep" data-v="${reg.step - 1}">Quay lại</button>` : ''}<button class="btn" type="submit">${reg.step < 3 ? 'Tiếp theo' : 'Mở shop'}</button></div></form>
        <aside class="keepBox"><h3>Chuẩn bị sẵn</h3><ul class="docs">${['Số điện thoại', 'Địa chỉ lấy hàng', ...TYPES[reg.type][2]].map(d => `<li>${d}</li>`).join('')}</ul><h3>Phí</h3><p>Dự kiến ${feeText()} mỗi món bán được. Mở shop và đăng món không mất tiền.</p></aside></div>`;
  }
  // Walks to step n, stopping at the first step that still has a problem.
  function regTo(n) {
    for (let i = 1; i < n; i++) if (Object.values(regErrs(i)).some(Boolean)) { reg.step = i; save('reg', reg); openPage(); flag(regErrs(i)); return; }
    if (n > 3) {
      Object.assign(store, { name: reg.name.trim(), cats: [], items: [], promos: structuredClone(PROMOS), open: true, state: 'wait', reason: '', info: { phone: reg.phone, type: reg.type, area: reg.area.trim(), street: reg.street.trim() } });
      draft = blank(); addStep = 1; reg = newReg(); save('reg', reg); keep(); render(); return say('Shop đã mở. Đăng món đầu tiên nào');
    }
    reg.step = n; save('reg', reg); openPage(); toForm();
  }
  const toForm = () => { const s = $('.steps'); if (s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: 'center' }); const h = $('.sell h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); };

  /* ---------- Seller centre: one job per page ---------- */
  const TABS = { 'ban-hang': 'Hàng của shop', 'dang-mon': 'Đăng món', 'khuyen-mai': 'Khuyến mãi', 'danh-muc': 'Danh mục', 'ho-so': 'Thông tin shop' };
  const SHOP_NEWS = { wait: ['Chuse đang xem hồ sơ shop', 'Cứ đăng món trước. Hồ sơ được duyệt thì món đã duyệt lên trang chính.'], back: ['Hồ sơ shop cần sửa', ''], locked: ['Shop đang bị khóa', ''] };
  const shopNews = () => { const n = SHOP_NEWS[store.state]; return n ? `<section class="sentBox ${store.state}"><div><h2>${n[0]}</h2><p>${n[1] || esc(store.reason)}</p></div>${store.state === 'back' ? '<button class="btn" data-act="resend">Gửi lại hồ sơ</button>' : ''}</section>` : ''; };
  const centre = (tab, body) => () => {
    useDraft('shop');
    if (!store.open) return openPage();
    main.innerHTML = `<section class="shopBar"><span class="face" id="barFace">${esc(store.name[0].toUpperCase())}</span><div><h1 id="barName">${esc(store.name)}</h1><p>${store.items.filter(i => i.status === 'live').length} món đang bán, phí ${feeText()}</p></div><a class="pill dark" href="#gian-hang">Xem gian hàng</a></section>
      <nav class="sellNav" aria-label="Quản lý shop">${Object.entries(TABS).map(([k, t]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${shopNews()}${body()}`;
    const nav = $('.sellNav'), now = $('[aria-current]', nav); nav.scrollLeft = now.offsetLeft - nav.offsetLeft - 20;
  };
  const itemsPage = centre('ban-hang', () => {
    const todo = [['Đăng món đầu tiên', store.items.length, 'dang-mon'], ['Tạo danh mục riêng', store.cats.length, 'danh-muc'], ['Bật một khuyến mãi', Object.keys(store.promos).some(promoOn), 'khuyen-mai']], just = store.items.find(i => i.id === sent);
    return `${just ? `<section class="sentBox"><div><h2>Đã gửi “${esc(just.name)}”</h2><p>Chuse xem ảnh và giấy tờ rồi cho lên trang chính.</p></div><a class="btn" href="#dang-mon">Đăng món nữa</a></section>` : ''}
      ${todo.every(t => t[1]) ? '' : `<section class="band todo"><h2>Việc nên làm</h2><ul>${todo.map(([t, ok, to]) => `<li class="${ok ? 'done' : ''}"><i>${ok ? '✓' : ''}</i>${ok ? `<span>${t}</span>` : `<a href="#${to}">${t}</a>`}</li>`).join('')}</ul></section>`}
      <section class="band stockList"><div class="bandHead"><div class="chips" role="group" aria-label="Lọc hàng" id="onlyBar">${filterHtml()}</div><a class="btn" href="#dang-mon">Đăng món</a></div><ul id="mineList">${listHtml()}</ul><p class="hint">Món mới phải chờ Chuse duyệt. Đang xem demo thì đóng vai Chuse ở <a href="#quan-tri">trang quản trị</a>. Mọi thứ lưu trên máy bạn, chưa gửi đi đâu.</p></section>`;
  });

  let addStep = 1;
  const NOTES = ['Vải mềm', 'Lưng thun co giãn', 'Cổ rộng, dễ mặc', 'Có túi', 'Không có mác cổ'];
  const getsHtml = () => bench === 'chuse' ? '' : draft.price ? `Bán một cái, shop nhận <b>${money(Math.round(draft.price * (1 - fee())))}</b> sau phí ${feeText()}.` : 'Nhập giá để biết shop nhận bao nhiêu.';
  const guess = name => { const n = plain(name).trim(); return [['do ngu', 'Đồ ngủ'], ['do bo', 'Đồ bộ'], ['bo ', 'Đồ bộ'], ['vay', 'Váy'], ['dam', 'Váy'], ['quan', 'Quần'], ['yem', 'Quần'], ['ao', 'Áo']].find(([k]) => n.startsWith(k))?.[1]; };
  const ADD = {
    1: () => `<h2>${draft.id ? 'Sửa ảnh và tên' : 'Món này là gì?'}</h2><div class="fld" data-err="photos"><span class="lab">Ảnh, tối đa 5</span><small>Ảnh đầu là ảnh bìa. Chụp chỗ sáng, nền trơn.</small><div id="sfPhotos">${photosHtml()}</div><p class="err" id="e-photos"></p></div>
        ${field('name', 'Tên món đồ', text('name', 'Áo thun cotton in gấu', 60), 'Ghi loại đồ trước, rồi chất vải, rồi hình in.')}
        ${field('cat', 'Loại đồ trên Chuse', pick('cat', WORLDS[0].types.map(c => [c, c])), 'Tự chọn theo tên. Sai thì đổi lại.')}`,
    2: () => `<h2>Bán giá nào, còn bao nhiêu?</h2>${field('price', 'Giá bán', `<span class="unit"><input id="f-price" data-f="price" inputmode="numeric" placeholder="149.000" value="${amount(draft.price)}"><i>đ</i></span>`)}<p id="gets">${getsHtml()}</p>
        <div class="fld" data-err="colors"><span class="lab">Màu đang có</span><div id="sfColors">${colorsHtml()}</div><p class="err" id="e-colors"></p></div>
        <div class="fld" data-err="stock"><span class="lab">Size đang có</span><small>Bấm size có bán, rồi chỉnh số cái.</small><div id="sfSizes">${sizesHtml()}</div><p class="err" id="e-stock"></p></div>`,
    3: () => `<h2>Thêm chi tiết</h2><div class="two">${field('fabric', 'Chất liệu', text('fabric', 'Cotton 100%', 60).replace('<input', '<input list="fabrics"'))}${field('wash', 'Cách giặt', text('wash', 'Giặt máy, lộn trái', 60).replace('<input', '<input list="washes"'))}</div>
        <datalist id="fabrics">${['Cotton 100%', 'Cotton pha thun', 'Len pha cotton', 'Vải jean', 'Vải linen'].map(v => `<option>${v}</option>`).join('')}</datalist><datalist id="washes">${['Giặt máy, lộn trái', 'Giặt tay', 'Giặt máy nước lạnh'].map(v => `<option>${v}</option>`).join('')}</datalist>
        ${field('note', 'Mô tả ngắn', `<textarea id="f-note" data-f="note" rows="3" maxlength="240" placeholder="Mặc rộng hay ôm, có gì tiện cho bé">${esc(draft.note)}</textarea><div class="chips" role="group" aria-label="Thêm nhanh vào mô tả">${NOTES.map(t => `<button type="button" data-act="noteAdd" data-v="${t}">+ ${t}</button>`).join('')}</div>`)}
        ${bench === 'shop' && store.cats.length ? field('own', 'Danh mục riêng của shop', pick('own', ownList())) : ''}
        <div class="fld" data-err="ok"><label class="agree"><input type="checkbox" id="f-ok" data-f="ok" ${draft.ok ? 'checked' : ''}><span>Tui có giấy công bố hợp quy cho món này</span></label><small>Hàng dệt may phải công bố hợp quy trước khi bán. ${bench === 'chuse' ? 'Giữ giấy để đưa khi bị kiểm tra.' : 'Chuse sẽ hỏi giấy khi duyệt.'}</small><p class="err" id="e-ok"></p></div>`
  };
  const addBody = () => `<div class="sell"><form id="sellForm" novalidate>${stepsHtml(['Ảnh và tên', 'Giá và size', 'Chi tiết'], addStep, 'addTo')}${ADD[addStep]()}
        <div class="sendRow">${addStep > 1 ? `<button class="pill" type="button" data-act="addTo" data-v="${addStep - 1}">Quay lại</button>` : ''}<button class="btn" type="submit">${addStep < 3 ? 'Tiếp theo' : bench === 'chuse' ? (draft.id ? 'Lưu' : 'Đăng bán') : draft.id ? 'Lưu và gửi duyệt lại' : 'Gửi duyệt'}</button><button class="plainBtn" type="button" data-act="clearDraft">${draft.id ? 'Bỏ sửa' : 'Xóa nháp, làm lại'}</button></div><small>Nháp tự lưu, thoát ra rồi vào lại vẫn còn.</small></form>
        <aside id="preview">${previewHtml()}</aside></div>`;
  const shopAdd = centre('dang-mon', addBody), addPage = () => bench === 'chuse' ? deskAdd() : shopAdd();
  function addTo(n) {
    for (let i = 1; i < n; i++) if (Object.values(addErrs(i)).some(Boolean)) { addStep = i; addPage(); flag(addErrs(i)); return; }
    if (n > 3) return send();
    addStep = n; addPage(); toForm();
  }
  function send() {
    const ours = bench === 'chuse', box = ours ? desk : store, key = ours ? 'goods' : 'items'; // Chuse's own goods need no approval
    const it = { ...structuredClone(draft), name: draft.name.trim(), status: ours ? 'live' : 'wait', reason: '', id: draft.id || (ours ? 'chuse' : 'shop') + Date.now().toString(36) }, at = box[key].findIndex(i => i.id === it.id), before = box[key].slice(), old = draft;
    at < 0 ? box[key].unshift(it) : box[key][at] = it;
    draft = blank();
    if (!keep()) { box[key] = before; draft = old; keep(); return; }
    addStep = 1;
    if (ours) { location.hash = '#hang-chuse'; return say('Món này đang bán trên trang chính'); } only = 'all'; sent = it.id; location.hash = '#ban-hang';
  }

  const promoPage = centre('khuyen-mai', () => `<section class="band promos"><div class="bandHead"><div><h2>Khuyến mãi của shop</h2><p>Bật cái nào thì khách thấy cái đó ngay. Shop tự chịu phần giảm, chỉ áp cho hàng của shop.</p></div></div><div class="promoWrap"><ul id="promoList">${promosHtml()}</ul><aside class="keepBox" id="trial">${trialHtml()}</aside></div></section>`);
  const catPage = centre('danh-muc', () => `<section class="band cats"><div><h2>Danh mục riêng</h2><p>Giống từng kệ trong tiệm. Khách bấm vào để lọc hàng của shop. Sửa tên ngay trong ô.</p></div><div><ul id="catList">${catsHtml()}</ul><form id="catForm"><input id="newCat" maxlength="30" placeholder="Đồ mùa lạnh" aria-label="Tên danh mục mới"><button class="btn" type="submit">Thêm</button></form></div></section>`);
  let closing = false;
  const infoField = (f, label, more) => field(f, label, `<input id="f-${f}" data-info="${f}" value="${esc(store.info[f])}" ${more}>`);
  const infoPage = centre('ho-so', () => `<div class="sell"><div id="infoForm"><h2>Thông tin shop</h2><div class="fld"><label for="shopName">Tên shop</label><input id="shopName" maxlength="40" value="${esc(store.name)}"></div>
        ${infoField('phone', 'Số điện thoại', 'type="tel" maxlength="13"')}${infoField('area', 'Tỉnh hoặc thành phố', 'maxlength="40"')}${infoField('street', 'Địa chỉ lấy hàng', 'maxlength="120"')}<small>Sửa là lưu ngay.</small></div>
        <aside class="keepBox"><h3>Người bán</h3><p>${TYPES[store.info.type][0]}, đã xác thực thử bằng giấy tờ mẫu.</p><h3>Đăng ký lại từ đầu</h3><p>Xóa shop demo này cùng ${store.items.length} món trên máy bạn, để thử lại phần mở shop.</p><button class="pill ${closing ? 'sure' : ''}" data-act="closeShop">${closing ? 'Xóa hết, đăng ký lại?' : 'Xóa shop demo'}</button></aside></div>`);
  const SELL = { '#ban-hang': itemsPage, '#dang-mon': shopAdd, '#khuyen-mai': promoPage, '#danh-muc': catPage, '#ho-so': infoPage };
  const show = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  const fine = k => { const box = $(`[data-err="${k}"]`); if (box?.classList.contains('bad')) { box.classList.remove('bad'); $('#e-' + k).textContent = ''; } };
  const redraw = () => { show('#preview', previewHtml()); show('#mineList', listHtml()); show('#onlyBar', filterHtml()); show('#promoList', promosHtml()); show('#trial', trialHtml()); };
  const addErrs = n => n === 1 ? { photos: !draft.photos.length && !draft.kind && 'Thêm ít nhất một ảnh, hoặc chọn hình vẽ.', name: draft.name.trim().length < 5 && 'Tên cần ít nhất 5 chữ cái.' }
    : n === 2 ? { price: (draft.price < 10000 || draft.price > 1e7) && 'Giá từ 10.000đ đến 10.000.000đ.', colors: !draft.colors.length && 'Chọn ít nhất một màu.', stock: !Object.values(draft.stock).some(n => n > 0) && 'Chọn ít nhất một size và ghi số cái.' }
    : { ok: !draft.ok && 'Cần có giấy này mới gửi duyệt được.' };
  function flag(errs) {
    let first = null;
    for (const k in errs) { $('#e-' + k).textContent = errs[k] || ''; $(`[data-err="${k}"]`).classList.toggle('bad', !!errs[k]); if (errs[k] && !first) first = $(`[data-err="${k}"]`); }
    if (first) { first.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); $('input,button,select', first)?.focus({ preventScroll: true }); }
  }
  // Square crop, 640px, so a phone photo of several MB becomes well under 100 KB.
  async function shrink(file) {
    const img = await createImageBitmap(file), side = Math.min(img.width, img.height), c = document.createElement('canvas');
    c.width = c.height = Math.min(640, side);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8);
  }
  async function addPhotos(files) {
    let failed = 0;
    for (const f of [...files].slice(0, 5 - draft.photos.length)) try { draft.photos.push(await shrink(f)); } catch { failed++; }
    if (failed) say(`${failed} ảnh không đọc được. Dùng ảnh JPG hoặc PNG nhé`);
    if (!keep()) { draft.photos.pop(); keep(); }
    if (draft.photos.length) fine('photos');
    show('#sfPhotos', photosHtml()); redraw();
  }

  let shopCat = '';
  function shopPage() {
    const mine = PRODUCTS.filter(p => p.mine), cats = store.cats.filter(c => mine.some(p => p.own === c)), list = mine.filter(p => !shopCat || p.own === shopCat);
    main.innerHTML = `<section class="shopTop"><h1>${esc(store.name)}</h1><p>${mine.length} món đang bán trên Chuse</p>${offers().length ? `<ul class="offers">${offers().map(o => `<li>${o}</li>`).join('')}</ul>` : ''}</section><section class="band"><div class="bandHead"><div class="chips" role="group" aria-label="Danh mục của shop">${['', ...cats].map(c => `<button data-act="shopCat" data-v="${esc(c)}" aria-pressed="${c === shopCat}">${c ? esc(c) : 'Tất cả'}</button>`).join('')}</div><a class="pill" href="#ban-hang">Quản lý hàng</a></div>
      <div class="grid">${list.map(card).join('') || '<div class="empty"><p>Gian hàng chưa có món nào đang bán.</p><a class="pill dark" href="#dang-mon">Đăng món</a></div>'}</div></section>`;
  }

  // Another seller's front, read only.
  const otherShop = s => { const list = PRODUCTS.filter(p => p.seller === s.id); main.innerHTML = `<section class="shopTop"><h1>${esc(s.name)}</h1><p>${list.length} món đang bán trên Chuse, gửi từ ${esc(s.info.area)}</p></section><section class="band"><div class="grid">${list.map(card).join('') || '<div class="empty"><p>Gian hàng chưa có món nào đang bán.</p></div>'}</div></section>`; };

  /* ---------- Admin: what Chuse checks and sets. The real one needs a server and a login ---------- */
  const DESK_TABS = { 'quan-tri': 'Duyệt hàng', 'duyet-shop': 'Shop', 'hang-chuse': 'Hàng của Chuse', 'phi-nganh': 'Phí và ngành hàng' };
  const allShops = () => [store, ...desk.shops], queue = () => allShops().flatMap(s => s.items.map(it => ({ s, it })));
  const findItem = id => queue().find(x => x.it.id === id), shopKey = s => s.id || 'toi', findShop = id => allShops().find(s => shopKey(s) === id);
  const waiting = { 'quan-tri': () => queue().filter(x => x.it.status === 'wait').length, 'duyet-shop': () => allShops().filter(s => s.state === 'wait').length };
  const deskPage = (tab, body) => () => {
    useDraft('chuse');
    main.innerHTML = `<header class="deskBar"><a class="logo" href="#home" aria-label="Chuse Shop, trang chủ">chuse</a><h1>Quản trị</h1><a class="pill" href="#home">Về trang khách</a></header>
      <nav class="sellNav" aria-label="Quản trị Chuse">${Object.entries(DESK_TABS).map(([k, t]) => { const n = waiting[k]?.(); return `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${t}${n ? ` <b class="num">${n}</b>` : ''}</a>`; }).join('')}</nav>
      ${body()}<p class="hint deskNote">Bản demo ai cũng mở được trang này, dữ liệu chỉ nằm trên máy bạn. Bản thật chỉ người của Chuse đăng nhập mới vào được.</p>`;
    const nav = $('.sellNav'), now = $('[aria-current]', nav); nav.scrollLeft = now.offsetLeft - nav.offsetLeft - 20;
  };
  // Redraw in place, then put focus somewhere sensible because the pressed button is often gone.
  const deskDraw = (...aim) => { const y = scrollY; DESK[location.hash](); scrollTo(0, y); const el = aim.map(a => $(a)).find(Boolean) || $('.band h2'); if (el) { if (el.tagName === 'H2') el.tabIndex = -1; el.focus({ preventScroll: true }); } };

  let asking = null; // the item or shop being turned down, waiting for a reason
  const REASONS = { item: ['Ảnh mờ hoặc không phải ảnh thật', 'Thiếu giấy công bố hợp quy', 'Thông tin chưa đủ', 'Nghi hàng nhái'], shop: ['Ảnh giấy tờ bị mờ', 'Tên trên giấy tờ không khớp', 'Bán hàng cấm hoặc hàng nhái', 'Giao sai hàng nhiều lần'] };
  const askHtml = (kind, id, send) => asking !== kind + id ? '' : `<form id="askForm" data-kind="${kind}" data-id="${id}"><label for="why">Lý do, shop sẽ đọc được</label><div class="chips" role="group" aria-label="Lý do hay gặp">${REASONS[kind].map(r => `<button type="button" data-act="reason" data-v="${r}">${r}</button>`).join('')}</div>
      <textarea id="why" rows="2" maxlength="200"></textarea><p class="err" id="e-why"></p><div class="sendRow"><button class="btn" type="submit">${send}</button><button class="plainBtn" type="button" data-act="askOff">Thôi</button></div></form>`;

  const BRANDS = ['elsa', 'disney', 'hello kitty', 'doraemon', 'pokemon', 'pikachu', 'peppa', 'nike', 'adidas', 'gucci', 'zara', 'uniqlo'];
  function warnings(it) { // prompts for a human, not verdicts
    const words = ` ${plain(it.name + ' ' + it.note)} `, brand = BRANDS.find(b => words.includes(` ${b} `));
    return [brand && `Nhắc tới “${brand[0].toUpperCase() + brand.slice(1)}”, hỏi giấy bản quyền`, !it.photos.length && 'Dùng hình vẽ mẫu, chưa có ảnh thật', !it.fabric && 'Chưa ghi chất liệu', !it.wash && 'Chưa ghi cách giặt', it.price < 50000 && 'Giá dưới 50.000đ'].filter(Boolean);
  }
  let queueTab = 'wait';
  const QUEUE = { wait: 'Chờ duyệt', live: 'Đang bán', back: 'Đã trả lại' };
  const queuePage = deskPage('quan-tri', () => {
    const all = queue(), list = all.filter(x => x.it.status === queueTab);
    return `<section class="band checks"><h2>Duyệt hàng</h2><div class="chips" role="group" aria-label="Lọc hàng">${Object.entries(QUEUE).map(([k, t]) => `<button data-act="queueTab" data-v="${k}" aria-pressed="${k === queueTab}">${t} ${all.filter(x => x.it.status === k).length}</button>`).join('')}</div><ul>${list.map(({ s, it }) => {
      const p = asProduct(it, s), warn = warnings(it), id = it.id;
      return `<li><div class="shotsRow">${(it.photos.length ? it.photos : ['']).map((_, i) => `<span class="thumb" style="background:${p.colors[0][3]}">${garmentSvg(p, 0, i)}</span>`).join('')}</div>
        <div class="about"><h3>${p.name}</h3><p>${esc(s.name)}${s.state === 'ok' ? '' : ' (shop chưa được duyệt)'}</p>
          <dl><dt>Giá</dt><dd>${money(it.price)}</dd><dt>Loại</dt><dd>${it.cat}</dd><dt>Màu</dt><dd>${p.colors.map(c => c[0]).join(', ')}</dd><dt>Size, số cái</dt><dd>${Object.entries(it.stock).map(([z, n]) => `${z}: ${n}`).join(', ')}</dd><dt>Chất liệu</dt><dd>${p.fabric}</dd><dt>Cách giặt</dt><dd>${p.wash}</dd><dt>Hợp quy</dt><dd>${it.ok ? 'Shop nói đã có giấy' : 'Chưa có'}</dd></dl>${p.note ? `<p>${p.note}</p>` : ''}</div>
        <div class="verdict">${it.status === 'back' ? `<p class="err">${esc(it.reason)}</p>` : warn.length ? `<div class="warn"><b>Nên xem kỹ</b><ul>${warn.map(w => `<li>${w}</li>`).join('')}</ul></div>` : ''}
          ${asking === 'item' + id ? askHtml('item', id, it.status === 'live' ? 'Gỡ xuống' : 'Trả lại shop') : it.status === 'back' ? '<p>Chờ shop sửa rồi gửi lại.</p>' : `<div class="doing">${it.status === 'wait' ? `<button class="ok" data-act="okItem" data-id="${id}">Duyệt</button>` : byId(id) ? `<a href="#sp-${id}">Xem</a>` : ''}<button data-act="ask" data-v="item${id}">${it.status === 'live' ? 'Gỡ xuống' : 'Trả lại'}</button></div>`}</div></li>`;
    }).join('') || `<li class="none">${{ wait: 'Hết hàng chờ duyệt.', live: 'Chưa có món nào của shop đang bán.', back: 'Chưa trả lại món nào.' }[queueTab]}</li>`}</ul></section>`;
  });

  const SHOP_STATE = { wait: 'Chờ duyệt', ok: 'Đang hoạt động', back: 'Chờ shop sửa', locked: 'Đang khóa' };
  const shopsPage = deskPage('duyet-shop', () => `<section class="band checks shops"><h2>Shop trên sàn</h2><ul>${allShops().slice().sort((a, b) => (b.state === 'wait') - (a.state === 'wait')).map(s => { const k = shopKey(s), live = s.items.filter(i => i.status === 'live').length;
      return `<li><div class="about"><h3>${esc(s.name)} <span class="state ${{ ok: 'live', wait: 'wait' }[s.state] || 'off'}">${SHOP_STATE[s.state]}</span></h3><p>${TYPES[s.info.type][0]}, ${esc(s.info.area)}, ${esc(s.info.phone)}</p><p>${s.items.length} món đã đăng, ${live} món được duyệt</p></div>
        <div class="about">${s.state === 'wait' ? `<p>Giấy tờ cần xem:</p><ul class="docs">${TYPES[s.info.type][2].map(d => `<li>${d}</li>`).join('')}</ul><p class="hint">Demo không thu giấy tờ thật.</p>` : s.state === 'ok' ? '' : `<p class="err">${esc(s.reason)}</p>`}</div>
        <div class="verdict">${asking === 'shop' + k ? askHtml('shop', k, s.state === 'ok' ? 'Khóa shop' : 'Trả lại hồ sơ') : `<div class="doing">${s.state === 'ok' ? `<a href="${s.id ? '#shop-' + s.id : '#gian-hang'}">Xem gian hàng</a><button data-act="ask" data-v="shop${k}">Khóa shop</button>` : `<button class="ok" data-act="okShop" data-id="${k}">${s.state === 'locked' ? 'Mở khóa' : 'Duyệt shop'}</button>${s.state === 'wait' ? `<button data-act="ask" data-v="shop${k}">Trả lại hồ sơ</button>` : ''}`}</div>`}</div></li>`; }).join('')}</ul><p class="hint">Khóa shop thì hàng của shop biến khỏi trang khách ngay. Mở khóa thì hàng hiện lại.</p></section>`);

  let tuning = null, scrap = null; // the built-in item being edited, the added item about to be deleted
  const goodsPage = deskPage('hang-chuse', () => `<section class="band stockList"><div class="bandHead"><h2>Hàng của Chuse</h2><a class="btn" href="#them-hang">Đăng món</a></div><ul>${[...desk.goods.map(it => ({ it, p: asProduct(it, null) })), ...PRODUCTS.filter(p => !p.added && !p.hidden).map(p => ({ p }))].map(({ it, p }) => { const t = desk.tweak[p.id] || {}, gone = p.sizes.every(z => p.out.includes(z)), state = it?.status === 'off' ? ['off', 'Đang ẩn'] : gone ? ['off', 'Hết hàng'] : ['live', 'Đang bán'], id = p.id;
      return `<li><span class="thumb" style="background:${p.colors[0][3]}">${garmentSvg(p)}</span><div class="what"><h3>${p.name}</h3><p>${money(p.price)}${gone ? '' : `, còn size ${p.sizes.filter(z => !p.out.includes(z)).join(', ')}`}</p></div><span class="state ${state[0]}">${state[1]}</span>
        <div class="doing">${it ? `<button data-act="goodHide" data-id="${id}">${it.status === 'live' ? 'Ẩn' : 'Bán lại'}</button><button data-act="goodEdit" data-id="${id}">Sửa</button><button data-act="goodDrop" data-id="${id}" class="${scrap === id ? 'sure' : ''}">${scrap === id ? 'Xóa hẳn?' : 'Xóa'}</button>` : `<button data-act="goodOff" data-id="${id}">${t.off ? 'Bán lại' : 'Tạm hết'}</button><button data-act="tune" data-id="${id}" aria-expanded="${tuning === id}">Giá và size</button>`}${byId(id) ? `<a href="#sp-${id}">Xem</a>` : ''}</div>
        ${tuning === id ? `<form class="tune" id="tuneForm" data-id="${id}"><div class="fld"><label for="newPrice">Giá bán</label><span class="unit"><input id="newPrice" inputmode="numeric" value="${amount(p.price)}"><i>đ</i><button class="btn">Lưu giá</button></span><p class="err" id="e-newPrice"></p></div><div class="fld"><span class="lab">Size còn hàng</span><div class="chips" role="group" aria-label="Size còn hàng">${p.sizes.map(z => `<button type="button" data-act="goodSize" data-id="${id}" data-v="${z}" aria-pressed="${!p.out.includes(z)}" ${t.off ? 'disabled' : ''}>${z}</button>`).join('')}</div><small>${t.off ? 'Đang tạm hết cả món. Bấm “Bán lại” để chỉnh size.' : 'Bấm vào size để đổi còn hoặc hết. Lưu ngay.'}</small></div></form>` : ''}</li>`; }).join('')}</ul></section>`);
  const deskAdd = deskPage('hang-chuse', addBody);

  const LINE_COLORS = [['Kem', '#efe6d6'], ['Xám xanh', '#dfe5ee'], ['Vàng', '#ffe28a'], ['Hồng', '#ffd9cf'], ['Xanh lá', '#cdf0cf'], ['Tím', '#e3dafa']];
  let lineColor = 0, dropLine = null;
  const linesPage = deskPage('phi-nganh', () => { const sample = 149000;
    return `<section class="band feeBox"><div><h2>Phí mỗi món bán được</h2><p>Tính trên tiền hàng sau giảm giá, chỉ thu của shop khác.</p></div><form id="feeForm"><label for="feeIn">Mức phí</label><span class="unit"><input id="feeIn" inputmode="decimal" value="${desk.fee.toLocaleString('vi-VN')}"><i>%</i><button class="btn">Lưu mức phí</button></span><p class="err" id="e-fee"></p>
        <p>Món ${money(sample)}: Chuse thu <b>${money(Math.round(sample * fee()))}</b>, shop nhận <b>${money(sample - Math.round(sample * fee()))}</b>.</p><small>Demo đổi ngay ở mọi trang của shop. Bản thật nên báo shop trước khi đổi. Chưa trừ phí cổng thanh toán, hoàn hàng, hỗ trợ khách.</small></form></section>
      <section class="band lineBox"><div><h2>Ngành hàng</h2><p>Menu, chân trang và bảng ngành tự đổi theo danh sách này.</p></div><div><ul>${[...BASE_WORLDS, ...desk.lines].map(w => { const on = selling(w.id), own = desk.lines.includes(w); return `<li><label class="switch"><input type="checkbox" role="switch" data-line="${w.id}" ${on ? 'checked' : ''} ${w.id === 'kids' ? 'disabled' : ''}><i></i><span><b>${esc(w.name)}</b>${w.id === 'kids' ? 'Trang chính, luôn bật' : esc(w.types.join(', ')) || 'Chưa có loại đồ'}</span></label><div class="doing">${on ? `<a href="${w.hash || '#nganh-' + w.id}">Xem</a>` : ''}${own ? `<button data-act="dropLine" data-id="${w.id}" class="${dropLine === w.id ? 'sure' : ''}">${dropLine === w.id ? 'Xóa hẳn?' : 'Xóa'}</button>` : ''}</div></li>`; }).join('')}</ul>
        <form id="lineForm"><h3>Thêm ngành hàng</h3><div class="two"><div class="fld"><label for="lineName">Tên ngành</label><input id="lineName" maxlength="20" placeholder="Đồ chơi" autocomplete="off"></div><div class="fld"><label for="lineTypes">Loại đồ, cách nhau bằng dấu phẩy</label><input id="lineTypes" maxlength="120" placeholder="Xếp hình, Thú bông" autocomplete="off"></div></div>
        <div class="fld"><span class="lab">Màu ô trong menu</span><div class="swatches">${LINE_COLORS.map(([n, c], i) => `<button type="button" data-act="lineColor" data-i="${i}" aria-pressed="${i === lineColor}" aria-label="${n}"><i style="background:${c}"></i></button>`).join('')}</div></div><p class="err" id="e-line"></p><button class="btn">Thêm ngành</button><small>Ngành mới hiện trang “Sắp mở” cho tới khi có giao diện riêng.</small></form></div></section>`; });
  const DESK = { '#quan-tri': queuePage, '#duyet-shop': shopsPage, '#hang-chuse': goodsPage, '#them-hang': deskAdd, '#phi-nganh': linesPage };
  const soonPage = w => { main.innerHTML = `<section class="shopTop" style="background:${w.bg}"><h1>${esc(w.name)}</h1><p>Ngành hàng này sắp mở.</p>${w.types.length ? `<ul class="offers">${w.types.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</section><section class="band"><a class="pill dark" href="#home">Xem đồ trẻ em</a></section>`; };

  /* ---------- Share: the link keeps the chosen colour and size ---------- */
  let withPick = true;
  const parse = () => { const m = location.hash.match(/^#sp-(.+?)(?:-c(\d))?(?:-s(\d+))?$/); return m && byId(m[1]) ? { p: byId(m[1]), color: m[2], size: m[3] } : null; };
  const shareUrl = () => location.href.split('#')[0] + '#sp-' + choice.id + (withPick ? `-c${choice.color}` + (choice.size ? `-s${choice.size}` : '') : '');
  function drawShare() {
    const p = byId(choice.id), k = p.colors[choice.color], url = shareUrl();
    sheet.innerHTML = closeBtn + `<div class="shareBox"><h2>Gửi món này cho người khác</h2>
      <div class="sharePrev" style="background:${k[3]}">${garmentSvg(p, choice.color)}<div><b>${p.name}</b><span>${priceHtml(p)}</span></div></div>
      <button class="who" data-act="withPick" aria-pressed="${withPick}"><i></i>Kèm màu ${k[0].toLowerCase()}${choice.size ? `, size ${choice.size}` : ''}</button>
      <div class="linkRow"><input id="shareUrl" readonly value="${url.replace(/"/g, '&quot;')}" aria-label="Link sản phẩm"><button class="btn" data-act="copy">Chép link</button></div>
      <div class="shareTo">${navigator.share ? '<button class="pill" data-act="native">Zalo, Messenger, app khác</button>' : ''}<a class="pill" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a></div>
      ${window.top !== window.self ? '<p class="hint">Đang xem bản demo trong khung, nên link này chưa mở được cho người khác. Khi web có tên miền thì link chạy bình thường.</p>' : ''}</div>`;
  }

  /* ---------- Tet family set: one colour, one tap ---------- */
  const fam = { color: 0, bo: { on: true, size: 'L' }, me: { on: true, size: 'M' }, be: { on: true } };
  const ROLES = [['bo', 'Bố', 'ao-dai-bo'], ['be', 'Bé', 'ao-dai'], ['me', 'Mẹ', 'ao-dai-me']];
  const famPicks = () => ROLES.map(([key, role, id]) => {
    const p = byId(id), size = key === 'be' ? sizeFor(height) : fam[key].size, ok = inStock(p, size);
    return { key, role, p, size, ok, on: fam[key].on && ok };
  });
  function family() {
    const box = $('#fam'); if (!box) return;
    const all = famPicks(), on = all.filter(x => x.on), days = Math.ceil((TET - new Date().setHours(0, 0, 0, 0)) / 864e5);
    box.innerHTML = `<div class="tetText"><h2>Tết này cả nhà mặc giống nhau</h2>
        <p>${days > 0 ? `Còn <b>${days} ngày</b> tới mùng Một (6/2/2027). ` : ''}Chọn một màu, Chuse phối áo dài cho cả nhà.</p>
        <div class="swatches" role="group" aria-label="Màu cả nhà">${PRODUCTS[0].colors.map((k, i) => `<button data-act="famColor" data-i="${i}" aria-pressed="${i === fam.color}" aria-label="Màu ${k[0]}"><i style="background:${k[1]}"></i></button>`).join('')}</div>
        <ul>${all.map(x => `<li><button class="who" data-act="famWho" data-v="${x.key}" aria-pressed="${x.on}" ${x.ok ? '' : 'disabled'}><i></i>${x.role}</button>
          ${x.key === 'be' ? `<span>${x.ok ? 'Size' : 'Hết size'} ${x.size}, cao ${height} cm</span>` : `<select id="fam-${x.key}" data-fam="${x.key}" aria-label="Size của ${x.role}">${x.p.sizes.map(s => `<option ${s === x.size ? 'selected' : ''}>${s}</option>`).join('')}</select>`}<b>${money(priceOf(x.p))}</b></li>`).join('')}</ul>
        <button class="btn" data-act="famAdd" ${on.length ? '' : 'disabled'}>${on.length ? `Thêm ${on.length} món, ${money(on.reduce((n, x) => n + priceOf(x.p), 0))}` : 'Chọn ít nhất một người'}</button></div>
      ${lineUp(all, x => `<div class="swing ${x.key} ${x.on ? '' : 'off'}" data-swing><i class="peg"></i><i class="peg r"></i>${garmentSvg(x.p, fam.color)}</div>`)}`;
    collect();
  }

  /* ---------- "Let the child choose": keep the favourite of two, four times ---------- */
  let play = null;
  function openGame() {
    const s = sizeFor(height), pool = PRODUCTS.filter(p => !p.hidden && !p.shop && inStock(p, s)).sort(() => Math.random() - .5).slice(0, 5);
    play = { pair: pool.slice(0, 2), rest: pool.slice(2), round: 1, total: pool.length - 1 };
    drawGame(); if (!game.open) game.showModal();
  }
  const dressed = p => `<svg viewBox="0 0 200 330" aria-hidden="true">${kid(p.kind, p.colors[0], ['dress', 'aodai', 'pj'].includes(p.kind) ? 1 : 0)}</svg>`;
  function drawGame() {
    const win = play.pair.length === 1 && play.pair[0];
    game.innerHTML = closeBtn + (win
      ? `<div class="won" style="background:${win.colors[0][3]}">${many(24, i => `<i class="bit" style="left:${(i * 37) % 100}%;background:${['#d9301a', '#ffd43b', '#2f6fe4', '#3fae5a'][i % 4]};--d:${-(i * .31) % 3}s"></i>`)}<h2>Bé chọn ${win.name}</h2>${dressed(win)}<div class="actions"><button class="btn ghost" data-act="game">Chơi lại</button><button class="btn" data-act="pick" data-id="${win.id}">Chọn size, ${money(priceOf(win))}</button></div></div>`
      : `<div class="ask"><h2>Bé thích bộ nào?</h2><p>Lượt ${play.round} trên ${play.total}</p></div><div class="versus">${play.pair.map((p, i) => `<button data-act="fav" data-i="${i}" style="background:${p.colors[0][3]}">${dressed(p)}<b>${p.name}</b></button>`).join('')}</div>`);
  }

  /* ---------- Home ---------- */
  const lineUp = (items, draw) => `<div class="line"><svg class="rope" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q50 70 100 2" vector-effect="non-scaling-stroke"/></svg>
    ${items.map((it, i) => { const t = (i + .5) / items.length; return `<div class="hang" style="--drop:${(4 * t * (1 - t)).toFixed(3)}">${draw(it, i)}</div>`; }).join('')}</div>`;

  function home() {
    const picks = ['ao-dai', 'ao-khung-long', 'vay-co-sen', 'yem-gau', 'ao-mua-vit', 'ao-len-soc'].slice(0, narrow.matches ? 3 : 6).map(byId);
    main.innerHTML = `
    <section class="hero">
      <svg class="clouds" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M90 250q0-46 52-44 22-44 76-26 60-12 62 40 0 30-32 30H118q-28 0-28 0zM820 130q2-34 42-32 22-36 66-16 52-8 52 34 0 22-26 22H842q-22 0-22-8zM620 330q0-30 34-28 18-26 52-12 42-6 42 26 0 18-20 18h-90q-18 0-18-4z"/></svg>
      <div class="heroText"><h1>Quần áo vừa chiều cao của bé</h1><p>Kéo thước dây tới chiều cao của bé. Chuse chọn sẵn size cho mọi món.</p></div>
      ${lineUp(picks, p => `<a class="swing" data-swing href="#sp-${p.id}" data-id="${p.id}"><i class="peg"></i><i class="peg r"></i>${garmentSvg(p)}<span class="tag">${money(priceOf(p))}</span></a>`)}
    </section>
    <section class="tape" aria-label="Chọn chiều cao của bé">
      <div class="tapeInfo"><label for="h">Bé cao</label> <output for="h" id="hOut"></output><p id="hNote"></p></div>
      <div class="ruler"><div class="marks" aria-hidden="true">${[80, 90, 100, 110, 120, 130].map(n => `<span style="left:${(n - 75) / 59 * 100}%">${n}</span>`).join('')}</div>
      <input id="h" type="range" min="75" max="134" value="${height}"></div>
    </section>
    <section class="saleStrip"><div><h2>Săn sale</h2><p>Đang giảm, hết lúc ${slotNow().to}:00</p>${clock()}<a class="pill" href="#sale">Xem tất cả ưu đãi</a></div><div class="deals">${slotNow().items.map(dealCard).join('')}</div></section>
    <section class="tet" id="fam" aria-label="Áo dài Tết cho cả nhà"></section>
    <section class="band clips">
      <div class="bandHead"><h2>Lướt video, thấy thích thì mua</h2><button class="pill dark" data-act="feed">Mở toàn màn hình</button></div>
      <div class="strip">${CLIPS.map((c, i) => `<button class="mini" data-act="feed" data-i="${i}" aria-label="Xem video ${byId(c.product).name}">${sceneSvg(c)}<span>${c.lines[0]}</span><b>${money(priceOf(byId(c.product)))}</b></button>`).join('')}</div>
    </section>
    <section class="playBand"><div><h2>Để bé tự chọn</h2><p>Đưa máy cho bé. Hai bộ một lượt, bé chạm bộ mình thích.</p><button class="pill dark" data-act="game">Chơi với bé</button></div>
      <div class="duo" aria-hidden="true">${['ao-mua-vit', 'do-ngu-trang-sao'].map(id => `<span style="background:${byId(id).colors[0][3]}">${dressed(byId(id))}</span>`).join('')}</div></section>
    <section class="band" id="shop">
      <div class="bandHead"><h2 id="gridTitle"></h2>
      <div class="chips" role="group" aria-label="Loại đồ">${['Tất cả', ...WORLDS[0].types].map(c => `<button data-act="cat" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join('')}</div></div>
      <div class="grid" id="grid"></div>
    </section>
    <section class="openShop"><div><h2>Shop bạn cũng bán đồ bé?</h2><p>Mở shop trong ba bước, tự đăng hàng. Phí dự kiến ${feeText()} mỗi món bán được.</p></div><a class="pill dark" href="#ban-hang">${store.open ? 'Vào shop của tui' : 'Mở shop'}</a></section>
    ${selling('nail') ? `<a class="nailBand" href="#nail"><div><h2>Nail &amp; Spa</h2><p>Một không gian khác của Chuse, sắp mở.</p><span>Vào xem trước</span></div>${handSvg()}</a>` : ''}`;
    measure(); watchMini();
  }

  function measure() {
    const s = sizeFor(height), out = $('#hOut');
    if (out) {
      out.textContent = height + ' cm';
      $('#hNote').textContent = `Size ${s}, khoảng ${SIZES[s][2]}`;
      $('#h').setAttribute('aria-valuetext', `${height} cm, size ${s}`);
      $('.hero').style.setProperty('--grow', (.8 + (height - 75) / 59 * .24).toFixed(3));
    }
    grid(); family();
  }

  const card = p => {
    const s = sizeFor(height), ok = inStock(p, s);
    return `<article class="card"><a href="#sp-${p.id}" data-id="${p.id}" class="pic" style="background:${p.colors[0][3]}">${garmentSvg(p)}${badge(p)}</a>
      <div class="cardText"><h3><a href="#sp-${p.id}">${p.name}</a></h3><p class="price">${priceHtml(p)}</p>${p.shop ? `<p class="by">${p.shop}</p>` : ''}<p class="${ok ? 'fit' : 'nofit'}">${ok ? 'Còn' : 'Hết'} size ${s}</p>
      <button class="add" data-act="pick" data-id="${p.id}" aria-label="Chọn mua ${p.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></article>`;
  };

  function grid() {
    const box = $('#grid'); if (!box) return;
    const s = sizeFor(height), q = plain(query.trim());
    const list = PRODUCTS.filter(p => !p.hidden && (q || worldOf(p) === 'kids') && (cat === 'Tất cả' || p.cat === cat) && (!q || plain((p.title || p.name) + ' ' + p.cat).includes(q))).sort((a, b) => inStock(b, s) - inStock(a, s));
    const found = q && selling('nail') ? SERVICES.map((v, i) => [...v, i]).filter(v => plain(`${v[0]} ${v[1]} nail spa`).includes(q)) : []; // search covers every line, not just clothes
    $('#gridTitle').textContent = q ? `${list.length + found.length} kết quả cho “${query.trim()}”` : `Đồ cho bé cao ${height} cm`;
    const services = found.length ? `<section class="hits"><h3>Nail &amp; Spa</h3><ul>${found.map(v => `<li><a href="#nail"><b>${v[0]}</b><span>${v[1]}</span><b>${money(v[3])}</b></a></li>`).join('')}</ul></section>` : '';
    box.innerHTML = list.map(card).join('') + services || `<div class="empty"><p>Không tìm thấy món nào. Thử từ khác, hoặc xem lại tất cả.</p><button class="pill dark" data-act="reset">Xem tất cả</button></div>`;
  }

  /* ---------- Product detail ---------- */
  const startChoice = p => ({ id: p.id, color: 0, size: inStock(p, sizeFor(height)) ? sizeFor(height) : null });

  const options = (p, c) => `
    <fieldset><legend>Màu: <b>${p.colors[c.color][0]}</b></legend><div class="swatches">${p.colors.map((k, i) => `<button data-act="color" data-i="${i}" aria-pressed="${i === c.color}" aria-label="Màu ${k[0]}"><i style="background:${k[1]}"></i></button>`).join('')}</div></fieldset>
    <fieldset><legend>Size theo chiều cao: <b>${c.size ? SIZES[c.size][0] + '–' + SIZES[c.size][1] + ' cm' : 'chưa chọn'}</b></legend>
      <div class="sizes">${p.sizes.map(s => `<button data-act="size" data-s="${s}" aria-pressed="${s === c.size}" ${p.out.includes(s) ? 'disabled' : ''}>${s}<small>${p.out.includes(s) ? 'Hết' : SIZES[s][2]}</small></button>`).join('')}</div>
      <p class="hint">${fitNote(p, c)}</p></fieldset>`;

  const fitNote = (p, c) => {
    const s = sizeFor(height);
    if (c.size === s) return `Vừa với bé cao ${height} cm.`;
    if (c.size) return c.size > s ? `Rộng hơn size ${s} của bé cao ${height} cm, để dành mặc sau.` : `Nhỏ hơn size ${s} của bé cao ${height} cm.`;
    return `Size ${s} cho bé cao ${height} cm hiện không có. Chọn size lớn hơn để mặc lâu hơn.`;
  };

  // Rough growth estimate: about 10 cm a year under 85 cm tall, about 6 cm a year after.
  function lasting(p) {
    const rate = height < 85 ? 10 : 6, months = cm => Math.max(0, Math.round(cm / rate * 12)), span = 40;
    const rows = p.sizes.filter(s => !p.out.includes(s) && SIZES[s][1] >= height).slice(0, 2).map(s => [s, months(SIZES[s][0] - height), months(SIZES[s][1] + 1 - height)]);
    if (!rows.length) return '';
    return `<h2 class="later">Mặc được bao lâu</h2><div class="grow">${rows.map(([s, a, b]) => `<p><b>Size ${s}</b><span>${a ? `Vừa sau khoảng ${a} tháng nữa, mặc thêm ${b - a} tháng` : `Vừa ngay, mặc khoảng ${b} tháng`}</span><i style="margin-left:${Math.min(90, a / span * 100)}%;width:${Math.min(100 - Math.min(90, a / span * 100), (b - a) / span * 100)}%"></i></p>`).join('')}</div><p class="hint">Ước tính cho bé cao ${height} cm, lớn khoảng ${rate} cm mỗi năm. Mỗi bé lớn nhanh chậm khác nhau.</p>`;
  }

  const shot = () => +view.slice(1) || 0; // photo products use views p0, p1, ...
  const stageArt = (p, ci) => p.photos?.length
    ? lineUp([p], () => `<div class="swing" data-swing><i class="peg"></i><i class="peg r"></i>${garmentSvg(p, ci, shot())}</div>`)
    : view === 'worn'
    ? `<div class="worn"><svg viewBox="0 0 200 330" role="img" aria-label="Bé mặc ${p.name}">${kid(p.kind, p.colors[ci], p.kind === 'dress' || p.kind === 'aodai' ? 1 : 0)}</svg></div>`
    : view === 'zoom'
      ? `<div class="zoom">${garmentSvg(p, ci)}</div>`
      : `${lineUp([p], () => `<div class="swing" data-swing><i class="peg"></i><i class="peg r"></i>${garmentSvg(p, ci)}</div>`)}`;

  function detail(p) {
    if (!choice || choice.id !== p.id) { choice = startChoice(p); view = 'hang'; }
    const clip = CLIPS.findIndex(c => c.product === p.id);
    main.innerHTML = `
    <div class="detail">
      <section class="stage" aria-label="Hình sản phẩm">
        <a class="back" href="#home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Trang chính</a>
        <button class="shareBtn" data-act="share" data-id="${p.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/></svg>Chia sẻ</button>
        <div id="art"></div>
        <div class="views" id="views"></div>
      </section>
      <section class="buy">
        <h1>${p.name}</h1><p class="bigPrice">${priceHtml(p)}</p>${deal(p) ? `<p class="dealLine">Giảm ${deal(p)[1]}%, ${p.mine ? `đến hết ${dayText(store.promos.sale.till)}` : `hết sau ${clock()}`}</p>` : ''}${p.shop ? `<p class="by">Bán bởi <a href="${p.mine ? '#gian-hang' : '#shop-' + p.seller}">${p.shop}</a>. Voucher và freeship của Chuse không áp cho món này.</p>${p.mine && offers().length ? `<ul class="offers">${offers().map(o => `<li>${o}</li>`).join('')}</ul>` : ''}` : ''}<p class="lead">${p.note}</p>
        <div id="opts"></div>
        <div class="actions"><button class="btn ghost" data-act="add">Thêm vào giỏ</button><button class="btn" data-act="buynow">Mua ngay</button></div>
      </section>
    </div>
    <section class="band facts">
      <div><h2>Vải và cách giặt</h2><dl><dt>Chất liệu</dt><dd>${p.fabric}</dd><dt>Giặt</dt><dd>${p.wash}</dd><dt>Loại</dt><dd>${p.cat}</dd></dl>${lasting(p)}</div>
      <div><h2>Bảng size</h2><table><thead><tr><th>Size</th><th>Cao</th><th>Nặng</th><th>Tuổi</th></tr></thead><tbody>${p.sizes.map(s => `<tr class="${s === sizeFor(height) ? 'mine' : ''}"><th>${s}</th><td>${SIZES[s][0]}–${SIZES[s][1]} cm</td><td>${SIZES[s][3]}</td><td>${SIZES[s][2]}</td></tr>`).join('')}</tbody></table><p class="hint">Hàng tô vàng là size của bé cao ${height} cm.</p></div>
    </section>
    ${clip < 0 ? '' : `<section class="watch" style="background:${SCENES[CLIPS[clip].scene].bg}"><button class="mini on" data-act="feed" data-i="${clip}" aria-label="Xem video ${p.name}">${sceneSvg(CLIPS[clip])}</button><div><h2>Xem bé mặc</h2><ul>${CLIPS[clip].lines.slice(1).map(l => `<li>${l}</li>`).join('')}</ul><button class="pill dark" data-act="feed" data-i="${clip}">Xem video</button></div></section>`}
    <section class="band"><div class="bandHead"><h2>Phối cùng</h2></div><div class="grid four">${PRODUCTS.filter(x => !x.hidden && x.id !== p.id && x.cat !== p.cat).slice(0, 4).map(card).join('')}</div></section>
    <div class="sticky"><div><b>${money(priceOf(p))}</b><span id="stickyNote"></span></div><button class="btn" data-act="add">Thêm vào giỏ</button></div>`;
    paint();
  }

  // Redraws only what depends on the chosen colour, size and view.
  function paint() {
    const p = byId(choice.id), k = p.colors[choice.color];
    if (sheet.open && $('#sheetBody')) $('#sheetBody').innerHTML = sheetBody(p);
    if (!$('#art') || parse()?.p !== p) return;
    $('.stage').style.background = k[3];
    $('#art').innerHTML = stageArt(p, choice.color);
    $('#opts').innerHTML = options(p, choice);
    $('#stickyNote').textContent = choice.size ? `${k[0]}, size ${choice.size}` : 'Chưa chọn size';
    const clip = CLIPS.findIndex(c => c.product === p.id);
    $('#views').innerHTML = (p.photos?.length ? p.photos.map((_, i) => ['p' + i, 'Ảnh ' + (i + 1)]) : [['hang', 'Treo'], ['worn', 'Bé mặc'], ['zoom', 'Cận vải']]).map(([v, t]) => `<button data-act="view" data-v="${v}" aria-pressed="${p.photos?.length ? v === 'p' + shot() : v === view}">${t}</button>`).join('') + (clip < 0 ? '' : `<button data-act="feed" data-i="${clip}">Video</button>`);
    collect();
  }

  /* ---------- Quick-pick sheet, cart ---------- */
  const closeBtn = '<button class="close" data-act="close" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const sheetBody = p => `<div class="sheetTop"><div class="thumb" style="background:${p.colors[choice.color][3]}">${garmentSvg(p, choice.color)}</div><div><h2>${p.name}</h2><p class="price">${priceHtml(p)}</p></div></div>${options(p, choice)}<button class="btn wide" data-act="add">Thêm vào giỏ</button>`;
  function openSheet(p) {
    if (!choice || choice.id !== p.id) choice = startChoice(p);
    sheet.className = 'sheet'; sheet.innerHTML = closeBtn + `<div id="sheetBody">${sheetBody(p)}</div>`; sheet.showModal();
  }

  const count = () => cart.reduce((n, i) => n + i.n, 0);
  function sync(bump) {
    save('cart', cart);
    $$('.count').forEach(b => { b.hidden = !count(); b.textContent = count(); if (bump && !calm.matches) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1)' }], 350); });
    if (cartBox.open) drawCart();
  }
  function add() {
    if (!choice.size) { say('Chọn size cho bé trước nhé'); return false; }
    put(choice); sync(true); return true;
  }
  function put(c) {
    const same = cart.find(i => i.id === c.id && i.color === c.color && i.size === c.size);
    same ? same.n++ : cart.push({ id: c.id, color: c.color, size: c.size, n: 1 });
  }
  function drawCart() {
    const parts = bill(), row = (t, v, c = '') => `<div class="sumRow ${c}"><span>${t}</span><b>${v}</b></div>`;
    const line = it => { const p = it.p, k = p.colors[it.color], i = it.at;
      return `<li><div class="thumb" style="background:${k[3]}">${garmentSvg(p, it.color)}</div><div><h3>${p.name}</h3><p>${k[0]}, size ${it.size}</p><b>${priceHtml(p)}</b></div><div class="qty"><button data-act="less" data-i="${i}" aria-label="Bớt một ${p.name}">−</button><span>${it.n}</span><button data-act="more" data-i="${i}" aria-label="Thêm một ${p.name}">+</button></div></li>`; };
    const part = a => `<section class="parcel">${parts.length > 1 || a.lines[0].p.shop ? `<h3 class="seller">${a.name} gửi</h3>` : ''}<ul class="items">${a.lines.map(line).join('')}</ul>
      <div class="ship">${a.free ? `<span>${a.need > 0 ? `Thêm ${money(a.need)} nữa để được freeship` : 'Đã được freeship'}</span><div><i style="width:${Math.max(4, Math.min(100, (a.free - a.need) / a.free * 100))}%"></i></div>` : ''}${a.next ? `<span>Thêm một món không sale để giảm ${a.next}%</span>` : ''}${a.tease ? `<span>Thêm ${money(a.tease.need)} để dùng voucher ${money(a.tease.value)}</span>` : ''}</div>
      ${row('Tiền hàng', money(a.sum))}${a.combo ? row(`Mua nhiều giảm ${a.rate}%`, '-' + money(a.combo), 'minus') : ''}${a.voucher ? row('Voucher', '-' + money(a.voucher), 'minus') : ''}${row('Phí ship', a.ship ? money(a.ship) : 'Miễn phí')}</section>`;
    cartBox.innerHTML = closeBtn + `<h2>Giỏ hàng</h2>` + (cart.length ? `${parts.map(part).join('')}
      <div class="total"><span>Tổng</span><b>${money(parts.reduce((n, a) => n + a.total, 0))}</b></div><button class="btn wide" data-act="checkout">Đặt hàng</button>`
      : `<div class="empty"><div class="lonely">${duck('seek')}${basket}</div><p>Giỏ đang trống. Lướt vài video để tìm đồ cho bé.</p><button class="pill dark" data-act="feed">Lướt video</button></div>`);
  }
  let toastTimer;
  const cheer = (p, color) => `<span class="cheer">${duck('happy')}<span class="drop">${garmentSvg(p, color)}</span>${basket}</span>`; // the duck catches what was just added
  function say(text, scene = '') {
    toast.textContent = text;
    if (scene) toast.insertAdjacentHTML('afterbegin', `<span aria-hidden="true">${scene}</span>`);
    if (!toast.showPopover) return;
    if (toast.matches(':popover-open')) toast.hidePopover();
    toast.showPopover(); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.hidePopover(), 2400);
  }

  /* ---------- Vertical video feed ---------- */
  let feedWatch, current = 0;
  function openFeed(i = 0) {
    if (cartBox.open) cartBox.close();
    feed.innerHTML = closeBtn + `<div class="reel">${CLIPS.map((c, n) => {
      const p = byId(c.product);
      return `<section class="clip" data-n="${n}" aria-label="Video ${n + 1} trên ${CLIPS.length}: ${p.name}" style="background:${SCENES[c.scene].bg}">
        ${c.video ? `<video src="${c.video}" playsinline muted loop preload="metadata"></video>` : sceneSvg(c)}
        <div class="tap"></div><div class="beats">${c.lines.map((l, k) => `<p style="--k:${k}">${l}</p>`).join('')}</div>
        <div class="rail"><button data-act="like" data-id="${p.id}" aria-pressed="${liked.has(p.id)}" aria-label="Thích ${p.name}">${heart}<span>Thích</span></button>
          <button data-act="share" data-id="${p.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5l7 7-7 7v-4c-5 0-8 1-10 4 0-6 4-10 10-10z" class="fill"/></svg><span>Chia sẻ</span></button>
          <button data-act="pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><span>Dừng</span></button></div>
        <div class="offer"><a href="#sp-${p.id}" data-act="goto"><span class="thumb" style="background:${p.colors[0][3]}">${garmentSvg(p)}</span><span><b>${p.name}</b><em>${priceHtml(p)}</em></span></a><button class="btn" data-act="pick" data-id="${p.id}">Chọn size</button></div>
        <div class="bar"><i></i></div></section>`;
    }).join('')}</div><div class="arrows"><button data-act="prev" aria-label="Video trước"><svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg></button><button data-act="next" aria-label="Video sau"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button></div>`;
    feed.showModal(); document.documentElement.classList.add('locked');
    const reel = $('.reel', feed);
    reel.scrollTop = i * reel.clientHeight;
    feedWatch = new IntersectionObserver(es => es.forEach(e => {
      const v = $('video', e.target);
      e.target.classList.toggle('on', e.isIntersecting); e.target.classList.remove('paused');
      if (e.isIntersecting) { current = +e.target.dataset.n; v?.play().catch(() => {}); } else v?.pause();
    }), { root: reel, threshold: .6 });
    $$('.clip', feed).forEach(c => feedWatch.observe(c));
  }
  const step = d => { const r = $('.reel', feed), n = (current + d + CLIPS.length) % CLIPS.length; r.scrollTo({ top: n * r.clientHeight, behavior: calm.matches ? 'auto' : 'smooth' }); };
  const pause = clip => { const off = clip.classList.toggle('paused'), v = $('video', clip); if (v) off ? v.pause() : v.play(); $('[data-act=pause] span', clip).textContent = off ? 'Phát' : 'Dừng'; };
  const like = (id, on) => { on ? liked.add(id) : liked.delete(id); save('liked', [...liked]); $$(`[data-act=like][data-id="${id}"]`).forEach(b => b.setAttribute('aria-pressed', on)); };
  feed.addEventListener('close', () => { feedWatch?.disconnect(); feed.innerHTML = ''; document.documentElement.classList.remove('locked'); });
  feed.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); }
  });
  let tapTimer;
  feed.addEventListener('click', e => {
    if (!e.target.classList.contains('tap')) return;
    const clip = e.target.closest('.clip');
    if (tapTimer) { // double tap: like, with a heart where the finger landed
      clearTimeout(tapTimer); tapTimer = null; like(CLIPS[+clip.dataset.n].product, true);
      const r = clip.getBoundingClientRect(), h = document.createElement('i');
      h.className = 'pop'; h.innerHTML = heart; h.style.left = e.clientX - r.left + 'px'; h.style.top = e.clientY - r.top + 'px';
      clip.append(h); setTimeout(() => h.remove(), 800);
    } else tapTimer = setTimeout(() => { tapTimer = null; pause(clip); }, 260);
  });

  /* ---------- Nail & Spa preview ---------- */
  function nail() {
    main.innerHTML = `<section class="lux"><div class="luxText"><h1>Màu sơn của riêng bạn</h1><p>Gian Nail &amp; Spa của Chuse sắp mở. Chọn một màu để xem trên móng.</p></div>
      <div class="luxBottle">${bottleSvg()}</div>
      <div class="luxHand">${handSvg()}</div>
      <div class="shades" role="group" aria-label="Màu sơn">${POLISH.map(([n, c], i) => `<button data-act="polish" data-i="${i}" aria-pressed="${i === polish}"><i style="background:${c}"></i>${n}</button>`).join('')}</div></section>
      <section class="menu"><h2>Dịch vụ</h2><ul>${SERVICES.map(([n, d, m, c], i) => `<li><div><h3>${n}</h3><p>${d}</p></div><span>${m} phút</span><b>${money(c)}</b><button data-act="book" data-i="${i}" aria-label="Đặt lịch ${n}">Đặt lịch</button></li>`).join('')}</ul></section>`;
    tint();
  }
  const slot = { svc: 0, day: 0, time: null };
  const TIMES = ['9:00', '10:30', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00']; // sample opening hours
  function drawBook() {
    const [n, d, m, c] = SERVICES[slot.svc], days = Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setDate(t.getDate() + 1 + i); return t; });
    const wd = t => ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][t.getDay()], dm = t => t.getDate() + '/' + (t.getMonth() + 1);
    sheet.innerHTML = closeBtn + `<div class="booking"><h2>${n}</h2><p>${m} phút, ${money(c)}. Màu ${POLISH[polish][0].toLowerCase()}.</p>
      <div class="days" role="group" aria-label="Ngày">${days.map((t, i) => `<button data-act="day" data-i="${i}" aria-pressed="${i === slot.day}"><small>${wd(t)}</small>${dm(t)}</button>`).join('')}</div>
      <div class="times" role="group" aria-label="Giờ">${TIMES.map(t => `<button data-act="time" data-v="${t}" aria-pressed="${t === slot.time}">${t}</button>`).join('')}</div>
      <button class="confirm" data-act="hold">${slot.time ? `Giữ chỗ ${slot.time}, ${wd(days[slot.day]).toLowerCase()} ${dm(days[slot.day])}` : 'Chọn giờ để giữ chỗ'}</button></div>`;
  }
  const tint = () => { main.style.setProperty('--lacquer', POLISH[polish][1]); document.body.style.setProperty('--ground', POLISH[polish][2]); };

  /* ---------- Sway: each hanging piece is a damped pendulum ---------- */
  let bobs = [], lastY = scrollY, px = 0, running = false;
  function collect() { bobs = $$('[data-swing]').map((el, i) => ({ el, a: calm.matches ? 0 : 7 * (i % 2 ? 1 : -1), v: 0, f: i * 1.3 })); if (!running && bobs.length && !calm.matches) { running = true; requestAnimationFrame(tick); } }
  function tick(t) {
    if (!bobs.length) { running = false; return; }
    const dy = Math.max(-60, Math.min(60, scrollY - lastY)); lastY = scrollY;
    if (scrollY < innerHeight * 2.4) for (const b of bobs) {
      const breeze = Math.sin(t / 900 + b.f) * .035;
      b.v += breeze + dy * .012 - b.a * .012; b.v *= .972; b.a = Math.max(-28, Math.min(28, b.a + b.v));
      b.el.style.transform = `rotate(${b.a.toFixed(2)}deg)`;
    }
    requestAnimationFrame(tick);
  }
  addEventListener('pointermove', e => {
    const dx = e.clientX - px; px = e.clientX;
    if (route === 'nail') { if (!calm.matches) main.style.setProperty('--light', (e.clientX / innerWidth * 90 - 20).toFixed(1) + 'px'); return; }
    if (Math.abs(dx) > 80 || !e.target.closest?.('.hero,.stage,.tet')) return;
    for (const b of bobs) { const r = b.el.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); if (d < r.width * .8) b.v -= dx * .035 * (1 - d / r.width); }
  }, { passive: true });

  let miniWatch;
  function watchMini() {
    miniWatch?.disconnect();
    miniWatch = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { threshold: .3 });
    $$('.strip .mini').forEach(m => miniWatch.observe(m));
  }

  /* ---------- Menu: tabs while there are few lines, a full panel once there are many ---------- */
  const worldOf = p => p.world || 'kids', PAGES = { kids: home, nail };
  const menuBox = $('#menuBox'), chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  let manyLines = false;
  const allWorlds = () => manyLines ? [...WORLDS, ...SAMPLE_WORLDS] : WORLDS;
  function drawWorlds(now) {
    const all = allWorlds(), cur = WORLDS.find(w => w.id === now), nav = $('.worlds'), tabs = all.length > 3 ? [cur, ...all.filter(w => w !== cur && !w.sample)].slice(0, 3).sort((a, b) => all.indexOf(a) - all.indexOf(b)) : all;
    nav.dataset.size = all.length > 3 ? 'many' : all.length > 2 ? 'some' : 'few'; // phones have room for two tabs, desktops for three
    const link = w => `<a href="${w.hash}" ${w.id === now ? 'aria-current="page"' : ''}>${esc(w.name)}</a>`;
    nav.innerHTML = tabs.map(link).join('') + `<button class="all" data-act="menu" aria-haspopup="dialog">Tất cả${chevron}</button><button class="now" data-act="menu" aria-haspopup="dialog">${esc(cur.name)}${chevron}</button>`;
    $('#footWorlds').innerHTML = WORLDS.map(w => `<a href="${w.hash}">${esc(w.name)}</a>`).join('');
    $('#tryMenu').textContent = manyLines ? 'Về menu hai ngành' : 'Xem thử menu 6 ngành';
  }
  function drawMenu() {
    const art = { kids: () => garmentSvg(byId('vay-co-sen')), nail: handSvg }, now = document.body.dataset.world;
    menuBox.innerHTML = closeBtn + `<h2>Ngành hàng</h2><div class="tiles">${allWorlds().map(w => w.sample
      ? `<section class="tile sample" style="background:${w.bg}"><h3>${w.name}</h3><p>Ví dụ, chưa bán</p></section>`
      : `<section class="tile ${w.id}" style="background:${w.bg}"><a class="big" href="${w.hash}" ${w.id === now ? 'aria-current="page"' : ''}><h3>${esc(w.name)}</h3>${art[w.id]?.() || ''}</a><ul>${w.types.map(t => `<li><a href="${w.hash}" data-type="${esc(t)}">${esc(t)}</a></li>`).join('')}</ul></section>`).join('')}</div>`;
  }

  /* ---------- Routing ---------- */
  history.scrollRestoration = 'manual';
  let route = null, slotShown = null;
  function render() {
    const link = parse(), p = link?.p, sale = location.hash === '#sale', admin = DESK[location.hash], other = desk.shops.find(s => s.state === 'ok' && '#shop-' + s.id === location.hash), extra = other ? () => otherShop(other) : { ...SELL, ...DESK, '#gian-hang': shopPage }[location.hash], world = p ? worldOf(p) : WORLDS.find(w => w.hash === location.hash)?.id || 'kids';
    document.body.dataset.world = world; document.body.dataset.page = admin ? 'admin' : p ? 'detail' : 'list';
    drawWorlds(world); shopDoor();
    document.body.classList.remove('tinting'); bobs = [];
    if (link && (link.color || link.size)) { // opened from a shared link
      choice = startChoice(p); view = 'hang';
      if (p.colors[link.color]) choice.color = +link.color;
      if (inStock(p, +link.size)) choice.size = +link.size;
    }
    p ? detail(p) : extra ? extra() : sale ? salePage() : PAGES[world] ? PAGES[world]() : soonPage(WORLDS.find(w => w.id === world));
    $$('[href="#sale"]').forEach(a => sale ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = p ? (p.title || p.name) + ' · Chuse Shop' : admin ? 'Quản trị · Chuse Shop' : 'Chuse Shop';
    collect();
    scrollTo(0, p || extra || sale || world !== 'kids' ? 0 : homeScroll);
    if (toShop) { toShop = false; $('#shop')?.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    lastY = scrollY;
    route = p ? p.id : extra ? location.hash.slice(1) : sale ? 'sale' : world; slotShown = slotNow();
  }
  // The way into the seller centre: always in the header and the phone's bottom bar, with a count when Chuse sent something back.
  function shopDoor() {
    const n = store.open ? store.items.filter(i => i.status === 'back').length + (store.state === 'back') : 0;
    $('.shopLink span').textContent = store.open ? 'Shop của tui' : 'Bán hàng';
    $$('.need').forEach(b => { b.hidden = !n; b.textContent = n; });
    $$('.top [href="#ban-hang"],.dock [href="#ban-hang"]').forEach(a => SELL[location.hash] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  function go() {
    asking = tuning = scrap = dropLine = null;
    const from = route, morph = id => { const el = $$(`#main a[data-id="${id}"] .garment`).find(g => { const r = g.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }); if (el) el.style.viewTransitionName = 'gar'; };
    if (!document.startViewTransition || calm.matches) return render();
    const next = parse()?.p.id;
    if (next && !byId(from)) morph(next);
    const vt = document.startViewTransition(() => { render(); if (!next && byId(from)) morph(from); });
    vt.finished.finally(() => $$('a .garment').forEach(g => g.style.viewTransitionName = ''));
  }
  addEventListener('hashchange', go);
  setInterval(() => {
    $$('[data-clock]').forEach(c => c.textContent = left());
    if (slotNow() !== slotShown && !SELL['#' + route] && !DESK['#' + route] && !$('dialog[open]')) { const y = scrollY; render(); scrollTo(0, y); } // prices change with the window
  }, 1000);

  /* ---------- Events ---------- */
  const acts = {
    skip: (b, e) => { e.preventDefault(); main.focus(); },
    feed: b => openFeed(+b.dataset.i || 0),
    cart: () => { drawCart(); cartBox.showModal(); },
    menu: () => { drawMenu(); menuBox.showModal(); },
    tryMenu: () => { manyLines = !manyLines; drawWorlds(document.body.dataset.world); if (manyLines) acts.menu(); else scrollTo(0, 0); },
    close: b => b.closest('dialog').close(),
    cat: b => { cat = b.dataset.cat; $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); grid(); },
    reset: () => { query = $('#q').value = ''; cat = 'Tất cả'; $$('.chips button').forEach((x, i) => x.setAttribute('aria-pressed', !i)); grid(); },
    pick: b => openSheet(byId(b.dataset.id)),
    color: b => { choice.color = +b.dataset.i; paint(); refocus(b); },
    size: b => { choice.size = +b.dataset.s; paint(); refocus(b); },
    view: b => { view = b.dataset.v; paint(); refocus(b); },
    add: () => { if (add()) { if (sheet.open) sheet.close(); say('Đã thêm vào giỏ', cheer(byId(choice.id), choice.color)); } },
    buynow: () => { if (add()) acts.cart(); },
    more: b => { cart[b.dataset.i].n++; sync(); },
    less: b => { if (!--cart[b.dataset.i].n) cart.splice(b.dataset.i, 1); sync(); },
    checkout: () => say('Bản demo chưa có bước thanh toán'),
    like: b => like(b.dataset.id, b.getAttribute('aria-pressed') !== 'true'),
    kind: b => { draft.kind = draft.kind === b.dataset.v ? '' : b.dataset.v; fine('photos'); keep(); show('#sfPhotos', photosHtml()); redraw(); refocus(b); },
    hue: b => { const i = +b.dataset.i; draft.colors = draft.colors.includes(i) ? draft.colors.filter(x => x !== i) : [...draft.colors, i]; fine('colors'); keep(); show('#sfColors', colorsHtml()); show('#sfPhotos', photosHtml()); redraw(); refocus(b); },
    cover: b => { draft.photos.unshift(...draft.photos.splice(b.dataset.i, 1)); keep(); show('#sfPhotos', photosHtml()); redraw(); },
    dropPhoto: b => { draft.photos.splice(b.dataset.i, 1); keep(); show('#sfPhotos', photosHtml()); redraw(); },
    clearDraft: () => { draft = blank(); addStep = 1; keep(); addPage(); scrollTo(0, 0); },
    addTo: b => addTo(+b.dataset.v),
    regStep: b => regTo(+b.dataset.v),
    tryShop: () => { store.open = true; keep(); render(); },
    closeShop: () => {
      if (!closing) { closing = true; infoPage(); return $('[data-act=closeShop]').focus(); }
      closing = false; sent = null; Object.keys(store).forEach(k => delete store[k]); Object.assign(store, structuredClone(SAMPLE_SHOP), { open: false }); draft = blank(); addStep = 1; reg = newReg(); save('reg', reg); keep(); location.hash = '#ban-hang';
    },
    only: b => { only = b.dataset.v; redraw(); refocus(b); },
    sizeOn: b => { const s = b.dataset.v; if (s in draft.stock) delete draft.stock[s]; else draft.stock[s] = 1; sizesChanged(b); },
    sizeStep: b => { const s = b.dataset.v; draft.stock[s] = Math.max(0, Math.min(9999, draft.stock[s] + +b.dataset.i)); sizesChanged(b); },
    fillStock: b => { Object.keys(draft.stock).forEach(s => draft.stock[s] = +b.dataset.v); sizesChanged(b); },
    allSizes: () => { Object.keys(SIZES).forEach(s => draft.stock[s] = 1); sizesChanged(); },
    noteAdd: b => { const t = b.dataset.v, n = draft.note.trim(); if (plain(n).includes(plain(t))) return; draft.note = ((n ? n.replace(/[.,]?$/, '. ') : '') + t).slice(0, 240); $('#f-note').value = draft.note; keep(); },
    copyItem: b => { const it = structuredClone(store.items.find(i => i.id === b.dataset.id)); delete it.status; draft = { ...it, id: null, ok: false, catSet: true }; addStep = 1; keep(); location.hash = '#dang-mon'; say('Đã chép. Đổi ảnh, tên rồi gửi'); },
    resend: () => { store.state = 'wait'; store.reason = ''; keep(); render(); say('Đã gửi lại hồ sơ'); },
    queueTab: b => { queueTab = b.dataset.v; asking = null; deskDraw(`[data-act=queueTab][data-v=${queueTab}]`); },
    okItem: b => { const { s, it } = findItem(b.dataset.id); it.status = 'live'; it.reason = ''; keep(); deskDraw('[data-act=okItem]'); say(s.state === 'ok' ? 'Đã duyệt, món đang bán' : 'Đã duyệt món. Duyệt shop nữa thì món mới lên trang'); },
    okShop: b => { const s = findShop(b.dataset.id); s.state = 'ok'; s.reason = ''; keep(); deskDraw('[data-act=okShop]'); say('Shop đang hoạt động'); },
    ask: b => { asking = b.dataset.v; deskDraw('#why'); },
    askOff: () => { const v = asking; asking = null; deskDraw(`[data-act=ask][data-v="${v}"]`); },
    reason: b => { const t = $('#why'), v = t.value.trim(); if (!v.includes(b.dataset.v)) t.value = (v ? v.replace(/[.,]?$/, '. ') : '') + b.dataset.v; $('#e-why').textContent = ''; t.focus(); },
    goodHide: b => { const it = desk.goods.find(i => i.id === b.dataset.id); it.status = it.status === 'live' ? 'off' : 'live'; keep(); deskDraw(`[data-act=goodHide][data-id="${it.id}"]`); },
    goodEdit: b => { draft = { ...structuredClone(desk.goods.find(i => i.id === b.dataset.id)), catSet: true }; addStep = 1; keep(); location.hash = '#them-hang'; },
    goodDrop: b => { const id = b.dataset.id; if (scrap !== id) { scrap = id; return deskDraw(`[data-act=goodDrop][data-id="${id}"]`); } scrap = null; desk.goods = desk.goods.filter(i => i.id !== id); if (draft.id === id) draft = blank(); keep(); deskDraw(); say('Đã xóa món đồ'); },
    goodOff: b => { const id = b.dataset.id, t = desk.tweak[id] ??= {}; t.off = !t.off; keep(); deskDraw(`[data-act=goodOff][data-id="${id}"]`); },
    tune: b => { const id = b.dataset.id; tuning = tuning === id ? null : id; deskDraw(tuning ? '#newPrice' : `[data-act=tune][data-id="${id}"]`); },
    goodSize: b => { const { id, v } = b.dataset, p = byId(id), z = +v; (desk.tweak[id] ??= {}).out = p.out.includes(z) ? p.out.filter(x => x !== z) : [...p.out, z]; keep(); deskDraw(`[data-act=goodSize][data-v="${v}"]`); },
    lineColor: b => { lineColor = +b.dataset.i; $$('[data-act=lineColor]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    dropLine: b => { const id = b.dataset.id; if (dropLine !== id) { dropLine = id; return deskDraw(`[data-act=dropLine][data-id="${id}"]`); } dropLine = null; desk.lines = desk.lines.filter(l => l.id !== id); desk.off = desk.off.filter(x => x !== id); joinLines(); keep(); deskDraw(); say('Đã xóa ngành hàng'); },
    hide: b => { const it = store.items.find(i => i.id === b.dataset.id); it.status = it.status === 'live' ? 'off' : 'live'; keep(); redraw(); },
    editItem: b => { draft = { ...structuredClone(store.items.find(i => i.id === b.dataset.id)), catSet: true }; addStep = 1; keep(); location.hash = '#dang-mon'; },
    removeItem: b => { const id = b.dataset.id; if (dropping !== id) { dropping = id; return redraw(); } dropping = null; store.items = store.items.filter(i => i.id !== id); store.promos.sale.items = store.promos.sale.items.filter(x => x !== id); if (draft.id === id) draft = blank(); keep(); const y = scrollY; itemsPage(); scrollTo(0, y); say('Đã xóa món đồ'); },
    dropCat: b => { const [c] = store.cats.splice(b.dataset.i, 1); store.items.forEach(i => { if (i.own === c) i.own = ''; }); if (draft.own === c) draft.own = ''; keep(); const y = scrollY; catPage(); scrollTo(0, y); },
    trialN: b => { trial.n = +b.dataset.v; show('#trial', trialHtml()); refocus(b); },
    shopCat: b => { shopCat = b.dataset.v; shopPage(); refocus(b); },
    pocket: () => {
      if (doneToday()) return;
      const n = run(), v = DAILY[n];
      visit = { last: dayKey(), run: n + 1 }; wallet.push({ value: v, till: dayKey(7) }); save('visit', visit); save('wallet', wallet);
      const y = scrollY; fresh = n; salePage(); fresh = -1; collect(); scrollTo(0, y); say(`Trong túi có voucher ${money(v)}`);
    },
    remind: b => { const k = b.dataset.v, on = !remind.includes(k); remind = on ? [...remind, k] : remind.filter(x => x !== k); save('remind', remind); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sẽ nhắc bạn' : 'Nhắc tui'; if (on) say('Đã lưu. Bản demo chưa gửi thông báo thật'); },
    withPick: b => { withPick = !withPick; drawShare(); refocus(b); },
    copy: async () => { const box = $('#shareUrl'); try { await navigator.clipboard.writeText(box.value); say('Đã chép link'); } catch { box.focus(); box.select(); say('Bấm giữ link để chép'); } },
    native: async () => { try { await navigator.share({ title: byId(choice.id).name, text: `${byId(choice.id).name}, ${money(priceOf(byId(choice.id)))} ở Chuse`, url: shareUrl() }); } catch (err) { if (err.name !== 'AbortError') say('Máy này chưa chia sẻ được, chép link giúp tui nhé'); } },
    pause: b => pause(b.closest('.clip')),
    prev: () => step(-1), next: () => step(1),
    goto: () => feed.close(),
    share: b => { if (choice?.id !== b.dataset.id) { choice = startChoice(byId(b.dataset.id)); view = 'hang'; } withPick = true; sheet.className = 'sheet'; drawShare(); sheet.showModal(); },
    polish: b => { polish = +b.dataset.i; document.body.classList.add('tinting'); tint(); $$('[data-act=polish]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    book: b => { slot.svc = +b.dataset.i; slot.time = null; sheet.className = 'sheet luxSheet'; drawBook(); sheet.showModal(); },
    day: b => { slot.day = +b.dataset.i; const x = $('.days').scrollLeft; drawBook(); $('.days').scrollLeft = x; refocus(b); },
    time: b => { slot.time = b.dataset.v; drawBook(); refocus(b); },
    hold: () => { if (!slot.time) return say('Chọn giờ trước nhé'); sheet.close(); say('Bản demo chưa gửi lịch hẹn thật'); },
    famColor: b => { fam.color = +b.dataset.i; family(); refocus(b); },
    famWho: b => { fam[b.dataset.v].on = !fam[b.dataset.v].on; family(); refocus(b); },
    famAdd: () => { const on = famPicks().filter(x => x.on); on.forEach(x => put({ id: x.p.id, color: fam.color, size: x.size })); sync(true); say(`Đã thêm ${on.length} món vào giỏ`, cheer(on[0].p, fam.color)); },
    game: openGame,
    fav: b => { const keep = play.pair[b.dataset.i], next = play.rest.shift(); if (next) { play.round++; +b.dataset.i ? play.pair = [next, keep] : play.pair = [keep, next]; } else play.pair = [keep]; drawGame(); $('.versus button,.won .btn', game).focus({ preventScroll: true }); }
  };
  // Redrawing options replaces the pressed button, so give focus back to its twin.
  const sizesChanged = b => { if (Object.values(draft.stock).some(n => n > 0)) fine('stock'); keep(); show('#sfSizes', sizesHtml()); show('#preview', previewHtml()); if (b) refocus(b); };
  const refocus = b => { const d = b.dataset, root = sheet.open ? sheet : main; $(`[data-act=${d.act}]${d.i ? `[data-i="${d.i}"]` : ''}${d.s ? `[data-s="${d.s}"]` : ''}${d.v ? `[data-v="${d.v}"]` : ''}`, root)?.focus({ preventScroll: true }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (e.target.matches('dialog.drawer,dialog.sheet,#menuBox')) return e.target.close(); // click on the backdrop
    const pickLine = e.target.closest('#menuBox a');
    if (pickLine) {
      menuBox.close(); query = $('#q').value = ''; homeScroll = 0;
      cat = pickLine.dataset.type && pickLine.hash === '#home' ? pickLine.dataset.type : 'Tất cả'; toShop = cat !== 'Tất cả';
      if (pickLine.hash === location.hash) { e.preventDefault(); render(); }
    }
    if (route === 'kids' && e.target.closest('#main a')) homeScroll = scrollY;
    if (b) acts[b.dataset.act](b, e);
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'catForm') {
      const v = $('#newCat').value.trim(); if (!v) return;
      if (store.cats.some(c => plain(c) === plain(v))) return say('Danh mục này có rồi');
      store.cats.push(v); keep(); show('#catList', catsHtml()); show('#f-own', ownList().map(([a, t]) => `<option value="${esc(a)}" ${a === draft.own ? 'selected' : ''}>${esc(t)}</option>`).join('')); $('#newCat').value = '';
    }
    if (e.target.id === 'sellForm') addTo(addStep + 1);
    if (e.target.id === 'regForm') regTo(reg.step + 1);
    if (e.target.id === 'askForm') {
      const { kind, id } = e.target.dataset, why = $('#why').value.trim();
      if (why.length < 5) { $('#e-why').textContent = 'Ghi lý do để shop biết đường sửa.'; return $('#why').focus(); }
      const x = kind === 'item' ? findItem(id).it : findShop(id); x.reason = why;
      if (kind === 'item') x.status = 'back'; else x.state = x.state === 'ok' ? 'locked' : 'back';
      asking = null; keep(); deskDraw(); say(kind === 'item' ? 'Đã trả lại, shop thấy lý do' : x.state === 'locked' ? 'Đã khóa shop' : 'Đã trả lại hồ sơ');
    }
    if (e.target.id === 'tuneForm') {
      const n = digits($('#newPrice').value);
      if (n < 10000 || n > 1e7) { $('#e-newPrice').textContent = 'Giá từ 10.000đ đến 10.000.000đ.'; return $('#newPrice').focus(); }
      (desk.tweak[e.target.dataset.id] ??= {}).price = n; keep(); deskDraw('#newPrice'); say('Đã lưu giá mới');
    }
    if (e.target.id === 'feeForm') {
      const raw = $('#feeIn').value.trim().replace(',', '.'), n = Math.round(+raw * 10) / 10;
      if (!raw || !(n >= 0 && n <= 30)) { $('#e-fee').textContent = 'Mức phí từ 0% đến 30%.'; return $('#feeIn').focus(); }
      desk.fee = n; keep(); deskDraw('#feeIn'); say(`Phí mới là ${feeText()}`);
    }
    if (e.target.id === 'lineForm') {
      const name = $('#lineName').value.trim(), types = [...new Set($('#lineTypes').value.split(',').map(t => t.trim()).filter(Boolean))].slice(0, 6);
      const bad = name.length < 2 ? 'Tên ngành cần ít nhất 2 chữ cái.' : [...BASE_WORLDS, ...desk.lines].some(w => plain(w.name) === plain(name)) ? 'Ngành này có rồi.' : '';
      if (bad) { $('#e-line').textContent = bad; return $('#lineName').focus(); }
      desk.lines.push({ id: 'n' + Date.now().toString(36), name, types, bg: LINE_COLORS[lineColor][1] }); joinLines(); keep(); deskDraw('#lineName'); say(`Đã thêm ngành ${name} vào menu`);
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'f-photos') addPhotos(e.target.files);
    if (e.target.dataset?.line) { const id = e.target.dataset.line; desk.off = e.target.checked ? desk.off.filter(x => x !== id) : [...desk.off, id]; joinLines(); keep(); deskDraw(`[data-line="${id}"]`); }
    if (e.target.dataset?.size && !e.target.value) sizesChanged();
    if (e.target.id === 'trialItem') { trial.id = e.target.value; show('#trial', trialHtml()); $('#trialItem').focus(); }
    if (e.target.dataset?.promo) {
      const k = e.target.dataset.promo, p = store.promos[k]; p.on = e.target.checked;
      if (k === 'sale' && p.on && (!p.till || p.till < dayKey())) p.till = dayKey(7);
      show('#promoList', promosHtml()); promoChanged(k); $(`[data-promo="${k}"]`).focus();
    }
    if (e.target.dataset?.sale) {
      const s = store.promos.sale, id = e.target.dataset.sale; s.items = e.target.checked ? [...s.items, id] : s.items.filter(x => x !== id); promoChanged('sale');
    }
    if (e.target.dataset?.catI) { // rename a shop category and the items filed under it
      const i = +e.target.dataset.catI, old = store.cats[i], v = e.target.value.trim();
      if (!v || store.cats.some((c, n) => n !== i && plain(c) === plain(v))) { e.target.value = old; return say(v ? 'Danh mục này có rồi' : 'Tên danh mục không để trống'); }
      store.cats[i] = v; store.items.forEach(x => { if (x.own === old) x.own = v; }); if (draft.own === old) draft.own = v;
      keep(); show('#f-own', ownList().map(([a, t]) => `<option value="${esc(a)}" ${a === draft.own ? 'selected' : ''}>${esc(t)}</option>`).join('')); redraw();
    } const key = e.target.dataset?.fam; if (key) fam[key].size = e.target.value; });
  document.addEventListener('input', e => {
    const f = e.target.dataset?.f, size = e.target.dataset?.size;
    if (e.target.dataset?.p) {
      const [k, key] = e.target.dataset.p.split('.'), box = e.target;
      if (key === 'till') store.promos[k][key] = box.value;
      else { const n = digits(box.value); store.promos[k][key] = n; box.value = amount(n); }
      promoChanged(k);
    }
    if (e.target.id === 'newPrice') { e.target.value = amount(digits(e.target.value)); $('#e-newPrice').textContent = ''; }
    if (e.target.id === 'shopName') { store.name = e.target.value.trim() || 'Shop chưa đặt tên'; keep(); show('#barName', esc(store.name)); show('#barFace', esc(store.name[0].toUpperCase())); }
    if (e.target.dataset?.info) { const k = e.target.dataset.info; store.info[k] = e.target.value; keep(); if (k === 'phone') $('#e-phone').textContent = phoneOk(e.target.value) ? '' : 'Số điện thoại gồm 10 số, bắt đầu bằng 0.'; }
    if (e.target.dataset?.r) { const k = e.target.dataset.r; reg[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; save('reg', reg); fine(k); if (k === 'type') { openPage(); $(`[data-r=type][value=${reg.type}]`).focus(); } }
    if (f === 'price') { draft.price = digits(e.target.value); e.target.value = draft.price ? draft.price.toLocaleString('vi-VN') : ''; }
    else if (f) draft[f] = f === 'ok' ? e.target.checked : e.target.value;
    if (size) { const v = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = v; if (v === '') delete draft.stock[size]; else draft.stock[size] = +v; }
    if (f === 'cat') draft.catSet = true;
    if (f === 'name' && !draft.catSet && guess(draft.name)) $('#f-cat').value = draft.cat = guess(draft.name);
    if (f === 'price') show('#gets', getsHtml());
    if (f || size) { fine(e.target.closest('[data-err]')?.dataset.err); keep(); show('#preview', previewHtml()); }
    if (e.target.id === 'h') { height = +e.target.value; save('height', height); choice = null; measure(); }
    if (e.target.id === 'q') {
      if (!query && cat !== 'Tất cả') { cat = 'Tất cả'; $$('[data-act=cat]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === cat)); }
      query = e.target.value;
      if (route !== 'kids') { homeScroll = 0; location.hash = '#home'; } else grid();
      requestAnimationFrame(() => setTimeout(() => query && $('#shop')?.scrollIntoView({ block: 'start' }), route === 'kids' ? 0 : 400));
    }
  });
  narrow.addEventListener('change', () => { if (!byId(route)) { homeScroll = scrollY; render(); } });

  render(); sync();
}
