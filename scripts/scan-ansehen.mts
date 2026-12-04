/**
 * Ein einzelnes Foto durch das Papier-Einlesen schicken und ansehen, was dabei
 * herauskommt: gefundenes Viereck im Foto (<name>-viereck.png) und der gerade
 * gerichtete Bogen mit den Zellen (<name>-raster.png), dazu die Tabellen als Text.
 *
 * Aufruf: npm run scan:ansehen -- <bild> [zielordner]
 */
import { execFileSync } from "node:child_process";
import { basename, extname, join } from "node:path";
import { bogenLesen, type Grau } from "../src/app/scan-bild";

const [bild, ziel = ".cache/scan-testbilder"] = process.argv.slice(2);
if (!bild) throw new Error("Aufruf: scan-ansehen <bild> [zielordner]");

const pgmRoh = execFileSync("convert", [bild, "-auto-orient", "-colorspace", "Gray", "-depth", "8", "pgm:-"], { maxBuffer: 1 << 29 });
const kopf = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgmRoh.subarray(0, 40).toString("latin1"));
if (!kopf) throw new Error("kein PGM");
const foto: Grau = { b: Number(kopf[1]), h: Number(kopf[2]), d: new Uint8Array(pgmRoh.subarray(kopf[0].length)) };
const pgm = (g: Grau): Buffer => Buffer.concat([Buffer.from(`P5\n${g.b} ${g.h}\n255\n`, "latin1"), g.d]);
const name = join(ziel, basename(bild, extname(bild)));

const start = performance.now();
const erg = bogenLesen(foto);
console.log(`${foto.b}×${foto.h}, ${Math.round(performance.now() - start)} ms`);
if (!erg) {
  console.log("kein Bogen gefunden");
  process.exit(1);
}
console.log("Viereck:", erg.viereck.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join("  "));
execFileSync(
  "convert",
  ["pgm:-", "-fill", "none", "-stroke", "#ff2d55", "-strokewidth", String(Math.max(4, Math.round(foto.b / 200))), "-draw", `polygon ${erg.viereck.map((p) => `${p.x},${p.y}`).join(" ")}`, `${name}-viereck.png`],
  { input: pgm(foto), maxBuffer: 1 << 29 },
);
const farbe = { personal: "#0a7", qualifikation: "#07c", freitext: "#a50", kopf: "#888" };
const args = ["pgm:-", "-fill", "none"];
for (const t of erg.raster.tabellen) {
  console.log(`${t.art}: ${t.zeilen.length} Zeilen, Spalten ${t.zeilen.map((z) => z.length).join(",")}, beschrieben ${t.zeilen.map((z) => z.map((c) => (c.leer ? "·" : "x")).join("")).join(" ")}`);
  for (const z of t.zeilen.flat()) {
    args.push("-stroke", farbe[t.art], "-strokewidth", z.leer ? "2" : "7", "-draw", `rectangle ${z.x + 4},${z.y + 4} ${z.x + z.b - 4},${z.y + z.h - 4}`);
  }
}
execFileSync("convert", [...args, `${name}-raster.png`], { input: pgm(erg.bild), maxBuffer: 1 << 29 });
console.log(`${name}-viereck.png, ${name}-raster.png`);
