# Entwicklung

Technische Dokumentation für Mitentwickler. Was die App ist und kann, steht in
der [README](../README.md).

## Der geteilte Kern unter `vendor/`

Der UI-freie Kern liegt nicht mehr in `src/`, sondern in vier eigenen,
öffentlichen Repositories, die hier als git-Submodul unter `vendor/` hängen.
Grund ist das Schwesterprodukt S1-Control, das denselben Codec und denselben
Meldekopf-Apparat braucht; die Entscheidung samt Begründung, Aufnahmeregeln und
Rückweg steht in ADR-003 des S1-Control-Projekts.

| Submodul | npm | Inhalt |
|---|---|---|
| `vendor/eeb-format` | `@bos/eeb-format` | `model`, `codec`, `signatur`, `qr-node` |
| `vendor/bos-meldekopf` | `@bos/meldekopf` | `einsaetze`, `aufteilen`, `zusammenfuehren`, `meldung-diff`, `papierkorb`, `darstellung` |
| `vendor/bos-vokabulare` | `@bos/vokabulare` | THW-StAN, Ortsverbände, Funkrufnamen, Ebenen, Sitzplätze, Berufe |
| `vendor/bos-taktische-zeichen` | `@bos/taktische-zeichen` | Zeichensammlung und Zuordnung |

### Auschecken und bauen

```bash
git clone --recurse-submodules https://github.com/wattnpapa/erfassungsbogen.git
# oder in einem vorhandenen Klon:
git submodule update --init --recursive
npm ci
```

Die Submodule sind auf feste Commits gepinnt und folgen NICHT automatisch ihrem
`main`. Einen neuen Stand übernimmt man bewusst:

```bash
git -C vendor/eeb-format fetch && git -C vendor/eeb-format checkout <commit>
git add vendor/eeb-format && git commit
```

### Warum die Quelle gebündelt wird, nicht `dist/`

`vite.config.ts`, `tsconfig.json` und `vitest.config.ts` bilden `@bos/*` auf
`vendor/*/src/*.ts` ab. Vite übersetzt TypeScript ohnehin; die Bausteine müssen
dafür nicht vorgebaut werden, das Tree-Shaking arbeitet auf dem Original, und
die Bundle-Messung sieht, was wirklich hineingeht. Das gebaute `dist/` der
Bausteine bleibt bestehen — S1-Control konsumiert sie darüber.

Importiert wird **modulgenau**, nicht über den Sammel-Einstieg:

```ts
import { SCHEMA_VERSION } from "@bos/eeb-format/model";      // so
import { SCHEMA_VERSION } from "@bos/eeb-format";            // nicht so
```

Der Grund ist messbar: `@bos/vokabulare` insgesamt zieht die großen Tabellen
(Berufe mit 3512 Einträgen, alle Ortsverbände) in jedes Bündel, das irgendein
Vokabular anfasst — und damit ins Startbündel. Beim ersten Verdrahten wuchs es
so von 843 kB auf 1.258 kB; mit modulgenauen Importen sind es 839 kB.

### Zwei Wächter im CI

- `npm run kern-kopien` prüft, dass jeder Baustein genau einmal im Baum liegt
  und keiner einen anderen als `dependency` statt `peerDependency` führt. Lägen
  zwei Kopien von `@bos/eeb-format` da, sähe TypeScript zwei verschiedene Typen
  „Bogen"; die Fehlermeldung nennt zweimal denselben Namen und die Ursache
  steht in keinem Stapelabzug.
- `npm run bundle-budget` misst den gebauten Stand gegen
  `scripts/bundle-budget.json`. Ist ein Zuwachs gewollt, hebt
  `npm run bundle-budget -- --setze` das Budget — im selben Commit, mit
  Begründung.
- `npm run scan:testbilder` stellt Fotos ausgefüllter Bögen nach (Blanko,
  Handschrift, Ausdruck; braucht `pdftoppm` und ImageMagick) und legt sie nach
  `.cache/scan-testbilder`; `npm run scan:pruefen` misst daran „Papierbogen
  einlesen": Blattsuche, Tabellen, beschriebene Zellen, Kopf-Zuordnung und die
  Texterkennung, dazu ein hochkant aufgenommenes Handyfoto mit Wasserzeichen
  „ÜBUNG" in vier Auflösungen. `npm run scan:ansehen -- <bild>` schickt ein
  einzelnes Foto hindurch und legt Kontrollbilder ab (gefundenes Viereck,
  gerade gerichteter Bogen mit Zellen). Läuft nicht im CI, sondern von Hand nach Änderungen an
  `src/app/scan-bild.ts` oder `scan-felder.ts`.

### Was bewusst hier geblieben ist

- `src/app/hilfen.ts` — hängt über `nativ.ts` an vier Capacitor-Paketen. Die
  reine Darstellung ist als `darstellung` in den Meldekopf gewandert; `hilfen`
  reicht sie weiter, damit die Aufrufstellen unberührt bleiben.
- `src/app/speicher-browser.ts` — die einzige Stelle, die `localStorage` mit
  der Einsatz-Sammlung verbindet. Der Kern bekommt die Ablage hineingereicht.
- `src/app/taktische-zeichen-bogen.ts` — löst Organisation, Kurzzeichen und
  Namen aus dem Bogen auf; die Zeichensammlung selbst kennt den Bogen nicht.
- `src/vokabulare/landesvorlagen.ts` — liest die Übungsbögen über
  `import.meta.glob`, eine Vite-Eigenschaft, und die Bögen sind Produktinhalt.
