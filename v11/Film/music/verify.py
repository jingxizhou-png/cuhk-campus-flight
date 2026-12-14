"""Crosswind Eleven. Check the actual PCM file, including across all cuts."""
from pathlib import Path
import wave, json, hashlib
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt
import pyloudnorm as pyln

path=Path('flight.wav')
with wave.open(str(path),'rb') as f:
    p=f.getparams()
    assert (p.nframes,p.nchannels,p.framerate,p.sampwidth)==(2304000,2,48000,2)
    pcm=np.frombuffer(f.readframes(p.nframes),'<i2').reshape(-1,2)
assert pcm.shape==(2304000,2)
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
# Interpolate at 4x for true peak, retaining all transitions. Measure both
# channels and keep the larger value for every original sample interval.
pk=np.zeros(len(y))
for ch in range(2):
    q=resample_poly(y[:,ch],4,1).reshape(-1,4)
    pk=np.maximum(pk,np.max(np.abs(q),axis=1))
def segment(start,end):
    q=part(y,start,end)
    return numbers(dict(start=start,end=end,lufs=meter.integrated_loudness(q),
        rms=rms(q),true_peak=db(part(pk,start,end).max()),corr=np.corrcoef(q.T)[0,1]))
cuts=[segment(k,k+4) for k in range(0,48,4)]
boundaries=[0,4,6.7,9.66,12,16,19,22,28,32,36,40,46,48]
sections=['opening','glide','ground_roll','acceleration','liftoff','left_bank',
          'right_bank','climbing_turn','airframe_reveal','dive','low_pullout',
          'flyaway','resolution']
cues={name:segment(a,b) for name,a,b in zip(sections,boundaries,boundaries[1:])}
scrub=sosfilt(butter(3,[670,4900],btype='bandpass',fs=sr,output='sos'),y,axis=0)
rise=rms(part(scrub,6.70,6.85))-rms(part(scrub,6.55,6.70))
global_stats=segment(0,48)
result=dict(title='Crosswind Eleven',bpm=120,bars=24,
    sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
    channels=p.nchannels,sample_rate=sr,bits=p.sampwidth*8,
    samples_per_channel=p.nframes,seconds=p.nframes/sr,
    lufs=global_stats['lufs'],dbfs=round(db(abs(y).max()),4),
    true_peak=global_stats['true_peak'],true_peak_oversampling=4,
    clipped=int(np.count_nonzero((pcm==-32768)|(pcm==32767))),
    corr=global_stats['corr'],dc=max(np.abs(y.mean(0))).item(),
    touchdown_scrub_gain_db=round(rise,3),by_cut=cuts,cues=cues)
assert -15<result['lufs']<-11
assert result['true_peak']<=-1 and result['clipped']==0
assert result['dc']<.0001 and result['corr']>0.2
assert all(c['lufs']>-26 and c['true_peak']<=-1 for c in cues.values())
assert result['touchdown_scrub_gain_db']>3
print({k:v for k,v in result.items() if k not in ('by_cut','cues')})
Path('audio_check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
