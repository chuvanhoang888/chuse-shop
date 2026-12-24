// Every deadline and limit in one place. The pages promise what the server does, because both read this file.
export const DAY = 864e5;
export const ACCEPT = 2;       // days for a shop to accept a new order, then it is cancelled
export const NUDGE = [2, 12];  // hours without an answer before a shop is reminded of a new order
export const AWAKE = [8, 22];  // reminders go out between these hours, Viet Nam time
export const PHOTOS = 9;       // photos on one item, plus one video
export const isCut = k => /\.(png|webp)$/.test(k); // the form always sends JPEG, except for photos with the background cut out
// The photo to show for a colour: one marked with it, else one for every colour, else the cover.
export const photoFor = (i, color) => { const of = c => i.photos.findIndex(k => i.shades?.[k] === c), own = of(color); return Math.max(0, own < 0 ? of(undefined) : own); };
export const HANDOVER = 3;     // days after accepting to hand it to the shipper, then it is cancelled
export const PREP = { min: 5, max: 15 }; // days a pre-order item may take to come in; replaces HANDOVER for that order
export const handover = o => o.prep || HANDOVER;
export const NEAR = [1, 2], FAR = [3, 5], TRANSIT = 10; // days on the road until a shop sets its own, and the most it may set
export const AUTO_DONE = 14;   // days in transit before an order closes by itself
export const RETURN = 15;      // days after delivery to ask for a return
export const ANSWER = 3;       // days for a shop to answer a return, then Chuse decides
export const REVIEW = 30;      // days after delivery to leave a review
export const STRIKES = { stop: 12, days: 90, take: 2, late: 1, cancel: 1, lost: 1 }; // stop: no new posts from this many points
export const WHY_RETURN = ['Hàng lỗi, rách, bẩn', 'Giao sai màu, size hoặc món', 'Giao thiếu', 'Khác ảnh hoặc mô tả', 'Mặc không vừa'];
export const FITS = ['Chật', 'Vừa', 'Rộng'];
export const ASKED = 'Khách nhờ hủy'; // a shop cancelling for the buyer is not at fault
export const WHY_CANCEL = ['Không muốn mua nữa', 'Đặt nhầm size, màu hoặc món', 'Sai địa chỉ, số điện thoại', 'Cần gấp, đợi không kịp'];
export const ASK_CANCEL = 1;   // days for a shop to answer a buyer who wants out while it is packing, then the order is cancelled
export const RET = { ask: 'Chờ shop trả lời', agreed: 'Được trả hàng, chờ hoàn tiền', refused: 'Shop từ chối trả hàng', chuse: 'Chuse đang xem', refunded: 'Đã hoàn tiền', closed: 'Không được trả hàng' };
// True on the maker's own machine, by name or by number.
export const isLocal = host => /^(localhost|[\d.]+|\[.*\])$/.test(host);
