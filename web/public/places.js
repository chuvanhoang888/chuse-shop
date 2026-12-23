// Where a parcel starts and ends, and the days that takes. Shared by the pages and the Worker.
import { DAY, FAR, NEAR, TRANSIT } from './rules.js';

// The 34 provinces since 1 July 2025, each with the older names people still write.
const LIST = { 'Hà Nội': 'hn', 'Huế': 'thua thien hue', 'Hải Phòng': 'hai duong', 'Đà Nẵng': 'quang nam', 'TP Hồ Chí Minh': 'ho chi minh,hcm,tphcm,hcmc,sai gon,sg,binh duong,ba ria vung tau,ba ria,vung tau', 'Cần Thơ': 'soc trang,hau giang',
  'An Giang': 'kien giang,phu quoc', 'Bắc Ninh': 'bac giang', 'Cà Mau': 'bac lieu', 'Cao Bằng': '', 'Đắk Lắk': 'dac lac,dac lak,phu yen', 'Điện Biên': '', 'Đồng Nai': 'binh phuoc', 'Đồng Tháp': 'tien giang', 'Gia Lai': 'binh dinh', 'Hà Tĩnh': '', 'Hưng Yên': 'thai binh',
  'Khánh Hòa': 'nha trang,ninh thuan', 'Lai Châu': '', 'Lâm Đồng': 'da lat,dak nong,dac nong,binh thuan', 'Lạng Sơn': '', 'Lào Cai': 'yen bai', 'Nghệ An': '', 'Ninh Bình': 'ha nam,nam dinh', 'Phú Thọ': 'vinh phuc,hoa binh', 'Quảng Ngãi': 'kon tum,kontum', 'Quảng Ninh': '', 'Quảng Trị': 'quang binh',
  'Sơn La': '', 'Tây Ninh': 'long an', 'Thái Nguyên': 'bac kan,bac can', 'Thanh Hóa': '', 'Tuyên Quang': 'ha giang', 'Vĩnh Long': 'ben tre,tra vinh' };
export const PROVINCES = Object.keys(LIST);
const squash = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim().replace(/^(tinh|thanh pho|tp)\b[. ]*/, '').replace(/[^a-z]/g, '');
const KEYS = new Map(Object.entries(LIST).flatMap(([p, old]) => [p, ...old.split(',')].filter(Boolean).map(n => [squash(n), p])));
export const provinceOf = s => { const t = String(s || ''); return KEYS.get(squash(t)) || KEYS.get(squash(t.split(',').at(-1))) || ''; }; // '' when nobody can tell

const pair = (v, d) => Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 1 && n <= TRANSIT) && v[0] <= v[1] ? v : d;
export const fullDeliver = d => ({ near: pair(d?.near, NEAR), far: pair(d?.far, FAR) });
// A place nobody recognises counts as far: better to arrive early than late.
export const isNear = (from, to) => !!provinceOf(to) && provinceOf(from) === provinceOf(to);
// In-stock goods get a day to pack. One day of slack at the end.
export const eta = (deliver, prep, near, now = Date.now()) => { const [a, b] = fullDeliver(deliver)[near ? 'near' : 'far'], out = prep || 1; return [now + (out + a) * DAY, now + (out + b + 1) * DAY]; };
export const prepOf = items => Math.max(0, ...items.map(i => i.prep || 0)); // one parcel leaves when its slowest item is ready
const day = t => { const [, m, d] = new Date(t + 7 * 36e5).toISOString().slice(0, 10).split('-').map(Number); return [d, m]; };
export const span = ([a, b]) => { const [d1, m1] = day(a), [d2, m2] = day(b); return `${d1}${m1 === m2 ? '' : '/' + m1} đến ${d2}/${m2}`; };
