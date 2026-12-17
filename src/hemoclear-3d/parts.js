// Geometry and materials for the HemoClear showcase. All dimensions are in millimetres.
import * as THREE from 'three';

export const DIM = {
  filterD: 124, portPitch: 35, tubeOD: 4.2, tubeID: 3.0, lineL: 1000, salineL: 380,
  poleR: 12.5, poleTopR: 9, standH: 1905, baseR: 300,
  bagW: 137, bagH: 257, bagCap: 1000, wasteW: 230, wasteH: 250, wasteCap: 2000,
  resR: 66, resH: 262, resCap: 3000,
};
export const FY = 1385, FZ = 85;             // filter centre height, distance in front of pole
export const FLAT = 10;                      // recessed deck above filter mid-plane

/* ---------- materials ---------- */
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const crinkle = (() => {
  const c = canvas(256, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = rnd() * h, l = 40 + rnd() * 150, a = Math.PI / 2 + (rnd() - .5) * 1.5, b = rnd() > .5 ? 255 : 0;
      g.strokeStyle = `rgba(${b},${b},${b},${.05 + rnd() * .08})`; g.lineWidth = 5 + rnd() * 18; g.lineCap = 'round';
      g.filter = 'blur(6px)'; g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + (rnd() - .5) * 60, y + l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();

// Clear plastic: nearly invisible face-on, denser at grazing angles, highlights always visible.
export function clearMat(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: o.color ?? 0xeef4f6, roughness: o.rough ?? .13, metalness: 0, transparent: true, opacity: o.base ?? .07,
    depthWrite: false, side: o.side ?? THREE.DoubleSide, envMapIntensity: o.env ?? 1.25, ior: 1.5,
  });
  if (o.bump) { m.bumpMap = crinkle; m.bumpScale = o.bump; }
  const edge = new THREE.Color(o.edgeColor ?? 0x6f838d), k = o.edge ?? .62, sp = o.spec ?? .8;
  m.onBeforeCompile = s => {
    s.uniforms.uEdgeC = { value: edge }; s.uniforms.uEdge = { value: k }; s.uniforms.uSpec = { value: sp };
    s.fragmentShader = 'uniform vec3 uEdgeC;uniform float uEdge,uSpec;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.3);
      vec3 spc=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
      float sl=max(spc.r,max(spc.g,spc.b));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,uEdgeC*.95+spc*.5,fr*.75);
      gl_FragColor.a=clamp(opacity+fr*uEdge+smoothstep(.25,1.4,sl)*uSpec,0.,.96);`);
  };
  return m;
}
export const std = (color, rough = .4, metal = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, side: THREE.DoubleSide, ...o });

export const COL = { blood: 0x9c0712, bloodBag: 0x8a0610, cells: 0x43020a, saline: 0xbfdfea, straw: 0xd9a53c, pale: 0xe2c987 };
export const M = {
  red: std(0x9c0210, .34, 0, { clearcoat: .5, clearcoatRoughness: .2 }),
  redDeck: std(0x980210, .46), redMark: std(0x6d010a, .5),
  chrome: std(0xd9dde0, .12, 1),
  steel: std(0xc6cacd, .3, 1),
  blue: std(0x0a3aae, .32, 0, { clearcoat: .5, clearcoatRoughness: .25 }),
  blueSoft: std(0x0d52ae, .35, 0, { clearcoat: .3 }),
  black: std(0x17191b, .5),
  rubber: std(0x202224, .78),
  white: std(0xe6e8e8, .38, 0, { clearcoat: .25 }),
  grey: std(0xbfc5c8, .42, 0, { clearcoat: .2 }),
  greyD: std(0x7a8388, .5),
  luer: clearMat({ color: 0xd9d2ee, edgeColor: 0x8f86b6, base: .28, edge: .6, rough: .08 }),
  luerClear: clearMat({ base: .22, edge: .6, rough: .08 }),
  tube: clearMat({ base: .10, edge: .72, rough: .06, spec: 1, side: THREE.FrontSide }),
  bag: clearMat({ base: .075, edge: .55, rough: .14, bump: 6, spec: .85 }),
  flange: clearMat({ base: .3, edge: .3, rough: .3, color: 0xcbd6db }),
  shell: clearMat({ base: .05, edge: .72, rough: .05, spec: .9 }),
};

/* ---------- helpers ---------- */
export function mesh(g, m, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z);
  o.castShadow = cast && !m.transparent; o.receiveShadow = !m.transparent; if (m.transparent) o.renderOrder = 5; return o;
}
export const cyl = (r1, r2, h, n = 32, open = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, open);
export const lathe = (pts, n = 64) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
export function rbox(w, h, d, r = 4, seg = 4) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
  const bev = Math.min(r * .5, d * .2), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: 8 });
  g.translate(0, 0, -(d - 2 * bev) / 2); return g;
}
export const pipe = (pts, r, n = 60, rad = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), n, r, rad);
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;

// liquid: light passes the thin edges, so colour brightens towards the rim
function thin(m) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float e=1.-abs(dot(normal,normalize(vViewPosition))); diffuseColor.rgb=mix(diffuseColor.rgb*.82,min(diffuseColor.rgb*2.1+vec3(.05,0.,0.)*step(diffuseColor.g,.2),vec3(1.)),pow(e,1.7)*.8); }`); }; }

