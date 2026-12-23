// Web Push without a payload: the push only wakes the browser, which then asks this site what is new.
// So nothing about an order or a message ever passes through Google, Apple or Mozilla.
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const part = o => b64(new TextEncoder().encode(JSON.stringify(o))), EC = { name: 'ECDSA', namedCurve: 'P-256' };
// Only the browsers' own push services. Otherwise anyone could make this server call any address they like.
const HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
export const goodEndpoint = s => { try { const u = new URL(s); return u.protocol === 'https:' && !u.port && !u.username && HOSTS.test(u.hostname) && s.length < 1000; } catch { return false; } };
export async function makeKeys() {
  const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
export async function keys(env) {
  const get = () => env.DB.prepare("SELECT v FROM secrets WHERE k = 'push'").first('v'); let v = await get();
  if (!v) { await env.DB.prepare("INSERT INTO secrets (k, v) VALUES ('push', ?) ON CONFLICT DO NOTHING").bind(JSON.stringify(await makeKeys())).run(); v = await get(); }
  return JSON.parse(v);
}
export async function pushRequest(endpoint, { pub, jwk }, site, now = Date.now()) {
  const key = await crypto.subtle.importKey('jwk', jwk, EC, false, ['sign']);
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site })}`;
  const sign = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head));
  return [endpoint, { method: 'POST', redirect: 'manual', headers: { ttl: '86400', urgency: 'high', authorization: `vapid t=${head}.${b64(sign)}, k=${pub}` } }];
}
