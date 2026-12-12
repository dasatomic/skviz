# add-to-homescreen (preuzeto)

Biblioteka https://github.com/philfung/add-to-homescreen (MIT, `LICENSE`), commit `0b6a925` (2026-09-20).
Vodi korisnika kroz „Dodaj na početni ekran“ (iOS Safari/Chrome, Android Chrome/Edge/Firefox, in-app pregledači).

- `add-to-homescreen.min.js` = `dist/add-to-homescreen_sr.min.js` (samo srpski). Izmena: dva ćirilična prevoda
  iz `sr.json` prebačena u latinicu („Instaliraj i napravi prečicu“, „Prikaži više“) – ćirilicu pravi `public/app.js`.
- `add-to-homescreen.min.css` = `dist/add-to-homescreen.min.css`.
- `img/` = samo slike iz `dist/assets/img/` koje JS koristi.

Učitava se tek na dugme „Aplikacija“ na početnoj (`aplikacija()` u `public/app.js`).
