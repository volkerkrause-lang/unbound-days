from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import base64,gzip,json
D=Path('functions/lib')
fontroot=Path('/usr/share/fonts/truetype/artifacts/playfair-display')
font=ImageFont.truetype(str(fontroot/'PlayfairDisplay_700Bold.ttf'),68)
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
d.line((105,119,695,119),fill='#d9c5a2',width=1)
d.line((105,309,695,309),fill='#d9c5a2',width=1)
def tracked_center(y,s,sz,gap,fill):
 f=ImageFont.truetype(sans,sz)
 x=(800-sum(f.getlength(c)+gap for c in s)+gap)/2
 for c in s:
  d.text((x,y),c,font=f,fill=fill)
  x+=f.getlength(c)+gap
# Small stamped sprig and restrained, notebook-like corner ornaments.
d.ellipse((381,57,419,95),fill='#e3eadb',outline='#b7c4ac')
d.line((394,85,405,67),fill='#315a49',width=2)
d.ellipse((393,72,401,79),fill='#315a49')
d.ellipse((401,75,409,81),fill='#315a49')
for x in (76,724):
 for y in (77,343):
  d.polygon(((x,y-5),(x+5,y),(x,y+5),(x-5,y)),fill='#b59466')
tracked_center(96,'UNBOUND  /  SHARED NOTES',12,2.1,'#594830')
tracked_center(333,'OPEN THE LINK BELOW',13,2.3,'#594830')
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
