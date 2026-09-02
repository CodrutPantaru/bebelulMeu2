# Job Autopilot Local

Extensie Chrome locala pentru aplicari la joburi. Salvezi o singura data datele de profil, apoi extensia completeaza campurile detectate pe paginile de aplicare si iti pastreaza un tracker simplu cu joburile deschise.

## Ce face

- salveaza profilul in `chrome.storage.local`, pe calculatorul tau;
- completeaza formulare folosind label, placeholder, `name`, `id`, `aria-label` si `autocomplete`;
- marcheaza vizual campurile pe care le-ar completa;
- copiaza cover letter-ul standard in clipboard;
- foloseste reguli custom de tip `pattern = raspuns` pentru intrebari recurente;
- salveaza URL-ul jobului curent intr-un tracker local;
- exporta si importa profilul plus tracker-ul ca JSON.

## Ce nu face

- nu trimite aplicatii automat;
- nu ocoleste login, CAPTCHA sau verificari anti-bot;
- nu accepta termeni, declaratii, consimtamant marketing sau certificari in locul tau;
- nu trimite date catre servere externe.

## Instalare

1. Deschide `chrome://extensions`.
2. Activeaza `Developer mode`.
3. Alege `Load unpacked`.
4. Selecteaza folderul `E:\bebelulMeu\bebelulMeu2\tst`.
5. Deschide popup-ul extensiei, completeaza profilul si apasa `Salveaza profilul`.

## Utilizare

1. Deschide o pagina de aplicare la job.
2. Apasa extensia din toolbar.
3. Foloseste `Arata potrivirile` ca verificare rapida.
4. Foloseste `Completeaza pagina`.
5. Revizuieste manual fiecare camp inainte de submit.
6. Apasa `Salveaza jobul` daca vrei sa-l pastrezi in tracker.

## Raspunsuri custom

In profil, campul `Raspunsuri custom` accepta cate o regula pe linie:

```text
sponsorship = No
relocation = Yes
work authorization = Authorized to work in the EU
salary expectation = negotiable
```

Daca textul din label, placeholder sau numele campului contine pattern-ul din stanga, extensia foloseste raspunsul din dreapta.

## Date sensibile

Datele raman local in profilul Chrome. Pentru backup, foloseste `Export JSON` si pastreaza fisierul intr-un loc sigur. Nu include parole, CNP, seria actului de identitate sau alte date pe care nu vrei sa le completezi automat.
