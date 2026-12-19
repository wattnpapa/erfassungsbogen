/**
 * Fügt eine einheitliche Kopf- und Fußnavigation in alle statischen
 * Content-Seiten unter public/ ein (bzw. aktualisiert sie, falls schon
 * vorhanden).
 *
 * Warum ein Skript statt von Hand pflegen: public/*.html sind unabhängige,
 * eigenständige Dateien ohne Server-Side-Includes oder Build-Templating —
 * jede Seite trägt ihr eigenes <style> und <body>. Ohne dieses Skript müsste
 * jede neue Organisations- oder Länderseite die Navigation manuell abtippen,
 * und ein Nav-Änderung (neuer Link, neue Reihenfolge) 33 Handbearbeitungen
 * nach sich ziehen. Das Skript injiziert stattdessen markierte Blöcke
 * (`<!-- NAV:START -->` … `<!-- NAV:END -->` nach `<body>`,
 * `<!-- FUSSNAV:START -->` … `<!-- FUSSNAV:END -->` im `<footer>`,
 * `<!-- KAFFEE:START -->` … `<!-- KAFFEE:END -->` mit dem Unterstützer-Badge direkt
 * davor, `<!-- WERKZEUGE:START -->` … `<!-- WERKZEUGE:END -->` als letzte Zeile des
 * `<footer>`) sowie die zugehörigen CSS-Blöcke am Ende des Style-Tags — beim
 * erneuten Lauf werden bestehende Blöcke ersetzt, nicht verdoppelt.
 *
 * Aufruf (Node ≥ 22): npm run content-nav
 *
 * Aufteilung zwischen den beiden Navigationen: Die Kopfzeile trägt nur die
 * sieben Einstiege, die auf jedem Handy in eine oder zwei Zeilen passen — mehr
 * Einträge sind keine Navigation mehr, sondern eine Linkwolke. Alles Weitere
 * hängt an uebersicht.html, dem einen vollständigen Verzeichnis; die Fußzeile
 * wiederholt die Hauptseiten, damit jede Seite von jeder anderen aus in
 * höchstens zwei Klicks erreichbar bleibt. Die Longtail-Seiten (12 Länder,
 * 3 THW-Fachgruppen) stehen bewusst nur auf der Übersicht und ihrer jeweiligen
 * Elternseite — sie in jede Fußzeile zu kippen, verwässert die interne
 * Verlinkung, statt sie zu stärken.
 *
 * Bewusst ohne JavaScript zur Laufzeit: Die Seiten müssen offline und ohne
 * Skript funktionieren (gleiche Prämisse wie der Rest der App). Die Nav ist
 * eine reine Flexbox-Zeile, die bei schmaler Breite umbricht — kein
 * Hamburger-Menü, kein Toggle. Die Aufklapp-Menüs der Einträge mit
 * Unterpunkten hängen ebenfalls nur an CSS (`:hover`, `:focus-within`).
 */

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kopfnavHtml } from "../src/app/kopfnav.js";
import { werkzeugeHtml } from "../src/app/werkzeuge.js";
import { kaffeeHtml } from "../src/app/kaffee.js";

const wurzel = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(wurzel, "public");

/** Seiten, die absichtlich KEINE Kopf- und Fußnavigation bekommen (die Werkzeugzeile schon). */
const AUSGENOMMEN = new Set(["404.html"]);

