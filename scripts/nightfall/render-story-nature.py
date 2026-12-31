"""Silent periodic motion for original Nightfall story cover art."""
import argparse,glob,os,subprocess,math,time
import numpy as np
P=argparse.ArgumentParser()
P.add_argument('--covers',required=True)
P.add_argument('--out',required=True)
P.add_argument('--scene',required=True,choices=['thousand-moons','heather-hills','lighthouse','stars'])
a=P.parse_args(); n=512
src=glob.glob(os.path.join(a.covers,a.scene+'-*.webp'))[0]
raw=subprocess.check_output(['ffmpeg','-v','error','-i',src,'-vf','scale=512:512:flags=lanczos','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
im=np.frombuffer(raw,dtype=np.uint8).reshape(n,n,3).copy()
y,x=np.mgrid[0:n,0:n].astype(np.float32); X=x/(n-1);Y=y/(n-1); tw=2*np.pi
def ellipse(cx,cy,rx,ry,fade=.3):
    d=np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2); q=np.clip((1-d)/fade,0,1);return q*q*(3-2*q)
def poly(pts,fade=.024):
    inside=np.zeros((n,n),bool);dist=np.full((n,n),100.,np.float32)
    for (x1,y1),(x2,y2) in zip(pts,pts[1:]+pts[:1]):
        inside^=((Y>y1)!=(Y>y2))&(X<(x2-x1)*(Y-y1)/(y2-y1+1e-20)+x1)
        f=np.clip(((X-x1)*(x2-x1)+(Y-y1)*(y2-y1))/((x2-x1)**2+(y2-y1)**2+1e-20),0,1)
        dist=np.minimum(dist,np.sqrt((X-x1-f*(x2-x1))**2+(Y-y1-f*(y2-y1))**2))
    q=np.where(inside,np.clip(dist/fade,0,1),0);return q*q*(3-2*q)
def sample(dx,dy):
    xx=np.clip(x+dx,0,n-1.001);yy=np.clip(y+dy,0,n-1.001)
    ix=xx.astype(np.int32);iy=yy.astype(np.int32);fx=(xx-ix).astype(np.float32)[...,None];fy=(yy-iy).astype(np.float32)[...,None]
    return (im[iy,ix]*(1-fx)+im[iy,ix+1]*fx)*(1-fy)+(im[iy+1,ix]*(1-fx)+im[iy+1,ix+1]*fx)*fy
def wave(t,k=1):
    return np.sin(k*t+tw*(Y*16+X*.65))
def cloudmask(pts,moon=None):
    m=poly(pts,.055)
    if moon:m*=1-ellipse(*moon,.4)
    return m
dur={'thousand-moons':20,'heather-hills':24,'lighthouse':20,'stars':24}[a.scene]
if a.scene=='thousand-moons':
    water=poly([(0.27,.60),(.37,.54),(.67,.52),(.78,.58),(.89,.66),(.92,.73),(.78,.79),(.63,.91),(.50,.99),(.24,.97),(.37,.87),(.32,.76),(.22,.72)],.035)
    koi1=ellipse(.477,.804,.10,.052,.8);koi2=ellipse(.78,.711,.09,.05,.8)
    branch=ellipse(.88,.19,.16,.23,.55); branch2=ellipse(.14,.09,.33,.14,.5)
    moon=ellipse(.628,.112,.068,.067,.45)
    lamp=ellipse(.435,.468,.16,.08,.8)
    refl=ellipse(.64,.82,.17,.18,.75)*water
elif a.scene=='heather-hills':
    sky=cloudmask([(0,0),(1,0),(1,.36),(.85,.28),(.68,.25),(.57,.21),(.45,.23),(.34,.16),(.2,.16),(0,.30)],(.60,.096,.072,.072))
    lake=poly([(.02,.435),(.21,.421),(.43,.419),(.55,.429),(.7,.445),(.67,.49),(.42,.497),(.19,.48),(.04,.47)],.018)
    meadow=poly([(0,.54),(.33,.52),(.39,.62),(.48,.7),(.4,.94),(.39,1),(0,1)],.045)+poly([(.77,.52),(1,.50),(1,1),(.86,1),(.75,.83),(.69,.72),(.64,.67)],.05)
    smoke=poly([(.748,.415),(.735,.389),(.754,.355),(.79,.337),(.80,.29),(.85,.31),(.84,.36),(.80,.39),(.78,.416)],.025)
    windows=ellipse(.738,.469,.075,.029,.8)
elif a.scene=='lighthouse':
    sky=cloudmask([(0,0),(1,0),(1,.50),(.56,.49),(.55,.26),(.48,.09),(.38,.09),(.34,.34),(.28,.49),(0,.51)],(.737,.196,.068,.068))
    sea=poly([(.485,.50),(1,.49),(1,.84),(.909,.77),(.85,.73),(.79,.68),(.66,.65),(.49,.58)],.023)
    reflect=ellipse(.75,.637,.18,.18,.85)*sea;lamp=ellipse(.421,.204,.047,.047,.75)
    grass=poly([(0,.64),(.28,.62),(.48,.69),(.61,.77),(.98,.94),(1,1),(0,1)],.065)
else:
    planet=ellipse(.784,.20,.27,.18,.32)
    nebula=(1-planet)*np.clip(np.abs(Y-.51)*-.8+.75,.1,.8)
    star_mask=(np.min(im.astype(np.float32),axis=2)>120).astype(np.float32)*(1-planet)
    yy,xx=np.where(star_mask>.5)
    # Compact soft twinkle on a few naturally bright stars, never adding moving points.
    starry=star_mask*0
    for cx,cy in [(0.182,.133),(.328,.137),(.67,.369),(.23,.756),(.78,.67),(.89,.42),(.48,.056),(.084,.72)]:
        starry+=ellipse(cx,cy,.027,.027,.95)
    starry*=1-planet
def frame(t):
    if a.scene=='thousand-moons':
        # Individual koi gently shift within their painted silhouette; surrounding pond flows independently.
        dx=water*(2.2*np.sin(2*t+30*Y+4*X)+1.0*np.sin(3*t+14*Y-6*X))
        dy=water*(1.5*np.sin(t+24*Y+3*X)+.7*np.sin(3*t+10*X))
        dx+=koi1*5.5*np.sin(t)+koi2*4.2*np.sin(t+1.2)
        dy+=koi1*3.5*np.sin(t+.7)+koi2*4.5*np.sin(t+2.5)
        dx+=branch*1.9*np.sin(t+4*Y)+branch2*1.7*np.sin(t+5*Y)
        dy+=branch*1.2*np.cos(t+3*X)
        f=sample(dx,dy)
        light=1+.06*refl*(wave(t,2)+.35*np.sin(3*t+45*Y))+.024*lamp*np.sin(2*t+.2)
    elif a.scene=='heather-hills':
        dx=sky*(7*np.sin(t)+3*np.sin(t+10*Y))+lake*2.1*wave(t,2)+meadow*1.7*np.sin(2*t+11*X+8*Y)+smoke*5*np.sin(t+18*Y)
        dy=sky*1.6*np.sin(t+.9)+lake*1.2*np.sin(2*t+70*Y)+meadow*.9*np.sin(2*t+9*X)+smoke*2*np.sin(t+10*X)
        f=sample(dx,dy)
        light=1+.07*lake*wave(t,3)+windows*.07*np.sin(3*t)
    elif a.scene=='lighthouse':
        dx=sky*(6*np.sin(t)+2*np.sin(t+6*Y))+sea*(3.7*wave(t,3)+1.4*np.sin(t+40*Y-5*X))+grass*1.4*np.sin(2*t+15*X)
        dy=sky*1.8*np.sin(t+1)+sea*(1.7*wave(t,3)+.8*np.sin(2*t+57*Y))+grass*.6*np.sin(2*t+15*X)
        f=sample(dx,dy)
        light=1+reflect*.10*(wave(t,3)+.3*np.sin(2*t+Y*77))+lamp*.12*(.5+.5*np.sin(t))**3
    else:
        dx=nebula*(3.8*np.sin(t)+2.3*np.sin(t+Y*6))
        dy=nebula*(2.4*np.cos(t)+1.3*np.sin(t+X*6))
        f=sample(dx,dy)
        light=1+nebula*.035*np.sin(t+X*11+Y*4)+starry*.12*np.sin(2*t+X*13+Y*22)
    return np.uint8(np.clip(f*light[...,None],0,255))
os.makedirs(a.out,exist_ok=True); dst=os.path.join(a.out,a.scene+'-loop.mp4')
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','512x512','-r','30','-i','-','-an','-vf','scale=768:768:flags=lanczos','-c:v','libx264','-threads','2','-preset','fast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',dst]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(dur*30):
    p.stdin.write(frame(tw*i/(dur*30)).tobytes())
p.stdin.close(); assert p.wait()==0
print(a.scene,dur,os.path.getsize(dst),flush=True)
# contact sheet, four phases
frames=[frame(tw*i/4) for i in range(4)]
sheet=np.concatenate([np.concatenate(frames[:2],axis=1),np.concatenate(frames[2:],axis=1)],axis=0)
subprocess.run(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1024x1024','-i','-','-vf','scale=768:768','-frames:v','1',os.path.join(a.out,a.scene+'-phases.jpg')],input=sheet.tobytes(),check=True)
print('phase-zero closure',np.abs(frame(0).astype(int)-frame(tw).astype(int)).mean(),flush=True)
