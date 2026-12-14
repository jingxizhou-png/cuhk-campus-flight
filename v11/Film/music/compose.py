"""Crosswind Eleven | CUHK, take 11. 120 BPM, 24 measures.
Original instrumental and synchronized propeller, road and airflow foley.
The CU-11 flies a new score in C minor and E flat, built with the same
synth rack as Slipstream over Tolo. Curves are timed to the stunt cut.
From this directory: python compose.py. Output: flight.wav, stereo 48 kHz.
Reference packages: Python 3.14.6, NumPy 2.5.5, SciPy 1.18.1, pyloudnorm 0.2.0.
All sounds are synth voices, noise or physical percussion envelopes.
Run with Python 3 + NumPy + SciPy + pyloudnorm.
"""
import numpy as np, wave, time
from scipy.signal import butter, sosfilt, oaconvolve, resample_poly
from scipy.ndimage import maximum_filter1d
import pyloudnorm as pyln
tic=time.time()
rng=np.random.default_rng(11364321)
sr=48000; dur=48; n=sr*dur
tape=np.arange(n)/sr
pi=np.pi; tau=2*pi
def bus(): return np.zeros((n,2),np.float32)
pads,lead,arp,bass,kit,hats,fx,room,delay=[bus() for i in range(9)]
def seconds(d): return np.arange(round(sr*d))/sr
def tone(m):return 440*2**((m-69)/12)
def osc(p):return np.sin(tau*p)
def noise(t):return rng.normal(0,1,len(t))
def env(t,a=.01,r=.02): return np.minimum(t/a,1)*np.minimum((t[-1]-t)/r,1)
def filt(x,cut,kind='low',order=2):return sosfilt(butter(order,cut,kind,fs=sr,output='sos'),x,axis=0)
def band(x,l,h,order=2):return filt(x,[l,h],'bandpass',order)
def rms(x):return np.sqrt(np.mean(x*x)+1e-15)
def norm(x):return x/rms(x)
def pan(x,pos=0):
    a=(pos+1)*(pi/4)
    return np.stack([np.cos(a)*x,np.sin(a)*x],axis=1)
def add(dst,start,sig,gain=1,p=0,rv=0,dl=0):
    i=round(start*sr); a=max(0,-i);b=min(n-i,len(sig))
    if b<=a:return
    snd=sig[a:b]*gain
    if snd.ndim==1:snd=pan(snd,p)
    sl=slice(i+a,i+b)
    dst[sl]+=snd
    if rv>0:room[sl]+=snd*rv
    if dl>0:delay[sl]+=snd*dl
def mark(s):print(s,round(time.time()-tic,2),flush=True)
# Low note, warm voicing, higher counterpoint pitch pool.
chords={
 'Cm9': (36,[51,55,58,62,67],[60,62,63,67,70,72,75]),
 'CmG': (31,[48,55,58,63,67],[60,62,63,67,70,72,75]),
 'Ab9': (32,[51,55,58,60,65],[60,63,67,68,70,75,79]),
 'Fm9': (29,[48,56,60,63,67],[60,63,65,67,68,72,75]),
 'Eb':  (39,[51,55,58,62,67],[58,62,63,67,70,74,75]),
 'EbG': (31,[51,55,58,63,65],[58,63,65,67,70,75,79]),
 'EbBb':(34,[51,55,58,63,67],[58,63,65,67,70,75,79]),
 'Bbs': (34,[53,56,60,63,70],[58,60,63,65,68,72,75]),
 'Bb':  (34,[53,58,62,65,72],[58,60,62,65,70,72,74]),
 'Gm':  (31,[50,55,58,62,65],[58,62,65,67,70,74,77]),
 'G7':  (31,[50,53,59,62,67],[59,62,65,67,71,74,77]),
 'Eb6': (39,[51,55,60,65,70],[60,63,65,67,70,72,75])}
# Two seconds per measure at 120 BPM. A pair of names means a change
# halfway through the measure. The climb pushes through to the major key.
progression=['Ab9','CmG','Fm9','Bbs Bb','Ab9','Gm G7',
             'Cm9','Ab9','EbG','Bb','Fm9','Ab9 Bb','Cm9','EbG',
             'Ab9','Bbs Bb','Cm9','Gm G7','Ab9','Bb','Eb','Fm9','Ab9 Bb','Eb6']
