// How to let Chuse send notices again after the browser blocked them. A page cannot undo that itself, so it shows the steps.
const LAST = 'Khung này tự đổi, bấm “Bật báo tin” là xong.';
export function allowSteps(ua) {
  if (/iPhone|iPad/.test(ua)) return ['Mở Cài đặt của máy, vào Thông báo.', 'Tìm Chuse, bật “Cho phép thông báo”.', `Quay lại đây. ${LAST}`];
  if (/Android/.test(ua)) return /Firefox/.test(ua) ? ['Bấm ổ khóa cạnh địa chỉ web.', 'Bấm dòng Thông báo để chuyển sang “Cho phép”.', LAST] : ['Bấm biểu tượng cạnh địa chỉ web, ở đầu màn hình.', 'Vào Quyền, bật Thông báo.', `Quay lại đây. ${LAST}`];
  if (/Firefox/.test(ua)) return ['Bấm ổ khóa hoặc biểu tượng cạnh địa chỉ web.', 'Bấm dấu × cạnh dòng chặn gửi thông báo.', LAST];
  if (/Macintosh/.test(ua) && !/Chrome/.test(ua)) return ['Mở menu Safari, vào Cài đặt, chọn Trang web.', 'Chọn Thông báo, tìm Chuse, đổi sang “Cho phép”.', `Quay lại đây. ${LAST}`];
  return ['Bấm biểu tượng bên trái địa chỉ web, ở đầu cửa sổ.', 'Bật Thông báo. Không thấy thì vào “Cài đặt trang web”, đổi Thông báo sang “Cho phép”.', LAST];
}
