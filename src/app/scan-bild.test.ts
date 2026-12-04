import { describe, expect, it } from "vitest";
import { ausschnitt, bogenLesen, einzeilig, gedreht, grauAusRgba, raster, texterkennungFaktor, zellBild, type Grau } from "./scan-bild";

/** Weißes Blatt auf grauem Grund mit einer gezeichneten Tabelle; `tinte` färbt Zellen ein. */
function testbild(spalten: number, zeilen: number, tinte: [number, number][] = [], kopfVerschmolzen = false): Grau {
  const b = 1000, h = 1400;
  const d = new Uint8Array(b * h).fill(120);
  const rechteck = (x0: number, y0: number, x1: number, y1: number, wert: number): void => {
    for (let y = y0; y < y1; y++) d.fill(wert, y * b + x0, y * b + x1);
  };
  rechteck(60, 60, 940, 1340, 245); // Blatt
  const x0 = 120, y0 = 200, zb = Math.floor(760 / spalten), zh = 70;
  for (let i = 0; i <= zeilen; i++) rechteck(x0, y0 + i * zh, x0 + spalten * zb + 3, y0 + i * zh + 3, 20);
  // kopfVerschmolzen: In der ersten Zeile fehlt der letzte Trennstrich, wie in kleinen Fotos.
  for (let j = 0; j <= spalten; j++) rechteck(x0 + j * zb, kopfVerschmolzen && j === spalten - 1 ? y0 + zh : y0, x0 + j * zb + 3, y0 + zeilen * zh + 3, 20);
  for (const [zeile, spalte] of tinte) {
    // Ein paar „Buchstaben": kurze, dünne Striche in der Zellmitte.
    const cx = x0 + spalte * zb + 20, cy = y0 + zeile * zh + 25;
    for (let k = 0; k < 8; k++) rechteck(cx + k * 14, cy, cx + k * 14 + 4, cy + 24, 30);
  }
  return { b, h, d };
}

