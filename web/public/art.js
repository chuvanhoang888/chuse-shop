// Drawings and fixed lists. Real goods bring their own photos; the drawn clothes only dress up empty places.
const PALETTE = [['Đỏ', '#df4330', '#fff0d9', '#ffd6cc'], ['Hồng', '#ff8fa3', '#ffffff', '#ffe0e2'], ['Vàng', '#ffce3a', '#ffffff', '#fff1bd'], ['Xanh lá', '#3fae5a', '#ffe066', '#cdf0cf'], ['Xanh dương', '#2f6fe4', '#ffffff', '#c9e2ff'], ['Tím', '#8f6fd6', '#fff3b0', '#e8defc'], ['Nâu', '#b06a3b', '#ffe0b8', '#f8dcc0'], ['Đen', '#2b2f3a', '#ffffff', '#dfe3ec'], ['Trắng', '#ffffff', '#2f6fe4', '#ffd9a8']];

// size (cm) -> [from, to, about age, about weight]
const SIZES = {
  80: [75, 84, '1 tuổi', '9–11 kg'], 90: [85, 94, '2 tuổi', '11–13 kg'], 100: [95, 104, '3–4 tuổi', '13–16 kg'],
  110: [105, 114, '4–5 tuổi', '16–19 kg'], 120: [115, 124, '6–7 tuổi', '19–23 kg'], 130: [125, 134, '8–9 tuổi', '23–28 kg']
};

/* The Chuse duck: our own character, for the kids' world only. The clothespin on its head comes from the washing line. */
const duck = pose => `<svg class="duck ${pose}" viewBox="0 0 200 210" aria-hidden="true">
  <path d="M80 184v18h18M112 184v18h18" fill="none" stroke="#f07f1a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 116C8 98 16 88 28 98C42 110 56 106 72 100C104 88 152 100 153 140C154 176 122 192 92 192C52 192 30 158 20 116Z" fill="#ffce3a"/>
  <path d="M38 160C52 184 72 192 92 192C122 192 154 176 153 138C142 164 118 174 92 174C70 174 50 170 38 160Z" fill="#f2b32a"/>
  <g class="wing"><path d="M56 124C72 108 108 112 113 132C112 156 78 166 62 150C52 142 50 132 56 124Z" fill="#eea51f"/><path d="M68 140q12 10 28 4" fill="none" stroke="#ffce3a" stroke-width="4" stroke-linecap="round"/></g>
  <g class="head">
    <g transform="rotate(-20 106 24)"><rect x="96" y="-2" width="10" height="38" rx="3" fill="#e3ab63"/><rect x="108" y="-2" width="10" height="38" rx="3" fill="#c98b3f"/><path d="M95 16h24" stroke="#7d86a8" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="120" cy="64" r="42" fill="#ffce3a"/><circle cx="106" cy="80" r="8" fill="#ff9f6b" opacity=".75"/>
    <g class="eyes"><ellipse cx="122" cy="56" rx="6" ry="8" fill="#17224d"/><ellipse cx="148" cy="56" rx="5" ry="7.500" fill="#17224d"/><circle cx="124" cy="53" r="2.200" fill="#fff"/><circle cx="150" cy="53" r="2" fill="#fff"/></g>
    <path class="jaw" d="M136 76Q156 86 168 79Q160 95 138 88Z" fill="#d9661a"/><path d="M132 68Q160 56 184 72Q162 84 134 80Q128 74 132 68Z" fill="#f07f1a"/>
  </g>
  <path d="M82 98Q118 122 155 98L156 112Q118 138 81 113Z" fill="#d9301a"/><path d="M92 114l-8 28 18-4 4-18z" fill="#b5240f"/><g fill="#fff"><circle cx="100" cy="116" r="3"/><circle cx="118" cy="121" r="3"/><circle cx="136" cy="116" r="3"/></g>
</svg>`;
const basket = `<svg class="basket" viewBox="0 0 100 74" aria-hidden="true"><path d="M4 8h92l-10 58q-1 6-7 6H21q-6 0-7-6z" fill="#2f6fe4"/><path d="M0 4h100v14H0z" fill="#1f53b5"/><path d="M28 30v30M50 30v30M72 30v30" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`;

let uid = 0;
const mirror = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;

