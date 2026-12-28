/* Het bord: volledig zelf getekende SVG in isometrisch perspectief. */
(function () {
  'use strict';
  const R = window.Rules, NS = 'http://www.w3.org/2000/svg';
  const TX = 84, TY = 49; // halve breedte en hoogte van een veld

  const COLORS = [
    { name: 'Rood', main: '#e80505', dark: '#a80000', light: '#ff8b8b', floor: '#ff6a6a' },
    { name: 'Blauw', main: '#0a50f5', dark: '#0033ad', light: '#1aa7ff', floor: '#12a5ff' },
    { name: 'Groen', main: '#0c7a10', dark: '#045208', light: '#43f531', floor: '#5fe04f' },
    { name: 'Geel', main: '#ffcb05', dark: '#d99a00', light: '#fff95e', floor: '#fffbc4' }
  ];

  const X = (u, v) => (u + v) * TX, Y = (u, v, z = 0) => (u - v) * TY - z;
  const pt = (u, v, z) => X(u, v).toFixed(1) + ',' + Y(u, v, z).toFixed(1);
  const poly = (pts, fill, extra = '') =>
    `<polygon points="${pts.map(p => pt(...p)).join(' ')}" fill="${fill}" ${extra}/>`;
  const ISO = `transform="matrix(${TX} ${TY} ${TX} ${-TY} 0 0)"`; // tekenen in bordcoordinaten
  // Vaste "toevalsgenerator", zodat het bord er bij iedereen gelijk uitziet
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function box(u0, v0, u1, v1, z0, z1, top, left, right) {
    const s = c => `stroke="${c}" stroke-width="1"`;
    return poly([[u0, v0, z0], [u1, v0, z0], [u1, v0, z1], [u0, v0, z1]], left, s(left)) +
      poly([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], right, s(right)) +
      poly([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], top, s(top));
  }
  // Schildje, plat op het veld: rand, vlak en een donkere helft
  function shield(u, v, fill, edge) {
    return `<g transform="translate(${X(u, v).toFixed(1)},${(Y(u, v) - 1).toFixed(1)}) scale(1,.72)">` +
      `<path d="M0,-34q16,9 32,8q3,40 -32,62q-35,-22 -32,-62q16,1 32,-8z" fill="${fill}" stroke="${edge}" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M0,-26q12,6 25,6q0,32 -25,49z" fill="${edge}" opacity=".45"/></g>`;
  }

  /* ---------- grond ---------- */
  const CROSS = [[-1.5, -8.5], [1.5, -8.5], [1.5, -3.5], [3.5, -3.5], [3.5, -1.5], [8.5, -1.5], [8.5, 1.5], [3.5, 1.5],
    [3.5, 3.5], [1.5, 3.5], [1.5, 8.5], [-1.5, 8.5], [-1.5, 3.5], [-3.5, 3.5], [-3.5, 1.5], [-8.5, 1.5], [-8.5, -1.5], [-3.5, -1.5], [-3.5, -3.5], [-1.5, -3.5]];
  const crossPts = z => CROSS.map(([u, v]) => pt(u, v, z)).join(' ');

  const CC = 7, H = 2.45; // midden en halve maat van een kasteel
  const castleCenter = s => R.rot([-CC, -CC], s);

  function ground() {
    let o = '';
    // golven
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - .5) * 4200, y = (rnd() - .5) * 3000, w = 40 + rnd() * 90;
      o += `<path d="M${x},${y}q${w / 2},-18 ${w},0t${w},0" fill="none" stroke="#5fd8ff" stroke-width="7" stroke-linecap="round" opacity="${(.25 + rnd() * .35).toFixed(2)}"/>`;
    }
    // ondiep water rond eiland en kastelen
    const cs = [0, 1, 2, 3].map(castleCenter);
    const base = (c, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => pt(c[0] + a * (H + m), c[1] + b * (H + m), -34)).join(' ');
    for (const [w, col] of [[150, '#19b9ff'], [84, '#3fd3ff']]) {
      o += `<polygon points="${crossPts(-62)}" fill="${col}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/>`;
      cs.forEach(c => { o += `<polygon points="${base(c, .1)}" fill="${col}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/>`; });
    }
    // rotsen
    for (const [x, y, k] of [[-830, -330, 1.3], [-900, -270, .8], [-770, -250, .7], [470, -330, 1], [400, -285, .8], [830, -420, 1.4], [930, -390, 1.2], [-470, 560, 1.2], [-420, 505, .6], [860, 440, 1], [950, 500, .7]])
      o += `<g transform="translate(${x},${y}) scale(${k})"><ellipse cx="0" cy="20" rx="58" ry="16" fill="#2f9cf0" opacity=".6"/><path d="M-46,20q-6,-34 14,-52q22,-16 44,-6q30,14 34,56q-44,16 -92,2z" fill="#56707d"/><path d="M-32,-32q22,-16 44,-6q16,8 24,24q-34,-10 -68,-18z" fill="#8aa5ad"/></g>`;

    // eiland met aarden rand
    for (let z = -62; z <= 0; z += 4)
      o += `<polygon points="${crossPts(z)}" fill="#b45c05" stroke="${z < -50 ? '#8f4300' : '#b45c05'}" stroke-width="34" stroke-linejoin="round"/>`;
    for (let i = 0; i < CROSS.length; i++) {
      const a = CROSS[i], b = CROSS[(i + 1) % CROSS.length];
      const front = b[1] === a[1] ? b[0] > a[0] : b[1] > a[1];
      if (!front) continue;
      const lit = b[1] === a[1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.4);
      for (let k = 0; k < n; k++) {
        const t = (k + .15 + rnd() * .3) / n, t2 = t + (.45 + rnd() * .2) / n, d = 26 + rnd() * 26;
        const p = q => [a[0] + (b[0] - a[0]) * q + (lit ? 0 : .13), a[1] + (b[1] - a[1]) * q - (lit ? .13 : 0)];
        o += poly([[...p(t), -8], [...p(t2), -8], [...p(t2), -d], [...p(t + .1 / n), -d - 6]], lit ? '#d9780c' : '#8f4502', 'stroke-linejoin="round"');
      }
    }
    o += `<polygon points="${crossPts(0)}" fill="#f7e58a" stroke="#f7e58a" stroke-width="32" stroke-linejoin="round"/>`;
    o += `<polygon points="${crossPts(0)}" fill="#a9d41a" stroke="#c4e23c" stroke-width="8" stroke-linejoin="round"/>`;

    // velden
    const tile = (u, v, a, b) => `<rect x="${u - .5}" y="${v - .5}" width="1" height="1" fill="${a}"/><rect x="${u - .37}" y="${v - .37}" width=".74" height=".74" rx=".24" fill="${b}"/>`;
    o += `<g ${ISO}>`;
    for (const [u, v] of R.PATH) {
      const e = (u + v) & 1;
      o += e ? tile(u, v, '#8fae10', '#9dbb16') : tile(u, v, '#a3c410', '#b3d018');
      for (let k = 0; k < 2; k++) o += `<circle cx="${(u + (rnd() - .5) * .7).toFixed(2)}" cy="${(v + (rnd() - .5) * .7).toFixed(2)}" r=".035" fill="#7f9a0a"/>`;
    }
    // gekleurde banen
    COLORS.forEach((c, s) => {
      const cells = [R.cellOf(s, 0)];
      for (let p = 63; p <= 67; p++) cells.push(R.cellOf(s, p));
      cells.forEach(([u, v], i) => {
        o += `<rect x="${u - .505}" y="${v - .505}" width="1.01" height="1.01" fill="${c.main}"/>`;
        if (i % 2) o += `<rect x="${u - .5}" y="${v - .5}" width="1" height="1" fill="${s === 3 ? '#fff' : '#000'}" opacity="${s === 3 ? .22 : .1}"/>`;
      });
    });
    // slotgracht en kroon-eiland
    o += `<rect x="-2.42" y="-2.42" width="4.84" height="4.84" rx="1.5" fill="#a65708"/><rect x="-2.3" y="-2.42" width="4.72" height="4.72" rx="1.45" fill="#38e6ff"/>`;
    o += `<rect x="-2.05" y="-2.1" width="4.1" height="4.1" rx="1.3" fill="none" stroke="#b9fbff" stroke-width=".07" stroke-dasharray="1.2 2.1" stroke-linecap="round"/></g>`;
    o += `<g transform="translate(0,16)"><g ${ISO}><rect x="-1.72" y="-1.72" width="3.44" height="3.44" rx=".6" fill="#a65708"/></g></g>`;
    o += `<clipPath id="isle"><rect x="-1.72" y="-1.72" width="3.44" height="3.44" rx=".6"/></clipPath><g ${ISO}><g clip-path="url(#isle)">`;
    COLORS.forEach((c, s) => {
      const a = R.rot([-2, -2], s), b = R.rot([2, -2], s);
      o += `<polygon points="0,0 ${a} ${b}" fill="${c.light}"/>`;
    });
    o += '</g></g>';
    // bruggetjes naar de kroon
    COLORS.forEach((c, s) => { const [u, v] = R.cellOf(s, 68); o += plank(u, v, s, .98, c.light, c.main, 14); });
    // pijlen, schilden
    COLORS.forEach((c, s) => {
      const [u, v] = R.cellOf(s, R.LAST), ang = -90 * s;
      o += `<g ${ISO}><g transform="translate(${u},${v}) rotate(${ang})"><path d="M-.13,-.36h.26v.32h.2l-.33,.38l-.33,-.38h.2z" fill="${s === 3 ? '#ffd21a' : c.main}" stroke="${s === 3 ? '#ffd21a' : c.main}" stroke-width=".06" stroke-linejoin="round" opacity=".85"/></g></g>`;
      const st = R.cellOf(s, 0);
      o += shield(st[0], st[1], s === 3 ? '#fff3a0' : c.light, s === 3 ? '#e08a00' : c.dark);
      const w = R.cellOf(s, R.SAFE_CELL), x = X(...w), y = Y(...w);
      o += `<g class="safe"><ellipse cx="${x}" cy="${y}" rx="60" ry="35" fill="#dff04a" opacity=".75"/>` + shield(w[0], w[1], '#fdffd6', '#6f8a00') + '</g>';
    });

    // kasteelvloeren en ophaalbruggen
    COLORS.forEach((c, s) => {
      const [cu, cv] = castleCenter(s), sq = (m, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cu + a * (H + m), cv + b * (H + m), z]);
      o += poly(sq(.12, -34), '#f7e9a8', 'stroke="#f7e9a8" stroke-width="40" stroke-linejoin="round"');
      o += poly(sq(0, 0), '#2f3541');
      o += `<g ${ISO}>`;
      for (let i = 0; i < 26; i++) o += `<rect x="${(cu - 2.2 + rnd() * 4).toFixed(2)}" y="${(cv - 2.2 + rnd() * 4).toFixed(2)}" width="${rnd() < .5 ? .42 : .2}" height=".2" rx=".04" fill="${rnd() < .5 ? '#3b4351' : '#262b35'}"/>`;
      o += `<circle cx="${cu}" cy="${cv}" r="1.62" fill="${c.main}"/><circle cx="${cu}" cy="${cv}" r="1.62" fill="none" stroke="${c.dark}" stroke-width=".22" stroke-dasharray=".85 .42" opacity=".55"/><circle cx="${cu}" cy="${cv}" r="1.36" fill="${c.floor}"/></g>`;
      const [bu, bv] = R.rot([-(CC - H + 1.4) / 2, -7], s);
      o += plank(bu, bv, s + 1, CC - H - 1.4, '#d99650', '#9c5c22', 16);
    });
    return o;
  }

  // Loopplank met lengte len; bij even richting loopt hij langs v, anders langs u
  function plank(u, v, dir, len, top, side, h) {
    const alongV = dir % 2 === 0, a = alongV ? .48 : len / 2, b = alongV ? len / 2 : .48;
    let o = `<g>` + box(u - a, v - b, u + a, v + b, -h, 5, top, side, side);
    const n = Math.round(len * 3.2);
    for (let i = 1; i < n; i++) {
      const t = -len / 2 + len * i / n;
      const p = alongV ? [[u - a, v + t, 5], [u + a, v + t, 5]] : [[u + t, v - b, 5], [u + t, v + b, 5]];
      o += `<polyline points="${p.map(q => pt(...q)).join(' ')}" stroke="${side}" stroke-width="4" opacity=".55"/>`;
    }
    return o + '</g>';
  }

  /* ---------- rechtopstaande onderdelen, gesorteerd op diepte ---------- */
  const WALL = 78;
  function props() {
    const list = [], add = (d, html) => list.push({ d, html });
    COLORS.forEach((c, s) => {
      const [cu, cv] = castleCenter(s), gate = R.rot([-CC + H, -7], s), N = 11, w = 2 * H / N, T = .17;
      for (let side = 0; side < 4; side++) for (let i = 0; i < N; i++) {
        const t = -H + w * (i + .5);
        const [du, dv] = [[t, -H], [H, t], [t, H], [-H, t]][side];
        const u = cu + du, v = cv + dv, alongU = side % 2 === 0;
        if (Math.hypot(u - gate[0], v - gate[1]) < .72) continue;
        const a = alongU ? w / 2 : T, b = alongU ? T : w / 2;
        let h = box(u - a, v - b, u + a, v + b, -34, WALL, '#79839a', '#4a505f', '#3a404d');
        // stenen
        for (let k = 0; k < 2; k++) {
          const z = -20 + rnd() * 70, q = (rnd() - .5) * .16;
          h += alongU ? poly([[u + q - .1, v - b, z], [u + q + .1, v - b, z], [u + q + .1, v - b, z + 11], [u + q - .1, v - b, z + 11]], '#5b6373')
            : poly([[u + a, v + q - .1, z], [u + a, v + q + .1, z], [u + a, v + q + .1, z + 11], [u + a, v + q - .1, z + 11]], '#484f5e');
        }
        if (i % 2 === 0) h += box(u - a, v - b, u + a, v + b, WALL, WALL + 24, '#a4aec2', '#717b91', '#59627a');
        // raampje in het midden van de muur
        if (i === 7 && (side === 2 || side === 3)) h += windowOn(u, v, a, b, alongU);
        add(u - v, h);
      }
      addGate(add, gate, s % 2 === 0);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        add(cu + a * H - (cv + b * H) + .35, tower(X(cu + a * H, cv + b * H), Y(cu + a * H, cv + b * H), c));
    });
    add(0, crown());
    return list.sort((a, b) => a.d - b.d);
  }

  function windowOn(u, v, a, b, alongU) {
    const f = (t, z) => alongU ? pt(u + t, v - b, z) : pt(u + a, v + t, z);
    const arch = (r, top, col) => `<path d="M${f(-r, 4)}L${f(-r, top)}Q${f(-r, top + 24)} ${f(0, top + 24)}Q${f(r, top + 24)} ${f(r, top)}L${f(r, 4)}Z" fill="${col}"/>`;
    return arch(.24, 40, '#2a2f3a') + arch(.18, 36, '#8b97b3');
  }

  function addGate(add, [gu, gv], alongV) {
    const f = (t, z) => alongV ? [gu, gv + t, z] : [gu + t, gv, z];
    const post = t => {
      const [u, v] = f(t, 0), [x, y] = [X(u, v), Y(u, v, 128)];
      return box(u - .15, v - .15, u + .15, v + .15, -34, 112, '#c3cfe6', '#93a3c4', '#7283a6') +
        box(u - .2, v - .2, u + .2, v + .2, 112, 122, '#d5dff2', '#a9b8d6', '#8797ba') +
        `<g class="flame" style="transform-origin:${x}px ${y + 6}px"><path d="M${x},${y - 34}q22,24 13,36q-13,12 -26,0q-7,-14 5,-20q8,-6 8,-16z" fill="#ff9d0a"/><path d="M${x},${y - 14}q10,12 6,17q-6,5 -12,0q-3,-9 6,-17z" fill="#ffe34d"/></g>`;
    };
    const P = (t, z) => pt(...f(t, z));
    // geopende poort: boog met opgetrokken hek
    let g = `<path d="M${P(-.6, 78)}L${P(-.6, 104)}Q${P(-.5, 158)} ${P(0, 160)}Q${P(.5, 158)} ${P(.6, 104)}L${P(.6, 78)}Q${P(.42, 128)} ${P(0, 130)}Q${P(-.42, 128)} ${P(-.6, 78)}Z" fill="#9db4e0" stroke="#7d93c2" stroke-width="3"/>`;
    for (let i = -3; i <= 3; i++) {
      const t = i * .13, top = 128 - Math.abs(i) * 5;
      g += `<polyline points="${P(t, top)} ${P(t, 92)}" stroke="#5e6f96" stroke-width="7" stroke-linecap="round"/>`;
    }
    g += `<polyline points="${P(-.45, 106)} ${P(.45, 106)}" stroke="#5e6f96" stroke-width="6"/>`;
    const d = gu - gv, far = alongV ? .62 : -.62;
    add(d - .62, post(far)); add(d + .02, g); add(d + .62, post(-far));
  }

  function tower(x, y, c) {
    const e = (yy, rx, col, st = '') => `<ellipse cx="0" cy="${yy}" rx="${rx}" ry="${rx * .5}" fill="${col}" ${st}/>`;
    let o = `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">`;
    o += e(34, 96, '#f7e9a8') + `<path d="M-80,34a80,40 0 0 0 160,0l-14,-40v-120h-132v120z" fill="url(#tw)"/><path d="M-80,34a80,40 0 0 0 160,0l-14,-40a66,33 0 0 1 -132,0z" fill="#5d6783" opacity=".55"/>`;
    for (const [a, b] of [[-46, -62], [6, -76], [-14, -22], [34, -40], [-52, -14]]) o += `<path d="M${a},${b}v17q12,6 26,6v-17q-14,0 -26,-6z" fill="#8290b0" stroke="#6d7b9c" stroke-width="2"/>`;
    // kraag en kantelen
    o += `<path d="M-84,-150v34a84,42 0 0 0 168,0v-34z" fill="url(#tr)"/>` + e(-150, 84, '#c6d2ec') + e(-148, 64, '#6d7894') + `<path d="M-64,-148a64,32 0 0 0 128,0a64,24 0 0 1 -128,0z" fill="#3e4557"/>`;
    const n = 14, ms = [];
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * Math.PI; ms.push([Math.cos(a) * 74, Math.sin(a) * 37, a]); }
    ms.sort((p, q) => p[1] - q[1]).filter((_, i) => true).forEach(([mx, my, a]) => {
      if (Math.round(a / (2 * Math.PI) * n - .5) % 2) return;
      const wd = 9 + 9 * Math.abs(Math.sin(a));
      o += `<rect x="${(mx - wd).toFixed(1)}" y="${(my - 172).toFixed(1)}" width="${(2 * wd).toFixed(1)}" height="28" rx="3" fill="${my > 0 ? '#a3b2d3' : '#8291b3'}"/><rect x="${(mx - wd).toFixed(1)}" y="${(my - 178).toFixed(1)}" width="${(2 * wd).toFixed(1)}" height="11" rx="4" fill="#d8e2f6"/>`;
    });
    return o + '</g>';
  }

  function crown() {
    const B = (r, z0, r1, z1, t, l, q) => poly([[-r, -r, z0], [r, -r, z0], [r1, -r1, z1], [-r1, -r1, z1]], l) + poly([[r, -r, z0], [r, r, z0], [r1, r1, z1], [r1, -r1, z1]], q) + poly([[-r1, -r1, z1], [r1, -r1, z1], [r1, r1, z1], [-r1, r1, z1]], t);
    let o = B(.72, 0, .72, 18, '#a58bd6', '#8567bd', '#6b4fa3') + B(.62, 18, .42, 74, '#59427f', '#4b3a68', '#382a50') + B(.55, 74, .55, 92, '#b79fe3', '#8f73c6', '#7457ad');
    o += `<g transform="translate(0,-104)"><path d="M-72,-4v16a72,34 0 0 0 144,0v-16z" fill="#a80000"/><ellipse cy="-4" rx="72" ry="34" fill="#e31212"/>
      <g class="crown"><path d="M-54,-14L-62,-92L-30,-56L0,-112L30,-56L62,-92L54,-14z" fill="#c97f00"/><ellipse cy="-16" rx="54" ry="24" fill="#8d1010"/>
      <path d="M-54,-16L-66,-86L-32,-38L0,-84L32,-38L66,-86L54,-16v10a54,24 0 0 1 -108,0z" fill="url(#gold)" stroke="#e39a00" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-54,-8a54,24 0 0 0 108,0" fill="none" stroke="#fff3a0" stroke-width="5"/>
      <g fill="#ffe14d" stroke="#e39a00" stroke-width="2"><circle cx="-66" cy="-90" r="9"/><circle cx="0" cy="-90" r="10"/><circle cx="66" cy="-90" r="9"/><circle cx="0" cy="-116" r="7"/></g>
      <ellipse cy="-12" rx="9" ry="12" fill="#e31212"/><ellipse cx="-34" cy="-18" rx="6" ry="9" fill="#1b7bff"/><ellipse cx="34" cy="-18" rx="6" ry="9" fill="#1b7bff"/></g>
      <path class="twinkle" d="M44,-74l5,14l14,5l-14,5l-5,14l-5,-14l-14,-5l14,-5z" fill="#fff"/></g>`;
    return o;
  }

  // Beker voor plaats 1, 2 of 3: goud, zilver, brons. De voet staat op (0,0).
  const METAL = [['#ffc91f', '#fff0a0', '#c98500', '#6b4300'], ['#c3ccda', '#ffffff', '#8390a6', '#36425a'], ['#d8874a', '#ffc79c', '#97501f', '#4f2407']];
  function trophy(n) {
    const [m, hi, lo, ink] = METAL[n - 1];
    return `<path d="M-46,-6v16a46,20 0 0 0 92,0v-16z" fill="#4b3a68"/><ellipse cy="-6" rx="46" ry="20" fill="#7a62a8"/>
      <path d="M-30,-14v8a30,12 0 0 0 60,0v-8z" fill="${lo}"/><ellipse cy="-14" rx="30" ry="12" fill="${m}"/>
      <path d="M-9,-58h18l5,42q-14,8 -28,0z" fill="${lo}"/><ellipse cy="-56" rx="17" ry="8" fill="${m}"/>
      <g fill="none" stroke="${lo}" stroke-width="11" stroke-linecap="round"><path d="M-48,-142q-34,2 -28,32q6,24 40,28"/><path d="M48,-142q34,2 28,32q-6,24 -40,28"/></g>
      <path d="M-54,-158q0,86 40,102h28q40,-16 40,-102z" fill="${m}" stroke="${lo}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-42,-146q2,58 22,78q-8,-34 -6,-76z" fill="${hi}" opacity=".85"/>
      <ellipse cy="-158" rx="54" ry="17" fill="${lo}"/><ellipse cy="-161" rx="54" ry="17" fill="none" stroke="${hi}" stroke-width="6"/>
      <text y="-84" text-anchor="middle" font-family="Fredoka, 'Trebuchet MS', sans-serif" font-weight="700" font-size="62" fill="${ink}" stroke="${hi}" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${n}</text>`;
  }

  function knight(c, s) {
    const skin = '#ffcfae', trim = s === 3 ? '#e08a00' : c.light;
    return `<ellipse class="shadow" rx="30" ry="15" fill="#000" opacity=".28"/><ellipse class="halo" rx="46" ry="26"/>
    <g class="body"><path d="M-17,-58q-12,26 -9,50q26,10 50,0q2,-26 -8,-50z" fill="${c.dark}"/>
      <rect x="-15" y="-18" width="13" height="19" rx="5" fill="#20232c"/><rect x="3" y="-18" width="13" height="19" rx="5" fill="#20232c"/>
      <path d="M-18,-60h36l4,46q-22,9 -44,0z" fill="${c.main}"/><path d="M-20,-34h41l1,8h-43z" fill="${trim}"/>
      <path d="M17,-54q18,8 12,24l-9,-2q1,-9 -8,-12z" fill="${c.main}" stroke="${c.dark}" stroke-width="2"/>
      <g class="spear"><path d="M25,6V-122" stroke="#5a3416" stroke-width="5" stroke-linecap="round"/><path d="M25,-150l9,24l-9,8l-9,-8z" fill="#e9eef8" stroke="#8f9ab0" stroke-width="2"/></g><circle cx="25" cy="-32" r="7" fill="${skin}"/>
      <g class="arm"><path d="M-17,-54q-15,8 -12,23l9,-1q-1,-9 7,-12z" fill="${c.main}" stroke="${c.dark}" stroke-width="2"/><circle cx="-24" cy="-29" r="6.500" fill="${skin}"/></g>
      <g class="buckler"><path d="M-34,-52q15,2 24,-5q9,7 9,7q2,30 -17,40q-19,-12 -16,-42z" fill="#f4f7ff" stroke="${c.dark}" stroke-width="4" stroke-linejoin="round"/><path d="M-31,-36l14,-9l14,9l-1,9l-13,-8l-13,8z" fill="${s === 3 ? '#f0a000' : c.main}"/></g>
      <circle cy="-78" r="20" fill="${skin}"/><path d="M-26,-66q-6,-42 26,-44q32,2 26,44q-5,6 -11,3q2,-22 -4,-26q-11,-5 -22,0q-6,4 -4,26q-6,3 -11,-3z" fill="#a7b1c2"/><path d="M-26,-66q-6,-42 26,-44q-16,8 -15,47q-6,3 -11,-3z" fill="#c9d2e0"/><path d="M-17,-91q17,-7 34,0" stroke="#737f93" stroke-width="5" fill="none"/>
      <circle cx="-7" cy="-78" r="2.8" fill="#2a1a12"/><circle cx="8" cy="-78" r="2.8" fill="#2a1a12"/><path d="M-5,-69q6,5 11,0" stroke="#a4503a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M-4,-108q-2,-26 24,-22q16,4 14,20q-10,-8 -18,-3q-8,6 -20,5z" fill="${c.main}" stroke="${c.dark}" stroke-width="2.5"/></g>
      <ellipse class="tap" cy="-50" rx="48" ry="80" fill="transparent"/><path class="pick" d="M-13,-196h26v18h15l-28,28l-28,-28h15z" fill="#fff" stroke="#333" stroke-width="5" stroke-linejoin="round"/>`;
  }

  const DEFS = `<defs><linearGradient id="tw"><stop offset="0" stop-color="#a9b7d8"/><stop offset=".5" stop-color="#94a3c6"/><stop offset="1" stop-color="#6f7d9f"/></linearGradient>
    <linearGradient id="tr"><stop offset="0" stop-color="#c3d0ec"/><stop offset=".55" stop-color="#a3b2d3"/><stop offset="1" stop-color="#7c8bae"/></linearGradient>
    <linearGradient id="gold" x2="0" y2="1"><stop offset="0" stop-color="#ffe85a"/><stop offset="1" stop-color="#ffb300"/></linearGradient></defs>`;

  class Board {
    constructor(host, onPick) {
      this.onPick = onPick;
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('role', 'group'); this.svg.setAttribute('aria-label', T('Speelbord'));
      this.svg.innerHTML = DEFS + `<g>${ground()}</g><g class="props"></g>`;
      host.append(this.svg);
      this.layer = this.svg.querySelector('.props');
      this.props = props().map(({ d, html }) => {
        const el = document.createElementNS(NS, 'g'); el.innerHTML = html; this.layer.append(el);
        return { d, el };
      });
      this.pawns = [[], [], [], []];
      this.fit(); addEventListener('resize', () => this.fit());
    }

    // Staand scherm: vul de breedte met het eiland. Liggend: ook de kastelen in beeld.
    fit(wide = this.wide || false) {
      this.wide = wide;
      const w = innerWidth, h = innerHeight;
      const k = w < h ? w / (wide ? 2720 : 1760) : Math.min(w / 2720, h / 2080);
      this.size = w < h || h < 500 ? (wide && w < h ? 1.6 : 1.35) : 1.12; // kleine schermen: grotere ridders
      const vw = w / k, vh = h / k;
      this.svg.setAttribute('viewBox', `${-vw / 2} ${-vh / 2 - (w < h ? 40 : 75)} ${vw} ${vh}`);
      if (this.pawns) this.pawns.flat().forEach(p => this.place(p, p.u, p.v, 0, p.k));
    }

    setPawns(pawns, rank = []) {
      pawns.forEach((ps, s) => {
        while (this.pawns[s].length > ps.length) { const p = this.pawns[s].pop(); p.gone = true; p.el.remove(); }
        while (this.pawns[s].length < ps.length) this.pawns[s].push(this.makePawn(s, this.pawns[s].length));
        ps.forEach((p, i) => { this.pawns[s][i].pos = p; });
      });
      this.clearFx();
      this.layout();
      this.setTrophies(rank);
    }

    // Wie alle ridders binnen heeft, krijgt een beker in het lege kasteel
    setTrophies(rank) {
      this.cups = this.cups || [null, null, null, null];
      this.pawns.forEach((ps, s) => {
        const n = Board.place({ pawns: ps.length ? { [s]: ps.map(p => p.pos) } : {}, rank }, s), old = this.cups[s];
        if ((old ? old.n : 0) === n) return;
        if (old) { old.el.remove(); this.props.splice(this.props.indexOf(old), 1); this.cups[s] = null; }
        if (!n) return;
        const [u, v] = castleCenter(s), el = document.createElementNS(NS, 'g'), d = u - v;
        el.setAttribute('transform', `translate(${X(u, v).toFixed(1)},${(Y(u, v) + 8).toFixed(1)}) scale(1.15)`);
        el.innerHTML = `<g class="cup">${trophy(n)}</g>`;
        let i = this.props.findIndex(q => q.d > d); if (i < 0) i = this.props.length;
        this.layer.insertBefore(el, i < this.props.length ? this.props[i].el : null);
        this.props.splice(i, 0, this.cups[s] = { d, el, n });
      });
    }

    makePawn(s, i) {
      const el = document.createElementNS(NS, 'g');
      el.setAttribute('class', 'pawn'); el.innerHTML = knight(COLORS[s], s);
      const pick = () => el.classList.contains('can') && this.onPick(i);
      el.addEventListener('click', pick);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(); } });
      return { el, s, i, pos: -1, d: 0, isPawn: true };
    }

    spot(s, i, pos) { // [u, v, schaal]
      if (pos === R.BASE) {
        const [cu, cv] = castleCenter(s), n = this.pawns[s].length;
        const o = n === 2 ? [[-.55, .55], [.55, -.55]][i] : [[-.6, -.6], [-.6, .6], [.6, .6], [.6, -.6]][i];
        return [cu + o[0], cv + o[1], 1];
      }
      if (pos === R.CROWN) { const [u, v] = R.rot([-.96 + i * .64, -1.3], s); return [u, v, .72]; }
      return [...R.cellOf(s, pos), 1];
    }

    // Zet alles op zijn plek; staan er meer pionnen op een veld, dan schuiven ze naast elkaar
    layout() {
      const at = {};
      this.pawns.flat().forEach(p => {
        const sp = this.spot(p.s, p.i, p.pos), key = p.pos >= 0 && p.pos !== R.CROWN ? sp[0] + ',' + sp[1] : 'x' + p.s + p.i;
        (at[key] = at[key] || []).push([p, sp]);
      });
      Object.values(at).forEach(l => {
        // tot drie naast elkaar, daarboven in rijen achter elkaar
        const n = l.length, cols = n <= 3 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), k1 = n === 1 ? 0 : n === 2 ? .8 : n < 5 ? .7 : .55;
        l.forEach(([p, [u, v, k]], i) => {
          const c = i % cols - (cols - 1) / 2, w = Math.floor(i / cols) - (rows - 1) / 2, dx = c * (n === 2 ? .42 : .36), dy = w * .42;
          this.pose(p); this.guard(p); this.place(p, u + dx + dy, v + dx - dy, 0, k1 || k);
        });
      });
    }

    // Alleen op een veilig schildveld heeft een ridder een schild vast
    guard(p, on = R.isSafe({ safe: true }, p.s, p.pos) && p.pos >= 0 && p.pos <= R.LAST) { p.el.classList.toggle('guarded', on); }

    // Houding van een ridder: draaien, platdrukken, doorzichtig
    pose(p, { rot = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
      p.el.querySelector('.body').setAttribute('transform', `translate(0,-50) rotate(${rot.toFixed(1)}) translate(0,50) scale(${sx.toFixed(3)},${sy.toFixed(3)})`);
      p.el.style.opacity = alpha === 1 ? '' : alpha;
    }

    place(p, u, v, z = 0, k = 1) {
      if (p.gone) return; // spel is intussen verlaten
      p.u = u; p.v = v; p.k = k; p.d = u - v;
      p.el.setAttribute('transform', `translate(${X(u, v).toFixed(1)},${Y(u, v, z).toFixed(1)}) scale(${(k * this.size).toFixed(3)})`);
      const sh = p.el.querySelector('.shadow'); // schaduw blijft op de grond
      sh.setAttribute('transform', `translate(0,${(z / (k * this.size)).toFixed(1)})`); sh.style.opacity = z > 260 || z < 0 ? 0 : '';
      const next = this.props.find(q => q.d > p.d);
      let ref = next ? next.el : null, prev = ref ? ref.previousSibling : this.layer.lastChild;
      const all = this.pawns.flat();
      while (prev) {
        if (prev !== p.el) {
          const q = all.find(a => a.el === prev);
          if (!q || q.d <= p.d) break;
          ref = prev;
        }
        prev = prev.previousSibling;
      }
      if (p.el.parentNode !== this.layer || (p.el.nextSibling !== ref && ref !== p.el)) this.layer.insertBefore(p.el, ref);
    }

    // Roept fn(0..1) aan gedurende ms; loopt ook af als het tabblad verborgen is
    anim(ms, fn) {
      return new Promise(done => {
        const t0 = performance.now(); let over = false;
        const end = () => { if (over) return; over = true; fn(1); done(); };
        const guard = setTimeout(end, ms + 400);
        const step = now => {
          if (over) return;
          const t = Math.max(0, Math.min(1, (now - t0) / ms));
          if (t >= 1) { clearTimeout(guard); return end(); }
          fn(t); requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }

    tween(p, to, ms, height, spin = 0) {
      const u0 = p.u, v0 = p.v, k0 = p.k, [u1, v1, k1 = 1] = to;
      return this.anim(ms, t => {
        if (spin) this.pose(p, { rot: spin * t });
        this.place(p, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, Math.sin(Math.PI * t) * height, k0 + (k1 - k0) * t);
      });
    }

    addFx(html, before) {
      const el = document.createElementNS(NS, 'g'); el.innerHTML = html; el.setAttribute('pointer-events', 'none');
      if (before && before.parentNode) before.parentNode.insertBefore(el, before); else this.svg.append(el);
      (this.fx = this.fx || []).push(el); return el;
    }
    clearFx() {
      (this.fx || []).forEach(e => e.remove()); this.fx = [];
      this.pawns.flat().forEach(p => p.el.classList.remove('unarmed'));
    }

    /* ---------- slaan: vier manieren ---------- */
    async capture(ev, a, vs, dir, sound) {
      const side = dir[0] + dir[1] > 0 ? 1 : -1, home = v => this.spot(v.s, v.i, R.BASE);
      await [this.fxSpear, this.fxWater, this.fxLaunch, this.fxSquash][ev.fx || 0].call(this, a, vs, side, home, sound);
      vs.forEach(v => { v.pos = R.BASE; });
      this.clearFx();
    }

    // 1. Aan de speer geregen, omhoog getild en naar huis geslingerd
    async fxSpear(a, vs, side, home, sound) {
      const K = this.size, len = 150 + 40 * vs.length, gy = Y(a.u, a.v), hx = X(a.u, a.v), hy = gy - 38 * K;
      a.el.classList.add('unarmed');
      const shaft = this.addFx(`<path d="M-45,0H${len - 25}" stroke="#5a3416" stroke-width="7" stroke-linecap="round"/>`, vs[0].el);
      const tip = this.addFx(`<path d="M${len - 45},0H${len - 25}" stroke="#5a3416" stroke-width="7"/><path d="M${len + 8},0l-28,-11l-9,11l9,11z" fill="#e9eef8" stroke="#8f9ab0" stroke-width="2"/>`);
      const from = vs.map(v => [v.u, v.v]);
      const set = (ang, slide, q, wob) => {
        const rad = ang * Math.PI / 180, tr = `translate(${hx},${hy}) scale(${side * K},${K}) rotate(${-ang}) translate(${slide},0)`;
        shaft.setAttribute('transform', tr); tip.setAttribute('transform', tr);
        vs.forEach((v, i) => {
          const D = (80 + 40 * i) * K, du = side * D * Math.cos(rad) / (2 * TX), z = D * Math.sin(rad) - 2 * K;
          this.pose(v, { rot: wob * (i % 2 ? -1 : 1) - side * ang * .3 });
          this.place(v, from[i][0] + (a.u + du - from[i][0]) * q, from[i][1] + (a.v + du - from[i][1]) * q, Math.max(0, z * q), v.k);
        });
      };
      sound('stab'); // de klap valt samen met het raken
      await this.anim(170, t => set(0, -70 * (1 - t), t * t, 0));
      await this.anim(380, t => set(52 * t, 0, 1, Math.sin(t * 20) * 8));
      await this.anim(650, t => set(52 + Math.sin(t * 16) * 3, 0, 1, Math.sin(t * 34) * 16));
      sound('moan');
      this.anim(160, t => { const tr = `translate(${hx},${hy}) scale(${side * K},${K}) rotate(${-52 + 45 * t})`; shaft.setAttribute('transform', tr); tip.setAttribute('transform', tr); });
      await Promise.all(vs.map(v => this.fly(v, home(v), 750, 330, 720 * side))); sound('thud');
    }

    // Boog vanaf de huidige hoogte
    fly(v, to, ms, height, spin, zEnd = 0) {
      const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(v.el.getAttribute('transform')), z0 = Y(v.u, v.v) - m[2], u0 = v.u, v0 = v.v, k0 = v.k, k1 = to[2] || 1;
      return this.anim(ms, t => {
        this.pose(v, { rot: spin * t });
        this.place(v, u0 + (to[0] - u0) * t, v0 + (to[1] - v0) * t, z0 + (zEnd - z0) * t + Math.sin(Math.PI * t) * height, k0 + (k1 - k0) * t);
      });
    }

    // 2. Met een trap het water in
    async fxWater(a, vs, side, home, sound) {
      const spots = [[-5, 2.8], [-2.8, 5], [-2.8, -5], [5, 2.8], [-9.6, 0], [0, -9.6], [9.6, 0], [0, 9.6], [-1.85, -1.85], [1.85, 1.85], [1.85, -1.85]];
      const w = spots.map(q => [Math.hypot(q[0] - a.u, q[1] - a.v), q]).sort((p, q) => p[0] - q[0])[0][1], deep = Math.hypot(...w) < 3 ? 0 : -40;
      await this.anim(220, t => this.pose(a, { rot: -22 * side * t }));
      sound('kick');
      const boot = this.addFx(`<path d="M0,0L62,-6" stroke="#20232c" stroke-width="15" stroke-linecap="round"/><path d="M62,-22v28" stroke="#20232c" stroke-width="15" stroke-linecap="round"/>`);
      boot.setAttribute('transform', `translate(${X(a.u, a.v)},${Y(a.u, a.v) - 22 * this.size}) scale(${side * this.size},${this.size})`);
      this.pose(a, { rot: -30 * side });
      setTimeout(() => { boot.remove(); if (!a.gone) this.pose(a); }, 260);
      await Promise.all(vs.map((v, i) => this.fly(v, [w[0] + i * .25, w[1] + i * .25, .8], 750, 280, 560 * side, deep)));
      vs.forEach(v => this.pose(v, { alpha: 0 })); sound('splash');
      const cx = X(...w), cy = Y(...w) - deep, drops = Array.from({ length: 16 }, (_, i) => [(i / 15 - .5) * 230 + (Math.random() - .5) * 40, 90 + Math.random() * 130, 5 + Math.random() * 9]);
      const el = this.addFx('');
      await this.anim(750, t => {
        let h = '';
        for (const q of [0, .22, .44]) { const s = Math.max(0, t - q) / (1 - q); if (s > 0) h += `<ellipse cx="${cx}" cy="${cy}" rx="${20 + 110 * s}" ry="${10 + 50 * s}" fill="none" stroke="#fff" stroke-width="8" opacity="${1 - s}"/>`; }
        for (const [dx, up, rr] of drops) h += `<circle cx="${cx + dx * t}" cy="${cy - up * 4 * t * (1 - t)}" r="${rr}" fill="${rr > 9 ? '#fff' : '#a9efff'}" opacity="${1 - t * t}"/>`;
        el.innerHTML = h;
      });
      vs.forEach(v => { v.k = 1; });
      await this.drop(vs, home, 260, 260); sound('moan');
    }

    // Uit de lucht op de eigen plek in het kasteel vallen
    async drop(vs, home, z, ms) {
      await this.anim(ms, t => vs.forEach(v => { const h = home(v); this.pose(v); this.place(v, h[0], h[1], z * (1 - t * t), h[2]); }));
      await this.anim(220, t => vs.forEach(v => { const q = Math.sin(Math.PI * t) * .4; this.pose(v, { sx: 1 + q, sy: 1 - q }); }));
    }

    // 3. Met een dreun de lucht in, en even later weer omlaag
    async fxLaunch(a, vs, side, home, sound) {
      await this.anim(260, t => this.pose(a, { sx: 1 + .2 * t, sy: 1 - .3 * t }));
      sound('launch');
      const at = vs.map(v => [v.u, v.v]);
      this.tween(a, [a.u, a.v, a.k], 420, 90); this.pose(a);
      await this.anim(700, t => vs.forEach((v, i) => { this.pose(v, { rot: 900 * t * side }); this.place(v, at[i][0], at[i][1], 2300 * t * t, v.k); }));
      await this.anim(280, () => {}); sound('fall');
      await this.drop(vs, home, 1700, 480); sound('thud');
    }

    // 4. Platgesprongen en als een blaadje naar huis dwarrelen
    async fxSquash(a, vs, side, home, sound) {
      const u0 = a.u, v0 = a.v, [tu, tv] = [vs[0].u, vs[0].v]; let flat = false;
      await this.anim(480, t => {
        this.place(a, u0 + (tu - u0) * t + .01, v0 + (tv - v0) * t - .01, Math.sin(Math.PI * t) * 190 + 6 * t, a.k);
        if (t > .88) { const q = (t - .88) / .12; vs.forEach(v => this.pose(v, { sx: 1 + .8 * q, sy: 1 - .86 * q })); if (!flat) { flat = true; sound('squash'); } }
      });
      await this.anim(300, t => this.pose(a, { sx: 1 + Math.sin(t * 9) * .08, sy: 1 - Math.sin(t * 9) * .08 })); this.pose(a);
      const at = vs.map(v => [v.u, v.v]);
      await this.anim(1250, t => vs.forEach((v, i) => {
        const h = home(v), sway = Math.sin(t * 13 + i);
        this.pose(v, { sx: 1.8, sy: .14, rot: sway * 26 });
        this.place(v, at[i][0] + (h[0] - at[i][0]) * t + sway * .35 * (1 - t), at[i][1] + (h[1] - at[i][1]) * t + sway * .35 * (1 - t), Math.sin(Math.PI * t) * 260, 1);
      }));
      sound('pop');
      await this.anim(260, t => vs.forEach(v => { const q = Math.sin(Math.PI * t) * .25; this.pose(v, { sx: 1.8 - .8 * t, sy: .14 + .86 * t + q }); }));
      sound('moan');
    }

    async animateMove(ev, sound) {
      const p = this.pawns[ev.seat][ev.pawn], vs = ev.hits.map(([s, i]) => this.pawns[s][i]);
      this.guard(p, false);
      const end = R.cellOf(ev.seat, Math.min(ev.to, 68)), prev = ev.from === R.BASE ? R.rot([-2, -7], ev.seat) : R.cellOf(ev.seat, ev.to - 1);
      const dir = [end[0] - prev[0], end[1] - prev[1]];
      // bij slaan blijft de aanvaller net voor zijn slachtoffer staan
      const spot = q => { const s = this.spot(p.s, p.i, q); return vs.length && q === ev.to ? [s[0] - dir[0] * .5, s[1] - dir[1] * .5, 1] : s; };
      if (ev.from === R.BASE) {
        sound('horn');
        await this.tween(p, [...R.rot([-CC + H - .5, -7], ev.seat)], 260, 20);
        await this.tween(p, [...R.rot([-2.6, -7], ev.seat)], 230, 14);
        await this.tween(p, spot(0), 230, 24); sound();
      } else for (let q = ev.from + 1; q <= ev.to; q++) { await this.tween(p, spot(q), 190, 34); sound(); }
      p.pos = ev.to;
      if (vs.length) await this.capture(ev, p, vs, dir, sound);
      this.layout();
    }

    setMovable(seat, list) {
      // Elke ridder op een speelbaar veld is te kiezen, ook alle ridders in het kasteel
      const spots = list.map(i => this.pawns[seat][i].pos);
      // Op een staand scherm vallen het rode en groene kasteel buiten beeld: dan even uitzoomen
      this.fit(spots.includes(R.BASE) && seat % 2 === 0);
      this.pawns.flat().forEach(p => {
        const on = p.s === seat && spots.includes(p.pos);
        p.el.classList.toggle('can', on);
        if (on) { p.el.setAttribute('tabindex', '0'); p.el.setAttribute('role', 'button'); p.el.setAttribute('aria-label', T('Ridder {n} verzetten', { n: p.i + 1 })); }
        else ['tabindex', 'role', 'aria-label'].forEach(a => p.el.removeAttribute(a));
      });
    }
  }
  // Hoe lang duurt een gebeurtenis op het scherm? De spelleider wacht daarop.
  Board.duration = ev => ev.type === 'roll' ? (ev.none ? 1680 : 1330) : ev.type === 'move'
    ? (ev.from === R.BASE ? 720 : (ev.to - ev.from) * 200) + (ev.hits.length ? [2250, 2550, 2350, 2700][ev.fx || 0] : 0) + 150 : 300;
  // Plaats 1, 2 of 3 voor wie echt klaar is; anders 0
  Board.place = (g, s) => {
    const i = g.rank.indexOf(s), ps = g.pawns[s];
    return i >= 0 && i < 3 && ps && ps.length && ps.every(p => p === R.CROWN) ? i + 1 : 0;
  };
  // Losse plaatjes voor de speluitleg en de vakjes van de spelers
  const pic = (box, html) => `<svg viewBox="${box}" aria-hidden="true">${html}</svg>`;
  Board.pics = {
    cups: [1, 2, 3].map(n => pic('-86 -184 172 216', trophy(n))),
    crown: pic('-85 -232 170 170', crown()),
    knight: pic('-75 -152 150 165', `<g class="pawn">${knight(COLORS[0], 0)}</g>`),
    enemy: pic('-75 -150 150 165', `<g class="pawn" transform="translate(6,-10) rotate(62 0 -50)">${knight(COLORS[1], 1)}</g>`),
    shield: pic('-46 -44 92 92', `<g transform="scale(1,1.39)">${shield(0, 0, '#fdffd6', '#6f8a00')}</g>`)
  };
  Board.COLORS = COLORS;
  window.Board = Board;
})();
