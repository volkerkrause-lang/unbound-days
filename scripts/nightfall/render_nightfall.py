#!/usr/bin/env python3
"""One-time local Kokoro narration renderer. No API, account, credentials or app runtime.
Only render original reviewed scripts; use --audition for the short supplied sample.
"""
import argparse, hashlib, json, math, os, re, subprocess, sys, time, wave
from pathlib import Path
import numpy as np

RATE=24000
VOICES=('bm_george','bm_fable','bm_lewis','bm_daniel','bf_emma','bf_isabella','bf_alice','bf_lily')
MODEL_URL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx'
VOICES_URL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin'
# Values are populated and verified in assets.json from the selected release.
ROOT=Path(__file__).parent
SENTENCE=r'(?<=[.!?])\s+(?=[“"\'‘(A-Z])'

def sha(p):
    with open(p,'rb') as fp:
        return hashlib.file_digest(fp,'sha256').hexdigest()

def verify_model(model, voices):
    pins=json.loads((ROOT/'assets.json').read_text())
    models=[pins['model'],*pins.get('alternativeModels',[])]
    modelhash=sha(model)
    match=next((x for x in models if x['sha256']==modelhash),None)
    if match is None: raise ValueError(f'Unverified model artifact {model}: expected release digest mismatch')
    if sha(voices)!=pins['voices']['sha256']:
        raise ValueError(f'Unverified voice artifact {voices}: expected release digest mismatch')
    return dict(model=match,voices=pins['voices'])

def chunks(text, max_chars=245):
    """Combine brief full sentences where possible. Preserve paragraph cadence.
    Each (chunk, seconds pause) preserves every manuscript word exactly.
    Extremely long sentences split at a punctuation boundary, then words only.
    """
    paras=[re.sub(r'\s+',' ',p).strip() for p in re.split(r'\n\s*\n',text.strip()) if p.strip()]
    for i,para in enumerate(paras):
        b=[]
        for sentence in re.split(SENTENCE,para):
            if len(sentence)>max_chars:
                # Split at comma/semicolon/dash rather than truncate.
                parts=re.split(r'(?<=[,;:—])\s+',sentence)
            else:
                parts=[sentence]
            for part in parts:
                if len(part)<=max_chars:
                    b.append(part)
                    continue
                words=part.split()
                while words:
                    take=[]
                    while words and (not take or len(' '.join(take+[words[0]]))<=max_chars):
                        take.append(words.pop(0))
                    b.append(' '.join(take))
        merged=[]; accum=''
        for line in b:
            if accum and len(accum+' '+line)>max_chars:
                merged.append(accum);accum=''
            accum=(accum+' '+line).strip()
        if accum: merged.append(accum)
        for j,part in enumerate(merged):
            final_para=j+1==len(merged)
            final_story=final_para and i+1==len(paras)
            # Short natural silence at split phrases, longer pauses at breaks.
            # End in stillness, not mechanically prolonged.
            if final_story: pause=2.2
            elif final_para: pause=.72
            elif part.endswith(('.','?','!','.”','!"','?”')): pause=.34
            else: pause=.14
            yield part,pause

def create_engine(model, voicefile, threads):
    import onnxruntime as ort
    ort.disable_telemetry_events()
    from kokoro_onnx import Kokoro
    so=ort.SessionOptions()
    so.intra_op_num_threads=threads
    so.inter_op_num_threads=1
    so.execution_mode=ort.ExecutionMode.ORT_SEQUENTIAL
    session=ort.InferenceSession(str(model),sess_options=so,providers=['CPUExecutionProvider'])
    return Kokoro.from_session(session,str(voicefile))

def ffmpeg(*args):
    return subprocess.run(['ffmpeg','-nostdin','-hide_banner','-y',*map(str,args)],
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True, text=True)

def extract_loudnorm(stderr):
    a=stderr.rfind('{'); b=stderr.find('}',a)
    if a<0 or b<a: raise RuntimeError('Could not parse loudness')
    return json.loads(stderr[a:b+1])

def normalize(wav,out,bitrate):
    filt='loudnorm=I=-23:TP=-3:LRA=8'
    stats=extract_loudnorm(ffmpeg('-i',wav,'-af',filt+':print_format=json','-f','null','-').stderr)
    kwargs={
        'measured_I':stats['input_i'],
        'measured_TP':stats['input_tp'],
        'measured_LRA':stats['input_lra'],
        'measured_thresh':stats['input_thresh'],
        'offset':stats['target_offset'],
    }
    if any(not math.isfinite(float(v)) for v in kwargs.values()):
        raise RuntimeError('Invalid loudness measurements')
    af=filt+':'+':'.join(f'{k}={v}' for k,v in kwargs.items())+':linear=true:print_format=json'
    # Compress once at modest mono speech bandwidth; don't repeatedly re-encode.
    temp=out.with_name(out.stem+'.partial.mp3')
    ffmpeg('-i',wav,'-af',af,'-ar',RATE,'-ac','1','-c:a','libmp3lame','-b:a',bitrate,
           '-map_metadata','-1','-id3v2_version','3','-metadata','comment=Original narration; Nightfall','-write_xing','1',temp)
    measured=extract_loudnorm(ffmpeg('-i',temp,'-af',filt+':print_format=json','-f','null','-').stderr)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_streams','-show_format','-of','json',str(temp)]))
    stream=probe['streams'][0]; dur=float(probe['format']['duration'])
    assert stream['channels']==1 and int(stream['sample_rate'])==RATE and dur>1
    assert abs(float(measured['input_i'])+23)<1.5,measured
    assert float(measured['input_tp'])<=-2.0,measured
    # Decode entire encoded file once as structural QA.
    ffmpeg('-v','error','-i',temp,'-f','null','-')
    temp.replace(out)
    return dict(duration=round(dur,3),bytes=out.stat().st_size,sha256=sha(out),
                integratedLufs=float(measured['input_i']),truePeakDb=float(measured['input_tp']),
                codec='mp3',rate=RATE,channels=1,bitrate=bitrate)

