// Drawn face: eyes, brows, mouth and blush painted on a canvas and projected onto the
// front of the head as a decal. Swapping the texture = a new expression, so moods are cheap.
// Every number here is tunable. Positions/sizes are in head units (same as STYLE), y up, 0 = head center.
import * as THREE from 'three';
import { DecalGeometry } from './lib/jsm/geometries/DecalGeometry.js';

export const FACE = {
  res: 512,                  // texture size (px)
  cover: 0.98,               // how much of the head front the decal spans (0..1)
  // eyes (size/spacing/height come from STYLE.eyeW/eyeH/eyeGap/eyeY so the old sliders still work)
  shine: true, shineSize: 0.32, shineColor: '#ffffff',
  raised: 0.45, raisedBlur: 0.02, raisedDrop: 0.014,   // soft shadow under eyes/brows so they read as raised pills (0 = flat)
  // brows (STYLE.browW/browH/browY) — tinted from the hair color so blonde hair gets light brows
  browFromHair: true, browShade: 0.72,
  // mouth (show: false hides it in every mood)
  mouth: false, mouthY: -0.2, mouthW: 0.11, mouthLine: 0.022, mouthColor: '#4a2418', tongue: '#e06a5a',
  // cheeks
  blush: true, blushColor: '#ff7466', blushAlpha: 0.32, blushSize: 0.075, blushX: 0.23, blushY: -0.22,
  // soft fake shading baked into the face (under brows); 0 = off
  browShadow: 0.06, browShadowBlur: 0.02,
};

// Player-pickable eye shapes
export const EYE_STYLES = ['bar', 'bean', 'dot'];
export const EYE_NAMES = { bar: 'Classic', bean: 'Bean', dot: 'Dot' };

// Moods. eye: shape scale [w,h] or a special ('closed','happy','lid');
// brow: { tilt (+ = inner ends up / worried, − = angry), raise, one (raise only one brow) }
// mouth: smile | grin | flat | o | smirk | frown | wavy | none
export const EXPRESSIONS = {
  neutral:  { eye: [1, 1],  brow: { tilt: 0, raise: 0 },      mouth: 'smile', blush: true },
  happy:    { eye: 'happy', brow: { tilt: 0.1, raise: 0.03 }, mouth: 'grin',  blush: true },
  smug:     { eye: 'lid',   brow: { tilt: -0.05, raise: 0, one: 0.05 }, mouth: 'smirk', blush: false },
  shocked:  { eye: [0.95, 1.2], brow: { tilt: 0.15, raise: 0.03 }, mouth: 'o', blush: false },
  stressed: { eye: [0.9, 0.85], brow: { tilt: 0.5, raise: 0.02 }, mouth: 'wavy', blush: false, sweat: true },
  angry:    { eye: [1, 0.8], brow: { tilt: -0.55, raise: -0.01 }, mouth: 'frown', blush: false },
  blink:    { eye: 'closed', brow: { tilt: 0, raise: -0.005 }, mouth: 'smile', blush: true },
};
export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);

// ---------- drawing ----------
const texCache = new Map();