const BODY = {
  tee: 'M70 22Q100 44 130 22L150 28L186 70L160 92L146 78L148 172Q100 180 52 172L54 78L40 92L14 70L50 28Z',
  dress: 'M74 22Q100 42 126 22L142 26L164 56L144 72L136 62L136 92Q150 130 174 186Q100 208 26 186Q50 130 64 92L64 62L56 72L36 56L58 26Z',
  knit: 'M72 24Q100 38 128 24L150 30Q174 66 184 142L158 148L146 88L148 172Q100 178 52 172L54 88L42 148L16 142Q26 66 50 30Z',
  aodai: 'M84 18L116 18L118 30L144 36Q166 72 178 134L154 140L140 86L137 108L158 194Q100 206 42 194L63 108L60 86L46 140L22 134Q34 72 56 36L82 30Z',
  aodaiMom: 'M84 18L116 18L118 30L146 36Q170 80 186 168L162 174L142 92Q134 112 140 132L160 268Q100 280 40 268L60 132Q66 112 58 92L38 174L14 168Q30 80 54 36L82 30Z',
  aodaiMan: 'M82 18L118 18L120 30L152 36Q174 84 186 172L160 178L147 98L150 240Q100 250 50 240L53 98L40 178L14 172Q26 84 48 36L80 30Z',
  overall: 'M68 70Q100 76 132 70L137 112L150 122L154 206L110 208L100 156L90 208L46 206L50 122L63 112Z',
  rain: 'M64 44Q62 4 100 4Q138 4 136 44L152 48L186 112L160 124L146 94L160 186Q100 200 40 186L54 94L40 124L14 112L48 48Z',
  pjTop: 'M72 22Q100 40 128 22L150 28Q172 60 182 118L158 124L146 82L147 124Q100 130 53 124L54 82L42 124L18 118Q28 60 50 28Z',
  pjPants: 'M60 122L140 122L150 206L110 208L100 158L90 208L50 206Z',
  setTop: 'M70 22Q100 42 130 22L150 28L182 66L158 86L146 74L147 122Q100 128 53 122L54 74L42 86L18 66L50 28Z',
  setPants: 'M56 122L144 122L156 180L106 186L100 158L94 186L44 180Z'
};

