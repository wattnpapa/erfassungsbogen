# Scan-Prototyp: Papierbogen aus Foto oder Scan einlesen

Versuchsaufbau, nicht Teil der App. Er beantwortet die Frage, ob sich ein
fotografierter oder gescannter Erfassungsbogen im Browser ohne Internet in
Daten zurückverwandeln lässt, und zwar für die zwei Fälle, die kein QR-Code
abdeckt: den von Hand ausgefüllten Blanko-Vordruck und maschinell ausgefüllte
Ausdrucke ohne QR-Code.

## Was er tut

1. **Bogen finden** (`blattFinden` in `bild.ts`). Gesucht werden Tabellenzellen:
   weiße Flächen, die von dünnen Linien umschlossen sind. Ihre äußersten Ecken
   ergeben das Viereck des Bogens. Das braucht weder Passermarken noch
   hinterlegte Koordinaten und verträgt Schräglage, Perspektive, Schatten und
   einen dunklen Tisch um das Blatt.
2. **Entzerren** (`entzerren`). Homographie auf ein gerades Graustufenbild.
3. **Raster lesen** (`raster`). Lange waagerechte und senkrechte Läufe sind
   Linien, die Flächen dazwischen Zellen. Aus der Form der Tabelle folgt ihre
   Bedeutung: gleichmäßige Zeilen mit drei oder vier Spalten sind das Personal,
   zwei Spalten die Qualifikationen, eine Spalte „Sonstiges", alles
   Unregelmäßige der Kopf mit Fahrzeugen und Sofortbedarf. Je Zelle steht fest,
   ob sie beschrieben ist.
4. **Felder zeigen** (`seite.ts`). Jede beschriebene Zelle erscheint als
   Bildausschnitt über einem Eingabefeld, leere Zeilen fallen weg.
5. **Maschinenschrift lesen**. Tesseract (WebAssembly, deutsches Sprachmodell)
   liest die Ausschnitte und trägt den Text ein; Felder mit weniger als 80 %
   Zutrauen sind gelb markiert.

Schritte 1 bis 3 sind eigene Rechnung ohne fremde Bibliothek, rund 650 Zeilen.
Alles läuft im Browser. Die Seite stellt keine Anfrage an einen fremden Host,
das Bild bleibt im Arbeitsspeicher.

## Ausprobieren

```sh
npm ci                       # in der Repo-Wurzel (vite, tsx, pdfmake)
cd prototype/scan && npm ci  # Tesseract, nur für den Prototyp
npm run testbilder           # nachgestellte Fotos nach public/testbilder/ (braucht pdftoppm und ImageMagick)
npm run pruefen              # Selbstprüfung in Node, schreibt Kontrollbilder *-raster.png
npm start                    # http://localhost:5199
```

Die Seite nimmt eigene Fotos über „Foto oder Scan wählen". Echte Bögen mit
echten Namen gehören nicht ins Repository; `public/` ist deshalb ausgenommen.

## Messwerte

Gemessen an nachgestellten Fotos: A4-Seite bei 200 dpi, um 3 bis 6 Grad
gedreht, perspektivisch verzogen, mit Helligkeitsverlauf, Rauschen und
JPEG-Kompression, auf dunklem Untergrund. Das Blatt ist darin etwa 1250 Pixel
breit, also schlechter als ein heutiges Handyfoto.

| Fall | Ergebnis |
| --- | --- |
| Vordruck Seite 2, sieben Personalzeilen von Hand | 3 Tabellen, 24 × 4, 7 × 2 und 3 × 1 Zellen; genau die 7 beschriebenen Personalzeilen und die eine Qualifikationszeile als beschrieben erkannt |
| Vordruck Seite 1, leer | Meldekopf-Kasten, Kopftabelle und Personaltabelle (3 × 4) erkannt; in der Personaltabelle gilt nur die gedruckte Kopfzeile als beschrieben |
| Maschinell ausgefüllt, ohne QR-Code | Personal 9 Personen × 3 Spalten; Texterkennung liest 24 von 27 Zellen zeichengenau, alle 9 Namen richtig. Die drei Abweichungen: zweimal fehlende Leerzeichen um den Schrägstrich („GrFü/Kf CE"), einmal „TMFü" statt „TrFü" (im Browser „TFü", dort gelb markiert) |
| Flachbettscan 200 dpi (alle drei Vorlagen) | wie oben |
| Bild ohne Bogen | „Kein Bogen gefunden" |

