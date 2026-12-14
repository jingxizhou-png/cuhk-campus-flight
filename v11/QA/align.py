import sys,json,zlib,base64,numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
base=Path(sys.argv[1])
records=json.loads((base/'tiles.js').read_text().split(' = ')[1].strip()[:-1])
src=open(base/'atlas.bin','rb')
def read(r):
 n,off,sz,l,count,ic,wide,x,y,z,dx,dy,dz=r
 src.seek(off)
 raw=zlib.decompress(src.read(sz))
 p=np.frombuffer(raw,'<u2',count*3).reshape(-1,3)*([dx/65535,dy/65535,dz/65535])+[x,y,z]
 ix=np.frombuffer(raw,('<u4' if count>65535 else '<u2'),ic,count*(14 if wide else 10)).reshape(-1,3)
 return p,ix,raw
# Probe near-vertical facets in the actual mesh; keep area and support for plane voting.
samples=[]
for r in records:
 p,ix,_=read(r)
 q=p[ix]
 u=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);length=np.linalg.norm(u,axis=1)
 t=(length>1.1)&(abs(u[:,1])<.052*length)
 n=u[t][:,[0,2]]
 n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
 samples.append(np.column_stack([q[t].mean(axis=1),n,.5*length[t]]))
pts=np.concatenate(samples)
metric=np.array([1,.65,1])
wall=cKDTree(pts[:,:3]*metric)
# Decode the real canopy point cloud and octahedral survey normals.
s=(base/'tree-data.js').read_text().split('export const seeds')[1].split('"')[1]
a=np.frombuffer(base64.b64decode(s),'<u2').reshape(-1,5);a=a[a[:,1]<32768]
trees=a[:,:3]/[24,64,24]-[1024,0,1300]
o=np.column_stack([a[:,3]%256,a[:,3]>>8])/127.5-1
n=np.column_stack([o,1-abs(o).sum(1)])
n[:,:2]-=np.maximum(-n[:,2:3],0)*np.sign(o)
n/=np.linalg.norm(n,axis=1,keepdims=True)
forest=cKDTree(trees);print(len(trees),len(pts),flush=True)
def fit(p):
 motion=np.zeros_like(p)
 d,i=forest.query(p,k=4,distance_upper_bound=1.64)
 ii=i.clip(0,len(trees)-1)
 w=np.maximum(0,1-d/1.64)**1.6
 norm=(n[ii]*w[...,None]).sum(1)/np.maximum(.18,w.sum(1,keepdims=True))
 # Recess only strongly supported crowns; taper to zero at their base.
 coverage=np.clip((1.4-d[:,0])/.72,0,1)*np.clip((1.64-d[:,2])/1.0,0,1)
 coverage*=np.clip((norm[:,1]+.6)/.65,0,1)
 motion-=.49*coverage[:,None]*norm
 count=int((coverage>.06).sum())
 # Neighbour consensus uses the same samples at tile boundaries and duplicated UV seams.
 ids=np.where((d[:,0]>1.27)&(wall.query(p*metric,distance_upper_bound=5.)[0]<5.))[0]
 for start in range(0,len(ids),10000):
  sel=ids[start:start+10000];q=p[sel]
  dd,nb=wall.query(q*metric,k=20,distance_upper_bound=7.8)
  cand=pts[np.minimum(nb,len(pts)-1)]
  normals=cand[:,:,3:5]
  disp=(q[:,None,[0,2]]-cand[:,:,[0,2]])
  dot=(normals*disp).sum(-1)
  ok=(np.abs(dot)<.325)&(dd<7.8)
  weight=ok*np.minimum(cand[:,:,5],26.)/(1.+.045*dd**2)
  pick=normals[np.arange(len(sel)),np.argmax(weight,axis=1)]
  coeff=(pick[:,None]*normals).sum(-1)
  weight*=abs(coeff)>.99845
  support=weight.sum(1)
  delta=((dot*coeff*weight).sum(1)/np.maximum(support,.001))
  confidence=np.clip((support-9.)/14.,0,1)*np.clip((.32-abs(delta))/.13,0,1)
  confidence*=np.clip(((weight>0).sum(1)-1.)/3.,0.,1.)
  motion[np.ix_(sel,[0,2])]=-pick*(delta*confidence)[:,None]
 a=np.linalg.norm(motion,axis=1)>.008
 motion[~a]=0
 return motion,int((a & (coverage>0)).sum()),int((a & (coverage==0)).sum())
c=w=0
with open('aligned.bin','wb') as dest:
 for index,r in enumerate(records):
  p,ix,raw=read(r)
  tex=src.read(r[3])
  motion,nc,nw=fit(p);c+=nc;w+=nw
  if nc+nw:
   # Unmodified UVs, imagery, connectivity and tile quantization.
   u=np.clip(np.rint((p+motion-r[7:10])/r[10:13]*65535),0,65535).astype('<u2')
   raw=u.tobytes()+raw[u.nbytes:]
  r[1]=dest.tell();block=zlib.compress(raw,4);r[2]=len(block)
  dest.write(block);dest.write(tex)
  if index%200==0:print(index,c,w,flush=True)
Path('aligned.js').write_text('export const tiles = '+json.dumps(records,separators=(',',':'))+';\n')
print('Crown vertices',c,'plane vertices',w)
