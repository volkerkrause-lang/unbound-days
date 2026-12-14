import { cleanTitle, renderCard } from '../lib/shared-note-card.js';

export async function onRequestGet({request}){
 const url=new URL(request.url);
 const title=cleanTitle(url.searchParams.get('title'));
 return new Response(await renderCard(title),{headers:{
  'Content-Type':'image/png','Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, noarchive',
  'Referrer-Policy':'no-referrer'
 }});
}
