import { THREE, C, clamp, mix, mat, phys, glow, mesh, box, cyl, v3, tex, rnd, F, light, skyDome } from '../engine/lib.js';
export function inst(geo, m, list) {
  const o = new THREE.InstancedMesh(geo, m, list.length);
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  list.forEach((l, i) => {
    e.set(...(l.r || [0, 0, 0]));
    M.compose(v3(...l.p), q.setFromEuler(e), Array.isArray(l.s) ? v3(...l.s) : v3(l.s || 1, l.s || 1, l.s || 1));
    o.setMatrixAt(i, M);
    if (l.c) o.setColorAt(i, new THREE.Color(l.c));
  });
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  return o;
}
export function newScene({ top = C.sky, bot = C.haze, mid = '#dff0b8', fog = [40, 260], env } = {}) {
  const s = new THREE.Scene();
  s.add(skyDome(top, bot, mid));
  s.fog = new THREE.Fog(bot, ...fog);
  return s;
}
export function roadWorld({ x0 = -80, x1 = 620, trees = true, skip = null, night = false, sky = null, ground = '#c2da84' } = {}) {
  const s = newScene(
    night
      ? { top: '#2a1830', bot: '#9b5a78', mid: '#5b2f55', fog: [30, 240] }
      : sky
        ? { top: sky[0], mid: sky[1], bot: sky[2] }
        : {},
  );
  const len = x1 - x0,
    cx = (x0 + x1) / 2;
  const gtex = tex(512, 512, (g, w) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#f1f5e2' : '#e2ecc9';
      g.fillRect(i * 64, 0, 64, w);
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd(i) > 0.5 ? 'rgba(110,140,60,.13)' : 'rgba(255,255,230,.18)';
      g.fillRect(rnd(i + 9) * w, rnd(i + 77) * w, 2, 7);
    }
  });
  gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
  gtex.repeat.set(len / 40, 14);
  const gr = mesh(
    new THREE.PlaneGeometry(len + 600, 560),
    mat(night ? '#7d8a63' : ground, { map: gtex, roughness: 1 }),
    [cx, -0.06, 0],
    [-Math.PI / 2, 0, 0],
  );
  gr.castShadow = false;
  s.add(gr);
  const rt = tex(512, 512, (g, w) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) {
      const k = rnd(i * 3);
      g.fillStyle = k > 0.5 ? 'rgba(255,240,245,.16)' : 'rgba(40,20,38,.16)';
      g.fillRect(rnd(i + 3) * w, rnd(i + 51) * w, 1 + k * 2, 1 + k * 2);
    }
    for (const y of [150, 205, 310, 365]) {
      g.fillStyle = 'rgba(40,18,36,.10)';
      g.fillRect(0, y, w, 26);
    }
  });
  rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
  rt.repeat.set(len / 8, 1);
  const rd = mesh(new THREE.PlaneGeometry(len, 8.4), mat(C.road, { map: rt, roughness: 0.92 }), [cx, 0, 0], [-Math.PI / 2, 0, 0]);
  rd.castShadow = false;
  s.add(rd);
  s.road = rd;
  for (const z of [-5.1, 5.1]) {
    const v = mesh(new THREE.PlaneGeometry(len, 1.9), mat('#dba0ab', { roughness: 1 }), [cx, -0.02, z], [-Math.PI / 2, 0, 0]);
    v.castShadow = false;
    s.add(v);
  }
  const ln = mat('#fff0ee', { roughness: 0.7 }),
    L = [];
  for (let x = x0; x < x1; x += 6) L.push({ p: [x, 0.012, 0], s: [2.6, 0.012, 0.14], c: C.amber });
  for (const z of [-3.85, 3.85]) L.push({ p: [cx, 0.012, z], s: [len, 0.012, 0.13], c: '#fff0ee' });
  s.add(inst(box(1, 1, 1), mat('#ffffff', { roughness: 0.7 }), L));
  const T = [],
    K = [],
    P = [],
    R = [],
    HL = [],
    BU = [];
  const ok = (x, z) => !skip || !skip(x, z);
  for (let i = 0; i < (trees ? 230 : 60); i++) {
    const x = x0 + rnd(i) * len,
      sd = rnd(i + 400) > 0.5 ? 1 : -1,
      z = sd * (11 + Math.pow(rnd(i + 90), 1.8) * 85),
      h = 2.6 + rnd(i + 20) * 3.6;
    if (!ok(x, z)) continue;
    K.push({ p: [x, h * 0.18, z], s: [0.17, h * 0.4, 0.17] });
    const cc = ['#8fb653', '#a9c95e', '#6f9a45', '#f2a8b8', '#c9d96b'][Math.floor(rnd(i + 7) * 5)];
    T.push({ p: [x, h * 0.62, z], s: [h * 0.27, h * 0.46, h * 0.27], c: cc });
    T.push({ p: [x + 0.35, h * 0.42, z + 0.25 * sd], s: [h * 0.21, h * 0.27, h * 0.21], c: cc });
  }
  for (let i = 0; i < 150; i++) {
    const x = x0 + rnd(i + 900) * len,
      sd = rnd(i + 940) > 0.5 ? 1 : -1,
      z = sd * (6.9 + rnd(i + 77) * 7);
    if (ok(x, z))
      BU.push({
        p: [x, 0.16, z],
        s: [0.5 + rnd(i) * 0.7, 0.35 + rnd(i + 1) * 0.35, 0.5 + rnd(i + 2) * 0.6],
        c: rnd(i + 3) > 0.7 ? '#f4a6b5' : '#8db04f',
      });
  }
  s.add(
    inst(new THREE.IcosahedronGeometry(1, 3), mat('#ffffff', { roughness: 0.95 }), T),
    inst(cyl(1, 1.3, 1, 8), mat('#8a5b52'), K),
    inst(new THREE.IcosahedronGeometry(1, 2), mat('#ffffff', { roughness: 0.95 }), BU),
  );
  for (let x = x0 + 10; x < x1; x += 34) {
    if (!ok(x, -7.6)) continue;
    P.push({ p: [x, 3.6, -7.6], s: [0.12, 7.2, 0.12] }, { p: [x, 6.6, -7.6], s: [0.07, 0.12, 2.2].map((q) => q) });
  }
  s.add(
    inst(
      cyl(1, 1.2, 1, 12),
      mat('#9a6a66'),
      P.filter((_, i) => i % 2 == 0),
    ),
    inst(
      box(1, 1, 1),
      mat('#7a4c55'),
      P.filter((_, i) => i % 2),
    ),
  );
  for (let x = x0; x < x1; x += 13) R.push({ p: [x, 0.42, 5.7], s: [0.07, 0.85, 0.12] });
  s.add(
    inst(
      box(1, 1, 1),
      mat('#fbeff0'),
      R.filter((q) => ok(q.p[0], 5.7)),
    ),
    inst(
      box(1, 1, 1),
      mat(C.amber, { emissive: C.amber, emissiveIntensity: 0.35 }),
      R.filter((q) => ok(q.p[0], 5.7)).map((q) => ({ p: [q.p[0], 0.72, 5.7], s: [0.085, 0.12, 0.135] })),
    ),
  );
  for (let i = 0; i < 26; i++) {
    const x = x0 - 100 + rnd(i + 5) * (len + 300),
      sd = i % 2 ? 1 : -1;
    HL.push({
      p: [x, -6 - rnd(i) * 8, sd * (130 + rnd(i + 31) * 110)],
      s: [60 + rnd(i + 8) * 50, 22 + rnd(i + 2) * 20, 42],
      c: night ? '#4b3047' : ['#b9d078', '#d6e08e', '#f3bfc0', '#9dbd62'][i % 4],
    });
  }
  s.add(inst(new THREE.SphereGeometry(1, 28, 18), mat('#ffffff', { roughness: 1 }), HL));
  const cl = [];
  for (let i = 0; i < 16; i++) {
    const x = x0 + rnd(i + 61) * (len + 200),
      z = (i % 2 ? 1 : -1) * (150 + rnd(i + 3) * 200),
      y = 62 + rnd(i + 4) * 50;
    for (let j = 0; j < 4; j++)
      cl.push({ p: [x + j * 13 - 20, y + rnd(i * 4 + j) * 5, z], s: [13 + rnd(i + j) * 7, 6 + rnd(i + j + 4) * 3, 9] });
  }
  if (!night) s.add(inst(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#fdf6f2', fog: false }), cl));
  s.sun = light(s, night ? { sun: '#ffb9a0', si: 1.5, sky: '#7a4a80', gr: '#5a2f48', hi: 1.3 } : {});
  return s;
}
