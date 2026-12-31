#!/usr/bin/env python3
"""Render four silent, seamless Nightfall scenes using the supplied original cover art.
Usage: python render_ambience.py --scene hearth --input artwork.webp --output loop.mp4
Requires numpy, Pillow and ffmpeg. No network, paid generation or third-party media.
"""
import argparse, math, random, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N=512; FPS=30
DURATIONS={'hearth':16.,'winter-sanctuary':20.,'deep-stillness':20.,'aurora':24.}
Y,X=np.mgrid[0:N,0:N].astype(np.float32)
TAU=np.float32(2*np.pi)

def gauss(x,y,sx,sy):
    return np.exp(-.5*((X-x)/sx)**2-.5*((Y-y)/sy)**2).astype(np.float32)
def smoothstep(a,b,z):
    z=np.clip((z-a)/(b-a),0,1)
    return z*z*(3-2*z)
def mask_polygon(points, blur):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon(points,fill=255)
    return np.float32(im.filter(ImageFilter.GaussianBlur(blur)))/255.
def mix(a,b,m):
    return a*(1-m[...,None])+b*m[...,None]
def bilinear(base, dx, dy, box=None):
    """Sample smoothly in the chosen region, keeping the surrounding artwork fixed."""
    if box is None: box=(0,0,N,N)
    l,t,r,b=box; x=np.clip(X[t:b,l:r]+dx[t:b,l:r],0,N-1.001); y=np.clip(Y[t:b,l:r]+dy[t:b,l:r],0,N-1.001)
    ix=x.astype(np.int32); iy=y.astype(np.int32)
    a=(x-ix)[...,None].astype(np.float32); c=(y-iy)[...,None].astype(np.float32)
    return (base[iy,ix]*(1-a)+base[iy,ix+1]*a)*(1-c)+(base[iy+1,ix]*(1-a)+base[iy+1,ix+1]*a)*c
def shift_region(base, dx,dy,mask,box):
    l,t,r,b=box; frame=base.copy()
    frame[t:b,l:r]=mix(base[t:b,l:r],bilinear(base,dx,dy,box),mask[t:b,l:r])
    return frame

def add_particle(frame,x,y,r,color,opacity=1.,glow=0.,stretch=1.):
    """Antialiased luminous particle, localised so no frame-size draw work is needed."""
    rad=max(2.,r*3.5,glow*3)
    x0=max(0,int(x-rad)); x1=min(N,int(x+rad+1))
    y0=max(0,int(y-rad*stretch)); y1=min(N,int(y+rad*stretch+1))
    if x0>=x1 or y0>=y1 or opacity<.002:return
    dx=X[y0:y1,x0:x1]-x; dy=(Y[y0:y1,x0:x1]-y)/stretch
    dist=dx*dx+dy*dy
    alpha=(np.exp(-dist/(2*max(.18,r*r)))*opacity).astype(np.float32)
    if glow: alpha=np.clip(alpha+np.exp(-dist/(2*glow*glow))*.16*opacity,0,1)
    patch=frame[y0:y1,x0:x1]
    patch[:]=patch+(np.asarray(color,dtype=np.float32)-patch)*alpha[...,None]

class Hearth:
    def __init__(self,base):
        self.base=base
        # Existing flame only: keep logs, hearth stones, basket and furnishings still.
        self.mask=mask_polygon([(161,333),(167,295),(191,267),(206,237),(220,205),(250,197),(271,221),(293,274),(314,325),(305,343),(172,345)],8)
        self.warp=self.mask*smoothstep(346,245,Y)*.5+self.mask*.42
        self.light=gauss(240,301,106,118)*.66+gauss(238,444,98,40)*.35
        self.flame=gauss(239,275,42,68)
        self.lamp=gauss(358,81,43,39)
        rng=random.Random(1919)
        # Each ember begins at the fire, rises and naturally fades out before wrapping.
        self.embers=[(rng.uniform(207,271),rng.uniform(300,339),rng.uniform(58,124),rng.uniform(3,12),rng.uniform(.45,1.1),rng.uniform(.35,.80),rng.random(),rng.choice([4,5,6]),rng.uniform(0,TAU)) for _ in range(25)]
    def render(self,a):
        # Multiple convecting bands of flame travel upward; exact integer phase harmonics.
        wav=7.0*np.sin(.045*Y+.027*X+12*a)+4.4*np.sin(.081*Y-.052*X+19*a)+2.3*np.sin(.12*Y+.091*X+31*a)
        dx=wav*self.warp
        dy=(4.8*np.sin(.061*Y+.021*X+15*a+1.2)+2.4*np.sin(.10*X-.097*Y-23*a))*self.warp
        f=shift_region(self.base,dx,dy,self.mask,(143,177,331,364))
        warm=(.040*np.sin(9*a)+.027*np.sin(16*a+.6)+.017*np.sin(23*a+1.3))
        wavlight=(.035*np.sin(.055*Y+.019*X+13*a)+.028*np.sin(.09*Y-.081*X+21*a))
        flicker=self.light*warm+self.flame*wavlight
        f*=1+flicker[...,None]
        f+=self.lamp[...,None]*(np.array([3.1,1.7,.4],np.float32)*(.35*np.sin(11*a+1)+.65*np.sin(13*a)))
        for x,y,h,drift,r,alpha,phase,k,phase2 in self.embers:
            u=(a/(2*np.pi)*k+phase)%1.
            taper=smoothstep(0,.15,u)*(1-smoothstep(.54,1,u))
            xx=x+drift*np.sin(2.5*u+phase2)*u
            yy=y-h*(u+.14*u*u)
            add_particle(f,xx,yy,r,(255,169,66),alpha*taper,1.7*r,1.25)
        return f

