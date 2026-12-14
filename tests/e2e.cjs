const {chromium}=require('playwright');
// Røgtest: node tests/e2e.cjs (kræver Playwright med Chromium). Skærmbilleder lægges i tests/out/.
const path=require('path'),fs=require('fs');
const URL='file://'+path.resolve(__dirname,'../index.html');
const OUT=path.join(__dirname,'out')+'/';fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(OUT+'so.txt','Studieordning for markedsføringsøkonom.\nViden: innovation, forretningsmodeller.\nFærdigheder: anvende kreative metoder, vurdere idéer.\n');
const MOCK=`(()=>{const store={};const subs=[];
function snapAll(){return {metadata:{fromCache:false},docs:Object.entries(store).filter(([k])=>k.startsWith('forloeb/')).map(([k,v])=>({id:k.split('/')[1],exists:true,data:()=>v,metadata:{}}))}}
const db={collection(c){return {doc(id){const k=c+'/'+id;return {set:async v=>{store[k]=JSON.parse(JSON.stringify(v));window.__writes=(window.__writes||0)+1;setTimeout(()=>subs.forEach(f=>f(snapAll())),10)},get:async()=>({exists:!!store[k],data:()=>store[k]}),delete:async()=>{delete store[k];subs.forEach(f=>f(snapAll()))}}},onSnapshot(f){subs.push(f);setTimeout(()=>f(snapAll()),50);return()=>{}}}}};
window.__store=store;
const sample=async()=>({text:''});sample.json=async(p)=>{window.__prompt=p;return [{tekst:'Kan anvende kreative metoder',kilde:'Færdigheder'},{tekst:'Kan vurdere idéer',kilde:'Færdigheder'}]};
window.claude={use:async n=>n==='db'?db:n==='sample'?sample:n==='downloads'?{save:async r=>{window.__dl=r.filename}}:null}})()`;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
await ctx.addInitScript(MOCK);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(URL);await p.waitForTimeout(1500);
await p.screenshot({path:OUT+'1-start.png'});
// new plan
await p.click('[data-act=newPlan]');await p.waitForTimeout(100);await p.keyboard.type('Testforløb');
await p.click('[data-act=addEmne]');await p.waitForTimeout(100);await p.keyboard.type('Emne A');
await p.click('.emne [data-act=addUe]');await p.waitForTimeout(100);await p.keyboard.type('Under 1');
const types=['oplaeg','oevelse','quiz','padlet','opsamling','leverance'];
for(const t of types){await p.click('.ue [data-act=pick]');await p.click(`#pick [data-id=${t}]`);await p.waitForTimeout(100);await p.keyboard.type('Element '+t);}
await p.fill('.row:nth-of-type(1) .mi','30').catch(()=>{});
const mis=await p.$$('.mi');await mis[1].fill('45');
await p.click('[data-act=addDag]');await p.waitForTimeout(100);await p.keyboard.type('Dag to');
await p.click('[data-card]:last-of-type [data-act=addEmne]').catch(async()=>{const bs=await p.$$('[data-act=addEmne]');await bs[bs.length-1].click()});await p.waitForTimeout(100);await p.keyboard.type('Emne B');
await p.waitForTimeout(400);
// LM + grundlag
await p.click('[data-act=addLm]');await p.waitForTimeout(100);await p.keyboard.type('Kan teste ting');
await p.setInputFiles('#fileIn',OUT+'so.txt');await p.waitForTimeout(500);
await p.click('[data-act=suggest]');await p.waitForTimeout(500);await p.click('#dlg [data-x=add]');
console.log('prompt has SO:',/Studieordning for markeds/.test(await p.evaluate(()=>window.__prompt)));
// select first element and tick L1
await p.click('.row [data-act=sel]');await p.click('.lms input');await p.waitForTimeout(300);
await p.click('[data-act=fit]');await p.waitForTimeout(300);
await p.screenshot({path:OUT+'2-test.png'});
// drag element on board to second day
const before=await p.evaluate(()=>document.querySelectorAll('.ue .row').length);
const el=await p.$('#sv .el');const bb=await el.boundingBox();
const ph=await p.$$('#sv .ph');const tb=await ph[ph.length-1].boundingBox();
await p.mouse.move(bb.x+20,bb.y+10);await p.mouse.down();await p.mouse.move(bb.x+40,bb.y+30,{steps:5});await p.mouse.move(tb.x+30,tb.y+15,{steps:10});await p.mouse.up();await p.waitForTimeout(300);
const after=await p.evaluate(()=>document.querySelectorAll('.ue .row').length);
console.log('drag rows in ue',before,'->',after);
await p.click('[data-act=undo]');await p.waitForTimeout(200);
console.log('after undo',await p.evaluate(()=>document.querySelectorAll('.ue .row').length));
await p.waitForTimeout(1500);
console.log('db writes',await p.evaluate(()=>window.__writes),'docs',await p.evaluate(()=>Object.keys(window.__store)));
// export
await p.click('#expMenu [data-act=menu]');await p.click('[data-act=png]');await p.waitForTimeout(1500);console.log('dl',await p.evaluate(()=>window.__dl));
// json roundtrip
const json=await p.evaluate(()=>JSON.stringify({format:'undervisningsplanlaegger',forloeb:Object.values(JSON.parse(localStorage.getItem('uplan.v1')).plans).find(x=>x.titel==='Testforløb')}));
await p.click('#expMenu [data-act=menu]');await p.click('[data-act=importOpen]');await p.fill('#impTxt',json);await p.click('[data-x=import]');await p.waitForTimeout(300);
console.log('plans',await p.evaluate(()=>[...document.querySelectorAll('#planSel option')].map(o=>o.textContent)));
await p.reload();await p.waitForTimeout(1200);
console.log('after reload plans',await p.evaluate(()=>document.querySelectorAll('#planSel option').length),'cur',await p.evaluate(()=>document.querySelector('#planSel').selectedOptions[0].textContent));
console.log('errors',errs);
// mobile + dark
const m=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:1});await m.goto(URL);await m.waitForTimeout(1200);await m.screenshot({path:OUT+'3-mob.png'});await m.click('nav.tabs [data-v=tavle]');await m.waitForTimeout(500);await m.screenshot({path:OUT+'4-mobtavle.png'});
console.log('mobile overflow',await m.evaluate(()=>document.documentElement.scrollWidth));
const d=await b.newPage({viewport:{width:1440,height:900},colorScheme:'dark'});await d.goto(URL);await d.waitForTimeout(1200);await d.screenshot({path:OUT+'5-dark.png'});
await b.close()})();
// Byggeinstruks til AI
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);await p.click('[data-act=aiOpen]');await p.waitForTimeout(300);
const t=await p.inputValue('#aiTxt');console.log('ai prompt ok',/## Struktur og rækkefølge/.test(t)&&/### Dag 1/.test(t)&&/\*\*Quiz\*\*/.test(t)&&/```json/.test(t),'længde',t.length,'fejl',errs);
await p.screenshot({path:path.join(__dirname,'out','6-ai.png')});await b.close()})();
// Palet: træk og slip, egne typer
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
const dragTo=async(sel,x,y)=>{if(x<0)return;const h=await p.$(sel);await h.scrollIntoViewIfNeeded();const bb=await h.boundingBox();await p.mouse.move(bb.x+20,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+60,bb.y+20,{steps:4});await p.mouse.move(x,y,{steps:12});await p.mouse.up();await p.waitForTimeout(250)};
const count=()=>p.evaluate(()=>{const pl=Object.values(JSON.parse(localStorage.getItem('uplan.v1')||'{"plans":{}}').plans);return null});
const st=()=>p.evaluate(()=>({dage:document.querySelectorAll('[data-card]').length-2,emner:document.querySelectorAll('.emne').length,ue:document.querySelectorAll('.ue').length,rows:document.querySelectorAll('.row').length}));
const s0=await st();
// ny dag til højre
const svb=await (await p.$('#sv')).boundingBox();
await dragTo('.pi[data-kind=dag]',svb.x+svb.width-40,svb.y+300);
const s1=await st();
// emne ind i sidste dag (placeholder)
await p.click('[data-act=fit]');await p.waitForTimeout(200);
const ph=await p.$$('#sv .ph');const pb=await ph[ph.length-1].boundingBox();
await dragTo('.pi[data-kind=emne]',pb.x+pb.width/2,pb.y+pb.height/2);
const s2=await st();
// quiz ind i den tomme emne-placeholder
const ph2=await p.$$('#sv .ph');const pb2=await ph2[ph2.length-1].boundingBox();
await dragTo('.pi[data-type=quiz]',pb2.x+pb2.width/2,pb2.y+pb2.height/2);
const s3=await st();
// egen type
await p.click('#pal [data-act=newType]');await p.fill('#tyN','Rollespil');await p.click('[name=tyF][value=diamond]');await p.click('[name=tyC][value=pink]');await p.fill('#tyB','Et rollespil med roller.');await p.click('[data-x=typeSave]');await p.waitForTimeout(200);
const ct=await p.$('.pi[data-type^="c-"]');console.log('egen type i palet',!!ct);
const el=await p.$$('#sv .el');const eb=await el[0].boundingBox();
await dragTo('.pi[data-type^="c-"]',eb.x+eb.width/2,eb.y+eb.height+2);
const s4=await st();
// flyt første emne til sidste dag
const em=await p.$('#sv .emh');const emb=await em.boundingBox();const ph3=(await p.$$('#sv .sec')).pop();const lb=await ph3.boundingBox();
await p.mouse.move(emb.x+40,emb.y+10);await p.mouse.down();await p.mouse.move(emb.x+80,emb.y+30,{steps:4});await p.mouse.move(lb.x+lb.width/2,lb.y+lb.height+20,{steps:12});await p.mouse.up();await p.waitForTimeout(300);
const lastDayEmner=await p.evaluate(()=>{const c=[...document.querySelectorAll('[data-card]')].pop();return c.querySelectorAll('.emne').length});
console.log('palet',JSON.stringify([s0,s1,s2,s3,s4]),'emner i sidste dag',lastDayEmner);
await p.click('[data-act=aiOpen]');const t=await p.inputValue('#aiTxt');console.log('egen type i AI',/Rollespil\*\* \(egen type, rombe\): Et rollespil/.test(t));await p.click('[data-x=close]');
await p.click('[data-act=fit]');await p.waitForTimeout(200);await p.screenshot({path:path.join(__dirname,'out','7-palet.png')});console.log('palet fejl',errs);await b.close()})();
