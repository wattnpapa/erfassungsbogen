/**
 * Papierbogen einlesen, Teil 2: Was bedeuten die Zellen?
 *
 * scan-bild.ts liefert je Seite Tabellen mit Zellen und weiß nur, wie sie
 * aussehen. Hier wird daraus die Struktur des Bogens:
 *
 *  - Personal, Qualifikationen und „Sonstiges" folgen aus der Form der Tabelle
 *    und der Reihenfolge der Spalten. Dafür braucht es keine Texterkennung.
 *  - Der Kopf (Einheit, Ebenen, Zeitraum, Auftrag, Fahrzeuge) ist ein
 *    unregelmäßiges Gitter, in dem sich Vordruck und Ausdruck unterscheiden.
 *    Gemeinsam haben sie die gedruckten Beschriftungen. {@link kopfZuordnen}
 *    liest deshalb die Texte der Kopfzellen (aus der Texterkennung) und sucht
 *    die Beschriftung; der Wert steht dahinter in derselben Zelle oder in der
 *    Zelle rechts daneben.
 *
 * Reine Funktionen ohne DOM. Nur nachgeladen (scan-ui.tsx).
 */

import type { Raster, Zelle } from "./scan-bild";

/** Eine Zelle samt der Seite, von der sie stammt. */
export interface ScanZelle {
  seite: number;
  zelle: Zelle;
}

/** Eine beschriebene Personalzeile; `null` = die Zelle ist leer oder die Spalte gibt es auf diesem Bogen nicht. */
export interface PersonalZeile {
  funktion: ScanZelle | null;
  rolle: ScanZelle | null;
  name: ScanZelle | null;
  /** Nur der Vordruck hat diese Spalte; der Ausdruck führt die Erreichbarkeit hinter dem Namen. */
  erreichbarkeit: ScanZelle | null;
}

export interface QualiZeile {
  name: ScanZelle | null;
  qualifikation: ScanZelle | null;
}

/** Eine Kopfzelle für {@link kopfZuordnen}: Lage, ob beschrieben und (falls gelesen) ihr Text. */
export interface KopfZelle extends ScanZelle {
  /** Laufende Nummer der Tabelle auf der Seite — Nachbarn gibt es nur innerhalb einer Tabelle. */
  tabelle: number;
  text?: string;
}

export interface SeitenStruktur {
  personal: PersonalZeile[];
  qualifikationen: QualiZeile[];
  sonstiges: ScanZelle[];
  /** Alle Zellen der Kopftabellen, auch die leeren (als Nachbarn gebraucht). */
  kopf: KopfZelle[];
}

/** Tabellen und Zellen einer Seite nach ihrer Bedeutung sortieren. */
export function seitenStruktur(seite: number, raster: Raster): SeitenStruktur {
  const s: SeitenStruktur = { personal: [], qualifikationen: [], sonstiges: [], kopf: [] };
  const zelle = (z: Zelle | undefined): ScanZelle | null => (z && !z.leer ? { seite, zelle: z } : null);
  raster.tabellen.forEach((t, nr) => {
    if (t.art === "kopf") {
      for (const z of t.zeilen.flat()) s.kopf.push({ seite, zelle: z, tabelle: nr });
      return;
    }
    // Gleichmäßige Tabellen: die erste Zeile ist der gedruckte Spaltenkopf
    // (er steht auf jeder Seite wieder, auch im Ausdruck).
    for (const zeile of t.zeilen.slice(1)) {
      if (zeile.every((z) => z.leer)) continue;
      if (t.art === "personal") {
        s.personal.push({
          funktion: zelle(zeile[0]),
          rolle: zelle(zeile[1]),
          name: zelle(zeile[2]),
          erreichbarkeit: zelle(zeile[3]),
        });
      } else if (t.art === "qualifikation") {
        s.qualifikationen.push({ name: zelle(zeile[0]), qualifikation: zelle(zeile[1]) });
      } else {
        const z = zelle(zeile[0]);
        if (z) s.sonstiges.push(z);
      }
    }
  });
  return s;
}

/** Was ein Kopffeld ist. `index` zählt Ebenen bzw. Fahrzeuge von oben nach unten. */
export type KopfArt =
  | "einheitstyp"
  | "ebeneName"
  | "ebeneKontakt"
  | "zeitraum"
  | "ortAuftrag"
  | "einsatzbeginn"
  | "einsatzende"
  | "fahrzeugTyp"
  | "kennzeichen"
  | "funkrufname"
  | "aenderungen";

