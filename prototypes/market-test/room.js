// The room (main menu + "step away" space) and the sit-down camera move into the in-world browser.
// Balanced Hybrid look: bright, softly rounded matte shapes built in code (no new art files), the original
// green-hoodie / dark-curls / white-headphones character. The room is NOT the constant view: tapping the monitor
// cuts to an over-the-shoulder frame, pushes into the screen, and hands off to the flat, full-viewport browser.
// Every size, color and timing lives in ROOM so it is easy to tweak.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../character-test/lib/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from '../character-test/lib/jsm/loaders/GLTFLoader.js';
import { makeCharacter, loadHairModels, HAIR_MODELS, OUTFITS } from '../character-test/character.js';

export const ROOM = {
  colors: {
    background: 0xdcecf7, floor: 0xd8b68c, rug: 0x3d73c9, rugRing: 0xf3ecdf, curtain: 0x4f86d6, curtainDark: 0x3d6fbf, sunPatch: 0xfff3d6,
    wallBack: 0xf6efe3, wallSide: 0xeef3f6, trim: 0xffffff, ceiling: 0xf8f4ec,
    desk: 0xf7f5f0, deskLeg: 0xd9d4ca, monitor: 0x1c2638, chair: 0x24406e, chairDark: 0x1a2f52,
    phone: 0x1f2a3d, phoneScreen: 0x9be15d, mug: 0xffffff, books: [0x3f8f5b, 0x2f5fa8, 0x9be15d, 0x6aa9e0, 0x25467d],
    bedFrame: 0xc79a6b, mattress: 0xffffff, blanket: 0x3d73c9, blanketCheck: 0x6c9be0, pillow: 0xffffff,
    shelf: 0xc79a6b, pot: 0xf2ece2, potDark: 0xd8cfbf, leaf: 0x4fae5c, leafDark: 0x2f8a46,
    frame: 0x1c2638, art: 0x14233b, artLine: 0x9be15d,
    vending: 0xe25050, vendingGlass: 0xcfeaff, atm: 0x9aa6b8, atmScreen: 0x9be15d, parcel: 0xd9a35b, tape: 0x9c7445,
    // what the monitor shows: must match the browser chrome / page colors in index.html (seamless handoff)
    screenChrome: '#0b1424', screenPage: '#0f1b2e', screenTab: '#16243c', screenLime: '#9be15d', screenDim: '#2a3c5c',
  },
  sky: { pre: 0xbfe3ff, session: 0x9fd3ff, close: 0xffc9a6, after: 0xf3b48f },
  light: { hemi: 1.7, sun: 2.2, fill: 0.8, patch: 0.26 },   // patch = the soft daylight pool under the window
  character: { skin: 'peach', hair: 'brown', hairStyle: 'curls', top: 'green', topStyle: 'hoodie', pants: 'navy', headphones: true, eyes: 'bar', mood: 'neutral' },
  // cameras. wide = the room / main menu shot; shoulder = start of the sit-down move (Balanced Hybrid "In Play")
  camera: {
    wide: { fov: 42, look: [1.5, 2.3, -2.6], dir: [0.6, 0.27, 0.75], fitWidth: 4.1, minDist: 6.4 },
    shoulder: { fov: 52, pos: [-2.3, 3.55, -1.45], look: [2.1, 2.2, -2.65] },   // over his right shoulder
  },
  timing: { hold: 140, push: 450, fadeIn: 120, fadeOut: 120, pullBack: 450 },   // ms; reduced motion = cut
  cue: { lean: 0.12, screenDim: 0.72, hideHeroAt: 0.55 },   // the camera passes his head near the end of the push     // character leans in + the screen wakes up
  screen: { w: 1.6, h: 1.0, center: [2.55, 2.32, -2.8], turn: -Math.PI / 2 },   // turn: monitor faces -x (toward the chair)
  slowmo: Math.max(1, +(new URLSearchParams(location.search).get('slowmo') || 1)),   // dev: slow the camera move for captures
  snapshotScale: 2,   // monitor picture resolution (× CSS px of the real browser)
  shelfSlots: 3,
  bizShelf: { x: 2.2, y: 3.35, w: 1.4 },
  window: { x: -0.65, y: 3.55, w: 2.8, h: 2.3 },
  characterScale: 0.95,
  bounce: { ms: 450, height: 0.22 },
  assetsBase: '../character-test/',
};