const star = (x, y, r, fill) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r;
    d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
};
const flower = (x, y, r, fill) => [0, 72, 144, 216, 288].map(a =>
  `<circle cx="${x}" cy="${y - r}" r="${r * .72}" fill="${fill}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#fff6d8"/>`;

// One garment in a 200 x 215 box, shoulders near y=22.
function garment(kind, color) {
  const [, c, e] = color, k = 'g' + (++uid), ink = '#17224d';
  const cut = (d, inner, fill = c) => {
    const id = k + (++uid);
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${inner}
      <path d="M122 0Q112 100 134 220H200V0Z" fill="${ink}" opacity=".13"/><path d="M0 0H58Q48 90 40 220H0Z" fill="#fff" opacity=".14"/></g>`;
  };
  const line = (d, o = .3, w = 2.5) => `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
  switch (kind) {
    case 'aodaiMom': case 'aodaiMan': {
      const man = kind === 'aodaiMan', ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${e}" stroke-width="2.5" opacity=".8"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="${e}" opacity=".8"/>`;
      return `<path d="M58 210H142L146 288H108L100 236L92 288H54Z" fill="#fff8ea"/>` +
        cut(BODY[kind], man ? [[74, 90], [126, 90], [100, 130], [74, 170], [126, 170], [100, 210], [38, 130], [164, 130]].map(a => ring(...a, 11)).join('')
          : flower(70, 246, 11, e) + flower(108, 254, 8, e) + flower(92, 222, 7, e) + flower(132, 236, 6, e) + flower(60, 212, 5, e) + flower(70, 66, 7, e) + flower(84, 84, 4, e)) +
        `<path d="M81 16Q100 24 119 16L120 31Q100 40 80 31Z" fill="${e}"/>` + line('M102 36Q116 52 141 62', .45) + `<circle cx="110" cy="44" r="3" fill="${e}"/><circle cx="124" cy="55" r="3" fill="${e}"/>` +
        line(man ? 'M147 130V200' : 'M140 134L150 226') + line(man ? 'M53 130V200' : 'M60 134L50 226');
    }
    case 'aodai':
      return `<path d="M58 180L142 180L146 213L108 213L100 190L92 213L54 213Z" fill="#fff8ea"/>` +
        cut(BODY.aodai, flower(76, 168, 9, e) + flower(118, 182, 7, e) + flower(98, 148, 5, e) + flower(66, 62, 6, e) + flower(54, 184, 5, e) +
          `<path d="M150 146L182 128L186 150Z M50 146L18 128L14 150Z" fill="${e}"/>`) +
        `<path d="M83 16Q100 24 117 16L118 31Q100 40 82 31Z" fill="${e}"/>` + line('M102 36Q116 52 139 62', .45) +
        `<circle cx="110" cy="44" r="3.4" fill="${e}"/><circle cx="124" cy="55" r="3.4" fill="${e}"/>` + line('M137 110L145 160') + line('M63 110L55 160');
    case 'dress': {
      let dots = '';
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) dots += `<circle cx="${20 + x * 20 + (y % 2) * 10}" cy="${64 + y * 17}" r="3" fill="${e}" opacity=".85"/>`;
      return cut(BODY.dress, dots + `<path d="M60 88H140V98H60Z" fill="${ink}" opacity=".18"/>`) +
        mirror(`<path d="M74 20Q86 36 100 40Q96 58 78 54Q64 46 66 24Z" fill="#fff"/>`) + `<circle cx="100" cy="62" r="3" fill="#fff"/><circle cx="100" cy="76" r="3" fill="#fff"/>` +
        line('M82 104Q74 150 66 190', .2) + line('M118 104Q128 150 136 190', .2);
    }
    case 'tee':
      return cut(BODY.tee, `<path d="M50 162H150V182H50Z" fill="${e}" opacity=".55"/>`) + `<path d="M70 22Q100 44 130 22" fill="none" stroke="${e}" stroke-width="8"/>` +
        `<g transform="translate(62 72)"><path d="M6 62Q0 40 16 34Q30 30 34 18Q36 2 54 2Q74 2 74 18Q74 28 60 28L56 30Q62 44 56 62H46V52H28V62Z" fill="${e}"/>
         <path d="M18 32L20 20L28 27L30 12L38 17L40 4L48 4Q36 8 34 20Q30 32 18 34Z" fill="${c === '#ffffff' ? '#ff8a34' : '#fff'}"/><circle cx="60" cy="12" r="3" fill="${ink}"/><path d="M62 21H72" stroke="${ink}" stroke-width="2"/></g>` +
        line('M54 78V120', .2) + line('M146 78V120', .2);
    case 'knit': {
      let s = '';
      for (let y = 50; y < 172; y += 26) s += `<path d="M0 ${y}Q100 ${y + 8} 200 ${y}V${y + 12}Q100 ${y + 20} 0 ${y + 12}Z" fill="${e}"/>`;
      return cut(BODY.knit, s + `<path d="M40 162H160V182H40ZM0 134L50 130V152H0ZM200 134L150 130V152H200Z" fill="${c}"/>`) +
        `<path d="M72 24Q100 40 128 24" fill="none" stroke="${c}" stroke-width="10"/>` + line('M72 29Q100 46 128 29', .25) + line('M54 90V150', .25) + line('M146 90V150', .25);
    }
    case 'overall':
      return mirror(`<path d="M72 78L58 20" stroke="${c}" stroke-width="12" stroke-linecap="round"/><circle cx="73" cy="80" r="5" fill="#ffd43b"/>`) +
        cut(BODY.overall, `<path d="M40 194H160V212H40Z" fill="#fff" opacity=".4"/>`) +
        `<circle cx="84" cy="90" r="7" fill="${e}"/><circle cx="116" cy="90" r="7" fill="${e}"/><path d="M78 92H122V108Q122 126 100 126Q78 126 78 108Z" fill="${e}"/><circle cx="91" cy="104" r="2.6" fill="${ink}"/><circle cx="109" cy="104" r="2.6" fill="${ink}"/><ellipse cx="100" cy="112" rx="7" ry="5" fill="#fff3e0"/><circle cx="100" cy="110" r="2.4" fill="${ink}"/>` +
        line('M56 130Q66 146 80 138', .35) + line('M144 130Q134 146 120 138', .35) + line('M100 134V156', .35);
    case 'rain':
      return cut(BODY.rain, `<path d="M20 174H180V200H20Z" fill="#fff" opacity=".6"/>`) + `<ellipse cx="100" cy="42" rx="25" ry="22" fill="${ink}" opacity=".35"/><path d="M78 24Q100 38 122 24L100 14Z" fill="${e}"/>` +
        `<circle cx="80" cy="16" r="4.5" fill="${ink}"/><circle cx="120" cy="16" r="4.5" fill="${ink}"/>` + line('M100 66V188') +
        [86, 114, 142].map(y => `<circle cx="108" cy="${y}" r="5" fill="${e}"/>`).join('') + line('M60 136H86', .4) + line('M122 136H144', .4);
    case 'pj':
      return cut(BODY.pjPants, star(74, 150, 8, e) + star(128, 172, 8, e) + star(68, 192, 6, e)) +
        cut(BODY.pjTop, star(72, 100, 7, e) + star(132, 96, 7, e) + star(40, 88, 6, e) + star(160, 92, 6, e)) +
        `<path d="M108 56A17 17 0 1 0 116 86A14 14 0 0 1 108 56Z" fill="${e}"/>` + `<path d="M72 22Q100 42 128 22" fill="none" stroke="${e}" stroke-width="6"/>` + line('M53 124Q100 131 147 124');
    default: {
      let seeds = '';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) seeds += `<ellipse cx="${24 + x * 24 + (y % 2) * 12}" cy="${56 + y * 18}" rx="2.4" ry="4.4" fill="${ink}"/>`;
      return cut(BODY.setPants, `<path d="M30 168H170V190H30Z" fill="#fff"/><path d="M30 174H170V190H30Z" fill="#7ed08e"/>`, e) +
        cut(BODY.setTop, seeds + `<path d="M40 112H160V130H40Z" fill="#fff"/><path d="M40 117H160V130H40Z" fill="${e}"/>`) + `<path d="M70 22Q100 42 130 22" fill="none" stroke="${e}" stroke-width="7"/>`;
    }
  }
}
// Drawn clothes for the washing line while there are too few photos: [kind, palette colour]
const DRAWN = [['tee', 3], ['dress', 4], ['overall', 6], ['rain', 2], ['knit', 0], ['pj', 5]];
const drawn = ([kind, c]) => `<svg class="garment" viewBox="0 -4 200 222" aria-hidden="true">${garment(kind, PALETTE[c])}</svg>`;

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// Nail & Spa art: slender forms, soft gradients, one light from the left.
const grad = (id, stops) => `<linearGradient id="${id}">${stops.map(([o, c, p = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${p}"/>`).join('')}</linearGradient>`;

const bottleSvg = () => `<svg class="bottle" viewBox="0 0 260 520" role="img" aria-label="Lọ sơn màu đang chọn">
  <defs>${grad('cap', [[0, '#0d0709'], [.18, '#6d5a5c'], [.3, '#1b1012'], [.8, '#0d0709'], [1, '#3a2a2d']])}${grad('glass', [[0, '#fff', .5], [.12, '#fff', .08], [.7, '#000', 0], [1, '#000', .45]])}${grad('sheen', [[0, '#fff', 0], [.5, '#fff', .55], [1, '#fff', 0]])}
  <clipPath id="body"><path d="M58 262Q58 248 74 248H186Q202 248 202 262V476Q202 494 184 494H76Q58 494 58 476Z"/></clipPath></defs>
  <ellipse cx="130" cy="500" rx="112" ry="13" fill="#000" opacity=".35"/>
  <path d="M96 20Q96 12 104 12H156Q164 12 164 20V226H96Z" fill="url(#cap)"/><path d="M96 206H164V211H96Z" fill="#e8d9cf" opacity=".7"/><path d="M104 226H156V250H104Z" fill="#160c0e"/>
  <path d="M46 262Q46 236 72 236H188Q214 236 214 262V480Q214 506 188 506H72Q46 506 46 480Z" fill="#fff" opacity=".16"/>
  <g clip-path="url(#body)"><path class="lacquer" d="M50 240H210V500H50Z"/><path d="M50 240H210V500H50Z" fill="url(#glass)"/><path class="sheen" d="M96 220H138L112 520H70Z" fill="url(#sheen)"/></g>
  <text x="130" y="384" text-anchor="middle" fill="#fff" font-family="Cormorant, serif" font-size="34" font-weight="500">chuse</text></svg>`;

const handSvg = () => {
  const f = [[70, 178, 46], [150, 84, 50], [234, 40, 52], [318, 78, 50], [396, 172, 42]];
  return `<svg class="nails" viewBox="0 0 470 420" role="img" aria-label="Năm móng tay sơn màu đang chọn"><defs>${grad('skin', [[0, '#f3cdb4'], [.45, '#e0a988'], [1, '#9c6250']])}${grad('gloss', [[0, '#fff', .55], [.35, '#fff', .05], [1, '#000', .35]])}</defs>` + f.map(([x, y, w]) => {
    const r = w * .33, nail = `M${x - r} ${y + 84}V${y + 24}C${x - r} ${y - 14} ${x - r * .6} ${y - 32} ${x} ${y - 32}C${x + r * .6} ${y - 32} ${x + r} ${y - 14} ${x + r} ${y + 24}V${y + 84}Q${x} ${y + 104} ${x - r} ${y + 84}Z`;
    return `<path d="M${x - w / 2} 430V${y + 34}Q${x - w / 2} ${y} ${x} ${y}T${x + w / 2} ${y + 34}V430Z" fill="url(#skin)"/><path class="lacquer" d="${nail}"/><path d="${nail}" fill="url(#gloss)"/><path d="M${x - r * .5} ${y + 66}V${y + 20}Q${x - r * .45} ${y - 4} ${x - r * .1} ${y - 14}" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }).join('') + `</svg>`;
};

// name, lacquer, page ground
const POLISH = [['Đỏ rượu', '#a3123a', '#2c0812'], ['Hồng sen', '#d01e62', '#430a25'], ['San hô', '#ee5f45', '#47140f'], ['Sữa dâu', '#eeb0b8', '#4c2530'], ['Tím khoai', '#7647b4', '#221338']];

export { PALETTE, SIZES as SIZE_INFO, duck, basket, DRAWN, drawn, bottleSvg, handSvg, POLISH };
