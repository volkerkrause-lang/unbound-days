import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const width of [320,390,768,1280]){
  const page=await browser.newPage({viewport:{width,height:700}});
  try {
   await page.setContent('<style>'+fs.readFileSync(new URL('../task-composer.css',import.meta.url),'utf8')+'</style><button id="open">Open</button>');
   await page.addScriptTag({type:'module',content:fs.readFileSync(new URL('../task-date-picker.js',import.meta.url),'utf8').replaceAll('export function','function')+';document.querySelector("#open").onclick=async()=>window.result=await pickTaskDate({value:"2027-01-05",today:"2027-01-01"});'});
   await page.locator('#open').click();
   const dialog=page.locator('.rb-task-calendar');
   assert.equal(await dialog.locator('[data-calendar-day]').count(),31);
   assert.equal(await dialog.locator('[aria-pressed=true]').getAttribute('data-calendar-day'),'2027-01-05');
   const bounds=await dialog.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width);
   const grid=await dialog.locator('.rb-calendar-grid').boundingBox();
   await page.mouse.move(grid.x+grid.width*.8,grid.y+grid.height*.6);await page.mouse.down();await page.mouse.move(grid.x+grid.width*.2,grid.y+grid.height*.6,{steps:8});await page.mouse.up();
   assert.equal(await dialog.locator('h2').innerText(),'February 2027');assert.equal(await dialog.locator('[data-calendar-day]').count(),28);
   await page.waitForTimeout(360);
   await dialog.locator('[data-calendar-day="2027-02-10"]').click();
   await dialog.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>window.result),'2027-02-10');
   await page.locator('#open').click();await dialog.locator('[data-calendar-day="2027-01-31"]').focus();await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.calendarDay),'2027-02-01');
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.result),null);
   console.log('PASS',width,'month, selected highlight, swipe, tap, keyboard and cancel');
  }finally{await page.close();}
 }
}finally{await browser.close();}
