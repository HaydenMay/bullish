// Toy trader character, built from code (no model file).
// A BASE BODY (head, torso, arms, hands, legs, shoes) + LAYERS on top (hair, outfit, headphones...).
// Every shape size and color comes from STYLE / PALETTE / the look object, so it's all tunable.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from './lib/jsm/utils/BufferGeometryUtils.js';
import { addFace, FACE, EYE_STYLES, EYE_NAMES, EXPRESSIONS, EXPRESSION_NAMES, setExpression } from './face.js';
export { FACE, EYE_STYLES, EYE_NAMES, EXPRESSIONS, EXPRESSION_NAMES, setExpression };

// Proportions and shape knobs. Sizes are in "toy units" (the character is ~2.3 tall).
export const STYLE = {
  head: [0.8, 0.74, 0.72], headRound: 0.22,      // w, h, d (headRound only used by old hair bits)
  // head shape. exponents: 2 = round, 4+ = boxy. The top stays boxy (hair is sculpted to it);
  // only the jaw below the blend band changes.
  headTop: 4.2, headJaw: 4.0, headBlend: [-0.75, -0.05],  // blend band (−1 chin … 1 crown)
  jawTaper: 1, chinFlat: 1,                               // jaw narrowing (1 = none); chin rounding (1 = none)
  chinDrop: 0.22,                                         // stretch the lower face down (0 = original); top stays put
  torso: [0.84, 0.74, 0.52], torsoRound: 0.16,
  arm: [0.24, 0.58, 0.26], armRound: 0.11,
  hand: [0.28, 0.25, 0.28],
  thumbIn: 0.045, thumbBack: 0.02, thumbTurn: 0.35,   // thumb: distance in from the hand's inner edge, back from its front, angle
  leg: [0.33, 0.46, 0.35], legGap: 0.06,
  shoe: [0.4, 0.2, 0.5],
  shoulderDrop: 0.0,           // arm hinge depth below the top of the torso (0 = hinges at the shoulder top; less sleeve stretch)
  neck: 0.1, neckWidth: 0.15, collarDrop: 0.05,   // visible neck; how far the hood collar sits below it
  sleeveStripes: 0,             // white stripes on hoodie sleeves (0 = plain, like the concept)
  // face (drawn on — see face.js; these set eye/brow size and placement)
  eyeW: 0.085, eyeH: 0.17, eyeGap: 0.15, eyeY: -0.08,
  browW: 0.14, browH: 0.065, browY: 0.065,
  // hair
  curlCount: 22, curlSize: 0.19, curlJitter: 0.25, hairCover: 1.35, fringe: 4, backCurls: 14,
  ears: true, earSize: 0.23, earY: -0.1, earBack: -0.03, earFlare: 0.5, earOut: 0.03,  // ears: size, height, front/back, tilt
  hairline: 0.2,               // how low the hair comes on the forehead (head-local y)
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
  hairStyle: ['curls', 'wavy', 'spiked', 'afro', 'swoop', 'textured', 'buzz', 'bald'],
  topStyle: ['hoodie', 'sweatshirt', 'buttonup', 'quarterzip', 'suit', 'tee'],
  eyes: EYE_STYLES,
};

export const HAIR_NAMES = { curls: 'Curly mop', wavy: 'Short wavy', spiked: 'Spiked', afro: 'Afro', swoop: 'Side part', textured: 'Curly top', buzz: 'Buzz', bald: 'Bald' };