/**
 * Fußzeilen-Links: die Hauptseiten aller Bereiche, damit von jeder Seite aus
 * jede andere in höchstens zwei Klicks erreichbar ist. Vier Gruppen statt einer
 * punktgetrennten Zwanzigerkette — dieselbe Gliederung, die DESIGN.md mit den
 * „Fußzeilen-Gruppentiteln“ in der Versalzeile ohnehin vorsieht.
 *
 * Jeder vorhandene Link steht in genau einer Gruppe; nichts fällt weg. Die
 * beiden Grenzfälle offen begründet: „Stärkemeldung“ ist eine Feuerwehr-Seite
 * und steht deshalb bei den Organisationen, nicht bei den Einstiegen. „Papier
 * oder digital?“ ist eine Entscheidungshilfe vor der ersten Nutzung und steht
 * bei „Loslegen“, nicht beim Rechtlichen — dort stünde sie nur, weil sie sonst
 * nirgends passt.
 *
 * **Trefferflächen:** Die Links bleiben innerhalb ihrer Gruppe ein
 * punktgetrennter Textblock und damit Links im Fließtext — die
 * WCAG-2.5.8-Ausnahme greift unverändert. Sie zu Listeneinträgen zu machen,
 * hieße jedem der zwanzig Links 44 px zu geben; die Fußzeile wüchse auf dem
 * Handy von 264 px auf über 880 px und wäre damit das größte Element der Seite.
 * Die Gliederung ist der Gewinn, nicht die Listenform.
 */
interface FussGruppe {
  titel: string;
  links: { href: string; label: string }[];
}

const FUSSNAV: FussGruppe[] = [
  {
    titel: "Loslegen",
    links: [
      { href: "./", label: "Zurück zur App" },
      { href: "./uebersicht.html", label: "Alle Themen" },
      { href: "./anleitung.html", label: "Anleitung" },
      { href: "./vorlage.html", label: "Vorlage und Blanko-PDF" },
      { href: "./meldekopf.html", label: "Meldekopf digital" },
      { href: "./papier-oder-digital.html", label: "Papier oder digital?" },
    ],
  },
  {
    titel: "Organisationen",
    links: [
      { href: "./thw.html", label: "THW" },
      { href: "./feuerwehr.html", label: "Feuerwehr" },
      { href: "./staerkemeldung-feuerwehr.html", label: "Stärkemeldung" },
      { href: "./drk.html", label: "DRK" },
      { href: "./johanniter.html", label: "Johanniter" },
      { href: "./malteser.html", label: "Malteser" },
      { href: "./asb.html", label: "ASB" },
      { href: "./dlrg.html", label: "DLRG" },
    ],
  },
  {
    titel: "Behörden und Länder",
    links: [
      { href: "./katastrophenschutz.html", label: "Katastrophenschutz" },
      { href: "./bbk.html", label: "BBK" },
      { href: "./bundeswehr.html", label: "Bundeswehr" },
    ],
  },
  {
    titel: "Rechtliches",
    links: [
      { href: "./open-source-datenschutz.html", label: "Open Source und Datenschutz" },
      { href: "./datenschutz.html", label: "Datenschutz" },
      { href: "./autor.html", label: "Über den Autor" },
      { href: "./dienstleistungen.html", label: "Dienstleistungen" },
      { href: "./impressum.html", label: "Impressum" },
    ],
  },
];

/**
 * Die Leiste einer Seite samt Sprunglink und Marken. Die Einträge selbst und
 * ihr Markup stehen in src/app/kopfnav.ts — dieselbe Quelle, aus der auch das
 * Start-Gerüst von index.html und die React-Fassung der App entstehen. Vorher
 * standen sie hier, und die App hatte deshalb gar keine Leiste.
 *
 * Der Sprunglink bleibt hier: Er ist ein Fragment-Verweis („#inhalt") und damit
 * genau das, was die App nicht haben darf — dort trägt das URL-Fragment die
 * Nutzlast eines QR-Codes (siehe seiten-kopf.tsx).
 */
function navHtml(datei: string): string {
  return `<!-- NAV:START -->
  <a class="sprunglink" href="#inhalt">Zum Inhalt springen</a>
${kopfnavHtml(datei)}
  <!-- NAV:END -->`;
}

