// The lively half of the home page: the wardrobe, places to go, dressing up a friend, the giraffe that measures, and notes for parents.
import { S, $, $$, acts, calm, esc, load, save, say } from './core.js';
import { PALETTE, SIZE_INFO, drawn, duck } from './art.js';
import { TYPES } from './price.js';
import { garland, wall } from './feast.js';
import { RETURN } from './rules.js';
import { growKey, kidNow } from './kids.js';

/* ---------- Three friends who wear the drawn clothes. Garments sit in a 200 x 215 box, so heads go above y = 20. ---------- */
const INK = '#17224d';
const FRIENDS = {
  gau: { name: 'Gấu', fur: '#c98a54', pale: '#f6dcb8', ears: '<circle cx="52" cy="-76" r="21" fill="#c98a54"/><circle cx="148" cy="-76" r="21" fill="#c98a54"/><circle cx="52" cy="-76" r="11" fill="#f6dcb8"/><circle cx="148" cy="-76" r="11" fill="#f6dcb8"/>' },
  tho: { name: 'Thỏ', fur: '#fff4ee', pale: '#ffd3da', ears: '<g transform="rotate(-9 74 -80)"><ellipse cx="74" cy="-112" rx="17" ry="46" fill="#fff4ee"/><ellipse cx="74" cy="-108" rx="8" ry="33" fill="#ffb3c0"/></g><g transform="rotate(13 126 -80)"><ellipse cx="126" cy="-112" rx="17" ry="46" fill="#fff4ee"/><ellipse cx="126" cy="-108" rx="8" ry="33" fill="#ffb3c0"/></g>' },
  meo: { name: 'Mèo', fur: '#ffa64d', pale: '#fff0da', ears: '<path d="M46 -58L48 -106Q50 -112 56 -108L92 -84Z" fill="#ffa64d"/><path d="M154 -58L152 -106Q150 -112 144 -108L108 -84Z" fill="#ffa64d"/><path d="M56 -72L57 -94L76 -82Z" fill="#ffc9b8"/><path d="M144 -72L143 -94L124 -82Z" fill="#ffc9b8"/>', more: '<path d="M88 -88l4 16M100 -90v18M112 -88l-4 16" stroke="#d97a1f" stroke-width="6" stroke-linecap="round"/><path d="M42 -22l-22 -5M42 -14l-22 4M158 -22l22 -5M158 -14l22 4" stroke="#17224d" stroke-width="2.500" stroke-linecap="round"/>' }
};
const HATS = {
  khong: ['Không đội', ''],
  no: ['Nơ', '<path d="M100 -88Q70 -112 66 -92Q62 -68 100 -82Q138 -68 134 -92Q130 -112 100 -88Z" fill="#ff5d7a"/><circle cx="100" cy="-86" r="9" fill="#d93a59"/>'],
  mu: ['Mũ rơm', '<ellipse cx="100" cy="-72" rx="74" ry="14" fill="#f2c65a"/><path d="M60 -74Q60 -118 100 -118Q140 -118 140 -74Q100 -62 60 -74Z" fill="#ffdb7d"/><path d="M60 -84Q100 -72 140 -84V-74Q100 -62 60 -74Z" fill="#d9301a"/>'],
  mien: ['Vương miện', '<path d="M64 -72L58 -112L82 -94L100 -122L118 -94L142 -112L136 -72Q100 -62 64 -72Z" fill="#ffd43b"/><g fill="#d9301a"><circle cx="100" cy="-82" r="5"/><circle cx="78" cy="-83" r="4"/><circle cx="122" cy="-83" r="4"/></g>']
};
const inner = (kind, c) => drawn([kind, c]).replace(/^<svg[^>]*>|<\/svg>$/g, '');
const friend = ({ who, kind, color, hat = 'khong' }) => { const f = FRIENDS[who];
  return `<svg class="friend" viewBox="-10 -165 220 440" aria-hidden="true"><ellipse cx="100" cy="264" rx="76" ry="9" fill="${INK}" opacity=".14"/>
    <path d="M74 160V248M126 160V248" stroke="${f.fur}" stroke-width="28" stroke-linecap="round"/><ellipse cx="70" cy="256" rx="23" ry="12" fill="${f.fur}"/><ellipse cx="130" cy="256" rx="23" ry="12" fill="${f.fur}"/>
    <path d="M58 44Q40 84 30 146M142 44Q160 84 170 146" fill="none" stroke="${f.fur}" stroke-width="20" stroke-linecap="round"/><rect x="58" y="14" width="84" height="172" rx="38" fill="${f.fur}"/><ellipse cx="100" cy="120" rx="28" ry="42" fill="${f.pale}"/>
    <g class="wear">${inner(kind, color)}</g>
    <g class="nod">${f.ears}<ellipse cx="100" cy="-32" rx="62" ry="54" fill="${f.fur}"/>${f.more || ''}<ellipse cx="100" cy="-10" rx="27" ry="20" fill="${f.pale}"/>
      <g class="eyes"><ellipse cx="74" cy="-36" rx="6.500" ry="8.500" fill="${INK}"/><ellipse cx="126" cy="-36" rx="6.500" ry="8.500" fill="${INK}"/><circle cx="76" cy="-39" r="2.500" fill="#fff"/><circle cx="128" cy="-39" r="2.500" fill="#fff"/></g>
      <circle cx="56" cy="-16" r="9" fill="#ff7f8f" opacity=".5"/><circle cx="144" cy="-16" r="9" fill="#ff7f8f" opacity=".5"/><ellipse cx="100" cy="-20" rx="7" ry="5" fill="${INK}"/><path d="M100 -15v5M88 -8Q94 0 100 -8Q106 0 112 -8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${HATS[hat][1]}</g></svg>`; };

