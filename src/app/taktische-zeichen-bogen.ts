/**
 * Brücke zwischen Erfassungsbogen und Zeichensammlung.
 *
 * `taktische-zeichen.ts` kennt nach ADR-003 weder `Einheit` noch `Fahrzeug`
 * noch die Vokabulare — es nimmt nur Organisation, Kurzzeichen und Name
 * entgegen. Diese Datei löst beides aus dem Bogen auf und bleibt deshalb im
 * Produkt.
 */

import { OrganisationsTyp, Zeichenfarbe, type Einheit, type Fahrzeug, type Person } from "@bos/eeb-format/model";
import { einzelpersonFunktion, vokabText, vokabularFuer } from "@bos/meldekopf/darstellung";
import {
  einheitZeichenSvg,
  fahrzeugZeichenSvg,
  personZeichenSvg,
  type Zeichenfarbe as Zeichenfarbvariante,
  type Zeichenorganisation,
} from "@bos/taktische-zeichen/zeichen";
import { TZ_SYMBOLE } from "@bos/taktische-zeichen/symbole";

/**
 * Bogen-Organisation → Zeichenbereich der Sammlung. Mehrere Organisationen
 * teilen sich einen Bereich: die Bundespolizei zeichnet wie die Landespolizei,
 * die Hilfsorganisationen zeichnen gemeinsam im Rettungswesen.
 */
const ZEICHENBEREICH: Record<OrganisationsTyp, Zeichenorganisation> = {
  [OrganisationsTyp.THW]: "thw",
  [OrganisationsTyp.FEUERWEHR]: "feuerwehr",
  [OrganisationsTyp.POLIZEI]: "polizei",
  [OrganisationsTyp.BUNDESPOLIZEI]: "polizei",
  [OrganisationsTyp.BUNDESWEHR]: "bundeswehr",
  [OrganisationsTyp.DRK]: "hilfsorganisation",
  [OrganisationsTyp.JUH]: "hilfsorganisation",
  [OrganisationsTyp.MHD]: "hilfsorganisation",
  [OrganisationsTyp.ASB]: "hilfsorganisation",
  [OrganisationsTyp.RETTUNGSDIENST]: "hilfsorganisation",
  [OrganisationsTyp.DLRG]: "wasserrettung",
  [OrganisationsTyp.SONSTIGE]: "sonstige",
};

/** Zeichenfarbe des Bogens → Farbvariante der Sammlung; ein unbekannter Wert zeichnet in Organisationsfarbe. */
const ZEICHENFARBE: Partial<Record<Zeichenfarbe, Zeichenfarbvariante>> = {
  [Zeichenfarbe.KOMMUNAL]: "kommunal",
  [Zeichenfarbe.GRAU]: "grau",
};

/**
 * Taktisches Zeichen eines Fahrzeugs als (pdfmake-taugliches) SVG.
 * Kurzzeichen/Name stammen aus dem organisationsspezifischen Vokabular bzw.
 * dem Freitext des Fahrzeugtyps.
 */
export function fahrzeugSymbolSvg(f: Fahrzeug, org: OrganisationsTyp): string {
  const tabelle = vokabularFuer(org, "fahrzeug");
  return fahrzeugZeichenSvg({
    organisation: ZEICHENBEREICH[org] ?? "sonstige",
    kurz: vokabText(f.typ, tabelle, "kurz"),
    name: vokabText(f.typ, tabelle, "name"),
    thwCode: org === OrganisationsTyp.THW ? f.typ?.code : undefined,
    farbe: f.zeichenfarbe != null ? ZEICHENFARBE[f.zeichenfarbe] : undefined,
  });
}

/**
 * Grundzeichen „Fahrzeug“ (DV 102) ohne Räder, Kufen oder Deichsel — für den
 * Blanko-Vordruck. Wer den Bogen von Hand ausfüllt, zeichnet selbst dazu, was
 * das Fahrzeug ist: zwei Räder für das Kraftfahrzeug, eines mit Deichsel für
 * den Anhänger (Rückmeldung OV Saarwellingen, 12/2026). Das fertige Zeichen
 * „Kraftfahrzeug“ ließ dafür keinen Platz.
 */
export function fahrzeugGrundzeichenSvg(): string {
  return TZ_SYMBOLE["Fahrzeuge/Fahrzeug"] ?? "";
}

/**
 * Taktisches Zeichen der Einheit selbst (taktische Formation, DV 102) — der
 * „Avatar" der Einheit in der Oberfläche.
 *
 * Meldet der Bogen eine Einzelperson (`einheit.einzelperson`), ist es keine
 * Formation, sondern die Raute der Person mit Sonderfunktion; die Aufschrift
 * kommt aus ihrer Funktion. `personal` ist dafür optional: ohne es trägt der
 * Einheitstyp den Funktionsnamen (siehe einzelpersonFunktion).
 */
export function einheitSymbolSvg(e: Einheit, personal?: readonly Person[]): string {
  if (e.einzelperson) {
    return personZeichenSvg({
      organisation: ZEICHENBEREICH[e.organisation] ?? "sonstige",
      ...einzelpersonFunktion(e, personal),
    });
  }
  const tabelle = vokabularFuer(e.organisation, "einheitstyp");
  return einheitZeichenSvg({
    organisation: ZEICHENBEREICH[e.organisation] ?? "sonstige",
    kurz: vokabText(e.einheitsTyp, tabelle, "kurz").trim(),
    name: vokabText(e.einheitsTyp, tabelle, "name").trim(),
    thwCode: e.organisation === OrganisationsTyp.THW ? e.einheitsTyp?.code : undefined,
  });
}

/**
 * Ausschnitte der 256er-Zeichenfläche, in denen das Zeichen tatsächlich steht
 * (nachgemessen über alle Einheitenzeichen der Sammlung: x 10–246, y 14–192;
 * die Raute der Person: 64–192), jeweils mit 4 Einheiten Rand für die Striche.
 */
const AUSSCHNITT_FORMATION = { x: 6, y: 10, breite: 244, hoehe: 186 };
const AUSSCHNITT_PERSON = { x: 60, y: 60, breite: 136, hoehe: 136 };

/**
 * Zeichen der Einheit bzw. der Einzelperson, auf seinen Inhalt beschnitten —
 * für den Titelbalken des PDF. Die Sammlung zeichnet jedes Zeichen in ein
 * Quadrat mit viel Rand; in der 26 pt hohen Titelzeile bliebe davon ein
 * Zeichen von 15 pt Höhe. `hoehe` in pt, die Breite folgt dem Ausschnitt.
 */
export function einheitSymbolKnapp(
  e: Einheit,
  personal: readonly Person[] | undefined,
  hoehe: number,
): { svg: string; width: number; height: number } {
  const a = e.einzelperson ? AUSSCHNITT_PERSON : AUSSCHNITT_FORMATION;
  const kopf = `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="${a.x} ${a.y} ${a.breite} ${a.hoehe}">`;
  return {
    svg: einheitSymbolSvg(e, personal).replace(/<svg\b[^>]*>/, kopf),
    width: Math.round(((hoehe * a.breite) / a.hoehe) * 10) / 10,
    height: hoehe,
  };
}

export { svgDataUrl } from "@bos/taktische-zeichen/zeichen";