export const DEFAULT_LOOK = { skin: 'peach', hair: 'brown', hairStyle: 'curls', top: 'green', topStyle: 'hoodie', pants: 'navy', headphones: false, eyes: 'bar', mood: 'neutral' };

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
// ---------- head shape ----------
const HEAD_REF = [0.8, 0.74, 0.72];   // head size the hair fits were measured against
function headExp(dy) { const [a, b] = STYLE.headBlend; const t = Math.min(1, Math.max(0, (dy - a) / (b - a))); const k = t * t * (3 - 2 * t); return STYLE.headJaw + (STYLE.headTop - STYLE.headJaw) * k; }
function taperAt(qy) { return 1 - (1 - STYLE.jawTaper) * Math.max(0, -qy); }
// head-local point on the surface along a unit direction (before scaling by half sizes)
function headUnit(dx, dy, dz, out) {
  const n = headExp(dy);
  const k = 1 / Math.pow(Math.abs(dx) ** n + Math.abs(dy) ** n + Math.abs(dz) ** n, 1 / n);
  let x = dx * k, y = dy * k, z = dz * k;
  if (y < 0) y *= STYLE.chinFlat + (1 - STYLE.chinFlat) * (1 - Math.abs(dy));   // flatten the chin a bit
  const t = taperAt(y); x *= t; z *= 0.5 + 0.5 * t;
  return out.set(x, y, z);
}
const headGeoCache = new Map();
function headGeometry(hw, hh, hd) {
  const S = STYLE, key = JSON.stringify([hw, hh, hd, S.headTop, S.headJaw, S.headBlend, S.jawTaper, S.chinFlat, S.chinDrop]);
  if (headGeoCache.has(key)) return headGeoCache.get(key);
  let g = new THREE.SphereGeometry(1, 72, 54); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const pos = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize(); headUnit(v.x, v.y, v.z, o);
    pos.setXYZ(i, o.x * hw / 2, o.y * hh / 2 * (o.y < 0 ? 1 + S.chinDrop : 1), o.z * hd / 2);
  }
  g.computeVertexNormals(); headGeoCache.set(key, g);
  return g;
}
// ---------- buzz cut ----------
// hairline per direction: how far down the hair comes (unit head coords, −1 chin … 1 crown)
export const BUZZ = {
  thick: 0.022, fuzz: 0.25,          // cap thickness; random stubble variation (0 = smooth)
  front: 0.42, side: -0.1, back: -0.5, // hairline height at the forehead, above the ears, at the nape
  fade: 0.1,                          // soft fade at the hairline
  skinMix: 0.22, rough: 0.9,          // let some scalp tone through; matte
};
const buzzCache = new Map();
function buzzGeometry(hw, hh, hd) {
  const S = STYLE, key = JSON.stringify([hw, hh, hd, BUZZ, S.headTop, S.headJaw, S.headBlend, S.jawTaper, S.chinFlat, S.chinDrop]);
  if (buzzCache.has(key)) return buzzCache.get(key);
  let g = new THREE.SphereGeometry(1, 96, 72); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const pos = g.attributes.position, n = pos.count, dirs = new Float32Array(n * 3), v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).normalize(); dirs.set([v.x, v.y, v.z], i * 3); headUnit(v.x, v.y, v.z, o);
    pos.setXYZ(i, o.x * hw / 2, o.y * hh / 2 * (o.y < 0 ? 1 + S.chinDrop : 1), o.z * hd / 2);
  }
  g.computeVertexNormals();
  const nor = g.attributes.normal, w = new Float32Array(n);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) {
    const dz = dirs[i * 3 + 2], dy = dirs[i * 3 + 1];
    const thr = dz > 0 ? BUZZ.side + (BUZZ.front - BUZZ.side) * ss(0, 0.7, dz) : BUZZ.side + (BUZZ.back - BUZZ.side) * ss(0, 0.7, -dz);
    w[i] = ss(thr, thr + BUZZ.fade, dy);
    const h = Math.sin(i * 12.9898 + 78.233) * 43758.5453, r = h - Math.floor(h);
    const t = 0.002 + BUZZ.thick * w[i] * (1 - BUZZ.fuzz / 2 + BUZZ.fuzz * r);
    pos.setXYZ(i, pos.getX(i) + nor.getX(i) * t, pos.getY(i) + nor.getY(i) * t, pos.getZ(i) + nor.getZ(i) * t);
  }
  const idx = g.index.array, keep = [];
  for (let f = 0; f < idx.length; f += 3) if (w[idx[f]] > 0.5 || w[idx[f + 1]] > 0.5 || w[idx[f + 2]] > 0.5) keep.push(idx[f], idx[f + 1], idx[f + 2]);
  g.setIndex(keep); g.computeVertexNormals();
  // per-vertex alpha = hairline weight; alphaTest cuts a smooth hairline through the faces
  const col = new Float32Array(n * 4); for (let i = 0; i < n; i++) col.set([1, 1, 1, w[i]], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  buzzCache.set(key, g); return g;
}

