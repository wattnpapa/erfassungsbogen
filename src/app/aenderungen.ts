/**
 * Änderungsverlauf für Nutzerinnen und Nutzer („Was ist neu"), aufrufbar über
 * die Versionsnummer in der Fußzeile. Wunsch aus der Erprobung (OV Chemnitz,
 * 11/2026): Wer die App im September getestet hat, soll nachlesen können, was
 * seither anders ist, ohne die Commit-Liste auf GitHub zu lesen.
 *
 * Gepflegt von Hand, neueste Einträge oben. Nur, was man in der App oder auf
 * dem Papier bemerkt; Technik (Abhängigkeiten, Tests, Prüfberichte) bleibt
 * draußen. Ein Eintrag je Tag, Datum als ISO-Datum.
 */

export interface Aenderung {
  /** Tag der Änderung, ISO (JJJJ-MM-TT). */
  datum: string;
  punkte: readonly string[];
}

/**
 * Ein Satz je Monat über den Einträgen: Wer nach Wochen zurückkommt, liest zuerst
 * das Wichtigste und blättert nur bei Bedarf in die Tage. Schlüssel JJJJ-MM; jeder
 * Monat mit Einträgen braucht einen Satz (Test in fusszeile.test.tsx).
 */
export const MONATE: Readonly<Record<string, string>> = {
  "2026-12":
    "Ausgefüllte Bögen auf Papier lassen sich aus einem Foto, Scan oder einer PDF einlesen, auch ohne QR-Code und ohne Internet. In der Fußzeile der App und auf allen Themenseiten steht ein „Buy me a coffee“-Knopf, über den man das Projekt freiwillig unterstützen kann, und die Schalter zum Datenschutz am Bildschirm sind wieder lesbar. Die Startseite ist neu geordnet: weitermachen, neu beginnen, einen vorhandenen Bogen übernehmen, darunter Meldekopf-App und Einrichten. In der Gesamtübersicht steht die Stärke groß an erster Stelle.",
  "2026-11":
    "Rückmeldungen aus der Erprobung (FAG THW, OV Chemnitz): Stärke als 0 / 2 / 9 // 11, PDF im Raster der THW-Word-Vorlage mit Logo der Organisation und gezeichneten Kästchen, Fachzug Logistik nach StAN mit einzeln meldbaren Trupps, Ladungsträger wie Abrollbehälter, Funkrufname als Erreichbarkeit, orange und graue Zeichen für Gerät von Partnern, Import ausgefüllter THW-Word-Bögen, eigener Bogen für Einzelpersonen wie Fachberater, ein Personalstamm aus der Excel- oder CSV-Liste der Dienststelle, Schutz vor Bildschirmfotos mit Namen und dieser Änderungsverlauf. Die Excel-Liste „Oldenburg“ entfällt. Die Einsatz-Sammlung für den Meldekopf ist jetzt eine eigene App (meldekopf.erfassungsbogen.app).",
  "2026-10":
    "Viele Prüfrunden aus Sicht von Helfern, Führungskräften und Meldekopf: sicherere Bedienung, Lagemonitor für den Bildschirm im Führungsfahrzeug, Dienststelle und Beruf je Person, USB-Handscanner überall, Einsatzzeitraum mit Uhrzeit und ein schnellerer Start.",
  "2026-09":
    "Zuverlässiger einlesen und scannen: PDF-Vorschau repariert, Bögen aus PDF und Bildern laden, gröbere QR-Codes. Dazu Sitzplätze je Fahrzeug, Datenschutzfrist, Rückfragen vor dem Löschen und eine Erinnerung an die Datensicherung.",
  "2026-08":
    "Werkzeuge für den Meldekopf: Suche nach Qualifikation, CSV-Export, USB-Handscanner, Züge aufteilen und zusammenführen. Die Startseite fragt zuerst, was man vorhat; Anzeige für Feld und Nacht; Beispielbögen aus fast allen Bundesländern.",
  "2026-07":
    "Vom ersten Entwurf zur Grundausstattung: Assistent, PDF im Papier-Layout, Übergabe per QR-Code, Vorlagen, Einsatz-Sammlung für den Meldekopf, Offline-Betrieb, Echtheits-Siegel, Datensicherung und Dauerscan.",
};

