# Skviz – Android aplikacija

Tanak „omotač“ (WebView) oko istog veb-klijenta iz `public/`: aplikacija preko celog ekrana otvara
server igre, podrazumevano **https://skviz.rs**. Igra, pitanja i izmene stižu sa servera, pa za njih
ne treba nova verzija aplikacije.

Šta aplikacija dodaje u odnosu na pregledač:
- ikona „К“ na početnom ekranu, bez adresne trake, tamne sistemske trake;
- ekran se ne gasi tokom igre;
- **izbor servera**: link „Server“ na početnom ekranu igre (vidi se samo u aplikaciji, `window.SkvizAndroid`)
  → skviz.rs ili kućni računar (`192.168.1.10` → `http://192.168.1.10:3000`);
- sistemsko „Nazad“: ekrani igre nisu u istoriji WebView-a, pa odlučuje stranica (`window.skvizNazad` u `public/app.js`):
  zatvara meni, podešavanja → izbor predmeta, u sobi pita „Izaći iz sobe?“, a sa početne izlazi iz aplikacije;
- ekran „Nema veze sa serverom“ sa „Pokušaj ponovo“ / „Promeni server“;
- `confirm()`/`alert()` iz igre kao Android dijalozi; spoljni linkovi (Vikipedija, GitHub) se otvaraju u pregledaču;
- linkovi `https://skviz.rs/…` (npr. poziv u sobu `?soba=ABCD`) otvaraju aplikaciju.

## Pokretanje u Android Studiju
1. **File → Open** → izaberi folder `android/` (ne ceo repozitorijum).
2. Studio sam preuzme Gradle 9.8.2 i Android SDK 36 ako ih nema (prvi put potraje nekoliko minuta).
3. Telefon: uključi *Opcije za programere → USB otklanjanje grešaka*, poveži kablom, pa ▶ **Run 'app'**.
   Može i emulator (Device Manager), ali za kućni server emulator mora da vidi računar: tamo je to `10.0.2.2:3000`.

Iz terminala: `./gradlew assembleDebug` → `app/build/outputs/apk/debug/app-debug.apk`
(APK se može poslati i instalirati na telefon direktno, uz dozvolu „Instaliraj nepoznate aplikacije“).

Verzije: AGP 9.3.3 (Kotlin ugrađen u AGP), Gradle 9.8.2, compileSdk/targetSdk 36, minSdk 26 (Android 8+).

## Objava na Google Play (kasnije)
1. Ključ za potpisivanje: **Build → Generate Signed App Bundle** → novi `.jks` (ne ide u git – čuvaj ga i lozinku na sigurnom; bez njega nema ažuriranja).
2. Pre svake nove verzije povećaj `versionCode` (i `versionName`) u `app/build.gradle.kts`.
3. Da bi linkovi skviz.rs otvarali aplikaciju bez pitanja, na server ide `https://skviz.rs/.well-known/assetlinks.json`
   sa SHA-256 otiskom ključa (Play Console → *App integrity* ga prikazuje, ili `keytool -list -v -keystore …`):
   ```json
   [{ "relation": ["delegate_permission/common.handle_all_urls"],
      "target": { "namespace": "android_app", "package_name": "rs.skviz",
                  "sha256_cert_fingerprints": ["AA:BB:…"] } }]
   ```