/* ---------- Backdrops, each a 400 x 300 picture that fills its box ---------- */
const scene = (bg, art) => `<svg class="scenery" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 0H400V300H0Z" fill="${bg}"/>${art}</svg>`;
const cloud = (x, y, k = 1, c = '#fff') => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 30Q0 12 18 14Q28 -6 50 6Q74 2 74 22Q74 32 62 32H10Q0 32 0 30Z" fill="${c}"/>`;
const SCENES = {
  hoc: scene('#ffe58a', `<circle cx="340" cy="56" r="28" fill="#ff9d3b"/>${cloud(30, 40)}<path d="M0 236Q200 206 400 236V300H0Z" fill="#7fce7a"/><path d="M36 130H156V240H36Z" fill="#fff"/><path d="M24 134L96 88L168 134Z" fill="#d9301a"/><path d="M84 184H108V240H84Z" fill="#2f6fe4"/><path d="M50 152H74V174H50ZM118 152H142V174H118Z" fill="#8ed3f7"/><path d="M96 88V58" stroke="${INK}" stroke-width="4"/><path d="M96 58L122 66L96 76Z" fill="#ffd43b"/>`),
  choi: scene('#a9e2fb', `<circle cx="56" cy="54" r="26" fill="#ffd43b"/>${cloud(280, 40)}<path d="M0 226Q110 186 230 226T400 214V300H0Z" fill="#6cc46f"/><g fill="none" stroke-width="9"><path d="M24 226Q124 76 224 226" stroke="#ff6b6b"/><path d="M34 228Q124 92 214 228" stroke="#ffd43b"/><path d="M44 230Q124 108 204 230" stroke="#fff"/></g><circle cx="330" cy="190" r="34" fill="#3f9f52"/><path d="M330 200V240" stroke="#8a5a35" stroke-width="9"/>`),
  mua: scene('#8fb4d8', `${cloud(30, 30, 1.500, '#dfeaf5')}${cloud(250, 24, 1.500, '#dfeaf5')}<g class="drops" stroke="#eaf5ff" stroke-width="4" stroke-linecap="round">${Array.from({ length: 18 }, (_, i) => `<path d="M${(i * 71) % 396} ${84 + (i * 47) % 130}l-5 15"/>`).join('')}</g><path d="M0 240H400V300H0Z" fill="#6f98bf"/><ellipse cx="90" cy="268" rx="56" ry="9" fill="#a9cbe8"/><ellipse cx="320" cy="280" rx="64" ry="9" fill="#a9cbe8"/>`),
  lanh: scene('#d7e6fb', `<path d="M0 214Q90 164 190 214T400 196V300H0Z" fill="#fff"/><g fill="#5aa68a"><path d="M56 100L88 160H72L98 206H14L40 160H24Z"/><path d="M344 116L372 168H358L382 210H306L330 168H316Z"/></g><g class="snow" fill="#fff">${Array.from({ length: 20 }, (_, i) => `<circle cx="${(i * 83) % 396}" cy="${(i * 53) % 210}" r="${3 + i % 3}"/>`).join('')}</g>`),
  ngu: scene('#3d3a86', `<path d="M330 34A34 34 0 1 0 362 82A28 28 0 0 1 330 34Z" fill="#ffe28a"/><g class="twinkle" fill="#ffe9ad">${Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 97) % 390 + 5}" cy="${(i * 41) % 170 + 10}" r="${2 + i % 3}"/>`).join('')}</g>${cloud(26, 70, 1, '#6a66b8')}<path d="M0 236H400V300H0Z" fill="#5a55ad"/><ellipse cx="200" cy="272" rx="150" ry="20" fill="#8f8ae0"/>`),
  tet: scene('#ffe3b0', `<path d="M0 240H400V300H0Z" fill="#d9301a"/><path d="M30 246C44 180 20 130 60 40M44 150C74 130 88 100 118 84M36 190C10 170 4 140 0 120" fill="none" stroke="#7a4a2a" stroke-width="10" stroke-linecap="round"/>${[[60, 40], [118, 84], [84, 112], [40, 96], [8, 130], [46, 160], [100, 60], [26, 60], [74, 70]].map(([x, y], n) => `<g transform="translate(${x} ${y}) rotate(${n * 25})">${Array.from({ length: 5 }, (_, i) => `<ellipse cy="-11" rx="8" ry="11" fill="#ffc21a" transform="rotate(${i * 72})"/>`).join('')}<circle r="5" fill="#d9661a"/></g>`).join('')}${[[320, 74], [366, 120]].map(([x, y]) => `<path d="M${x} 0V${y - 26}M${x} ${y + 24}v22" stroke="#b5240f" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="28" ry="25" fill="#d9301a"/><path d="M${x - 13} ${y - 29}h26v7h-26zM${x - 13} ${y + 22}h26v7h-26z" fill="#ffc21a"/>`).join('')}`)
};

/* ---------- Kinds of clothes as pictures ---------- */
const FACE = { 'Áo': ['tee', 3], 'Váy': ['dress', 1], 'Quần': ['overall', 4], 'Áo dài': ['aodai', 0], 'Đồ bộ': ['set', 0], 'Đồ ngủ': ['pj', 5] };
export function wardrobe() {
  const list = TYPES.map(t => [t, S.items.filter(i => i.cat === t).length]).filter(x => x[1]); if (list.length < 2) return '';
  return `<section class="catWall wall ${wall()}"><div class="wallHead"><h2>Danh mục cho bé</h2></div><div class="doors">${list.map(([t, n]) => `<button data-act="door" data-v="${t}"><span class="candy">${garland()}<span class="kindArt" style="--tone:${PALETTE[FACE[t][1]][3]}">${drawn(FACE[t])}</span><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i></span><b>${t}</b><small>${n} món</small></button>`).join('')}</div></section>`;
}
acts.door = b => { $(`[data-act=cat][data-v="${b.dataset.v}"]`)?.click(); $('#shop').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); };

/* ---------- Where to today: goods picked by their kind and the words in their name ---------- */
const PLACES = {
  hoc: ['Đi học', { who: 'gau', kind: 'tee', color: 4 }, (i, t) => ['Áo', 'Quần'].includes(i.cat) && !/mưa|len|khoác/.test(t)],
  choi: ['Đi chơi', { who: 'tho', kind: 'dress', color: 0 }, (i, t) => ['Váy', 'Đồ bộ'].includes(i.cat) || /yếm|short|dã ngoại|đi chơi/.test(t)],
  mua: ['Ngày mưa', { who: 'meo', kind: 'rain', color: 2 }, (i, t) => /mưa|chống nước/.test(t)],
  lanh: ['Trời lạnh', { who: 'gau', kind: 'knit', color: 0 }, (i, t) => /len|khoác|hoodie|nỉ|giữ ấm|mùa đông/.test(t)],
  tet: ['Chúc Tết', { who: 'meo', kind: 'aodai', color: 0 }, i => i.cat === 'Áo dài'],
  ngu: ['Đi ngủ', { who: 'tho', kind: 'pj', color: 2 }, i => i.cat === 'Đồ ngủ']
};
const goodsFor = k => S.items.filter(i => PLACES[k][2](i, ` ${i.name} ${i.note} `.toLowerCase()));
let place = '', drawCard = null;
export function outings(card) {
  drawCard = card; const list = Object.keys(PLACES).filter(k => goodsFor(k).length); if (list.length < 2) return ''; if (!list.includes(place)) place = list[0];
  return `<section class="band outings"><h2>Hôm nay bé đi đâu?</h2><div class="places" role="group" aria-label="Chọn nơi bé đi">${list.map(k => `<button data-act="place" data-v="${k}" aria-pressed="${k === place}">${SCENES[k]}${friend(PLACES[k][1])}<b>${PLACES[k][0]}</b></button>`).join('')}</div><div class="grid" id="placeGrid">${goodsFor(place).slice(0, 4).map(card).join('')}</div></section>`;
}
acts.place = b => { place = b.dataset.v; $$('[data-act=place]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#placeGrid').innerHTML = goodsFor(place).slice(0, 4).map(drawCard).join(''); };

/* ---------- Dressing up a friend. A toy: no prices, no timer, nothing to win. ---------- */
const CLOTHES = { tee: ['Áo thun', 'Áo'], dress: ['Váy', 'Váy'], overall: ['Yếm', 'Quần'], aodai: ['Áo dài', 'Áo dài'], set: ['Đồ bộ', 'Đồ bộ'], rain: ['Áo mưa', 'Áo'], knit: ['Áo len', 'Áo'], pj: ['Đồ ngủ', 'Đồ ngủ'] };
const NAMES = { hoc: 'Trường học', choi: 'Công viên', mua: 'Trời mưa', lanh: 'Trời tuyết', ngu: 'Ban đêm', tet: 'Ngày Tết' };
const look = { who: 'gau', kind: 'overall', color: 4, hat: 'khong', at: 'choi' };
{ const old = load('friend', {}) || {}; for (const [k, ok] of Object.entries({ who: FRIENDS, kind: CLOTHES, hat: HATS, at: SCENES, color: PALETTE })) if (Object.hasOwn(ok, old[k])) look[k] = old[k]; }
export const petHead = k => options.who().find(o => o[0] === k)[2];
const options = {
  who: () => Object.entries(FRIENDS).map(([k, f]) => [k, f.name, `<svg viewBox="30 -165 140 195" aria-hidden="true">${f.ears}<ellipse cx="100" cy="-32" rx="62" ry="54" fill="${f.fur}"/><ellipse cx="100" cy="-10" rx="27" ry="20" fill="${f.pale}"/><g fill="${INK}"><circle cx="74" cy="-36" r="7"/><circle cx="126" cy="-36" r="7"/><ellipse cx="100" cy="-20" rx="7" ry="5"/></g></svg>`]),
  kind: () => Object.entries(CLOTHES).map(([k, c]) => [k, c[0], drawn([k, look.color])]),
  color: () => PALETTE.map((p, i) => [i, p[0], `<i style="background:${p[1]}"></i>`]),
  hat: () => Object.entries(HATS).map(([k, h]) => [k, h[0], h[1] ? `<svg viewBox="20 -126 160 70" aria-hidden="true">${h[1]}</svg>` : '<svg viewBox="0 0 24 24" class="none" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>']),
  at: () => Object.keys(SCENES).map(k => [k, NAMES[k], SCENES[k]])
};
const LABEL = { who: 'Bạn nào', kind: 'Mặc gì', color: 'Màu gì', hat: 'Đội gì', at: 'Ở đâu' };
const rows = () => Object.keys(LABEL).map(k => `<div class="wearRow ${k}" role="group" aria-label="${LABEL[k]}">${options[k]().map(([v, name, art]) => `<button data-act="dress" data-i="${v}" data-v="${k}" aria-pressed="${String(look[k]) === String(v)}" aria-label="${name}" title="${name}">${art}</button>`).join('')}</div>`).join('');
const parentLink = () => { const t = CLOTHES[look.kind][1]; return S.items.some(i => i.cat === t) ? `<button class="plainBtn" data-act="door" data-v="${t}">Ba mẹ xem ${t.toLowerCase()} trong shop</button>` : ''; };
const stageArt = () => SCENES[look.at] + friend(look);
export const playroom = () => `<section class="playroom"><div class="playTop"><h2>Góc chơi của bé</h2><p>Chạm để thay đồ cho bạn thú.</p></div>
    <div class="toy"><button id="toyStage" data-act="tickle" aria-label="Chọc ${FRIENDS[look.who].name} cười">${stageArt()}</button><div class="toySide"><div id="wearRows">${rows()}</div><div class="toyBtns"><button class="pill" data-act="mix">Mặc đại đi</button>${S.items.length > 3 ? '<button class="pill dark" data-act="game">Bé chọn món thích</button>' : ''}<span id="forParents">${parentLink()}</span></div></div></div></section>`;
const hop = () => { if (!calm.matches) $('#toyStage .friend')?.animate([{ transform: 'none' }, { transform: 'translateY(-9%) rotate(-3deg)', offset: .35 }, { transform: 'scale(1.05,.94)', offset: .75 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); };
function redress(keep) {
  save('friend', look); $('#toyStage').innerHTML = stageArt(); $('#toyStage').setAttribute('aria-label', `Chọc ${FRIENDS[look.who].name} cười`); $('#forParents').innerHTML = parentLink();
  const at = $$('.wearRow').map(r => r.scrollLeft); $('#wearRows').innerHTML = rows(); $$('.wearRow').forEach((r, i) => { r.scrollLeft = at[i]; });
  if (keep) $(`[data-act=dress][data-v="${keep.v}"][data-i="${keep.i}"]`)?.focus({ preventScroll: true }); hop();
}
const any = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
Object.assign(acts, {
  dress: b => { const { v, i } = b.dataset; look[v] = v === 'color' ? +i : i; redress({ v, i }); },
  mix: () => { Object.assign(look, { who: any(FRIENDS), kind: any(CLOTHES), color: +any(PALETTE), hat: any(HATS), at: any(SCENES) }); redress(); },
  tickle: () => { hop(); const s = $('#toyStage'); s.classList.add('laugh'); setTimeout(() => s.classList.remove('laugh'), 900); }
});

/* ---------- The giraffe: heights a parent keeps, on this phone only ---------- */
const LOW = 70, HIGH = 140, yOf = h => 392 - (h - LOW) / (HIGH - LOW) * 340;
const marks = () => { const m = load(growKey(), []); return Array.isArray(m) ? m.filter(x => x && x.h >= 75 && x.h <= 134 && x.at > 0) : []; };
const month = t => new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });
const alike = h => h < 95 ? 'Cao bằng gần hai chú vịt đứng chồng lên nhau.' : h < 120 ? 'Cao cỡ một chú chim cánh cụt hoàng đế.' : 'Cao gần tới vai một chú ngựa vằn.';
const giraffe = (h, list) => `<svg viewBox="0 0 330 420" aria-hidden="true"><path d="M0 396H330V420H0Z" fill="#8fd08a"/>
    <g fill="#ffc94d"><path d="M176 252H288Q304 254 304 272V396H282V318H206V396H184Z"/><path d="M176 300L190 96H226L232 262Z"/><path d="M160 60Q160 40 182 40H214Q234 42 232 68Q232 100 208 102H172Q146 104 142 88Q144 72 160 68Z"/><path d="M228 54L254 44Q256 62 232 70Z"/></g>
    <g stroke="#c9822e" stroke-width="7" stroke-linecap="round"><path d="M192 42V22M212 42V22"/></g><g fill="#c9822e"><circle cx="192" cy="20" r="8"/><circle cx="212" cy="20" r="8"/><path d="M200 122h16v20h-18zM204 160h18v22h-20zM198 202h16v22h-17zM206 262h24v22h-26zM246 264h26v24h-24zM218 294h20v16h-20z"/><path d="M184 386h22v10h-22zM282 386h22v10h-22z"/></g>
    <path d="M302 262Q322 280 314 312" fill="none" stroke="#c9822e" stroke-width="6" stroke-linecap="round"/><g class="eyes"><ellipse cx="190" cy="62" rx="5" ry="7" fill="${INK}"/><circle cx="192" cy="59" r="2" fill="#fff"/></g><circle cx="180" cy="80" r="8" fill="#ff7f6b" opacity=".45"/><path d="M150 90q10 7 20 1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <rect x="44" y="40" width="44" height="356" rx="8" fill="#fff"/>${Array.from({ length: 15 }, (_, i) => { const v = LOW + i * 5, big = v % 10 === 0; return `<path d="M44 ${yOf(v)}h${big ? 18 : 10}" stroke="${INK}" stroke-width="2"/>${big ? `<text x="66" y="${yOf(v) + 4}" font-size="11" font-weight="600" fill="${INK}">${v}</text>` : ''}`; }).join('')}
    ${list.map(m => `<circle cx="44" cy="${yOf(m.h)}" r="6" fill="#d9301a" stroke="#fff" stroke-width="2"/>`).join('')}<path d="M88 ${yOf(h)}H150" stroke="#d9301a" stroke-width="4" stroke-dasharray="7 6"/><path d="M88 ${yOf(h)}l14 -9v18z" fill="#d9301a"/></svg>`;
const sizeOf = h => +Object.keys(SIZE_INFO).find(s => h <= SIZE_INFO[s][1]) || 130;
function growText(h, list) {
  const last = list.at(-1), first = list[0], s = sizeOf(h), room = SIZE_INFO[s][1] - h + 1, up = last && first !== last ? last.h - first.h : 0;
  return `<p class="tall"><button data-act="taller" data-v="-1" aria-label="Bớt 1 cm">−</button><b>${h} cm</b><button data-act="taller" data-v="1" aria-label="Thêm 1 cm">+</button></p><p>${alike(h)} ${s === 130 ? 'Đang mặc size 130.' : `Cao thêm ${room} cm nữa thì đổi sang size ${s + 10}.`}</p>
    <button class="btn" data-act="keepTall">Lưu chiều cao hôm nay</button>${list.length ? `<ul class="tallList">${list.slice(-4).reverse().map(m => `<li><span>${month(m.at)}</span><b>${m.h} cm</b><button data-act="dropTall" data-id="${m.at}" aria-label="Xóa lần đo ${month(m.at)}">×</button></li>`).join('')}</ul>${up > 0 ? `<p class="grew">Bé đã cao thêm ${up} cm từ ${month(first.at)}.</p>` : ''}` : ''}<small>Chỉ lưu trên máy này, Chuse không nhận được.</small>`;
}
let height = null;
export const giraffeBand = h => { height = h; return `<section class="growBand"><div id="growArt">${giraffe(h(), marks())}</div><div><h2>${esc(kidNow()?.name || 'Bé')} cao tới đâu rồi?</h2><div id="growSay">${growText(h(), marks())}</div></div></section>`; };
export function drawGrow() { if (!$('#growSay')) return; const m = marks(); $('#growArt').innerHTML = giraffe(height(), m); $('#growSay').innerHTML = growText(height(), m); }
Object.assign(acts, {
  taller: b => { const s = $('#h'); s.value = +s.value + +b.dataset.v; s.dispatchEvent(new Event('input', { bubbles: true })); $(`[data-act=taller][data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); },
  keepTall: () => { const now = Date.now(), day = month(now), m = marks().filter(x => month(x.at) !== day), was = m.at(-1), h = height(); m.push({ h, at: now }); save(growKey(), m.slice(-24)); drawGrow(); $('[data-act=keepTall]').focus({ preventScroll: true }); say(was && h > was.h ? `Bé cao thêm ${h - was.h} cm rồi` : 'Đã lưu chiều cao của bé'); },
  dropTall: b => { save(growKey(), marks().filter(x => x.at !== +b.dataset.id)); drawGrow(); $('[data-act=keepTall]').focus({ preventScroll: true }); }
});

