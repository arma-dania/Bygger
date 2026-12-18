/* Arkiv efter skoleår, fælles for sprint- og undervisningsplanlæggeren.
   Alle sprint og forløb har et skoleår (1. august til 31. juli, fx "2026/27").
   "Tidligere år" viser alt, kan søges efter fag, emne og underviser, og "Brug som udgangspunkt"
   kopierer til et nyt skoleår med datoerne flyttet til samme uge og ugedag. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RE_AAR=/^(\d{4})\/(\d{2})$/;
/* Skoleåret for en dato: fra august hører datoen til det nye skoleår */
function skoleaar(d){d=d?new Date(d):new Date();if(isNaN(d))d=new Date();const y=d.getMonth()>=7?d.getFullYear():d.getFullYear()-1;return y+'/'+String((y+1)%100).padStart(2,'0')}
const foersteAar=a=>{const m=RE_AAR.exec(a||'');return m?+m[1]:null};
const gyldig=a=>foersteAar(a)!==null;
const plus=(a,n)=>{const y=foersteAar(a)+n;return y+'/'+String((y+1)%100).padStart(2,'0')};
const nu=()=>skoleaar(new Date());

/* ISO-uge og ugedag → samme uge og ugedag et andet år */
function isoUge(d){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const wd=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-wd+3);const y=t.getUTCFullYear();const j4=new Date(Date.UTC(y,0,4));return {y,u:1+Math.round(((t-j4)/864e5-3+((j4.getUTCDay()+6)%7))/7),wd}}
function fraIsoUge(y,u,wd){const j4=new Date(Date.UTC(y,0,4));const man=new Date(j4);man.setUTCDate(4-((j4.getUTCDay()+6)%7)+(u-1)*7+wd);return new Date(man.getUTCFullYear(),man.getUTCMonth(),man.getUTCDate())}
function flytDato(d,aar){const w=isoUge(d);return fraIsoUge(w.y+aar,Math.min(w.u,52),w.wd)}

