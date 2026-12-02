# Cut ONE magenta outfit (single-figure Tripo model) into body-part pieces, normalized per part.
# usage: cloth_cut1.py model.glb out.glb [--pants]
import sys, json, numpy as np, trimesh
sys.path.insert(0,'/home/claude'); from hp_measure_lib import load, masks
src, out = sys.argv[1], sys.argv[2]; pants = '--pants' in sys.argv
m,c = load(src); mag,skin,dark,cent = masks(m,c)
mn=c.min(axis=1); mx=c.max(axis=1)
geo = trimesh.Trimesh(m.vertices.copy(), m.faces.copy(), process=False); geo.merge_vertices(merge_tex=True, merge_norm=True)
mid = np.median(cent[mag][:,1])
chin = np.percentile(cent[skin&(cent[:,1]>mid)][:,1], 2)
hands = cent[skin&(cent[:,1]<mid)]
hc={}
for sx in (-1,1):
    h=hands[hands[:,0]*sx>0]; hc[sx]=(h[:,0].mean(), h[:,0].max()-h[:,0].min(), h[:,1].min())
cx=(hc[-1][0]+hc[1][0])/2; handHalf=(hc[-1][1]+hc[1][1])/4; handBottom=(hc[-1][2]+hc[1][2])/2
xb=(hc[1][0]-hc[-1][0])/2 - 0.8*handHalf
fm=cent[mag&(np.abs(cent[:,0]-cx)<xb)]
hem = np.percentile(fm[:,1],1) if not pants else None
H = cent[:,1].max()-cent[:,1].min()
if pants:   # jacket hem: where the magenta stops being one wide piece — use hand bottom as the split
    hem = handBottom
gray=(mn>0.42)&((mx-mn)<0.16)
trim = gray&(cent[:,1]>(hem+0.005*H if not pants else 0.06*H))&(cent[:,1]<chin-0.004*H)
cloth = mag|trim
parts={}
for f in np.where(cloth)[0]:
    x,y,z=cent[f]
    if pants and y<hem: p='leg_l' if x<cx else 'leg_r'
    elif abs(x-cx)>xb: p='arm_l' if x<cx else 'arm_r'
    else: p='torso'
    parts.setdefault(p,[]).append(f)
T=np.array(parts['torso']); tc=cent[T]
y0=np.percentile(tc[:,1],1); y1=min(np.percentile(tc[np.abs(tc[:,0]-cx)>0.6*xb][:,1],92), chin-0.012*H)
ms=tc[np.abs(tc[:,1]-(y0+y1)/2)<0.04*H]
cz=(np.percentile(ms[:,2],2)+np.percentile(ms[:,2],98))/2; hz=(np.percentile(ms[:,2],98)-np.percentile(ms[:,2],2))/2
hx=np.percentile(np.abs(ms[:,0]-cx),98)
info={'torso':dict(cx=cx,cz=cz,hx=hx,hz=hz,y0=y0,y1=y1)}
scene=trimesh.Scene()
for p,fl in parts.items():
    fl=np.array(fl); pc=cent[fl]
    if p.startswith('arm'):
        n=dict(cx=np.median(pc[:,0]), cz=(np.percentile(pc[:,2],3)+np.percentile(pc[:,2],97))/2, hx=(np.percentile(pc[:,0],97)-np.percentile(pc[:,0],3))/2, hz=(np.percentile(pc[:,2],97)-np.percentile(pc[:,2],3))/2, y0=pc[:,1].max(), y1=handBottom)
    elif p.startswith('leg'):
        n=dict(cx=np.median(pc[:,0]), cz=(np.percentile(pc[:,2],3)+np.percentile(pc[:,2],97))/2, hx=(np.percentile(pc[:,0],97)-np.percentile(pc[:,0],3))/2, hz=(np.percentile(pc[:,2],97)-np.percentile(pc[:,2],3))/2, y0=hem, y1=pc[:,1].min())
    else: n=info['torso']
    info[p]=n
    for kind,sel in (('fabric',mag[fl]),('trim',~mag[fl])):
        ff=fl[sel]
        if len(ff)<4: continue
        sub=geo.submesh([ff],append=True)
        if kind=='fabric':
            e=sub.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); isb=np.zeros(len(sub.vertices),bool); isb[np.unique(u[cn==1])]=True
            sub.update_faces(isb[sub.faces].sum(axis=1)<2); sub.remove_unreferenced_vertices()
            q=[q for q in sub.split(only_watertight=False) if len(q.faces)>=20]
            if not q: continue
            sub=trimesh.util.concatenate(q)
            e=sub.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); be=u[cn==1]
            for _ in range(3):
                acc=np.zeros_like(sub.vertices); k=np.zeros(len(sub.vertices))
                np.add.at(acc,be[:,0],sub.vertices[be[:,1]]); np.add.at(acc,be[:,1],sub.vertices[be[:,0]]); np.add.at(k,be[:,0],1); np.add.at(k,be[:,1],1)
                vv=sub.vertices.copy(); s_=k>0; vv[s_]=0.5*vv[s_]+0.5*acc[s_]/k[s_,None]; sub.vertices=vv
        v=sub.vertices.copy()
        if p=='torso': v=np.c_[(v[:,0]-n['cx'])/n['hx'],(v[:,1]-n['y0'])/(n['y1']-n['y0']),(v[:,2]-n['cz'])/n['hz']]
        else: v=np.c_[(v[:,0]-n['cx'])/n['hx'],(v[:,1]-n['y0'])/(n['y0']-n['y1']),(v[:,2]-n['cz'])/n['hz']]
        sub.vertices=v
        sub.visual=trimesh.visual.ColorVisuals(sub,face_colors=[230,0,180,255] if kind=='fabric' else [255,255,255,255])
        scene.add_geometry(sub,node_name=f'{p}_{kind}',geom_name=f'{p}_{kind}')
scene.export(out)
print({p:len(fl) for p,fl in parts.items()}, 'cx',round(cx,3),'xb',round(xb,3),'hem',round(hem,3),'shoulder',round(y1,3),'chin',round(chin,3),'handBottom',round(handBottom,3))