const v3 = (a) => new THREE.Vector3(...a);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let assetsReady = null;
function loadCharacterAssets() {
  if (assetsReady) return assetsReady;
  // only the hero's hair + hoodie, from the character-test folder (paths there are relative to its own page)
  for (const k of Object.keys(HAIR_MODELS)) if (k !== ROOM.character.hairStyle) delete HAIR_MODELS[k];
  for (const k of Object.keys(OUTFITS)) if (k !== ROOM.character.topStyle) delete OUTFITS[k];
  for (const c of [...Object.values(HAIR_MODELS), ...Object.values(OUTFITS)]) if (c.url.startsWith('./')) c.url = ROOM.assetsBase + c.url.slice(2);
  assetsReady = loadHairModels(GLTFLoader).catch((e) => console.warn('character assets unavailable (code-built fallback)', e));
  return assetsReady;
}

export async function createRoom(host, { onTap, reducedMotion = false, chromeFraction = () => 0.09 } = {}) {
  const C = ROOM.colors;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'room-canvas'; renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.background);
  const cam = new THREE.PerspectiveCamera(ROOM.camera.wide.fov, 1, 0.05, 100);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8d9c4, ROOM.light.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, ROOM.light.sun); sun.position.set(-2.5, 8, -0.5); sun.target.position.set(1.6, 0, -2.2); scene.add(sun.target); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfefff, ROOM.light.fill); fill.position.set(5, 4, 6); scene.add(fill);

  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...extra });
  const put = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, c, r = 0.06, extra) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), c instanceof THREE.Material ? c : mat(c, extra));
  const cyl = (rt, rb, h, c, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c));
  const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat(c));
  const tag = (obj, id) => { obj.userData.tap = id; return obj; };
  const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---- shell (tall walls + long floor so a portrait frame is filled, not floating)
  put(box(10, 0.2, 11, C.floor, 0.02), 0, -0.1, 1.2);
  put(box(10, 7, 0.2, C.wallBack, 0.02), 0, 3.5, -4.1).castShadow = false;
  put(box(0.2, 7, 11, C.wallSide, 0.02), -4.6, 3.5, 1.2).castShadow = false;
  put(box(10, 0.14, 0.12, C.trim, 0.02), 0, 0.07, -3.96);
  put(box(0.12, 0.14, 11, C.trim, 0.02), -4.46, 0.07, 1.2);
  const rug = put(new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), mat(C.rug)), 1.0, 0.012, -1.6); rug.rotation.x = -Math.PI / 2;
  for (const r0 of [1.25, 0.8]) { const ring = put(new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.1, 48), mat(C.rugRing)), 1.0, 0.016, -1.6); ring.rotation.x = -Math.PI / 2; }

  // ---- window (soft daylight; sky color follows the market phase)
  const skyTex = canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#e9f5ff'); gr.addColorStop(1, '#cfe8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const skyMat = new THREE.MeshBasicMaterial({ color: ROOM.sky.session, map: skyTex });
  const Wn = ROOM.window;
  const win = new THREE.Group(); win.position.set(Wn.x, Wn.y, -3.98); scene.add(win);
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(Wn.w, Wn.h), skyMat));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(Wn.w + 0.9, Wn.h + 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); glow.position.z = -0.01; win.add(glow);
  for (const sx of [-1, 1]) {   // blue curtains (soft textile accent)
    const c = put(box(0.5, Wn.h + 0.9, 0.16, C.curtain, 0.08), sx * (Wn.w / 2 + 0.3), -0.15, 0.14, win);
    for (let k = -1; k <= 1; k++) put(box(0.05, Wn.h + 0.8, 0.04, C.curtainDark, 0.02), sx * (Wn.w / 2 + 0.3) + k * 0.13, -0.15, 0.23, win);
  }
  put(box(Wn.w + 1.4, 0.07, 0.07, 0xd9d4ca, 0.03), 0, Wn.h / 2 + 0.35, 0.2, win);   // curtain rod
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(Wn.w, 3.2), new THREE.MeshBasicMaterial({ color: C.sunPatch, transparent: true, opacity: ROOM.light.patch, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(Wn.x + 0.6, 0.02, -2.3); pool.geometry.translate(0, 0, 0); scene.add(pool);
  for (const [w, h, x, y] of [[3.0, 0.14, 0, 1.2], [3.0, 0.14, 0, -1.2], [0.14, 2.5, -1.45, 0], [0.14, 2.5, 1.45, 0], [0.08, 2.3, 0, 0], [2.8, 0.08, 0, 0.15]]) put(box(w, h, 0.12, C.trim, 0.03), x, y, 0.04, win);
  for (const [x, y, r] of [[-0.8, -0.9, 0.55], [-0.25, -1.0, 0.45], [0.9, -0.95, 0.6], [0.5, -1.05, 0.38]]) { const t = ball(r, 0x8fcf8a); t.scale.z = 0.2; t.position.set(x, y, 0.02); win.add(t); }   // treetops outside
  put(box(3.2, 0.12, 0.35, C.trim, 0.03), 0, -1.32, 0.16, win);   // sill

  // ---- desk (side-on, so you see his face in the room shot) + monitor + phone (tap = sit down / team)
  const S = ROOM.screen;
  const desk = tag(new THREE.Group(), 'desk'); scene.add(desk);
  put(box(1.4, 0.12, 2.9, C.desk, 0.05), 2.55, 1.45, -2.55, desk);
  for (const z of [-3.9, -1.2]) put(box(1.25, 1.45, 0.12, C.deskLeg, 0.04), 2.55, 0.72, z, desk);
  const mon = tag(new THREE.Group(), 'desk'); mon.position.set(...S.center); mon.rotation.y = S.turn; scene.add(mon);
  put(box(S.w + 0.12, S.h + 0.12, 0.08, C.monitor, 0.05), 0, 0, -0.05, mon);
  put(box(0.14, 0.6, 0.1, C.monitor, 0.03), 0, -0.62, -0.14, mon);
  put(box(0.7, 0.05, 0.42, C.monitor, 0.02), 0, -0.85, -0.12, mon);
  let screenTex = null;
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), screenMat); mon.add(screen);
  function drawScreen(stripFrac, withChart = true) {
    screenTex?.dispose();
    screenTex = canvasTex(640, 400, (g, w, h) => {
      g.fillStyle = C.screenPage; g.fillRect(0, 0, w, h);
      const sh = Math.round(h * stripFrac); g.fillStyle = C.screenChrome; g.fillRect(0, 0, w, sh);
      g.fillStyle = C.screenTab; g.fillRect(w * 0.06, sh * 0.18, w * 0.3, sh * 0.82); g.fillRect(w * 0.38, sh * 0.18, w * 0.3, sh * 0.82);
      g.fillStyle = C.screenLime; g.fillRect(w * 0.06, sh * 0.18, w * 0.3, 4);
      if (withChart) {
        g.strokeStyle = C.screenDim; g.lineWidth = 1; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.08, sh + i * (h - sh) / 5); g.lineTo(w * 0.92, sh + i * (h - sh) / 5); g.stroke(); }
        g.strokeStyle = C.screenLime; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
        const pts = [0.72, 0.66, 0.7, 0.58, 0.6, 0.5, 0.53, 0.42, 0.45, 0.36, 0.3];
        pts.forEach((p, i) => { const x = w * (0.1 + i * 0.08), y = sh + (h - sh) * p; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      }
    });
    screenMat.map = screenTex; screenMat.needsUpdate = true;
  }
  const stats = { sits: 0, stands: 0, payoffs: 0, snaps: 0 };   // for tests
  drawScreen(0.12);
  function setScreen(snap, aspect) {
    const Ht = 1024, Wt = Math.round(Ht * (S.w / S.h)), sa = S.w / S.h;
    screenTex?.dispose();
    screenTex = canvasTex(Wt, Ht, (g, w, h) => {
      // the part of the screen that will exactly cover the viewport at the end of the push
      const r = aspect < sa ? { w: h * aspect, h } : { w, h: w / aspect }; r.x = (w - r.w) / 2; r.y = (h - r.h) / 2;
      const chromeH = r.h * chromeFraction();
      g.fillStyle = C.screenPage; g.fillRect(0, 0, w, h);
      g.fillStyle = C.screenChrome; g.fillRect(0, r.y, w, chromeH);
      g.drawImage(snap, r.x, r.y, r.w, r.h);
    });
    screenMat.map = screenTex; screenMat.needsUpdate = true; hasSnap = true; stats.snaps++;
    if (mode === 'room') draw();
  }
  let hasSnap = false;
  const phone = tag(put(box(0.46, 0.05, 0.26, C.phone, 0.04), 2.35, 1.54, -1.55), 'team');
  const phoneGlow = put(new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.2), new THREE.MeshBasicMaterial({ color: C.phoneScreen })), 2.35, 1.57, -1.55); phoneGlow.rotation.x = -Math.PI / 2; tag(phoneGlow, 'team');
  put(box(0.32, 0.06, 0.95, 0xeef1f6, 0.02), 2.05, 1.54, -2.8);   // keyboard
  put(cyl(0.14, 0.13, 0.3, C.mug), 2.5, 1.66, -3.75);
  C.books.slice(0, 3).forEach((c, i) => put(box(0.42, 0.11, 0.62, c, 0.02), 2.7, 1.57 + i * 0.12 + 0.12, -1.95).rotation.y = (i - 1) * 0.12);

  // chair (navy), behind him
  const chair = new THREE.Group(); chair.position.set(1.15, 0, -2.8); scene.add(chair);
  put(box(1.05, 0.18, 1.1, C.chair, 0.08), 0, 0.98, 0, chair);
  put(box(0.16, 1.0, 1.05, C.chair, 0.08), -0.5, 1.6, 0, chair);
  put(cyl(0.06, 0.06, 0.8, C.chairDark), 0, 0.5, 0, chair);
  put(cyl(0.45, 0.45, 0.06, C.chairDark, 5), 0, 0.08, 0, chair);

  // the character, seated at the desk facing the monitor
  await loadCharacterAssets();
  let person = null, head = null;
  try {
    person = makeCharacter(ROOM.character);
    person.scale.setScalar(ROOM.characterScale);
    person.rotation.order = 'YXZ'; person.rotation.y = Math.PI / 2;     // faces +x, toward the monitor
    for (const n of ['leg_l', 'leg_r']) { const l = person.getObjectByName(n); if (l) l.rotation.x = -1.35; }
    for (const [n, z] of [['arm_l', 0.12], ['arm_r', -0.12]]) { const a = person.getObjectByName(n); if (a) { a.rotation.x = -0.95; a.rotation.z = z; } }
    person.position.set(1.2, 0, -2.8);
    person.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(person); person.position.y += 1.07 - (bb.min.y + (bb.max.y - bb.min.y) * 0.3);   // seat height
    person.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    head = person.getObjectByName('head');
    scene.add(tag(person, 'desk'));
  } catch (e) { console.warn('character unavailable', e); }

  // ---- bed (left wall) + BoxDrop parcel
  const bed = new THREE.Group(); bed.position.set(-3.05, 0, -1.3); scene.add(bed);
  put(box(2.1, 0.5, 3.4, C.bedFrame, 0.06), 0, 0.35, 0, bed);
  put(box(1.95, 0.32, 3.2, C.mattress, 0.12), 0, 0.75, 0, bed);
  const check = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#' + C.blanket.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); g.fillStyle = '#' + C.blanketCheck.toString(16).padStart(6, '0'); g.globalAlpha = 0.55; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); } });
  check.wrapS = check.wrapT = THREE.RepeatWrapping; check.repeat.set(2, 3);
  put(box(2.05, 0.14, 2.2, mat(0xffffff, { map: check }), 0.06), 0, 0.96, 0.55, bed);
  put(box(1.3, 0.26, 0.6, C.pillow, 0.12), 0, 1.02, -1.25, bed);
  put(box(2.1, 1.1, 0.18, C.bedFrame, 0.06), 0, 0.8, -1.75, bed);   // headboard
  const parcel = tag(new THREE.Group(), 'boxes'); parcel.position.set(-2.8, 1.25, -0.2); scene.add(parcel);
  put(box(0.7, 0.5, 0.55, C.parcel, 0.04), 0, 0, 0, parcel); put(box(0.72, 0.06, 0.12, C.tape, 0.01), 0, 0.25, 0, parcel);
  parcel.rotation.y = 0.3; parcel.visible = false;

  // ---- shelves (left wall above the bed): books, a plant, and the businesses you OWN (nothing else)
  const shelfY = [3.0, 4.0];
  for (const y of shelfY) put(box(0.55, 0.1, 3.0, C.shelf, 0.03), -4.22, y, -1.4);
  C.books.forEach((c, i) => put(box(0.42, 0.55 + (i % 3) * 0.06, 0.16, c, 0.02), -4.25, shelfY[1] + 0.33, -2.6 + i * 0.18));
  // business shelf: on the back wall under the office preview (your progression wall), toys = what you own
  const S2 = ROOM.bizShelf;
  put(box(S2.w, 0.1, 0.5, C.shelf, 0.03), S2.x, S2.y, -3.75);
  const toyBox = new THREE.Group(); toyBox.position.set(S2.x, S2.y + 0.05, -3.72); toyBox.rotation.y = -Math.PI / 2; scene.add(tag(toyBox, 'shelf'));

  // ---- plants
  function plant(x, z, s, parent = scene) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    put(cyl(0.38, 0.3, 0.7, C.pot), 0, 0.35, 0, g); put(cyl(0.4, 0.4, 0.06, C.potDark), 0, 0.71, 0, g);
    [[0, 1.25, 0, 0.42, C.leaf], [0.3, 1.0, 0.15, 0.34, C.leafDark], [-0.28, 1.05, -0.1, 0.36, C.leaf], [0.05, 1.6, -0.1, 0.3, C.leafDark], [-0.15, 0.9, 0.25, 0.28, C.leafDark]]
      .forEach(([px, py, pz, r, c]) => { const b = ball(r, c); b.scale.y = 1.25; put(b, px, py, pz, g); });
    return g;
  }
  plant(3.85, -3.4, 1.25);
  plant(-4.2, -0.2, 0.45).position.y = shelfY[1] + 0.05;
  const hang = new THREE.Group(); hang.position.set(-3.7, 6.2, -3.6); scene.add(hang);
  for (let i = 0; i < 9; i++) { const b = ball(0.2, i % 2 ? C.leaf : C.leafDark); put(b, Math.sin(i) * 0.25, -i * 0.28, Math.cos(i * 1.3) * 0.15, hang); }

  // ---- wall art: green arrow chart (identity), and the starter office PREVIEW frame (tap = read-only preview)
  const art = new THREE.Group(); art.position.set(-2.75, 3.9, -3.98); scene.add(art);
  put(box(1.3, 1.0, 0.08, C.frame, 0.04), 0, 0, 0, art);
  const artTex = canvasTex(256, 200, (g, w, h) => { g.fillStyle = '#14233b'; g.fillRect(0, 0, w, h); g.strokeStyle = C.screenLime; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 160); g.lineTo(95, 110); g.lineTo(140, 135); g.lineTo(220, 50); g.stroke(); g.beginPath(); g.moveTo(180, 45); g.lineTo(222, 48); g.lineTo(218, 90); g.stroke(); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), new THREE.MeshBasicMaterial({ map: artTex })); m.position.z = 0.05; art.add(m); }
  const office = tag(new THREE.Group(), 'office'); office.position.set(2.2, 4.45, -3.98); scene.add(office);
  put(box(1.25, 1.0, 0.08, 0xc79a6b, 0.04), 0, 0, 0, office);
  const officeTex = canvasTex(300, 240, (g, w, h) => {
    g.fillStyle = '#eef5fb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9fd3ff'; g.fillRect(14, 14, w - 28, 120);
    g.fillStyle = '#6f8fb8'; [[30, 60, 40], [80, 40, 60], [150, 70, 32], [195, 30, 75]].forEach(([x, y, ww]) => g.fillRect(x, 134 - (134 - y), ww, 134 - y));
    g.fillStyle = '#1c2638'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText('Starter office', 18, 172);
    g.fillStyle = '#3f8f5b'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText('PREVIEW ONLY', 18, 208);
  });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.86), new THREE.MeshBasicMaterial({ map: officeTex })); m.position.z = 0.05; office.add(m); }

  // ---- shelf toys: one per OWNED unit (up to shelfSlots per type), a new one bounces after a real purchase
  const toyMade = { vending: () => { const g = new THREE.Group(); put(box(0.28, 0.5, 0.3, C.vending, 0.04), 0, 0.25, 0, g); const gl = put(box(0.04, 0.3, 0.2, C.vendingGlass, 0.01), 0.14, 0.3, 0, g); gl.castShadow = false; return g; },
    atm: () => { const g = new THREE.Group(); put(box(0.3, 0.55, 0.32, C.atm, 0.04), 0, 0.27, 0, g); put(box(0.04, 0.12, 0.18, C.atmScreen, 0.01), 0.16, 0.4, 0, g); return g; } };
  let shown = null, bounces = [];
  function layoutShelf(owned) {
    const prev = shown || owned, fresh = [];
    toyBox.clear();
    let z = 0.62;
    for (const [type, make] of Object.entries(toyMade)) {
      const n = Math.min(owned[type] || 0, ROOM.shelfSlots);
      for (let i = 0; i < n; i++) { const t = make(); t.position.z = z; t.rotation.y = Math.PI / 2; z -= 0.38; toyBox.add(t); if (shown && i >= Math.min(prev[type] || 0, ROOM.shelfSlots)) fresh.push(t); }
    }
    shown = { ...owned };
    if (fresh.length && !reducedMotion) { const t0 = performance.now(); bounces = fresh.map((o) => ({ o, t0 })); kick(); }
  }

  // ---- camera framing
  const W = ROOM.camera.wide;
  let vw = 1, vh = 1;
  function wideFrame() {
    const aspect = vw / vh, fov = W.fov, hfov = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * aspect);
    const dist = Math.max(W.minDist, (W.fitWidth / 2) / Math.tan(hfov / 2));
    const dir = v3(W.dir).normalize();
    return { fov, pos: v3(W.look).addScaledVector(dir, dist), look: v3(W.look) };
  }
  function shoulderFrame() { const s = ROOM.camera.shoulder; return { fov: s.fov, pos: v3(s.pos), look: v3(s.look) }; }
  function screenFrame(fov) {   // camera square to the screen, screen covering the whole viewport
    const aspect = vw / vh, t = Math.tan((fov * Math.PI) / 360);
    const d = Math.min(S.h / (2 * t), S.w / (2 * t * aspect));
    const c = v3(S.center), n = new THREE.Vector3(Math.sin(S.turn), 0, Math.cos(S.turn));
    return { fov, pos: c.clone().addScaledVector(n, d), look: c };
  }
  function setCam(f) { cam.fov = f.fov; cam.position.copy(f.pos); cam.lookAt(f.look); cam.updateProjectionMatrix(); }
  let mode = 'room';
  function resize() {
    const r = host.getBoundingClientRect(); if (!r.width || !r.height) return;   // hidden: keep the last size
    vw = r.width; vh = r.height;
    renderer.setSize(vw, vh, false); cam.aspect = vw / vh;
    if (mode === 'room') setCam(wideFrame());
    draw();
  }

  // ---- render on demand
  let raf = 0, anim = null;
  const draw = () => renderer.render(scene, cam);
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0; let more = false;
    if (bounces.length) {
      bounces = bounces.filter(({ o, t0 }) => { const t = (now - t0) / ROOM.bounce.ms; o.position.y = t < 1 ? Math.sin(t * Math.PI) * ROOM.bounce.height : 0; return t < 1; });
      more = more || bounces.length > 0;
    }
    if (anim) more = anim(now) || more;
    draw();
    if (more) kick();
  }

  // ---- the sit-down move: cut to over-the-shoulder, hold (lean + screen wakes), push square into the screen
  function lean(k) { if (person) person.rotation.x = k * ROOM.cue.lean; if (head) head.rotation.x = k * ROOM.cue.lean * 0.6; }
  function wake(k) { const b = ROOM.cue.screenDim + (1 - ROOM.cue.screenDim) * k; screenMat.color.setRGB(b, b, b); }
  wake(0);
  function run(fn, ms) { ms *= ROOM.slowmo; return new Promise((res) => { const t0 = performance.now(); anim = (now) => { const t = Math.min(1, (now - t0) / ms); fn(t); if (t >= 1) { anim = null; res(); return false; } return true; }; kick(); }); }
  async function sitDown() {
    mode = 'moving'; stats.sits++;
    if (!hasSnap) drawScreen(chromeFraction(), false);
    const A = shoulderFrame(), B = screenFrame(A.fov);
    if (reducedMotion) { lean(1); wake(1); if (person) person.visible = false; setCam(B); draw(); mode = 'desk'; return; }
    setCam(A); lean(0); wake(0); if (person) person.visible = true; draw();
    await run((t) => { lean(ease(t)); wake(ease(t)); }, ROOM.timing.hold);
    const look = new THREE.Vector3();
    await run((t) => { const k = ease(t); cam.position.lerpVectors(A.pos, B.pos, k); look.lerpVectors(A.look, B.look, k); cam.lookAt(look); if (person) person.visible = k < ROOM.cue.hideHeroAt; }, ROOM.timing.push);
    setCam(B); draw(); mode = 'desk';
  }
  async function standUp() {   // the sit-down move in reverse: pull back to the shoulder frame, then cut to the room
    mode = 'moving'; stats.stands++;
    const Sh = shoulderFrame(), A = screenFrame(Sh.fov), Wf = wideFrame();
    const finish = () => { lean(0); wake(0); if (person) person.visible = true; if (!hasSnap) drawScreen(0.12); setCam(Wf); draw(); mode = 'room'; };
    if (reducedMotion) { finish(); return; }
    setCam(A); draw();
    const look = new THREE.Vector3();
    await run((t) => { const k = ease(t); cam.position.lerpVectors(A.pos, Sh.pos, k); look.lerpVectors(A.look, Sh.look, k); cam.lookAt(look); if (person) person.visible = k > 1 - ROOM.cue.hideHeroAt; }, ROOM.timing.pullBack);
    await run((t) => { lean(1 - ease(t)); wake(1 - ease(t)); }, ROOM.timing.hold);
    finish();
  }

  // ---- taps on the 3D room (every one also has a real button in the HUD)
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  renderer.domElement.addEventListener('click', (e) => {
    if (mode !== 'room') return;
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    for (const hit of ray.intersectObjects(scene.children, true)) {
      let o = hit.object; while (o && !o.userData.tap) o = o.parent;
      if (o && (o.visible !== false)) { onTap && onTap(o.userData.tap); return; }
    }
  });
  new ResizeObserver(resize).observe(host);
  resize();

  return {
    ROOM,
    get mode() { return mode; }, stats, shelfCount: () => toyBox.children.length, parcelShown: () => parcel.visible,
    blank() { const px = new Uint8Array(4 * 9), gl = renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, seen = new Set(); for (const [x, y] of [[.2,.2],[.5,.5],[.8,.3],[.3,.7],[.6,.8]]) { gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add(px.slice(0, 3).join(',')); } return seen.size < 2; },
    sitDown, standUp, resize,
    setScreen,
    atScreen() { mode = 'moving'; if (!hasSnap) drawScreen(chromeFraction(), false); lean(1); wake(1); if (person) person.visible = false; setCam(screenFrame(ROOM.camera.shoulder.fov)); draw(); },
    update({ phase, owned, packages }) {
      skyMat.color.setHex(ROOM.sky[phase] ?? ROOM.sky.session);
      parcel.visible = packages > 0;
      layoutShelf(owned || {});
      if (mode === 'room') draw();
    },
    payoff() { stats.payoffs++; const fresh = toyBox.children; if (!reducedMotion && fresh.length) { const t0 = performance.now(); bounces = fresh.map((o) => ({ o, t0 })); kick(); } },
  };
}