export const AENDERUNGEN: readonly Aenderung[] = [
  {
    datum: "2026-12-27",
    punkte: [
      "Die Gesamtübersicht beginnt mit der Stärke: Führer, Unterführer, Mannschaft und Gesamt stehen groß und einzeln beschriftet auf einer Fläche in der Farbe der Organisation, darunter Zeitraum, Ort und Zahl der Fahrzeuge, dann „Bogen übergeben…“. Auf der Startseite steht der offene Bogen genauso.",
      "Die Oberfläche kommt mit vier Schriftgrößen aus statt mit sechs. Beschriftungen und Spaltenköpfe sind dadurch etwas größer. In den Ansichten „Feld“ und „Nacht“ bleiben alle Flächen einfarbig, ohne Durchscheinen und Farbverlauf.",
      "Die Bilder der App auf den Themenseiten, in der Anleitung und in der Vorschau beim Installieren oder Teilen zeigen die heutige Oberfläche.",
      "Die Marke „ÜBUNG“ am offenen Bogen auf der Startseite ist wieder lesbar. In der Android- und iOS-Fassung sind dort auch Stärke, Hinweise und Knöpfe wieder deutlich zu erkennen.",
    ],
  },
  {
    datum: "2026-12-19",
    punkte: [
      "Neu ist die Seite „Dienstleistungen“, erreichbar über die Fußzeile: Behörden, Organisationen und Unternehmen können Einführung, Pflege, Weiterentwicklung und Schulung gesondert beauftragen. Die App selbst bleibt kostenlos und freie Software; wer sie nutzt, braucht dafür keinen Vertrag.",
      "Impressum, Datenschutzerklärung und die Seite über den Autor nennen das Angebot nicht mehr „privat, nicht gewerblich“ und sagen, was mit einer E-Mail an den Entwickler geschieht.",
    ],
  },
  {
    datum: "2026-12-07",
    punkte: [
      "Die Startseite ist neu geordnet, weil sie vielen zu unübersichtlich war. Statt zweier Spalten mit bis zu dreizehn gleich großen Knöpfen gibt es jetzt Abschnitte in fester Reihenfolge: „Weitermachen“ mit dem offenen Bogen, „Neuen Bogen beginnen“ mit den Vorlagen und dem leeren Bogen als Liste, „Vorhandenen Bogen übernehmen“ mit QR-Code, Datei und Papierbogen. Nur eine Zeile ist farbig gefüllt: die, die man meistens braucht.",
      "Der Verweis auf die Meldekopf-App ist auf der Startseite ein schmales Band statt einer halben Seite. Liegen noch alte Einsatz-Sammlungen auf dem Gerät, steht das als Zeile darunter; „Aufräumen“ klappt Datensicherung und Löschen auf.",
      "Gespeicherte Vorlagen, Personalstamm, Absender, der leere Vordruck und „So funktioniert’s“ stehen auf der Startseite unter „Einrichten und Vorrat“. Jede Zeile nennt den Stand, etwa wie viele Vorlagen gespeichert sind, und klappt beim Antippen auf.",
      "„Bogen schließen“ und „Zuletzt geschlossenen Bogen zurückholen“ sind auf der Startseite ruhige Textknöpfe, damit „Fortsetzen“ als einziger Knopf ins Auge fällt.",
    ],
  },
  {
    datum: "2026-12-04",
    punkte: [
      "Schritt 3 „Personal“ ist in der Ansicht „Alle Angaben (Karten)“ übersichtlicher: Jede Person steht als kurze Karte mit Vorname, Nachname und „Zählt als“ da, darunter eine Zeile mit dem, was schon eingetragen ist, etwa Fahrerlaubnis, abweichende Dienststelle oder Qualifikationen. Geschlecht, Ernährung, Funktionen, Berufe und Erreichbarkeiten öffnet ein Tipp auf „Details“. Die Pfeile zum Umsortieren und „Person entfernen“ stehen am Ende der Details. Eine neu angelegte Person ist gleich aufgeklappt. Viele Einheiten hatten gemeldet, dass die Liste aus lauter ausgeklappten Formularen nicht zu überblicken war.",
      "In der Kurz-Liste von Schritt 3 stehen die Pfeile zum Umsortieren am breiten Bildschirm nebeneinander. Eine Person braucht dort nur noch eine Zeile in Feldhöhe statt mehrerer Knöpfe untereinander, und „Zählt als“ ist breiter und besser lesbar.",
      "Die Spalte „Stelle“ der Kurz-Liste zeigt nur noch die Funktion einer Person. Wo sie bloß „Mannschaft“ oder eine andere Rolle aus „Zählt als“ wiederholte, bleibt sie leer, und trägt niemand eine Funktion, entfällt die Spalte ganz. Dadurch passt die einzeilige Kurz-Liste auch in schmalere Fenster und am breiten Bildschirm in den Feld-Modus.",
      "In der Kurz-Liste gibt es je Person nur noch die Pfeile „▲“ und „▼“. Der Knopf „⇑“ (an die erste Stelle) steht in der Ansicht „Alle Angaben (Karten)“ in den Details der Person. Ohne ihn passt die Zeile auch auf dem Tablet im Querformat und im Feld-Modus in eine Feldhöhe, und wo sie nicht passt, stehen zwei statt drei Knöpfe untereinander.",
      "Das PDF eines Bogens druckt beim Personal keine Leerzeilen mehr und die Tabelle der weiteren Qualifikationen nur noch, wenn jemand eine eingetragen hat. Kleinere Bögen passen dadurch häufiger samt QR-Code auf eine Seite; der Blanko-Vordruck behält seine Zeilen zum Ausfüllen.",
      "Neu auf der Startseite: „Papierbogen einlesen…“. Aus einem Foto oder Scan eines ausgefüllten Bogens ohne lesbaren QR-Code sucht die App das Blatt, richtet es gerade und zeigt jedes beschriebene Feld als Bildausschnitt über einem Eingabefeld. Handschrift tippt man daneben ab, gedruckte Schrift liest die App vor und markiert, was sie unsicher gelesen hat. Übernommen wird erst nach dem Gegenlesen. Das Foto bleibt auf dem Gerät, die Funktion arbeitet ohne Internet.",
      "„Papierbogen einlesen“ richtet jetzt auch hochkant aufgenommene Handyfotos gerade und erkennt die Personalzeilen vollständig, auch unter dem Wasserzeichen „ÜBUNG“. Vorher stand der Bogen bei großen Fotos schief, und Funktion und Name fehlten als Felder.",
      "„Papierbogen einlesen“ kommt jetzt mit Schwarz-Weiß-Scans und Kopien zurecht, auf denen die Linien nur noch aus Punkten bestehen. Außerdem liest es die erste Seite der alten THW-Word-Vorlage („Fb Fü …“): Einheitstyp, Stärke, Führungskraft, Ortsverband mit Telefon, Zeitraum, Auftrag und die Fahrzeuge mit Kennzeichen, Funkrufname und Mobilnummer. Fehlt die Seite mit den Personalzeilen, entsteht ein Bogen nur mit der Stärke aus dem Kopf.",
      "„Papierbogen einlesen“ nimmt jetzt auch PDF-Dateien, etwa vom Scanner oder Kopierer oder einen als PDF gespeicherten Ausdruck. Alle Seiten eines Bogens dürfen in einer Datei stehen. Hat die Datei mehr als acht Seiten, fragt die App, auf welchen Seiten der Bogen steht, zum Beispiel 12-13. Die PDF bleibt wie ein Foto auf dem Gerät, und es geht ohne Internet.",
      "PDF: Links oben im Titelbalken steht jetzt das taktische Zeichen der Einheit statt ihrer Abkürzung, bei allen Organisationen. Meldet der Bogen eine Einzelperson, etwa eine Fachberaterin, ist es die Raute der Person mit ihrer Funktion. Der Blanko-Vordruck behält dort das Feld „Einheit:“ zum Ausfüllen.",
      "Im Blanko-Vordruck steht vor den Fahrzeugen nur noch das Grundzeichen „Fahrzeug“ ohne Räder. So zeichnet man selbst dazu, ob es ein Kraftfahrzeug oder ein Anhänger ist. Das vierte Feld bleibt ganz frei, etwa für ein Boot. Der Wunsch kam aus dem OV Saarwellingen.",
      "Auf dem PDF eines Bogens und auf dem Blanko-Vordruck gibt es keine Zeilen mehr, in die der Meldekopf Nummer, Eingang, Zug, Abrücken und „übertragen“ einträgt. Die Folgeseiten nennen im Rand nur noch die Einheit, die Seitenzahl steht unten. Der Blanko-Vordruck beginnt direkt mit dem Bogen: Der Kasten darüber mit dem Kästchen „Übung“, dem Hinweis zum Beiblatt und der Linie „Blatt … von …“ ist entfallen.",
    ],
  },
  {
    datum: "2026-12-03",
    punkte: [
      "In der Fußzeile neben dem Namen des Autors steht jetzt ein gelber „Buy me a coffee“-Knopf. Er öffnet buymeacoffee.com erst beim Antippen; vorher lädt die App von dort nichts.",
      "Den „Buy me a coffee“-Knopf gibt es auch unten auf allen Themenseiten der Website. In der Android-Anmutung war seine Schrift zuerst blau statt schwarz; das ist behoben.",
      "In der Fußzeile stehen „Namen verbergen“ und die Sperre für Bildschirmfotos wieder als lesbare Zeile mit Erklärung darunter. Vorher brach die Beschriftung neben dem Kästchen Buchstabe für Buchstabe um.",
    ],
  },
  {
    datum: "2026-11-28",
    punkte: [
      "Das PDF eines Bogens druckt unter den Fahrzeugen keinen leeren Fahrzeugblock mehr. Er sah aus wie ein gemeldetes Fahrzeug ohne Angaben; die zwei freien Personalzeilen zum Nachtragen bleiben.",
    ],
  },
  {
    datum: "2026-11-27",
    punkte: [
      "Neuer Schalter „Namen verbergen“ in der Fußzeile und in Schritt 3: Namen der Helferinnen und Helfer stehen in der App dann als Balken, auch in Übersicht, Vorlagen, Personalstamm, Rückfragen und Hinweisen. Antippen zeigt einen Namen für 15 Sekunden, ein Namensfeld zeigt ihn, solange man darin schreibt. Gedacht für Bildschirmfotos, Beamer und Blicke über die Schulter; PDF, Ausdruck, CSV, Link und QR-Code bleiben vollständig.",
      "Android-App und Desktop-App sperren Bildschirmfotos und Bildschirmaufnahmen jetzt ab Werk, damit Namen nicht in der Fotogalerie und deren Cloud-Sicherung landen. Wer ein Bild für eine Fehlermeldung oder eine Schulung braucht, schaltet die Sperre in der Fußzeile unter „Datenschutz am Bildschirm“ ab. Unter Linux wirkt die Sperre nicht, unter macOS nicht gegen jedes Aufnahmeprogramm.",
      "iPhone und iPad lassen keine Sperre zu: Die App verdeckt dort ihren Inhalt, solange der Bildschirm aufgenommen, gespiegelt oder per AirPlay übertragen wird, und in der Vorschau des App-Umschalters. Nach einem Bildschirmfoto erinnert ein Hinweis daran, dass es außerhalb der App liegt und von der Datenschutzfrist nicht gelöscht wird.",
      "Datenschutzerklärung: Ein Punkt zu Bildschirmfotos mit Namen ist dazugekommen.",
    ],
  },
  {
    datum: "2026-11-25",
    punkte: [
      "PDF: Bögen der Feuerwehr tragen rechts im Titelbalken jetzt das Feuerwehr-Signet (Retten, Löschen, Bergen, Schützen) statt des Namens der Organisation.",
    ],
  },
  {
    datum: "2026-11-22",
    punkte: [
      "Übungsbögen: Bei allen 66 Fachzügen Führung/Kommunikation der THW-Ortsverbände fehlte der Stab. Er steht jetzt als eigener Bogen direkt hinter dem Zugtrupp, mit StAN-Stärke 6 / 0 / 0 // 6 und den Sachgebietsleitern S1 bis S6.",
      "Übungsbögen: Die 100 zufällig gewählten THW-Beispiel-Einheiten sind entfernt. Unter THW stehen jetzt die Bögen aller Einheiten aller Ortsverbände und der übergroße Bogen zum Ausprobieren des Sammel-Scans.",
    ],
  },
  {
    datum: "2026-11-17",
    punkte: [
      "Übungsbögen: Neu sind Bögen echter Wachen aus Niedersachsen, Ortsfeuerwehren und Standorte von DRK, Johanniter, Malteser und ASB, mit ihren tatsächlichen Fahrzeugen, Funkrufnamen und Kennzeichen nach der Datenbank von bos-fahrzeuge.info. Die Besatzung richtet sich nach der Normbesatzung der Fahrzeuge, alle Personen sind erfunden. Wie die Bögen der THW-Ortsverbände lädt die App sie nicht vorab, ein Bogen braucht beim ersten Öffnen Netz.",
      "PDF: Das Kästchen „von Hand geändert“ unter der Stärke entfällt, weil es mehr verwirrt hat, als es half; handschriftliche Änderungen sieht man auf dem Papier ohnehin. Der Hinweis neben dem QR-Code sagt jetzt, dass der Code nach einer Änderung mit dem Stift nicht mehr gilt.",
      "Übungsbögen: Die Sammel-PDF entsteht jetzt im Hintergrund. Bei 100 Bögen blieb die Seite vorher sekundenlang stehen, und manche Browser meldeten, das Skript reagiere nicht; jetzt bleibt sie bedienbar, bis der Download kommt.",
      "Übungsbögen: Neben „Sammel-PDF“ gibt es „Einzel-PDFs als ZIP“. Die markierten Bögen kommen dann als ZIP-Datei mit einer eigenen PDF je Bogen, benannt wie beim Einzel-Download.",
      "Übungsbögen: Während Sammel-PDF oder ZIP entstehen, zeigt ein Fenster einen Fortschrittsbalken mit dem aktuellen Bogen und einen Knopf „Abbrechen“.",
      "Übungsbögen: „Link“ scheiterte in manchen Browsern mit der Meldung „Link konnte nicht erzeugt werden: undefined“. Der Link landet jetzt in der Zwischenablage, und wo der Browser das ablehnt, öffnet sich ein Fenster mit dem Link zum Markieren und Kopieren.",
      "Übungsbögen: In der Ordnerzeile über der Liste lagen auf dem iPhone der übergeordnete Ordner und der aktuelle Ordner übereinander. Jetzt stehen sie nebeneinander, lange Namen enden mit „…“, und auf schmalen Geräten fallen die Zwischenebenen weg, damit der aktuelle Ordner lesbar bleibt.",
    ],
  },
  {
    datum: "2026-11-16",
    punkte: [
      "Übungsbögen: Mehrere Bögen lassen sich jetzt mit dem Häkchen vor der Einheit markieren und mit „Sammel-PDF“ als eine Datei herunterladen, etwa alle Einheiten eines Ortsverbands für eine Übung am Meldekopf. „Alle markieren“ nimmt den ganzen Ordner oder das ganze Suchergebnis, „Markierung aufheben“ setzt zurück. In der Datei beginnt jeder Bogen auf einer neuen Seite und sieht aus wie sein eigenes PDF, mit eigenem QR-Code, Platz für den Meldekopf auf Blatt 1 und „Blatt n von m dieses Bogens“ auf den Folgeblättern; nur die Seitenzahl rechts unten zählt durch die ganze Datei. Während die Datei entsteht, zeigt der Dialog an, welcher Bogen gerade vorbereitet wird.",
    ],
  },
  {
    datum: "2026-11-15",
    punkte: [
      "Aus „Beispielbögen“ werden „Übungsbögen“: Startseite, Dialog, Rückfragen und Hinweise nennen die mitgelieferten Bögen jetzt so, wie sie gedacht sind, als Übungsmaterial mit erfundenen Einheiten und Personen. Wo es um den Haken „Dies ist eine Übung“ an einem eigenen Bogen geht, steht nun „als Übung gekennzeichnet“, damit beides auseinanderzuhalten bleibt.",
      "PDF: Neben dem QR-Code steht jetzt „Namen im Code lesbar bis … (Datenschutzfrist)“ statt „Namen im Code gültig bis …“. Die alte Formulierung klang, als liefe der Code selbst ab; tatsächlich bleibt er lesbar, nur Namen, Funktionen und Rufnummern werden nach 90 Tagen nicht mehr mit eingelesen (Rückfrage eines Nutzers).",
      "PDF: Ist kein Fahrzeug gemeldet, steht auch kein leeres Fahrzeugfeld mit Fahrzeugzeichen mehr auf dem Blatt. Bisher sah es bei einer Einzelperson mit Mitfahrt so aus, als käme sie mit einem eigenen Fahrzeug. Für eine Einzelperson entfallen außerdem die leeren Zeilen unter dem Personal.",
      "Neu: der Personalstamm (Vorschlag aus dem OV Markt Schwaben). Auf der Startseite liest „Personal einlesen…“ die Helferliste der Dienststelle einmal aus einer Excel-Mappe (.xlsx) oder einer CSV-Datei ein. Pflicht ist nur der Name; dazu passen Rolle, Funktion, Qualifikationen, Fahrerlaubnis, Rufnummer und Teileinheit. Weil jede Liste anders aussieht, schlägt die App die Zuordnung der Spalten vor und lässt sie ändern; bei mehreren Tabellenblättern fragt sie, welches gemeint ist. Eine Mustervorlage gibt es als Excel-Mappe mit Auswahllisten und als CSV.",
      "Mit Personalstamm fragt „Neuen Bogen erstellen“ zuerst „Wer ist dabei?“: suchen, nach Teileinheit, Qualifikation oder Fahrerlaubnis filtern, antippen, die Stärke zählt mit. Danach geht es wie gewohnt mit Schritt 1 weiter, das Personal steht schon im Bogen. Wer nachkommt, wird in Schritt 3 über „Aus Personalstamm hinzufügen…“ ergänzt, auch nach einem Neuladen.",
      "Der Personalstamm bleibt auf dem Gerät: In einen Bogen, QR-Code oder eine PDF kommen nur die ausgewählten Personen, und in der Datensicherung reist er nicht mit. Die Startseite nennt das Datum des Einlesens und erinnert nach 90 Tagen ans Neu-Einlesen, mit Vorschau, wer neu ist, sich geändert hat oder entfällt. Rufnummern lassen sich beim Einlesen weglassen, Geschlecht und Ernährung kommen nur auf Wunsch mit. „Personalstamm löschen…“ entfernt die Liste wieder.",
      "Wer ohne Einheit in den Einsatz geht, etwa als Fachberaterin, Baufachberater oder Technische Beraterin, füllt jetzt einen eigenen Bogen aus: In Schritt 1 „Einzelperson“ wählen und die Funktion angeben. Der Bogen meldet dann genau eine Person, und als taktisches Zeichen erscheint die Raute der Person mit dem Kürzel der Funktion statt des Zeichens einer Gruppe.",
      "Ältere Stände der App lesen einen solchen Bogen weiterhin, zeigen ihn aber wie bisher als Einheit mit der Stärke 0 / 0 / 1 // 1.",
      "Gerät von Partnern, etwa ein Anhänger der Gemeinde oder ein Abrollbehälter des Havariekommandos, bekommt in Schritt 4 über „Farbe des Zeichens“ ein oranges (kommunal) oder graues taktisches Zeichen statt der Farbe der eigenen Einheit. Die Farbe steht auch in der Übersicht, in der PDF und in der CSV. Ein Bogen mit einer solchen Farbe lässt sich erst mit dem App-Stand ab heute einlesen.",
    ],
  },
  {
    datum: "2026-11-13",
    punkte: [
      "Die Aufklappmenüs der Themenleiste über der App sind wieder lesbar: Sie sind so breit wie ihr längster Eintrag, die Einträge stehen linksbündig, und das Menü der Anleitung klappt nach links auf.",
      "THW, Fachgruppe Ölschaden (B): Der LKW mit Ladekran wird mit dem Funkrufnamen 56/45 vorbelegt statt mit 56/44 (Hinweis aus dem OV Kiel).",
      "Der Hinweis zur Verpflegung erscheint jetzt auch, wenn für weniger Personen Verpflegung angefordert ist, als die Einheit stark ist. Bisher kam er nur bei zu vielen Portionen. Wer 0 einträgt, weil sich die Einheit selbst versorgt, wird weiterhin nicht gefragt.",
      "Beispielbögen bringen keinen erfundenen Einsatz mehr mit: Zeitraum sowie Ort und Auftrag sind leer und bleiben auch in der PDF frei. Vor der Übergabe erinnert die App daran, den Zeitraum einzutragen. Als Stand gilt die Uhrzeit, zu der der Bogen, die PDF oder der Link erzeugt wurde.",
      "PDF: Die Tabelle der Qualifikationen teilt am Seitenende keine Zeile mehr und wiederholt ihren Kopf auf der Folgeseite. Vorher ragte die letzte Zeile in den Rand, und die Kopfzeile der Seite stand quer darüber.",
    ],
  },
  {
    datum: "2026-11-12",
    punkte: [
      "Stehen alle Personen auf „männlich“, lässt sich das in Schritt 3 mit dem Häkchen „Geschlecht geprüft“ bestätigen. Der Hinweis auf die Vorbelegung verschwindet dann und kommt erst wieder, wenn eine Person dazukommt, wegfällt oder anders heißt.",
    ],
  },
  {
    datum: "2026-11-10",
    punkte: [
      "Beim Übergeben eines Bogens gibt es den Weg „An Meldekopf-App geben“: Er öffnet die Meldekopf-App auf demselben Gerät mit dem Bogen, dort wird er in eine Sammlung aufgenommen.",
      "Kommt der Bogen aus der Schnellerfassung der Meldekopf-App, steht dieser Rückweg beim Übergeben als erster Knopf.",
    ],
  },
  {
    datum: "2026-11-09",
    punkte: [
      "Die Einsatz-Sammlung ist in die eigene Meldekopf-App umgezogen (meldekopf.erfassungsbogen.app): Sammeln, Lagemonitor, Sammel-PDF, Lageblatt und Weitermeldung gibt es dort. Auf der Startseite steht an ihrer Stelle der Weg dorthin.",
      "Ein gescannter, per Link empfangener oder aus einer Datei geladener Bogen öffnet sich wieder direkt, ohne die Frage „Wohin damit?“.",
      "Liegen auf dem Gerät noch Sammlungen aus der Zeit davor, nennt die Startseite sie mit Zahl: per Datensicherung in die Meldekopf-App bringen oder mit Rückfrage vom Gerät löschen. Die Datenschutzfrist von 90 Tagen gilt für sie weiter.",
      "Neue Beispielbögen unter „Feuerwehr › Niedersachsen › Kreisfeuerwehren“: die Kreisfeuerwehrbereitschaften und weiteren Kreiseinheiten (TEL, IuK, Gefahrgut, Versorgung, Logistik) aus Ammerland, Celle, Cloppenburg, Diepholz, Emsland, Goslar, Nienburg/Weser, Schaumburg, Vechta, Wittmund und der Region Hannover. Eine Bereitschaft ist ein Ordner mit einem Bogen je Führung und Fachzug, mit Fahrzeugen, Standorten und, wo veröffentlicht, Funkrufnamen und Stärken; jede Person trägt ihre Ortsfeuerwehr.",
      "Auf der Startseite steht der Offline-Kasten nur noch, solange Bogen, PDF, QR-Code und Empfang ohne Netz noch nicht gehen. Danach zeigt ein dünner Balken unter der Überschrift, wie weit Beispielbögen und Themenseiten geladen sind, und der Offline-Stand steht klein in der Fußzeile.",
      "Ausgefüllte THW-Word-Erfassungsbögen (.docx aus den Vorlagen 06-…_Erfassungsbogen) lassen sich über „Aus Datei laden…“ und „Bögen einlesen…“ übernehmen. Was keinem Feld zuzuordnen ist (etwa Fax, Zahl der Vegetarier), steht unter „Sonstiges“; eine Quittung nennt, was übernommen und was weggelassen wurde.",
      "PDF im Raster der THW-Word-Vorlage: gleiche Rahmen, Linien, Spaltenkanten, Zeilenhöhen und Seitenränder, Schrift 10 pt. Fahrzeuge und Sofortbedarf schließen wie auf dem Papierbogen direkt aneinander an.",
      "Titelzeile im PDF wie in der Vorlage: links das Kurzzeichen der Einheit, in der Mitte der Titel auf der Kennfarbe, rechts beim THW das THW-Logo, bei allen anderen der Name der Organisation. THW-Bögen tragen das Blau der Vorlage.",
      "Im PDF steht rechts in der Titelzeile jetzt auch beim ASB, bei der Bundespolizei, der Bundeswehr, der DLRG, beim DRK, den Johannitern und den Maltesern das Logo der Organisation. Feuerwehr, Polizei, Rettungsdienst und Sonstige behalten ihren Namen als Text.",
      "Ankreuzkästchen im PDF sind gezeichnete Quadrate wie in Word, angekreuzt mit einem X, statt „[X]“ als Text.",
      "Personen-, Fahrzeug- und Qualifikationstabellen bleiben so lang wie nötig; der Kopf der Personentabelle steht auf jeder Seite.",
      "Blanko-Vordruck: 25 Personalzeilen statt 29, damit er bei den höheren Zeilen der Vorlage auf zwei Seiten bleibt.",
      "Kleine Bögen tragen den QR-Code jetzt öfter auf Seite 2, weil das Formular im Raster der Vorlage mehr Platz braucht.",
      "Beispielbögen: Die Suche findet Einheiten („Bergungsgruppe Oldenburg“) und zeigt Ortsverbände als eigene Treffer; „‹ Zur Suche“ führt zur Trefferliste zurück.",
      "Beispielbögen: „Alle … in eine Übungs-Sammlung“ fragt vorher, legt keine zweite gleichnamige Sammlung ohne Nachfrage an und führt den Zug mit (zwei Technische Züge eines OV bleiben getrennt).",
      "Beispielbögen: Pfadleiste immer einzeilig; ein angesehenes Beispiel verdrängt den eigenen Bogen auch nach dem Neuladen nicht; ohne Netz ein Hinweis statt einer Fehlerseite.",
      "Beispielbögen tragen den Stand des Tages statt der Uhrzeit des Tipps: PDF, Link und Übungs-Sammlung vom selben Tag passen zueinander.",
      "Beispielbögen: Escape oder die Zurück-Geste brechen ein laufendes „Anzeigen“, „PDF“ oder Sammeln ab und gehen danach Ebene für Ebene zurück, auch mehrmals hintereinander.",
      "Übungs-Sammlung aus Beispielbögen: Die Einheiten stehen als „aus Datei übernommen“ statt „am Meldekopf von Hand erfasst“; die Meldung sagt, dass alle als eingetroffen gelten.",
      "Ein per Link empfangener Übungsbogen lässt sich als ein einzelner QR-Code weitergeben, und beim Abwählen von „Übung“ fragt die App nach den erfundenen Namen.",
      "Beispielbögen der THW-Ortsverbände, die man beim allerersten Besuch öffnet, bleiben jetzt auch offline auf dem Gerät.",
    ],
  },
  {
    datum: "2026-11-08",
    punkte: [
      "Stärke überall in der Schreibweise 0 / 2 / 9 // 11: die Gesamtstärke ist mit // abgesetzt.",
      "PDF: Fahrzeuge ohne eigene Sitzplatzangabe tragen den Richtwert ihres Typs, gekennzeichnet als „(Richtwert)“.",
      "PDF und Übersicht: Beim Sofortbedarf steht nur, was angefordert ist, keine Zeilen mit 0.",
      "Personalliste: Die Erreichbarkeit steht unter bzw. hinter dem Namen statt in einer eigenen Spalte; die Funktionen bekommen die Breite.",
      "Fachzug Logistik nach StAN 09-04 bis 09-07 (Stand 01.07.2026): Die Trupps der FGr Log-MW (Tr Log-M, Tr Log-VG, Tr Log-TL) sind eigene Einheitstypen mit Stärke, Fahrzeugen und Zeichen; die Fachgruppe als Ganzes belegt alle drei vor.",
      "Fahrzeuge im Fachzug Logistik: LKW K Lkr (Heros 63/63), Werkstattcontainer, Abrollbehälter Kraftstoff, Anh 5t Tandem und Anh FGr Log-MW (FGr Log-MW); Anh 12t Koffer und Anh Kühl (FGr Log-V); Auflieger Plane/Spriegel und Auflieger Container (Tr Log-TS).",
      "Abrollbehälter, Wechselbrücke und Container (10 ft, 20 ft) lassen sich als eigene Zeile angeben, mit taktischem Zeichen.",
      "Schnellerfassung „Nur Stärke“: Ein anderer Einheitstyp ersetzt die Sollzahlen, solange niemand gezählt hat.",
      "Weitergabe per Link: Braucht der weitergereichte Bogen einen QR-Code mehr als beim Absender, sagt die Übersicht warum (die Gegenzeichnung dieses Geräts reist mit).",
      "Dieser Änderungsverlauf ist über die Versionsnummer in der Fußzeile erreichbar.",
      "Die Beispielbögen haben einen eigenen Abschnitt auf der Startseite unter „So funktioniert’s“; der Link in der Fußzeile entfällt.",
      "Beispielbögen-Dialog aufgeräumt: Organisationen und Themen als Verzeichnis mit Bogenzahl, ein Pfad mit Zurück-Knopf, die drei Knöpfe je Bogen in einer Zeile.",
      "Beispielbögen nacheinander ansehen: Ein unverändertes Beispiel wird ohne Rückfrage ersetzt oder geschlossen und verdrängt den eigenen Bogen nicht mehr vom Platz „Zuletzt geschlossener Bogen“.",
      "Beispielbögen: „Alle … in eine Übungs-Sammlung“ legt einen ganzen Ordner auf einmal in eine neue Sammlung der Art „Übung“, mit Sammel-PDF und Lageblatt.",
      "Beispielbögen: Wer den Dialog während des Ladens schließt, bekommt den Bogen oder die PDF nicht mehr nachträglich.",
      "Offline: Die Startseite nennt die Ausnahme, die Bögen der THW-Ortsverbände kommen nur mit Netz; geöffnete bleiben in einem eigenen Speicher und verdrängen die übrigen Beispiele nicht mehr.",
      "Beispielbögen Praktische Ausbildung Hannover: Zugtrupp, 1. und 2. Sanitätsgruppe und Betreuungsgruppe des 2. Einsatzzugs sind eigene Einheiten.",
      "Beispielbögen: Suche nach Ort, OV oder Einheit über alle Ordner; der Dialog öffnet wieder im zuletzt offenen Ordner; Escape und die Zurück-Geste gehen eine Ebene hoch.",
      "Beispielbögen: Pfadleiste bleibt beim Rollen oben stehen, ein neuer Ordner beginnt oben; Karten statt Tabelle, sobald der Dialog schmal ist (auch quer und am Tablet); beim Nachladen springt die Liste nicht mehr.",
      "Übungsbögen: Rückfrage, bevor einer in eine Sammlung der Art „Einsatz“ kommt; eine neue Sammlung für einen Übungsbogen schlägt die Art „Übung“ vor; Startseite und Vorlagen zeigen „ÜBUNG“ bzw. „BEISPIEL“.",
      "Beispielbögen tragen beim Anzeigen, als PDF und als Link das heutige Datum; die PDF heißt „uebung-beispiel-…“, trägt „ÜBUNG“ in der Fußzeile jeder Seite und ein kräftigeres Wasserzeichen.",
      "Ein per Link empfangener Übungsbogen zeigt „Bogen übergeben…“ vorn — zum Melden am Meldekopf.",
      "Beispielbögen: Ländernamen ausgeschrieben, fehlende Länder genannt, „Erneut laden“ ohne Netz, feste Dialoghöhe.",
      "Beispielbögen für Übungen: Unter THW › „Alle Einheiten aller Ortsverbände“ steht jede Einheit jedes Ortsverbands als Übungsbogen in StAN-Stärke, gegliedert nach Landesverband, Regionalstelle und Ortsverband (alle Namen erfunden). Ein Bogen wird beim ersten Öffnen geladen.",
    ],
  },
  {
    datum: "2026-11-03",
    punkte: [
      "Die Excel-Liste im Format „Oldenburg“ entfällt. Für Tabellen bleibt die CSV-Datei (öffnet in Excel und LibreOffice), die Gegenstelle übernimmt Bögen über den Link oder die PDF.",
    ],
  },
  {
    datum: "2026-11-02",
    punkte: ["Erreichbarkeit einer Person auch als Funkrufname („Funk: Heros Oldenburg 18/13-1“), ohne dienstlich/privat."],
  },
  {
    datum: "2026-10-29",
    punkte: ["Einsatzzeitraum mit Uhrzeit, vorbelegt mit 08:00 bis 18:00."],
  },
  {
    datum: "2026-10-28",
    punkte: [
      "Die App startet schneller, besonders bei schwachem Netz; offline funktioniert weiterhin alles.",
      "Die Einsatzansicht öffnet auch ohne Netz nach dem Neuladen.",
      "Bei vollem Speicher geht ein geschlossener oder ersetzter Bogen nicht mehr verloren.",
    ],
  },
  {
    datum: "2026-10-26",
    punkte: [
      "Dienststelle je Person (für Einheiten aus mehreren Ortsverbänden), vorbelegt mit der Dienststelle der Einheit; im PDF als „OV: …“ am Namen.",
      "Berufe in einem eigenen Feld unter den Qualifikationen.",
      "USB-Handscanner werden auf der ganzen Seite erkannt; im Scanner lässt sich zwischen Kamera und Handscanner wählen.",
      "Ein Tipp neben einen Funktions-Chip löscht die Funktion nicht mehr.",
    ],
  },
  {
    datum: "2026-10-25",
    punkte: [
      "Schritt 1: Das Pflichtfeld heißt „Ort der Einheit“.",
      "Zahlenfelder bleiben beim Leeren leer und melden, wenn ein Komma gerundet oder ein Minus abgelehnt wird.",
    ],
  },
  {
    datum: "2026-10-17",
    punkte: ["Lagemonitor: Lageanzeige der Sammlung für einen Bildschirm im Führungsfahrzeug."],
  },
  {
    datum: "2026-09-29",
    punkte: [
      "Die App bittet den Browser um dauerhaften Speicher und erinnert an die Datensicherung, solange Daten ungesichert sind.",
      "„Funktioniert offline“ steht erst da, wenn wirklich alles auf dem Gerät liegt.",
      "Schnellerfassung am Meldekopf überarbeitet; der Stand der letzten Übergabe steht auf Startseite und Übersicht.",
    ],
  },
  {
    datum: "2026-09-28",
    punkte: [
      "Ein Wechsel des Einheitstyps ersetzt die vorbelegten Personen und Fahrzeuge durch die des neuen Typs, statt sie zu addieren.",
      "Schritt 1 sagt an, was nach StAN vorbelegt ist, und bietet „Vorbelegung entfernen“.",
    ],
  },
  {
    datum: "2026-09-27",
    punkte: [
      "Meldekopf: nur die neuen Bögen seit dem letzten Export weitergeben.",
      "Gespeicherte Vorlagen lassen sich bearbeiten.",
    ],
  },
  {
    datum: "2026-09-24",
    punkte: ["PDF-Vorschau: Browser ohne eingebauten PDF-Betrachter (etwa Chrome auf Android) laden die Datei herunter, statt einen leeren Rahmen zu zeigen."],
  },
  {
    datum: "2026-09-23",
    punkte: ["Vorlagen per QR-Code, Link oder Datei direkt an der Vorlagen-Karte teilen."],
  },
  {
    datum: "2026-09-18",
    punkte: ["Löschen, Ersetzen und Verwerfen fragen nach und bieten „Rückgängig“."],
  },
  {
    datum: "2026-09-15",
    punkte: [
      "Sitzplätze je Fahrzeug erfassbar; die App warnt, wenn die Plätze nicht für die Stärke reichen.",
      "Personal per Pfeilknopf umsortieren; die erste Person ist die Ansprechperson.",
    ],
  },
  {
    datum: "2026-09-13",
    punkte: ["Datenschutzfrist: Ein Bogen mit Stand älter als 90 Tage kommt ohne Namen, Funktionen und Rufnummern an."],
  },
  {
    datum: "2026-09-09",
    punkte: [
      "Scannen am Meldekopf: Bei mehrteiligen Codes quittiert der Suchrahmen jeden angenommenen Teil; in der Liste leuchtet die Zeile der eben eingegangenen Einheit auf. Ton und Zähler je Bogen gab es schon vorher.",
    ],
  },
  {
    datum: "2026-09-06",
    punkte: [
      "Die PDF-Vorschau blieb in einigen Browsern leer; behoben.",
      "Bogen aus einer PDF laden, notfalls über den QR-Code auf der PDF; ganze Ordner mit QR-Bildern auf einmal einlesen.",
      "Ein gemeinsamer Knopf zum Einlesen von Datei, PDF, Bild oder Link.",
    ],
  },
  {
    datum: "2026-09-05",
    punkte: [
      "QR-Codes sind gröber und lassen sich zuverlässiger scannen, auch vom Handydisplay; große Bögen verteilen sich dafür auf mehr Codes.",
      "Die PDF lässt sich auch offline erzeugen.",
    ],
  },
  {
    datum: "2026-08-31",
    punkte: [
      "QR-Scanner: Wo die Hauptkamera nicht mehr scharf stellt, liest er Codes auch aus kurzer Entfernung.",
      "Berufsvorschläge aus BERUFENET der Bundesagentur für Arbeit.",
    ],
  },
  {
    datum: "2026-08-29",
    punkte: [
      "USB-Handscanner: Die Anleitung zeigt Codes zum Einrichten und zum Zurücksetzen; eine verdrehte Tastaturbelegung des Scanners rechnet die App zurück.",
      "Ohne Kamera zeigt der Scanner den Stand eines mehrteiligen Bogens und nennt, warum ein Code nicht gelesen wurde.",
    ],
  },
  {
    datum: "2026-08-19",
    punkte: ["Der Dateiname der PDF trägt die Zeitgruppe des Stands (z. B. 191430aug26)."],
  },
  {
    datum: "2026-08-16",
    punkte: [
      "Themenseiten für Katastrophenschutz, Feuerwehr, Bundeswehr und die THW-Fachgruppen, mit anklickbarer Deutschlandkarte.",
      "Der erklärende Text auf der Startseite erscheint nur noch beim ersten Aufruf im Browser.",
    ],
  },
  {
    datum: "2026-08-15",
    punkte: ["Beispielbögen für DRK-Sanitätsdienst, ASB, Bundeswehr in der Amtshilfe und Pionierzüge."],
  },
  {
    datum: "2026-08-14",
    punkte: [
      "Beispielbögen des Katastrophenschutzes aus Baden-Württemberg, Rheinland-Pfalz, Mecklenburg-Vorpommern, Hessen, Bayern, Berlin, Nordrhein-Westfalen und dem Saarland sowie der Medizinischen Task Force des BBK.",
    ],
  },
  {
    datum: "2026-08-07",
    punkte: [
      "Tippziele für Handschuhe bemessen; im Querformat im Fahrzeug liegt der Weiter-Knopf nicht mehr unter der Leiste.",
      "Das PDF trägt oben die Zeile für den Meldekopf (Nr., eingegangen, übertragen) wie der Papiervordruck.",
    ],
  },
  {
    datum: "2026-08-06",
    punkte: [
      "Die Startseite fragt zuerst, was man vorhat: einen Bogen ausfüllen oder Bögen sammeln.",
      "Der Einheitstyp lässt sich tippen und aus Vorschlägen wählen.",
      "MzKW und MzGW in der THW-Fahrzeugauswahl; FGr N, FGr SB (B) und FGr BrB haben ihren MzGW in der Vorbelegung.",
      "Beim Scannen mehrteiliger Codes zeigt eine Kästchenzeile, welcher Teil noch fehlt.",
      "Eingegangene Einheiten, geänderte Stärken und neue Dialoge sind kurz hervorgehoben, damit man sieht, was sich getan hat.",
    ],
  },
  {
    datum: "2026-08-05",
    punkte: [
      "Einheitenliste als Excel-Datei im Format „Oldenburg“ (am 03.11.2026 wieder entfernt, siehe dort).",
      "USB-Handscanner am PC: Die Scan-Ansicht nimmt Codes auch über die Tastatur an.",
      "Fehlende Kraftfahrer für die Fahrzeuge einer Einheit fallen auf.",
    ],
  },
  {
    datum: "2026-08-04",
    punkte: [
      "Der Meldekopf findet Einsatzkräfte nach Qualifikation, etwa alle Kraftfahrer CE.",
      "Ein Bogen und ein ganzer Einsatz lassen sich als CSV-Datei für Excel herausgeben.",
      "Taktische Zeichen aus der Sammlung von jonas-koeritz (DV 102).",
      "Funktionen und Berufe schlagen sich beim Tippen selbst vor; Auswahllisten stehen im Alphabet.",
      "Anzeige wählbar: Standard, Feld (kräftiger Kontrast), Dunkel und Nacht.",
    ],
  },
  {
    datum: "2026-08-01",
    punkte: [
      "Der Bogen rechnet nach, ob alle einen Sitzplatz haben.",
      "Auseinandergerissene Züge lassen sich am Meldekopf aufteilen und wieder zusammenführen.",
      "Die Sammel-PDF nennt auch den Verpflegungsbedarf.",
      "Weitergabe per AirDrop und Quick Share ans Nachbargerät.",
      "Der Scanner sagt, wo die Kamerafreigabe hängt; die Windows-App auf ARM-Geräten findet ihre Kamera.",
    ],
  },
  {
    datum: "2026-07-31",
    punkte: [
      "Eingefügte Namenslisten füllen zuerst die leeren Plätze der Vorlage.",
      "Die Ebene (OV, Regionalstelle, Landesverband …) ist eine Auswahl statt eines Freitexts.",
      "Beispielbögen der Feuerwehren in Niedersachsen.",
    ],
  },
  {
    datum: "2026-07-30",
    punkte: [
      "Übungsbögen sind als solche gekennzeichnet, im Bogen, im PDF (Wasserzeichen) und in der Sammlung, und zählen nicht in die Lage.",
      "Der Stand eines Bogens trägt die Uhrzeit, als Zeitgruppe wie im Funk.",
    ],
  },
  {
    datum: "2026-07-29",
    punkte: ["Der Teilen-Link wird in Chat-Programmen vollständig als Link erkannt."],
  },
  {
    datum: "2026-07-28",
    punkte: ["Die App startet schneller: Was nur die PDF braucht, wird erst dann geladen."],
  },
  {
    datum: "2026-07-26",
    punkte: [
      "Einheitenliste am Meldekopf durchsuchen und sortieren.",
      "Folgemeldungen zeigen, was sich seit der letzten Meldung derselben Einheit geändert hat.",
      "Kleinere QR-Codes durch eine dichtere Kodierung.",
      "Ein weitergereichter Bogen behält das Echtheits-Siegel seines Ursprungs.",
      "Bedienung auch mit der Tastatur.",
    ],
  },
  {
    datum: "2026-07-25",
    punkte: [
      "Neues Erscheinungsbild der Oberfläche; die Fußzeile ist nach Zweck gegliedert.",
      "Beispielbögen als Tabelle mit Einheit und Herkunft, zum Anzeigen oder als PDF.",
      "„Alle Daten löschen“ nennt vorher, was gelöscht wird.",
      "Ein gescannter Bogen lässt sich aus der Übersicht direkt in eine Sammlung legen.",
    ],
  },
  {
    datum: "2026-07-24",
    punkte: [
      "Gemeldete Einheiten lassen sich am Meldekopf im Detail einsehen.",
      "Bogen als Link teilen, mit demselben Inhalt wie der QR-Code.",
      "Landesvorlagen der Bundesländer als Vorbelegung in Schritt 1.",
      "Die Farbe der Oberfläche folgt der Organisation des Bogens.",
      "Dauerscan am Meldekopf: Die Kamera bleibt an, jeder angenommene Bogen piept und zählt mit.",
      "Nachtmodus, Schnelleingabe für Namen und Übergeben-Dialog.",
      "Die Sammel-PDF trägt die komplette Einsatz-Sammlung, für die Schichtübergabe in einer Datei.",
    ],
  },
  {
    datum: "2026-07-18",
    punkte: [
      "Ein gemeinsames Feld für das Kennzeichen statt des THW-Sonderformats.",
      "Der Name der Einheit ergibt sich aus Organisation, Ort und Einheitstyp, statt doppelt erfasst zu werden.",
      "Der Kopf der PDF trägt die Kennfarbe der Organisation.",
      "QR-Code aus einem Foto oder Bildschirmfoto einlesen, direkt im Scanner.",
      "Beispielbögen des Katastrophenschutzes in Sachsen, Brandenburg und Thüringen.",
      "Zählung der Aufrufe über GoatCounter, beschrieben in der Datenschutzerklärung.",
    ],
  },
  {
    datum: "2026-07-17",
    punkte: [
      "Die PDF ist an die THWin-Vorlage angeglichen: Farben, Schrift, Ränder.",
      "Beispielbögen der DLRG und des Katastrophenschutzes in Niedersachsen.",
    ],
  },
  {
    datum: "2026-07-15",
    punkte: [
      "Datensicherung aller Daten in einer Datei, zum Einspielen auf einem anderen Gerät.",
      "Feld-Modus mit kräftigem Kontrast für draußen.",
      "Der angefangene Bogen speichert sich laufend selbst.",
      "QR-Code im Vollbild zum Vorzeigen.",
      "Hinweise auf fehlende Angaben; gelöschte Bögen landen erst im Papierkorb.",
    ],
  },
  {
    datum: "2026-07-14",
    punkte: [
      "Regionalstelle und Landesverband werden mit Kontaktdaten zum Ortsverband vorgeschlagen.",
      "100 Beispielbögen von THW-Einheiten aus ganz Deutschland, unten in der Fußzeile.",
    ],
  },
  {
    datum: "2026-07-13",
    punkte: [
      "Die Web-App funktioniert nach dem ersten Aufruf auch ohne Netz.",
      "Große Bögen verteilen sich auf mehrere QR-Codes; der Assistent zeigt den Fortschritt der Schritte.",
      "Echtheits-Siegel: Jeder Bogen wird mit einem Schlüssel des Geräts signiert.",
      "CSV-Export der Einsatz-Sammlung für die Führungsstelle.",
    ],
  },
  {
    datum: "2026-07-12",
    punkte: [
      "Vorlagen: einen Bogen als Vorlage speichern, vor dem Einsatz mustern (wer fehlt, wird gestrichen) und per QR-Code teilen.",
      "Einsatz-Sammlung für Meldekopf und Zugführer: Bögen sammeln, Stärke und Bedarf zusammenzählen, Zwischensummen je Zug, Sammel-PDF, Export und Import als Datei.",
      "Die PDF enthält die Daten des Bogens, sodass sie sich wieder einlesen lässt; unter dem QR-Code steht ein anklickbarer Link.",
      "Taktische Zeichen je Fahrzeug im PDF; Funkrufnamen nach der THW-Taschenkarte in der Vorbelegung.",
      "Ein Bogen-Link öffnet direkt die App, wenn sie installiert ist.",
    ],
  },
  {
    datum: "2026-07-11",
    punkte: [
      "Erste Fassung: Assistent in Schritten, PDF im Papier-Layout des Erfassungsbogens, Übergabe per QR-Code ohne Netz.",
      "Fahrzeuge werden nach StAN zum gewählten Einheitstyp vorbelegt; Hinweise auf unplausible Angaben.",
      "Kürzel des Ortsverbands mit Vorschlägen aus dem OV-Verzeichnis.",
      "Neben der Web-App gibt es Apps für Android, Windows und Linux; QR-Scanner in der App und im Browser.",
    ],
  },
];
