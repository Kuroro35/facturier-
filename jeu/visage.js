// Le visage et la chevelure des habitants.
import * as T from 'three';
import {C, LR, mix, add, mul, nrm} from './sculpt.js';
const GOLD = C('#e8b23c'), BONE = C('#efe6d0'), DARK = C('#2a2530'), NAIL = C('#3a3236'), IVORY = C('#f7f0e2');
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), P = (...v) => v, sgn = i => i % 2 ? 1 : -1;
// mèche, plume, flamme, corne
const lock = (b, bn, p, d, L, r, col, tip, bend) => b.horn(bn, p, d, L, r * 1.45, col, {leaf: 1, flat: .5, sides: 6, seg: 5, rough: .95, tip, bend});
const feather = (b, bn, p, d, L, r, col, tip, bend) => b.horn(bn, p, d, L, r, col, {leaf: 1, flat: .16, sides: 6, seg: 5, rough: .85, tip, bend});
const flame = (b, bn, p, L, d = [0, 1, 0], bend) => { b.horn(bn, p, d, L, L * .3, [1, .2, .02], {leaf: 1, flat: .8, sides: 7, seg: 6, tip: [1, .55, .06], e: 1.7, bend: bend || [0, .15, -.12]}); b.horn(bn, add(p, [0, 0, .012]), d, L * .62, L * .2, [1, .62, .1], {leaf: 1, sides: 6, seg: 5, tip: [1, .9, .4], e: 2.4, bend: bend || [0, .15, -.12]}); };
const horn = (b, bn, p, d, L, r, col, bend, o = {}) => b.horn(bn, p, d, L, r, col, {seg: 9, sides: 8, bend, rough: .45, ...o});
export function humanHead(b, bn, h, R, skin, hair, o = {}) {
  const f = (x, y, z) => [h[0] + x * R, h[1] + y * R, h[2] + z * R], ck = mix(skin, C('#e0604c'), .25); b.ell(bn, f(0, .08, -.04), [R * .84, R * .9, R * .86], skin); b.ell(bn, f(0, -.42, .16), [R * .6, R * .5, R * .6], skin); b.ell(bn, f(0, -.76, .36), [R * .26, R * .17, R * .24], skin); for (const s of LR) b.ell(bn, f(s * .4, -.32, .5), [R * .26, R * .22, R * .22], mix(skin, ck, .55)); b.ell(bn, f(0, -.2, .8), [R * .1, R * .12, R * .13], skin); if (!o.elf) for (const s of LR) b.ell(bn, f(s * .84, -.06, -.02), [R * .1, R * .22, R * .15], ck); else ears(b, bn, f(0, -.32, 0), R, 'cote', R * .75, skin, ck);
  for (const s of LR) { b.eye(bn, f(s * .34, -.02, .755), R * (o.er || .2), [s * .3, 0, 1], {k: o.k ?? 3, h: o.eh || 1.28, tilt: -s * (o.tilt || 0)}); b.horn(bn, f(s * .16, .36 - (o.tilt || 0) * .12, .84), [s, .1 + (o.tilt || 0) * .5, -.32], R * .4, R * .045, mul(hair, .75), {seg: 5, sides: 5, rough: .95}); }
  if (o.mouth !== 0) { const g = new T.TorusGeometry(R * .13, R * .026, 5, 10, 2); g.rotateZ(Math.PI + .57); g.translate(...f(0, -.4, .79)); b.hard(g, bn, mix(skin, C('#7a1c20'), o.lips || .7), 0, .6); }
  if (o.beard) { for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2.7; lock(b, bn, f(Math.sin(a) * .58, -.5 - Math.cos(a) * .14, .1 + Math.cos(a) * .5), [Math.sin(a) * .25, -1, .18], R * (.45 + o.beard * .75 * (.5 + .5 * Math.cos(a))), R * .19, hair, mix(hair, IVORY, .15)); } for (const s of LR) b.horn(bn, f(s * .03, -.3, .85), [s, -.3, -.2], R * .42, R * .08, hair, {leaf: 1, seg: 4, sides: 5, rough: .95}); }
  if (o.bald) return; b.ell(bn, f(0, .31, -.16), [R * .99, R * .87, R * .95], hair); b.ell(bn, f(0, -.1, -.45), [R * .86, R * .75, R * .62], hair);
  const st = mul(hair, 1.3).map(v => Math.min(.9, v)); for (let i = 0; i < 9; i++) { const u = (i / 8 - .5) * 2, pr = o.part || 1; lock(b, bn, f(u * .66 + pr * .08, 1 - Math.abs(u) * .22, .36), [u * .5 + pr * .22, -.55, .62 - Math.abs(u) * .35], R * (.62 + Math.abs(u) * .3), R * .2, hair, st, [u * .1, -.5, -.1]); }
  for (const s of LR) for (let i = 0; i < 3; i++) lock(b, bn, f(s * .78, .4 - i * .1, .22 - i * .28), [s * .16, -1, .06], R * (.75 + (o.long || 0) * 1.4), R * .22, hair, st, [0, 0, -.06]);
  if (o.long) for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 3.3; lock(b, bn, f(Math.sin(a) * .8, .05, -.42 - Math.cos(a) * .42), [Math.sin(a) * .28, -1, -.12 * Math.cos(a)], R * (1 + o.long * 1.75), R * .3, hair, st, [Math.sin(a) * .12, 0, .08]); }
  if (o.bun) b.ell(bn, f(0, .86, -.72), R * .44, hair);
}

// ---------- membres et appendices
