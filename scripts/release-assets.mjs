/**
 * One versioned URL per browser module/style, and one service-worker graph.
 * The five HTML entry points are discovered from the project root. Bundled
 * esbuild entrypoints are terminal resources (their dependencies are inlined).
 * Only source and real HTML/JS/CSS link syntax are scanned, not test fixtures.
 */
import {readFile, readdir, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';

export const BUNDLES = Object.freeze({
  'supabase-client.js': 'sdk.js',
  'travel-extractor.js': 'travel-document-extractor.js',
  'survey-qr.js': 'survey-qr.js',
  'writing-proofreader-runtime.js': 'writing-proofreader-worker.js',
});
export const REQUIRED_ASSETS = Object.freeze([
  '',
  'manifest.webmanifest', 'quick-capture.webmanifest',
  'assets/recipe-thai-red-curry-paste.jpg', 'assets/planner-art/verdant.svg','assets/planner-art/verdant.webp','assets/plants/poinsettia.jpg','assets/plants/poinsettia-thumb.jpg','assets/plants/flaming-katy.jpg','assets/plants/flaming-katy-thumb.jpg', 'assets/icon-leather.svg', 'assets/icon-leather-192.png', 'assets/icon-leather-512.png', 'assets/caveat.ttf',
  'data/countries.json', 'data/destination-stories.json', 'data/weather-cities.json?v=1',
  'pdf.worker.min.mjs', 'third-party-notices.txt',
]);

const ROOT = 'https://unbound-build.invalid/unbound-days/';
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function assertVersion(version) {
  if (typeof version !== 'string' || !versionPattern.test(version)) {
    throw new Error('Expected MAJOR.MINOR.PATCH release version.');
  }
}

/** Preserve the relative path itself, never change external or worker URLs. */
export function canonicalSpecifier(specifier, version) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(specifier)) return specifier;
  if (!/\.(?:js|css)(?:\?v=[\w.-]+)?$/.test(specifier)) return specifier;
  return specifier.replace(/\?v=[\w.-]+$/, '') + '?v=' + version;
}

// An import/export specifier may be split over multiple lines. Keep exact
// literal offsets so the rest of each document is byte-for-byte unchanged.
function literals(source, extension) {
  const refs = [];
  if (extension === '.js' || extension === '.mjs') {
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\.?\/[^'"\r\n]+)['"]/g)) {
      const value = match[1];
      refs.push({value, start: match.index + match[0].lastIndexOf(value)});
    }
    // The optional on-device spellchecker worker is a versioned offline asset.
    for (const match of source.matchAll(/new\s+URL\(\s*['"](\.\/writing-proofreader-runtime\.js(?:\?v=[\w.-]+)?)['"]\s*,\s*import\.meta\.url\s*\)/g)) {
      const value=match[1];refs.push({value,start:match.index+match[0].lastIndexOf(value)});
    }
    // Literal lazy style URLs are still part of the versioned offline graph.
    for (const match of source.matchAll(/new\s+URL\(\s*['"](\.\.?\/[^'"\r\n]+\.css(?:\?v=[\w.-]+)?)['"]\s*,\s*import\.meta\.url\s*\)/g)) {
      const value=match[1];refs.push({value,start:match.index+match[0].lastIndexOf(value)});
    }
  } else if (extension === '.html') {
    // Only script/link tags can load module and style resources, avoiding
    // matching text content, inline images, or user/template data.
    for (const tag of source.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
      for (const match of tag[0].matchAll(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/gi)) {
        const value = match[1];
        if (/\.(?:m?js|css|webmanifest)(?:\?|$)/.test(value) || /(?:^|\/)assets\/icon[^/]*\.(?:png|svg)(?:\?|$)/.test(value)) {
          refs.push({value,start:tag.index+match.index+match[0].lastIndexOf(value)});
        }
      }
    }
  } else if (extension === '.css') {
    for (const match of source.matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]/gi)) {
      const value = match[1];
      refs.push({value,start:match.index+match[0].lastIndexOf(value)});
    }
  }
  return refs;
}

function localURL(value, base) {
  // Relative paths only; absolute or external URLs are never rewritten.
  if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(value)) return null;
  const url = new URL(value, base);
  if (!url.href.startsWith(ROOT)) throw new Error('Module escapes application root: ' + value);
  return url;
}
const filePath = url => decodeURIComponent(url.pathname.slice(new URL(ROOT).pathname.length));

export function rewriteReferences(source, file, version) {
  const refs = literals(source, path.extname(file));
  let content = source;
  for (const ref of [...refs].sort((a,b)=>b.start-a.start)) {
    const replacement = canonicalSpecifier(ref.value, version);
    content = content.slice(0, ref.start) + replacement + content.slice(ref.start + ref.value.length);
  }
  return {content, refs};
}

