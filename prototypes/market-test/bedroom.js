// Stationary vinyl-toy bedroom hub (playtest slice). A fixed camera on one room: desk + monitor + phone, bed with
// the BoxDrop parcel, a shelf showing owned businesses as little toys, a corkboard with the starter-office goal.
// Everything is simple shapes built in code (no new art); the character is the existing code-built toy trader.
// Tapping things is only a shortcut: every action stays reachable from the normal page UI.
// All sizes / colors live in ROOM so they are easy to tweak.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../character-test/lib/jsm/geometries/RoundedBoxGeometry.js';
import { makeCharacter } from '../character-test/character.js';

export const ROOM = {
  colors: {
    background: 0x20242d, floor: 0xc9a27e, wallBack: 0xf1e3d3, wallSide: 0xe8d6c3, trim: 0xffffff,
    desk: 0x8a5a3c, monitor: 0x23262e, screenOff: 0x1b2533, screenOn: 0x2e8bff, phone: 0x111318,
    bed: 0x5b7bd5, blanket: 0x9fb6f0, pillow: 0xffffff, shelf: 0x9c6b47, cork: 0xc8955f, note: 0xfff6c2,
    vending: 0xe04848, vendingGlass: 0xbfe6ff, atm: 0x8b96a8, atmScreen: 0x4ad18c, parcel: 0xd9a35b, tape: 0x7a5530,
  },
  sky: { pre: 0xffd6a5, session: 0x9fd3ff, close: 0xff9e7a, after: 0x26304f },
  camera: { fov: 32, pos: [6.0, 5.0, 9.0], look: [0.0, 1.9, -0.6] },
  shelfSlots: 4,            // toys shown per business type before the counter takes over
  heights: { session: 150, other: 230 },
  bounce: { ms: 450, height: 0.25 },
};

