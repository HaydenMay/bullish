// Toy trader character, built from code (no model file).
// A BASE BODY (head, torso, arms, hands, legs, shoes) + LAYERS on top (hair, outfit, headphones...).
// Every shape size and color comes from STYLE / PALETTE / the look object, so it's all tunable.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/jsm/geometries/RoundedBoxGeometry.js';

// Proportions and shape knobs. Sizes are in "toy units" (the character is ~2.3 tall).
export const STYLE = {
  head: [0.8, 0.74, 0.72], headRound: 0.22,      // w, h, d + corner radius
  torso: [0.84, 0.74, 0.52], torsoRound: 0.16,
  arm: [0.24, 0.58, 0.26], armRound: 0.11,
  hand: [0.28, 0.25, 0.28],
  leg: [0.33, 0.46, 0.35], legGap: 0.06,
  shoe: [0.4, 0.2, 0.5],
  neck: 0.1, neckWidth: 0.15, collarDrop: 0.05,   // visible neck; how far the hood collar sits below it
  sleeveStripes: 0,             // white stripes on hoodie sleeves (0 = plain, like the concept)
  // face (no nose / mouth, like the concept)
  eyeW: 0.07, eyeH: 0.14, eyeGap: 0.15, eyeY: -0.03,
  browW: 0.15, browH: 0.05, browY: 0.1,
  // hair
  curlCount: 22, curlSize: 0.19, curlJitter: 0.25, hairCover: 1.35, fringe: 4, backCurls: 14,
  // headphones
  cupSize: 0.18, cupDepth: 0.14, bandThick: 0.055,
  // look of the material: lower = glossier
  gloss: 0.42,
};

export const PALETTE = {
  skin: { ivory: '#f2d3b3', peach: '#f2ab74', sand: '#d99d72', tan: '#c08460', caramel: '#a8714d', brown: '#8d5c40', deep: '#6e4632' },
  hair: { brown: '#5a3424', black: '#2a2321', espresso: '#3e2a20', chestnut: '#8a4f33', blonde: '#dcae55', ginger: '#c0623a', silver: '#b4b0aa' },
  top: { green: '#2f7d3c', navy: '#28406a', blue: '#3f7fc7', red: '#c4534a', gold: '#e0ad3c', purple: '#7d5fa8', grey: '#8a9099', cream: '#ece0c6' },
  pants: { navy: '#25355a', black: '#2b2f36', grey: '#6f737a', khaki: '#b39a72', denim: '#4a6a96' },
  shoes: '#f3f2ee', trim: '#ffffff', eye: '#1c1715', brow: '#3a2418', headphones: '#f1f0ee', pads: '#dcdad6',
};

export const OPTIONS = {
  hairStyle: ['curls', 'short', 'swept', 'buzz', 'bald'],
  topStyle: ['hoodie', 'tee'],
};

export const DEFAULT_LOOK = { skin: 'peach', hair: 'brown', hairStyle: 'curls', top: 'green', topStyle: 'hoodie', pants: 'navy', headphones: false };

// ---------- building blocks ----------
const mats = new Map();
function mat(color, rough = STYLE.gloss) {
  const k = color + '|' + rough;
  if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5 }));
  return mats.get(k);
}
function rbox(w, h, d, color, r, rough) {
  const rr = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, rr), mat(color, rough));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ball(r, color, rough) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat(color, rough));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(r, h, color, rough, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(color, rough));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const rnd = (i) => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;
const pick = (table, v) => table[v] || v;

