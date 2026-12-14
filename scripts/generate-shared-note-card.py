from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import base64,gzip,json
D=Path('functions/lib')
fontroot=Path('/usr/share/fonts/truetype/artifacts/playfair-display')
font=ImageFont.truetype(str(fontroot/'PlayfairDisplay_700Bold.ttf'),53)
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
im=Image.new('RGB',(800,420),'#17362e')
p=im.load()
for y in range(420):
 for x in range(800):
  t=(x/800+y/420)*.5
  p[x,y]=(int(20+t*14),int(48+t*26),int(41+t*20))
d=ImageDraw.Draw(im)
d.rounded_rectangle((35,35,765,385),18,fill='#f7f0df',outline='#c4a575',width=2)
d.rounded_rectangle((47,47,753,373),13,outline='#e4d2ac',width=1)
d.rectangle((89,116,711,117),fill='#d8c29a')
d.rectangle((89,305,711,306),fill='#d8c29a')
def tracked(x,y,s,sz,gap,fill):
 f=ImageFont.truetype(sans,sz)
 for c in s:
  d.text((x,y),c,font=f,fill=fill)
  x+=f.getlength(c)+gap
tracked(90,83,'UNBOUND  /  SHARED NOTES',15,2.4,'#594830')
tracked(90,329,'OPEN THE LINK TO VIEW THE NOTE',13,1.8,'#594830')
d.rounded_rectangle((675,67,711,102),7,fill='#dfe9dc')
d.rounded_rectangle((685,75,701,94),2,outline='#315a49',width=2)
d.line((690,75,690,94),fill='#315a49',width=2)
d.line((693,81,698,81),fill='#315a49',width=1)
d.line((693,85,698,85),fill='#315a49',width=1)
# Raw deflate-compressed raster and antialiased glyph masks, no runtime font dependency.
chars=''.join(chr(i) for i in range(32,127))+''.join(chr(i) for i in range(160,768))+'‘’“”–—…'
# Only real Latin characters and punctuation; avoid fonts' missing-glyph boxes.
import unicodedata
chars=''.join(c for c in chars if c in '‘’“”–—…' or ord(c)<127 or 'LATIN' in unicodedata.name(c,''))
data=bytearray(im.tobytes()); glyph={}
for c in dict.fromkeys(chars):
 l,t,r,b=font.getbbox(c,anchor='ls')
 if r>l and b>t:
  mask=Image.new('L',(r-l,b-t))
  ImageDraw.Draw(mask).text((-l,-t),c,font=font,anchor='ls',fill=255)
  off=len(data);data.extend(mask.tobytes())
 else: off=len(data)
 glyph[c]=[off,l,t,r-l,b-t,round(font.getlength(c))]
b64=base64.b64encode(gzip.compress(data,mtime=0)).decode()
(D/'shared-note-card-data.js').write_text('// 800 × 420 invitation artwork and Playfair Display glyph atlas. See docs/SHARED_NOTE_CARDS.md.\nexport const art = '+json.dumps(b64)+';\nexport const glyphs = '+json.dumps(glyph,ensure_ascii=False,separators=(',',':'))+';\n')
