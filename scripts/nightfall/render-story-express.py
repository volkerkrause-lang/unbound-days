#!/usr/bin/env python3
"""Midnight Express: cyclic panoramic mountains through a stationary train window.
Usage python render_midnight_express.py input.webp output.mp4
"""
import argparse, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw,ImageFilter
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--preview',default='');p.add_argument('--preview-only',action='store_true');args=p.parse_args()
N=512;fps=30;seconds=34;frames=fps*seconds
art=Image.open(args.source).convert('RGB').resize((N,N),Image.Resampling.LANCZOS)
ar=np.asarray(art); yy,xx=np.mgrid[:N,:N]
def ss(z):
 z=np.clip(z,0,1);return z*z*(3-2*z)
def mask(points,blur=0):
 im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon(points,fill=255)
 return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im
def asmask(v):return Image.fromarray(np.uint8(np.clip(v,0,1)*255))
# Precisely inside glass, leave carved trim, curtains and lamp untouched.
window=mask([(216,122),(220,109),(230,102),(250,96),(420,57),(427,72),(432,100),(439,126),(447,151),(454,171),(463,190),(472,207),(479,219),(468,220),(456,226),(443,234),(430,246),(420,261),(416,275),(415,285),(247,283),(233,280),(223,272),(218,261)],1.3)
# Moving panorama samples solely glass interior. Mirror the lower snowy woodland
# above sill to prevent the wood frame drifting into the view.
left,right=224,411
Y=np.arange(N);Y=np.where(Y<119,119+(119-Y)%4,Y);Y=np.where(Y>263,526-Y,Y);Y=np.clip(Y,109,263)
strip=ar[Y,left:right].copy()
pan=np.concatenate((strip,strip[:,::-1]),axis=1); W=pan.shape[1]
pan=Image.fromarray(np.concatenate((pan,pan,pan),axis=1))
# Outside upper pane is fixed so moon stays perfectly stationary. Only horizon
# and landscape drift, with near snow-covered woodland travelling more quickly.
farblend=asmask(ss((yy-117)/22)); nearblend=asmask(ss((yy-185)/26))
moon_protect=asmask(1-ss((np.sqrt((xx-365)**2+(yy-103)**2)-16)/4))
# near and far samples use same original texture at different cyclic velocities.
def shift(phase,k):
 q=(phase*k*W-left)%W
 return pan.transform((N,N),Image.Transform.AFFINE,(1,0,q,0,1,0),Image.Resampling.BILINEAR)
def render(t):
 p=t%1
 bg=Image.composite(shift(p,1),art,farblend)
 bg=Image.composite(shift(p,3),bg,nearblend)
 bg=Image.composite(art,bg,moon_protect)
 return Image.composite(bg,art,window)
if args.preview:
 base=Path(args.preview);base.mkdir(exist_ok=True,parents=True)
 for i in [0,1,120,280,510,760,frames-1,frames]:render(i/frames).save(base/f'{i:04}.png')
 a,b,c,d=(np.asarray(render(i/frames)).astype(np.int16) for i in (0,1,frames-1,frames))
 print('loop exact',np.array_equal(a,d),'seam MAE',np.abs(a-c).mean(),'ordinary MAE',np.abs(a-b).mean(),flush=True)
 print('fixed interior',np.array_equal(a[:,:150],np.asarray(render(.4))[:,:150]), np.array_equal(a[320:,:],np.asarray(render(.4))[320:,:]),flush=True)
 sheet=Image.new('RGB',(1024,768))
 for i,idx in enumerate([0,120,280,510,760,frames-1]):
  im=render(idx/frames).resize((256,256));sheet.paste(im,((i%4)*256,(i//4)*256));
 sheet=sheet.crop((0,0,1024,512));sheet.save(base/'contact.png')
if args.preview_only:raise SystemExit
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','512x512','-r','30','-i','-','-vf','scale=768:768:flags=lanczos','-c:v','libx264','-threads','2','-preset','fast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart','-an',args.output]
ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
try:
 for i in range(frames):
  ff.stdin.write(render(i/frames).tobytes())
  if i%200==0:print('frames',i,'/',frames,flush=True)
finally:ff.stdin.close()
if ff.wait():raise SystemExit('ffmpeg failure')
