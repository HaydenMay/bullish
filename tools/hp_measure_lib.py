import trimesh, numpy as np, sys, json
def load(path):
    m=list(trimesh.load(path).geometry.values())[0]
    tex=np.asarray(m.visual.material.baseColorTexture.convert('RGB')).astype(float)/255
    H,W=tex.shape[:2]; fuv=m.visual.uv[m.faces].mean(axis=1)
    c=tex[((1-np.clip(fuv[:,1],0,1))*(H-1)).astype(int),(np.clip(fuv[:,0],0,1)*(W-1)).astype(int)]
    return m,c
def masks(m,c):
    r,g,b=c.T; cent=m.triangles_center
    mag=(r>0.45)&(b>0.35)&(g<0.45)&(r-g>0.25)&(b-g>0.2)
    skin=(r>0.7)&(g>0.55)&(b>0.35)&(b<0.75)&(r-b>0.15)
    dark=(r<0.25)&(g<0.25)&(b<0.25)
    return mag,skin,dark,cent
