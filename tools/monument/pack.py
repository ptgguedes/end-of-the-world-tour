# simplifies the meshes in cache/*.json and packs them into models/monument.bin (run after sculpt.js)
import json, os, struct, numpy as np, fast_simplification as fs
from scipy.spatial import cKDTree
d=os.path.dirname(os.path.abspath(__file__))
T=dict(marianne=32000,marianneHead=15000,branch=6000,liberte=22000,liberteHead=8000,egalite=22000,egaliteHead=8000,fraternite=20000,fraterniteHead=8000,children=9000,lion=20000,lionHead=20000,urn=5000,palm=4500,arms=20000,crest=4500,swag=3600,rosette=1300)
head={}; out=b''; tot=0
for k,t in T.items():
    m=json.load(open(f'{d}/cache/{k}.json')); P=np.array(m['pos'],np.float32).reshape(-1,3); N=np.array(m['nor'],np.float32).reshape(-1,3); C=np.array(m['col'],np.float32); F=np.array(m['idx'],np.int64).reshape(-1,3)
    v,f=fs.simplify(P,F.astype(np.uint32),target_count=t,agg=4) if len(F)>t else (P,F); f=np.asarray(f)
    used=np.unique(f); re=np.full(len(v),-1); re[used]=np.arange(len(used)); v=v[used]; f=re[f]; n=len(v); assert n<65535
    dist,ix=cKDTree(P).query(v,k=3); w=1/(dist+1e-5); w/=w.sum(1,keepdims=True); nn=(N[ix]*w[...,None]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; c=(C[ix]*w).sum(1)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); flip=(fn*nn[f].sum(1)).sum(1)<0; f[flip]=f[flip][:,[0,2,1]]
    mn=v.min(0)-.01; sz=v.max(0)+.01-mn; b=np.round((v-mn)/sz*65535).astype('<u2').tobytes()+np.concatenate([np.round(nn*127),np.round(np.clip(c,0,1)*127)[:,None]],1).astype(np.int8).tobytes()+f.astype('<u2').tobytes()
    head[k]=dict(o=len(out),n=n,i=int(f.size),mn=[round(float(x),6) for x in mn],sz=[round(float(x),6) for x in sz]); out+=b+b'\0'*(-len(b)%4); tot+=len(f)
h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); open(d+'/../../models/monument.bin','wb').write(struct.pack('<I',len(h))+h+out); print(tot,'triangles',(len(out)+len(h))/1e6,'MB')
