// Plant by Plant's analysis boundary: no network calls, keys, or image processing here.
// Demo data describes SELECTED species; an uploaded image alone cannot identify it.
// Sources: Royal Horticultural Society growing guides and ASPCA Poison Control.
// Intervals are illustrative check-in reminders, not fixed watering prescriptions.
const rhs = 'https://www.rhs.org.uk/plants/';
const aspca = 'https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/';
const toxic = 'Toxic to pets; may irritate people. Keep away from children and animals.';
const nonToxic = 'Listed as non-toxic to cats and dogs; not guaranteed safe to eat.';
const candidate = (common, scientific, confidence) => ({common, scientific, confidence});
export const samplePlants = [
  {id:'monstera', common:'Swiss cheese plant', scientific:'Monstera deliciosa', toxicity:toxic, light:'Bright, indirect light', humidity:'Moderate to high', temperature:'18–24°C', soil:'Airy, free-draining houseplant compost', growth:'Moderate to vigorous', waterDays:7, feedDays:28, mistDays:0, repot:'Spring, when rootbound', icon:'🌿', sources:[rhs+'swiss-cheese-plants/how-to-grow-swiss-cheese-plants', aspca+'cutleaf-philodendron'], candidates:[candidate('Mexican breadfruit plant','Monstera adansonii',6),candidate('Dragon-tail pothos','Epipremnum pinnatum',2)]},
  {id:'spider-plant', common:'Spider plant', scientific:'Chlorophytum comosum', toxicity:nonToxic, light:'Bright, filtered light; tolerates some shade', humidity:'Average room humidity', temperature:'15–24°C', soil:'Free-draining peat-free houseplant compost', growth:'Moderate; produces offsets when mature', waterDays:7, feedDays:56, mistDays:0, repot:'Spring if roots crowd the pot', icon:'🪴', sources:[rhs+'spider-plants/growing-guide',aspca+'spider-plant'], candidates:[candidate('Ribbon grass','Ophiopogon japonicus',6),candidate('Variegated flax lily','Dianella tasmanica',2)]},
  {id:'snake-plant', common:'Snake plant', scientific:'Dracaena trifasciata', toxicity:'Toxic to cats and dogs; avoid ingestion.', light:'Bright indirect light; tolerates lower light', humidity:'Low to average', temperature:'15–24°C', soil:'Very free-draining cactus compost', growth:'Slow', waterDays:21, feedDays:42, mistDays:0, repot:'Spring, only when pot is crowded', icon:'🌵', sources:[rhs+'sansevieria/growing-guide',aspca+'snake-plant'], candidates:[candidate('Cylindrical snake plant','Dracaena angolensis',6),candidate('Kenya hyacinth','Dracaena parva',2)]},
  {id:'peace-lily', common:'Peace lily', scientific:'Spathiphyllum wallisii', toxicity:toxic, light:'Indirect light; tolerates shade', humidity:'Moderate to high; avoid heaters', temperature:'18–24°C', soil:'Moisture-retentive, well-drained peat-free compost', growth:'Moderate', waterDays:5, feedDays:28, mistDays:0, repot:'Spring when rootbound', icon:'🌼', sources:[rhs+'peace-lilies/how-to-grow-peace-lilies',aspca+'peace-lily'], candidates:[candidate('Flamingo flower','Anthurium andraeanum',6),candidate('Calla lily','Zantedeschia aethiopica',2)]},
  {id:'pothos', common:'Golden pothos', scientific:'Epipremnum aureum', toxicity:toxic, light:'Bright indirect light; tolerates shade', humidity:'Average to high', temperature:'18–24°C', soil:'Aerated peat-free compost with grit and bark', growth:'Vigorous trailing climber', waterDays:10, feedDays:28, mistDays:0, repot:'Spring when pot is crowded', icon:'🍃', sources:[rhs+'epipremnum/growing-guide',aspca+'golden-pothos'], candidates:[candidate('Heartleaf philodendron','Philodendron hederaceum',6),candidate('Satin pothos','Scindapsus pictus',2)]},
  {id:'rubber-plant', common:'Rubber plant', scientific:'Ficus elastica', toxicity:'Potentially harmful to pets; milky sap can irritate skin. Avoid ingestion.', light:'Bright filtered light', humidity:'Average to moderate', temperature:'18–24°C', soil:'Peat-free, loam-based compost; good drainage', growth:'Moderate to vigorous', waterDays:10, feedDays:28, mistDays:0, repot:'Spring when rootbound', icon:'🍀', sources:[rhs+'95720/ficus-elastica/details',rhs+'ornamental-figs/growing-guide'], candidates:[candidate('Fiddle-leaf fig','Ficus lyrata',6),candidate('Clusia','Clusia rosea',2)]},
  {id:'jade', common:'Jade plant', scientific:'Crassula ovata', toxicity:'Toxic to cats and dogs; avoid ingestion.', light:'Bright light with some direct sun; acclimatise slowly', humidity:'Low to average', temperature:'15–24°C', soil:'Gritty, fast-draining cactus compost', growth:'Slow', waterDays:21, feedDays:42, mistDays:0, repot:'Spring if roots fill the pot', icon:'🌱', sources:[rhs+'4739/crassula-ovata/details',aspca+'jade-plant'], candidates:[candidate('Elephant bush','Portulacaria afra',6),candidate('Silver dollar plant','Crassula arborescens',2)]},
  {id:'orchid', common:'Moth orchid', scientific:'Phalaenopsis spp.', toxicity:nonToxic, light:'Bright indirect light; avoid hot midday sun', humidity:'Moderate with good air movement', temperature:'18–25°C', soil:'Orchid bark; never ordinary compact compost', growth:'Slow to moderate', waterDays:7, feedDays:28, mistDays:0, repot:'After flowering if bark degrades or pot is crowded', icon:'🌸', sources:[rhs+'phalaenopsis/growing-guide',aspca+'phalaenopsis-orchid'], candidates:[candidate('Dendrobium orchid','Dendrobium spp.',6),candidate('Cattleya orchid','Cattleya spp.',2)]}
];