/**
 * Fußzeilen-Links in vier betitelten Gruppen, innerhalb der Gruppe weiterhin
 * `·`-getrennt. Der Link auf die Seite selbst fällt weg: Ein Verweis auf die
 * gerade offene Seite ist für den Leser nutzlos und für die interne
 * Verlinkung wertlos. Eine Gruppe, die dadurch leer würde, entfällt mit — ein
 * Gruppentitel über nichts liest sich wie abgeschnittener Inhalt (dieselbe
 * Überlegung wie die Leere-Tabelle-Regel in DESIGN.md).
 */
function fussNavHtml(datei: string): string {
  const gruppen = FUSSNAV.map((g) => ({
    titel: g.titel,
    links: g.links.filter((e) => e.href !== `./${datei}`),
  }))
    .filter((g) => g.links.length > 0)
    .map((g) => {
      const links = g.links
        .map((e) => `<a href="${e.href}">${e.label}</a>`)
        .join("\n            ·\n            ");
      return `<div class="fussnav-gruppe">
          <p class="fussnav-titel">${g.titel}</p>
          <p class="fussnav-links">
            ${links}
          </p>
        </div>`;
    })
    .join("\n        ");
  return `<!-- FUSSNAV:START -->
      <nav class="fussnav" aria-label="Weitere Seiten">
        ${gruppen}
      </nav>
      <!-- FUSSNAV:END -->`;
}

