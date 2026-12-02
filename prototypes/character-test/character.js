// "Toy trader" character: a polish pass on the Producers blocky crew.
// Chibi proportions, rounded (beveled) blocks, chunky curls, hoodie + headphones.
// Everything visual lives in STYLE / the look object so it's easy to tune.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/jsm/geometries/RoundedBoxGeometry.js';

export const STYLE = {
  headSize: [1.0, 0.92, 0.88],   // w, h, d  (head ≈ as big as the body = chibi)
  torso: [0.66, 0.58, 0.42],
  arm: [0.2, 0.5, 0.22],
  leg: [0.25, 0.36, 0.27],
  bevel: 0.09,                  // corner radius on every block (0 = old sharp cubes)
  bevelSegments: 4,
  curlCount: 34, curlSize: 0.2, hairPuff: 1.12,
  eye: { w: 0.085, h: 0.13, gap: 0.21, y: -0.02 },
  roughness: 0.78,
};

export const PALETTE = {
  skin: { ivory: '#efd0ae', porcelain: '#e7bd99', peach: '#dba77d', sand: '#ce936d', tan: '#bd805e', caramel: '#b17450', brown: '#a26a4c', umber: '#925b40', deep: '#936a52', ebony: '#805c46' },
  hair: { black: '#292623', espresso: '#51382b', chestnut: '#83513a', blonde: '#d9a74a', auburn: '#a95638', silver: '#a7a5a0' },
  top: { green: '#2f8f4e', navy: '#27406b', blue: '#3f7fc7', gold: '#e0ad3c', red: '#c4534a', purple: '#7d5fa8', cream: '#ece0c6', charcoal: '#3d434c' },
  pants: { navy: '#2c3e5c', brown: '#634737', grey: '#6f737a', black: '#2d3136', tan: '#ac885f' },
  shoes: '#f2efe8', sole: '#2b2f36', headphones: '#f4f4f2', cups: '#2b2f36', eye: '#2a211c', brow: '#3a2a20', cheek: '#ff9a8a',
};