const safety = 'Identification is provisional. Never rely on a photo to decide whether a plant is edible or safe for people or pets. If ingestion is suspected, contact a vet or appropriate medical service.';
const diagnosisProfiles = {
  damp: {cause:'Overwatering or poor drainage is plausible',confidence:65,actions:['Check the pot has drainage holes and empty any standing water.','Allow the compost to dry to the level appropriate for this species before watering again.','If roots smell rotten or stems soften, seek horticultural advice before repotting.'],prevention:['Check compost moisture and pot weight rather than watering to a fixed calendar.','Use suitable compost and a draining pot.']},
  dry:{cause:'Water stress from dry compost is plausible',confidence:60,actions:['Check the compost below the surface and consider the species’ normal water needs.','For a thirsty species, water thoroughly and allow excess water to drain.','Do not soak a succulent or a plant with suspected rot.'],prevention:['Check compost moisture and pot weight before watering.','Adjust the frequency as temperature and light change.']},
  sun:{cause:'Light or heat stress is plausible',confidence:55,actions:['Inspect whether browning is concentrated on the exposed side.','Move shade-loving plants away from intense midday sun gradually.','Check water and root condition too, since symptoms overlap.'],prevention:['Acclimatise plants gradually to brighter positions.','Keep foliage away from hot glass and radiators.']},
  low:{cause:'Insufficient light is plausible',confidence:50,actions:['Compare the location to the light needs of the plant.','Try a brighter, indirect position if appropriate.','Reduce watering if compost stays wet in lower light.'],prevention:['Rotate the pot periodically and monitor new growth.','Choose a position suited to the species.']},
  unknown:{cause:'Cause uncertain — more observations needed',confidence:0,actions:['Check both sides of leaves for pests, inspect the compost and drainage, and note where damage appears.','Record when symptoms started and whether conditions changed.','Ask a horticultural specialist if symptoms worsen or remain unexplained.'],prevention:['Keep a dated care journal.','Change one care factor at a time and observe the response.']}
};