class Winter:
    def __init__(self,base):
        self.base=base
        self.smoke=mask_polygon([(354,136),(353,113),(338,87),(340,64),(317,47),(319,21),(344,0),(395,0),(397,37),(398,67),(385,94),(382,119),(382,135)],7)
        self.smokemotion=self.smoke*smoothstep(133,35,Y)
        self.window=gauss(296,293,23,25)
        rng=random.Random(92871)
        self.snow=[]
        # 3 depth planes. Distant snow is fine and slower; a few foreground
        # flakes are softer and brighter. Every particle enters/exits beyond frame.
        for count,sizes,alphas,ks,dx in [
            (132,(.35,.7),(.16,.36),[1,1,1,2],(10,23)),
            (76,(.7,1.35),(.24,.52),[1,1,2],(15,35)),
            (30,(1.30,2.25),(.35,.67),[1,2],(17,40))]:
            for _ in range(count):
                self.snow.append((rng.uniform(-60,570),rng.random(),rng.choice(ks),rng.uniform(*sizes),rng.uniform(*alphas),rng.uniform(*dx),rng.uniform(0,TAU),rng.uniform(5,17),rng.choice([1,2])))
    def render(self,a):
        dx=self.smokemotion*(9*np.sin(.038*Y+3*a+.12)+5*np.sin(.073*Y+5*a-1.4));dy=self.smokemotion*3*np.sin(.07*X-.04*Y+3*a)
        f=shift_region(self.base,dx,dy,self.smoke,(297,0,415,151))
        f+=self.window[...,None]*(np.array([3.4,2.0,.65],np.float32)*(.60*np.sin(4*a)+.40*np.sin(7*a+.8)))
        for x,phase,k,r,alpha,drift,ph,sway,harm in self.snow:
            u=(a/(2*np.pi)*k+phase)%1
            y=-22+556*u
            xx=x+(u-.5)*drift+sway*np.sin(harm*a+ph)
            # Slight meteorological flutter, without excessive opacity variations.
            o=alpha*(.88+.12*np.sin(2*a+ph))
            # In warm lamplight the colour softly changes from blue-white to cream.
            warm=math.exp(-.5*((xx-302)/78)**2-.5*((y-290)/90)**2)
            rgb=(196+31*warm,217+7*warm,241-26*warm)
            add_particle(f,xx,y,r,rgb,o,0,1.12)
        return f

class Stillness:
    def __init__(self,base):
        self.base=base
        # No independent glowing overlays: the original hand-painted folds shift
        # as slow silk-like waves with a soft edge envelope and long cycle.
        self.env=smoothstep(0,36,X)*smoothstep(511,475,X)*smoothstep(0,36,Y)*smoothstep(511,475,Y)
        self.gold=np.maximum(base[:,:,0]-base[:,:,2],0)/180.
    def render(self,a):
        dx=(5.8*np.sin(.018*Y+.010*X+2*a)+3.4*np.sin(.027*X-.015*Y-a+1.6))*self.env
        dy=(12.2*np.sin(.015*X+.022*Y-2*a)+4.5*np.sin(.027*X-.018*Y+a+2.2))*self.env
        f=bilinear(self.base,dx,dy)
        ripples=(.035*np.sin(.016*X+.023*Y+2*a)+.019*np.sin(.033*Y-.021*X-a))
        f*=1+(ripples*(.35+.65*self.gold))[...,None]
        return f

