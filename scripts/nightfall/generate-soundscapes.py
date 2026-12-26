#!/usr/bin/env python3
"""Original, deterministic, royalty-free environmental audio for Nightfall.

No external recordings, models, melodies, or pre-existing sound samples.
All noise, droplet/crackle transients, room movement and cricket-like chirps
are synthesised here. The source uses a cyclic Fourier noise spectrum and
modulo-wrapped event deposition; a shared periodic grid prevents hard restarts.
The Aurora is a non-musical texture formed from broad resonant noise bands,
not a composition with notes, chord progression or melodic phrases.

Requires numpy, scipy, FFmpeg/ffprobe. Generates 80-second stereo MP3 files
and machine-readable output measurements in ./audio. No network required.
"""
import hashlib, json, math, subprocess, pathlib, re
import numpy as np
from scipy.fft import rfft, irfft, rfftfreq
from scipy.ndimage import gaussian_filter1d

OUT = pathlib.Path(__file__).resolve().parent/'audio'
OUT.mkdir(parents=True, exist_ok=True)
SR=24000
SECONDS=80
N=SR*SECONDS
t=np.arange(N,dtype=np.float32)/SR
f=rfftfreq(N,1/SR)
TAU=2*np.pi

def rms(x):
    return np.sqrt(np.mean(np.square(x),dtype=np.float64))

def unit(x):
    return (x/max(rms(x),1e-9)).astype(np.float32)

def noise(rng, low=10, high=7000, slope=0, order=2, resonance=None):
    """Periodic, band-shaped, zero-mean unit-RMS Gaussian noise."""
    x=rng.normal(size=N).astype(np.float32)
    s=rfft(x)
    fr=np.maximum(f,1)
    shape=1/np.sqrt(1+(low/fr)**(2*order))
    shape*=1/np.sqrt(1+(fr/high)**(2*order))
    shape*= (np.maximum(fr,30)/500)**(-slope/2)
    if resonance:
        center,width=resonance
        shape*=np.exp(-0.5*((fr-center)/width)**2)
    s*=shape.astype(np.float32)
    s[0]=0
    return unit(irfft(s,n=N))

def envelope(rng, cycles=(2,5,9,13), strength=.35, minimum=.25):
    x=np.zeros(N,dtype=np.float32)
    for j,m in enumerate(cycles):
        x += np.sin(TAU*m*t/SECONDS+rng.uniform(0,TAU))/(j+1)
    return np.maximum(minimum,1+strength*x).astype(np.float32)

def stereo_bed(rng, low, high, slope, independent=.25, **kwargs):
    c=noise(rng,low,high,slope,**kwargs)
    a=noise(rng,low,high,slope,**kwargs)
    b=noise(rng,low,high,slope,**kwargs)
    return np.column_stack((c+independent*a,c+independent*b)).astype(np.float32)

def pan_add(dest, pulse, start, pan, level):
    """Cyclic event mix with equal-power panning and no boundary exception."""
    start=int(start)%N
    pulse=np.asarray(pulse,dtype=np.float32)*level
    left=np.sqrt((1-pan)/2)
    right=np.sqrt((1+pan)/2)
    m=min(len(pulse),N-start)
    dest[start:start+m,0]+=pulse[:m]*left
    dest[start:start+m,1]+=pulse[:m]*right
    if len(pulse)>m:
        dest[:len(pulse)-m,0]+=pulse[m:]*left
        dest[:len(pulse)-m,1]+=pulse[m:]*right

def soft_event(rng, duration, low, high, attack, decay, tonal=False):
    m=max(10,int(duration*SR))
    z=np.arange(m,dtype=np.float32)/SR
    w=rng.standard_normal(m).astype(np.float32)
    sp=rfft(w)
    ff=rfftfreq(m,1/SR)
    sh=(1+(low/np.maximum(ff,1))**4)**-.5*(1+(ff/high)**4)**-.5
    sp*=sh.astype(np.float32)
    w=unit(irfft(sp,n=m))
    # Raised-cosine attack, rounded exponential decay and smooth final taper.
    env=np.sin(np.pi/2*np.minimum(1,z/max(attack,1/SR)))**2
    env*=np.exp(-z/decay)
    tail=np.sin(np.pi/2*np.minimum(1,(duration-z)/max(.006,attack)))**2
    w=w*env*tail
    if tonal:
        center=np.sqrt(low*high)
        burble=np.sin(TAU*(center*z + center*.09*z*z/duration)+rng.uniform(0,TAU))
        w=.65*w+.35*burble*env*tail
    return w.astype(np.float32)

