import { THREE, C, clamp, mix, mat, phys, glow, mesh, box, cyl, v3, tex, rnd, F, rr } from '../engine/lib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const spl = (K, x) => {
  // smooth interpolation of station rows
  let i = 0;
  while (i < K.length - 2 && x < K[i + 1][0]) i++;
  const a = K[Math.max(0, i - 1)],
    b = K[i],
    c = K[i + 1],
    d = K[Math.min(K.length - 1, i + 2)];
  const u = clamp((x - b[0]) / (c[0] - b[0]));
  return b.map((_, j) => {
    const m1 = (c[j] - a[j]) * 0.5,
      m2 = (d[j] - b[j]) * 0.5,
      u2 = u * u,
      u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m2;
  });
};
function loft(xs, ring) {
  const P = [],
    I = [];
  let n = 0;
  xs.forEach((x) => {
    const r = ring(x);
    n = r.length;
    r.forEach((p) => P.push(x, p[1], p[0]));
  });
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j,
        b = a + 1,
        c = a + n,
        d = c + 1;
      I.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const rng = (a, b, n) => [...Array(n + 1)].map((_, i) => mix(a, b, i / n));
const BODY = [
  [2.31, 0.46, 0.4, 0.6],
  [2.24, 0.68, 0.27, 0.71],
  [2.08, 0.8, 0.2, 0.78],
  [1.6, 0.865, 0.19, 0.88],
  [1.05, 0.88, 0.19, 0.965],
  [0.3, 0.89, 0.19, 0.965],
  [-0.6, 0.89, 0.19, 0.975],
  [-1.5, 0.88, 0.19, 1.01],
  [-1.95, 0.845, 0.22, 1.02],
  [-2.2, 0.75, 0.29, 0.95],
  [-2.29, 0.56, 0.38, 0.84],
  [-2.33, 0.25, 0.5, 0.72],
];
const TOP = [
  [1.12, 0.78, 0.97, 0.955],
  [0.75, 0.77, 1.17, 0.965],
  [0.38, 0.76, 1.345, 0.97],
  [0.05, 0.755, 1.425, 0.97],
  [-0.4, 0.75, 1.455, 0.975],
  [-0.85, 0.745, 1.425, 0.98],
  [-1.25, 0.735, 1.31, 0.99],
  [-1.6, 0.72, 1.135, 1.0],
  [-1.85, 0.7, 1.02, 1.01],
];
const sect = (x) => {
  const [, w, b, t] = spl(BODY, x),
    h = t - b;
  const half = [
    [0, b],
    [0.7 * w, b],
    [0.93 * w, b + 0.03],
    [0.985 * w, b + 0.14 * h],
    [w, b + 0.4 * h],
    [0.995 * w, b + 0.62 * h],
    [0.975 * w, b + 0.8 * h],
    [0.93 * w, b + 0.925 * h],
    [0.82 * w, b + 0.985 * h],
    [0.5 * w, b + h * 1.012],
    [0, b + h * 1.02],
  ];
  return [
    ...half
      .slice(1)
      .reverse()
      .map((p) => [-p[0], p[1]])
      .reverse()
      .reverse(),
    ...[],
  ].concat(half.map((p) => p)).length
    ? [
        ...half
          .map((p) => p)
          .reverse()
          .map((p) => [-p[0], p[1]]),
        ...half.slice(1),
      ]
    : half;
};
const gsect = (x, k = 1) => {
  const [, w, t, b] = spl(TOP, x),
    h = t - b;
  const half = [
    [w * k, b],
    [w * 0.985 * k, b + 0.2 * h],
    [w * 0.9 * k, b + 0.62 * h],
    [w * 0.8 * k, b + 0.9 * h],
    [w * 0.7 * k, b + 0.985 * h],
    [w * 0.4 * k, b + h * 1.02],
    [0, b + h * 1.035],
  ];
  return [...half.map((p) => [-p[0], p[1]]), ...half.slice(0, -1).reverse()];
};
const arch = (x, z) => {};
function wheel() {
  const g = new THREE.Group();
  const pr = [
    [0.2, -0.1],
    [0.27, -0.105],
    [0.305, -0.085],
    [0.318, -0.04],
    [0.318, 0.04],
    [0.305, 0.085],
    [0.27, 0.105],
    [0.2, 0.1],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const ty = mesh(new THREE.LatheGeometry(pr, 40), mat('#2a1d27', { roughness: 0.9 }));
  ty.rotation.x = Math.PI / 2;
  g.add(ty);
  const rim = mat('#e6dbe0', { metalness: 0.75, roughness: 0.28 });
  g.add(mesh(new THREE.TorusGeometry(0.205, 0.016, 10, 40), rim, [0, 0, 0.085]));
  g.add(mesh(cyl(0.2, 0.2, 0.05, 36), mat('#4a3946', { metalness: 0.5, roughness: 0.5 }), [0, 0, 0.02], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 5; i++) {
    const s = mesh(
      box(0.19, 0.042, 0.03),
      rim,
      [0.1 * Math.cos(i * 1.2566), 0.1 * Math.sin(i * 1.2566), 0.078],
      [0, 0, i * 1.2566],
    );
    g.add(s);
  }
  g.add(mesh(cyl(0.042, 0.05, 0.04, 20), rim, [0, 0, 0.085], [Math.PI / 2, 0, 0]));
  return g;
}
export function makeCar(color = C.car, { detail = true } = {}) {
  const car = new THREE.Group();
  const B = {};
  const M = {
    paint: phys(color, { metalness: 0.35, roughness: 0.32, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#33232f',
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1,
      transparent: true,
      opacity: 0.82,
      envMapIntensity: 1.5,
    }),
    dark: mat('#2b1c28', { roughness: 0.8 }),
    trim: mat('#d9ccd2', { metalness: 0.8, roughness: 0.25 }),
    head: mat('#fff6ea', { emissive: '#fff0d0', emissiveIntensity: 0.55, roughness: 0.15 }),
    tail: mat('#ff4a4f', { emissive: '#ff2b3a', emissiveIntensity: 0.5, roughness: 0.25 }),
    amb: mat('#ffb63d', { emissive: C.amber, emissiveIntensity: 0.4, roughness: 0.3 }),
    seam: mat('#5c1029', { roughness: 0.9 }),
  };
  const add = (k, g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    const m = new THREE.Matrix4().compose(v3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(...s));
    g = g.clone();
    if (!g.index) {
      const n = g.attributes.position.count;
      g.setIndex([...Array(n).keys()]);
    }
    g.applyMatrix4(m);
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    (B[k] ??= []).push(g);
  };
  add('paint', loft(rng(2.31, -2.33, 70), sect));
  // caps
  const cap = (x) => {
    const r = sect(x);
    const s = new THREE.Shape(r.map((p) => new THREE.Vector2(p[0], p[1])));
    return new THREE.ShapeGeometry(s);
  };
  add('paint', cap(2.31), [2.31, 0, 0], [0, Math.PI / 2, 0], [-1, 1, 1]);
  add('paint', cap(-2.33), [-2.33, 0, 0], [0, Math.PI / 2, 0], [-1, 1, 1]);
  add(
    'glass',
    loft(rng(1.1, -1.83, 40), (x) => gsect(x, 1)),
  );
  const roof = (x) =>
    gsect(x, 1.012)
      .slice(3, -3)
      .map((p) => [p[0], p[1] + 0.008]);
  add('paint', loft(rng(0.3, -0.98, 20), roof));
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), 16, r, 8);
  const gp = (x, j, s) => {
    const r = gsect(x, 1.01)[j];
    return [x, r[1], Math.abs(r[0]) * s];
  };
  for (const s of [-1, 1]) {
    add('paint', tube([gp(1.08, 0, s), gp(0.7, 1, s), gp(0.45, 2, s), gp(0.3, 3, s)], 0.032));
    add('paint', tube([gp(-0.98, 3, s), gp(-1.25, 2, s), gp(-1.55, 1, s), gp(-1.8, 0, s)], 0.06));
    add('dark', tube([gp(-0.22, 0, s), gp(-0.22, 1, s), gp(-0.22, 2, s), gp(-0.22, 3, s)], 0.034));
    add('trim', box(2.5, 0.012, 0.012), [-0.3, 0.985, 0.782 * s]);
    for (const wx of [1.42, -1.36]) {
      add('dark', cyl(0.365, 0.365, 0.16, 40), [wx, 0.33, 0.818 * s], [Math.PI / 2, 0, 0]);
      add('paint', new THREE.TorusGeometry(0.37, 0.028, 8, 40, Math.PI * 1.16), [wx, 0.33, 0.892 * s], [0, 0, -0.25]);
    }
    for (const x of [0.86, -0.24, -1.02]) add('seam', box(0.009, 0.62, 0.012), [x, 0.63, 0.886 * s]);
    add('seam', box(1.9, 0.008, 0.012), [-0.08, 0.325, 0.886 * s]);
    for (const x of [0.02, -0.82]) add('paint', box(0.17, 0.03, 0.03), [x, 0.82, 0.9 * s]);
    add('paint', new THREE.SphereGeometry(0.1, 20, 14), [0.72, 1.03, 0.95 * s], [0, 0, 0], [0.75, 0.72, 1.05]);
    add('dark', box(0.05, 0.03, 0.12), [0.74, 0.99, 0.86 * s]);
    add('head', new THREE.SphereGeometry(0.15, 24, 16), [2.12, 0.645, 0.6 * s], [0, 0.42 * s, -0.2], [0.62, 0.62, 1.25]);
    add('amb', new THREE.SphereGeometry(0.06, 16, 12), [2.1, 0.6, 0.775 * s], [0, 0.7 * s, 0], [0.7, 0.8, 1]);
    add('tail', cyl(0.11, 0.11, 0.08, 28), [-2.255, 0.77, 0.58 * s], [0, 0, Math.PI / 2 + 0.1]);
    add('amb', cyl(0.05, 0.05, 0.1, 20), [-2.255, 0.77, 0.58 * s], [0, 0, Math.PI / 2 + 0.1]);
    add('head', cyl(0.045, 0.045, 0.03, 18), [2.235, 0.36, 0.56 * s], [0, 0, Math.PI / 2]);
  }
  add('dark', box(0.05, 0.085, 0.82), [2.285, 0.545, 0]);
  add('trim', box(0.05, 0.02, 0.86), [2.297, 0.56, 0]);
  add('dark', box(0.05, 0.12, 0.95), [2.275, 0.34, 0]);
  add('seam', box(0.008, 0.008, 1.36), [1.02, 0.985, 0]);
  add('trim', box(0.02, 0.1, 0.4), [-2.345, 0.6, 0]);
  add('trim', box(0.016, 0.1, 0.3), [2.325, 0.43, 0]);
  car.parts = [];
  for (const k in B) {
    const g = mergeGeometries(B[k]);
    const o = mesh(g, M[k]);
    g.userData.b = g.attributes.position.array.slice();
    g.userData.n = g.attributes.normal.array.slice();
    car.add(o);
    car.parts.push(o);
    o.name = k;
  }
  {
    const o = car.parts.find((o) => o.name === 'paint'),
      b = o.geometry.userData.b,
      I = [...o.geometry.index.array],
      K = [];
    for (let i = 0; i < I.length; i += 3) {
      let ok = true;
      for (let j = 0; j < 3; j++) {
        const k = I[i + j] * 3;
        if (!(b[k] > 1.0 || (b[k] > 0.6 && Math.abs(b[k + 2]) > 0.86 && b[k + 1] > 0.94))) ok = false;
      }
      if (ok) K.push(I[i], I[i + 1], I[i + 2]);
    }
    const A = o.geometry.index.clone(),
      B2 = new THREE.BufferAttribute(new Uint32Array(K), 1);
    car.hoodOnly = (v) => {
      o.geometry.setIndex(v ? B2 : A);
    };
  }
  car.M = M;
  car.wheels = [];
  for (const [x, s] of [
    [1.42, 1],
    [1.42, -1],
    [-1.36, 1],
    [-1.36, -1],
  ]) {
    const h = new THREE.Group();
    h.position.set(x, 0.318, 0.832 * s);
    const w = wheel();
    const sp = new THREE.Group();
    sp.add(w);
    if (s < 0) w.rotation.y = Math.PI;
    h.add(sp);
    h.sp = sp;
    h.base = h.position.clone();
    car.add(h);
    car.wheels.push(h);
  }
  car.roll = (d) => car.wheels.forEach((h) => (h.sp.rotation.z = -d / 0.318));
  let last = 0;
  const z0 = 0.22;
  car.crush = (a) => {
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    for (const o of car.parts) {
      const g = o.geometry,
        b = g.userData.b,
        p = g.attributes.position.array;
      for (let i = 0; i < b.length; i += 3) {
        let x = b[i],
          y = b[i + 1],
          z = b[i + 2];
        const d = z - z0;
        if (x > 0.55) {
          const xn = (x - 0.55) / 1.76,
            D = a * (0.98 * Math.exp(-(d * d) / 0.16) + 0.34);
          const y1 = clamp((y - 0.6) / 0.35);
          x = 0.55 + xn * (1.76 - D);
          y += a * (0.34 * Math.sin(Math.PI * Math.min(1, xn * 1.1)) * y1 * Math.exp((-d * d) / 0.6) - 0.06 * xn * (1 - y1));
          const nz = Math.sin(b[i] * 17 + z * 11) * Math.cos(z * 19 + y * 9);
          x += a * 0.045 * nz * xn;
          y += a * 0.035 * Math.cos(b[i] * 21 + z * 7) * xn;
          z += a * (z > z0 ? 0.1 : -0.1) * Math.sin(Math.PI * xn) * 0.8;
        }
        p[i] = x;
        p[i + 1] = y;
        p[i + 2] = z;
      }
      g.attributes.position.needsUpdate = true;
      if (a <= 0) g.attributes.normal.array.set(g.userData.n);
      else g.computeVertexNormals();
      g.attributes.normal.needsUpdate = true;
    }
    car.wheels[0].position.x = car.wheels[0].base.x - 0.42 * a;
    car.wheels[0].rotation.y = 0.5 * a;
    car.wheels[1].position.x = car.wheels[1].base.x - 0.16 * a;
    car.wheels[1].rotation.y = 0.18 * a;
  };
  return car;
}
// ---------- cockpit (car-local; driver's eye ~ (-.22,1.17,-.37))
export const LOGO = [
  [
    [6, 14],
    [6, 28],
  ],
  [
    [6, 21],
    [12, 21],
  ],
  [
    [12, 16],
    [17, 16],
    [17, 11],
    [25, 11],
    [25, 7],
    [35, 7],
    [35, 11],
    [43, 11],
    [47, 15],
    [52, 15],
    [52, 12],
    [57, 12],
    [57, 30],
    [52, 30],
    [52, 26],
    [47, 26],
    [42, 33],
    [21, 33],
    [17, 28],
    [12, 28],
    [12, 16],
  ],
];
export function drawLogo(g, x, y, s, col, lw = 4) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.translate(-31.5, -20);
  g.strokeStyle = col;
  g.lineWidth = lw;
  g.lineJoin = g.lineCap = 'round';
  for (const p of LOGO) {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    if (p.length > 5) g.closePath();
    g.stroke();
  }
  g.restore();
}
export function makeCabin() {
  const c = new THREE.Group();
  const soft = mat('#6d5266', { roughness: 0.85 }),
    dk = mat('#3a2935', { roughness: 0.8 }),
    lt = mat('#d8c0cb', { roughness: 0.8 }),
    met = mat('#e9dfe3', { metalness: 0.85, roughness: 0.22 });
  const sh = new THREE.Shape();
  sh.moveTo(0.98, 0.94);
  sh.lineTo(0.6, 1.0);
  sh.quadraticCurveTo(0.44, 1.0, 0.43, 0.93);
  sh.lineTo(0.46, 0.78);
  sh.quadraticCurveTo(0.5, 0.6, 0.62, 0.5);
  sh.lineTo(0.98, 0.5);
  const dash = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false, curveSegments: 12 });
  c.add(mesh(dash, soft, [0, 0, -0.75]));
  const rrs = (S, w, h, q) => {
    S.moveTo(-w + q, -h);
    S.lineTo(w - q, -h);
    S.quadraticCurveTo(w, -h, w, -h + q);
    S.lineTo(w, h - q);
    S.quadraticCurveTo(w, h, w - q, h);
    S.lineTo(-w + q, h);
    S.quadraticCurveTo(-w, h, -w, h - q);
    S.lineTo(-w, -h + q);
    S.quadraticCurveTo(-w, -h, -w + q, -h);
    return S;
  };
  const bs = rrs(new THREE.Shape(), 0.215, 0.112, 0.085);
  bs.holes.push(rrs(new THREE.Path(), 0.183, 0.088, 0.066));
  const bn = mesh(
    new THREE.ExtrudeGeometry(bs, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 3,
      curveSegments: 14,
    }),
    dk,
    [0.45, 0.992, -0.37],
  );
  bn.rotation.order = 'YXZ';
  bn.rotation.set(-0.16, -Math.PI / 2, 0);
  c.add(bn);
  c.cluster = tex(1024, 512, () => {});
  const face = mesh(
    new THREE.PlaneGeometry(0.36, 0.18),
    new THREE.MeshBasicMaterial({ map: c.cluster }),
    [0.44, 0.992, -0.37],
    [0, -Math.PI / 2, 0],
  );
  face.rotation.order = 'YXZ';
  face.rotation.set(-0.16, -Math.PI / 2, 0);
  c.add(face);
  c.face = face;
  c.drawCluster = (mph, rpm, lamps, lampA, back = 1) =>
    c.cluster.redraw((g, w, h) => {
      g.fillStyle = '#2a1826';
      g.fillRect(0, 0, w, h);
      const dial = (cx, r, max, step, v, un) => {
        g.save();
        g.translate(cx, 278);
        g.strokeStyle = `rgba(251,239,240,${0.25 + 0.75 * back})`;
        g.fillStyle = g.strokeStyle;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let i = 0; i <= max; i += step / 2) {
          const a = Math.PI * 0.78 + (i / max) * Math.PI * 1.44;
          const big = i % step == 0;
          g.lineWidth = big ? 7 : 3;
          g.beginPath();
          g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          g.lineTo(Math.cos(a) * (r - (big ? 26 : 15)), Math.sin(a) * (r - (big ? 26 : 15)));
          g.stroke();
          if (big) {
            g.font = `700 ${r * 0.17}px ${F.d}`;
            g.fillText(i, Math.cos(a) * (r - 54), Math.sin(a) * (r - 54) + 3);
          }
        }
        g.font = `600 22px ${F.d}`;
        g.fillText(un, 0, r * 0.5);
        const a = Math.PI * 0.78 + clamp(v / max, 0, 1.03) * Math.PI * 1.44;
        g.strokeStyle = C.amber;
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-Math.cos(a) * 24, -Math.sin(a) * 24);
        g.lineTo(Math.cos(a) * (r - 20), Math.sin(a) * (r - 20));
        g.stroke();
        g.fillStyle = '#f3e3e7';
        g.beginPath();
        g.arc(0, 0, 20, 0, 7);
        g.fill();
        g.restore();
      };
      dial(262, 196, 120, 20, mph, 'MPH');
      dial(812, 160, 8, 1, rpm, 'x1000 RPM');
      const ic = [C.amber, '#ff4a58', '#ff4a58', C.lemon];
      for (let i = 0; i < 4; i++) {
        const x = 506 + (i % 2) * 88,
          y = 222 + (i >> 1) * 82;
        g.globalAlpha = Math.max(0.13, lamps);
        g.strokeStyle = g.fillStyle = lamps > 0.05 ? ic[i] : '#7b6272';
        g.lineWidth = 5;
        if (i == 0) drawLogo(g, x, y, 1.05, g.strokeStyle, 4.5);
        else if (i == 1) {
          g.strokeRect(x - 20, y - 10, 40, 26);
          g.fillRect(x - 14, y - 17, 8, 7);
          g.fillRect(x + 6, y - 17, 8, 7);
        } else if (i == 2) {
          g.beginPath();
          g.arc(x + 8, y + 3, 12, 0, 7);
          g.stroke();
          g.beginPath();
          g.arc(x - 12, y - 10, 6, 0, 7);
          g.fill();
          g.beginPath();
          g.moveTo(x - 14, y);
          g.lineTo(x - 10, y + 16);
          g.lineTo(x + 2, y + 18);
          g.stroke();
        } else {
          g.beginPath();
          g.arc(x, y, 16, 0, 7);
          g.stroke();
          g.font = `800 22px ${F.d}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('!', x, y + 2);
        }
        g.globalAlpha = 1;
      }
      if (lampA > 0) {
        g.save();
        g.globalAlpha = lampA;
        g.shadowColor = C.amber;
        g.shadowBlur = 44;
        drawLogo(g, 550, 262, 2.9, C.amber, 4.4);
        g.restore();
      }
    });
  // wheel
  const sw = new THREE.Group();
  sw.position.set(0.33, 0.915, -0.37);
  sw.rotation.set(0, -Math.PI / 2, 0, 'YXZ');
  const tilt = new THREE.Group();
  tilt.rotation.x = -0.42;
  sw.add(tilt);
  const rot = new THREE.Group();
  tilt.add(rot);
  c.wheel = rot;
  rot.add(mesh(new THREE.TorusGeometry(0.187, 0.0165, 16, 64), dk));
  const hub = mesh(new THREE.SphereGeometry(0.078, 32, 20), soft, [0, -0.008, 0], [0, 0, 0], [1.05, 0.82, 0.36]);
  rot.add(hub);
  c.hub = hub;
  for (const a of [0, Math.PI, -Math.PI / 2])
    rot.add(mesh(box(0.125, 0.036, 0.014), soft, [Math.cos(a) * 0.115, Math.sin(a) * 0.115 - 0.004, -0.004], [0, 0, a]));
  c.add(sw);
  c.add(mesh(cyl(0.034, 0.05, 0.34, 24), dk, [0.5, 0.83, -0.37], [0, 0, Math.PI / 2 - 0.42]));
  // hands
  const skin = mat('#b9785c', { roughness: 0.6 }),
    slv = mat('#f1d977', { roughness: 0.9 });
  c.hands = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group();
    const a = s > 0 ? 0.32 : Math.PI - 0.32;
    h.position.set(Math.cos(a) * 0.187, Math.sin(a) * 0.187, 0);
    h.rotation.z = a;
    const hh = new THREE.Group();
    hh.scale.y = s;
    h.add(hh);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group();
      f.position.y = (i - 1.5) * 0.0225;
      const arc = new THREE.TorusGeometry(0.0265, 0.0108, 10, 18, Math.PI * 1.25);
      const m = mesh(arc, skin, [0, 0, 0], [Math.PI / 2, 0, 0]);
      m.rotation.set(Math.PI / 2, 0, Math.PI * 0.05);
      f.add(m);
      f.add(mesh(new THREE.SphereGeometry(0.0108, 10, 8), skin, [0.0265, 0, 0]));
      hh.add(f);
    }
    hh.add(mesh(new THREE.SphereGeometry(0.046, 20, 14), skin, [0.034, -0.004, 0.018], [0, 0, 0], [0.62, 1.05, 0.62]));
    const th = mesh(new THREE.CapsuleGeometry(0.0115, 0.042, 6, 12), skin, [-0.004, 0.043, 0.024], [0, 0, 0.75]);
    hh.add(th);
    const arm = new THREE.Group();
    arm.position.set(0.05, -0.01, 0.03);
    const t2 = mesh(new THREE.CapsuleGeometry(0.029, 0.09, 8, 16), skin, [0.022, -0.04, 0.045], [-0.85, 0, -0.35]);
    hh.add(t2);
    const t3 = mesh(new THREE.CapsuleGeometry(0.047, 0.26, 8, 18), slv, [0.065, -0.16, 0.17], [-0.85, 0, -0.35]);
    hh.add(t3);
    rot.add(h);
    c.hands.push(h);
  }
  // ignition + key
  const ig = new THREE.Group();
  ig.position.set(0.412, 0.868, -0.1);
  ig.rotation.set(0, -Math.PI / 2, 0, 'YXZ');
  const it = new THREE.Group();
  it.rotation.x = -0.2;
  ig.add(it);
  it.add(mesh(cyl(0.034, 0.038, 0.035, 40), dk, [0, 0, -0.012], [Math.PI / 2, 0, 0]));
  it.add(mesh(new THREE.TorusGeometry(0.031, 0.003, 10, 48), met, [0, 0, 0.007]));
  const lt2 = tex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.translate(128, 128);
    g.fillStyle = '#fbeff0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 25px ${F.d}`;
    [
      ['LOCK', -1.25],
      ['ACC', -0.62],
      ['RUN', 0.0],
      ['START', 0.72],
    ].forEach(([s, a]) => {
      g.save();
      g.rotate(a);
      g.fillText(s, 0, -104);
      g.fillRect(-2, -90, 4, 10);
      g.restore();
    });
  });
  const plate = mesh(new THREE.RingGeometry(0.0335, 0.062, 48), mat('#4b3645', { roughness: 0.6 }), [0, 0, 0.003]);
  it.add(plate);
  it.add(
    mesh(new THREE.PlaneGeometry(0.125, 0.125), new THREE.MeshBasicMaterial({ map: lt2, transparent: true }), [0, 0, 0.0045]),
  );
  const key = new THREE.Group();
  it.add(key);
  key.add(mesh(cyl(0.0225, 0.0225, 0.014, 32), met, [0, 0, 0.01], [Math.PI / 2, 0, 0]));
  key.add(mesh(box(0.0065, 0.02, 0.02), met, [0, 0, 0.024]));
  const bow = mesh(
    new THREE.CapsuleGeometry(0.017, 0.012, 8, 20),
    mat('#2b1c28', { roughness: 0.45 }),
    [0, -0.002, 0.05],
    [0, 0, 0],
    [0.36, 1, 1],
  );
  key.add(bow);
  c.key = key;
  const ring = new THREE.Group();
  ring.position.set(0, -0.018, 0.056);
  key.add(ring);
  c.ring = ring;
  ring.add(mesh(new THREE.TorusGeometry(0.017, 0.0016, 8, 36), met, [0, -0.015, 0], [0, Math.PI / 2, 0]));
  [
    ['#d9547a', 0.35],
    ['#f4ec86', -0.32],
    ['#bfe3c4', 0.02],
  ].forEach(([q, a], i) => {
    const k = new THREE.Group();
    k.position.set(0, -0.03, 0);
    k.rotation.set(0, i * 0.5, a);
    if (i < 2) {
      k.add(mesh(box(0.007, 0.05, 0.003), met, [0, -0.035, 0.002 * i]));
      k.add(mesh(cyl(0.0125, 0.0125, 0.004, 24), met, [0, -0.009, 0], [Math.PI / 2, 0, 0]));
    } else
      k.add(
        mesh(new THREE.CapsuleGeometry(0.0125, 0.026, 8, 18), mat(q, { roughness: 0.4 }), [0, -0.036, 0], [0, 0, 0], [1, 1, 0.5]),
      );
    ring.add(k);
  });
  c.add(ig);
  c.ig = ig;
  // frame: pillars, headliner, doors, mirror
  const tb = (p, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => v3(...q))), 20, r, 10), m);
  for (const s of [-1, 1]) {
    c.add(
      tb(
        [
          [1.06, 0.95, 0.8 * s],
          [0.7, 1.18, 0.755 * s],
          [0.4, 1.33, 0.7 * s],
          [0.18, 1.39, 0.63 * s],
        ],
        0.034,
        lt,
      ),
    );
    c.add(
      tb(
        [
          [0.22, 1.385, 0.64 * s],
          [-0.4, 1.41, 0.62 * s],
          [-1.2, 1.33, 0.6 * s],
        ],
        0.05,
        lt,
      ),
    );
    c.add(mesh(box(1.5, 0.5, 0.05), soft, [0.1, 0.72, 0.8 * s]));
  }
  c.add(
    tb(
      [
        [0.2, 1.395, -0.64],
        [0.22, 1.425, 0],
        [0.2, 1.395, 0.64],
      ],
      0.03,
      lt,
    ),
  );
  c.add(mesh(box(1.4, 0.03, 1.3), lt, [-0.52, 1.44, 0]));
  c.add(mesh(new THREE.CapsuleGeometry(0.032, 0.15, 8, 20), dk, [0.37, 1.315, 0], [Math.PI / 2, 0, 0]));
  for (const z of [-0.02, 0.12]) {
    c.add(mesh(cyl(0.034, 0.034, 0.012, 28), dk, [0.446, 0.87, z + 0.02], [0, 0, Math.PI / 2]));
  }
  c.add(mesh(box(0.01, 0.1, 0.3), dk, [0.452, 0.76, 0.05]));
  return c;
}
