// Reads a search the way a shop assistant would: "váy bé gái 2 tuổi dưới 150k" is a kind, a child, a size and a price.
import { PALETTE, SIZE_INFO } from './art.js';
export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const KID = { gai: 'Bé gái', trai: 'Bé trai' };
export const isFor = (i, kid) => !kid || !i.kid || i.kid === kid;
const AGE = { 1: [80], 2: [90], 3: [100], 4: [100, 110], 5: [110], 6: [120], 7: [120], 8: [130], 9: [130] };
const tall = h => Object.keys(SIZE_INFO).map(Number).filter(s => h >= SIZE_INFO[s][0] && h <= SIZE_INFO[s][1]);
const heavy = w => Object.keys(SIZE_INFO).map(Number).filter(s => { const [a, b] = SIZE_INFO[s][3].match(/\d+/g).map(Number); return w >= a && w <= b; });
const HUES = [['xanh lá', [3]], ['xanh dương', [4]], ['xanh biển', [4]], ['xanh', [3, 4]], ...PALETTE.map((p, i) => [p[0].toLowerCase(), [i]]).filter(([n]) => !n.includes(' '))];
// Words that mean the same thing on a label. The first list is what people type, the second what counts as a match.
const SAME = [[['áo dài'], ['áo dài']], [['váy', 'đầm'], ['váy', 'đầm']], [['pijama', 'pyjama', 'đồ ngủ', 'đi ngủ'], ['đồ ngủ', 'pijama', 'pyjama']], [['đồ bộ', 'nguyên bộ', 'set'], ['đồ bộ', 'set']],
  [['trời lạnh', 'mùa đông', 'giữ ấm', 'đồ ấm'], ['len', 'khoác', 'nỉ', 'hoodie', 'giữ ấm', 'mùa đông']], [['trời mưa', 'đi mưa'], ['mưa']],
  [['sinh nhật', 'dự tiệc', 'đi tiệc'], ['sinh nhật', 'tiệc', 'váy', 'đầm', 'sơ mi']], [['đi học', 'đến trường'], ['đi học', 'áo thun', 'sơ mi', 'quần']], [['đi biển', 'mùa hè', 'trời nóng'], ['biển', 'mùa hè', 'cộc tay', 'short', 'ba lỗ', 'mát']]];
const SKIP = new Set('cho,của,cua,mặc,mac,đồ,do,quần áo,màu,mau,size,cỡ,co,loại,loai,bé,be,con,em,trẻ,tre,cái,cai,chiếc,chiec,món,mon,và,va,có,giá,gia,tuổi,tuoi,dành,danh,một,mot,nhà,nha'.split(','));
// "Áo dài tay" is a long-sleeved top, not an áo dài.
const sleeves = s => s.replace(/(áo|ao)( [^ ]+)? (dài|dai) tay/g, '$1$2 tay $3');
const amount = (n, unit) => { const v = +n.replace(/[.,\s]/g, ''); return unit || v < 1000 ? v * (v < 1000 ? 1000 : 1) : v; };

