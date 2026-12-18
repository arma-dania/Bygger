# Bygger – undervisningsplanlægger

Et værktøj til at planlægge et undervisningsforløb på et antal dage og se det som en tavle. Underviseren skriver dage, emner og underemner og vælger didaktiske elementer til hvert emne. Forløbet tegnes straks med én kolonne pr. dag.

Siden er én HTML-fil (`index.html`) uden byg. Den udgives som en artifact på claude.ai: [Undervisningsplanlægger](https://claude.ai/artifact/9viA2h7SrmubYQJ4ySXzJ1).

## Formerne

| Gruppe | Form | Typer |
|---|---|---|
| Formidling | rektangel, blå | Forklarende tekst, Oplæg, Video, Animation, Graf/billede, Eksempel/case, Andet |
| Aktivitet | rektangel, grøn | Øvelse, Opgave, Simulering, Gruppearbejde/diskussion, Andet |
| Refleksion og test | rektangel, gul | Refleksionsspørgsmål, Quiz, Andet |
| Værktøj | sekskant, grå | Padlet, Whiteboard, Mentimeter/Kahoot, Andet værktøj |
| Opsamling og leverance | cirkel, orange | Opsamling, Leverance |

Kataloget står øverst i scriptet (`GROUPS`). Brugeren kan desuden oprette **egne elementtyper** (kortet *Egne elementtyper* eller *+ Ny elementtype* i paletten): navn, form (rektangel, sekskant, cirkel eller rombe), farve og en beskrivelse af, hvordan elementet skal bygges. Egne typer gemmes ved forløbet. Slettes en type, bliver dens elementer til *Andet* med samme navn. Minutterne er valgfrie. Et element med minutter bliver højere, og dagens sum står over kolonnen.

## Forløbets grundlag

- **Studieordning:** upload af PDF, Word (.docx) eller tekst. Teksten trækkes ud i browseren (pdf.js og mammoth fra cdnjs) og gemmes ved forløbet.
- **Læringsmål** (L1, L2 …): skrives, kopieres ind med *Indsæt læringsmål* (fx fra studieordningen: hver linje eller hvert punkt bliver et mål, punkttegn og numre fjernes, brudte linjer sættes sammen, og man vælger, hvilke der skal med) eller foreslås af Claude ud fra studieordningen (capability `sample`). Læringsmålene står i kolonnen *Grundlag* på tavlen, ikke på de enkelte elementer.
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

## Udvikling

```bash
node tests/e2e.cjs
```

Røgtesten kører i Chromium med Playwright og efterligner claude.ai-funktionerne (db, sample, downloads). Den bygger et forløb med paletten og panelet for det valgte, med alle formerne, indsætter læringsmål fra tekst, lægger en studieordning ind, beder om forslag, trækker et element til en anden dag, fortryder, henter PNG, indlæser JSON og genindlæser siden. Skærmbilleder lægges i `tests/out/`.

En ny version udgives ved at publicere `index.html` til samme artifact. Siden erklærer capabilities `db`, `sample` og `downloads`.
