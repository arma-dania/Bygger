# Bygger – undervisningsplanlægger

Et værktøj til at planlægge et undervisningsforløb på et antal dage og se det som en tavle. Underviseren skriver dage, emner og underemner og vælger didaktiske elementer til hvert emne. Forløbet tegnes straks med én kolonne pr. dag.

Siden er én HTML-fil (`index.html`) uden byg. Den udgives som en artifact på claude.ai: [Undervisningsplanlægger](https://claude.ai/artifact/9viA2h7SrmubYQJ4ySXzJ1).

## Formerne

| Gruppe | Form | Typer |
|---|---|---|
| Formidling | rektangel, blå | Forklarende tekst, Oplæg, Video, Animation, Graf/billede, Eksempel/case, Andet |
| Aktivitet | rektangel, grøn | Øvelse, Opgave, Simulering, Gruppearbejde/diskussion, Andet |
| Refleksion og test | rektangel, gul | Refleksionsspørgsmål, Quiz, Andet |
| Værktøj | sekskant, lys koral | Padlet, Whiteboard, Mentimeter/Kahoot, Andet værktøj |
| Opsamling og leverance | cirkel, koral | Opsamling, Leverance |

Kataloget står øverst i scriptet (`GROUPS`). Brugeren kan desuden oprette **egne elementtyper** (kortet *Egne elementtyper* eller *+ Ny elementtype* i paletten): navn, form (rektangel, sekskant, cirkel eller rombe), farve og en beskrivelse af, hvordan elementet skal bygges. Egne typer gemmes ved forløbet. Slettes en type, bliver dens elementer til *Andet* med samme navn. Minutterne er valgfrie. Et element med minutter bliver højere, og dagens sum står over kolonnen.

## Forløbets grundlag

- **Problemfelt** fra sprintet: problemfeltet, underspørgsmålene (S1, S2 …) og leverancen skrives eller kopieres ind i sprintplanlæggeren (📌 Problemfelt; sættes hele teksten ind, flyttes punktlisten til underspørgsmålene). Det følger med, når en undervisers dage sendes til planlæggeren, og kan hentes igen med *Hent fra sprint*. I forløbet sætter underviseren flueben ved de underspørgsmål, forløbet bidrager til (`spmValgt`). Underspørgsmålene har faste id'er, så valget overlever rettelser i sprintet.
- **Dagens formål:** *✦ Skriv formål ud fra dagen og problemfeltet* på en dag skriver `dag.formaal` med AI (claude.ai eller Netlify-funktionen) ud fra dagens emner og elementer og de valgte underspørgsmål. Uden AI bruges en skabelon. Formålet kommer med i Moodle-koden.
- Studieordning og læringsmål er fjernet fra planlæggeren. Gamle forløb beholder dem i data, men de vises og bruges ikke.
- **Instruktion og forklaring** til forløbet.

Grundlaget står i en første kolonne på tavlen.

## Brug

- **Paletten** på tavlen er delt i grupper, der kan åbnes og lukkes (kun *Struktur* er åben fra start, og valget huskes i browseren). Træk *Dag*, *Emne*, *Underemne* eller en elementtype ind, hvor den skal stå. Et klik tilføjer efter det valgte (eller sidst).
- Træk elementer, emner, underemner og dage på tavlen til en ny plads, også til en anden dag.
- **Bjælken** under topbjælken har to knapper, der folder en skuffe ud over tavlen: *Introduktion* (kort vejledning i fire trin og *Læs mere* om tankegangen, formerne, læringsmål, varighed, AI-eksporten, gem og del og genveje) og *Forløb og grundlag* (titel, beskrivelse, instruktion, ønsker til websitet, studieordning, læringsmål, og egne elementtyper). Introduktionen er åben første gang siden besøges.
- **Kortet for det valgte** svæver i højre side af tavlen (nederst på mobil): titel, type, minutter, note og læringsmål for et element, tema og dato for en dag, titel for et emne eller underemne. Delete sletter det valgte, Esc lukker.
- **Dagens tre blokke:** en ny dag (og et nyt forløb) får tre emner: *Blok 1 · med underviser* (08.30–10.00), *Blok 2 · de studerende arbejder selv* (10.15–11.45) og *Blok 3 · med underviser* (12.15–14.00). Et emne har felterne *Fra* og *Til*, som vises under titlen på tavlen.
- **Fold sammen:** knappen « ved en dag eller ved *Grundlag* folder kolonnen til en smal stribe; et klik på striben folder den ud. *Fold alle dage sammen/ud* står i bjælken. Valget huskes i browseren (`uplan.fold`).
- **Agenda til Moodle:** på kortet for en dag skrives *Formål med dagen*, og *Kopiér dagens agenda til Moodle* giver HTML i samme røde design som Moodle-agendaerne til konjunkturvurderingen: en Formål-boks og en Agenda-tabel med en række pr. emne (tid, titel og elementerne som punkter). Tider tages fra emnets Fra/Til eller regnes ud fra minutterne fra 8.30, og huller mellem emnerne bliver til *Pause* (*Frokost* ved 25 min eller mere).
- Fortryd og gentag: Ctrl+Z og Ctrl+Y.
- Eksport: tavlen som PNG og forløbet som JSON (capability `downloads`), Kopiér som JSON og Indlæs fra JSON.
- Mobil: tavlen fylder skærmen, paletten er foldet sammen, og kortet for det valgte ligger nederst.

## Byg website med AI

Knappen **✦ Byg website med AI** laver en byggeinstruks i Markdown til Claude, Gemini, Copilot eller ChatGPT. Den indeholder forløbet, instruktionen, læringsmålene, strukturen og rækkefølgen (dage, emner, underemner og nummererede elementer), en beskrivelse af, hvordan hver elementtype skal bygges (også egne typer), krav til websitet, underviserens *Ønsker til websitet*, eventuelt et uddrag af studieordningen og forløbet som JSON. Instruksen kan kopieres eller hentes som .md.

## Gem og del

På claude.ai gemmes forløbene i artifactens database (capability `db`): samlingen `forloeb` (ét dokument pr. forløb) og `kilder` (studieordningens tekst). Alle, siden er delt med, kan se forløbene, og dem med Contributor-adgang eller mere kan rette. Uden databasen, fx når filen åbnes lokalt, gemmes alt i browseren (`localStorage`).

## Forside og sprintplanlægger

- **Design (bento):** lyse, afrundede fliser på varm baggrund med indigo accent. Undervisningsplanlæggeren får det fra `bento.css`, som index.html henter i én linje; sprint og forside har det i deres egen CSS.
- **`start.html`** er forsiden (bento-gitter): man vælger *Sprintplanlægger* eller *Undervisningsplanlægger* (forløbs-whiteboardet i `index.html`), og hvert whiteboard har en kort introduktion. Den viser også, hvordan de to hænger sammen.
- **`sprint.html`** er whiteboardet til den overordnede plan for et sprint på 2–5 uger. Ugerne står som rækker med én post-it pr. dag (mandag–fredag) og på hver dag ét spor pr. lokation (fra start Randers og Horsens) med emne og underviser (og evt. en medunderviser via *+ Underviser 2*; begge tælles, fremhæves og får dagen med til planlæggeren). Lokationerne kan rettes, tilføjes og skjules; en fridag gælder begge. Gamle sprint uden lokationer lægges i første lokation. Holdets 11 undervisere (Pernille, Helle, Karen Marie, Lana, Arne, Vash, Mariann, Rasmus, Laurids, Alan, Torben) står klar i hvert nyt sprint (standardlisten `HOLD` i scriptet; listen rettes for hele holdet under *⋯ › Ret holdlisten* og gemmes i lageret som `hold/liste`; *⋯ › Tilføj holdets undervisere* tilføjer manglende i et ældre sprint). Undervisere får hver sin farve, og et klik på en underviser fremhæver deres dage. En dag kan markeres som fridag, og to dage byttes ved at trække den ene oven på den anden. Fortryd med Ctrl+Z. Eksport: kopiér som tabel eller JSON, og indlæs fra JSON.
- **Rundvisning i sprintplanlæggeren:** knappen *▶ Vis mig hvordan* i header viser en kort guidet tur i 10 trin (navn, første dag, uger, lokationer, undervisere, emne, underviser, flyt/fridag, *Planlæg dagene →*, gem/fortryd). Knappen blinker ved første besøg, indtil turen er set (`localStorage` usprint.tur). Trinene står i `TRIN` nederst i `sprint.html`.
- **Rundvisning i undervisningsplanlæggeren:** `rundvisning.js` (hentet med én linje i `index.html` efter `bento.css`) sætter *▶ Vis mig hvordan* ind efter overskriften og viser 12 trin: forløb, grundlag, dagens kolonne, blokke, palet, fold, fold alle, Moodle-agenda, didaktisk vurdering, website med AI og gem. Trin uden synligt element springes over eller viser hele tavlen. Turen ses kun én gang som blinkende knap (`localStorage` uplan.tur).
- **Planlæg dagene →** laver et nyt forløb i planlæggeren med én undervisers dage (dato, emne og blokkene 1–3). På claude.ai skrives det i samme database (`forloeb`), ellers i browserens lager; det kan også kopieres som JSON og indlæses i planlæggeren.
- Sprintene gemmes i databasen (samlingen `sprints`) på claude.ai og ellers i browseren (`usprint.v1`).
- På Netlify sender `_redirects` forsiden `/` til `start.html`; planlæggeren ligger på `/forloeb` og sprintet på `/sprint`.

Test: `node tests/sprint.cjs`.

## AI på Netlify-sitet

På claude.ai kalder siden Claude direkte. Uden for claude.ai (Netlify-sitet *emneindhold*) går *✦ Vurdér didaktikken*, *Spørg AI* og *Foreslå læringsmål* gennem Netlify-funktionen `netlify/functions/ai.mjs`. Den kalder Anthropic Messages API (model `claude-opus-5-5`) med nøglen fra miljøvariablen `ANTHROPIC_API_KEY`, så nøglen aldrig kommer ud i browseren.

- **Adgangskode:** funktionen svarer kun, når headeren `x-adgangskode` passer med miljøvariablen `AI_ADGANGSKODE`. Brugeren skriver den én gang, og den gemmes i browseren (`localStorage`). Forkert kode giver en ny dialog. Der er desuden et loft på 15 kald pr. minut pr. IP.
- **Loft:** vurderingen må bruge op til 12.000 tokens (effort `medium`), spørgsmål og forslag 4.000 (effort `low`). Prompten må højst være 200.000 tegn.
- **Tilbagefald:** er nøglen eller adgangskoden ikke sat, svarer funktionen `{klar:false}`, og siden laver hurtigtjekket i browseren som før.
- Sæt `ANTHROPIC_API_KEY` og `AI_ADGANGSKODE` under *Site configuration › Environment variables* med scope *Functions*, og byg sitet igen.

Funktionen testes uden rigtig nøgle med `node tests/funktion.mjs`.

## Udvikling

```bash
node tests/e2e.cjs
```

Røgtesten kører i Chromium med Playwright og efterligner claude.ai-funktionerne (db, sample, downloads). Den bygger et forløb med paletten og panelet for det valgte, med alle formerne, indsætter læringsmål fra tekst, lægger en studieordning ind, beder om forslag, trækker et element til en anden dag, fortryder, henter PNG, indlæser JSON og genindlæser siden. Skærmbilleder lægges i `tests/out/`.

En ny version udgives ved at publicere `index.html` til samme artifact. Siden erklærer capabilities `db`, `sample` og `downloads`.

## Holdets fælles lager (Netlify)

På Netlify gemmes sprint og forløb centralt i Netlify Blobs via `netlify/functions/data.mjs` (`/api/data`), så hele holdet ser det samme.

- Holdets kode er Netlify-variablen **`AI_ADGANGSKODE`**, den samme som AI-vurderingen bruger. Koden skrives én gang og huskes i browseren (`uplan.aikode`) til begge dele. Uden variablen virker siderne som før og gemmer kun i browseren.
- Første gang skriver man koden og vælger sit navn (`holdlager.js`). Egne forløb står øverst, kollegernes under deres navn.
- Lokale data i browseren flyttes automatisk over ved første login.
- **Tidligere år** (`arkiv.js`): alt har et skoleår (1/8–31/7). Arkivet søger i titel, emner og undervisere, og *Brug som udgangspunkt* kopierer til et nyt skoleår med datoerne flyttet til samme uge og ugedag. ★ markerer anbefalede.
- Test: `node tests/hold.cjs`.