active=set(range(6,14))|set(range(16,22))
def chordAt(time):
    b=int(time//2);p=progression[b].split()
    return chords[p[min(len(p)-1,int(time-2*b))]]
def wavebank(t,phase,opening,colour):
    # Limited additive analogue oscillator. The filter blooms across
    # the partials on every new chord. Harmonics above the cutoff taper.
    s=osc(phase)
    for h in range(2,13):
        s+=osc(phase*h+.017*colour*h)*((1 if h%2 else .86)*h**(-1.03))*(opening**((h-1)*.32))
    return s
def cloud(start,m,length,level):
    b=int(start//2)
    end=b==23
    t=seconds(length+(.0 if end else .52))
    envl=env(t,.12 if b not in active else .085,.57 if not end else 1.32)**1.24
    envl*=.78+.22*np.exp(-t*3.)
    if end:envl*=np.exp(-t*.98)
    aperture=.28+.49*(1-np.exp(-t*7))*np.exp(-.77*t)
    if b in active:aperture+=.147*(1+osc(t*2-.2))
    f=tone(m)
    for i,(cents,p) in enumerate([(-7,-.85),(5.5,.78),(.2,0)]):
        drift=.017*osc(t*(.53+rng.random()*.7)+rng.random())
        ph=rng.random()+f*2**(cents/1200)*t+drift
        s=wavebank(t,ph,aperture,i+1)
        add(pads,start,s*envl,level*(1 if i<2 else .73),p,.29)
for b,entry in enumerate(progression):
    names=entry.split()
    for k,name in enumerate(names):
        start=2*b+k*2/len(names);span=2/len(names)
        for j,m in enumerate(chords[name][1]):
            cloud(start,m,span,.076*(1.19 if b in (0,1,4,5,14,15,23) else 1)*(1-.066*j))
mark('pads')
# Felt mallet + tape-transient. The tonic reappears as a high answer
# instead of repeating the opening pitch at every change.
def key(start,m,d,g,p,wet=.42):
    t=seconds(d+.55)
    f=tone(m)
    ph=f*t+.198*np.exp(-t*113)
    e=env(t,.002,.61)*np.exp(-2.9*t)
    s=(osc(ph+.084*osc(2*ph)*np.exp(-4*t))+.34*osc(2.002*ph+.02)+.14*osc(2.996*ph-.11)*np.exp(-4*t)+.11*osc(5.02*ph+.15)*np.exp(-9*t))
    s+=.019*noise(t)*np.exp(-t*95)
    add(arp,start,s*e,g,p,wet,.23)
for b in [0,1,2,3,4,5,14,15,22,23]:
    notes=chordAt(2*b)[1]
    for i,m in enumerate(notes):key(2*b+i*.018,m,1.55,.096*(1-.05*i),i*.17-.4,.52)
for b in list(range(2,14))+list(range(15,23)):
    pattern=[[0,3,None,1,None,4,6,None,2,3,1,None,0,4,None,1],
             [0,1,None,3,2,None,5,None,3,1,0,None,4,2,None,3],
             [1,None,3,2,None,5,3,0,2,None,4,3,None,1,2,5]][b%3]
    for j,ix in enumerate(pattern):
        if ix is None or b==3 or b in [13] and j>=12 or b==22 and j>8:continue
        pos=b*2+j*.125+(.014 if j%2 else 0)
        m=chordAt(pos)[2][ix]
        if b>=15 and j in (2,7,9,15):m+=12
        key(pos,m,.25,.07*(.7+.3*rng.random())*(1 if b in active else .68),.68*osc(j*.186+b*.2),.23)
mark('keys')
# Main motif. Values in eighth-note pulses, trailing notes span breaths.
hook=[
[(0,67,1.23),(1.5,72,2.17),(4,70,.84),(5,75,1.14),(6.5,74,1.14)],
[(0,72,2.68),(3,67,.69),(4,63,1.51),(6,65,1.31)],
[(0,67,1.31),(1.5,70,.73),(2.5,75,1.22),(4,77,1.76),(6,75,1.33)],
[(0,74,1.84),(2.5,70,1.16),(4,65,1.52),(6,62,1.21)],
[(0,63,.87),(1,65,1.41),(2.75,68,1.13),(4,72,2.09),(6.5,70,1.27)],
[(0,67,1.65),(2,68,1.44),(4,70,1.11),(5.5,74,1.71)],
[(0,75,1.2),(1.5,79,2.06),(4,77,1.1),(5.5,75,1.32),(7,72,.81)],
[(0,70,1.57),(2,67,1.15),(3.5,70,1.98),(6,75,1.29)]]
# Contract the pitch range in the dive, release it over the low pass.
reprise=[
[(0,79,1.29),(1.5,75,1.44),(3.5,72,1.23),(5,70,1.13),(6.5,67,1.2)],
[(0,65,1.92),(2.5,62,1.28),(4,59,2.15),(6.5,62,.89)],
[(0,63,1.24),(1.5,67,1.61),(3.5,72,1.39),(5.5,75,1.98)],
[(0,77,1.42),(2,74,.79),(3,70,2.02),(5.5,74,1.82)],
hook[2],[(0,72,2.24),(2.5,68,1.34),(4.5,65,1.03),(6,63,1.55)]]
def flute(start,m,beats,g,bend=0,soft=False):
    span=.25*beats
    t=seconds(span+.19)
    amp=env(t,.024 if soft else .013,.211)**1.2
    amp*=.59+.41*np.exp(-t*6.)
    vib=(1-np.exp(-t*3.))*.019*osc(5.24*t)
    f=tone(m)
    nudge=(2**(bend/12)-1)*.023*f*(1-np.exp(-t/.023))
    for cent,seat,strength in [(0,0,1),(-8,-.58,.49),(7,.61,.49)]:
        phi=f*2**(cent/1200)*t+vib+nudge+rng.random()
        breath=osc(phi+.109*osc(phi-.12)+.035*osc(2*phi)*np.exp(-t*4))
        s=breath+.375*osc(phi*2+.118)+.21*osc(phi*3+.32)+.086*osc(phi*4+.11)+.06*osc(phi*6)*np.exp(-t*3.2)
        s+=.124*osc(phi*.5+.05)
        # Bright, opening harmonics follow the accent of each attack.
        if not soft:
            s+=(.095*osc(5*phi+.072)+.061*osc(7*phi)+.037*osc(8*phi+.16))*np.exp(-t*5)
        add(lead,start,s*amp,strength*g,seat,.31 if not soft else .67,.195)
    # A lower reed and bright brushed transient open on the climb.
    if not soft and 11.99<start<44:
        for off,seat in [(-.0015,-.52),(.0015,.52)]:
            phi=.5*f*(1+off)*t+.5*nudge+.33*vib
            lowreed=(osc(phi)+.35*osc(3*phi+.03)+.19*osc(5*phi-.05))
            body=env(t,.051,.165)*(.43+.57*np.exp(-t*7))
            add(lead,start,lowreed*body,.327*g,seat,.21)
    key(start,m,.22,g*.52,.11,.38)
def play(b,seq,g):
    prev=None
    for j,line in enumerate(seq):
        for off,m,d in line:
            bend=0 if prev is None else np.clip((prev-m)*.57,-2.2,1.4)
            flute((b+j)*2+off*.25,m,d,g*(1 if off==0 else .89),bend)
            prev=m
play(6,hook,.221)
play(16,reprise,.247)
for pos,m,d in [(0.04,67,1.21),(.47,72,2.27),(1.23,70,1.74),(2.02,67,2.34),(2.99,63,1.24),(3.44,65,1.36),
                (4.02,68,2.61),(5.17,65,1.92),(6.03,63,1.45),
                (8.04,63,1.44),(8.61,67,2.1),(9.34,72,1.36),(10.04,70,1.63),(10.65,67,1.24),(11.08,71,2.12),
                (28.04,75,2.64),(28.94,72,1.54),(29.41,67,1.43),(30.15,65,1.47),(30.64,70,1.4),(31.12,74,2.49)]:
    flute(pos,m,d,.139,-.24,True)
for pos,m,d,g in [(44,67,1.22,.182),(44.38,72,1.64,.203),(45,70,1.83,.188),(45.56,74,1.16,.204),(46,75,3.84,.198)]:
    flute(pos,m,d,g,-.31)
for pos,m in [(.105,75),(1.77,79),(4.35,72),(10.52,77),(12.61,79),(14.59,75),(15.76,72),(18.96,77),
              (22.91,80),(24.78,79),(25.59,75),(28.42,79),(32.79,75),(34.92,74),(38.73,82),(40.84,79),(43.22,77),(46.06,79),(46.126,82)]:
    key(pos,m,.84,.094,-.52,.56)
# Rhythmic side-channel plucks brighten each apex of the two rolls.
def shimmer(start,seat,m,d,g):
    t=seconds(d+.16)
    f=tone(m)
    phase=f*t+.117*np.exp(-83*t)
    body=osc(phase)+.45*osc(phase*2.01+.17)+.25*osc(phase*3.997+.27)
    body+=.121*osc(phase*5.004+.062)*np.exp(-11*t)
    add(arp,start,body*env(t,.0017,.13)*np.exp(-8*t),g,seat,.42,.32)
for start,direction in [(16,-1),(19,1),(22,1),(24,-1),(26,1),(32,-1),(34,1),(36,-1),(38,1)]:
    m=chordAt(start)[2]
    order=[2,4,5,6,5,3,1,2] if start not in (32,34) else [6,5,3,2,4,2,1,0]
    for j,idx in enumerate(order):
        seat=direction*osc(.25+j/11)*.73
        shimmer(start+.041+.125*j,seat,m[idx]+(12 if j in (2,5) else 0),.159,.061)

mark('motif')
# Mono low end with octave accents on the syncopations.
def low(start,m,duration,g,slide=0,soft=False):
    t=seconds(duration+.047)
    f=tone(m)
    p=f*t-f*.039*(1-2**(slide/12))*(1-np.exp(-t/.039))
    e=env(t,.012,.064)**1.03
    warmth=osc(p)+.26*osc(2*p-.027)+.17*osc(3*p+.11)+.045*osc(4*p-.19)
    edge=.3 if soft else 1
    warmth+=edge*(.109*osc(5*p)+.097*osc(6*p+.07)+.06*osc(8*p))*np.exp(-t*3)
    add(bass,start,np.tanh(warmth*1.27)*e*(.85+.15*np.exp(-6*t)),g)
    # faint beating detuned fifth harmonic on the sides, bass stays mono
    for c,p in [(-.003,-.7),(.003,.7)]:
        add(bass,start,osc(3*f*t*(1+c))*e,g*.059,p)
for b in range(24):
    if b in active:
        pat=[(0,2.45,0),(3,2.8,0),(6,1.7,12),(8,2.4,0),(11,2.55,0),(14,1.6,7)] if b%2==0 else [(0,2.42,0),(3,1.88,0),(5.65,1.92,7),(8,2.68,0),(11,1.43,12),(13,2.56,0)]
        for j,d,a in pat:
            if b==13 and j>=11: continue
            start=b*2+.125*j
            root=chordAt(start)[0]
            if b in (11,17) and a==7:a=0
            low(start,root+a,.125*d,.525*(.73 if a else 1),-2.4 if a else 0)
    else:
        names=progression[b].split()
        for j,name in enumerate(names):
            s=2*b+j*2/len(names)
            length=2/len(names)*(.78 if b in [3,15,23] else .99)
            low(s,chords[name][0],length,.32 if b<6 or b in (14,15) else .435,0,True)
mark('sub')
duck=np.ones(n,np.float32)
def kick(start,g=1):
    t=seconds(.53)
    p=49.1*t+3.92*(1-np.exp(-t*29))+1.47*(1-np.exp(-t*125))
    s=osc(p)*np.exp(-t*8.09)
    s+=.194*osc(2*p)*np.exp(-t*26)+.138*osc(p*3+.06)*np.exp(-t*37)
    s+=.129*band(noise(t),1900,7850)*np.exp(-t*340)
    add(kit,start,np.tanh(1.6*s)*env(t,.00086,.209),.96*g)
    i=round(sr*start)
    pump=1-g*.899*np.exp(-np.maximum(0,t-.035)*13.7)
    duck[i:i+len(t)]=np.minimum(duck[i:i+len(t)],pump)
    ramp=min(362,i)
    if ramp:duck[i-ramp:i]=np.minimum(duck[i-ramp:i],np.linspace(1,pump[0],ramp))
def snare(start,g=1,ghost=False):
    t=seconds(.39)
    p=(189+2*rng.normal())*t+1.15*(1-np.exp(-t*63))
    body=(osc(p)*.66+osc(p*1.61)*.189+osc(p*2.55)*.064)*np.exp(-t*20)
    s=band(noise(t),975,10500)*np.exp(-t*19)
    s+=band(noise(t),540,2400)*np.exp(-t*15)
    add(kit,start,np.tanh(.8*s+1.4*body)*env(t,.001,.083),g*.512,0,.24)
    if ghost:return
    for i,p in enumerate([-.39,.35,-.24,.49]):
        tt=seconds(.193)
        s=band(noise(tt),960,8840,3)*np.exp(-tt*(72 if i<3 else 17.7))
        add(kit,start-.012+i*.008,s*env(tt,.0009,.057),g*.201,p,.55)
def hat(start,g,pos,life=.045):
    t=seconds(life*4+.021)
    rings=sum(osc(t*f+rng.random()) for f in [4298,5401,6459,8300,9764,12157])
    s=band(noise(t)+.079*rings,7930,17700)
    add(hats,start,s*env(t,.0007,.02)*np.exp(-t/life),g*.202,pos,.16)
def metallic(start,g):
    t=seconds(.133)
    a=osc(t*548+.26*osc(t*1177))*np.exp(-t*55)
    a+=.67*osc(t*1547)*np.exp(-t*43)+.34*osc(t*2217)*np.exp(-t*73)
    a+=.14*noise(t)*np.exp(-t*129)
    add(hats,start,a*env(t,.0007,.027),.143*g,.46*(-1 if int(4*start)%3==0 else 1),.33,.23)
for b in range(24):
    at=2*b
    if b in active:
        # Broken two-step on the first pass, open up on the return.
        hits=[[0,6,10],[0,3,7,10,14],[0,6,8,11],[0,3,8,10,13]][b%4]
        if b==13:hits=[0,6,8]
        if b in (8,10,12,16,18,20):hits=[0,4,8,11,14]
        if b in (9,17,19):hits=[0,3,6,8,12,14]
        for j in hits:
            kick(at+j*.125,1 if j%8==0 else .76 if j%2 else .91)
        for j in (4,12):
            if b==13 and j==12:continue
            snare(at+j*.125+.008,1 if j==12 else .85)
        if b in (7,9,11,12,17,19,21):
            snare(at+.887,.29,True)
            metallic(at+1.88,.67)
        for j in [0,2,3,5,6,8,9,10,11,13,14,15]:
            if b==13 and j>=11:continue
            life=.024
            if j in [6,14]:life=.058+.022*rng.random()
            vel=.827 if j%2==0 else .35
            if j%8==0:vel=.418
            hat(at+.125*j+(.013 if j%2 else 0)+.002*rng.random(),vel,.47*osc(b*.5+j*.17),life)
        for j in ([5,11] if b%2 else [3,13,14]):
            if b!=13:metallic(at+j*.125+.023,.55+.23*rng.random())
    elif b in [2,4,5,15]:
        if b!=15:kick(at,.72)
        for j in [2,6,9,10,14]: hat(at+.125*j,.64,-.35 if j in (2,6) else .35,.026)
        for j in [3,7,11]:metallic(at+.125*j,.71)
        if b in (5,15):
            for j in range(7):
                snare(at+1+j*.121,.14+.071*j,True)
    elif b==3:
        kick(at,.53)
        hat(at+.24,.58,.26,.046)
        # Leave 6.53–7.22 completely clear for the tire cue.
        metallic(at+1.54,.49)
    elif b in [0,14,22,23]:
        kick(at,.67 if b!=22 else .92)
        if b==22:
            kick(at+1,.77)
            snare(at+.5,.85)
            hat(at+.21,.81,.38,.103)
for z in [8.74,9.24,9.75,10.51,10.875,11.25,11.5]:
    kick(z,.39+.13*(z-8.74))
for b in [7,10,13,17,19,21]:
    for j in range(3):
        snare(b*2+1.728+j*.064,.21+j*.081,True)
# New snare rushes break into the climbing turn and the pull-up.
for target,number in [(16,3),(22,5),(32,4),(36,7),(40,3)]:
    for i in range(number):
        snare(target-(number-i)*.0605,.108+.31*i/number,True)
for pos in [16.38,17.58,19.39,20.62,22.34,23.76,24.625,26.87,32.57,34.76,36.67,38.43]:
    t=seconds(.324)
    body=osc(123*t+2.28*(1-np.exp(-38*t)))+.31*osc(198*t+.398)
    add(kit,pos,np.tanh(body)*np.exp(-15*t)*env(t,.001,.12),.287,.32*osc(.25*pos),.238)
mark('kit')
# Filtered air and Doppler sweeps move across the frame on the cuts.
def passing(start,wide,force,direction):
    head,tail=.735*wide,1.104*wide
    t=seconds(head+tail);m=t-head
    loud=np.exp(-np.abs(m)/(.214*wide))
    q=noise(t)
    br=norm(band(q,175,1650));sh=norm(band(q,3400,13000))
    swell=(br+.423*sh*loud)*env(t,.19,.42)*loud
    add(fx,start-head,swell,.066*force,np.tanh(m*5/wide)*direction,.34)
    s=.6*osc(t*94.5+6*np.tanh(m*5.4))+.4*osc(t*141+11*np.tanh(m*4.8))
    add(fx,start-head,s*env(t,.63*wide,.9*wide)*loud,.147*force,direction*.28,.51)
for i in range(1,12):
    width=[1.2,.76,1.07,.82][i%4]
    passing(i*4,width,.98 if i in (1,2,6,7,11) else .591,(-1)**i)
for pos,span in [(4,1.53),(12,2.27),(16,1.9),(22,1.57),(28,2.68),(32,1.387),(36,2.14),(40,1.58),(46,2.49)]:
    t=seconds(span)
    u=t/span
    for side in [-1,1]:
        air=noise(t)
        wash=norm(band(air,450,1950))*(1-u)+norm(band(air,4450,14600))*(u**1.85)
        a=osc(123*t*2**u*(1+.005*side)+.26*osc(5*t))
        add(fx,pos-span,wash*u**2.5*env(t,.15,.068),.071,.76*side,.35)
        add(fx,pos-span,a*u**2*env(t,.12,.348),.029,.48*side,.69)
for pos in (0,8,12,16,22,28,32,36,40,46):
    d=1.73 if pos in (0,12,28,46) else .95
    t=seconds(2.54)
    for side in [-1,1]:
        splash=band(noise(t),5690,15500)
        splash+=band(noise(t),1500,5000)*.4
        add(fx,pos,splash*env(t,.009,.51)*np.exp(-t*2.76/d),.126,side*.82,.37)
    if pos in (0,12,28,36,46):
        thump=osc(t*36.709+2.41*(1-np.exp(-t*7.2)))
        add(fx,pos,thump*env(t,.036,.8)*np.exp(-t*4),.368)
mark('transitions')
# Room and tape returns.
echo=bus()
for taps in range(1,5):
    j=int(taps*.375*sr)
    echo[j:]+=delay[:-j,::(-1 if taps%2 else 1)]*.55**(taps-1)
echo=band(echo,290,6300)
room+=echo*.62
hall=bus()
for i in range(2):
    t=seconds(2.815)
    decay=np.exp(-2.54*t)
    impulse=noise(t)*decay*(1-np.exp(-t*50))
    impulse/=np.linalg.norm(impulse)
    predelay=round(sr*(.028+.007*i))
    impulse[:predelay]=0
    for j,g in [(.022,.169),(.052,-.173),(.065,.11),(.088,.091),(.127,-.083)]:
        impulse[round(j*sr+i*112)]+=g
    src=room[:,i]*.75+room[:,1-i]*.35
    hall[:,i]=oaconvolve(src,impulse)[:n]
hall=band(hall,215,7400)
mark('hall')
# Mix bus and validation. Conservative soft knee on transients, followed
# by a stereo-linked lookahead. Preserve the first 24 ms of the drums.
D=duck[:,None]
def db(x):return 20*np.log10(np.maximum(x,1e-12))
# Detuned tape reflection, shimmery gated oscillator and transient lift
def spread(z,w):return z.mean(1,keepdims=True)*(1-w)+z*w
def chorus(z,ms,rate):
    offset=np.arange(n,dtype=np.float32)
    return np.column_stack([np.interp(offset-(ms+1.97*osc(rate*tape+.36*j))*48, offset,z[:,1-j]) for j in range(2)])
auto=np.interp(tape,[0,11.91,12,27.53,27.89,31.85,32,43.81,44.2,46.5],[0,0,.91,.91,.1,.1,1,1,.22,.0])[:,None]
gated=(.20+.80*(1-osc(tape*4-.25))*.5)[:,None]
music=band(spread(pads,1.21),128,11200)*(D*.412+.588)*.993
dust=band(np.tanh(pads*7.)*.35,660,8100)
music+=(dust*.77+chorus(dust,24,.67)*.439)*(.17+auto*.83)*gated
# Edge saturation on parallel lead bus, slightly delayed into the sides.
dye=filt(np.tanh(lead*6.48)*.305,680,'high')
edge=dye+.53*chorus(dye,15,.79)
music+=spread(edge,1.19)*(.28+auto*.24)
music+=band(chorus(lead,21,.415),285,5800)*.297
music+=band(lead,185,8100)*(D*.107+.893)*.910
music+=band(arp,201,12900)*(D*.19+.81)*.91
music+=spread(echo,1.15)*1.07+spread(hall,1.22)*1.24
music+=filt(fx,31,'high')*(D*.09+.91)*1.03
drums=(kit+hats*1.16)*1.21
mix=music+drums+filt(bass,30,'high')*(D*.92+.08)*1.089
# An airy tilt and a little room for the bass.
mix=mix+.17*filt(mix,7700,'high')-.093*band(mix,280,560)

# --- Synchronized aircraft sound design, entirely synthetic. ------------
# The effect bed is rendered at sample rate. Anchors follow the aircraft
# edit in seconds, not musical ticks, so the first touchdown sample is
# precisely 321600 and the throttle opens at 463680.
rng=np.random.default_rng(670966)
aircraft,contact=bus(),bus()
def curve(t,marks):
    keys,y=zip(*marks)
    return np.interp(t,keys,y)
def grad(t,a,b):
    k=np.clip((t-a)/(b-a),0,1)
    return (3-2*k)*k*k
def lfo_noise(t,f):
    # Smooth random variation without the start-up transient of an IIR.
    k=np.arange(-1,t[-1]*f+2)
    return np.interp(t*f,k,rng.normal(size=len(k)))
def prop(start,length,anchors,amp,panline,wind,throttle):
    t=seconds(length)
    rpm=curve(t,anchors)
    level=curve(t,amp)
    movement=curve(t,panline)
    air=curve(t,wind)
    gas=curve(t,throttle)
    wobble=lfo_noise(t,16)
    rpm*=1+.0039*wobble+.0021*osc(t*8.33)+.005*lfo_noise(t,4)
    # Four-cylinder firing pulses with unequal exhausts. Three propeller
    # blade passages per crank revolution make a distinct beating pattern.
    revol=np.cumsum(rpm)/(60*sr)
    cyl=.16*osc(revol+.08)+.82*osc(revol*2-.067)+.39*osc(revol*4+.16)
    cyl+=.21*osc(revol*6+.051)+.093*osc(revol*8-.101)+.071*osc(revol*10+.09)
    rough=.052*osc(.5*revol+.02)+.49*lfo_noise(t,55)
    intake=.99+.135*rough+.028*osc(revol*1.5)
    burst=np.maximum(0,osc(revol*2+.28))**7
    mechanical=np.tanh((.95+.82*gas)*cyl*intake)
    blade=.41*osc(3*revol+.061)+.18*osc(6*revol-.157)+.087*osc(9*revol+.125)
    blade+=.112*osc(12*revol+.152)+.055*osc(15*revol+.217)
    valve=osc(16*revol+.11*osc(2*revol))+.57*osc(22*revol-.141)
    motor=(mechanical+.77*blade+.049*valve*(.27+.73*gas))
    motor+=.41*norm(band(noise(t),96,530))*(.59+burst*.51)
    motor+=.155*norm(band(noise(t),366,2336))*(.18+.82*gas)*(.7+burst)
    motor=band(motor,37,4190)*1.089*level*env(t,.044,.345)
    add(aircraft,start,motor,1,movement)
    # An oblique hard-surface reflection becomes more audible on the road.
    add(aircraft,start+.048,motor,.14,-movement*.88)
    add(aircraft,start+.071,filt(motor,1250),.124,movement*.43)
    for side in [-1,1]:
        q=noise(t)
        wash=norm(band(q,83,711))*.495+norm(band(q,472,2357))*.279
        wash+=norm(band(q,2140,9600))*.156
        wash*=1+.137*lfo_noise(t,5.8)+.091*lfo_noise(t,24.3)
        wash*=1+.172*osc(3*revol)+.095*osc(6*revol)
        add(aircraft,start,wash*air*env(t,.22,.42),1,.855*side)
prop(0,16.805,
    [(0,2330),(1.25,2390),(2.58,2200),(3.96,1820),(4.03,1510),(5.14,1370),
     (6.7,1095),(7,1015),(8,1069),(8.88,1011),(9.66,1018),(9.77,1200),
     (10.01,1582),(10.27,1908),(10.84,2284),(11.45,2510),(11.94,2630),
     (12.14,2710),(13,2670),(14.29,2590),(15.82,2340),(16.66,2010)],
    [(0,.086),(1.55,.143),(3.64,.092),(4,.112),(5.11,.131),(6.5,.101),
     (6.69,.070),(7.83,.086),(8.8,.109),(9.66,.092),(9.82,.218),(10.28,.288),
     (11.75,.353),(12.16,.268),(13.68,.181),(14.85,.144),(15.87,.107),(16.62,.001)],
    [(0,-.21),(2.18,.28),(3.77,.315),(4.21,-.09),(6.68,-.17),(8.11,.13),
     (10.3,.069),(11.9,-.056),(13.65,.14),(16.46,.45)],
    [(0,.079),(1.3,.129),(3.95,.139),(4.42,.081),(6.68,.047),(8.35,.028),
     (9.66,.036),(11.73,.094),(12.15,.197),(13.29,.133),(15.96,.085),(16.66,0)],
    [(0,.71),(2.6,.52),(4,.32),(6.63,.092),(9.66,.116),(9.92,.77),(10.51,1),(13.78,.972),(16,.79)])
# Compression and rebound of small oleo legs. Chassis modes ring for a
# fraction of a second. Each rubber contact decays as the wheel spins up.
def tire(start,strength,panpos,offset,span):
    t=seconds(.645)
    hit=osc(53*t+1.759*(1-np.exp(-t*53)))*np.exp(-t*17.9)
    hit+=.411*osc(118*t+.6*(1-np.exp(-t*45)))*np.exp(-t*22)
    hit+=.237*osc(289*t-.102)*np.exp(-t*36)
    hit+=.211*norm(band(noise(t),222,1800))*np.exp(-t*33)
    add(contact,start,hit*env(t,.00085,.072),.59*strength,panpos*.53)
    slip=t/span
    p=np.cumsum(offset*(577+721*np.sin(np.minimum(slip,1.23)*1.96)+186*osc(12.1*t)*np.exp(-t*9))
                *(1+.037*lfo_noise(t,510)))/sr
    a=(.24+.76*grad(t,0,.016))*(1-grad(t,span*.28,span))*np.exp(-slip*.73)
    grit=norm(band(noise(t),420,3160))
    skid=.466*grit+.269*norm(band(noise(t),2660,7650))
    skid+=.845*osc(p+.041*osc(p*3+.1))+.242*osc(2*p+.078)+.115*osc(3*p-.23)
    # A short downward tread resonance trails the initial broad scrub.
    slipnote=(offset*471*t+offset*19.1*(1-np.exp(-t*24))+.154*osc(t*19.7))
    chirp=(osc(slipnote)+.28*osc(2*slipnote-.07))*grad(t,.007,.068)*(1-grad(t,.096,.263))
    add(contact,start,chirp,.179*strength,panpos*.85)
    skid*=.94+.187*lfo_noise(t,192)
    add(contact,start,skid*env(t,.003,.048)*a,.259*strength,panpos)
    add(contact,start+.023,skid*env(t,.003,.05)*a,.063*strength,-panpos*.812)
    rebound=osc(97*t+.13)*np.exp(-t*26)+.233*norm(band(noise(t),313,2394))*np.exp(-t*33)
    add(contact,start+.123,rebound*env(t,.007,.12),.211*strength,panpos*.4)
tire(6.70,1,-.44,.942,.243)
tire(6.711,.803,.49,1.074,.203)
tire(6.802,.482,0,1.122,.136)
# Asphalt texture and wheel seams. Undulation rates follow the wheel
# circumference, then the sound vanishes as the tires clear the surface.
t=seconds(5.43)
speed=curve(t,[(0,22),(.91,18),(2.96,14),(3.47,16.38),(4.71,22.3),(5.3,27.11)])
rotation=np.cumsum(speed)/(sr*tau*.188)
load=curve(t,[(0,.75),(.23,1),(.71,.79),(2.95,.69),(4.96,.84),(5.23,.59),(5.30,0)])
for side in [-1,1]:
    x=noise(t)
    road=.54*norm(band(x,63,212))+.32*norm(band(x,317,1011))+.143*norm(band(x,1872,5540))
    road*=1+.21*osc(rotation+.2*side)+.156*lfo_noise(t,65)
    add(contact,6.70,road*load*env(t,.07,.09),.168,.49*side)
for h in [7.217,7.851,8.546,9.28,10.128,10.71,11.203,11.641,11.957]:
    t=seconds(.128)
    knock=osc(104*t+.48*(1-np.exp(-t*122)))+.58*band(noise(t),400,4100)
    add(contact,h,knock*np.exp(-t*33)*env(t,.002,.058),.144)
# The engine continues through both rolls and the climb. During the
# 28–32 s reveal the point of audition moves up close to the fuselage.
# At the start of the dive the pilot reduces power. Air speed and wind
# pressure continue to rise until the pull-up at 36 s.
prop(15.81,28.742,
    [(0,2320),(.39,2470),(1.58,2645),(2.85,2410),(3.34,2530),(4.72,2635),
     (6.08,2420),(6.35,2590),(8.79,2760),(10.29,2640),(12.18,2360),
     (12.34,2026),(14.46,2080),(15.87,2295),(16.18,2050),(16.87,1570),
     (18.04,1690),(19.97,1930),(20.24,2350),(20.66,2750),(22.74,2710),
     (24.06,2560),(25.18,2390),(27.56,2217),(28.74,1830)],
    [(0,.011),(.45,.123),(1.63,.164),(2.86,.118),(4.72,.171),(6.08,.132),
     (8.47,.178),(10.71,.138),(12.03,.099),(12.44,.209),(14.29,.166),
     (15.76,.211),(16.79,.131),(18.35,.067),(19.97,.061),(20.29,.227),
     (21.36,.212),(22.57,.164),(23.97,.108),(25.64,.103),(27.26,.067),(28.7,0)],
    [(0,.25),(.38,0),(1.51,-.625),(2.97,-.063),(4.59,.615),(6.03,.034),(7.66,-.205),
     (9.52,-.533),(11.71,.01),(12.54,.46),(14.08,-.14),(15.77,-.48),(16.34,-.074),
     (18.76,.129),(20.16,-.224),(22.21,.27),(24.32,.18),(26.13,-.37),(28.4,-.71)],
    [(0,.012),(.27,.061),(1.65,.164),(3.11,.062),(4.61,.155),(6.03,.067),(7.26,.129),
     (10.31,.085),(12.09,.054),(13.61,.032),(15.83,.074),(16.31,.054),(17.59,.132),
     (18.98,.167),(20.04,.269),(20.37,.231),(21.62,.139),(23.99,.081),(26.11,.049),(28.46,.001)],
    [(0,.7),(.45,.915),(2.84,.69),(4.7,.88),(6.04,.82),(6.46,1),(10.44,.82),
     (12.19,.59),(13.52,.443),(15.77,.745),(16.31,.197),(19.72,.28),(20.41,1),(23.14,.91),(26,.75),(28.74,.47)])

# Rapid alternating passes of boundary-layer noise, moving independently
# of the propeller to leave the central image focused on the melody.
def buffet(center,side,width,strength):
    t=seconds(2.8*width)
    v=(t-width*1.25)/width
    slip=np.exp(-abs(v)*3.34)*env(t,.24*width,.48*width)
    where=np.tanh(3.49*v)*side*.933
    pressure=norm(band(noise(t),123,879))*.626
    pressure+=norm(band(noise(t),1468,7143))*.348
    pressure+=norm(band(noise(t),6534,14201))*.091
    pressure*=1+.142*lfo_noise(t,37)
    add(aircraft,center-width*1.25,pressure*slip,strength,where)
    add(aircraft,center-width*1.25+.084,pressure*slip,strength*.16,-where)
for cue in [(16.31,-1,.72,.137),(17.61,1,1.04,.201),(19.08,1,.641,.133),
            (20.38,-1,.951,.208),(22.022,1,.913,.161),(24.95,-1,2.07,.108),
            (28.104,-1,.64,.143),(31.809,1,.77,.097),(34.245,1,1.27,.119),
            (35.983,-1,1.33,.317),(36.695,1,.453,.169),(37.231,-1,.526,.193),
            (38.542,1,.789,.157),(39.986,-1,.932,.088)]:
    buffet(*cue)
# An air rush built from continuously rising whistling modes, released
# abruptly into the climb. No replacement of the musical bass line.
t=seconds(4.315)
q=t/4.315
swell=grad(q,0,.929)*(1-grad(q,.925,1))
for side in [-1,1]:
    phase=np.cumsum((243+593*q*q+13*side)*(1+.026*lfo_noise(t,8)))/sr
    tone_air=osc(phase+.33*osc(19*t))*lfo_noise(t,12)
    mode=norm(band(noise(t),850,4320))+.28*tone_air
    add(aircraft,32,mode*swell,.048,.735*side)

# Final aircraft reveal. Approach from the left, then an independent
# overflight with falling apparent pitch and an extended airborne tail.
def flypast(center,width,orientation,force):
    t=seconds(4.15);m=t-1.98
    d=m/width
    a=(1+d*d)**-.754
    v=d/np.sqrt(1+d*d)
    phase=np.cumsum((2348+24*osc(t*1.68))/(1+.143*v))/(60*sr)
    move=orientation*v*.83
    pressure=.691*osc(phase*2)+.585*osc(phase*3-.117)+.338*osc(phase*4+.08)
    pressure+=.172*osc(phase*6+.191)+.121*osc(phase*9-.16)+.057*osc(phase*12)
    buzz=norm(band(noise(t),143,1878))*(.66+.274*osc(phase*3))
    pressure=np.tanh(pressure*(1.36-v*.17))+.428*buzz
    snd=pressure*env(t,.39,.71)*a*force
    add(aircraft,center-1.98,snd,1,move)
    add(aircraft,center-1.89,snd,.166,-move*.8)
    for side in [-1,1]:
        slip=norm(band(noise(t),217,8372))*(.64+.271*osc(phase*3))
        add(aircraft,center-1.98,slip*a**1.5*env(t,.59,.71),force*.29,.851*side)
flypast(40.748,.611,-1,.288)
flypast(43.882,.874,1,.263)
# Sidechain just the designed events. Preserve downbeat impact on lift.
fader=curve(tape,[(0,.934),(3.96,.945),(4.16,.901),(6.21,.824),(6.54,.605),
    (6.99,.604),(7.62,.854),(8.23,.914),(9.66,.825),(10.25,.762),
    (11.67,.722),(11.952,.788),(12,1.024),(12.56,.984),(16,1.01),(18,.94),(20,.952),(22,1),(26.76,.976),
    (28,.946),(30,.866),(31.85,.922),(32,1.008),(35.61,.89),(36.036,.974),
    (37.35,1.021),(39.96,.972),(40.758,.849),
    (41.16,.876),(41.59,.865),(42.68,.962),(43.89,.845),(44.77,.878),(45.91,1),(47,1)])
mix=mix*fader[:,None]+aircraft+contact
mark('sound design')

mix=filt(mix,22,'high')
mix*=env(tape,.027,1.39)[:,None]**1.2
mark('mix')
def master(mix,gain):
    y=np.tanh(mix*gain*.641)/.641
    follow=maximum_filter1d(np.max(abs(y),axis=1),round(sr*.104))
    knee=1/(1+(follow/.974)**6)**(1/6)
    knee=filt(knee,18)
    knee=np.maximum(knee,.48)
    return y*knee[:,None]*.93
meter=pyln.Meter(sr)
pre=meter.integrated_loudness(mix)
gain=10**((-13.1-pre)/20)
y=master(mix,gain)
mid=meter.integrated_loudness(y)
print('pre and post',pre,mid,flush=True)
gain*=10**((-13.6-mid)/20)
y=master(mix,gain)
# Remove any low-frequency bias introduced by soft saturation before
# measuring peak level. The final chord already has a long release.
y=filt(y,7,'high',1)
truepk=np.max(abs(resample_poly(y.astype(np.float32),4,1,axis=0)))
targetpk=10**(-1.41/20)
y*=targetpk/truepk
print('integrated',meter.integrated_loudness(y),'true peak',db(targetpk),'dBTP','peak',db(np.max(abs(y))),flush=True)
rng=np.random.default_rng(11364321)
y+=(rng.random(y.shape)-rng.random(y.shape))/65536
y=np.rint(y*32767)
assert np.max(abs(y))<32767 and y.shape==(2304000,2)
with wave.open('flight.wav','wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes(y.astype('<i2').tobytes())
mark('finished')
