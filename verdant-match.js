// Offline plant finder. Uses curated horticultural profiles, not AI-generated claims.
// Care intervals are starting reminders to inspect condition, not watering instructions.
import {samplePlants} from './verdant-analysis.js?v=0.4.371';

const RHS = 'https://www.rhs.org.uk/';
const ASPCA = 'https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/';
const nonToxic = 'Listed by ASPCA as non-toxic to cats and dogs. Not a guarantee of harmless ingestion.';
const unknown = 'Pet toxicity not verified. Keep away from pets until exact species is checked.';
export const plantMatchSafetyNote = 'Matches assume a typical UK climate and suitable drainage. Light means actual daylight, even for shade plants. Outdoor pots can dry out daily in hot or windy weather. Pet-friendly means listed as non-toxic to cats and dogs by ASPCA, not safe to eat; verify the exact species and any treatments. Other animals may differ.';

const indoor = {
  monstera: {lights:['indirect'],difficulty:'beginner',rooms:['living room','office'],careTip:'Provide climbing support as it grows, and avoid leaving the pot standing in water.'},
  'spider-plant':{lights:['indirect','low'],difficulty:'beginner',petSafe:true,rooms:['bedroom','living room','office'],careTip:'A good hanging or shelf plant. Choose a brighter position if the leaf markings fade.'},
  'snake-plant':{lights:['indirect','low','bright'],difficulty:'beginner',rooms:['bedroom','office','living room'],careTip:'Allow compost to dry between waterings; avoid cold, wet conditions.'},
  'peace-lily':{lights:['indirect','low'],difficulty:'beginner',rooms:['bathroom','living room'],careTip:'Keep away from radiators; avoid both prolonged dryness and standing water.'},
  pothos:{lights:['indirect','low'],difficulty:'beginner',rooms:['bathroom','living room','office'],careTip:'Train stems along a support or allow them to trail.'},
  'rubber-plant':{lights:['indirect'],difficulty:'beginner',rooms:['living room','office'],careTip:'Wipe dust off the leaves gently and avoid abrupt changes in position.'},
  jade:{lights:['bright','full-sun'],difficulty:'beginner',rooms:['kitchen','living room'],careTip:'A sunny windowsill and gritty drainage suit this succulent; increase sun exposure gradually.'},
  orchid:{lights:['indirect'],difficulty:'experienced',petSafe:true,rooms:['bathroom','living room'],careTip:'Use orchid bark, monitor roots and drain excess water thoroughly.'}
};