// ---------- the character ----------
export function makeCharacter(lookIn = {}) {
  const look = { ...DEFAULT_LOOK, ...lookIn };
  const S = STYLE, P = PALETTE;
  const skin = pick(P.skin, look.skin), hairC = pick(P.hair, look.hair), topC = pick(P.top, look.top), pantsC = pick(P.pants, look.pants);
  const root = new THREE.Group();
  const [tw, th, td] = S.torso, [hw, hh, hd] = S.head, [aw, ah, ad] = S.arm, [lw, lh, ld] = S.leg, [sw, sh, sd] = S.shoe;

  // --- BASE BODY ---
  const hipY = sh + lh;
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.name = sx < 0 ? 'leg_l' : 'leg_r';
    leg.position.set(sx * (lw / 2 + S.legGap / 2), hipY, 0);
    const l = rbox(lw, lh + 0.06, ld, pantsC, 0.08); l.position.y = -lh / 2 + 0.03; leg.add(l);
    const shoe = rbox(sw, sh, sd, P.shoes, 0.08, 0.5); shoe.position.set(0, -lh - sh / 2 + 0.02, 0.06); leg.add(shoe);
    const toe = rbox(sw * 0.96, sh * 0.62, 0.16, P.shoes, 0.07, 0.5); toe.position.set(0, -lh - sh * 0.62 + 0.02, sd / 2 - 0.04); leg.add(toe);
    root.add(leg);
  }
  const torsoY = hipY + th / 2 - 0.03;
  const torso = rbox(tw, th, td, topC, S.torsoRound); torso.position.y = torsoY; torso.name = 'torso'; root.add(torso);

  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = sx < 0 ? 'arm_l' : 'arm_r';
    arm.position.set(sx * (tw / 2 + aw / 2 - 0.02), torsoY + th / 2 - 0.09, 0);
    arm.rotation.z = sx * 0.06;
    const a = rbox(aw, ah, ad, topC, S.armRound); a.position.y = -ah / 2 + 0.05; arm.add(a);
    const [qw, qh, qd] = S.hand;
    const hand = rbox(qw, qh, qd, skin, 0.1, 0.5); hand.position.y = -ah - qh / 2 + 0.1; arm.add(hand);
    const thumb = rbox(0.08, 0.12, 0.09, skin, 0.04, 0.5); thumb.position.set(-sx * 0.0, -ah - 0.02, qd / 2 - 0.01); arm.add(thumb);
    if (look.topStyle === 'hoodie') {
      for (let k = 0; k < S.sleeveStripes; k++) { const st = rbox(aw + 0.012, 0.034, ad + 0.012, P.trim, 0.016); st.position.y = -ah * (0.28 + k * 0.14) + 0.05; arm.add(st); }
      const cuff = rbox(aw + 0.006, 0.06, ad + 0.006, shade(topC, 0.88), 0.03); cuff.position.y = -ah + 0.07; arm.add(cuff);
    }
    root.add(arm);
  }

  const head = new THREE.Group(); head.name = 'head';
  head.position.y = torsoY + th / 2 + hh / 2 + S.neck;
  root.add(head);
  const neck = cyl(S.neckWidth, S.neck + 0.16, skin, 0.5, 24); neck.position.set(0, torsoY + th / 2 + S.neck / 2 - 0.02, -0.02); neck.name = 'neck'; root.add(neck);
  head.add(rbox(hw, hh, hd, skin, S.headRound, 0.5));
  const fz = hd / 2 + 0.003;
  for (const sx of [-1, 1]) {
    const eye = rbox(S.eyeW, S.eyeH, 0.025, P.eye, S.eyeW / 2.05, 0.3); eye.position.set(sx * S.eyeGap, S.eyeY, fz - 0.008); head.add(eye);
    const brow = rbox(S.browW, S.browH, 0.035, P.brow, S.browH / 2.05, 0.5); brow.position.set(sx * (S.eyeGap + 0.01), S.eyeY + S.browY + S.eyeH / 2, fz - 0.004); head.add(brow);
  }

  // --- LAYER: outfit ---
  if (look.topStyle === 'hoodie') {
    const hood = shade(topC, 0.92);
    // hood bunched on the back + collar edges forming a V in front
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.062, 16, 40), mat(hood)); collar.castShadow = true;
    collar.rotation.x = Math.PI / 2 - 0.18; collar.scale.set(1.15, 1, 0.8); collar.position.set(0, torsoY + th / 2 - S.collarDrop, -0.04); root.add(collar);
    const back = rbox(tw * 0.68, 0.3, 0.18, hood, 0.12); back.position.set(0, torsoY + th / 2 - 0.08, -td / 2 - 0.02); back.rotation.x = 0.18; root.add(back);
    const v = rbox(0.11, 0.11, 0.02, shade(topC, 0.72), 0.03); v.position.set(0, torsoY + th / 2 - 0.04, td / 2 + 0.002); v.rotation.z = Math.PI / 4; root.add(v);
    for (const sx of [-1, 1]) {
      const cord = cyl(0.016, 0.2, P.trim, 0.4, 10); cord.position.set(sx * 0.07, torsoY + th / 2 - 0.15, td / 2 + 0.02); root.add(cord);
      const tip = cyl(0.026, 0.05, P.trim, 0.4, 12); tip.position.set(sx * 0.07, torsoY + th / 2 - 0.26, td / 2 + 0.02); root.add(tip);
    }
    const pocket = rbox(tw * 0.56, th * 0.3, 0.03, shade(topC, 0.9), 0.05); pocket.position.set(0, torsoY - th * 0.2, td / 2 + 0.005); root.add(pocket);
    const hem = rbox(tw + 0.008, 0.07, td + 0.008, shade(topC, 0.9), 0.035); hem.position.y = torsoY - th / 2 + 0.035; root.add(hem);
  } else {
    const collar = rbox(0.3, 0.04, 0.05, shade(topC, 0.85), 0.02); collar.position.set(0, torsoY + th / 2 - 0.02, td / 2 - 0.02); root.add(collar);
  }

  // --- LAYER: hair ---
  const top = hh / 2;
  if (look.hairStyle === 'curls') {
    const cap = rbox(hw + 0.04, hh * 0.5, hd + 0.04, hairC, 0.2); cap.position.set(0, top - hh * 0.18, -0.03); head.add(cap);
    for (let i = 0; i < S.curlCount; i++) {
      const u = rnd(i), v = rnd(i + 40);
      const a = u * Math.PI * 2, p = Math.pow(v, 0.8) * S.hairCover;     // spread over the top and down the back/sides
      let x = Math.cos(a) * Math.sin(p) * hw * 0.5, z = Math.sin(a) * Math.sin(p) * hd * 0.5 - 0.04, y = top + 0.04 + Math.cos(p) * 0.12;
      if (z > hd * 0.2 && y < top + 0.02) { z = hd * 0.2; }               // keep the face clear
      const r = S.curlSize * (1 - S.curlJitter / 2 + rnd(i + 9) * S.curlJitter);
      const c = ball(r, hairC, 0.55); c.position.set(x, y, z); head.add(c);
    }
    for (let i = 0; i < S.fringe; i++) {                                 // curls falling onto the forehead
      const t = S.fringe === 1 ? 0.5 : i / (S.fringe - 1);
      const c = ball(S.curlSize * (i % 2 ? 0.9 : 1.05), hairC, 0.55); c.position.set((t - 0.5) * hw * 0.7, top - 0.02 + (i % 2) * 0.05, hd / 2 - 0.12); head.add(c);
    }
    const crown = ball(S.curlSize * 1.25, hairC, 0.55); crown.position.set(0, top + 0.17, 0.0); head.add(crown);
    for (let i = 0; i < S.backCurls; i++) {                               // the mop covers the back of the head
      const row = i % 2, a = Math.PI * (0.12 + 0.76 * (Math.floor(i / 2) / Math.max(1, Math.ceil(S.backCurls / 2) - 1)));
      const r = S.curlSize * (0.95 + rnd(i + 70) * 0.2);
      const y = top - 0.12 - row * 0.24;
      const c = ball(r, hairC, 0.55); c.position.set(Math.cos(a) * hw * 0.46, y, -Math.sin(a) * hd * 0.42 - 0.04); head.add(c);
    }
  } else if (look.hairStyle === 'short' || look.hairStyle === 'swept' || look.hairStyle === 'buzz') {
    const thick = look.hairStyle === 'buzz' ? 0.04 : 0.1;
    const capH = look.hairStyle === 'buzz' ? hh * 0.3 : hh * 0.38;
    const cap = rbox(hw + thick, capH, hd + thick, hairC, S.headRound * 0.9, 0.6); cap.position.set(0, top - capH / 2 + thick, -thick * 0.3); head.add(cap);
    const back = rbox(hw + thick, hh * 0.5, 0.14, hairC, 0.1, 0.6); back.position.set(0, top - hh * 0.35, -hd / 2 - thick / 3); head.add(back);
    if (look.hairStyle === 'swept') { const sw2 = rbox(hw * 0.78, 0.16, 0.3, hairC, 0.08, 0.6); sw2.position.set(-0.08, top + 0.09, hd / 2 - 0.16); sw2.rotation.z = 0.16; head.add(sw2); }
    if (look.hairStyle === 'short') { for (let i = 0; i < 3; i++) { const t2 = rbox(0.2, 0.1, 0.16, hairC, 0.05, 0.6); t2.position.set(-0.18 + i * 0.18, top + 0.06, hd / 2 - 0.1); t2.rotation.x = -0.3; head.add(t2); } }
  }

  // --- LAYER: headphones ---
  if (look.headphones) {
    const hpX = hw / 2 + S.cupDepth / 2 - 0.01;
    const archH = top + (look.hairStyle === 'curls' ? 0.36 : look.hairStyle === 'bald' ? 0.06 : 0.16);
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, S.bandThick, 14, 40, Math.PI), mat(P.headphones, 0.35));
    band.scale.set(hpX, archH + 0.06, 1); band.position.set(0, -0.06, -0.02); band.castShadow = true; head.add(band);
    for (const sx of [-1, 1]) {
      const cup = cyl(S.cupSize, S.cupDepth, P.headphones, 0.35); cup.rotation.z = Math.PI / 2; cup.position.set(sx * hpX, -0.06, -0.02); head.add(cup);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(S.cupSize - 0.01, 0.035, 12, 32), mat(P.headphones, 0.35)); rim.rotation.y = Math.PI / 2;
      rim.position.set(sx * (hpX + S.cupDepth / 2), -0.06, -0.02); rim.castShadow = true; head.add(rim);
      const face = cyl(S.cupSize * 0.62, 0.02, P.pads, 0.45); face.rotation.z = Math.PI / 2; face.position.set(sx * (hpX + S.cupDepth / 2 + 0.005), -0.06, -0.02); head.add(face);
    }
  }
  root.userData.height = head.position.y + hh / 2 + 0.3;
  return root;
}

export function disposeCharacter(root) {
  root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
}
