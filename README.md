<img src="public/icon.svg" alt="Erfassungsbogen.app Logo" width="96" align="right">

# Erfassungsbogen

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-wattnpapa-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/wattnpapa)

Der digitale Einheiten-Erfassungsbogen — ein kostenloses Online-Tool für alle
BOS-Einheiten und Hilfsorganisationen: THW, Feuerwehr, Polizei, DRK/JUH/MHD/ASB,
DLRG, Bundeswehr und den Katastrophenschutz. Die Software für die digitale
Stärkemeldung und Einsatzdokumentation: Bogen am Bildschirm ausfüllen, als PDF
drucken — und der komplette Inhalt steckt zusätzlich in einem einzigen QR-Code,
der ganz ohne Internet auf jedem anderen Gerät wieder eingelesen werden kann
(offline-first, ohne Server).

## Direkt ausprobieren

**<https://erfassungsbogen.app>** — läuft im Browser, ohne Installation und
ohne Anmeldung.

Kurze Einführung und die häufigsten Fragen:
[Anleitung](https://erfassungsbogen.app/anleitung.html).

Eigene Einstiege für die eigene Organisation —
[THW](https://erfassungsbogen.app/thw.html),
[Feuerwehr](https://erfassungsbogen.app/feuerwehr.html),
[DRK](https://erfassungsbogen.app/drk.html),
[Johanniter](https://erfassungsbogen.app/johanniter.html),
[Malteser](https://erfassungsbogen.app/malteser.html),
[ASB](https://erfassungsbogen.app/asb.html),
[DLRG](https://erfassungsbogen.app/dlrg.html) und
[Katastrophenschutz der Länder](https://erfassungsbogen.app/katastrophenschutz.html) —
sowie für Führungsstellen:
[Meldekopf digital](https://erfassungsbogen.app/meldekopf.html).
Wer noch abwägt: [Papier oder digital?](https://erfassungsbogen.app/papier-oder-digital.html)

## Was kann die App?

- **Bogen ausfüllen**: Schritt für Schritt durch Einheit, Einsatz, Personal,
  Fahrzeuge und Sofortbedarf — mit Gesamtübersicht, in der sich alles
  nachbearbeiten lässt.
- **PDF drucken**: im gewohnten Papier-Layout; auf der letzten Seite sitzt ein
  QR-Code, der den kompletten Bogen enthält.
- **QR-Code scannen**: Kamera drauf, und der Bogen ist wieder in der App —
  auch komplett offline, es braucht keinen Server und keine Verbindung
  zwischen den Geräten. Wer den QR-Code mit der normalen Handykamera scannt,
  landet automatisch in der App bzw. auf der Webseite. Am PC funktioniert
  auch ein per USB angeschlossener Handscanner: einfach auslösen — ganz ohne
  Webcam, auch ohne vorher die Scan-Ansicht zu öffnen (sie zeigt dann, was
  ankommt, und lässt sich auf „Handscanner statt Kamera" umstellen).
- **Von Handy zu Handy**: liegt das andere Gerät daneben, geht der Bogen auch
  per AirDrop (Apple) bzw. Quick Share (Android) hinüber — ohne Netz, ohne
  Kopplung, ohne Kamera. Der Empfänger tippt den Link an und hat den Bogen.
- **Speichern und laden**: der Bogen lässt sich als Datei sichern und
  weitergeben.
- **Als Tabelle für Excel**: ein Bogen — oder ein ganzer Einsatz auf einmal —
  geht als CSV heraus, mit allem, was drinsteht: je eine Zeile für die Einheit,
  für jede Person und für jedes Fahrzeug. Für Verpflegungsabrechnung,
  Personalnachweis oder eigene Auswertungen.
- **Bögen sammeln (Meldekopf)**: Seit dem 2026-11-09 eine eigene App, die
  [Meldekopf-App](https://meldekopf.erfassungsbogen.app/) (Repository
  [wattnpapa/meldekopf](https://github.com/wattnpapa/meldekopf)). Sie liest die
  QR-Codes, Links und PDF-Dateien dieses Bogens, zählt Stärke und Bedarf über alle
  anwesenden Einheiten, zeigt den Lagemonitor für den Fernseher und gibt die Lage
  als Sammel-PDF, Lageblatt und CSV weiter. Die Startseite dieser App verweist
  dorthin; Sammlungen, die aus früheren Versionen noch auf einem Gerät liegen,
  kommen über eine Datensicherung hinüber oder lassen sich mit Rückfrage löschen.
- **Für die Schichtübergabe**: meldet eine Einheit neu, zeigt die App, was sich
  gegenüber ihrer letzten Meldung geändert hat — Stärke 12 → 9, Fahrzeug
  abgemeldet, Ruhezeit jetzt nötig. Die Sammel-PDF beginnt mit derselben
  Übersicht, eine Zeile je Einheit.
- **Alles bleibt auf dem Gerät**: keine Anmeldung, kein Server, keine Cloud —
  siehe [Datenschutzerklärung](https://erfassungsbogen.app/datenschutz.html).
- **Datenschutz am Bildschirm**: Die Android-App und die Desktop-App sperren
  Bildschirmfotos ab Werk (unter Windows vollständig, unter macOS lückenhaft,
  unter Linux gar nicht); die iOS-App verdeckt den Inhalt bei Bildschirmaufnahme
  und im App-Umschalter. Überall, auch im Browser, zeigt der Schalter „Namen
  verbergen" Personennamen als Balken, bis man sie antippt. PDF und Exporte
  bleiben vollständig.

## Für wen ist sie gedacht?

1. **Einheiten**, die ihren Erfassungsbogen selbst ausfüllen — statt Papier
   und Handschrift: einmal erfassen, drucken, und beim nächsten Einsatz nur
   noch anpassen.
2. **Meldeköpfe und Bereitstellungsräume**: trifft eine Einheit ohne Bogen
   ein, ist sie am Tablet in wenigen Minuten erfasst (nur Stärke,
   Führungskraft, Fahrzeuge) — Bogen drucken, weitergeben, fertig. Bringt
   die Einheit einen QR-Code mit, reicht ein Scan. Alle eintreffenden Einheiten
   lassen sich unter einem Einsatz sammeln, sodass Stärke und Bedarf jederzeit
   auf einen Blick zusammengezählt sind — ideal auch für Zug- und
   Verbandsführer, die ihre Einheiten bündeln und geschlossen weitermelden.

## Herunterladen

Alle Downloads unter
[Releases](https://github.com/wattnpapa/erfassungsbogen/releases/latest):

| Gerät | Download |
|---|---|
| **Windows** | Installer (`.exe`) — für ARM-Geräte (Snapdragon) die `arm64`-Datei, sonst `x64` |
| **macOS** | zurzeit kein Download — die Signatur wird überarbeitet; bis dahin: <https://erfassungsbogen.app> |
| **Linux** | `.deb` (Debian/Ubuntu) oder `.pacman` (Arch) |
| **Android** | APK (Android 8.0 oder neuer) |
| **iPhone/iPad** | App Store / TestFlight in Vorbereitung — bis dahin: <https://erfassungsbogen.app> |

Die Desktop-App funktioniert komplett offline und hält sich selbst aktuell:
Updates werden im Hintergrund geladen und nach Bestätigung installiert.

## Kommerzielle Dienstleistungen

Die Software steht unter der EUPL-1.2 und darf im Rahmen dieser Lizenz frei genutzt,
verändert und weitergegeben werden. Unabhängig davon bietet Johannes Rudolph Behörden,
Organisationen und Unternehmen gewerbliche Dienstleistungen rund um die Anwendung an:
Einführung und Beratung, Softwarepflege, individuelle Weiterentwicklung, Schulung,
Bereitstellung und Dokumentation. Sie werden einzeln vereinbart und ändern nichts an den
Rechten aus der Lizenz. Die Nutzung der frei verfügbaren Software setzt keinen
Dienstleistungsvertrag voraus.

Einzelheiten und Kontakt: [erfassungsbogen.app/dienstleistungen.html](https://erfassungsbogen.app/dienstleistungen.html)

Davon zu trennen ist die freiwillige Unterstützung über
[Buy Me a Coffee](https://buymeacoffee.com/wattnpapa): Sie ist eine Zuwendung ohne
Gegenleistung und begründet keinen Anspruch auf Unterstützung oder Fristen.

## Lizenz

Freie Software unter [EUPL-1.2](LICENSE) — Europäische Union Public Licence
(mit amtlicher deutscher Fassung).

## Für Entwickler

Technische Dokumentation (Build, Architektur, Datenformat, QR-Codec):
[docs/entwicklung.md](docs/entwicklung.md)

Sicherheitslücken bitte nicht über öffentliche Issues melden, sondern über den
Weg in [SECURITY.md](SECURITY.md) — er gilt auch für die vier Submodule unter
`vendor/`.
