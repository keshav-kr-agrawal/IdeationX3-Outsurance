import * as THREE from 'three';
import TL from '../build/timeline.js';
import { C, F } from './palette.js';
export { THREE, TL };
export const W = 1920,
  H = 1080;
export { C, F };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (u) => 1 - Math.pow(1 - u, 4),
  out3: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  io: (u) => (u < 0.5 ? 8 * u ** 4 : 1 - Math.pow(-2 * u + 2, 4) / 2),
  soft: (u) => u * u * (3 - 2 * u),
  back: (u) => {
    const c = 1.5;
    return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
  },
  ramp: (u) => {
    const a = u ** 3.2,
      b = (1 - u) ** 3.2;
    return a / (a + b);
  },
};
export const S = (t, a, b, e = 'out') => E[e](seg(t, a, b));
export const rnd = (n) => {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const wob = (t, s = 0) =>
  Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.17 + s * 2.3) * 0.3 + Math.sin(t * 3.71 + s * 5.1) * 0.2;
const L = Object.fromEntries(TL.lines.map((l) => [l.k, l]));
export const LN = (k) => L[k];
export const at = (k, word, n = 1) => {
  const w = L[k].w;
  const q = word.toLowerCase();
  for (const x of w) {
    if (x[2].toLowerCase().startsWith(q) && --n == 0) return x[0];
  }
  throw Error(`no word "${word}" (${n} left) in line "${k}"; spoken: ${w.map((x) => x[2]).join(' ')}`);
};
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
export const phys = (c, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.36, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
export const glow = (c, i = 1, o = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: true, ...o });
export const mesh = (g, m, p, r, s) => {
  const o = new THREE.Mesh(g, m);
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = (f) => {
    g.clearRect(0, 0, w, h);
    (f || draw)(g, w, h);
    t.needsUpdate = true;
  };
  Object.assign(t, o);
  return t;
}

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
export function look(cam, p, q, fov = 40, roll = 0) {
  cam.position.copy(p);
  cam.up.set(0, 1, 0);
  cam.lookAt(q);
  cam.rotateZ(roll);
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld(true);
}
export const vm = (a, b, u) => v3(mix(a.x, b.x, u), mix(a.y, b.y, u), mix(a.z, b.z, u));
// camera path through keyed points with one smooth speed curve
export function path(cam, u, P, Q, f0 = 40, f1 = f0, roll = 0) {
  const c1 = new THREE.CatmullRomCurve3(P),
    c2 = new THREE.CatmullRomCurve3(Q);
  look(cam, c1.getPoint(clamp(u)), c2.getPoint(clamp(u)), mix(f0, f1, u), roll);
}
export function light(
  scene,
  { sun = '#fff4ea', si = 2.7, sky = C.sky, gr = C.petal, hi = 1.5, pos = [-14, 22, -12], r = 16 } = {},
) {
  const h = new THREE.HemisphereLight(sky, gr, hi);
  scene.add(h);
  const d = new THREE.DirectionalLight(sun, si);
  d.position.set(...pos);
  d.castShadow = true;
  d.shadow.mapSize.setScalar(new URLSearchParams(location.search).has('cap') ? 2048 : 1024);
  const c = d.shadow.camera;
  c.left = -r;
  c.right = r;
  c.top = r;
  c.bottom = -r;
  c.near = 1;
  c.far = 90;
  d.shadow.bias = -0.0006;
  d.shadow.normalBias = 0.03;
  scene.add(d, d.target);
  d.off = v3(...pos);
  d.follow = (p) => {
    d.target.position.copy(p);
    d.position.copy(p).add(d.off);
  };
  d.hemi = h;
  return d;
}
export function skyDome(top, bot, mid) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      a: { value: new THREE.Color(top) },
      b: { value: new THREE.Color(bot) },
      m: { value: new THREE.Color(mid || bot) },
    },
    vertexShader:
      'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 p;uniform vec3 a,b,m;void main(){float y=max(p.y,0.);vec3 c=mix(b,m,smoothstep(0.,.16,y));c=mix(c,a,smoothstep(.1,.6,y));gl_FragColor=vec4(c,1.);}',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), m);
  s.frustumCulled = false;
  return s;
}

export const kf = (t, K, e = 'io') => {
  if (t <= K[0][0]) return K[0].slice(1);
  for (let i = 1; i < K.length; i++)
    if (t < K[i][0]) {
      const u = E[e](seg(t, K[i - 1][0], K[i][0]));
      return K[i].slice(1).map((v, j) => mix(K[i - 1][j + 1], v, u));
    }
  return K[K.length - 1].slice(1);
};
export function wrap(g, s, w) {
  const o = [];
  let l = '';
  for (const k of s.split(' ')) {
    if (l && g.measureText(l + ' ' + k).width > w) {
      o.push(l);
      l = k;
    } else l = l ? l + ' ' + k : k;
  }
  o.push(l);
  return o;
}
export function board(
  w,
  h,
  { bg = C.amber, fg = C.ink, title = '', body = '', foot = '', ts = 0.2, bs = 0.12, edge = true, by = 0 } = {},
) {
  const K = 1024 / w,
    t = tex(1024, Math.round(h * K), (g, W, H) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      if (edge) {
        g.strokeStyle = fg;
        g.lineWidth = 12;
        rr(g, 22, 22, W - 44, H - 44, 34);
        g.stroke();
      }
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let y = H * (body ? 0.24 : foot ? 0.42 : 0.5);
      if (title) {
        g.font = `850 ${H * ts}px ${F.d}`;
        g.fillText(title, W / 2, y);
      }
      if (body) {
        g.font = `750 ${H * bs}px ${F.d}`;
        const L = wrap(g, body, W * 0.84);
        L.forEach((l, i) => g.fillText(l, W / 2, H * (by || (title ? 0.55 : 0.42)) + (i - (L.length - 1) / 2) * H * bs * 1.18));
      }
      if (foot) {
        g.font = `600 ${H * 0.082}px ${F.m}`;
        g.fillText(foot, W / 2, H * 0.85);
      }
    });
  const o = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: t,
      roughness: 0.7,
      emissive: '#fff',
      emissiveMap: t,
      emissiveIntensity: bg === C.amber || bg === C.rose ? 0.18 : 0.0,
    }),
  );
  const b = mesh(box(w, h, 0.08), mat(fg), [0, 0, -0.05]);
  const G = new THREE.Group();
  G.add(o, b);
  return G;
}
export function flat(s, w, h, { c = '#fbeff0', wt = 850, sz = 0.8, bg = null } = {}) {
  const K = 1024 / w;
  const t = tex(1024, Math.round(h * K), (g, W, H) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = c;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let z = H * sz;
    g.font = `${wt} ${z}px ${F.d}`;
    const m = g.measureText(s).width;
    if (m > W * 0.94) {
      z *= (W * 0.94) / m;
      g.font = `${wt} ${z}px ${F.d}`;
    }
    g.fillText(s, W / 2, H * 0.53);
  });
  const o = mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: t,
      transparent: true,
      roughness: 0.8,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  o.castShadow = false;
  return o;
}