export function readQuery(text) {
  let q = ' ' + sleeves(text.toLowerCase().normalize('NFC').replace(/[“”"'!?;:()]/g, ' ').replace(/\s+/g, ' ').trim()).replace(/^(?:tìm|tim|mua|cần|can) (?=.)/, '') + ' ';
  const r = { kid: '', sizes: null, colors: null, min: 0, max: Infinity, terms: [], said: [] };
  // plain() keeps one letter for one letter, so a place found in it is the same place in q.
  const take = (re, f) => { const m = plain(q).match(re); if (!m || f(m) === false) return; q = (q.slice(0, m.index) + ' ' + q.slice(m.index + m[0].length)).replace(/\s+/g, ' '); };
  const N = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+)\\s*(k|nghin|ngan|d|dong)?(?![\\d\\w])', vnd = n => n.toLocaleString('vi-VN') + 'đ';
  take(new RegExp(`(?:tu )?${N}\\s*(?:den|-|toi)\\s*${N}`), m => { if (!m[2] && !m[4] && amount(m[3]) < 1000) return false; if (!m[4] && +m[3].replace(/\D/g, '') < 1000) return false; r.min = amount(m[1], m[2]); r.max = amount(m[3], m[4]); r.said.push(`${vnd(r.min)} đến ${vnd(r.max)}`); });
  take(new RegExp(`(?:duoi|toi da|khong qua|re hon)\\s*${N}`), m => { r.max = amount(m[1], m[2]); r.said.push(`dưới ${vnd(r.max)}`); });
  take(new RegExp(`(?:tren|hon)\\s*${N}`), m => { r.min = amount(m[1], m[2]); r.said.push(`trên ${vnd(r.min)}`); });
  take(/ (?:be |con |em )?(gai|trai) (?!tim|cay|dat)/, m => { const raw = q.slice(m.index, m.index + m[0].length); if (!/ (bé|be|con|em) /.test(raw) && !/ (gái|trai) $/.test(raw)) return false; r.kid = m[1]; r.said.push(KID[m[1]].toLowerCase()); });
  const size = (list, words) => { if (!list?.length) return false; r.sizes = list; r.said.push(words || `size ${list.join(' hoặc ')}`); };
  take(/ (\d{1,2}) ?(?:tuoi|t)(?= )/, m => size(AGE[m[1]], `${m[1]} tuổi, size ${AGE[m[1]]?.join(' hoặc ')}`));
  take(/ (\d{1,2}) ?thang(?: tuoi)?(?= )/, m => +m[1] >= 9 && +m[1] <= 36 && size(+m[1] < 21 ? [80] : +m[1] < 33 ? [90] : [100]));
  take(/ (\d{1,2}) ?(?:kg|ky|ki|can)(?= )/, m => size(heavy(+m[1]), `nặng ${m[1]} kg, size ${heavy(+m[1]).join(' hoặc ')}`));
  take(/ (?:size|co|cao)? ?(\d{2,3}) ?(?:cm)?(?= )/, m => size(tall(+m[1])));
  const bare = plain(q) === q; // typed without marks: "do" may be đỏ or đồ, so a colour then needs "mau" before it
  for (const [n, list] of HUES) { const at = bare ? plain(q).indexOf(` mau ${plain(n)} `) : q.indexOf(` ${n} `); if (at < 0) continue; r.colors = list; r.said.push('màu ' + n); q = q.slice(0, at) + ' ' + q.slice(at + n.length + (bare ? 5 : 1)); break; }
  for (const [say, means] of SAME) { const hit = say.find(w => bare ? plain(q).includes(` ${plain(w)} `) : q.includes(` ${w} `)); if (hit) { r.terms.push(means); q = q.replace(` ${bare ? plain(hit) : hit} `, '  '); } }
  for (const w of q.split(' ')) if (w && !SKIP.has(w)) r.terms.push([w]);
  // A lone skipped word, like "mua" on its own, is still what the person asked for.
  if (!r.terms.length && !r.said.length) for (const w of q.split(' ')) if (w) r.terms.push([w]);
  return r;
}
const start = (hay, w) => hay.includes(' ' + w);
// near: nothing fits everything, so these match some of it.
export function find(items, text, shopName = () => '') {
  const r = readQuery(text), stocked = (i, c, z) => (i.stock[`${c}-${z}`] || 0) > 0;
  const fits = items.filter(i => isFor(i, r.kid) && i.price0 >= r.min && i.price0 <= r.max && (!r.colors || r.colors.some(c => i.colors.includes(c))) && (!r.sizes || r.sizes.some(z => i.colors.some(c => (!r.colors || r.colors.includes(c)) && stocked(i, c, z)))));
  const rank = loose => fits.map(i => {
    const clean = s => ' ' + sleeves((loose ? plain(s) : s.toLowerCase().normalize('NFC')).replace(/[^\p{L}\p{N}]+/gu, ' ')) + ' ', top = clean(`${i.name} ${i.cat}`), all = clean(`${i.name} ${i.cat} ${i.note} ${i.fabric} ${i.own} ${shopName(i)} ${i.colors.map(c => PALETTE[c][0]).join(' ')}`);
    let hit = 0, score = 0; for (const t of r.terms) { const w = t.map(x => loose ? plain(x) : x); if (w.some(x => start(top, x))) { hit++; score += 3; } else if (w.some(x => start(all, x))) { hit++; score++; } }
    return { i, hit, score };
  }).sort((a, b) => b.score - a.score);
  const whole = x => x.hit === r.terms.length, strict = rank(false), loose = rank(true), named = loose.filter(x => whole(x) && x.score === r.terms.length * 3);
  // Without marks "mua" is also mùa, so a match in the name beats one in the description.
  const good = strict.some(whole) ? strict.filter(whole) : named.length ? named : loose.filter(whole);
  const near = !good.length && r.terms.length > 1 && loose.some(x => x.hit); return { list: (near ? loose.filter(x => x.hit) : good).map(x => x.i), near, said: r.said, sizes: r.sizes };
}
