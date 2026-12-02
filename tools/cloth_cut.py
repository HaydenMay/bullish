import sys, json, numpy as np, trimesh
sys.path.insert(0,'/home/claude'); from hp_measure_lib import load, masks
src, outdir = sys.argv[1], sys.argv[2]
names = ['hoodie','sweatshirt','buttonup','quarterzip','suit']
m,c = load(src); mag,skin,dark,cent = masks(m,c)
r,g,b = c.T; mx=c.max(axis=1); mn=c.min(axis=1)
light = (mn>0.55)&((mx-mn)<0.14)
geo = trimesh.Trimesh(m.vertices.copy(), m.faces.copy(), process=False); geo.merge_vertices(merge_tex=True, merge_norm=True)
V = geo.vertices; meta = {}
for i,name in enumerate(names):
    F = np.abs(cent[:,0]-(-0.4+0.2*i))<0.1
    hands = cent[F&skin&(cent[:,1]<0.11)]
    hc = {}
    for sx in (-1,1):
        x0=-0.4+0.2*i; h=hands[(hands[:,0]-x0)*sx>0.015]; hc[sx]=(h[:,0].mean(), h[:,0].max()-h[:,0].min(), h[:,1].min())
    cx = (hc[-1][0]+hc[1][0])/2
    handHalf = (hc[-1][1]+hc[1][1])/4; handBottom=(hc[-1][2]+hc[1][2])/2
    xb = (hc[1][0]-hc[-1][0])/2 - 0.8*handHalf
    chin = cent[F&skin&(cent[:,1]>0.15)][:,1].min()
    gray = (mn>0.42)&((mx-mn)<0.16)           # white + light gray details (drawstrings, zips, buttons)
    fm = cent[F&mag]; hemMag = np.percentile(fm[fm[:,1]>0.062][:,1], 1)
    lowY = 0.03 if name=='suit' else hemMag + 0.002   # tops: only details above the hem (not the gray pants)
    trim = F&gray&(cent[:,1]>lowY)&(cent[:,1]<chin-0.002)
    cloth = F&(mag|trim)
    pantsTop = 0.062 if name=='suit' else None
    parts = {}
    for f in np.where(cloth)[0]:
        x,y,z = cent[f]
        if pantsTop and y < pantsTop: p = 'leg_l' if x<cx else 'leg_r'
        elif abs(x-cx) > xb: p = 'arm_l' if x<cx else 'arm_r'
        else: p = 'torso'
        parts.setdefault(p,[]).append(f)
    T = np.array(parts['torso']); tc = cent[T]
    hem = np.percentile(tc[:,1],1)
    sh = min(np.percentile(tc[np.abs(tc[:,0]-cx)>0.6*xb][:,1],92), chin-0.004)
    mid = tc[np.abs(tc[:,1]-(hem+sh)/2)<0.015]
    cz = (np.percentile(mid[:,2],2)+np.percentile(mid[:,2],98))/2; hz=(np.percentile(mid[:,2],98)-np.percentile(mid[:,2],2))/2
    hx = np.percentile(np.abs(mid[:,0]-cx),98)
    info = {'torso': dict(cx=cx, cz=cz, hx=hx, hz=hz, y0=hem, y1=sh)}
    scene = trimesh.Scene()
    for p, fl in parts.items():
        fl = np.array(fl); pc = cent[fl]
        if p.startswith('arm'):
            top = pc[:,1].max(); ax=np.median(pc[:,0]); az=(np.percentile(pc[:,2],3)+np.percentile(pc[:,2],97))/2
            ahx = (np.percentile(pc[:,0],97)-np.percentile(pc[:,0],3))/2; ahz=(np.percentile(pc[:,2],97)-np.percentile(pc[:,2],3))/2
            n = dict(cx=ax, cz=az, hx=ahx, hz=ahz, y0=top, y1=handBottom)   # y: 0 at shoulder top, -1 at hand bottom
        elif p.startswith('leg'):
            lx=np.median(pc[:,0]); lz=(np.percentile(pc[:,2],3)+np.percentile(pc[:,2],97))/2
            n = dict(cx=lx, cz=lz, hx=(np.percentile(pc[:,0],97)-np.percentile(pc[:,0],3))/2, hz=(np.percentile(pc[:,2],97)-np.percentile(pc[:,2],3))/2, y0=pantsTop, y1=pc[:,1].min())
        else: n = info['torso']
        info[p] = n
        for kind, sel in (('fabric', mag[fl]), ('trim', ~mag[fl])):
            ff = fl[sel]
            if len(ff) < 4: continue
            sub = geo.submesh([ff], append=True)
            if kind == 'fabric':   # trim sawtooth cut edges and smooth them
                e=sub.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); isb=np.zeros(len(sub.vertices),bool); isb[np.unique(u[cn==1])]=True
                sub.update_faces(isb[sub.faces].sum(axis=1)<2); sub.remove_unreferenced_vertices()
                parts_ = [q for q in sub.split(only_watertight=False) if len(q.faces)>=8]
                if not parts_: continue
                sub = trimesh.util.concatenate(parts_)
                e=sub.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); be=u[cn==1]
                for _ in range(3):
                    acc=np.zeros_like(sub.vertices); k=np.zeros(len(sub.vertices))
                    np.add.at(acc,be[:,0],sub.vertices[be[:,1]]); np.add.at(acc,be[:,1],sub.vertices[be[:,0]]); np.add.at(k,be[:,0],1); np.add.at(k,be[:,1],1)
                    vv=sub.vertices.copy(); s_=k>0; vv[s_]=0.5*vv[s_]+0.5*acc[s_]/k[s_,None]; sub.vertices=vv
            v = sub.vertices.copy()
            if p == 'torso': v = np.c_[(v[:,0]-n['cx'])/n['hx'], (v[:,1]-n['y0'])/(n['y1']-n['y0']), (v[:,2]-n['cz'])/n['hz']]
            else: v = np.c_[(v[:,0]-n['cx'])/n['hx'], (v[:,1]-n['y0'])/(n['y0']-n['y1']), (v[:,2]-n['cz'])/n['hz']]
            sub.vertices = v
            sub.visual = trimesh.visual.ColorVisuals(sub, face_colors=[230,0,180,255] if kind=='fabric' else [255,255,255,255])
            scene.add_geometry(sub, node_name=f'{p}_{kind}', geom_name=f'{p}_{kind}')
    scene.export(f'{outdir}/top_{name}.glb')
    meta[name] = {k:{kk:round(float(vv),4) for kk,vv in d.items()} for k,d in info.items()}
    print(name, {p:len(fl) for p,fl in parts.items()}, 'cx', round(cx,3), 'xb', round(xb,3), 'hem', round(hem,3), 'sh', round(sh,3), 'chin', round(chin,3))
json.dump(meta, open(f'{outdir}/../cloth_meta.json','w'), indent=1)
