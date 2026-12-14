"""Estimate upright wall extents in the CUHK tile model; never edit imagery."""
import sys,json,zlib,numpy as np,io,os
from pathlib import Path
from scipy.spatial import cKDTree
from PIL import Image
from functools import lru_cache
src=Path('../..')
tiles=json.loads((src/'tiles.js').read_text().split(' = ')[1].strip()[:-1])
atlas=open(src/'atlas.bin','rb')
@lru_cache(maxsize=16)
def image(index):
 t=tiles[index];atlas.seek(t[1]+t[2])
 return np.asarray(Image.open(io.BytesIO(atlas.read(t[3]))).convert('RGB'))
def read(t):
 n,off,sz,l,count,ic,wide,x,y,z,dx,dy,dz=t
 atlas.seek(off)
 raw=zlib.decompress(atlas.read(sz))
 p=np.frombuffer(raw,'<u2',count*3).reshape(-1,3)*[dx/65535,dy/65535,dz/65535]+[x,y,z]
 ix=np.frombuffer(raw,('<u4' if count>65535 else '<u2'),ic,count*(14 if wide else 10)).reshape(-1,3)
 uv=np.frombuffer(raw,('<f4' if wide else '<u2'),count*2,count*6).reshape(-1,2)/(1 if wide else 65535)
 q=p[ix]
 n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);l=np.linalg.norm(n,axis=1)
 mask=(l>.052)&(np.abs(n[:,1])<l*.109)
 return q[mask],uv[ix[mask]],n[mask][:,[0,2]],l[mask]*.5
def extract():
 data=[read(t)for t in tiles];tex=np.repeat(np.arange(len(tiles)),[len(r[0]) for r in data])
 q,uv,n,A=[np.concatenate(z)for z in zip(*data)]
 n/=np.linalg.norm(n,axis=1)[:,None]
 m=q.mean(axis=1);xz=m[:,[0,2]];tree=cKDTree(m)
 order=np.argsort(-A);used=np.zeros(len(A),bool);groups=[]
 print(len(q),'facets',flush=True)
 for i in order:
  if A[i]<6.:break
  if used[i]:continue
  ids=np.asarray(tree.query_ball_point(m[i],64));ids=ids[~used[ids]]
  ids=ids[((n[ids]@n[i])>.995)&(abs((xz[ids]-xz[i])@n[i])<.27)]
  if A[ids].sum()<83:continue
  ax=n[i]
  for step in range(2):
   u=q[ids][:,:,[0,2]].reshape((-1,2));w=A[ids].repeat(3)
   a=np.average(u,axis=0,weights=w);M=u-a
   v=np.linalg.eigh(M.T@(M*w[:,None]))[1][:,0];v*=np.sign(ax@v)
   ids=ids[(abs((xz[ids]-a)@v)<.18)&(abs((q[ids][:,:,[0,2]]-a)@v).max(axis=1)<.34)]
   if not len(ids):break
  if len(ids)<3 or A[ids].sum()<83:continue
  # Split buildings with a common orientation where a street separates the footprints.
  t=np.array([v[1],-v[0]]);xx=(q[ids][:,:,[0,2]]-a)@t
  l=xx.min(axis=1);h=xx.max(axis=1);s=l.argsort()
  splits=np.where(l[s][1:]-np.maximum.accumulate(h[s])[:-1]>1.6)[0]+1
  sel=next((k for k in np.split(s,splits)if i in ids[k]),None)
  if sel is None:continue
  ids=ids[sel];xx=xx[sel]
  used[ids]=True
  x0,x1=xx.min(),xx.max();y0,y1=q[ids,:,1].min(),q[ids,:,1].max()
  w=x1-x0;h=y1-y0;area=A[ids].sum()
  if w<6.0 or h<7.3 or area<100 or area/(w*h)<.36: continue
  origin=a+(x0+x1)*.5*t
  groups.append((round(float(area)),[*origin,*v,w,y0,y1],ids))
 groups.sort(key=lambda q:-q[0])
 print('groups',len(groups),'m2',sum(a for a,b,c in groups),flush=True)
 np.savez('faces.npz',q=q,uv=uv,tex=tex)
 Path('facets.json').write_text(json.dumps([[a,np.round(b,5).tolist(),ids.tolist()]for a,b,ids in groups]))
if __name__=='__main__':extract()
