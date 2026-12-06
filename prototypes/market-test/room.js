// The starter room (desktop-first, landscape) and the push into the in-game browser.
// - Room mode: a real 3D bedroom. Wheel / trackpad pinch / keys / buttons / touch pinch zoom smoothly between a wide
//   establishing view and a close view of the hero at his desk. Zoom is bounded: the hero and his desk furniture always
//   stay fully in frame, the camera never enters furniture, and looking closer never enters the monitor.
// - Only an explicit click/tap on the monitor (or the "Use computer" button) pushes into the screen and hands off to the
//   real full-viewport browser. Step Away pulls back to the exact camera you left.
// Look: Balanced Hybrid (bright, softly rounded matte shapes built in code; original curls / green hoodie / white
// headphones hero). Every size, color, range and timing lives in ROOM so it is easy to tweak.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../character-test/lib/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from '../character-test/lib/jsm/loaders/GLTFLoader.js';
import { makeCharacter, loadHairModels, HAIR_MODELS, OUTFITS } from '../character-test/character.js';

const qs = new URLSearchParams(location.search);
export const ROOM = {
  colors: {
    background: 0xdcecf7, floor: 0xd8b68c, rug: 0x3d73c9, rugRing: 0xf3ecdf, curtain: 0x4f86d6, curtainDark: 0x3d6fbf, sunPatch: 0xfff3d6,
    wallBack: 0xf6efe3, wallSide: 0xeef3f6, trim: 0xffffff,
    desk: 0xf7f5f0, deskLeg: 0xd9d4ca, monitor: 0x1c2638, chair: 0x24406e, chairDark: 0x1a2f52,
    phone: 0x1f2a3d, phoneScreen: 0x9be15d, mug: 0xffffff, books: [0x3f8f5b, 0x2f5fa8, 0x9be15d, 0x6aa9e0, 0x25467d],
    bedFrame: 0xc79a6b, mattress: 0xffffff, blanket: 0x3d73c9, blanketCheck: 0x6c9be0, pillow: 0xffffff,
    shelf: 0xc79a6b, pot: 0xf2ece2, potDark: 0xd8cfbf, leaf: 0x4fae5c, leafDark: 0x2f8a46,
    frame: 0x1c2638, vending: 0xe25050, vendingGlass: 0xcfeaff, atm: 0x9aa6b8, atmScreen: 0x9be15d, parcel: 0xd9a35b, tape: 0x9c7445,
    // what the monitor shows before the first real snapshot: matches the browser chrome / page colors in index.html
    screenChrome: '#0b1424', screenPage: '#0f1b2e', screenTab: '#16243c', screenLime: '#9be15d', screenDim: '#2a3c5c',
  },
  sky: { pre: 0xbfe3ff, session: 0x9fd3ff, close: 0xffc9a6, after: 0xf3b48f },
  light: { hemi: 1.7, sun: 2.1, fill: 0.8, patch: 0.24 },
  character: { skin: 'peach', hair: 'brown', hairStyle: 'curls', top: 'green', topStyle: 'hoodie', pants: 'navy', headphones: true, eyes: 'bar', mood: 'neutral' },
  characterScale: 0.95,
  // ---- room camera (EXPERIMENTAL TUNING). zoom 0 = wide establishing view, 1 = closest allowed view.
  camera: {
    fov: 40, near: 0.05,
    wide: { dir: [0.42, 0.5, 0.76], box: [[-4.9, 0, -4.1], [4.4, 4.9, 1.6]], margin: 0.0 },     // fit the whole room
    close: { dir: [0.62, 0.26, 0.74], box: [[0.35, 0, -4.0], [3.35, 3.05, -1.15]], margin: 0.1 }, // hero + chair + desk + monitor
    keepOut: { monitorDist: 2.2 },
    hudPx: { top: 52, bottom: 80 },   // keep the hero + desk clear of the HUD bars at the top and bottom   // the camera never gets closer than this to the screen while in the room
    zoom: { start: 0.15, step: 0.2, wheel: 0.0016, pinchWheel: 0.012, touchPinch: 0.004, smoothing: 0.12 },
  },
  idle: { typeHz: 7, typeAmp: 0.05, nodHz: 0.5, nodAmp: 0.04, fps: 30 },   // restrained "working" loop (off with reduced motion)
  timing: { push: 520, fadeIn: 120, fadeOut: 120, pullBack: 520 },   // ms; reduced motion = cut
  cue: { lean: 0.1, screenDim: 0.72, hideHeroWithin: 1.4, arc: 0.8 },   // arc = how far the push path lifts over his head          // hero hides when the camera passes within this of his head
  screen: { w: 1.6, h: 1.0, center: [2.55, 2.32, -2.8], turn: -Math.PI / 2 },   // monitor faces -x (toward the chair)
  slowmo: Math.max(1, +(qs.get('slowmo') || 1)),   // dev: slow the camera move for captures
  snapshotScale: 2,
  shelfSlots: 3,
  bizShelf: { x: 2.3, y: 3.35, w: 1.4 },
  window: { x: -1.3, y: 3.55, w: 2.8, h: 2.3 },
  bounce: { ms: 450, height: 0.22 },
  assetsBase: '../character-test/',
};

