import {finishMicrosoftAuthorization} from './microsoft-calendar.js?v=0.4.368';
const message=document.querySelector('#ms-calendar-return-status');
const original=location.href,hash=location.hash;
history.replaceState(null,'',location.pathname);
try{
 await finishMicrosoftAuthorization({fragment:hash,href:original,storage:sessionStorage});
 message.textContent='Microsoft Calendar connected for viewing. Returning to Ringbound…';
 location.replace(new URL('./',original));
}catch{message.textContent='Microsoft Calendar was not connected. Return to Ringbound and try again. No calendar data has been changed.';}