// approx signed distance to the head (negative = inside), head-local
function headSDF(x, y, z, hx, hy, hz) {
  let qy = y / hy; if (qy < 0) qy /= 1 + STYLE.chinDrop; const t = taperAt(qy); const qx = x / (hx * t), qz = z / (hz * (0.5 + 0.5 * t));
  const len = Math.hypot(qx, qy, qz) || 1e-6, n = headExp(qy / len);
  const f = Math.pow(Math.abs(qx) ** n + Math.abs(qy) ** n + Math.abs(qz) ** n, 1 / n);
  return (f - 1) * Math.min(hx, hy, hz);
}
// x of the head's side surface at height y (head-local)
function headSideX(y, hw, hh) {
  const o = new THREE.Vector3(); let best = 0;
  for (let a = -1; a <= 1.0001; a += 0.02) { const d = new THREE.Vector3(1, a, 0).normalize(); headUnit(d.x, d.y, d.z, o); if (Math.abs(o.y * hh / 2 - y) < 0.03) best = Math.max(best, o.x * hw / 2); }
  return best || hw / 2;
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
  const sculpted = !!outfitSrc[look.topStyle], suitPants = sculpted && OUTFITS[look.topStyle].pants;
  const hipY = sh + lh;
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.name = sx < 0 ? 'leg_l' : 'leg_r';
    leg.position.set(sx * (lw / 2 + S.legGap / 2), hipY, 0);
    const l = rbox(lw, lh + 0.06, ld, suitPants ? topC : pantsC, 0.08); if (suitPants) l.visible = false; l.position.y = -lh / 2 + 0.03; leg.add(l);
    const shoe = rbox(sw, sh, sd, P.shoes, 0.08, 0.5); shoe.position.set(0, -lh - sh / 2 + 0.02, 0.06); leg.add(shoe);
    const toe = rbox(sw * 0.96, sh * 0.62, 0.16, P.shoes, 0.07, 0.5); toe.position.set(0, -lh - sh * 0.62 + 0.02, sd / 2 - 0.04); leg.add(toe);
    root.add(leg);
  }
  const torsoY = hipY + th / 2 - 0.03;
  const torso = rbox(tw, th, td, topC, S.torsoRound); torso.position.y = torsoY; torso.name = 'torso'; root.add(torso);
  const slim = sculpted ? 0.72 : 1;   // slimmer forearm block under sculpted sleeves
  if (sculpted) torso.visible = false;   // the sculpted top is the torso surface

  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = sx < 0 ? 'arm_l' : 'arm_r';
    arm.position.set(sx * (tw / 2 + aw / 2 - 0.02), torsoY + th / 2 - S.shoulderDrop, 0);
    arm.rotation.z = sx * 0.06;
    const ab = new THREE.Group(); ab.position.y = -(0.09 - S.shoulderDrop); arm.add(ab);   // arm parts sit the same; only the hinge moves
    const fa = sculpted ? { ...OUTFIT_DEF, ...OUTFITS[look.topStyle] }.forearm : 1;
    const a = rbox(aw, ah * fa, ad, sculpted ? skin : topC, S.armRound); a.position.y = -ah + 0.05 + ah * fa / 2; a.scale.set(slim, 1, slim); ab.add(a);   // under sculpted sleeves: skin forearm…
    const [qw, qh, qd] = S.hand;
    const hand = rbox(qw, qh, qd, skin, 0.1, 0.5); hand.position.y = -ah - qh / 2 + 0.1; ab.add(hand);
    const thumb = rbox(0.08, 0.12, 0.09, skin, 0.04, 0.5); thumb.position.set(-sx * (qw / 2 - S.thumbIn), -ah - 0.02, qd / 2 - S.thumbBack); thumb.rotation.y = -sx * S.thumbTurn; ab.add(thumb);   // on the front edge nearest the body
    if (look.topStyle === 'hoodie') {
      for (let k = 0; k < S.sleeveStripes; k++) { const st = rbox(aw + 0.012, 0.034, ad + 0.012, P.trim, 0.016); st.position.y = -ah * (0.28 + k * 0.14) + 0.05; ab.add(st); }
      const cuff = rbox(aw + 0.006, 0.06, ad + 0.006, shade(topC, 0.88), 0.03); cuff.position.y = -ah + 0.07; ab.add(cuff);
    }
    root.add(arm);
  }

  const head = new THREE.Group(); head.name = 'head'; head.userData.skin = skin;
  head.position.y = torsoY + th / 2 + hh / 2 * (1 + S.chinDrop) + S.neck;
  root.add(head);
  const neck = cyl(S.neckWidth, S.neck + 0.16, skin, 0.5, 24); neck.position.set(0, torsoY + th / 2 + S.neck / 2 - 0.02, -0.02); neck.name = 'neck'; root.add(neck);
  const headMesh = new THREE.Mesh(headGeometry(hw, hh, hd), mat(skin, 0.5)); headMesh.castShadow = headMesh.receiveShadow = true; headMesh.userData.shared = true; head.add(headMesh);
  if (S.ears) for (const sx of [-1, 1]) {
    // C-shaped ear: a flattened shell with a darker bowl on its outer face
    const e = S.earSize, ear = new THREE.Group();
    const shell = ball(1, skin, 0.5); shell.scale.set(e * 0.3, e * 0.55, e * 0.42); ear.add(shell);
    const bowl = ball(1, shade(skin, 0.84), 0.6); bowl.scale.set(e * 0.14, e * 0.38, e * 0.27); bowl.position.set(sx * e * 0.2, -e * 0.02, e * 0.04); ear.add(bowl);
    ear.position.set(sx * (headSideX(S.earY, hw, hh) + S.earOut), S.earY, S.earBack); ear.rotation.y = sx * S.earFlare; head.add(ear);
  }
  // face: drawn texture projected onto the head (see face.js)
  const browC = FACE.browFromHair && look.hairStyle !== 'bald' ? shade(hairC, FACE.browShade) : P.brow;
  addFace(head, headMesh, S, look, { eye: P.eye, brow: browC }, { hw, hh, hd });

  // --- LAYER: outfit ---
  if (sculpted) {
    const qh = S.hand[1];
    addOutfit(root, look.topStyle, { tw, th, td, torsoY, aw, ad, armBottom: -ah - qh + 0.1, armX: tw / 2 + aw / 2 - 0.02, armY: torsoY + th / 2 - S.shoulderDrop, armK: 0.09 - S.shoulderDrop, armRot: 0.06,
      lw, lh, ld, hipY, legX: lw / 2 + S.legGap / 2 }, { fabric: topC, trim: P.trim });
  } else if (look.topStyle === 'hoodie') {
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
    // crew neck: a soft ring around the neck
    const crew = new THREE.Mesh(new THREE.TorusGeometry(S.neckWidth + 0.035, 0.032, 12, 40), mat(shade(topC, 0.9), 0.6));
    crew.rotation.x = Math.PI / 2; crew.position.set(0, torsoY + th / 2 - 0.005, -0.02); crew.castShadow = true; root.add(crew);
  }

  // --- LAYER: hair ---
  buildHair(head, look.hairStyle, hairC, { hw, hh, hd });
  const top = hh / 2;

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
  root.userData.height = head.position.y + hh / 2 + 0.3;  // top of head unchanged by chinDrop
  return root;
}


// ---------- hair ----------
// Every style = a hidden base shell (so no scalp peeks through) + many soft clumps that hug the
// head's shape (this gives the sides real depth) + the style's signature pieces on top.
const LEGACY_HAIR = { short: 'wavy', swept: 'swoop' };

