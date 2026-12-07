# language: de
Funktionalität: Darstellung, Datensicherung und Auskunft
  Die App läuft im Einsatz auch draußen und nachts, hält alle Daten lokal und
  muss sie auf Wunsch sichern oder restlos löschen können — dazu die
  Pflichtangaben und die Übungsbögen.

  Szenario: Anzeigemodus umschalten und über den Neustart behalten
    Angenommen ich öffne die App
    Dann ist der Anzeigemodus "Standard" aktiv
    Wenn ich den Anzeigemodus "Feld" wähle
    Dann ist der Anzeigemodus "Feld" aktiv
    Wenn ich die Seite neu lade
    Dann ist der Anzeigemodus "Feld" aktiv
    Wenn ich den Anzeigemodus "Nacht" wähle
    Dann ist der Anzeigemodus "Nacht" aktiv

  # Rückmeldung aus Cuxhaven (August 2026): auf einem Android-Gerät mit dunklem
  # Systemdesign war der Hintergrund dunkel, die Schrift aber schwarz. Seit dem
  # Audit „Nacht und Sicht" (docs/audits/nacht-und-sicht.md) startet die App bei dunklem
  # Systemdesign im eigenen, vollständig abgestimmten Modus „Dunkel" — geerbt
  # wird die Wahl, nicht einzelne Farben. Eine ausdrückliche Wahl hat Vorrang.
  Szenario: Dunkles Systemdesign lässt die App lesbar
    Angenommen mein Gerät auf dunkles Design eingestellt ist
    Und die App sich als Android-App zeigt
    Und ich öffne die App
    Dann ist der Anzeigemodus "Dunkel" aktiv
    Und hebt sich jeder Text von seiner Fläche ab
    Wenn ich den Anzeigemodus "Standard" wähle
    Dann hebt sich jeder Text von seiner Fläche ab
    Wenn ich die Seite neu lade
    Dann ist der Anzeigemodus "Standard" aktiv
    Und hebt sich jeder Text von seiner Fläche ab

  # Rückmeldung Anwender (August 2026): „Nacht ist aus irgendeinem Grund weiß."
  # Feld und Nacht belegen die App-Token neu — die App-Anmutung rechnet aber aus
  # ihrer eigenen Plattformpalette. Fehlt die zum Modus, bleibt dort die helle
  # Systemfläche stehen, und die Kopfzeile trägt dunkle Schrift auf dunklem Balken.
  Szenario: Feld und Nacht bleiben auch mit Android-Anmutung lesbar
    Angenommen die App sich als Android-App zeigt
    Und ich öffne die App
    # Das Fach steht offen, damit auch sein Inhalt (Verweis-Knopf, Hinweistext) geprüft wird.
    Und ich "Absender für übergebene Bögen" aufklappe
    Wenn ich den Anzeigemodus "Feld" wähle
    Dann hebt sich jeder Text von seiner Fläche ab
    Wenn ich den Anzeigemodus "Nacht" wähle
    Dann hebt sich jeder Text von seiner Fläche ab
    Und liegt die App auf dunklem Grund
    Wenn ich den Anzeigemodus "Dunkel" wähle
    Dann hebt sich jeder Text von seiner Fläche ab
    Und liegt die App auf dunklem Grund

  Szenario: Datensicherung erstellen
    Angenommen ich öffne die App
    Wenn ich auf "Datensicherung" klicke
    Dann sehe ich den Dialog "Datensicherung"
    Und sehe ich den Hinweis "Die Datei enthält den privaten Signaturschlüssel"
    Wenn ich auf "Sicherung erstellen…" klicke und eine Datei erhalte
    Dann heißt die heruntergeladene Datei wie "*.json"

  Szenario: Eine Sicherung holt die Daten auf ein leergeräumtes Gerät zurück
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "Als Vorlage speichern" klicke
    Und ich im Dialog "Name der Vorlage" mit "FGr K Oldenburg" fülle
    Und ich im Dialog auf "Vorlage speichern" klicke
    # Erst die Rückmeldung abwarten: Das Schließen des Dialogs nimmt seinen Verlaufseintrag
    # asynchron zurück, ein sofortiger Tipp auf „Startseite" landete sonst wieder im Bogen.
    Dann sehe ich den Hinweis 'Als Vorlage „FGr K Oldenburg“ gespeichert.'
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Datensicherung" klicke
    Und ich auf "Sicherung erstellen…" klicke und eine Datei erhalte
    Und ich im Dialog auf "Schließen" klicke
    Und ich auf "Alle Daten löschen" klicke
    Und ich im Dialog "Ja, alle lokalen Daten dieser App endgültig löschen" ankreuze
    Und ich im Dialog auf "Endgültig löschen" klicke
    Und ich im Dialog auf "Neu starten" klicke
    Dann sehe ich "Gespeicherte Vorlagen" nicht
    Wenn ich auf "Datensicherung" klicke
    Und ich die zuletzt erhaltene Datei über "Sicherung einspielen…" einlese
    Dann sehe ich den Dialog "Sicherung einspielen?"
    Wenn ich im Dialog auf "Einspielen und ersetzen" klicke
    Dann sehe ich den Dialog "Sicherung eingespielt"
    Wenn ich im Dialog auf "Neu laden" klicke
    Dann sehe ich die Überschrift "Gespeicherte Vorlagen"
    Wenn ich "Gespeicherte Vorlagen" aufklappe
    Dann sehe ich die Überschrift "FGr K Oldenburg"

  Szenario: Ohne Netz startet die App weiter
    Angenommen ich öffne die App
    Wenn ich die App vom Netz trenne
    Und ich die Seite neu lade
    Dann sehe ich die Überschrift "Digitaler Einheiten-Erfassungsbogen"
    Und sehe ich die Schaltfläche "Neuen Bogen erstellen"
    Und sehe ich den Hinweis "Funktioniert komplett offline"

  Szenario: Ohne Netz entsteht auch der Bogen samt QR-Code
    Angenommen ich öffne die App
    Wenn ich die App vom Netz trenne
    Und ich die Seite neu lade
    Und ich auf "Neuen Bogen erstellen" klicke
    Und ich zum Schritt "6. Übersicht" wechsle
    Dann sehe ich die Überschrift "Gesamtübersicht"
    Und sehe ich das Bild "EEB2-QR-Code"

  Szenario: Alle Daten löschen verlangt einen bewussten Haken
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Alle Daten löschen" klicke
    Dann sehe ich den Dialog "Alle lokalen Daten löschen"
    Und sehe ich den Hinweis "der aktuelle Bogen-Entwurf"
    Und ist die Schaltfläche "Endgültig löschen" gesperrt
    Wenn ich im Dialog "Ja, alle lokalen Daten dieser App endgültig löschen" ankreuze
    Dann ist die Schaltfläche "Endgültig löschen" bedienbar

  Szenario: Alle Daten löschen leert den Gerätespeicher
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Alle Daten löschen" klicke
    Und ich im Dialog "Ja, alle lokalen Daten dieser App endgültig löschen" ankreuze
    Und ich im Dialog auf "Endgültig löschen" klicke
    Dann sehe ich den Dialog "Alle lokalen Daten gelöscht"
    Wenn ich im Dialog auf "Neu starten" klicke
    Dann sehe ich die Schaltfläche "Neuen Bogen erstellen"
    Und sehe ich die Schaltfläche "Fortsetzen" nicht

  Szenario: Löschen abbrechen lässt die Daten stehen
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Alle Daten löschen" klicke
    Und ich im Dialog auf "Abbrechen" klicke
    Dann ist kein Dialog offen
    Und sehe ich die Schaltfläche "Fortsetzen"

  Szenario: Angefangenen Bogen direkt von der Startseite verwerfen
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Bogen schließen" klicke
    Dann sehe ich den Dialog "Angefangenen Bogen schließen?"
    Wenn ich im Dialog auf "Bogen schließen" klicke
    Dann sehe ich den Hinweis "Angefangener Bogen geschlossen — Rückholung oben auf der Startseite."
    Und sehe ich die Schaltfläche "Fortsetzen" nicht

  Szenario: Das Verwerfen abbrechen lässt den angefangenen Bogen stehen
    Angenommen ich öffne einen geteilten Bogen-Link eines alten Bogens
    Wenn ich auf "‹ Startseite" klicke
    Und ich auf "Bogen schließen" klicke
    Und ich im Dialog auf "Abbrechen" klicke
    Dann ist kein Dialog offen
    Und sehe ich die Schaltfläche "Fortsetzen"

  Szenario: Pflichtangaben sind aus der Fußzeile erreichbar
    Angenommen ich öffne die App
    Wenn ich auf "Impressum" klicke
    Dann sehe ich den Dialog "Impressum"
    Wenn ich im Dialog auf "Schließen" klicke
    Und ich auf "Datenschutz" klicke
    Dann sehe ich den Dialog "Datenschutz"
    Und sehe ich die Überschrift "1. Verantwortlicher"

  Szenario: Übungsbögen lassen sich durchblättern und öffnen
    Angenommen ich öffne die App
    # Einstieg ist der Abschnitt unter „So funktioniert’s“ — die Fußzeile hat keinen Link mehr.
    Wenn ich auf "Übungsbögen ansehen" klicke
    Dann sehe ich den Dialog "Übungsbögen"
    Und sehe ich den Hinweis "Was sind Übungsbögen?"
    Und sehe ich den Hinweis "Praktische Ausbildung"

  Szenario: Der Erststart erklärt das Grundprinzip
    Angenommen ich öffne die App
    Dann sehe ich die Überschrift "So funktioniert’s"
    Und sehe ich den Hinweis "1. Bogen ausfüllen"
    Und sehe ich den Hinweis "Alle Daten bleiben auf diesem Gerät"

  Szenario: Ein kaputter Link meldet sich verständlich
    Angenommen ich öffne einen Bogen-Link mit beschädigtem Inhalt
    Dann sehe ich den Hinweis "Der geöffnete Link enthält keinen gültigen Erfassungsbogen."
    Und sehe ich die Schaltfläche "Neuen Bogen erstellen"
