import {qrcode} from 'qrcode-generator';

// Render in the caller's browser. The reply URL is encoded directly without an
// external image request, tracking URL, or shorter redirect.
export function drawSurveyQr(canvas,href){
 const url=new URL(href);
 if(!['https:','http:'].includes(url.protocol)||url.origin!==location.origin||
    !/\/surveys\.html$/.test(url.pathname)||url.search||
    !/^#s=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:&v=[23])?$/i.test(url.hash))throw Error('Invalid public survey link');
 const code=qrcode(0,'M');
 code.addData(url.href,'Byte');
 code.make();
 const count=code.getModuleCount(),quiet=4,scale=8,total=(count+quiet*2)*scale;
 canvas.width=total;canvas.height=total;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,total,total);
 ctx.fillStyle='#151b17';
 for(let row=0;row<count;row++)for(let col=0;col<count;col++){
  if(code.isDark(row,col))ctx.fillRect((col+quiet)*scale,(row+quiet)*scale,scale,scale);
 }
}
