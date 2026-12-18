/* Rundvisning i undervisningsplanlæggeren (index.html).
   Indlæses med én linje i index.html, så resten af siden er urørt.
   Knappen "▶ Vis mig hvordan" sættes ind efter overskriften. Hvert trin har en
   liste af vælgere; det første synlige element bruges, og trin uden synligt
   element springes over. */
(function(){
const TRIN=[
 {s:['#planSel'],h:'Vælg dit forløb',p:'Dine dage fra sprintet ligger her som et forløb. Du kan også starte forfra med "+ Nyt forløb".'},
 {s:['[data-act=drawer][data-id=forloeb]'],h:'Problemfelt',p:'Under "Forløb og grundlag" står problemfeltet fra sprintet. Sæt flueben ved de underspørgsmål, forløbet bidrager til. Mangler det, så hent det fra sprintet eller skriv det selv.'},
 {s:['#sv .fold[data-fold^="G:"]','#sv'],h:'Grundlag på tavlen',p:'Kolonnen Grundlag viser problemfeltet, de valgte underspørgsmål (S1, S2 …) og leverancen, så du har dem for øje, når du planlægger dagene.'},
 {s:['#sv .dh','#sv'],h:'En kolonne pr. dag',p:'Hver dag har dato og tre blokke: blok 1 og 3 med underviser og blok 2, hvor de studerende arbejder selv. Klik på dagen for at rette dato og tid. Med "✦ Skriv formål" får du dagens formål skrevet ud fra dagens indhold og problemfeltets underspørgsmål.'},
 {s:['#sv .emh','#sv'],h:'Blokke og emner',p:'Hver blok er et emne med tider (Fra og Til). Klik på det for at rette titel og tid, eller tilføje underemner.'},
 {s:['#pal'],h:'Træk elementer ind',p:'Paletten har de didaktiske elementer: formidling, aktiviteter, refleksion, værktøjer og opsamling. Træk dem ind under en blok, eller klik for at tilføje.'},
 {s:['#sv .mdl + .fold','#sv .fold:not(.mdl)','#sv'],h:'Fold en dag sammen',p:'Klik på « ved en dag eller ved Grundlag for at folde kolonnen sammen, så du får overblik. Klik på den smalle kolonne for at folde den ud igen.'},
 {s:['[data-act=foldAll]'],h:'Fold alle dage',p:'Fold alle dage sammen eller ud på én gang.'},
 {s:['#sv .mdl','#insp [data-act=moodle]','#sv .dh','#sv'],h:'Agenda til Moodle',p:'Klik på M ved dagens overskrift (eller på dagen og "Kopiér dagens agenda til Moodle" i panelet). Koden med formål og agenda sættes ind i Moodles HTML-visning.'},
 {s:['header [data-act=aiReview]'],h:'Vurdér didaktikken',p:'Få forløbet vurderet ud fra fem didaktiske kriterier, med forslag du kan godkende eller fortryde.'},
 {s:['header [data-act=aiOpen]'],h:'Byg website med AI',p:'Lav en byggeinstruks, som du sætter ind i Claude, Gemini, Copilot eller ChatGPT, så forløbet bliver til et website.'},
 {s:['#status'],h:'Det gemmes af sig selv',p:'Alt gemmes automatisk. Fortryd med ↶ eller Ctrl+Z. God planlægning!'}
];
const KEY='uplan.tur';
const css=`#tourBtn{background:light-dark(#fbd3cc,#3a2220)!important;border-color:light-dark(#f4b8ad,#5a302b)!important;font-weight:600}
#tourBtn.ny{animation:tp 1.6s ease-in-out 4}@keyframes tp{50%{box-shadow:0 0 0 6px light-dark(#f4b8ad88,#5a302b88)}}
#tourHul{position:fixed;z-index:990;border-radius:14px;box-shadow:0 0 0 9999px rgba(20,22,28,.5);pointer-events:none;transition:all .28s ease}
#tourBox{position:fixed;z-index:991;width:min(340px,calc(100vw - 24px));background:var(--pan,#fff);color:var(--ink,#17191e);border:1px solid var(--line,#e4e1d8);border-radius:18px;padding:16px 18px 14px;box-shadow:0 18px 40px rgba(0,0,0,.25);transition:top .28s ease,left .28s ease;font-size:15px;line-height:1.45}
#tourBox h4{margin:0 0 4px;font-size:16px}#tourBox p{margin:0}
#tourBox .tn{display:flex;align-items:center;gap:8px;margin-top:12px}#tourBox .tn span{flex:1;font-size:13px;color:var(--mut,#5d616a)}
#tourBox button{font:inherit;font-size:14px;border-radius:11px;border:1px solid var(--line,#e4e1d8);background:var(--soft,#f4f2ec);color:inherit;padding:6px 12px;cursor:pointer}
#tourBox button.pri{background:var(--acc,#4f46e5);border-color:var(--acc,#4f46e5);color:#fff;font-weight:600}
#tourBox .x{position:absolute;top:8px;right:8px;border:0;background:none;padding:4px 8px;color:var(--mut,#5d616a)}
#tourBox .pr{height:4px;border-radius:2px;background:var(--soft,#f4f2ec);margin-top:10px;overflow:hidden}#tourBox .pr i{display:block;height:100%;background:var(--acc,#4f46e5);transition:width .28s}`;
let n=-1,hul,box,el,trin=[];
const $=s=>document.querySelector(s);
const synlig=e=>{if(!e)return false;const r=e.getBoundingClientRect();if(!(r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth))return false;
 if(e instanceof SVGElement&&e.ownerSVGElement){const v=e.ownerSVGElement.getBoundingClientRect();return r.left>=v.left-4&&r.right<=v.right+4}return true}; // et tavle-element skal stå helt inde på tavlen
function find(t){for(const s of t.s){const e=document.querySelector(s);if(!e)continue;if(!synlig(e)&&!(e instanceof SVGElement))e.scrollIntoView({block:'center',inline:'nearest'});if(synlig(e))return e}return null}
function plac(){if(n<0||!box||!el)return;const r=el.getBoundingClientRect(),p=6;
 Object.assign(hul.style,{top:r.top-p+'px',left:r.left-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px'});
 const bw=box.offsetWidth,bh=box.offsetHeight,vw=innerWidth,vh=innerHeight;
 let top=r.bottom+14;if(top+bh>vh-8)top=r.top-bh-14;if(top<8)top=Math.min(vh-bh-8,Math.max(8,r.top+14));
 box.style.top=top+'px';box.style.left=Math.min(Math.max(8,r.left),vw-bw-8)+'px'}
function luk(){n=-1;el=null;hul&&hul.remove();box&&box.remove();hul=box=null;removeEventListener('resize',plac);removeEventListener('scroll',plac,true);removeEventListener('keydown',tast,true);try{localStorage.setItem(KEY,'1')}catch(_){}const b=$('#tourBtn');if(b){b.classList.remove('ny');b.focus()}}
function vis(i){if(!box)return;n=i;const t=trin[i];el=find(t);if(!el)el=$('#board')||document.body;
 box.innerHTML=`<button class="x" data-t="luk" aria-label="Luk rundvisningen">✕</button><h4>${i+1}. ${t.h}</h4><p>${t.p}</p><div class="pr"><i style="width:${(i+1)/trin.length*100}%"></i></div><div class="tn"><span>${i+1} af ${trin.length}</span>${i?'<button data-t="tilbage">Tilbage</button>':''}<button class="pri" data-t="${i<trin.length-1?'naeste':'luk'}">${i<trin.length-1?'Næste':'Færdig'}</button></div>`;
 requestAnimationFrame(()=>{if(!box)return;plac();box.querySelector('.pri').focus({preventScroll:true})})}
function tast(e){if(n<0)return;if(e.key==='Escape'){e.stopPropagation();luk()}else if(e.key==='ArrowRight'&&n<trin.length-1){e.stopPropagation();vis(n+1)}else if(e.key==='ArrowLeft'&&n>0){e.stopPropagation();vis(n-1)}}
function start(){if(n>=0)return;document.querySelectorAll('.menu.open').forEach(m=>m.classList.remove('open'));
 const o=document.querySelector('#bar [data-act=drawer][aria-expanded=true]');if(o)o.click(); // skuffen dækker tavlen

 trin=TRIN.filter(t=>t.s.some(s=>document.querySelector(s)));if(!trin.length)return;
 hul=document.createElement('div');hul.id='tourHul';box=document.createElement('div');box.id='tourBox';box.setAttribute('role','dialog');box.setAttribute('aria-label','Rundvisning');
 document.body.append(hul,box);
 box.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='luk')luk();else if(a==='naeste')vis(n+1);else vis(n-1)});
 addEventListener('resize',plac);addEventListener('scroll',plac,true);addEventListener('keydown',tast,true);vis(0)}
function init(){const h=$('header h1');if(!h||$('#tourBtn'))return;
 const st=document.createElement('style');st.textContent=css;document.head.append(st);
 const b=document.createElement('button');b.className='hb';b.id='tourBtn';b.type='button';b.title='En kort rundvisning på under et minut';b.textContent='▶ Vis mig hvordan';
 h.after(b);b.addEventListener('click',e=>{e.stopPropagation();start()});
 try{if(!localStorage.getItem(KEY))b.classList.add('ny')}catch(_){}
 window.__tour={start,luk,trin:()=>n,antal:()=>trin.length}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
