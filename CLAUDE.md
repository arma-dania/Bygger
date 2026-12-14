# Arbejdsgang

- Ændringer laves på en gren, aldrig direkte på `main`. Brugeren lægger selv en gren på `main`, når den er godkendt (det koster et byg, hver gang `main` ændres).
- Når en ændring er testet (`node tests/e2e.cjs`), udgives `index.html` til artifacten *Undervisningsplanlægger* (slug `4848e465-a49d-4c87-8a1c-b896ebd96d5e`), så den kan ses, før den går på `main`.
