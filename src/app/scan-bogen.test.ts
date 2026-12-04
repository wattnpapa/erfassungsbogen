import { describe, expect, it } from "vitest";
import { KontaktArt, MINUTEN_JE_TAG, OrganisationsTyp, StaerkeRolle } from "@bos/eeb-format/model";
import { ScanFehler, bogenAusScan, erreichbarkeitLesen, rolleLesen, type ScanEingaben } from "./scan-bogen";

const leer = (teil: Partial<ScanEingaben> = {}): ScanEingaben => ({
  organisation: OrganisationsTyp.THW,
  personal: [],
  qualifikationen: [],
  sonstiges: [],
  kopf: null,
  ...teil,
});
const person = (funktion: string, rolle: string, name: string, erreichbarkeit = "") => ({ funktion, rolle, name, erreichbarkeit });

describe("rolleLesen", () => {
  it("kennt F, UF und M in üblichen Schreibweisen", () => {
    expect(rolleLesen("F")).toBe(StaerkeRolle.FUEHRER);
    expect(rolleLesen(" uf ")).toBe(StaerkeRolle.UNTERFUEHRER);
    expect(rolleLesen("U F")).toBe(StaerkeRolle.UNTERFUEHRER);
    expect(rolleLesen("M.")).toBe(StaerkeRolle.MANNSCHAFT);
    expect(rolleLesen("x")).toBeUndefined();
    expect(rolleLesen("")).toBeUndefined();
  });
});

describe("erreichbarkeitLesen", () => {
  it("liest die gedruckte Form des Ausdrucks", () => {
    const e = erreichbarkeitLesen("Mobil: 0171 5550123 (P) · eMail: jan.meyer@thw.de (D) · Funk: Heros 22/51 · OV: Papenburg");
    expect(e.kontakte).toEqual([
      { art: KontaktArt.MOBIL, dienstlich: false, wert: expect.stringContaining("5550123") },
      { art: KontaktArt.EMAIL, dienstlich: true, wert: "jan.meyer@thw.de" },
      { art: KontaktArt.FUNK, dienstlich: true, wert: "Heros 22/51" },
    ]);
    expect(e.dienststelle).toBe("Papenburg");
  });

  it("liest die freie Form des Vordrucks", () => {
    expect(erreichbarkeitLesen("D 0170 55501").kontakte).toEqual([expect.objectContaining({ dienstlich: true, wert: expect.stringContaining("55501") })]);
    expect(erreichbarkeitLesen("P 0170 55501").kontakte[0]!.dienstlich).toBe(false);
    // Nur die Marke, keine Nummer: kein Kontakt.
    expect(erreichbarkeitLesen("P").kontakte).toEqual([]);
    expect(erreichbarkeitLesen("").kontakte).toEqual([]);
  });

  it("flickt das Leerzeichen, das die Texterkennung in Adressen setzt", () => {
    expect(erreichbarkeitLesen("eMail: Poststelle. OV-Papenburg@thw.de").kontakte[0]!.wert).toBe("Poststelle.OV-Papenburg@thw.de");
  });
});

