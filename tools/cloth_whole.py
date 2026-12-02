# Cut a magenta outfit out of a Tripo model as ONE continuous piece (fabric + white/gray trim),
# kept in the model's own coordinates, plus a JSON of body landmarks (torso / sleeves / pant legs).
# The game skins it onto the body: torso-ish verts follow the torso, sleeves follow the arms.
#
#   single figure:  cloth_whole.py model.glb out_dir name [--pants]
#   5-figure row :  cloth_whole.py model.glb out_dir name1,name2,... --row [--pants=suit]
import sys, json, numpy as np, trimesh
sys.path.insert(0, '/home/claude'); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from hp_measure_lib import load, masks

src, outdir, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
row = '--row' in sys.argv
trimBand = float(next((a.split('=')[1] for a in sys.argv if a.startswith('--trimband=')), 0.5))   # center strip (× torso half-width) where white trim is allowed
pants_names = [a.split('=')[1] for a in sys.argv if a.startswith('--pants=')] or (names if '--pants' in sys.argv else [])
m, c = load(src); mag, skin, dark, cent = masks(m, c)
mn, mx = c.min(axis=1), c.max(axis=1)
gray = (mn > 0.42) & ((mx - mn) < 0.16)
geo = trimesh.Trimesh(m.vertices.copy(), m.faces.copy(), process=False); geo.merge_vertices(merge_tex=True, merge_norm=True)
xmin, xmax = m.bounds[0][0], m.bounds[1][0]

def clean(sub, smooth=True):
    """drop sawtooth faces on open edges, tiny fragments, then smooth the open edges"""
    e = sub.edges_sorted; u, cn = np.unique(e, axis=0, return_counts=True)
    isb = np.zeros(len(sub.vertices), bool); isb[np.unique(u[cn == 1])] = True
    sub.update_faces(isb[sub.faces].sum(axis=1) < 2); sub.remove_unreferenced_vertices()
    q = [p for p in sub.split(only_watertight=False) if len(p.faces) >= 20]
    if not q: return None
    sub = trimesh.util.concatenate(q)
    if smooth:
        e = sub.edges_sorted; u, cn = np.unique(e, axis=0, return_counts=True); be = u[cn == 1]
        for _ in range(3):
            acc = np.zeros_like(sub.vertices); k = np.zeros(len(sub.vertices))
            np.add.at(acc, be[:, 0], sub.vertices[be[:, 1]]); np.add.at(acc, be[:, 1], sub.vertices[be[:, 0]])
            np.add.at(k, be[:, 0], 1); np.add.at(k, be[:, 1], 1)
            v = sub.vertices.copy(); s = k > 0; v[s] = 0.5 * v[s] + 0.5 * acc[s] / k[s, None]; sub.vertices = v
    return sub

def box(pc):  # robust center / half-size of a point cloud
    lo, hi = np.percentile(pc, 3, axis=0), np.percentile(pc, 97, axis=0)
    return (lo + hi) / 2, (hi - lo) / 2