export function createBedroom(host, { onTap, reducedMotion = false } = {}) {
  const C = ROOM.colors;
  const wrap = document.createElement('div'); wrap.className = 'room-wrap';
  const canvasBox = document.createElement('div'); canvasBox.className = 'room-canvas';
  const chip = document.createElement('div'); chip.className = 'room-chip'; chip.setAttribute('aria-live', 'polite');
  canvasBox.appendChild(chip); wrap.appendChild(canvasBox); host.appendChild(wrap);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); }
  catch (e) { canvasBox.classList.add('room-fallback'); canvasBox.insertAdjacentHTML('afterbegin', '<div class="dim small">3D room unavailable on this device. Everything still works below.</div>'); return fallbackApi(chip); }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasBox.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.background);
  const cam = new THREE.PerspectiveCamera(ROOM.camera.fov, 1, 0.1, 100);
  cam.position.set(...ROOM.camera.pos); cam.lookAt(...ROOM.camera.look);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb09070, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 8, 6); scene.add(sun);

  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...extra });
  const box = (w, h, d, c, r = 0.06, extra) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat(c, extra));
  const tag = (obj, id) => { obj.userData.tap = id; return obj; };   // taps walk up to the nearest tagged parent

  // room shell
  const floor = box(9, 0.2, 9, C.floor, 0.02); floor.position.set(0, -0.1, 1); scene.add(floor);
  const back = box(9, 5.5, 0.2, C.wallBack, 0.02); back.position.set(0, 2.75, -3.5); scene.add(back);
  const side = box(0.2, 5.5, 7, C.wallSide, 0.02); side.position.set(-4.5, 2.75, 0); scene.add(side);
  const skyMat = new THREE.MeshBasicMaterial({ color: ROOM.sky.pre });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), skyMat); win.position.set(-0.6, 3.4, -3.39); scene.add(win);
  const winFrame = box(2.4, 0.12, 0.12, C.trim); winFrame.position.set(-0.6, 2.6, -3.35); scene.add(winFrame);
  const frameTop = winFrame.clone(); frameTop.position.y = 4.2; scene.add(frameTop);

  // desk, monitor, phone (trade / team)
  const desk = new THREE.Group(); desk.position.set(0.9, 0, -2.4);
  const top = box(3, 0.16, 1.3, C.desk); top.position.y = 1.5; desk.add(top);
  for (const x of [-1.35, 1.35]) { const leg = box(0.14, 1.5, 1.1, C.desk, 0.03); leg.position.set(x, 0.75, 0); desk.add(leg); }
  const monitor = box(1.4, 0.9, 0.08, C.monitor, 0.04); monitor.position.set(0, 2.25, -0.3); desk.add(monitor);
  const screenMat = new THREE.MeshBasicMaterial({ color: C.screenOff });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.75), screenMat); screen.position.set(0, 2.25, -0.25); desk.add(screen);
  const stand = box(0.12, 0.3, 0.12, C.monitor, 0.02); stand.position.set(0, 1.72, -0.3); desk.add(stand);
  scene.add(tag(desk, 'trade'));
  const phone = box(0.22, 0.04, 0.42, C.phone, 0.03); phone.position.set(2.0, 1.6, -2.1); scene.add(tag(phone, 'team'));

  // the trader (existing toy character, code-built: buzz cut + tee need no model files)
  let person = null;
  try { person = makeCharacter({ hairStyle: 'buzz', topStyle: 'tee', top: 'green', mood: 'neutral' }); person.scale.setScalar(0.95); person.position.set(0.9, 0, -0.9); person.rotation.y = 0.55; /* three-quarter view so the face reads */ scene.add(tag(person, 'trade')); }
  catch (e) { console.warn('character unavailable', e); }

  // bed + BoxDrop parcel (boxes)
  const bed = new THREE.Group(); bed.position.set(-3.1, 0, 0.6);
  const base = box(2.2, 0.6, 3.6, C.bed); base.position.y = 0.3; bed.add(base);
  const blanket = box(2.24, 0.16, 2.4, C.blanket, 0.05); blanket.position.set(0, 0.66, 0.55); bed.add(blanket);
  const pillow = box(1.2, 0.26, 0.6, C.pillow, 0.12); pillow.position.set(0, 0.75, -1.3); bed.add(pillow);
  scene.add(bed);
  const parcel = new THREE.Group(); parcel.position.set(-2.8, 0.95, 1.2);
  const pbox = box(0.7, 0.5, 0.6, C.parcel, 0.04); parcel.add(pbox);
  const tape = box(0.72, 0.06, 0.12, C.tape, 0.01); tape.position.y = 0.26; parcel.add(tape);
  scene.add(tag(parcel, 'boxes'));

  // shelf with business toys (shelf)
  const shelf = new THREE.Group(); shelf.position.set(2.9, 2.9, -3.2);
  const board = box(2.8, 0.1, 0.6, C.shelf, 0.02); shelf.add(board);
  const board2 = board.clone(); board2.position.y = -1.0; shelf.add(board2);
  const toys = new THREE.Group(); shelf.add(toys);
  scene.add(tag(shelf, 'shelf'));
  const vendingToy = () => { const g = new THREE.Group(); const b = box(0.42, 0.75, 0.36, C.vending, 0.05); b.position.y = 0.43; g.add(b); const gl = box(0.24, 0.4, 0.02, C.vendingGlass, 0.01, { emissive: 0x335566 }); gl.position.set(-0.05, 0.5, 0.18); g.add(gl); return g; };
  const atmToy = () => { const g = new THREE.Group(); const b = box(0.46, 0.7, 0.36, C.atm, 0.05); b.position.y = 0.4; g.add(b); const sc = box(0.26, 0.16, 0.02, C.atmScreen, 0.01, { emissive: 0x1d6b44 }); sc.position.set(0, 0.55, 0.18); g.add(sc); return g; };

  // corkboard with the starter-office goal (office preview)
  const cork = new THREE.Group(); cork.position.set(-4.35, 3.2, -1.4); cork.rotation.y = Math.PI / 2;
  const cb = box(1.8, 1.2, 0.08, C.cork, 0.03); cork.add(cb);
  const noteCanvas = document.createElement('canvas'); noteCanvas.width = 256; noteCanvas.height = 192;
  const noteTex = new THREE.CanvasTexture(noteCanvas); noteTex.colorSpace = THREE.SRGBColorSpace;
  const note = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.98), new THREE.MeshBasicMaterial({ map: noteTex })); note.position.z = 0.05; cork.add(note);
  scene.add(tag(cork, 'office'));
  function drawNote(o) {
    const g = noteCanvas.getContext('2d'); g.fillStyle = '#fff6c2'; g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#5b4a1e'; g.font = 'bold 26px system-ui'; g.fillText('Starter office', 16, 38);
    g.font = '18px system-ui'; g.fillText('PREVIEW ONLY', 16, 64);
    const bar = (y, f, ok) => { g.fillStyle = '#e8dca0'; g.fillRect(16, y, 224, 18); g.fillStyle = ok ? '#2e9e5b' : '#d08a2c'; g.fillRect(16, y, 224 * Math.max(0, Math.min(1, f)), 18); };
    g.fillStyle = '#5b4a1e'; g.font = '16px system-ui'; g.fillText('income > rent', 16, 96); bar(102, o ? o.income / Math.max(1, o.rentPerDay) : 0, o && o.incomeOk);
    g.fillStyle = '#5b4a1e'; g.fillText('move-in cash', 16, 146); bar(152, o ? o.cash / Math.max(1, o.moveIn) : 0, o && o.cashOk);
    noteTex.needsUpdate = true;
  }

  // ---- render on demand (battery friendly), short animations only
  let need = true, anims = [];
  const frame = (t) => {
    anims = anims.filter((a) => a(t));
    if (need || anims.length) { renderer.render(scene, cam); need = false; }
    if (anims.length) raf = requestAnimationFrame(frame); else raf = 0;
  };
  let raf = 0;
  const kick = () => { need = true; if (!raf) raf = requestAnimationFrame(frame); };
  const resize = () => { const w = canvasBox.clientWidth || 300, h = canvasBox.clientHeight || 200; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); kick(); };
  const ro = new ResizeObserver(resize); ro.observe(canvasBox);

  // ---- taps (shortcuts only)
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  renderer.domElement.addEventListener('click', (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    for (const hit of ray.intersectObjects(scene.children, true)) { let o = hit.object; while (o && !o.userData.tap) o = o.parent; if (o) { onTap && onTap(o.userData.tap); return; } }
  });

  const shown = { vending: 0, atm: 0 };
  function bounce(objs) {
    if (reducedMotion || !objs.length) return;
    const t0 = performance.now(), base = objs.map((o) => o.position.y);
    anims.push((t) => { const k = Math.min(1, (t - t0) / ROOM.bounce.ms); objs.forEach((o, i) => { o.position.y = base[i] + Math.sin(k * Math.PI) * ROOM.bounce.height; }); return k < 1; });
    kick();
  }
  function layoutShelf(owned) {
    const before = { ...shown }; toys.clear();
    const add = (make, n, x0, y) => { const out = []; for (let i = 0; i < Math.min(n, ROOM.shelfSlots); i++) { const t = make(); t.position.set(x0 + i * 0.55, y, 0); toys.add(t); out.push(t); } return out; };
    const vs = add(vendingToy, owned.vending || 0, -1.15, 0.05), as = add(atmToy, owned.atm || 0, -1.15, -0.95);
    shown.vending = owned.vending || 0; shown.atm = owned.atm || 0;
    const fresh = [...(shown.vending > before.vending ? vs.slice(-1) : []), ...(shown.atm > before.atm ? as.slice(-1) : [])];
    return fresh;
  }

  let first = true;
  return {
    update(st) {
      skyMat.color.setHex(ROOM.sky[st.phase] ?? ROOM.sky.pre);
      screenMat.color.setHex(st.phase === 'session' ? C.screenOn : C.screenOff);
      parcel.visible = (st.packages || 0) > 0 || first;
      const fresh = layoutShelf(st.owned || {});
      if (!first && fresh.length) bounce(fresh);   // only after a real purchase, never on load
      drawNote(st.office); first = false; kick();
    },
    payoff(amount) {   // called only from the real closing bell, never on reload
      chip.textContent = `+$${amount.toFixed(2)} guaranteed`;
      chip.classList.remove('show'); void chip.offsetWidth; chip.classList.add('show');
      bounce(toys.children.slice());
      clearTimeout(this._t); this._t = setTimeout(() => chip.classList.remove('show'), 2600);
    },
    height(px) { canvasBox.style.height = px + 'px'; resize(); },
    destroy() { ro.disconnect(); renderer.dispose(); wrap.remove(); },
  };
}

function fallbackApi(chip) {
  return {
    update() {},
    payoff(amount) { chip.textContent = `+$${amount.toFixed(2)} guaranteed`; chip.classList.remove('show'); void chip.offsetWidth; chip.classList.add('show'); setTimeout(() => chip.classList.remove('show'), 2600); },
    height() {}, destroy() {},
  };
}
