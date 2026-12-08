// TokenFall: the full-screen map of the lobby, opened with E at the map board (lobby-village.js vLobbyMap). A hand-illustrated isometric park map:
// the square grassy island with layered cliffs floating in a soft sea, the roads and paths, the tiled plaza with its fountain, the river and its arched bridge,
// the station and the Bengaluru Express, Token Brew, the homes, the pond, Spot Shot, the stage, the Prompt Lab, and the two gates (Airport west, Pune east):
// stone archways holding swirling portals. Beyond each way out a card with a little preview says where it leads. White badges with drawn pictograms mark
// what is where, the legend explains them, a pin shows you. Everything stands where the lobby builds it: positions are read, when the map is first drawn,
// from lobby-village.js's constants (V_HOMES, V_ROADS, V_PATHS, V_POND...), station.js's STATION, arch-bridge.js's ARCH and the live registries
// (PORTALS, INTER, COL, the Spot Shot stall, the train), so a moved landmark moves on the map too.
// Drawn once as one inline SVG; M opens it from anywhere (ui.js), and M, E, Esc or a click closes it. In the lobby a click on a place runs you there, and a
// click on a card makes the trip: the airport and Pune through their portal, the Bengaluru Express all the way to the office (goCard). Classic script: shares one global scope with the other js/game files.
(() => {
  const S = 6, OX = 660, OY = 383;                               // map units (world metres) to SVG px, and where the plaza's centre lands: the island's body (lawn and cliff, OY - 322 to OY + 356) sits in the middle of the 800 px height
  const iso = (x, z, y = 0) => [OX + (x - z) * .866 * S, OY + (x + z) * .5 * S - y * S];
  const f1 = (v) => +v.toFixed(1);
  const pt = (p) => f1(p[0]) + ',' + f1(p[1]);
  const poly = (ps, fill, extra = '') => `<polygon points="${ps.map(pt).join(' ')}" fill="${fill}" ${extra}/>`;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f)))); return `rgb(${c})`; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // a smooth (Catmull-Rom) curve through screen points
  const smooth = (P, closed) => {
    const n = P.length, g = (i) => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
    let d = 'M' + pt(P[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
    }
    return d + (closed ? 'Z' : '');
  };
  const wpath = (W, y = 0) => smooth(W.map((p) => iso(p[0], p[1], y)), false);
  // boxes: the top and the two faces that look at the viewer (east = +x, south = +z)
  const fS = (z, xa, xb, ya, yb) => [iso(xa, z, ya), iso(xb, z, ya), iso(xb, z, yb), iso(xa, z, yb)];
  const fE = (x, za, zb, ya, yb) => [iso(x, za, ya), iso(x, zb, ya), iso(x, zb, yb), iso(x, za, yb)];
  const box = (x0, z0, x1, z1, h, col, top, y0 = 0, line = true) => {
    const st = line ? 'stroke="rgba(40,30,20,.35)" stroke-width="1" stroke-linejoin="round"' : '';
    return poly(fE(x1, z0, z1, y0, h), shade(col, .8), st) + poly(fS(z1, x0, x1, y0, h), shade(col, .62), st) +
      poly([iso(x0, z0, h), iso(x1, z0, h), iso(x1, z1, h), iso(x0, z1, h)], top || shade(col, 1.1), st);
  };
  const ell = (x, z, rx, rz, fill, extra = '', y = 0) => { const [cx, cy] = iso(x, z, y); return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx * S * 1.22)}" ry="${f1(rz * S * .7)}" fill="${fill}" ${extra}/>`; };
  const shadowAt = (x, z, r) => ell(x + .6, z + .6, r, r, 'rgba(30,60,10,.22)');

  // ---------- sprites: everything that stands up, painted back to front ----------
  const SP = []; const add = (d, s) => SP.push({ d, s });
  const roundTree = (x, z, k = 1, c = ['#2f7d32', '#3f9a3a', '#5cb848', '#8bd35e']) => { const [cx, cy] = iso(x, z);
    return shadowAt(x, z, 1.8 * k) + `<path d="M${f1(cx - 1.6)} ${f1(cy)}l.6 ${f1(-12 * k)}h2l.6 ${f1(12 * k)}z" fill="#7a4e2a"/>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy - 19 * k)}" r="${f1(11 * k)}" fill="${c[0]}"/><circle cx="${f1(cx - 4 * k)}" cy="${f1(cy - 22 * k)}" r="${f1(8 * k)}" fill="${c[1]}"/>` +
      `<circle cx="${f1(cx + 4 * k)}" cy="${f1(cy - 24 * k)}" r="${f1(6.5 * k)}" fill="${c[2]}"/><circle cx="${f1(cx - 3 * k)}" cy="${f1(cy - 27 * k)}" r="${f1(3.5 * k)}" fill="${c[3]}"/>`; };
  const bush = (x, z, k = 1, flower) => { const [cx, cy] = iso(x, z);
    let s = `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(9 * k)}" ry="${f1(3.5 * k)}" fill="rgba(30,60,10,.2)"/><circle cx="${f1(cx - 4 * k)}" cy="${f1(cy - 4 * k)}" r="${f1(5 * k)}" fill="#3d9a3a"/><circle cx="${f1(cx + 4 * k)}" cy="${f1(cy - 4 * k)}" r="${f1(5 * k)}" fill="#3d9a3a"/><circle cx="${f1(cx)}" cy="${f1(cy - 7 * k)}" r="${f1(5.5 * k)}" fill="#5cb848"/>`;
    if (flower) for (const [dx, dy] of [[-4, -6], [2, -10], [5, -5], [-1, -3]]) s += `<circle cx="${f1(cx + dx * k)}" cy="${f1(cy + dy * k)}" r="${f1(1.5 * k)}" fill="${flower}"/>`;
    return s; };
  const lamp = (x, z) => { const [cx, cy] = iso(x, z); return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="4" ry="2" fill="rgba(0,0,0,.2)"/><rect x="${f1(cx - 1)}" y="${f1(cy - 24)}" width="2" height="24" fill="#3b3f4a"/><circle cx="${f1(cx)}" cy="${f1(cy - 26)}" r="3.6" fill="#fff4b8" stroke="#3b3f4a" stroke-width="1.2"/><circle cx="${f1(cx)}" cy="${f1(cy - 26)}" r="7" fill="#fff4b8" opacity=".35"/>`; };
  const bench = (x, z, alongX = true) => alongX ? box(x - 1.2, z - .3, x + 1.2, z + .3, .7, '#a5693a') + box(x - 1.2, z - .45, x + 1.2, z - .3, 1.4, '#8a5530') : box(x - .3, z - 1.2, x + .3, z + 1.2, .7, '#a5693a') + box(x - .45, z - 1.2, x - .3, z + 1.2, 1.4, '#8a5530');
  const person = (x, z, col, skin = '#f2c9a0') => { const [cx, cy] = iso(x, z); return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="3.5" ry="1.6" fill="rgba(0,0,0,.25)"/><rect x="${f1(cx - 2.6)}" y="${f1(cy - 9)}" width="5.2" height="8" rx="2.4" fill="${col}"/><circle cx="${f1(cx)}" cy="${f1(cy - 11.5)}" r="2.6" fill="${skin}"/>`; };
  const umbrella = (x, z, col, stripe = '#fff') => { const [cx, cy] = iso(x, z);
    return ell(x, z, .6, .6, '#b07a4a', '', .8) + `<rect x="${f1(cx - .8)}" y="${f1(cy - 16)}" width="1.6" height="16" fill="#5a4636"/>` +
      `<path d="M${f1(cx - 10)} ${f1(cy - 11)}Q${f1(cx)} ${f1(cy - 25)} ${f1(cx + 10)} ${f1(cy - 11)}Z" fill="${col}" stroke="rgba(40,30,20,.3)" stroke-width="1"/><path d="M${f1(cx - 3.4)} ${f1(cy - 12.5)}Q${f1(cx)} ${f1(cy - 25)} ${f1(cx + 3.4)} ${f1(cy - 12.5)}Z" fill="${stripe}"/>`; };
  // a cottage: walls, a pitched roof (ridge along x), door, windows, chimney
  const cottage = (x0, z0, x1, z1, wall, roof, h = 3.2, rh = 2.6) => {
    const zm = (z0 + z1) / 2, o = .5;
    let s = shadowAt((x0 + x1) / 2 + 1, (z0 + z1) / 2 + 1, 4) + box(x0, z0, x1, z1, h, wall);
    s += poly(fS(z1, x0 + .7, x0 + 1.9, 0, 2.2), '#7a4a2a') + poly(fS(z1, x0 + 2.6, x0 + 4, 1, 2.3), '#bfe4f5', 'stroke="#fff" stroke-width="1.2"');
    if (x1 - x0 > 5.5) s += poly(fS(z1, x1 - 1.9, x1 - .6, 1, 2.3), '#bfe4f5', 'stroke="#fff" stroke-width="1.2"');
    s += poly(fE(x1, zm - .7, zm + .7, 1, 2.2), '#bfe4f5', 'stroke="#fff" stroke-width="1.2"');
    s += box(x0 + 1, z0 + .6, x0 + 1.9, z0 + 1.5, h + rh + 1.2, '#a8553a', '#5a2f22');
    s += poly([iso(x1 + o, z0 - o, h), iso(x1 + o, z1 + o, h), iso(x1 + o, zm, h + rh)], shade(wall, .9), 'stroke="rgba(40,30,20,.35)" stroke-width="1"');
    s += poly([iso(x0 - o, z1 + o, h - .2), iso(x1 + o, z1 + o, h - .2), iso(x1 + o, zm, h + rh), iso(x0 - o, zm, h + rh)], roof, 'stroke="rgba(40,30,20,.4)" stroke-width="1"');
    for (let i = 1; i < 4; i++) { const t = i / 4; s += `<path d="M${pt(iso(x0 - o, z1 + o - t * (z1 + o - zm), h - .2 + t * (rh + .2)))}L${pt(iso(x1 + o, z1 + o - t * (z1 + o - zm), h - .2 + t * (rh + .2)))}" stroke="${shade(roof.startsWith('#') ? roof : '#c0503a', .8)}" stroke-width="1.2"/>`; }
    s += `<path d="M${pt(iso(x0 - o, zm, h + rh))}L${pt(iso(x1 + o, zm, h + rh))}" stroke="${shade(roof, .7)}" stroke-width="2.4" stroke-linecap="round"/>`;
    return s;
  };
  // a ring of points standing upright: in the plane x = const ('x') or z = const ('z')
  const upright = (x, z, cy, r, axis, n = 28) => { const P = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, u = Math.cos(t) * r, v = cy + Math.sin(t) * r * 1.05; P.push(axis === 'x' ? iso(x, z + u, v) : iso(x + u, z, v)); } return P; };
  // a gate: two stone pillars either side of the road and an arch over it, holding a swirling portal; axis 'x' when the road runs along x.
  // Sized like the lobby's own gate (buildings.js gate): posts 4.1 m apart across the 5.2 m road, the beam about 4.6 m up, the portal's pad 3 m across
  const GATE = { u: 2.35, h: 4.6, r: 1.75, cy: 2.3 };
  const gate = (x, z, axis, col, id) => {
    const { u: P, h: H, r: R, cy: CY } = GATE, at = (u, y) => axis === 'x' ? iso(x, z + u, y) : iso(x + u, z, y);
    const pil = (u) => axis === 'x' ? box(x - .45, z + u - .45, x + .45, z + u + .45, H, '#c9c3b6', '#e6e1d6') + box(x - .65, z + u - .65, x + .65, z + u + .65, .45, '#a59f92') + box(x - .58, z + u - .58, x + .58, z + u + .58, H + .35, '#b5ae9f', '#ece7dc', H)
      : box(x + u - .45, z - .45, x + u + .45, z + .45, H, '#c9c3b6', '#e6e1d6') + box(x + u - .65, z - .65, x + u + .65, z + .65, .45, '#a59f92') + box(x + u - .58, z - .58, x + u + .58, z + .58, H + .35, '#b5ae9f', '#ece7dc', H);
    const arch = []; for (let i = 0; i <= 16; i++) { const u = -(P + .3) + i / 16 * 2 * (P + .3); arch.push(at(u, H + .3 + .9 * (1 - (u / (P + .3)) ** 2))); }
    const ad = smooth(arch, false), ring = upright(x, z, CY, R, axis), mid = upright(x, z, CY, R * .7, axis), inner = upright(x, z, CY, R * .4, axis), c = at(0, CY);
    let s = ell(x, z, 3.4, 3.4, col, 'class="wm-glow" opacity=".35"') + ell(x, z, 1.5, 1.5, '#fff', 'opacity=".5"');
    s += pil(-P);
    s += `<path d="${smooth(ring, true)}" fill="url(#pg-${id})" class="wm-glow"/>`;
    s += `<path d="${smooth(mid, true)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 5" stroke-linecap="round" class="wm-swirl" opacity=".9"/>`;
    s += `<path d="${smooth(inner, true)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4" stroke-linecap="round" class="wm-swirl r" opacity=".85"/>`;
    s += `<path d="${smooth(ring, true)}" fill="none" stroke="${col}" stroke-width="3.5"/><path d="${smooth(ring, true)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>`;
    s += `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="2.2" fill="#fff" class="wm-spark"/>`;
    for (let i = 0; i < 5; i++) { const a = i * 1.3, p = at(Math.cos(a) * R * 1.3, CY + Math.sin(a) * R * 1.35); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${1.1 + (i % 2) * .8}" fill="${col}" class="wm-spark" style="animation-delay:${(i * .37).toFixed(2)}s"/>`; }
    s += pil(P);
    s += `<path d="${ad}" fill="none" stroke="#8d8676" stroke-width="9" stroke-linecap="round"/><path d="${ad}" fill="none" stroke="#d8d2c4" stroke-width="6" stroke-linecap="round"/><path d="${ad}" fill="none" stroke="#efeadf" stroke-width="2" stroke-linecap="round" transform="translate(0,-1.8)"/>`;
    const k = at(0, H + 1.25); s += `<rect x="${f1(k[0] - 5)}" y="${f1(k[1] - 5)}" width="10" height="9" rx="2.5" fill="${col}" stroke="#fff" stroke-width="1.6"/>`;
    return s;
  };
  // glyphs: black pictograms on the white badges (and the legend)
  const G = {
    train: '<path d="M3 17V9h3V6h5v3h6l4 3v5z"/><circle cx="7" cy="19" r="2.2"/><circle cx="13" cy="19" r="2.2"/><circle cx="18.5" cy="19" r="1.6"/><path fill="#fff" d="M7 10.5h3v2.5H7z"/>',
    hq: '<path d="M4 21V5l8-3v19zM13 21V8h7v13z"/><path fill="#fff" d="M6 6.5h1.7v1.7H6zM9 6.5h1.7v1.7H9zM6 10.5h1.7v1.7H6zM9 10.5h1.7v1.7H9zM6 14.5h1.7v1.7H6zM9 14.5h1.7v1.7H9zM15 10.5h1.7v1.7H15zM15 14.5h1.7v1.7H15zM17.6 10.5h1v1.7h-1zM17.6 14.5h1v1.7h-1z"/>',
    fountain: '<path d="M2.5 15h19l-2 5.5h-15z"/><path d="M11 15V9.5h2V15z"/><path d="M6.5 9h11l-1.8 2.2H8.3z"/><path d="M12 2.5C9 4 8 5.5 7.6 7.5M12 2.5c3 1.5 4 3 4.4 5" fill="none" stroke="#222" stroke-width="1.7" stroke-linecap="round"/>',
    cup: '<path d="M4 9h13v4.5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10.5h1.2a2.6 2.6 0 0 1 0 5.2H16.4" fill="none" stroke="#222" stroke-width="2"/><path d="M8.5 2.5c-1.2 1.5 1.2 2.2 0 4M12.5 2.5c-1.2 1.5 1.2 2.2 0 4" fill="none" stroke="#222" stroke-width="1.6" stroke-linecap="round"/><rect x="3" y="20.3" width="15" height="1.8" rx=".9"/>',
    target: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="#222" stroke-width="2.2"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="#222" stroke-width="2.2"/><circle cx="12" cy="12" r="2"/>',
    trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0z"/><path d="M7 5H4v2a3.2 3.2 0 0 0 3.2 3.2M17 5h3v2a3.2 3.2 0 0 1-3.2 3.2" fill="none" stroke="#222" stroke-width="1.8"/><path d="M11 13.5h2v4h-2zM7.5 18h9v3.2h-9z"/>',
    home: '<path d="M12 2.8l9.5 8.4h-2.8v10H5.3v-10H2.5z"/><path fill="#fff" d="M10 14.5h4v6.7h-4z"/>',
    duck: '<circle cx="8" cy="7" r="3.6"/><path d="M1.6 7.6l3.2-1.4v2.8z"/><path d="M4.5 13.5c0-2 2-3.3 4-3.3h3c3 0 5.5-1 8.5-3.3 1.2 6.5-3 13-9.5 13-4 0-6-3-6-6.4z"/><circle cx="7" cy="6.2" r="1" fill="#fff"/>',
    portal: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="#222" stroke-width="2.2"/><path d="M12 5.8a6.2 6.2 0 0 1 6.2 6.2 4 4 0 0 1-4 4 2.6 2.6 0 0 1-2.6-2.6 1.3 1.3 0 0 1 1.3-1.3" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round"/>',
    board: '<path d="M2.5 3.5h19v12h-19z"/><path d="M6 17h2v5H6zM16 17h2v5h-2z"/><path fill="#fff" d="M5 12h3v1.8H5zM9.5 9h3v4.8h-3zM14 6h3v7.8h-3z"/>',
    food: '<path d="M2.5 11h19a9.5 8 0 0 1-19 0z"/><path d="M6 20.5h12" stroke="#222" stroke-width="2" stroke-linecap="round"/><path d="M8 3c-1.2 1.6 1.2 2.4 0 4.2M12 2c-1.2 1.6 1.2 2.4 0 4.2M16 3c-1.2 1.6 1.2 2.4 0 4.2" fill="none" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>',
    lab: '<path d="M9 2.5h6v2h-1v5l6 10a1.6 1.6 0 0 1-1.4 2.4H5.4A1.6 1.6 0 0 1 4 19.5l6-10v-5H9z"/><path fill="#fff" d="M7.6 15.5h8.8l2 3.6H5.6z"/>',
    bot: '<rect x="4" y="6" width="16" height="12" rx="5"/><path d="M12 6V2.5" stroke="#222" stroke-width="2"/><circle cx="12" cy="2.5" r="1.8"/><rect x="6.5" y="9.5" width="11" height="5" rx="2.5" fill="#fff"/><circle cx="9.5" cy="12" r="1.3"/><circle cx="14.5" cy="12" r="1.3"/><path d="M7 18.5h10v3H7z"/>',
    pin: '<path d="M12 22s-7-7.4-7-12.4a7 7 0 0 1 14 0C19 14.6 12 22 12 22z" fill="#e8322a"/><circle cx="12" cy="9.5" r="2.8" fill="#fff"/>',
  };
  const badge = (x, z, y, g) => { const [cx, cy] = iso(x, z, y);
    return `<g transform="translate(${f1(cx)},${f1(cy)})"><ellipse cx="0" cy="1" rx="6" ry="2.4" fill="rgba(0,0,0,.25)"/><path d="M-6 -16L0 0L6 -16z" fill="#fff" stroke="#2b2b33" stroke-width="2" stroke-linejoin="round"/>` +
      `<circle cy="-32" r="17.5" fill="#fff" stroke="#2b2b33" stroke-width="2.2"/><path d="M-5.5 -16.5h11" stroke="#fff" stroke-width="3"/><use xlink:href="#g-${g}" x="-11.5" y="-43.5" width="23" height="23"/></g>`; };
  const pill = (x, z, y, text, col) => { const [cx, cy] = iso(x, z, y); const w = text.length * 9 + 30;
    return `<g><rect x="${f1(cx - w / 2)}" y="${f1(cy - 14)}" width="${f1(w)}" height="28" rx="14" fill="${col}" stroke="#fff" stroke-width="3"/><path d="M${f1(cx - 6)} ${f1(cy + 15)}L${f1(cx)} ${f1(cy + 22)}L${f1(cx + 6)} ${f1(cy + 15)}z" fill="#fff"/>` +
      `<text x="${f1(cx)}" y="${f1(cy + 6)}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" letter-spacing=".3">${text}</text></g>`; };
  const name = (x, z, y, text, size = 13) => { const [cx, cy] = iso(x, z, y); return `<text x="${f1(cx)}" y="${f1(cy)}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#2f3b22" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${text}</text>`; };

  // ---------- the cards beyond the ways out, each with a little illustrated preview ----------
  const pvPlane = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="70" fill="#9fd8f5"/><circle cx="${x + w - 30}" cy="${y + 20}" r="11" fill="#ffe27a"/>` +
    `<g fill="#fff"><ellipse cx="${x + 40}" cy="${y + 52}" rx="26" ry="9"/><ellipse cx="${x + 58}" cy="${y + 46}" rx="16" ry="10"/><ellipse cx="${x + w - 60}" cy="${y + 58}" rx="30" ry="8"/></g>` +
    `<path d="M${x + 10} ${y + 62}Q${x + 80} ${y + 30} ${x + 130} ${y + 30}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>` +
    `<g transform="translate(${x + 140},${y + 28}) rotate(-12)"><path d="M-20 0h34a6 4 0 0 1 0 8h-34z" fill="#fff" stroke="#3b4a5a" stroke-width="1.4"/><path d="M-4 1l-8-14h6l12 14z" fill="#f0a030"/><path d="M-4 7l-8 12h6l12-12z" fill="#e08a20"/><path d="M-20 0l-5-9h5l6 9z" fill="#f0a030"/><circle cx="2" cy="4" r="1.2" fill="#3b4a5a"/><circle cx="7" cy="4" r="1.2" fill="#3b4a5a"/><circle cx="-3" cy="4" r="1.2" fill="#3b4a5a"/></g>` +
    `<path d="M${x} ${y + 70}h${w}v-6l-30 -6l-30 6l-40-4l-40 4l-50-6l-40 6z" fill="#7cc04a"/>`;
  // Pune: the two offices you can go to, drawn and named: Calfus HQ (Crescent Bay's low glass front) on the left, the ABZ tower on the right
  const pvCity = (x, y, w) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="70" fill="#ffe2b8"/><circle cx="${x + w / 2}" cy="${y + 22}" r="10" fill="#ffc96b"/>` +
      `<path d="M${x} ${y + 62}Q${x + w / 2} ${y + 56} ${x + w} ${y + 62}V${y + 70}H${x}z" fill="#9fd06a"/>`;
    const tag = (cx, ty, t, bg) => `<rect x="${f1(cx - t.length * 3.6 - 7)}" y="${ty}" width="${f1(t.length * 7.2 + 14)}" height="15" rx="7.5" fill="${bg}"/><text x="${f1(cx)}" y="${ty + 11}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${t}</text>`;
    // Calfus HQ: a wide glass front, three storeys, the gate in front
    const hx = x + 14, hw = w * .42;
    s += `<rect x="${f1(hx)}" y="${y + 30}" width="${f1(hw)}" height="34" rx="2" fill="#3d5f8c"/>`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) s += `<rect x="${f1(hx + 4 + c * (hw - 8) / 7)}" y="${y + 34 + r * 10}" width="${f1((hw - 8) / 7 - 3)}" height="6" fill="#bfe2f4" opacity="${c % 2 ? .75 : .95}"/>`;
    s += tag(hx + hw / 2, y + 12, 'Calfus HQ', '#3fae55');
    // ABZ: a tall tower, many floors, its 15th lit
    const ax = x + w * .64, aw = w * .2;
    s += `<rect x="${f1(ax)}" y="${y + 18}" width="${f1(aw)}" height="46" rx="2" fill="#4f6390"/>`;
    for (let r = 0; r < 8; r++) s += `<rect x="${f1(ax + 4)}" y="${y + 21 + r * 5.4}" width="${f1(aw - 8)}" height="2.6" fill="${r === 1 ? '#ffd04a' : '#bfe2f4'}" opacity=".9"/>`;
    return s + tag(ax + aw / 2, y + 2, 'ABZ', '#3fae55');
  };
  // the Bengaluru Express on a green hillside: three red coaches, the locomotive and its steam
  const pvTrain = (x, y, w) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="70" fill="#ffe2b8"/><circle cx="${x + 34}" cy="${y + 20}" r="11" fill="#ffc96b"/>` +
      `<path d="M${x} ${y + 50}Q${x + w * .28} ${y + 30} ${x + w * .55} ${y + 44}T${x + w} ${y + 36}V${y + 70}H${x}z" fill="#9fd06a"/><path d="M${x} ${y + 60}Q${x + w * .4} ${y + 50} ${x + w} ${y + 57}V${y + 70}H${x}z" fill="#7cc04a"/>` +
      `<rect x="${x}" y="${y + 62}" width="${w}" height="3" fill="#8a7a6a"/>`;
    for (let i = 0; i < 3; i++) { const cx = x + 12 + i * 48;
      s += `<rect x="${cx}" y="${y + 40}" width="45" height="20" rx="3" fill="#8f2f2c"/><rect x="${cx - 1}" y="${y + 37}" width="47" height="5" rx="2.5" fill="#4a2a2e"/>`;
      for (let k = 0; k < 4; k++) s += `<rect x="${cx + 4 + k * 10}" y="${y + 44}" width="7" height="6" rx="1" fill="#ffd9a0"/>`;
      s += `<circle cx="${cx + 9}" cy="${y + 61}" r="3" fill="#2b2b33"/><circle cx="${cx + 36}" cy="${y + 61}" r="3" fill="#2b2b33"/>`; }
    const lx = x + 158;
    s += `<rect x="${lx}" y="${y + 34}" width="20" height="26" rx="2" fill="#b8473f"/><rect x="${lx + 3}" y="${y + 38}" width="8" height="8" rx="1" fill="#ffd9a0"/><rect x="${lx - 1}" y="${y + 31}" width="22" height="5" rx="2" fill="#4a2a2e"/>` +
      `<rect x="${lx + 20}" y="${y + 42}" width="34" height="16" rx="7" fill="#2f2a33"/><rect x="${lx + 52}" y="${y + 44}" width="5" height="13" rx="2" fill="#c99a52"/><rect x="${lx + 40}" y="${y + 33}" width="6" height="10" fill="#2f2a33"/>`;
    for (const [dx, r] of [[24, 6], [36, 6], [48, 4.5]]) s += `<circle cx="${lx + dx}" cy="${y + 60}" r="${r}" fill="#b8473f" stroke="#2b2b33" stroke-width="1.5"/>`;
    for (const [dx, dy, r] of [[43, 26, 6], [35, 17, 8], [24, 9, 10]]) s += `<circle cx="${lx + dx}" cy="${y + dy}" r="${r}" fill="#fff" opacity=".9"/>`;
    return s; };
  // a portal's card: its picture, then one tile per place it takes you (a name, a line under it), each with its missions as a pill, so what
  // is there reads at a glance; the header's pill is the missions at the portal's own place (the airport). Rows: [name, sub, missions].
  // go: what a click on the card does ({ to, cta }, see goCard); the card lifts under the pointer and says so on a pill at its foot
  const CARDS = [];
  const card = (x, y, w, port, col, title, pv, rows, here, go) => {
    const RH = 50, h = 48 + 78 + rows.length * (RH + 6) + 6, [ax, ay] = port, cxm = x + w / 2;
    CARDS.push({ x, y, w, h, ...go });
    const tx = ax < x ? x : ax > x + w ? x + w : cxm, ty = ax < x || ax > x + w ? y + h / 2 : (ay < y ? y : y + h);
    const pill = (rx, ry, t, bg, fg) => { const pw = 16 + t.length * 6.3; return `<rect x="${f1(rx - pw)}" y="${ry}" width="${f1(pw)}" height="20" rx="10" fill="${bg}"/><text x="${f1(rx - pw / 2)}" y="${ry + 14.5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${fg}">${t}</text>`; };
    let s = `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + tx) / 2)} ${f1(Math.min(ay, ty) - 40)} ${f1(tx)} ${f1(ty)}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>` +
      `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + tx) / 2)} ${f1(Math.min(ay, ty) - 40)} ${f1(tx)} ${f1(ty)}" fill="none" stroke="${col}" stroke-width="3.5" stroke-dasharray="1 9" stroke-linecap="round" class="wm-flow"/>`;
    s += `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="18" fill="rgba(20,50,70,.25)"/><g class="wm-go" data-go="${go.to}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#fffaf0" stroke="${col}" stroke-width="3.5"/>` +
      `<path d="M${x + 18} ${y}h${w - 36}a18 18 0 0 1 18 18v22h-${w}v-22a18 18 0 0 1 18 -18z" fill="${col}"/>` +
      `<g transform="translate(${x + 12},${y + 8})"><circle cx="12" cy="12" r="12" fill="#fff"/><use xlink:href="#g-portal" x="2" y="2" width="20" height="20"/></g>` +
      `<text x="${x + 44}" y="${y + 27}" font-size="17" font-weight="700" fill="#fff">${title}</text>` + (here ? pill(x + w - 12, y + 10, here, '#fff', col) : '') +
      `<clipPath id="cc-${x}-${y}"><rect x="${x + 10}" y="${y + 48}" width="${w - 20}" height="70" rx="10"/></clipPath><g clip-path="url(#cc-${x}-${y})">${pv(x + 10, y + 48, w - 20)}</g>` +
      `<rect x="${x + 10}" y="${y + 48}" width="${w - 20}" height="70" rx="10" fill="none" stroke="rgba(0,0,0,.12)"/>` +
      rows.map(([name, sub, m], i) => { const ry = y + 126 + i * (RH + 6);
        return `<rect x="${x + 10}" y="${ry}" width="${w - 20}" height="${RH}" rx="11" fill="#fff" stroke="rgba(0,0,0,.1)"/><rect x="${x + 10}" y="${ry}" width="7" height="${RH}" rx="3.5" fill="${col}"/>` +
          `<text x="${x + 26}" y="${ry + 21}" font-size="15.5" font-weight="700" fill="#2f2620">${name}</text><text x="${x + 26}" y="${ry + 39}" font-size="12" font-weight="600" fill="#7a6a58">${sub}</text>` +
          (m ? pill(x + w - 18, ry + 15, m, col, '#fff') : ''); }).join('') + '</g>';
    return s;
  };

  // ---------- the lobby as built. Read when the map is first drawn (the lobby builds at boot, before anyone can open the map), from lobby-village.js's
  // constants, station.js's STATION and ST_LAMPS, arch-bridge.js's ARCH and the live registries; the fallbacks are the same values, for a map drawn without a lobby ----------
  // where the lobby put one of its prompts (INTER), less that prompt's own offset from the thing it belongs to
  const promptAt = (label, dx, dz, fb) => { const it = typeof INTER !== 'undefined' && INTER.find((i) => i.label === label && Math.abs(i.x) < 80 && Math.abs(i.z) < 80); return it ? [it.x + dx, it.z + dz] : fb; };
  const homeRect = (h) => { const q = Math.abs(Math.sin(h.ry || 0)) > .5, w = q ? h.d : h.w, d = q ? h.w : h.d; return [h.x - w / 2, h.z - d / 2, h.x + w / 2, h.z + d / 2]; };
  const rectOf = ([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const GATE_LOOK = { airport: ['#ffa53a', '#f0a030', 'air'], pune: ['#45c45a', '#3fae55', 'pune'] };   // the portal ring, its pill, its gradient
  // the island's own trees, where the lobby planted them: the ones that sway are their own groups round a bark trunk (props.js tree); vFoliage's scattered forty
  // are merged into the static batch, but each left its plant mark (PAVE_U.plants: x, z, size) and a .4 m collider at its foot. The trees floating off the edge are left out
  function realTrees(isl) {
    const out = [], seen = (x, z) => out.some((t) => Math.abs(t[0] - x) < .2 && Math.abs(t[1] - z) < .2), inside = (x, z) => Math.abs(x) < isl - .3 && Math.abs(z) < isl - .3;
    if (typeof scene !== 'undefined' && typeof MAT !== 'undefined' && MAT.bark) scene.traverse((o) => {
      if (!o.isMesh || o.material !== MAT.bark || !o.parent || o.parent === scene || !o.geometry || !o.geometry.parameters) return;
      const p = o.parent.position; if (inside(p.x, p.z) && !seen(p.x, p.z)) out.push([p.x, p.z, o.geometry.parameters.height / 2.6]);
    });
    if (typeof PAVE_U !== 'undefined' && PAVE_U.plants && typeof COL !== 'undefined') {
      const foot = new Set(COL.filter((c) => c.r === .4).map((c) => c.x.toFixed(3) + ',' + c.z.toFixed(3)));
      for (const [x, z, s] of PAVE_U.plants) if (inside(x, z) && foot.has(x.toFixed(3) + ',' + z.toFixed(3)) && !seen(x, z)) out.push([x, z, s]);
    }
    return out;
  }
  function readLobby() {
    const L = {};
    L.isl = typeof V_ISLAND !== 'undefined' ? V_ISLAND : 53;
    L.plaza = typeof V_PLAZA !== 'undefined' ? V_PLAZA : [-12, -10, 12, 10];
    L.roads = [...(typeof V_ROADS !== 'undefined' ? V_ROADS : [[-2.6, -30.5, 2.6, -10], [-2.6, 10, 2.6, 46], [-46, -2.6, -12, 2.6], [12, -2.6, 46, 2.6]]),
      ...(typeof V_PATHS !== 'undefined' ? V_PATHS : [[0, -42.2, 5, 9.4], [5.15, 26, 5.1, 1.8], [32.4, -6, 5.6, 3]]).map(rectOf)];   // V_PATHS: the station path, the paths to the doors, the Prompt Lab spur, the EV bay
    L.river = typeof V_RIVER !== 'undefined' ? V_RIVER : [-53, -37.5, 53, -30.5];
    L.pond = typeof V_POND !== 'undefined' ? V_POND : [25, 25, 8];
    L.planter = typeof V_PLANTER !== 'undefined' ? V_PLANTER : [8.4, 6.4, 1.8];
    L.homes = typeof V_HOMES !== 'undefined' ? V_HOMES : [];
    L.cafe = L.homes.find((h) => h.cafe) || { x: 20, z: -13, w: 10, d: 7, wall: '#b0d8ea' };
    L.home = L.homes.find((h) => h.inter && h.inter[0] === 'Home') || { x: -19, z: -12.5, w: 9, d: 7 };
    L.stalls = (typeof V_STALLS !== 'undefined' ? V_STALLS : []).map(([name, c], i) => { const [x, z] = promptAt(name, 0, 1.7, [-17 - i * 4.4, 5.6]); return { x, z, col: hex(c) }; });   // vStall: the order prompt 1.7 m in front, on the road side
    L.lamps = typeof V_LAMPS !== 'undefined' ? V_LAMPS.map(([x, z]) => [x, z]) : [];
    L.fences = typeof V_FENCES !== 'undefined' ? V_FENCES : [];
    L.station = typeof V_STATION !== 'undefined' ? V_STATION : [-32, -53, 19.8, -40.4];
    L.arch = typeof ARCH !== 'undefined' ? ARCH : { x0: -2.5, x1: 2.5, zS: -29.5, zN: -38.5, rise: .85, curb: .32 };
    L.st = typeof STATION !== 'undefined' ? STATION : { z: -50.4, plat: [-31, -48.85, 19, -45.4], top: .5 };
    L.stLamps = typeof ST_LAMPS !== 'undefined' ? ST_LAMPS.pos.value.filter((p) => p.y > -100).map((p) => [p.x, p.z]) : [-30.2, -21.8, -15, -9.5, -4.6, 4.2, 7.6, 18.3].map((x) => [x, -45.65]);
    // the train: four coaches (carriage.js: each .85 x 11.24 m long, .32 m apart, the first centred on x = 0) and the locomotive; its two ends as built
    { let x0 = -34.6, x1 = 20.6; const tr = window.lobbyStation && window.lobbyStation.train;
      if (tr && typeof THREE !== 'undefined') { const b = new THREE.Box3().setFromObject(tr); if (!b.isEmpty()) { x0 = b.min.x; if (b.max.x > 10) x1 = b.max.x; } }   // (the locomotive's model loads a moment later than the coaches)
      L.train = { x0, x1, coach: 9.55, gap: .32 }; }
    L.footbridge = promptAt('Footbridge', -6.9, 0, [10.3])[0];   // station.js: the prompt is 6.9 m east of the deck's east side (FX1), at the foot of its stair
    L.chai = promptAt('Chai stall', 0, 1.2, [6.1, -45.95]);
    L.boardAt = typeof VILLAGE !== 'undefined' && VILLAGE.returns && VILLAGE.returns.blr ? VILLAGE.returns.blr : [.29, -47.7];   // off the train: on the platform
    const gw = window.galleryWorld && window.galleryWorld.state && window.galleryWorld.state.at;   // Spot Shot: the middle of the stall's counter (gallery-world.js findSpot)
    L.spot = gw || (typeof V_GAME_SPOTS !== 'undefined' && V_GAME_SPOTS.stall ? V_GAME_SPOTS.stall[0] : [-20.5, -4.6]);
    L.gates = (typeof PORTALS !== 'undefined' ? PORTALS : []).filter((p) => p.zone === 'lobby').map((p) => ({ x: p.x, z: p.z, to: p.to, label: p.label }));
    if (!L.gates.length) L.gates = [{ x: -40, z: 0, to: 'airport', label: 'Airport' }, { x: 40, z: 0, to: 'pune', label: 'Pune' }];
    L.board = promptAt('Leaderboard', 0, -2.2, [8.6, -12.6]);   // vLeaderboard: the prompt 2.2 m in front of the screen
    L.stage = promptAt('Stage', -3, 0, [-7, -20.5]);            // vStage: the prompt 3 m east of the deck's front edge: [that edge, the deck's middle]
    L.lab = promptAt('Prompt Lab', 3.7, 0, [10, 26]);           // vPromptLab: the prompt 3.7 m west of its middle, at the glass doors
    L.servers = promptAt('Model Servers', 0, -2.2, [-41, -7.2]);
    L.mapBoard = promptAt('Lobby map', 0, -1.3, [-3.9, 10.9]);
    L.story = promptAt('Sleepy pup', -2.5, -2.7, [37, 22]);     // storycorner.js: the pup's prompt, off the blanket's middle
    // only literals in the lobby's build (lobby-village.js buildVillageLobby, vEvBay; village-ai.js buildVillageAI): copied
    L.token1 = [2, 23.8];   // vaiGreeter: where TOKEN-1 waits under its beam (it follows you once you take its mission)
    L.benches = [[-6, -8.6, 0], [6, 8.6, Math.PI], [-6, 8.6, Math.PI], [11, -6.5, -Math.PI / 2]];
    L.umbrellas = [[14.4, -6.6, '#fff3dc', '#86cbc4'], [14.2, -4.2, '#86cbc4', '#fff3dc']];
    L.pots = [[-12.6, 3.6], [12.6, -3.6], [4.6, -10.8]];
    L.ticker = -11.2;       // vaiTicker: the LED news arch over the north road
    L.conveyor = [-39.2, -34.4, -7.4];
    L.ev = [32.3, -6.2];    // the cybertruck on charge, along x
    L.artWall = [19, 5.9];
    L.trees = realTrees(L.isl);
    return L;
  }

  // ---- a modern home: pastel walls, windows on the two faces you see (a row per storey), a flat roof with a parapet (a roof garden, or solar panels) or a single terracotta slope ----
  const ROOF = '#d9785c';   // the homes' terracotta (lobby-village.js vMetalRoof)
  const modern = (x0, z0, x1, z1, wall, storeys, style, solar) => {
    const h = 3.1 * storeys + .2; let s = shadowAt((x0 + x1) / 2 + 1, (z0 + z1) / 2 + 1, 4) + box(x0, z0, x1, z1, h, wall);
    for (let k = 0; k < storeys; k++) { const y = .9 + k * 3.1;
      for (let x = x0 + 1; x < x1 - 1.2; x += 2.4) s += poly(fS(z1, x, x + 1.3, y, y + 1.3), '#bfe4f5', 'stroke="#fff" stroke-width="1.1"');
      for (let z = z0 + 1; z < z1 - 1.2; z += 2.4) s += poly(fE(x1, z, z + 1.3, y, y + 1.3), '#bfe4f5', 'stroke="#fff" stroke-width="1.1"'); }
    s += poly(fS(z1, x0 + .8, x0 + 1.9, 0, 2.2), '#7a4a2a');
    if (style === 'mono') s += poly([iso(x0 - .3, z0 - .3, h + 1.2), iso(x1 + .3, z0 - .3, h + 1.2), iso(x1 + .3, z1 + .3, h), iso(x0 - .3, z1 + .3, h)], ROOF, 'stroke="rgba(40,30,20,.4)" stroke-width="1"');
    else { s += box(x0 - .15, z0 - .15, x1 + .15, z1 + .15, h + .35, shade(wall, .85), '#ece6da', h);
      if (solar) s += poly([iso(x0 + .8, z0 + .8, h + .4), iso(x0 + (x1 - x0) * .6, z0 + .8, h + .4), iso(x0 + (x1 - x0) * .6, z1 - .8, h + .4), iso(x0 + .8, z1 - .8, h + .4)], '#33508a', 'stroke="#9fb8e8" stroke-width=".8"');
      else s += poly([iso(x0 + .5, z0 + .5, h + .4), iso(x1 - .5, z0 + .5, h + .4), iso(x1 - .5, z1 - .5, h + .4), iso(x0 + .5, z1 - .5, h + .4)], '#6cb84a', 'stroke="#4f9a35" stroke-width=".8"'); }
    return s;
  };
  const flat = (x0, z0, x1, z1, fill, extra = '') => poly([iso(x0, z0), iso(x1, z0), iso(x1, z1), iso(x0, z1)], fill, extra);
  const line = (P, col, w, extra = '') => `<path d="M${P.map(pt).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
  let HOT = [];   // click targets: [label, badge x, z, y, its screen offset, where in the world you end up]; filled as the map is drawn

  const wrapSvg = (defs, s) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1280" height="800" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid meet" font-family="Fredoka, 'Baloo 2', sans-serif"><style>text{font-family:Fredoka,'Baloo 2',sans-serif}.wm-glow{animation:wmpulse 2.2s ease-in-out infinite}.wm-swirl{animation:wmspin 2.4s linear infinite}.wm-swirl.r{animation-direction:reverse;animation-duration:1.6s}.wm-spark{animation:wmtw 1.8s ease-in-out infinite}.wm-flow{animation:wmflow 3s linear infinite}.wm-ring{transform-box:fill-box;transform-origin:center;animation:wmring 1.6s ease-out infinite}.wm-cloud{animation:wmdrift 30s ease-in-out infinite alternate}.wm-birds{animation:wmdrift 18s ease-in-out infinite alternate-reverse}.wm-spray{animation:wmtw 1.2s ease-in-out infinite}.wm-go{transition:transform .18s ease}.wm-go.on{transform:translateY(-4px)}@keyframes wmpulse{50%{opacity:.6}}@keyframes wmspin{to{stroke-dashoffset:-68}}@keyframes wmtw{50%{opacity:.25}}@keyframes wmflow{to{stroke-dashoffset:-40}}@keyframes wmring{from{transform:scale(.6);opacity:.9}to{transform:scale(1.8);opacity:0}}@keyframes wmdrift{to{transform:translateX(40px)}}</style><defs>${defs}</defs>${s}</svg>`;
  // bare: the board in the lobby (lobby-village.js vLobbyMap) wants the island and its pictograms only, and writes its own words over them (an SVG
  // drawn as an image cannot use the page's fonts): it gets { svg, marks: [[name, [x, y], colour]] for the ways out, here: [x, y] for its own spot }
  function svg(bare) {
    let s = '', defs = '';
    SP.length = 0; seed = 11;
    const L = readLobby(), ISL = L.isl, [px0, pz0, px1, pz1] = L.plaza, [, rz0, , rz1] = L.river, [pdx, pdz, pdr] = L.pond, A = L.arch, ST = L.st, [sx0, sz0, sx1, sz1] = ST.plat;
    const cafeR = homeRect(L.cafe), homeR = homeRect(L.home), mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    // ---- defs: patterns, gradients, glyph symbols ----
    defs += `<linearGradient id="wm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8f7"/><stop offset="1" stop-color="#7cc8ea"/></linearGradient>`;
    defs += `<pattern id="wm-waves" width="60" height="34" patternUnits="userSpaceOnUse"><path d="M6 10q5 -4 10 0t10 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5"/><path d="M36 27q5 -4 10 0t10 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35"/></pattern>`;
    defs += `<pattern id="wm-grass" width="46" height="30" patternUnits="userSpaceOnUse"><g stroke-linecap="round" stroke-width="1.4"><path d="M5 8l1 -4M8 8l-1 -3" stroke="#6faf33"/><path d="M28 22l1 -4M31 22l-1 -3" stroke="#6faf33"/><path d="M38 9l1 -3" stroke="#b5e07a"/><path d="M16 26l1 -3" stroke="#b5e07a"/></g><circle cx="22" cy="12" r="1.1" fill="#a8d968"/><circle cx="42" cy="24" r="1" fill="#79b83c"/></pattern>`;
    defs += `<pattern id="wm-tiles" width="20.8" height="12" patternUnits="userSpaceOnUse"><rect width="20.8" height="12" fill="#ecd6ac"/><path d="M0 6L10.4 0L20.8 6L10.4 12z" fill="#f4e3c0" stroke="#d9bf8c" stroke-width="1"/></pattern>`;
    defs += `<filter id="wm-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="14"/></filter>`;
    for (const [id, c] of [['air', '#ffb347'], ['pune', '#5ccf6a'], ['other', '#b28cf0']]) defs += `<radialGradient id="pg-${id}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}" stop-opacity=".95"/><stop offset=".8" stop-color="${shade(c, .7)}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity=".6"/></radialGradient>`;
    defs += `<radialGradient id="wm-water"><stop offset="0" stop-color="#5fc0f0"/><stop offset="1" stop-color="#2f8fd0"/></radialGradient>`;
    for (const k in G) defs += `<symbol id="g-${k}" viewBox="0 0 24 24"><g fill="#222">${G[k]}</g></symbol>`;

    // ---- the sea ----
    s += `<rect width="1280" height="800" fill="url(#wm-sea)"/><rect width="1280" height="800" fill="url(#wm-waves)"/>`;
    // the railway's west viaduct, behind the island: the line runs on off the lawn's west end on stone arches into the cloud sea (station.js)
    const viaduct = (sd) => { const a = sd * (ISL + .4), b = sd * (ISL + 10), x0 = Math.min(a, b), x1 = Math.max(a, b); let v = '';
      for (const x of [sd * (ISL + 2.6), sd * (ISL + 8.6)]) v += box(x - .55, ST.z - 1.5, x + .55, ST.z + 1.5, -.7, '#c9bfa8', null, -16);
      v += box(x0, ST.z - 1.8, x1, ST.z + 1.8, 0, '#d8cdb5', '#a39b8e', -.7) + `<path d="M${pt(iso(x0, ST.z))}L${pt(iso(x1, ST.z))}" stroke="#7a6a5a" stroke-width="2" stroke-dasharray="1.5 2.5"/>`;
      return v; };
    s += viaduct(-1);
    // ---- the island: the square lawn (V_ISLAND each way from the plaza) and its quilted edge, a soft shadow, layered cliff, grass ----
    const E = ISL + .6, rc = 3.2, IP = [];
    for (const [cx, cz, a0] of [[E - rc, E - rc, 0], [-(E - rc), E - rc, Math.PI / 2], [-(E - rc), -(E - rc), Math.PI], [E - rc, -(E - rc), Math.PI * 1.5]]) {
      for (let k = 0; k <= 3; k++) { const a = a0 + k / 3 * Math.PI / 2; IP.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc]); }
      const a = a0 + Math.PI / 2, ex = Math.round(Math.cos(a)), ez = Math.round(Math.sin(a));   // three points along the next straight edge
      for (const t of [-.5, 0, .5]) IP.push(ex ? [ex * E + .3 * Math.sin(t * 9 + cx), t * 2 * (E - rc)] : [-t * 2 * (E - rc), ez * E + .3 * Math.sin(t * 7 + cz)]);
    }
    const id = smooth(IP.map((p) => iso(p[0], p[1])), true);
    defs += `<clipPath id="wm-isl"><path d="${id}"/></clipPath>`;
    s += `<path d="${id}" transform="translate(14,56)" fill="#1d5a7a" opacity=".35" filter="url(#wm-blur)"/>`;
    s += `<path d="${id}" transform="translate(0,46)" fill="#9fdcf3" opacity=".7"/>`;  // shallow-water rim
    s += `<path d="${id}" transform="translate(0,34)" fill="#5a3b22"/><path d="${id}" transform="translate(0,26)" fill="#7a5130"/><path d="${id}" transform="translate(0,18)" fill="#9a6a3c"/><path d="${id}" transform="translate(0,12)" fill="#b8854c"/>`;
    s += `<path d="${id}" transform="translate(0,6)" fill="#5d9a2a"/><path d="${id}" fill="#8cc63f"/><path d="${id}" fill="url(#wm-grass)"/>`;
    s += `<path d="${id}" fill="none" stroke="#6a78c0" stroke-width="2.5" stroke-dasharray="5 3" opacity=".55"/>`;   // the quilted binding round the lawn (dreamworld.js)
    s += `<g clip-path="url(#wm-isl)">`;
    // lighter meadows
    for (const [x, z, a, b] of [[-36, 24, 10, 8], [36, 20, 9, 8], [32, -24, 8, 6], [-38, -24, 9, 7], [0, 46, 12, 5]]) s += ell(x, z, a, b, '#9fd352', 'opacity=".75"');
    // the river: straight across the north (V_RIVER) between stone kerbs, ripples
    s += flat(-70, rz0 - 1.2, 70, rz1 + 1.2, '#e8cf92') + flat(-70, rz0 - .2, 70, rz1 + .2, '#d9d2c2') + flat(-70, rz0 + .2, 70, rz1 - .2, '#a6e1f7') + flat(-70, rz0 + .6, 70, rz1 - .6, '#3ea4e2');
    for (const z of [rz0 + 1.9, rz1 - 1.9]) s += `<path d="M${pt(iso(-70, z))}L${pt(iso(70, z))}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="8 26" opacity=".6" class="wm-flow"/>`;
    s += `</g>`;
    // ---- the roads: four straight ones out of the plaza (V_ROADS), and the paths (V_PATHS): to the station, to every front door, the Prompt Lab spur, the EV bay ----
    for (const [x0, z0, x1, z1] of L.roads) s += flat(x0 - .5, z0 - .5, x1 + .5, z1 + .5, '#d29a55');
    for (const [x0, z0, x1, z1] of L.roads) s += flat(x0, z0, x1, z1, '#f6d29a');
    for (const [x0, z0, x1, z1] of L.roads) { const along = x1 - x0 > z1 - z0, m = along ? (z0 + z1) / 2 : (x0 + x1) / 2;
      if (Math.max(x1 - x0, z1 - z0) > 12) s += `<path d="M${pt(along ? iso(x0, m) : iso(m, z0))}L${pt(along ? iso(x1, m) : iso(m, z1))}" fill="none" stroke="#fbe6be" stroke-width="4" stroke-dasharray="6 13" stroke-linecap="round"/>`; }
    // the plaza: a tiled square with a stone rim (V_PLAZA), the fountain's ring of stone round it (paving.js), the round planter (V_PLANTER)
    s += flat(px0 - .7, pz0 - .7, px1 + .7, pz1 + .7, '#d29a55') + flat(px0, pz0, px1, pz1, 'url(#wm-tiles)') + ell(0, 0, 6.95, 6.95, 'none', 'stroke="#d9bf8c" stroke-width="2"');
    { const [qx, qz, qr] = L.planter; s += ell(qx, qz, qr, qr, '#5a9a30') + ell(qx, qz, qr * .78, qr * .78, '#e85a7a', 'opacity=".9"') + ell(qx - .3, qz - .3, qr * .45, qr * .45, '#ffd84a'); }
    // the pond (V_POND): a sandy rim, water, lily pads, the jetty and the rowing boat
    { const PD = []; for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, r = 1 + .03 * Math.sin(t * 3 + .5); PD.push([pdx + Math.cos(t) * pdr * r, pdz + Math.sin(t) * pdr * r]); }
      const pd = smooth(PD.map((p) => iso(p[0], p[1])), true);
      s += `<path d="${pd}" fill="#e8d6a0" stroke="#e8d6a0" stroke-width="12" stroke-linejoin="round"/><path d="${pd}" fill="#a6e1f7" stroke="#a6e1f7" stroke-width="5"/><path d="${pd}" fill="url(#wm-water)" transform="translate(0,2)"/>`;
      for (const [dx, dz] of [[-4, -3], [3, 3], [4, -4], [-3, 4]]) s += ell(pdx + dx, pdz + dz, 1.1, 1.1, '#4fae4a') + ell(pdx + dx + .3, pdz + dz - .2, .35, .35, '#ff8fb0');
      s += ell(pdx + 1, pdz, 3.4, 2, 'none', 'stroke="#fff" stroke-width="1.2" opacity=".6"');
      s += flat(pdx - pdr - .4, pdz - .9, pdx - pdr + 5.6, pdz + .9, '#b07a4a', 'stroke="#8a5a32" stroke-width="1"');   // the jetty (vPond: 6 m out from the west shore)
      s += ell(pdx - pdr + 4.4, pdz + 1.7, 1.2, .5, '#6b4426') + ell(pdx - pdr + 4.4, pdz + 1.7, .95, .35, '#c98f58', '', .2); }
    // the map board's spot
    s += ell(L.mapBoard[0], L.mapBoard[1], 2.4, 2.4, '#e8322a', 'class="wm-ring" opacity=".6"');

    // ---- buildings and things that stand up ----
    // the station (station.js), drawn first: across the line the far platform and its row of station buildings, hanging a little past the island's north edge;
    // the track and its east viaduct; the Bengaluru Express (four coaches behind the locomotive); the platform with its red lamps and chai stall; the red footbridge over the line
    { const Z = ST.z, TOP = ST.top, zF = Z - 1.6, zB = zF - 5.2; let h = '';
      h += box(-32, zB - .1, 20, zF + .1, TOP, '#d9d0bf', '#e9dfca');
      for (const [x0, x1, d, H] of [[-28, -21, 3.6, 4.6], [-20.5, -8, 3, 3.2], [-7, -2, 2.8, 3], [3, 9, 3.4, 3.4]]) h += cottage(x0, zB + .2, x1, zB + .2 + d, '#d8ccb2', '#5f6472', H, 1.3);   // the station master's house, the booking hall, the parcels office, the goods shed
      const FX1 = L.footbridge, FX0 = FX1 - 1.4, FY = 5.3, fn = -52.95;
      h += poly([iso(FX0, fn - .05, FY), iso(FX0 - 6.4, fn - .05, .1), iso(FX0 - 6.4, fn + 1.05, .1), iso(FX0, fn + 1.05, FY)], '#c98f58') + line([iso(FX0, fn + 1.05, FY), iso(FX0 - 6.4, fn + 1.05, .1)], '#b8473f', 2);   // the far stair
      h += flat(-ISL - .4, Z - 1.5, ISL + .4, Z + 1.5, '#a39b8e') + `<path d="M${pt(iso(-ISL - .4, Z))}L${pt(iso(ISL + .4, Z))}" stroke="#7a6a5a" stroke-width="2" stroke-dasharray="1.5 2.5"/>`;
      h += viaduct(1);
      const { x0: t0, x1: t1, coach: LM, gap } = L.train, cz0 = Z - 1.42, cz1 = Z + 1.42;
      for (let i = 3; i >= 0; i--) { const cx = -i * (LM + gap), a = Math.max(t0, cx - LM / 2), b = cx + LM / 2;
        h += box(a, cz0, b, cz1, 3.3, '#8f2f2c', '#3a2a2e', .4);
        for (let x = a + .6; x < b - 1; x += 1.25) h += poly(fS(cz1, x, x + .75, 1.9, 2.8), '#ffd9a0'); }
      { const a = LM / 2 + gap, cab = a + 2.6, nose = t1;   // the locomotive: the cab, then the boiler to the smokebox, the chimney near the front
        h += box(a, Z - 1.3, cab, Z + 1.3, 3.6, '#b8473f', '#4a2a2e', .4) + poly(fS(Z + 1.3, a + .5, a + 1.5, 2.2, 3), '#ffd9a0');
        h += box(cab, Z - 1.05, nose - .6, Z + 1.05, 3, '#b8473f', '#c9564c', .9) + box(cab, Z - 1.1, nose - .6, Z + 1.1, .9, '#2f2a33', '#2f2a33', .4) + box(nose - .6, Z - 1.1, nose, Z + 1.1, 3.1, '#2f2a33', '#4a4250', .4);
        h += box(nose - 2.6, Z - .3, nose - 2, Z + .3, 4.2, '#2f2a33', '#4a4250', 3) + box(cab + 1.2, Z - .35, cab + 2, Z + .35, 3.6, '#c99a52', null, 3);   // the chimney, the brass dome
        for (const x of [cab + 1, cab + 3.4, cab + 5.8, cab + 8.2]) if (x < nose - 1) h += ell(x, Z + 1.15, .55, .2, '#2b2b33', '', .5); }
      h += box(sx0, sz0, sx1, sz1, TOP, '#e9dfca', '#cdbd9f');   // the platform (STATION.plat)
      for (const [x, z] of L.stLamps) h += `<path d="M${pt(iso(x, z, TOP))}L${pt(iso(x, z, TOP + 3.1))}" stroke="#b8473f" stroke-width="1.6"/>` + `<rect x="${f1(iso(x, z, TOP + 3.4)[0] - 2)}" y="${f1(iso(x, z, TOP + 3.4)[1] - 2)}" width="4" height="4" rx="1" fill="#fff1c0" stroke="#5a4256" stroke-width=".8"/>`;   // the red lamps
      { const [x, z] = L.chai; h += box(x - .8, z - .35, x + .8, z + .35, TOP + .95, '#a5693a', '#f6ecd9', TOP) + box(x - .9, z + .25, x + .9, z + .35, TOP + 1.9, '#e98a7a', '#f3bd9f', TOP + 1.5); }   // the chai stall
      h += poly([iso(FX1, sz1 - 1.15, FY), iso(FX1 + 6.4, sz1 - 1.15, TOP), iso(FX1 + 6.4, sz1 - .05, TOP), iso(FX1, sz1 - .05, FY)], '#c98f58') + line([iso(FX1, sz1 - .05, FY), iso(FX1 + 6.4, sz1 - .05, TOP)], '#b8473f', 2.4) + line([iso(FX1, sz1 - .05, FY + 1), iso(FX1 + 6.4, sz1 - .05, TOP + 1)], '#b8473f', 1.3);   // the stair down to the platform
      for (const x of [FX0, FX1]) for (const z of [Z - 1.7, Z + 1.7]) h += line([iso(x, z, z > Z ? TOP : 0), iso(x, z, FY)], '#8a3530', 1.6);   // the iron columns
      h += box(FX0, fn - .1, FX1, sz1 - .05, FY, '#b8473f', '#c9564c', FY - .15) + poly(fE(FX1, fn - .1, sz1 - .05, FY, FY + 1.1), 'rgba(184,71,63,.3)', 'stroke="#b8473f" stroke-width="1.3"') + line([iso(FX1, fn - .1, FY + 1.1), iso(FX1, sz1 - .05, FY + 1.1)], '#8a3530', 1.6);   // the deck and its lattice side
      add(-200, h); }
    // the station house on the lawn side of the platform: stone, a slate roof, its name over the windows
    { const x0 = -20.6, x1 = -13.6, z0 = sz1, z1 = sz1 + 4.4; let h = cottage(x0, z0, x1, z1, '#d8ccb2', '#5f6472', 3.7, 1.5);
      const a = iso(x0 + 1.6, z1, 2.95), b = iso(x1 - 1.6, z1, 2.95); h += `<text transform="translate(${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2 + 2.5)}) skewY(30)" text-anchor="middle" font-size="6.5" font-weight="700" fill="#5a4256">STATION</text>`;
      add((x0 + x1) / 2 + (z0 + z1) / 2, h); }
    // the arched bridge over the river (ARCH): a stone deck rising over the water, low stone parapets along it, a lantern at each corner
    { const bx0 = A.x0 - A.curb, bx1 = A.x1 + A.curb, lift = (z) => { const t = (A.zS - z) / (A.zS - A.zN); return t <= 0 || t >= 1 ? 0 : A.rise * Math.sin(Math.PI * t) ** 2; };
      const Zs = []; for (let i = 0; i <= 14; i++) Zs.push(A.zN + (A.zS - A.zN) * i / 14);
      let b = poly([...Zs.map((z) => iso(bx0, z, lift(z) + .25)), ...Zs.slice().reverse().map((z) => iso(bx1, z, lift(z) + .25))], '#e9dfca', 'stroke="#cdbd9f" stroke-width="1"');
      for (const z of Zs.slice(1, -1)) b += `<path d="M${pt(iso(bx0, z, lift(z) + .25))}L${pt(iso(bx1, z, lift(z) + .25))}" stroke="#d6c9ac" stroke-width="1"/>`;
      b += line(Zs.map((z) => iso(bx0 + .2, z, lift(z) + .8)), '#b5ab98', 3.4) + line(Zs.map((z) => iso(bx0 + .2, z, lift(z) + .85)), '#efe6d2', 1.6);
      b += poly([...Zs.map((z) => iso(bx1, z, lift(z) + .8)), ...Zs.slice().reverse().map((z) => iso(bx1, z, 0))], '#cdbd9f', 'stroke="#b5ab98" stroke-width="1"');
      b += line(Zs.map((z) => iso(bx1 - .2, z, lift(z) + .85)), '#efe6d2', 2.2);
      for (const [x, z] of [[bx0, A.zN], [bx1, A.zN], [bx0, A.zS], [bx1, A.zS]]) b += line([iso(x, z, .3), iso(x, z, 1.5)], '#6b5a48', 1.4) + `<circle cx="${f1(iso(x, z, 1.7)[0])}" cy="${f1(iso(x, z, 1.7)[1])}" r="1.8" fill="#fff1c0" stroke="#6b5a48" stroke-width=".8"/>`;
      add((A.zS + A.zN) / 2, b); }
    // Token Brew (the cafe in V_HOMES): its main room behind a glass front under a teal-striped awning, the wood volume with the staff door into the kitchen, a roof garden, its sign
    { const [x0, z0, x1, z1] = cafeR, w = x1 - x0, H = 3.3, mx = x0 + w * .62, gx0 = x0 + .25, gx1 = mx - .25, ax0 = (x0 + mx) / 2 - (w * .62 - .4 + .6) / 2, ax1 = ax0 + w * .62 + .2, door = (mx + x1) / 2;
      let c = shadowAt((x0 + x1) / 2 + 1, (z0 + z1) / 2 + 1, 5);
      c += box(mx, z0, x1, z1 - .6, H - .9, '#b07a4a', '#c98f58') + poly(fS(z1 - .6, door - .55, door + .55, 0, 2.3), '#5a3a22') + poly(fE(x1, z0 + 1.4, z0 + 2.7, 1, 2.2), '#bfe4f5', 'stroke="#fff" stroke-width="1.1"');
      c += box(x0, z0, mx, z1, H, L.cafe.wall) + box(x0 - .15, z0 - .15, mx + .15, z1 + .15, H + .3, shade(L.cafe.wall, .85), '#ece6da', H) + poly([iso(x0 + .5, z0 + .5, H + .35), iso(mx - .5, z0 + .5, H + .35), iso(mx - .5, z1 - .5, H + .35), iso(x0 + .5, z1 - .5, H + .35)], '#6cb84a', 'stroke="#4f9a35" stroke-width=".8"');
      c += poly(fS(z1, gx0, gx1, .35, 2.75), '#bfe8fa', 'stroke="#fff" stroke-width="1.5"');
      for (const k of [.25, .5, .75]) c += `<path d="M${pt(iso(gx0 + (gx1 - gx0) * k, z1, .35))}L${pt(iso(gx0 + (gx1 - gx0) * k, z1, 2.75))}" stroke="#fff" stroke-width="1.2"/>`;
      for (let i = 0, n = 8; i < n; i++) { const xa = ax0 + i * (ax1 - ax0) / n, xb = xa + (ax1 - ax0) / n; c += poly([iso(xa, z1, 3.1), iso(xb, z1, 3.1), iso(xb, z1 + 1.6, 2.65), iso(xa, z1 + 1.6, 2.65)], i % 2 ? '#fff3dc' : '#4fb3a9'); }
      c += box(x0 + .6, z1 - .7, mx - .6, z1 - .2, H + 1.5, '#6b3a22', '#7a4628', H + .3);
      { const a = iso(x0 + .8, z1 - .2, H + .85), b = iso(mx - .8, z1 - .2, H + .85); c += `<text transform="translate(${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2 + 2)}) skewY(30)" text-anchor="middle" font-size="7" font-weight="700" fill="#ffe2a8">TOKEN BREW</text>`; }
      add((x0 + x1) / 2 + z1, c); }
    for (const [x, z, col, st] of L.umbrellas) add(x + z, umbrella(x, z, col, st));
    // the leaderboard: a big screen between two posts, facing the plaza (vLeaderboard)
    { const [cx, z] = L.board; let l = '';
      for (const dx of [-4, 4]) l += box(cx + dx - .18, z - .18, cx + dx + .18, z + .18, 6, '#4a4a55', '#5a5a66');
      l += box(cx - 4.1, z - .22, cx + 4.1, z, 5.55, '#4a4a55', '#5a5a66', 1.05) + poly(fS(z + .02, cx - 3.8, cx + 3.8, 1.2, 5.4), '#2f2a45', 'stroke="#8fe8ff" stroke-width="1.4"');
      for (const [dx, hh, c] of [[-2.4, 1.6, '#c0c4cc'], [-.6, 2.5, '#ffcf40'], [1.2, 1.1, '#d08a4a']]) l += poly(fS(z + .03, cx + dx, cx + dx + 1.2, 1.6, 1.6 + hh), c);
      l += poly(fS(z + .03, cx - 3.2, cx + 3.2, 4.55, 5.05), '#ffcf40') + poly(fS(z + .03, cx - 4.3, cx + 4.3, 5.42, 5.52), '#8fe8ff');
      add(cx + z, l); }
    // Spot Shot (gallery-world.js): a wooden stall on a deck, the counter along its front facing the west road, shelves of targets behind it under a teal-striped awning, its sign over the front
    { const [ax, az] = L.spot; let g = shadowAt(ax, az - 1.6, 4) + flat(ax - 3.35, az - 3.5, ax + 3.35, az + .6, '#c98f58', 'stroke="#a5693a" stroke-width="1"');
      g += box(ax - 3.2, az - 3.16, ax + 3.2, az - 3.04, 2.88, '#6b4426', '#7a4e2e') + box(ax - 3.2, az - 3.05, ax - 3.1, az - .4, 2.28, '#6b4426') + box(ax + 3.1, az - 3.05, ax + 3.2, az - .4, 2.28, '#6b4426');
      for (const [i, c] of [[0, '#e8b04a'], [1, '#5ccf6a'], [2, '#4fc3d6']]) for (let k = 0; k < 6; k++) g += ell(ax - 2.4 + k * .95, az - 2.6 + i * .7, .22, .22, k % 2 ? '#fff' : c, '', 2.3 - i * .45);   // the popups on their shelves
      g += box(ax - 3, az - .3, ax + 3, az + .3, 1.06, '#5a3a22', '#c98f58') + poly(fS(az + .3, ax - 3, ax + 3, .42, .72), '#4fb3a9');
      for (const x of [ax - 3.2, ax + 3.2]) g += box(x - .08, az + .37, x + .08, az + .53, 3.2, '#c98f58');
      for (let i = 0, n = 9; i < n; i++) { const xa = ax - 3.45 + i * 6.9 / n, xb = xa + 6.9 / n; g += poly([iso(xa, az - 2.5, 3.35), iso(xb, az - 2.5, 3.35), iso(xb, az + .8, 2.8), iso(xa, az + .8, 2.8)], i % 2 ? '#fff3dc' : '#4fb3a9'); }
      g += poly(fS(az + .56, ax - 2.05, ax + 2.05, 3.45, 4.23), '#3a2a22', 'stroke="#ffe39a" stroke-width="1"');
      { const a = iso(ax - 1.2, az + .56, 3.66), b = iso(ax + 1.9, az + .56, 3.66); g += `<text transform="translate(${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2 + 2)}) skewY(30)" text-anchor="middle" font-size="6.5" font-weight="700" fill="#ffe39a">SPOT SHOT</text>`; }
      { const [tx, ty] = iso(ax - 1.62, az + .56, 3.84); g += `<circle cx="${f1(tx)}" cy="${f1(ty)}" r="3.2" fill="#fff"/><circle cx="${f1(tx)}" cy="${f1(ty)}" r="2.1" fill="#e8322a"/><circle cx="${f1(tx)}" cy="${f1(ty)}" r=".9" fill="#fff"/>`; }
      add(ax + az, g); }
    // the homes round the plaza (V_HOMES; Token Brew is drawn above), each in its own pastel: gabled, flat-roofed or with a single slope
    L.homes.forEach((h) => { if (h.cafe) return; const [x0, z0, x1, z1] = homeRect(h);
      add((x0 + x1) / 2 + (z0 + z1) / 2, h.style === 'gable' ? cottage(x0, z0, x1, z1, h.wall, ROOF, 3.1 * (h.storeys || 1) + .2) : modern(x0, z0, x1, z1, h.wall, h.storeys || 1, h.style, h.solar)); });
    // the food stalls along the west road (V_STALLS): counters under coloured awnings, facing the road
    for (const { x, z, col } of L.stalls) add(x + z, shadowAt(x, z, 2) + box(x - 1.6, z + .2, x + 1.6, z + .95, 2.7, col, shade(col, 1.2)) + box(x - 1.5, z - .7, x + 1.5, z + .2, 1, '#a5693a', '#c98f58') + box(x - 1.75, z - 1, x + 1.75, z + .9, 2.8, col, '#fff4e0', 2.6));
    // the stage (TokenFall Talks): a timber deck, the steel wall with its lit screen facing the seats, the light frame over it, two steps of seats
    { const [x1, mz] = L.stage, x0 = x1 - 5, z0 = mz - 4, z1 = mz + 4; let g = shadowAt(x0 + 2.5, mz, 4);
      g += box(x0 - .3, z0, x0, z1, 4.4, '#4a4a55', '#5a5a66') + poly(fE(x0 + .02, mz - 3.2, mz + 3.2, 1.6, 4), '#1d2a3a', 'stroke="#8fe8ff" stroke-width="1.4"') + box(x0, z0, x1, z1, .7, '#a5693a', '#c98f58');
      for (const z of [z0, z1]) g += line([iso(x1 - .2, z, .7), iso(x1 - .2, z, 5.4)], '#4a4a55', 2) + line([iso(x0, z, 5.35), iso(x1 - .2, z, 5.35)], '#4a4a55', 2);
      g += line([iso(x1 - .2, z0, 5.35), iso(x1 - .2, z1, 5.35)], '#4a4a55', 2);
      for (const [x, hh] of [[x1 + .8, .3], [x1 + 1.7, .5]]) g += box(x - .38, z0 + .8, x + .38, z1 - .8, hh, '#cfcabd', '#c98f58');
      add(x0 + mz, g); }
    // the Prompt Lab: a glass pavilion with a flat roof, its doors on the west side, facing the south road
    { const [x, z] = L.lab; add(x + z, shadowAt(x, z, 4) + box(x - 2.3, z - 3, x + 2.3, z + 3, .2, '#cfcabd') + box(x - 2.3, z - 3, x + 2.3, z + 3, 3, '#bfe8f5', 'rgba(191,232,245,.6)', .2) + box(x - 2.9, z - 3.6, x + 2.9, z + 3.6, 3.45, '#e9e4da', '#f4f0e6', 3.2) +
      `<text transform="translate(${pt(iso(x - 2.6, z, 3.6))}) skewY(-30)" text-anchor="middle" font-size="6.5" font-weight="700" fill="#2b8fb0">PROMPT LAB</text>`); }
    // the Model Servers pod by the airport road, the training-data belt feeding it (village-ai.js)
    { const [x, z] = L.servers, [b0, b1, bz] = L.conveyor; let m = box(b0, bz - .35, b1, bz + .35, .8, '#5a5a66', '#5a4256', .68) + box(b1, bz - .45, b1 + .95, bz + .45, 1.4, '#6a7080', '#7a8090');
      m += box(x - 1.7, z - 1.1, x + 1.7, z + 1.1, .25, '#cfcabd') + box(x - 1.6, z - 1.15, x + 1.6, z + .85, 2.95, '#5a6070', '#6a7080', .25) + poly(fS(z + .87, x - 1.5, x + 1.5, .4, 2.7), 'rgba(143,232,255,.35)', 'stroke="#8fe8ff" stroke-width="1"');
      for (const dx of [-1, 0, 1]) for (let k = 0; k < 4; k++) m += poly(fS(z + .88, x + dx - .3, x + dx + .3, .7 + k * .45, .85 + k * .45), k % 2 ? '#8fe8ff' : '#9dff9f');
      add(x + z + 1, m); }
    // the LED news ticker arch over the north road, at the plaza's edge
    { const t = L.ticker; let a = '';
      for (const x of [-3.3, 3.3]) a += box(x - .15, t - .15, x + .15, t + .15, 5.4, '#4a4a55', '#5a5a66');
      a += box(-3.5, t - .2, 3.5, t + .2, 5.7, '#4a4a55', '#5a5a66', 5.4) + poly(fS(t + .21, -3.2, 3.2, 4.65, 5.3), '#5a4256') + line([iso(-3, t + .22, 4.98), iso(3, t + .22, 4.98)], '#ffd27a', 2, 'stroke-dasharray="3 2"');
      add(t, a); }
    // the river pours off the island's east edge (river.js)
    { const x = ISL + .6, z0 = rz0 + .2, z1 = rz1 - .2; let w = poly([iso(x, z0, 0), iso(x, z1, 0), iso(x, z1, -9), iso(x, z0, -9)], 'rgba(166,225,247,.85)');
      for (let i = 1; i < 6; i++) { const z = z0 + (z1 - z0) * i / 6; w += line([iso(x, z, -.2), iso(x, z, -8.6)], '#fff', 1.2, 'stroke-dasharray="5 4" opacity=".8" class="wm-flow"'); }
      add(x + z1, w + ell(x + 1, (z0 + z1) / 2, 3.6, 2.4, '#fff', 'opacity=".6"', -9)); }
    // the LED art wall beside the Pune road, its screen to the road (village-ai.js vaiArtWall): its back is what the map sees
    { const [x, z] = L.artWall; add(x + z, box(x - 2.7, z - .1, x + 2.7, z + .1, 3.1, '#4a4a55', '#5a5a66') + line([iso(x - 2.7, z + .1, 3.12), iso(x + 2.7, z + .1, 3.12)], '#8fe8ff', 1.4)); }
    // the EV bay: the cybertruck on charge and its charger (vEvBay)
    { const [x, z] = L.ev; add(x + z, box(29.7, -7.4, 30.1, -7, 1.5, '#4a4a55', '#8fe8ff') + shadowAt(x, z, 2.6) + box(x - 2.85, z - 1, x + 2.85, z + 1, 1.15, '#aab0b8', '#c8ccd2', .35) +
      poly([iso(x - 1.6, z - .9, 1.15), iso(x + .2, z - .9, 1.95), iso(x + .2, z + .9, 1.95), iso(x - 1.6, z + .9, 1.15)], '#3b4a5a') + poly([iso(x + .2, z - .9, 1.95), iso(x + 2.6, z - .9, 1.2), iso(x + 2.6, z + .9, 1.2), iso(x + .2, z + .9, 1.95)], '#c8ccd2', 'stroke="#8a9098" stroke-width=".8"') +
      ell(x - 1.8, z + 1, .45, .2, '#2b2b33', '', .35) + ell(x + 1.9, z + 1, .45, .2, '#2b2b33', '', .35)); }
    // the Story Corner east of the pond (storycorner.js): a sleepy pup on a plaid blanket, a toy train's round track, little houses
    { const [ox, oz] = L.story, cr = Math.cos(.35), sr = Math.sin(.35), q = (lx, lz) => iso(ox + lx * cr + lz * sr, oz - lx * sr + lz * cr);
      let c = ell(ox, oz, 3.4, 3.4, 'none', 'stroke="#6b4426" stroke-width="2.4" stroke-dasharray="2 1.6"') + poly([q(-2.3, -1.6), q(2.3, -1.6), q(2.3, 1.6), q(-2.3, 1.6)], '#4a5aa8', 'stroke="#f0b4b8" stroke-width="1.2"');
      c += `<path d="M${pt(q(-2.3, -.4))}L${pt(q(2.3, -.4))}M${pt(q(.6, -1.6))}L${pt(q(.6, 1.6))}" stroke="#f4dc92" stroke-width="1.4" opacity=".8"/>`;
      { const [cx, cy] = iso(ox, oz, .2); c += `<ellipse cx="${f1(cx)}" cy="${f1(cy - 3)}" rx="9" ry="5" fill="#f6ecd9" stroke="#c9a77a" stroke-width="1"/><circle cx="${f1(cx + 7)}" cy="${f1(cy - 6)}" r="4.2" fill="#f6ecd9" stroke="#c9a77a" stroke-width="1"/><path d="M${f1(cx + 4.5)} ${f1(cy - 9)}l-2 -3.5l4 1.5z" fill="#c9a77a"/>` +
        `<text x="${f1(cx + 11)}" y="${f1(cy - 13)}" font-size="7" font-weight="700" fill="#6a78c0">z</text><text x="${f1(cx + 15)}" y="${f1(cy - 18)}" font-size="5.5" font-weight="700" fill="#6a78c0">z</text>`; }
      for (const [a, wl, rf] of [[-1.25, '#f6ecd9', '#e59aa9'], [.35, '#bfe0c6', '#f4dc92'], [2.25, '#cdbbe8', '#b0d8ea']]) { const hx = ox + Math.cos(a) * 4, hz = oz + Math.sin(a) * 4; c += box(hx - .35, hz - .35, hx + .35, hz + .35, .7, wl, rf); }
      add(ox + oz, c); }
    // TOKEN-1, the little helper robot, where it waits
    { const [tx, tz] = L.token1, [cx, cy] = iso(tx, tz); add(tx + tz, `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="6" ry="2.4" fill="rgba(0,0,0,.22)"/><rect x="${f1(cx - 6)}" y="${f1(cy - 20)}" width="12" height="11" rx="4.5" fill="#fff" stroke="#2b2b33" stroke-width="1.4"/>` +
      `<rect x="${f1(cx - 4.2)}" y="${f1(cy - 17.4)}" width="8.4" height="4.6" rx="2.3" fill="#2b2f4a"/><circle cx="${f1(cx - 1.8)}" cy="${f1(cy - 15)}" r="1" fill="#8fe8ff"/><circle cx="${f1(cx + 1.8)}" cy="${f1(cy - 15)}" r="1" fill="#8fe8ff"/>` +
      `<path d="M${f1(cx)} ${f1(cy - 20)}v-4" stroke="#2b2b33" stroke-width="1.4"/><circle cx="${f1(cx)}" cy="${f1(cy - 24.5)}" r="1.6" fill="#ffb347"/><path d="M${f1(cx - 3)} ${f1(cy - 9)}h6l-1 6h-4z" fill="#fff" stroke="#2b2b33" stroke-width="1.2"/>`); }
    // the fountain: the marble basin (3.7 m across each way), two bowls on a stem, the golden Token hovering over it, spray
    { let f = ell(0, 0, 3.75, 3.75, '#bdb8aa', '', 0) + ell(0, 0, 3.75, 3.75, '#f2efe8', '', .55) + ell(0, 0, 3.15, 3.15, '#4fb0e6', '', .55) + ell(0, 0, 2.2, 2.2, '#7fd0f5', 'opacity=".6"', .55);
      f += box(-.3, -.3, .3, .3, 1.2, '#e6e1d6', null, .55) + ell(0, 0, 1.5, 1.5, '#d8d3c6', '', 1.2) + ell(0, 0, 1.5, 1.5, '#f2efe8', '', 1.35) + ell(0, 0, 1.25, 1.25, '#4fb0e6', '', 1.35);
      f += box(-.2, -.2, .2, .2, 1.75, '#e6e1d6', null, 1.35) + ell(0, 0, .9, .9, '#f2efe8', '', 1.78) + ell(0, 0, .7, .7, '#4fb0e6', '', 1.78);
      const [cx, cy] = iso(0, 0, 2.95), [wx, wy] = iso(0, 0, 1.9);
      f += `<g class="wm-spray" fill="none" stroke="#e8f8ff" stroke-width="2" stroke-linecap="round"><path d="M${f1(wx)} ${f1(wy)}q-6 -8 -11 4"/><path d="M${f1(wx)} ${f1(wy)}q6 -8 11 4"/></g>`;
      f += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="6" fill="#efc062" stroke="#b8863a" stroke-width="1.4"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="3.8" fill="none" stroke="#fff2b0" stroke-width="1"/><text x="${f1(cx)}" y="${f1(cy + 2.6)}" text-anchor="middle" font-size="7" font-weight="700" fill="#8a5a1a">T</text>`;
      for (const [dx, dy, d] of [[-8, -6, 0], [9, -3, .6], [2, -12, 1.1], [-4, 6, 1.6]]) f += `<circle cx="${f1(cx + dx)}" cy="${f1(cy + dy)}" r="1.6" fill="#fff" class="wm-spark" style="animation-delay:${d}s"/>`;
      add(0, f); }
    // the map board ("you are here" sits on it)
    { const [x, z] = L.mapBoard; add(x + z - .1, box(x - .9, z - .1, x + .9, z + .1, 3.2, '#8a5530', '#a5693a', 1.2) + box(x - .8, z - .05, x - .6, z + .05, 1.2, '#5a3a22') + box(x + .6, z - .05, x + .8, z + .05, 1.2, '#5a3a22')); }
    // the gates, where the lobby's portals are (PORTALS): Airport west, Pune east
    for (const g of L.gates) { const look = GATE_LOOK[g.to] || ['#b28cf0', '#8f6ad8', 'other']; add(g.x + g.z, gate(g.x, g.z, Math.abs(g.x) > Math.abs(g.z) ? 'x' : 'z', look[0], look[2])); }
    // lamps (V_LAMPS), smart benches, fences (V_FENCES), potted plants, people, ducks
    for (const [x, z] of L.lamps) add(x + z, lamp(x, z));
    for (const [x, z, ry] of L.benches) add(x + z, bench(x, z, Math.abs(Math.sin(ry)) < .5));
    for (const [x0, z0, x1, z1] of L.fences) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6)); let f = '';
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; f += line([iso(x, z, 0), iso(x, z, 1)], '#5a5a66', 1.4); }
      for (const y of [.45, .8]) f += line([iso(x0, z0, y), iso(x1, z1, y)], '#a5693a', 1.6);
      add((x0 + x1) / 2 + (z0 + z1) / 2, f); }
    for (const [x, z] of L.pots) add(x + z, bush(x, z, .6, '#ffd84a'));
    for (const [x, z, c] of [[-6, 3, '#e04a5a'], [5, 6, '#4a7ce0'], [-2, -7, '#f0a030'], [7, -2, '#8a5ad8'], [-18, 1.5, '#3fae55'], [26, -1, '#e04a5a'], [1, 18, '#4a7ce0'], [-0.5, 30, '#f0a030'], [17, -6.5, '#2b2b33'], [-15, -5, '#e85aa0'], [-23, -1.2, '#4a7ce0'], [-21.4, 2.2, '#3fae55'], [1, -26, '#e04a5a'], [35, 1, '#8a5ad8'], [-36, -1, '#e8b04a'], [-3.5, 18.5, '#4a7ce0'], [15.5, 22.5, '#e85aa0'], [-1, -44, '#3fae55']]) add(x + z, person(x, z, c));
    { const [cx, cy] = iso(pdx - 2, pdz + 2); add(pdx + pdz + 25, `<g transform="translate(${f1(cx)},${f1(cy)})"><ellipse cx="0" cy="1" rx="7" ry="2" fill="#2f8fd0"/><path d="M-6 -2q0 4 6 4q6 0 6 -4q-2 1 -4 -1z" fill="#fff"/><circle cx="4" cy="-4.5" r="2.6" fill="#3a8a3a"/><path d="M6.4 -4.5l2.6 .8l-2.6 .8z" fill="#f0a030"/><circle cx="4.6" cy="-5" r=".6" fill="#000"/></g>` +
      `<g transform="translate(${f1(cx + 16)},${f1(cy - 8)}) scale(.7)"><path d="M-6 -2q0 4 6 4q6 0 6 -4q-2 1 -4 -1z" fill="#ffe27a"/><circle cx="4" cy="-4.5" r="2.4" fill="#ffe27a"/><path d="M6.2 -4.5l2.4 .8l-2.4 .8z" fill="#f0a030"/></g>`); }
    // ---- greenery: the island's trees where the lobby planted them; bushes scattered on the open lawn ----
    const TREE_PAL = [['#2f7d32', '#3f9a3a', '#5cb848', '#8bd35e'], ['#7d62b0', '#9a80cc', '#b9a1e4', '#dccbf5'], ['#c0607a', '#d87f96', '#ec9fb2', '#fbd0da']];   // green, and the lavender and blossom canopies some of them have
    const RECTS = [[px0 - 1, pz0 - 1, px1 + 1, pz1 + 1], L.station, [-ISL, rz0 - 1.5, ISL, rz1 + 1.5], ...L.roads.map(([a, b, c, d]) => [a - 1, b - 1, c + 1, d + 1]),
      ...L.homes.map((h) => { const [a, b, c, d] = homeRect(h); return [a - 1.2, b - 1.2, c + 1.2, d + 1.4]; }), ...L.stalls.map(({ x, z }) => [x - 2, z - 1.4, x + 2, z + 1.4]),
      [L.spot[0] - 3.8, L.spot[1] - 4, L.spot[0] + 3.8, L.spot[1] + 1], [L.stage[0] - 5.6, L.stage[1] - 4.5, L.stage[0] + 2.4, L.stage[1] + 4.5], [L.lab[0] - 3.2, L.lab[1] - 4, L.lab[0] + 3.2, L.lab[1] + 4],
      [L.board[0] - 4.6, L.board[1] - .8, L.board[0] + 4.6, L.board[1] + 1.4], [L.servers[0] - 2.2, L.servers[1] - 1.8, L.conveyor[1] + 1.4, L.servers[1] + 1.6], [L.ev[0] - 3.4, L.ev[1] - 1.6, L.ev[0] + 3.4, L.ev[1] + 1.6],
      [L.story[0] - 4.8, L.story[1] - 4.8, L.story[0] + 4.8, L.story[1] + 4.8], [L.artWall[0] - 3, L.artWall[1] - .8, L.artWall[0] + 3, L.artWall[1] + .8], ...L.gates.map((g) => [g.x - 3, g.z - 3.5, g.x + 3, g.z + 3.5]), [-7, -13.2, 7, -9.5]];
    const free = (x, z, m) => Math.abs(x) < ISL - 1.5 && Math.abs(z) < ISL - 1.5 && Math.hypot(x - pdx, z - pdz) > pdr + 2 + m && RECTS.every(([a, b, c, d]) => x < a - m || x > c + m || z < b - m || z > d + m);
    const placed = [];
    let trees = L.trees;
    if (trees.length < 10) { trees = [];   // no lobby to read (the map drawn on its own): scatter round trees on the open lawn instead
      for (let n = 0, tries = 0; n < 40 && tries < 3000; tries++) { const x = -ISL + rnd() * 2 * ISL, z = -ISL + rnd() * 2 * ISL; if (free(x, z, 1.2) && !trees.some((p) => Math.hypot(p[0] - x, p[1] - z) < 5.2)) trees.push([x, z, .85 + rnd() * .4]); } }
    for (const [x, z, k] of trees) { placed.push([x, z]); const u = hash(x, z); add(x + z, roundTree(x, z, .55 + .4 * k, TREE_PAL[u < .2 ? 1 : u < .38 ? 2 : 0])); }
    for (let n = 0, tries = 0; n < 55 && tries < 2000; tries++) {
      const x = -ISL + rnd() * 2 * ISL, z = -ISL + rnd() * 2 * ISL; if (!free(x, z, .2) || placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.6)) continue;
      placed.push([x, z]); n++; add(x + z, bush(x, z, .7 + rnd() * .4, rnd() < .4 ? ['#ff7aa2', '#ffd84a', '#fff', '#b98cf0'][Math.floor(rnd() * 4)] : 0)); }
    SP.sort((a, b) => a.d - b.d); s += SP.map((p) => p.s).join('');

    // ---- clouds and birds over everything ----
    s += `<g class="wm-cloud" fill="#fff" opacity=".85">` + [[120, 300, 1], [1150, 468, .8], [560, 760, .9], [880, 60, .7]].map(([x, y, k]) => `<g transform="translate(${x},${y}) scale(${k})"><ellipse cx="0" cy="0" rx="40" ry="14"/><ellipse cx="-14" cy="-10" rx="18" ry="14"/><ellipse cx="12" cy="-14" rx="22" ry="16"/></g>`).join('') + `</g>`;
    s += `<g class="wm-birds" fill="none" stroke="#3b4a5a" stroke-width="1.8" stroke-linecap="round">` + [[760, 60], [782, 70], [770, 84], [300, 640]].map(([x, y]) => `<path d="M${x - 6} ${y}q3 -4 6 0q3 -4 6 0"/>`).join('') + `</g>`;
    // ---- badges, names, pills; each badge and pill is also a click target (HOT): where in the world it takes you ----
    const st = [5, ST.z + 3.4], stall = L.stalls[1] || L.stalls[0] || { x: -21.4, z: 5.6 };
    const BADGES = [
      ['the station', 'train', st[0], st[1], 6.5, L.boardAt],
      ['the fountain', 'fountain', 0, 0, 4.6, [0, 5]],
      ['Token Brew', 'cup', mid(cafeR)[0], mid(cafeR)[1], 5.6, promptAt('Token Brew', 0, 0, [18.1, -8.1])],
      ['the Leaderboard', 'board', L.board[0], L.board[1], 6.6, [L.board[0], L.board[1] + 2.2]],
      ['Spot Shot', 'target', L.spot[0], L.spot[1] - 1.6, 4.9, [L.spot[0], L.spot[1] + 1.15]],
      ['the homes', 'home', mid(homeR)[0], mid(homeR)[1], 4.2, promptAt('Home', 0, 0, [-16.2, -8.2])],
      ['the pond', 'duck', pdx, pdz, 1, promptAt('Pond', 0, 0, [pdx - pdr - .6, pdz])],
      ['the Prompt Lab', 'lab', L.lab[0], L.lab[1], 3.8, promptAt('Prompt Lab', 0, 0, [L.lab[0] - 3.7, L.lab[1]])],
      ['the food stalls', 'food', stall.x, stall.z, 3.1, [stall.x, stall.z - 1.7]],
      ['TOKEN-1', 'bot', L.token1[0], L.token1[1], 4.2, [L.token1[0], L.token1[1] - 2.2]],
    ];
    s += BADGES.map(([, g, x, z, y]) => badge(x, z, y, g)).join('');
    if (bare) return { svg: wrapSvg(defs, s), here: iso(L.mapBoard[0], L.mapBoard[1], 3.2),
      marks: [...L.gates.map((g) => [g.label, iso(g.x, g.z, 13), (GATE_LOOK[g.to] || [, '#8f6ad8'])[1]]), ['Station', iso(0, ST.z + 3.4, 9), '#e04a5a']] };
    s += name(mid(cafeR)[0] - 4, cafeR[1] - 3.5, 4.6, 'Token Brew') + name(L.spot[0] + 1.2, L.spot[1] + 1.6, -1.2, 'Spot Shot') + name(L.board[0], L.board[1] + 1.6, -.6, 'Leaderboard') + name(-27, 25.5, -2.2, 'Homes') + name(pdx, pdz + 10, -1, 'Pond') +
      name(10.5, 1.5, -1.2, 'Plaza', 12) + name(36, (rz0 + rz1) / 2 - 2.5, 0, 'River', 12) + name(stall.x, stall.z + 3.4, -1, 'Food stalls', 12) + name(L.lab[0] + 2, L.lab[1] + 2, 3.5, 'Prompt Lab', 12) + name(L.stage[0] - 2.5, L.stage[1], 5.6, 'Stage', 12) +
      name(L.token1[0], L.token1[1] + 1.4, -1, 'TOKEN-1', 11) + name(L.story[0] + 4.5, L.story[1] - 2, -1, 'Story Corner', 11);
    const PILLS = L.gates.map((g) => [`the ${g.label} portal`, g.x, g.z, 13, g.label, (GATE_LOOK[g.to] || [, '#8f6ad8'])[1], [g.x, g.z]]);
    PILLS.push(['the station', 0, ST.z + 3.4, 9, 'Station', '#e04a5a', L.boardAt]);
    s += PILLS.map(([, x, z, y, text, col]) => pill(x, z, y, text, col)).join('');
    HOT = [...BADGES.map(([label, , x, z, y, to]) => [label, x, z, y, -32, to[0], to[1]]), ...PILLS.map(([label, x, z, y, , , to]) => [label, x, z, y, 0, to[0], to[1]])];
    // ---- you are here: drawn live on top when the map opens (see aim layer below) ----
    // ---- the cards beyond the ways out ----
    const air = L.gates.find((g) => g.to === 'airport'), pune = L.gates.find((g) => g.to === 'pune');
    CARDS.length = 0;
    if (air) s += card(16, 16, 282, iso(air.x, air.z, 7), '#f0a030', 'Airport', pvPlane, [['Calfus US', 'Gate 7 · Pleasanton', '1–2 missions'], ['Calfus Bengaluru', 'Gate 12 · 1st floor', '1–2 missions']], '1–2 missions', { to: 'airport', cta: 'Go to the airport' });
    s += card(984, 16, 282, iso(0, ST.z + 3.4, 7), '#e04a5a', 'Bengaluru Express', pvTrain, [['Calfus Bengaluru', 'The office, by train', '1–2 missions']], '', { to: 'train', cta: 'Ride the train to Bengaluru' });
    if (pune) s += card(984, 540, 282, iso(pune.x, pune.z, 7), '#3fae55', 'Pune', pvCity, [['Calfus HQ', 'Crescent Bay · Balewadi', ''], ['ABZ office', '15th floor', '']], '2–4 missions', { to: 'pune', cta: 'Travel to Pune' });   // its foot level with the map key's
    // ---- legend ----
    { const K = [['train', 'Station'], ['fountain', 'Plaza &amp; fountain'], ['cup', 'Token Brew'], ['board', 'Leaderboard'], ['target', 'Spot Shot'], ['home', 'Homes'], ['duck', 'Pond'], ['food', 'Food stalls'], ['lab', 'Prompt Lab'], ['bot', 'TOKEN-1'], ['portal', 'Portal: travel'], ['pin', 'You are here']];
      const w = 296, h = 30 + Math.ceil(K.length / 2) * 28 + 8, x = 16, y = 800 - 16 - h;
      s += `<g><rect x="${x}" y="${y + 5}" width="${w}" height="${h}" rx="16" fill="rgba(20,50,70,.22)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#fff"/><text x="${x + 16}" y="${y + 24}" font-size="14" font-weight="700" fill="#3f6a1a" letter-spacing="1">MAP KEY</text>` +
        K.map((l, i) => { const lx = x + 12 + (i % 2) * 142, ly = y + 34 + Math.floor(i / 2) * 28; return `<use xlink:href="#g-${l[0]}" x="${lx}" y="${ly}" width="20" height="20"/><text x="${lx + 27}" y="${ly + 15}" font-size="13" font-weight="600" fill="#333">${l[1]}</text>`; }).join('') + '</g>'; }
    // ---- compass rose ----
    { const cx = 374, cy = 730; s += `<g transform="translate(${cx},${cy})"><circle r="30" fill="#fffaf0" stroke="#3b4a5a" stroke-width="2"/><circle r="24" fill="none" stroke="#d9c6a0" stroke-width="1" stroke-dasharray="2 3"/>` +
      `<g transform="scale(1,.58) rotate(-30)">` + '' + `</g>` +
      `<path d="M0 -24L5 0L0 24L-5 0z" fill="#3b4a5a" transform="rotate(-60)"/><path d="M0 -24L5 0L-5 0z" fill="#e8322a" transform="rotate(-60)"/><path d="M-24 0L0 4L24 0L0 -4z" fill="#9aa5b1" transform="rotate(-60)"/><circle r="3" fill="#fff" stroke="#3b4a5a"/>` +
      `<text x="${f1(Math.sin(-60 * Math.PI / 180) * -0 + 0)}" y="0" font-size="0"></text><text transform="translate(${f1(-Math.cos(Math.PI / 6) * 38)},${f1(-Math.sin(Math.PI / 6) * 38 + 5)})" text-anchor="middle" font-size="14" font-weight="700" fill="#e8322a">N</text></g>`; }
    return wrapSvg(defs, s);
  }

  const el = document.createElement('div'); el.className = 'wm-back'; el.hidden = true;
  el.innerHTML = `<div class="wm-card" role="dialog" aria-label="Lobby map"><div class="wm-head"><h2>TokenFall Lobby</h2><span class="wm-sub">Click a place (or the grass) to run there, or a card to travel</span><button type="button" class="wm-x">Close <kbd>M</kbd></button></div><div class="wm-map"></div></div>`;
  document.getElementById('ui').appendChild(el);
  let drawn = false, cache = '';
  const markup = () => cache || (cache = svg());
  // ---- click to go: places on the map (their badge or pill, and where in the world you end up), else any open ground ----
  const SVGNS = 'http://www.w3.org/2000/svg';
  let svgEl = null, aim = null, me = null, target = null;
  const toSvg = (e) => { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); };
  const ground = (px, py) => { const u = (px - OX) / (.866 * S), v = (py - OY) / (.5 * S); return [(u + v) / 2, (v - u) / 2]; };
  const pick = (e) => {
    if (!here()) return null;
    const p = toSvg(e);
    const card = CARDS.find((k) => p.x >= k.x && p.x <= k.x + k.w && p.y >= k.y && p.y <= k.y + k.h);
    if (card) return { card };
    for (const [label, ax, az, ay, dy, wx, wz] of HOT) { const [cx, cy] = iso(ax, az, ay); if (Math.abs(p.x - cx) < (dy ? 22 : 60) && Math.abs(p.y - (cy + dy)) < (dy ? 26 : 18)) return { label, x: wx, z: wz, hot: true }; }
    const [x, z] = ground(p.x, p.y);
    if (Math.abs(x) > 47 || Math.abs(z) > 47) return null;
    return { label: 'there', x, z, hot: false };
  };
  const drawAim = (t) => {
    for (const g of svgEl.querySelectorAll('.wm-go')) g.classList.toggle('on', !!(t && t.card && t.card.to === g.dataset.go));
    if (!t) { aim.style.display = 'none'; return; }
    if (t.card) {   // a card: it lifts, and a pill at its foot says where a click takes you
      const k = t.card, w = k.cta.length * 7.4 + 44;
      aim.style.display = '';
      aim.innerHTML = `<g transform="translate(${f1(k.x + k.w / 2)},${f1(k.y + k.h - 4)})"><rect x="${f1(-w / 2)}" y="-13" width="${f1(w)}" height="26" rx="13" fill="#2b2b33"/>` +
        `<text x="-8" y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${k.cta}</text><path d="M${f1(w / 2 - 22)} -4l5 4l-5 4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      return;
    }
    const [cx, cy] = iso(t.x, t.z), text = t.hot ? `Go to ${t.label}` : 'Run here', w = text.length * 7.4 + 26;
    aim.style.display = '';
    aim.innerHTML = `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="14" ry="7" fill="rgba(255,210,122,.35)" stroke="#ffb02e" stroke-width="3"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="2.5" fill="#ffb02e"/>` +
      `<g transform="translate(${f1(cx)},${f1(cy - 30)})"><rect x="${f1(-w / 2)}" y="-13" width="${f1(w)}" height="26" rx="13" fill="#2b2b33"/><text y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${text}</text></g>`;
  };
  const drawMe = () => {
    const h = typeof hero !== 'undefined' && hero ? [hero.x, hero.y] : [-3.9, 10.9], [cx, cy] = iso(h[0], h[1], 3.2);
    me.innerHTML = `<g transform="translate(${f1(cx)},${f1(cy)})"><path d="M0 0c-3-6-14-14-14-25a14 14 0 0 1 28 0c0 11-11 19-14 25z" fill="#e8322a" stroke="#fff" stroke-width="3"/><circle cy="-25" r="5.5" fill="#fff"/>` +
      `<g transform="translate(-114,-40)"><rect x="0" y="-12" width="96" height="24" rx="12" fill="#2b2b33"/><text x="48" y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">You are here</text></g></g>`;
  };
  const wire = () => {
    svgEl = el.querySelector('.wm-map svg'); svgEl.style.cursor = 'pointer';
    me = document.createElementNS(SVGNS, 'g'); aim = document.createElementNS(SVGNS, 'g'); aim.style.pointerEvents = 'none'; me.style.pointerEvents = 'none'; svgEl.append(me, aim);
    svgEl.addEventListener('mousemove', (e) => { target = pick(e); drawAim(target); svgEl.style.cursor = target ? 'pointer' : 'not-allowed'; });
    svgEl.addEventListener('mouseleave', () => { target = null; drawAim(null); });
    svgEl.addEventListener('click', (e) => {
      const t = pick(e); if (!t) return;
      e.stopPropagation(); close();
      if (t.card) return goCard(t.card.to);
      if (!walkStartAt(t.x, t.z, t.hot ? t.label : 'that spot')) log('', "Can't get there from here.", true);
    });
  };
  // a card is the trip itself, not a walk to its gate. The airport and Pune: through their portal at once, to choose there (a gate, an office);
  // the Bengaluru Express goes one place only, so its card takes you all the way: run to the train, step aboard, ride (station.js ride)
  const goCard = (to) => {
    if (to === 'train') { if (!(window.lobbyStation && lobbyStation.ride())) log('', "Can't get to the train from here.", true); return; }
    const p = PORTALS.find((q) => q.zone === 'lobby' && q.to === to);
    if (p && !traveling) travel(p);
  };
  // away from the lobby (M works everywhere) it is a map to look at: no pin, nothing to click
  const here = () => typeof zone === 'undefined' || zone === 'lobby';
  const open = () => {
    if (window.ZoneMaps && ZoneMaps.has(zone) && ZoneMaps.open()) return;   // every place, the lobby too, has its top-down map (zone-maps.js); this file keeps the board's picture (boardArt)
    if (!drawn) { el.querySelector('.wm-map').innerHTML = markup(); drawn = true; wire(); }
    me.style.display = here() ? '' : 'none'; drawMe(); drawAim(null);
    el.querySelector('.wm-sub').textContent = here() ? 'Click a place (or the grass) to run there, or a card to travel' : 'The lobby: you are away. Come back through a portal (or the train) to run about it';
    el.hidden = false; window.TokenFall.lockPlayer(true);
  };
  const close = () => { if (el.hidden) return; el.hidden = true; window.TokenFall.lockPlayer(false); };
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.wm-x')) close(); });
  addEventListener('keydown', (e) => { if (el.hidden) return; if (!e.repeat && ['KeyM', 'KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) close(); e.stopImmediatePropagation(); e.preventDefault(); }, true);
  window.WorldMap = { open, close, svg: markup, boardArt: () => svg(true) };   // main.js makes TF later than this file loads
})();
