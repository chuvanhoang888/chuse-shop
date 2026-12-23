// Reads an item the way a careful person would skim it. `hold` keeps it off the shop until an admin looks; `soft` is only a hint.
// Words and price only: it cannot see what is in a photo.
const flat = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const LOW = 30000;
export const REPORTS = ['Hàng nhái, dùng nhãn hiệu hoặc nhân vật', 'Ảnh hoặc mô tả sai sự thật', 'Không an toàn cho bé', 'Rủ mua bán ngoài Chuse', 'Lý do khác'];
export function risks(i) {
  const t = flat([i.name, i.note, i.fabric, i.wash].join(' \n ')), hold = [], soft = [];
  if (/(?<!\d)(\+?84|0)([ .-]?\d){9}(?!\d)|\b(zalo|facebook|inbox|shopee|lazada|tiktok|telegram)\b|https?:|www\.|\.com\b|\.vn\b/.test(t)) hold.push('Có cách liên hệ hoặc link ngoài Chuse.');
  const mark = t.match(/\b(elsa|disney|doraemon|pikachu|pokemon|hello kitty|kuromi|minion|mickey|minnie|spider ?man|nguoi nhen|marvel|peppa|labubu|gucci|chanel|nike|adidas|puma|louis vuitton|burberry|uniqlo|zara|lego)\b/);
  if (mark) hold.push('Nhắc tới nhãn hiệu hoặc nhân vật có bản quyền.');
  if (i.price < LOW) hold.push('Giá thấp bất thường, dưới 30.000đ.');
  if (i.photos.length < 2) soft.push('Chỉ có một ảnh.');
  if (!i.fabric) soft.push('Chưa ghi chất liệu.');
  return { hold, soft };
}