def events(rng, number, style):
    a=np.zeros((N,2),dtype=np.float32)
    for _ in range(number):
        start=rng.integers(0,N)
        pan=rng.uniform(-.85,.85)
        if style=='glass':
            dur=rng.uniform(.02,.095);low=rng.uniform(750,2000);high=rng.uniform(2700,6500);attack=.003;decay=.012;level=rng.uniform(.003,.011);tonal=False
        elif style=='wood':
            dur=rng.uniform(.06,.19);low=rng.uniform(140,530);high=rng.uniform(900,2700);attack=.009;decay=.03;level=rng.uniform(.009,.03);tonal=False
        elif style=='stream':
            dur=rng.uniform(.08,.27);low=rng.uniform(190,550);high=rng.uniform(800,1700);attack=.018;decay=.06;level=rng.uniform(.018,.06);tonal=True
        elif style=='leaf':
            dur=rng.uniform(.04,.15);low=rng.uniform(400,1200);high=rng.uniform(1700,4100);attack=.008;decay=.04;level=rng.uniform(.012,.05);tonal=False
        else: raise ValueError(style)
        pan_add(a,soft_event(rng,dur,low,high,attack,decay,tonal),start,pan,level)
    return a

def rain(rng):
    bed=.80*stereo_bed(rng,400,6500,.7,.32)+.39*stereo_bed(rng,90,900,.6,.2)
    bed*=envelope(rng,(3,7,11),.12)[:,None]
    fine=events(rng,3900,'glass')
    return .92*bed+.32*unit(fine)

def hearth(rng):
    bed=.48*stereo_bed(rng,60,930,1.25,.13)+.25*stereo_bed(rng,420,2800,.3,.22)
    bed*=envelope(rng,(2,4,11,17),.23)[:,None]
    soft_crackles=events(rng,380,'wood')
    # Quiet ember hiss and warm, rounded crackle—no impulse pops.
    return bed+.45*np.tanh(unit(soft_crackles)/2)*2

def ocean(rng):
    swell=np.zeros(N,dtype=np.float32)
    # 9-13 slow crest and recess pairs over the 80-second circular horizon.
    for i in range(10):
        p=(i+rng.uniform(-.15,.15))*SECONDS/10
        dd=((t-p+SECONDS/2)%SECONDS)-SECONDS/2
        w=rng.uniform(1.6,2.3)
        swell+=np.exp(-.5*(dd/w)**2).astype(np.float32)*rng.uniform(.65,1)
    wash=stereo_bed(rng,45,1300,1.45,.19)
    fizz=stereo_bed(rng,600,6700,.7,.33)
    undertow=stereo_bed(rng,22,230,1.2,.12)
    return .6*(.25+swell[:,None])*wash + .24*(.18+swell[:,None]**1.7)*fizz + .17*undertow

def stream(rng):
    body=.55*stereo_bed(rng,260,4500,.9,.35)+.35*stereo_bed(rng,85,850,.9,.22)
    body*=envelope(rng,(4,12,21,29),.09)[:,None]
    burbles=events(rng,820,'stream')
    return body+.3*unit(burbles)

def winter(rng):
    gust=envelope(rng,(2,3,5,7),.30,.35)
    room=.78*stereo_bed(rng,35,520,1.65,.13)
    outside=.34*stereo_bed(rng,120,1700,1.5,.22)
    return gust[:,None]*room+(gust**1.3)[:,None]*outside+.10*stereo_bed(rng,10,120,.4,.12)

def rainforest(rng):
    air=stereo_bed(rng,300,6300,.95,.38)*envelope(rng,(2,6,11),.15)[:,None]
    broad=stereo_bed(rng,110,1500,.8,.30)
    drops=events(rng,1500,'leaf')
    return .56*air+.42*broad+.5*unit(drops)

def train(rng):
    # Track passes form a low, softly rounded periodic wheel rhythm.
    wobble=(.5+.5*np.cos(TAU*104*t/SECONDS+.23*np.sin(TAU*3*t/SECONDS)))**4
    rhythm=.26+.65*wobble
    bed=.73*stereo_bed(rng,35,430,1.4,.16)*envelope(rng,(2,5,8),.15)[:,None]
    tracks=stereo_bed(rng,95,630,.65,.27)
    cabinet=stereo_bed(rng,280,1900,1.2,.17)*.15
    return bed+rhythm[:,None]*.48*tracks+cabinet