/* ---------- For parents ---------- */
const NOTES = [
  ['Nên mua dư mấy size?', 'Đồ mặc ngay thì lấy đúng size cho bé dễ chạy nhảy. Áo khoác có thể lớn hơn một size để mặc được lâu.'],
  ['Đồ mới có cần giặt trước không?', 'Nên giặt một lần cho sạch bụi vải rồi hãy cho bé mặc. Lộn trái áo có hình in để hình bền hơn.'],
  ['Áo có dây rút có an toàn không?', 'Bé nhỏ nên tránh dây rút ở cổ và mũ áo, dây dễ vướng khi bé chơi cầu trượt hay xích đu.'],
  ['Bé hay đòi tự chọn đồ thì sao?', 'Ba mẹ lọc trước hai món mình ưng, rồi để bé chọn một. Bé vui, ba mẹ vẫn yên tâm về giá và chất vải.']
];
export const parentCorner = () => `<section class="band parents"><div class="parentsHead"><h2>Góc ba mẹ</h2><p>Nhận hàng, xem hàng rồi mới trả tiền. Hàng lỗi, giao sai hoặc mặc không vừa thì có ${RETURN} ngày để xin trả.</p>${duck('seek')}</div><div class="asks">${NOTES.map(([q, a]) => `<details name="ask"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