for i, name in enumerate(names):
    if row:
        w = (xmax - xmin) / len(names); x0 = xmin + w * i
        F = (cent[:, 0] > x0) & (cent[:, 0] < x0 + w)
    else:
        F = np.ones(len(cent), bool)
    pants = name in pants_names
    fy = cent[F][:, 1]; H = fy.max() - fy.min()
    fmag = F & mag
    midY = np.median(cent[fmag][:, 1])
    chin = np.percentile(cent[F & skin & (cent[:, 1] > midY)][:, 1], 2)
    hands = cent[F & skin & (cent[:, 1] < midY)]
    fcx = np.median(cent[fmag][:, 0])
    hc = {}
    for sx in (-1, 1):
        h = hands[(hands[:, 0] - fcx) * sx > 0]
        hc[sx] = (h[:, 0].mean(), h[:, 0].max() - h[:, 0].min(), h[:, 1].min())
    cx = (hc[-1][0] + hc[1][0]) / 2
    handHalf = (hc[-1][1] + hc[1][1]) / 4; handBottom = (hc[-1][2] + hc[1][2]) / 2
    xb = (hc[1][0] - hc[-1][0]) / 2 - 0.8 * handHalf
    tm = cent[fmag & (np.abs(cent[:, 0] - cx) < xb)]
    hem = handBottom if pants else np.percentile(tm[:, 1], 1)
    trim = F & gray & (cent[:, 1] > (0.12 * H + fy.min() if pants else hem + 0.004 * H)) & (cent[:, 1] < chin - 0.004 * H)
    # torso: white details only in the center strip; anything else on the torso sides (Tripo's fill where the
    # hands hid the shirt: whitish or hand-colored patches) counts as fabric, so it recolors instead of showing
    dxa = np.abs(cent[:, 0] - cx)
    side = F & (dxa > trimBand * xb) & (dxa < xb) & (cent[:, 1] > hem + 0.004 * H) & (cent[:, 1] < chin - 0.02 * H) & ~dark
    trim = trim & ~((dxa < xb) & (dxa > trimBand * xb))
    fmag = fmag | (side & ~mag)
    cloth = fmag | trim
    # landmarks
    t = cent[cloth & (np.abs(cent[:, 0] - cx) < xb) & (cent[:, 1] >= hem)]
    y0 = np.percentile(t[:, 1], 1)
    y1 = min(np.percentile(t[np.abs(t[:, 0] - cx) > 0.6 * xb][:, 1], 92), chin - 0.012 * H)
    ms = t[np.abs(t[:, 1] - (y0 + y1) / 2) < 0.04 * H]
    (tcx, _, tcz), (thx, _, thz) = box(ms)
    L = {'cx': float(cx), 'xb': float(xb), 'blend': float(0.18 * xb), 'H': float(H),
         'torso': dict(cx=float(cx), cz=float(tcz), hx=float(np.percentile(np.abs(ms[:, 0] - cx), 98)), hz=float(thz), y0=float(y0), y1=float(y1))}
    for sx, side in ((-1, 'arm_l'), (1, 'arm_r')):
        a = cent[cloth & ((cent[:, 0] - cx) * sx > xb) & (cent[:, 1] >= (hem if pants else 0))]
        (acx, _, acz), (ahx, _, ahz) = box(a)
        L[side] = dict(cx=float(np.median(a[:, 0])), cz=float(acz), hx=float(ahx), hz=float(ahz), y0=float(a[:, 1].max()), y1=float(handBottom))
    if pants:
        L['hem'] = float(hem)
        for sx, side in ((-1, 'leg_l'), (1, 'leg_r')):
            lg = cent[cloth & ((cent[:, 0] - cx) * sx > 0) & (cent[:, 1] < hem)]
            (lcx, _, lcz), (lhx, _, lhz) = box(lg)
            L[side] = dict(cx=float(np.median(lg[:, 0])), cz=float(lcz), hx=float(lhx), hz=float(lhz), y0=float(hem), y1=float(lg[:, 1].min()))
    scene = trimesh.Scene()
    for kind, sel in (('fabric', fmag), ('trim', trim & ~fmag)):
        ff = np.where(sel)[0]
        if len(ff) < 4: continue
        sub = geo.submesh([ff], append=True)
        if kind == 'fabric':   # trim (buttons, zips) is small: keep it as-is
            sub = clean(sub)
            if sub is None: continue
        sub.visual = trimesh.visual.ColorVisuals(sub, face_colors=[230, 0, 180, 255] if kind == 'fabric' else [255, 255, 255, 255])
        scene.add_geometry(sub, node_name=kind, geom_name=kind)
    scene.export(f'{outdir}/top_{name}.glb')
    json.dump(L, open(f'{outdir}/top_{name}.json', 'w'), indent=1)
    print(name, 'faces', sum(len(g.faces) for g in scene.geometry.values()), 'cx %.3f xb %.3f hem %.3f shoulder %.3f' % (cx, xb, hem, y1))
