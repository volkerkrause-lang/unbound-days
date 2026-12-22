// Preload only the last displayed public artwork. Never read private photo data.
(()=>{try{
    const preload=(url)=>{const link=document.createElement('link');link.rel='preload';link.as='image';link.href=url;link.fetchPriority='high';document.head.append(link);};
    const cover=localStorage.getItem('unbound-active-cover-art-v1')||'';
    if(/^assets\/(?:collection\/)?[a-z0-9-]+\.webp(?:\?v=4)?$/.test(cover))preload(cover);
    let mode=localStorage.getItem('unbound-desk-background-v1')||'wood';
    const prefs=JSON.parse(localStorage.getItem('unbound-desk-customisations-v1')||'{}');
    if(prefs?.[mode]?.hidden===true)mode=prefs?.wood?.hidden===true?'none':'wood';
    if(mode==='wood')preload('a_clean_warmly_lit_top_down_angled_overhead_stil.webp');
    if(['walnut','marble','coastal','kyoto','slate'].includes(mode)){
      preload('assets/desks/'+mode+'-table.webp');
      if(matchMedia('(orientation:landscape)').matches)preload('assets/desks/'+mode+'-photo.webp');
    }
  }catch{}})();
