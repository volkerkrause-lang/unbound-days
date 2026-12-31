#!/usr/bin/env python3
"""Original Nightfall scene motion. Pillow + NumPy + FFmpeg, no audio."""
import math, random, argparse, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
W=512; FPS=30; TAU=2*math.pi
yy,xx=np.mgrid[:W,:W].astype(np.float32)
def smooth(v):
    v=np.clip(v,0,1);return v*v*(3-2*v)
def poly(points,blur=2.0):
    m=Image.new("L",(W,W));ImageDraw.Draw(m).polygon(points,fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)),dtype=np.float32)/255
def blurmask(mask,r):
    return np.asarray(Image.fromarray(np.uint8(np.clip(mask,0,1)*255)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def remap(base,dx,dy):
    x=np.clip(xx+dx,0,W-1.001);y=np.clip(yy+dy,0,W-1.001)
    i=x.astype(np.int32);j=y.astype(np.int32);wx=(x-i).astype(np.float32)[...,None];wy=(y-j).astype(np.float32)[...,None]
    return (base[j,i]*(1-wx)+base[j,i+1]*wx)*(1-wy)+(base[j+1,i]*(1-wx)+base[j+1,i+1]*wx)*wy
def blend(a,b,m):return a+(b-a)*m[...,None]
def gfield(x,y,rx,ry):return np.exp(-(((xx-x)/rx)**2+((yy-y)/ry)**2))
def to8(x):return np.uint8(np.clip(x,0,255)+.5)
def ocean(base,D):
    p=smooth((yy-223)/65);depth=np.clip((yy-223)/289,0,1)
    moon=1-smooth((np.sqrt((xx-274)**2+(yy-77)**2)-36)/24)
    clouds=(1-smooth((yy-190)/32))*(1-moon)
    edge=smooth(xx/17)*smooth((511-xx)/17)
    # Perspective-dependent travel: deeper water has longer, higher swells.
    phase=TAU*(3.3*depth-0.75*np.log1p(3*depth)+xx/420)
    lum=(base[:,:,0]+base[:,:,1]+base[:,:,2])/3
    shine=smooth((lum-95)/105)*p
    def frame(t):
        u=t/D
        # Two wave trains with different headings and periods; they rejoin in phase.
        a=np.sin(phase-TAU*4*u)
        b=np.sin(TAU*(6.8*depth+xx/190-7*u))
        c=np.sin(TAU*(3.6*depth-xx/275-5*u))
        dy=p*(1.6+7.1*depth)*(0.69*a+0.22*b+0.15*c)
        dx=p*(0.7+4.0*depth)*(0.55*c+0.4*b)
        # A quiet cloud drift, avoiding the fixed lunar disc.
        dx+=clouds*edge*(4.5*np.sin(TAU*u+0.4)+1.2*np.sin(TAU*2*u+yy/100))
        dy+=clouds*0.9*np.sin(TAU*u+xx/100)
        out=remap(base,dx,dy)
        glimmer=(.105*np.sin(TAU*(8*depth+xx/145-11*u))+.05*np.sin(TAU*(14*depth-xx/61-8*u)))
        out*=1+(shine*glimmer)[...,None]
        return to8(out)
    return frame

def forest(base,D):
    # The banks and individual moss-covered stones remain anchored.
    far=poly([(239,220),(269,220),(285,226),(340,232),(391,240),(386,252),(366,262),(346,260),(321,253),(303,253),(291,263),(271,249),(252,239)],2)
    upper=poly([(257,254),(287,250),(302,262),(313,258),(331,257),(362,263),(380,267),(381,282),(349,294),(310,300),(287,293),(267,279)],2)
    mid=poly([(289,288),(385,285),(407,300),(442,300),(471,312),(506,326),(511,355),(464,352),(430,348),(397,344),(360,362),(334,385),(302,386),(281,370),(253,365),(253,342),(271,322),(292,316)],2.8)
    bottom=poly([(277,386),(297,378),(333,379),(376,378),(401,409),(431,426),(511,437),(511,511),(0,511),(0,483),(87,470),(144,460),(193,457),(208,437),(245,440),(261,430)],2.4)
    water=np.maximum.reduce([far,upper,mid,bottom])
    # Exclude distinct foreground stones and rock shores, including near-right boulder.
    obstacles=np.maximum.reduce([
        poly([(0,380),(85,381),(147,394),(179,414),(195,440),(194,458),(163,464),(0,489)],3),
        poly([(136,328),(172,330),(202,337),(221,351),(225,370),(199,376),(154,369),(140,357)],2),
        poly([(193,369),(225,366),(255,371),(278,382),(285,393),(269,403),(217,399),(201,392)],2),
        poly([(383,366),(403,350),(436,345),(476,350),(511,364),(511,415),(489,428),(450,433),(405,422),(386,409)],3),
        poly([(109,480),(140,486),(171,502),(170,511),(83,511),(72,496)],2),
        poly([(193,480),(239,472),(271,484),(285,506),(273,511),(182,511)],2),
        poly([(434,480),(474,465),(505,482),(511,511),(432,511)],2)
    ])
    water*=1-obstacles
    cascade=np.maximum(gfield(328,273,43,16),gfield(326,410,68,20))*water
    depth=np.clip((yy-220)/292,0,1)
    lum=base.mean(axis=2);shine=smooth((lum-105)/95)*water
    def frame(t):
        u=t/D
        # Fast overlapping ripple fields drift towards viewer. Cascades slip vertically,
        # staying masked to original white-water highlights so stones never wobble.
        a=np.sin(TAU*(7.4*depth+xx/170-7*u))
        b=np.sin(TAU*(12*depth-xx/110-10*u))
        dx=water*(0.8+2.9*depth)*(.66*a+.34*b)
        dy=water*(0.9+4.1*depth)*(.52*b+.47*np.sin(TAU*(4*depth+xx/210-5*u)))+cascade*4.6*np.sin(TAU*(yy/20+xx/95-9*u))
        out=remap(base,dx,dy)
        glimmer=.13*np.sin(TAU*(yy/25+xx/90-8*u))+.075*np.sin(TAU*(yy/12-xx/57-10*u))
        out*=1+(shine*glimmer)[...,None]
        # Match the warm reflection; bright flowing foam sparkles, but without flicker.
        return to8(out)
    return frame

def rainforest(base,D):
    # Foreground leaves and flowers mask the distant falling rain.
    fg=np.maximum.reduce([
      poly([(0,0),(119,0),(141,12),(179,0),(231,0),(260,47),(268,83),(270,116),(256,136),(272,168),(276,207),(248,247),(216,231),(176,210),(133,195),(110,183),(72,142),(58,112),(42,165),(18,193),(0,188)],2),
      poly([(0,240),(48,245),(100,257),(136,279),(154,311),(178,343),(195,399),(187,450),(159,427),(132,413),(95,404),(49,378),(0,346)],3),
      poly([(0,446),(60,428),(113,439),(167,467),(214,512),(0,512)],3),
      poly([(300,324),(328,306),(356,303),(396,282),(409,249),(434,242),(465,255),(476,288),(511,260),(511,512),(260,512),(241,470),(223,458),(206,463),(223,441),(267,422),(283,393),(281,362)],2),
      poly([(341,0),(398,0),(414,30),(445,19),(475,34),(473,63),(451,87),(445,124),(439,152),(427,134),(416,96),(400,79),(394,47)],2)
    ])
    background=np.clip(1-fg,.07,1)
    rng=random.Random(91)
    drops=[]
    for i in range(220):
      period=D/rng.choice([3,4,4,5,5,6])
      drops.append((rng.uniform(-8,520),period,rng.random(),rng.uniform(10,28),rng.uniform(0.5,1.25),rng.uniform(31,94),rng.uniform(-2,4)))
    # A few larger droplets travel down already-painted leaves at the front.
    paths=[((128,184),(137,210),(144,232)),((243,224),(248,249),(249,274)),((82,382),(80,410),(78,433)),((433,293),(433,318),(429,341))]
    def frame(t):
      # Nearly vertical strands, each independently timed and faded at boundaries.
      layer=Image.new("L",(W,W));d=ImageDraw.Draw(layer)
      for x,p,phase,length,width,val,slant in drops:
         u=(t/p+phase)%1; y=-length-4+(W+2*length+8)*u
         x0=x+slant*(u-.5)
         d.line((x0-.6,y-length,x0,y),fill=int(val*.35),width=max(1,round(width)))
         d.line((x0-.15,y-length*.55,x0,y),fill=int(val*.75),width=max(1,round(width)))
         d.point((round(x0),round(y)),fill=int(val))
      rain=np.asarray(layer,np.float32)*background
      out=base+rain[...,None]*np.asarray([.6,.83,1.0],np.float32)
      # Droplets at leaf tips glint and release; opacity goes to zero at trajectory ends.
      for i,(p0,p1,p2) in enumerate(paths):
        u=(t/(D/3)+i*.22)%1
        x=(1-u)**2*p0[0]+2*u*(1-u)*p1[0]+u*u*p2[0]
        y=(1-u)**2*p0[1]+2*u*(1-u)*p1[1]+u*u*p2[1]
        opacity=math.sin(math.pi*u)**2
        x0=max(0,int(x)-6);x1=min(W,int(x)+7);y0=max(0,int(y)-7);y1=min(W,int(y)+8)
        g=np.exp(-(((xx[y0:y1,x0:x1]-x)/.9)**2+((yy[y0:y1,x0:x1]-y)/1.7)**2))
        out[y0:y1,x0:x1]+=g[...,None]*np.array([56,76,83],np.float32)*opacity
      return to8(out)
    return frame

def summer(base,D):
    fires=[(27,241),(185,213),(294,253),(449,213),(212,310),(290,323),(374,302),(241,458),(429,446)]
    # Preserve the painted halo shapes using local luminance; fade/move only these
    # individual points. Reconstruct the small background beneath their glow.
    base0=base.copy()
    layers=[]
    for j,(x,y) in enumerate(fires):
      r=10 if j<7 else 14
      x0=max(0,x-r);x1=min(W,x+r+1);y0=max(0,y-r);y1=min(W,y+r+1)
      patch=base[y0:y1,x0:x1].copy()
      localx=xx[y0:y1,x0:x1]-x;localy=yy[y0:y1,x0:x1]-y
      m=np.exp(-((localx/(r*.55))**2+(localy/(r*.55))**2))[...,None]
      blurred=np.asarray(Image.fromarray(to8(patch)).filter(ImageFilter.GaussianBlur(5)),np.float32)
      # Only remove golden emission brighter than local field, leaving blades intact.
      light=np.maximum(0,patch-blurred)*m
      base0[y0:y1,x0:x1]-=light
      layers.append((x,y))
    grass=smooth((yy-171)/75)*(0.5+0.5*smooth((511-yy)/40))
    # Soft foliage breeze, with trunks/sky anchored and each patch moving at its own phase.
    top=poly([(0,0),(312,0),(338,32),(382,68),(344,102),(279,91),(202,102),(143,151),(69,156),(0,197)],3)
    top*=smooth((xx+8)/100)*smooth((yy+10)/90)
    def frame(t):
      u=t/D
      sway=grass*(2.8*np.sin(TAU*(2*u+yy/215+xx/300))+1.25*np.sin(TAU*(4*u+xx/175-yy/290)))
      dx=sway+top*2.2*np.sin(TAU*(2*u+xx/160))
      dy=grass*.75*np.sin(TAU*(3*u+xx/270+yy/300))+top*.9*np.cos(TAU*(2*u+xx/190))
      out=remap(base0,dx,dy)
      for j,(x,y) in enumerate(layers):
         phase=j*.731
         a=TAU*(u*(2+j%3)+phase)
         bx=x+(2.5+j%3)*math.sin(a)
         by=y+(1.8+j%2*1.2)*math.cos(TAU*(2*u+phase+.2))
         twinkle=.48+.52*(.5+.5*math.sin(TAU*(u*(3+j%3)+j*.31)))**1.7
         x0=max(0,int(bx)-21);x1=min(W,int(bx)+22);y0=max(0,int(by)-21);y1=min(W,int(by)+22)
         dd=(xx[y0:y1,x0:x1]-bx)**2+(yy[y0:y1,x0:x1]-by)**2
         glow=(np.exp(-dd/(4.7 if j<7 else 6.2)**2)*32+np.exp(-dd/2.35**2)*86+np.exp(-dd/1.15**2)*126)*twinkle
         out[y0:y1,x0:x1]+=glow[...,None]*np.array([1.0,.68,.20],np.float32)
      return to8(out)
    return frame

SCENES={'moonlit-ocean':(ocean,16),'forest-stream':(forest,16),'rainforest':(rainforest,12),'summer-evening':(summer,18)}
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('scene',choices=SCENES);ap.add_argument('source');ap.add_argument('output')
    ap.add_argument('--preview',action='store_true');ap.add_argument('--size',type=int,default=768)
    args=ap.parse_args()
    maker,D=SCENES[args.scene]
    base=np.asarray(Image.open(args.source).convert('RGB').resize((W,W),Image.Resampling.LANCZOS),np.float32)
    frame=maker(base,D)
    # Quantized continuity: phase at end matches start exactly (tiny floating
    # rounding differences permitted, no visually perceptible discontinuity).
    a,b=frame(0),frame(D)
    delta=np.abs(a.astype(int)-b.astype(int));print(args.scene,'seam mean',delta.mean(),'max',delta.max(),flush=True)
    assert delta.mean()<.02
    if args.preview:
        ts=[0,D/8,D/4,3*D/8,D/2,5*D/8,3*D/4,7*D/8]
        board=Image.new('RGB',(W*4,W*2))
        for j,t in enumerate(ts):board.paste(Image.fromarray(frame(t)),((j%4)*W,(j//4)*W))
        board.save(args.output)
        return
    ff=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','512x512','-r',str(FPS),'-i','-','-an','-vf',f'scale={args.size}:{args.size}:flags=lanczos','-c:v','libx264','-pix_fmt','yuv420p','-profile:v','main','-level','3.1','-preset','medium','-crf','22','-g','60','-movflags','+faststart','-threads','4',args.output]
    proc=subprocess.Popen(ff,stdin=subprocess.PIPE)
    for i in range(D*FPS):proc.stdin.write(frame(i/FPS).tobytes())
    proc.stdin.close();assert proc.wait()==0
    print(args.output,Path(args.output).stat().st_size,flush=True)
if __name__=='__main__':main()
