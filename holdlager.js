/* Holdets fælles lager på Netlify.
   Siderne bruger den samme db-form som artifacten på claude.ai (collection/doc/set/get/delete/onSnapshot),
   så resten af koden er uændret. På Netlify går den til funktionen /api/data, som kræver holdets fælles kode.
   Man logger ind med koden og vælger sit navn. Navnet bruges til "Mine forløb" og gemmes som ejer.
   Åbnes siden som fil eller i artifacten, bruges lageret ikke (window.holdLager.db() giver null). */
(function(){
'use strict';
/* Koden er den samme som AI-vurderingens (AI_ADGANGSKODE) og gemmes samme sted (uplan.aikode, JSON), så den kun skrives én gang. */
const API='/api/data',KK='uplan.aikode',KN='hold.navn',POLL=12000;
let HOLD=['Pernille','Helle','Karen Marie','Lana','Arne','Vash','Mariann','Rasmus','Laurids','Alan','Torben'];
const LS={get(k){try{const v=localStorage.getItem(k);if(!v)return '';try{const j=JSON.parse(v);return typeof j==='string'?j:v}catch(e){return v}}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let kode=LS.get(KK),navn=LS.get(KN),aktiv=false;
const hdr=()=>({'x-holdkode':kode,'x-navn':encodeURIComponent(navn)});

async function kald(q,opt={}){
 const r=await fetch(API+'?'+q,{...opt,headers:{...hdr(),...(opt.headers||{})},cache:'no-store'});
 if(r.status===401){const e=new Error('forkert-kode');e.code='unauthenticated';e.status=401;throw e}
 if(!r.ok){const e=new Error('http '+r.status);e.status=r.status;throw e}
 return r.json();
}

/* ---------- Login: fælles kode, så navn ---------- */
const CSS=`.hl-bg{position:fixed;inset:0;z-index:9999;background:rgba(20,18,30,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Outfit,system-ui,sans-serif}
.hl-box{background:#fff;color:#1d1b26;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.25);max-width:440px;width:100%;padding:26px 26px 22px}
.hl-box h2{margin:0 0 6px;font-size:21px}.hl-box p{margin:0 0 14px;color:#5b5867;font-size:14.5px;line-height:1.45}
.hl-box input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 13px;border:1.5px solid #d9d6e2;border-radius:12px}
.hl-box input:focus{outline:none;border-color:#4f46e5}
.hl-err{color:#b8392c;font-size:13.5px;min-height:18px;margin:6px 0 4px}
.hl-act{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}
.hl-b{font:inherit;font-size:14.5px;border:0;border-radius:11px;padding:10px 16px;cursor:pointer;background:#efedf5;color:#1d1b26}
.hl-b.pri{background:#4f46e5;color:#fff}.hl-b:disabled{opacity:.6;cursor:default}
.hl-navne{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin-bottom:10px}
.hl-navne button{font:inherit;font-size:14.5px;padding:10px 8px;border-radius:12px;border:1.5px solid #e3e0ea;background:#faf9fc;cursor:pointer}
.hl-navne button:hover,.hl-navne button:focus{border-color:#4f46e5;background:#eef0ff;outline:none}
.hl-chip{white-space:nowrap}`;
function css(){if(document.getElementById('hl-css'))return;const s=document.createElement('style');s.id='hl-css';s.textContent=CSS;document.head.appendChild(s)}

function vindue(html){css();const bg=document.createElement('div');bg.className='hl-bg';bg.innerHTML=`<div class="hl-box" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(bg);return bg}

function bedOmKode(fejl){return new Promise(res=>{
 const bg=vindue(`<h2>Holdets kode</h2><p>Sprint og forløb deles med kollegerne. Skriv den fælles kode, som holdet har fået. Den samme kode bruges til AI-vurderingen.</p>
  <form><input type="password" autocomplete="current-password" aria-label="Holdets kode" placeholder="Fælles kode"><div class="hl-err">${fejl?esc(fejl):''}</div>
  <div class="hl-act"><button type="button" class="hl-b" data-x="lokal">Arbejd kun i denne browser</button><button class="hl-b pri">Fortsæt</button></div></form>`);
 const f=bg.querySelector('form'),i=bg.querySelector('input'),err=bg.querySelector('.hl-err'),knap=bg.querySelector('.pri');i.focus();
 bg.querySelector('[data-x=lokal]').onclick=()=>{bg.remove();res(false)};
 f.onsubmit=async e=>{e.preventDefault();const k=i.value.trim();if(!k){i.focus();return}
  knap.disabled=true;err.textContent='Tjekker …';const gl=kode;kode=k;
  try{await kald('ping=1');LS.set(KK,k);bg.remove();res(true)}
  catch(x){kode=gl;knap.disabled=false;err.textContent=x.status===401?'Koden passer ikke. Prøv igen.':'Kan ikke nå lageret lige nu. Prøv igen om lidt.';i.select()}};
})}

function vaelgNavn(){return new Promise(res=>{
 const bg=vindue(`<h2>Hvem er du?</h2><p>Vælg dit navn. Så står dine egne forløb øverst, og kollegerne kan se, hvem der har lavet hvad. Holdlisten rettes i sprintplanlæggeren under ⋯ › Ret holdlisten.</p>
  <div class="hl-navne">${HOLD.map(n=>`<button type="button" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
  <form><input aria-label="Andet navn" placeholder="Andet navn …" maxlength="40"><div class="hl-act"><button class="hl-b pri">Brug navnet</button></div></form>`);
 const ok=n=>{n=String(n||'').trim().slice(0,40);if(!n)return;navn=n;LS.set(KN,n);bg.remove();chip();res(n)};
 bg.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>ok(b.dataset.n));
 bg.querySelector('form').onsubmit=e=>{e.preventDefault();ok(bg.querySelector('input').value)};
 bg.querySelector('[data-n]').focus();
})}

/* Holdlisten deles i lageret (hold/liste) og rettes i sprintplanlæggeren under ⋯ › Ret holdlisten */
async function hentHold(){try{const r=await kald('samling=hold&id=liste');const l=r&&r.exists&&Array.isArray(r.data.navne)?r.data.navne.map(n=>String(n).trim()).filter(Boolean):[];if(l.length)HOLD=l}catch(e){}}

/* Lille knap i headeren: "👤 Arne", klik for at skifte navn eller logge ud */
function chip(){if(!aktiv)return;let c=document.getElementById('hlChip');const st=document.getElementById('status');
 if(!c){c=document.createElement('button');c.id='hlChip';c.type='button';c.className='hb hl-chip';
  c.onclick=()=>{const bg=vindue(`<h2>${esc(navn||'Ukendt')}</h2><p>Du er logget ind med holdets fælles kode.</p>
   <div class="hl-act"><button class="hl-b" data-x="ud">Log ud</button><button class="hl-b" data-x="luk">Luk</button><button class="hl-b pri" data-x="navn">Skift navn</button></div>`);
   bg.querySelector('[data-x=luk]').onclick=()=>bg.remove();
   bg.querySelector('[data-x=navn]').onclick=async()=>{bg.remove();await vaelgNavn();location.reload()};
   bg.querySelector('[data-x=ud]').onclick=()=>{LS.del(KK);LS.del(KN);location.reload()}};
  if(st)st.after(c);else document.body.appendChild(c)}
 c.textContent='👤 '+(navn||'Vælg navn');c.title='Logget ind som '+(navn||'?')+' · klik for at skifte';
}

/* ---------- db i samme form som artifactens ---------- */
function lavDb(){
 return {collection(samling){return {
  doc(id){const q='samling='+encodeURIComponent(samling)+'&id='+encodeURIComponent(id);return {
   set:async v=>{await kald(q,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)});prik(samling)},
   get:async()=>{const r=await kald(q);return {exists:!!r.exists,data:()=>r.data}},
   delete:async()=>{await kald(q,{method:'DELETE'});prik(samling)}}},
  onSnapshot(cb,onErr){const lyt={cb,onErr,t:0,stop:false,foer:false};(lyttere[samling]=lyttere[samling]||[]).push(lyt);hent(samling,lyt);
   return ()=>{lyt.stop=true}}
 }}};
}
const lyttere={};
async function hent(samling,lyt){if(lyt.stop)return;clearTimeout(lyt.t);
 try{const r=await kald('samling='+encodeURIComponent(samling));lyt.foer=true;
  lyt.cb({metadata:{fromCache:false},docs:r.docs.map(d=>({id:d.id,exists:true,data:()=>d.data}))})}
 catch(e){if(e.status===401){lyt.stop=true;if(lyt.onErr)lyt.onErr(e);LS.del(KK);return}
  if(!lyt.foer&&lyt.onErr){lyt.stop=true;lyt.onErr(e);return}}
 lyt.t=setTimeout(()=>hent(samling,lyt),document.hidden?POLL*5:POLL)}
const prik=s=>(lyttere[s]||[]).forEach(l=>{clearTimeout(l.t);l.t=setTimeout(()=>hent(s,l),400)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)Object.keys(lyttere).forEach(prik)});

/* Giver db, når siden ligger på Netlify og funktionen svarer. Ellers null (siden gemmer så i browseren). */
async function db(){
 if(!/^https?:$/.test(location.protocol))return null;
 let r;try{r=await fetch(API+'?ping=1',{headers:hdr(),cache:'no-store'})}catch(e){return null}
 if(r.status===404||r.status===503||!(r.headers.get('content-type')||'').includes('json'))return null;
 if(r.status===401){if(!await bedOmKode(kode?'Holdets kode er ændret. Skriv den nye.':''))return null}
 else if(!r.ok)return null;
 aktiv=true;await hentHold();if(!navn)await vaelgNavn();chip();
 return lavDb();
}

window.holdLager={db,navn:()=>navn,hold:()=>HOLD.slice()};
})();
