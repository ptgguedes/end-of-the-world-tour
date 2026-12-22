import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
d=os.path.dirname(os.path.abspath(__file__)); W,H=512,288
a=np.fromfile(d+'/cache/reliefs.raw',np.float32).reshape(12,H,W)
N=np.zeros((3*H,4*W,3),np.uint8); C=np.zeros((3*H,4*W,3),np.uint8); low=[]
for i in range(12):
    rng=np.random.default_rng(i); h=G(a[i],0.8)+G(rng.normal(0,1,(H,W)),1.2)*0.0012; px=1/H
    gy,gx=np.gradient(h,px); n=np.dstack([-gx,gy,np.ones_like(h)/1.15]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    r,c=divmod(i,4); s=(slice(r*H,(r+1)*H),slice(c*W,(c+1)*W)); N[s]=((n*.5+.5)*255).round().astype(np.uint8)
    ao=np.clip(1+(h-G(h,5))*13,0.15,1.25)*np.clip(1+(h-G(h,14))*6,0.35,1.2); base=np.array([74,84,74]); C[s]=np.clip(base*ao[...,None]*(1+.0*h[...,None]),0,255).astype(np.uint8)
    low.append(zoom(G(a[i],2.2),(33/H,57/W),order=1)[:33,:57])
o=d+'/../../textures/'; Image.fromarray(N).save(o+'reliefs_n.jpg',quality=91,subsampling=0); Image.fromarray(C).save(o+'reliefs_c.jpg',quality=86)
low=np.array(low); print(low.shape,low.max()); np.clip(low/0.25*255,0,255).astype(np.uint8).tofile(o+'../models/reliefs_h.bin')
print(os.path.getsize(o+'reliefs_n.jpg'),os.path.getsize(o+'reliefs_c.jpg'))