Rechenzeit für Finden, Entzerren und Raster: 0,5 bis 0,9 Sekunden je Seite in
Node auf einem Kern. Die Texterkennung brauchte für eine Seite mit 63
beschriebenen Feldern im Browser (Chromium, Entwicklungsrechner) 6 Sekunden
samt Laden des Modells; 12 der 63 Felder markierte sie als unsicher.

Größe der Texterkennung, falls sie in die App käme: Kern 4,0 MB je Variante
(mit und ohne SIMD), Sprachmodell Deutsch 1,3 MB gepackt, Worker 0,1 MB.

## Grenzen

- **Handschrift wird nicht gelesen.** Der Prototyp zerlegt den Bogen und zeigt
  die Ausschnitte zum Abtippen. Tesseract ist für Handschrift unbrauchbar;
  brauchbare Modelle sind um zwei Größenordnungen größer.
- **Harte Schlagschatten** quer über das Blatt (direkte Sonne) stören die
  Blattsuche: Im Versuch ging dabei die unterste Tabelle verloren.
- **Der Bogen muss aufrecht stehen.** Geprüft ist Schräglage bis 6 Grad; liegt er quer, hilft der Knopf „Bild drehen". Eine automatische
  Lageerkennung fehlt.
- **Auflösung.** Bei 100 dpi (Blatt rund 830 Pixel breit) wurden die Tabellen
  noch gefunden, aber nicht mehr richtig eingeordnet. Wo zwischen 100 und
  200 dpi die Grenze liegt, ist nicht vermessen.
- **Der Titelbalken** und die Zelle des taktischen Zeichens zählen als Fläche,
  nicht als Feld. Ihr Inhalt (Titel, Fahrzeugsymbol) wird nicht ausgelesen.
- **Gewelltes oder geknicktes Papier** ist nicht geprüft. Die Entzerrung nimmt
  ein ebenes Blatt an.
- **PDF-Scans** nimmt die Seite nicht an, nur Bilder. Dafür müsste die PDF
  zuerst gerastert werden.
- **Die Testbilder sind nachgestellt.** Die „Handschrift" ist eine schräg
  gesetzte Kursive. Ob Kugelschreiber auf Recyclingpapier, Regentropfen und
  Handschuhfinger im Bild dasselbe Ergebnis geben, zeigen erst echte Fotos.

## Was zu einer Funktion der App fehlt

- Die gelesenen Felder in einen Bogen überführen: Rolle auf die Zählrolle,
  Funktion auf das Vokabular, „D/P" und Telefonnummer auf die Erreichbarkeit,
  dazu der Kopf (Einheit, Stärke, Zeitraum, Fahrzeuge, Sofortbedarf).
- Mehrere Seiten zu einem Bogen zusammensetzen und Beiblätter zuordnen.
- Ankreuzkästchen auswerten. Sie liegen innerhalb der Kopfzellen und werden
  bisher nur als Teil des Ausschnitts gezeigt.
- Eine Prüfansicht, die keine ungelesene Angabe durchlässt: Jede übernommene
  Zelle muss ein Mensch neben dem Bildausschnitt gesehen haben.
- Die Entscheidung über die Texterkennung in der App: 5,4 bis 9,4 MB zusätzlich,
  eine neue Abhängigkeit in SBOM und Lieferkette, `wasm-unsafe-eval` ist in der
  CSP bereits erlaubt. ISK und DSFA bekämen einen neuen Eingangsweg für
  personenbezogene Daten.
- Echte Fotos als Prüfsatz, mit Einwilligung oder mit erfundenen Namen
  ausgefüllt.