// Sculpted hair made in Tripo (hair cut out of the model by its magenta color, see docs).
// Two ways to fit it onto our head:
//   fit 'direct' — the hair was sculpted on OUR head (bald-base renders): p = (p - center) * scale + lift
//   fit 'wrap'   — sculpted on some other round head: each vertex is re-placed from that ellipsoid
//                  (center + radii) onto our rounded box along the same direction, keeping its thickness.
// Either way, any vertex closer than `gap` to the skin gets pushed out, so nothing sinks into the head,
// and the shell's open edges get pulled down to `tuck` off the skin (at most `tuckMax`) so no edge floats.
//   squeeze/squeezeFront (wrap only): pull hair up toward the crown, extra at the fringe
// ---------- sculpted outfits ----------
// Each outfit is ONE continuous piece (fabric + white trim) cut from a magenta Tripo model, plus a JSON
// of landmarks from that model (torso box, sleeve boxes, pant-leg boxes). Every vertex is mapped onto
// OUR body by blending a torso mapping and an arm/leg mapping, then skinned to bones that ride on the
// body's arm/leg groups — so sleeves swing with the arms and there are no seams.
//   pad: [x, y, z] torso size vs the body block   armPad / legPad: [x, z]   armTop: sleeve start above the arm pivot
//   blend: shoulder blend width (× the landmark's)   forearm: share of the arm kept as a skin block under sleeves
export const TOP_NAMES = { hoodie: 'Hoodie', sweatshirt: 'Sweatshirt', buttonup: 'Button-up', quarterzip: 'Quarter-zip', suit: 'Suit', tee: 'T-shirt' };
const OUTFIT_DEF = { pad: [1.04, 1.0, 1.08], armPad: [1.14, 1.14], legPad: [1.12, 1.12], armTop: 0.12, blend: 0.7, forearm: 0.5 };
export const OUTFITS = {
  hoodie: { url: './assets/clothes/top_hoodie' },
  sweatshirt: { url: './assets/clothes/top_sweatshirt' },
  buttonup: { url: './assets/clothes/top_buttonup' },
  quarterzip: { url: './assets/clothes/top_quarterzip' },
  suit: { url: './assets/clothes/top_suit', pants: true },   // includes pant legs (colored like the jacket)
};
const outfitSrc = {}, outfitFit = new Map();
async function loadOutfits(GLTFLoader) {
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(OUTFITS).map(async ([k, cfg]) => {
    try {
      const [g, L] = await Promise.all([loader.loadAsync(cfg.url + '.glb'), fetch(cfg.url + '.json').then((r) => r.json())]);
      const parts = {}; g.scene.traverse((o) => { if (o.isMesh) { o.geometry.deleteAttribute('color'); parts[o.name] = o.geometry; } });
      outfitSrc[k] = { parts, L };
    } catch (e) { console.warn('outfit failed', k, e); }
  }));
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// bones: 0 torso, 1 arm_l, 2 arm_r, 3 leg_l, 4 leg_r
function fitOutfit(style, name, D) {
  const cfg = { ...OUTFIT_DEF, ...OUTFITS[style] }, key = style + name + JSON.stringify([cfg, D]);
  if (outfitFit.has(key)) return outfitFit.get(key);
  const { L } = outfitSrc[style], geo = outfitSrc[style].parts[name].clone(), pos = geo.attributes.position, n = pos.count;
  const T = L.torso, bl = L.blend * cfg.blend, legB = 0.012 * L.H;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new THREE.Vector3(), a = new THREE.Vector3();
  const armM = { arm_l: new THREE.Matrix4(), arm_r: new THREE.Matrix4() };
  for (const [side, sx] of [['arm_l', -1], ['arm_r', 1]]) armM[side].makeRotationZ(sx * D.armRot).setPosition(sx * D.armX, D.armY, 0);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), dx = x - L.cx, sx = dx < 0 ? -1 : 1;
    // torso mapping
    v.set((x - T.cx) / T.hx * D.tw / 2 * cfg.pad[0], D.torsoY - D.th / 2 + (y - T.y0) / (T.y1 - T.y0) * D.th * cfg.pad[1], (z - T.cz) / T.hz * D.td / 2 * cfg.pad[2]);
    let wLeg = 0, wArm = smooth(L.xb - bl, L.xb + bl, Math.abs(dx));
    if (cfg.pants && L.hem != null) wLeg = 1 - smooth(L.hem - legB, L.hem + legB, y);
    wArm *= 1 - wLeg;
    if (wArm > 0) {   // sleeve mapping (arm-local, then into body space at rest)
      const A = L[sx < 0 ? 'arm_l' : 'arm_r'];
      a.set((x - A.cx) / A.hx * D.aw / 2 * cfg.armPad[0], cfg.armTop + (y - A.y0) / (A.y0 - A.y1) * (cfg.armTop - D.armBottom), (z - A.cz) / A.hz * D.ad / 2 * cfg.armPad[1]); a.y -= D.armK; a.applyMatrix4(armM[sx < 0 ? 'arm_l' : 'arm_r']);
      v.lerp(a, wArm);
    }
    if (wLeg > 0) {   // pant-leg mapping
      const G = L[sx < 0 ? 'leg_l' : 'leg_r'];
      a.set(sx * D.legX + (x - G.cx) / G.hx * D.lw / 2 * cfg.legPad[0], D.hipY + 0.06 + (y - G.y0) / (G.y0 - G.y1) * (0.06 + D.lh), (z - G.cz) / G.hz * D.ld / 2 * cfg.legPad[1]);
      v.lerp(a, wLeg / (wLeg + (1 - wLeg - wArm) + 1e-6) * 1);
    }
    pos.setXYZ(i, v.x, v.y, v.z);
    si.set([0, sx < 0 ? 1 : 2, sx < 0 ? 3 : 4, 0], i * 4); sw.set([Math.max(0, 1 - wArm - wLeg), wArm, wLeg, 0], i * 4);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  outfitFit.set(key, geo); return geo;
}
function outfitMat(color, rough) { const m = mat(color, rough).clone(); m.side = THREE.DoubleSide; return m; }
function addOutfit(root, style, D, colors) {
  const bones = [root, root.getObjectByName('arm_l'), root.getObjectByName('arm_r'), root.getObjectByName('leg_l'), root.getObjectByName('leg_r')]
    .map((parent) => { const b = new THREE.Bone(); parent.add(b); return b; });
  const skel = new THREE.Skeleton(bones);
  root.updateMatrixWorld(true);
  for (const name of Object.keys(outfitSrc[style].parts)) {
    const m = new THREE.SkinnedMesh(fitOutfit(style, name, D), name === 'trim' ? outfitMat(colors.trim, 0.4) : outfitMat(colors.fabric, 0.62));
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.shared = true;
    root.add(m); m.updateMatrixWorld(true); m.bind(skel);
  }
}

