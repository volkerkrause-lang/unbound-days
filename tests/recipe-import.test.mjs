import test from 'node:test';
import assert from 'node:assert/strict';
import { extractRecipeFromHtml, onRequestPost, readRecipeInput } from '../functions/api/recipe-import.js';

test('extracts a Recipe nested in an @graph and converts cooking metadata', () => {
  const json={"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":"Recipe page"},{"@type":"Recipe","name":"Tomato pasta","recipeIngredient":["200 g pasta","2 tomatoes"],"prepTime":"PT10M","cookTime":"PT20M","recipeYield":"Serves 4","recipeInstructions":[{"@type":"HowToStep","text":"Boil the pasta."},{"@type":"HowToStep","text":"Cook the tomatoes."}],"image":{"@type":"ImageObject","url":"https://food.example/pasta.jpg"}}]};
  const html=`<script type="application/ld+json">${JSON.stringify(json)}</script>`;
  const result=extractRecipeFromHtml(html,'https://food.example/tomato-pasta');
  assert.equal(result.recipe.title,'Tomato pasta');
  assert.equal(result.recipe.prepTime,10);
  assert.equal(result.recipe.cookTime,20);
  assert.equal(result.recipe.yield,4);
  assert.deepEqual(result.recipe.instructions,['Boil the pasta.','Cook the tomatoes.']);
  assert.equal(result.recipe.image,'https://food.example/pasta.jpg');
});

test('ignores malformed or non-recipe JSON-LD and leaves unsupported pages for manual entry', () => {
  const html='<script type="application/ld+json">{bad json</script><script type="application/ld+json">{"@type":"Article","name":"Not a recipe"}</script>';
  assert.equal(extractRecipeFromHtml(html,'https://food.example/article'),null);
});

test('rejects unsafe image schemes from structured data', () => {
  const json={"@type":"Recipe","name":"Soup","recipeIngredient":["salt"],"image":"javascript:alert(1)"};
  const html=`<script type="application/ld+json">${JSON.stringify(json)}</script>`;
  assert.equal(extractRecipeFromHtml(html,'https://food.example/soup').recipe.image,'');
});


test('recipe images reject private addresses, credentials and non-public ports',()=>{
  for(const image of ['http://127.0.0.1/photo.png','https://10.0.0.2/secret','http://[::1]/x','https://local.internal/x','https://user:secret@food.example/x','https://food.example:8080/x']){
    const json={"@type":"Recipe","name":"Soup","recipeIngredient":["salt"],image};
    assert.equal(extractRecipeFromHtml(`<script type="application/ld+json">${JSON.stringify(json)}</script>`,'https://food.example/soup').recipe.image,'');
  }
});

test('chunked request input cannot evade the true byte limit or start external requests',async()=>{
  for(const declared of [undefined,'10','9000']){
    const headers={'CF-Connecting-IP':'synthetic-'+String(declared)};if(declared!==undefined)headers['Content-Length']=declared;
    const body=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(4096).fill(32));controller.enqueue(new Uint8Array(4097).fill(32));controller.close();}});
    const request=new Request('https://ringbound.example/api/recipe-import',{method:'POST',body,duplex:'half',headers});
    const response=await onRequestPost({request});assert.equal(response.status,413);assert.equal((await response.json()).error,'request_too_large');
  }
});

test('stalled input is cancelled and no partial JSON is parsed',async()=>{
  let cancelled=false;
  const body=new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('{"url":'));},cancel(){cancelled=true;}});
  const request=new Request('https://ringbound.example/api/recipe-import',{method:'POST',body,duplex:'half'});
  await assert.rejects(readRecipeInput(request,{timeoutMs:20}),error=>error.code==='request_timeout');assert.equal(cancelled,true);
});

test('valid chunked UTF-8 input parses without an advertised length',async()=>{
  const input='{ "url": "https://food.example/résumé" }',bytes=new TextEncoder().encode(input);
  const body=new ReadableStream({start(controller){for(const byte of bytes)controller.enqueue(Uint8Array.of(byte));controller.close();}});
  const request=new Request('https://ringbound.example/api/recipe-import',{method:'POST',body,duplex:'half'});
  assert.deepEqual(await readRecipeInput(request),JSON.parse(input));
});

test('normal recipe import remains available with bounded input and mocked provider fetch',async t=>{
  const previous=globalThis.fetch,urls=[];t.after(()=>{globalThis.fetch=previous;});
  globalThis.fetch=async input=>{
    const u=new URL(input);urls.push(u.href);
    if(u.hostname==='cloudflare-dns.com')return Response.json({Status:0,Answer:u.searchParams.get('type')==='A'?[{type:1,data:'93.184.216.34'}]:[]});
    assert.equal(u.href,'https://food.example/soup');
    return new Response('<script type="application/ld+json">{"@type":"Recipe","name":"Soup","recipeIngredient":["1 tomato"],"image":"/photo.jpg"}</script>',{headers:{'Content-Type':'text/html'}});
  };
  const request=new Request('https://ringbound.example/api/recipe-import',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'synthetic-valid'},body:JSON.stringify({url:'https://food.example/soup'})});
  const response=await onRequestPost({request});assert.equal(response.status,200);const data=await response.json();assert.equal(data.recipe.title,'Soup');assert.equal(data.recipe.image,'https://food.example/photo.jpg');assert.equal(urls.length,3);assert.equal(response.headers.get('Cache-Control'),'no-store');
});
