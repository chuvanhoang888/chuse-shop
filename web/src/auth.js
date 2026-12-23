import { Fail, bad, body, ip, json, limit, phone, text, uid } from './lib.js';

const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array(s.match(/../g).map(x => parseInt(x, 16)));
const ROUNDS = 100000; // the most Workers allows for PBKDF2
async function derive(password, salt, rounds) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256));
}
async function hash(password) { const salt = crypto.getRandomValues(new Uint8Array(16)); return `${ROUNDS}:${hex(salt)}:${hex(await derive(password, salt, ROUNDS))}`; }
async function matches(password, stored) {
  const [rounds, salt, want] = stored.split(':'), a = await derive(password, unhex(salt), +rounds), b = unhex(want);
  return crypto.subtle.timingSafeEqual(a, b);
}
const NOBODY = `${ROUNDS}:${'0'.repeat(32)}:${'0'.repeat(64)}`; // checked when the phone is unknown, so timing does not reveal it
const digest = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t))); // the database never holds a usable session

const DAYS = 30, ADMIN_DAYS = 7;
// The __Host- name stops a subdomain from planting its own session. It only works over https.
const nameOf = request => new URL(request.url).protocol === 'https:' ? '__Host-chuse' : 'chuse';
const cookie = (request, value, age) => `${nameOf(request)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
const tokenOf = request => request.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(nameOf(request) + '='))?.match(/=([a-f0-9]{64})$/)?.[1];

export async function whoami(request, env) {
  const t = tokenOf(request); if (!t) return null;
  return env.DB.prepare('SELECT u.id, u.name, u.phone, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').bind(await digest(t), Date.now()).first();
}
async function open(request, env, user) {
  const t = hex(crypto.getRandomValues(new Uint8Array(32))), now = Date.now(), days = user.role === 'admin' ? ADMIN_DAYS : DAYS;
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now), env.DB.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').bind(await digest(t), user.id, now + days * 864e5)]);
  return json({ me: { id: user.id, name: user.name, phone: user.phone, role: user.role } }, 200, { 'set-cookie': cookie(request, t, days * 86400) });
}
// The ones attackers try first: keyboard runs, repeats, common words with a number, the phone number itself.
const EASY = /^(.{1,3})\1+$|^(0?123456789?0?|987654321|abcd?1234|qwerty(uiop)?|asdfghjkl?|1q2w3e4r(5t)?|iloveyou|matkhau|password|passw0rd|anhyeuem|emyeuanh|yeuem|chuse(shop)?|admin(istrator)?|welcome|vietnam|saigon|hanoi)[\d!@#.]*$/i;
function password(v, number = '') {
  const p = String(v ?? ''); if (p.length < 8 || p.length > 200) throw bad('Mật khẩu cần ít nhất 8 ký tự.', { field: 'password' });
  if (EASY.test(p) || (number && p.includes(number.slice(1)))) throw bad('Mật khẩu này dễ đoán quá. Ghép vài từ với nhau cho dễ nhớ nhé.', { field: 'password' }); return p;
}

export async function register(request, env) {
  const b = await body(request), user = { id: uid(), phone: phone(b.phone), name: text(b.name, 40, 2, 'Nhập tên của bạn.'), role: 'user' }, p = password(b.password, phone(b.phone));
  await limit(env, 'reg:' + ip(request), 10, 60);
  const r = await env.DB.prepare('INSERT INTO users (id, phone, name, pass, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT (phone) DO NOTHING').bind(user.id, user.phone, user.name, await hash(p), Date.now()).run();
  if (!r.meta.changes) throw new Fail(409, 'Số này đã có tài khoản. Bấm đăng nhập nhé.');
  return open(request, env, user);
}
export async function login(request, env) {
  const b = await body(request), number = phone(b.phone);
  await limit(env, 'in:' + ip(request), 30, 15); await limit(env, 'in:' + number, 10, 15);
  const user = await env.DB.prepare('SELECT * FROM users WHERE phone = ?').bind(number).first();
  const ok = await matches(String(b.password ?? '').slice(0, 200), user?.pass || NOBODY);
  if (!user || !ok) throw new Fail(401, 'Số điện thoại hoặc mật khẩu chưa đúng.');
  await env.DB.prepare('DELETE FROM attempts WHERE k = ?').bind('in:' + number).run();
  return open(request, env, user);
}
export async function logout(request, env) {
  const t = tokenOf(request); if (t) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await digest(t)).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie(request, '', 0) });
}
export async function changePassword(request, env, me) {
  const b = await body(request), next = password(b.next, me.phone);
  await limit(env, 'pw:' + me.id, 10, 15);
  const u = await env.DB.prepare('SELECT pass FROM users WHERE id = ?').bind(me.id).first();
  if (!await matches(String(b.password ?? '').slice(0, 200), u.pass)) throw bad('Mật khẩu cũ chưa đúng.');
  await env.DB.batch([env.DB.prepare('UPDATE users SET pass = ? WHERE id = ?').bind(await hash(next), me.id), env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id)]); // signs out every other device
  return open(request, env, me);
}
// There is no SMS or email yet, so a person who forgot their password calls Chuse and an admin sets a new one.
export async function resetPassword(request, env, me) {
  const b = await body(request), number = phone(b.phone), u = await env.DB.prepare('SELECT id, role FROM users WHERE phone = ?').bind(number).first();
  if (!u) throw new Fail(404, 'Chưa có tài khoản với số này.');
  if (u.role === 'admin' && u.id !== me.id) throw new Fail(403, 'Không đặt lại mật khẩu của quản trị viên khác.');
  const fresh = hex(crypto.getRandomValues(new Uint8Array(5)));
  await env.DB.batch([env.DB.prepare('UPDATE users SET pass = ? WHERE id = ?').bind(await hash(fresh), u.id), env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id)]);
  return json({ password: fresh });
}
