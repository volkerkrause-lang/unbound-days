#!/usr/bin/env python3
"""Assemble the immutable, on-demand Nightfall catalogue from reviewed media.
No third-party secrets, network calls or per-listener synthesis. Files are
copied only from this approved local content directory. A missing narration
is an explicit pending entry, not a placeholder audio URL.
"""
from pathlib import Path
import argparse, json, shutil, hashlib, subprocess
STORIES=[
 ('selene','The Chariot of Selene','Mythology',35,'Follow the moon goddess as silver light comes to sleeping villages, mountainous shores and a quiet Mediterranean sea.','The Storyteller'),
 ('thousand-moons','The Garden of a Thousand Moons','Folklore-inspired',30,'A moonlit garden, still ponds and a quiet pavilion; an original imagined Japanese setting.','The Dreamer'),
 ('midnight-express','The Midnight Express','Gentle travel',45,'A warmly lit sleeper carriage makes its unhurried way through the quiet, snowy Alps.','The Wanderer'),
 ('alexandria','The Keeper of Alexandria','Historical imagination',35,'Follow the gentle evening ritual of a librarian in an imagined ancient collection.','The Storyteller'),
 ('heather-hills','Beyond the Heather Hills','Nature',30,'A Highland path, misty heather and the welcoming warmth of a cottage at dusk.','The Wanderer'),
 ('whispering-fountains','The Garden of Whispering Fountains','Historical imagination',35,'Jasmine, moonlit courts and quiet channels of water in a garden inspired by Persian traditions.','The Poet'),
 ('bookshop','The Bookshop After Dark','Comfort',25,'A rainy evening in an imagined Victorian bookshop, with warm lamps and the soft rustle of books.','The Storyteller'),
 ('world-tree','Beneath the World Tree','Mythology',40,'Shelter beneath an imagined Yggdrasil, listening to the gentle rhythm of leaves and stars.','The Poet'),
 ('lighthouse','The Lighthouse Keeper’s Evening','Nature',30,'A peaceful evening routine by a silver sea and a warmly lit window.','The Storyteller'),
 ('stars','A Quiet Journey Among the Stars','Cosmic wonder',45,'Drift out from Earth through an unhurried, softly illuminated celestial landscape.','The Dreamer'),
]
SOUND_THEMES={'rain-window':'Rain','hearth':'Comfort','moonlit-ocean':'Water','forest-stream':'Water','winter-sanctuary':'Winter','rainforest':'Rain','night-train':'Travel','summer-evening':'Nature','deep-stillness':'Noise','aurora':'Atmosphere'}
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def encoded_duration(path):
 p=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)],text=True,capture_output=True,check=True)
 return round(float(p.stdout.strip()),2)
def versioned(src,target,id):
 sha=digest(src);name=f'{id}-{sha[:10]}{src.suffix}'
 out=target/name;out.parent.mkdir(parents=True,exist_ok=True)
 if not out.exists():shutil.copyfile(src,out)
 assert digest(out)==sha
 return './'+out.relative_to(ROOT).as_posix(),sha,out.stat().st_size
def cover(content,id):
 src=content/'covers'/f'{id}.webp'
 return versioned(src,ROOT/'assets/nightfall/covers',id)[0] if src.exists() else ''
def maybe_json(path):
 return json.loads(path.read_text()) if path.exists() else None
def main(content):
 sounds_meta=maybe_json(content/'audio/soundscapes-metadata.json') or []
 editorial=maybe_json(content/'stories/catalogue-metadata.json') or maybe_json(content/'stories/metadata.json') or []
 if isinstance(editorial,dict):editorial=editorial.get('stories',[])
 editorial={v['id']:v for v in editorial}
 # Narration manifest is the specific approved rendering record; absence or
 # any failed hash check keeps the story explicitly unavailable.
 narrations=maybe_json(content/'narration/narrations-metadata.json') or []
 if isinstance(narrations,dict):narrations=narrations.get('stories',[])
 narrations={v['id']:v for v in narrations}
 story_records=[];sound_records=[]
 for id,title,theme,minutes,desc,voice in STORIES:
  meta=maybe_json(content/'stories'/f'{id}.json') or editorial.get(id,{})
  transcript=content/'stories'/f'{id}.txt'
  transcript_url='';words=0
  if transcript.exists() and meta.get('editorialStatus') in ('review-ready','approved','reviewed'):
   transcript_url,script_sha,_=versioned(transcript,ROOT/'assets/nightfall/stories',id)
   assert meta.get('scriptSha256',script_sha)==script_sha or meta.get('sha256')==script_sha, 'Manuscript changed after review: '+id
   words=len(transcript.read_text().split())
   meta={**meta,'scriptSha256':script_sha}
  record={'id':id,'title':title,'description':desc,'theme':theme,'cover':cover(content,id),'src':'','duration':0,'targetMinutes':minutes,'narrator':voice,'transcript':transcript_url,'words':words,'behind':str(meta.get('behind') or meta.get('behindStory') or ''),'provenance':meta,'bytes':0,'sha256':'','version':1,'ready':False}
  n=maybe_json(content/'audio'/f'{id}.json') or narrations.get(id,{})
  audio=content/'audio'/f'{id}.mp3'
  if audio.exists() and n.get('ready') is True and n.get('sha256')==digest(audio) and n.get('sourceSha256')==meta.get('scriptSha256'):
   url,sha,size=versioned(audio,ROOT/'assets/nightfall/audio',id)
   record.update(src=url,sha256=sha,bytes=size,duration=encoded_duration(audio),narrator=n.get('narrator',voice),ready=True,provenance={'story':meta,'narration':n})
  story_records.append(record)
 for v in sounds_meta:
  id=v['id'];audio=content/'audio'/f'{id}.mp3';assert audio.exists() and digest(audio)==v['sha256']
  url,sha,size=versioned(audio,ROOT/'assets/nightfall/audio',id)
  sound_records.append({**v,'src':url,'cover':cover(content,id),'sha256':sha,'bytes':size,'theme':SOUND_THEMES.get(id,'Sounds')})
 assert len(sound_records)==10, 'Require ten real soundscapes'
 # Compact metadata remains part of lazy JS module; full provenance in docs.
 for v in sound_records: assert v['ready'] and v['duration']>0 and v['bytes']>0
 tool=content/'covers/nightfall-tool.webp'
 if tool.exists():
  (ROOT/'assets/planner-art').mkdir(exist_ok=True,parents=True);shutil.copyfile(tool,ROOT/'assets/planner-art/nightfall.webp')
 result={'stories':story_records,'sounds':sound_records}
 (ROOT/'docs/nightfall/catalogue-inventory.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
 (ROOT/'nightfall-catalogue.js').write_text('// Generated by scripts/nightfall/assemble_catalogue.py. Real audio only; pending stories have no src.\nexport const nightfallStories='+json.dumps(story_records,ensure_ascii=False,separators=(',',':'))+';\nexport const nightfallSounds='+json.dumps(sound_records,ensure_ascii=False,separators=(',',':'))+';\n')
 print(f'{sum(bool(x["ready"]) for x in story_records)}/10 stories, {len(sound_records)}/10 real sounds, {sum(bool(x["cover"]) for x in story_records+sound_records)}/20 covers')
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('content',type=Path);parser.add_argument('--root',type=Path,default=Path.cwd());args=parser.parse_args();ROOT=args.root.resolve();main(args.content.resolve())
