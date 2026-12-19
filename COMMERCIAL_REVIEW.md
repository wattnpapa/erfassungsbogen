# Prüfbericht: gewerbliche Dienstleistungen

Repository: Einheiten-Erfassungsbogen (erfassungsbogen.app). Stand: 2026-12-19. Dieser Bericht ist ein Arbeitspapier für die Durchsicht und wird nicht mit der Website ausgeliefert. Er ersetzt keine Rechtsberatung.

Ziel der Änderung: Die Anwendung bleibt freie Software und kostenlos. Daneben bietet Johannes Rudolph Dienstleistungen gewerblich an. Aussagen, die dem widersprachen, sind berichtigt; an Lizenz, Funktionsumfang und Datenflüssen der Anwendung hat sich nichts geändert.

## Festgestellte Lizenz

EUPL-1.2 (`LICENSE`). Datei unverändert. Kern-Submodule unter `vendor/` EUPL-1.2, nicht angefasst. Keine Lizenzhinweise Dritter geändert, keine Abhängigkeit hinzugefügt, keine Lizenzschlüssel, Bezahlschranken, Werbung, Anmeldung oder Telemetrie eingeführt.

## Geänderte Dateien

- README.md
- SECURITY.md
- docs/arc42-architektur.md
- public/dienstleistungen.html (neu)
- public/impressum.html
- public/datenschutz.html
- public/open-source-datenschutz.html
- public/autor.html
- alle übrigen `public/*.html` (36 Dateien geändert, nur Fußzeile, Markenhinweis und FAQ-Sätze, über die Generatoren)
- scripts/content-nav.mts
- scripts/content-hinweis.mts
- scripts/content-faq.mts
- scripts/content-seiten.test.ts
- scripts/precache-aufteilung.ts
- scripts/sitemap.ts
- src/app/aenderungen.ts
- src/app/fusszeile.tsx

## Frühere widersprüchliche Aussagen

- `public/impressum.html`: „privates, nicht gewerbliches Projekt“.
- Markenhinweis auf allen Inhaltsseiten und FAQ: „privates, ehrenamtliches Projekt“.
- FAQ zu den Kosten: „Entwickelt wird sie ehrenamtlich, neben dem eigenen Dienst.“
- `SECURITY.md`: Pflege „ehrenamtlich neben dem Hauptberuf“, deshalb keine festen Reaktionszeiten.
- `public/autor.html` und `open-source-datenschutz.html`: Aussagen zum privaten Charakter.

## Umgesetzte Änderungen

- Seite `dienstleistungen.html` mit BreadcrumbList, in Sitemap und Offline-Vorhaltung.
- Fußzeilen der Website (Gruppe „Rechtliches“) und der App (Gruppe „Projekt“): Verweis „Dienstleistungen“; im Impressumsdialog ein Satz zum Angebot. Die neue Seite trägt bewusst keine App-Werbeschaltflächen (Test angepasst).
- Wortlaut überall: „unabhängiges Projekt von Johannes Rudolph“. `SECURITY.md`: keine festen Reaktionszeiten für das freie Projekt, Fristen nur per Pflegevertrag.
- Stehen gelassen, weil biografisch und zutreffend: der Satz auf `feuerwehr.html`, ein ehrenamtlicher Helfer habe die App für die eigene Einheit geschrieben, und die Funktionsbezeichnung „(ehrenamtlich, THW)“ in den Autorendaten.
- Impressum, Datenschutzerklärung, README, Arc42-Dokument, Änderungsverlauf vom 2026-12-19.
- Die Seite nennt keine Preise, keine zugesagten Reaktionszeiten oder Verfügbarkeiten und keine Zertifikate. Sie trennt Lizenzrechte von vertraglich vereinbarten Leistungen und enthält den Unabhängigkeitshinweis (kein Angebot des THW, des BBK oder anderer genannter Stellen).
- Kontakt ausschließlich über einen mailto-Verweis; die Website erhebt dadurch keine neuen Daten.

## Fehlende Geschäftsangaben

Nichts davon wurde erfunden oder als Platzhalter veröffentlicht. Vor dem Start des Angebots zu klären und danach im Impressum nachzutragen:

- Bezeichnung, unter der das Gewerbe geführt wird. Die Seiten nennen nur „Johannes Rudolph“. Ob das angemeldete Gewerbe einen anderen Namen trägt oder über eine Gesellschaft läuft (und dann mit Rechtsform, Vertretungsberechtigten und Registereintrag zu nennen wäre), ist aus den Repositories nicht zu erkennen. „WattnPapa“ wird nirgends als Unternehmen bezeichnet.
- Umsatzsteuer-Identifikationsnummer nach § 27a UStG oder Wirtschafts-Identifikationsnummer, falls vorhanden (§ 5 Abs. 1 Nr. 6 DDG). Bei Kleinunternehmerregelung entfällt die Angabe; welcher Fall gilt, ist nicht bekannt. Die persönliche Steuernummer gehört nicht ins Impressum.
- Handelsregister oder anderes Register samt Nummer, falls eingetragen (§ 5 Abs. 1 Nr. 4 DDG).
- Zweiter Weg für eine schnelle Kontaktaufnahme neben der E-Mail-Adresse (§ 5 Abs. 1 Nr. 2 DDG, üblich: Telefonnummer). Heute steht nur die E-Mail-Adresse dort.
- Ladungsfähige Geschäftsanschrift. Veröffentlicht ist die bestehende Anschrift; ob sie die des Gewerbes ist, wurde nicht geprüft.
- Geschäftliche E-Mail-Adresse. Auf ausdrückliche Entscheidung bleibt `johannes.rudolph@thw-oldenburg.de` auch für Anfragen zu Dienstleistungen stehen, siehe „Rechtlich zu prüfen“.
- Hinweis nach § 36 VSBG zur Verbraucherschlichtung, falls sich das Angebot auch an Verbraucher richtet. Die Seite spricht Behörden, Organisationen und Unternehmen an; ein Hinweis fehlt.
- Angaben zu einer Berufs- oder Betriebshaftpflicht werden nicht gemacht und sind für diese Tätigkeit nach DDG nicht vorgeschrieben.

