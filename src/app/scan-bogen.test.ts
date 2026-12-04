import { describe, expect, it } from "vitest";
import { KontaktArt, MINUTEN_JE_TAG, OrganisationsTyp, PersonalErfassung, StaerkeRolle } from "@bos/eeb-format/model";
import { ScanFehler, bogenAusScan, erreichbarkeitLesen, rolleLesen, staerkeLesen, type ScanEingaben } from "./scan-bogen";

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

describe("THW-Vorlage: Stärke und Führungskraft aus dem Kopf", () => {
  const kopf = (teil: Partial<NonNullable<ScanEingaben["kopf"]>> = {}): NonNullable<ScanEingaben["kopf"]> => ({
    einheitstyp: "",
    ebenen: [{ bezeichnung: "Ortsverband", name: "Papenburg", kontakt: "05555-12345" }],
    zeitraum: "",
    ortAuftrag: "",
    einsatzbeginn: "",
    einsatzende: "",
    fahrzeuge: [],
    staerke: "0/1/4/5",
    ansprechperson: "Jan Meyer",
    ansprechFunktion: "Gruppenführer",
    ...teil,
  });

  it("liest Stärkezahlen, auch mit Buchstaben-O und ohne Gesamtzahl", () => {
    expect(staerkeLesen("0 / 1 / 4 / 5")).toEqual({ fuehrer: 0, unterfuehrer: 1, mannschaft: 4, gesamt: 5 });
    expect(staerkeLesen("O/2/3")).toEqual({ fuehrer: 0, unterfuehrer: 2, mannschaft: 3, gesamt: 5 });
    // Die Summe gilt, nicht eine verlesene vierte Zahl.
    expect(staerkeLesen("1/1/4/8")?.gesamt).toBe(6);
    expect(staerkeLesen("5")).toBeUndefined();
    expect(staerkeLesen("")).toBeUndefined();
  });

  it("macht ohne Personalzeilen einen Bogen nur mit Stärke und Führungskraft", () => {
    const { bogen, quittung } = bogenAusScan(
      leer({ kopf: kopf({ fahrzeuge: [{ typ: "MTW", kennzeichen: "THW-65915", funkrufname: "", aenderungen: "", mobil: "0171 5550123" }] }) }),
    );
    expect(bogen.personalErfassung).toBe(PersonalErfassung.NUR_STAERKE);
    expect(bogen.staerkeManuell).toEqual({ fuehrer: 0, unterfuehrer: 1, mannschaft: 4, gesamt: 5 });
    expect(bogen.personal).toHaveLength(1);
    expect(bogen.personal[0]).toMatchObject({ vorname: "Jan", nachname: "Meyer", staerkeRolle: StaerkeRolle.UNTERFUEHRER });
    // Die eine Mobilnummer am Fahrzeug gehört zur Führungskraft.
    expect(bogen.personal[0]!.kontakte).toEqual([expect.objectContaining({ art: KontaktArt.MOBIL, dienstlich: true })]);
    expect(bogen.sonstiges ?? "").not.toContain("Mobil");
    expect(bogen.einheit.hierarchie[0]).toMatchObject({ name: "Papenburg", telefon: "0555512345" });
    expect(quittung.join(" ")).toContain("Stärke 0/1/4/5");
    expect(quittung.join(" ")).toContain("Faxnummern");
  });

  it("ergänzt einen Funkrufnamen aus bloßen Zahlen um Heros und den Ortsverband", () => {
    const { bogen } = bogenAusScan(leer({ kopf: kopf({ fahrzeuge: [{ typ: "LKW-K", kennzeichen: "THW-65909", funkrufname: "22/51", aenderungen: "" }] }) }));
    expect(bogen.fahrzeuge[0]!.funkrufname).toMatchObject({ eigenerStandort: true, teile: [22, 51] });
    expect(bogen.sonstiges ?? "").not.toContain("Funkrufname");
  });

  it("vergleicht die Stärke nur, wenn Personalzeilen vorliegen", () => {
    const { bogen, quittung } = bogenAusScan(
      leer({ personal: [person("GrFü", "UF", "Meyer, Jan"), person("He", "M", "Kuhn, Sandra")], kopf: kopf() }),
    );
    expect(bogen.personalErfassung).toBe(PersonalErfassung.VOLLSTAENDIG);
    expect(bogen.staerkeManuell).toBeUndefined();
    // Jan Meyer steht schon in den Zeilen und kommt nicht doppelt.
    expect(bogen.personal).toHaveLength(2);
    expect(quittung.join(" ")).toContain("weicht von den Personalzeilen ab");
  });

  it("legt mehrere Mobilnummern und eine unlesbare Stärke unter Sonstiges ab", () => {
    const fz = (typ: string, mobil: string) => ({ typ, kennzeichen: "THW-1", funkrufname: "", aenderungen: "", mobil });
    const { bogen } = bogenAusScan(leer({ kopf: kopf({ staerke: "viele", fahrzeuge: [fz("MTW", "0171 1111111"), fz("GKW", "0171 2222222")] }) }));
    expect(bogen.personalErfassung).toBe(PersonalErfassung.VOLLSTAENDIG);
    expect(bogen.sonstiges).toContain("Stärke laut Papier: viele");
    expect(bogen.sonstiges).toContain("Mobil MTW: 0171 1111111");
    expect(bogen.sonstiges).toContain("Mobil GKW: 0171 2222222");
  });
});
