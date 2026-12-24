import { Fail, ip, itemsOf, json, publicShop, settings, unpackShop } from './lib.js';
import { changePassword, login, logout, register, resetPassword, whoami } from './auth.js';
import { cut, serve, uploadFor } from './media.js';
import { dropItem, mine, quickItem, reportItem, saveCats, saveDeliver, saveItem, savePromos, saveShop, shopBy } from './shop.js';
import { answerCancel, askCancel, bought, buyerCancel, claim, orderPhoto, place, sellerMove, show, sold, wallet } from './orders.js';
import { answerReturn, askReturn, decideReturn, escalate, hideReview, money as moneyOf, received, reply, review, reviewsOf, scores, shopReviews, tidy } from './after.js';
import { forgive, judgeItem, judgeShop, overview, saveSettings, shopStrikes } from './admin.js';
import { addCode, lookUp, openCodes, stopCode } from './codes.js';
import { likesOf, setLikes } from './likes.js';
import { listChats, readChat, sendChat } from './chat.js';
import { markPaid, unmarkPaid } from './fees.js';
import { tryPush, addPush, dropPush, news, pushKey, readNews } from './notify.js';
import { feed, joinPet, keepOf, saveBirth, savePet, takeGift, tellBirths } from './keep.js';
import { sweep } from './sweep.js';
import { fullPromos, money, priceOf } from '../public/price.js';
import { isCut, isLocal, photoFor } from '../public/rules.js';

const LIVE = "i.status = 'live' AND s.state = 'ok'";
async function boot(env, me) {
  const [conf, items, shops, own, score] = await Promise.all([settings(env), itemsOf(env, LIVE), env.DB.prepare("SELECT * FROM shops WHERE state = 'ok'").all(), me && shopBy(env, 'owner', me.id), scores(env)]);
  let todo = 0, desk = 0;
  if (own) todo = (await env.DB.prepare("SELECT (SELECT COUNT(*) FROM items WHERE shop_id = ?1 AND status = 'back') + (SELECT COUNT(*) FROM orders WHERE shop_id = ?1 AND (state = 'new' OR (state = 'packing' AND ask = 'ask'))) + (SELECT COUNT(*) FROM returns WHERE shop_id = ?1 AND state IN ('ask', 'agreed')) AS n").bind(own.id).first()).n + (own.state === 'back');
  if (me?.role === 'admin') desk = (await env.DB.prepare("SELECT (SELECT COUNT(*) FROM items WHERE status = 'wait') + (SELECT COUNT(DISTINCT r.item_id) FROM reports r JOIN items i ON i.id = r.item_id WHERE r.open = 1 AND i.status = 'live') + (SELECT COUNT(*) FROM returns WHERE state = 'chuse' OR (shop_id = 'chuse' AND state IN ('ask', 'agreed'))) + (SELECT COUNT(*) FROM shops WHERE state = 'wait') + (SELECT COUNT(*) FROM orders WHERE shop_id = 'chuse' AND (state = 'new' OR (state = 'packing' AND ask = 'ask'))) AS n").first()).n;
  delete conf.bank;
  return json({ settings: conf, me, items: items.map(({ reason, status, checked, ...i }) => ({ ...i, ...score[i.id] })), shops: shops.results.map(s => { const u = unpackShop(s); return publicShop({ ...u, promos: fullPromos(u.promos) }); }), hasShop: !!own, todo, desk, wallet: me ? await wallet(env, me) : null, likes: me ? await likesOf(env, me) : [], codes: await openCodes(env, me), ...await keepOf(env, me, conf) });
}

