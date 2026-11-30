// The four glitches as glossy toy models (the same vinyl look as the characters), and their still icons for the
// "glitch logged" card and the Glitch Log. Browser only: window.ArenaModels (needs three.js and model-snapshot.js).
(function () {
  const ICON_BOX = { w: 30, h: 22 };
  const TOY = { roughness: .42, clearcoat: .7, clearcoatRoughness: .25 };
  const BEVEL = .7;

  // a box with rounded edges: a rounded rectangle, extruded with a bevel of corner radius r
  const roundedBox = (THREE, w, h, d, r) => {
    const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + iw, y - r); s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y); s.lineTo(x + iw + r, y + ih); s.quadraticCurveTo(x + iw + r, y + ih + r, x + iw, y + ih + r);
    s.lineTo(x, y + ih + r); s.quadraticCurveTo(x - r, y + ih + r, x - r, y + ih); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * r * BEVEL), bevelEnabled: true, bevelSize: r * BEVEL, bevelThickness: r * BEVEL, bevelSegments: 5, curveSegments: 10 });
    g.center();
    return g;
  };

  const kit = (THREE) => {
    const toy = (color, o = {}) => new THREE.MeshPhysicalMaterial({ ...TOY, color, metalness: 0, ...o });
    const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
    const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 32, 24), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
    const rounded = (w, h, d, r, mat) => mesh(roundedBox(THREE, w, h, d, r), mat);
    const eye = (x, y, z, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      g.add(sph(.075 * s, toy(0x241a30, { roughness: .15, clearcoat: 1 }), 0, 0, 0, 1, 1.35, .6));
      g.add(sph(.026 * s, new THREE.MeshBasicMaterial({ color: 0xffffff }), .022 * s, .04 * s, .04 * s));
      return g;
    };
    const cheek = (x, y, z) => { const m = sph(.06, toy(0xff9fbd, { transparent: true, opacity: .75, clearcoat: 0 }), x, y, z, 1.4, .7, .3); m.castShadow = false; return m; };
    const smile = (r, tube, color, x, y, z) => { const m = mesh(new THREE.TorusGeometry(r, tube, 8, 16, Math.PI), toy(color)); m.position.set(x, y, z); m.rotation.z = Math.PI; return m; };
    return { toy, mesh, sph, rounded, eye, cheek, smile };
  };

  const SHAPES = {
    fog: (THREE, k) => {
      const g = new THREE.Group(), m = k.toy(0xe6dcff, { roughness: .55 });
      [[0, .78, 0, .5], [-.42, .62, .05, .36], [.44, .64, .02, .38], [-.18, .4, .18, .34], [.2, .42, .2, .36], [.05, 1.12, -.05, .3], [-.3, .98, -.1, .26], [.34, .98, -.08, .27]].forEach(([x, y, z, r]) => g.add(k.sph(r, m, x, y, z)));
      g.add(k.eye(-.17, .8, .47), k.eye(.17, .8, .47), k.cheek(-.32, .66, .42), k.cheek(.32, .66, .42), k.smile(.06, .018, 0x3a2a50, 0, .64, .5));
      return g;
    },
    slate: (THREE, k) => {
      const g = new THREE.Group(), sheet = k.rounded(1, 1.25, .14, .07, k.toy(0xfbf6e8, { roughness: .6, clearcoat: .3 })); sheet.position.y = .8; g.add(sheet);
      const fold = k.mesh(new THREE.ConeGeometry(.16, .02, 3), k.toy(0xe4d8bc), .38, 1.33, .08); fold.rotation.set(Math.PI / 2, 0, Math.PI / 4); g.add(fold);
      [[-.22, 1.15, .22], [.05, 1.15, .22], [-.1, .45, .3]].forEach(([x, y, w]) => { const l = k.rounded(w, .035, .02, .012, k.toy(0xc9c0e6)); l.position.set(x, y, .08); g.add(l); });
      g.add(k.smile(.07, .02, 0x3a3040, -.19, .86, .09), k.smile(.07, .02, 0x3a3040, .19, .86, .09), k.cheek(-.3, .72, .08), k.cheek(.3, .72, .08), k.sph(.045, k.toy(0x3a3040), 0, .66, .08, 1, .8, .4));
      return g;
    },
    loop: (THREE, k) => {
      const g = new THREE.Group();
      g.add(k.mesh(new THREE.TorusGeometry(.5, .2, 32, 64), k.toy(0xffad42), 0, .85, 0));
      const stripe = k.mesh(new THREE.TorusGeometry(.5, .205, 8, 64, Math.PI * .5), k.toy(0xffd9a0), 0, .85, 0); stripe.rotation.z = Math.PI * .35; g.add(stripe);
      g.add(k.eye(-.13, 1.36, .17, .9), k.eye(.13, 1.36, .17, .9), k.smile(.04, .014, 0x3a2010, 0, 1.27, .2));
      return g;
    },
    pilot: (THREE, k) => {
      const g = new THREE.Group();
      g.add(k.sph(.55, k.toy(0x4fd8c7), 0, .78, 0));
      const visor = k.rounded(.72, .3, .3, .14, k.toy(0x10262a, { roughness: .1, clearcoat: 1 })); visor.position.set(0, .82, .42); g.add(visor);
      [-.16, .16].forEach((x) => { const e = k.rounded(.13, .07, .04, .03, new THREE.MeshBasicMaterial({ color: 0xff6a5a })); e.position.set(x, .83, .58); g.add(e); });
      g.add(k.mesh(new THREE.CylinderGeometry(.04, .04, .3, 12), k.toy(0x7d8a9a, { metalness: .6 }), 0, 1.45, 0));
      const prop = k.rounded(1.4, .08, .16, .04, k.toy(0x9aa6b8, { metalness: .4 })); prop.position.y = 1.6; prop.name = 'prop'; g.add(prop);
      return g;
    },
  };

  const glitch = (THREE, shape) => (SHAPES[shape] || SHAPES.fog)(THREE, kit(THREE));

  const icons = {};
  const icon = (shape, scale) => {
    const THREE = window.THREE;
    if (!icons[shape]) { const m = glitch(THREE, shape); m.rotation.y = -.3; icons[shape] = window.ModelSnapshot.take(THREE, m); }
    return window.ModelSnapshot.copy(icons[shape], ICON_BOX.w * scale, ICON_BOX.h * scale);
  };

  window.ArenaModels = { kit, glitch, icon };
})();
