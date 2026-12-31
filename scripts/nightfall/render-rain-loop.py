import sys, math, random, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src,out=sys.argv[1:3]
S=768; FPS=30; D=12.; scale=S/512
im=Image.open(src).convert('RGB').resize((S,S),Image.Resampling.LANCZOS)
base=np.asarray(im,dtype=np.float32)
maskim=Image.new('L',(S,S)); dr=ImageDraw.Draw(maskim)
# Rain is confined to the actual four panes; curtain, frame, flowers and candle remain still.
for p in [[(182,0),(235,0),(235,144),(126,148)],[(254,0),(493,0),(493,140),(255,145)],[(116,166),(234,161),(234,258),(185,238),(139,229),(92,242)],[(258,161),(493,154),(493,422),(258,414)]]:
 dr.polygon([(int(x*scale),int(y*scale)) for x,y in p],fill=255)
# Leaves on top right, flowers on lower right pane: protect foreground silhouettes.
for p in [[(371,0),(493,0),(493,66),(473,80),(444,68),(429,42),(400,38),(367,65)],[(257,338),(281,338),(299,348),(326,350),(335,373),(319,389),(286,382),(271,363),(257,360)]]:
 dr.polygon([(int(x*scale),int(y*scale)) for x,y in p],fill=0)
mask=np.asarray(maskim.filter(ImageFilter.GaussianBlur(0.9*scale)),dtype=np.float32)/255.
rng=random.Random(17073)
# Periodic downward motion. A droplet's path starts/ends outside the pane,
# so it can loop invisibly. Separate slow rivulets and shorter fast rain streaks.
drops=[]
for pane,n in [((126,149,236),26),((255,147,493),44),((92,266,234),15),((258,426,493),72)]:
 left,bottom,right=pane
 top=0 if bottom<160 else 160
 for j in range(n):
  period=D/rng.choice([1,1,2,2,3,4])
  large=rng.random()<.42
  r=rng.uniform(1.65,3.65) if large else rng.uniform(.65,1.45)
  length=rng.uniform(24,66) if large else rng.uniform(6,22)
  drops.append((rng.uniform(left,right)*scale,top*scale,bottom*scale,period,rng.random(),r*scale,length*scale,rng.uniform(.48,.94),rng.uniform(-1.8,1.8)*scale,rng.random()*2*math.pi))
def render(t):
 frame=base.copy()
 for x,top,bottom,period,phase,r,L,opacity,wobble,phi in drops:
  u=(t/period+phase)%1
  # Gravity: speed gently increases; lateral meander stays under two pixels.
  y=top-L-10+(bottom-top+2*L+20)*(.78*u+.22*u*u)
  xx=x+wobble*math.sin(2*math.pi*u+phi)
  x0=max(0,int(xx-3*r-2)); x1=min(S,int(xx+3*r+3))
  y0=max(0,int(y-L-4)); y1=min(S,int(y+3*r+4))
  if x1<=x0 or y1<=y0: continue
  Y,X=np.mgrid[y0:y1,x0:x1]; dx=X-xx; dy=Y-y
  m=mask[y0:y1,x0:x1]
  if not m.any(): continue
  # Narrow translucent tapering water trail, with a dark side and a silver edge.
  along=np.clip(-dy/max(1,L),0,1)
  width=(.20+.38*(1-along))*r+.25
  trail=np.exp(-((dx-.17*r*np.sin(along*math.pi))/width)**2)*((dy<0)&(dy>-L))*(1-along)**1.5
  leftdark=np.exp(-((dx+.8*r)/max(.5,.32*r))**2)*((dy<0)&(dy>-L))*(1-along)
  # Elongated droplet: lens distortion of the real scene plus a tiny reflected highlight.
  z=(dx/r)**2+((dy+.12*r)/(1.75*r))**2
  shape=np.clip((1-z)*3,0,1)
  lens=np.sqrt(np.maximum(0,1-z))
  sx=np.clip(np.round(X-dx*1.9+lens*2.5*r).astype(int),0,S-1)
  sy=np.clip(np.round(Y-dy*1.25-lens*2.2*r).astype(int),0,S-1)
  patch=frame[y0:y1,x0:x1]
  a=shape*m*opacity*.72
  patch[:]=patch*(1-a[...,None])+base[sy,sx]*a[...,None]
  spec=np.exp(-((dx+.38*r)/max(.40,.38*r))**2-((dy+.75*r)/max(.5,.48*r))**2)
  rim=np.exp(-((dx-.42*r)/max(.35,.30*r))**2-((dy-1.05*r)/max(.5,.38*r))**2)
  edge=(trail*83 + spec*175 + rim*92 - leftdark*17)*m*opacity
  patch[:]=np.clip(patch+edge[...,None]*np.array([.83,.95,1.1]),0,255)
 return np.uint8(np.clip(frame,0,255))
if '--preview' in sys.argv:
 frames=[Image.fromarray(render(t)).resize((384,384)) for t in [0,1.5,3,4.5,6,7.5,9,10.5]]
 board=Image.new('RGB',(384*4,384*2))
 for i,f in enumerate(frames): board.paste(f,((i%4)*384,(i//4)*384))
 board.save(out)
else:
 args=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{S}x{S}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-profile:v','main','-level','3.1','-preset','medium','-crf','22','-g','60','-movflags','+faststart',out]
 proc=subprocess.Popen(args,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)): proc.stdin.write(render(i/FPS).tobytes())
 proc.stdin.close()
 assert proc.wait()==0
 # exact simulation seam
 assert np.array_equal(render(0),render(D))
