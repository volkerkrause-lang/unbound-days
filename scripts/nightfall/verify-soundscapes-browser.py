"""Chromium decode and HTMLAudio playback check, no external network."""
import json, pathlib, math, os
from playwright.sync_api import sync_playwright
base=pathlib.Path(__file__).resolve().parent/'audio'
records=json.loads((base/'soundscapes-metadata.json').read_text())
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path=os.environ.get('CHROME_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page()
    def route(r):
        url=r.request.url
        name=url.rsplit('/',1)[-1]
        if name.endswith('.mp3') and (base/name).is_file():
            r.fulfill(content_type='audio/mpeg',body=(base/name).read_bytes(),headers={'Accept-Ranges':'bytes'})
        else:
            r.fulfill(content_type='text/html',body='<!DOCTYPE html><title>Nightfall local sound checks</title>')
    page.route('http://nightfall-audio.test/**',route)
    page.goto('http://nightfall-audio.test/')
    results=page.evaluate("""async (names)=>{
      const results=[];
      for (const name of names){
        const sourceName='/'+name+'.mp3';
        // OfflineAudioContext validates the browser-native MP3 decoder.
        const ctx=new OfflineAudioContext(2,4800,24000);
        const buffer=await ctx.decodeAudioData(await (await fetch(sourceName)).arrayBuffer());
        const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;
        node.connect(ctx.destination);node.start(0,buffer.duration-.1);
        const output=await ctx.startRendering();
        const a=output.getChannelData(0);
        const seam=Math.abs(a[2400]-a[2399]);
        let peak=0,rms=0;
        for(const x of a){peak=Math.max(peak,Math.abs(x));rms+=x*x;}
        rms=Math.sqrt(rms/a.length);
        const media=new Audio(sourceName);media.loop=true;media.volume=0;
        await new Promise((resolve,reject)=>{
          media.addEventListener('loadedmetadata',resolve,{once:true});
          media.addEventListener('error',()=>reject(new Error(name+' '+media.error?.message)),{once:true});
        });
        await media.play();
        await new Promise(resolve=>setTimeout(resolve,150));
        const advanced=media.currentTime>0;
        media.pause();
        const paused=media.paused;
        results.push({id:name,decodedSeconds:buffer.duration,channels:buffer.numberOfChannels,
           mediaDuration:media.duration,htmlAudioPlayed:advanced,htmlAudioPaused:paused,
           offlineLoopSeamStepDbFS:20*Math.log10(Math.max(1e-12,seam)),
           offlineLoopSegmentPeakDbFS:20*Math.log10(Math.max(1e-12,peak)),
           offlineLoopSegmentRmsDbFS:20*Math.log10(Math.max(1e-12,rms))});
        media.removeAttribute('src');media.load();
      }
      return results;
    }""",[r['id'] for r in records])
    for r in results:
        assert abs(r['decodedSeconds']-80)<.01,r
        assert r['channels']==2 and r['htmlAudioPlayed'] and r['htmlAudioPaused'],r
        assert r['offlineLoopSegmentPeakDbFS']<-10,r
        print(r)
    (base.parent/'soundscape-browser-qa.json').write_text(json.dumps(results,indent=2)+'\n')
    browser.close()