def summer(rng):
    bed=.69*stereo_bed(rng,120,1550,1.07,.35)
    bed*=envelope(rng,(2,3,8),.3)[:,None]
    birds=np.zeros((N,2),dtype=np.float32)
    # Cricket-like, quiet insect stridulation; a few irregular, tiny distant
    # clusters rather than a rhythmic musical phrase. Smooth rounded chirps.
    for k in range(8):
        pan=rng.uniform(-.85,.85);freq=rng.uniform(3300,4400)
        p=rng.uniform(0,1.5)
        for _ in range(46):
            p+=rng.uniform(1.30,2.35)
            duration=rng.uniform(.15,.32);z=np.arange(int(duration*SR),dtype=np.float32)/SR
            gates=(.5-.5*np.cos(TAU*rng.uniform(10,16)*z))**2
            env=np.sin(np.pi*z/duration)**2*gates
            chirp=np.sin(TAU*(freq*z+130*z*z/duration)+rng.uniform(0,TAU))
            chirp+=.18*np.sin(TAU*(freq*1.45*z))
            pan_add(birds,chirp*env,int(p*SR),pan,rng.uniform(.025,.060))
    return bed+.25*unit(birds)

def stillness(rng):
    return .90*stereo_bed(rng,28,1500,2.1,.10)+.08*stereo_bed(rng,10,100,1.8,.1)

def aurora(rng):
    # Broad, diffuse spectral bands (no pitch sequence, scales or chords).
    a=stereo_bed(rng,30,550,1.1,.32)
    b=stereo_bed(rng,135,1500,.8,.50,resonance=(340,105))
    c=stereo_bed(rng,260,2300,.6,.50,resonance=(850,190))
    d=stereo_bed(rng,420,3900,1.4,.43,resonance=(1500,310))
    return .58*a*envelope(rng,(2,3),.24)[:,None]+.24*b*envelope(rng,(1,4),.42)[:,None]+.18*c*envelope(rng,(3,7),.38)[:,None]+.12*d*envelope(rng,(2,6),.30)[:,None]

CAT=[
 ('rain-window','Rain on the Window','Gentle simulated rain against a sheltered window; diffuse hiss and soft glass droplets.', rain),
 ('hearth','The Hearth','Rounded ember crackle, a warm low hush and soft shifting log texture.', hearth),
 ('moonlit-ocean','Moonlit Ocean','Slow, overlapping ocean swells with a soft receding wash and foam.', ocean),
 ('forest-stream','The Forest Stream','Smooth woodland water flow, tiny soft burbles and gently shifting reflections.', stream),
 ('winter-sanctuary','Winter Sanctuary','A quiet sheltered cabin with a muffled breeze and low atmospheric warmth.', winter),
 ('rainforest','Rainforest Retreat','Gentle tropical rain softened by foliage, with scattered rounded leaf droplets.', rainforest),
 ('night-train','Night Train','Quiet carriage rumble and subdued, rounded track rhythm.', train),
 ('summer-evening','A Summer Evening','Soft meadow breeze with quiet, irregular distant cricket-like chirps.', summer),
 ('deep-stillness','Deep Stillness','A soft, dark, rolling brown-spectrum noise texture.', stillness),
 ('aurora','Aurora','Slowly evolving diffuse spectral bands of non-musical atmospheric noise.', aurora)
]

def finalize(x):
    # Consistent low listening level, tapered peaks. Three full-gain layers
    # theoretically sum below full scale even at simultaneous individual peaks.
    x=x.astype(np.float32)
    x-=x.mean(axis=0)
    x*=.050/max(rms(x),1e-9)
    x=.23*np.tanh(x/.23)
    # Leave RMS approximately -27 dBFS; preserve dynamics and avoid hard clipping.
    # Pick a circular start with an especially small edge derivative.
    dif=np.max(np.abs(np.diff(x,axis=0,prepend=x[-1:,:])),axis=1)
    candidates=np.arange(0,N,13)
    i=int(candidates[np.argmin(dif[candidates])])
    return np.roll(x,-i,axis=0)

