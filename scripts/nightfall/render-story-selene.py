#!/usr/bin/env python3
"""Selene: isolate the original painted lady, chariot and horses, repair lunar
background from original artwork, and glide across the sky, leaving a quiet moon.
Usage: python render_selene.py input.webp output.mp4 --preview /tmp/qa
"""
import argparse,subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--preview',default='');p.add_argument('--preview-only',action='store_true');args=p.parse_args()
N=512;fps=30;seconds=36;frames=seconds*fps
art=Image.open(args.source).convert('RGB').resize((N,N),Image.Resampling.LANCZOS)
a=np.asarray(art).astype(np.float32);Y,X=np.mgrid[:N,:N]
def ss(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def mask(polys,blur=.65):
 im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
 for poly in polys:d.polygon(poly,fill=255)
 return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im
def L(arr):return Image.fromarray(np.uint8(np.clip(arr,0,1)*255))
def RGB(arr):return Image.fromarray(np.uint8(np.clip(arr,0,255)))
# Carefully traced primary figure and horses. Hair/gauze isolated separately.
dress=[(270,69),(279,69),(283,75),(282,79),(278,85),(277,90),(280,98),(294,104),(302,107),(304,111),(299,113),(289,109),(280,105),(275,101),(278,115),(278,126),(285,134),(290,141),(283,148),(252,145),(230,139),(235,132),(251,126),(257,113),(263,105),(266,99),(263,90),(264,81),(268,76)]
# Chariot's carriage, undercarriage and rim.
carriage=[(200,147),(204,138),(214,132),(232,130),(251,129),(265,132),(277,130),(286,129),(292,124),(298,119),(301,121),(296,129),(292,138),(287,144),(283,149),(267,153),(252,156),(229,156),(211,155)]
horse1=[(290,171),(300,160),(307,155),(308,149),(304,148),(300,151),(295,159),(291,157),(299,145),(305,140),(317,135),(327,135),(336,136),(345,133),(350,124),(355,120),(360,117),(366,117),(370,115),(369,120),(374,115),(374,122),(372,126),(375,130),(376,136),(372,139),(367,136),(365,130),(362,135),(364,145),(360,149),(356,153),(361,158),(367,161),(370,166),(367,170),(362,170),(359,168),(363,165),(360,161),(350,155),(339,154),(329,157),(320,160),(314,166),(306,173),(300,179),(293,180),(292,176),(305,165),(309,160),(311,157),(307,157),(304,160),(295,173),(292,174)]
horse2=[(353,143),(362,138),(372,137),(381,134),(388,125),(395,119),(401,116),(407,116),(412,113),(413,119),(414,122),(414,128),(418,133),(420,136),(417,139),(413,137),(409,131),(406,129),(405,136),(406,145),(411,149),(416,153),(419,158),(423,165),(422,170),(418,169),(414,164),(408,157),(402,155),(397,158),(394,162),(391,168),(387,170),(384,168),(389,164),(392,157),(391,154),(384,153),(376,153),(369,157),(364,160),(360,166),(354,168),(352,164),(359,157),(361,152),(356,150)]
silk=[(132,112),(141,108),(149,103),(160,100),(174,100),(180,101),(167,93),(169,86),(179,80),(190,76),(205,75),(219,78),(232,83),(246,86),(260,83),(266,79),(273,82),(268,90),(260,97),(246,106),(232,112),(218,115),(210,115),(198,116),(190,120),(183,125),(172,126),(165,123),(157,116),(147,115),(137,115),(127,114)]
hair=[(245,76),(251,71),(259,73),(264,70),(275,69),(281,73),(278,79),(272,86),(265,88),(258,85),(252,87),(246,84),(240,85),(238,82),(245,79),(240,77)]
# Thin reins and chariot wheel retained as individual linework, not a rectangle.
opaque=mask([dress,carriage,horse1,horse2,hair],.55)
line=Image.new('L',(N,N));d=ImageDraw.Draw(line)
d.ellipse((229,132,272,176),outline=255,width=3)
d.ellipse((242,147,257,161),outline=195,width=2)
for th in np.linspace(0,2*np.pi,11,endpoint=False):
 d.line((250,154,250+20*np.cos(th),154+20*np.sin(th)),fill=205,width=1)
for points in [[(301,109),(324,120),(347,129),(369,134)],[(301,111),(324,125),(345,134),(366,136)],[(301,110),(290,133),(287,141)],[(275,155),(309,152)],[(307,149),(338,136)],[(360,157),(373,168)],[(361,150),(376,158),(382,167)]]:
 d.line(points,fill=230,width=2)
line=line.filter(ImageFilter.GaussianBlur(.45))
opaque=ImageChops.lighter(opaque,line)
silkMask=mask([silk],1.05)
hard=ImageChops.lighter(opaque,silkMask)
# Broad repaired region catches all translucent paint and removes residual shapes.
# A donor texture is synthesized solely from unobstructed pixels of the same
# moon/sky artwork; radial sampling preserves the moon's curved luminous edge.
heal=hard.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2.5))
H=np.asarray(heal)/255
moonx,moony=316.,129.;dx=X-moonx;dy=Y-moony;rad=np.hypot(dx,dy)
disc=ss((116.5-rad)/2.5).astype(np.float32)
def sample(arr,sx,sy):
 sx=np.clip(sx,0,510.99);sy=np.clip(sy,0,510.99)
 x0=sx.astype(int);y0=sy.astype(int);fx=sx-x0;fy=sy-y0
 if arr.ndim==3:fx=fx[...,None];fy=fy[...,None]
 return arr[y0,x0]*(1-fx)*(1-fy)+arr[y0,x0+1]*fx*(1-fy)+arr[y0+1,x0]*(1-fx)*fy+arr[y0+1,x0+1]*fx*fy
