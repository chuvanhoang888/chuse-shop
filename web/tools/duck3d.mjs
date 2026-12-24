// Draws the Chuse duck: solid shapes by ray marching, down by drawing many thin strands over them.
// node tools/duck3d.mjs <plain|noel|moi|tet> <width> <strand density> <white|gold> <open|shut>   writes <tone>-<look>[-shut].png where you run it.
// The site uses width 560. The -lid files in public/duck are the box 292,208 188x112 of the shut picture with soft edges.
import sharp from 'sharp';
const [, , LOOK = 'plain', OUTW = '520', DENS = '1', TONE = 'white', EYES = 'open'] = process.argv, SHUT = EYES === 'shut', PALE = TONE === 'white', SS = 2, W = +OUTW * SS, H = Math.round(W * 1.27), t0 = Date.now();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const V = (x, y, z) => [x, y, z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), g = Math.hypot(x / r[0], y / r[1], z / r[2]); return g < 1e-6 ? -Math.min(...r) : k * (k - 1) / g; };
const cap = (p, a, b, ra, rb) => { const pa = add(p, a, -1), ba = add(b, a, -1), h = cl(dot(pa, ba) / dot(ba, ba)); return len(add(pa, ba, -h)) - (ra + (rb - ra) * h); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const torus = (p, c, R, r, sy) => { const x = p[0] - c[0], y = (p[1] - c[1]) / sy, z = p[2] - c[2]; return Math.hypot(Math.hypot(x, z) - R, y) * Math.min(1, sy) - r; };
const rotX = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)], rotZ = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
const HC = V(0, 1.62, .32), HR = .98;
// The down-covered part
const PARTS = [{ c: HC, r: [HR, HR * .95, HR * .95] }, { c: V(0, 0, 0), r: [1.05, .92, 1.2] }, { c: V(0, .42, -1.28), r: [.42, .36, .5] }, { c: V(.4, 1.32, .72), r: [.52, .42, .46] }, { c: V(-.4, 1.32, .72), r: [.52, .42, .46] }];
const base = p => { let d = smin(ell(p, HC, PARTS[0].r), ell(p, PARTS[1].c, PARTS[1].r), .5); d = smin(d, ell(p, PARTS[2].c, PARTS[2].r), .5); const q = [Math.abs(p[0]), p[1], p[2]]; return smin(d, ell(q, PARTS[3].c, PARTS[3].r), .25); };
const WC = V(1.03, .08, -.12), WR = [.24, .5, .82];
const wing = p => { const q = rotX([Math.abs(p[0]) - WC[0], p[1] - WC[1], p[2] - WC[2]], -.28); return ell(rotZ(q, .12), V(0, 0, 0), WR); };
const SOL = [
  [1, p => { const q = [p[0], p[1] - 1.42 - p[0] * p[0] * .55, p[2] - 1.42]; const lift = q[2] > 0 ? q[2] * q[2] * .22 : 0; return smin(ell([q[0], q[1] - lift, q[2]], V(0, 0, 0), [.44, .13, .5]), ell(q, V(0, .08, -.12), [.24, .16, .3]), .12) * .8; }], // bill
  [2, p => { const q = [p[0], p[1] - 1.2 - p[0] * p[0] * .7, p[2] - 1.28]; return ell(rotX(q, .16), V(0, 0, 0), [.3, .09, .36]) * .8; }],
  [3, SHUT ? p => { const x = Math.abs(p[0]) - .43, y = p[1] - 1.7; return Math.max(Math.abs(base(p) - .02) - .035, Math.abs(Math.hypot(x, y) - .17) - .03, -y - .02, -p[2]) * .7; } : p => ell([Math.abs(p[0]), p[1], p[2]], V(.43, 1.76, 1.13), [.2, .25, .15]) * .8], // eyes
  ...(LOOK === 'tet' ? [] : [
  [4, p => { const a = Math.atan2(p[0], p[2]); return torus(p, V(0, .8, .2), .8, .15 + .018 * Math.sin(a * 9 + p[1] * 8), 1.05) * .75; }], // scarf
  [4, p => ell(p, V(-.3, .74, 1.12), [.17, .15, .13]) * .8],
  ...[[-.5, .42, .5, 1.17], [-.16, .37, -.22, 1.27]].map(([x, y, a, z]) => [4, p => { const q = rotX(rotZ(add(p, V(x, y, z), -1), a), -.12), w = .09 + (.3 - q[1]) * .24, e = Math.max(Math.abs(q[0]) - w, Math.abs(q[1]) - .28, Math.abs(q[2] - .025 * Math.sin(q[0] * 18)) - .02); return (e - .035) * .7; }])
  ]),
  [5, p => { const q = [Math.abs(p[0]) - .42, p[1], p[2]]; let d = cap(q, V(0, -.7, .05), V(0, -1.22, .08), .1, .085); for (const x of [-.22, 0, .22]) d = smin(d, cap(q, V(0, -1.26, .1), V(x, -1.3, .6 - Math.abs(x) * .35), .085, .075), .12); return smin(d, ell(q, V(0, -1.29, .32), [.24, .06, .26]), .1) * .8; }]
];
let hatFur = null;
if (LOOK === 'plain') { const P = p => rotZ(add(p, V(-.05, 2.72, .3), -1), .3); for (const s of [-1, 1]) SOL.push([8, p => { const q = P(p); return (Math.max(Math.abs(q[0] - s * (.09 + Math.max(0, q[1]) * .1)) - .055, Math.abs(q[1]) - .42, Math.abs(q[2]) - .1) - .025) * .8; }]); SOL.push([9, p => { const q = P(p); return torus(q, V(0, -.02, 0), .17, .035, 1) * .8; }]); }
if (LOOK === 'noel') {
  const pts = [[0, 2.35, .24, .72], [-.05, 2.75, .16, .56], [-.2, 3.08, -.02, .4], [-.5, 3.22, -.25, .27], [-.83, 3.08, -.45, .18], [-1.02, 2.78, -.52, .13]];
  SOL.push([6, p => { let d = 9; for (let i = 0; i < pts.length - 1; i++) d = smin(d, cap(p, pts[i], pts[i + 1], pts[i][3], pts[i + 1][3]), .12); return (Math.max(d, 2.2 - p[1]) + .012 * Math.sin(p[1] * 17 + p[0] * 7)) * .75; }]);
  const band = p => torus(rotX(add(p, V(0, 2.27, .24), -1), .06), V(0, 0, 0), .73, .17, 1), pom = p => ell(p, V(-1.05, 2.6, -.5), [.24, .24, .24]); hatFur = p => Math.min(band(p), pom(p)); hatFur.band = band;
}
// Khan dong: one tall wrapped band whose folds meet in a peak over the forehead, open at the crown
const KC = V(0, 2.2, .24), fold = p => { const a = Math.abs(Math.atan2(p[0] - KC[0], p[2] - KC[2])); return (p[1] - KC[1] + .3 * Math.min(a, 1.15) - .5) / .092; };
const khan = p => { const q = rotX(add(p, KC, -1), .1), h = q[1], rr = Math.hypot(q[0], q[2] * .97), mid = .8 + h * .2, f = fold(p), ridge = Math.abs(((f % 1) + 1) % 1 - .5); const d = Math.max(Math.abs(rr - mid) - .085, Math.abs(h) - .3); return (d - .05 + ridge * .045) * .62; };
const TORSO = p => smin(ell(p, V(0, 0, 0), [1.05, .92, 1.2]), ell(p, HC, [HR, HR * .95, HR * .95]), .5);
const hem = p => -.42 - .12 * Math.cos(Math.atan2(p[0], p[2]) * 2);
const robe = p => { const f = .02 * Math.sin(Math.atan2(p[0], p[2]) * 14) * ss(.2, -.5, p[1]); return Math.max(Math.abs(TORSO(p) - .11 - f) - .035, hem(p) - p[1], p[1] - .8) * .7; };
if (LOOK === 'tet') { SOL.push([7, khan]); SOL.push([11, robe]); SOL.push([12, p => { const q = [p[0], p[1] - .84, p[2] - .2]; return (Math.max(Math.abs(Math.hypot(q[0], q[2]) - .83 - q[1] * .1) - .03, Math.abs(q[1]) - .1) - .035) * .7; }]);
  for (const [x, y] of [[-.1, .66], [-.34, .56], [-.55, .4]]) SOL.push([13, p => { const z = Math.sqrt(Math.max(0, 1 - (x / 1.05) ** 2 - (y / .92) ** 2)) * 1.2 + .17; return ell(p, V(x, y, z), [.055, .055, .055]); }]); }
