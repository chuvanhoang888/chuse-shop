// Programmes that give buyers a reason to look around and come back. The admin starts, pauses, hides and dates each one.
// rest: whether a pause differs from hiding. While paused, buyers still see what they have but nothing new happens.
export const SHOWS = {
  pet: { name: 'Nuôi vịt Chuse', rest: true, about: 'Bé cho vịt ăn mỗi ngày một lần, vịt lớn dần và mở thêm nón, kính, áo. Không tặng tiền.', paused: 'Vịt ngủ, đồ và số lần cho ăn vẫn còn nguyên.' },
  birth: { name: 'Quà sinh nhật bé', rest: true, about: 'Ba mẹ cho biết tháng sinh của bé. Tới tháng đó nhận một voucher, mỗi tài khoản một lần mỗi năm.', paused: 'Khách thấy là đang tạm dừng. Voucher đã tặng vẫn dùng được.' },
  grow: { name: 'Nhắc bé lên size', about: 'Bé đã lưu chiều cao, sắp mặc chật thì trang chủ nhắc và gợi ý đồ size kế tiếp.' },
  outfit: { name: 'Phối cả bộ', about: 'Ở trang món, gợi ý món mặc cùng của cùng shop, đúng size bé, thêm cả bộ vào giỏ bằng một nút.' },
  seen: { name: 'Vừa xem gần đây', about: 'Khách tìm lại món cũ ở trang chủ và cuối trang món. Danh sách nằm trên máy khách.' }
};
const NEW = { state: 'run', from: '', till: '' }; // the gift costs Chuse money, so it waits for the admin to start it
export const fullShows = s => Object.fromEntries(Object.keys(SHOWS).map(k => [k, { ...NEW, ...(k === 'birth' ? { state: 'hide', value: 30000, min: 199000 } : {}), ...s?.[k] }]));
// run, rest, hide as the admin set it; soon and over when the dates say it is not the time.
export function stateOf(show, today) { return show.state === 'hide' ? 'hide' : show.till && show.till < today ? 'over' : show.from > today ? 'soon' : show.state; }
export const stateIn = (settings, k, today) => stateOf(fullShows(settings.shows)[k], today);
export const seenBy = state => state === 'run' || state === 'rest'; // what a buyer sees

/* The duck: [id, name, times fed before it opens] */
export const WEAR = [['plain', 'Kẹp gỗ', 1], ['no', 'Nơ', 2], ['mu', 'Mũ rơm', 4], ['noel', 'Nón Noel', 7], ['kinh', 'Kính mát', 10], ['moi', 'Nón tiệc', 14], ['tet', 'Khăn đóng', 20], ['nonla', 'Nón lá', 25], ['mien', 'Vương miện', 30]];
export const canWear = (id, fed) => WEAR.some(([k, , n]) => k === id && fed >= n);
export const STAGES = [[0, 'Trứng vịt', .5], [1, 'Vịt con mới nở', .56], [5, 'Vịt nhí', .7], [14, 'Vịt choai', .85], [30, 'Vịt lớn', 1]]; // [times fed, name, size]
export const stageOf = fed => STAGES.findLast(([n]) => fed >= n);
export const GUEST_FED = 60; // the most a duck raised without an account brings along