const mats = new Map();
function mat(color, rough = STYLE.roughness) {
  const k = color + rough;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
  return mats.get(k);
}
function box(w, h, d, color, r = STYLE.bevel) {
  const g = new RoundedBoxGeometry(w, h, d, STYLE.bevelSegments, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const m = new THREE.Mesh(g, mat(color));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function ball(r, color, seg = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, seg), mat(color, 0.9));
  m.castShadow = true;
  return m;
}
const rnd = (i) => ((Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1 + 1) % 1;

// look: { skin, hair, hairStyle: curls|short|swept|bald, top, topStyle: hoodie|tee|suit, pants, headphones, glasses, cap }
export function makeCharacter(look = {}) {
  const L = { skin: 'peach', hair: 'espresso', hairStyle: 'curls', top: 'green', topStyle: 'hoodie', pants: 'navy', headphones: true, glasses: false, cap: false, ...look };
  const P = PALETTE, S = STYLE;
  const skin = P.skin[L.skin] || L.skin, hairC = P.hair[L.hair] || L.hair, topC = P.top[L.top] || L.top, pantsC = P.pants[L.pants] || L.pants;
  const root = new THREE.Group();
  const [tw, th, td] = S.torso, [hw, hh, hd] = S.headSize, [aw, ah, ad] = S.arm, [lw, lh, ld] = S.leg;

  // legs + shoes
  const hipY = 0.12 + lh;
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.name = sx < 0 ? 'leg_l' : 'leg_r';
    leg.position.set(sx * (tw / 2 - lw / 2 - 0.02), hipY, 0);
    const l = box(lw, lh, ld, pantsC, 0.07); l.position.y = -lh / 2; leg.add(l);
    const shoe = box(lw + 0.04, 0.13, ld + 0.12, P.shoes, 0.06); shoe.position.set(0, -lh - 0.02, 0.05); leg.add(shoe);
    const sole = box(lw + 0.05, 0.04, ld + 0.13, P.sole, 0.02); sole.position.set(0, -lh - 0.08, 0.05); leg.add(sole);
    root.add(leg);
  }
  // torso (hoodie / tee / suit)
  const torso = box(tw, th, td, topC); torso.position.y = hipY + th / 2 - 0.02; torso.name = 'torso'; root.add(torso);
  const chestY = torso.position.y;
  if (L.topStyle === 'hoodie') {
    const pocket = box(tw * 0.62, th * 0.28, 0.05, new THREE.Color(topC).multiplyScalar(0.85).getStyle(), 0.03);
    pocket.position.set(0, chestY - th * 0.22, td / 2 + 0.005); root.add(pocket);
    for (const sx of [-1, 1]) { const s = box(0.025, 0.2, 0.025, '#ffffff', 0.012); s.position.set(sx * 0.07, chestY + th * 0.18, td / 2 + 0.02); root.add(s); }
    const hood = box(tw * 0.92, 0.2, td * 0.75, new THREE.Color(topC).multiplyScalar(0.9).getStyle(), 0.09);
    hood.position.set(0, chestY + th / 2 + 0.02, -td * 0.22); root.add(hood);
  } else if (L.topStyle === 'suit') {
    const shirt = box(tw * 0.3, th * 0.7, 0.04, '#f4f1ea', 0.02); shirt.position.set(0, chestY + th * 0.12, td / 2 + 0.005); root.add(shirt);
    const tie = box(0.07, th * 0.55, 0.03, '#c4534a', 0.015); tie.position.set(0, chestY + th * 0.05, td / 2 + 0.03); root.add(tie);
  }
  // arms (shoulder pivots so they can animate)
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = sx < 0 ? 'arm_l' : 'arm_r';
    arm.position.set(sx * (tw / 2 + aw / 2 + 0.005), chestY + th / 2 - 0.08, 0);
    const a = box(aw, ah, ad, topC, 0.08); a.position.y = -ah / 2 + 0.04; arm.add(a);
    if (L.topStyle === 'hoodie') { const st = box(aw + 0.01, 0.05, ad + 0.01, '#ffffff', 0.02); st.position.y = -ah * 0.45; arm.add(st); }
    const hand = box(aw * 0.95, 0.15, ad * 0.95, skin, 0.07); hand.position.y = -ah - 0.02; arm.add(hand);
    root.add(arm);
  }
  // head
  const head = new THREE.Group(); head.name = 'head';
  head.position.y = chestY + th / 2 + hh / 2 + 0.04;
  root.add(head);
  const skull = box(hw, hh, hd, skin, 0.16); head.add(skull);
  for (const sx of [-1, 1]) { const ear = box(0.1, 0.18, 0.12, skin, 0.05); ear.position.set(sx * (hw / 2 + 0.02), -0.04, 0); head.add(ear); }
  const fz = hd / 2 + 0.004;
  const E = S.eye;
  for (const sx of [-1, 1]) {
    const eye = box(E.w, E.h, 0.03, P.eye, E.w / 2.2); eye.position.set(sx * E.gap, E.y, fz); head.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    shine.position.set(sx * E.gap + 0.018, E.y + 0.035, fz + 0.02); head.add(shine);
    const brow = box(0.12, 0.03, 0.03, P.brow, 0.012); brow.position.set(sx * E.gap, E.y + 0.12, fz); brow.rotation.z = sx * -0.08; head.add(brow);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: P.cheek, transparent: true, opacity: 0.35 }));
    cheek.position.set(sx * (E.gap + 0.08), E.y - 0.12, fz + 0.002); head.add(cheek);
  }
  const nose = box(0.09, 0.08, 0.06, new THREE.Color(skin).multiplyScalar(0.94).getStyle(), 0.03); nose.position.set(0, E.y - 0.1, fz + 0.02); head.add(nose);
  const mouth = box(0.11, 0.025, 0.02, '#7a3b2e', 0.01); mouth.position.set(0, E.y - 0.21, fz); head.add(mouth);

  // hair
  const top = hh / 2;
  if (L.hairStyle === 'curls') {
    const hairBase = box(hw + 0.06, hh * 0.42, hd + 0.06, hairC, 0.14); hairBase.position.set(0, top - hh * 0.12, -0.02); head.add(hairBase);
    for (let i = 0; i < S.curlCount; i++) {
      const u = rnd(i), v = rnd(i + 50);
      const th2 = u * Math.PI * 2, ph = v * 1.25;               // cap of an ellipsoid
      const x = Math.cos(th2) * Math.sin(ph) * (hw / 2) * S.hairPuff;
      const z = Math.sin(th2) * Math.sin(ph) * (hd / 2) * S.hairPuff - 0.03;
      const y = top - 0.02 + Math.cos(ph) * 0.2;
      if (z > hd / 2 - 0.05 && y < top + 0.02) continue;      // keep the forehead clear
      if (L.cap && y > top - 0.05) continue;                    // a cap flattens the top
      const c = ball(S.curlSize * (0.8 + rnd(i + 9) * 0.45), hairC); c.position.set(x, y, z); head.add(c);
    }
    if (!L.cap) for (let i = 0; i < 6; i++) { const c = ball(S.curlSize * 0.75, hairC); c.position.set(-hw * 0.38 + i * hw * 0.15, top + 0.0, hd / 2 - 0.02); head.add(c); }   // fringe
  } else if (L.hairStyle === 'short' || L.hairStyle === 'swept') {
    const cap = box(hw + 0.05, hh * 0.32, hd + 0.05, hairC, 0.12); cap.position.set(0, top - hh * 0.06, -0.01); head.add(cap);
    if (L.hairStyle === 'swept') { const sw = box(hw * 0.7, 0.14, 0.2, hairC, 0.06); sw.position.set(-0.12, top + 0.06, hd / 2 - 0.08); sw.rotation.z = 0.15; head.add(sw); }
    const back = box(hw + 0.05, hh * 0.55, 0.12, hairC, 0.05); back.position.set(0, top - hh * 0.35, -hd / 2 - 0.02); head.add(back);
  }
  if (L.cap) {
    const c = box(hw + 0.1, 0.26, hd + 0.1, P.top.navy, 0.12); c.position.set(0, top + 0.08, 0); head.add(c);
    const brim = box(hw * 0.75, 0.05, 0.34, P.top.navy, 0.02); brim.position.set(0, top - 0.03, hd / 2 + 0.16); head.add(brim);
  }
  if (L.glasses) {
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 8, 4), mat('#2b2f36')); f.rotation.z = Math.PI / 4; f.position.set(sx * E.gap, E.y, fz + 0.03); head.add(f); }
  }
  // headphones: band over the hair + chunky cups
  if (L.headphones) {
    const hpR = (hw / 2 + 0.1);                          // where the cups sit
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 36, Math.PI), mat(P.headphones, 0.5));
    band.scale.set(hpR, top + (L.hairStyle === 'curls' ? 0.5 : 0.2) + 0.04, 1);   // arch over the hair
    band.position.set(0, -0.04, -0.02); band.castShadow = true; head.add(band);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.13, 24), mat(P.headphones, 0.45));
      cup.rotation.z = Math.PI / 2; cup.position.set(sx * (hw / 2 + 0.1), -0.04, -0.02); cup.castShadow = true; head.add(cup);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24), mat(P.cups, 0.6));
      pad.rotation.z = Math.PI / 2; pad.position.set(sx * (hw / 2 + 0.17), -0.04, -0.02); head.add(pad);
    }
  }
  return root;
}

// The original Producers proportions (sharp cubes, small head) for a before/after
export function makeOriginal(look = {}) {
  const old = { ...STYLE };
  Object.assign(STYLE, { headSize: [0.72, 0.68, 0.66], torso: [0.66, 0.66, 0.4], arm: [0.2, 0.62, 0.22], leg: [0.25, 0.55, 0.27], bevel: 0.015, curlSize: 0.12, hairPuff: 1.0, eye: { w: 0.06, h: 0.09, gap: 0.15, y: 0.0 } });
  const c = makeCharacter({ headphones: false, ...look });
  Object.assign(STYLE, old);
  return c;
}