class Aurora:
    def __init__(self,base):
        self.base=base
        # Mountain ridge is held still. Tight mask ends before the skyline.
        self.sky=mask_polygon([(0,0),(511,0),(511,260),(460,257),(405,242),(363,222),(326,244),(302,264),(264,273),(222,279),(193,269),(151,258),(119,249),(77,237),(38,247),(0,263)],3.5)
        # Movement within the aurora curtains is strongest in the green/purple
        # luminous regions; stars retain their positions and mountain edges.
        lum=np.mean(base,axis=2)
        blurred=np.float32(Image.fromarray(np.uint8(np.clip(lum,0,255))).filter(ImageFilter.GaussianBlur(10)))
        bright=np.clip((blurred-26)/90,0,1)
        green=np.clip((base[:,:,1]-base[:,:,2]+12)/52,0,1)
        purple=np.clip((base[:,:,0]-base[:,:,1]+5)/50,0,1)
        colour=np.clip(green+purple,.25,1)
        # Blend broadly rather than warping individual stars.
        glow=np.float32(Image.fromarray(np.uint8(bright*colour*255)).filter(ImageFilter.GaussianBlur(8)))/255.
        self.motion=self.sky*np.clip(glow*1.45,.16,.96)*smoothstep(0,25,X)*smoothstep(511,486,X)
        self.light=self.sky*np.clip(glow*1.1,0,1)
        self.water=smoothstep(357,388,Y)*smoothstep(511,488,Y)
    def render(self,a):
        dx=(13*np.sin(.023*Y+.014*X-2*a)+6.8*np.sin(.043*Y-.019*X+3*a+1.1))*self.motion
        dy=(4.0*np.sin(.024*X-.015*Y+2*a)+2.5*np.sin(.027*Y+.041*X-a))*self.motion
        f=shift_region(self.base,dx,dy,self.sky,(0,0,512,292))
        wave=(.075*np.sin(.014*X+.021*Y-2*a)+.048*np.sin(.033*X-.011*Y+3*a+1.2))*self.light
        f*=1+wave[...,None]
        # Lapping reflections: low amplitude moving horizontal wavelets.
        dx=(2.8*np.sin(.30*Y+.035*X-6*a)+1.2*np.sin(.19*Y-.044*X-9*a))*self.water
        dy=(1.05*np.sin(.20*Y+.016*X-5*a)+.72*np.sin(.39*Y-.04*X-8*a))*self.water
        reflection=bilinear(self.base,dx,dy,(0,354,512,512))
        f[354:]=mix(f[354:],reflection,self.water[354:])
        f[354:]*=1+(self.water[354:]*(.035*np.sin(.045*X[354:]-.045*Y[354:]+3*a)+.020*np.sin(.27*Y[354:]+7*a)))[...,None]
        return f

CLASSES={'hearth':Hearth,'winter-sanctuary':Winter,'deep-stillness':Stillness,'aurora':Aurora}
def frame(scene,phase):return np.uint8(np.clip(scene.render(phase),0,255))
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--scene',choices=CLASSES,required=True)
    p.add_argument('--input',required=True)
    p.add_argument('--output',required=True)
    p.add_argument('--preview',action='store_true',help='4x2 grid sampled around full loop')
    p.add_argument('--crf',type=int,default=23)
    args=p.parse_args()
    source=Image.open(args.input).convert('RGB').resize((N,N),Image.Resampling.LANCZOS)
    base=np.asarray(source,dtype=np.float32)
    scene=CLASSES[args.scene](base); duration=DURATIONS[args.scene]
    if args.preview:
        sheet=Image.new('RGB',(N*4,N*2))
        for i in range(8):sheet.paste(Image.fromarray(frame(scene,2*np.pi*i/8)),((i%4)*N,(i//4)*N))
        sheet.save(args.output)
        return
    n=round(duration*FPS)
    first=frame(scene,0);last=frame(scene,2*np.pi)
    diff=np.mean(np.abs(first.astype(np.int16)-last.astype(np.int16)))
    assert diff<.005,('seam',diff)
    cmd=['ffmpeg','-y','-loglevel','error','-threads','2','-f','rawvideo','-pix_fmt','rgb24','-s',f'{N}x{N}','-r',str(FPS),'-i','-','-an','-vf','scale=768:768:flags=lanczos','-c:v','libx264','-profile:v','main','-level','3.1','-pix_fmt','yuv420p','-preset','medium','-crf',str(args.crf),'-g','60','-threads','3','-movflags','+faststart',args.output]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    try:
        for i in range(n):proc.stdin.write(frame(scene,2*np.pi*i/n).tobytes())
    finally:proc.stdin.close()
    assert proc.wait()==0
    print(f'{args.scene}: {duration:g}s, {n} frames, exact seam mean error {diff:.5f}, {Path(args.output).stat().st_size} bytes',flush=True)
if __name__=='__main__':main()
