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

Kataloget står øverst i scriptet (`GROUPS`), så nye typer er lette at tilføje. Minutterne er valgfrie. Et element med minutter bliver højere, og dagens sum står over kolonnen.

## Forløbets grundlag

- **Studieordning:** upload af PDF, Word (.docx) eller tekst. Teksten trækkes ud i browseren (pdf.js og mammoth fra cdnjs) og gemmes ved forløbet.
- **Læringsmål** (L1, L2 …): Claude kan foreslå mål ud fra studieordningen (capability `sample`). Hvert element kan kobles til læringsmål og får mærker på tavlen.
- **Instruktion og forklaring** til forløbet.

Grundlaget står i en første kolonne på tavlen.

## Brug

- Træk elementer på tavlen til en ny plads, også til en anden dag. Klik på et element for at rette det i panelet.
- Fortryd og gentag: Ctrl+Z og Ctrl+Y.
- Eksport: tavlen som PNG og forløbet som JSON (capability `downloads`), Kopiér som JSON og Indlæs fra JSON.
- Mobil: panelet og tavlen er to faner.

## Gem og del

På claude.ai gemmes forløbene i artifactens database (capability `db`): samlingen `forloeb` (ét dokument pr. forløb) og `kilder` (studieordningens tekst). Alle, siden er delt med, kan se forløbene, og dem med Contributor-adgang eller mere kan rette. Uden databasen, fx når filen åbnes lokalt, gemmes alt i browseren (`localStorage`).

## Udvikling

```bash
node tests/e2e.cjs
```

Røgtesten kører i Chromium med Playwright og efterligner claude.ai-funktionerne (db, sample, downloads). Den laver et forløb med alle formerne, kobler læringsmål, lægger en studieordning ind, beder om forslag, trækker et element til en anden dag, fortryder, henter PNG, indlæser JSON og genindlæser siden. Skærmbilleder lægges i `tests/out/`.

En ny version udgives ved at publicere `index.html` til samme artifact. Siden erklærer capabilities `db`, `sample` og `downloads`.
