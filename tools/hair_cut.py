import trimesh, numpy as np, sys, json
sys.path.insert(0,'/home/claude'); from hp_measure_lib import load, masks
src, out = sys.argv[1], sys.argv[2]
m,c=load(src); mag,skin,dark,cent=masks(m,c)
hb=m.submesh([np.where(mag)[0]],append=True).bounds
fz=cent[skin][:,2].max()
d=cent[dark&(cent[:,2]>fz-0.06)&(cent[:,1]>hb[0][1]-0.1)]
fymin,fymax=d[:,1].min(),d[:,1].max()
sy=0.265/(fymax-fymin); sx=sy*2.2/1.95; sz=sy*2.15/1.95
cy=fymin+0.10/sy; cz=fz-0.36/sz
geo=trimesh.Trimesh(m.vertices.copy(), m.faces.copy(), process=False); geo.merge_vertices(merge_tex=True, merge_norm=True)
h=geo.submesh([np.where(mag)[0]],append=True)
h=trimesh.util.concatenate([p for p in h.split(only_watertight=False) if len(p.faces)>=100 and p.bounds[1][1]>fymax])
e=h.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); isb=np.zeros(len(h.vertices),bool); isb[np.unique(u[cn==1])]=True
h.update_faces(isb[h.faces].sum(axis=1)<2); h.remove_unreferenced_vertices()
h=trimesh.util.concatenate([p for p in h.split(only_watertight=False) if len(p.faces)>=100])
e=h.edges_sorted; u,cn=np.unique(e,axis=0,return_counts=True); be=u[cn==1]
for _ in range(4):
    acc=np.zeros_like(h.vertices); k=np.zeros(len(h.vertices))
    np.add.at(acc,be[:,0],h.vertices[be[:,1]]); np.add.at(acc,be[:,1],h.vertices[be[:,0]]); np.add.at(k,be[:,0],1); np.add.at(k,be[:,1],1)
    v=h.vertices.copy(); s=k>0; v[s]=0.5*v[s]+0.5*acc[s]/k[s,None]; h.vertices=v
h.visual=trimesh.visual.ColorVisuals(h,face_colors=[90,52,36,255]); h.export(out)
print(json.dumps({'file':out.split('/')[-1],'faces':len(h.faces),'center':[0,round(cy,4),round(cz,4)],'scale':[round(sx,3),round(sy,3),round(sz,3)]}))