export const HAIR_MODELS = {
  wavy: { url: './assets/hair_wavy.glb', fit: 'direct', center: [0, 0.6913, 0.0406], scale: [2.2, 1.95, 2.15],
          lift: [0, 0, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
  // curly mop: headshot concept, fit by head width (face features sit differently there)
  curls: { url: './assets/hair_curls.glb', fit: 'direct', center: [0, 0.4756, 0.0925], scale: [1.64, 1.64, 1.64],
          lift: [0, -0.035, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
  spiked: { url: './assets/hair_spiked.glb', fit: 'direct', center: [0, 0.5574, 0.0533], scale: [1.692, 1.499, 1.653],
          lift: [0, 0, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
  afro: { url: './assets/hair_afro.glb', fit: 'direct', center: [0, 0.5412, 0.0558], scale: [1.742, 1.544, 1.702],
          lift: [0, 0, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
  swoop: { url: './assets/hair_swoop.glb', fit: 'direct', center: [0, 0.5448, 0.0402], scale: [1.683, 1.492, 1.645],
          lift: [0, 0, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
  textured: { url: './assets/hair_textured.glb', fit: 'direct', center: [0, 0.5428, 0.0577], scale: [1.72, 1.524, 1.68],
          lift: [0, 0, 0], gap: 0.012, tuck: 0.004, tuckMax: 0.08 },
};
const modelSrc = {}, modelFit = {};
export async function loadHairModels(GLTFLoader) {
  await loadOutfits(GLTFLoader);   // (outfits load here too)
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(HAIR_MODELS).map(async ([k, cfg]) => {
    try {
      const g = (await loader.loadAsync(cfg.url)).scene;
      let geo = null; g.traverse((o) => { if (o.isMesh && !geo) geo = o.geometry; });
      if (geo) { geo.deleteAttribute('color'); modelSrc[k] = geo; }
    } catch (e) { console.warn('hair model failed', k, e); }
  }));
}
function fitHair(style, d) {
  const cfg = HAIR_MODELS[style], S = STYLE, key = style + JSON.stringify([cfg, d, S.headTop, S.headJaw, S.headBlend, S.jawTaper, S.chinFlat, S.chinDrop]);
  if (modelFit[key]) return modelFit[key];
  const geo = modelSrc[style].clone(), pos = geo.attributes.position;
  const hx = d.hw / 2, hy = d.hh / 2, hz = d.hd / 2, rr = 0, lift = cfg.lift || [0, 0, 0];
  const fx = d.hw / HEAD_REF[0], fy = d.hh / HEAD_REF[1], fz = d.hd / HEAD_REF[2];   // follow the head size
  const v = new THREE.Vector3();
  // open edges of the hair shell: ring 1 = boundary verts, ring 2 = their neighbours (for a smooth tuck)
  const ring = new Uint8Array(pos.count);
  if (geo.index && cfg.tuck != null) {
    const idx = geo.index.array, edges = new Map();
    const key = (a, b) => (a < b ? a * pos.count + b : b * pos.count + a);
    for (let f = 0; f < idx.length; f += 3) for (let k = 0; k < 3; k++) { const e = key(idx[f + k], idx[f + (k + 1) % 3]); edges.set(e, (edges.get(e) || 0) + 1); }
    for (const [e, c] of edges) if (c === 1) { ring[Math.floor(e / pos.count)] = 1; ring[e % pos.count] = 1; }
    for (let f = 0; f < idx.length; f += 3) {
      const a = idx[f], b = idx[f + 1], c = idx[f + 2];
      if (ring[a] === 1 || ring[b] === 1 || ring[c] === 1) for (const x of [a, b, c]) if (!ring[x]) ring[x] = 2;
    }
  }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (cfg.fit === 'wrap') {
      const n = cfg.boxiness, half = [hx * cfg.puff[0], hy * cfg.puff[1], hz * cfg.puff[2]];
      const q = [(v.x - cfg.center[0]) / cfg.radii[0], (v.y - cfg.center[1]) / cfg.radii[1], (v.z - cfg.center[2]) / cfg.radii[2]];
      const r = Math.hypot(...q) || 1e-6;
      let dx = q[0] / r, dy = q[1] / r, dz = q[2] / r;
      const phi = Math.acos(Math.max(-1, Math.min(1, dy))), az = Math.atan2(dz, dx);
      const p2 = phi * (cfg.squeeze - cfg.squeezeFront * Math.max(0, dz)); dy = Math.cos(p2); dx = Math.cos(az) * Math.sin(p2); dz = Math.sin(az) * Math.sin(p2);
      const k = 1 / Math.pow(Math.abs(dx) ** n + Math.abs(dy) ** n + Math.abs(dz) ** n, 1 / n), t = Math.max(r - 1, 0) * cfg.thick;
      v.set((dx * k + dx * t) * half[0], (dy * k + dy * t) * half[1], (dz * k + dz * t) * half[2]);
    } else {
      v.set((v.x - cfg.center[0]) * cfg.scale[0] * fx, (v.y - cfg.center[1]) * cfg.scale[1] * fy, (v.z - cfg.center[2]) * cfg.scale[2] * fz);
    }
    v.x += lift[0]; v.y += lift[1]; v.z += lift[2];
    // push out of the skin; tuck open edges down onto it
    const sd = headSDF(v.x, v.y, v.z, hx, hy, hz, rr);
    const want = ring[i] === 1 ? cfg.tuck : ring[i] === 2 ? (cfg.tuck + sd) / 2 : null;
    if (want != null && sd > want) {
      const e = 0.002, nx = headSDF(v.x + e, v.y, v.z, hx, hy, hz, rr) - headSDF(v.x - e, v.y, v.z, hx, hy, hz, rr),
        ny = headSDF(v.x, v.y + e, v.z, hx, hy, hz, rr) - headSDF(v.x, v.y - e, v.z, hx, hy, hz, rr),
        nz = headSDF(v.x, v.y, v.z + e, hx, hy, hz, rr) - headSDF(v.x, v.y, v.z - e, hx, hy, hz, rr);
      const nl = Math.hypot(nx, ny, nz) || 1, pull = Math.min(sd - want, cfg.tuckMax);
      v.x -= nx / nl * pull; v.y -= ny / nl * pull; v.z -= nz / nl * pull;
    } else if (sd < cfg.gap) {
      const e = 0.002, nx = headSDF(v.x + e, v.y, v.z, hx, hy, hz, rr) - headSDF(v.x - e, v.y, v.z, hx, hy, hz, rr),
        ny = headSDF(v.x, v.y + e, v.z, hx, hy, hz, rr) - headSDF(v.x, v.y - e, v.z, hx, hy, hz, rr),
        nz = headSDF(v.x, v.y, v.z + e, hx, hy, hz, rr) - headSDF(v.x, v.y, v.z - e, hx, hy, hz, rr);
      const nl = Math.hypot(nx, ny, nz) || 1, push = cfg.gap - sd;
      v.x += nx / nl * push; v.y += ny / nl * push; v.z += nz / nl * push;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  return (modelFit[key] = geo);
}
function modelHair(head, style, color, d) {
  if (!modelSrc[style]) return false;
  const hm = mat(color, 0.5).clone(); hm.side = THREE.DoubleSide;   // the cut edge shows the inside of the shell
  const m = new THREE.Mesh(fitHair(style, d), hm); m.castShadow = true; m.receiveShadow = true;
  m.userData.shared = true;
  head.add(m);
  return true;
}

function hairBall(r, color, sx = 1, sy = 1, sz = 1) {
  const m = ball(r, color, 0.55); m.scale.set(sx, sy, sz); return m;
}

// a point on a rounded-box-ish shell around the head. u: around (0..1), v: from top (0) to bottom (1)
function shellPoint(u, v, d, out) {
  const th = u * Math.PI * 2, ph = v * Math.PI;
  const sq = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
  const e = 0.55;                                   // < 1 pushes the ellipsoid toward the head's boxy shape
  return new THREE.Vector3(
    sq(Math.sin(ph), e) * sq(Math.cos(th), e) * (d.hw / 2 + out),
    sq(Math.cos(ph), e) * (d.hh / 2 + out) + 0.02,
    sq(Math.sin(ph), e) * sq(Math.sin(th), e) * (d.hd / 2 + out) - 0.02,
  );
}

// should hair grow here? keeps the face, the ears and the neck clear
function onScalp(p, d, o = {}) {
  const hairline = o.hairline ?? STYLE.hairline;
  const sideBottom = o.sideBottom ?? 0.02, backBottom = o.backBottom ?? -0.2;
  if (p.z > d.hd * 0.12 && p.y < hairline) return false;                    // forehead / face
  const side = Math.abs(p.x) > d.hw * 0.3;
  const bottom = side ? sideBottom : (p.z < 0 ? backBottom : sideBottom);
  return p.y > bottom;
}

// clumps: n soft balls spread over the scalp
function clumps(head, d, color, { n, r, out, jitter = 0.3, squash = 0.85, seed = 0, ...region }) {
  let placed = 0;
  for (let i = 0; placed < n && i < n * 6; i++) {
    const p = shellPoint(rnd(i * 3 + seed), Math.pow(rnd(i * 7 + seed + 1), 0.85) * (region.vMax ?? 0.62), d, out);
    if (!onScalp(p, d, region)) continue;
    const rr = r * (1 - jitter / 2 + rnd(i + seed + 5) * jitter);
    const b = hairBall(rr, color, 1, squash, 1); b.position.copy(p); head.add(b);
    placed++;
  }
}

function baseShell(head, d, color, { capDrop = 0.42, back = true } = {}) {
  const top = d.hh / 2;
  const cap = rbox(d.hw + 0.03, d.hh * capDrop, d.hd + 0.03, color, 0.2, 0.6); cap.position.set(0, top - d.hh * capDrop / 2 + 0.03, -0.015); head.add(cap);
  if (back) { const b = rbox(d.hw + 0.02, d.hh * 0.62, 0.12, color, 0.08, 0.6); b.position.set(0, top - d.hh * 0.38, -d.hd / 2 + 0.03); head.add(b); }
}

// a smooth tube along a curve whose thickness follows radiusAt(t); flatY squashes it into a ribbon
function hairTube(curve, radiusAt, color, { seg = 48, radial = 18, flatY = 0.75 } = {}) {
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), r = radiusAt(t);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c);
      v.multiplyScalar(r); v.y *= flatY;
      pos.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
    }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, 0.5)); m.castShadow = true; m.receiveShadow = true;
  const group = new THREE.Group(); group.add(m);
  for (const t of [0, 1]) { const r = radiusAt(t); if (r > 0.02) { const cap = hairBall(r, color, 1, flatY, 1); cap.position.copy(curve.getPointAt(t)); group.add(cap); } }
  return group;
}

// orient a mesh so its +Y axis points along dir
function aim(mesh, dir) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); }

function buildHair(head, styleIn, color, d) {
  const style = LEGACY_HAIR[styleIn] || styleIn;
  const top = d.hh / 2, S = STYLE;
  if (style === 'bald') return;
  if (HAIR_MODELS[style] && modelHair(head, style, color, d)) return;
  if (style === 'buzz') {
    // thin cap built from the head's own surface, so it hugs any head shape
    const c = new THREE.Color(color).lerp(new THREE.Color(head.userData.skin || '#f2ab74'), BUZZ.skinMix);
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: BUZZ.rough, vertexColors: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    const mesh = new THREE.Mesh(buzzGeometry(d.hw, d.hh, d.hd), m); mesh.castShadow = true; mesh.userData.shared = true; head.add(mesh);
    return;
  }
  if (style === 'curls') {                          // the hero's big curl mop (from the turnaround)
    const cap = rbox(d.hw + 0.04, d.hh * 0.5, d.hd + 0.04, color, 0.2); cap.position.set(0, top - d.hh * 0.18, -0.03); head.add(cap);
    for (let i = 0; i < S.curlCount; i++) {
      const u = rnd(i), v = rnd(i + 40);
      const a = u * Math.PI * 2, p = Math.pow(v, 0.8) * S.hairCover;
      const x = Math.cos(a) * Math.sin(p) * d.hw * 0.5, y = top + 0.04 + Math.cos(p) * 0.12;
      let z = Math.sin(a) * Math.sin(p) * d.hd * 0.5 - 0.04;
      if (z > d.hd * 0.2 && y < top + 0.02) z = d.hd * 0.2;
      const c = ball(S.curlSize * (1 - S.curlJitter / 2 + rnd(i + 9) * S.curlJitter), color, 0.55); c.position.set(x, y, z); head.add(c);
    }
    for (let i = 0; i < S.fringe; i++) {
      const t = S.fringe === 1 ? 0.5 : i / (S.fringe - 1);
      const c = ball(S.curlSize * (i % 2 ? 0.9 : 1.05), color, 0.55); c.position.set((t - 0.5) * d.hw * 0.7, top - 0.02 + (i % 2) * 0.05, d.hd / 2 - 0.12); head.add(c);
    }
    const crown = ball(S.curlSize * 1.25, color, 0.55); crown.position.set(0, top + 0.17, 0); head.add(crown);
    for (let i = 0; i < S.backCurls; i++) {
      const row = i % 2, a = Math.PI * (0.12 + 0.76 * (Math.floor(i / 2) / Math.max(1, Math.ceil(S.backCurls / 2) - 1)));
      const c = ball(S.curlSize * (0.95 + rnd(i + 70) * 0.2), color, 0.55); c.position.set(Math.cos(a) * d.hw * 0.46, top - 0.12 - row * 0.24, -Math.sin(a) * d.hd * 0.42 - 0.04); head.add(c);
    }
    return;
  }

  baseShell(head, d, color, { capDrop: style === 'spiked' ? 0.34 : 0.42 });

  if (style === 'wavy') {
    clumps(head, d, color, { n: 30, r: 0.12, out: 0.03, squash: 0.7, jitter: 0.2, seed: 11 });
    // layered locks: curved ribbons sweeping from the crown toward the front and sides
    const locks = [[-0.05, 0.9], [-0.25, 0.75], [0.18, 0.8], [0.32, 0.65], [-0.36, 0.6], [0.05, 0.6], [-0.15, 0.45], [0.22, 0.45]];
    locks.forEach(([x0, len], i) => {
      const sx = Math.sign(x0 || 0.01);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0 * 0.4, top + 0.12, -d.hd * 0.32),
        new THREE.Vector3(x0 * 0.8, top + 0.16 + (i % 2) * 0.03, -d.hd * 0.02),
        new THREE.Vector3(x0 + sx * 0.06, top + 0.08, d.hd * 0.3 * len),
        new THREE.Vector3(x0 + sx * 0.14, top - 0.05, d.hd * 0.42 * len + 0.04),
      ]);
      head.add(hairTube(curve, (t) => 0.1 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) + 0.02, color, { flatY: 0.6 }));
    });
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {   // locks curling over the temples = side depth
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * d.hw * 0.4, top + 0.02 - k * 0.1, -d.hd * 0.25), new THREE.Vector3(sx * (d.hw / 2 + 0.06), top - 0.08 - k * 0.1, 0),
        new THREE.Vector3(sx * (d.hw / 2 + 0.05), top - 0.2 - k * 0.08, d.hd * 0.22)]);
      head.add(hairTube(curve, (t) => 0.075 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.9)) + 0.015, color, { flatY: 0.75 }));
    }
  } else if (style === 'spiked') {
    clumps(head, d, color, { n: 22, r: 0.15, out: 0.0, squash: 0.55, jitter: 0.1, seed: 21, sideBottom: 0.06 });
    // soft flame-like spikes: thick at the root, tapering and curving up and back
    const spikes = [[0, 0.06, 0.05, 0.46], [-0.2, 0.04, -0.4, 0.34], [0.2, 0.02, 0.4, 0.38], [-0.1, -0.16, -0.15, 0.38], [0.12, -0.17, 0.2, 0.4],
      [0, -0.3, 0, 0.3], [-0.3, -0.1, -0.75, 0.26], [0.3, -0.1, 0.75, 0.26]];
    for (const [x, z, lean, len] of spikes) {
      const base = new THREE.Vector3(x, top - 0.02, z);
      const dir = new THREE.Vector3(lean * 0.6, 1, -0.35 + z * 0.8).normalize();
      const curve = new THREE.CatmullRomCurve3([base, base.clone().addScaledVector(dir, len * 0.5), base.clone().addScaledVector(dir, len).add(new THREE.Vector3(0, -0.02, -0.1))]);
      head.add(hairTube(curve, (t) => 0.17 * Math.pow(1 - t, 0.9) + 0.015, color, { seg: 24, radial: 14, flatY: 1 }));
    }
  } else if (style === 'afro') {
    clumps(head, d, color, { n: 52, r: 0.17, out: 0.1, jitter: 0.15, squash: 1, seed: 31, sideBottom: 0.0, hairline: 0.24 });
    for (let i = 0; i < 6; i++) { const b = hairBall(0.16, color); b.position.set(-0.32 + i * 0.13, top + 0.03 + (i % 2) * 0.04, d.hd / 2 - 0.06); head.add(b); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const b = hairBall(0.19, color); b.position.set(Math.cos(a) * 0.16, top + 0.2, Math.sin(a) * 0.14 - 0.04); head.add(b); }
  } else if (style === 'swoop') {
    clumps(head, d, color, { n: 22, r: 0.16, out: 0.0, jitter: 0.1, squash: 0.55, seed: 41 });
    // the swoop: one smooth wave from the side part, over the top, curling down on the right
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-d.hw * 0.32, top - 0.02, -d.hd * 0.4), new THREE.Vector3(-d.hw * 0.38, top + 0.12, -d.hd * 0.02),
      new THREE.Vector3(-d.hw * 0.08, top + 0.15, d.hd * 0.4), new THREE.Vector3(d.hw * 0.3, top + 0.05, d.hd * 0.5),
      new THREE.Vector3(d.hw * 0.52, top - 0.14, d.hd * 0.3)]);
    head.add(hairTube(curve, (t) => 0.26 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)) + 0.05, color, { seg: 64, flatY: 0.6 }));
    const back = new THREE.CatmullRomCurve3(curve.points.map((p) => p.clone().add(new THREE.Vector3(0.06, -0.04, -0.16))));
    head.add(hairTube(back, (t) => 0.22 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) + 0.04, color, { seg: 64, flatY: 0.6 }));
  } else if (style === 'textured') {
    clumps(head, d, color, { n: 44, r: 0.085, out: 0.035, seed: 51, sideBottom: 0.04 });
    for (let i = 0; i < 22; i++) {                   // little curl swirls piled on top
      const p = shellPoint(rnd(i + 200), rnd(i + 300) * 0.34, d, 0.1);
      if (p.z > d.hd * 0.3 && p.y < top) continue;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.055 + rnd(i + 7) * 0.035, 0.034, 10, 18, Math.PI * 1.5), mat(color, 0.55));
      curl.castShadow = true; curl.position.copy(p).add(new THREE.Vector3(0, 0.03, 0));
      curl.rotation.set(rnd(i + 1) * Math.PI, rnd(i + 2) * Math.PI, rnd(i + 3) * Math.PI); head.add(curl);
      const fill = hairBall(0.06, color); fill.position.copy(p); head.add(fill);
    }
  }
}

export function disposeCharacter(root) {
  root.traverse((o) => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); });
}
