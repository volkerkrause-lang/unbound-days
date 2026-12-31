#!/usr/bin/env python3
"""Night Train: original Ringbound artwork, periodic layered window view. No audio.
Usage: python3 render_night_train.py input.webp output.mp4
Requires Pillow, numpy, ffmpeg. First/last frames have continuous cyclic motion.
"""
import argparse, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ap=argparse.ArgumentParser();ap.add_argument('source');ap.add_argument('output');ap.add_argument('--preview-dir');ap.add_argument('--seconds',type=int,default=32);args=ap.parse_args()
N=512;FPS=30;frames=FPS*args.seconds
source=Image.open(args.source).convert('RGB').resize((N,N),Image.Resampling.LANCZOS)
a=np.asarray(source).astype(np.float32)
y,x=np.mgrid[:N,:N]

def smoothstep(z):
    z=np.clip(z,0,1);return z*z*(3-2*z)

def poly(points,blur=0):
    im=Image.new('L',(N,N));ImageDraw.Draw(im).polygon(points,fill=255)
    if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(im).astype(np.float32)/255

# The only region modified is the glass. Rounded original window frame, lamp,
# cup, table, seat and vase remain part of the untouched still.
window=poly([(171,79),(174,64),(183,53),(197,47),(229,41),(461,17),(480,17),(495,23),(505,37),(510,54),(511,325),(485,325),(206,318),(190,315),(180,309),(173,298),(169,280),(168,171),(170,110)],1.2)
# Fine warm-coloured blossoms, stems, reflections are preserved above window.
# A soft mask excludes any dark stray background pixels within flower crown.
flower_poly=poly([(417,310),(420,293),(429,285),(441,285),(446,277),(465,281),(479,270),(490,273),(511,280),(511,332),(446,336),(440,320)],2)
r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
flower=flower_poly*smoothstep((r-b-5)/18)*smoothstep((r+g-82)/54)
# Preserve fine stems with explicit narrow antialiased strokes.
stems=Image.new('L',(N,N));d=ImageDraw.Draw(stems)
for pts in [[(474,323),(455,304),(440,291)],[(475,323),(470,302),(458,283)],[(477,324),(483,306),(490,277)],[(478,323),(494,304),(509,291)],[(474,323),(441,318),(430,307)],[(477,323),(488,314),(500,306)]]:
    d.line(pts,fill=165,width=2)
flower=np.maximum(flower,np.asarray(stems.filter(ImageFilter.GaussianBlur(.45)))/255)
window*=1-flower
# Isolate the tall near-window tree by silhouette; the sky and ground behind the
# tree are filled from adjacent painted artwork, not invented photorealism.
tree_shape=poly([(175,308),(174,264),(176,231),(177,211),(179,189),(183,181),(181,171),(192,169),(194,157),(190,151),(197,149),(200,137),(208,139),(213,130),(221,133),(224,142),(231,141),(234,151),(243,149),(244,159),(252,159),(251,170),(262,174),(268,185),(260,193),(268,203),(258,216),(257,227),(248,238),(246,253),(238,268),(236,289),(242,309)],2.3)
# Near tree has a dark bluish silhouette; remove bright sky contamination along foliage.
lum=a.mean(2);threshold=55-18*smoothstep((y-165)/70)
alpha_tree=tree_shape*smoothstep((threshold+11-lum)/18)
# Core trunks/foliage remain opaque; use a spatial mask for replacement to remove ghost tree.
clear_mask=poly([(168,318),(166,124),(271,123),(277,318)],8)*window
replacement=np.roll(a,-113,axis=1)
# Lower flowers are replaced in moving land texture by reflected clean landscape at left.
flower_fill=smoothstep((x-402)/14)*smoothstep((y-260)/10)
replacement_flow=a[y,np.clip(404-np.maximum(x-404,0),276,404)]
clean=a*(1-clear_mask[...,None])+replacement*clear_mask[...,None]
clean=clean*(1-flower_fill[...,None])+replacement_flow*flower_fill[...,None]
# Extend the clean scene using a reflected seamless panorama. The continuous
# periodic texture has no cut; distant mountain silhouettes drift once per loop,
# the near ground twice and the free-standing trees four times.
# Crop avoids glass edges; edge content is extrapolated under the rounded corners.
left,right=181,505
# Reflect near-ground brushwork above the curved sill, excluding wood trim.
valid_y=np.where(np.arange(N)<=300,np.arange(N),np.maximum(250,600-np.arange(N)))
strip=clean[valid_y,left:right,:].copy();w=strip.shape[1];period=2*w
pan=np.concatenate([strip,strip[:,::-1,:]],axis=1)
# Periodic texture blend via interpolation gives sub-pixel motion, not pixel stepping.
cols=np.arange(N,dtype=np.float32)-left

