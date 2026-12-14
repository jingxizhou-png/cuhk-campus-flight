from planes11 import *
from scipy.ndimage import gaussian_filter, gaussian_filter1d, find_objects,label
from scipy.signal import find_peaks
groups=json.loads(Path('facets.json').read_text())
# Ownership of a visible survey triangle is unique.
data=np.load('faces.npz')
q,uv,tex=[data[k] for k in ['q','uv','tex']]
rng=np.random.default_rng(27094);S=5.
def stats():
 inds=np.zeros(len(q),int)-1;points=[]
 for j,(A,p,k) in enumerate(groups):inds[k]=j
 allids=np.where(inds>=0)[0];allids=allids[np.argsort(tex[allids])]
 for ids in np.split(allids,np.where(np.diff(tex[allids])>0)[0]+1):
  i=tex[ids[0]];im=image(i)
  a=q[ids];area=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)*.5
  ids=np.repeat(ids,np.maximum(1,np.rint(area*S*S*1.55).astype(int)))
  # Quasi-uniform samples for estimates of opening runs, not a new wall image.
  w=rng.uniform(0,1,(len(ids),2));w[w.sum(1)>1]=1-w[w.sum(1)>1]
  w=np.column_stack((1-w.sum(1),w))
  xyz=np.einsum('ij,ijk->ik',w,q[ids]);st=np.einsum('ij,ijk->ik',w,uv[ids])
  c=im[(st[:,1]*im.shape[0]).astype(int)%im.shape[0],(st[:,0]*im.shape[1]).astype(int)%im.shape[1],:3]
  points.append(np.column_stack((inds[ids],xyz,c)).astype(np.float32))
 pts=np.concatenate(points)
 print(len(pts),flush=True)
 pts=pts[np.argsort(pts[:,0])]
 np.save('sample11.npy',pts)
if __name__=='__main__':stats()
