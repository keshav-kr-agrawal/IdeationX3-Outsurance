import { THREE, C, clamp, mix, seg, E, S, wob, v3, look, at, mesh, mat } from '../engine/lib.js';
import { SC, cam, use } from '../engine/film.js';
import { town, bus, HX, HZ } from '../kit/town.js';
import { person, RIYA, MAA, PAPA } from '../kit/people.js';
import { phone } from '../kit/props.js';
export const T = town(), s = (SC.town = T.s), B = bus(); s.add(B.G);
export const riya = person(RIYA), maa = person(MAA), papa = person(PAPA), ph = phone(0.105), ph2 = phone(0.105); s.add(maa.G, papa.G); riya.G.add(ph); papa.G.add(ph2);
export const glowL = new THREE.PointLight('#ffd9b0', 0, 2.2, 1.6); s.add(glowL);
const O = [['#8a5236', '#1c0f10', '#4f7a68', '#3a2a3a', 0, 'short'], ['#a9653f', '#241012', '#c9566a', '#4a2f4a', 1, 'long'], ['#7d482e', '#2a1a1a', '#d9b06a', '#3f3040', 0, 'short'], ['#9c5c39', '#1c0f10', '#7a5a94', '#2f3a3a', 1, 'bun'], ['#8a5236', '#5a4a48', '#c4805a', '#3a2a3a', 0, 'short']];
export const crowd = O.map(([skin, hair, top, bottom, fem, cut], i) => { const p = person({ skin, hair, top, bottom, fem, cut, tache: i === 2, glasses: i === 4, acc: ['#ffd98a', '#e9a21c', '#c4213d', '#ffb52b', '#58763a'][i] }); s.add(p.G); return p; });
export const SEAT = { hip: 0.53, fL: [-0.11, 0.06, 0.44], fR: [0.11, 0.06, 0.44] };
export const h = (x, y, z) => v3(HX + x, y, HZ + z);
export const blink = (t, k = 0) => { const q = (t * 0.37 + k * 0.31) % 1; return q < 0.045 ? Math.sin((q / 0.045) * Math.PI) : 0; };
export const inBus = (p, x, z, i) => { p.G.position.set(x, 0.75, z); p.G.rotation.set(0, Math.PI / 2, 0); if (p.G.parent !== B.G) B.G.add(p.G); };
export const outBus = (p, pos, ry = 0) => { if (p.G.parent !== s) s.add(p.G); p.G.position.copy(pos); p.G.rotation.set(0, ry, 0); };
// everything off, then each shot turns on what it shows
export function stage(show = {}) { use(s); riya.B.children.forEach((c) => (c.visible = true)); B.G.visible = !!show.bus; riya.G.visible = !!show.riya; maa.G.visible = papa.G.visible = !!show.folks; crowd.forEach((c) => (c.G.visible = !!show.crowd)); ph.visible = !!show.phone; ph2.visible = false; glowL.intensity = 0; for (const x of EX) x.visible = false; T.grow(show.grow ?? 0); }
export const EX = [];
export const busAt = (x, t) => { B.G.position.set(x, 0.008 * wob(t * 7), -2); B.G.rotation.z = 0.0025 * wob(t * 4, 3); B.roll(x); B.G.updateMatrixWorld(true); };
export const bl = (x, y, z) => B.G.localToWorld(v3(x, y, z));
export const hold = (o = {}) => { const y = o.y ?? 1.0, z = o.z ?? 0.36, x = o.x ?? 0; ph.position.set(x, y, z); ph.rotation.set(o.rx ?? 0.55, Math.PI, 0, 'YXZ'); return { L: [x - 0.075, y - 0.09, z - 0.02], R: [x + 0.075, y - 0.09, z - 0.02], twL: 0.7, twR: -0.7 }; };
