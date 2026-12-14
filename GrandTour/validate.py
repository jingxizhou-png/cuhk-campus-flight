from pathlib import Path
from itertools import groupby
import json,math,re,hashlib,subprocess,wave
import numpy as np
F=30
expected=108*F
def ffmpeg(*args):
 f='ffmpeg'
 return subprocess.run([str(f),'-nostdin','-hide_banner',*args],capture_output=True,check=True)
root=Path('../outputs')
film=root/'CUHK Campus v11 - Grand Tour.mp4'
trace=json.load(open('airtrace.json'))
assert len(trace)==expected
log=Path('capture.txt').read_text()
assert 'log aircraft visible 3240' in log and 'DONE { count: 3240, encoded: 3240, loaded: 3, failed: 0 } []' in log
assert all(v[0]==i and v[10]<.90 and abs(v[4])<.9 and abs(v[3])<.9 for i,v in enumerate(trace))
chaps=json.load(open('chapters.json'))
assert len(chaps)==22
for (j,g),c in zip(groupby(trace,key=lambda v:v[1]),chaps):
 group=list(g)
 assert group[0][0]==c['start']*F and group[-1][2]==len(group)-1
 assert group[-1][0]+1 == (chaps[j+1]['start']*F if j+1<len(chaps) else expected)
mall=trace[74*F:92*F]
assert len(mall)==540
for t,r in enumerate(mall):
 f,shot,k,u,v,bank,pitch,speed,rise,wheels,edge,x,y,z,gear,compression=r
 assert (120<=t<390) == wheels
 if wheels:
  assert 75<x<250 and abs(z-1)<.02 and 101.7<y<102.1 and gear==1 and 0<compression<1
 if 296<=t<=340:assert speed==0
 if t>=342 and t<=390:assert speed>mall[t-1][7]
 if t>0:
  residual=abs(math.hypot(x-mall[t-1][11],z-mall[t-1][13])*F-.5*(speed+mall[t-1][7]))
  assert residual<.092,(t,residual)
  assert abs(y-mall[t-1][12])<.78
assert mall[-1][14]==0 and mall[-1][12]>140
print('Mall complete, sustained roll',sum(q[9] for q in mall),'frames. Contact, stop, power-up, lift-off')
for t in [120,296,341,390]:
 print(round(74+t/30,4),'s',round(mall[t][7]*3.6,2),'km/h',list(map(lambda v:round(v,3),mall[t][11:16])))
check=ffmpeg('-i',str(film),'-vn','-c:a','pcm_s16le','-ar','48000','-f','s16le','-')
meta=check.stderr.decode().split("Stream mapping:")[0]
ch=[float(v) for v in re.findall(r'Chapter #0:\d+: start (\d+\.\d+),',meta)]
assert ch==[q['start'] for q in chaps],ch
assert '3840x2160' in meta and '30 fps' in meta
with wave.open('score/flight.wav') as wav:source=np.frombuffer(wav.readframes(wav.getnframes()),'<i2').reshape(-1,2)
final=np.frombuffer(check.stdout,'<i2').reshape(-1,2)
assert abs(len(final)/48000-108)<.03
assert np.max(np.abs(final.astype('i4')))<32767
for sec in (6.7,11.87,32,44,74,78,83.87,85.37,87,92,107.5):
 j=round(sec*48000)
 def sample(x):return x[j-12000:j+12000,:].astype(float).flatten()
 corr=np.corrcoef(sample(source),sample(final))[0,1]
 assert corr>.965,(sec,corr)
 print('audio',sec,'s',round(corr,5))
print('Verified',len(trace),'frames and',len(ch),'chapters',round(len(final)/48000,3),'seconds AAC')
