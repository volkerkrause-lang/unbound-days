import {RETURN} from './onedrive.js?v=0.4.398';
const q=new URLSearchParams(location.search);
try{if(q.get('state')?.startsWith('unbound-onedrive.')){const limited=new URLSearchParams();for(const k of ['state','code','error'])if(q.has(k))limited.set(k,q.get(k));sessionStorage.setItem(RETURN,limited.toString());}}finally{history.replaceState(null,'',location.pathname);location.replace('./index.html');}
