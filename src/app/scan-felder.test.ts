import { describe, expect, it } from "vitest";
import type { Raster, Tabelle, Zelle } from "./scan-bild";
import { kopfZuordnen, seitenStruktur, type KopfZelle } from "./scan-felder";

const z = (x: number, y: number, b: number, h: number, leer = false): Zelle => ({ x, y, b, h, tinte: leer ? 0 : 500, leer });

/** Gleichmäßige Tabelle: `belegt[zeile][spalte]` sagt, ob die Zelle beschrieben ist. */
function tabelle(art: Tabelle["art"], y: number, belegt: boolean[][]): Tabelle {
  const spalten = belegt[0]!.length;
  const zeilen = belegt.map((zeile, i) => zeile.map((voll, j) => z(j * 300, y + i * 80, 300, 80, !voll)));
  return { x: 0, y, b: spalten * 300, h: belegt.length * 80, art, zeilen };
}

describe("seitenStruktur", () => {
  it("überspringt den gedruckten Spaltenkopf und leere Zeilen", () => {
    const raster: Raster = {
      tabellen: [
        tabelle("personal", 0, [
          [true, true, true, true],
          [true, true, true, false],
          [false, false, false, false],
          [false, false, true, true],
        ]),
        tabelle("qualifikation", 500, [[true, true], [true, true]]),
        tabelle("freitext", 800, [[true], [true], [false]]),
      ],
      maske: new Uint8Array(0),
    };
    const s = seitenStruktur(7, raster);
    expect(s.personal).toHaveLength(2);
    expect(s.personal[0]!.erreichbarkeit).toBeNull();
    expect(s.personal[0]!.name).toMatchObject({ seite: 7, zelle: { x: 600, y: 80 } });
    expect(s.personal[1]!.funktion).toBeNull();
    expect(s.personal[1]!.erreichbarkeit).not.toBeNull();
    expect(s.qualifikationen).toHaveLength(1);
    expect(s.sonstiges).toHaveLength(1);
    expect(s.kopf).toHaveLength(0);
  });

  it("gibt alle Kopfzellen weiter, auch leere", () => {
    const raster: Raster = {
      tabellen: [{ x: 0, y: 0, b: 600, h: 80, art: "kopf", zeilen: [[z(0, 0, 300, 80), z(300, 0, 300, 80, true)]] }],
      maske: new Uint8Array(0),
    };
    expect(seitenStruktur(1, raster).kopf.map((k) => k.zelle.leer)).toEqual([false, true]);
  });
});

