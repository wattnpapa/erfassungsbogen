/**
 * Selbstprüfung des Scan-Prototyps an den nachgestellten Fotos aus
 * testbilder.mts: findet er den Bogen, stimmen Tabellen und Zeilenzahlen, sind
 * die richtigen Zellen als beschrieben erkannt, und liest die Texterkennung
 * den maschinell ausgefüllten Bogen?
 *
 * Legt je Bild eine Kontrollansicht <name>-raster.png ab (Zellen umrandet,
 * beschriebene Zellen kräftig). Braucht convert (ImageMagick) zum Lesen und
 * Schreiben der Bilder.
 *
 * Aufruf (aus prototype/scan): npm run pruefen [-- --ohne-ocr]
 */
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ausschnitt, bogenLesen, einzeilig, fuerTexterkennung, texterkennungFaktor, type Grau, type Tabelle } from "./bild";

const ordner = process.argv[2] ?? "public/testbilder";
const mitOcr = !process.argv.includes("--ohne-ocr");
const hier = dirname(fileURLToPath(import.meta.url));

function laden(datei: string): Grau {
  const pgm = execFileSync("convert", [datei, "-colorspace", "Gray", "-depth", "8", "pgm:-"], {
    maxBuffer: 1 << 28,
  });
  // P5\n<b> <h>\n255\n<daten>
  const kopf = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgm.subarray(0, 40).toString("latin1"));
  if (!kopf) throw new Error(`kein PGM: ${datei}`);
  const b = Number(kopf[1]), h = Number(kopf[2]);
  return { b, h, d: new Uint8Array(pgm.subarray(kopf[0].length, kopf[0].length + b * h)) };
}

function pgm(g: Grau): Buffer {
  return Buffer.concat([Buffer.from(`P5\n${g.b} ${g.h}\n255\n`, "latin1"), g.d]);
}

function kontrollbild(datei: string, bild: Grau, tabellen: Tabelle[]): void {
  const farbe = { personal: "#0a7", qualifikation: "#07c", freitext: "#a50", kopf: "#888" };
  const args = ["pgm:-", "-fill", "none"];
  for (const t of tabellen) {
    for (const z of t.zeilen.flat()) {
      args.push("-stroke", farbe[t.art], "-strokewidth", z.leer ? "2" : "7");
      args.push("-draw", `rectangle ${z.x + 4},${z.y + 4} ${z.x + z.b - 4},${z.y + z.h - 4}`);
    }
  }
  execFileSync("convert", [...args, datei], { input: pgm(bild), maxBuffer: 1 << 28 });
}

let fehler = 0;
function erwarte(bedingung: boolean, text: string): void {
  console.log(`  ${bedingung ? "ok  " : "FEHL"} ${text}`);
  if (!bedingung) fehler++;
}

function lesen(name: string) {
  const datei = join(ordner, name);
  if (!existsSync(datei)) throw new Error(`${datei} fehlt — erst „npm run testbilder"`);
  const start = performance.now();
  const erg = bogenLesen(laden(datei));
  const ms = Math.round(performance.now() - start);
  console.log(`\n${name}  (${ms} ms)`);
  if (!erg) {
    erwarte(false, "Bogen gefunden");
    return null;
  }
  kontrollbild(join(ordner, name.replace(/\.\w+$/, "-raster.png")), erg.bild, erg.raster.tabellen);
  console.log(
    "  Tabellen: " +
      erg.raster.tabellen.map((t) => `${t.art} ${t.zeilen.length}×${t.zeilen[0]!.length}`).join(", "),
  );
  return erg;
}

const beschrieben = (t: Tabelle): number => t.zeilen.filter((z) => z.some((c) => !c.leer)).length;
const art = (ts: Tabelle[], a: Tabelle["art"]): Tabelle | undefined => ts.find((t) => t.art === a);

// ── Vordruck Seite 2, von Hand beschrieben ─────────────────────────────────
{
  const erg = lesen("hand-foto-2.jpg");
  if (erg) {
    const p = art(erg.raster.tabellen, "personal");
    const q = art(erg.raster.tabellen, "qualifikation");
    const s = art(erg.raster.tabellen, "freitext");
    erwarte(p?.zeilen.length === 24 && p.zeilen[0]!.length === 4, "Personal: Kopfzeile + 23 Zeilen, 4 Spalten");
    erwarte(q?.zeilen.length === 7 && q.zeilen[0]!.length === 2, "Qualifikationen: Kopfzeile + 6 Zeilen, 2 Spalten");
    erwarte(s?.zeilen.length === 3, "Sonstiges: 3 Zeilen");
    erwarte(!!p && beschrieben(p) === 8, "Personal: Kopfzeile + 7 Zeilen beschrieben, der Rest leer");
    erwarte(!!q && beschrieben(q) === 2, "Qualifikationen: Kopfzeile + 1 Zeile beschrieben");
    erwarte(!!s && beschrieben(s) === 0, "Sonstiges: leer");
  }
}

