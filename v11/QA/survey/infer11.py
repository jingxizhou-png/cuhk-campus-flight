"""Detect supported window runs and their projections on surveyed wall planes."""
import numpy as np, json
from pathlib import Path
from scipy.ndimage import gaussian_filter,gaussian_filter1d, label
from scipy.signal import find_peaks,peak_widths
import collections
groups=json.loads(Path('facets.json').read_text());S=5.
samples=np.load('sample11.npy',mmap_mode='r')
offsets=np.searchsorted(samples[:,0],np.arange(len(groups)+1))
def interval(b):
 t=np.where(np.diff(np.r_[False,b,False].astype(int)))[0]
 return t.reshape((-1,2))
def protected(x,z):
 # Already modelled individually. Keep all the dedicated photo meshes clear.
 return any(l<x<r and a<z<b for l,r,a,b in [
 (755,789,487,524),(-231,269,-96,67),(256,458,-47,68),(199,368,120,205),
 (578,751,576,749),(560,625,759,840),(610,726,294,396),
 (103,225,-702,-601),(-309,-183,-360,-241),(-99,8,-389,-275),
 (-83,45,-235,-73),(320,424,-249,-158),(343,437,297,359),
 (160,255,349,429),(486,610,5,160),(-406,-331,-475,-365)])
def analyse(j,g,debug=False):
 area,(x,z,nx,nz,w,lo,hi),ids=g
 if protected(x,z) or not (-533<x<970 and -849<z<800):return
 a=samples[offsets[j]:offsets[j+1]]
 if len(a)<2700:return
 X=np.floor(((a[:,1]-x)*nz-(a[:,3]-z)*nx+w/2)*S).astype(int)
 Y=np.floor((hi-a[:,2])*S).astype(int)
 W=int(np.ceil(w*S));H=int(np.ceil((hi-lo)*S))
 index=Y.clip(0,H-1)*W+X.clip(0,W-1)
 def grid(c=None):
  return np.bincount(index,weights=c,minlength=W*H).reshape(H,W)
 weights=gaussian_filter(grid().astype(float),1.1)
 rgba=np.stack([gaussian_filter(grid(ch),1.1)/np.maximum(.02,weights) for ch in a[:,4:].T],-1)
 luma=rgba @ [.28,.6,.12]
 mask=(weights>.55)&(rgba[:,:,1]<rgba[:,:,0]+23)
 rows=mask.sum(1)
 if np.max(rows)<24:return
 def avg(m,ax=1):
  return (luma*m).sum(ax)/np.maximum(1,m.sum(ax))
 L=avg(mask);A=rows>max(.46*np.max(rows),.3*W,19)
 if A.sum()<34:return
 idx=np.arange(len(A));L=np.interp(idx,idx[A],L[A])
 v=gaussian_filter1d(L,.9)
 y,info=find_peaks(-v,prominence=6.3,distance=10)
 if len(y)<2:return
 dy=np.diff(y)
 sep=dy[(dy>10)&(dy<28)]
 if not len(sep):return
 dist=float(np.median(sep));D=np.r_[30,dy,30]
 ok=np.minimum(abs(D[1:]-dist),abs(D[:-1]-dist))<3.75
 if ok.sum()<2:return
 if debug:print(j,round(x),round(z),int(w),int(hi-lo),y,info['prominences'].round(1))
 _,vals,t,b=peak_widths(-v,y,rel_height=.51)
 out=[]
 for i,mid in enumerate(y):
  if not ok[i] or not A[mid]:continue
  left=max(mid-dist*.39,t[i]);right=min(mid+dist*.39,b[i])
  if right-left<2.8 or right-left>24:continue
  top=int(np.floor(left));bot=int(np.ceil(right))
  fac=mask[top:bot]
  above=round(max(0,left-2));below=round(min(H-1,right+2))
  # Require both the dark return and a light band immediately adjacent.
  F=(mask[above] & mask[below] & (fac.mean(0)>.80))
  glass=(luma[top:bot]*fac).sum(0)/np.maximum(1,fac.sum(0))
  base=(luma[above]+luma[below])*.5
  contrast=base-glass
  if F.sum()<10:continue
  F&=(contrast>max(3,np.median(contrast[F])*.24))
  if F.sum()<9:continue
  suitable=gaussian_filter1d(F.astype(float),.96)>.48
  # Derive pitch from any repeated pier spacing or shadow gaps.
  valley=gaussian_filter1d(contrast,.61)
  bounds,_=find_peaks(-valley,distance=5,prominence=5.6)
  dv=np.diff(bounds);dv=dv[(dv>5)&(dv<22)]
  pitch=np.median(dv)/S if len(dv)>1 else 1.45
  for l,r in interval(suitable):
   if r-l<4:continue
   col=np.median(rgba[top:bot,l:r],axis=(0,1))
   frame=np.median(rgba[[above,below],l:r],axis=(0,1))
   if col.max()<22 or frame.mean()<col.mean()+4.4 or col[1]>col[0]+21 or col[0]>col[2]+57:continue
   y0=hi-right/S;y1=hi-left/S
   if y0<lo+.45 or y1>hi-.24:continue
   # Narrow patches usually delimit individual lights. Long ribbon bands
   # keep their surveyed extent, divided only at optically supported seams.
   w0=(r-l)/S
   n=max(1,int(round(w0/pitch)))
   out.append([round(l/S-w/2+.025,3),round(r/S-w/2-.025,3),round(y0,3),round(y1,3),n,*np.clip(np.rint(np.r_[col,frame]),0,255).astype(int).tolist()])
 if len(out)<2 or len(set(r[2]for r in out))<2:return
 return [j,*np.round([x,z,nx,nz],5).tolist(),out]
if __name__=='__main__':
 out=[a for i,g in enumerate(groups) if (a:=analyse(i,g,i<21))]
 Path('../../openings11.js').write_text('// Derived in world space from Lands Department survey samples. Values are local metres and measured sRGB.\nexport const openings='+json.dumps(out,separators=(',',':'))+';\n')
 print('faces',len(out),'bands',sum(len(o[-1])for o in out),'divisions',sum(r[4]for o in out for r in o[-1]))
 for name,x,z in [('est',363,611),('sino',237,433),('wong',271,498),('lks',-86,-819),('meng',441,-61),('fy',209,-200),('lee',58,234),('res',415,518),('art',100,60),('an',557,-42),('na',487,-157),('her',-218,-111)]:
  near=sorted([(np.hypot(o[1]-x,o[2]-z),o[0]) for o in out if groups[o[0]][0]>200])
  print(name,[i for d,i in near[:6] if d<70])
