// The procedure as a pure function of (step, progress): every frame can be scrubbed to.
import * as THREE from 'three';
import { DIM, FY, FZ, FLAT, COL, smooth as S, mix, solve } from './parts.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), P3 = a => V(...a);
export const DUR = [10, 13, 9, 8, 17, 10, 15, 16];
export const HOOK = { DIL: [-92.3, 1603, -30], TL: [-105, 1885, 0], TR: [105, 1885, 0], LOW: [0, 1312, 97], FILL: [-250, 505, 95], OUT: [350, 1420, 120], OFF: [-1500, 900, 400], WASTE: [0, 410, 97] };
export const BAG_END = 329;      // hook → end of the bag's own centre line
export const SC_OFF = 24;        // half height of the stopcock and its luer ends
const PARK = [-24, 1478, 24];
const path = (pts, e) => new THREE.CatmullRomCurve3(pts.map(P3), false, 'centripetal').getPoint(Math.min(1, Math.max(0, e)));
export const PORT = i => V(i * DIM.portPitch, FY + FLAT + 21, FZ);

// Blood line between a bag end (or stopcock) and an outer filter port. Slack hangs in one loop; length is always DIM.lineL.
function bloodLine(E, side, high) {
  const far = S(70, 190, E.x * side), near = side < 0 ? high * S(-100, -45, E.x) : 0;
  const port = PORT(side), xu = side * 90; let xd = mix(side < 0 ? mix(0, -172, high) : mix(0, 188, high), E.x + side * 6, far); const zb = 138, cross = side > 0 ? high * (1 - S(-60, 190, E.x)) : 0;
  if (Math.abs(xu - xd) < 80) xd = xu + (xd <= xu ? -80 : 80); // PVC line cannot turn tighter than ~4 cm
  const xm = (xd + xu) / 2, R = Math.abs(xu - xd) / 2, q = Math.sign(xu - xd); const make = yb => { const D = E.y - yb - R; return [E.clone(), V(E.x - near * 12, E.y - mix(mix(Math.min(34, D * .12), 30, high), 12, near), E.z),
    V(mix(E.x, xd, mix(mix(.35, .62, near), .3, cross)), E.y - mix(mix(D * .32, 40, near), 85, cross), mix(mix(E.z, zb, .5), 120, cross)),
    V(mix(E.x, xd, mix(mix(.8, .97, near), .78, cross)), E.y - mix(mix(D * .58, 120, near), 165, cross), mix(zb, 190, cross)),
    V(xd, yb + R + D * mix(.06, .12, cross), mix(zb, 168, cross)), V(xd + q * R * .05, yb + R * .9, mix(zb, 158, cross)), V(xm - q * R * .72, yb + R * .3, mix(zb, 150, cross)), V(xm, yb, mix(zb, 144, cross)), V(xm + q * R * .72, yb + R * .3, zb), V(xu - q * R * .05, yb + R * .9, zb), V(xu * 1.02, yb + R * 2.2, zb), V(xu * 1.06, FY - 70, 134), V(xu * 1.03, FY + 22, 122), V(mix(xu, port.x, .34), FY + 80, 106), V(mix(xu, port.x, .8), FY + 88, 92), V(port.x, port.y + 24, port.z), port]; };
  return solve(make, DIM.lineL, 560, E.y - 60);
}
const wastePts = () => { const p = PORT(0), e = HOOK.WASTE; return [p, V(2, p.y + 26, p.z), V(34, FY + 92, 80), V(88, FY + 100, 66), V(134, FY + 56, 56), V(150, FY - 40, 52), V(152, 1150, 52), V(148, 850, 56), V(122, 600, 74), V(62, 462, 104), V(8, 424, 118), V(0, e[1] - 22, 108)]; };
const salStart = V(105, 1490, 0);
function salineLine(c, sc) {
  const g = V(sc.x + 24, sc.y, sc.z);
  // the short saline line bows forward and down between the drip chamber and the stopcock's side port
  const on = solve(b => { const a = V(105, 1462, -4), e = V(g.x + 9, g.y, g.z), P = [salStart, a]; for (let k = 1; k <= 6; k++) { const u = k / 7, w = Math.sin(Math.PI * u), p = a.clone().lerp(e, u); p.y -= b * w; p.z -= 34 * w; P.push(p); } P.push(e, g); return P; }, DIM.salineL, 0, 260);
  const off = solve(b => [salStart, V(105, 1450, 3), V(107, 1410, 6), V(110, 1365, 9), V(112, 1320, 11), V(113, 1275 - b * .2, 12), V(113, 1235 - b * .4, 12), V(112, 1195 - b * .6, 11), V(111, 1160 - b * .8, 10), V(111, 1130 - b, 10)], DIM.salineL, -60, 160);
  if (c > .999) return on; if (c < .001) return off; const m = on.map((p, i) => p.clone().lerp(off[i], 1 - c)), n = m.length - 1;
  return solve(k => m.map((p, i) => V(p.x + k * .35 * Math.sin(Math.PI * i / n), p.y - k * Math.sin(Math.PI * i / n), p.z)), DIM.salineL, 0, 260);
}
const PIN = V(-105, 1885 - BAG_END - SC_OFF, 0);
export const RES = V(-137, 585, 20);
const trIdle = [[0, -20, 0], [-2, -60, 8], [-46, -110, 30], [-70, -180, 44], [-34, -262, 50], [34, -262, 46], [56, -196, 40], [8, -150, 46], [-40, -176, 60]], trFill = [[0, -20, 0], [0, -62, 6], [4, -150, 30], [6, -270, 52], [0, -390, 66], [-34, -462, 74], [-82, -470, 75], [-111, -446, 75], [-113, 505 - BAG_END - 585, 75]];
const transfer = c => trIdle.map((p, i) => V(...p.map((v, k) => mix(v, trFill[i][k], c))).add(RES));
export const suction = () => [V(-137, RES.y + 310, 30), V(-139, RES.y + 345, 32), V(-180, 985, 50), V(-262, 985, 72), V(-340, 905, 92), V(-420, 846, 104), V(-492, 832, 104), V(-532, 826, 98)];
export const vacuum = () => [V(-105, RES.y + 310, 14), V(-104, RES.y + 342, 10), V(-132, 966, -36), V(-210, 925, -90), V(-310, 720, -120), V(-372, 500, -90), V(-400, 400, -30), V(-440, 382, 18), V(-485, 380, 20)];
export const STATIC = { wastePts };

