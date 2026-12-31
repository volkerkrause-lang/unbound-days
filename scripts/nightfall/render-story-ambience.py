import argparse, math, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--scene', required=True,choices=['alexandria','whispering-fountains','bookshop','world-tree'])
p.add_argument('--input', required=True);p.add_argument('--output', required=True)
p.add_argument('--preview',action='store_true')
a=p.parse_args()
src=Image.open(a.input).convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
base=np.asarray(src).astype(np.float32); YY,XX=np.mgrid[:512,:512].astype(np.float32)
pi=np.pi; tau=2*pi
T={'alexandria':24,'whispering-fountains':20,'bookshop':20,'world-tree':24}[a.scene]
def g(x,y,sx,sy):return np.exp(-.5*((XX-x)**2/sx**2+(YY-y)**2/sy**2))
def poly(pts,blur=2):
    m=Image.new('L',(512,512)); ImageDraw.Draw(m).polygon(pts,fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
def ramp(x, lo, hi):return np.clip((x-lo)/(hi-lo),0,1)
def warp(img,dx,dy,mask,box):
    x0,y0,x1,y1=box; sl=np.s_[y0:y1,x0:x1]
    X=np.clip(XX[sl]+dx[sl],0,510.999); Y=np.clip(YY[sl]+dy[sl],0,510.999)
    x=X.astype(np.int32);y=Y.astype(np.int32); fx=(X-x)[...,None];fy=(Y-y)[...,None]
    res=(base[y,x]*(1-fx)+base[y,x+1]*fx)*(1-fy)+(base[y+1,x]*(1-fx)+base[y+1,x+1]*fx)*fy
    m=mask[sl][...,None];img[sl]=img[sl]*(1-m)+res*m
blue=ramp(base[:,:,2]-base[:,:,0],4,36)
skyA=poly([(357,210),(365,180),(380,163),(401,151),(425,153),(436,157),(436,220),(425,223),(425,265),(360,270),(357,254)],2)*blue*ramp(np.sqrt((XX-412)**2+(YY-182)**2),19,30)*ramp(np.sqrt(((XX-406)*1.0)**2+((YY-246)*.48)**2),18,27)
waterA=poly([(358,289),(436,289),(436,320),(358,320)],2)*blue
pool=poly([(153,385),(180,374),(237,365),(375,365),(444,374),(462,385),(433,399),(173,399)],2)
jet=poly([(285,305),(302,300),(316,320),(318,374),(308,387),(287,387),(282,365),(281,327)],1)
street=poly([(425,365),(511,360),(511,512),(175,512),(240,481),(365,432),(425,403)],4)
skyW=poly([(0,0),(511,0),(511,166),(477,157),(451,106),(405,94),(365,60),(315,34),(275,24),(228,35),(190,57),(144,81),(104,119),(70,141),(0,168)],3)*blue
warm=ramp(base[:,:,0]-base[:,:,2],24,90)
rng=np.random.default_rng(2235)
rain=np.array([(rng.uniform(0,1),rng.uniform(0,1),rng.integers(14,24),rng.uniform(4,13),rng.uniform(30,61)) for _ in range(255)])
def frame(theta):
    img=base.copy()
    if a.scene=='alexandria':
        # the clouds slide laterally through the fixed masonry opening; moon and beacon remain fixed
        dx=(5*np.sin(theta)+1.8*np.sin(theta*2+YY*.04))*np.ones_like(XX)
        dy=.9*np.sin(theta+XX*.03)
        warp(img,dx,dy,skyA,(348,137,448,277))
        # soft thin cloud layers travel across the narrow opening; preserve moon disk
        clouds=(np.sin(XX*.145-theta+YY*.045)+.65*np.sin(XX*.081-theta*2+YY*.105)+.35*np.sin(XX*.22-theta+YY*.17))
        band=(np.maximum(clouds-.2,0)**1.3)*skyA*g(398,229,30,39)
        img+=band[...,None]*np.array([16,18,20])
        # broad drifting moonlit wisps fade behind arch rather than bounce or morph architecture
        aperture=poly([(355,211),(365,180),(381,159),(400,149),(424,147),(438,151),(438,263),(357,270)],2)*blue*ramp(np.sqrt((XX-412)**2+(YY-182)**2),13,22)*ramp(np.sqrt(((XX-406)*1.0)**2+((YY-246)*.48)**2),10,19)
        layers=np.zeros_like(XX)
        for cx,cy,sx,sy,amp,vel in [(374,212,23,6.5,1.0,1),(405,222,17,4.5,.64,1),(390,166,19,4.3,.55,-1),(424,207,25,4.8,.55,1)]:
            phase=(XX-cx)/(140/tau)-theta*vel
            lobe=np.exp((np.cos(phase)-1)*(140/tau/sx)**2)
            profile=np.exp(-.5*((YY-cy-2*np.sin((XX-cx)*.11-theta*vel))/sy)**2)
            layers+=lobe*profile*amp
        noise=.8+.12*np.sin(XX*.27-YY*.3-theta*2)+.08*np.sin(XX*.13+YY*.44-theta)
        fog=np.clip(layers*noise*aperture,0,1)
        img+=fog[...,None]*np.array([27,29,32])
        d=2.2*np.sin(YY*.9+theta*5+XX*.13); warp(img,d,1.1*np.sin(YY*.8+theta*5),waterA,(347,280,445,325))
        img+=(g(230,365,25,27)*(.11*np.sin(theta*6)+.06*np.sin(theta*11+.6))+g(268,328,13,11)*(.07*np.sin(theta*5+.7)))[...,None]*np.array([65,44,15])
        warp(img,1.6*np.sin(theta*9+YY*.21),1.2*np.sin(theta*11+XX*.2),g(231,360,5,9),(220,342,243,378))
    elif a.scene=='whispering-fountains':
        radius=np.sqrt((XX-300)**2+((YY-386)*4.4)**2)
        rr=np.sin(radius*.32-theta*9)
        warp(img,2.2*rr*(XX-300)/(radius+1),.85*rr,pool*(1-jet),(122,355,492,407))
        warp(img,1.1*np.sin(YY*.28-theta*13)+.45*np.sin(YY*.58-theta*17),2.2*np.sin(YY*.25-theta*15+XX*.25),jet*ramp(base[:,:,0]-base[:,:,2],9,35)*ramp(base[:,:,0],150,210),(279,297,321,392))
        img+=((pool*(1-jet)*np.maximum(0,np.sin(radius*.28-theta*9))**10)*g(300,386,106,8))[...,None]*np.array([14,13,7])
        # luminous thin upward-flowing droplets, no hard particle reset
        drop=g(300,342,11,33)*np.maximum(0,np.sin(YY*.57+theta*13+XX*.88))**12
        img+=drop[...,None]*np.array([19,21,17])
    elif a.scene=='bookshop':
        warp(img,1.0*np.sin(YY*.43+theta*8+XX*.06),.8*np.sin(XX*.19+theta*7),street,(155,300,512,512))
        glow=(g(169,286,25,40)*.045*np.sin(theta*3)+g(415,182,16,22)*.055*np.sin(theta*5+.7))*warm
        img+=glow[...,None]*np.array([64,44,19])
        layer=Image.new('L',(512,512)); d=ImageDraw.Draw(layer)
        for r in rain:
            x0,y0,s,L,al=r; y=(y0+(theta/tau)*s)%1*560-24
            x= x0*554-20 + (y-256)*.07
            # right alley most visible; finer foreground rainfall over the exterior, not indoor scene
            alpha=min(1,max(.12,(x-320)/100))
            d.line([(x,y),(x+L*.12,y+L)],fill=int(al*alpha),width=1)
        rainA=np.asarray(layer).astype(np.float32)/255
        img=img*(1-rainA[...,None])+rainA[...,None]*np.array([185,194,209])
    else:
        # freeze tree silhouette, move only blue-purple auroral curtain texture
        dx=8*np.sin(theta+YY*.02)+4*np.sin(theta*2+YY*.039)
        dy=4*np.sin(theta+XX*.038)
        warp(img,dx,dy,skyW,(0,0,512,175))
        wave=np.sin(XX*.035+YY*.025-theta)+.50*np.sin(XX*.09-YY*.039-theta*2)
        lights=skyW*ramp(base[:,:,2],55,145)*wave
        img+=lights[...,None]*np.array([4,9,13])
        # muted gold highlights slowly shifting within leaf clusters, trunk held fixed
        lum=warm*poly([(0,180),(106,84),(217,31),(341,49),(460,119),(510,191),(510,294),(0,294)],5)
        img+=(lum*np.sin(theta*2+XX*.049+YY*.036))[...,None]*np.array([5,4,2])
    return np.clip(img,0,255).astype(np.uint8)
if a.preview:
    sheet=Image.new('RGB',(1024,512))
    for i in range(8):sheet.paste(Image.fromarray(frame(i*tau/8)).resize((256,256)),((i%4)*256,(i//4)*256))
    sheet.save(a.output,quality=91);quit()
N=T*30
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size','512x512','-framerate','30','-i','-','-vf','scale=768:768:flags=lanczos','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','23','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',a.output]
first=frame(0); second=frame(tau/N); last=frame(tau*(N-1)/N); endpoint=frame(tau)
mae=lambda x,y:float(np.abs(x.astype(float)-y.astype(float)).mean())
print(json.dumps({'scene':a.scene,'duration':T,'seam':mae(last,first),'adjacent':mae(first,second),'endpoint':mae(first,endpoint),'one_second_motion':mae(first,frame(tau/T))}),flush=True)
pipe=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(N):pipe.stdin.write(frame(tau*i/N).tobytes())
pipe.stdin.close()
if pipe.wait():raise RuntimeError('ffmpeg failed')
print(Path(a.output).stat().st_size,flush=True)
