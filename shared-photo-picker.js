const el=(tag,content)=>{const node=document.createElement(tag);if(content)node.textContent=content;return node;};
const by=id=>document.getElementById(id),status=by('status'),results=by('results'),more=by('more');
const key=location.hash.slice(1), cover=new URLSearchParams(location.search).get('use')==='cover';
const action=cover?'Use as cover photo':'Add to note';
if(cover){
 by('picker-heading').textContent='Find a cover photo';
 by('picker-action-label').textContent=action;
 by('picker-import').textContent=action;
 by('picker-file-label').textContent='Photos or files';
}
let controller,query,continuation,pending,timer;
function httpsUrl(raw,host){
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(!host||u.hostname===host)?u.href:'';}catch{return '';}
}
function send(url){
 if(!window.opener||!key){status.textContent='Open Find photo online from the note you want to edit.';return;}
 if(pending)return;
 pending=true;status.textContent='Returning photo to your note…';
 window.opener.postMessage({type:'unbound-photo-selected',key,url},location.origin);
 timer=setTimeout(()=>{pending=false;status.textContent='Could not reach your note. Open the photo finder again from Ringbound.';},5000);
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==window.opener||e.data?.key!==key||!pending)return;
 if(e.data.type==='unbound-photo-received'){
  clearTimeout(timer);status.textContent='Photo sent to Ringbound. Return to your note to check it.';window.close();
 }else if(e.data.type==='unbound-photo-target-closed'){
  clearTimeout(timer);pending=false;status.textContent='The note is no longer open. Open the photo finder again from the note.';
 }
});
function card(p){
 const info=p.imageinfo?.[0];
 if(!/^image\/(jpeg|png|webp)$/i.test(info?.mime||''))return;
 const licence=info.extmetadata?.LicenseShortName?.value||'';
 if(!/^(?:public domain|cc0(?: 1\.0)?|pdm(?: 1\.0)?)$/i.test(licence))return;
 const url=httpsUrl(info.thumburl,'upload.wikimedia.org')||httpsUrl(info.thumburl,'thumb.wikimedia.org')||httpsUrl(info.url,'upload.wikimedia.org'),source=httpsUrl(info.descriptionurl,'commons.wikimedia.org');
 if(!url||!source)return;
 const title=p.title.replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,'').replaceAll('_',' ');
 const card=el('li'),image=el('img'),name=el('strong',title),link=el('a','Source and licence'),add=el('button',action);
 image.src=url;image.alt=title;image.loading='lazy';image.referrerPolicy='no-referrer';
 link.href=source;link.target='_blank';link.rel='noopener noreferrer';
 add.type='button';add.setAttribute('aria-label',action+': '+title);add.addEventListener('click',()=>send(url));
 card.append(image,name,link,add);results.append(card);
}
async function search(reset){
 controller?.abort();
 const request=new AbortController();controller=request;
 if(reset){query=by('image-query').value.trim();continuation=null;results.replaceChildren();}
 if(!query)return;
 const endpoint=new URL('https://commons.wikimedia.org/w/api.php');
 endpoint.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',generator:'search',gsrnamespace:'6',gsrsearch:query+' filetype:bitmap',gsrlimit:'24',prop:'imageinfo',iiprop:'url|mime|extmetadata',iiextmetadatafilter:'LicenseShortName',iiurlwidth:'800',...continuation});
 status.textContent='Looking for photos…';more.hidden=true;
 const timeout=setTimeout(()=>request.abort(),12000);
 try{
  const response=await fetch(endpoint,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error();
  const data=await response.json();if(data.error)throw Error();
  if(controller!==request)return;
  continuation=data.continue||null;
  for(const p of (data.query?.pages||[]).sort((a,b)=>a.index-b.index))card(p);
  status.textContent=results.children.length?'Choose a photo to add it to your note.':continuation?'No reusable photos on this page. Try More photos or a broader search.':'No reusable photos found. Try another search.';
  more.hidden=!continuation;
 }catch{if(controller===request){status.textContent='Photo search is unavailable. Try again, paste a direct image address or choose a saved photo in Ringbound.';more.hidden=!continuation;}}
 finally{clearTimeout(timeout);}
}
by('image-search').addEventListener('submit',e=>{e.preventDefault();void search(true);});
more.addEventListener('click',()=>void search(false));
by('image-link').addEventListener('submit',e=>{
 e.preventDefault();const url=httpsUrl(by('image-url').value.trim());
 if(url)send(url);else status.textContent='Enter a direct public HTTPS image address.';
});
