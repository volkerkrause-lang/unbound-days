#!/usr/bin/env python3
"""Approved original manuscripts only; safe to retry after interruption."""
from pathlib import Path
from argparse import ArgumentParser, Namespace
from concurrent.futures import ProcessPoolExecutor, as_completed
import json
from render_nightfall import render, sha
ROOT=Path(__file__).parent
STORIES=ROOT.parent/'stories'
AUDIO=ROOT.parent/'audio'
IDS=('selene','thousand-moons','midnight-express','alexandria','heather-hills','whispering-fountains','bookshop','world-tree','lighthouse','stars')
def worker(job):
    args=Namespace(**job)
    dest=Path(args.output); meta=dest.with_suffix('.json')
    if dest.exists() and meta.exists():
        record=json.loads(meta.read_text())
        if record['sourceSha256']==sha(Path(args.input)) and record['sha256']==sha(dest) and record['voice']==args.voice and record['speed']==args.speed:
            return {'id':dest.stem,'status':'already verified','duration':record['duration']}
    if dest.exists() or meta.exists():
        raise ValueError(f'{dest} or metadata already exists and is not an exact approved match; preserve the old output and resolve manually.')
    result=render(args); return {'id':dest.stem,'status':'rendered, pending full listening QA','duration':result['duration']}
if __name__=='__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('--approvals',required=True,help='Approval ledger JSON with source hashes, voice and speed. See template; do not self-approve.')
    p.add_argument('--only',choices=IDS,nargs='*')
    p.add_argument('--threads',type=int,default=2)
    p.add_argument('--parallel',type=int,choices=[1,2,3],default=1)
    a=p.parse_args(); approved=json.loads(Path(a.approvals).read_text()); jobs=[]
    for id in (a.only or IDS):
        item=approved.get(id,{})
        manuscript=STORIES/(id+'.txt')
        if item.get('approved') is not True or not item.get('reviewReference'):
            print(f'{id}: skipped, awaiting script/voice approval');continue
        if item.get('scriptSha256')!=sha(manuscript):
            raise ValueError(f'{id}: approved script hash mismatch')
        precision=item.get('precision','fp32')
        model={'fp32':'kokoro-v1.0.onnx','int8':'kokoro-v1.0.int8.onnx'}[precision]
        jobs.append(dict(input=str(manuscript),output=str(AUDIO/(id+'.mp3')),model=str(ROOT/'model-cache'/model),
                         voices=str(ROOT/'model-cache'/'voices-v1.0.bin'),voice=item['voice'],speed=float(item['speed']),
                         threads=a.threads,bitrate='32k',work=str(ROOT/'work'),audition=False,approved=True,overwrite=False))
    if not jobs: print('No approved stories to render')
    else:
        with ProcessPoolExecutor(a.parallel) as pool:
            results=[pool.submit(worker,j) for j in jobs]
            for f in as_completed(results):print(json.dumps(f.result()),flush=True)