- `src/vokabulare/thw-funkrufname-ort.ts` — Großstadtregelung der
  Funkrufnamen: Berlin, Hamburg und Köln sprechen auf den Stadtnamen und
  tragen den Ortsverband als führende Kennzahl („Heros Berlin 06/22/51",
  „Heros Köln 10/22/51"). München und Bremen stehen zwar in der Regelung,
  aber ohne Kennzahl — dort unterscheidet der OV-Name selbst, also bleibt es
  beim Regelfall. Die Tabelle wandert in `@bos/vokabulare`, sobald der
  Meldekopf sie eigenständig braucht.
- `pdf-dokument.ts`, `geraete-schluessel.ts` sowie Auswertung, Einheitenliste
  und CSV. Letztere sind Stufe 2 in ADR-003 und wandern erst bei Bedarf.

## Stückliste (SBOM) und Schwachstellen

Wer die App im Behördenumfeld einsetzt, muss beantworten können, welche fremden
Bausteine darin stecken. `npm run sbom` schreibt diese Liste als
`sbom.cdx.json` im CycloneDX-Format — dem Format, das Grype, OWASP
Dependency-Track und die übrigen Werkzeuge direkt einlesen:

```bash
npm run sbom
grype sbom:sbom.cdx.json          # oder Upload in Dependency-Track
```

Gelesen werden die fünf `package-lock.json` (Hauptrepo und die vier Submodule),
nicht `node_modules`: ein Lockfile trägt den aufgelösten Baum samt Version,
Tarball-URL und Integritäts-Hash, es muss also nichts installiert sein. Rund
1140 Komponenten kommen dabei zusammen; `scope` trennt die gut 110 mit
Laufzeit-Rolle von den rund 1030 reinen Bau- und Testwerkzeugen. Zur
Laufzeit-Rolle zählt die Liste auch `@napi-rs/canvas` mit seinen
Plattformpaketen: eine optionale Abhängigkeit von `pdfjs-dist` für Node, die
weder im Browser-Bundle noch im Desktop-Paket landet (`build.files` in
`package.json` schließt sie und das Quellpaket `pdfjs-dist` aus). Diese
Unterscheidung entscheidet, wie eilig ein Scanner-Treffer ist: `required` sitzt
auf Einsatzgeräten, `optional` nur auf dem Build-Rechner. Die Eigenschaft
`erfassungsbogen:usedIn` sagt zusätzlich, aus welchem der fünf Pakete eine
Abhängigkeit stammt. Die vier Kern-Bausteine selbst stehen mit ihrem
Submodul-Commit als Version drin — ein `pkg:npm/@bos/…` gibt es nicht, sie sind
vendored und nicht veröffentlicht.

Im CI läuft das dreifach: `ci.yml` erzeugt die SBOM bei jedem Pull Request und
hängt sie ans Lauf-Artefakt, `release.yml` legt sie als
`erfassungsbogen-<version>-sbom.cdx.json` ans GitHub-Release (zu jedem
ausgelieferten Stand gehört die passende Stückliste), und `npm audit` prüft
beides Mal gegen die npm-Advisory-Datenbank. Nur der Lauf über die
Laufzeit-Abhängigkeiten (`--omit=dev`) lässt den Build scheitern; das
Bau-/Testwerkzeug meldet ständig irgendetwas, was die App nicht betrifft, und
steht deshalb als reiner Hinweis im Protokoll. Laufend nachgehalten wird der
Baum von Dependabot (`.github/dependabot.yml`), einschließlich der
GitHub-Actions — auch die sind fremder Code mit Schreibrechten aufs Repo.

### Content-Security-Policy

`vite.config.ts` setzt die Policy beim Bauen als `<meta>` in den Kopf der
`index.html` (nur im Build — der Dev-Server braucht HMR-WebSocket und Eval).
`script-src` kommt ohne `'unsafe-inline'` aus: die drei Inline-Blöcke der
`index.html` werden gehasht und einzeln freigegeben. Das ist der Unterschied
zwischen einer Policy, die XSS abfängt, und einer, die es nur dokumentiert.
Preis dafür: **an den Inline-Blöcken darf nach dem `eeb-csp`-Plugin nichts mehr
ändern**, sonst passt der Hash nicht mehr und der Browser blockiert das eigene
Boot-Skript. Deshalb läuft das Plugin als letztes über das fertige HTML. Findet
es gar keinen Inline-Block, bricht der Build ab, statt eine wirkungslose Policy
auszuliefern.

`style-src` behält `'unsafe-inline'`: React setzt `style`-Attribute an
Elementen, und die deckt ein Hash nicht ab.

`script-src` trägt außerdem `'wasm-unsafe-eval'`. Das ist keine Aufweichung
von `'self'`, sondern die einzige Freigabe, mit der ein Browser ein
WebAssembly-Modul überhaupt kompiliert — gebraucht vom QR-Decoder ZXing
(`zxing_reader-*.wasm` aus dem eigenen Bundle). Ohne sie meldete die Konsole
im Build „Refused to compile … WebAssembly", und der Scanner fiel still auf
jsQR zurück, mit kleinerer Reichweite bei schlechten Fotos.

## Web-App

Assistent (Einheit → Einsatz → Personal → Fahrzeuge → Sofortbedarf) mit
Gesamtübersicht (alles nachbearbeitbar), PDF-Export im Papier-Layout mit
QR-Code auf der letzten Seite, Bogen speichern als PDF und laden aus der PDF
(eingebettetes JSON, ersatzweise der QR-Code darin; die blanke JSON-Datei bleibt
als Altweg lesbar),
QR-Scannen per Kamera (nativ über Capacitor-Plugin, im Browser/Electron per
Webcam). Alles läuft clientseitig (Codec + pako + qrcode + pdfmake), kein
Server nötig. Code: [index.html](../index.html), [src/app/](../src/app/).

Aufbau der Oberfläche: [src/app/main.tsx](../src/app/main.tsx) ist nur der
Browser-Einstieg (Plattformklassen, Wurzelknoten), die Anwendung selbst steht in
[src/app/app.tsx](../src/app/app.tsx). Die Assistenten-Schritte liegen je Schritt
in einer eigenen Datei unter [src/app/schritte/](../src/app/schritte/); was
mehrere Schritte teilen (Feld-Rahmen, Vokabular-Auswahl, Zähler, Hinweise),
steht in `schritte/bausteine.tsx`.

### Rückfragen und Eingaben (keine Systemdialoge)

`window.prompt`, `window.confirm` und `window.alert` sind in dieser App tabu:
Die iOS-App (WKWebView unter Capacitor) beantwortet sie nicht — `prompt` liefert
dort sofort `null`, der Knopf tut also scheinbar nichts. Stattdessen zeichnet die
App ihre Abfragen selbst, [src/app/dialoge.tsx](../src/app/dialoge.tsx):

- `frageText` / `frageFelder` — eine oder mehrere Eingaben (Ersatz für `prompt`);
  Rückgabe `null` heißt abgebrochen, ein leerer String heißt leer gelassen.
- `frageJaNein` — Rückfrage mit sprechender Zusage statt „OK" (Ersatz für `confirm`).
- `frageWahl` — mehrere benannte Wege mit Erklärung, wenn „OK/Abbrechen" die
  Frage verfälschen würde (z. B. „neue Fassung" gegen „eigene Einheit").
- `zeigeHinweis` — Mitteilung, auf Wunsch mit Text zum Kopieren (Ersatz für `alert`).

Der Zugang ist imperativ (`await frageText(...)`), gezeichnet wird von der
einmal eingehängten `<Dialogschicht />` (in `App`, in Tests in der
Schritt-Bühne). Der E2E-Wachhund in
[features/support/haken.ts](../features/support/haken.ts) lässt jedes Szenario
scheitern, in dem doch ein Systemdialog auftaucht.

```
npm install
npm run dev      # Entwicklung: http://localhost:5173
npm run build    # Produktion: dist/ — direkt für GitHub Pages geeignet (base: "./")
```

Deployment: jeder Push auf `main` baut die Seite und deployt sie auf
GitHub Pages unter <https://erfassungsbogen.app>
([release.yml](../.github/workflows/release.yml)).

### Sitemap (generiert)

Die `sitemap.xml` liegt **nicht** in `public/`, sondern entsteht im Build
([scripts/sitemap.ts](../scripts/sitemap.ts), eingehängt als Vite-Plugin
`eeb-sitemap`). Sie führt die Startseite und jede Seite aus `public/*.html`
außer der 404 — mit denselben Adressen wie deren `rel="canonical"`.

`<lastmod>` ist das Datum des letzten Commits, der die jeweilige Seite geändert
hat (für die Startseite: `index.html` oder irgendetwas unter `src/`, denn die
Startseite *ist* die App). Von Hand gepflegt wäre dieses Datum nach dem
nächsten Release falsch — dieselbe Überlegung wie beim `dateModified` der
strukturierten Daten.

- **Der CI-Checkout braucht `fetch-depth: 0`.** Ein flacher Klon liefert nicht
  etwa keine Daten, sondern für *jede* Seite dasselbe: `git log` kennt dort nur
  einen Commit und schreibt dessen Datum allen Dateien zu. Damit daraus kein
  stilles Falschsignal wird, prüft das Skript die Historie vorab
  (`istFlacherKlon()`) und lässt `<lastmod>` dann mit einer Warnung ganz weg —
  lieber kein Datum als ein erfundenes. Die App-Builds (Electron, Capacitor)
  checken flach aus und bauen weiter; dort ist die Sitemap ohnehin ungenutzt.
- **Neue Seite in `public/`?** Nichts zu tun, sie landet mit `priority` 0.7
  hinten in der Liste. Eine eigene Gewichtung oder eine andere Position bekommt
  sie über die Tabelle `SEITEN` im Skript.
- **Ansehen:** `npm run sitemap -- /tmp/sitemap.xml`.

### Blanko-Vordruck (generiert, liegt im Repo)

`public/downloads/einheiten-erfassungsbogen-blanko.pdf` ist der leere Bogen
zum Ausdrucken — die Papier-Rückfallebene, direkt verlinkbar und auch ohne
laufende App abrufbar. Deshalb liegt die Datei fertig im Repo und entsteht
**nicht** im Build. Erzeugt wird sie aus derselben DocDefinition wie jede
Bogen-PDF ([src/app/pdf-dokument.ts](../src/app/pdf-dokument.ts)):

```bash
npm run blanko-pdf   # schreibt public/downloads/einheiten-erfassungsbogen-blanko.pdf
```

- **Nach jeder Änderung am PDF-Layout** das Skript aufrufen und die neue Datei
  mit committen. Vergessen fällt auf: [scripts/blanko-vordruck.test.ts](../scripts/blanko-vordruck.test.ts)
  erzeugt den Vordruck mit dem Erstelldatum der ausgelieferten Datei neu und
  vergleicht byte-genau. Vorher war die Stärke-Legende aus R2-A6 nur im
  Generator, nicht in der ausgelieferten Datei (Audit Runde 3, R3-A4).
- **Die Ausgabe ist deterministisch**, weil das Erstelldatum übergeben wird und
  pdfkit die Datei-ID aus den Metadaten bildet. Wer Metadaten ergänzt, die bei
  jedem Lauf anders sind, macht den Wächter wertlos.

### Erklärfilm (erklaerfilm/)

Ein Erklärfilm „Ankommen am Meldekopf“: Comic-Teil (Papier gegen digital am
THW-Meldekopf), dann ein Rundgang durch die sechs Seiten des Assistenten mit
echten App-Aufnahmen. Sprache kommt von ElevenLabs. Der Ordner gehört nicht
zur App: Er wird weder gebaut noch ausgeliefert, und die Verbindung zu
`api.elevenlabs.io` baut nur das Werkzeug `stimmen.mjs` auf dem Rechner des
Erstellers auf, nie die App.

```bash
npm run erklaerfilm:aufnahme   # App-Aufnahmen per Playwright
npm run erklaerfilm:stimmen    # Sprache (ELEVENLABS_API_KEY, Voice-IDs in stimmen.json)
npm run erklaerfilm:rendern    # MP4 + SRT nach erklaerfilm/ausgabe/
npm run erklaerfilm:veroeffentlichen   # Web-Fassung nach public/video/ (committen)
```

Die Startseite zeigt den Film aus `public/video/` (nur im Browser, erst beim
Abspielen geladen, ohne Netz ausgeblendet). In die App-Pakete kommt er nicht:
electron-builder schließt `dist/video/**` aus, vor `cap sync` entfernt
`scripts/ohne-video.mjs` den Ordner. Nach dem Veröffentlichen die Größe in
`FILM_MB` (`src/app/app.tsx`) nachtragen. Jede neue Fassung bleibt dauerhaft
in der Git-Historie — nur bei echten Änderungen neu einchecken.

Ändert sich die Oberfläche der Assistenten-Schritte, die Aufnahme neu laufen
lassen; Details in [erklaerfilm/README.md](../erklaerfilm/README.md).

### Kopfnavigation (generiert, drei Fassungen)

Die Domain hat zwei Welten: die App unter `/` (index.html plus React-Bundle)
und rund 35 statische Textseiten unter `public/`. Die Kopfleiste steht über
beiden — und stammt aus **einer** Quelle,
[src/app/kopfnav.ts](../src/app/kopfnav.ts). Daraus entstehen drei Fassungen:

| Fassung | Erzeugt von | Marken |
|---|---|---|
| Statische Seiten unter `public/` | `npm run content-nav` | `<!-- NAV:START -->` … `<!-- NAV:END -->` |
| Start-Gerüst in `index.html` | `node --import tsx scripts/kopfnav.mts` | `<!-- kopfnav:anfang -->` … `<!-- kopfnav:ende -->` |
| React-Ansicht der Startseite | [kopfnav-ui.tsx](../src/app/kopfnav-ui.tsx) | — |

[src/test/kopfnav.test.ts](../src/test/kopfnav.test.ts) vergleicht das Gerüst
mit der Quelle und schlägt fehl, sobald es veraltet ist; außerdem prüft es,
dass jeder Menüpunkt der Anleitung eine Sprungmarke hat, die dort auch
existiert — ein Link auf eine fehlende `id` ist im Browser still kaputt.

Drei Festlegungen, die beim Ändern leicht verlorengehen:

- **Die Leiste trägt Wissen, keine Aktionen.** „Neuen Bogen erstellen",
  „QR-Code scannen…" und „Neuer Einsatz…" stehen als Weiche mitten auf der
  Startseite. Dieselben Ziele oben noch einmal wären zwei konkurrierende
  Bedienelemente für eine Handlung — und in den Arbeitsansichten hieße „Bogen
  erstellen" bei offenem Entwurf: Rückfrage oder Datenverlust. Aus demselben
  Grund gibt es keinen Eintrag „Bogen drucken": Ohne Bogen führt er ins Leere.
- **Nur auf der Startseite und nur im Browser.** Im Assistenten konkurriert
  sie mit Schrittleiste und Rücksprung; in der installierten Fassung gibt es
  die Themenwelt nicht (`imWebBrowser()`, im Gerüst die Klasse `.als-app`).
- **Eigenes CSS in `index.html`, nicht das der Textseiten.** Deren Block
  (`NAV:CSS`) steht auf festen Farben (`#fff`, `var(--blau)`) aus einer Welt,
  die nur hell existiert. In der App muss dieselbe Leiste im Dunkel-, Feld- und
  Nacht-Modus mitgehen und liegt deshalb auf den Design-Token.

### Offline (Service Worker)

Die Web-App ist offline-fähig: ein Service Worker (Workbox über
[vite-plugin-pwa](https://vite-pwa-org.netlify.app), Konfiguration in
[vite.config.ts](../vite.config.ts)) precacht beim ersten Besuch die App-Shell
(HTML/JS/CSS, Icons, manifest; das THW-OV-Verzeichnis steckt im JS-Bundle).
Danach startet und läuft die Seite ohne Netz — Bogen ausfüllen, PDF und
QR-Code erzeugen funktionieren rein clientseitig.

- **Nur im Browser.** Registriert wird der SW ausschließlich über `http(s)` und
  nur, wenn die App nicht nativ läuft (Guard `istNativ()` in
  [src/app/aktualisierung.tsx](../src/app/aktualisierung.tsx)). In der
  Capacitor-App (`capacitor://`) und in Electron (`file://`) liegt `sw.js`
  ungenutzt im Bundle; dort bringen die eigenen Update-Mechanismen die App
  aktuell.
- **Ab dem ersten Besuch kontrolliert.** `clientsClaim: true` — der frisch
  installierte SW übernimmt sofort die Seite, aus der heraus er installiert
  wurde. Ohne das lief der erste Besuch an ihm vorbei ans Netz: die App-Shell
  lag im Precache, die erst beim Klick geholten Bausteine (PDF-Satz,
  QR-Decoder, Landesvorlagen) aber holte die laufende Seite weiterhin vom
  Server. Wer die App einmal aufrief und dann ins Funkloch fuhr, bekam beim
  ersten PDF-Klick „error loading dynamically imported module" — aus dem
  Einsatz genau so gemeldet. Gehütet vom Szenario „Die PDF entsteht auch ohne
  Netz und ohne Neuladen" (features/uebergabe.feature).
- **Updates ohne Aggressiv-Cache.** `registerType: "prompt"` — eine neue Version
  lädt im Hintergrund und wartet; das Banner „Neue Version verfügbar – Neu laden"
  aktiviert sie erst auf Klick (kein Auto-Reload, damit ein gerade ausgefüllter
  Bogen nicht verlorengeht). `cleanupOutdatedCaches` räumt alte Stände weg.
- **Deep Links bleiben unangetastet.** Die `.well-known`-Dateien
  (AASA/assetlinks) werden weder precacht noch auf die App-Shell umgeleitet
  (`navigateFallbackDenylist`), damit Universal/App Links weiter greifen.
- **Testen.** Der SW greift nur im Produktions-Build, nicht in `npm run dev`.
  Also `npm run build && npm run preview`, dann in den DevTools „Offline"
  aktivieren (oder den Server stoppen) und neu laden.

## Tests

```
npm test              # beide Suiten
npm run test:watch
npm run test:coverage
npm run test:e2e      # Cucumber/Playwright gegen die gebaute Web-App
```

`npm test` fährt zwei Vitest-Projekte ([vitest.config.ts](../vitest.config.ts)):

- **`logik`** — Codec, Datenmodell, Signatur und die App-Helfer. Läuft in Node,
  Dateiendung `.test.ts`.
- **`oberflaeche`** — React-Komponenten mit Testing Library in jsdom,
  Dateiendung `.test.tsx`. Abgedeckt sind der Assistenten-Durchlauf
  ([src/app/app.test.tsx](../src/app/app.test.tsx): Startseite → Schritte →
  Übersicht → Bogen übergeben), das Anlegen einer Einsatz-Sammlung über den
  Dialog (beide Einstiege samt Abbruch) sowie die Schritte mit eigener Logik
  (Einheit, Personal, Fahrzeuge).

Für einen einzelnen Schritt genügt die Bühne aus
[src/test/schritt-buehne.tsx](../src/test/schritt-buehne.tsx) — sie hält den
Bogen im Zustand und hängt den Schritt so ein wie die App (`bogen` + `aendern`).

Zwei Dinge, die jsdom nicht mitbringt und die
[src/test/oberflaeche.ts](../src/test/oberflaeche.ts) bzw. die Vitest-Konfiguration
nachreichen: `<dialog>`-Methoden (`showModal`/`close` — die App öffnet damit
Übergabe-, Namens- und Einsatzwahl-Dialog) und das virtuelle Modul
`virtual:pwa-register`, das sonst erst vite-plugin-pwa im Build liefert.

### Verhaltenstests (Cucumber + Playwright)

`npm run test:e2e` fährt die Gherkin-Szenarien aus [features/](../features) im
echten Browser. Die Suite deckt die Wege ab, die eine Komponente allein nicht
belegen kann — Kodierung, Signatur, Speicher, Druck und Seitenwechsel im
Zusammenspiel:

| Datei | Worum es geht |
| --- | --- |
| [bogen-transport.feature](../features/bogen-transport.feature) | Startseite, Einstieg in den Assistenten, geteilter Link eines alten Bogens (Migration v2→v3) |
| [assistent.feature](../features/assistent.feature) | Alle sechs Schritte, Schrittleiste, OV-Vorschläge, Landesvorlage, Namensimport, Schnelleingabe, Meldekopf-Stärke, Fahrzeuge, Sofortbedarf, Vollständigkeit, Entwurfswiederherstellung |
| [uebergabe.feature](../features/uebergabe.feature) | QR-Code und Vollbild, PDF-Vorschau, PDF-Download, Link teilen — samt Runde „Link erzeugen → öffnen → Herkunft belegt → gegengezeichnet" |
| [vorlagen.feature](../features/vorlagen.feature) | Vorlage speichern, bearbeiten (dauerhaft ändern), umbenennen, Papierkorb, Musterung (Abwesende streichen) |
| [einsatz-sammlung.feature](../features/einsatz-sammlung.feature) | Einsatz anlegen (Dialog, Pflichtfeld, Enter, Esc, Abbruch), Bogen aufnehmen |
| [einsatz-detail.feature](../features/einsatz-detail.feature) | Summen, Vollansicht, Abrücken, Zug-Etikett, Aufteilen/Zusammenführen, Folgemeldung/Historie/Diff, Sammel-PDF, CSV (Übersicht und alle Daten), Papierkorb |
| [einheiten-liste.feature](../features/einheiten-liste.feature) | Einheitenliste einer Großlage: Suche, Sortierung, Qualifikationsfilter, Tabellensicht mit Spaltensortierung und Summenzeile — und dass die Summen des Einsatzes davon unberührt bleiben |
| [daten-und-anzeige.feature](../features/daten-und-anzeige.feature) | Anzeigemodus Dunkel/Feld/Nacht (auch bei dunklem Systemdesign und mit Android-Anmutung), Datensicherung, „Alle Daten löschen", Pflichtangaben, Übungsbögen, kaputter Link |

Der Prüfstand steht in [features/support/haken.ts](../features/support/haken.ts):

- **Gegen den Build, nicht gegen den Dev-Server.** `BeforeAll` baut die App und
  startet `vite preview`. Grund: pdfmake hängt im Dev-Server beim Rendern (siehe
  „PDF" unten) — ohne den Build wäre jeder PDF-Weg ungetestet. Nebenbei läuft die
  Suite so gegen den minifizierten Stand samt Service Worker.
  `EEB_SERVER=dev` schaltet auf den Dev-Server um, `EEB_BASE_URL=…` hängt sich an
  einen bereits laufenden Server, `EEB_BROWSER=webkit` fährt die Suite als
  iOS-WKWebView-Näherung.
- **Feste Startzeit (20.05.2025).** Jeder Kontext bekommt die Uhr auf diesen Tag
  gestellt und läuft von dort normal weiter. Der eingefrorene v2-Bogen aus
  `features/fixtures.ts` hat den Stand 14.05.2025, und die Datenschutzfrist
  anonymisiert Personaldaten 90 Tage nach dem Stand — mit der echten Uhr sähen
  die Szenarien statt „Rudolph" nur noch „Einsatzkraft 1", und zwar seit dem
  12.08.2025. Eine Fixture aus Bytes kann nicht mitaltern, also altert der
  Prüfstand nicht mit.
- **Wachhund gegen Systemdialoge.** Jedes `window.prompt/confirm/alert` lässt das
  Szenario scheitern — in der iOS-App bleiben sie unbeantwortet (siehe oben,
  „Rückfragen").
- **Portprüfung vor dem Start.** Ist Port 5273 belegt, bricht die Suite mit
  Klartext ab, statt zu laufen. Der Grund ist eine teure Falle: `vite
  --strictPort` beendet sich bei belegtem Port still, und die Suite testet dann
  gegen den FREMDEN Server unter derselben Adresse — im schlimmsten Fall gegen
  den Build eines anderen Verzeichnisses (Haupt-Repo statt Worktree). Alte
  Szenarien werden grün, nur die zur neuen Arbeit scheitern, und zwar mit
  „Element nicht gefunden" statt mit dem wahren Grund. Damit es überhaupt nicht
  dazu kommt, beendet `AfterAll` die ganze Prozessgruppe des Servers (`npx`
  startet vite als Kind — ein Signal an npx allein ließe ihn weiterlaufen) und
  wartet auf sein Ende, bevor cucumber aussteigt.

Zwei Fallen beim Schreiben neuer Schritte:

- **Auswahllisten über den Namen, Eingabefelder über das Label.** Auswahllisten
  tragen ihren Feldnamen als `aria-label` (Zusicherung aus
  [beschriftungen.feature](../features/beschriftungen.feature)) — dort greift
  `getByLabel(..., { exact: true })`. Bei einem Textfeld im umschließenden
  `<label>` wandert dagegen der eingegebene Inhalt in den zugänglichen Namen:
  ein Schritt darauf fände das Feld nur, solange es leer ist. Eingaben sucht
  deshalb das Label, dessen Text mit dem Feldnamen beginnt
  ([oberflaeche.steps.ts](../features/schritte/oberflaeche.steps.ts)).
- **Schaltflächen exakt treffen.** Namen werden `exact` verglichen — sonst fängt
  „Löschen" auch „Alle Daten löschen" aus der Fußzeile ein.

## Einsatz-Sammlung (Meldekopf)

Fremde Bögen werden lokal unter einem Einsatz/einer Übung gesammelt (Gegenstück
zu „Meine Vorlagen" für die eigene Einheit). Reine Logik ist von der
localStorage-Hülle getrennt und unit-getestet.

- [vendor/bos-meldekopf/src/einsaetze.ts](../vendor/bos-meldekopf/src/einsaetze.ts) — Speicher, Fingerabdruck
  (`einheitSchluessel`), Dedupe über inhaltsbasierte Eintrags-ID, Revisions-Historie
  (neueste je Einheit zählt), Zug-Etikett je Einheit, Import/Merge.
- [vendor/bos-meldekopf/src/aufteilen.ts](../vendor/bos-meldekopf/src/aufteilen.ts) — Bogen aufteilen: Personal,
  Fahrzeuge und (im Meldekopf-Modus) die Stärkezahlen auf Rest und abgeteilten
  Teil verteilen; Kraftstoff bleibt beim Rest, die Verpflegungszahl zieht mit
  der Stärke um. Oberfläche in
  [src/app/aufteilen-ui.tsx](../src/app/aufteilen-ui.tsx).
- [vendor/bos-meldekopf/src/zusammenfuehren.ts](../vendor/bos-meldekopf/src/zusammenfuehren.ts) — Gegenstück: Teile
  wieder zu einer Meldung verschmelzen. Personal und Fahrzeuge werden
  zusammengelegt (nicht entdoppelt — Teile einer Aufteilung sind
  überschneidungsfrei), Sofortbedarf summiert, Ja/Nein-Angaben mit ODER
  verknüpft. Ist ein Teil nur als Stärke gemeldet, führt das Ergebnis die Summen
  als Zahlen und behält die bekannten Namen als Ansprechpartner. Oberfläche in
  [src/app/zusammenfuehren-ui.tsx](../src/app/zusammenfuehren-ui.tsx).
- [src/app/eintrag-zeiten.ts](../src/app/eintrag-zeiten.ts) — App-seitige
  Erweiterung des Eintrags um Eintreffzeit, Abrückzeit und eine Notiz der
  Führungsstelle (Modul-Augmentation von `MeldeEintrag`, die Felder reisen als
  JSON mit der Sammlung; der Kern reicht unbekannte Felder durch). Dazu die
  Statusänderung mit Zeitstempel, das Erben von Eintreffzeit und Notiz durch
  eine Folgemeldung und die Meldung eines vollen Speichers
  (`SpeicherVollFehler`) — ein `setItem`, das still scheitert, darf nie als
  „gespeichert" erscheinen. Bewusst hier und nicht im Submodul: die Felder
  sind Führungsstellen-Sicht des Erfassungsbogens, kein Bestandteil des
  Meldeformats.
- [src/app/auswertung.ts](../src/app/auswertung.ts) — Summen über die aktuell
  anwesenden Einheiten (`aggregiere`) und Zwischensummen je Zug
  (`aggregiereNachZug`), aufgebaut auf denselben abgeleiteten Werten wie die
  Einzelsicht.
- [src/app/einheiten-liste.ts](../src/app/einheiten-liste.ts) — Suche (alle
  Wörter müssen treffen, Groß/Klein und Akzente egal) und umschaltbare
  Sortierung (Name / Eintreffzeit / Zug / Organisation) der Einheitenliste.
  Betrifft nur die Anzeige; die Summen rechnen unverändert über alle
  anwesenden Einheiten.
- [src/app/einsatz-transport.ts](../src/app/einsatz-transport.ts) — Export/Import
  als JSON-Datei sowie Import aus dem in Sammel-PDFs eingebetteten JSON (pako).
- [src/app/export-stand.ts](../src/app/export-stand.ts) — merkt je Einsatz,
  welche Meldungen beim letzten Export schon in der Sammlung standen
  (Kennungen, nicht Empfangszeiten: importierte Bögen tragen fremde Zeiten).
  Darauf beruht das Kästchen „Nur neue Bögen seit dem letzten Export", das alle
  vier Ausgabewege der Einsatzansicht umschaltet. Verbucht wird erst nach
  gelungenem Export; ein abgebrochenes Share-Sheet zählt nicht.
- [src/app/qr-stapel.ts](../src/app/qr-stapel.ts) — viele QR-Bilder auf einmal
  (Mehrfachauswahl oder Ordner). Liest die Dateien nacheinander (parallel wären
  n entpackte Bitmaps gleichzeitig im Speicher), sammelt Teile mehrteiliger
  Bögen über den ganzen Stapel hinweg nach ihrer Bogen-Kennung — die Reihenfolge
  im Ordner sagt nichts — und liefert einen Bericht statt einer Erfolgsmeldung:
  Funde, Dateien ohne Bogen und unvollständige Sätze samt fehlender Teilnummern.
  Nimmt im Gegensatz zum Einzelscan bewusst keine Rückfrage je Bogen entgegen
  (dreißig Bilder wären dreißig Dialoge): gleicher Inhalt wird übersprungen,
  neuer Inhalt derselben Einheit stapelt sich als Fassung in die Historie.
  Ordnerauswahl gibt es nur am Rechner — Mobilbrowser kennen `webkitdirectory`,
  öffnen aber trotzdem den Dateipicker, deshalb der Zeigergerät-Test in
  [src/app/einsaetze-ui.tsx](../src/app/einsaetze-ui.tsx).
- [src/app/pdf-stroeme.ts](../src/app/pdf-stroeme.ts) — Datenströme einer PDF
  roh lesen (ohne PDF-Parser); Grundlage für den Import aus PDFs.
- [src/app/qr-boegen.ts](../src/app/qr-boegen.ts) — QR-Texte → Bögen ohne
  laufenden Scan: Teile werden über ihre Prüfsumme gruppiert (Reihenfolge egal),
  unvollständige Sätze fallen raus. Signaturstatus und roher Payload reisen mit,
  damit eine importierte Fremdmeldung weitergereicht werden kann.
- [src/app/pdf-bilder.ts](../src/app/pdf-bilder.ts) /
  [src/app/pdf-qr.ts](../src/app/pdf-qr.ts) — Rückfallebene beim Laden einer
  PDF **ohne** eingebettetes JSON: die Bild-Objekte der PDF als Pixel lesen und
  den QR-Code darin durch denselben Decoder schicken wie Kamera und Foto.
  Bewusst ohne PDF-Renderer; abgedeckt sind die Bildformate, die pdfmake für
  unsere QR-Codes erzeugt (8 Bit, DeviceRGB/DeviceGray, FlateDecode).
- [src/app/einsatz-csv.ts](../src/app/einsatz-csv.ts) — CSV-Übersicht für die
  Lagekarte: eine Zeile je anwesender Einheit plus Summenzeile.
- [src/app/bogen-csv.ts](../src/app/bogen-csv.ts) — CSV mit **allen** Feldern,
  für den Einzelbogen wie für die ganze Sammlung. Langformat mit
  `Satzart`-Spalte (Einheit / Person / Fahrzeug), weil ein Bogen nicht flach ist:
  eine Einheit hat n Personen und m Fahrzeuge. Der Kontext-Block vorne
  (Einsatz, Einheit, Teil, Zug, Stand, Übung) wiederholt sich auf jeder Zeile,
  damit eine in Excel gefilterte Sicht für sich lesbar bleibt. Anders als die
  Übersicht enthält er auch abgerückte/aufgegangene Einheiten — die
  `Status`-Spalte hält sie auseinander. Formatgrundlagen (Semikolon, UTF-8-BOM,
  Dezimalkomma für Excel(DE)) stehen in [src/app/csv.ts](../src/app/csv.ts).
- Die Excel-Liste im Format „Oldenburg" (`oldenburg-xlsx.ts` samt eigenem
  XLSX-Schreiber `xlsx.ts`) gab es von 2026-09-29 bis 2026-11-03. Sie ist
  ausgebaut: die Gegenstelle liest Bögen über den Link (VBA-Portierung in
  `vendor/eeb-format/ports/`) selbst in ihre Tabelle ein. Arc42 ADR-001 hält die
  Entscheidung für den Schreiber als zurückgezogen fest.
- [src/app/einsaetze-ui.tsx](../src/app/einsaetze-ui.tsx) — Liste, Detailansicht
  (Summen, Zwischensummen, Einheitenliste mit Suche/Sortierung und
  Status/Historie), Sammeln per Scan/Datei/manuell.

Kernregeln: Historie stapeln (tägliche Neumeldung = neue Revision), Zuordnung per
Fingerabdruck (vorgeschlagen, vom Menschen bestätigt/überschrieben), Idempotenz
(gleicher Bogeninhalt erzeugt keine zweite Revision). Die optionalen Felder
`zugEtikett`, `teilEtikett` und `stammtVon` bleiben abwärtskompatibel — alte
Sammlungen ohne sie laden unverändert.

**Aufteilen.** Wird ein Zug zerrissen oder steht ein Fachberater plötzlich
einzeln, entstehen aus einer Meldung zwei: der Rest wird als neue Revision
derselben Einheit fortgeschrieben (die Diff-Ansicht zeigt die Abgänge dadurch
von selbst), der abgeteilte Teil kommt als eigene Meldung dazu. Damit sich beide
nicht als Revision überschreiben, hängt an seinem Fingerabdruck ein `|teil:N`;
`teilEtikett` benennt ihn in Liste, CSV und Sammel-PDF. Beide Bögen entstehen
lokal, tragen also bewusst **keine** Signatur und keinen Herkunfts-Payload der
Ursprungsmeldung — die deckten den veränderten Inhalt nicht mehr. Die signierte
Ursprungsfassung bleibt in der Historie.

**Zusammenführen.** Sammelt sich der Zug wieder, nimmt eine Meldung die anderen
auf: das Ziel bekommt eine neue Revision mit allem darin, die eingegliederten
Teile bleiben mit ihrer Historie stehen. Ihr Status wird `AUFGEGANGEN` — bewusst
nicht `ABGERUECKT`, denn abgerückt wären sie ein Abgang, den es nie gab; sie
stecken jetzt in den Zahlen des Ziels. Aus den Summen fallen sie so oder so
(`aktuelleMeldungen` zählt nur `ANWESEND`), doppelt gezählt wird nichts.
Zusammengeführt wird nur innerhalb einer Einheit (gleicher Stamm-Fingerabdruck):
zwei verschiedene Einheiten zu verschmelzen wäre kein Zusammenführen, sondern
Datenverlust.

Eine Falle steckt in der Revisionsreihenfolge: `istNeuer` wertet den Stand
minutengenau und erst bei Gleichstand die Empfangszeit. Aufteilen und gleich
wieder Zusammenführen fällt in dieselbe Minute — und bei schnellen Geräten in
dieselbe Millisekunde. Dann bliebe die ALTE Fassung Revisionskopf und die Summen
zeigten den Zustand vor der Änderung. Beide Mutationen setzen die Empfangszeit
deshalb über `ablosendeEmpfangszeit` einen Millisekundenschritt über alle
bisherigen Fassungen derselben Einheit.

## Desktop-App (Electron)

Die App prüft beim Start automatisch auf neue Versionen (electron-updater gegen
das neueste GitHub-Release), lädt Updates im Hintergrund und installiert sie
nach Bestätigung bzw. beim nächsten Beenden. Offline-Starts bleiben ungestört.
Auf macOS setzt das Installieren von Updates eine signierte App voraus
(Signierung/Notarisierung aktiviert sich im Workflow automatisch, sobald die
Apple-Secrets wie bei S1-Control hinterlegt sind).

Der macOS-Job liegt derzeit still (`if: false` an `build-mac` in
[release.yml](../.github/workflows/release.yml)): der Zertifikatsimport auf dem
Runner bricht ab und riss bis dahin das ganze Release mit — auch für Windows,
Linux und Android. Releases enthalten deshalb vorerst kein `.dmg`.

Jeder Push auf `main` baut automatisch ein Release mit Datums-Version
([release.yml](../.github/workflows/release.yml), Aufbau wie bei
[S1-Control](https://github.com/wattnpapa/S1-Control)). Lokal:

```
npm run electron:dev     # Entwicklung: Vite-Dev-Server im Electron-Fenster
npm run electron:build   # Paket für die eigene Plattform → release/
```

Der Hauptprozess ([electron/main.js](../electron/main.js)) lädt die unveränderte
Web-App aus `dist/` — kein Node-Zugriff im Renderer, externe Links öffnen im
System-Browser. Die Kamera (QR-Scan) wird dort ausdrücklich freigegeben.

### Windows: x64 **und** ARM64

Für Windows entstehen zwei Installer. Auf ARM-Geräten (Snapdragon X u. Ä.)
läuft ein x64-Paket nur emuliert, und emulierte Apps kommen dort nicht an die
Kamera — der QR-Scan bliebe schwarz, eine Kameraauswahl gäbe es nicht, weil das
System gar keine Kamera meldet. Deshalb baut der Workflow beide Architekturen.

electron-updater kennt unter Windows nur eine `latest.yml`. Damit sich eine
ARM64-Installation nicht beim nächsten Update selbst durch das x64-Paket
ersetzt, gibt es einen zweiten Kanal: `latest-arm64.yml`
([ensure-update-metadata.cjs](../scripts/ensure-update-metadata.cjs) legt sie
an, [main.js](../electron/main.js) liest sie auf ARM64).

## Mobile Apps (Android & iOS)

Beide Apps entstehen per [Capacitor](https://capacitorjs.com) aus derselben
Web-App ([android/](../android/), [ios/](../ios/)) und sind plattformgerecht
gestylt: iOS nach Apple HIG (Dark Mode, Dynamic Type, 44pt-Touch-Ziele),
Android nach Material Design 3 (Farbrollen, Type Scale, 48dp-Touch-Ziele).

- **Android**: signierte APK bei jedem Release (minSdk 26 / Android 8.0).
- **iOS**: Build über Xcode (`npm run ios:sync && npm run ios:open`);
  App-Store-/TestFlight-Einreichung ist in Vorbereitung ([TODO.md](TODO.md)).

Die QR-Codes enthalten `https://erfassungsbogen.app/#<Payload>` — als
Universal/App Link öffnet der Scan mit der Systemkamera direkt die installierte
App, ohne App die Web-App (AASA/assetlinks unter
[public/.well-known/](../public/.well-known/)). Datenschutzerklärung für die
Stores: [public/datenschutz.html](../public/datenschutz.html).

### Übergabe ans Nachbargerät (AirDrop / Quick Share)

Der Übergabe-Dialog bietet neben QR, PDF und Link einen Weg „An Gerät in der
Nähe senden": Er legt den vollständigen Bogen-Link ins System-Share-Sheet, wo
AirDrop bzw. Quick Share stehen — beides läuft ohne Netz und ohne Kopplung, der
Empfänger tippt den Link an und landet über den Universal/App Link in der App.
Nativ übernimmt das Capacitor-Plugin, im Browser die Web Share API; ohne beides
(Desktop-Chrome unter Linux, Electron) erscheint der Weg gar nicht erst
(`shareSheetVerfuegbar()` in [src/app/nativ.ts](../src/app/nativ.ts)).

**Warum kein NFC:** Die Web NFC API kann kein Handy-zu-Handy — `NDEFReader`
liest und schreibt nur NFC-Tags, Peer-to-Peer ist nicht Teil der Spezifikation,
und Android Beam (das einzige Verfahren, das das je konnte) ist seit Android 14
entfernt. Dazu läuft Web NFC nur in Chromium auf Android; WebKit hat es nie
bekommen, iOS fällt also komplett aus. Ein NFC-**Tag** als Datenträger ginge,
wäre aber ein Rückschritt: gemessen über die 239 Übungsbögen liegt die
signierte Nutzlast im Median bei 562 Bytes (p90 708, max 1837) — auf einen
NTAG215 (~492 B nutzbar) passen 23 %, auf einen NTAG216 (~872 B) 93 %, während
ein einzelner QR-Code heute schon mehr trägt.

## Datenmodell & QR-Codec (Schema v3)

- [datenmodell.md](datenmodell.md) — Datenmodell und Binärformat „EEB2"
- [vendor/eeb-format/src/model.ts](../vendor/eeb-format/src/model.ts) — plattformneutrale TypeScript-Typen
- [vendor/eeb-format/src/codec.ts](../vendor/eeb-format/src/codec.ts) — Encoder und Decoder (plattformneutral, Kompression injizierbar)
- [vendor/eeb-format/src/qr-node.ts](../vendor/eeb-format/src/qr-node.ts) — QR-Erzeugung als SVG/PNG für Node/Electron
- [vendor/bos-vokabulare/src/thw.ts](../vendor/bos-vokabulare/src/thw.ts) — THW-Vokabular (StAN Stand 01.07.2026)
- [scripts/qr-demo.ts](../scripts/qr-demo.ts) — End-to-End-Test: Bogen → QR-PNG → jsQR-Scan → Decoder → identisch (`npm run demo`; Ausgabe in `examples/`)
- [src/app/qr-decoder.ts](../src/app/qr-decoder.ts) — QR-Lesen im Browser: ZXing
  (WebAssembly, `zxing-wasm`, Datei im Bundle und PWA-Precache) mit jsQR als
  Rückfallebene (Electron lädt über `file://`, dort scheitert der WASM-Abruf).
  Der Live-Scanner ([src/app/qr-scanner-web.tsx](../src/app/qr-scanner-web.tsx))
  fordert 1920×1080 an (Browser-Standard ohne Wunsch: 640×480) und dekodiert
  nur den Suchrahmen in Kameraauflösung (`suchAusschnitt` in
  [src/app/kamera.ts](../src/app/kamera.ts)). Gemessen an 144 synthetischen
  Kameraposen liest ZXing so ab 2 px je QR-Modul in 100 % der Bilder; jsQR im
  ganzen, auf 640 px verkleinerten Bild erst ab 3,6 px je Modul und dann in
  8–50 %. Für einen Bogen-Code vom Handydisplay heißt das: Er muss nur noch
  ein Fünftel statt vier Fünftel der Bildbreite füllen.

Kern der Kompression: organisationsspezifische Vokabulare mit 1-Byte-Codes und
Freitext-Ausweg, BCD-Telefonnummern, abgeleitete statt gespeicherter Werte
(Stärke, M/W/D), Deflate. Ein voller THW-Bogen (20 Personen, 6 Fahrzeuge)
passt so in einen QR-Code von ca. 4,5 × 4,5 cm (Version 18, ECC M), die
Meldekopf-Schnellerfassung in ca. 2,9 × 2,9 cm.

**Abwärtskompatibilität:** Schemaänderungen sind immer migrierbar — QR-Codes
und JSON-Dateien älterer Schema-Versionen (ab v2) bleiben lesbar.

## Vorbelegungen in Schritt 1 (Stärkeplätze & Fahrzeuge)

Beim Anlegen einer Einheit lassen sich Personal-Sollplätze und Fahrzeuge
vorbelegen. Es gibt zwei Quellen:

- **THW (code-basiert, StAN-konform):** an den Einheitstyp gekoppelt, gepflegt in
  [vendor/bos-vokabulare/src/thw-stan-personal.ts](../vendor/bos-vokabulare/src/thw-stan-personal.ts)
  und [thw-stan-fahrzeuge.ts](../vendor/bos-vokabulare/src/thw-stan-fahrzeuge.ts).
- **Landesvorlagen (freitext-basiert, aus den Übungsbögen abgeleitet):** für
  alle übrigen Organisationen außer Polizei, Bundespolizei und Bundeswehr.
  Logik in [src/vokabulare/landesvorlagen.ts](../src/vokabulare/landesvorlagen.ts),
  UI in `SchrittEinheit` ([src/app/schritte/einheit.tsx](../src/app/schritte/einheit.tsx)):
  erst Bundesland, dann Einheit wählen → Einheitstyp, Stärkeplätze (Namen offen)
  und Fahrzeuge (ohne Kennzeichen/Funkrufname) werden gesetzt. Die Einheitenliste
  ist nach Regelwerk gruppiert, weil unter derselben Organisation und demselben
  Bundesland mehrere nebeneinanderstehen können – in Niedersachsen etwa die
  KatS-StAN, die Nds. Feuerwehrverordnung und (für das DRK) die Gliederung der
  Bereitschaft.

**Konvention – Landesvorlagen pflegen sich selbst:** Jeder Übungsbogen unter
`examples/<bereich>/<bundesland>/*.json` wird beim Build per `import.meta.glob`
eingelesen und steht automatisch als Landesvorlage der darin angegebenen
Organisation und des Bundeslands zur Verfügung. Ein **neues Bundesland** ist nur
ein neuer Unterordner, eine **neue Einheit** nur eine weitere JSON-Datei – beide
erscheinen ohne Codeänderung. Kommen also künftig weitere StAN-Unterlagen oder
Landesverordnungen als Übungsbögen hinzu (erzeugt von
`scripts/kats-*-beispielboegen.mts` bzw. `scripts/fw-*-beispielboegen.mts`), sind
sie damit auch als Vorlage verfügbar. Anzeigenamen werden bei Bedarf in
`BUNDESLAND_LABEL` bzw. `BEREICH_LABEL` (in `landesvorlagen.ts`) ergänzt;
unbekannte Ordner werden sonst kapitalisiert angezeigt.

Ein **neuer Bereich** ist die einzige Änderung, die Code braucht: Er muss in
`BEREICHE` (in `landesvorlagen.ts`) eingetragen und in den Glob-Mustern ergänzt
werden. Damit bleiben die organisationseigenen Beispiele ohne Landesgliederung
(`examples/thw/`, `examples/dlrg/`) außen vor – sie gelten bundes- bzw.
verbandsweit und sind keine Landesvorlagen. Ein Bereich muss nicht
landesrechtlich sein: `examples/drk/niedersachsen/` (erzeugt von
`scripts/drk-nds-beispielboegen.mts`) bildet die Gliederung einer
DRK-Bereitschaft ab, die je Landesverband aufgestellt ist und deshalb ebenfalls
an einem Bundesland hängt.

## Taktische Zeichen (DV 102)

Die Zeichen neben jedem Fahrzeug und der „Avatar" der Einheit stammen aus der
Sammlung **[jonas-koeritz/Taktische-Zeichen](https://github.com/jonas-koeritz/Taktische-Zeichen)**
von Jonas Köritz, **CC BY 4.0**.

Das Release-Archiv trägt keine eigene Lizenzdatei — es ist ein Bauergebnis
desselben Repositorys und steht damit unter dessen Lizenz. Die Sammlung war bis
Februar 2021 anders lizenziert; seither gilt CC BY 4.0. Daraus folgt für uns:
Urheber, Lizenz und Fundstelle sind zu nennen, und weil das Holskript die
SVG-Dateien verändert (Schrift entfernt, `viewbox` → `viewBox`), ist auch die
Bearbeitung anzugeben. Beides steht im Kopf der erzeugten Datei
`vendor/bos-taktische-zeichen/src/symbole.ts` und in den Bildunterschriften der
Inhaltsseiten.

**Warum eingebacken und nicht als npm-Abhängigkeit:** Das Projekt liefert kein
npm-Paket. Sein Repository hat keine `package.json`, die Zeichen sind
Jinja2-Vorlagen, die zum Bauen j2cli, Inkscape und optipng brauchen —
ausgeliefert wird ausschließlich ein Release-Zip mit fertigen SVG/PNG. Die
einzigen npm-Pakete namens `taktische-zeichen-*` gehören zur Bibliothek von
phjardas, die hier vorher im Einsatz war. Ein Nachladen zur Laufzeit scheidet
ohnehin aus: die Zeichen müssen offline und synchron da sein (Oberfläche *und*
PDF-Bau), und ein Download im Build würde offline-Builds brechen.

Ablauf stattdessen:

- [vendor/bos-taktische-zeichen/scripts/holen.mts](../vendor/bos-taktische-zeichen/scripts/holen.mts)
  holt eine festgeschriebene Release-Version, wirft den je Datei eingebetteten
  Base64-Font raus (26 kB → ~800 B) und schreibt alles in eine generierte Datei
  [vendor/bos-taktische-zeichen/src/symbole.ts](../vendor/bos-taktische-zeichen/src/symbole.ts)
  (375 Zeichen, ~300 kB roh / ~15 kB gzip).
- **Von Hand aktualisieren:** `npm run zeichen -- v2.1.0`, dann Diff ansehen und
  `npm test`. Ohne Argument gilt die im Skript festgeschriebene Version.
- **Automatisch:** [.github/workflows/taktische-zeichen.yml](../.github/workflows/taktische-zeichen.yml)
  schaut montags 04:00 UTC nach, ob es dort ein neueres Release gibt. Wenn ja:
  neu holen, festgeschriebene Version mitziehen, Typecheck + Tests — und nur bei
  Grün nach `main` committen. Weil ein Push mit dem `GITHUB_TOKEN` absichtlich
  keine `on: push`-Workflows auslöst, stößt der Lauf `release.yml` zum Schluss
  ausdrücklich per `workflow_dispatch` an (die dokumentierte Ausnahme; ein PAT
  ist nicht nötig). Die Zusammenfassung des Laufs listet neue und weggefallene
  Zeichen.

Die Tests in [vendor/bos-taktische-zeichen/src/zeichen.test.ts](../vendor/bos-taktische-zeichen/src/zeichen.test.ts)
sind das Sicherheitsnetz dieser Automatik: sie laufen über beide
Zuordnungstabellen, prüfen für jede Organisation den Rückfallweg und schlagen
an, wenn ein Zeichen wieder einen Font mitschleppt. Benennt die Sammlung etwas
um, scheitert der Lauf — statt still aufs Grundzeichen zurückzufallen.

Gerät von Partnern steht nicht in der Farbe der Einheit: Trägt ein Fahrzeug
`zeichenfarbe` (Schema 13), reicht die Brücke `farbe: "kommunal"` oder `"grau"`
weiter. Die Sammlung führt eigene orange Kommunalzeichen (MTW, Anhänger,
Mehrzweckarbeitsboot …); wo sie den Typ nicht kennt, wird das Zeichen der
Organisation umgefärbt, mit schwarzem Rand, schwarzer Schrift und ohne den
Schriftzug „THW".

Die Zuordnung liegt in [vendor/bos-taktische-zeichen/src/zeichen.ts](../vendor/bos-taktische-zeichen/src/zeichen.ts)
und arbeitet in drei Stufen: fester THW-Vokabular-Code → benanntes Zeichen;
sonst Namenssuche über Dateiname und Titel im Bereich der Organisation; sonst
Grundzeichen (Kfz, Anhänger, Boot …) in der Organisationsfarbe, beschriftet mit
dem Kurzzeichen. Die dritte Stufe entspricht dem, was der Bogen vor dem
Umstieg immer gezeichnet hat.

## Vorschlagsfelder (Suche mit Freitext-Ausweg)

Listen, die zu lang für ein `<select>` sind, laufen über
`VorschlagFeld` in [src/app/schritte/bausteine.tsx](../src/app/schritte/bausteine.tsx):
ein Eingabefeld, das ab dem ersten Zeichen eine eigene Vorschlagsliste aufklappt
(Pfeiltasten, Enter, Escape, Klick). Bewusst **keine** native `<datalist>` —
Safari/iOS zeigt deren Vorschläge praktisch nicht. Gefiltert und sortiert wird
vom Aufrufer, weil jede Liste nach eigenen Feldern sucht. Genutzt von:

- **Ortsverband** (Schritt 1): Auswahl füllt Kürzel, Telefon, eMail sowie
  Regionalstelle und Landesverband mit.
- **Funktionen** (Schritt 3): trägt einen **Code** ein — kompakt im QR.
- **Weitere Qualifikationen** (Schritt 3): trägt **Freitext** ein (THW: die
  Qualifikationen aus THWin); die DLRG-Ausbildungskennzahlen sind reine
  Tipphilfe. Berufe gehören hier nicht hinein.
- **Berufe** (Schritt 3, unter den Qualifikationen): trägt **Freitext** mit
  dem Präfix `Beruf: ` in dasselbe Bogenfeld `zusatzqualifikationen` ein
  (`src/app/beruf.ts`); die Berufsliste ist Tipphilfe. Ein eigenes Feld im
  Bogen hieße Schema-Sprung im Transportformat — das Präfix trennt die beiden
  Eingabefelder, und jeder andere Leser (alter App-Stand, Meldekopf-Filter)
  sieht den Klartext „Beruf: Elektroniker/in". PDF-Tabelle „weitere interne /
  externe Qualifikationen" führt beides (Berufe als Block hinter den
  Qualifikationen), die CSV bekommt eine eigene Spalte „Berufe" ohne Präfix.

Eigene Eingaben bleiben überall möglich: Enter ohne markierten Vorschlag
übernimmt sie, der Knopf „+ eigener Text" auch dann, wenn die Liste Treffer
zeigt.

**Barrierefreiheit:** Das Feld folgt dem ARIA-Muster „Combobox mit
Listen-Autovervollständigung" (ARIA 1.2) — `role="combobox"`,
`aria-expanded`, `aria-autocomplete="list"`, dazu `role="listbox"` mit
`role="option"`-Zeilen. Der Fokus bleibt immer im Eingabefeld; markiert wird über
`aria-activedescendant`, weshalb die Zeilen kein `tabindex` tragen.
`aria-controls` steht nur bei offener Liste — ein Verweis auf ein Element, das
nicht im Dokument ist, wäre ein Fehler (axe: `aria-valid-attr-value`). Die
Trefferzahl kommt über eine Statuszeile mit der Klasse `.nur-vorlesen`
(aus dem Bild genommen, aber im Baum): dass sich die Anzahl beim Tippen ändert,
verrät sonst nichts. Abgesichert in
[src/app/schritte/personal.test.tsx](../src/app/schritte/personal.test.tsx) —
dort gilt: Zeilen immer über die Listbox suchen, weil die nativen Auswahllisten
der Personenkarte eigene `<option>`-Elemente mit derselben Rolle mitbringen.

### Generierte Vokabulare dieser Felder

| Ziel | Generator | Quelle |
| --- | --- | --- |
| [vendor/bos-vokabulare/src/berufe.ts](../vendor/bos-vokabulare/src/berufe.ts) — 3512 Berufsbezeichnungen | `npm run vokabular:berufe` | `scripts/quellen/kldb-2010-berufe.csv`, `scripts/quellen/berufenet-berufe.csv` |
| [vendor/bos-vokabulare/src/thw-funktionen-ergaenzung.ts](../vendor/bos-vokabulare/src/thw-funktionen-ergaenzung.ts) — 145 THW-Funktionen | `npm run vokabular:thw-funktionen` | `scripts/quellen/thw-funktionen.csv` |

**Berufe** kommen aus zwei Verzeichnissen der Bundesagentur für Arbeit. Die
Klassifikation der Berufe 2010 (Ebene der Berufsuntergruppen) liefert die
Sachgebiete („Altenpflege", „Kraftfahrzeugtechnik"). Deren amtliche
Bezeichnungen sind auf 44 Zeichen gekürzt
(„Berufe Maschinenb.&Betriebst.(son.spez.Tät.)"); der Generator löst die
Abkürzungen auf und bricht ab, wenn eine unbekannte übrig bleibt — das
Abkürzungsverzeichnis muss also vollständig bleiben.

BERUFENET („Berufe von A bis Z") liefert die Bezeichnungen, mit denen Menschen
ihre Qualifikation selbst benennen („Notfallsanitäter/in",
„Kraftfahrzeugmechatroniker/in - Nutzfahrzeugtechnik"). Übernommen werden alle
Berufsgruppen bis auf die beiden Studienfach-Gruppen: ein Studienfach ist kein
Beruf, und die zugehörigen Berufe stehen ohnehin unter „Tätigkeiten nach
Studium". `BERUFENET_GRUPPEN` im Generator entscheidet darüber; eine dort
unbekannte Gruppe bricht den Lauf ab. Die Quelldatei entsteht aus
`https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1/berufe?page=…&bg=…`
(Header `X-API-Key: infosysbub-berufenet`, 20 Treffer je Seite) und ist
eingecheckt — der Generator geht nicht ins Netz.

Berufe tragen **keine Codes**: ein Beruf wandert als Freitext mit dem Präfix
`Beruf: ` in den Bogen (Feld `zusatzqualifikationen`, s. o.), damit das
QR-Format unberührt bleibt. Die Liste hängt als eigener Chunk
(~137 KB, gzip ~30 KB) am Personal-Schritt, nicht am Start-Bundle.

**THW-Funktionen** ergänzen die Handredaktion in `thw.ts` (Codes 1–102, geläufige
Funktionen mit eigenen Kurzformen) um die Inlandsbereiche der THW-Funktionsliste
(Codes ab 200, amtliche Kurzbezeichnungen). Abgelaufene Funktionen und die
Auslandsbereiche (SEEBA, SEEWA, HCP …) bleiben draußen. `THW_FUNKTIONEN_ALLE`
fügt beides zusammen — das nutzt die App.

### Handredigierte Vokabulare dieser Felder

**DLRG-Ausbildungskennzahlen**
([vendor/bos-vokabulare/src/dlrg-qualifikationen.ts](../vendor/bos-vokabulare/src/dlrg-qualifikationen.ts))
stehen bei „Weitere Qualifikationen" als einzige Tipphilfe, sobald die Einheit
als DLRG geführt wird — 56 Einträge aus sechs Fachbereichen, aus der Legende einer
DLRG-Übersicht abgeschrieben (es gibt keinen maschinenlesbaren Datensatz). Wie
die Berufe tragen sie **keine Codes**: die Qualifikation wandert als Freitext in
den Bogen, das QR-Format bleibt unberührt.

Ein Eintrag führt Kennzahl und Bezeichnung („411 Wasserretter (Fachausbildung
Wasserrettungsdienst)"), weil DLRG-Listen über die Zahl geführt werden, ein
fremder Meldekopf sie aber nicht kennt. Der Fachbereich („Tauchen", „IuK", …)
ist der `zusatz` des Vorschlags: er erscheint nur in der Liste, wird aber
mitgesucht — „Tauchen" holt so alle Tauchausbildungen, obwohl das Wort in keiner
Bezeichnung steht. Diesen zweiteiligen Weg gibt es nur für Freitext-Tipphilfen
mit Objektform (`FreitextVorschlag` in
[src/app/schritte/bausteine.tsx](../src/app/schritte/bausteine.tsx)); Listen aus
bloßen Strings wie die Berufe bleiben unverändert.

**Codes sind append-only.** Der Funktionsgenerator liest die bereits erzeugte
Datei und behält jede vorhandene Bezeichnung→Code-Zuordnung; nur neue
Bezeichnungen bekommen Codes hinter dem bisherigen Maximum. Fällt eine Funktion
aus der Quelle, bleibt ihr Code reserviert (der Generator meldet das) — sonst
würden gespeicherte Bögen und alte QR-Codes still umgedeutet. Dass keine
Funktion doppelt geführt wird, sichert `vendor/bos-vokabulare/src/thw.test.ts` ab.

## Offene Punkte

Siehe [TODO.md](TODO.md) (Gerätetests, App Store Connect,
Deep-Link-Verifizierung) — danach: weitere BOS-Vokabulare, THW-OV-Verzeichnis
vervollständigen.