// ── Vordruck Seite 1, unbeschrieben ────────────────────────────────────────
{
  const erg = lesen("blanko-foto-1.jpg");
  if (erg) {
    const p = art(erg.raster.tabellen, "personal");
    erwarte(p?.zeilen.length === 3 && p.zeilen[0]!.length === 4, "Personal: Kopfzeile + 2 Zeilen, 4 Spalten");
    erwarte(!!p && beschrieben(p) === 1, "Personal: nur die Kopfzeile trägt Text");
    erwarte(erg.raster.tabellen.filter((t) => t.art === "kopf").length >= 2, "Meldekopf-Kasten und Kopftabelle erkannt");
  }
}

// ── Maschinell ausgefüllt, ohne QR-Code ────────────────────────────────────
{
  const erg = lesen("maschine-foto-1.jpg");
  if (erg) {
    const p = art(erg.raster.tabellen, "personal");
    const q = art(erg.raster.tabellen, "qualifikation");
    erwarte(p?.zeilen.length === 10 && p.zeilen[0]!.length === 3, "Personal: Kopfzeile + 9 Personen, 3 Spalten");
    erwarte(q?.zeilen.length === 2, "Qualifikationen: Kopfzeile + 1 Zeile");
    if (mitOcr && p) {
      const { createWorker, PSM } = await import("tesseract.js");
      const w = await createWorker("deu", 1, {
        langPath: join(hier, "node_modules/@tesseract.js-data/deu/4.0.0_best_int"),
        cachePath: join(ordner, ".tess"),
      });
      const faktor = texterkennungFaktor(erg.bild.b);
      const text = async (z: Tabelle["zeilen"][number][number]): Promise<string> => {
        const png = execFileSync("convert", ["pgm:-", "-bordercolor", "white", "-border", "20", "png:-"], {
          input: pgm(fuerTexterkennung(ausschnitt(erg.bild, z, -4), faktor)),
        });
        await w.setParameters({
          tessedit_pageseg_mode: einzeilig(z, erg.bild.b) ? PSM.SINGLE_LINE : PSM.SINGLE_BLOCK,
        });
        return (await w.recognize(png)).data.text.trim().replace(/\s+/g, " ");
      };
      const gelesen: string[][] = [];
      for (const zeile of p.zeilen.slice(1)) {
        const z: string[] = [];
        for (const c of zeile) z.push(await text(c));
        gelesen.push(z);
      }
      await w.terminate();
      console.log(gelesen.map((z) => "    " + z.join(" | ")).join("\n"));
      const soll = [
        ["GrFü / Kf CE", "UF", "Sauer, Thorsten"],
        ["TrFü / Kf C", "UF", "Ludwig, Andreas"],
        ["He / Kf B, Bed. Motorsäge", "M", "Kuhn, Sandra"],
        ["He / Kf B, AGT", "M", "Baumann, Anna"],
        ["He", "M", "Müller, Markus"],
        ["He / Kf B", "M", "Fuchs, Daniel"],
        ["He", "M", "Franke, Sonja"],
        ["He / Kf B, THW-Schw", "M", "Hoffmann, Dirk"],
        ["He / THW-Schw", "M", "Lang, Georg"],
      ];
      let treffer = 0;
      soll.forEach((z, i) => z.forEach((s, j) => { if (gelesen[i]?.[j]?.startsWith(s)) treffer++; }));
      console.log(`  Texterkennung: ${treffer} von 27 Zellen exakt gelesen`);
      erwarte(treffer >= 24, "Texterkennung liest mindestens 24 von 27 Personalzellen exakt");
      writeFileSync(join(ordner, "maschine-foto-1-personal.json"), JSON.stringify(gelesen, null, 1));
    }
  }
}

console.log(fehler ? `\n${fehler} Erwartung(en) verfehlt` : "\nalles wie erwartet");
process.exit(fehler ? 1 : 0);