export interface KopfFeld extends ScanZelle {
  art: KopfArt;
  index: number;
  /** Beschriftung für das Eingabefeld, z. B. „Fahrzeug 2: Kennzeichen". */
  titel: string;
  /** Was die Texterkennung in der Zelle gelesen hat, ohne die gedruckte Beschriftung. Bei Handschrift unbrauchbar. */
  vorschlag: string;
  /** Nur `ebeneName`: gedruckte Bezeichnung der Ebene („OV", „RB", „Einheit / Standort"). */
  ebene?: string;
}

/** Vergleichsform für Beschriftungen: nur Kleinbuchstaben. Die Texterkennung streut Satzzeichen und Leerzeichen. */
function nurBuchstaben(text: string): string {
  return text.toLowerCase().replace(/[^a-zäöüß]/g, "");
}

/** Gedruckte Beschriftung am Anfang entfernen („Fahrzeug: GKW" → „GKW"). */
function ohneBeschriftung(text: string, muster: RegExp): string {
  return text.replace(muster, "").replace(/\s+/g, " ").trim();
}

const BESCHRIFTUNG = {
  fahrzeug: /^\s*Fahrzeug\s*[:.;]?\s*/i,
  kennzeichen: /^\s*Kennzeichen\s*[:.;]?\s*/i,
  furn: /^\s*FuRn\s*[:.;]?\s*/i,
  einheit: /^\s*Einheit\s*[:.;]?\s*/i,
  beginn: /^\s*Einsatzbeginn\s*[:.;]?\s*/i,
  ende: /^\s*Einsatzende\s*[:.;]?\s*/i,
};

/** Überlappen sich zwei Zellen senkrecht (bzw. waagerecht) zu mehr als der Hälfte der kleineren? */
function ueberlappt(a0: number, a1: number, b0: number, b1: number): boolean {
  const gemeinsam = Math.min(a1, b1) - Math.max(a0, b0);
  return gemeinsam > 0.5 * Math.min(a1 - a0, b1 - b0);
}

/**
 * Kopfzellen einer Seite über ihre gedruckten Beschriftungen deuten.
 *
 * Erwartet die Texte aller beschriebenen Kopfzellen. Zurück kommen nur Felder,
 * in denen etwas steht; eine Beschriftung ohne Eintrag ergibt kein Feld.
 */