def atomic_json(path,data):
    Path(path).parent.mkdir(parents=True,exist_ok=True)
    temporary=Path(path).with_suffix('.tmp.json')
    temporary.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    temporary.replace(path)

def render(args):
    pins=verify_model(Path(args.model),Path(args.voices))
    inputfile=Path(args.input); out=Path(args.output)
    text=inputfile.read_text(); words=len(text.split())
    if not args.audition and (not args.approved or words<2000):
        raise SystemExit('Full story requires explicit script/voice approval and at least 2000 manuscript words; use --audition only for preview.')
    if args.audition and words>300:
        raise SystemExit('An audition must be a short sample.')
    out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists() and not args.overwrite:
        raise SystemExit('Output already exists; use --overwrite to replace deliberately.')
    work=Path(args.work)/f"{out.stem}-{sha(inputfile)[:12]}-{pins['model']['sha256'][:8]}-{args.voice}-{args.speed}"
    work.mkdir(parents=True,exist_ok=True)
    # Per-chunk WAVs are resumable. Persist only for the identical source, model
    # and requested voice/speed. Never merge audio from a changed manuscript.
    identity=dict(source=sha(inputfile),model=pins['model']['sha256'],voices=pins['voices']['sha256'],voice=args.voice,speed=args.speed)
    flag=work/'identity.json'
    if flag.exists() and json.loads(flag.read_text())!=identity: raise ValueError('Resume manifest mismatch')
    atomic_json(flag,identity)
    targets=list(chunks(text))
    engine=None; started=time.monotonic(); rendered=0; count=0
    for index,(paragraph,pause) in enumerate(targets):
        dest=work/f'{index:04d}.wav'
        if dest.exists():
            try:
                with wave.open(str(dest),'rb') as f:
                    assert f.getframerate()==RATE and f.getnchannels()==1 and f.getnframes()>0
                continue
            except Exception:
                dest.unlink()
        if engine is None: engine=create_engine(args.model,args.voices,args.threads)
        sample,rate=engine.create(paragraph,voice=args.voice,lang='en-gb',speed=args.speed)
        sample=np.asarray(sample,dtype=np.float32).reshape(-1)
        if rate!=RATE or not np.isfinite(sample).all() or len(sample)<rate*.15 or np.max(np.abs(sample))<.001:
            raise RuntimeError(f'Invalid synthesis in chunk {index}')
        clip=float(np.max(np.abs(sample)))
        if clip>0.95: sample*=.95/clip
        # 8-ms ramp removes transient seam clicks without cutting words.
        n=min(int(.008*rate),len(sample)//4)
        sample[:n]*=np.linspace(0,1,n,dtype=np.float32)
        sample[-n:]*=np.linspace(1,0,n,dtype=np.float32)
        pcm=np.concatenate([sample,np.zeros(round(pause*rate),dtype=np.float32)])
        partial=dest.with_suffix('.partial')
        with wave.open(str(partial),'wb') as f:
            f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
            f.writeframes((pcm*32767).astype('<i2').tobytes())
        partial.replace(dest)
        rendered+=len(sample)/rate;count+=1
        print(f'[{index+1}/{len(targets)}] {rendered:.1f}s newly rendered in {time.monotonic()-started:.1f}s',flush=True)
    wav=work/'assembled.wav'
    with wave.open(str(wav),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
        f.writeframes(b'\0\0'*int(.55*RATE))
        for i in range(len(targets)):
            with wave.open(str(work/f'{i:04d}.wav'),'rb') as chunk:
                f.writeframes(chunk.readframes(chunk.getnframes()))
    meta=normalize(wav,out,args.bitrate)
    meta.update(id=out.stem,voice=args.voice,lang='en-gb',speed=args.speed,sourceSha256=sha(inputfile),model='Kokoro-82M v1.0 Apache-2.0',modelPrecision=pins['model'].get('precision','fp32'),modelSha256=pins['model']['sha256'],voicePackSha256=pins['voices']['sha256'],words=words,wordsPerMinute=round(words/meta['duration']*60,1),renderer='kokoro-onnx local CPU; FFmpeg libmp3lame',audition=args.audition,approved=args.approved,newRenderSeconds=round(rendered,2),wallSeconds=round(time.monotonic()-started,2),qc='All chunks finite; file decoded fully; duration and loudness measured. Human listening still required.',ready=False)
    atomic_json(out.with_suffix('.json'),meta)
    print(json.dumps(meta,indent=2)); return meta

if __name__=='__main__':
    pa=argparse.ArgumentParser(description=__doc__)
    pa.add_argument('--model',required=True)
    pa.add_argument('--voices',required=True)
    pa.add_argument('--input',required=True)
    pa.add_argument('--output',required=True)
    pa.add_argument('--voice',choices=VOICES,default='bm_george')
    pa.add_argument('--speed',type=float,default=.86)
    pa.add_argument('--bitrate',choices=('24k','32k','40k'),default='32k')
    pa.add_argument('--threads',type=int,default=2)
    pa.add_argument('--work',default=str(ROOT/'work'))
    pa.add_argument('--audition',action='store_true')
    pa.add_argument('--approved',action='store_true',help='Explicitly reviewed and approved script and voice; not automatic.')
    pa.add_argument('--overwrite',action='store_true')
    render(pa.parse_args())