async function api(request, env, url) {
  const m = request.method, p = url.pathname.slice(5), at = `${m} ${p}`, which = url.searchParams.get('shop');
  // Browsers always send Origin on writes, so a form on another site cannot act for a signed-in person.
  if (m !== 'GET' && request.headers.get('origin') !== url.origin) throw new Fail(403, 'Yêu cầu không đến từ trang Chuse.');
  const me = await whoami(request, env);
  switch (at) {
    case 'GET boot': return boot(env, me);
    case 'POST register': return register(request, env);
    case 'POST login': return login(request, env);
    case 'POST logout': return logout(request, env);
    case 'POST orders': return place(request, env, me);
  }
  let x;
  if (x = at.match(/^GET orders\/([\w-]+)$/)) return show(env, x[1]);
  if (x = at.match(/^POST orders\/([\w-]+)\/cancel$/)) return buyerCancel(request, env, x[1]);
  if (x = at.match(/^POST orders\/([\w-]+)\/askcancel$/)) return askCancel(request, env, x[1]);
  if (x = at.match(/^POST orders\/([\w-]+)\/photo$/)) return orderPhoto(request, env, x[1]);
  if (x = at.match(/^POST orders\/([\w-]+)\/(received|return|escalate|review)$/)) return { received, return: askReturn, escalate, review }[x[2]](request, env, x[1]);
  if (x = at.match(/^GET codes\/([\w-]+)$/)) return lookUp(request, env, me, x[1]);
  if (x = at.match(/^GET items\/(\w+)\/reviews$/)) return reviewsOf(env, x[1]);
  if (x = at.match(/^POST items\/(\w+)\/report$/)) return reportItem(request, env, x[1]);

  if (!me) throw new Fail(401, 'Đăng nhập trước nhé.');
  switch (at) {
    case 'POST password': return changePassword(request, env, me);
    case 'POST voucher': return claim(env, me);
    case 'POST pet': return savePet(request, env, me);
    case 'POST pet/feed': return feed(env, me);
    case 'POST pet/join': return joinPet(request, env, me);
    case 'POST birth': return saveBirth(request, env, me);
    case 'POST birth/gift': return takeGift(env, me);
    case 'POST likes': return setLikes(request, env, me);
    case 'GET bought': return bought(env, me);
    case 'POST media': return uploadFor(request, env, me, url.searchParams.get('kind'));
    case 'POST cut': return cut(env, me, url.searchParams.get('key'));
    case 'GET news': return news(env, me);
    case 'POST news': return readNews(request, env, me);
    case 'GET push': return pushKey(env);
    case 'POST push': return addPush(request, env, me);
    case 'POST push/test': return tryPush(env, me);
    case 'DELETE push': return dropPush(request, env, me);
    case 'GET chats': return listChats(env, me, which, url.searchParams.get('side'));
    case 'POST shop': return saveShop(request, env, me);
    case 'GET mine': return mine(env, me, which);
    case 'POST promos': return savePromos(request, env, me, which);
    case 'POST codes': return addCode(request, env, me, which);
    case 'POST deliver': return saveDeliver(request, env, me, which);
    case 'POST cats': return saveCats(request, env, me, which);
    case 'POST items': return saveItem(request, env, me, which);
    case 'GET reviews': return shopReviews(env, me, which);
    case 'GET money': return moneyOf(env, me, which);
    case 'GET sold': return sold(env, me, which);
  }
  if (x = at.match(/^GET chats\/([\w-]+)$/)) return readChat(env, me, which, x[1], url.searchParams.get('since'));
  if (x = at.match(/^POST chats\/([\w-]+)$/)) return sendChat(request, env, me, which, x[1]);
  if (x = at.match(/^DELETE codes\/(\w+)$/)) return stopCode(env, me, which, x[1]);
  if (x = at.match(/^PATCH items\/(\w+)$/)) return quickItem(request, env, me, which, x[1]);
  if (x = at.match(/^DELETE items\/(\w+)$/)) return dropItem(env, me, which, x[1]);
  if (x = at.match(/^POST returns\/(\w+)$/)) return answerReturn(request, env, me, which, x[1]);
  if (x = at.match(/^POST reviews\/(\w+)$/)) return reply(request, env, me, which, x[1]);
  if (x = at.match(/^POST sold\/(\w+)\/askcancel$/)) return answerCancel(request, env, me, which, x[1]);
  if (x = at.match(/^POST sold\/(\w+)$/)) return sellerMove(request, env, me, which, x[1]);

  if (p.startsWith('admin') && me.role !== 'admin') throw new Fail(403, 'Trang này chỉ dành cho Chuse.');
  if (at === 'GET admin') return overview(env);
  if (at === 'POST admin/settings') return saveSettings(request, env);
  if (at === 'POST admin/fees') return markPaid(request, env);
  if (x = at.match(/^DELETE admin\/fees\/(\w+)\/(\d{4}-\d\d)$/)) return unmarkPaid(env, x[1], x[2]);
  if (at === 'POST admin/password') return resetPassword(request, env, me);
  if (x = at.match(/^POST admin\/returns\/(\w+)$/)) return decideReturn(request, env, x[1]);
  if (x = at.match(/^DELETE admin\/reviews\/(\w+)$/)) return hideReview(env, x[1]);
  if (x = at.match(/^DELETE admin\/strikes\/(\w+)$/)) return forgive(env, x[1]);
  if (x = at.match(/^GET admin\/strikes\/(\w+)$/)) return shopStrikes(env, x[1]);
  if (x = at.match(/^POST admin\/items\/(\w+)$/)) return judgeItem(request, env, x[1]);
  if (x = at.match(/^POST admin\/shops\/(\w+)$/)) return judgeShop(request, env, x[1]);
  throw new Fail(404, 'Không có trang này.');
}

