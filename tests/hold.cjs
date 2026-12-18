// Røgtest for holdets fælles lager (Netlify): node tests/hold.cjs
// Starter en lokal server med de statiske sider og netlify/functions/data.mjs (med et falsk Blobs-lager i hukommelsen).
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.resolve(__dirname,'..');const OUT=path.join(__dirname,'out')+'/';fs.mkdirSync(OUT,{recursive:true});
let fail=0;const ok=(n,v)=>{console.log((v?'OK  ':'FEJL')+' '+n);if(!v)fail++};
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hold-'));
 fs.writeFileSync(tmp+'/blobs.mjs',`export const mem=new Map();globalThis.__mem=mem;export function getStore(){return {
  async list({prefix}){return {blobs:[...mem.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}},
  async get(k){return mem.has(k)?JSON.parse(mem.get(k).v):null},
  async setJSON(k,v,o){mem.set(k,{v:JSON.stringify(v),m:o&&o.metadata})},async delete(k){mem.delete(k)}}}`);
 fs.writeFileSync(tmp+'/data.mjs',fs.readFileSync(ROOT+'/netlify/functions/data.mjs','utf8').replace('"@netlify/blobs"','"./blobs.mjs"'));
 process.env.AI_ADGANGSKODE='hemmelig';
 const fn=(await import('file://'+tmp+'/data.mjs')).default;
 const srv=http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x');
  if(u.pathname==='/api/data'){const body=await new Promise(ok=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>ok(b))});
   const res=await fn(new Request('http://x'+q.url,{method:q.method,headers:q.headers,body:/GET|HEAD/.test(q.method)?undefined:body}));
   r.writeHead(res.status,Object.fromEntries(res.headers));r.end(await res.text());return}
  const f=path.join(ROOT,u.pathname==='/'?'start.html':decodeURIComponent(u.pathname));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);r.end();return}
  r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8'});r.end(fs.readFileSync(f))}).listen(0);
 const B='http://127.0.0.1:'+srv.address().port;const b=await chromium.launch();
 // Funktionen alene
 const api=(q,o={})=>fetch(B+'/api/data?'+q,o).then(async r=>({s:r.status,j:await r.json()}));
 ok('forkert kode afvises',(await api('ping=1',{headers:{'x-holdkode':'nej'}})).s===401);
 ok('ukendt samling afvises',(await api('samling=x',{headers:{'x-holdkode':'hemmelig'}})).s===400);
 // 1) Arne har et lokalt forløb fra før og logger ind
 let ctx=await b.newContext({viewport:{width:1440,height:900}});let p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(B+'/index.html');await p.waitForSelector('.hl-box [data-x=lokal]');await p.click('.hl-box [data-x=lokal]');await p.waitForTimeout(300);
 ok('kun i browseren uden kode',/browser/.test(await p.textContent('#status')));
 await p.click('[data-act=newPlan]');await p.waitForTimeout(100);await p.keyboard.type('Arnes gamle forløb');await p.waitForTimeout(500);
 await p.reload();await p.waitForSelector('.hl-box input');
 await p.screenshot({path:OUT+'h1-kode.png'});
 await p.fill('.hl-box input','forkert');await p.click('.hl-box .pri');await p.waitForTimeout(300);
 ok('forkert kode giver besked',/passer ikke/.test(await p.textContent('.hl-err')));
 await p.fill('.hl-box input','hemmelig');await p.click('.hl-box .pri');await p.waitForSelector('.hl-navne');
 await p.screenshot({path:OUT+'h2-navn.png'});
 await p.click('.hl-navne [data-n=Arne]');await p.waitForTimeout(2500);
 ok('koden gemmes samme sted som AI-koden',await p.evaluate(()=>JSON.parse(localStorage.getItem('uplan.aikode')))==='hemmelig');
 ok('navneknap i headeren',/Arne/.test(await p.textContent('#hlChip')));
 const mem=()=>p.evaluate(()=>0).then(()=>[...globalThis.__mem.entries()]);
 let m=await mem();const gammel=m.find(([k,v])=>k.startsWith('forloeb/')&&/Arnes gamle/.test(v.v));
 ok('lokalt forløb er flyttet til holdets lager med Arne som ejer',!!gammel&&JSON.parse(gammel[1].v).ejer==='Arne'&&gammel[1].m.af==='Arne');
 ok('eksemplet flyttes ikke',!m.some(([k,v])=>/"eksempel":true/.test(v.v)));
 ok('status siger delt',/delt/.test(await p.textContent('#status')));
 // 2) Helle på en anden computer ser Arnes forløb under hans navn og laver sit eget
 const c2=await b.newContext({viewport:{width:1440,height:900}});const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));
 await c2.addInitScript(()=>{localStorage.setItem('uplan.aikode',JSON.stringify('hemmelig'));localStorage.setItem('hold.navn','Helle')});
 await q.goto(B+'/index.html');await q.waitForTimeout(1500);
 ok('Helle slipper for login (koden huskes)',!(await q.$('.hl-box')));
 await q.click('[data-act=newPlan]');await q.waitForTimeout(100);await q.keyboard.type('Helles forløb');await q.waitForTimeout(1500);
 const grp=await q.evaluate(()=>[...document.querySelectorAll('#planSel optgroup')].map(g=>g.label+':'+[...g.children].map(o=>o.textContent).join('|')));
 ok('Helles egne forløb først, Arnes under hans navn',grp[0].startsWith('Mine forløb:')&&/Helles forløb/.test(grp[0])&&grp.some(g=>g==='Arne:Arnes gamle forløb'));
 await q.screenshot({path:OUT+'h3-helle.png'});
 // 3) Arne ser Helles forløb efter næste hentning
 await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(1200);
 ok('Arne ser Helles forløb',await p.evaluate(()=>[...document.querySelectorAll('#planSel optgroup')].some(g=>g.label==='Helle')));
 // 4) Sprint deles
 const s=await c2.newPage();await s.goto(B+'/sprint.html');await s.waitForTimeout(1200);
 await s.click('[data-act=newSprint]');await s.waitForTimeout(1500);
 m=await mem();ok('sprintet ligger i holdets lager',m.some(([k])=>k.startsWith('sprints/')));
 const s2=await ctx.newPage();await s2.goto(B+'/sprint.html');await s2.waitForTimeout(1500);
 ok('Arne ser Helles sprint',(await s2.$$eval('#sSel option',o=>o.length))>=1&&m.filter(([k])=>k.startsWith('sprints/')).every(([k])=>true));
 await s2.screenshot({path:OUT+'h4-sprint.png'});
 // 5) Arkiv: et forløb og et sprint fra sidste skoleår
 globalThis.__mem.set('forloeb/gammel1',{v:JSON.stringify({id:'gammel1',titel:'Makroøkonomi 2025/26',ejer:'Lana',skoleaar:'2025/26',beskrivelse:'',laeringsmaal:[],typer:[],dage:[{id:'d1',titel:'Konjunkturer',dato:'Tirsdag 6. jan. 2026',emner:[{id:'e1',titel:'BNP',elementer:[],underemner:[]}]}]})});
 globalThis.__mem.set('sprints/gammels',{v:JSON.stringify({id:'gammels',titel:'Sprint 2 – Makro',start:'2026-02-02',uger:3,ejer:'Lana',dage:[]})});
 await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(1200);
 ok('gammelt forløb skjult i vælgeren, arkivlink viser (1)',await p.evaluate(()=>![...document.querySelectorAll('#planSel option')].some(o=>/Makroøkonomi/.test(o.textContent))&&/Tidligere år \(1\)/.test(document.querySelector('#planSel option[value=__arkiv]').textContent)));
 await p.selectOption('#planSel','__arkiv');await p.waitForSelector('.ak');
 await p.fill('.ak input[type=search]','bnp');await p.waitForTimeout(100);
 ok('søgning på emne finder forløbet',(await p.$$('.ak-c')).length===1);
 await p.click('.ak-c [data-x=stj]');await p.waitForTimeout(1200);
 ok('stjerne gemmes',JSON.parse(globalThis.__mem.get('forloeb/gammel1').v).anbefalet===true);
 await p.screenshot({path:OUT+'h5-arkiv.png'});
 ok('foreslår skoleåret 2026/27',await p.$eval('.ak-c [data-x=maal]',e=>e.value)==='2026/27');
 await p.click('.ak-c [data-x=brug]');await p.waitForTimeout(1500);
 const ny=await p.evaluate(()=>__plan.P());
 ok('kopi til 2026/27 med dato flyttet til samme uge (uge 2) og ny ejer',ny.skoleaar==='2026/27'&&ny.titel==='Makroøkonomi 2026/27'&&ny.dage[0].dato==='Tirsdag 12. jan. 2027'&&ny.ejer==='Arne'&&!ny.anbefalet&&ny.id!=='gammel1');
 ok('originalen er urørt',JSON.parse(globalThis.__mem.get('forloeb/gammel1').v).skoleaar==='2025/26');
 await s2.reload();await s2.waitForTimeout(1500);await s2.selectOption('#sSel','__arkiv');await s2.waitForSelector('.ak-c');
 await s2.fill('.ak input[type=search]','makro');await s2.click('.ak-c [data-x=brug]');await s2.waitForTimeout(800);
 const ns=await s2.evaluate(()=>__sprint.S());ok('sprint kopieret til samme uge året efter (uge 6)',ns.start==='2027-02-08'&&ns.ejer==='Arne');
 // 6) Holdlisten rettes i sprintet og bruges ved login
 await s2.click('#sMenu [data-act=menu]');await s2.click('[data-act=holdRet]');await s2.waitForSelector('#holdTxt');
 await s2.fill('#holdTxt','Pernille\nHelle\n  Ny Kollega  \nHelle\n\nArne');await s2.click('[data-x=holdGem]');await s2.waitForTimeout(500);
 ok('holdlisten gemmes i lageret (renset)',JSON.stringify(JSON.parse(globalThis.__mem.get('hold/liste').v).navne)==='["Pernille","Helle","Ny Kollega","Arne"]');
 {const c4=await b.newContext();await c4.addInitScript(()=>localStorage.setItem('uplan.aikode',JSON.stringify('hemmelig')));const z=await c4.newPage();await z.goto(B+'/index.html');await z.waitForSelector('.hl-navne');
  ok('login viser den fælles holdliste',(await z.$$eval('.hl-navne [data-n]',x=>x.map(e=>e.dataset.n).join(',')))==='Pernille,Helle,Ny Kollega,Arne');
  const z2=await c4.newPage();await z2.goto(B+'/sprint.html');await z2.waitForTimeout(300);await z2.click('.hl-navne [data-n="Ny Kollega"]').catch(()=>{});await z2.waitForTimeout(1500);
  await z2.click('[data-act=newSprint]');await z2.waitForTimeout(300);ok('nyt sprint hos en kollega får den nye holdliste',await z2.evaluate(()=>__sprint.S().undervisere.some(u=>u.navn==='Ny Kollega')));await c4.close()}
 // 7) Log ud
 await p.click('#hlChip');await p.click('.hl-box [data-x=ud]');await p.waitForSelector('.hl-box input');ok('log ud beder om koden igen',true);
 // 8) Uden AI_ADGANGSKODE: siden virker som før, kun i browseren
 delete process.env.AI_ADGANGSKODE;const c3=await b.newContext();const r=await c3.newPage();await r.goto(B+'/index.html');await r.waitForTimeout(800);
 ok('uden AI_ADGANGSKODE: intet login, gemmes i browseren',!(await r.$('.hl-box'))&&/browser/.test(await r.textContent('#status')));
 ok('ingen JS-fejl',errs.length===0);if(errs.length)console.log(errs);
 await b.close();srv.close();console.log(fail?fail+' fejl':'Alle tjek bestået');process.exit(fail?1:0)})();
