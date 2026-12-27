---
name: Erfassungsbogen
description: Digitaler Einheiten-Erfassungsbogen für BOS — amtlich, aber wach.
colors:
  akzent: "#12275e"
  akzent-hell: "#1d3d8f"
  auf-akzent: "#ffffff"
  grund: "#f3f5f9"
  flaeche: "#ffffff"
  flaeche-2: "#e8ebf2"
  text: "#11141b"
  text-2: "#5c6478"
  text-3: "#6b7488"
  linie-fein: "#d7dce7"
  linie: "#bcc3d3"
  linie-stark: "#8b94a9"
  gut: "#146b3a"
  gut-fond: "#e8f4ed"
  gut-linie: "#a9d3bc"
  warn-text: "#6d4700"
  warn-fond: "#fdf4dd"
  warn-linie: "#ddbe79"
  alarm: "#a4231c"
  alarm-fond: "#fdecea"
  alarm-linie: "#eaa79d"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  subtitle:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  nebentext:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  daten:
    fontFamily: "ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace"
    fontSize: "1rem"
    fontWeight: 400
  zahl:
    fontFamily: "ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
rounded:
  none: "0px"
spacing:
  r-1: "0.25rem"
  r-2: "0.5rem"
  r-3: "0.75rem"
  r-4: "1rem"
  r-5: "1.5rem"
  r-6: "2rem"
components:
  button-default:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "0.5rem 0.9rem"
    height: "2.75rem"
  button-default-hover:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.akzent}"
  button-primaer:
    backgroundColor: "{colors.akzent}"
    textColor: "{colors.auf-akzent}"
    rounded: "{rounded.none}"
    padding: "0.5rem 0.9rem"
    height: "2.75rem"
  button-primaer-hover:
    backgroundColor: "{colors.akzent-hell}"
    textColor: "{colors.auf-akzent}"
  input:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "0.45rem 0.55rem"
    height: "2.75rem"
  karte:
    backgroundColor: "{colors.flaeche}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "{spacing.r-4}"
---

# Design System: Erfassungsbogen

## Overview

**Creative North Star: „Amtlich, aber wach"**

Die Oberfläche ist ein Behördenformular, das digital wurde — und dabei wach geblieben ist. Kantig, verbindlich, papiernah: alles steht wie gedruckt. Eine Fläche je Ansicht darf auffallen: die Bühne mit der Stärke. Zugleich ist jedes Detail auf den Einsatz draußen gerechnet: große Tippziele, harte Linien statt zarter Grautöne, drei ausdrücklich wählbare Anzeigemodi (Dunkel für den Dienstabend, Feld für pralle Sonne und Handschuhe, Nacht für die Dunkeladaption im Zelt). Die Stimmung: nüchtern, verbindlich, robust, unaufgeregt.

Technisch trägt das System eine einzige Token-Quelle (Inline-`<style>` in `index.html`): Rollen-Token (`--grund`, `--flaeche`, `--text`, `--linie`, `--akzent` …) statt Rohwerten in Komponenten. Die Anzeigemodi (`.feld-modus`, `.dunkel-modus`, `.nacht-modus`) und die Plattform-Layer (`.platform-ios`, `.platform-android` mit eigenen `--ios-*`/`--md-*`-Paletten) belegen dieselben Token neu, statt Komponenten zu überschreiben. Die Kennfarbe der Organisation (`org-farben.ts`) wird als `--org-akzent*` auf `<html>` gesetzt und färbt Kopfbalken und Primäraktionen; ohne offenen Bogen greift das THW-Blau.

Bewusste Abgrenzung (bestätigt): keine Consumer-App-Ästhetik — keine schwebenden Kacheln, keine runden Ecken, keine verspielten Illustrationen. Licht und Glas gibt es nur auf der Bühne und an der Fußleiste (Bühnen-Regel), nie auf Karten, Knöpfen oder Eingaben.

**Key Characteristics:**
- Rechteckig und kantenbetont — Behördenformular, nicht App-Kachel (Radius überall 0)
- Rahmen und Weißraum tragen die Struktur, nicht Schatten
- Rollen-Token als einzige Quelle; Modi und Plattformen belegen sie nur neu
- Überschriften tragen Gewicht statt Farbe; die Kennfarbe bleibt selten und dadurch signalstark
- Für draußen gebaut: Feld-Modus mit 112 % Schrift, 2-px-Linien und 48-px-Tippzielen

## Colors

Eine kühle, leicht ins Blaue gekippte Neutralpalette unter einer einzigen, organisationsabhängigen Kennfarbe — plus organisationsunabhängige Signalfarben.

