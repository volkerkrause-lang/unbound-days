// Original workshop line drawings, using the same ink as the handbook.
const tools={
 switch:'<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="12" r="4"/><path d="m12 12 2-2"/>',
 sanding:'<path d="M4 8h16l2 7H2zm-2 10h20M8 8V5h8v3"/>',
 seat:'<path d="M5 4h12v9H5zm0 9h15v4H5zm1 4-1 4m13-4 2 4"/>',
 joint:'<path d="M3 5h9v5h9v9H3zm9 5v9m-6-6h7m-7 3h7"/>',

 ruler:'<path d="m4 16 12-12 4 4L8 20zM12 8l2 2M9 11l2 2m-5 1 2 2"/>',
 measure:'<rect x="4" y="5" width="12" height="14" rx="3"/><circle cx="10" cy="12" r="2"/><path d="M16 15h5v4h-5m2-4v2"/>',
 wall:'<path d="M3 4h18v16H3zM3 10h18M3 15h18m-12-5v5m6-11v6m0 5v5"/>',
 paint:'<path d="M4 4h13v7H4zM17 7h3v6l-8 2v5"/>',
 door:'<path d="M5 21h14M7 21V4h10v17m-3-9h.1"/>',
 medal:'<circle cx="12" cy="10" r="5"/><path d="m8 14-2 7 6-3 6 3-2-7m-6-4 1 1 2-2"/>',
 book:'<path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"/>',
 tap:'<path d="M4 19h7m-4 0v-7a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v2h-4v-2h-5v7m2-10V5M9 5h8m1 12-1 2a1 1 0 0 0 2 0Z"/>',
 drain:'<path d="M3 4h18M8 4v9a4 4 0 0 0 8 0v-2h5v4h-1a8 8 0 0 1-16-2V4"/>',
 toilet:'<path d="M4 4h7v8H4zm0 8h16a6 6 0 0 1-6 5v3H8v-3a6 6 0 0 1-4-5Z"/>',
 radiator:'<rect x="4" y="5" width="16" height="13" rx="2"/><path d="M8 5v13m4-13v13m4-13v13M4 15H2m18 0h2M6 18v3m12-3v3"/>',
 plug:'<path d="M8 3v5m8-5v5M6 8h12v5a6 6 0 1 1-12 0Zm6 11v3"/>',
 wrench:'<path d="M13 5a5 5 0 0 1 6-2l-3 3 2 2 3-3a5 5 0 0 1-6 7l-8 8a2 2 0 1 1-3-3l8-8a5 5 0 0 1 1-4Z"/>',
 driver:'<path d="m14 10 6-6m-7 7 2 2m-3-2-8 6a2 2 0 0 0 3 3l7-7M19 3l2 2"/>',
 cloth:'<path d="M4 5h14l2 14H6Zm4 3 1 8m3-8 1 8"/>',
 bucket:'<path d="M4 8h16l-2 12H6ZM8 8a4 4 0 1 1 8 0"/>',
 part:'<path d="m12 3 7 4v10l-7 4-7-4V7Z"/><circle cx="12" cy="12" r="3"/>',
 level:'<rect x="3" y="8" width="18" height="8" rx="2"/><rect x="8" y="10" width="8" height="4" rx="2"/><path d="M12 10v4"/>',
 drill:'<path d="M4 5h13v8h-6l-1 7H6l1-7H4zm13 3h4m-4 3h4"/>',
 detector:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M9 6h6m-6 3h6m-4 7h2"/>',
 glove:'<path d="M6 13V6a1 1 0 0 1 2 0v4-6a1 1 0 0 1 2 0v6-7a1 1 0 0 1 2 0v7-5a1 1 0 0 1 2 0v7l2-2a1.5 1.5 0 0 1 2 2l-4 8H9Z"/>',
 brush:'<path d="m5 19 3-5 2 2-5 3Zm3-5 9-10 3 3-10 9m4-8 3 3"/>',
 shield:'<path d="m12 3 8 4v5c0 4-3 7-8 9-5-2-8-5-8-9V7Zm-3 9 2 2 4-4"/>'
};
export const diyIcon=(name,size=24)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tools[name]||tools.part}</svg>`;

const drawings={
 patch:{title:'A low spot, filled and feathered',art:'<path d="M25 110h86l20 16h58l20-16h86v35H25zM25 110h60q30-12 52-12h46q22 0 52 12h60M111 110l20 16h58l20-16"/>',markers:[[49,134,1],[158,138,2],[159,112,3],[218,97,4]],labels:['Sound wall face','Low spot','Filler supported by sound material or a patch','Filler feathered out into the wall']},
 'sand-stain':{title:'Inside a simple wood finish',art:'<path d="M25 96h270v49H25zM25 96V81h270v15M25 81V68h270v13M42 122q23-11 55 0t60 0t64 0t57 0M38 132q30-9 61 1t50 0t60 0t74 0M86 58h90l-9-6m9 6-9 6"/>',markers:[[67,139,1],[65,53,2],[258,89,3],[250,70,4]],labels:['Bare wood and grain','Final sanding follows the grain','Stain adds colour','Compatible protection, if required']},
 'seat-upholstery':{title:'A simple board-backed seat pad',art:'<path d="M54 60q107-32 212 0v69q0 14-16 14h-26m-170-14q0 14 16 14h30M55 77h210M55 93h210v33H55zM55 126h210v13H55zM98 142v-10m124 10v-10"/>',markers:[[79,51,1],[267,79,2],[163,106,3],[150,134,4]],labels:['Cover wrapped over the top','Barrier or interliner, where fitted','Cushioning','Rigid board and original fixing points']},
 'fasteners-joinery':{title:'A basic screw joint in two pieces of timber',art:'<path d="M25 53h195v38H25zM25 91h195v58H25zM98 53l12 16h13l12-16m-24 16v24m11-24v24m-8 0v43l5-9V93m-8 7 11 4m-11 8 11 4m-11 8 10 4M235 99h39v20h22v25h-61zM235 119h39"/>',markers:[[106,83,1],[136,127,2],[119,42,3],[280,153,4]],labels:['Clearance in the first board','Pilot in the receiving board','Countersink for the matching head','Overlap gives a broad mating face']},
 'switches-dimmers':{title:'Map which controls operate the same light group',art:'<path d="M143 48h34m-28 2v7h22v-7m-27-3q-6-11 3-20a18 18 0 0 1 26 0q9 9 3 20M160 58v21m0 0H75v22m85-22h85v22"/><rect x="48" y="101" width="54" height="45" rx="6"/><rect x="218" y="101" width="54" height="45" rx="6"/><path d="M66 115h18v16H66z"/><circle cx="245" cy="123" r="9"/><path d="m245 123 5-5"/>',markers:[[131,35,1],[187,63,2],[68,157,3],[255,157,4]],labels:['One group of lamps','Check the lamp/driver’s actual wattage and compatibility','Record all the existing control locations','Have the installer specify a compatible dimmer']},

 'dripping-tap':{
  title:'Tap cutaway',
  art:'<path class="wash" d="M87 153v-43h39V80h68v22h52c25 0 41 14 41 35v11h-25v-11c0-9-7-12-17-12h-51v28Z"/><rect x="137" y="58" width="45" height="62" rx="5"/><path d="M158 58V37m-33 0h66m-49 62h35m-37 12h39m-70 19v22m135 7 5 9 5-9"/><path class="flow" d="M106 143v-20h27m56-10h54"/>',
  markers:[[111,37,'1'],[167,76,'2'],[194,108,'3'],[261,158,'4']],
  labels:['Handle and spindle','Washer valve or ceramic cartridge (depending on the tap)','Seal around the valve or spout','Outlet: a spout drip is a clue, not a diagnosis']
 },
 'wall-mounting':{
  title:'A fixing through a plasterboard wall (schematic)',
  art:'<path class="wash" d="M140 27h25v118h-25zM230 27h55v118h-55z"/><path d="M48 121h95v13H48zm22 0V79h70m-52 0 12-12h34m-27 19h96m-52-12 32 12-32 12m66-66v39q0 12 13 12h30"/><path class="flow" d="M99 143v21m9-21v21m9-21v21"/>',
  markers:[[71,100,'1'],[145,45,'2'],[181,96,'3'],[211,66,'4']],
  labels:['Bracket and load','Plasterboard face','Hollow-wall fixing opens behind the board','Concealed service: never assume the cavity is clear']
 },
 'blocked-sink':{
  title:'Water travels through a sealed trap',
  art:'<path class="wash" d="M35 40h98c-6 24-17 35-49 35S42 64 35 40Zm37 33v50c0 45 111 45 111 0v-31h99v23h-77v8c0 69-155 69-155 0V63"/><path class="flow" d="M67 117v6c0 42 122 42 122 0v-19h84"/><path d="M63 74h32m-40 24h35m81 10h33"/>',
  markers:[[104,54,'1'],[49,104,'2'],[131,149,'3'],[276,104,'4']],
  labels:['Sink waste','Removable trap connection','Water stays in the bend to block drain smells','Waste pipe continues towards the drain']
 },
 'running-toilet':{
  title:'Inside a typical dual-flush cistern',
  art:'<path class="wash" d="M51 44h222v106H51z"/><path d="M51 21h222v23H51zm110 0h28v12h-28m14 11v31m-21 3h41v68h-41zM62 138h34V74H69v66m28-54h30v28H97m89-11h41V68h-14v35m-49 47v19h23v-19"/><path class="flow" d="M61 119h83m58 0h63"/>',
  markers:[[71,73,'1'],[127,86,'2'],[170,116,'3'],[223,65,'4']],
  labels:['Fill valve','Float sets the shut-off level','Flush valve and seal','Overflow path back to the pan']
 },
 radiators:{
  title:'Wet central heating radiator',
  art:'<rect class="wash" x="63" y="35" width="193" height="103" rx="8"/><path d="M79 46v80m24-80v80m24-80v80m24-80v80m24-80v80m24-80v80m24-80v80M244 42h12m-12 0v12M63 115H37v26H23m232-26h26v26h17m-273 0v25m268-25v25"/><path class="flow" d="M77 103h162m-162-38c34-8 66 8 100 0s53 0 62 0"/>',
  markers:[[253,32,'1'],[35,132,'2'],[281,130,'3'],[146,59,'4']],
  labels:['Bleed valve','One valve: usually the thermostatic control','Other valve: usually the lockshield','Water circulates inside the radiator']
 },
 'household-electrics':{
  title:'An unplugged UK rewireable plug (inside view, earth pin up)',
  art:'<path class="wash" d="M87 142V75l43-42h62l43 42v67a12 12 0 0 1-12 12H99a12 12 0 0 1-12-12Z"/><rect x="150" y="15" width="22" height="42" rx="3"/><circle cx="115" cy="100" r="10"/><circle cx="207" cy="100" r="10"/><rect x="194" y="65" width="27" height="18" rx="3"/><path d="M208 83v7m-73 55h51v-14h-51zm16 10v16m21-16v16"/><path class="flow" d="M161 56v66m-46-11 30 13m62-13-30 13"/>',
  markers:[[174,31,'1'],[100,100,'2'],[224,103,'3'],[227,68,'4'],[189,135,'5']],
  labels:['E: earth (green/yellow)','N: neutral (blue)','L: live (brown)','Fuse on the live side','Cord grip holds the outer sheath']
 },
 'door-repairs':{
  title:'What keeps an ordinary internal door aligned',
  art:'<path class="wash" d="M58 25h168v134H58zM240 23h20v135h-20z"/><path d="M72 38h142v111H72Zm-10 3h21v20H62zm0 84h21v20H62zm124-34h23m5 1h16v9h-16m30-15h12v20h-12M47 162h222"/><path class="flow" d="M226 96h17m-153-64h115m-115 121h115"/>',
  markers:[[71,43,'1'],[168,31,'2'],[211,107,'3'],[252,110,'4']],
  labels:['Hinge and fixing screws','Door gap (the reveal)','Handle operates the latch','Strike plate receives the latch']
 }
};
const sketches={
 patch:['wall','cloth','part','sanding','paint'],
 'sand-stain':['ruler','sanding','cloth','paint','shield'],
 'seat-upholstery':['seat','driver','cloth','part','seat'],
 'fasteners-joinery':['ruler','part','drill','driver','level'],
 'switches-dimmers':['switch','part','measure','book','switch'],

 'dripping-tap':['tap','measure','wrench','part','part','cloth'],
 'wall-mounting':['measure','detector','part','level','drill','driver','shield'],
 'blocked-sink':['drain','glove','bucket','wrench','cloth','tap'],
 'running-toilet':['toilet','tap','part','wrench','cloth','tap'],
 radiators:['radiator','tap','cloth','wrench','measure','shield'],
 'household-electrics':['shield','plug','driver','part','part','plug','shield'],
 'door-repairs':['door','driver','cloth','measure','level','part','shield']
};
export const stepIcon=(id,index)=>diyIcon(sketches[id]?.[index]||'shield',30);
export function mechanismDrawing(id,esc){
 const d=drawings[id];
 if(!d)return '';
 return `<figure class="diy-mechanism"><svg viewBox="0 0 320 178" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d.art}</g>${d.markers.map(([x,y,n])=>`<g transform="translate(${x} ${y})"><circle r="11"/><text y="4" text-anchor="middle">${n}</text></g>`).join('')}</svg><figcaption><strong>${esc(d.title)}</strong><ol>${d.labels.map(l=>`<li>${esc(l)}</li>`).join('')}</ol></figcaption></figure>`;
}
