"""Original, deterministic instrumental for Barclay House TV. No external samples."""
import numpy as np, wave, json, pathlib, hashlib
SR=44100
BPM=84
BEAT=60/BPM
BARS=16
N=round(SR*BEAT*4*BARS)
rng=np.random.default_rng(82519)
mix=np.zeros((N,2),dtype=np.float64)
def hz(m): return 440.0*2**((m-69)/12)
def env(t,length,attack=.008,release=.16,decay=None):
    e=np.minimum(t/attack,1)*np.minimum(np.maximum((length-t)/release,0),1)
    if decay: e*=np.exp(-t/decay)
    return e
def add(s,beat,amp,pan=0):
    ix=(round(beat*BEAT*SR)+np.arange(len(s)))%N
    theta=(pan+1)*np.pi/4
    mix[ix,0]+=amp*s*np.cos(theta);mix[ix,1]+=amp*s*np.sin(theta)
def piano(m,beats=2.0):
    l=beats*BEAT+.24;t=np.arange(round(l*SR))/SR;f=hz(m)
    phase=2*np.pi*f*t
    carrier=np.sin(phase+.21*np.exp(-t/.22)*np.sin(2*phase))
    tone=.66*carrier+.20*np.sin(phase*2+.15)*np.exp(-t/.42)+.085*np.sin(phase*3.002)*np.exp(-t/.23)
    return tone*env(t,l,.019,.26,1.7)
def bass(m,beats=.7):
    l=beats*BEAT+.12;t=np.arange(round(l*SR))/SR;ph=2*np.pi*hz(m)*t
    return (.81*np.sin(ph)+.15*np.sin(2*ph)+.035*np.sin(3*ph))*env(t,l,.016,.1,1.0)
def pad(m,beats=4):
    l=beats*BEAT+.52;t=np.arange(round(l*SR))/SR;f=hz(m);p=2*np.pi*f*t
    return (.51*np.sin(p)+.29*np.sin(p*1.002)+.15*np.sin(2*p)*.5)*env(t,l,.45,.48)
def pluck(m,beats=.55):
    l=beats*BEAT+.18;t=np.arange(round(l*SR))/SR;f=hz(m);ph=2*np.pi*f*t
    return (.70*np.sin(ph+.1*np.sin(2*ph))+.13*np.sin(2.005*ph)+.07*np.sin(3.01*ph))*env(t,l,.015,.17,.20)
def kick():
    t=np.arange(round(.33*SR))/SR
    ph=2*np.pi*(49*t+68*.026*(1-np.exp(-t/.026)))
    return np.sin(ph)*np.exp(-t/.085)*np.minimum(t/.003,1)
def noise_band(dur,lo,hi,dec):
    t=np.arange(round(dur*SR))/SR
    n=rng.standard_normal(len(t));f=np.fft.rfftfreq(len(t),1/SR);z=np.fft.rfft(n)
    mask=(1-np.exp(-(f/max(lo,1))**2))*np.exp(-(f/hi)**4); s=np.fft.irfft(z*mask,n=len(t));s/=max(np.std(s),1e-5)
    return np.tanh(.72*s)*np.exp(-t/dec)*np.minimum(t/.004,1)
# Original 16-bar warm, syncopated jazz-electronic progression; second half varies voicings.
chords=[
([50,57,60,64,65],38),([55,62,65,69,72],43),([48,55,59,62,64],36),([45,52,55,59,62],33),
([53,57,60,64,67],41),([52,55,59,62,65],40),([50,57,60,64,67],38),([55,59,62,65,69],43),
([50,57,60,65,69],38),([55,62,65,67,72],43),([48,55,59,64,67],36),([45,52,55,60,64],33),
([53,57,60,64,69],41),([52,55,59,62,67],40),([50,57,64,65,69],38),([55,62,65,69,72],43)]
# Sparse original bell phrases, with rests and understated contour.
phrases={0:[(.75,72),(2.5,69)],1:[(1.5,74)],2:[(.5,71),(2.25,67)],3:[(3.25,72)],
4:[(1.25,76),(2.75,72)],5:[(.75,71)],6:[(1.75,69),(3.25,74)],8:[(.5,77),(2.75,72)],
9:[(1.25,74)],10:[(.75,71),(3,67)],11:[(2.5,72)],12:[(.25,76),(2.25,74)],13:[(1.75,71)],
14:[(.75,69),(2.5,72)],15:[(1.25,74),(3.25,69)]}
for b,(ch,root) in enumerate(chords):
    base=b*4
    for i,m in enumerate(ch):
        pan=-.36+.18*i
        add(piano(m,2.28),base+.045*i,.048*(.94+.1*rng.random()),pan)
        if i>=1: add(piano(m,1.0),base+2.64+.021*i,.027*(.9+.15*rng.random()),pan)
    for i,m in enumerate(ch[1:4]): add(pad(m,4.05),base,.012,(-1)**i*.5)
    for d,m,l,v in [(0,root,.84,.13),(1.5,root+12,.43,.075),(2.13,root,.75,.10),(3.23,root+7,.40,.068)]:
        add(bass(m,l),base+d,v,0)
    for d,v in [(0,.28),(1.72,.18),(2.52,.21)]: add(kick(),base+d,v,0)
    for d in [1.02,3.02]:
        add(noise_band(.18,650,4100,.052),base+d,.075,-.13)
        t=np.arange(round(.085*SR))/SR;add(np.sin(2*np.pi*172*t)*np.exp(-t/.023),base+d,.027,-.1)
    for i in range(8):
        d=i*.5+(0.055 if i%2 else 0)
        add(noise_band(.066 if i%2 else .09,4300,11500,.028),base+d,.019*(.75+.42*rng.random()),.34 if i%2 else -.28)
    if b%4==3: add(noise_band(.14,5800,11200,.056),base+3.54,.015,.42)
    for d,m in phrases.get(b,[]): add(pluck(m),base+d,.046,.24)
# Circular short-room reflections preserve loop seam without external impulse responses.
dry=mix.copy()
for ms,gain,swap in [(31,.10,True),(53,.11,False),(83,.075,True),(127,.06,False),(191,.035,True)]:
    mix+=gain*np.roll(dry[:,::-1] if swap else dry,round(ms*SR/1000),axis=0)
# DC remove and mild saturation, normalize to -4 dB peak.
mix-=mix.mean(axis=0)
mix=np.tanh(mix*1.38)
peak=float(np.max(np.abs(mix)));mix*=10**(-4/20)/max(peak,1e-9)
pcm=np.round(np.clip(mix,-1,1)*32767).astype('<i2')
out=pathlib.Path(__file__).parent/'Barclay-House-Welcome.wav'
with wave.open(str(out),'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
print(json.dumps({'seconds':N/SR,'tempo':BPM,'peak_dbfs':20*np.log10(np.max(np.abs(mix))),'rms_dbfs':20*np.log10(np.sqrt(np.mean(mix**2))),'boundary_delta':float(np.max(np.abs(mix[0]-mix[-1]))),'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}))