const v3 = (a) => new THREE.Vector3(...a);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

let assetsReady = null;
function loadCharacterAssets() {
  if (assetsReady) return assetsReady;
  for (const k of Object.keys(HAIR_MODELS)) if (k !== ROOM.character.hairStyle) delete HAIR_MODELS[k];
  for (const k of Object.keys(OUTFITS)) if (k !== ROOM.character.topStyle) delete OUTFITS[k];
  for (const c of [...Object.values(HAIR_MODELS), ...Object.values(OUTFITS)]) if (c.url.startsWith('./')) c.url = ROOM.assetsBase + c.url.slice(2);
  assetsReady = loadHairModels(GLTFLoader).catch((e) => console.warn('character assets unavailable (code-built fallback)', e));
  return assetsReady;
}

export async function createRoom(host, { onTap, onZoom, reducedMotion = false, chromeFraction = () => 0.09, hudInsets = () => ROOM.camera.hudPx } = {}) {
  const C = ROOM.colors, CAM = ROOM.camera;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'room-canvas'; renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.background);
  const cam = new THREE.PerspectiveCamera(CAM.fov, 1, CAM.near, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8d9c4, ROOM.light.hemi));
  const sun = new THREE.DirectionalLight(0xfff4e0, ROOM.light.sun); sun.position.set(-3, 8, -0.5); sun.target.position.set(0.5, 0, -1.5); scene.add(sun.target); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 }); sun.shadow.bias = -0.0008;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfefff, ROOM.light.fill); fill.position.set(6, 5, 7); scene.add(fill);

  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...extra });
  const solids = [];   // furniture the camera must never enter
  const put = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, c, r = 0.06, extra) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), c instanceof THREE.Material ? c : mat(c, extra));
  const cyl = (rt, rb, h, c, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c));
  const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat(c));
  const tag = (obj, id) => { obj.userData.tap = id; return obj; };
  const solid = (obj, name) => { obj.userData.solid = name; solids.push(obj); return obj; };
  const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---- shell: floor, back wall, left wall (open on the camera sides, like a diorama)
  put(box(10.4, 0.2, 7.0, C.floor, 0.02), -0.2, -0.1, -0.6);
  solid(put(box(10.4, 6, 0.2, C.wallBack, 0.02), -0.2, 3, -4.2), 'back wall').castShadow = false;
  solid(put(box(0.2, 6, 7.0, C.wallSide, 0.02), -5.3, 3, -0.6), 'left wall').castShadow = false;
  put(box(10.4, 0.14, 0.12, C.trim, 0.02), -0.2, 0.07, -4.06);
  put(box(0.12, 0.14, 7.0, C.trim, 0.02), -5.16, 0.07, -0.6);
  const rug = put(new THREE.Mesh(new THREE.CircleGeometry(1.8, 48), mat(C.rug)), 0.3, 0.012, -1.2); rug.rotation.x = -Math.PI / 2;
  for (const r0 of [1.3, 0.85]) { const ring = put(new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.1, 48), mat(C.rugRing)), 0.3, 0.016, -1.2); ring.rotation.x = -Math.PI / 2; }

  // ---- window with daylight, glow, blue curtains, light pool
  const skyTex = canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#e9f5ff'); gr.addColorStop(1, '#cfe8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const skyMat = new THREE.MeshBasicMaterial({ color: ROOM.sky.session, map: skyTex });
  const Wn = ROOM.window, win = new THREE.Group(); win.position.set(Wn.x, Wn.y, -4.08); scene.add(win);
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(Wn.w, Wn.h), skyMat));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(Wn.w + 0.9, Wn.h + 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); glow.position.z = -0.01; win.add(glow);
  for (const [w, h, x, y] of [[Wn.w + 0.2, 0.14, 0, Wn.h / 2 + 0.05], [Wn.w + 0.2, 0.14, 0, -Wn.h / 2 - 0.05], [0.14, Wn.h + 0.2, -Wn.w / 2 - 0.05, 0], [0.14, Wn.h + 0.2, Wn.w / 2 + 0.05, 0], [0.08, Wn.h, 0, 0], [Wn.w, 0.08, 0, 0.15]]) put(box(w, h, 0.12, C.trim, 0.03), x, y, 0.04, win);
  for (const [x, y, r] of [[-0.8, -0.9, 0.55], [-0.25, -1.0, 0.45], [0.9, -0.95, 0.6], [0.5, -1.05, 0.38]]) { const t = ball(r, 0x8fcf8a); t.scale.z = 0.2; t.position.set(x, y, 0.02); win.add(t); }
  put(box(Wn.w + 0.4, 0.12, 0.35, C.trim, 0.03), 0, -Wn.h / 2 - 0.17, 0.16, win);
  for (const sx of [-1, 1]) {
    put(box(0.5, Wn.h + 0.9, 0.16, C.curtain, 0.08), sx * (Wn.w / 2 + 0.3), -0.15, 0.14, win);
    for (let k = -1; k <= 1; k++) put(box(0.05, Wn.h + 0.8, 0.04, C.curtainDark, 0.02), sx * (Wn.w / 2 + 0.3) + k * 0.13, -0.15, 0.23, win);
  }
  put(box(Wn.w + 1.4, 0.07, 0.07, 0xd9d4ca, 0.03), 0, Wn.h / 2 + 0.35, 0.2, win);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(Wn.w, 3.2), new THREE.MeshBasicMaterial({ color: C.sunPatch, transparent: true, opacity: ROOM.light.patch, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(Wn.x + 0.6, 0.02, -2.4); scene.add(pool);

  // ---- desk (side-on) + monitor (the ONLY way into the browser) + phone (Team)
  const S = ROOM.screen;
  const desk = new THREE.Group(); scene.add(solid(desk, 'desk'));
  put(box(1.4, 0.12, 2.9, C.desk, 0.05), 2.55, 1.45, -2.55, desk);
  for (const z of [-3.9, -1.2]) put(box(1.25, 1.45, 0.12, C.deskLeg, 0.04), 2.55, 0.72, z, desk);
  const mon = tag(new THREE.Group(), 'monitor'); mon.position.set(...S.center); mon.rotation.y = S.turn; scene.add(solid(mon, 'monitor'));
  put(box(S.w + 0.12, S.h + 0.12, 0.08, C.monitor, 0.05), 0, 0, -0.05, mon);
  put(box(0.14, 0.6, 0.1, C.monitor, 0.03), 0, -0.62, -0.14, mon);
  put(box(0.7, 0.05, 0.42, C.monitor, 0.02), 0, -0.85, -0.12, mon);
  let screenTex = null;
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), screenMat); mon.add(screen);
  const stats = { sits: 0, stands: 0, payoffs: 0, snaps: 0, frames: 0 };   // for tests
  function drawScreen(stripFrac) {
    screenTex?.dispose();
    screenTex = canvasTex(640, 400, (g, w, h) => {
      g.fillStyle = C.screenPage; g.fillRect(0, 0, w, h);
      const sh = Math.round(h * stripFrac); g.fillStyle = C.screenChrome; g.fillRect(0, 0, w, sh);
      g.fillStyle = C.screenTab; g.fillRect(w * 0.06, sh * 0.18, w * 0.3, sh * 0.82); g.fillRect(w * 0.38, sh * 0.18, w * 0.3, sh * 0.82);
      g.fillStyle = C.screenLime; g.fillRect(w * 0.06, sh * 0.18, w * 0.3, 4);
      g.strokeStyle = C.screenLime; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
      [0.72, 0.66, 0.7, 0.58, 0.6, 0.5, 0.53, 0.42, 0.45, 0.36, 0.3].forEach((p, i) => { const x = w * (0.1 + i * 0.08), y = sh + (h - sh) * p; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    });
    screenMat.map = screenTex; screenMat.needsUpdate = true;
  }
  drawScreen(0.12);
  // a picture of the real browser, placed where the flat page will sit when the push ends
  function setScreen(snap, aspect) {
    const Ht = 1024, Wt = Math.round(Ht * (S.w / S.h)), sa = S.w / S.h;
    screenTex?.dispose();
    screenTex = canvasTex(Wt, Ht, (g, w, h) => {
      const r = aspect < sa ? { w: h * aspect, h } : { w, h: w / aspect }; r.x = (w - r.w) / 2; r.y = (h - r.h) / 2;
      g.fillStyle = C.screenPage; g.fillRect(0, 0, w, h);
      g.fillStyle = C.screenChrome; g.fillRect(0, r.y, w, r.h * chromeFraction());
      g.drawImage(snap, r.x, r.y, r.w, r.h);
    });
    screenMat.map = screenTex; screenMat.needsUpdate = true; stats.snaps++;
    dirty = true;
  }
  tag(put(box(0.46, 0.05, 0.26, C.phone, 0.04), 2.35, 1.54, -1.55), 'team');
  const phoneGlow = put(new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.2), new THREE.MeshBasicMaterial({ color: C.phoneScreen })), 2.35, 1.57, -1.55); phoneGlow.rotation.x = -Math.PI / 2; tag(phoneGlow, 'team');
  put(box(0.32, 0.06, 0.95, 0xeef1f6, 0.02), 1.95, 1.54, -2.8);   // keyboard
  put(cyl(0.14, 0.13, 0.3, C.mug), 2.5, 1.66, -3.75);
  C.books.slice(0, 3).forEach((c, i) => put(box(0.42, 0.11, 0.62, c, 0.02), 2.7, 1.57 + i * 0.12 + 0.12, -1.95).rotation.y = (i - 1) * 0.12);

  // chair (navy), behind him
  const chair = new THREE.Group(); chair.position.set(1.05, 0, -2.8); scene.add(solid(chair, 'chair'));
  put(box(1.05, 0.18, 1.1, C.chair, 0.08), 0, 0.98, 0, chair);
  put(box(0.16, 1.0, 1.05, C.chair, 0.08), -0.5, 1.6, 0, chair);
  put(cyl(0.06, 0.06, 0.8, C.chairDark), 0, 0.5, 0, chair);
  put(cyl(0.45, 0.45, 0.06, C.chairDark, 5), 0, 0.08, 0, chair);

  // the hero, seated at the desk facing the monitor
  await loadCharacterAssets();
  let person = null, head = null, arms = [];
  try {
    person = makeCharacter(ROOM.character);
    person.scale.setScalar(ROOM.characterScale);
    person.rotation.order = 'YXZ'; person.rotation.y = Math.PI / 2;
    for (const n of ['leg_l', 'leg_r']) { const l = person.getObjectByName(n); if (l) l.rotation.x = -1.35; }
    for (const [n, z] of [['arm_l', 0.12], ['arm_r', -0.12]]) { const a = person.getObjectByName(n); if (a) { a.rotation.x = -0.95; a.rotation.z = z; arms.push(a); } }
    person.position.set(1.1, 0, -2.8);
    person.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(person); person.position.y += 1.07 - (bb.min.y + (bb.max.y - bb.min.y) * 0.3);
    person.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    head = person.getObjectByName('head');
    scene.add(solid(tag(person, 'hero'), 'hero'));
  } catch (e) { console.warn('character unavailable', e); }

  // ---- bed (left wall) + BoxDrop parcel
  const bed = new THREE.Group(); bed.position.set(-4.0, 0, -2.2); scene.add(solid(bed, 'bed'));
  put(box(2.1, 0.5, 3.4, C.bedFrame, 0.06), 0, 0.35, 0, bed);
  put(box(1.95, 0.32, 3.2, C.mattress, 0.12), 0, 0.75, 0, bed);
  const check = canvasTex(256, 256, (g, w, h) => { g.fillStyle = hex(C.blanket); g.fillRect(0, 0, w, h); g.fillStyle = hex(C.blanketCheck); g.globalAlpha = 0.55; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); } });
  check.wrapS = check.wrapT = THREE.RepeatWrapping; check.repeat.set(2, 3);
  put(box(2.05, 0.14, 2.2, mat(0xffffff, { map: check }), 0.06), 0, 0.96, 0.55, bed);
  put(box(1.3, 0.26, 0.6, C.pillow, 0.12), 0, 1.02, -1.25, bed);
  put(box(2.1, 1.1, 0.18, C.bedFrame, 0.06), 0, 0.8, -1.75, bed);
  const parcel = tag(new THREE.Group(), 'boxes'); parcel.position.set(-3.7, 1.25, -1.1); scene.add(parcel);
  put(box(0.7, 0.5, 0.55, C.parcel, 0.04), 0, 0, 0, parcel); put(box(0.72, 0.06, 0.12, C.tape, 0.01), 0, 0.25, 0, parcel);
  parcel.rotation.y = 0.3; parcel.visible = false;
  // nightstand + lamp
  const stand = new THREE.Group(); stand.position.set(-4.55, 0, 0.0); scene.add(solid(stand, 'nightstand'));
  put(box(0.9, 1.0, 0.9, C.shelf, 0.06), 0, 0.5, 0, stand); put(cyl(0.18, 0.24, 0.12, C.pot), 0, 1.06, 0, stand); put(cyl(0.04, 0.04, 0.6, C.deskLeg), 0, 1.4, 0, stand); put(cyl(0.22, 0.34, 0.36, 0xfff6e0), 0, 1.8, 0, stand);

  // ---- shelves on the left wall: books + a plant
  for (const y of [3.0, 4.0]) put(box(0.55, 0.1, 3.0, C.shelf, 0.03), -4.92, y, -2.2);
  C.books.forEach((c, i) => put(box(0.42, 0.55 + (i % 3) * 0.06, 0.16, c, 0.02), -4.95, 4.33, -3.4 + i * 0.18));
  function plant(x, z, s, parent = scene, y = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
    put(cyl(0.38, 0.3, 0.7, C.pot), 0, 0.35, 0, g); put(cyl(0.4, 0.4, 0.06, C.potDark), 0, 0.71, 0, g);
    [[0, 1.25, 0, 0.42, C.leaf], [0.3, 1.0, 0.15, 0.34, C.leafDark], [-0.28, 1.05, -0.1, 0.36, C.leaf], [0.05, 1.6, -0.1, 0.3, C.leafDark], [-0.15, 0.9, 0.25, 0.28, C.leafDark]]
      .forEach(([px, py, pz, r, c]) => { const b = ball(r, c); b.scale.y = 1.25; put(b, px, py, pz, g); });
    return g;
  }
  solid(plant(3.95, -3.45, 1.25), 'plant');
  plant(-4.9, -1.2, 0.45, scene, 3.05);
  solid(plant(0.65, -3.55, 0.9), 'plant 2');
  const hang = new THREE.Group(); hang.position.set(-3.2, 5.6, -3.7); scene.add(hang);
  for (let i = 0; i < 9; i++) put(ball(0.2, i % 2 ? C.leaf : C.leafDark), Math.sin(i) * 0.25, -i * 0.28, Math.cos(i * 1.3) * 0.15, hang);

  // ---- back wall: green arrow art, office PREVIEW frame (read-only), business shelf (only what you own)
  const art = new THREE.Group(); art.position.set(-3.7, 3.9, -4.08); scene.add(art);
  put(box(1.3, 1.0, 0.08, C.frame, 0.04), 0, 0, 0, art);
  { const t = canvasTex(256, 200, (g) => { g.fillStyle = '#14233b'; g.fillRect(0, 0, 256, 200); g.strokeStyle = C.screenLime; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 160); g.lineTo(95, 110); g.lineTo(140, 135); g.lineTo(220, 50); g.stroke(); g.beginPath(); g.moveTo(180, 45); g.lineTo(222, 48); g.lineTo(218, 90); g.stroke(); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), new THREE.MeshBasicMaterial({ map: t })); m.position.z = 0.05; art.add(m); }
  const office = tag(new THREE.Group(), 'office'); office.position.set(ROOM.bizShelf.x, 4.45, -4.08); scene.add(office);
  put(box(1.25, 1.0, 0.08, 0xc79a6b, 0.04), 0, 0, 0, office);
  { const t = canvasTex(300, 240, (g, w, h) => {
      g.fillStyle = '#eef5fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fd3ff'; g.fillRect(14, 14, w - 28, 120);
      g.fillStyle = '#6f8fb8'; [[30, 60, 40], [80, 40, 60], [150, 70, 32], [195, 30, 75]].forEach(([x, y, ww]) => g.fillRect(x, y, ww, 134 - y));
      g.fillStyle = '#1c2638'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText('Starter office', 18, 172);
      g.fillStyle = '#3f8f5b'; g.font = 'bold 22px system-ui, sans-serif'; g.fillText('PREVIEW ONLY', 18, 208); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.86), new THREE.MeshBasicMaterial({ map: t })); m.position.z = 0.05; office.add(m); }
  const S2 = ROOM.bizShelf;
  put(box(S2.w, 0.1, 0.5, C.shelf, 0.03), S2.x, S2.y, -3.85);
  const toyBox = new THREE.Group(); toyBox.position.set(S2.x, S2.y + 0.05, -3.82); toyBox.rotation.y = -Math.PI / 2; scene.add(tag(toyBox, 'shelf'));
  const toyMade = { vending: () => { const g = new THREE.Group(); put(box(0.28, 0.5, 0.3, C.vending, 0.04), 0, 0.25, 0, g); put(box(0.04, 0.3, 0.2, C.vendingGlass, 0.01), 0.14, 0.3, 0, g).castShadow = false; return g; },
    atm: () => { const g = new THREE.Group(); put(box(0.3, 0.55, 0.32, C.atm, 0.04), 0, 0.27, 0, g); put(box(0.04, 0.12, 0.18, C.atmScreen, 0.01), 0.16, 0.4, 0, g); return g; } };
  let shown = null, bounces = [];
  function layoutShelf(owned) {
    const prev = shown || owned, fresh = [];
    toyBox.clear();
    let z = 0.55;
    for (const [type, make] of Object.entries(toyMade)) {
      const n = Math.min(owned[type] || 0, ROOM.shelfSlots);
      for (let i = 0; i < n; i++) { const t = make(); t.position.z = z; t.rotation.y = Math.PI / 2; z -= 0.36; toyBox.add(t); if (shown && i >= Math.min(prev[type] || 0, ROOM.shelfSlots)) fresh.push(t); }
    }
    shown = { ...owned };
    if (fresh.length && !reducedMotion) { const t0 = performance.now(); bounces = fresh.map((o) => ({ o, t0 })); }
    dirty = true;
  }

  // ---- room camera: fit boxes, bounded zoom
  scene.updateMatrixWorld(true);
  let vw = 1, vh = 1;
  const corners = (b) => { const [a, c] = b, out = []; for (const x of [a[0], c[0]]) for (const y of [a[1], c[1]]) for (const z of [a[2], c[2]]) out.push(new THREE.Vector3(x, y, z)); return out; };
  function fitFrame(spec) {   // camera along spec.dir, looking at the box center, just far enough to fit the box
    const pts = corners(spec.box), center = new THREE.Vector3(); pts.forEach((p) => center.add(p)); center.multiplyScalar(1 / 8);
    const dir = v3(spec.dir).normalize(), m = 1 - spec.margin, hud = hudInsets(), my = Math.min(m, 1 - (2 * Math.max(hud.top, hud.bottom)) / vh);
    const probe = new THREE.PerspectiveCamera(CAM.fov, vw / vh, CAM.near, 100);
    const fits = (d) => { probe.position.copy(center).addScaledVector(dir, d); probe.lookAt(center); probe.updateMatrixWorld(true); probe.updateProjectionMatrix();
      return pts.every((p) => { const q = p.clone().project(probe); return q.z < 1 && Math.abs(q.x) <= m && Math.abs(q.y) <= my; }); };
    let lo = 0.5, hi = 60; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
    return { pos: center.clone().addScaledVector(dir, hi), look: center };
  }
  let F0 = null, F1 = null;
  function frames() { F0 = fitFrame(CAM.wide); F1 = fitFrame(CAM.close); }
  function frameAt(z) { const k = ease(clamp01(z)); return { pos: F0.pos.clone().lerp(F1.pos, k), look: F0.look.clone().lerp(F1.look, k) }; }
  function setCam(f, fov = CAM.fov) { cam.fov = fov; cam.position.copy(f.pos); cam.lookAt(f.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
  let zoom = clamp01(+(qs.get('zoom') ?? CAM.zoom.start)), zoomTarget = zoom;
  function setZoomTarget(z) { zoomTarget = clamp01(z); if (reducedMotion) zoom = zoomTarget; dirty = true; kick(); onZoom && onZoom(zoomTarget); }

  function screenFrame() {   // camera square to the screen, screen exactly covering the viewport
    const aspect = vw / vh, t = Math.tan((CAM.fov * Math.PI) / 360);
    const d = Math.min(S.h / (2 * t), S.w / (2 * t * aspect));
    const c = v3(S.center), n = new THREE.Vector3(Math.sin(S.turn), 0, Math.cos(S.turn));
    return { pos: c.clone().addScaledVector(n, d), look: c, n, d };
  }
  let mode = 'room';
  function resize() {
    const r = host.getBoundingClientRect(); if (!r.width || !r.height) return;
    vw = r.width; vh = r.height; renderer.setSize(vw, vh, false); cam.aspect = vw / vh;
    frames(); if (mode === 'room') setCam(frameAt(zoom));
    dirty = true; draw();
  }

  // ---- render loop: idle "working" loop + smooth zoom while in the room; nothing while at the desk
  let raf = 0, anim = null, dirty = true, lastT = performance.now(), lastDraw = 0;
  const draw = () => { renderer.render(scene, cam); stats.frames++; };
  const idleOn = () => !reducedMotion && mode === 'room' && person;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0; const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    let more = false;
    if (mode === 'room') {
      if (Math.abs(zoomTarget - zoom) > 1e-4) { zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt / CAM.zoom.smoothing)); more = true; dirty = true; }
      else if (zoom !== zoomTarget) { zoom = zoomTarget; dirty = true; }
      setCam(frameAt(zoom));
    }
    if (idleOn()) {   // typing hands + a slow nod; capped frame rate
      const t = now / 1000, I = ROOM.idle;
      arms.forEach((a, i) => { a.rotation.x = -0.95 + Math.sin(t * I.typeHz * Math.PI * 2 + i * Math.PI) * I.typeAmp; });
      if (head) head.rotation.x = Math.sin(t * I.nodHz * Math.PI * 2) * I.nodAmp;
      more = true; if (now - lastDraw > 1000 / I.fps) dirty = true;
    }
    if (bounces.length) { bounces = bounces.filter(({ o, t0 }) => { const t = (now - t0) / ROOM.bounce.ms; o.position.y = t < 1 ? Math.sin(t * Math.PI) * ROOM.bounce.height : 0; return t < 1; }); more = true; dirty = true; }
    if (anim) { more = anim(now) || more; dirty = true; }
    if (dirty && !document.hidden) { draw(); dirty = false; lastDraw = now; }
    if (more) kick();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { dirty = true; kick(); } });

  // ---- the push into the monitor (from whatever room camera you had) and back to that exact camera
  function lean(k) { if (person) person.rotation.x = k * ROOM.cue.lean; }
  function wake(k) { const b = ROOM.cue.screenDim + (1 - ROOM.cue.screenDim) * k; screenMat.color.setRGB(b, b, b); }
  wake(0);
  const heroHead = () => (head ? head.getWorldPosition(new THREE.Vector3()) : null);
  function hideHeroNearCam() { const h = heroHead(); if (person && h) person.visible = cam.position.distanceTo(h) > ROOM.cue.hideHeroWithin; }
  function run(fn, ms) { ms *= ROOM.slowmo; return new Promise((res) => { const t0 = performance.now(); anim = (now) => { const t = Math.min(1, (now - t0) / ms); fn(t); if (t >= 1) { anim = null; res(); return false; } return true; }; kick(); }); }
  let saved = null;   // the room camera you left, restored exactly on Step Away
  function pathFrom(A, B) {   // quadratic curve that arrives square-on to the screen
    const ctrl = B.pos.clone().addScaledVector(B.n, Math.max(1.2, A.pos.distanceTo(B.pos) * 0.45)).add(new THREE.Vector3(0, ROOM.cue.arc, 0));
    return (k) => { const a = A.pos.clone().lerp(ctrl, k), b = ctrl.clone().lerp(B.pos, k); return a.lerp(b, k); };
  }
  async function sitDown() {
    zoom = zoomTarget; saved = { zoom, zoomTarget, frame: frameAt(zoom) };
    mode = 'moving'; stats.sits++;
    arms.forEach((a) => { a.rotation.x = -0.95; }); if (head) head.rotation.x = 0;
    const A = saved.frame, B = screenFrame();
    if (reducedMotion) { lean(1); wake(1); if (person) person.visible = false; setCam(B); draw(); mode = 'desk'; return; }
    const P = pathFrom(A, B), look = new THREE.Vector3();
    await run((t) => { const k = ease(t); cam.position.copy(P(k)); look.lerpVectors(A.look, B.look, k); cam.lookAt(look); lean(k); wake(Math.min(1, t * 2)); hideHeroNearCam(); }, ROOM.timing.push);
    setCam(B); draw(); mode = 'desk';
  }
  async function standUp() {
    mode = 'moving'; stats.stands++;
    const back = saved || { zoom, zoomTarget, frame: frameAt(zoom) }, B = screenFrame();
    const finish = () => { lean(0); wake(0); if (person) person.visible = true; zoom = back.zoom; zoomTarget = back.zoomTarget; setCam(frameAt(zoom)); mode = 'room'; dirty = true; draw(); kick(); };
    if (reducedMotion) { finish(); return; }
    const A = frameAt(back.zoom), P = pathFrom(A, B), look = new THREE.Vector3();
    setCam(B); draw();
    await run((t) => { const k = 1 - ease(t); cam.position.copy(P(k)); look.lerpVectors(A.look, B.look, k); cam.lookAt(look); lean(k); wake(k); hideHeroNearCam(); }, ROOM.timing.pullBack);
    finish();
  }

  // ---- input: wheel / trackpad pinch, touch pinch, taps (monitor = sit down; looking closer never sits you down)
  const el = renderer.domElement;
  el.addEventListener('wheel', (e) => {
    if (mode !== 'room') return; e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    setZoomTarget(zoomTarget - dy * (e.ctrlKey ? CAM.zoom.pinchWheel : CAM.zoom.wheel));
  }, { passive: false });
  const pts = new Map(); let pinch0 = null, moved = false, downAt = null;
  el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = pts.size > 1; downAt = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoomTarget }; } });
  el.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) moved = true;
    if (pts.size === 2 && pinch0 && mode === 'room') { const [a, b] = [...pts.values()]; setZoomTarget(pinch0.z + (Math.hypot(a[0] - b[0], a[1] - b[1]) - pinch0.d) * CAM.zoom.touchPinch); }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.style.touchAction = 'none';
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = el.getBoundingClientRect();
    ptr.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    for (const hit of ray.intersectObjects(scene.children, true)) { let o = hit.object; while (o && !o.userData.tap) o = o.parent; if (o && o.visible !== false) return o.userData.tap; if (!o) return null; }
    return null;
  }
  el.addEventListener('click', (e) => { if (mode !== 'room' || moved) { moved = false; return; } const what = pick(e.clientX, e.clientY); if (what && onTap) onTap(what); });
  new ResizeObserver(resize).observe(host);
  resize(); kick();

  // ---- test helpers: is everything that matters in frame, and is the camera clear of furniture?
  function clipReport() {
    const out = { inFrame: {}, cameraInside: [], monitorDist: 0, ok: true };
    const keep = { hero: person, desk, chair, monitor: mon };
    for (const [name, obj] of Object.entries(keep)) {
      if (!obj) continue;
      const bb = new THREE.Box3().setFromObject(obj), pts = corners([bb.min.toArray(), bb.max.toArray()]);
      const hud = hudInsets(), yTop = 1 - (2 * hud.top) / vh + 0.001, yBot = -1 + (2 * hud.bottom) / vh - 0.001;   // inside the frame AND clear of the HUD bars
      const ok = pts.every((p) => { const q = p.clone().project(cam); return q.z < 1 && Math.abs(q.x) <= 1.001 && q.y <= yTop && q.y >= yBot; });
      out.inFrame[name] = ok; if (!ok) out.ok = false;
    }
    for (const s of solids) { if (!s.visible) continue; const bb = new THREE.Box3().setFromObject(s).expandByScalar(CAM.near); if (bb.containsPoint(cam.position)) { out.cameraInside.push(s.userData.solid); out.ok = false; } }
    out.monitorDist = cam.position.distanceTo(v3(S.center)); if (out.monitorDist < CAM.keepOut.monitorDist) out.ok = false;
    return out;
  }
  function screenPointOf(what) {   // where an object's center appears, in CSS px (for tests)
    const obj = { monitor: screen, hero: head || person, floor: rug, office, phone: phoneGlow }[what]; if (!obj) return null;
    const p = obj.getWorldPosition(new THREE.Vector3()).project(cam), r = el.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }

  return {
    ROOM,
    get mode() { return mode; }, stats, shelfCount: () => toyBox.children.length, parcelShown: () => parcel.visible,
    blank() { const px = new Uint8Array(4), gl = renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, seen = new Set(); for (const [x, y] of [[.2,.2],[.5,.5],[.8,.3],[.3,.7],[.6,.8]]) { gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add(px.slice(0, 3).join(',')); } return seen.size < 2; },
    sitDown, standUp, resize, setScreen,
    atScreen() { mode = 'moving'; lean(1); wake(1); if (person) person.visible = false; setCam(screenFrame()); draw(); },
    // zoom API (buttons, keys)
    zoomIn() { if (mode === 'room') setZoomTarget(zoomTarget + CAM.zoom.step); },
    zoomOut() { if (mode === 'room') setZoomTarget(zoomTarget - CAM.zoom.step); },
    setZoom(z) { if (mode === 'room') setZoomTarget(z); },
    get zoom() { return zoom; }, get zoomTarget() { return zoomTarget; },
    cameraState() { return { zoom, zoomTarget, pos: cam.position.toArray(), quat: cam.quaternion.toArray(), fov: cam.fov }; },
    clipReport, screenPointOf, idlePose: () => (arms[0] ? arms[0].rotation.x : null), pick,
    update({ phase, owned, packages }) {
      skyMat.color.setHex(ROOM.sky[phase] ?? ROOM.sky.session);
      parcel.visible = packages > 0;
      layoutShelf(owned || {});
      dirty = true; kick();
    },
    payoff() { stats.payoffs++; const fresh = toyBox.children; if (!reducedMotion && fresh.length) { const t0 = performance.now(); bounces = fresh.map((o) => ({ o, t0 })); kick(); } },
  };
}