function diagnosisFor(context = {}) {
  const cues = [context.soil,context.soilMoisture,context.moisture,context.watering,context.wateringFrequency,context.light,context.sun].join(' ').toLowerCase();
  const role = /damp|wet|soggy|every day|daily|too often/.test(cues) ? 'damp'
    : /dry|rarely|forgot|underwater/.test(cues) ? 'dry'
    : /direct|sunny|full sun|strong sun/.test(cues) && !/indirect|no direct/.test(cues) ? 'sun'
    : /dark|low.light|little light|no sun|shade/.test(cues) ? 'low' : 'unknown';
  return {...diagnosisProfiles[role], source:'demo', caveat:'Context-only example, not a diagnosis from a photograph. Percentages illustrate the interface, not measured probabilities.'};
}

export async function analyzePlantImage({sampleId,photos = [],mode = 'identify',context = {}} = {}) {
  void photos; // accepted by the swappable interface, deliberately not inspected in demo mode.
  if (mode === 'diagnose' || mode === 'diagnosis') return diagnosisFor(context);
  const sample = samplePlants.find(p => p.id === sampleId);
  if (!sample) throw new Error('Choose an example plant to see demo identification, or use your own AI for photo analysis.');
  return {...sample, candidates:[candidate(sample.common,sample.scientific,92),...sample.candidates],source:'demo',caveat:'Sample percentages illustrate the interface only. Your photograph has not been analysed.'};
}

export function buildPlantPrompt({mode = 'identify',context = {},photoTypes = []} = {}) {
  const diagnose = mode === 'diagnose' || mode === 'diagnosis';
  const format = diagnose
    ? '{"cause":"Likely cause or uncertain","confidence":35,"actions":["Action"],"prevention":["Tip"],"evidence":"Visible clues and alternatives"}'
    : '{"common":"Common name","scientific":"Scientific name","toxicity":"Possible risk","light":"...","humidity":"...","temperature":"...","soil":"...","growth":"...","waterDays":7,"feedDays":28,"mistDays":0,"repot":"...","candidates":[{"common":"...","scientific":"...","confidence":60}],"evidence":"Visible clues"}';
  return [
    'Plant by Plant (Ringbound). Analyse the actual plant photo(s) I send. If none arrived, ask me to take a picture with your camera or attach it now, then wait. Photos are not automatically transferred when opening AI. Once received, answer directly; no further questions unless evidence is inadequate.',
    'Observations only: '+JSON.stringify({context,photoTypes}),
    diagnose ? 'Give likely causes, observable clues, safe reversible actions and prevention. No pesticide without confirmed pests.' : 'Identify the most plausible species and up to two distinct lookalikes. Give approximate confidence estimates and practical UK care; watering/feeding days are check reminders, not automatic instructions. Use 0 for no misting.',
    'Never infer edibility or guaranteed safety. Flag toxicity uncertainty; verify the species around pets/children. If ingestion is suspected, seek medical/vet help.',
    'If the photo is inadequate, return {"needsBetterPhoto":true,"photoAdvice":"What to photograph next"}; do not guess care. Otherwise return ONE copyable JSON code block, no URLs or photos, in this structure: '+format,
    'Say: Copy the JSON, return to Ringbound and tap Paste result.'
  ].join('\n');
}