/* Flyt datoer i fri tekst, fx "Tirsdag 5. jan. 2027 · Randers", "2027-01-05" eller "5/1-2027" */
const MDR=['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'];
const MDRV=['jan.','feb.','mar.','apr.','maj','jun.','jul.','aug.','sep.','okt.','nov.','dec.'];
const DAGE=['søndag','mandag','tirsdag','onsdag','torsdag','fredag','lørdag'];
function flytTekst(txt,aar,kildeAar){if(!txt||!aar)return txt;const y0=foersteAar(kildeAar);
 const aarFor=(m,y)=>y?+y:(y0!==null?(m>=7?y0:y0+1):new Date().getFullYear());
 let s=String(txt).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(a,y,m,d)=>{const n=flytDato(new Date(+y,+m-1,+d),aar);return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')});
 s=s.replace(/((?:man|tirs|ons|tors|fre|lør|søn)dag\s+(?:d\.\s*|den\s+)?)?(\d{1,2})\.\s*(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)[a-zæøå]*\.?(\s+\d{4})?/gi,(a,dag,d,mn,y)=>{
  const m=MDR.indexOf(mn.toLowerCase());const n=flytDato(new Date(aarFor(m,y&&y.trim()),m,+d),aar);
  let ud='';if(dag){const nd=DAGE[n.getDay()];const stort=dag[0]===dag[0].toUpperCase();ud=(stort?nd[0].toUpperCase()+nd.slice(1):nd)+dag.replace(/^\S+/,'')}
  return ud+n.getDate()+'. '+MDRV[n.getMonth()]+(y?' '+n.getFullYear():'')});
 s=s.replace(/\b(\d{1,2})[\/.](\d{1,2})[-\/.](\d{4})\b/g,(a,d,m,y)=>{const n=flytDato(new Date(+y,+m-1,+d),aar);return n.getDate()+a.slice(String(d).length,String(d).length+1)+(n.getMonth()+1)+a.charAt(a.length-5)+n.getFullYear()});
 return s}

/* ---------- Vinduet "Tidligere år" ---------- */
const CSS=`.ak-bg{position:fixed;inset:0;z-index:9000;background:rgba(20,18,30,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 14px;font-family:Outfit,system-ui,sans-serif}
.ak{background:#fff;color:#1d1b26;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:min(860px,100%);max-height:92vh;display:flex;flex-direction:column}
.ak-top{padding:20px 22px 12px;border-bottom:1px solid #eeecf3}
.ak-top h2{margin:0 0 4px;font-size:21px;display:flex;align-items:center;gap:10px}.ak-top h2 .x{margin-left:auto}
.ak-top p{margin:0 0 12px;color:#5b5867;font-size:14px;line-height:1.45}
.ak-f{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ak-f input[type=search]{flex:1 1 240px;font:inherit;font-size:15px;padding:10px 12px;border:1.5px solid #d9d6e2;border-radius:12px}
.ak-f select{font:inherit;font-size:14.5px;padding:9px 10px;border:1.5px solid #d9d6e2;border-radius:12px;background:#fff}
.ak-f label{font-size:14px;display:flex;gap:6px;align-items:center;color:#3d3a48}
.ak-l{overflow:auto;padding:12px 22px 20px;display:grid;gap:10px}
.ak-c{border:1.5px solid #ebe8f1;border-radius:16px;padding:12px 14px;display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:start}
.ak-c.anb{border-color:#f3c46b;background:#fffbf1}
.ak-s{font-size:22px;line-height:1;background:none;border:0;cursor:pointer;color:#c9c5d3;padding:2px}.ak-s.on{color:#e3a21a}
.ak-t{font-weight:600;font-size:16px}.ak-m{color:#6a6776;font-size:13.5px;margin-top:2px}.ak-e{color:#4a4756;font-size:13.5px;margin-top:4px}
.ak-a{display:flex;flex-direction:column;gap:6px;align-items:stretch;min-width:190px}
.ak-a button,.ak-a select{font:inherit;font-size:14px;border-radius:11px;padding:8px 12px;cursor:pointer;border:0;background:#efedf5;color:#1d1b26}
.ak-a .pri{background:#4f46e5;color:#fff}.ak-a .rk{display:flex;gap:6px}.ak-a .rk select{flex:1;border:1.5px solid #d9d6e2;background:#fff;padding:6px 8px}
.ak-tom{color:#6a6776;padding:30px 0;text-align:center}
.ak-yr{font-size:13px;font-weight:600;color:#6a6776;text-transform:uppercase;letter-spacing:.04em;margin:8px 0 0}
.hb.ak-x,.ak-top .x{font:inherit;border:0;background:#efedf5;border-radius:10px;padding:6px 11px;cursor:pointer;font-size:14px}
@media (max-width:640px){.ak-c{grid-template-columns:auto 1fr}.ak-a{grid-column:1/-1;min-width:0}}`;
function css(){if(document.getElementById('ak-css'))return;const s=document.createElement('style');s.id='ak-css';s.textContent=CSS;document.head.appendChild(s)}

/* o = {hvad:'forløb'|'sprint', poster:()=>[{id,titel,aar,ejer,info,emner,soeg,anbefalet}], aabn(id), brug(id,maalAar), stjerne(id)} */
function vis(o){css();const bg=document.createElement('div');bg.className='ak-bg';const ent=o.hvad==='sprint'?'sprint':'forløb';
 bg.innerHTML=`<div class="ak" role="dialog" aria-modal="true" aria-label="Tidligere år"><div class="ak-top"><h2>📚 Tidligere år <button class="x" data-x="luk" aria-label="Luk">Luk</button></h2>
  <p>Alle ${ent} gemmes med deres skoleår. Søg efter fag, emne eller underviser. <b>Brug som udgangspunkt</b> laver en kopi til det nye skoleår, hvor datoerne flyttes til samme uge og ugedag. Originalen bliver liggende. ★ markerer anbefalede ${ent}.</p>
  <div class="ak-f"><input type="search" placeholder="Søg i titel, emner og undervisere …" aria-label="Søg"><select aria-label="Skoleår" data-f="aar"></select><label><input type="checkbox" data-f="anb"> Kun ★ anbefalede</label></div></div><div class="ak-l"></div></div>`;
 document.body.appendChild(bg);
 const q=bg.querySelector('input[type=search]'),aarSel=bg.querySelector('[data-f=aar]'),anb=bg.querySelector('[data-f=anb]'),liste=bg.querySelector('.ak-l');
 const luk=()=>{bg.remove();removeEventListener('keydown',esc_)};const esc_=e=>{if(e.key==='Escape')luk()};addEventListener('keydown',esc_);
 bg.addEventListener('click',e=>{if(e.target===bg)luk()});bg.querySelector('[data-x=luk]').onclick=luk;
 const N=nu();
 function tegn(){const alle=o.poster();const aarene=[...new Set(alle.map(p=>p.aar))].sort().reverse();const valgt=aarSel.value;
  aarSel.innerHTML=`<option value="">Alle skoleår</option>`+aarene.map(a=>`<option${a===valgt?' selected':''}>${a}</option>`).join('');
  const ord=q.value.toLowerCase().split(/\s+/).filter(Boolean);
  const vis=alle.filter(p=>(!aarSel.value||p.aar===aarSel.value)&&(!anb.checked||p.anbefalet)&&ord.every(w=>p.soeg.toLowerCase().includes(w)))
   .sort((a,b)=>b.aar.localeCompare(a.aar)||(b.anbefalet?1:0)-(a.anbefalet?1:0)||a.titel.localeCompare(b.titel,'da'));
  if(!vis.length){liste.innerHTML=`<div class="ak-tom">${alle.length?'Ingen '+ent+' passer til søgningen.':'Der er ingen '+ent+' endnu.'}</div>`;return}
  let sidst='';liste.innerHTML=vis.map(p=>{const maal=foersteAar(p.aar)<foersteAar(N)?N:plus(p.aar,1);const valg=[...new Set([N,plus(N,1),maal])].sort();
   const yr=p.aar!==sidst?`<div class="ak-yr">Skoleår ${esc(p.aar)}${p.aar===N?' (i år)':''}</div>`:'';sidst=p.aar;
   return yr+`<div class="ak-c${p.anbefalet?' anb':''}" data-id="${esc(p.id)}"><button class="ak-s${p.anbefalet?' on':''}" data-x="stj" title="${p.anbefalet?'Fjern anbefaling':'Markér som anbefalet'}" aria-pressed="${!!p.anbefalet}">★</button>
    <div><div class="ak-t">${esc(p.titel)}</div><div class="ak-m">${esc([p.aar,p.ejer,p.info].filter(Boolean).join(' · '))}</div>${p.emner?`<div class="ak-e">${esc(p.emner)}</div>`:''}</div>
    <div class="ak-a"><div class="rk"><button class="pri" data-x="brug">Brug som udgangspunkt</button></div><label class="rk" style="font-size:13px;align-items:center;gap:6px">til <select data-x="maal" aria-label="Til skoleår">${valg.map(a=>`<option${a===maal?' selected':''}>${a}</option>`).join('')}</select></label><button data-x="aabn">Åbn som den er</button></div></div>`}).join('')}
 liste.addEventListener('click',async e=>{const b=e.target.closest('button[data-x]');if(!b)return;const c=b.closest('.ak-c'),id=c.dataset.id;
  if(b.dataset.x==='stj'){await o.stjerne(id);tegn()}
  else if(b.dataset.x==='aabn'){luk();o.aabn(id)}
  else if(b.dataset.x==='brug'){const maal=c.querySelector('[data-x=maal]').value;luk();o.brug(id,maal)}});
 q.oninput=tegn;aarSel.onchange=tegn;anb.onchange=tegn;tegn();q.focus();
 return {opdater:tegn,luk};
}

window.Arkiv={skoleaar,nu,gyldig,plus,foersteAar,flytDato,flytTekst,vis};
})();