const extra = [
 {id:'cast-iron',common:'Cast-iron plant',scientific:'Aspidistra elatior',icon:'🌿',locations:['indoor'],lights:['low','indirect'],difficulty:'beginner',rooms:['bedroom','hall','office','living room'],petSafe:true,sources:[RHS+'plants/aspidistra/how-to-grow-aspidistras',ASPCA+'cast-iron-plant'],light:'Low or filtered daylight (never total darkness)',humidity:'Average room humidity',temperature:'Cool to mild; around 5–20°C',soil:'Free-draining peat-free compost',growth:'Slow',waterDays:14,feedDays:42,mistDays:0,repot:'Spring when pot is overcrowded',careTip:'Tolerates lower light and missed checks; avoid soggy compost.'},
 {id:'parlour-palm',common:'Parlour palm',scientific:'Chamaedorea elegans',icon:'🌴',locations:['indoor'],lights:['low','indirect'],difficulty:'beginner',rooms:['living room','bedroom','office'],petSafe:true,sources:[RHS+'plants/chamaedorea/growing-guide',ASPCA+'parlor-palm'],light:'Filtered light, tolerates lower light',humidity:'Average to moderate',temperature:'Warm, frost-free room',soil:'Free-draining peat-free compost',growth:'Slow',waterDays:7,feedDays:28,mistDays:0,repot:'Spring, only when crowded',careTip:'Keep out of hot direct sunlight and cold draughts.'},
 {id:'rosemary',common:'Rosemary',scientific:'Salvia rosmarinus',icon:'🌿',locations:['balcony','garden'],lights:['full-sun','bright'],difficulty:'beginner',petSafe:true,sources:[RHS+'herbs/rosemary/grow-your-own',ASPCA+'rosemary'],light:'Sunny, sheltered outdoor position',humidity:'Good airflow',temperature:'Hardiness varies; protect containers from severe frost',soil:'Free-draining, gritty soil or compost',growth:'Evergreen shrub',waterDays:3,feedDays:0,mistDays:0,repot:'Spring when container is crowded',careTip:'Choose a sunny, draining pot. Check in hot weather and protect roots in unusually severe frost.'},
 {id:'nasturtium',common:'Garden nasturtium',scientific:'Tropaeolum majus',icon:'🌺',locations:['balcony','garden'],lights:['full-sun','bright'],difficulty:'beginner',petSafe:true,sources:[RHS+'plants/nasturtiums/annual-nasturtiums/how-to-grow-annual-nasturtiums',ASPCA+'nasturtium'],light:'Full sun outdoors',humidity:'Outdoor airflow',temperature:'Frost-tender; sow or move outdoors after frosts',soil:'Moist, free-draining soil',growth:'Fast annual; bushy or trailing',waterDays:2,feedDays:0,mistDays:0,repot:'Seasonal annual; renew in spring',careTip:'Choose a trailing cultivar for baskets or provide support for climbing types. Avoid overfeeding.'},
 {id:'strawberry',common:'Garden strawberry',scientific:'Fragaria × ananassa',icon:'🍓',locations:['balcony','garden'],lights:['full-sun','bright','partial'],difficulty:'beginner',petSafe:true,sources:[RHS+'fruit/strawberries/grow-your-own',ASPCA+'strawberry'],light:'Sheltered full sun; tolerates some shade',humidity:'Outdoor airflow',temperature:'Temperate outdoor crop; protect blossom from frost',soil:'Moist, fertile, free-draining soil or compost',growth:'Perennial with seasonal fruit',waterDays:2,feedDays:14,mistDays:0,repot:'Refresh or renew container plants as needed',careTip:'Keep moist during establishment and fruiting; shelter the flowers from frost.'},
 {id:'busy-lizzie',common:'Busy Lizzie',scientific:'Impatiens walleriana',icon:'🌸',locations:['balcony','garden'],lights:['partial','shade'],difficulty:'beginner',petSafe:true,sources:[RHS+'plants/impatiens/growing-guide',ASPCA+'buzzy-lizzie'],light:'Partial to full shade outdoors',humidity:'Sheltered outdoor position',temperature:'Frost-tender; use as summer bedding',soil:'Moist but draining container compost',growth:'Seasonal flowering plant',waterDays:2,feedDays:21,mistDays:0,repot:'Plant out after last expected frost',careTip:'Useful summer colour for a sheltered shady balcony. Check soil frequently and protect from frost.'},
 {id:'camellia',common:'Japanese camellia',scientific:'Camellia japonica',icon:'🌺',locations:['balcony','garden'],lights:['partial'],difficulty:'experienced',petSafe:true,sources:[RHS+'plants/camellia/growing-guide',ASPCA+'common-camellia'],light:'Dappled or partial shade; sheltered',humidity:'Outdoor, avoid drying winds',temperature:'Choose a hardy cultivar for your location',soil:'Acidic, peat-free ericaceous compost',growth:'Slow to moderate evergreen shrub',waterDays:3,feedDays:28,mistDays:0,repot:'Spring, when required',careTip:'Use a generous pot and acidic compost. Protect buds from cold winds and keep roots evenly moist.'},
 {id:'english-lavender',common:'English lavender',scientific:'Lavandula angustifolia',icon:'💜',locations:['balcony','garden'],lights:['full-sun','bright'],difficulty:'beginner',petSafe:false,toxicity:'Toxic to cats and dogs; avoid ingestion.',sources:[RHS+'plants/lavender/growing-guide',ASPCA+'lavender'],light:'Full sun outdoors',humidity:'Dry, free-airflow site',temperature:'Hardy varieties suit many UK gardens',soil:'Fast-draining soil or gritty compost',growth:'Evergreen flowering shrub',waterDays:3,feedDays:0,mistDays:0,repot:'Spring if rootbound',careTip:'Needs strong sun and excellent drainage, especially through winter. Avoid wet compost.'},
 {id:'hart-tongue',common:'Hart’s-tongue fern',scientific:'Asplenium scolopendrium',icon:'🍃',locations:['balcony','garden'],lights:['partial','shade'],difficulty:'beginner',petSafe:false,sources:[RHS+'plants/25910/asplenium-scolopendrium/details',RHS+'container-gardening/winter-selection'],light:'Partial to deep outdoor shade with daylight',humidity:'Cool, sheltered spot',temperature:'Hardy outdoor fern',soil:'Humus-rich soil; improve drainage',growth:'Evergreen clump',waterDays:3,feedDays:0,mistDays:0,repot:'Spring if container is crowded',careTip:'Good for a shady outdoor pot. Water regularly during establishment and monitor moisture during dry weather.'}
];