# Heal the entire narrow lunar belt where the chariot covered the moon. Use
# the actual original upper lunar surface, mapped continuously at equal radius
# near the limb and stretched gently in the middle. This avoids averaging craters
# into smears and eliminates every residual horse/line/wheel from the lunar field.
reflect=lambda x,w:np.abs((x+w)%(2*w)-w)
theta=np.arctan2(dy,dx)
phi=-np.pi/2 + .44*np.sin(theta+.6)+.13*np.sin(theta*2-.7)
rho=np.where(rad<118,65+(53/118)*rad,rad)
sx=moonx+rho*np.cos(phi); sy=moony+rho*np.sin(phi)
donor=sample(a,sx,sy)
# Quilt non-repeating, overlapping actual lunar brushwork from the clean moon.
# Patches have colour-matched edges, avoiding the central radial swirl of a
# direct polar stretch; preserve the real rim separately.
rng=np.random.default_rng(429)
patch_size=34; half=17; stride=23
candidates=[]
for cy in range(32,223,4):
 for cx in range(220,408,5):
  ya,xa=cy-half,cx-half
  if np.max(rad[ya:ya+patch_size,xa:xa+patch_size])>110:continue
  if np.max(H[ya:ya+patch_size,xa:xa+patch_size])>.03:continue
  if cy+half<67 or (cy-half>182 and cy+half<219):
   candidates.append(a[ya:ya+patch_size,xa:xa+patch_size].copy())
print('clean lunar patches',len(candidates),flush=True)
z=np.minimum(np.arange(patch_size)+1,np.arange(patch_size,0,-1))/8
win=np.minimum(z,1);win=np.outer(win,win).astype(np.float32)
# Synthesize quilt over padded coordinates so every pixel has full contribution.
tex=np.zeros((N+patch_size,N+patch_size,3),dtype=np.float32);tot=np.zeros((N+patch_size,N+patch_size),dtype=np.float32)
for ty in range(0,N,stride):
 for tx in range(0,N,stride):
  pch=candidates[int(rng.integers(len(candidates)))].copy()
  pch=np.rot90(pch,int(rng.integers(4)))
  if rng.random()<.5:pch=pch[:,::-1]
  # Keep genuine crater details but avoid visible shifts in average patch colour.
  avg=pch.mean(axis=(0,1)); target=np.array([216,197,169])+rng.normal(0,5)
  pch=pch*.98+(target-avg)*.30
  tex[ty:ty+patch_size,tx:tx+patch_size]+=pch*win[...,None]
  tot[ty:ty+patch_size,tx:tx+patch_size]+=win