export async function collectReleaseGraph(directory, version, {packaged=false, entries, requireSource}={}) {
  assertVersion(version);
  entries ||= (await readdir(directory,{withFileTypes:true})).filter(e=>e.isFile()&&e.name.endsWith('.html')).map(e=>e.name).sort();
  if (!entries.includes('index.html')) throw new Error('Missing browser entry point index.html.');
  const urls = new Set();
  const files = new Map();
  const originals = new Map();
  const variants = new Map();
  const noteVariant = url => {
    const p = filePath(url);
    if (!/\.(?:m?js|css)$/.test(p)) return;
    if (!variants.has(p)) variants.set(p,new Set());
    variants.get(p).add(url.search);
  };
  async function visit(value, base=ROOT) {
    const url = localURL(value,base);
    if (!url) return;
    const relative = './'+url.href.slice(ROOT.length);
    if (urls.has(relative)) return;
    urls.add(relative);
    const file = filePath(url);
    if (!file) return;
    // Build-only source membership check before reading linked or discovered
    // files. Generated bundles and notices are explicitly known leaves.
    if(requireSource&&file!=='pdf.worker.min.mjs'&&file!=='third-party-notices.txt')
      requireSource(Object.hasOwn(BUNDLES,file)?BUNDLES[file]:file);
    if (Object.hasOwn(BUNDLES,file) || file==='pdf.worker.min.mjs') return;
    if (!/\.(?:m?js|css|html)$/.test(file)) return;
    if (files.has(file)) return;
    const original = await readFile(path.join(directory,file),'utf8');
    originals.set(file,original);
    const {content,refs}=rewriteReferences(original,file,version);
    files.set(file,content);
    if (packaged && original !== content) throw new Error('Packaged resource not canonical: '+file);
    for(const ref of refs) {
      const originalURL = localURL(ref.value,url);
      if (!originalURL) continue;
      noteVariant(originalURL);
      await visit(canonicalSpecifier(ref.value,version),url);
    }
  }
  for (const entry of entries) await visit(entry);
  for (const asset of REQUIRED_ASSETS) await visit(asset);
  const duplicateAliases = [...variants.values()].reduce((n,set)=>n+Math.max(0,set.size-1),0);
  return {urls:[...urls].sort(),files,originals,variants,duplicateAliases,entries};
}

export function renderServiceWorker(source, urls, version) {
  assertVersion(version);
  const core = /^const ASSETS\s*=\s*\[[\s\S]*?^\];/m;
  const cache = /(\bconst\s+CACHE\s*=\s*['"]unbound-days-v)\d+(?:\.\d+){2}([-\w.]*)(?=['"])/g;
  if (!core.test(source)||[...source.matchAll(cache)].length!==1) throw new Error('Missing generated core asset or release-cache declaration.');
  const block = 'const ASSETS=[\n/* CORE_ASSET_LIST_BEGIN */\n' + urls.map(url=>"  '"+url+"'").join(',\n') + '\n/* CORE_ASSET_LIST_END */\n];';
  return source.replace(core,block).replace(cache,(_m,prefix,suffix)=>prefix+version+suffix);
}

/** On build, re-derive the exact graph and verify every offline URL is real. */
export async function verifyPackagedGraph(directory, version, sourceGraph) {
  const graph = await collectReleaseGraph(directory,version,{packaged:true,entries:sourceGraph.entries});
  if (JSON.stringify(graph.urls)!==JSON.stringify(sourceGraph.urls)) {
    const expected=new Set(sourceGraph.urls), actual=new Set(graph.urls);
    throw new Error('Packaged offline graph differs: missing '+[...expected].filter(x=>!actual.has(x)).join(', ')+'; extra '+[...actual].filter(x=>!expected.has(x)).join(', '));
  }
  for(const specifier of graph.urls) {
    const file=filePath(new URL(specifier,ROOT)) || 'index.html';
    const info=await stat(path.join(directory,file)).catch(()=>null);
    if(!info?.isFile()) throw new Error('Missing packaged offline asset: '+specifier);
  }
  return graph;
}

export async function sourceRelease(directory,version,{write=false,requireSource}={}) {
  const graph=await collectReleaseGraph(directory,version,{requireSource});
  if(requireSource)requireSource('sw.js');
  const worker=await readFile(path.join(directory,'sw.js'),'utf8');
  const rendered=renderServiceWorker(worker,graph.urls,version);
  const changes=new Map([...graph.files].filter(([file,content])=>graph.originals.get(file)!==content));
  if(worker!==rendered) changes.set('sw.js',rendered);
  if(write) for(const [file,content] of changes) await writeFile(path.join(directory,file),content);
  return {...graph,worker:rendered,changes};
}