describe("bogenAusScan", () => {
  it("bildet Personal mit Funktion, Rolle, Fahrerlaubnis und Kontakt ab", () => {
    const { bogen, quittung } = bogenAusScan(
      leer({
        personal: [
          person("GrFü / Kf CE", "UF", "Sauer, Thorsten Mobil: 0171 5550123 (P)"),
          person("He", "", "Kuhn, Sandra", "D 0170 55501"),
          person("He", "M", "Anna Baumann"),
        ],
      }),
    );
    expect(bogen.personal).toHaveLength(3);
    const [a, b, c] = bogen.personal;
    expect(a).toMatchObject({ nachname: "Sauer", vorname: "Thorsten", staerkeRolle: StaerkeRolle.UNTERFUEHRER });
    expect(a!.funktionen[0]).toHaveProperty("code");
    expect(a!.fahrerlaubnis).toBeGreaterThan(0);
    expect(a!.kontakte).toEqual([expect.objectContaining({ art: KontaktArt.MOBIL, dienstlich: false })]);
    expect(b).toMatchObject({ nachname: "Kuhn", staerkeRolle: StaerkeRolle.MANNSCHAFT });
    expect(b!.kontakte).toHaveLength(1);
    // Ohne Komma: erstes Wort als Nachname, mit Hinweis.
    expect(c).toMatchObject({ nachname: "Anna", vorname: "Baumann" });
    expect(quittung.join(" ")).toMatch(/3 Personen/);
    expect(quittung.join(" ")).toMatch(/fehlt das Komma/);
    expect(quittung.join(" ")).toMatch(/Kopf des Bogens .* von Hand/);
  });

  it("nimmt bei anderen Organisationen die Funktion als freien Text", () => {
    const { bogen } = bogenAusScan(leer({ organisation: OrganisationsTyp.FEUERWEHR, personal: [person("Maschinist", "M", "Lang, Georg")] }));
    expect(bogen.einheit.organisation).toBe(OrganisationsTyp.FEUERWEHR);
    expect(bogen.personal[0]!.funktionen).toEqual([{ freitext: "Maschinist" }]);
  });

  it("ordnet Qualifikationen der Person zu und trennt den Beruf ab", () => {
    const { bogen, quittung } = bogenAusScan(
      leer({
        personal: [person("He", "M", "Franke, Sonja"), person("He", "M", "Lang, Georg")],
        qualifikationen: [
          { name: "Franke, Sonja", qualifikation: "Sprengberechtigte, Beruf: Elektrofachkraft" },
          { name: "Lang", qualifikation: "Bootsführer" },
          { name: "Unbekannt, Uwe", qualifikation: "Kranführer" },
        ],
      }),
    );
    expect(bogen.personal[0]!.zusatzqualifikationen).toHaveLength(2);
    expect(bogen.personal[0]!.zusatzqualifikationen).toEqual([{ freitext: "Sprengberechtigte" }, { freitext: "Beruf: Elektrofachkraft" }]);
    expect(bogen.personal[1]!.zusatzqualifikationen).toEqual([{ freitext: "Bootsführer" }]);
    expect(bogen.sonstiges).toContain("Qualifikation Unbekannt, Uwe: Kranführer");
    expect(quittung.join(" ")).toMatch(/Qualifikationen ohne passende Person/);
  });

  it("legt Zeilen ohne Namen unter Sonstiges ab, statt sie zu verlieren", () => {
    const { bogen } = bogenAusScan(leer({ personal: [person("He", "M", "Lang, Georg"), person("Kf CE", "M", "")] }));
    expect(bogen.personal).toHaveLength(1);
    expect(bogen.sonstiges).toMatch(/Personalzeile 2 ohne Namen: Kf CE/);
  });

  it("übernimmt den Kopf: Ebenen, Zeitraum, Zeiten und Fahrzeuge", () => {
    const { bogen, quittung } = bogenAusScan(
      leer({
        kopf: {
          einheitstyp: "",
          ebenen: [
            { bezeichnung: "OV", name: "Papenburg", kontakt: "04961 5550 Poststelle. OV-Papenburg@thw.de" },
            { bezeichnung: "", name: "Lingen", kontakt: "" },
          ],
          zeitraum: "19.09.2026 - 20.09.2026",
          ortAuftrag: "Hochwasser Papenburg",
          einsatzbeginn: "19.09.2026 08:00",
          einsatzende: "kommt noch",
          fahrzeuge: [
            { typ: "GKW", kennzeichen: "THW-65909", funkrufname: "", aenderungen: "Seilwinde defekt" },
            { typ: "", kennzeichen: "", funkrufname: "", aenderungen: "" },
          ],
        },
      }),
    );
    expect(bogen.einheit.hierarchie).toHaveLength(2);
    expect(bogen.einheit.hierarchie[0]).toMatchObject({ name: "Papenburg", email: "Poststelle.OV-Papenburg@thw.de" });
    expect(bogen.einheit.hierarchie[0]!.telefon).toMatch(/5550/);
    expect(bogen.einsatz.zeitraumBis - bogen.einsatz.zeitraumVon).toBe(1);
    expect(bogen.einsatz.ortAuftrag).toBe("Hochwasser Papenburg");
    expect(bogen.einsatz.einsatzbeginn).toBe(bogen.einsatz.zeitraumVon * MINUTEN_JE_TAG + 8 * 60);
    expect(bogen.einsatz.einsatzende).toBeUndefined();
    expect(bogen.sonstiges).toContain("Einsatzende laut Papier: kommt noch");
    expect(bogen.fahrzeuge).toHaveLength(1);
    expect(bogen.fahrzeuge[0]).toMatchObject({ kennzeichen: "THW-65909", aenderungen: "Seilwinde defekt" });
    expect(quittung.join(" ")).toMatch(/2 Ebenen der Einheit/);
    expect(quittung.join(" ")).toMatch(/Einheitstyp ist offen/);
  });

  it("meldet verständlich, wenn nichts eingetragen ist", () => {
    expect(() => bogenAusScan(leer({ personal: [person("", "", "")] }))).toThrow(ScanFehler);
  });
});