if (LOOK === 'moi') { const T = p => rotZ(rotX(add(p, V(0, 2.42, .2), -1), -.06), -.1); SOL.push([14, p => { const q = T(p), h = q[1]; return Math.max(Math.hypot(q[0], q[2]) - .56 * (1 - h / 1.02), -h, h - 1) * .75; }]); hatFur = Object.assign(p => { const q = T(p); return Math.min(ell(q, V(0, 1.02, 0), [.16, .16, .16]), torus(q, V(0, .02, 0), .54, .07, 1)); }, { band: p => torus(T(p), V(0, .02, 0), .54, .07, 1) }); }
const BOX = SOL.map(([, f]) => { let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let x = -2; x <= 2; x += .1) for (let y = -1.6; y <= 3.7; y += .1) for (let z = -2; z <= 2.2; z += .1) if (f([x, y, z]) < .09) { lo = lo.map((v, i) => Math.min(v, [x, y, z][i])); hi = hi.map((v, i) => Math.max(v, [x, y, z][i])); } return [lo.map((v, i) => (v + hi[i]) / 2), Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2 + .1]; });
const furD = p => { const d = Math.min(base(p), wing(p)); return hatFur ? Math.min(d, hatFur(p)) : d; };
const scene = p => { let d = base(p), m = 0; const w = wing(p); if (w < d) d = w; if (hatFur) { const h = hatFur(p); if (h < d) { d = h; m = 10; } } for (let i = 0; i < SOL.length; i++) { const [k, f] = SOL[i], B = BOX[i], X = p[0] - B[0][0], Y = p[1] - B[0][1], Z = p[2] - B[0][2]; if (X * X + Y * Y + Z * Z > (B[1] + Math.max(d, 0)) ** 2) continue; const x = f(p); if (x < d) { d = x; m = k; } } return [d, m]; };
const dist = p => scene(p)[0];
const grad = (f, p, e = .003) => nor([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);
// Camera
const yaw = .66, pit = .1, F0 = V(-Math.sin(yaw), 0, Math.cos(yaw)), R = V(Math.cos(yaw), 0, Math.sin(yaw)), F = nor(add(V(F0[0] * Math.cos(pit), 0, F0[2] * Math.cos(pit)), V(0, 1, 0), Math.sin(pit))), U = nor(cross(F, R)), SC = W / 4.15, CX = W * .53, CY = H * .553, MID = V(0, .78, 0);
const px = p => { const q = add(p, MID, -1); return [CX + dot(q, R) * SC, CY - dot(q, U) * SC, dot(q, F)]; };
const cam = (x, y, z) => nor(add(add(V(R[0] * x, R[1] * x, R[2] * x), U, y), F, z)), KEY = cam(-.5, .8, .62), RIM = cam(.75, .45, -.45), HALF = nor(add(KEY, F));
const shade = (p, n, far = 1.6) => { let s = 1; for (let t = .09; t < far; t += .13) { const d = dist(add(p, KEY, t)); s = Math.min(s, .5 + d / (t * .5)); if (s < 0) break; } return cl(s); };
const ao = (p, n) => { let o = 0; for (const [h, k] of [[.08, 1], [.2, .55], [.42, .3]]) o += Math.max(0, h - dist(add(p, n, h))) / h * k; return cl(1 - o * .5); };
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), COL = { 0: lin(PALE ? '#efe7dd' : '#fbc031'), 1: lin('#ff8a1f'), 2: lin('#e06a14'), 3: lin('#120a08'), 4: lin('#d8261a'), 5: lin('#f58220'), 6: lin('#d3231a'), 7: lin('#c9281a'), 8: lin('#dba868'), 9: lin('#7d86a8'), 10: lin('#e9e2dc'), 11: lin('#e23a2c'), 12: lin('#d02c20'), 13: lin('#ffc23a'), 14: lin('#3f7be8') };
const buf = new Float32Array(W * H * 4), zb = new Float32Array(W * H).fill(-1e9);
const light = (n, sh, o, wrap) => { const k = cl((dot(n, KEY) + wrap) / (1 + wrap)) * (.25 + .75 * sh); const sky = .5 + .5 * n[1]; return [k * 1.5 + o * (.48 + .22 * sky), k * 1.42 + o * (.37 + .22 * sky), k * 1.28 + o * (.3 + .3 * sky)]; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = add(add(MID, R, (x + .5 - CX) / SC), U, (CY - y - .5) / SC); let t = -3.2, hit = -1, p;
  for (let i = 0; i < 90 && t < 3.2; i++) { p = add(o, F, -t); const [d, m] = scene(p); if (d < .0022) { hit = m; break; } t += d * .9; }
  if (hit < 0) continue; const n = grad(dist, p), sh = shade(add(p, n, .02), n), oc = ao(p, n); let c = COL[hit], wrap = .35, spec = 0, pow = 30;
  if (hit === 1 || hit === 2 || hit === 5) { spec = .32; pow = 38; const nost = Math.hypot(Math.abs(p[0]) - .11, (p[2] - 1.36) * .8); if (hit === 1 && nost < .04 && n[1] > .2) c = mix(c, lin('#7a3208'), .8); }
  if (hit === 4) { const a = Math.atan2(p[0], p[2] - .2) / .37, b = (p[1] - .8) / .13, dd = Math.hypot(a - Math.round(a), b * .42); if (dd < .23) c = lin('#fff6ec'); wrap = .5; const w = Math.sin(p[1] * 130) * Math.sin(Math.atan2(p[0], p[2]) * 110); c = mix(c, [0, 0, 0], .07 + .07 * w); }
  if (hit === 6) { wrap = .5; c = mix(c, [0, 0, 0], .06 + .06 * Math.sin(p[1] * 120) * Math.sin(p[0] * 120)); }
  if (hit === 7) { const f = fold(p), b = Math.abs(((f % 1) + 1) % 1 - .5), a = Math.atan2(p[0], p[2] - .24); c = Math.floor(f) % 3 === 0 ? lin('#d6301f') : lin('#f2b52e'); if (b > .43) c = mix(c, lin('#8a4a08'), .55); else if (Math.sin(a * 60) > .75 && b < .2) c = mix(c, lin('#fff0b0'), .45); spec = .3; pow = 20; wrap = .5; }
  if (hit === 11 || hit === 12) { // brocade: round flowers, gold edge
    wrap = .5; spec = .16; pow = 14; const a = Math.atan2(p[0], p[2]), gx = a / .42, gy = p[1] / .3, row = Math.round(gy), fx = gx - row * .5, u = (fx - Math.round(fx)) * .42 * 1.1, v = (gy - row) * .3, rr = Math.hypot(u, v), th = Math.atan2(v, u), petal = .062 + .024 * Math.cos(th * 5);
    if (hit === 11) { if (rr < petal) c = lin(rr < .024 ? '#d9731a' : '#ffd257'); if (p[1] - hem(p) < .075) c = lin('#ffc23a'); const line = p[1] - .74 - (p[0] < 0 ? p[0] * .62 : 0); if (p[2] > 0 && p[0] < .02 && Math.abs(line) < .022) c = lin('#ffc23a'); } else if (p[1] > .915) c = lin('#ffc23a'); }
  if (hit === 13) { spec = .8; pow = 40; }
  if (hit === 14) { const a = Math.atan2(p[0], p[2] - .2) / 6.283 * 8 + p[1] * 3; c = lin(((Math.floor(a) % 2) + 2) % 2 ? '#ffd43b' : '#3f7be8'); spec = .2; }
  if (hit === 8) c = mix(c, lin('#a9713a'), .25 + .25 * Math.sin(p[1] * 9 + Math.sin(p[1] * 31) + p[0] * 60)); if (hit === 9) { spec = .8; pow = 50; }
  const L = light(n, sh, oc, wrap); let col = c.map((v, i) => v * L[i]); const s = Math.max(0, dot(n, HALF)) ** pow * spec * (.3 + .7 * sh), rim = Math.max(0, dot(n, RIM)) * .22 * (1 - Math.max(0, dot(n, F))); col = col.map((v, i) => v + s + rim * [1, .9, .8][i] * (.3 + c[i]));
  if (hit === 3 && !SHUT) { const q = [Math.abs(p[0]) - .43, p[1] - 1.76], u = dot(add(p, V(p[0] > 0 ? .43 : -.43, 1.76, 1.13), -1), R), v = dot(add(p, V(p[0] > 0 ? .43 : -.43, 1.76, 1.13), -1), U); const iris = ss(.06, -.2, v) * .85; col = add(COL[3], lin('#8a4a1c'), iris * .75); const g = Math.hypot(u + .035, v - .085), g2 = Math.hypot(u - .05, v + .085); col = mix(col, [1, 1, 1], ss(.062, .046, g)); col = mix(col, [1, .93, .85], ss(.034, .02, g2) * .75); }
  const i = (y * W + x) * 4; buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 1; zb[y * W + x] = -t;
}
// zb holds depth along F: bigger is nearer
console.log(LOOK, 'solids', Date.now() - t0);
// Down
const strands = [], hash = (x, y, z) => { const s = Math.sin(Math.floor(x) * 127.1 + Math.floor(y) * 311.7 + Math.floor(z) * 74.7) * 43758.5453; return s - Math.floor(s); };
function grow(f, c, r, n, kind) {
  for (let i = 0; i < n; i++) {
    const u = nor([gs(), gs(), gs()]); let p = [c[0] + u[0] * r[0], c[1] + u[1] * r[1], c[2] + u[2] * r[2]]; let nn; for (let k = 0; k < 4; k++) { nn = grad(f, p); p = add(p, nn, -f(p)); }
    if (dot(nn, F) < -.45) continue; let bad = 0; for (const [m, g] of SOL) if (g(p) < (m === 3 ? .012 : 0)) { bad = 1; break; } if (bad || dist(p) < -.05) continue;
    const eyeD = Math.hypot(Math.abs(p[0]) - .43, (p[1] - 1.76) * .85, p[2] - 1.13), bill = Math.hypot(p[0] * .8, (p[1] - 1.38) * 1.5, (p[2] - 1.2) * .8);
    let L = kind === 'w' ? .15 : .2 + .05 * gs(), flow;
    if (kind === 'b') { const hd = p[1] > .95; flow = hd ? nor(add(add(p, HC, -1), V(0, -.35, -.75))) : V(0, -.65, -.75); if (p[2] < -1) { flow = V(0, .5, -.9); L = .27; } const face = Math.min(ss(.2, .56, eyeD), ss(.3, .8, bill), hatFur || LOOK === 'tet' ? 1 : 1); L *= .2 + .8 * face; if (LOOK === 'tet' && p[1] > 1.85) L *= p[1] > 2.35 ? .8 : .3; if (LOOK === 'tet' && p[1] < 1 && p[1] > hem(p) - .03) continue; }
    else if (kind === 'g') { flow = V(0, -.4, -1); L = .19; } else flow = V(gs(), gs(), gs());
    flow = nor(add(flow, nn, -dot(flow, nn))); const cx = hash(p[0] * 7, p[1] * 7, p[2] * 7) - .5, cy = hash(p[0] * 7 + 9, p[1] * 7, p[2] * 7) - .5;
    const lift = kind === 'w' ? 1 : .36, dir = nor([nn[0] * lift + flow[0] * .6 + cx * .28 + gs() * .22, nn[1] * lift + flow[1] * .6 + cy * .28 + gs() * .22, nn[2] * lift + flow[2] * .6 + gs() * .24]);
    strands.push({ p, dir, n: nn, L: L * (.7 + .6 * rnd()), kind, z: dot(add(p, MID, -1), F), k: rnd() });
  }
}
const D = +DENS * W * W / 1e6;
grow(base, HC, [HR, HR, HR], 95000 * D | 0, 'b'); grow(base, PARTS[1].c, PARTS[1].r, 95000 * D | 0, 'b'); grow(base, PARTS[2].c, PARTS[2].r, 22000 * D | 0, 'b'); for (const i of [3, 4]) grow(base, PARTS[i].c, PARTS[i].r, 16000 * D | 0, 'b');
for (const s of [1, -1]) grow(wing, V(WC[0] * s, WC[1], WC[2]), [.24, .55, .82], 34000 * D | 0, 'g');
if (LOOK === 'moi') { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; grow(hatFur, V(Math.sin(a) * .54, 2.43, .2 + Math.cos(a) * .54), [.1, .1, .1], 2600 * D | 0, 'w'); } grow(hatFur, V(-.1, 3.43, .26), [.16, .16, .16], 9000 * D | 0, 'w'); }
if (LOOK === 'noel') { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; grow(hatFur.band, V(Math.sin(a) * .73, 2.27, .24 + Math.cos(a) * .73), [.2, .18, .2], 4200 * D | 0, 'w'); } grow(hatFur, V(-1.05, 2.6, -.5), [.24, .24, .24], 16000 * D | 0, 'w'); }
if (LOOK !== 'noel') for (let i = 0; i < 90 * (LOOK === 'plain' ? 1 : 0); i++) { const p = V(.02 + gs() * .12, 2.5, .3 + gs() * .12); strands.push({ p, dir: nor([gs() * .5, 1, -.35 + gs() * .4]), n: V(0, 1, 0), L: .3 + rnd() * .16, kind: 'b', z: dot(add(p, MID, -1), F), k: rnd() }); }
strands.sort((a, b) => a.z - b.z); console.log(LOOK, 'strands', strands.length, Date.now() - t0);
const ROOT = lin(PALE ? '#ddd1c6' : '#f2a81e'), TIP = lin(PALE ? '#fffdf9' : '#ffe272'), DEEP = lin('#d77f0c'), WROOT = lin('#cfc4bc'), WTIP = lin('#ffffff'), GR = lin(PALE ? '#cdbfb3' : '#e8980f'), GT = lin(PALE ? '#f6efe7' : '#fdc93e'), BL = lin(PALE ? '#ffa9a0' : '#ff8f66');
for (const s of strands) {
  const sh = shade(add(s.p, s.n, .1), s.n, 1.3), oc = ao(add(s.p, s.n, .05), s.n), L = light(nor(add(s.n, s.dir, .35)), sh, oc, .45), N = 7, w0 = (s.kind === 'w' ? .0055 : .0062) * SC, rim = Math.max(0, dot(s.n, RIM)) * .5;
  let a = s.kind === 'w' ? WROOT : s.kind === 'g' ? GR : ROOT, b = s.kind === 'w' ? WTIP : s.kind === 'g' ? GT : TIP; const jit = .86 + s.k * .28;
  const ck = s.kind === 'b' ? ss(.36, .06, Math.hypot(Math.abs(s.p[0]) - .74, s.p[1] - 1.4, (s.p[2] - .98))) * .6 : 0; if (ck) { a = mix(a, BL, ck); b = mix(b, BL, ck * .8); }
  let q = s.p, d = s.dir, [ox, oy] = px(q);
  for (let i = 1; i <= N; i++) {
    const t = i / N; d = nor(add(d, V(0, -.09, 0))); q = add(q, d, s.L / N); const [x, y, z] = px(q), c = mix(a, b, t ** .8), g = (.55 + .45 * t) * jit, hw = Math.max(.45, w0 * (1 - t * .72)), al = .8 * (1 - t * t * .45), n = Math.max(1, Math.ceil(Math.hypot(x - ox, y - oy) / .8));
    const cr = (c[0] * L[0] + rim * b[0] * t) * g, cg = (c[1] * L[1] + rim * b[1] * t) * g, cb = (c[2] * L[2] + rim * b[2] * t) * g;
    for (let j = 1; j <= n; j++) { const X = ox + (x - ox) * j / n, Y = oy + (y - oy) * j / n; for (let yy = Math.floor(Y - hw); yy <= Y + hw; yy++) for (let xx = Math.floor(X - hw); xx <= X + hw; xx++) { if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const id = yy * W + xx; if (zb[id] > z + .03) continue; const cv = cl(hw + .5 - Math.hypot(xx + .5 - X, yy + .5 - Y)) * al * .62; if (cv <= 0) continue; const e = id * 4, A = buf[e + 3], na = cv + A * (1 - cv); buf[e] = (cr * cv + buf[e] * A * (1 - cv)) / na; buf[e + 1] = (cg * cv + buf[e + 1] * A * (1 - cv)) / na; buf[e + 2] = (cb * cv + buf[e + 2] * A * (1 - cv)) / na; buf[e + 3] = na; } }
    ox = x; oy = y;
  }
}
const tone = v => { v *= .92; v = v < .7 ? v : .7 + (1 - Math.exp(-(v - .7) / .3)) * .3; return Math.round(255 * cl(v) ** (1 / 2.2)); }, o8 = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) o8[i * 4 + k] = tone(buf[i * 4 + k]); o8[i * 4 + 3] = Math.round(255 * cl(buf[i * 4 + 3])); }
await sharp(o8, { raw: { width: W, height: H, channels: 4 } }).resize(+OUTW).png().toFile(`${TONE}-${LOOK}${SHUT ? '-shut' : ''}.png`); console.log(LOOK, 'done', Date.now() - t0);
