// Synthetic PDF fixtures only. No user documents, external calls or cloud service.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const pdf=(objects)=>{
 let parts=[Buffer.from('%PDF-1.4\n')],offset=parts[0].length,offsets=[0];
 for(let i=0;i<objects.length;i++){const object=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),Buffer.isBuffer(objects[i])?objects[i]:Buffer.from(objects[i]),Buffer.from('\nendobj\n')]);offsets.push(offset);parts.push(object);offset+=object.length;}
 parts.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'));
 return Buffer.concat(parts);
};
const stream=(data,dict='')=>Buffer.concat([Buffer.from('<< /Length '+data.length+' '+dict+' >>\nstream\n'),data,Buffer.from('\nendstream')]);
const common=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>'];
const text='Train booking confirmation from London to Lille 03 January 2027 departure 09:04 arrival 11:30 reference ABC123 synthetic fixture only';
const textPdf=pdf([...common,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',stream(Buffer.from('BT /F1 12 Tf 40 750 Td ('+text+') Tj ET'))]);
try{
 for(const [name,width,height] of [['phone',390,844],['ipad',834,1194],['desktop',1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage(),external=[],errors=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin.origin)return r.continue();external.push(u.hostname);return r.abort();});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin.href);await page.locator('header.app-bar:not([inert])').waitFor();
  const extract=bytes=>page.evaluate(async({base64})=>{
   const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),file=new File([data],'synthetic.pdf',{type:'application/pdf'}),progress=[];
   const {extractBookingDocument}=await import('/travel-extractor.js');
   const result=await extractBookingDocument(file,p=>progress.push(p.phase));return {result,progress};
  },{base64:bytes.toString('base64')});
  const read=await extract(textPdf);
  assert.equal(read.result.type,'Train');assert.equal(read.result.fields.date,'2027-01-03');assert.equal(read.result.fields.time,'09:04');assert.ok(read.progress.includes('reading'));assert.ok(!read.progress.includes('ocr'));
  const jpeg=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1200;c.height=900;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';ctx.font='50px Arial';
   ['Train booking confirmation','London to Lille','03 January 2027','Departure 09:04','Arrival 11:30','Reference ABC123'].forEach((s,i)=>ctx.fillText(s,65,105+i*120));
   return c.toDataURL('image/jpeg',.95).split(',')[1];
  });
  const rasterPdf=pdf([...common,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 450] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',stream(Buffer.from(jpeg,'base64'),'/Type /XObject /Subtype /Image /Width 1200 /Height 900 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'),stream(Buffer.from('q 600 0 0 450 0 0 cm /Im0 Do Q'))]);
  const scan=await extract(rasterPdf);assert.ok(scan.progress.includes('ocr'));assert.equal(scan.result.type,'Train');assert.equal(scan.result.fields.date,'2027-01-03');
  assert.equal(scan.result.fields.time,'09:04');assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log(name+': selectable PDF, raster PDF and on-device OCR passed. No external requests.');
  await context.close();
 }
}finally{await browser.close();}