export const plantMatchCatalog = [
  ...samplePlants.map(p=>({...p,locations:['indoor'],petSafe:false,...indoor[p.id]})),
  ...extra.map(p=>({...p,toxicity:p.toxicity||(p.petSafe?nonToxic:unknown)}))
];

function normalizeLocation(input) {
 const s=String(input||'').toLowerCase().trim();
 if(/balcony|patio|terrace/.test(s))return 'balcony';
 if(/garden|outdoor|outside|border/.test(s))return 'garden';
 return 'indoor';
}
function normalizeLight(input,location) {
 const s=String(input||'').toLowerCase().trim().replaceAll('_','-');
 const outside=location!=='indoor';
 if(!s||s==='any'||s==='unsure')return outside?'partial':'indirect';
 if(/no daylight|windowless|no natural|dark room/.test(s))return 'none';
 if(/full.sun|direct.sun|sunny|^direct$/.test(s))return 'full-sun';
 if(/partial|dapple|part.shade/.test(s))return outside?'partial':'indirect';
 if(/low|shade|dark/.test(s))return outside?'shade':'low';
 if(/indirect|filter/.test(s))return outside?'partial':'indirect';
 if(/bright|^high$/.test(s))return outside?'full-sun':'bright';
 return outside?'partial':'indirect';
}
function normalizePet(value) {
 return value===true || ['true','yes','safe','pet-safe','required','cat','dog','both'].includes(String(value).toLowerCase());
}
function experienceMatch(experience) {
 const value=String(experience||'beginner').toLowerCase();
 return /experienced|confident|advanced|intermediate|keen|enthusiast/.test(value)?'experienced':'beginner';
}
const lightNames = {low:'lower natural light',indirect:'bright, indirect light',bright:'a bright position with some sun','full-sun':'full sun',partial:'partial shade',shade:'shade with daylight'};
export function findPerfectPlants({location='indoor',light='indirect',experience='beginner',petSafe=false,room='',limit=6}={}) {
 const loc=normalizeLocation(location),lit=normalizeLight(light,loc),exp=experienceMatch(experience),pets=normalizePet(petSafe);
 const roomName=String(room||'').toLowerCase();
 if(lit==='none'||/windowless|no daylight|no natural light/.test(roomName))return [];
 const ranked=plantMatchCatalog.filter(p=>p.locations.includes(loc)&&p.lights.includes(lit)&&(!pets||p.petSafe===true)&&(exp==='experienced'||p.difficulty==='beginner')).map(p=>{
  const ideal=p.lights[0]===lit;
  const roomFit=loc==='indoor'&&!!p.rooms?.some(r=>roomName.includes(r));
  const matchReasons=[(ideal?'Prefers ':'Tolerates ')+lightNames[lit]+'.',p.difficulty==='beginner'?'Suitable for beginners.':'Requires a little more care.'];
  if(roomFit)matchReasons.push('Good candidate for this room, if it has the selected daylight.');
  if(pets)matchReasons.push('Listed as non-toxic to cats and dogs by ASPCA.');
  if(loc==='balcony')matchReasons.push('Suitable for container growing.');
  const score=60+(ideal?20:0)+(roomFit?10:0)+(p.difficulty===exp?10:0);
  return {...p,matchReasons,score,source:'catalogue'};
 });
 return ranked.sort((a,b)=>b.score-a.score||a.common.localeCompare(b.common)).slice(0,Math.max(0,Math.min(30,Number.isFinite(Number(limit))?Math.floor(Number(limit)):6)));
}
