// The active service worker intercepts share intake locally. If it is absent,
// deliberately refuse the request without reading, storing, forwarding or
// reflecting the submitted content. No server-side notebook/share storage.
export function onRequest({request}){
 const status=request.method==='POST'?409:405;
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Open Ringbound first</title><h1>Open Ringbound first</h1><p>Ringbound could not receive this share privately on your device. Open your notebook, wait for it to load, then share again or paste into Quick Notes.</p><p><a href="./">Open Ringbound</a></p></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
}
