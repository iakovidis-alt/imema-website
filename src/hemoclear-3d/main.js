import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as K from './parts.js';
import { sim, DUR, HOOK, BAG_END, RES, suction, vacuum, STATIC, PORT } from './sim.js';
import { TEXT } from './text.js';
const { mesh, M, DIM, FY, FZ, smooth: S, mix } = K;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Camera: centre and visible size in mm, azimuth/elevation in degrees. [until progress, view]
const VIEWS = [
  [[.55, [-330, 690, 20, 1150, 1330, 14, 8]], [1, [-300, 810, 20, 1000, 860, 18, 9]]],
  [[.2, [-130, 1050, 0, 1000, 1850, 10, 4]], [.8, [-190, 480, 60, 640, 900, 8, 5]], [1, [-110, 1150, 0, 900, 1700, -22, 4]]],
  [[.85, [-20, 1560, -10, 640, 800, -24, 5]], [1, [-20, 1640, 0, 600, 720, 6, 4]]],
  [[.5, [0, 1425, 80, 430, 400, 16, 22]], [1, [0, 985, 40, 800, 2010, 18, 4]]],
  [[.24, [0, 1425, 80, 430, 400, 14, 24]], [1, [0, 985, 40, 800, 2010, 16, 4]]],
  [[1, [0, 1380, 60, 800, 1280, 10, 4]]],
  [[.22, [0, 1425, 80, 430, 400, -14, 24]], [1, [0, 985, 40, 800, 2010, -12, 4]]],
  [[.24, [90, 1300, 60, 900, 1400, 8, 4]], [.66, [-60, 850, 60, 1150, 1500, 4, 4]], [.9, [-20, 1380, 30, 1000, 1250, -20, 4]], [1, [60, 1400, 40, 900, 1250, 8, 4]]],
];
const OVER = [-190, 960, 0, 1300, 2060, 14, 6];
const ICON = { play: 'M7 4.5v15l13-7.5z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z', replay: 'M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z', prev: 'M15.5 5 8.5 12l7 7-1.6 1.6L5.3 12l8.6-8.6z', next: 'M8.5 5l7 7-7 7 1.6 1.6 8.600-8.600-8.600-8.600z', reset: 'M11 2h2v3.07A7 7 0 0 1 18.93 11H22v2h-3.07A7 7 0 0 1 13 18.93V22h-2v-3.07A7 7 0 0 1 5.07 13H2v-2h3.07A7 7 0 0 1 11 5.07zm1 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z', full: 'M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z', exitFull: 'M8 4h2v6H4V8h4zm6 0h2v4h4v2h-6zM4 14h6v6H8v-4H4zm10 0h6v2h-4v4h-2z', zin: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z', zout: 'M5 11h14v2H5z', labels: 'M4 5h16v10h-9l-4 4v-4H4zm2 2v6h12V7z', close: 'm6.400 5 5.600 5.600L17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400-5.600-5.600L6.400 19 5 17.600l5.600-5.600L5 6.400z' };
const svg = n => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${ICON[n]}"/></svg>`;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };

export function mount(root) {
  const L = /^el/i.test(document.documentElement.lang) ? 'el' : 'en', tx = TEXT[L], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { root.classList.add('hc3d-failed'); root.querySelector('.hc3d-msg').textContent = tx.fail; return; }
  /* ---- interface ---- */
  root.classList.add('hc3d-on'); const stage = root.querySelector('.hc3d-stage'); stage.innerHTML = ''; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', tx.stage);
  const cv = renderer.domElement; cv.className = 'hc3d-canvas'; const svgL = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svgL.setAttribute('class', 'hc3d-lines'); svgL.setAttribute('aria-hidden', 'true'); const tags = el('div', 'hc3d-tags');
  const head = el('div', 'hc3d-head', '<p class="hc3d-count"></p><h3 class="hc3d-title"></h3><p class="hc3d-text"></p>'), card = el('div', 'hc3d-card', `<button type="button" class="hc3d-x" aria-label="${tx.close}">${svg('close')}</button><h4></h4><p></p>`); card.hidden = true;
  head.setAttribute('aria-live', 'polite');
  const tools = el('div', 'hc3d-tools'), hint = el('p', 'hc3d-hint', touch ? tx.hintT : tx.hint); stage.append(cv, svgL, tags, head, card, tools, hint);
  const btn = (n, f, p) => { const b = el('button', 'hc3d-b', svg(n)); b.type = 'button'; b.title = tx[n]; b.setAttribute('aria-label', tx[n]); b.onclick = f; p.append(b); return b; };
  const bar = el('div', 'hc3d-bar'), ctl = el('div', 'hc3d-ctl'), steps = el('ol', 'hc3d-steps'); bar.append(ctl, steps); root.querySelector('.hc3d-foot').replaceWith(bar, el('p', 'hc3d-note', tx.note));
  const st = { i: 0, t: 0, play: !calm, user: false, sel: null, vis: false, showL: true, end: false };
  btn('prev', () => go(Math.max(0, st.i - 1)), ctl); const bp = btn('play', () => toggle(), ctl); btn('next', () => go(Math.min(7, st.i + 1)), ctl);
  btn('zin', () => zoom(.75), tools); btn('zout', () => zoom(1.33), tools); const bf = btn('full', () => fullscreen(), tools); btn('reset', () => { st.user = false; select(null); }, tools); const bl = btn('labels', () => { st.showL = !st.showL; bl.setAttribute('aria-pressed', st.showL); dirty = true; }, tools); bl.setAttribute('aria-pressed', 'true');
  const sb = tx.steps.map((s, i) => { const li = el('li'), b = el('button', 'hc3d-s', `<span class="hc3d-p"><i></i></span><span class="hc3d-n">${s[0]}</span>`); b.type = 'button'; b.setAttribute('aria-label', `${i + 1}. ${s[0]}`); b.onclick = () => go(i); li.append(b); steps.append(li); return b; });
  card.querySelector('.hc3d-x').onclick = () => { st.user = false; select(null); };

  /* ---- full screen: the browser's own where it is allowed, otherwise the viewer fills the window ---- */
  const fsOn = () => root.classList.contains('hc3d-fs'), native = () => document.fullscreenElement || document.webkitFullscreenElement;
  function setFs(on) { root.classList.toggle('hc3d-fs', on); document.documentElement.classList.toggle('hc3d-lock', on && !native()); const n = on ? 'exitFull' : 'full'; bf.innerHTML = svg(n); bf.title = tx[n]; bf.setAttribute('aria-label', tx[n]); bf.setAttribute('aria-pressed', on); dirty = true; }
  async function fullscreen() {
    if (fsOn()) { if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else setFs(false); return; }
    const req = root.requestFullscreen || root.webkitRequestFullscreen; try { if (!req) throw 0; await req.call(root); if (native() !== root) setFs(true); } catch (e) { setFs(true); }
  }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => setFs(native() === root));
  addEventListener('keydown', e => { if (e.key === 'Escape' && fsOn() && !native()) setFs(false); });
  bf.setAttribute('aria-pressed', 'false');

  /* ---- scene ---- */
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), W = new THREE.Group(); W.scale.setScalar(.01); scene.add(W); const cam = new THREE.PerspectiveCamera(26, 1, 1, 160);
  // photographic studio: large soft boxes and dark flags, so chrome and clear plastic read
  const env = new THREE.Scene(); env.background = new THREE.Color(0xb9bfc3); const box = (x, y, z, w, h, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * 1.01), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.background.set(0x9aa2a8); box(-9, 4, 6, 4.5, 11, 9); box(10, 3, 4, 2.4, 12, 8); box(0, 11, 1, 10, 6, 8); box(3, 2, -11, 3, 12, 5); box(-3.6, 2, 11, .9, 9, 6); box(4.5, 0, 10, 4, 12, .03); box(-11, 0, -2, 4, 12, .04); box(-6.4, 0, 8.6, 1.6, 12, .05); box(0, -9, 0, 30, 30, .4);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .018).texture; pm.dispose(); scene.environmentIntensity = .5;
  const key = new THREE.DirectionalLight(0xfffaf3, 2.0); key.position.set(-6, 38, 11); key.target.position.set(-1.5, 8, 0); key.castShadow = true; const sm = touch ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); Object.assign(key.shadow.camera, { left: -13, right: 11, top: 14, bottom: -12, near: 5, far: 60 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 7; scene.add(key, key.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2, color: 0x1c2a33 })); fl.receiveShadow = true; scene.add(fl);
  const bc = document.createElement('canvas'); bc.width = bc.height = 128; const bx = bc.getContext('2d'), gr = bx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,28,34,.6)'); gr.addColorStop(.5, 'rgba(20,28,34,.2)'); gr.addColorStop(1, 'rgba(20,28,34,0)'); bx.fillStyle = gr; bx.fillRect(0, 0, 128, 128); const bt = new THREE.CanvasTexture(bc);
  const blob = (x, z, w, d, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, opacity: o })); m.position.set(x, 1 + blob.n++ * .2, z); W.add(m); }; blob.n = 0;

  const parts = {}, reg = (id, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); o.userData.part = id; W.add(o); (parts[id] ??= []).push(o); return o; };
  reg('stand', K.makeStand()); delete parts.stand; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; blob(Math.cos(a) * 306, -Math.sin(a) * 306, 120, 120, .9); } blob(0, 0, 420, 420, .35);
  reg('filter', K.makeFilter(), 0, FY, FZ); const c1 = K.makeClamp(); c1.position.set(0, FY, 0); const c3 = K.makeClamp(); c3.position.set(0, HOOK.DIL[1] + 73, 0); c3.rotation.y = -.6 * Math.PI; W.add(c3); const c2 = K.makeClamp(); c2.position.set(0, HOOK.WASTE[1] + 75 - 2, 0); W.add(c1, c2);
  const TX = -600; const tr = reg('source', K.makeTrolley(), TX, 0, 60), pump = reg('pump', K.makePump(), TX, 180, 70); for (const x of [-186, 186]) for (const z of [-136, 136]) blob(TX + x, 60 + z, 100, 100, .9); blob(TX, 60, 560, 420, .4);
  const res = new K.Reservoir(); reg('reservoir', res.group, RES.x, RES.y + 6, RES.z); const hold = K.makeReservoirHolder(); hold.position.set(RES.x, RES.y + 6, RES.z); W.add(hold);

  const tail = (bag, col = 1) => { // the bag's own lines: centre line plus two clamped service ports
    const g = bag.group, b0 = -12 - DIM.bagH; const line = mesh(K.cyl(2.1, 2.1, 52, 18), M.tube, 0, b0 - 26, 0); line.renderOrder = 7; const fl = mesh(K.cyl(1.5, 1.5, 66, 14), new THREE.MeshPhysicalMaterial({ color: K.COL.bloodBag, roughness: .2 }), 0, b0 - 27, 0); g.add(line, fl, mesh(K.cyl(4, 4, 16, 24), M.luerClear, 0, b0 + 2, 0), mesh(K.lathe([[2.2, 0], [4.4, 0], [4.4, 9], [3.2, 11], [2.2, 13]], 24), M.luerClear, 0, b0 - 60, 0)); bag.tail = fl;
    for (const s of [-1, 1]) { g.add(mesh(K.cyl(3.6, 3.6, 15, 24), M.luerClear, s * 17, b0 + 4, 0), mesh(K.pipe([[s * 17, b0, 0], [s * 18, b0 - 24, 3], [s * 20, b0 - 46, 6]], 2.4, 20, 12), M.tube), mesh(K.cyl(3.4, 2.8, 12, 20), M.white, s * 20.5, b0 - 51, 6.5)); const rc = K.makeRobertClamp(); rc.position.set(s * 18.5, b0 - 28, 3.6); rc.scale.setScalar(.8); g.add(rc); } };
  const mk = (id, label) => { const b = new K.Bag({ w: DIM.bagW, h: DIM.bagH, cap: DIM.bagCap, T: 24, scale: true, label }); tail(b); reg(id, b.group); return b; };
  const bB = mk('primary', 'AUTOLOGOUS BLOOD'), bC = mk('collection', 'AUTOLOGOUS BLOOD'), bN = mk('newbag', 'AUTOLOGOUS BLOOD');
  const sal = new K.Bag({ w: 118, h: 268, cap: 1000, T: 28, scale: true, label: 'saline', taper: 46, wide: .42, color: K.COL.saline }); reg('saline', sal.group, ...HOOK.TR); Object.assign(sal.mat, { transparent: true, opacity: .5, depthWrite: false, roughness: .05 }); sal.fluid.castShadow = false; sal.fluid.renderOrder = 2;
  sal.group.add(mesh(K.cyl(5, 5, 34, 24), M.luerClear, 0, -292, 0), mesh(K.cyl(7, 7, 14, 28), M.blueSoft, 0, -311, 0), mesh(K.lathe([[2, -395], [3.4, -395], [4, -384], [6.5, -378], [6.5, -340], [8.5, -338], [8.5, -334], [5, -318]], 28), M.luerClear), mesh(K.cyl(4.5, 3.4, 26, 24), new THREE.MeshPhysicalMaterial({ color: K.COL.saline, roughness: .1, transparent: true, opacity: .7 }), 0, -366, 0));
  const wst = new K.Bag({ w: DIM.wasteW, h: DIM.wasteH, cap: DIM.wasteCap, T: 34, scale: true, taper: 26, wide: .8, color: K.COL.straw, step: 500 }); reg('waste', wst.group, ...HOOK.WASTE); Object.assign(wst.mat, { transparent: true, opacity: .86 }); wst.group.add(mesh(K.cyl(4.6, 4.6, 24, 24), M.luerClear, 0, -15, 10), mesh(K.cyl(4, 4, 26, 24), M.luerClear, 0, -272, 0), mesh(K.cyl(6, 6, 12, 24).rotateX(Math.PI / 2), M.blueSoft, 0, -282, 0), mesh(K.rbox(26, 5, 4, 1.5), M.blueSoft, 0, -282, 8));

  const tube = (id, od, idd, seg) => { const t = new K.Tube(od, idd, seg); W.add(t.group); t.group.userData.part = id; return t; };
  const tP = tube('filter', DIM.tubeOD, DIM.tubeID, 170), tC = tube('filter', DIM.tubeOD, DIM.tubeID, 170), tW = tube('waste', DIM.tubeOD, DIM.tubeID, 170), tS = tube('saline', DIM.tubeOD, DIM.tubeID, 90), tX = tube('transfer', 10, 7, 110), tSu = tube('source', 10, 7, 120), tV = tube('pump', 10, 7, 120);
  parts.transfer = [tX.group]; tW.set(STATIC.wastePts()); tSu.set(suction()); tV.set(vacuum());
  const tip = mesh(K.pipe([[-528, 826, 99], [-556, 822, 92], [-590, 808, 82], [-622, 772, 70], [-634, 738, 64], [-638, 722, 62]], 4.4, 60), M.luerClear); W.add(tip, mesh(K.pipe([[-514, 828, 101], [-548, 823, 94]], 8, 10), M.blueSoft)); const tipF = mesh(K.pipe([[-528, 826, 99], [-556, 822, 92], [-590, 808, 82], [-622, 772, 70], [-634, 738, 64], [-638, 722, 62]], 2.9, 60), new THREE.MeshPhysicalMaterial({ color: K.COL.blood, roughness: .2 })); W.add(tipF);
  const sc = reg('stopcock', K.makeStopcock()); sc.scale.setScalar(1); const clS = K.makeRobertClamp(), clX = mesh(K.rbox(13, 30, 15, 3), M.blueSoft), endX = mesh(K.cyl(7, 8, 22, 28), M.blueSoft), endC = mesh(K.lathe([[2.2, -7], [4.4, -7], [4.4, 4], [3, 7], [2.2, 7]], 24), M.luerClear), endS = mesh(K.lathe([[2.2, -9], [4.2, -9], [4.2, 2], [3, 8], [2.2, 8]], 24), M.luer); W.add(clS, clX, endX, endC, endS); clX.userData.part = endX.userData.part = 'transfer';

  /* ---- state → scene ---- */
  let cur, lastKey = '', clock = 0, dirty = true; const up = V(0, 1, 0), A = V(), B = V();
  const ori = (o, t, s) => { t.at(Math.min(1, s + .012), A); t.at(Math.max(0, s - .012), B); t.at(s, o.position); o.quaternion.setFromUnitVectors(up, A.sub(B).normalize()); };
  function apply() {
    const o = cur = sim(st.i, st.t); if (o.key !== lastKey) { lastKey = o.key; const l = o.lines(); tP.set(l.P); tC.set(l.C); tS.set(l.S); tX.set(l.X); ori(clS, tS, .2); ori(clX, tX, .3); ori(endX, tX, .985); endC.position.copy(o.ce); endS.position.copy(l.S[l.S.length - 1]); const q = tS.at(.97, A).sub(endS.position).negate().normalize(); endS.quaternion.setFromUnitVectors(up, q.negate()); }
    res.set(o.res); sal.set(o.sal); wst.set(o.waste, o.wcol ?? K.COL.saline); bB.group.position.copy(o.b.p); bC.group.position.copy(o.c.p); bN.group.position.copy(o.n.p); bN.group.visible = o.n.on;
    bB.set(o.b.v, o.red); bC.set(o.c.v, o.c.col ?? K.COL.cells); bN.set(o.n.v, o.n.col ?? K.COL.bloodBag);
    const tl = (b, v, c, pig) => { b.tail.visible = v > 1.5 || !!pig; b.tail.material.color.set(pig || c); }; tl(bB, o.b.v, o.red, st.i === 2 ? o.pig : null); tl(bC, o.c.v, o.c.col ?? K.COL.cells); tl(bN, o.n.v, o.n.col ?? K.COL.bloodBag, o.pigN);
    sc.position.copy(o.sc); sc.lever.rotation.z = o.ang;
    tP.fill(o.T.P); tC.fill(o.T.C); tW.fill(o.T.W); tS.fill(o.T.S.a ? o.T.S : { a: K.COL.saline, front: 1 }); tX.fill(o.transFlow ? { a: K.COL.bloodBag, front: o.transFront, flow: 1 } : {});
    tSu.fill(o.suck ? { a: K.COL.blood, front: o.suckFront, rev: 1, flow: 1 } : {}); tipF.visible = !!o.suck; tV.fill({}); pump.needle.rotation.z = mix(220, 220 - 260 * 125 / 300, o.vac) * Math.PI / 180 + (o.vac > .95 ? Math.sin(clock * 9) * .012 : 0); pump.led.material.emissiveIntensity = o.vac > .1 ? 2.2 : .1; tr.pool.position.y = 716 - (st.i ? 4 : 4 * st.t);
  }

  /* ---- camera ---- */
  const ctrl = new OrbitControls(cam, cv); Object.assign(ctrl, { enableDamping: true, dampingFactor: .08, enablePan: false, enableZoom: touch, minDistance: 7, maxDistance: 75, minPolarAngle: .35, maxPolarAngle: 1.66, rotateSpeed: .7 }); cv.style.touchAction = 'pan-y';
  ctrl.addEventListener('start', () => { st.user = true; hint.classList.add('off'); });
  let wpx = 1, hpx = 1, want = { p: V(), q: V() }, snap = true, shift = 0;
  const viewOf = v => { const [x, y, z, w, h, az, e] = v, free = shift ? .66 : 1, vpad = shift ? .88 : .92, t = Math.tan(cam.fov * Math.PI / 360) * 2, d = Math.max(h / vpad, w / (wpx * free / hpx)) / t * .01 + .6, a = az * Math.PI / 180, b = e * Math.PI / 180; want.q.set(x, y, z).multiplyScalar(.01); want.p.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(want.q); return want; };
  const anchor = id => { const o = cur, b = p => V(p.x, p.y - 150, p.z + 20); switch (id) { case 'filter': return V(50, FY + 8, FZ + 25); case 'primary': case 'transfusion': return b(o.b.p); case 'newbag': return b(o.n.p); case 'collection': return b(o.c.p); case 'saline': return V(105, 1735, 25); case 'waste': return V(50, 265, 125); case 'reservoir': return V(RES.x - 30, RES.y + 110, RES.z + 60); case 'pump': return V(-560, 300, 160); case 'source': return V(-620, 722, 70); case 'stopcock': return o.sc.clone(); case 'transfer': return tX.at(.5); } };
  const SIZE = { filter: [300, 260, 18, 28], stopcock: [190, 190, 14, 8], source: [520, 480, 24, 24], pump: [460, 460, 22, 10], reservoir: [420, 480, 14, 10], transfer: [420, 520, 10, 4] };
  function camera(dt) {
    let v; if (st.sel) { const a = anchor(st.sel), s = SIZE[st.sel] ?? [420, 520, 14, 6]; v = [a.x, a.y, a.z, ...s]; } else { const L = VIEWS[st.i]; v = L.find(x => st.t <= x[0])?.[1] ?? L.at(-1)[1]; if (st.over) v = OVER; }
    if (st.user) { ctrl.update(); return; } const w = viewOf(v), k = snap ? 1 : 1 - Math.exp(-dt * 2.6); snap = false;
    // ease in spherical space around the moving target
    const t = ctrl.target, s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(t)), s1 = new THREE.Spherical().setFromVector3(w.p.clone().sub(w.q)); let dth = s1.theta - s0.theta; dth = ((dth + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; s0.theta += dth * k; s0.phi += (s1.phi - s0.phi) * k; s0.radius += (s1.radius - s0.radius) * k; t.lerp(w.q, k); cam.position.setFromSpherical(s0).add(t); cam.lookAt(t);
  }
  const zoom = f => { st.user = true; const d = cam.position.clone().sub(ctrl.target); d.setLength(Math.min(ctrl.maxDistance, Math.max(ctrl.minDistance, d.length() * f))); cam.position.copy(ctrl.target).add(d); dirty = true; };
  function size() { const r = stage.getBoundingClientRect(); if (!r.width) return; wpx = r.width; hpx = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 2 : 2)); renderer.setSize(wpx, hpx, false); cam.aspect = wpx / hpx; shift = wpx >= 820 ? 1 : 0; if (shift) { if (head.parentNode !== stage) stage.append(head, hint); } else if (head.parentNode === stage) { stage.before(head); root.querySelector('.hc3d-note').before(hint); } shift ? cam.setViewOffset(wpx, hpx, -wpx * .13, 0, wpx, hpx) : cam.clearViewOffset(); cam.updateProjectionMatrix(); svgL.setAttribute('viewBox', `0 0 ${wpx} ${hpx}`); snap = !st.user; dirty = true; }

  /* ---- labels ---- */
  const SHOW = [['source', 'pump', 'reservoir'], ['reservoir', 'primary', 'transfer'], ['primary', 'saline', 'stopcock'], ['saline', 'filter', 'collection', 'waste'], ['primary', 'filter', 'collection', 'waste'], ['primary', 'collection', 'filter'], ['collection', 'filter', 'primary', 'waste'], ['transfusion', 'newbag', 'reservoir']];
  const tag = {}; for (const id in tx.parts) { const b = el('button', 'hc3d-tag', '<span></span><small></small>'); b.type = 'button'; b.firstChild.textContent = tx.parts[id][0]; b.onclick = () => select(id); tags.append(b); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<polyline fill="none"/><circle r="3.5"/>'; svgL.append(g); tag[id] = { b, g, y: null, side: 0 }; }
  const fmt = v => Math.round(v / 10) * 10 + ' mL';
  function labels() { const t0 = st.t;
    const ids = st.showL && !st.sel ? SHOW[st.i].filter(x => shift || !(st.i === 5 && x === 'filter' || st.i === 0 && x === 'reservoir')) : st.sel ? [] : [], L = [], o = cur, vol = { primary: o.b.v, transfusion: o.b.v, newbag: o.n.v, collection: o.c.v, saline: o.sal, waste: o.waste, reservoir: o.res };
    for (const id in tag) { const T = tag[id]; let ok = ids.includes(id); if (id === 'newbag' && !(o.n.on && st.t > .24)) ok = false; if (id === 'transfer' && !o.transFlow) ok = false; let p; if (ok) { p = anchor(id).multiplyScalar(.01).project(cam); const x = (p.x + 1) / 2 * wpx, y = (1 - p.y) / 2 * hpx; ok = x > 8 && x < wpx - 8 && y > 14 && y < hpx - 14 && p.z < 1; if (ok) L.push({ id, T, x, y }); } T.b.classList.toggle('on', ok); T.g.style.display = ok ? '' : 'none'; if (!ok) T.y = null; }
    const cx = shift ? wpx * .63 : wpx * .5, pad = shift ? 24 : 10;
    for (const l of L) { const s = { source: -1, pump: -1, reservoir: st.i === 1 || st.i === 7 ? 1 : -1, transfer: 1, saline: 1, filter: 1, collection: st.i === 6 ? -1 : 1, waste: 1, transfusion: 1, stopcock: -1, primary: st.i === 6 || (st.i === 1 && t0 > .2 && t0 < .82) ? 1 : -1, newbag: t0 < .66 ? 1 : -1 }[l.id]; l.s = s; const sub = l.id === 'waste' && o.waste > 50 ? tx.sub.waste : ((l.id === 'collection' && st.i > 3 && o.c.v > 20) || (l.id === 'primary' && st.i === 6)) ? tx.sub.cells : ''; const vv = vol[l.id] > 14 ? (sub ? '\n' : '') + fmt(Math.max(0, vol[l.id])) : ''; const t = (shift ? sub : '') + (shift ? vv : vv.trim()); const sm = l.T.b.lastChild; if (sm.textContent !== t) sm.textContent = t; l.w = l.T.b.offsetWidth; l.h = l.T.b.offsetHeight; }
    for (const s of [-1, 1]) { const C = L.filter(l => l.s === s).sort((a, b) => a.y - b.y); let y = s < 0 && shift ? 8 : 8; const top = !shift ? 12 : s < 0 ? 12 : 64; y = top; for (const l of C) { l.ty = Math.max(y, Math.min(hpx - l.h - 12, l.y - l.h / 2)); y = l.ty + l.h + 8; } let lim = hpx - 12; for (let i = C.length - 1; i >= 0; i--) { const l = C[i]; l.ty = Math.min(l.ty, lim - l.h); lim = l.ty - 8; } }
    const leftEdge = shift ? head.offsetLeft + head.offsetWidth + 14 : pad;
    const done = []; if (!shift) L.sort((a, b) => a.y - b.y); for (const l of L) { let x; if (l.s > 0) x = Math.max(l.x + 34, Math.min(wpx - l.w - pad - (shift ? 0 : 0), cx + wpx * (shift ? .17 : .2))); else x = Math.min(l.x - l.w - (l.id === 'source' && shift ? 110 : 34), Math.max(leftEdge, cx - wpx * (shift ? .16 : .2) - l.w)); x = Math.max(pad, Math.min(wpx - l.w - pad, x));
      const over = !shift && l.x > x - 12 && l.x < x + l.w + 12 && Math.abs(l.ty + l.h / 2 - l.y) < l.h / 2 + 30; if (over) l.ty = Math.min(hpx - l.h - 8, l.y + 44); if (!shift) { for (const d of done) if (x < d.x + d.w && x + l.w > d.x && l.ty < d.ty + d.h + 6 && l.ty + l.h > d.ty - 6) l.ty = Math.min(hpx - l.h - 8, d.ty + d.h + 8); done.push({ x, w: l.w, h: l.h, ty: l.ty }); } if (l.T.y === null) { l.T.y = l.ty; l.T.x = x; } l.T.y += (l.ty - l.T.y) * .2; l.T.x += (x - l.T.x) * .2; if (Math.abs(l.ty - l.T.y) + Math.abs(x - l.T.x) > .5) dirty = true; l.T.b.style.transform = `translate(${l.T.x.toFixed(1)}px,${l.T.y.toFixed(1)}px)`; const ex = l.s > 0 ? l.T.x : l.T.x + l.w, ey = l.T.y + l.h / 2; l.T.g.firstChild.setAttribute('points', `${l.x.toFixed(1)},${l.y.toFixed(1)} ${(ex - l.s * 14).toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`); if (over) l.T.g.firstChild.setAttribute('points', `${l.x},${l.y} ${l.x},${l.T.y}`); const c = l.T.g.lastChild; c.setAttribute('cx', l.x); c.setAttribute('cy', l.y); }
  }
  function select(id) { st.sel = id; card.hidden = !id; root.classList.toggle('hc3d-sel', !!id); if (id) { st.user = false; card.querySelector('h4').textContent = tx.parts[id][0]; card.querySelector('p').textContent = tx.parts[id][1]; hint.classList.add('off'); } dirty = true; }
  const ray = new THREE.Raycaster(); let dn; cv.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
  const hit = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); for (const h of ray.intersectObject(W, true)) { let o = h.object; while (o && !o.userData.part) o = o.parent; const p = o?.userData.part; if (p === 'stand') continue; if (p && (p !== 'newbag' || cur.n.on)) return p === 'primary' && st.i === 7 ? 'transfusion' : p; } return null; };
  cv.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) { const p = hit(e); if (p) select(p); else if (st.sel) { st.user = false; select(null); } } });
  let hv = 0; cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - hv < 60) return; hv = performance.now(); cv.style.cursor = hit(e) ? 'pointer' : 'grab'; });

  /* ---- playback ---- */
  const icon = () => { const n = st.play ? 'pause' : st.end ? 'replay' : 'play'; if (bp.dataset.n !== n) { bp.dataset.n = n; bp.innerHTML = svg(n); bp.title = tx[n]; bp.setAttribute('aria-label', tx[n]); } };
  function head_() { head.querySelector('.hc3d-count').textContent = `${String(st.i + 1).padStart(2, '0')} / 08`; head.querySelector('.hc3d-title').textContent = tx.steps[st.i][0]; head.querySelector('.hc3d-text').textContent = tx.steps[st.i][1]; sb.forEach((b, i) => { b.setAttribute('aria-current', i === st.i ? 'step' : 'false'); }); const b = sb[st.i].parentNode; if (steps.scrollWidth > steps.clientWidth) steps.scrollTo({ left: b.offsetLeft - (getComputedStyle(steps).position === 'relative' ? 0 : steps.offsetLeft), behavior: calm ? 'auto' : 'smooth' }); }
  function go(i, t = 0) { st.i = i; st.t = calm && !t ? .6 : t; st.end = false; st.user = false; st.sel = null; card.hidden = true; root.classList.remove('hc3d-sel'); if (!calm) st.play = true; head_(); icon(); dirty = true; }
  function toggle() { if (st.end) return go(0); st.play = !st.play; icon(); }
  let last = 0; function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!st.vis || api.manual) return;
    if (st.play) { clock += dt; st.t += dt / DUR[st.i]; if (st.t >= 1) { if (st.i < 7) { st.i++; st.t = 0; head_(); } else { st.t = 1; st.play = false; st.end = true; icon(); } } dirty = true; }
    draw(dt);
  }
  const lp = V(); function draw(dt) {
    camera(dt); if (!dirty && lp.distanceToSquared(cam.position) < 1e-7) return; lp.copy(cam.position); dirty = false; for (const t of [tP, tC, tW, tS, tX, tSu]) t.U.uT.value = clock; apply(); cam.updateMatrixWorld(); labels(); renderer.render(scene, cam); sb.forEach((b, i) => b.querySelector('i').style.transform = `scaleX(${i < st.i ? 1 : i > st.i ? 0 : st.t.toFixed(4)})`);
  }
  new ResizeObserver(size).observe(stage); new IntersectionObserver(e => { st.vis = e[0].isIntersecting; dirty = true; }, { threshold: .05 }).observe(stage);
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => dirty = true);
  const api = { st, go, sim, select, tubes: { tP, tC, tW, tS, tX }, bags: { bB, bC, bN, sal, wst }, cam, ctrl, THREE, PORT, DIM, W, manual: false, shot(i, t, o = {}) { api.manual = true; st.i = i; st.t = t; st.sel = o.sel ?? null; st.over = o.over; st.user = false; clock = t * DUR[i]; head_(); select(st.sel); if (o.view) { snap = true; const v = VIEWS[i]; VIEWS[i] = [[1, o.view]]; apply(); camera(1); for (const id in tag) tag[id].y = null; snap = true; dirty = true; draw(1); VIEWS[i] = v; } else { apply(); snap = true; for (const id in tag) tag[id].y = null; dirty = true; draw(1); } return cv.toDataURL('image/png').length; } };
  if (calm) st.t = .6; apply(); size(); head_(); icon(); requestAnimationFrame(frame); root.__hc3d = api; return api;
}
window.HemoClear3D = mount;
const boot = () => document.querySelectorAll('[data-hc3d]').forEach(r => r.__hc3d || mount(r)); document.readyState === 'loading' ? addEventListener('DOMContentLoaded', boot) : boot();
