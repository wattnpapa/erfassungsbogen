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

export { svgDataUrl } from "@bos/taktische-zeichen/zeichen";