function draw(S, look, exprName, colors, dims) {
  const F = FACE, R = F.res, E = EXPRESSIONS[exprName] || EXPRESSIONS.neutral;
  const cv = document.createElement('canvas'); cv.width = cv.height = R;
  const g = cv.getContext('2d');
  const sw = dims.hw * F.cover, sh = dims.hh * F.cover;       // decal size in head units
  const X = (x) => (x / sw + 0.5) * R, Y = (y) => (0.5 - y / sh) * R, L = (v) => (v / sw) * R;
  g.lineCap = 'round'; g.lineJoin = 'round';

  // blush
  if (F.blush && E.blush) for (const sx of [-1, 1]) {
    const cx = X(sx * F.blushX), cy = Y(F.blushY), r = L(F.blushSize);
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grd.addColorStop(0, hexA(F.blushColor, F.blushAlpha)); grd.addColorStop(1, hexA(F.blushColor, 0));
    g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy, r * 1.25, r, 0, 0, Math.PI * 2); g.fill();
  }

  // eyes
  const shape = look.eyes || 'bar';
  for (const sx of [-1, 1]) {
    const cx = X(sx * S.eyeGap), cy = Y(S.eyeY);
    let w = L(S.eyeW), h = L(S.eyeH);
    if (shape === 'bean') { w *= 1.25; h *= 0.95; }
    if (shape === 'dot') { w *= 1.45; h = w; }
    g.fillStyle = colors.eye; g.strokeStyle = colors.eye; raise(g, F, L);
    if (E.eye === 'closed') {
      g.lineWidth = L(0.026); g.beginPath(); g.moveTo(cx - w * 0.75, cy + h * 0.1); g.lineTo(cx + w * 0.75, cy + h * 0.1); g.stroke();
    } else if (E.eye === 'happy') {
      g.lineWidth = L(0.03); g.beginPath(); g.moveTo(cx - w * 0.8, cy + h * 0.15); g.quadraticCurveTo(cx, cy - h * 0.55, cx + w * 0.8, cy + h * 0.15); g.stroke();
    } else {
      const [kw, kh] = Array.isArray(E.eye) ? E.eye : [1, 1];
      const ew = w * kw, eh = h * kh;
      g.save();
      if (E.eye === 'lid') { g.beginPath(); g.rect(cx - w, cy - h * 0.05, w * 2, h); g.clip(); }
      rrect(g, cx - ew / 2, cy - eh / 2, ew, eh, Math.min(ew, eh) / 2); g.fill();
      g.restore();
      if (E.eye === 'lid') { g.lineWidth = L(0.018); g.beginPath(); g.moveTo(cx - w * 0.7, cy - h * 0.05); g.lineTo(cx + w * 0.7, cy - h * 0.05); g.stroke(); }
      g.shadowColor = 'transparent';
      if (F.shine && E.eye !== 'lid') {
        const sr = Math.min(ew, eh) * F.shineSize * 0.5;
        g.fillStyle = F.shineColor; g.beginPath(); g.arc(cx - ew * 0.12, cy - eh * 0.22, sr, 0, Math.PI * 2); g.fill();
      }
    }
  }

  // brows (+ a soft shadow under them)
  const B = E.brow;
  for (const sx of [-1, 1]) {
    const bx = sx * (S.eyeGap + 0.01), by = S.eyeY + S.browY + S.eyeH / 2 + B.raise + (B.one && sx > 0 ? B.one : 0);
    const half = S.browW / 2, t = B.tilt * half;
    const inner = [X(bx - sx * half), Y(by + t)], outer = [X(bx + sx * half), Y(by - t)];
    if (F.browShadow > 0) {
      g.save(); g.filter = `blur(${L(F.browShadowBlur)}px)`;
      g.strokeStyle = `rgba(80,40,20,${F.browShadow})`; g.lineWidth = L(S.browH * 1.3);
      g.beginPath(); g.moveTo(inner[0], inner[1] + L(0.03)); g.lineTo(outer[0], outer[1] + L(0.03)); g.stroke();
      g.restore();
    }
    g.strokeStyle = colors.brow; g.lineWidth = L(S.browH); raise(g, F, L);
    g.beginPath(); g.moveTo(...inner); g.lineTo(...outer); g.stroke(); g.shadowColor = 'transparent';
  }

  g.shadowColor = 'transparent';
  // mouth
  const mx = X(0), my = Y(F.mouthY), mw = L(F.mouthW);
  g.strokeStyle = F.mouthColor; g.fillStyle = F.mouthColor; g.lineWidth = L(F.mouthLine);
  g.beginPath();
  switch (F.mouth ? E.mouth : 'none') {
    case 'smile': g.moveTo(mx - mw / 2, my - mw * 0.08); g.quadraticCurveTo(mx, my + mw * 0.4, mx + mw / 2, my - mw * 0.08); g.stroke(); break;
    case 'grin': {
      g.moveTo(mx - mw * 0.62, my - mw * 0.15); g.quadraticCurveTo(mx, my - mw * 0.05, mx + mw * 0.62, my - mw * 0.15);
      g.quadraticCurveTo(mx + mw * 0.5, my + mw * 0.75, mx, my + mw * 0.72); g.quadraticCurveTo(mx - mw * 0.5, my + mw * 0.75, mx - mw * 0.62, my - mw * 0.15);
      g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = F.tongue; g.beginPath(); g.ellipse(mx, my + mw * 0.7, mw * 0.3, mw * 0.24, 0, 0, Math.PI * 2); g.fill(); g.restore();
      break;
    }
    case 'flat': g.moveTo(mx - mw * 0.4, my); g.lineTo(mx + mw * 0.4, my); g.stroke(); break;
    case 'o': g.ellipse(mx, my + mw * 0.1, mw * 0.24, mw * 0.32, 0, 0, Math.PI * 2); g.fill(); break;
    case 'smirk': g.moveTo(mx - mw * 0.4, my + mw * 0.05); g.quadraticCurveTo(mx + mw * 0.15, my + mw * 0.18, mx + mw * 0.5, my - mw * 0.15); g.stroke(); break;
    case 'frown': g.moveTo(mx - mw * 0.45, my + mw * 0.2); g.quadraticCurveTo(mx, my - mw * 0.22, mx + mw * 0.45, my + mw * 0.2); g.stroke(); break;
    case 'wavy': {
      const n = 4; g.moveTo(mx - mw * 0.55, my);
      for (let i = 1; i <= n; i++) { const x = mx - mw * 0.55 + (mw * 1.1 * i) / n; g.quadraticCurveTo(x - mw * 0.55 / n, my + (i % 2 ? -1 : 1) * mw * 0.16, x, my); }
      g.stroke(); break;
    }
  }

  // sweat drop
  if (E.sweat) {
    const sx = X(dims.hw * 0.36), sy = Y(S.eyeY + 0.1), r = L(0.03);
    g.fillStyle = '#8fd3ff'; g.beginPath(); g.moveTo(sx, sy - r * 2.2); g.quadraticCurveTo(sx + r * 1.3, sy, sx, sy + r); g.quadraticCurveTo(sx - r * 1.3, sy, sx, sy - r * 2.2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(sx - r * 0.3, sy - r * 0.1, r * 0.28, 0, Math.PI * 2); g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

export function faceTexture(S, look, expr, colors, dims) {
  const key = JSON.stringify([S.eyeW, S.eyeH, S.eyeGap, S.eyeY, S.browW, S.browH, S.browY, FACE, look.eyes, expr, colors, dims]);
  if (!texCache.has(key)) texCache.set(key, draw(S, look, expr, colors, dims));
  return texCache.get(key);
}

// Projects the face onto the head mesh. headMesh must be at the head's origin (not yet transformed).
const decalCache = new Map();
export function addFace(head, headMesh, S, look, colors, dims) {
  const key = JSON.stringify([dims, FACE.cover, headMesh.geometry.uuid]);
  let geo = decalCache.get(key);
  if (!geo) {
    headMesh.updateMatrix(); headMesh.matrixWorld.copy(headMesh.matrix);
    geo = new DecalGeometry(headMesh, new THREE.Vector3(0, 0, dims.hd / 2), new THREE.Euler(),
      new THREE.Vector3(dims.hw * FACE.cover, dims.hh * FACE.cover, dims.hd * 0.6));
    decalCache.set(key, geo);
  }
  const m = new THREE.MeshStandardMaterial({ map: faceTexture(S, look, look.mood || 'neutral', colors, dims), transparent: true, roughness: 0.5,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const face = new THREE.Mesh(geo, m); face.name = 'face'; face.userData.shared = true; face.renderOrder = 1;
  face.userData.face = { S, look, colors, dims };
  head.add(face);
  return face;
}

// Swap mood on an existing character (cheap: cached textures)
export function setExpression(root, expr) {
  const face = root.getObjectByName('face'); if (!face) return;
  const { S, look, colors, dims } = face.userData.face;
  face.material.map = faceTexture(S, look, expr, colors, dims); face.material.needsUpdate = true;
}

function raise(g, F, L) {
  if (!F.raised) return;
  g.shadowColor = `rgba(90,40,15,${F.raised})`; g.shadowBlur = L(F.raisedBlur); g.shadowOffsetX = 0; g.shadowOffsetY = L(F.raisedDrop);
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