/* ---------- flexible bag with a liquid level that follows its volume ---------- */
export class Bag {
  constructor({ w, h, cap, T, scale, label, taper = 38, color = COL.bloodBag, wide = .5, step = 100 }) {
    Object.assign(this, { w, h, cap, T, taper, wide, color }); this.vol = -1;
    this.group = new THREE.Group(); this.top = -12;             // body starts 12 mm under the hook
    // cumulative volume table → level for any volume
    this.N = 200; const acc = [0];
    for (let i = 0; i < this.N; i++) { const v = (i + .5) / this.N; acc.push(acc[i] + this.hw(v) * this.th(v)); }
    const full = acc[Math.round(this.N * .93)]; this.acc = acc.map(a => a / full);
    // shell (front + back skins)
    const A = 36, B = 44, pos = [], uv = [], idx = [];
    for (const side of [1, -1]) for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const u = -1 + 2 * i / A, v = j / B, p = this.pt(u, v, side, 1); pos.push(...p); uv.push(i / A, v);
    }
    const S = (A + 1) * (B + 1);
    for (let k = 0; k < 2; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const a = k * S + j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; k ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.shell = mesh(g, M.bag); this.group.add(this.shell);
    // printed scale, on the front skin
    if (scale || label) {
      const fg = g.clone(); fg.setIndex(idx.slice(0, idx.length / 2));
      const W = 512, H = Math.round(512 * h / w), tex = new THREE.CanvasTexture(canvas(W, H, c => this.print(c, W, H, label, step))); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const pm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 });
      const p = mesh(fg, pm, 0, 0, .5); p.renderOrder = 6; this.group.add(p);
    }
    // welded seam with hanging eyelet
    const out = (o) => { const L = [], R = []; for (let j = 0; j <= 60; j++) { const v = j / 60, y = this.y(v) + (v - .5) * 2 * o, x = this.hw(v) + o; R.push([x, y]); L.unshift([-x, y]); } return [...R, ...L]; };
    const shp = new THREE.Shape(out(5.5).map(p => new THREE.Vector2(...p))), hole = new THREE.Path(out(-.6).map(p => new THREE.Vector2(...p)).reverse()); shp.holes.push(hole);
    this.group.add(mesh(new THREE.ExtrudeGeometry(shp, { depth: .9, bevelEnabled: false, curveSegments: 1 }), M.flange, 0, 0, -.45));
    const tab = new THREE.Shape(); tab.moveTo(-17, -9); tab.lineTo(-13, 5); tab.quadraticCurveTo(0, 12, 13, 5); tab.lineTo(17, -9); tab.closePath(); const eh = new THREE.Path(); eh.absellipse(0, 0, 6.5, 4, 0, Math.PI * 2, true); tab.holes.push(eh);
    this.group.add(mesh(new THREE.ExtrudeGeometry(tab, { depth: 1.2, bevelEnabled: false }), M.flange, 0, 0, -.6));
    // liquid
    this.cu = 30; this.cv = 26; const n = (this.cu + 1) * (this.cv + 1) * 2 + (this.cu + 1) * 7, fi = [];
    const C = this.cu + 1, half = C * (this.cv + 1);
    for (let k = 0; k < 2; k++) for (let j = 0; j < this.cv; j++) for (let i = 0; i < this.cu; i++) { const a = k * half + j * C + i, b = a + 1, c = a + C, d = c + 1; k ? fi.push(a, c, b, b, c, d) : fi.push(a, b, c, b, d, c); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < this.cu; i++) { const a = 2 * half + j * C + i, b = a + 1, c = a + C, d = c + 1; fi.push(a, b, c, b, d, c); }
    this.fg = new THREE.BufferGeometry(); this.fp = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3); this.fg.setAttribute('position', this.fp); this.fg.setIndex(fi);
    this.mat = new THREE.MeshPhysicalMaterial({ color, roughness: .16, clearcoat: .6, clearcoatRoughness: .1, side: THREE.DoubleSide });
    thin(this.mat); this.fluid = new THREE.Mesh(this.fg, this.mat); this.fluid.castShadow = true; this.fluid.frustumCulled = false; this.group.add(this.fluid);
  }
  y(v) { return this.top - this.h + v * this.h; }
  hw(v) { const y = v * this.h, W = this.w / 2, r = 20, t = this.taper; let x = W; if (y < t) x = W * mix(this.wide, 1, Math.sin(Math.min(1, y / t) * Math.PI / 2)); const d = this.h - y; if (d < r) x = W - r + Math.sqrt(Math.max(0, r * r - (r - d) ** 2)); return x; }
  th(v) { return this.T * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 5)), .6) * mix(1, .62, smooth(.3, 1, v)); }
  pt(u, v, side, k) { const x = u * this.hw(v), z = this.th(v) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), .62) * side * k; return [x, this.y(v), z]; }
  level(vol) { const f = vol / this.cap; let i = 1; while (i < this.N && this.acc[i] < f) i++; const a = this.acc[i - 1], b = this.acc[i]; return (i - 1 + (f - a) / Math.max(1e-6, b - a)) / this.N; }
  print(c, W, H, label, step) {
    c.clearRect(0, 0, W, H); const ink = '#274a86'; c.fillStyle = c.strokeStyle = ink;
    if (label === 'saline') {
      c.fillStyle = '#1d5fa8'; c.font = '700 60px Arial'; c.textAlign = 'center'; c.fillText('NaCl 0.9%', W / 2, H * .24); c.font = '500 30px Arial'; c.fillText('1000 mL', W / 2, H * .24 + 44); c.fillRect(W * .2, H * .24 + 66, W * .6, 4);
    } else if (label) { c.font = '600 27px Arial'; c.textAlign = 'center'; label.split('|').forEach((t, i) => c.fillText(t, W / 2, H * .10 + i * 32)); }
    c.textAlign = 'left'; c.font = '600 22px Arial';
    for (let q = step; q <= this.cap; q += step) { const y = H * (1 - this.level(q)); if (y < H * .15 && label !== 'saline') continue; if (y < H * .33 && label === 'saline') continue; c.fillRect(W * .15, y - 1.5, 44, 3); c.fillText(q, W * .15 + 52, y + 8); const ym = H * (1 - this.level(q - step / 2)); c.fillRect(W * .15, ym - 1, 22, 2); }
  }
  set(vol, color) {
    if (color !== undefined) this.mat.color.set(color);
    vol = Math.max(0, Math.min(this.cap * 1.04, vol)); if (Math.abs(vol - this.vol) < .05) return; this.vol = vol; this.fluid.visible = vol > 1.5; if (!this.fluid.visible) return;
    const L = this.level(vol), a = this.fp.array, C = this.cu + 1; let o = 0; const k = .975, kx = .995;
    for (const s of [1, -1]) for (let j = 0; j <= this.cv; j++) for (let i = 0; i <= this.cu; i++) { const p = this.pt(-1 + 2 * i / this.cu, .006 + (L - .006) * j / this.cv, s, k); a[o++] = p[0] * kx; a[o++] = p[1]; a[o++] = p[2]; }
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= this.cu; i++) { const p = this.pt(-1 + 2 * i / this.cu, L, 1, k); a[o++] = p[0] * kx; a[o++] = p[1]; a[o++] = p[2] * (1 - j / 3); }
    this.fp.needsUpdate = true; this.fg.computeVertexNormals();
  }
}