const NAV_CSS = `/* NAV:CSS:START */
    /* Sprunglink: sitzt außerhalb des Sichtfelds und kommt beim ersten Tabstopp
       hervor. Ohne ihn tabbt man auf jeder Seite durch Logo und acht Nav-Einträge,
       bevor der Text beginnt (WCAG 2.4.1). Nicht mit display:none oder
       visibility:hidden verstecken — dann wäre er auch für die Tastatur weg.
       Höhe aus --ziel-basis (2.75rem): mit 0.6rem Polster kam er auf 43 px und
       verfehlte das Maß um einen Pixel. Er liegt absolut und kostet die Seite
       dadurch keine Höhe. */
    .sprunglink { position: absolute; left: -9999px; top: 0; z-index: 40; display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 1rem; background: var(--blau); color: #fff; text-decoration: none; font-weight: 600; }
    .sprunglink:focus { left: 0; }
    .kopfnav { background: #fff; border-bottom: 1px solid var(--rand); }
    /* Dieselbe Breite wie main: Ein 60rem breiter Kopf über einer 44rem breiten
       Textspalte setzt zwei verschiedene linke Kanten auf eine Seite, die sonst
       durchgehend linksbündig steht. */
    /* Ohne senkrechtes Polster: Die Höhe der Leiste kommt jetzt aus den
       Trefferflächen ihrer Bedienelemente (2.75rem je Zeile) statt aus Polster
       plus Zeilenhöhe. Sonst käme das Maß oben drauf und die Leiste wüchse. */
    .kopfnav-inner { max-width: 44rem; margin: 0 auto; padding: 0 1rem; display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.2rem; }
    /* Grad aus der Leiter (--t-s), nicht 0.95rem: content-stil.mts zieht jeden
       Zwischenwert ohnehin auf die nächste tragende Stufe. Stünde hier der
       Zwischenwert, machte ein Lauf dieses Skripts die Angleichung wieder
       rückgängig — die Generatoren müssen in beliebiger Reihenfolge laufen.
       Höhe aus dem Maß statt aus der Zeilenhöhe: siehe .kopfnav-links a. */
    .kopfnav-logo { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 700; color: var(--blau); text-decoration: none; font-size: 0.875rem; margin-right: auto; }
    .kopfnav-links { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.9rem; }
    /* Trefferfläche aus dem Maß statt aus Polster plus Zeilenhöhe: --ziel-basis
       ist 2.75rem = 44 px (DESIGN.md). Mit 0.28rem Polster kam der Eintrag auf
       29 px — über den 24 px aus WCAG 2.5.8, aber unter dem produkteigenen Maß,
       und der Wert entstand zufällig aus Schriftgrad und Polster. min-height
       plus inline-flex hält ihn unabhängig davon.
       (Die punktgetrennte Fußnav bleibt ein Textblock und fällt unter die
       WCAG-Ausnahme für Links im Fließtext — sie wird nicht angefasst.)
       Grad aus der Leiter (--t-xs = 0.8125rem), siehe .kopfnav-logo. */
    .kopfnav-links a { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0; color: #5c6478; text-decoration: none; font-size: 0.8125rem; white-space: nowrap; }
    /* Der Konflikt zwischen Trefferfläche und Kopfhöhe, offen ausgetragen:
       Auf 375 px bricht die Linkreihe auf zwei Zeilen um. Drei Zeilen à 44 px
       (Logo plus zwei Linkzeilen) ergäben 132 px Kopf — 16 % des Sichtfelds,
       statt der gemessenen 116 px. Deshalb behalten die Einträge dort 2rem
       (32 px): über den 24 px der WCAG-Vorgabe, unter dem Produktmaß. Gemessen
       auf 375 px steht die Leiste damit bei 109 px statt der bisherigen 116 —
       das gestrichene senkrechte Polster von .kopfnav-inner zahlt die höheren
       Ziele mehr als aus. Das eigentliche Problem sind nicht die Zeilenhöhen,
       sondern die Zahl der Zeilen; die gehört in einen eigenen Schritt.
       Dieser Schritt ist getan (mobil nur noch „Alle Themen" und die eigene
       Rubrik, siehe unten): zwei Zeilen, und damit gilt auch hier das volle
       Maß — Audit Runde 2, R2-G3 hatte 32 px gemessen. */
    .kopfnav-links a:hover { color: var(--blau-hell); text-decoration: underline; }
    .kopfnav-links a.aktiv { color: var(--blau); font-weight: 600; }
    .kopfnav-eintrag { position: relative; display: inline-flex; }
    /* Rechteckig wie alles andere (Null-Radius-Regel). Der Schatten bleibt: Das
       Menü schwebt tatsächlich über dem Inhalt, und genau dafür lässt die
       Flach-im-Stand-Regel ihn zu — im Wert des dokumentierten Dropdown-Schattens. */
    .kopfnav-unter { position: absolute; top: 100%; left: -0.6rem; z-index: 30; display: none; grid-template-columns: 1fr; gap: 0.05rem; margin-top: 0.55rem; padding: 0.4rem; background: #fff; border: 1px solid var(--rand); border-radius: 0; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); }
    .kopfnav-unter-breit { grid-template-columns: 1fr 1fr; }
    /* Auch die Menüeinträge sind Bedienelemente und bekommen das Maß. Das Menü
       liegt absolut über dem Inhalt — die Höhe kostet die Leiste nichts. */
    .kopfnav-unter a { display: flex; align-items: center; min-height: 2.75rem; padding: 0 0.6rem; border-radius: 0; }
    .kopfnav-unter a:hover { background: var(--grau); text-decoration: none; }
    /* Der unsichtbare Streifen überbrückt den Abstand zwischen Eintrag und
       Menü — ohne ihn klappt das Menü beim Hinüberfahren wieder zu. */
    .kopfnav-unter::before { content: ""; position: absolute; left: 0; right: 0; top: -0.6rem; height: 0.6rem; }
    .kopfnav-eintrag:focus-within .kopfnav-unter { display: grid; }
    /* Nur mit echtem Zeiger aufklappen: Auf Touchgeräten würde der erste Tipp
       sonst das Menü öffnen, statt dem Link zu folgen. Dort führt der Eintrag
       auf die Seite, die dieselben Unterpunkte ohnehin auflistet. */
    @media (hover: hover) and (pointer: fine) {
      .kopfnav-eintrag:hover .kopfnav-unter { display: grid; }
    }
    /* Fußzeile in vier Gruppen statt einer punktgetrennten Zwanzigerkette. Die
       Gruppentitel stehen in der Versalzeile aus DESIGN.md (Mono, 700,
       0.8125rem, ls 0.1em, uppercase, --text-2) — dieselbe
       Meldevordruck-Anmutung wie die Spaltenköpfe in der App.
       Die Links bleiben innerhalb der Gruppe ein Textblock und damit Links im
       Fließtext: Die WCAG-2.5.8-Ausnahme greift weiter. Als Listenpunkte
       bräuchte jeder der zwanzig 44 px, und die Fußzeile wüchse auf dem Handy
       von 264 px auf über 880 px.
       auto-fit ab 9rem: am Breitbild vier Spalten nebeneinander, auf 375 px
       zwei. Gemessen auf 375 px: einspaltig wäre die Fußnavigation 350 px hoch,
       zweispaltig 291 px. Enger als 9rem bringt nichts mehr — die Spalten sind
       dann schmaler als die längsten Beschriftungen, und was an Spaltenzahl
       gewonnen wird, geht an Zeilenumbrüchen wieder verloren. */
    .fussnav { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1.2rem 1.5rem; }
    .fussnav-titel { margin: 0 0 0.2rem; font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace; font-weight: 700; font-size: 0.8125rem; letter-spacing: 0.1em; text-transform: uppercase; color: #5c6478; }
    .fussnav-links { margin: 0; line-height: 1.8; }
    /* Weniger Entscheidungen auf 375 px, ohne Skript und ohne verlorene Rubrik.
       Sieben Einträge plus Logo passen dort nicht in eine Reihe; die Leiste
       brach deshalb auf drei Zeilen um (Logo plus zwei Linkzeilen, 109 px).
       Ein Hamburger-Menü schied aus — die Aufklappmenüs sind auf Touch bewusst
       abgeschaltet (siehe unten), und ein Umschalter bräuchte JavaScript, das
       diese Seiten nicht haben dürfen.
       Also bleibt mobil sichtbar, was der Leser dort wirklich braucht: „Alle
       Themen“ als Sammelweg auf das vollständige Verzeichnis und der Eintrag
       der Rubrik, in der er gerade steht. Die übrigen tragen "nur-breit". Sie
       bleiben im Markup (Suchmaschinen sehen sie, die Fußzeile führt sie in
       ihren vier Gruppen), sind aber nicht mehr Teil der Entscheidung, die
       oben auf dem Bildschirm getroffen werden muss.
       Der Selektor nennt beide Klassen, weil ".kopfnav-eintrag" weiter oben
       "display: inline-flex" setzt: Mit ".nur-breit" allein stünde Gleichstand
       bei der Spezifität und die spätere Regel entschiede — eine Abhängigkeit
       von der Reihenfolge, die kein Leser dieses Blocks erwartet. */
    @media (max-width: 30rem) {
      .kopfnav-links .nur-breit { display: none; }
    }
    /* NAV:CSS:END */`;

