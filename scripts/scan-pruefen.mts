/**
 * Selbstprüfung des Papier-Einlesens (src/app/scan-bild.ts) an den nachgestellten Fotos aus
 * scan-testbilder.mts: findet er den Bogen, stimmen Tabellen und Zeilenzahlen, sind
 * die richtigen Zellen als beschrieben erkannt, und liest die Texterkennung
 * den maschinell ausgefüllten Bogen?
 *
 * Legt je Bild eine Kontrollansicht <name>-raster.png ab (Zellen umrandet,
 * beschriebene Zellen kräftig). Braucht convert (ImageMagick) zum Lesen und
 * Schreiben der Bilder.
 *
 * Aufruf: npm run scan:pruefen [-- --ohne-ocr]   (vorher npm run scan:testbilder)
 */
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kopfZuordnen, seitenStruktur, type KopfFeld, type KopfZelle } from "../src/app/scan-felder";
import { ausschnitt, bogenLesen, einzeilig, fuerTexterkennung, texterkennungFaktor, type Grau, type Tabelle } from "../src/app/scan-bild";

const ordner = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? ".cache/scan-testbilder";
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
  if (!existsSync(datei)) throw new Error(`${datei} fehlt — erst „npm run scan:testbilder"`);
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
        langPath: join(hier, "../node_modules/@tesseract.js-data/deu/4.0.0_best_int"),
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
      // Kopf: Die gedruckten Beschriftungen sagen, welche Zelle was ist (scan-felder.ts).
      const struktur = seitenStruktur(1, erg.raster);
      const kopfzellen: KopfZelle[] = [];
      for (const k of struktur.kopf) kopfzellen.push(k.zelle.leer ? k : { ...k, text: await text(k.zelle) });
      if (process.argv.includes("--kopf")) {
        for (const k of kopfzellen) console.log(`    [${k.tabelle}] x${k.zelle.x} y${k.zelle.y} b${k.zelle.b} h${k.zelle.h} ${k.zelle.leer ? "(leer)" : JSON.stringify(k.text)}`);
      }
      const kopf = kopfZuordnen(kopfzellen);
      console.log(kopf.map((f) => `    ${f.titel}: ${f.vorschlag}`).join("\n"));
      const kopfWert = (a: KopfFeld["art"], i = 0): string => kopf.find((f) => f.art === a && f.index === i)?.vorschlag ?? "";
      erwarte(/^Papenburg/.test(kopfWert("ebeneName")), "Kopf: Name der ersten Ebene");
      erwarte(/19\.09\.2026/.test(kopfWert("zeitraum")), "Kopf: Einsatzzeitraum");
      erwarte(/Hochwasser Papenburg/.test(kopfWert("ortAuftrag")), "Kopf: Einsatzort / Auftrag");
      erwarte(kopfWert("fahrzeugTyp") === "GKW" && /^THW-\d+$/.test(kopfWert("kennzeichen")), "Kopf: erstes Fahrzeug mit Typ und Kennzeichen");
      erwarte(/^Anh/.test(kopfWert("fahrzeugTyp", 1)) && /^THW-\d+$/.test(kopfWert("kennzeichen", 1)), "Kopf: zweites Fahrzeug mit Typ und Kennzeichen");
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

// ── Handyfoto hochkant, mit Wasserzeichen „ÜBUNG", in mehreren Auflösungen ──
// Das Ergebnis darf nicht davon abhängen, wie groß das Foto ist.
for (const breite of [1000, 1500, 2100, 3000]) {
  const erg = lesen(`uebung-handy-${breite}.jpg`);
  if (!erg) continue;
  const p = art(erg.raster.tabellen, "personal");
  // Die Kopfzeile zählt nicht mit: In kleinen Fotos verschmelzen dort Zellen.
  const daten = p?.zeilen.slice(1) ?? [];
  erwarte(daten.length === 9 && daten.every((z) => z.length === 3), "Personal: 9 Personen, 3 Spalten");
  erwarte(daten.length > 0 && daten.every((z) => z.every((c) => !c.leer)), "Personal: jede Zelle als beschrieben erkannt, auch unter dem Wasserzeichen");
  erwarte(art(erg.raster.tabellen, "qualifikation")?.zeilen.length === 2, "Qualifikationen: Kopfzeile + 1 Zeile");
  // Gerade gerichtet: Die Zeilen der Personaltabelle liegen waagerecht (linke und rechte Zelle auf gleicher Höhe).
  const schief = daten.length ? Math.max(...daten.map((z) => Math.abs(z[0]!.y - z[z.length - 1]!.y))) : Infinity;
  erwarte(schief <= erg.bild.b * 0.004, `Personal: Zeilen waagerecht (größter Versatz ${schief} px)`);
}

console.log(fehler ? `\n${fehler} Erwartung(en) verfehlt` : "\nalles wie erwartet");
process.exit(fehler ? 1 : 0);
