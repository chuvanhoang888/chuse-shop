// Cutting the background out of a goods photo. Cloudflare does it well for any background; when it cannot
// (local runs, the month's free quota used up) the phone removes a plain background by itself.
const SIDE = 1000;
// Alpha for each pixel, or null when the background is not plain enough to tell apart from the clothes.
// The background is taken as a smooth slope of colour fitted to the four edges, so soft light falling off is fine.
export function plainCut(px, w, h) {
  const edge = [], step = Math.max(1, Math.round((w + h) / 400));
  for (let x = 0; x < w; x += step) for (const y of [1, 4, h - 5, h - 2]) edge.push([x, y]);
  for (let y = 0; y < h; y += step) for (const x of [1, 4, w - 5, w - 2]) edge.push([x, y]);
  const off = (fit, x, y) => { const i = (y * w + x) * 4, u = x / w - .5, v = y / h - .5; return Math.hypot(...fit.map((f, c) => px[i + c] - f[0] - f[1] * u - f[2] * v)); };
  // On a full border the constant, x and y terms are independent, so each fits on its own.
  const fitTo = pts => [0, 1, 2].map(c => { const at = ([x, y]) => px[(y * w + x) * 4 + c], n = pts.length, mean = f => pts.reduce((a, p) => a + f(p), 0) / n, m = mean(at), mu = mean(p => p[0] / w - .5), mv = mean(p => p[1] / h - .5);
    const slope = (g, mg) => { const top = mean(p => (at(p) - m) * (g(p) - mg)), low = mean(p => (g(p) - mg) ** 2); return low > .01 ? top / low : 0; }, a = slope(p => p[0] / w - .5, mu), b = slope(p => p[1] / h - .5, mv); return [m - a * mu - b * mv, a, b]; });
  let pts = edge, fit = fitTo(pts);
  for (let k = 0; k < 3; k++) { const d = pts.map(p => off(fit, ...p)), mid = [...d].sort((a, b) => a - b)[d.length >> 1]; const keep = pts.filter((_, i) => d[i] <= Math.max(12, mid * 2.5)); if (keep.length < edge.length * .6) return null; pts = keep; fit = fitTo(pts); }
  const spread = Math.sqrt(pts.reduce((a, p) => a + off(fit, ...p) ** 2, 0) / pts.length); if (spread > 16) return null;
  // A soft shadow is the background, only darker, and it fades slowly. Clothes of a similar grey start with a jump.
  const soft = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let a = 0, m = 0; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { a += px[(j * w + i) * 4 + c]; m++; } soft[(y * w + x) * 3 + c] = a / m; }
  const shade = (x, y, from) => { const i = (y * w + x) * 3, u = x / w - .5, v = y / h - .5, bg = fit.map(f => f[0] + f[1] * u + f[2] * v), s = (soft[i] + soft[i + 1] + soft[i + 2]) / (bg[0] + bg[1] + bg[2]);
    return s > .68 && s < 1 && Math.hypot(...bg.map((b, c) => soft[i + c] - b * s)) < 9 && Math.hypot(...bg.map((_, c) => soft[i + c] - soft[from * 3 + c])) < 7; };
  const near = Math.max(16, spread * 3.2), out = new Uint8Array(w * h), line = new Int32Array(w * h); let n = 0;
  const visit = (x, y, from) => { const i = y * w + x; if (!out[i] && (off(fit, x, y) < near || from !== undefined && shade(x, y, from))) { out[i] = 1; line[n++] = i; } };
  for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); } for (let y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
  for (let k = 0; k < n; k++) { const x = line[k] % w, y = (line[k] - x) / w; if (x) visit(x - 1, y, line[k]); if (x < w - 1) visit(x + 1, y, line[k]); if (y) visit(x, y - 1, line[k]); if (y < h - 1) visit(x, y + 1, line[k]); }
  // Keep the big pieces, drop dust and creases.
  const piece = new Int32Array(w * h), sizes = [0];
  for (let s = 0; s < w * h; s++) if (!out[s] && !piece[s]) { const id = sizes.length; let a = 0, b = 0; piece[s] = id; line[b++] = s; while (a < b) { const i = line[a++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !out[j] && !piece[j]) { piece[j] = id; line[b++] = j; } } sizes.push(b); }
  const big = Math.max(...sizes), kept = sizes.map(s => s > big * .04), share = sizes.reduce((a, s, i) => a + (kept[i] ? s : 0), 0) / (w * h);
  if (share < .06 || share > .9) return null;
  // Soften the edge over three pixels, leaning inwards so no rim of background stays.
  const alpha = new Uint8ClampedArray(w * h), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && kept[piece[y * w + x]] ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { let c = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) c += on(x + i, y + j); alpha[y * w + x] = (c - 4) / 5 * 255; }
  return alpha;
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const draw = img => { const k = Math.min(1, SIDE / Math.max(img.width, img.height)), c = canvas(Math.round(img.width * k), Math.round(img.height * k)); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); img.close(); return c; };
// Centre the clothes in a square with a little air around them, so every cover looks the same size.
function frame(c) {
  const { width: w, height: h } = c, px = c.getContext('2d').getImageData(0, 0, w, h).data; let l = w, r = -1, t = h, b = -1, seen = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 24) { seen++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (seen < w * h * .02 || seen > w * h * .97) return null; // nothing found, or nothing removed
  const bw = r - l + 1, bh = b - t + 1, k = SIDE * .88 / Math.max(bw, bh), o = canvas(SIDE, SIDE), g = o.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(c, l, t, bw, bh, (SIDE - bw * k) / 2, (SIDE - bh * k) / 2, bw * k, bh * k); return o;
}
// Gives back a canvas with the clothes alone. good: done by Cloudflare rather than on the phone.
export async function cutOut(key) {
  try { const r = await fetch('/api/cut?key=' + encodeURIComponent(key), { method: 'POST' }); if (r.ok) { const c = frame(draw(await createImageBitmap(await r.blob()))); if (c) return { c, good: true }; } } catch { /* the phone tries next */ }
  const r = await fetch('/media/' + key); if (!r.ok) throw new Error('Ảnh chưa tải được. Thử lại nhé.');
  const c = draw(await createImageBitmap(await r.blob())), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), a = plainCut(d.data, c.width, c.height);
  if (a) { for (let i = 0; i < a.length; i++) d.data[i * 4 + 3] = a[i]; g.putImageData(d, 0, 0); }
  const done = a && frame(c); if (!done) throw new Error('Chưa tách được ảnh này. Chụp lại trên nền trơn, khác màu áo nhé.');
  return { c: done, good: false };
}
// WebP where the browser can write it, PNG on iPhones. Both keep the see-through part.
export async function packed(c) {
  for (const side of [SIDE, 760, 560]) { const s = canvas(side, side); s.getContext('2d').drawImage(c, 0, 0, side, side); const b = await new Promise(ok => s.toBlob(ok, 'image/webp', .9)); if (b && b.size < 3.8e6) return b; }
  throw new Error('Ảnh nặng quá, chưa lưu được.');
}
