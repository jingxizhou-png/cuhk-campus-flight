"""Inspect the delivered PCM file, including the music edit boundaries."""
from pathlib import Path
import wave, json, hashlib
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt
import pyloudnorm as pyln
from compose import cues

path=Path('flight.wav')
with wave.open(str(path),'rb') as f:
    p=f.getparams()
    assert (p.nframes,p.nchannels,p.framerate,p.sampwidth)==(5184000,2,48000,2)
    pcm=np.frombuffer(f.readframes(p.nframes),'<i2').reshape(-1,2)
assert pcm.shape==(5184000,2)
y=pcm.astype(np.float64)/32768
sr=p.framerate
meter=pyln.Meter(sr)
def db(x):
    return float(20*np.log10(max(x,1e-12)))
def rms(x):
    return db(np.sqrt(np.mean(x*x)))
def numbers(a):
    return {k:round(float(v),4) for k,v in a.items()}
def part(x,a,b):
    return x[round(sr*a):round(sr*b)]
# Continuous 4x reconstruction, including the transitions.
pk=np.zeros(len(y))
for ch in range(2):
    q=resample_poly(y[:,ch],4,1).reshape(-1,4)
    pk=np.maximum(pk,np.max(np.abs(q),axis=1))
    del q
def segment(start,end):
    q=part(y,start,end)
    return numbers(dict(start=start,end=end,lufs=meter.integrated_loudness(q),
        rms=rms(q),true_peak=db(part(pk,start,end).max()),corr=np.corrcoef(q.T)[0,1]))
cuts=[segment(k,k+4) for k in range(0,108,4)]
boundaries=[0,4,cues.road_touch,9.66,cues.road_lift,16,19,22,28,32,38,44,50,56,62,68,
            74,cues.mall_touch,cues.mall_stop,cues.mall_power,cues.mall_lift,92,96,100,106,108]
sections=['opening','glide','ground_roll','acceleration','liftoff','left_bank',
          'right_bank','climbing_turn','airframe_reveal','lake','chung_chi',
          'engineering','science','colleges','new_asia','united','mall_approach',
          'mall_braking','mall_stopped','mall_acceleration','mall_climb','dive','low_pullout',
          'flyaway','resolution']
assert len(sections)+1==len(boundaries)
timeline={name:segment(a,b) for name,a,b in zip(sections,boundaries,boundaries[1:])}
scrub=sosfilt(butter(3,[670,4900],btype='bandpass',fs=sr,output='sos'),y,axis=0)
def chirp(at):
    return round(rms(part(scrub,at,at+.15))-rms(part(scrub,at-.15,at)),3)
global_stats=segment(0,108)
result=dict(title='Crosswind Eleven · Campus Tour',bpm=120,bars=54,
    sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
    channels=p.nchannels,sample_rate=sr,bits=p.sampwidth*8,
    samples_per_channel=p.nframes,seconds=p.nframes/sr,
    lufs=global_stats['lufs'],dbfs=round(db(abs(y).max()),4),
    true_peak=global_stats['true_peak'],true_peak_oversampling=4,
    clipped=int(np.count_nonzero((pcm==-32768)|(pcm==32767))),
    corr=global_stats['corr'],dc=max(np.abs(y.mean(0))).item(),
    road_chirp_db=chirp(cues.road_touch),mall_chirp_db=chirp(cues.mall_touch),
    cues_samples={k:int(round(at*sr)) for k,at in vars(cues).items()},
    join_measurements={f'{at}s':segment(at-.45,at+.45) for at in (32,92)},
    by_cut=cuts,cues=timeline)
print({k:v for k,v in result.items() if k not in ('by_cut','cues')})
for name,q in timeline.items():print('%-20s %6.2fs %7.2f LUFS %7.2f dBTP'%(name,q['start'],q['lufs'],q['true_peak']))
assert -15<result['lufs']<-11
assert result['true_peak']<=-1 and result['clipped']==0
assert result['dc']<.0001 and result['corr']>.2
assert all(c['lufs']>-26 and c['true_peak']<=-1 for c in timeline.values())
assert min(result['road_chirp_db'],result['mall_chirp_db'])>3
Path('audio_check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