def slide(phase,cycles):
    u=(cols+phase*period*cycles)%period;i=np.floor(u).astype(int);f=(u-i)[None,:,None]
    return pan[:,i,:]*(1-f)+pan[:,(i+1)%period,:]*f

sky=a.copy();sky=sky*(1-clear_mask[...,None])+replacement*clear_mask[...,None]
# Mountain motion gradually fades in below the fixed moon and upper sky. Smooth
# transition around the dark distant ridge preserves the painterly horizon.
w_far=smoothstep((y-166)/34)[...,None]
w_near=smoothstep((y-239)/31)[...,None]
# Real source tree sprite, periodic landscape placements. Each sprite is separated
# enough that only one or two are in view; all enter/exit past the physical window.
sp0,sp1=168,275;tree_rgb=a[:,sp0:sp1,:];tree_a=alpha_tree[:,sp0:sp1];sw=sp1-sp0
# Alternate tree size and depth; nonuniform spacing avoids identical rhythmic passes.
tree_scene_period=1024
instances=[(5,1.00,0),(387,.72,22),(740,1.07,-3)]

def tree_sprite(world_x,scale,offset,flipped=False):
    rgb=Image.fromarray(tree_rgb.astype('uint8'));al=Image.fromarray(np.round(tree_a*255).astype('uint8'))
    # Crop around foliage, scale before depositing; trunk base sits naturally in meadow.
    crop=(0,125,sw,313);rgb=rgb.crop(crop);al=al.crop(crop)
    wh=(round(rgb.width*scale),round(rgb.height*scale));rgb=rgb.resize(wh,Image.Resampling.BICUBIC);al=al.resize(wh,Image.Resampling.BICUBIC)
    if flipped:rgb=rgb.transpose(Image.Transpose.FLIP_LEFT_RIGHT);al=al.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return world_x, 313-wh[1]+offset, np.asarray(rgb).astype(np.float32),np.asarray(al).astype(np.float32)/255
sprites=[tree_sprite(v,s,o,i%2==1) for i,(v,s,o) in enumerate(instances)]

# Use a loop closure without duplicating the first frame. The pixel state at t=T
# is mathematically identical to t=0, and t=T-1 obeys the normal frame interval.
def frame(p):
    p=p%1
    far=slide(p,1);near=slide(p,2)
    bg=sky*(1-w_far)+far*w_far
    bg=bg*(1-w_near)+near*w_near
    movement=p*tree_scene_period*3
    for start,top,rgb,alpha in sprites:
        width=rgb.shape[1]
        pos=(start+178-movement)%tree_scene_period
        for px in (pos,pos-tree_scene_period):
            if px>=N or px+width<0:continue
            # Fractional translation sampled with bilinear weights.
            xx0=max(0,int(np.floor(px)));xx1=min(N,int(np.ceil(px+width)))
            u=np.arange(xx0,xx1)-px;ii=np.floor(u).astype(int);frac=u-ii
            ii0=np.clip(ii,0,width-1);ii1=np.clip(ii+1,0,width-1)
            valid0=((ii>=0)&(ii<width));valid1=((ii+1>=0)&(ii+1<width))
            A=alpha[:,ii0]*(1-frac)*valid0+alpha[:,ii1]*frac*valid1
            C=(rgb[:,ii0,:]*(alpha[:,ii0]*(1-frac)*valid0)[...,None]+rgb[:,ii1,:]*(alpha[:,ii1]*frac*valid1)[...,None]);bot=min(N,top+rgb.shape[0]);sl=slice(0,bot-top)
            bg[top:bot,xx0:xx1]=bg[top:bot,xx0:xx1]*(1-A[sl,...,None])+C[sl]
    comp=a*(1-window[...,None])+bg*window[...,None]
    return Image.fromarray(np.clip(comp,0,255).astype('uint8'))

if args.preview_dir:
    p=Path(args.preview_dir);p.mkdir(exist_ok=True,parents=True)
    for i in [0,1,60,180,300,480,660,840,frames-1,frames]: frame(i/frames).save(p/f'{i:04}.png')
    assert np.array_equal(np.asarray(frame(0)),np.asarray(frame(1)))
cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size','512x512','-framerate',str(FPS),'-i','-','-vf','scale=768:768:flags=lanczos','-c:v','libx264','-preset','medium','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart','-threads','4','-an',args.output]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
try:
    for i in range(frames): proc.stdin.write(np.asarray(frame(i/frames)).tobytes())
finally:proc.stdin.close()
if proc.wait():raise SystemExit('ffmpeg render failed')