## Mögliche Lizenzfragen

- npm-Abhängigkeiten überwiegend MIT, Apache-2.0, ISC, BSD; MPL-2.0 und LGPL-3.0-only nur als Entwicklungswerkzeuge. Schriften unter OFL-1.1.
- Quelldaten unter `scripts/quellen` (KldB, BERUFENET der Bundesagentur für Arbeit): Nutzungsbedingungen der Herausgeber für die Weiterverwendung prüfen.
- Namen und Kennzeichen von Organisationen auf den Inhaltsseiten: ein Hinweis nach § 23 MarkenG ist vorhanden.
- App-Store-Beschreibungen liegen nicht im Repository (nur Erwähnungen in README und docs); falls Einträge in Stores bestehen, dort denselben Wortlaut prüfen.
- GoatCounter (gehostete Zählung unter `*.goatcounter.com`): Der Quellcode steht unter EUPL-1.2, der gehostete Dienst ist aber laut seinen Bedingungen in der kostenlosen Stufe für nicht kommerzielle Nutzung gedacht. Seit die Website ein gewerbliches Angebot bewirbt, ist zu prüfen, ob ein bezahlter Tarif oder eine eigene Instanz nötig ist. Die Bedingungen wurden hier nicht abgerufen.

## Rechtlich zu prüfen

- Impressum insgesamt gegen § 5 DDG und § 18 Abs. 2 MStV, sobald die fehlenden Angaben vorliegen.
- E-Mail-Adresse `johannes.rudolph@thw-oldenburg.de`: Sie liegt auf einer Domain des THW-Ortsverbands und dient jetzt auch gewerblichen Anfragen. Das läuft der Trennung von Ehrenamt und Gewerbe entgegen, die die Seiten zusagen, kann als Nähe zum THW gelesen werden und berührt möglicherweise Vorgaben des THW zur Nutzung dienstlicher Postfächer. Wer das Postfach betreibt und ob es dafür einen Auftragsverarbeitungsvertrag braucht, ist offen. Empfehlung: eigene geschäftliche Adresse; sie steht je Repository an wenigen Stellen (Suche nach `thw-oldenburg.de`).
- Abschnitt „Kontakt per E-Mail“ der Datenschutzerklärung (Art. 6 Abs. 1 lit. f und lit. b DSGVO, Löschung nach Erledigung): Aufbewahrungsfristen für Geschäftspost nach § 147 AO und § 257 HGB sind nur allgemein als „Aufbewahrungspflicht“ erwähnt.
- Verhältnis zur Nebentätigkeit: ob Arbeitgeber oder THW die gewerbliche Tätigkeit genehmigen oder angezeigt bekommen müssen, liegt außerhalb der Repositories.
- EUPL-1.2 und beauftragte Erweiterungen: Die Seite sagt, über das Einfließen in die freie Fassung werde „im Einzelfall vereinbart“. Wird eine Erweiterung an den Auftraggeber weitergegeben, gilt für das abgeleitete Werk die Copyleft-Klausel der EUPL (Art. 5); als alleiniger Rechteinhaber kann Johannes Rudolph daneben anders lizenzieren. Das setzt voraus, dass fremde Beiträge (Pull Requests) keine eigenen Rechte Dritter im Code hinterlassen haben. Eine Beitragsvereinbarung (CLA/DCO) gibt es nicht.
- Vertragsmuster (AGB, EVB-IT-Tauglichkeit, Haftung, Auftragsverarbeitung bei Betrieb für Kunden) existieren nicht und waren nicht Teil dieser Arbeit.
- Unabhängigkeitshinweis und Nennung von THW, BBK und anderen Organisationen: Formulierung vorhanden, markenrechtliche Bewertung der Namensnennung (§ 23 MarkenG) steht aus.
- ISK- und DSFA-Vorlagen unter `docs/` sind Vorlagen für einsetzende Organisationen; die Dienstleistungsseite bietet Hilfe beim Ausfüllen an und sagt keine Konformität zu. Wer diese Hilfe gegen Entgelt leistet, sollte Haftung und Abgrenzung zur Rechtsberatung (RDG) klären.
- S1-Control und nachrichtenvordruck.app waren nicht Teil dieser Arbeit und können noch den alten Wortlaut tragen.

## Testergebnisse

- `npm run typecheck`: bestanden.
- `npx vitest run`: 192 Dateien, 3338 Tests bestanden.
- `npm run build`: bestanden; Seite in `dist/`, Sitemap und Precache.
- `npm run bundle-budget`: bestanden (Startbündel 612.288 Byte, Grenze 612.560; nur 272 Byte Luft).
- Nicht gelaufen: Cucumber-Szenarien, Android-, iOS- und Electron-Builds.
- `LICENSE` laut `git diff` unverändert.
- Nichts wurde veröffentlicht: kein Merge nach `main`, kein Release, kein Deployment. Die Änderungen liegen auf dem Branch `claude/practical-shannon-t3rxa6`.