/**
 * Inhalt der Fußzeile bis zum Markenhinweis bzw. `</footer>`. Group 1 ist das
 * öffnende `<footer>`-Tag, Group 2 der zu ersetzende Bereich, Group 3 das Ende.
 */
const FUSS_MUSTER = /(<footer[^>]*>)([\s\S]*?)\s*(<!-- HINWEIS:START -->|<!-- KAFFEE:START -->|<!-- WERKZEUGE:START -->|<\/footer>)/;

/**
 * Werkzeugzeile (src/app/werkzeuge.ts): die letzte Zeile jeder Fußzeile, auch
 * auf 404.html, das sonst keine Navigation bekommt. Werte aus den Rollen-Token
 * der Seiten: --text-2 für die Schrift, --rand für Linie und Unterstreichung,
 * --blau (die Kennfarbe, in jedem Anzeigemodus neu belegt) beim Überfahren.
 * Der Schriftgrad erbt den Nebentext der Fußzeile (0.875rem). Die Höhe ist das
 * Tippmaß aller Seiten (--ziel-basis, 2.75rem) — die Links stehen als Reihe,
 * nicht im Fließtext, die WCAG-Ausnahme greift hier nicht.
 */
const WERKZEUGE_CSS = `/* WERKZEUGE:CSS:START */
    footer .werkzeuge { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.5rem; margin-top: 1rem; padding-top: 0.5rem; border-top: 1px solid var(--rand); color: var(--text-2); }
    footer .werkzeuge a { display: inline-flex; align-items: center; min-height: 2.75rem; color: var(--text-2); text-decoration: underline; text-decoration-color: var(--rand); text-underline-offset: 0.2em; }
    footer .werkzeuge a:hover { color: var(--blau); text-decoration-color: currentColor; }
    /* WERKZEUGE:CSS:END */`;