export function kopfZuordnen(zellen: KopfZelle[]): KopfFeld[] {
  const felder: KopfFeld[] = [];
  const text = (k: KopfZelle): string => (k.text ?? "").trim();
  const nachbarn = (k: KopfZelle): KopfZelle[] =>
    zellen.filter(
      (a) =>
        a !== k &&
        a.seite === k.seite &&
        a.tabelle === k.tabelle &&
        ueberlappt(a.zelle.y, a.zelle.y + a.zelle.h, k.zelle.y, k.zelle.y + k.zelle.h),
    );
  const rechtsVon = (k: KopfZelle): KopfZelle | undefined =>
    nachbarn(k)
      .filter((a) => a.zelle.x > k.zelle.x)
      .sort((p, q) => p.zelle.x - q.zelle.x)[0];
  const linksVon = (k: KopfZelle): KopfZelle | undefined =>
    nachbarn(k)
      .filter((a) => a.zelle.x < k.zelle.x)
      .sort((p, q) => q.zelle.x - p.zelle.x)[0];
  const feld = (k: KopfZelle | undefined, art: KopfArt, index: number, titel: string, vorschlag?: string, ebene?: string): void => {
    if (!k || k.zelle.leer) return;
    felder.push({ seite: k.seite, zelle: k.zelle, art, index, titel, vorschlag: (vorschlag ?? text(k)).replace(/\s+/g, " ").trim(), ...(ebene ? { ebene } : {}) });
  };
  /**
   * Der Wert zu einer Beschriftung: die Zelle rechts daneben. Steht dort nichts
   * (oder gibt es sie nicht), aber hinter der Beschriftung in derselben Zelle,
   * dann diese — so schreibt man auf dem Vordruck in schmale Felder.
   */
  const wert = (k: KopfZelle, muster: RegExp, art: KopfArt, titel: string): void => {
    const rechts = rechtsVon(k);
    const rest = ohneBeschriftung(text(k), muster);
    if (rechts && !rechts.zelle.leer) feld(rechts, art, 0, titel);
    else if (rest.length >= 2) feld(k, art, 0, titel, rest);
  };

  const sortiert = [...zellen].sort((p, q) => p.seite - q.seite || p.zelle.y - q.zelle.y || p.zelle.x - q.zelle.x);
  let ebenen = 0;
  let fahrzeuge = 0;
  for (const k of sortiert) {
    const t = nurBuchstaben(text(k));
    if (!t) continue;

    if (/^telefone?mail/.test(t) || t === "telefon") {
      // Zeile einer Ebene: [Bezeichnung] [Name] [„Telefon: eMail:"] [Nummer und Adresse]
      const name = linksVon(k);
      const bezeichnung = name ? linksVon(name) : undefined;
      const nr = ebenen++;
      const ebene = bezeichnung ? text(bezeichnung).replace(/\s+/g, " ") : "";
      const titel = ebene || `Ebene ${nr + 1}`;
      feld(name, "ebeneName", nr, `${titel}: Name`, undefined, ebene);
      feld(rechtsVon(k), "ebeneKontakt", nr, `${titel}: Telefon und E-Mail`);
    } else if (t.includes("einsatzzeitraum")) {
      feld(rechtsVon(k), "zeitraum", 0, "Vorgesehener Einsatzzeitraum");
    } else if (t.includes("einsatzort")) {
      feld(rechtsVon(k), "ortAuftrag", 0, "Vorgesehener Einsatzort / Auftrag");
    } else if (t.startsWith("einsatzbeginn")) {
      wert(k, BESCHRIFTUNG.beginn, "einsatzbeginn", "Einsatzbeginn");
    } else if (t.startsWith("einsatzende")) {
      wert(k, BESCHRIFTUNG.ende, "einsatzende", "Einsatzende");
    } else if (t.includes("ausstattungnach") || t.includes("sondergerät") || t.includes("sondergerat")) {
      // Fahrzeugblock: über dieser Zelle stehen Typ, Kennzeichen und Funkrufname nebeneinander.
      const nr = fahrzeuge++;
      const a = k.zelle;
      const darueber = zellen
        .filter(
          (c) =>
            c !== k &&
            c.seite === k.seite &&
            c.tabelle === k.tabelle &&
            // Unterkante direkt an der Oberkante dieser Zelle, waagerecht innerhalb ihrer Breite.
            Math.abs(c.zelle.y + c.zelle.h - a.y) < c.zelle.h * 0.3 &&
            c.zelle.x + c.zelle.b / 2 > a.x &&
            c.zelle.x + c.zelle.b / 2 < a.x + a.b,
        )
        .sort((p, q) => p.zelle.x - q.zelle.x);
      const [typ, kennzeichen, furn] = darueber;
      const titel = `Fahrzeug ${nr + 1}`;
      if (typ) {
        const v = ohneBeschriftung(text(typ), BESCHRIFTUNG.fahrzeug);
        if (v.length >= 2 || !nurBuchstaben(text(typ)).startsWith("fahrzeug")) feld(typ, "fahrzeugTyp", nr, `${titel}: Typ`, v);
      }
      if (kennzeichen) {
        const v = ohneBeschriftung(text(kennzeichen), BESCHRIFTUNG.kennzeichen);
        if (v.length >= 2 || !nurBuchstaben(text(kennzeichen)).startsWith("kennzeichen")) feld(kennzeichen, "kennzeichen", nr, `${titel}: Kennzeichen`, v);
      }
      if (furn) {
        // Im Ausdruck steht darunter klein „Sitzplätze: 9 (Richtwert)" — gehört nicht zum Funkrufnamen.
        const v = ohneBeschriftung(text(furn), BESCHRIFTUNG.furn).replace(/\s*Sitzpl[aä]tze.*$/i, "");
        if (v.length >= 2) feld(furn, "funkrufname", nr, `${titel}: Funkrufname`, v);
      }
      const aenderung = /sonderger[aä]t\s*[:.;]?\s*(.*)$/is.exec(text(k))?.[1]?.replace(/\s+/g, " ").trim() ?? "";
      if (aenderung.length >= 2) feld(k, "aenderungen", nr, `${titel}: Änderungen bzw. Sondergerät`, aenderung);
    } else if (t.startsWith("einheit") && !t.startsWith("einheitstandort") && linksVon(k) === undefined) {
      // Nur der Vordruck: oben links „Einheit:", der Typ der Einheit steht von Hand dahinter.
      const rest = ohneBeschriftung(text(k), BESCHRIFTUNG.einheit);
      if (rest.length >= 2) feld(k, "einheitstyp", 0, "Einheit (Typ)", rest);
    }
  }
  return felder;
}

/** Kopfzellen, die beschrieben sind, aber in kein Feld eingegangen sind und auch keine reine Beschriftung tragen. */
export const KOPF_NICHT_GELESEN =
  "Stärkezahlen, Ansprechperson, Sofortbedarf, Ankreuzfelder und die Vermerke des Meldekopfs";
