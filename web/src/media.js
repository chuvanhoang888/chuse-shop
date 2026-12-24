import { Fail, bad, json, limit, settings, uid } from './lib.js';

const KINDS = { photo: { max: 4e6, day: 540 }, video: { max: 6e7, day: 40 }, doc: { max: 6e6, day: 30 }, proof: { max: 4e6, day: 40 } }; // proof: photos in chats, returns and reviews
// The type comes from the first bytes, never from what the browser claims.
function sniff(b) {
  const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b[0] === 0x89 && at(1, 'PNG')) return ['image/png', 'png'];
  if (at(0, 'RIFF') && at(8, 'WEBP')) return ['image/webp', 'webp'];
  if (at(4, 'ftyp')) return at(8, 'qt') ? ['video/quicktime', 'mov'] : ['video/mp4', 'mp4'];
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return ['video/webm', 'webm'];
  return null;
}
// Goods photos and videos need a shop, papers need shops to be open. Otherwise any new account could fill the storage.
export async function uploadFor(request, env, me, kind) {
  if (kind === 'proof' || me.role === 'admin') return upload(request, env, me.id, kind);
  const s = await env.DB.prepare('SELECT state FROM shops WHERE owner = ?').bind(me.id).first();
  if (s?.state === 'locked' || (!s && (kind !== 'doc' || !(await settings(env)).openShops))) throw new Fail(403, 'Mở shop trước rồi mới tải file này lên được.');
  return upload(request, env, me.id, kind, s?.state === 'ok' || kind === 'doc' ? 1 : .2);
}
// owner: an account id, or order:<group> for a buyer without an account.
export async function upload(request, env, owner, kind, share = 1) {
  const rule = KINDS[kind], size = +request.headers.get('content-length');
  if (!rule || !request.body) throw bad('Không rõ loại file.');
  if (!size) throw new Fail(411, 'Không rõ dung lượng file.');
  if (size > rule.max) throw new Fail(413, `File nặng quá, tối đa ${rule.max / 1e6} MB.`);
  await limit(env, `up:${kind}:${owner}`, Math.ceil(rule.day * share), 1440);
  const reader = request.body.getReader(), first = await reader.read(), type = first.value && first.value.length >= 12 && sniff(first.value);
  if (!type || type[0].startsWith('video') !== (kind === 'video')) { await reader.cancel(); throw new Fail(415, kind === 'video' ? 'Video cần là MP4, MOV hoặc WebM.' : 'Ảnh cần là JPG, PNG hoặc WebP.'); }
  const pipe = new FixedLengthStream(size), key = `${kind}/${uid()}.${type[1]}`;
  const feed = (async () => { const w = pipe.writable.getWriter(); try { await w.write(first.value); for (;;) { const { done, value } = await reader.read(); if (done) break; await w.write(value); } await w.close(); } catch (e) { await w.abort(e).catch(() => {}); } })();
  await env.MEDIA.put(key, pipe.readable, { httpMetadata: { contentType: type[0] } }); await feed;
  await env.DB.prepare('INSERT INTO media (key, user_id, kind, size, created) VALUES (?, ?, ?, ?, ?)').bind(key, owner, kind, size, Date.now()).run();
  return json({ key });
}
// The clothes alone, on a see-through background. Nothing is stored: the person looks first, then uploads the one they like.
// 5,000 pictures a month are free, so 160 a day for the whole site keeps within that.
export async function cut(env, me, key) {
  await owned(env, me, [key], 'photo');
  if (!env.IMAGES) throw new Fail(503, 'Máy chủ chưa tách nền được.');
  await limit(env, 'cut:' + me.id, 40, 1440); await limit(env, 'cut', 160, 1440);
  const o = await env.MEDIA.get(key); if (!o) throw new Fail(404, 'Không có ảnh này.');
  try { const r = (await env.IMAGES.input(o.body).transform({ segment: 'foreground' }).output({ format: 'image/webp' })).response(); return new Response(r.body, { headers: { 'content-type': 'image/webp', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }); }
  catch (e) { console.error('cut', e.message); throw new Fail(502, 'Máy chủ chưa tách nền được.'); }
}
// Only files the person uploaded, or that already sit on the thing being edited, may be attached.
export async function owned(env, me, keys, kind, kept = []) {
  for (const k of keys) {
    if (kept.includes(k)) continue;
    const m = typeof k === 'string' && await env.DB.prepare('SELECT 1 FROM media WHERE key = ? AND user_id = ? AND kind = ?').bind(k, me.id, kind).first();
    if (!m) throw bad('Có file chưa tải lên xong. Bỏ ra rồi thêm lại nhé.');
  }
}
export async function serve(request, env, me, key) {
  const secret = key.startsWith('doc/');
  if (secret) { // identity papers: the person who sent them and the admins, nobody else
    const m = await env.DB.prepare('SELECT user_id FROM media WHERE key = ?').bind(key).first();
    if (!m || !me || (me.role !== 'admin' && me.id !== m.user_id)) return new Response('Không có file này', { status: 404 });
  }
  let o; try { o = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers }); } catch { return new Response(null, { status: 416 }); }
  if (!o) return new Response('Không có file này', { status: 404 });
  const h = new Headers(); o.writeHttpMetadata(h);
  h.set('etag', o.httpEtag); h.set('accept-ranges', 'bytes'); h.set('x-content-type-options', 'nosniff'); h.set('content-security-policy', "default-src 'none'");
  h.set('cache-control', secret ? 'private, no-store' : key.startsWith('proof/') ? 'private, max-age=86400' : 'public, max-age=31536000, immutable');
  if (!o.body) return new Response(null, { status: 304, headers: h });
  if (request.headers.has('range') && o.range) { // iPhones refuse to play a video without this
    const from = o.range.suffix != null ? o.size - o.range.suffix : o.range.offset ?? 0, len = o.range.suffix ?? o.range.length ?? o.size - from;
    h.set('content-range', `bytes ${from}-${from + len - 1}/${o.size}`); h.set('content-length', String(len));
    return new Response(o.body, { status: 206, headers: h });
  }
  h.set('content-length', String(o.size));
  return new Response(o.body, { headers: h });
}
