import { THREE, TL, C, W, H, F, clamp, mix, seg, S, E, rnd, wob, at, LN, v3, look, path, rr, tex } from './lib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const q = new URLSearchParams(location.search);
const LIVE = !q.has('cap');
const RS = +(q.get('rs') || (LIVE ? 0.5 : 1));
const HS = +(q.get('hs') || (LIVE ? 0.75 : RS));
export const R = new THREE.WebGLRenderer({
  canvas: document.getElementById('gl'),
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
R.setSize(W * RS, H * RS, false);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NeutralToneMapping;
R.toneMappingExposure = 1.0;
const pm = new THREE.PMREMGenerator(R);
export const envTex = (() => {
  const s = new THREE.Scene();
  const g = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide });
  const d = new THREE.Mesh(
    new THREE.SphereGeometry(30, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 p;void main(){vec3 g=vec3(.34,.20,.20),h=vec3(1.,.66,.42),k=vec3(.56,.40,.62);vec3 c=p.y<0.?mix(h*.6,g,smoothstep(0.,-.15,p.y)):mix(h,k,smoothstep(0.,.55,p.y));gl_FragColor=vec4(c*.75,1.);}',
    }),
  );
  s.add(d);
  const a = new THREE.Mesh(new THREE.PlaneGeometry(22, 5), g('#fff6e2', 6));
  a.position.set(-4, 17, -9);
  a.lookAt(0, 0, 0);
  s.add(a);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(3, 16), g('#ffffff', 3.5));
  b.position.set(16, 8, 14);
  b.lookAt(0, 0, 0);
  s.add(b);
  return pm.fromScene(s, 0.02).texture;
})();
export const cam = new THREE.PerspectiveCamera(40, W / H, 0.02, 1600);
const rt = new THREE.WebGLRenderTarget(W * RS, H * RS, { type: THREE.HalfFloatType, samples: 2 });
const comp = new EffectComposer(R, rt);
comp.setPixelRatio(1);
for (const q of [comp.renderTarget1, comp.renderTarget2]) q.depthTexture = new THREE.DepthTexture(W * RS, H * RS, THREE.UnsignedIntType);
comp.setSize(W * RS, H * RS);
const rp = new RenderPass(new THREE.Scene(), cam);
comp.addPass(rp);
export const bloom = new UnrealBloomPass(new THREE.Vector2((W * RS) / 2, (H * RS) / 2), 0.18, 0.55, 1.12);
comp.addPass(bloom);
comp.addPass(new OutputPass());
const FXS = {
  uniforms: {
    tDiffuse: { value: null },
    blur: { value: 0 },
    cen: { value: new THREE.Vector2(0.5, 0.5) },
    ca: { value: 0 },
    vig: { value: 0.35 },
    gr: { value: 0.035 },
    t: { value: 0 },
    fl: { value: 0 },
    flc: { value: new THREE.Color('#fff') },
    dk: { value: 0 },
    sat: { value: 1 },
    tDepth: { value: null },
    foc: { value: 5 },
    ap: { value: 0 },
  },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float blur,ca,vig,gr,t,fl,dk,sat;uniform vec2 cen;uniform vec3 flc;uniform sampler2D tDepth;uniform float foc,ap;float lin(vec2 p){float z=texture2D(tDepth,p).x*2.-1.;return 2.*.02*1600./(1600.02-z*1599.98);}float coc(float z){return min(.016,ap*abs(1./foc-1./z));}float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 d=u-cen;vec3 c=vec3(0.);float zz=lin(u),cc=coc(zz);if(ap>0.){float w=1.;c=texture2D(tDiffuse,u).rgb;float a=h(u*731.)*.9;for(int i=1;i<27;i++){float r=sqrt(float(i)/26.);a+=2.39996;vec2 o=vec2(cos(a),sin(a)*1.7778)*r;vec2 p=u+o*.016;float zs=lin(p),cs=coc(zs);float k=smoothstep(r*.016-.0015,r*.016+.0015,zs<zz-.05?cs:min(cs,cc));vec3 q=texture2D(tDiffuse,p).rgb;k*=1.+2.5*smoothstep(.75,1.,max(q.r,q.g));c+=q*k;w+=k;}c/=w;}else if(blur>.001){float j=h(u*991.+t);for(int i=0;i<14;i++){float k=(float(i)+j)/14.;c+=texture2D(tDiffuse,u-d*blur*k*smoothstep(.02,.7,length(d))).rgb;}c/=14.;}else c=texture2D(tDiffuse,u).rgb;if(ca>.0005){c.r=mix(c.r,texture2D(tDiffuse,u-d*ca).r,.8);c.b=mix(c.b,texture2D(tDiffuse,u+d*ca).b,.8);}
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l)*vec3(1.05,.97,1.),c,sat);c*=1.-vig*smoothstep(.35,.95,length(d*vec2(1.,.8)));c+=(h(u*vec2(1920.,1080.)+fract(t)*91.)-.5)*gr;c=mix(c,vec3(.07,.02,.04),dk);c=mix(c,flc,fl);gl_FragColor=vec4(c,1.);}`,
};
const fxp = new ShaderPass(FXS);
comp.addPass(fxp);
export const U = fxp.uniforms;
export const lens = (p, a = 0.045) => { U.foc.value = Math.max(0.2, p.isVector3 ? p.clone().sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3())) : p); U.ap.value = a; };
export const hud = document.getElementById('hud');
hud.width = W * HS;
hud.height = H * HS;
export const g = hud.getContext('2d');
// ---- hud helpers
export const proj = (p) => {
  const q = p.clone().project(cam);
  return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H, ok: q.z < 1 && q.z > -1 };
};
export const font = (sz, w = 700, f = F.d) => {
  g.font = `${w} ${sz}px ${f}`;
};
export function type(
  s,
  x,
  y,
  sz,
  { w = 800, c = C.paper, a = 1, al = 'left', f = F.d, sp = 0, plate = null, base = 'alphabetic' } = {},
) {
  g.save();
  g.globalAlpha = a;
  font(sz, w, f);
  g.letterSpacing = sp + 'px';
  g.textAlign = al;
  g.textBaseline = base;
  if (plate) {
    const m = g.measureText(s).width,
      p = sz * 0.34;
    const x0 = al === 'center' ? x - m / 2 : al === 'right' ? x - m : x;
    g.fillStyle = plate;
    rr(g, x0 - p, y - sz * 0.84 - p * 0.45, m + p * 2, sz * 1.06 + p * 0.9, sz * 0.16);
    g.fill();
  }
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.restore();
}
// a tag tied to a point in the world: leader line draws, then plate unrolls. ti = name, su = how
export function tag(p, ti, su, u, { dx = 120, dy = -120, c = C.ink, ac = C.amber, sz = 46 } = {}) {
  if (u <= 0) return;
  const q = p.isVector3 ? proj(p) : p;
  if (q.ok === false) return;
  const k = E.out(clamp(u * 2)),
    m = E.out(clamp(u * 2 - 0.6));
  font(sz, 800);
  const w0 = g.measureText(ti).width;
  font(sz * 0.72, 600, F.m);
  const wB = Math.max(w0, su ? g.measureText(su).width : 0) + 44;
  let X = q.x + dx,
    Y = clamp(q.y + dy, 150, 880);
  if (dx >= 0) X = Math.min(X, W - 50 - wB);
  else X = Math.max(X, 50 + wB);
  g.save();
  g.lineWidth = 4;
  g.strokeStyle = ac;
  g.fillStyle = ac;
  g.beginPath();
  g.arc(q.x, q.y, 8 * k, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(q.x, q.y);
  g.lineTo(mix(q.x, X, k), mix(q.y, Y, k));
  g.stroke();
  if (m > 0) {
    font(sz, 800);
    const w1 = g.measureText(ti).width;
    font(sz * 0.72, 600, F.m);
    const w2 = su ? g.measureText(su).width : 0;
    const w = Math.max(w1, w2) + 44,
      h = su ? sz * 2.35 : sz * 1.65;
    const x = dx >= 0 ? X : X - w * m;
    g.beginPath();
    g.rect(dx >= 0 ? X : X - w, Y - h / 2 - 4, w, h + 8);
    g.clip();
    g.fillStyle = c;
    rr(g, dx >= 0 ? X - w * (1 - m) : X - w * m, Y - h / 2, w, h, 12);
    g.fill();
    g.fillStyle = ac;
    g.fillRect(dx >= 0 ? X - w * (1 - m) : X - w * m, Y - h / 2, 8, h);
    const tx = (dx >= 0 ? X - w * (1 - m) : X - w * m) + 26;
    g.fillStyle = C.paper;
    g.textBaseline = 'alphabetic';
    font(sz, 800);
    g.fillText(ti, tx, Y - h / 2 + sz * 1.08);
    if (su) {
      g.fillStyle = C.amberL;
      font(sz * 0.72, 600, F.m);
      g.fillText(su, tx, Y - h / 2 + sz * 1.98);
    }
  }
  g.restore();
}
export function big(n, lab, x, y, a, { sz = 150, al = 'left', nc = C.amber } = {}) {
  if (a <= 0) return;
  g.save();
  font(sz, 850);
  const w1 = g.measureText(n).width;
  font(40, 650);
  const w2 = lab ? g.measureText(lab).width : 0;
  const w = Math.max(w1, w2) + 72,
    h = sz * 1.02 + (lab ? 66 : 24);
  const X = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
  const e = E.out(clamp(a));
  g.globalAlpha = e;
  g.translate(0, (1 - e) * 36);
  g.fillStyle = 'rgba(42,13,24,.9)';
  rr(g, X, y, w, h, 22);
  g.fill();
  g.fillStyle = nc;
  g.textAlign = 'left';
  font(sz, 850);
  g.fillText(n, X + 34, y + sz * 0.9);
  if (lab) {
    font(40, 650);
    g.fillStyle = C.paper;
    g.fillText(lab, X + 37, y + sz * 0.9 + 56);
  }
  g.restore();
}
export const count = (n, u) => Math.round(n * E.out(clamp(u))).toLocaleString('en-US');
// captions: phrases of up to 34 characters from the script itself, spoken word lit
const CH = [];
for (const l of TL.lines) {
  const tk = l.text.split(/\s+/);
  let wi = 0,
    cur = null;
  const push = () => {
    if (cur) CH.push(cur);
    cur = null;
  };
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const st = [];
  let j = 0;
  for (const k of tk) {
    let best = null;
    for (let z = j; z < Math.min(l.w.length, j + 3); z++) {
      const w = norm(l.w[z][2]);
      if (w.startsWith(norm(k)) || norm(k).startsWith(w)) {
        best = z;
        break;
      }
    }
    if (best === null) st.push(st.length ? st[st.length - 1] + 0.22 : l.t);
    else {
      st.push(l.w[best][0]);
      if (norm(l.w[best][2]) === norm(k) || !norm(l.w[best][2]).startsWith(norm(k))) j = best + 1;
    }
  }
  tk.forEach((k, i) => {
    const rest = (tk
      .slice(i)
      .join(' ')
      .match(/^[^.?!,]*[.?!,]?/) || [''])[0];
    if (cur && (cur.s + ' ' + k).length > 36 && (cur.s + ' ' + rest).length > 50) push();
    cur ??= { t: st[i], s: '', w: [] };
    cur.w.push([k, st[i]]);
    cur.s = (cur.s + ' ' + k).trim();
    if ((/[.?!,]$/.test(k) && cur.s.length > 17) || /[.?!]$/.test(k)) push();
  });
  push();
  CH[CH.length - 1].end = l.t + l.d + 0.25;
}
CH.forEach((c, i) => {
  c.end ??= CH[i + 1].t;
});
export const capOn = { v: true };
function caption(t) {
  const c = CH.find((c) => t >= c.t - 0.05 && t < c.end);
  if (!c || !capOn.v) return;
  g.save();
  font(42, 650);
  g.letterSpacing = '0px';
  const w = g.measureText(c.s).width;
  const u = E.out(clamp((t - c.t + 0.05) / 0.22));
  const y = 1042 + (1 - u) * 10;
  g.globalAlpha = u;
  g.fillStyle = 'rgba(42,13,24,.86)';
  rr(g, W / 2 - w / 2 - 30, y - 45, w + 60, 62, 12);
  g.fill();
  let x = W / 2 - w / 2;
  g.textBaseline = 'alphabetic';
  c.w.forEach(([k, s], i) => {
    const nx = c.w[i + 1]?.[1] ?? c.end;
    g.fillStyle = t >= s - 0.04 && t < nx - 0.04 ? C.amber : C.paper;
    g.fillText(k, x, y);
    x += g.measureText(k + ' ').width;
  });
  g.restore();
}
export const SC = {};
export const SH = [];
export const shot = (a, b, name, fn, note = {}) => SH.push({ a, b, name, fn, ...note });
export function use(s) {
  rp.scene = s;
  if (!s.environment) {
    s.environment = envTex;
    s.environmentIntensity = s.envI ?? 0.55;
  }
}
export function frame(t) {
  t = clamp(t, 0, TL.total - 0.001);
  let k = SH.findIndex((s) => t >= s.a && t < s.b);
  if (k < 0) k = SH.length - 1;
  const s = SH[k];
  Object.assign(U.blur, { value: 0 });
  U.ca.value = 0;
  U.vig.value = 0.35;
  U.gr.value = 0.03;
  U.fl.value = 0;
  U.dk.value = 0;
  U.sat.value = 1;
  U.ap.value = 0;
  U.cen.value.set(0.5, 0.5);
  U.flc.value.set('#fff');
  U.t.value = t % 7;
  bloom.strength = 0.18;
  capOn.v = true;
  R.toneMappingExposure = 1;
  g.setTransform(HS, 0, 0, HS, 0, 0);
  g.clearRect(0, 0, W, H);
  comp.hudQ = null;
  s.fn(t, (t - s.a) / (s.b - s.a), t - s.a, s);
  U.tDepth.value = comp.renderTarget2.depthTexture;
  comp.render();
  if (s.bars !== false) { g.fillStyle = '#12050b'; g.fillRect(0, 0, W, 104); g.fillRect(0, H - 104, W, 104); }
  caption(t);
  return s.name;
}
