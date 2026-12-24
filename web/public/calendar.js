// Which festive time it is. Lunar days are written down, not worked out: Vietnam's calendar differs from China's in some years.
// One line per year: first day of Tết, the day the Kitchen Gods leave (23 tháng Chạp), the year's name. Add a line each year.
const TET = [['2027-02-06', '2027-01-30', 'Đinh Mùi'], ['2028-01-26', '2028-01-19', 'Mậu Thân']];
const DAY = 864e5, at = k => Date.parse(k + 'T00:00:00Z'), key = t => new Date(t).toISOString().slice(0, 10);
export const plus = (k, n) => key(at(k) + n * DAY);
export const daysTo = (from, to) => Math.round((at(to) - at(from)) / DAY);
export const vnToday = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
// Every feast from this day on, soonest first: [key, first day it dresses the shop, the day itself, last day, extra]
function all(today) {
  const list = [], y = +today.slice(0, 4);
  for (const n of [y - 1, y, y + 1]) list.push({ k: 'noel', from: `${n}-12-01`, day: `${n}-12-24`, to: `${n}-12-25` }, { k: 'moi', from: `${n}-12-26`, day: `${n + 1}-01-01`, to: `${n + 1}-01-02`, year: n + 1 });
  for (const [tet, tao, name] of TET) list.push({ k: 'sam', from: `${tet.slice(0, 4)}-01-03`, day: tet, to: plus(tao, -4), name }, { k: 'tao', from: plus(tao, -3), day: tao, to: tao, name }, { k: 'tatnien', from: plus(tao, 1), day: plus(tet, -1), to: plus(tet, -1), name }, { k: 'tet', from: tet, day: tet, to: plus(tet, 6), name });
  return list.filter(f => f.to >= today && f.from <= f.to).sort((a, b) => a.from < b.from ? -1 : 1);
}
// What the admin may pick. auto follows the calendar, plain is an ordinary day, the rest stay on until the admin changes them.
export const THEMES = { auto: 'Tự động', plain: 'Ngày thường', noel: 'Giáng sinh', moi: 'Năm mới', sam: 'Sắm Tết', tao: 'Ông Táo', tatnien: 'Tất niên', tet: 'Tết' };
// The feast whose look the shop wears. Picked out of season it is the coming one, marked early, so the page never claims that today is the day.
export function lookOf(today, theme = 'auto') {
  const now = feastOf(today); if (theme === 'auto' || !Object.hasOwn(THEMES, theme)) return now; if (theme === 'plain') return null;
  return now?.k === theme ? now : { ...all(today).find(f => f.k === theme), k: theme, early: true };
}
export const feastOf = today => all(today).find(f => f.from <= today) || null;
// The days worth a card. Shopping for Tết is a stretch of time, not a day, so it has none.
export const ahead = (today, within = 60) => all(today).filter(f => f.k !== 'sam' && daysTo(today, f.day) <= within);
export const tetIn = today => { const t = TET.find(([d]) => d >= today); return t && { days: daysTo(today, t[0]), name: t[2] }; };
export const sampleDay = (k, today) => { const f = all(today).find(f => f.k === k); return f ? k === 'noel' ? f.day : f.from > today ? f.from : today : today; };
