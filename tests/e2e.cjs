const {chromium}=require('playwright');
// Røgtest: node tests/e2e.cjs (kræver Playwright med Chromium). Skærmbilleder lægges i tests/out/.
const path=require('path'),fs=require('fs');
const URL='file://'+path.resolve(__dirname,'../index.html');
const OUT=path.join(__dirname,'out')+'/';fs.mkdirSync(OUT,{recursive:true});
const MOCK=`(()=>{const store={};const subs=[];
function snapAll(){return {metadata:{fromCache:false},docs:Object.entries(store).filter(([k])=>k.startsWith('forloeb/')).map(([k,v])=>({id:k.split('/')[1],exists:true,data:()=>v,metadata:{}}))}}
const db={collection(c){return {doc(id){const k=c+'/'+id;return {set:async v=>{store[k]=JSON.parse(JSON.stringify(v));window.__writes=(window.__writes||0)+1;setTimeout(()=>subs.forEach(f=>f(snapAll())),10)},get:async()=>({exists:!!store[k],data:()=>store[k]}),delete:async()=>{delete store[k];subs.forEach(f=>f(snapAll()))}}},onSnapshot(f){subs.push(f);setTimeout(()=>f(snapAll()),50);return()=>{}}}}};
window.__store=store;
const sample=async()=>({text:''});sample.json=async(p)=>{window.__prompt=p;if(/formålet med én undervisningsdag/.test(p))return {formaal:'AI-formål: I dag bidrager vi til S1.'};return [{tekst:'Kan anvende kreative metoder',kilde:'Færdigheder'},{tekst:'Kan vurdere idéer',kilde:'Færdigheder'}]};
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
// Problemfelt i grundlaget (studieordning og læringsmål er fjernet)
await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(100);
console.log('ingen studieordning/læringsmål i skuffen',!/Studieordning|Læringsmål|læringsmål/.test(await p.textContent('#drawer')),'ingen fil-upload',!(await p.$('#fileIn')));
await p.fill('#drawer [data-pf=pf_tekst]','Hvordan virker markedet?');await p.click('[data-act=addSpm]');await p.waitForTimeout(100);await p.keyboard.type('Hvad er efterspørgsel?');
await p.click('[data-act=pasteSpm]');await p.fill('#spmTxt','Underspørgsmål:\n1. Hvad er udbud\n   og hvorfor svinger det?\n2) Hvordan dannes prisen?');await p.waitForTimeout(100);
console.log('fundne underspørgsmål',await p.textContent('#spmPrev'));await p.click('[data-x=spmPaste]');await p.waitForTimeout(150);
await p.fill('#drawer [data-pf=pf_leverance]','En kort analyse');
await p.click('#drawer .spm input[type=checkbox] >> nth=2');await p.click('#drawer .spm input[type=checkbox] >> nth=0');await p.waitForTimeout(100);
console.log('problemfelt',JSON.stringify(await p.evaluate(()=>{const q=__plan.P();return {pf:q.problemfelt.tekst,spm:q.problemfelt.spm.map(x=>x.tekst),valgt:q.spmValgt.map(i=>q.problemfelt.spm.findIndex(x=>x.id===i)+1),lev:q.problemfelt.leverance}})));
// vælg første element på tavlen
await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(100);console.log('skuffe lukket',await p.isHidden('#drawer'));
await p.click('[data-act=fit]');await p.waitForTimeout(300);
console.log('S1 og S3 på tavlen',await p.evaluate(()=>{const t=[...document.querySelectorAll('#sv text')].map(x=>x.textContent);return t.includes('S1')&&t.includes('S3')&&!t.includes('S2')&&t.includes('Leverance')}));
await p.click('#sv .el');await p.waitForTimeout(150);console.log('valgt på tavlen',(await M()).sel);
console.log('titel i overskriften',await p.isVisible('.insp .ih input[data-f=titel]'),'ingen sti',!/Dag \d/.test(await p.textContent('#insp')));
// dagens formål med AI (mock)
await p.click('#sv .dh');await p.waitForTimeout(150);await p.click('.insp [data-act=formaal]');await p.waitForTimeout(300);
console.log('formål med AI',await p.evaluate(()=>__plan.P().dage[0].formaal)==='AI-formål: I dag bidrager vi til S1.','prompt har problemfelt og dagens indhold',/PROBLEMFELT: Hvordan virker markedet\?/.test(await p.evaluate(()=>window.__prompt))&&/Hvordan dannes prisen\?/.test(await p.evaluate(()=>window.__prompt))&&/Element oplaeg/.test(await p.evaluate(()=>window.__prompt))&&!/Hvad er udbud og hvorfor/.test(await p.evaluate(()=>window.__prompt)));
await p.click('[data-act=undo]');await p.waitForTimeout(100);console.log('formål fortrudt',await p.evaluate(()=>__plan.P().dage[0].formaal)==='');
await p.click('#sv .el');
// emne vælges fra tavlen
await p.click('#sv .emh');await p.waitForTimeout(150);console.log('emne valgt',(await M()).sel,await p.inputValue('.insp [data-f=titel]'));
await p.click('#sv .el');await p.waitForTimeout(150);
await p.screenshot({path:OUT+'2-test.png'});
// træk element på tavlen til anden dag
const cnt=()=>p.evaluate(()=>__plan.P().dage[0].emner.find(m=>m.underemner.length).underemner[0].elementer.length);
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
// Didaktisk vurdering: hurtigtjek uden Claude og vurdering med Claude (mock)
(async()=>{const {chromium}=require('playwright');const path=require('path');const OUTD=path.join(__dirname,'out')+'/';const b=await chromium.launch();
const n=p=>p.evaluate(()=>{let c=0;const q=__plan.P();q.dage.forEach(d=>d.emner.forEach(m=>{c+=m.elementer.length;m.underemner.forEach(u=>c+=u.elementer.length)}));return c});
// 1) uden Claude
{const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
 await p.click('header [data-act=aiReview]');await p.waitForTimeout(300);
 const st=await p.evaluate(()=>__plan.air().res.kriterier.map(k=>k.id+':'+k.status).join(' '));console.log('hurtigtjek',st,'lokal',await p.evaluate(()=>__plan.air().lokal));
 console.log('trafiklys',await p.$$eval('#drawer .krow .tl',x=>x.length),'mærker på tavlen',await p.$$eval('#sv .aib',x=>x.length),'prikker i baren',await p.$$eval('#bar .dots i',x=>x.length));
 const n0=await n(p);await p.click('#drawer .fs [data-id="r|0|ok"]');await p.waitForTimeout(300);const n1=await n(p);await p.click('#drawer .fs [data-id="r|0|undo"]');await p.waitForTimeout(300);console.log('godkend/fortryd lokalt',n0,n1,await n(p));
 console.log('fejl uden claude',errs);await p.close()}
// 2) med Claude (mock)
const REV={samlet:'Et velstruktureret forløb med god variation.',kriterier:[{id:'alignment',status:'gul',tekst:'L3 vises kun i leverancen.'},{id:'variation',status:'groen',tekst:'God veksling.'},{id:'progression',status:'groen',tekst:'Fra forstå til anvende.'},{id:'feedback',status:'roed',tekst:'Udbud mangler opsamling.'},{id:'tid',status:'gul',tekst:'Gruppearbejdet er stramt.'}],
 alignment:[{spm:'S1',traener:['E1','E3','E4'],viser:['E4'],status:'groen',tekst:'Godt dækket.'},{spm:'S2',traener:['E8'],viser:['E9'],status:'groen',tekst:''},{spm:'S3',traener:['E11'],viser:['E15','E99'],status:'gul',tekst:'Mangler formativ feedback.'}],
 niveauer:[{ref:'D1',niveau:'Forstå'},{ref:'D2',niveau:'Anvende'}],
 kommentarer:[{ref:'E2',kriterium:'variation',status:'gul',tekst:'25 min formidling i træk.'},{ref:'M2',kriterium:'feedback',status:'roed',tekst:'Ingen opsamling.'},{ref:'E11',kriterium:'tid',status:'gul',tekst:'40 min er stramt.'},{ref:'E77',kriterium:'tid',status:'gul',tekst:'findes ikke'}],
 forslag:[{tekst:'Indsæt refleksion efter kurven',begrundelse:'Bryder formidlingen.',kriterium:'variation',handlinger:[{op:'indsaet',efter:'E2',type:'refleksion',titel:'Hvad flytter kurven?',min:5}]},
  {tekst:'Giv opgaven mere tid',kriterium:'tid',handlinger:[{op:'ret',ref:'E8',min:35}]},
  {tekst:'Ugyldigt',handlinger:[{op:'slet',ref:'E99'}]},
  {tekst:'Afslut Udbud med opsamling',kriterium:'feedback',handlinger:[{op:'indsaet',i:'M2',position:'slut',type:'opsamling',titel:'Opsamling på udbud',min:5},{op:'flyt',ref:'E13',i:'M5',position:'start'}]}]};
const MOCK2=`window.__prompts=[];const s=async()=>({text:''});s.json=async(p,o)=>{window.__prompts.push({p,o});await new Promise(r=>setTimeout(r,200));if(/didaktisk vurdering/.test(p))return ${JSON.stringify(REV)};if(/råd om ét sted/.test(p))return {svar:'Oplægget er fint, men kort det ned.',forslag:[{tekst:'Kort oplægget ned',handlinger:[{op:'ret',ref:'E1',min:10}]}]};return []};window.claude={use:async n=>n==='sample'?s:null}`;
{const ctx=await b.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(MOCK2);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
 await p.click('header [data-act=aiReview]');await p.waitForTimeout(80);console.log('venter',await p.isVisible('#drawer .vbusy'));await p.waitForTimeout(500);
 const pr=await p.evaluate(()=>window.__prompts[0]);console.log('prompt',/E15 \[Opsamling og leverance \/ Leverance\]/.test(pr.p)&&/S3: Hvordan dannes prisen/.test(pr.p)&&!/S4:/.test(pr.p)&&/tid til rådighed 3 t/.test(pr.p)&&/E2: 25 min formidling|Markering \(variation\) ved E2/.test(pr.p),'tier',pr.o.modelTier);
 console.log('scorekort',await p.$$eval('#drawer .krow .tl',x=>x.map(t=>t.className.replace('tl s-','')).join(' ')));
 console.log('mærker',await p.$$eval('#sv .aib',x=>x.length),'godkend-knapper',await p.$$eval('#drawer [data-id$="|ok"]',x=>x.map(b=>b.dataset.id).join(',')));
 await p.screenshot({path:OUTD+'9-vurdering.png'});
 const n0=await n(p);await p.click('#drawer [data-id="r|0|ok"]');await p.waitForTimeout(300);
 const after=await p.evaluate(()=>{const u=__plan.P().dage[0].emner[0].underemner[0].elementer;return u.map(e=>e.type).join(',')});console.log('indsat efter E2',n0,'->',await n(p),after,'valgt',await p.evaluate(()=>__plan.kind(__plan.sel())));
 await p.click('#drawer [data-id="r|3|ok"]');await p.waitForTimeout(300);
 console.log('udbud slutter med',await p.evaluate(()=>{const m=__plan.P().dage[0].emner[1].elementer;return m[m.length-1].titel}),'aflevering starter med',await p.evaluate(()=>__plan.P().dage[1].emner[1].elementer[0].type));
 await p.click('header [data-act=undo]');await p.waitForTimeout(200);console.log('fortryd i toppen',await p.evaluate(()=>__plan.P().dage[1].emner[1].elementer[0].type));
 await p.click('#drawer [data-id="r|0|undo"]');await p.waitForTimeout(300);console.log('fortryd forslag',await n(p));
 await p.click('#drawer [data-id="r|1|no"]');await p.waitForTimeout(100);console.log('afvist',await p.isVisible('#drawer [data-id="r|1|reopen"]'));
 // klik på kommentar -> elementet vælges og kortet viser kommentaren
 await p.click('#drawer .kom .aref');await p.waitForTimeout(300);console.log('fokus',await p.evaluate(()=>__plan.kind(__plan.sel())),'drawer lukket',await p.isHidden('#drawer'),'kommentar i kort',await p.isVisible('#insp .aisec .kom'));
 await p.screenshot({path:OUTD+'10-kommentar.png'});
 // spørg AI om et element
 await p.click('#sv .el');await p.waitForTimeout(200);await p.fill('#askQ','Er det for langt?');await p.click('#insp [data-act=aiAsk]');await p.waitForTimeout(500);
 const ap=await p.evaluate(()=>window.__prompts[window.__prompts.length-1].p);console.log('spørg prompt',/<-- DETTE/.test(ap)&&/Er det for langt\?/.test(ap),'svar',await p.textContent('#insp .svar'));
 await p.click('#insp [data-id$="|0|ok"]');await p.waitForTimeout(300);console.log('elementets minutter',await p.evaluate(()=>__plan.P().dage[0].emner[0].underemner[0].elementer[0].min));
 await p.screenshot({path:OUTD+'11-spoerg.png'});
 await p.click('#bar [data-id=vurdering]');await p.waitForTimeout(100);await p.click('#drawer input[data-act=aiShow]');await p.waitForTimeout(200);console.log('mærker skjult',await p.$$eval('#sv .aib',x=>x.length));
 await p.reload();await p.waitForTimeout(900);console.log('vurdering efter genindlæsning',!!(await p.evaluate(()=>__plan.air())));
 console.log('fejl med claude',errs);await ctx.close()}
await b.close()})();

// Blokke, foldning og Moodle-agenda
(async()=>{const {chromium}=require('playwright');const path=require('path');const OUTD=path.join(__dirname,'out')+'/';const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
await p.click('[data-act=newPlan]');await p.waitForTimeout(150);await p.keyboard.type('Blokforløb');
const em=()=>p.evaluate(()=>__plan.P().dage.map(d=>d.emner.map(m=>m.titel+' '+m.fra+'-'+m.til).join(' | ')));
console.log('nyt forløb har 3 blokke',JSON.stringify(await em()));
await p.click('#bar [data-id=forloeb]');await p.click('.pi[data-kind=dag]');await p.waitForTimeout(150);await p.keyboard.type('Dag to');
const e2=await em();console.log('ny dag har 3 blokke',e2.length===2&&e2[1].split(' | ').length===3);
// tid på tavlen
console.log('tider på tavlen',await p.$$eval('#sv .emtid',t=>t.map(x=>x.textContent).join(',')));
// elementer i blok 1 og 3
await p.click('#sv .emh');await p.waitForTimeout(100);
await p.click('.pgh[data-id=f]');await p.click('.pgh[data-id=a]');
await p.click('.pi[data-type=oplaeg]');await p.waitForTimeout(80);await p.keyboard.type('Hvad er efterspørgsel?');await p.fill('.insp [data-f=min]','20');
await p.click('.pi[data-type=oevelse]');await p.waitForTimeout(80);await p.keyboard.type('Fem eksempler & <kurver>');
// dagens formål og Moodle-kode
await p.click('#sv .dh');await p.waitForTimeout(100);await p.fill('.insp [data-f=formaal]','Formålet er at forstå efterspørgsel.');
await p.click('.insp [data-act=moodle]');await p.waitForTimeout(200);
console.log('moodle-dialog',await p.isVisible('#dlg .mprev'),'rækker',await p.$$eval('#dlg .mprev tr',r=>r.map(x=>x.innerText.replace(/\s+/g,' ').trim()).join(' / ')));
await p.click('[data-mx=begge]');await p.waitForTimeout(200);const clip=await p.evaluate(()=>navigator.clipboard.readText());
console.log('kopieret',/Formål<\/div>/.test(clip)&&/Agenda<\/div>/.test(clip)&&/#A6192E/.test(clip)&&/Oplæg: Hvad er efterspørgsel\? \(20 min\)/.test(clip)&&/&amp; &lt;kurver&gt;/.test(clip)&&/10\.00 – 10\.15/.test(clip)&&/Frokost/.test(clip),await p.textContent('#mSt'));
await p.screenshot({path:OUTD+'12-moodle.png'});await p.click('#dlg [data-x=close]');
// fold en dag og grundlag
await p.click('#bar [data-id=forloeb]');await p.fill('#drawer [data-pf=pf_tekst]','Hvad er noget?');await p.click('#bar [data-id=forloeb]');await p.waitForTimeout(200);
const w0=await p.evaluate(()=>__plan.lay().w);
await p.click('#sv .fold[data-fold^="G:"]');await p.waitForTimeout(200);
const d1=await p.evaluate(()=>__plan.P().dage[0].id);await p.click(`#sv .fold[data-fold="${d1}"]`);await p.waitForTimeout(200);
const w1=await p.evaluate(()=>__plan.lay().w);console.log('foldet smallere',w0,'->',w1,'elementer skjult',await p.$$eval('#sv .el',x=>x.length)===0);
await p.click('[data-act=fit]');await p.waitForTimeout(200);await p.screenshot({path:OUTD+'13-foldet.png'});
await p.reload();await p.waitForTimeout(900);console.log('foldning huskes',await p.$$eval('#sv .fold rect[width="76"]',x=>x.length));
await p.click('#bar [data-act=foldAll]');await p.waitForTimeout(200);console.log('fold alle',await p.$$eval('#sv .fold rect[width="76"]',x=>x.length));
await p.click('#bar [data-act=foldAll]');await p.waitForTimeout(200);console.log('fold alle ud',await p.$$eval('#sv .fold rect[width="76"]',x=>x.length));
await p.click(`#sv .fold[data-fold^="G:"]`);await p.waitForTimeout(200);console.log('grundlag ud',await p.$$eval('#sv .fold rect[width="76"]',x=>x.length));
console.log('blok-fejl',errs);await b.close()})();

