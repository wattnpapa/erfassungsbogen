/**
 * Seitenzahlen der gesetzten PDFs. Seitenumbrüche entstehen erst beim Setzen
 * — die DocDefinition-Tests in pdf-dokument.test.ts sehen sie nicht. Deshalb
 * setzt dieser Test echt (pdfmake in Node, scripts/pdf-in-node.ts) und zählt
 * die Seiten.
 *
 * Anlass: In der Sammel-PDF sprengten Kasten „Stand am Meldekopf" und Hinweis
 * unter einem QR-Paar die Seite; 7 von 38 Seiten trugen nur noch die letzte
 * Zeile des Erklärtexts (Audit Runde 3, R3-A3).
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("./nativ", () => ({ istNativ: () => false, textTeilen: async () => {}, binaerTeilen: async () => {} }));

import {
  Ernaehrung,
  Fahrerlaubnis,
  Geschlecht,
  KontaktArt,
  OrganisationsTyp,
  PersonalErfassung,
  StaerkeRolle,
  SCHEMA_VERSION,
  datumAusIso,
  zeitpunktAusIso,
  type Erfassungsbogen,
} from "@bos/eeb-format/model";
import type { QrSatz } from "./hilfen";
import { pdfDokument } from "./pdf-dokument";
import { pdfBytes, seitenZahl } from "../../scripts/pdf-in-node";

/** Echtes 1×1-PNG — pdfmake skaliert es auf die QR-Breite. */
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

function qrSatz(anzahl: number): QrSatz {
  return {
    teile: Array.from({ length: anzahl }, (_, i) => ({
      datenUrl: PNG,
      url: `https://erfassungsbogen.app/#EEBS.${i + 1}.${anzahl}`,
      teilNr: i + 1,
      anzahl,
      version: 13,
    })),
    segmentiert: anzahl > 1,
    zeichen: 900 * anzahl,
    version: 13,
    vollUrl: "https://erfassungsbogen.app/#VOLL",
    stufen: 1,
    weitergeleitet: false,
  };
}

function bogen(personen = 2): Erfassungsbogen {
  return {
    schemaVersion: SCHEMA_VERSION,
    stand: zeitpunktAusIso("2026-10-04T19:16"),
    einheit: {
      organisation: OrganisationsTyp.THW,
      einheitsTyp: { freitext: "FGr WP (A)" },
      hierarchie: [{ bezeichnung: { freitext: "OV" }, name: "Freiburg", telefon: "0761123456", email: "ov@thw.de" }],
    },
    einsatz: {
      zeitraumVon: datumAusIso("2026-10-04"),
      zeitraumBis: datumAusIso("2026-10-06"),
      ortAuftrag: "Hochwasser Neckar",
    },
    personalErfassung: PersonalErfassung.VOLLSTAENDIG,
    personal: Array.from({ length: personen }, (_, i) => ({
      vorname: `Vorname${i}`,
      nachname: `Nachname${i}`,
      staerkeRolle: i === 0 ? StaerkeRolle.FUEHRER : StaerkeRolle.MANNSCHAFT,
      funktionen: [],
      fahrerlaubnis: Fahrerlaubnis.NONE,
      geschlecht: Geschlecht.M,
      ernaehrung: Ernaehrung.FLEISCH,
      kontakte: i === 0 ? [{ art: KontaktArt.MOBIL, dienstlich: false, wert: "01701234501" }] : [],
      zusatzqualifikationen: [],
    })),
    fahrzeuge: [{ typ: { freitext: "MzKW" }, kennzeichen: "THW-84397" }],
    sofortbedarf: {
      verpflegungPersonen: personen,
      dieselLiter: 0,
      benzinLiter: 0,
      gemischLiter: 0,
      unterbringung: false,
      ruhezeitErforderlich: false,
    },
  };
}

describe("Sammel-PDF: QR-Seiten ohne Überlauf (R3-A3)", () => {

  it.each([2, 3, 7])("%i Teile im Einzel-PDF: ebenso", async (teile) => {
    const b = bogen();
    const formular = seitenZahl(await pdfBytes(pdfDokument(b, null)));
    const einzel = seitenZahl(await pdfBytes(pdfDokument(b, qrSatz(teile))));
    expect(einzel).toBe(formular + Math.ceil(teile / 2));
  }, 20_000);
});

describe("Einzel-PDF: nur Zeilen mit Inhalt", () => {
  const leereZellen = (dd: { content: unknown }) =>
    (JSON.stringify(dd.content).match(/"text":" ","margin":\[0,2,0,2\]/g) ?? []).length;

  it("druckt unter dem Personal keine freien Zeilen und ohne Zusatzqualifikation keinen Qualifikationsblock", () => {
    const dd = pdfDokument(bogen(4), qrSatz(1));
    expect(leereZellen(dd)).toBe(0);
    expect(JSON.stringify(dd.content)).not.toContain("weitere interne / externe Qualifikationen");
  });

  it("kleiner Bogen mit Einzelcode: eine Seite", async () => {
    expect(seitenZahl(await pdfBytes(pdfDokument(bogen(4), qrSatz(1))))).toBe(1);
  }, 20_000);
});