// Extract one unambiguous JSON object, including a code block surrounded by AI prose.
// A balanced scanner respects escaped quotes and braces within strings.
export function extractPlantJSON(text) {
  if (typeof text!=='string'||text.length>30000) throw new Error('Paste a small JSON result from your AI.');
  const raw=text.trim();
  try { const value=JSON.parse(raw); if(value&&typeof value==='object'&&!Array.isArray(value))return value; } catch {}
  const fenced=[...raw.matchAll(/\x60\x60\x60(?:json)?\s*([\s\S]*?)\x60\x60\x60/gi)].map(m=>m[1].trim());
  const parsed=[];
  for(const block of fenced){try{const value=JSON.parse(block);if(value&&typeof value==='object'&&!Array.isArray(value))parsed.push(value)}catch{}}
  if(parsed.length===1)return parsed[0];
  if(parsed.length>1)throw new Error('Copy only the plant result JSON, not multiple replies.');
  let level=0,quoted=false,escaped=false,start=-1;
  for(let i=0;i<raw.length;i++){
    const ch=raw[i];
    if(!level){if(ch==='{'){level=1;start=i;quoted=false;escaped=false;}continue;}
    if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}
    if(ch==='"'){quoted=true;continue;}
    if(ch==='{')level++;
    if(ch==='}'&&!--level){try{const value=JSON.parse(raw.slice(start,i+1));if(value&&typeof value==='object'&&!Array.isArray(value))parsed.push(value)}catch{}start=-1;}
  }
  if(parsed.length===1)return parsed[0];
  if(parsed.length>1)throw new Error('Copy only the plant result JSON, not multiple replies.');
  throw new Error('Could not read the AI result. Copy its JSON block and try again.');
}

export function plantConfidence(value) {
  const n=typeof value==='string'&&/^\s*\d+(?:\.\d+)?\s*%?\s*$/.test(value)?Number(value.replace('%','')):value;
  if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>100)throw new Error('AI result has an invalid confidence.');
  return Math.round(n);
}

function requireText(obj,key,max=500) {
  const s = obj[key];
  if (typeof s !== 'string' || !s.trim() || s.length>max) throw new Error('AI result has an invalid '+key+'.');
  return s.trim();
}
function number(obj,key,min,max) {
  const n=obj[key];
  if (typeof n!=='number'||!Number.isFinite(n)||n<min||n>max) throw new Error('AI result has an invalid '+key+'.');
  return Math.round(n);
}
function strings(obj,key) {
  if (!Array.isArray(obj[key]) || obj[key].length<1 || obj[key].length>12) throw new Error('AI result has an invalid '+key+' list.');
  return obj[key].map(s=>requireText({item:s},'item',600));
}
export function parsePlantAI(text,mode='identify') {
  const obj=extractPlantJSON(text);
  if(obj.needsBetterPhoto===true)return {needsBetterPhoto:true,photoAdvice:requireText(obj,'photoAdvice',1200),source:'ai'};
  const evidence=typeof obj.evidence==='string'?obj.evidence.trim().slice(0,1200):'';
  if (mode==='diagnose'||mode==='diagnosis') {
    return {cause:requireText(obj,'cause'),confidence:plantConfidence(obj.confidence),actions:strings(obj,'actions'),prevention:strings(obj,'prevention'),evidence,source:'ai',caveat:'AI estimate, not a confirmed diagnosis.'};
  }
  if (!Array.isArray(obj.candidates)||obj.candidates.length>3) throw new Error('Expected up to three identification candidates.');
  const candidates=obj.candidates.map(c=>{
    if(!c||typeof c!=='object') throw new Error('Invalid identification candidate.');
    return candidate(requireText(c,'common'),requireText(c,'scientific'),plantConfidence(c.confidence));
  });
  if(new Set(candidates.map(c=>c.scientific.toLowerCase())).size!==candidates.length) throw new Error('Identification candidates must be distinct.');
  const output={};
  for(const field of ['common','scientific','toxicity','light','humidity','temperature','soil','growth','repot']) output[field]=requireText(obj,field);
  for(const field of ['waterDays','feedDays','mistDays']) output[field]=number(obj,field,field==='waterDays'?1:0,365);
  return {...output,toxicity:output.toxicity+' — AI estimate; verify exact species.',icon:'🌿',candidates,evidence,source:'ai',caveat:safety};
}