/* ---------- tubing ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const curveOf = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
export function curveLen(pts, n = 90) { const c = curveOf(pts), p = V(), q = V(); let L = 0; c.getPoint(0, q); for (let i = 1; i <= n; i++) { c.getPoint(i / n, p); L += p.distanceTo(q); q.copy(p); } return L; }
// even out the curvature the way semi-rigid PVC does; the ends stay square to their connectors
function relax(pts, n = 44, passes = 9) {
  const c = curveOf(pts); c.arcLengthDivisions = 120; let P = c.getSpacedPoints(n);
  for (let k = 0; k < passes; k++) { const Q = P.map(p => p.clone()); for (let i = 1; i < n; i++) { const w = i === 1 || i === n - 1 ? .12 : .5; Q[i].lerp(P[i - 1].clone().add(P[i + 1]).multiplyScalar(.5), w); } P = Q; }
  return P;
}
// find the slack value that gives exactly the wanted length
export function solve(make0, L, lo, hi) { const make = v => relax(make0(v)); const up = curveLen(make(hi)) > curveLen(make(lo)); for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; (curveLen(make(m)) > L) === up ? hi = m : lo = m; } return make((lo + hi) / 2); }

export class Tube {
  constructor(od, id, seg = 130, rad = 12) {
    this.od = od / 2; this.id = id / 2; this.seg = seg; this.rad = rad; this.group = new THREE.Group(); this.pts = []; this.length = 0;
    const idx = []; for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const mk = () => { const g = new THREE.BufferGeometry(), n = (seg + 1) * (rad + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(idx); return g; };
    this.go = mk(); this.gi = mk();
    this.U = { uFront: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uCB: { value: new THREE.Color() }, uRev: { value: 0 }, uFlow: { value: 0 }, uT: { value: 0 }, uLen: { value: 1 } };
    const m = new THREE.MeshPhysicalMaterial({ color: COL.blood, roughness: .2, clearcoat: .5 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.U);
      s.vertexShader = 'varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=uv.x;');
      s.fragmentShader = 'varying float vS;uniform float uFront,uA,uB,uRev,uFlow,uT,uLen;uniform vec3 uCB;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float s=uRev>.5?1.-vS:vS; bool a=s<uFront; if((a?uA:uB)<.5) discard; if(!a) diffuseColor.rgb=uCB;
        float w=fract(s*uLen/90.-uT*.9); float pu=smoothstep(.0,.16,w)*(1.-smoothstep(.16,.42,w))*uFlow;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.16,.10,.09),pu);`);
    };
    this.mat = m; this.fluid = new THREE.Mesh(this.gi, m); this.shell = new THREE.Mesh(this.go, M.tube);
    this.fluid.frustumCulled = this.shell.frustumCulled = false; this.fluid.castShadow = true; this.shell.renderOrder = 7; this.group.add(this.fluid, this.shell);
  }
  set(points) {
    const c = curveOf(points), n = this.seg, dense = 260, P = [], acc = [0]; for (let i = 0; i <= dense; i++) { P.push(c.getPoint(i / dense)); if (i) acc.push(acc[i - 1] + P[i].distanceTo(P[i - 1])); }
    const L = this.length = acc[dense]; this.U.uLen.value = L; const Q = []; let k = 0;
    for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < dense - 1 && acc[k + 1] < s) k++; Q.push(P[k].clone().lerp(P[k + 1], Math.min(1, (s - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k])))); }
    this.pts = Q; const T = V(), N = V(), B = V(), pT = V(); const r = this.rad, po = this.go.attributes, pi = this.gi.attributes;
    for (let i = 0; i <= n; i++) {
      T.subVectors(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)]).normalize();
      if (!i) { N.set(0, 0, 1); if (Math.abs(T.z) > .9) N.set(1, 0, 0); } N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); pT.copy(T);
      for (let j = 0; j <= r; j++) { const a = j / r * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), q = i * (r + 1) + j, nx = N.x * x + B.x * y, ny = N.y * x + B.y * y, nz = N.z * x + B.z * y, p = Q[i];
        po.position.setXYZ(q, p.x + nx * this.od, p.y + ny * this.od, p.z + nz * this.od); pi.position.setXYZ(q, p.x + nx * this.id, p.y + ny * this.id, p.z + nz * this.id);
        po.normal.setXYZ(q, nx, ny, nz); pi.normal.setXYZ(q, nx, ny, nz); po.uv.setXY(q, i / n, j / r); pi.uv.setXY(q, i / n, j / r); }
    }
    for (const g of [po, pi]) g.position.needsUpdate = g.normal.needsUpdate = g.uv.needsUpdate = true;
  }
  at(s, out = V()) { const f = s * this.seg, i = Math.min(this.seg - 1, f | 0); return out.copy(this.pts[i]).lerp(this.pts[i + 1], f - i); }
  fill({ a = null, b = null, front = 1, rev = 0, flow = 0 }) { const u = this.U; u.uA.value = a === null ? 0 : 1; u.uB.value = b === null ? 0 : 1; if (a !== null) this.mat.color.set(a); if (b !== null) u.uCB.value.set(b); u.uFront.value = front; u.uRev.value = rev; u.uFlow.value = flow; this.fluid.visible = a !== null || b !== null; }
}

/* ---------- static equipment ---------- */
export function makeFilter() {
  const g = new THREE.Group(), R = DIM.filterD / 2, a = 11, b = 19, c = R - a, pts = [[0, FLAT - 1.2], [38, FLAT - 1.2]];
  for (let i = 0; i <= 40; i++) { const t = Math.PI - Math.asin(FLAT / b) * 1 - i / 40 * (Math.PI * 2 - 2 * Math.asin(FLAT / b)) * 1; const x = c + a * Math.cos(t), y = b * Math.sin(t); pts.push([x, y]); }
  pts.push([38, -FLAT], [0, -FLAT]);
  g.add(mesh(lathe(pts, 128), M.red)); g.add(mesh(cyl(39.5, 39.5, 1.4, 96), M.redDeck, 0, FLAT - .5, 0));
  for (const s of [-1, 0, 1]) {
    const x = s * DIM.portPitch; g.add(mesh(new THREE.TorusGeometry(5.6, 1, 12, 40).rotateX(Math.PI / 2), M.red, x, FLAT + .4, 0)); g.add(mesh(cyl(4.6, 4.6, .4, 32), std(0x5d060c, .6), x, FLAT + .35, 0));
    g.add(mesh(lathe([[0, 0], [2.3, 0], [2.5, 9], [4.1, 9.4], [4.1, 15], [3.4, 15.4], [3.1, 24], [2.2, 24.2]], 28), s ? M.luer : M.luerClear, x, FLAT, 0));
    for (const r of s ? [0, 1] : [0]) g.add(mesh(new THREE.BoxGeometry(r ? 1.3 : 7, .9, r ? 7 : 1.3), M.redMark, x, FLAT + .5, 15)); // moulded + / − marks
  }
  return g;
}
// HemoClear clamp: straps to the pole, carries the filter and has a hanging hook underneath
export function makeClamp() {
  const g = new THREE.Group(), s = new THREE.Shape(); // (z, y), origin = filter centre height at the pole
  s.moveTo(13, -20); s.lineTo(104, -20); s.quadraticCurveTo(108, -24, 106, -32); s.bezierCurveTo(100, -44, 92, -52, 91, -66); s.bezierCurveTo(90, -78, 99, -79, 102, -71); s.lineTo(107, -73); s.bezierCurveTo(106, -94, 83, -92, 83.5, -68); s.bezierCurveTo(84, -50, 72, -48, 56, -52); s.lineTo(13, -84); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: 13, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 3 }); e.translate(0, 0, -6.5); e.rotateY(-Math.PI / 2); g.add(mesh(e, M.white));
  g.add(mesh(rbox(34, 66, 16, 4), M.white, 0, -52, 16));
  for (const y of [-32, -72]) { g.add(mesh(new THREE.TorusGeometry(15, 2.6, 8, 40).rotateX(Math.PI / 2).scale(1, 2.2, 1), M.black, 0, y, 0)); }
  return g;
}
export function makeStand() {
  const g = new THREE.Group(), H = DIM.standH;
  g.add(mesh(cyl(DIM.poleR, DIM.poleR, 1060, 40), M.chrome, 0, 630, 0)); g.add(mesh(cyl(DIM.poleTopR, DIM.poleTopR, 720, 40), M.chrome, 0, 1515, 0));
  g.add(mesh(lathe([[9.4, 0], [17, 0], [18, 4], [18, 30], [14, 38], [9.4, 40]], 40), M.black, 0, 1148, 0));
  // head with hooks
  g.add(mesh(lathe([[9.2, -42], [17, -42], [19, -30], [19, 6], [14, 14], [0, 16]], 40), M.blue, 0, H - 22, 0));
  for (const s of [-1, 1]) {
    g.add(mesh(pipe([[0, H - 18, 0], [s * 45, H - 18, 0], [s * 78, H - 14, 0]], 6.5, 24), M.blue));
    g.add(mesh(pipe([[s * 66, H - 15, 0], [s * 84, H - 13, 0], [s * 96, H - 19, 0], [s * 105, H - 24, 0], [s * 118, H - 19, 0], [s * 123, H - 4, 0], [s * 116, H + 9, 0]], 4, 50), M.blue));
    g.add(mesh(new THREE.SphereGeometry(4, 16, 12), M.blue, s * 116, H + 9, 0));
  }
  // five-arm base on castors
  g.add(mesh(lathe([[0, 60], [34, 60], [38, 66], [38, 96], [30, 108], [16, 114], [13, 118]], 48), M.blue));
  for (let i = 0; i < 5; i++) {
    const a = new THREE.Group(); a.rotation.y = -Math.PI / 2 + i * Math.PI * 2 / 5;
    const s = new THREE.Shape(); s.moveTo(25, 64); s.lineTo(25, 102); s.bezierCurveTo(120, 106, 220, 98, 306, 84); s.quadraticCurveTo(318, 80, 314, 68); s.lineTo(285, 68); s.bezierCurveTo(200, 78, 110, 80, 25, 64);
    const e = new THREE.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelSize: 4, bevelThickness: 5, bevelSegments: 4 }); e.translate(0, 0, -12); a.add(mesh(e, M.blue));
    a.add(mesh(cyl(6, 6, 22, 20), M.steel, 298, 66, 0)); a.add(mesh(rbox(44, 26, 15, 8), M.black, 302, 50, 0));
    for (const z of [-11, 11]) { a.add(mesh(cyl(29, 29, 14, 40).rotateX(Math.PI / 2), M.rubber, 306, 29, z)); a.add(mesh(cyl(13, 13, 16, 30).rotateX(Math.PI / 2), M.greyD, 306, 29, z)); }
    g.add(a);
  }
  // small line clip that parks the stopcock while a bag is off the stand
  g.add(mesh(rbox(16, 12, 10, 3), M.white, -12, 1478, 12));
  return g;
}