describe("bogenLesen", () => {
  it("findet eine Personaltabelle und erkennt beschriebene Zellen", () => {
    const erg = bogenLesen(testbild(4, 6, [[0, 0], [0, 1], [0, 2], [0, 3], [2, 2], [3, 0]]));
    expect(erg).not.toBeNull();
    const t = erg!.raster.tabellen.find((x) => x.art === "personal");
    expect(t).toBeDefined();
    expect(t!.zeilen).toHaveLength(6);
    expect(t!.zeilen.every((z) => z.length === 4)).toBe(true);
    const belegt = t!.zeilen.map((z) => z.map((c) => !c.leer));
    expect(belegt[0]).toEqual([true, true, true, true]);
    expect(belegt[1]).toEqual([false, false, false, false]);
    expect(belegt[2]).toEqual([false, false, true, false]);
    expect(belegt[3]).toEqual([true, false, false, false]);
  });

  it("erkennt die Personaltabelle auch, wenn im Spaltenkopf zwei Zellen verschmolzen sind", () => {
    const erg = bogenLesen(testbild(4, 6, [[0, 0], [1, 0], [1, 3]], true));
    const t = erg?.raster.tabellen.find((x) => x.art === "personal");
    expect(t).toBeDefined();
    expect(t!.zeilen[0]).toHaveLength(3);
    expect(t!.zeilen.slice(1).every((z) => z.length === 4)).toBe(true);
    expect(t!.zeilen[1]!.map((c) => !c.leer)).toEqual([true, false, false, true]);
  });

  it("zählt Schrift auch in einer breiten Zelle mit schiefen Linien", () => {
    // Um gut ein Grad gedreht: Die Zeilenlinien laufen schräg durch das Rechteck der Zelle.
    const g = testbild(1, 5, [[2, 0]]);
    const d = new Uint8Array(g.d.length).fill(120);
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.b; x++) {
        const qy = y + Math.round((x - g.b / 2) * 0.012);
        if (qy >= 0 && qy < g.h) d[y * g.b + x] = g.d[qy * g.b + x]!;
      }
    }
    // Direkt ins Raster, ohne Entzerrung: So schief bleibt eine Zeile, wenn das Blatt gewölbt liegt.
    // Ohne Entzerrung zählt auch der Blattrand als Fläche; gemeint sind die fünf Zeilen.
    const zellen = raster({ ...g, d }).tabellen.flatMap((t) => t.zeilen.flat()).filter((c) => c.h < 200);
    expect(zellen).toHaveLength(5);
    expect(zellen.filter((c) => !c.leer)).toHaveLength(1);
  });

  it("findet die Tabelle auch, wenn der Scanner die Linien in Punkte aufgelöst hat", () => {
    // Schwarz-Weiß-Scan: weißes Blatt bis zum Rand, Linien ein Pixel dünn und nur jedes zweite bis dritte Pixel gesetzt.
    const g = testbild(4, 6, [[1, 0], [1, 2]]);
    const d = new Uint8Array(g.d.length).fill(255);
    for (let y = 1; y < g.h - 1; y++) {
      for (let x = 1; x < g.b - 1; x++) {
        const p = y * g.b + x;
        if (g.d[p]! > 40) continue;
        // Von den 3 Pixel starken Linien bleibt die mittlere Reihe, davon 2 von 5 Pixeln.
        const linie = g.d[p]! === 20;
        const mitte = linie && ((g.d[p - g.b] === 20 && g.d[p + g.b] === 20) !== (g.d[p - 1] === 20 && g.d[p + 1] === 20) || (g.d[p - g.b] === 20 && g.d[p + g.b] === 20 && g.d[p - 1] === 20 && g.d[p + 1] === 20));
        if (!linie || (mitte && (x + y) % 5 < 2)) d[p] = 0;
      }
    }
    const erg = bogenLesen({ ...g, d });
    const t = erg?.raster.tabellen.find((x) => x.art === "personal");
    expect(t).toBeDefined();
    expect(t!.zeilen).toHaveLength(6);
    expect(t!.zeilen.every((z) => z.length === 4)).toBe(true);
    expect(t!.zeilen[1]!.map((c) => !c.leer)).toEqual([true, false, true, false]);
  });

  it("nimmt einen dunklen Titelbalken als Zelle auf und kehrt ihn für die Texterkennung um", () => {
    const g = testbild(4, 6);
    // Balken über die erste Zeile, darin helle „Schrift".
    for (let y = 205; y < 268; y++) g.d.fill(20, y * g.b + 125, y * g.b + 880);
    for (let k = 0; k < 20; k++) for (let y = 225; y < 250; y++) g.d.fill(245, y * g.b + 200 + k * 14, y * g.b + 204 + k * 14);
    const erg = bogenLesen(g);
    const balken = erg?.raster.tabellen.flatMap((t) => t.zeilen.flat()).find((c) => c.dunkel);
    expect(balken).toBeDefined();
    expect(balken!.leer).toBe(false);
    const bild = zellBild(erg!.bild, balken!);
    // Umgekehrt ist der Balken hell und die Schrift dunkel: überwiegend helle Pixel.
    expect(bild.d.filter((v) => v > 128).length).toBeGreaterThan(bild.d.length * 0.6);
  });

  it("erkennt zwei Spalten als Qualifikationstabelle", () => {
    const erg = bogenLesen(testbild(2, 4));
    expect(erg?.raster.tabellen.map((t) => t.art)).toContain("qualifikation");
  });

  it("gibt bei einem Bild ohne Linien null zurück", () => {
    expect(bogenLesen({ b: 400, h: 600, d: new Uint8Array(400 * 600).fill(200) })).toBeNull();
  });
});

describe("Helfer", () => {
  it("dreht um 90° im Uhrzeigersinn", () => {
    const g: Grau = { b: 3, h: 2, d: Uint8Array.from([1, 2, 3, 4, 5, 6]) };
    const r = gedreht(g);
    expect([r.b, r.h]).toEqual([2, 3]);
    expect([...r.d]).toEqual([4, 1, 5, 2, 6, 3]);
    // Viermal gedreht ist wieder das Ausgangsbild.
    expect([...gedreht(gedreht(gedreht(r))).d]).toEqual([...g.d]);
  });

  it("rechnet RGBA in Graustufen und schneidet Zellen aus", () => {
    const g = grauAusRgba(Uint8ClampedArray.from([255, 255, 255, 255, 0, 0, 0, 255]), 2, 1);
    expect(g.d[0]).toBeGreaterThan(250);
    expect(g.d[1]).toBeLessThan(5);
    const a = ausschnitt({ b: 4, h: 4, d: Uint8Array.from({ length: 16 }, (_, i) => i) }, { x: 1, y: 1, b: 2, h: 2 }, 0);
    expect([a.b, a.h, ...a.d]).toEqual([2, 2, 5, 6, 9, 10]);
  });

  it("vergrößert kleine Bögen für die Texterkennung und unterscheidet ein- und mehrzeilige Zellen", () => {
    expect(texterkennungFaktor(1700)).toBe(2);
    expect(texterkennungFaktor(5000)).toBe(1);
    expect(einzeilig({ h: 80 }, 2000)).toBe(true);
    expect(einzeilig({ h: 160 }, 2000)).toBe(false);
  });
});