### Primary
- **Ultramarin-Dienstblau** (#12275e): Standard-Kennfarbe (THW-nah), Standardwert von `--akzent: var(--org-akzent, #12275e)`. Trägt Kopfbalken, primäre Knöpfe, Fokusringe und den aktiven Schritt. Je Organisation ersetzt `org-farben.ts` sie zur Laufzeit (Feuerrot #c8102e, DRK-Rot #e60005, Oliv #4b5320 …).
- **Dienstblau, aufgehellt** (#1d3d8f): Hover und Links (`--akzent-hell`). Der Wert je Organisation ist gerechnet, nicht gesetzt — siehe die Kennfarben-Kontrast-Regel.
- **Weiß auf Kennfarbe** (#ffffff): Schrift auf der Kennfarbe (`--auf-akzent`); alle Org-Töne sind bewusst dunkel gehalten, damit Weiß darauf trägt.

### Neutral
- **Blaukühles Papierweiß** (#f3f5f9): Seitengrund (`--grund`, Stufe n-50).
- **Formularweiß** (#ffffff): Karten, Eingaben, Knöpfe (`--flaeche`).
- **Zweite Fläche** (#e8ebf2): abgesetzte Bereiche, Hover in Listen (`--flaeche-2`).
- **Tintenschwarz** (#11141b): Fließtext und Überschriften (`--text`).
- **Aktenschrift-Grau** (#5c6478): Zweittext, Beschriftungen (`--text-2`).
- **Hinweis-Grau** (#8b94a9): starke Linie (`--linie-stark`) an Eingaben und Knöpfen.
- **Platzhalter-Grau** (#6b7488, `--n-450`): Dritttext und Platzhalter (`--text-3`). Eigener Schritt, weil #8b94a9 als Linie trägt, als Schrift auf Weiß aber nur 3,04:1 erreicht und AA verfehlt; die Linie soll dabei nicht mitdunkeln.
- **Linienwerte** (#d7dce7 fein / #bcc3d3 normal): Kartenrahmen, Trenner.

### Tertiary
Signalfarben — bewusst getrennt von der Kennfarbe, damit „erledigt" und „Achtung" in jeder Organisation gleich aussehen. Jedes Signal trägt dieselbe Dreier-Rolle (Text, Fond, Linie), damit ein Zustand überall als derselbe Kasten erscheinen kann:
- **Einsatzgrün** (#146b3a auf #e8f4ed, Linie #a9d3bc): erledigt, gültig, Offline-Zusage, „bereit zur Weitergabe" (`--gut`, `--gut-fond`, `--gut-linie`).
- **Warnbraun auf Aktengelb** (#6d4700 auf #fdf4dd, Linie #ddbe79): Warnhinweise (`--warn-*`).
- **Alarmrot** (#a4231c auf #fdecea, Linie #eaa79d): Fehler, Alarme, gebrochene Signaturen (`--alarm`, `--alarm-fond`, `--alarm-linie`).

### Konstanten auf gefüllten Flächen
Töne, die auf einer gefüllten Fläche stehen und deshalb keinem Anzeigemodus folgen — als Token benannt, damit sie nicht je Bauteil neu erfunden werden:
- **Zweitschrift auf der Kennfarbe** (#cdd6f4, `--auf-akzent-2`): Links im Aktualisierungsband; 10,4:1 auf THW-Blau.
- **Alarmschrift auf dunkler Fläche** (#ffb4ab, `--alarm-auf-akzent`): Fehler im Aktualisierungsband und über dem Kamerabild; 8,9:1.
- **Erledigt auf der Kennfarbe** (#8fe0ab, `--gut-auf-kopf`): der Haken in der Schrittleiste — `--gut` ist für weißes Papier gerechnet und verschwände im Balken. Der Wert gilt für das Standard-Blau; je Organisation hellt `org-farben.ts` ihn auf, bis er auf DEREN Kennfarbe trägt (`--org-kopf-gut`).
- **Zweitschrift im Kopfbalken** (`--kopf-auf-2`, Vorgabe #cbcfdc): inaktiver Schritt und Nebenzeilen im Balken. Bewusst ein fester Ton und kein halbdurchsichtiges Weiß — Deckkraft nimmt der Feld-Modus nicht zurück. Je Organisation gerechnet (`--org-kopf-auf-2`).
- **Vollbild-QR** (`--qr-flaeche` #ffffff, `--qr-text` #000000, `--qr-text-2` #1a1c22): bewusst modusunabhängig hell. Ein Code auf dunklem Grund ist unscannbar, und genau dafür wird das Vollbild geöffnet.
- **Kamerafläche** (#000 mit weißer Schrift): hinter der Fläche läuft ein Kamerabild, kein Formular — bewusst als Rohwert, es gibt keine Belegung, die ein Modus daran sinnvoll änderte.
- **Angenommen über dem Kamerabild** (#8fe0ab als Rahmenfarbe, 22 % als Fläche darin): die Quittung des Suchrahmens. Derselbe Grünton, der im Kopfbalken „erledigt" sagt, wo `--gut` zu dunkel wäre — über einem beliebigen Kamerabild gilt dasselbe. Rohwert aus demselben Grund wie die Kamerafläche, und fest statt aus der Kennfarbe abgeleitet: „angenommen" ist ein Signal (Signal-Regel), keine Hausfarbe.

### Named Rules
**Die Kennfarben-Regel.** Die Kennfarbe gehört dem Kopfbalken und der primären Aktion. Überschriften tragen Gewicht statt Farbe — so verliert die Kennfarbe nie ihre Signalwirkung.

**Die Signal-Regel.** `--gut(-*)`, `--warn-*` und `--alarm(-*)` sind organisationsunabhängig konstant. Eine DRK-rote Oberfläche darf „Fehler" nie mit der Hausfarbe verwechselbar machen.

**Die Kennfarben-Kontrast-Regel.** Kein Ton, der aus der Kennfarbe abgeleitet ist, wird geschätzt — er wird gerechnet, gegen die Fläche, auf der er tatsächlich steht, auf mindestens 4,5:1. Das betrifft `--akzent-hell` (steht als Schrift auf `--flaeche`) sowie `--kopf-auf-2` und `--gut-auf-kopf` (stehen auf der Kennfarbe selbst); `orgAkzentPalette()` in `org-farben.ts` liefert sie, `org-farben.test.ts` prüft alle zwölf Organisationen.

Der Anlass: die Töne waren einmal von Hand gegen das THW-Blau geprüft und galten dann für alle Kennfarben mit. Feuerrot und DRK-Rot sind aber deutlich heller — gemessen fielen acht der zwölf Organisationen unter AA, der DLRG-Link auf 2,3:1. Ein fester Helligkeitsschritt („etwas aufhellen") ist bei einer Farbe, die zur Laufzeit wechselt, keine Zusage, sondern eine Wette.

Die Richtung bleibt dabei die Absicht: aufhellen heißt „anfassbar". Gesucht ist deshalb der **größte Aufhellungsschritt, der noch trägt**, nicht der erste beste Ton — nur wo gar keiner mehr bleibt (DRK-Rot), dunkelt der Ton ab. Und wo ein Signalton seinen Charakter verlöre, bevor er trägt (der Haken auf den Rottönen von DRK, Johanniter, Malteser, ASB und DLRG: ab 90 % Helligkeit ist „Grün" weiß), wird er weiß statt fahlgrün — die Auskunft „erledigt" hängt dort am Zeichen ✓ gegenüber • und Leerstelle, nicht an der Farbe.

Dasselbe gilt für die Kopfbalken anderer Organisationen als des THW: Weiß auf DRK-Rot (4,88:1) und DLRG-Gelb (4,65:1) trägt nur ohne Deckkraft — „‹ Startseite" lag mit 0,85 bei 3,75 bzw. 3,84:1, die Speicherzeile im Dunkel-Modus in `--gut` bei 2,46:1 (DLRG) und 2,59:1 (DRK). Im Kopf stehen deshalb ausschließlich die gerechneten Töne (`--kopf-auf-2`, `--org-kopf-gut`), nie das Grün der Seite, und der Dunkel-Modus dunkelt den Balken ab (`--org-kopf-dunkel`, `kopfDunkel()`: höchstens Leuchtdichte und Sättigung des Malteser-Bordeaux; nur das THW bleibt). Gemessen: jeder sichtbare Text von Schritt 1 und 3 bei allen zwölf Organisationen in Standard, Feld, Dunkel und Nacht ≥ 4,5:1. Der Feld-Modus trägt den Balken in der auf 7:1 abgedunkelten Kennfarbe (`--org-kopf-feld`, `kopfFeld()`; Weiß, Zweitschrift und Haken ≥ 7:1, die Statusleiste folgt) — Weiß auf der Vollfarbe lag bei sieben Organisationen nur bei 4,53 bis 4,63:1, dem niedrigsten Wert in einem Modus, der „maximaler Kontrast" heißt (Audit Runde 5, R5-L3).

**Die Modus-Regel.** Neue Farben werden nie als Rohwert in eine Komponente geschrieben, sondern als Rollen-Token angelegt und in allen vier Belegungen (Hell, Dunkel, Feld, Nacht) definiert — sonst entsteht das „halb angewandte Dunkel", das die Modi ausdrücklich verhindern.

## Typography

**Display/Body Font:** Archivo Variable (DIN-Linie; Fallback system-ui) — im Bundle, offline, nie vom CDN.
**Daten-Font:** ui-monospace-Stapel (SF Mono, Menlo, Consolas) für dicktengleiche Daten wie Stärkeangaben.

**Character:** Eine technische Grotesk in DIN-Tradition — liest sich wie ein sauber gesetztes amtliches Formular, nicht wie eine Marketing-Seite. Hierarchie entsteht über Gewicht (700 vs. 400) und Größe, nie über Farbe.

### Hierarchy

Vier Grade (14, 16, 24, 32 px) plus die Zählwert-Figur. Die sechs Rollennamen `--t-xs` … `--t-2xl` zeigen darauf: `xs` und `s` auf 14, `m` und `l` auf 16 px. Was denselben Grad trägt, unterscheidet sich im Gewicht. Der Fließtext steht auf 1rem: 0.9375rem war am Schreibtisch elegant und in der maßgeblichen Nutzungssituation zu klein — der Feld-Modus musste die ganze Seite auf 112 % heben, nur um wieder auf ein normales Lesemaß zu kommen.

- **Display** (700, 2rem/`--t-2xl`, lh 1.15, ls −0.02em): `h1`, eine je Ansicht; `text-wrap: balance`. Auf der Startseite `clamp(--t-xl, 4vw, --t-2xl)`.
- **Headline** (700, 1.5rem/`--t-xl`, lh 1.2, ls −0.015em): `h2`-Abschnittsüberschriften, ohne Linie, ohne Farbe.
- **Title** (700, 1rem/`--t-l`): `h3`-Gruppentitel innerhalb von Karten. Auch der Eintragstitel (`.einheit-name`) und die Einleitung der Startseite stehen hier.
- **Subtitle** (700, 1rem/`--t-m`): `h4` — die Untergliederung in Aufteilen-Feld, Bogen-Details und Diff-Block.
- **Body** (400, 1rem/`--t-m`, lh 1.5): Fließtext und alle Eingaben; Einleitungen max. 48ch.
- **Nebentext** (400, 0.875rem/`--t-s`, Farbe `--text-2`): Nebenzeilen, Tabellen, Fußzeile, `h5`.
- **Label** (600, 0.875rem/`--t-xs`, Farbe `--text-2`): Feldbeschriftungen (`label.feld`) — halbfett und dunkel statt hellgrau, damit der Feldname draußen so sicher lesbar ist wie sein Inhalt.
- **Versalzeile** (Mono, 700, 0.875rem/`--t-xs`, ls 0.1em, uppercase, `--text-2`): Spaltenköpfe der Übersichtstabelle, die Beschriftungen unter den Stärkezahlen, die Fußzeilen-Gruppentitel — überall dieselbe Meldevordruck-Anmutung.
- **Daten** (Mono, 1rem): Kennzeichen, Funkrufnamen, alles Tabellarische.
- **Zählwert** (Mono, 700, 2rem/`--t-zahl`, lh 1.05, ls −0.02em, tabular-nums): die Stärke in Leisten und Tabellen.
- **Stärke-Figur** (`.staerke-figur`, Archivo, tabular-nums, höchstens 80 px, am Telefon höchstens 56 px): die Stärke auf der Bühne. Gesamt in 800, die Teile in 400, unter jeder Zahl ihr Name. Der Grad folgt der Ziffernzahl (`--ziffern`), damit „12 / 34 / 156 // 202“ auf 320 px in eine Zeile passt.

### Named Rules
**Die Gewichts-Regel.** Hierarchie trägt Gewicht, nicht Farbe. Farbige Überschriften sind verboten; die Kennfarbe bleibt Aktionen vorbehalten. (Betraf zuletzt `h4` in Aufteilen-Feld, Bogen-Details und Diff-Block sowie die QR-Teil-Beschriftung — alle jetzt in Textfarbe.)

**Die Zählwert-Regel.** Die Stärke ist die eine Zahl, wegen der der Bogen gelesen wird. Auf der Bühne (Gesamtübersicht und „Weitermachen“) steht sie als Stärke-Figur und ist das Größte im Bild; in Leisten und Tabellen steht sie in `--t-zahl`, dicktengleich, fett.

Die Angabe bricht nie um: `0 / 2 / 6 / 8` ist eine Auskunft, kein Satz. Wird es eng, gibt der Schriftgrad nach. Nie die Zahl.

**Die Ein-Leiter-Regel.** Kein Bauteil setzt einen eigenen Schriftgrad. Jede Größe kommt aus `--t-*`; braucht eine Rolle wirklich einen neuen Grad, wird er als Token angelegt und hier eingetragen. Zwischenwerte wie 0.78rem, 0.88rem oder 0.92rem sehen im Einzelfall richtig aus und ergeben über eine Ansicht hinweg eine Leiter ohne Stufen — und sie entziehen sich der Feld-Modus-Korrektur.

**Die Feld-Modus-Schrift-Regel.** Der Feld-Modus hebt die Grundschrift auf 112 % und zusätzlich den kleinsten Grad (`--t-xs` und `--t-s` → 0.9375rem), weil er draußen zuerst wegbricht; nichts läuft dort über Opacity oder Grauwerte zurück.

**Die Dunkel-Ausgleichs-Regel.** Helle Schrift auf dunklem Grund läuft optisch zu. Dunkel- und Nacht-Modus gleichen das auf derselben Leiter aus — 0.006em Sperrung und lh 1.55 —, statt einen zweiten Satz Grade zu erfinden.

## Layout

Eine zentrierte Inhaltsspalte (`main`, max-width 60rem, Padding `--r-5`/`--r-4`, unten 6rem Freiraum für die fixe Schritt-Navigation). Formulare als umbruchfähige Zeilen (`.zeile`: Flex, `gap 0.8rem`, `flex-wrap`; Felder `flex: 1 1 10rem`, schmale Felder `0 1 7rem`) — das Layout trägt sich vom Telefon bis zum Desktop überwiegend aus dem Umbruch selbst. Startseite linksbündig: ein Satzspiegel mit fester linker Kante wirkt verbindlicher als die zentrierte Mittelachse. Sie ist eine Spalte (44rem) aus Abschnitten in fester Reihenfolge: „Weitermachen" (`.buehne-start` mit `.entwurf-karte`, randlos), „Neuen Bogen beginnen" (`.start-liste`, Vorlagen und leerer Bogen als Zeilen), „Vorhandenen Bogen übernehmen" (`.start-kacheln`, drei gleiche Kacheln), das Band zur Meldekopf-App (`.meldekopf-band`) und „Einrichten und Vorrat" (`.start-faecher`, zugeklappt je eine Zeile mit Stand). Solange die Fächer zugeklappt sind, ist auf der ganzen Seite genau ein Bedienelement gefüllt (`.primaer`): „Fortsetzen" bei offenem Bogen, sonst die Standard-Vorlage, sonst „Neuen Bogen erstellen". Nebenwege wie „Bogen schließen" und „Zuletzt geschlossenen Bogen zurückholen" sind unterstrichene Textknöpfe.

Der Rhythmus kommt aus der `--r-1`…`--r-6`-Skala (0.25–2rem), und er ist gestaffelt: eng innerhalb einer Gruppe, `--r-4` zwischen Karten, `--r-6` als Absatz zwischen zwei Zwecken. Karten sind nicht automatisch je eine Reihe — zwei knappe Karten paaren sich ab 48rem zu einem Block (`.karten-paar`), statt halbleer über die volle Breite zu laufen. Tippziele: Grundmaß `--ziel-basis` (2.75rem = 44 px, die Fingergröße von HIG und Material), plus globaler Zuschlag `--ziel` (0 im Standard, 0.25rem im Feld-Modus → 48-px-Ziele; Stepper-Knöpfe dort 3.75rem).

Vier benannte Umbruchpunkte, jeder an einer Inhaltsgrenze statt an einer Gerätebreite: **30rem** (Knopfreihen werden zur Spalte voller Breite, die Stärke-Leiste auf zwei Spalten), **40rem** (rollbare Tabellen laufen bis an die Kartenkante), **48rem** (Kartenpaarung), **540px** (Aktionsgruppen in Kartenköpfen brechen linksbündig um).

### Named Rules

**Die Raster-Regel.** Neue Maße liegen auf dem 8-px-Raster (8, 16, 24, 32, 48), die Bühne durchgehend. 4 und 12 px (`--r-1`, `--r-3`) sind die Halbschritte für den Abstand innerhalb einer Gruppe und zwischen zwei Tippzielen.

**Die Absatz-Regel.** Gleichmäßig gestapelte Karten sind keine Gliederung. Ein Wechsel des Zwecks bekommt einen doppelten Kartenabstand (`--r-6`) als sichtbaren Absatz — in der Übersicht genau einen: dort, wo das Nachlesen aufhört und das Weitergeben anfängt. Weißraum trägt die Struktur, keine Trennlinie und kein Kasten.

**Die Leerspalten-Regel.** Eine Spalte, die für den ganzen Bogen leer ist, wird nicht gezeigt. Optionale Angaben ohne Inhalt sind keine Information — sie kosten auf dem Telefon genau die Breite, die der eigentlichen Auskunft fehlt.

**Die Zeilentrenner-Regel.** Wiederholte Einträge einer Liste trennt eine Haarlinie plus Innenabstand, kein Kasten je Eintrag. Ohne sie liegt der Abstand innerhalb eines Eintrags so groß wie der zwischen zweien, und bei 30–50 Meldungen einer Großlage verschwimmt die Liste zu einer Fläche.

**Die Eintragskopf-Regel.** Ein wiederholter Formulareintrag (Person, Fahrzeug) beginnt mit einer Kopfzeile (`.zeile.eintrag-kopf`): links steht die Kennung — der Name, das taktische Zeichen samt Typ —, beim Fahrzeug rechts die Aktion, die den Eintrag entfernt, darunter eine Haarlinie (bei der Person steht das Entfernen am Ende der Details, siehe Einklapp-Regel). Der Löschknopf des Fahrzeugs steht **in** dieser Zeile statt als `float: right` darüber; sonst rutscht er beim Umbruch auf dem Telefon über die Kennung und ist das Erste, was man je Eintrag liest. Zwischen zwei Einträgen steht `--r-5`, mehr als jeder Abstand innerhalb eines Eintrags (`.karte.eintrag`).

**Die Einklapp-Regel.** Eine Personenkarte zeigt eingeklappt nur, was jede Person beim Erfassen braucht: Vorname, Nachname und „Zählt als", direkt änderbar. Darunter steht eine Zeile über die volle Kartenbreite, die als Ganzes der Knopf „Details" ist (`button.person-mehr`): links leise die Kurzzeile mit dem, was hinter den Details eingetragen ist, rechts das Wort. Die Kurzzeile nennt Geschlecht, Fahrerlaubnis, Qualifikationen, Berufe und die Zahl der Erreichbarkeiten; Vorgaben („Fleisch", Dienststelle wie die Einheit) bleiben weg, damit die Abweichung auffällt, und Rufnummern stehen dort nie im Klartext. Ausgeklappt folgen die übrigen Felder und am Ende, durch eine Haarlinie abgesetzt, „Reihenfolge" mit den Pfeilen und rechts „Person entfernen" (`.person-aktionen`). Offen beginnt nur, was gleich gebraucht wird: die eben angelegte Person, die einzige Person eines Bogens und die Karte, in die ein Prüfpunkt führt. Als Liste ausgeklappter Formulare maß eine Karte 600 px (Telefon: 1400 px), und der rote Löschknopf war das Lauteste jeder Karte. Zwischen eingeklappten Personenkarten steht `--r-3`; die offene Karte setzt sich mit `--r-4` und dunklerem Rahmen ab. Fahrzeuge bleiben ausgeklappt, ihre Liste ist kurz.

**Die Rückfrage-Regel.** Eine Aktion, die erfasste Angaben vernichtet, fragt nach — und nennt in der Frage, was sie trifft („Meyer, Jan entfernen?"). Das gilt für die Einträge genauso wie für den Bogen: „Neuer Bogen" (heute „Bogen schließen") und „Entwurf verwerfen" fragen seit je, Person und Fahrzeug verschwanden dagegen still, samt Name, Funktionen, Qualifikationen und Erreichbarkeiten. Der Löschknopf sitzt nahe an anderen Bedienelementen (beim Fahrzeug in der Kopfzeile, bei der Person neben den Sortierpfeilen am Ende der Details), der Fehlgriff ist also eingebaut. Die Gegenprobe gehört zur Regel: Ein **leerer** Eintrag geht ohne Dialog (`personLeer`/`fahrzeugLeer` in `hilfen.ts`) — wer eben „+ Person hinzufügen" danebengetippt hat, soll die Karte ohne Rückfrage loswerden, sonst erzieht der Dialog zum Wegklicken und schützt am Ende nichts mehr.

**Die Eintragsnummer-Regel.** Ein wiederholter Eintrag trägt seine Stelle in der Liste sichtbar über dem Kopf („Person 3 von 12"), klein und zurückgenommen. Solange keine Namen stehen, sind zwölf Karten optisch identisch — und die Stelle ist genau das, was die Sortierknöpfe verschieben und der Löschknopf trifft. Für Hilfstechnik stand die Nummer schon im `aria-label`; sichtbar fehlte sie.

**Die Reihenfolge-Regel.** Wo die Stelle in einer Liste Inhalt ist und nicht Anzeige, gehört an jeden Eintrag ein Griff, der ihn bewegt. In der Personalliste gilt die erste Person als Ansprechpartner/in — sie trägt dafür eine Marke im Eintragskopf, sonst bliebe die Regel stumm und das Sortieren unerklärt. In der Kartenansicht stehen die Pfeile am Ende der Details einer Person, in der Kurz-Liste in jeder Zeile. Die Spalte „Stelle“ der Kurz-Liste nennt nur die Funktion; wiederholte sie bloß die Rolle aus „Zählt als“, bleibt die Zelle leer, und ohne jede Funktion entfällt die Spalte (`.ohne-stelle`). Bewegt wird über zwei Pfeilknöpfe (oben/unten) und, in den Details der Personenkarte, einen dritten an die erste Stelle (in der ersten Karte gesperrt statt weggelassen); die Kurz-Liste führt nur die zwei Pfeile, mit dem dritten wurde ihre Zeile breiter als der Rahmen; Ziehen mit der Maus gibt es nicht, weil der Bogen am Einsatzort auf dem Telefon ausgefüllt wird und Drag-and-drop weder für die Tastatur noch für den Screenreader ohne eigenen Ersatzweg zu bedienen ist. Der Fokus wandert nach dem Verschieben mit dem Eintrag mit: bliebe er an der Stelle, hebt der zweite Klick die nachgerückte Nachbarzeile.

**Die Zielmaß-Regel.** Ein Tippziel wird nie als feste Zahl gesetzt, sondern immer als `calc(… + var(--ziel))` — sonst gilt es nur für den Schreibtisch. Gemessen standen drei Bauteile daneben: der ✕ am Chip (`min-height: 0`), die Musterungszeile (`44px` fest) und Kästchen in Flex-Beschriftungen. Die kosteten ausgerechnet im Feld-Modus, der 48-px-Ziele zusagt, 18 bis 25 px.

**Die Deckel-Regel.** Feste Leisten und Overlays (Fußleiste des Assistenten, Daumen-Quittung, Rückfragen, QR-Vollbild, Kopf-Bedienelemente) wachsen nicht mit der Systemschrift: Schrift, Zielhöhe, Polster und Rand stehen als `min(<rem-Wert>, <px-Deckel>)` — ein Finger wird bei 200 % nicht breiter, und die Fläche, die der Inhalt braucht, schrumpft nicht auf ein Viertel. Der Deckel liegt auf dem Maß des Feld-Modus (18 px Schrift, 44 px + `--ziel` Höhe), bei normaler Schrift ändert sich nichts. Wo ein Umbruch entschieden wird („← Zurück" auf den Pfeil kürzen, Kürzel statt Wort, Karten statt Tabellenzeile), fragt eine **Container-Abfrage** (`@container`), nie `@media`: `rem` in einer Medienabfrage rechnet mit der Browser-Grundschrift und sieht weder die 112 % des Feld-Modus noch 200 % Systemschrift; im Container zählt `rem` die tatsächliche Schrift. Die Fußleiste des Assistenten ist ein Raster mit festen Plätzen — „Weiter →" / „Zur Übersicht →" steht in jedem Schritt rechts außen, die Erfassungsleiste hat genau zwei Zeilen. Zwischen Knöpfen mit verschiedener Wirkung liegen mindestens 12 px, auch in der Kurz-Liste der Personen (Pfeile und ✕, Pfeile an festen Plätzen) und zwischen „In Einsatz übernehmen" und „Weiter →". Dasselbe Maß gilt für den Übergabe-Dialog (Schrift, Knopfmaß und Polster in px gedeckelt, der Primärknopf vor dem Vorbereiten-Knopf), die Startseite (Themenleiste, Einleitung, Überschrift) und den Kopf bei niedrigem Fenster: Quer und bei großer Schrift im Hochformat (die Klasse `schrift-gross` aus `schrift-stufe.ts`, weil keine Medienabfrage die Seitenschrift sieht) deckeln Kopf, Bänder, Polster und Felder in px, damit das erste Feld im ersten Bild steht. Ein fester Umschalter schwebt nie über Inhalt: Der Moduswechsel der Einsatzansicht steht in einer festen Leiste, die ihre Höhe selbst freihält. Bei offener Bildschirmtastatur (Fokus in einer Texteingabe und deutlich kleinere sichtbare Höhe, `tastatur.ts`) weicht die feste Leiste, damit sie nicht über der Vorschlagsliste liegt.

Zwei Nebensätze dazu, weil sie beim Nachbauen fehlen:

- **Ein Kästchen in einer Flex-Zeile bekommt `flex: 0 0 auto`.** Ohne das schrumpft es mit der Länge seiner Beschriftung — derselbe Schalter stand auf einer Ansicht 30, 25 und 18 px breit da, und der Feld-Modus hob nur die Höhe mit. Ein Ziel, dessen Größe vom Text daneben abhängt, ist keines.
- **Wo die Fläche nicht wachsen darf, wächst die Trefferfläche.** Am Chip zieht ein `::after` mit negativem `inset` das Ziel auf, ohne den Chip auseinanderzuziehen; ein Link mitten im Satz bekommt senkrechtes `padding` (an einem `inline`-Element vergrößert das die Trefferfläche, ohne die Zeilenhöhe anzufassen) statt `display: inline-flex`, das den Umbruch bräche.
- **Die Kästchenzeile ist das Tippziel, nicht das Kästchen.** Ein Schalter ist ein `<label class="inline">`, das Kästchen und Beschriftung umschließt; das Label trägt darum `min-height: calc(var(--ziel-basis) + var(--ziel))`. Ohne das war die Trefferfläche so hoch wie die Textzeile — gemessen 24 gegen 44 px —, und getroffen wurde nur, wer genau die Schriftzeile erwischte. Die Plattform-Layer setzten das längst (44 px iOS, 48 px Android); im Browser, wo die App meistens läuft, fehlte es. Der eine `<span class="inline">` (Fahrerlaubnis-Zusatz) gruppiert schon zielgroße Felder und nimmt die Mindesthöhe ausdrücklich zurück.

**Die Spaltenflucht-Regel.** Wiederholte Zeilen bleiben in der Flucht, auch wenn eine davon einen Knopf nicht braucht: der Platz des fehlenden ✕ bleibt reserviert (`.zeilen-knopf-leer`), solange die Zeile eine Zeile ist. Und ein Auswahlfeld bekommt die Spaltenbreite seines längsten Optionstexts (`.mittel`, 12rem) — „OV – Ortsverband" mitten im Wort abgeschnitten kostet genau die Auskunft, an der man die Zeile zuordnet.

**Die Navigationsraum-Regel.** Die 6rem Fußraum unter `main` halten die fixe Schritt-Navigation frei und gelten nur, wo sie erscheint; Startseite und Übersicht ziehen sie auf `--r-6` zurück (`main.start`, `main.ohne-nav`). Bewusst als Abzug statt als Zuschlag: eine vergessene Ansicht behält den großen Wert und verdeckt nichts.

**Die Rollbereich-Regel.** Eine Tabelle, die seitlich rollt, ist ohne Tastaturzugang für alle abgeschnitten, die nicht wischen können — die rechte Spalte existiert dann schlicht nicht mehr. Rollbereiche laufen deshalb über `<TabellenScroll>` (`tabellen-scroll.tsx`), das `tabindex`, `role="region"` und eine Beschriftung vergibt — aber nur, solange wirklich etwas verdeckt ist. Fest gesetzt stünde am Breitbild vor jeder Tabelle ein Tabstopp ohne Zweck.

**Die Leere-Tabelle-Regel.** Eine Tabelle ohne Zeilen wird nicht als Kopfzeile über nichts gezeigt. Eine leere Versalzeile liest sich wie abgeschnittener Inhalt; stattdessen steht dort ein Satz, der sagt, was fehlt („Kein Personal erfasst.") — derselbe in der Gesamtübersicht wie in der Einsatz-Sammlung.

## Elevation & Depth

Flach im Stand: Karten und Knöpfe liegen schattenlos auf dem Grund, getrennt durch 1-px-Rahmen und Weißraum — nicht über abgerundete, schwebende Kacheln. Schatten existieren ausschließlich strukturell an Überlagerungen, die wirklich über dem Inhalt schweben.

**Die Bühnen-Regel.** Je Ansicht gibt es höchstens eine Bühne (`.buehne`): randlos in der Kennfarbe, ohne Kante an den Kopfbalken angeschlossen, mit Einheit, Stärke, Eckdaten und der primären Aktion. Das Licht wird nie heller als `--org-akzent-hell`, das gegen Weiß auf 4,5:1 gerechnet ist, und dunkelt sonst nur ab; Schrift steht dort in `--buehne-text`, nie in einem Zwischenton; Marken mit eigenem Grund (Übungsmarke) behalten ihre eigene Schriftfarbe. Die Plattform-Layer für iOS und Android geben auf der Bühne nur die Form vor, die Farbe kommt von ihr. Glas (`--glas-*`) liegt nur, wo etwas dahinter ist: die Tafel über dem großen taktischen Zeichen (am Telefon entfällt das Zeichen, die Tafel liegt nur über dem Licht), die Fußleiste des Assistenten über rollendem Inhalt. In Feld und Nacht, bei „Transparenz reduzieren“ und bei erhöhtem Kontrast sind Tafel und Leiste deckend; Feld und Nacht haben auch kein Licht und kein großes Zeichen. Das Glas ruht, es wird nie animiert (Feldgeräte-Regel).

### Shadow Vocabulary
- **Vorschlagsliste** (`box-shadow: 0 4px 12px rgba(0,0,0,0.15)`): Autocomplete-Dropdown über dem Formular.
- **Dialoge/Overlays** (`0 8px 24px rgba(0,0,0,0.25)` bis `0 24px 64px rgba(0,0,0,0.35)`): modale Ebenen, gestaffelt nach Gewicht.

### Named Rules
**Die Deckzeilen-Regel.** Eine Karte, die sich vom Stapel abheben soll, bekommt die schwere 4-px-Oberkante des gedruckten Formularabschnitts (`.start-liste`, `.entwurf-karte`, `.meldung`) — nie einen farbigen Streifen an der linken Flanke. Der Seitenstreifen ist die Handschrift der Consumer-Oberflächen; die Deckzeile ist die des Vordrucks. Sie steht in `--text`, nicht in der Kennfarbe: die gehört laut Kennfarben-Regel dem Kopfbalken und der primären Aktion.

**Die Flach-im-Stand-Regel.** Eine Fläche bekommt nur dann einen Schatten, wenn sie tatsächlich über dem Inhalt schwebt (Dropdown, Dialog). Karten, Knöpfe und Eingaben bleiben schattenlos.

## Shapes

Rechteckig und kantenbetont: `--radius: 0px` global — Behördenformular, nicht App-Kachel. Linien sind 1px (`--strich`/`--strich-stark`), im Feld-Modus 2px. Abgeleitete, nicht editierbare Werte tragen einen gestrichelten Rahmen (`output.abgeleitet`), der Papierkorb einen gestrichelten Kartenrahmen. Der Seitenkopf endet an einer harten 4-px-Unterkante (`--kopf-kante`), statt in den Inhalt auszulaufen.

### Named Rules
**Die Null-Radius-Regel.** Kein Element bekommt einen eigenen `border-radius`. Alles referenziert `var(--radius)`, und der ist 0. (Die Plattform-Layer dürfen ihn systemkonform neu belegen — nie die Komponente selbst.)

## Components

Komponenten-Gefühl (bestätigt): **robust und werkzeughaft — gebaut für Handschuhe und Zeitdruck.**

### Buttons
- **Shape:** rechteckig (0px), Rahmen 1px `--linie-stark`.
- **Default:** Fläche `--flaeche`, Text `--text`, 600, Padding 0.5rem 0.9rem, min-height `--ziel-basis` + `--ziel`; `-webkit-appearance: none` (iOS-WKWebView tönt Button-Text sonst systemblau).
- **Hover / Focus:** Hover färbt Rahmen und Text in die Kennfarbe; Tastaturfokus überall gleich: `outline: var(--fokus) solid var(--akzent)` (3px, im Feld-Modus 4px).
- **Primär (`button.primaer`):** Kennfarbe als Fläche, weiße Schrift; Hover hellt zur `--akzent-hell` auf. Eine primäre Aktion je Ansicht.
- **Disabled:** `opacity: 0.4` — die einzige zulässige Opacity-Abschwächung (der Feld-Modus hebt andere auf).

### Inputs / Fields
- **Style:** weiße Fläche, 1px-Rahmen `--linie-stark`, 0px Radius, Padding 0.45rem 0.55rem, min-height `--ziel-basis` + `--ziel`.
- **Beschriftung:** `label.feld` über dem Feld (0.75rem, 600, `--text-2`); Feld füllt die Spaltenbreite.
- **Focus:** Fokusring in der Kennfarbe plus Rahmenfarbe `--akzent`.
- **Abgeleitet:** `output.abgeleitet` gestrichelt auf `--flaeche-2` — sichtbar „errechnet, nicht eingetippt".
- **Checkbox/Radio:** `accent-color: var(--akzent)`; im Feld-Modus 1.7rem groß. Das Tippziel ist die Zeile, nicht das Kästchen (siehe Zielmaß-Regel).
- **Tastatur nach Inhalt:** Ein Feld sagt dem Telefon, welche Tastatur es braucht — `type`/`inputmode` `tel` für Nummern, `email` für Adressen. Ohne das lag der Ziffernblock für die Rückrufnummer der Einheit hinter einer Umschaltung; `type="number"` ist dafür kein Ersatz, Vorwahl-Trennzeichen und führende Null gehören nicht in ein Rechenfeld.
- **Zählen statt tippen:** Wiederkehrende kleine Zahlen bekommen den `Stepper` (−/Zahl/+), nicht das nackte Zahlenfeld — die Stärke der Meldekopf-Schnellerfassung (Führer/Unterführer/Mannschaft), die Aufteilung nach Geschlecht (Zähler „männlich / weiblich / divers", ausgeschrieben, weil „M" daneben Mannschaft heißt — R3-N3) und die Verpflegungszahlen. Der Fall ist eine Aufnahme im Stehen, mit Handschuh; direkte Eingabe bleibt möglich, nötig ist sie nicht. Errechnete Werte (Gesamt) bleiben Anzeige.

### Cards / Containers
- **Corner Style:** 0px.
- **Background:** `--flaeche` auf `--grund`; Rahmen 1px `--linie`.
- **Shadow Strategy:** keiner (siehe Elevation).
- **Internal Padding:** `--r-4`, Stapelabstand `--r-4`.

### Navigation (Seitenkopf)
- Kopfbalken in der Kennfarbe (`--kopf-fond`), weiße Schrift, harte 4-px-Unterkante als dunklerer Schatten der Kennfarbe (entfällt, wo die Bühne anschließt); Schrittleiste darin mit 3-px-Unterstrich (`--kopf-strich`) am aktiven Schritt.
- Eigene `--kopf-*`-Token, damit iOS/Android ihn ohne Spezifitäts-Wettrennen auf ihre Systemkopfzeile zurücksetzen können und der Nacht-Modus ihn abdunkeln kann (nachts bleibt der Balken dunkel — eine vollflächige Kennfarbe wäre die hellste Stelle im Bild).
- Im Assistenten teilen sich Rücksprung („‹ Startseite") und Anzeige-Umschalter die erste Zeile (`.kopf-oberzeile`); darunter Zeichen, Titel und — in der Meldekopf-Schnellerfassung — die Modus-Marke, dann der Speicherstand, unten die Schrittleiste als Reiterzeile.
- **Der Platzhaushalt des Kopfes ist Teil seiner Gestaltung.** Gemessen im Telefon-Viewport (360 × 640) belegte der Assistenten-Kopf 330 px im Standard- und 390 px im Feld-Modus: sichtbar blieben die Schrittüberschrift und eine Optionszeile, jede Eingabe begann mit Scrollen — im Modus, der „Feld" heißt. Unter 30rem wird er deshalb schmal gesetzt statt gekürzt (kleineres Zeichen, Titel einzeilig, engere Reiter; 254 bzw. 353 px). Alle sechs Schrittnamen bleiben lesbar: eine waagerecht rollende Reiterzeile hätte mehr gespart und dafür Schritt 5 und 6 versteckt — wer den Assistenten selten benutzt, findet dann die Übersicht nicht mehr.

### Autocomplete / Vorschlagsliste (Signature Component)
Absolut positionierte Liste unter dem Feld: weiße Fläche, 1px-Rahmen `--linie-stark`, der einzige Nicht-Overlay-Schatten des Systems (0 4px 12px), aktive Zeile auf `--flaeche-2`. Vorschläge tragen Zweittext als `small` in `--text-2`.

### Teil-Quittung (mehrteiliger QR-Transport)
Kästchenzeile für den segmentierten Transport (`teil-quittung.tsx`): je Teil ein Kästchen in `--schrift-daten`, Größe in `em` (die 112-%-Schrift des Feld-Modus vergrößert sie mit, ohne eigenen Modus-Block). Eingegangene Teile sind gefüllt (`--gut`, Schrift `--grund` — beide sind in jeder Belegung gegenläufig hell/dunkel, deshalb trägt die Schrift auch im aufgehellten Grün von Dunkel und Nacht), offene bleiben leer mit Linie `--linie-stark`. Der Unterschied liegt in der **Füllung**, nicht allein in der Farbe. Die Farben laufen über eigene Kanäle (`--quittung-*`), weil die Zeile in zwei Welten steht: auf den Token-Flächen und im Scanner-Overlay über dem Kamerabild, wo sie — wie der übrige Overlay-Text — auf Weiß/Schwarz umschaltet. Der Fortschrittssatz daneben bleibt die maßgebliche Auskunft (Screenreader, nativer System-Scanner); die Zeile ist `aria-hidden`.

### Anzeigemodi (Systemverhalten, nicht Komponente)
- **Dunkel** (`.dunkel-modus`): neutrale Invertierung (#0f1116/#171a21), Kennfarbe wechselt auf den aufgehellten Org-Ton (`--org-akzent-dunkel`), Kopfbalken behält die Kennfarbe.
- **Feld** (`.feld-modus`): hell, maximaler Kontrast — Text #000, alle Linien #111318 und 2px, Schrift 112 %, Tippziele 48px, keine Opacity-Abstufungen.
- **Nacht** (`.nacht-modus`): warm gedimmt (#0d0c08, Text #d9cdb6), Kennfarbe weicht Bernstein (#a8791a) — sattes Organisationsblau wäre genau das Licht, das die Dunkeladaption zerstört. Kopfbalken bleibt dunkel.
- QR-Bilder behalten in jedem Modus ihre weiße Ruhezone (`background: #fff; padding: 8px`) — sonst unscannbar.

### Bewegung

**Bewegungsthese: „Der Stempel".** Es gibt genau eine Bewegungsidee, und sie kommt aus der Welt des Vordrucks: etwas kommt an und wird abgestempelt. Der Eingangsstempel (`stempel`, `stempel-teil`) quittiert Rückmeldungen, angenommene QR-Teile und neu angelegte Einträge; die Quittung (`quittung`) markiert eine Zahl, die sich bewegt hat. Alles Übrige ist Zustandswechsel, kein Auftritt. Es gibt keine zweite Sprache — keine Einblendungen beim Scrollen, keine gestaffelten Abschnittsauftritte, kein Schweben.

**Der maßgebliche Moment ist der angenommene QR-Teil.** Wer am Meldekopf einen mehrteiligen Bogen abfilmt, hält den Stapel in der einen Hand und das Gerät in der anderen; der Blick liegt auf dem Suchrahmen, nicht auf der Textzeile darüber. Der Rahmen wird deshalb kurz grün und nimmt einen Hauch derselben Farbe an, und das Kästchen des eingegangenen Teils wird abgestempelt. Bewusst nur Farbe am Rahmen: er legt fest, welcher Bildausschnitt dekodiert wird — etwas, das sich verschiebt oder skaliert, verzöge mitten im Scan das Suchfenster.

**Die Auskunfts-Regel.** Bewegung erklärt Rückmeldung, Zustand oder Zusammenhang — sonst gibt es sie nicht. Bewegt sich etwas, muss sich benennen lassen, welche Auskunft ohne sie fehlte: welche Summe sich geändert hat (`.zahl-geaendert`), welcher Teil eingegangen ist (`.frisch`, `.angenommen`), welche Karte gerade geht (`.geht`), in welche Richtung der Schritt ging (`.schritt-inhalt`). Eine Fläche wird nicht animiert, weil sie da ist.

**Die Feldgeräte-Regel.** Nur Transform, Deckkraft und Farbe. Kein Blur, kein Filter, kein Schatten, nichts, was auf jedem Bild das Layout neu rechnet (Höhe, Ränder, Abstände) — der maßgebliche Fall ist ein Jahre altes Einsatz-Handy, das nebenher ein Kamerabild dekodiert. Nichts läuft in Schleife.

**Die Dauern-Leiter.** `--dauer-1` (120 ms) unmittelbare Rückmeldung, `--dauer-2` (200 ms) Zustandswechsel und Auftritt, `--dauer-3` (450 ms) ausklingende Quittung. Was geht, geht schneller als es kam (Abgang 0,8 × `--dauer-2`). Die Kurve ist `--kurve` — entschieden abbremsend, ohne Nachfedern; ein federndes Behördenformular gibt es nicht.

Alles endet im Ruhezustand des Elements: fällt eine Animation aus, steht der Inhalt trotzdem vollständig da. `prefers-reduced-motion: reduce` setzt deshalb pauschal alle Dauern auf 0 ms. Der Schrittwechsel, der Zugang und der Abgang tragen keine eigene Auskunft — die Schrittleiste und der Karteninhalt sagen dasselbe — und entfallen dort ersatzlos. Der Abgang nimmt dann den direkten Weg (`eintrag-bewegung.ts` prüft die gerechnete Animationsdauer), statt auf ein Ereignis zu warten, das nicht kommt: eine Löschung darf nie an einer Bewegung hängen.

**Die Quittungs-Ausnahme.** Genau ein Bauteil ist davon ausgenommen: die Quittung der Stärke-Leiste (`.zahl-geaendert`). Sie darf laufen, weil sie gar keine Bewegung ist — das Keyframe wechselt nur die Fläche, nichts fährt, skaliert oder blinkt. Und sie muss laufen, weil sie die einzige Auskunft darüber ist, WELCHE Summe sich durch die neue Meldung geändert hat; auf 0 ms fiele die Auskunft ersatzlos weg statt statisch zu werden. Ganz abschalten ginge ebenfalls nicht: die Klasse bleibt am Element stehen, erst das Ausklingen räumt die Markierung ab — sonst leuchtete nach drei Meldungen die halbe Leiste.

Dieselbe Ausnahme trägt die Rahmen-Quittung des Scanners: sie läuft als Übergang, nicht als Keyframe, und bleibt unter reduzierter Bewegung als hartes Aufblitzen stehen — ebenfalls reine Farbe, ohne Bewegung.

Die Lehre allgemein: eine Animation, die eine Auskunft trägt, braucht unter reduzierter Bewegung eine Entsprechung, keine Streichung.

**Die Arbeitszustands-Regel.** „Arbeitet" darf nicht wie „gesperrt" aussehen. Ein Knopf, der während seiner Arbeit auf `disabled` läuft, erbt die 0.4 Deckkraft — und damit genau das Bild, mit dem die App „hier geht gerade nichts" sagt. Wer unter Zeitdruck ein PDF anfordert (Setzen samt QR-Code: auf dem Telefon mehrere Sekunden), tippt dann mehrfach oder bricht ab. Der Zustand behält deshalb volle Schrift und starke Linie auf zweiter Fläche (`button.arbeitet:disabled`), trägt `aria-busy` und bekommt eine Statuszeile, die in Worten sagt, was läuft. Keinen Laufbalken und keinen kreisenden Kringel: die Feldgeräte-Regel lässt nichts in Schleife laufen — die Auskunft „es läuft noch" trägt der Satz, nicht die Bewegung.

**Die Stempel-Regel.** Ein Eingangsstempel gehört dem, was gerade eingegangen ist — nie allen, die den Zustand schon tragen. Die Quittungszeile hing die Bewegung einmal an der Füllung (`.ein`) und stempelte damit beim Öffnen des Scanners jeden längst gesammelten Teil erneut: eine Quittung für nichts, genau in dem Moment, in dem der Blick nach dem fehlenden Teil sucht. Der Zustand steht sofort und still da; die Bewegung markiert die Änderung.

Die Regel schneidet in beide Richtungen: sie verlangt den Stempel auch dort, wo er fehlt. Wer am Meldekopf einen Bogen aufnimmt, sieht die Summe in der Stärke-Leiste springen und liest den Namen in der Rückmeldezeile — die Liste darunter, auf der der Blick liegt, sagte lange nichts. Bei dreißig bis fünfzig Meldungen einer Großlage wird der Name dort gesucht statt gefunden, und eine Folgemeldung ändert eine bestehende Zeile vollends still.

**Die Eingangs-Quittung.** Die Zeile der gerade aufgenommenen Meldung blitzt kurz auf `--eingang-fond` auf (`.eingegangen`, `--dauer-3`) und wird, falls sie außerhalb liegt, ohne Rollbewegung in den Sichtbereich geholt. Sie gilt auch für den übersprungenen Bogen: die Frage nach dem Scan lautet „welche Zeile ist gemeint?", und darauf gibt es dort eine Antwort — welche es war, sagt die Rückmeldezeile.

Bewusst die Bauart der Zahl-Quittung und nicht die des Stempels: eine Meldung ist keine Karte, sondern eine haarliniengetrennte Zeile bzw. eine Tabellenzeile. Was skaliert, schöbe seine Nachbarn an oder bräche die Spaltenflucht. Also reine Farbe — dieselbe Sprache, die der Scanner-Rahmen und die Teil-Quittung für „angenommen" sprechen, im Grün des Signals statt in der Kennfarbe (Signal-Regel). Und damit fällt sie unter die Quittungs-Ausnahme: unter reduzierter Bewegung bleibt sie als Farbwechsel stehen, statt ersatzlos zu entfallen.

`--eingang-fond` steht eine Stufe entschiedener als `--gut-fond` — die Quittung hat nur `--dauer-3`, ein ruhender Zustandskasten hat beliebig lange Zeit. Alle vier Belegungen sind gegen `--text-2` auf mindestens 4,5:1 gerechnet, denn auf dem Fond steht die Nebenzeile der Meldung; im Feld-Modus wird sie deutlich satter, weil das blasse Hell auf weißem Grund in der Sonne verschwände.

Ein Stapel von dreißig auf einmal eingelesenen Bögen bekommt keine Quittung: eine Marke, die dreißig Zeilen träfe, markierte nichts mehr. Wie viele es waren, sagt die Rückmeldezeile; welche es waren, ist die ganze Liste.

**Zu- und Abgang gelten für jeden Kartenstapel.** Die Frage „welche kam, welche geht?" stellt sich in der Einsatz- und der Vorlagenliste genauso wie bei Personal und Fahrzeugen, und sie hat dort dieselbe Antwort (`.karte.kommt` / `.karte.geht`, `kartenstapel.tsx`). Gestempelt wird, was zurückkommt oder eingeht — die aus dem Papierkorb wiederhergestellte Sammlung, die eingescannte Vorlage auf dem Startbildschirm. Nicht gestempelt wird, was beim Anlegen gar nicht in seiner Liste steht: ein neu angelegter Einsatz wird sofort geöffnet, eine in der Übersicht gespeicherte Vorlage taucht erst beim nächsten Besuch der Startseite auf. Ein Stempel, der erst Minuten später liefe, quittierte nichts mehr.

Steht vor dem Abgang eine Rückfrage, läuft sie zuerst (`AbgangKnopf`): andersherum bliebe die Karte bei „Abbrechen" unsichtbar stehen — die Abgangs-Animation hält ihren Endzustand, und weggenommen wurde nichts.

Auch die entfernte Meldung geht sichtbar ab (`.einheit-zeile.geht`) — dort wiegt es schwerer als im Assistenten, weil sie samt Historie weg ist und sich hinterher nicht mehr prüfen lässt, ob die richtige ging. Die Form folgt derselben Trennung wie die Eingangs-Quittung: **Karten skalieren, Zeilen nicht.** Eine Karte hat eigene Kanten und darf zurückweichen; eine haarliniengetrennte Zeile zöge sich dabei sichtbar aus ihrer Linie heraus. Bleibt die Deckkraft — für 160 ms verblasst genau eine Zeile, während alle anderen stehen.

## Do's and Don'ts

### Do:
- **Do** neue Farben als Rollen-Token in `index.html` anlegen und in allen vier Belegungen (Hell, Dunkel, Feld, Nacht) definieren — plus, wo nötig, in den Plattform-Layern `--ios-*`/`--md-*`.
- **Do** Trefferflächen über `calc(… + var(--ziel))` bauen, damit der Feld-Modus sie automatisch auf 48px zieht (Zielmaß-Regel).
- **Do** aus der Kennfarbe abgeleitete Töne rechnen lassen (`orgAkzentPalette()`), nicht als Helligkeitsschritt schätzen (Kennfarben-Kontrast-Regel).
- **Do** Fokus sichtbar und einheitlich halten: `outline: var(--fokus) solid var(--akzent)`.
- **Do** Daten (Stärken in Tabellen, Kennzeichen) in `--schrift-daten` (Monospace) setzen.
- **Do** die Kennfarbe der Organisation über `wendeOrgAkzentAn()` (org-farben.ts) beziehen — nie eine Org-Farbe hart in CSS schreiben.
- **Do** Abstände nach Bedeutung staffeln: eng innerhalb einer Gruppe, `--r-4` zwischen Karten, `--r-6` als Absatz zwischen Zwecken (Absatz-Regel).
- **Do** knappe Karten paaren, statt sie halbleer über die volle Breite laufen zu lassen (`.karten-paar` ab 48rem).

### Don't:
- **Don't** `border-radius` mit eigenem Wert setzen — nur `var(--radius)` (Null-Radius-Regel).
- **Don't** Schatten an ruhende Flächen hängen; Schatten nur an Dropdown/Dialog (Flach-im-Stand-Regel).
- **Don't** `prefers-color-scheme` auswerten — die Modi schalten ausschließlich über den Schalter und die `<html>`-Klasse (bestätigt: ein halb angewandtes Dunkel ist im Einsatz schlimmer als eine helle Oberfläche).
- **Don't** Text über Opacity oder helle Grauwerte zurücktreten lassen, wo der Feld-Modus greift — dort gilt: nichts tritt zurück.
- **Don't** Verläufe oder Glas außerhalb der Bühnen-Regel, schwebende Kacheln, runde Ecken oder verspielte Illustrationen einführen (bestätigte Anti-Referenz: Consumer-App-Ästhetik).
- **Don't** eine Fläche animieren, ohne benennen zu können, welche Auskunft ohne die Bewegung fehlte (Auskunfts-Regel) — und nichts animieren, was das Layout neu rechnet oder Blur/Filter/Schatten braucht (Feldgeräte-Regel).
- **Don't** eine Löschung oder Zustandsänderung von einer Animation abhängig machen — läuft sie nicht, muss der direkte Weg greifen.
- **Don't** Schrift vom CDN laden — Archivo liegt im Bundle und muss offline verfügbar bleiben (PWA-Precache).
- **Don't** in Spaltenrichtung `flex-wrap: wrap` mit einem Kind auf `flex-basis: 100%` kombinieren — der Umbruch geht dann in eine ZWEITE SPALTE und die Knöpfe laufen aus der Karte heraus. Regeln mit voller Hauptachsen-Basis gehören in eine `min-width`-Abfrage.
- **Don't** dieselbe Zahl in zwei Größen setzen: die Stärke trägt auf der Bühne die Stärke-Figur, in Leisten und Tabellen die Zählwert-Figur.
- **Don't** einen Schriftgrad direkt in ein Bauteil schreiben (0.9rem, 0.92rem, 0.6rem …) — nur `var(--t-*)`. Zwischenwerte entziehen sich der Feld-Modus-Korrektur und ergeben über eine Ansicht hinweg eine Leiter ohne Stufen (Ein-Leiter-Regel).
- **Don't** Text über `opacity` zurücknehmen — dafür gibt es `--text-2`. Opacity trifft auch den Feld-Modus, in dem ausdrücklich nichts zurücktritt. (Ausgenommen: deaktivierte Knöpfe und durchgestrichene Einträge, die als Ganzes zurückgestellt sind.)
- **Don't** eine Stärkeangabe umbrechen lassen — `0 / 2 / 6 // 8` ist eine Angabe, kein Satz (Gesamtstärke mit `//` abgesetzt, wie in PRODUCT.md). Wird es eng, gibt die Zeile nach oder der Grad rückt eine Stufe zurück, nie die Zahl selbst.