quilt=tex[:N,:N]/np.maximum(tot[:N,:N,None],.001)
# Smooth the replacement into the existing luminous limb, maintaining exact
# edge colour from radial donor while retaining unmapped original texture.
rim=ss((rad-94)/20)
moon=quilt*(1-rim[...,None])+donor*rim[...,None]
# Use original blue sky just above the wisps, including the proper halo at the
# moon's rim. Soft transitions match the source night's colour.
skyX=130+reflect(X*.81+Y*.21,59); skyY=22+reflect(Y*.86,48)
sky=sample(a,skyX,skyY)
halo=1-ss((rad-122)/19)
sky=sky*(1-halo[...,None])+moon*halo[...,None]
# Preserve precise radial moon edge: sampling at equal radius includes limb glow.
fill=sky*(1-disc[...,None])+moon*disc[...,None]
# No remaining subject details in the centre, but do not replace the surrounding
# cloud bank or stars unnecessarily.
belt=ss((X-111)/22)*ss((440-X)/19)*ss((Y-51)/17)*ss((196-Y)/13)
broader=np.asarray(hard.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(5)))/255
H=np.maximum(broader,belt*ss((124-rad)/11))
bg=a*(1-H[...,None])+fill*H[...,None]
background=RGB(bg)
# Recover colour/alpha rather than moving a hard rectangle of old sky. For
# translucent veil use contrast-derived opacity, and solve foreground colour
# from the original / repaired background compositing equation.
O=np.asarray(opaque).astype(float)/255; S=np.asarray(silkMask).astype(float)/255
diff=np.sqrt(np.mean((a-bg)**2,axis=2))
alpha_o=O*np.clip(diff/46+.15,0,1)
alpha_s=S*np.clip(diff/58+.09,0,.78)
alpha=np.maximum(alpha_o,alpha_s)
# Opaque centre of silhouetted horse and robe stays readable.
alpha=np.maximum(alpha,O*np.clip((diff-12)/42,.0,.93))
rgb=(a-bg*(1-alpha[...,None]))/np.maximum(alpha[...,None],.04)
# Slight cool luminous lift makes source-painted spirits visible away from moon.
rgb=np.clip(rgb,0,255);rgb=rgb*.93+np.array([7,8,13])
sprite=RGB(rgb); matte=L(alpha)
crop=(115,61,430,185);sprite=sprite.crop(crop);matte=matte.crop(crop)
# 27s single forward traverse and 9s calm moon. Re-entry from well outside
# left edge, no reversal, cuts, duplicate chariots or mid-screen fade.
sw=sprite.width; travel=27/seconds
def render(t):
 t=t%1
 if t>=travel:return background.copy()
 q=t/travel
 xpos=-sw-28+(N+sw+56)*q
 bob=1.2*np.sin(2*np.pi*q*3)+.7*np.sin(2*np.pi*q*7)
 yp=61+round(bob)
 dest=background.copy();ix=int(np.floor(xpos));fraction=xpos-ix
 # A fractional affine shift avoids judder for the finely drawn reins.
 sp=sprite.transform((sw+2,sprite.height),Image.Transform.AFFINE,(1,0,-fraction,0,1,0),Image.Resampling.BILINEAR)
 ma=matte.transform((sw+2,matte.height),Image.Transform.AFFINE,(1,0,-fraction,0,1,0),Image.Resampling.BILINEAR)
 dest.paste(sp,(ix,yp),ma)
 return dest
if args.preview:
 base=Path(args.preview);base.mkdir(exist_ok=True,parents=True);background.save(base/'healed-moon.png');matte.save(base/'sprite-alpha.png')
 chk=Image.new('RGB',sprite.size,'#09162c');chk.paste(sprite,(0,0),matte);chk.save(base/'sprite-night.png')
 times=[0,120,280,440,600,790,960,frames-1,frames];sheet=Image.new('RGB',(3*256,3*256))
 for n,i in enumerate(times):
  fr=render(i/frames);fr.save(base/f'{i:04}.png');sheet.paste(fr.resize((256,256)),(n%3*256,n//3*256))
 sheet.save(base/'contact.png')
 a0,b0,c0,d0=(np.asarray(render(i/frames)).astype(np.int16) for i in (0,1,frames-1,frames))
 print('loop exact',np.array_equal(a0,d0),'seam MAE',np.abs(c0-a0).mean(),'ordinary',np.abs(b0-a0).mean(),flush=True)
if args.preview_only:raise SystemExit
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','512x512','-r','30','-i','-','-vf','scale=768:768:flags=lanczos','-c:v','libx264','-threads','2','-preset','fast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart','-an',args.output]
ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
try:
 for i in range(frames):
  ff.stdin.write(render(i/frames).tobytes())
  if i%200==0:print('frames',i,'/',frames,flush=True)
finally:ff.stdin.close()
if ff.wait():raise SystemExit('ffmpeg failure')
