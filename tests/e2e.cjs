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
// nyt forløb bygget med paletten (klik) og panelet for det valgte
const M=()=>p.evaluate(()=>{const q=__plan.P();let el=0,ue=0,em=0;q.dage.forEach(d=>d.emner.forEach(m=>{em++;el+=m.elementer.length;m.underemner.forEach(u=>{ue++;el+=u.elementer.length})}));return {dage:q.dage.length,em,ue,el,sel:__plan.kind(__plan.sel())}});
await p.click('[data-act=newPlan]');await p.waitForTimeout(100);await p.keyboard.type('Testforløb');
console.log('forløb-skuffe åben ved nyt forløb',await p.isVisible('#drawer [data-pf=titel]'));
await p.click('.pi[data-kind=emne]');await p.waitForTimeout(100);await p.keyboard.type('Emne A');
await p.click('.insp [data-act=addUe]');await p.waitForTimeout(100);await p.keyboard.type('Under 1');
console.log('kun struktur åben fra start',await p.evaluate(()=>[...document.querySelectorAll('.pgh[aria-expanded=true]')].map(b=>b.dataset.id).join()), 'quiz skjult',await p.isHidden('.pi[data-type=quiz]').catch(()=>true));
for(const g of ['f','a','r','v','o']){await p.click(`.pgh[data-id=${g}]`)}
const types=['oplaeg','oevelse','quiz','padlet','opsamling','leverance'];
for(const t of types){await p.click(`.pi[data-type=${t}]`);await p.waitForTimeout(100);await p.keyboard.type('Element '+t);}
await p.fill('.insp [data-f=min]','45');
console.log('efter elementer',JSON.stringify(await M()));
await p.click('.pi[data-kind=dag]');await p.waitForTimeout(100);await p.keyboard.type('Dag to');
await p.click('.insp [data-act=addEmne]');await p.waitForTimeout(100);await p.keyboard.type('Emne B');
console.log('efter dag to',JSON.stringify(await M()));
await p.waitForTimeout(400);
// LM + grundlag
await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(100);await p.click('[data-act=addLm]');await p.waitForTimeout(100);await p.keyboard.type('Kan teste ting');
await p.setInputFiles('#fileIn',OUT+'so.txt');await p.waitForTimeout(500);
await p.click('[data-act=suggest]');await p.waitForTimeout(500);await p.click('#dlg [data-x=add]');
console.log('prompt has SO:',/Studieordning for markeds/.test(await p.evaluate(()=>window.__prompt)));
// vælg første element på tavlen og sæt L1
await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(100);console.log('skuffe lukket',await p.isHidden('#drawer'));
await p.click('[data-act=fit]');await p.waitForTimeout(300);
await p.click('#sv .el');await p.waitForTimeout(150);console.log('valgt på tavlen',(await M()).sel);
console.log('titel i overskriften',await p.isVisible('.insp .ih input[data-f=titel]'),'ingen sti',!/Dag \d/.test(await p.textContent('#insp')));
console.log('ingen LM ved elementet',await p.isHidden('.insp .lms').catch(()=>true),'ingen LM-mærker på tavlen',(await p.$$eval('#sv .el text',ts=>ts.filter(t=>/^L\d$/.test(t.textContent)).length))===0);
// indsæt læringsmål fra tekst
await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(100);await p.click('[data-act=pasteLm]');
await p.fill('#lmTxt','Læringsmål for fagelementet\nDen studerende kan:\n• forklare, hvad der flytter udbuds-\n  og efterspørgselskurven;\n• finde ligevægtspris og -mængde grafisk, og\n2) anvende modellen på en aktuel sag\n- Kan teste ting');
await p.waitForTimeout(100);
const prev=await p.$$eval('#lmPrev .t1x',n=>n.map(x=>x.textContent));console.log('fundne mål',JSON.stringify(prev));
const n0=await p.evaluate(()=>__plan.P().laeringsmaal.length);
await p.click('#lmPrev input[data-i="0"]');await p.click('[data-x=lmPaste]');await p.waitForTimeout(150);
console.log('indsat',n0,'->',await p.evaluate(()=>__plan.P().laeringsmaal.length));
await p.click('#bar [data-id=forloeb]');await p.click('#sv .el');
// emne vælges fra tavlen
await p.click('#sv .emh');await p.waitForTimeout(150);console.log('emne valgt',(await M()).sel,await p.inputValue('.insp [data-f=titel]'));
await p.click('#sv .el');await p.waitForTimeout(150);
await p.screenshot({path:OUT+'2-test.png'});
// træk element på tavlen til anden dag
const cnt=()=>p.evaluate(()=>__plan.P().dage[0].emner[0].underemner[0].elementer.length);
const before=await cnt();
const el=await p.$('#sv .el');const bb=await el.boundingBox();
const ph=await p.$$('#sv .ph');const tb=await ph[ph.length-1].boundingBox();
await p.mouse.move(bb.x+20,bb.y+10);await p.mouse.down();await p.mouse.move(bb.x+40,bb.y+30,{steps:5});await p.mouse.move(tb.x+30,tb.y+15,{steps:10});await p.mouse.up();await p.waitForTimeout(300);
console.log('drag rows in ue',before,'->',await cnt());
await p.click('[data-act=undo]');await p.waitForTimeout(200);
console.log('after undo',await cnt());
// slet via panelet og fortryd
await p.click('#sv .el');await p.click('.insp [data-act=del]');await p.waitForTimeout(150);const ad=await cnt();await p.click('[data-act=undo]');await p.waitForTimeout(150);console.log('slet/fortryd',ad,await cnt());
await p.click('#bar [data-id=forloeb]');console.log('ingen dage i skuffen',await p.locator('#drawer').getByText('Dag 1').count()===0);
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
const m=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:1});await m.goto(URL);await m.waitForTimeout(1200);await m.screenshot({path:OUT+'3-mob.png'});await m.click('#bar [data-id=intro]');await m.waitForTimeout(300);await m.click('#sv .el');await m.waitForTimeout(300);console.log('mobil: skuffe lukket og kort åbent',await m.isHidden('#drawer'),await m.isVisible('#insp'));await m.screenshot({path:OUT+'4-mobtavle.png'});
console.log('mobile overflow',await m.evaluate(()=>document.documentElement.scrollWidth));
const d=await b.newPage({viewport:{width:1440,height:900},colorScheme:'dark'});await d.goto(URL);await d.waitForTimeout(1200);await d.screenshot({path:OUT+'5-dark.png'});
await b.close()})();
// Byggeinstruks til AI
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);console.log('intro åben første gang',await p.isVisible('.intro'));await p.click('.intro summary');await p.waitForTimeout(200);await p.screenshot({path:path.join(__dirname,'out','8-intro.png')});console.log('læs mere åben',await p.isVisible('.intro details[open] .ftab'));await p.click('[data-act=aiOpen]');await p.waitForTimeout(300);
const t=await p.inputValue('#aiTxt');console.log('ai prompt ok',/## Struktur og rækkefølge/.test(t)&&/### Dag 1/.test(t)&&/\*\*Quiz\*\*/.test(t)&&/```json/.test(t),'længde',t.length,'fejl',errs);
await p.screenshot({path:path.join(__dirname,'out','6-ai.png')});await b.close()})();
// Palet: træk og slip, egne typer
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
await p.click('.pgh[data-id=r]');await p.click('.pgh[data-id=c]');
const dragTo=async(sel,x,y)=>{if(x<0)return;const h=await p.$(sel);await h.scrollIntoViewIfNeeded();const bb=await h.boundingBox();await p.mouse.move(bb.x+20,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+60,bb.y+20,{steps:4});await p.mouse.move(x,y,{steps:12});await p.mouse.up();await p.waitForTimeout(250)};
const st=()=>p.evaluate(()=>{const q=__plan.P();let el=0,ue=0,em=0;q.dage.forEach(d=>d.emner.forEach(m=>{em++;el+=m.elementer.length;m.underemner.forEach(u=>{ue++;el+=u.elementer.length})}));return {dage:q.dage.length,emner:em,ue,rows:el}});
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
const lastDayEmner=await p.evaluate(()=>__plan.P().dage[__plan.P().dage.length-1].emner.length);
console.log('palet',JSON.stringify([s0,s1,s2,s3,s4]),'emner i sidste dag',lastDayEmner);
await p.click('[data-act=aiOpen]');const t=await p.inputValue('#aiTxt');console.log('egen type i AI',/Rollespil\*\* \(egen type, rombe\): Et rollespil/.test(t));await p.click('[data-x=close]');
await p.click('[data-act=fit]');await p.waitForTimeout(200);await p.screenshot({path:path.join(__dirname,'out','7-palet.png')});console.log('palet fejl',errs);await b.close()})();