export function sim(i, t) {
  const b = { v: 0, p: null, col: COL.bloodBag, on: true }, c = { v: 0, p: P3(HOOK.LOW) }, n = { v: 0, p: P3(HOOK.OFF), on: false };
  const o = { res: 0, sal: 1000, waste: 0, b, c, n, salOn: 1, trans: 0, transFlow: 0, suck: 0, lever: 0, vac: 0, park: 0 };
  b.p = P3(HOOK.TL); const E = null, T = { P: {}, C: {}, W: {}, S: {}, X: {} }; o.T = T;
  const next = (a, z) => mix(0, 400, (a + (z - a) * t) / 100);      // blood for the next unit keeps collecting
  const red = new THREE.Color(0x7a0a14), bright = new THREE.Color(COL.blood);
  const dil = f => '#' + red.clone().lerp(bright, f).getHexString();
  o.red = dil(0);
  if (i === 0) { const f = S(.06, .97, t) * .5 + Math.min(1, Math.max(0, (t - .06) / .91)) * .5; o.res = 500 * f; o.suck = t > .02 && t < .985 ? 1 : 0; o.suckFront = S(0, .07, t); o.vac = S(0, .06, t) * (1 - S(.96, 1, t)); o.salOn = 1; }
  if (i === 1) {
    const d = S(.0, .05, t), dn = S(.05, .25, t), up = S(.8, .96, t), f = S(.3, .76, t); o.salOn = 1 - S(0, .07, t) + S(.95, 1, t);
    b.p = up > 0 ? path([HOOK.FILL, [-380, 900, 260], [-300, 1450, 120], HOOK.DIL], up) : path([HOOK.TL, [-330, 1500, 220], [-380, 900, 260], HOOK.FILL], dn);
    o.park = (dn > 0 && up < 1) ? Math.min(S(.03, .1, t), 1 - S(.93, .97, t)) : 0; o.res = 500 * (1 - f); b.v = 500 * f; o.trans = S(.16, .27, t) * (1 - S(.79, .88, t)); o.transFlow = t > .27 && t < .78 ? 1 : 0; o.transFront = S(.26, .33, t); o.red = dil(0);
  }
  if (i === 2) { const f = S(.08, .82, t); b.p = path([HOOK.DIL, [-240, 1700, 0], [-200, 1860, 40], HOOK.TL], S(.86, .99, t)); b.v = 500 + 500 * f; o.sal = 1000 - 500 * f; o.red = dil(f); o.lever = S(0, .08, t); o.res = next(0, 12); T.S = { a: COL.saline, front: S(.02, .14, t), flow: t > .06 && t < .83 ? 1 : 0 }; o.pig = t > .1 ? COL.saline : null; o.pigFlow = 1; }
  if (i === 3) { const f = S(.22, .95, t); b.v = 1000; o.sal = 500 - 50 * f; o.red = dil(1); o.lever = 1 + S(0, .08, t); o.res = next(12, 24); const fl = t > .05 && t < .96 ? 1 : 0; T.S = { a: COL.saline, front: 1, flow: fl }; T.P = { a: COL.saline, front: S(.04, .34, t), flow: fl }; T.C = { a: COL.saline, front: S(.34, .72, t), rev: 1, flow: fl }; T.W = { a: COL.saline, front: S(.34, .8, t), flow: fl }; c.v = 15 * S(.7, .95, t); c.col = COL.saline; o.waste = 35 * S(.75, .97, t); o.wcol = COL.saline; }
  if (i === 4) { const f = S(.14, .93, t) * .35 + Math.min(1, Math.max(0, (t - .14) / .79)) * .65, fl = t > .04 && t < .95 ? 1 : 0; b.v = 1000 * (1 - f); o.sal = 450; o.red = dil(1); o.lever = 3 - S(0, .06, t) * 0; o.leverFrom = S(0, .06, t); o.res = next(24, 58); T.S = { a: COL.saline, front: 1 };
    T.P = { a: COL.blood, b: COL.saline, front: S(.03, .1, t), flow: fl }; T.C = { a: COL.cells, b: COL.saline, front: S(.1, .19, t), rev: 1, flow: fl }; T.W = { a: COL.pale, b: COL.saline, front: S(.1, .2, t), flow: fl }; c.v = 15 + 485 * f; c.col = t > .17 ? COL.cells : COL.saline; o.waste = 35 + 500 * f; o.wcol = COL.pale; }
  const keep = { P: { a: COL.blood }, C: { a: COL.cells }, W: { a: COL.pale } };
  if (i === 5) { o.sal = 450; o.red = dil(1); o.lever = 3; o.leverFrom = 1; o.salOn = 1 - S(.02, .16, t); c.v = 500; c.col = COL.cells; o.waste = 535; o.wcol = COL.pale; o.res = next(58, 72); Object.assign(T, keep); T.S = { a: COL.saline, front: 1 };
    c.p = path([HOOK.LOW, [230, 1330, 250], [262, 1700, 235], [30, 1960, 190], HOOK.TL], S(.22, .78, t)); b.p = path([HOOK.TL, [-260, 1790, 190], [-250, 1480, 250], HOOK.LOW], S(.2, .7, t)); }
  if (i === 6) { const f = S(.1, .93, t) * .35 + Math.min(1, Math.max(0, (t - .1) / .83)) * .65, fl = t > .03 && t < .95 ? 1 : 0; o.sal = 450; o.lever = 3; o.leverFrom = 1; o.salOn = 0; b.p = P3(HOOK.LOW); c.p = P3(HOOK.TL); c.v = 500 * (1 - f); c.col = COL.cells; b.v = 250 * f; o.red = COL.cells; o.waste = 535 + 250 * f; o.wcol = COL.pale; o.res = next(72, 94); T.S = { a: COL.saline, front: 1 };
    T.C = { a: COL.cells, front: 1, flow: fl }; T.P = { a: COL.cells, b: COL.blood, front: S(.02, .11, t), rev: 1, flow: fl }; T.W = { a: COL.pale, front: 1, flow: fl }; }
  if (i === 7) {
    o.sal = 450; o.lever = 3; o.leverFrom = 1; o.red = COL.cells; b.v = 250; o.waste = 785; o.wcol = COL.pale; T.W = { a: COL.pale }; T.S = { a: COL.saline, front: 1 };
    b.p = path([HOOK.LOW, [120, 1330, 300], [260, 1400, 240], HOOK.OUT], S(.03, .2, t)); c.p = path([HOOK.TL, [30, 1960, 190], [262, 1700, 300], [200, 1330, 280], HOOK.LOW], S(.16, .36, t));
    const f = S(.36, .62, t), d = S(.77, .9, t); n.on = t > .12; n.p = t < .64 ? path([HOOK.OFF, [-620, 800, 420], HOOK.FILL], S(.12, .32, t)) : t < .9 ? path([HOOK.FILL, [-380, 900, 260], [-300, 1450, 120], HOOK.DIL], S(.64, .73, t)) : path([HOOK.DIL, [-240, 1700, 0], [-200, 1860, 40], HOOK.TL], S(.91, .99, t)); n.v = 400 * f + 400 * d; n.col = dil(d);
    o.res = 376 + 24 * S(0, .2, t) - 400 * f; o.trans = S(.24, .34, t) * (1 - S(.63, .7, t)); o.transFlow = t > .35 && t < .63 ? 1 : 0; o.transFront = S(.33, .39, t); o.salOn = S(.73, .77, t); o.sal = 450 - 400 * d; o.park = S(.02, .07, t) * (1 - S(.73, .76, t)); o.parkLow = 1 - S(.08, .2, t);
    if (t > .76) { o.leverFrom = 0; o.lever = 1; T.S.flow = t < .9 ? 1 : 0; o.pigN = COL.saline; } }
  // stopcock: below the connected primary bag, or parked on the pole clip
  const host = i === 7 && t > .4 ? n.p : b.p, under = V(host.x, host.y - BAG_END - SC_OFF, host.z), low = V(HOOK.LOW[0], HOOK.LOW[1] - BAG_END - SC_OFF, HOOK.LOW[2]);
  let sc = under; if (i === 1) sc = under.clone().lerp(P3(PARK), o.park); if (i === 7) sc = t < .73 ? low.clone().lerp(P3(PARK), S(.04, .2, t)).add(V(-110 * Math.sin(Math.PI * S(.04, .2, t)), 0, 70 * Math.sin(Math.PI * S(.04, .2, t)))) : P3(PARK).lerp(under, S(.73, .76, t));
  o.sc = sc; const ce = V(c.p.x, c.p.y - BAG_END - 6, c.p.z); o.ce = ce;
  const hi = y => S(1000, 1430, y);
  o.lines = () => ({ P: bloodLine(V(sc.x, sc.y - SC_OFF, sc.z), -1, hi(sc.y)), C: bloodLine(ce, 1, hi(ce.y)), S: salineLine(o.salOn, sc), X: transfer(o.trans) });
  o.key = [sc.x, sc.y, sc.z, ce.x, ce.y, ce.z, o.salOn, o.trans].map(v => v.toFixed(3)).join();
  // lever points at the closed port: 0 bag/line free, dilution → filter line closed, priming → bag closed, filtration → saline closed
  const A = { none: -Math.PI / 2, down: Math.PI, up: 0 }; o.ang = o.lever <= 1 ? mix(A.none, -A.down, o.lever) : o.lever <= 2 ? mix(-Math.PI, 0, o.lever - 1) : mix(0, A.none, o.leverFrom); return o;
}