// public/_headers covers files served directly, not pages that pass through here. Keep the two the same.
const GUARD = { 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' };
// Zalo and Facebook do not run scripts, so a shared product link carries its name, price and photo in the page itself.
async function productPage(request, env, url) {
  const page = await env.ASSETS.fetch(new URL('/', url)), id = url.pathname.match(/^\/sp\/(\w+)$/)?.[1], item = id && (await itemsOf(env, `${LIVE} AND i.id = ?`, id))[0];
  const headers = new Headers(page.headers); for (const [k, v] of Object.entries(GUARD)) headers.set(k, v);
  if (!item) return new Response(page.body, { status: 404, headers });
  // Chat apps paint see-through pictures black, so a photo of the same colour with its background goes first.
  const s = await shopBy(env, 'id', item.shop), title = `${item.name}, ${money(priceOf(item, fullPromos(s.promos)))}`, mau = url.searchParams.get('mau'), first = item.photos[mau ? photoFor(item, +mau) : 0], shot = isCut(first) && item.photos.find(k => !isCut(k) && item.shades[k] === item.shades[first]) || first, about = item.note || `${item.name} cho bé, bán trên Chuse Shop.`;
  const tags = { 'og:title': title, 'og:description': about, 'og:type': 'product', 'og:url': url.origin + url.pathname, 'og:image': shot ? `${url.origin}/media/${shot}` : '' };
  return new HTMLRewriter().on('title', { element: e => { e.setInnerContent(`${item.name} · Chuse Shop`); } })
    .on('meta[name=description]', { element: e => { e.setAttribute('content', about); } })
    .on('head', { element: e => { for (const [k, v] of Object.entries(tags)) if (v) e.append(`<meta property="${k}" content="${v.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}">`, { html: true }); } }).transform(new Response(page.body, { headers }));
}
async function sitemap(env, url) {
  const items = await itemsOf(env, LIVE);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/sale', ...items.map(i => '/sp/' + i.id)].map(p => `<url><loc>${url.origin}${p}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
}

export default {
  async scheduled(event, env) { const hour = new Date(event.scheduledTime).getUTCHours(); await tidy(env, event.scheduledTime); if (hour === 2) await tellBirths(env); if (hour === 19) await sweep(env); }, // 9 and 2 in the morning in Viet Nam
  async fetch(request, bindings, ctx) {
    const url = new URL(request.url), env = { ...bindings, site: url.protocol === 'https:' ? url.origin : '', later: p => ctx.waitUntil(p) };
    // Passwords and addresses must not travel unencrypted. Local runs have no certificate.
    if (url.protocol === 'http:' && !isLocal(url.hostname)) { url.protocol = 'https:'; return Response.redirect(url.href, 308); }
    try {
      // A flood from one line stops here, before it costs any database work. Files are left out: one page can hold a hundred photos.
      if (!url.pathname.startsWith('/media/') && env.GATE && !(await env.GATE.limit({ key: ip(request) })).success) throw new Fail(429, 'Bạn mở nhanh quá. Chờ một phút rồi thử lại nhé.');
      if (url.pathname.startsWith('/api/')) return await api(request, env, url);
      if (url.pathname.startsWith('/media/')) return await serve(request, env, url.pathname.startsWith('/media/doc/') ? await whoami(request, env) : null, url.pathname.slice(7));
      if (url.pathname === '/sitemap.xml') return await sitemap(env, url);
      return await productPage(request, env, url);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e); return json({ error: 'Máy chủ gặp lỗi. Thử lại sau ít phút nhé.' }, 500);
    }
  }
};
