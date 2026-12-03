import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'huddle-browser-'));
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'18766',HUDDLE_DATA_DIR:dir,GEMINI_API_KEY:'',GOOGLE_CLIENT_ID:'',FIRESTORE_PROJECT_ID:'',HUDDLE_SESSION_SECRET:'test-only-browser-secret-at-least-32-characters'},stdio:['ignore','pipe','pipe']});
let browser;
try{
await new Promise((res,rej)=>{const timeout=setTimeout(()=>rej(Error('Server start timeout')),10000);child.stdout.on('data',b=>{if(String(b).includes('listening')){clearTimeout(timeout);res()}});child.once('exit',()=>{clearTimeout(timeout);rej(Error('Server exited'))})});
browser=await chromium.launch({channel:'chrome',headless:true});
const one=await browser.newContext({viewport:{width:1280,height:800}}),two=await browser.newContext({viewport:{width:390,height:844}});
const a=await one.newPage(),b=await two.newPage(),errors=[];
for(const page of [a,b]){page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',route=>route.abort());await page.goto('http://localhost:18766');await page.locator('#mode').waitFor();await page.waitForFunction(()=>document.querySelector('#category').options.length===8);}
await a.getByRole('button',{name:'Explore events near me'}).click();await a.locator('.event').first().waitFor();assert.equal(await a.locator('.event').count(),7);
await a.locator('#natural').fill('live music under Rs 300');await a.locator('#search').click();await a.waitForFunction(()=>document.querySelector('#category').value==='Music');assert.equal(await a.locator('.event').count(),2);
await b.getByRole('button',{name:'Community pulse'}).click();await b.locator('#pulseArea').fill('Baner');await b.locator('#refreshPulse').click();await b.locator('[data-cat="Sports"]').waitFor();await b.locator('[data-cat="Sports"]').click();await b.waitForFunction(()=>document.querySelector('[data-cat="Sports"]')?.textContent.includes('undo'));
await a.getByRole('button',{name:'Create an event ↗',exact:true}).click();await a.getByRole('button',{name:'⚽ Football watch party'}).click();await a.locator('#generate').click();await a.waitForFunction(()=>document.querySelector('[name=title]').value==='Football watch party');
await a.locator('[name=title]').fill('Huddle browser smoke event');await a.locator('[name=area]').fill('Baner');await a.locator('[name=venue]').fill('Community hall');await a.locator('[name=capacity]').fill('1');await a.locator('[name=price]').fill('0');await a.locator('#posterBtn').click();await a.locator('.poster-option').first().waitFor();assert.equal(await a.locator('.poster-option').count(),3);
await a.getByRole('button',{name:'Publish event ↗'}).click();await a.getByRole('heading',{name:'Huddle browser smoke event'}).waitFor();
await b.getByRole('button',{name:'Explore',exact:true}).click();const event=b.locator('.event').filter({hasText:'Huddle browser smoke event'});await event.waitFor();await event.getByRole('button',{name:'RSVP',exact:true}).click();await event.getByRole('button',{name:'Cancel RSVP'}).waitFor();await a.locator('#dashboardRefresh').click();await a.locator('.dashboard-event').filter({hasText:'Huddle browser smoke event'}).getByText('1 real RSVPs',{exact:true}).waitFor({timeout:20000});assert.deepEqual(errors,[]);
assert.ok(await b.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile layout has no horizontal overflow');
console.log('Browser smoke passed: desktop discovery, natural search, mobile interest, planning, poster, publish and two-session live RSVP.');
}finally{if(browser)await browser.close();if(child.exitCode===null){child.kill();await once(child,'exit')}await rm(dir,{recursive:true,force:true})}