export class Reservoir {
  constructor() {
    const g = this.group = new THREE.Group(), H = DIM.resH, R = DIM.resR; this.vol = -1; this.H = H - 24;
    g.add(mesh(lathe([[R - 6, 2], [R - 1, 6], [R + 4, H - 14], [R + 4, H - 8]], 72), M.shell)); g.add(mesh(lathe([[R - 8, 4], [R - 3, 7], [R + 1.6, H - 14]], 72), M.shell));
    g.add(mesh(lathe([[0, -6], [R + 2, -6], [R + 5, -3], [R + 5, 5], [R, 7], [0, 5]], 72), M.black));
    // inner coarse-filter sleeve
    const tx = new THREE.CanvasTexture(canvas(512, 256, (c, w, h) => { c.fillStyle = '#eef1ee'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,135,130,.55)'; for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } })); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.repeat.x = 2;
    const sl = mesh(cyl(42, 39, H - 62, 56, true), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false }), 0, H / 2 + 12, 0); sl.renderOrder = 3; g.add(sl);
    // printed scale
    const st = new THREE.CanvasTexture(canvas(512, 1024, (c, w, h) => { c.fillStyle = '#25333b'; c.font = '600 46px Arial'; for (let v = 100; v <= 3000; v += 100) { const y = h * (1 - this.lev(v) / this.H), big = v % 500 === 0; c.fillRect(150, y - 3, big ? 110 : 60, 6); if (big) c.fillText(v, 276, y + 16); } c.font = '600 40px Arial'; c.fillText('mL', 290, 40); })); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
    const sg = new THREE.CylinderGeometry(R + 4.6, R + .2, this.H, 24, 1, true, -.42, .84); const sc = mesh(sg, new THREE.MeshStandardMaterial({ map: st, transparent: true, depthWrite: false, roughness: .5 }), 0, 7 + this.H / 2, 0); sc.renderOrder = 8; sc.rotation.y = -.12; g.add(sc);
    // lid and ports
    g.add(mesh(lathe([[R + 1, H - 16], [R + 12, H - 16], [R + 12, H - 6], [R + 8, H - 3], [54, H - 1], [50, H + 12], [44, H + 16], [0, H + 18]], 80), M.white));
    const port = (x, z, mat, h = 22) => { g.add(mesh(cyl(6.5, 7.5, h, 28), M.white, x, H + 14 + h / 2, z)); if (mat) g.add(mesh(cyl(9.5, 9.5, 15, 24), mat, x, H + 14 + h + 2, z)); };
    port(-30, -6, M.blue, 10); port(0, 10, null, 16); port(32, -6, null, 16); g.add(mesh(cyl(8.5, 8.5, 14, 24), M.blueSoft, 0, H + 36, 10)); g.add(mesh(cyl(8.5, 8.5, 14, 24), M.blueSoft, 32, H + 36, -6));
    g.add(mesh(cyl(6, 6, 16, 24), M.blueSoft, 0, -13, 0)); // bottom outlet
    // liquid
    this.mat = new THREE.MeshPhysicalMaterial({ color: COL.bloodBag, roughness: .15, clearcoat: .5 }); thin(this.mat); this.fluid = mesh(new THREE.BufferGeometry(), this.mat); g.add(this.fluid);
  }
  lev(v) { return v * 1000 / (Math.PI * (DIM.resR - 3) * (DIM.resR - 1)); }
  set(v) { if (Math.abs(v - this.vol) < .5) return; this.vol = v; this.fluid.visible = v > 3; if (!this.fluid.visible) return; const R = DIM.resR - 3.6, L = this.lev(v); this.fluid.geometry.dispose(); this.fluid.geometry = lathe([[0, 6.5], [R - 3, 6.5], [R, 9], [R + L / this.H * 4, 6.5 + L], [R - 2 + L / this.H * 4, 6 + L], [0, 5.6 + L]], 72); }
}
export function makeReservoirHolder() { // origin: reservoir base centre; pole at +x 135
  const g = new THREE.Group(), x = 135; g.add(mesh(rbox(46, 44, 44, 6), M.black, x + 2, 152, -20)); g.add(mesh(pipe([[x + 8, 152, -44], [x + 8, 150, -62], [x + 16, 128, -70]], 4, 20), M.steel));
  const ring = []; for (let i = 0; i <= 20; i++) { const a = -.35 + i / 20 * 3.9; ring.push([Math.cos(a) * 75, 196, -Math.sin(a) * 75]); } g.add(mesh(pipe(ring, 3.2, 80), M.steel));
  g.add(mesh(pipe([[x - 20, 152, -20], [98, 152, -22], [84, 170, -26], [72, 196, -26]], 3.6, 40), M.steel)); g.add(mesh(pipe([[92, 154, -22], [88, 80, -22], [84, 0, -18], [60, -20, -10], [26, -13, -4]], 3.6, 50), M.steel)); g.add(mesh(cyl(20, 20, 5, 30), M.steel, 14, -10, 18)); return g;
}
export function makePump() {
  const g = new THREE.Group(), w = 225, h = 250, d = 170; g.add(mesh(rbox(w, h, d, 20, 6), M.grey, 0, h / 2 + 14, 0)); g.add(mesh(rbox(w - 26, h - 30, 6, 12), std(0xe4e8ea, .4), 0, h / 2 + 14, d / 2));
  g.add(mesh(pipe([[-52, h + 10, 0], [-50, h + 40, 0], [0, h + 46, 0], [50, h + 40, 0], [52, h + 10, 0]], 8, 50), M.greyD)); for (const x of [-75, 75]) for (const z of [-55, 55]) g.add(mesh(cyl(13, 11, 16, 24), M.rubber, x, 8, z));
  const t = new THREE.CanvasTexture(canvas(512, 512, (c) => { c.fillStyle = '#fbfbf8'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.translate(256, 256); c.strokeStyle = c.fillStyle = '#20282c'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i <= 30; i++) { const a = (-220 + i * 260 / 30) * Math.PI / 180, r = i % 5 ? 200 : 185; c.lineWidth = i % 5 ? 4 : 9; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); c.stroke(); if (i % 10 === 0) { c.font = '600 46px Arial'; c.fillText(i ? '−' + i * 10 : '0', Math.cos(a) * 142, Math.sin(a) * 142); } } c.strokeStyle = '#1c8a4a'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 232, (-220 + 260 / 3) * Math.PI / 180, (-220 + 130) * Math.PI / 180); c.stroke(); c.font = '500 36px Arial'; c.fillText('mmHg', 0, 110); })); t.colorSpace = THREE.SRGBColorSpace;
  const z = d / 2 + 3; g.add(mesh(new THREE.CylinderGeometry(42, 44, 12, 60).rotateX(Math.PI / 2), M.steel, -34, 188, z + 4)); const dial = mesh(new THREE.CircleGeometry(38, 60), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), -34, 188, z + 10.6); g.add(dial);
  const nd = new THREE.Group(); nd.position.set(-34, 188, z + 12.5); const n = mesh(new THREE.BoxGeometry(33, 1.8, 1), std(0xb51320, .4), 11, 0, 0); nd.add(n, mesh(cyl(3.5, 3.5, 2, 20).rotateX(Math.PI / 2), M.black)); g.add(nd); g.needle = nd;
  g.add(mesh(new THREE.CircleGeometry(40, 60), clearMat({ base: .02, edge: .3 }), -34, 188, z + 15)); g.add(mesh(cyl(16, 18, 18, 40).rotateX(Math.PI / 2), M.greyD, 56, 186, z + 8)); const led = mesh(new THREE.SphereGeometry(4, 20, 14), new THREE.MeshStandardMaterial({ color: 0x27b060, emissive: 0x1fae55, emissiveIntensity: 1 }), 80, 140, z + 2); g.add(led); g.led = led;
  for (let i = 0; i < 5; i++) g.add(mesh(rbox(130, 5, 3, 1.5), M.greyD, 0, 108 - i * 15, z)); g.add(mesh(cyl(7, 8, 24, 24).rotateZ(Math.PI / 2), M.blueSoft, w / 2 + 11, 200, 20)); return g;
}
export function makeTrolley() {
  const g = new THREE.Group(), w = 400, d = 300; for (const y of [180, 700]) { g.add(mesh(rbox(w, d, 12, 14).rotateX(Math.PI / 2), M.steel, 0, y - 6, 0)); } g.add(mesh(pipe([[-w / 2 + 8, 716, -d / 2 + 8], [w / 2 - 8, 716, -d / 2 + 8]], 3.5, 8), M.chrome));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.add(mesh(cyl(9, 9, 640, 24), M.chrome, x * (w / 2 - 14), 390, z * (d / 2 - 14))); g.add(mesh(cyl(27, 27, 20, 36).rotateZ(Math.PI / 2), M.rubber, x * (w / 2 - 14), 27, z * (d / 2 - 14))); g.add(mesh(rbox(26, 34, 26, 5), M.greyD, x * (w / 2 - 14), 60, z * (d / 2 - 14))); }
  // basin with shed blood: stands in for the operative field / drain
  g.add(mesh(lathe([[0, 701], [78, 701], [92, 708], [112, 752], [124, 756], [125, 759], [111, 757], [88, 712], [76, 705], [0, 705]], 90), M.chrome)); const p = mesh(cyl(91, 84, 14, 80), std(COL.blood, .08, 0, { clearcoat: 1, clearcoatRoughness: .04 }), 0, 716, 0); g.add(p); g.pool = p; return g;
}
export function makeStopcock() { // three-way stopcock: up = bag, down = filter line, +x = saline
  const g = new THREE.Group(); g.add(mesh(cyl(6.4, 6.4, 13, 30).rotateX(Math.PI / 2), M.white)); for (const [x, y, r] of [[0, 14, 0], [0, -14, 0], [14, 0, Math.PI / 2]]) { const t = mesh(lathe([[2.2, -8], [3.4, -8], [3.8, 4], [4.6, 5], [4.6, 10], [2.2, 10]], 24), M.luerClear, x, y, 0); t.rotation.z = r === 0 ? (y > 0 ? 0 : Math.PI) : -Math.PI / 2; g.add(t); }
  const h = new THREE.Group(); h.position.z = 9; h.add(mesh(cyl(7, 7, 5, 30).rotateX(Math.PI / 2), M.blueSoft), mesh(rbox(5.5, 24, 5, 2.4), M.blueSoft, 0, 12, 0)); g.add(h); g.lever = h; return g;
}
export function makeRobertClamp() { const g = new THREE.Group(); const s = new THREE.Shape(); s.absellipse(0, 0, 8, 13, 0, Math.PI * 2); const o = new THREE.Path(); o.absellipse(0, 0, 5.4, 10.4, 0, Math.PI * 2, true); s.holes.push(o); const e = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelSize: .6, bevelThickness: .6 }); e.translate(0, 0, -2.5); g.add(mesh(e, M.white)); g.add(mesh(rbox(5, 9, 6, 1.5), M.white, 0, 0, 0)); return g; }