def db(a):
    return float(20*np.log10(max(float(a),1e-12)))

def verification(path):
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))
    stream=probe['streams'][0]
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-acodec','pcm_f32le','-ac','2','-ar',str(SR),'pipe:1'])
    z=np.frombuffer(pcm,dtype='float32').reshape(-1,2)
    peak=float(np.max(np.abs(z)))
    d=np.abs(np.diff(z,axis=0))
    seam=float(np.max(np.abs(z[0]-z[-1])))
    p95=float(np.quantile(d,.95))
    edge_rms=[float(rms(z[:SR])),float(rms(z[-SR:]))]
    win=z[:len(z)//SR*SR].reshape(-1,SR,2)
    one_sec=np.sqrt(np.mean(win*win,axis=(1,2)))
    corr=float(np.corrcoef(z.T)[0,1])
    assert np.isfinite(z).all()
    assert len(z)==N, (path,len(z),N)
    assert peak<.28, (path,peak)
    assert np.max(one_sec)<.095, (path,one_sec.max())
    assert seam<max(p95,.008)*1.8, (path,seam,p95)
    assert max(edge_rms)/max(min(edge_rms),1e-8)<1.65, (path,edge_rms)
    return {
      'duration':len(z)/SR,
      'containerDuration':round(float(probe['format']['duration']),3),
      'codec':stream['codec_name'],
      'sampleRate':int(stream['sample_rate']),
      'channels':int(stream['channels']),
      'peakDbFS':round(db(peak),2),'rmsDbFS':round(db(rms(z)),2),
      'maxOneSecondRmsDbFS':round(db(np.max(one_sec)),2),
      'seamStepDbFS':round(db(seam),2),'typical95thStepDbFS':round(db(p95),2),
      'edgeRmsDifferenceDb':round(abs(db(edge_rms[0])-db(edge_rms[1])),2),
      'channelCorrelation':round(corr,3),
      'decodeVerified':True,'loopSignalVerified':True
    }

# Gain calibration based on decoded EBU R128 measurements of the reference
# render (same deterministic seeds). Target: -25 LUFS, no peak compression.
CALIBRATION_DB={'rain-window':-3.0,'hearth':-1.1,'moonlit-ocean':.2,
 'forest-stream':-2.1,'winter-sanctuary':1.2,'rainforest':-2.7,
 'night-train':1.0,'summer-evening':-1.4,'deep-stillness':2.6,'aurora':.3}
def measure_loudness(path):
    data=subprocess.run(['ffmpeg','-hide_banner','-i',str(path),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=re.findall(r'I:\s+(-?\d+\.\d+) LUFS',data)
    if not m: raise RuntimeError('LUFS measurement unavailable')
    return float(m[-1])
def main():
    records=[]
    for j,(id,title,desc,render) in enumerate(CAT):
        seed=2026122600+j
        x=finalize(render(np.random.default_rng(seed)))*(10**(CALIBRATION_DB[id]/20))
        path=OUT/(id+'.mp3')
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','48k','-joint_stereo','1','-write_xing','1','-id3v2_version','3','-metadata',f'title={title}','-metadata','artist=Ringbound Nightfall','-metadata','comment=Original procedural environmental sound; no external recordings or music.',str(path)],input=x.tobytes(),check=True)
        v=verification(path)
        v['integratedLufs']=measure_loudness(path)
        assert abs(v['integratedLufs']+25)<.4,(id,v['integratedLufs'])
        blob=path.read_bytes()
        info=dict(id=id,title=title,description=desc,src='./assets/nightfall/audio/'+path.name,duration=v['duration'],loop=True,ready=True,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),version=1,provenance={'origin':'Original procedural environmental sound design commissioned for Ringbound Nightfall','creator':'Ringbound project / original generated sound design','licence':'Original work; no third-party recordings, compositions, samples or voice likeness. Intended for Ringbound commercial distribution.','source':'generate-soundscapes.py, deterministic seed '+str(seed),'restrictions':'No third-party media used. No additional recurring service required. Synthetic, not a real field recording.'},qa=v)
        records.append(info)
        print(id, len(blob), v, flush=True)
    (OUT/'soundscapes-metadata.json').write_text(json.dumps(records,indent=2,ensure_ascii=False)+'\n')
    print('TOTAL',sum(i['bytes'] for i in records),flush=True)

if __name__=='__main__':main()