/** Werkzeugzeile als letztes Element der Fußzeile einsetzen bzw. erneuern. */
function injectWerkzeuge(inhalt: string, datei: string): string {
  let neu = inhalt;
  const blockMuster = /<!-- WERKZEUGE:START -->[\s\S]*?<!-- WERKZEUGE:END -->/;
  if (blockMuster.test(neu)) {
    neu = neu.replace(blockMuster, werkzeugeHtml());
  } else if (neu.includes("</footer>")) {
    neu = neu.replace(/\n?(\s*)<\/footer>/, `\n      ${werkzeugeHtml()}\n$1</footer>`);
  } else {
    console.warn(`Werkzeugzeile übersprungen (kein <footer>): ${datei}`);
    return neu;
  }
  const cssMuster = /\/\* WERKZEUGE:CSS:START \*\/[\s\S]*?\/\* WERKZEUGE:CSS:END \*\//;
  if (cssMuster.test(neu)) {
    neu = neu.replace(cssMuster, WERKZEUGE_CSS);
  } else {
    neu = neu.replace("  </style>", `    ${WERKZEUGE_CSS}\n  </style>`);
  }
  return neu;
}

/**
 * Unterstützer-Badge (src/app/kaffee.ts) direkt vor der Werkzeugzeile, auf allen
 * Seiten mit Fußzeile (auch 404.html). Farben fest in Gelb und Schwarz von Buy Me
 * a Coffee, in jedem Anzeigemodus gleich; Tippmaß 2.75rem wie die Werkzeugzeile.
 */
const KAFFEE_CSS = `/* KAFFEE:CSS:START */
    footer .kaffee { margin: 1rem 0 0; }
    footer .kaffee a.kaffee-badge { display: inline-flex; align-items: center; gap: 0.25rem; min-height: 2.75rem; padding: 0 0.5rem 0 0.4rem; background: #ffdd00; color: #000; border: 1px solid #000; border-radius: 0; font-size: 0.875rem; font-weight: 600; text-decoration: none; white-space: nowrap; }
    footer .kaffee a.kaffee-badge:hover { background: #ffe94d; color: #000; }
    footer .kaffee a.kaffee-badge:focus-visible { outline: 3px solid var(--blau); outline-offset: 2px; }
    /* KAFFEE:CSS:END */`;

/** Badge vor der Werkzeugzeile einsetzen bzw. erneuern (setzt injectWerkzeuge voraus). */
function injectKaffee(inhalt: string, datei: string): string {
  let neu = inhalt;
  const blockMuster = /<!-- KAFFEE:START -->[\s\S]*?<!-- KAFFEE:END -->/;
  if (blockMuster.test(neu)) {
    neu = neu.replace(blockMuster, kaffeeHtml());
  } else if (neu.includes("<!-- WERKZEUGE:START -->")) {
    neu = neu.replace("<!-- WERKZEUGE:START -->", `${kaffeeHtml()}\n      <!-- WERKZEUGE:START -->`);
  } else {
    console.warn(`Kaffee-Badge übersprungen (keine Werkzeugzeile): ${datei}`);
    return neu;
  }
  const cssMuster = /\/\* KAFFEE:CSS:START \*\/[\s\S]*?\/\* KAFFEE:CSS:END \*\//;
  if (cssMuster.test(neu)) {
    neu = neu.replace(cssMuster, KAFFEE_CSS);
  } else {
    neu = neu.replace("  </style>", `    ${KAFFEE_CSS}\n  </style>`);
  }
  return neu;
}