describe("kopfZuordnen", () => {
  const k = (x: number, y: number, b: number, h: number, text?: string): KopfZelle => ({
    seite: 1,
    tabelle: 0,
    zelle: z(x, y, b, h, text === undefined),
    ...(text === undefined ? {} : { text }),
  });
  const wert = (felder: ReturnType<typeof kopfZuordnen>, art: string, index = 0): string | undefined =>
    felder.find((f) => f.art === art && f.index === index)?.vorschlag;

  // Lage wie im Ausdruck (gemessen am Testbogen, scripts/scan-pruefen.mts).
  const ausdruck: KopfZelle[] = [
    k(29, 271, 178, 79, "OV"),
    k(212, 271, 561, 79, "Papenburg (OPAP)"),
    k(778, 271, 127, 79, "Telefon: eMail:"),
    k(909, 271, 472, 79, "5552759665 OV-Papenburg@thw.de"),
    k(29, 354, 178, 79, ""),
    k(212, 354, 561, 79, "Lingen"),
    k(778, 354, 127, 79, "Telefon: eMail:"),
    k(909, 354, 472, 79, "5551712367 Poststelle.RSt_Lingen@thw.de"),
    k(29, 521, 583, 78, "vorgesehener Einsatzzeitraum:"),
    k(616, 521, 765, 78, "19.09.2026 — 20.09.2026"),
    k(29, 604, 583, 79, "vorgesehener Einsatzort / Auftrag:"),
    k(616, 604, 765, 79, "Hochwasser Papenburg"),
    k(29, 687, 280, 79, "Einsatzbeginn:"),
    k(313, 687, 299, 79, "08:00"),
    k(616, 687, 289, 79, "Einsatzende:"),
    k(909, 687, 472, 80),
    k(29, 770, 280, 248, "GKW I"),
    k(313, 770, 299, 84, "GKW"),
    k(616, 770, 289, 84, "THW-65909"),
    k(909, 770, 472, 83, "FuRn: Heros Papenburg 22/51 Sitzplätze: 9 (Richtwert)"),
    k(313, 857, 1068, 162, "Ausstattung nach StAN: ja nein Änderungen bzw. Sondergerät: Seilwinde defekt"),
    k(29, 1022, 280, 245, ""),
    k(313, 1023, 299, 79, "Anh Plane/Spriegel"),
    k(616, 1023, 289, 79, "THW-65910"),
    k(909, 1023, 472, 79),
    k(313, 1106, 1068, 161, "Ausstattung nach StAN: ja nein Änderungen bzw. Sondergerät:"),
  ];

  it("ordnet Ebenen, Zeitraum, Auftrag und Zeiten über die Beschriftungen zu", () => {
    const f = kopfZuordnen(ausdruck);
    expect(wert(f, "ebeneName")).toBe("Papenburg (OPAP)");
    expect(f.find((x) => x.art === "ebeneName" && x.index === 0)?.ebene).toBe("OV");
    expect(wert(f, "ebeneKontakt")).toBe("5552759665 OV-Papenburg@thw.de");
    expect(wert(f, "ebeneName", 1)).toBe("Lingen");
    expect(f.find((x) => x.art === "ebeneName" && x.index === 1)?.titel).toBe("Ebene 2: Name");
    expect(wert(f, "zeitraum")).toBe("19.09.2026 — 20.09.2026");
    expect(wert(f, "ortAuftrag")).toBe("Hochwasser Papenburg");
    expect(wert(f, "einsatzbeginn")).toBe("08:00");
    expect(wert(f, "einsatzende")).toBeUndefined();
  });

  it("liest je Fahrzeug Typ, Kennzeichen, Funkrufname und Änderungen", () => {
    const f = kopfZuordnen(ausdruck);
    expect(wert(f, "fahrzeugTyp")).toBe("GKW");
    expect(wert(f, "kennzeichen")).toBe("THW-65909");
    expect(wert(f, "funkrufname")).toBe("Heros Papenburg 22/51");
    expect(wert(f, "aenderungen")).toBe("Seilwinde defekt");
    expect(wert(f, "fahrzeugTyp", 1)).toBe("Anh Plane/Spriegel");
    expect(wert(f, "kennzeichen", 1)).toBe("THW-65910");
    expect(wert(f, "funkrufname", 1)).toBeUndefined();
    expect(wert(f, "aenderungen", 1)).toBeUndefined();
  });

  it("nimmt auf dem Vordruck den Eintrag hinter der Beschriftung in derselben Zelle", () => {
    const f = kopfZuordnen([
      k(29, 100, 600, 80, "Einheit: 1. TZ FGr N"),
      k(29, 687, 600, 79, "Einsatzbeginn: 04.12. 08:30"),
      k(313, 770, 299, 84, "Fahrzeug: MTW"),
      k(616, 770, 289, 84, "Kennzeichen:"),
      k(909, 770, 472, 83, "FuRn:"),
      k(313, 857, 1068, 162, "Ausstattung nach StAN: ja nein Änderungen bzw. Sondergerät:"),
    ]);
    expect(wert(f, "einheitstyp")).toBe("1. TZ FGr N");
    expect(wert(f, "einsatzbeginn")).toBe("04.12. 08:30");
    expect(wert(f, "fahrzeugTyp")).toBe("MTW");
    // Nur die Beschriftung, nichts eingetragen: kein Feld.
    expect(wert(f, "kennzeichen")).toBeUndefined();
    expect(wert(f, "funkrufname")).toBeUndefined();
  });

  it("hält „Einheit / Standort“ nicht für den Einheitstyp", () => {
    expect(kopfZuordnen([k(29, 271, 178, 79, "Einheit / Standort"), k(212, 271, 561, 79, "FF Musterdorf")])).toEqual([]);
  });

  // Word-Vorlage des THW („Fb Fü …"), Lage wie auf einem Scan mit 2000 px Breite.
  const dunkel = (c: KopfZelle): KopfZelle => ({ ...c, zelle: { ...c.zelle, dunkel: true } });
  const thw: KopfZelle[] = [
    k(20, 20, 260, 100, "Fb Fü 14"),
    dunkel(k(290, 20, 1250, 100, "E Erfassungsbogen FGr Infrastruktur, Typ A a")),
    k(1550, 20, 420, 100, "Technisches\nHilfswerk"),
    k(20, 130, 380, 80, "Stärke"),
    k(410, 130, 730, 80, "0/1/4/5"),
    k(1150, 130, 380, 80, "Gruppenführer"),
    k(1540, 130, 430, 80, "Jan Meyer"),
    k(20, 220, 380, 80, "Ortsverband"),
    k(410, 220, 560, 80, "Papenburg"),
    k(980, 220, 220, 80, "Telefon\nFax"),
    k(1210, 220, 760, 80, "05555-12345\n05555-123499"),
    k(20, 310, 380, 80, "Regionalstelle"),
    k(410, 310, 560, 80, "Lingen"),
    k(980, 310, 220, 80, "Telefon\nFax"),
    k(1210, 310, 760, 80),
    k(20, 400, 600, 80, "Vorgesehener Einsatzzeitraum"),
    k(630, 400, 1340, 80, "19.09.2026-26.09.2026"),
    k(20, 490, 600, 80, "Vorgesehener Einsatzort / Auftrag:"),
    k(630, 490, 1340, 80, "Übung Hochwasser, Deichsicherung"),
    // Fahrzeug 1: Typ und Kennzeichen, darunter FuRN und Mobil, rechts Ausstattung
    k(20, 600, 470, 300, "LKW-K THW\nNutzlast: 6,5to"),
    k(500, 600, 620, 70, "LKW-K THW - 65909"),
    k(500, 680, 620, 70, "FuRN: 22/51"),
    k(500, 760, 620, 140, "Mobil: 0171 5550123"),
    k(1130, 600, 840, 300, "Ausstattung nach STAN:\nJa [] Nein X\nÄnderungen bzw.\nSondergerät:\nLadekran"),
    // Fahrzeug 2: nur vorgedruckt, kein Kennzeichen — zählt nicht
    k(20, 910, 470, 200, "DLE THW"),
    k(500, 910, 620, 200, "Anh DLE THW"),
    k(1130, 910, 840, 200),
    // Fahrzeug 3: Trennlinien fehlen, alles in einer Zelle
    k(20, 1120, 470, 200, "MTW THW"),
    k(500, 1120, 620, 200, "MTW THW 65 915\nFuRN: Heros Papenburg 22/52\nMobil:"),
    k(1130, 1120, 840, 200),
  ];

  it("liest die Word-Vorlage des THW: Typ, Stärke, Führungskraft, Ebenen", () => {
    const f = kopfZuordnen(thw);
    expect(wert(f, "einheitstyp")).toBe("FGr Infrastruktur, Typ A");
    expect(wert(f, "staerke")).toBe("0/1/4/5");
    expect(f.find((x) => x.art === "ansprechperson")).toMatchObject({ vorschlag: "Jan Meyer", funktion: "Gruppenführer" });
    expect(f.find((x) => x.art === "ebeneName" && x.index === 0)).toMatchObject({ vorschlag: "Papenburg", ebene: "Ortsverband" });
    // Nur die Telefonnummer, nicht die Faxnummer darunter.
    expect(wert(f, "ebeneKontakt", 0)).toBe("05555-12345");
    expect(wert(f, "ebeneName", 1)).toBe("Lingen");
    expect(wert(f, "ebeneKontakt", 1)).toBeUndefined();
    expect(wert(f, "zeitraum")).toBe("19.09.2026-26.09.2026");
    expect(wert(f, "ortAuftrag")).toBe("Übung Hochwasser, Deichsicherung");
  });

  it("liest die Fahrzeugblöcke der THW-Vorlage und lässt nur Vorgedrucktes aus", () => {
    const f = kopfZuordnen(thw);
    expect(wert(f, "fahrzeugTyp", 0)).toBe("LKW-K");
    expect(wert(f, "kennzeichen", 0)).toBe("THW-65909");
    expect(wert(f, "funkrufname", 0)).toBe("22/51");
    expect(wert(f, "mobil", 0)).toBe("0171 5550123");
    expect(wert(f, "aenderungen", 0)).toBe("Ladekran");
    // „Anh DLE THW" ohne Nummer ist kein Fahrzeug; das nächste rückt nach.
    expect(wert(f, "fahrzeugTyp", 1)).toBe("MTW");
    expect(wert(f, "kennzeichen", 1)).toBe("THW-65915");
    expect(wert(f, "funkrufname", 1)).toBe("Heros Papenburg 22/52");
    expect(wert(f, "mobil", 1)).toBeUndefined();
    expect(f.filter((x) => x.art === "fahrzeugTyp")).toHaveLength(2);
  });

  it("bietet in der Vorlage ohne vorgedruckten Typ das Feld links als Fahrzeugtyp an", () => {
    const f = kopfZuordnen([
      k(20, 220, 380, 80, "Ortsverband"),
      k(20, 600, 470, 200, "MTW mit Anhänger"),
      k(500, 600, 620, 60, "THW"),
      k(500, 670, 620, 60, "FuRN:"),
      k(500, 740, 620, 60, "Mobil:"),
      // darunter ein unbenutzter Block
      k(20, 810, 470, 200),
      k(500, 810, 620, 60, "THW"),
      k(500, 880, 620, 60, "FuRN:"),
    ]);
    expect(wert(f, "fahrzeugTyp", 0)).toBe("MTW mit Anhänger");
    // Das Kennzeichen steht von Hand hinter „THW": Feld zum Abtippen, ohne Vorschlag.
    expect(wert(f, "kennzeichen", 0)).toBe("");
    expect(f.filter((x) => x.art === "kennzeichen")).toHaveLength(1);
  });

  it("trennt Stärke, Funktion und Name, wenn Zellen zusammenlaufen", () => {
    const f = kopfZuordnen([
      k(20, 220, 380, 80, "Ortsverband"),
      k(410, 220, 560, 80, "Leer"),
      k(20, 130, 380, 80, "Stärke"),
      k(410, 130, 1120, 80, "1/0/0/1 Leiter MHP"),
      k(1540, 130, 430, 80, "A. Beispiel"),
    ]);
    expect(wert(f, "staerke")).toBe("1/0/0/1");
    expect(f.find((x) => x.art === "ansprechperson")).toMatchObject({ vorschlag: "A. Beispiel", funktion: "Leiter MHP" });
    const g = kopfZuordnen([
      k(20, 220, 380, 80, "Ortsverband"),
      k(20, 130, 380, 80, "Stärke"),
      k(410, 130, 730, 80, "3/2/1/6"),
      k(1150, 130, 820, 80, "Führer FGr Anna Schulte"),
    ]);
    expect(g.find((x) => x.art === "ansprechperson")).toMatchObject({ vorschlag: "Anna Schulte", funktion: "Führer FGr" });
  });
});
