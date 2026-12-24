// Draws the slider banners. Run `node tools/banners/serve.mjs` in web/, open http://127.0.0.1:8797 in a browser with a graphics card,
// then type `await draw('noel', 'wide', 200)` in its console (or `await all(200)`). Pictures land in public/banner as webp.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(createRequire(import.meta.url).resolve('miniflare/package.json'))('sharp');
const here = f => fileURLToPath(new URL(f, import.meta.url)), out = here('../../public/banner/'); mkdirSync(out, { recursive: true });
const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/paint.js': ['paint.js', 'text/javascript'], '/scenes.js': ['scenes.js', 'text/javascript'] };
createServer(async (q, r) => {
  const url = new URL(q.url, 'http://x'), duck = url.pathname.match(/^\/duck\/(plain|noel|moi|tet)\.webp$/), save = url.pathname.match(/^\/save\/([a-z]+-(?:wide|tall)(?:-try)?)$/);
  try {
    if (q.method === 'POST' && save && q.headers.origin === 'http://127.0.0.1:8797') {
      const w = +url.searchParams.get('w'), h = +url.searchParams.get('h'), parts = []; for await (const c of q) parts.push(c);
      const info = await sharp(Buffer.concat(parts), { raw: { width: w, height: h, channels: 4 } }).flip().removeAlpha().webp({ quality: 84, effort: 6 }).toFile(`${save[1].endsWith('-try') ? (process.env.TRY || here('./')) + '/' : out}${save[1]}.webp`);
      return r.end(String(info.size));
    }
    if (duck) { r.setHeader('content-type', 'image/webp'); return r.end(readFileSync(here(`../../public/duck/${duck[1]}.webp`))); }
    const f = FILES[url.pathname]; if (!f) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', f[1]); r.setHeader('cache-control', 'no-store'); r.end(readFileSync(here(f[0])));
  } catch (e) { r.statusCode = 500; r.end(String(e)); }
}).listen(8797, '127.0.0.1', () => console.log('http://127.0.0.1:8797'));