/**
 * Darf der bisherige Fußzeilen-Inhalt überschrieben werden?
 *
 * Historisch stand dort auf jeder Seite eine von Hand gepflegte Linkzeile —
 * genau die soll dieses Skript ablösen. Ein Fußbereich, der darüber hinaus Text
 * enthält, wäre dagegen echter Seiteninhalt; ihn wortlos zu löschen, wäre der
 * schlimmste Fehler, den dieses Skript machen kann. Darum wird nur ersetzt, was
 * nachweislich nur aus Links, Trennzeichen und dem eigenen Block besteht.
 */
function nurLinks(inhalt: string): boolean {
  const rest = inhalt
    .replace(/<!-- FUSSNAV:START -->[\s\S]*?<!-- FUSSNAV:END -->/g, "")
    .replace(/<nav[^>]*>|<\/nav>/g, "")
    .replace(/<a\s[^>]*>[\s\S]*?<\/a>/g, "")
    .replace(/·/g, "");
  return rest.trim() === "";
}

function inject(inhalt: string, datei: string): string {
  let neu = inhalt;

  // Bestehenden Nav-Block ersetzen oder frisch nach <body> einfügen.
  const navBlockMuster = /<!-- NAV:START -->[\s\S]*?<!-- NAV:END -->/;
  if (navBlockMuster.test(neu)) {
    neu = neu.replace(navBlockMuster, navHtml(datei));
  } else {
    neu = neu.replace("<body>\n", `<body>\n  ${navHtml(datei)}\n\n`);
  }

  // Sprungziel für den Sprunglink. Ohne id am <main> zeigt er ins Leere.
  if (!/<main[^>]*\bid="inhalt"/.test(neu)) {
    neu = neu.replace(/<main(\s|>)/, '<main id="inhalt"$1');
  }

  // Fußzeilen-Links ersetzen — aber nur, wenn dort nichts als Links steht.
  const treffer = neu.match(FUSS_MUSTER);
  if (!treffer) {
    console.warn(`Fußnavigation übersprungen (kein <footer>): ${datei}`);
  } else if (!nurLinks(treffer[2])) {
    console.warn(`Fußnavigation übersprungen (Fußzeile enthält eigenen Inhalt): ${datei}`);
  } else {
    neu = neu.replace(FUSS_MUSTER, `$1\n      ${fussNavHtml(datei)}\n      $3`);
  }

  // Bestehenden CSS-Block ersetzen oder vor </style> einfügen.
  const cssBlockMuster = /\/\* NAV:CSS:START \*\/[\s\S]*?\/\* NAV:CSS:END \*\//;
  if (cssBlockMuster.test(neu)) {
    neu = neu.replace(cssBlockMuster, NAV_CSS);
  } else {
    neu = neu.replace("  </style>", `${NAV_CSS}\n  </style>`);
  }

  return neu;
}

function main(): void {
  const dateien = readdirSync(publicDir).filter((d) => d.endsWith(".html"));

  let geaendert = 0;
  for (const datei of dateien) {
    const pfad = join(publicDir, datei);
    const vorher = readFileSync(pfad, "utf8");
    const nachher = injectKaffee(injectWerkzeuge(AUSGENOMMEN.has(datei) ? vorher : inject(vorher, datei), datei), datei);
    if (nachher !== vorher) {
      writeFileSync(pfad, nachher, "utf8");
      geaendert++;
    }
  }
  console.log(`Kopfnavigation aktualisiert: ${geaendert}/${dateien.length} Seiten.`);
}

main();
