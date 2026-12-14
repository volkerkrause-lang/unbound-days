import { invitationMeta } from './lib/shared-note-card.js';

export async function onRequest(context){
 const url=new URL(context.request.url);
 if(url.pathname!=='/shared-note.html'||!url.searchParams.has('title'))return context.next();
 if(context.request.method!=='GET'&&context.request.method!=='HEAD')return context.next();
 const response=await context.next();
 if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))return response;
 const headers=new Headers(response.headers);
 for(const name of ['content-length','etag','last-modified'])headers.delete(name);
 headers.set('Cache-Control','private, no-store');
 return new HTMLRewriter().on('head',{element(head){head.append(invitationMeta(url),{html:true});}}).transform(new Response(response.body,{status:response.status,headers}));
}