// Netlify-udgaven: AI går gennem funktionen /.netlify/functions/ai med adgangskode; uden funktion bruges hurtigtjekket.
(async()=>{const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const b=await chromium.launch();const OUTN=path.join(__dirname,'out')+'/';
const HTML=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const REV={samlet:'Et godt forløb.',kriterier:['alignment','variation','progression','feedback','tid'].map(id=>({id,status:'gul',tekst:'Kan forbedres.'})),alignment:[],niveauer:[],kommentarer:[{ref:'E1',kriterium:'variation',status:'gul',tekst:'Bryd oplægget op.'}],forslag:[]};
async function side(fn){const ctx=await b.newContext({viewport:{width:1440,height:900}});const log=[];
 await ctx.route('http://emneindhold.test/**',async r=>{const u=new globalThis.URL(r.request().url());
  if(u.pathname==='/'||u.pathname==='/index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:HTML});
  if(u.pathname==='/.netlify/functions/ai'){const res=fn(r.request());log.push({m:r.request().method(),h:r.request().headers(),b:r.request().postData()});return r.fulfill({status:res.status||200,contentType:'application/json',body:JSON.stringify(res.body)})}
  const fil=path.resolve(__dirname,'..'+decodeURIComponent(u.pathname));if(/\.(js|css)$/.test(fil)&&fs.existsSync(fil))return r.fulfill({contentType:fil.endsWith('.js')?'text/javascript':'text/css',body:fs.readFileSync(fil,'utf8')});
  return r.fulfill({status:404,body:''})});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://emneindhold.test/');await p.waitForTimeout(900);return {ctx,p,log,errs}}
// 1) funktionen er sat op
{const {ctx,p,log,errs}=await side(q=>{if(q.method()==='GET')return {body:{klar:true}};if(q.headers()['x-adgangskode']!=='hemmelig')return {status:401,body:{fejl:'adgang'}};
  const pr=JSON.parse(q.postData()).prompt;if(/didaktisk vurdering/.test(pr))return {body:{data:REV}};return {body:{data:{svar:'Kort det ned til 15 minutter.',forslag:[]}}}});
 await p.click('header [data-act=aiReview]');await p.waitForTimeout(200);console.log('netlify: beder om adgangskode',await p.isVisible('#kodeDlg'));
 await p.fill('#kodeIn','forkert');await p.click('#kodeDlg [data-x=ok]');await p.waitForTimeout(300);
 console.log('netlify: forkert kode giver ny dialog',await p.isVisible('#kodeDlg'),await p.textContent('#kodeDlg p b'));
 await p.screenshot({path:OUTN+'12-adgangskode.png'});
 await p.fill('#kodeIn','hemmelig');await p.keyboard.press('Enter');await p.waitForTimeout(500);
 const post=log.filter(x=>x.m==='POST').pop();console.log('netlify: niveau',JSON.parse(post.b).niveau,'scorekort',await p.$$eval('#drawer .krow',x=>x.length),'af Claude',/af Claude/.test(await p.textContent('#drawer')));
 await p.reload();await p.waitForTimeout(900);await p.click('#sv .el');await p.waitForTimeout(200);await p.click('#insp [data-act=aiAsk]');await p.waitForTimeout(500);
 console.log('netlify: kode huskes',await p.isHidden('#kodeDlg'),'svar',await p.textContent('#insp .svar'));
 console.log('netlify: nøgle aldrig i browseren',!log.some(x=>/sk-ant|x-api-key/i.test(JSON.stringify(x))));
 console.log('fejl netlify',errs);await ctx.close()}
// 2) funktionen findes, men nøgle/adgangskode mangler -> hurtigtjek
{const {ctx,p,errs}=await side(q=>q.method()==='GET'?{body:{klar:false}}:{status:503,body:{fejl:'ikke_sat_op'}});
 await p.click('header [data-act=aiReview]');await p.waitForTimeout(400);console.log('ikke sat op: hurtigtjek',/hurtigtjek uden Claude/.test(await p.textContent('#drawer')),'ingen dialog',await p.isHidden('#kodeDlg'));
 console.log('fejl ikke sat op',errs);await ctx.close()}
await b.close()})();

// Spil under Aktivitet
(async()=>{const {chromium}=require('playwright');const path=require('path');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(900);
if(!await p.$('.pgb .pi[data-type=oevelse]')){await p.click('.pgh[data-id=a]');await p.waitForTimeout(200)}
const pi=await p.$('.pi[data-type=spil]');console.log('spil i palet',!!pi,'tekst',pi?(await pi.innerText()).trim():'');
const el=await p.$$('#sv .el');const eb=await el[0].boundingBox();const h=pi;await h.scrollIntoViewIfNeeded();const bb=await h.boundingBox();
await p.mouse.move(bb.x+20,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+60,bb.y+20,{steps:4});await p.mouse.move(eb.x+eb.width/2,eb.y+eb.height+2,{steps:12});await p.mouse.up();await p.waitForTimeout(250);
const har=await p.evaluate(()=>{let f=false;__plan.P().dage.forEach(d=>d.emner.forEach(m=>{[...m.elementer,...m.underemner.flatMap(u=>u.elementer)].forEach(e=>{if(e.type==='spil')f=true})}));return f});
await p.click('[data-act=aiOpen]');const t=await p.inputValue('#aiTxt');
console.log('spil på tavlen',har,'spil i AI-instruks',/\*\*Spil\*\*/.test(t)&&/interaktivt spil/.test(t),'fejl',errs);await b.close()})();
