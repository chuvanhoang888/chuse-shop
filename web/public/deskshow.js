// The admin page where the programmes for buyers are started, paused, hidden and dated.
import { S, acts, amount, dayText, digits, esc, field, flag, $ } from './core.js';
import { dayKey, promoErr } from './price.js';
import { SHOWS, fullShows, stateOf } from './shows.js';

const STATE = { run: ['live', 'Đang chạy'], rest: ['wait', 'Tạm dừng'], hide: ['back', 'Đang ẩn'], soon: ['wait', 'Chưa tới ngày'], over: ['back', 'Đã hết hạn'] };
const SEES = { run: 'Khách đang thấy và dùng được.', rest: '', hide: 'Khách không thấy gì.', soon: 'Khách chưa thấy gì.', over: 'Khách không còn thấy. Bấm “Chạy ngay” để mở lại.' };
const num = n => (n || 0).toLocaleString('vi-VN');
const figures = (k, s = {}) => ({ pet: `${num(s.pets)} vịt đang nuôi, hôm nay ${num(s.fedToday)} vịt được cho ăn. Không tính khách chưa đăng nhập.`, birth: `${num(s.births)} khách đã lưu tháng sinh, tặng ${num(s.gifts)} voucher, dùng ${num(s.used)}.` })[k] || '';
export function showsHtml(stats) {
  const all = fullShows(S.settings.shows), today = dayKey();
  return `<section class="band shows"><h2>Chương trình cho khách</h2><p>Bật, dừng, ẩn hoặc hẹn ngày từng chương trình. Bấm là đổi ngay trên web.</p><ul>${Object.entries(SHOWS).map(([k, w]) => { const s = all[k], now = stateOf(s, today), b = (v, t, c = 'pill') => `<button class="${c}" data-act="showSet" data-id="${k}" data-v="${v}">${t}</button>`;
    return `<li class="${now}"><div class="showHead"><h3>${w.name}</h3><span class="state ${STATE[now][0]}">${STATE[now][1]}</span></div><p>${w.about}</p><p class="showNow">${now === 'rest' ? w.paused : now === 'soon' ? `Bắt đầu ngày ${dayText(s.from)}.` : now === 'run' && s.till ? `Chạy tới hết ngày ${dayText(s.till)}.` : SEES[now]}</p>${figures(k, stats) ? `<p class="hint">${figures(k, stats)}</p>` : ''}
      <div class="doing">${now === 'run' ? '' : b('run', now === 'rest' ? 'Chạy tiếp' : now === 'hide' ? 'Bắt đầu' : 'Chạy ngay', 'btn')}${w.rest && now === 'run' ? b('rest', 'Tạm dừng') : ''}${s.state === 'hide' ? '' : b('hide', w.rest ? 'Ẩn' : 'Dừng và ẩn')}</div>
      <div class="two">${[['from', 'Từ ngày'], ['till', 'Đến hết ngày']].map(([d, t]) => `<div class="fld"><label for="f-${k}-${d}">${t}</label><input id="f-${k}-${d}" type="date" data-show="${k}" data-day="${d}" value="${s[d]}"></div>`).join('')}</div><small class="hint">Bỏ trống là không hẹn ngày.</small>
      ${k === 'birth' ? `<form id="giftForm" novalidate><div class="two">${field('gvalue', 'Voucher tặng', `<input id="f-gvalue" inputmode="numeric" data-money value="${amount(s.value)}">`)}${field('gmin', 'Cho đơn từ', `<input id="f-gmin" inputmode="numeric" data-money value="${amount(s.min)}">`)}</div><button class="pill">Lưu mức quà</button><small class="hint">Chuse chịu phần giảm này. Voucher đã tặng giữ mức cũ.</small></form>` : ''}</li>`; }).join('')}
      <li class="${S.settings.daily ? 'run' : 'hide'}"><div class="showHead"><h3>Voucher mỗi ngày</h3><span class="state ${S.settings.daily ? 'live' : 'back'}">${S.settings.daily ? 'Đang chạy' : 'Đang ẩn'}</span></div><p>Khách lục túi áo, ghé liên tục thì voucher lớn dần. Chuse chịu phần giảm này.</p><div class="doing">${S.settings.daily ? '<button class="pill" data-act="dailySet" data-v="">Dừng và ẩn</button>' : '<button class="btn" data-act="dailySet" data-v="1">Bắt đầu</button>'}</div></li></ul></section>`;
}
// Starting by hand means now: dates that would keep it closed are cleared.
export const startNow = (k, v) => { const s = fullShows(S.settings.shows)[k], t = dayKey(); return { [k]: { state: v, ...(v === 'run' && s.from > t ? { from: '' } : {}), ...(v === 'run' && s.till && s.till < t ? { till: '' } : {}) } }; };
export const giftOf = () => { const value = digits($('#f-gvalue').value), min = digits($('#f-gmin').value), wrong = promoErr.voucher({ value, min }); return flag({ gvalue: value > 500000 ? 'Tối đa 500.000đ.' : value < 1000 && wrong, gmin: value >= 1000 && wrong }) ? null : { value, min }; };
