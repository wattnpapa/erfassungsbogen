/**
 * Testmaterial für das Einlesen von Papierbögen (src/app/scan-bild.ts): setzt den Blanko-Vordruck und einen
 * maschinell ausgefüllten Bogen OHNE QR-Code als PDF, rastert die Seiten und
 * macht daraus nachgestellte Handyfotos (schräg, perspektivisch verzerrt,
 * ungleich beleuchtet, verrauscht, auf dunklem Tisch).
 *
 * Braucht pdftoppm (poppler) und convert (ImageMagick) — reines
 * Entwicklerwerkzeug, nichts davon gelangt in die App.
 *
 * Aufruf: npm run scan:testbilder   (schreibt nach .cache/scan-testbilder/)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pdfDokument } from "../src/app/pdf-dokument";
import { BLANKO_ZEILEN, leererBogen } from "../src/app/blanko";
import { pdfBytes } from "./pdf-in-node";
import type { Erfassungsbogen } from "@bos/eeb-format/model";

const ziel = process.argv[2] ?? ".cache/scan-testbilder";
mkdirSync(ziel, { recursive: true });

const BEISPIEL =
  "examples/thw/ortsverbaende/lv-bremen-niedersachsen/rst-lingen/ov-papenburg/ov-papenburg-02-1-tz-b.json";

async function pdf(name: string, bogen: Erfassungsbogen, blanko: boolean): Promise<void> {
  const dd = pdfDokument(bogen, null, blanko ? BLANKO_ZEILEN : undefined);
  writeFileSync(join(ziel!, `${name}.pdf`), await pdfBytes(dd));
  // 200 dpi entspricht einem ordentlichen Flachbettscan.
  execFileSync("pdftoppm", ["-r", "200", "-png", join(ziel!, `${name}.pdf`), join(ziel!, `${name}-scan`)]);
}

/** Nachgestelltes Foto: Blatt auf dunklem Tisch, gedreht, perspektivisch, Schattenverlauf, Rauschen. */
function foto(scan: string, aus: string, grad: number, seed: number): void {
  const w = 1654, h = 2339; // A4 bei 200 dpi
  const rand = 220;
  const W = w + 2 * rand, H = h + 2 * rand;
  // Ecken des Blatts nach innen/außen ziehen = Blick von schräg unten.
  const p = [
    [rand, rand, rand + 90, rand + 40],
    [rand + w, rand, rand + w - 70, rand + 10],
    [rand + w, rand + h, rand + w + 30, rand + h - 20],
    [rand, rand + h, rand - 40, rand + h + 10],
  ].map((q) => q.join(",")).join(" ");
  execFileSync("convert", [
    scan, "-background", "#3b3530", "-gravity", "center", "-extent", `${W}x${H}`,
    "-virtual-pixel", "background", "-distort", "Perspective", p,
    "-distort", "SRT", String(grad),
    // Schattenverlauf: weich, schräg über das ganze Bild
    "(", "-size", `${W}x${H}`, "-define", "gradient:angle=25", "gradient:#ffffff-#808080", ")",
    "-compose", "Multiply", "-composite",
    "-seed", String(seed), "-attenuate", "0.35", "+noise", "Gaussian",
    "-blur", "0x0.7", "-quality", "82", aus,
  ]);
}

/**
 * Nachgestelltes Handyfoto, hochkant: Das Bild ist doppelt so hoch wie breit,
 * das Blatt füllt die Breite und liegt im oberen Teil auf einer hellen
 * Holzplatte (wenig Kontrast zur Blattkante). So sah das erste echte Foto aus,
 * an dem die Blattsuche scheiterte.
 */
function handyfoto(scan: string, aus: string, breite: number, seed: number): void {
  const w = 1654, h = 2339;
  const rand = 110;
  const W = w + 2 * rand, H = 2 * W;
  const oben = 260;
  const p = [
    [rand, oben, rand + 25, oben + 10],
    [rand + w, oben, rand + w - 15, oben - 8],
    [rand + w, oben + h, rand + w + 5, oben + h - 30],
    [rand, oben + h, rand + 45, oben + h - 5],
  ].map((q) => q.join(",")).join(" ");
  execFileSync("convert", [
    "-size", `${W}x${H}`, "xc:#c7a468",
    "(", scan, ")", "-geometry", `+${rand}+${oben}`, "-composite",
    "-virtual-pixel", "edge", "-distort", "Perspective", p,
    "(", "-size", `${W}x${H}`, "-define", "gradient:angle=160", "gradient:#ffffff-#b8b8b8", ")",
    "-compose", "Multiply", "-composite",
    "-seed", String(seed), "-attenuate", "0.3", "+noise", "Gaussian",
    "-blur", "0x0.8", "-resize", `${breite}x`, "-quality", "85", aus,
  ]);
}

/** „Handschrift" in die Personalzeilen des Vordrucks: schräg gesetzte Kursive, je Zeile leicht versetzt. */
function beschriften(scan: string, aus: string): void {
  const namen = ["Meyer, Jan", "Schulte, Anna", "Kramer, Tobias", "Janssen, Imke", "de Vries, Hauke", "Olthoff, Lena", "Bruns, Malte"];
  const fkt = ["GrFü", "TrFü", "Kf CE", "He", "He / AGT", "SprH", "He"];
  const rolle = ["UF", "UF", "M", "M", "M", "M", "M"];
  const args: string[] = [scan, "-font", "FreeSerif-Italic", "-fill", "#1c2a6b", "-pointsize", "44"];
  // Lage der Personalzeilen auf Seite 2 bei 200 dpi (aus dem Layout abgelesen).
  namen.forEach((n, i) => {
    const y = 280 + i * 56.5 + (i % 3) * 3;
    args.push("-annotate", `-2x-2+215+${y}`, fkt[i]!);
    args.push("-annotate", `+572+${y}`, rolle[i]!);
    args.push("-annotate", `-1x-1+655+${y + 2}`, n);
    args.push("-annotate", `+1030+${y}`, i % 2 ? "D 0170 5550" + i : "P");
  });
  args.push("-annotate", "+215+1620", "Meyer, Jan", "-annotate", "+690+1620", "Kettensäge, Sprengberechtigter");
  args.push(aus);
  execFileSync("convert", args);
}

await pdf("blanko", leererBogen(), true);
// Ohne Übungs-Wasserzeichen: ein echter Ausdruck hat keins.
const beispiel = JSON.parse(readFileSync(BEISPIEL, "utf8")) as Erfassungsbogen;
const uebung = structuredClone(beispiel);
delete beispiel.uebung;
await pdf("maschine", beispiel, false);
// Mit Wasserzeichen „ÜBUNG" quer über das Blatt: So werden Bögen zum Ausprobieren gedruckt.
await pdf("uebung", uebung, false);

beschriften(join(ziel, "blanko-scan-2.png"), join(ziel, "hand-scan-2.png"));
foto(join(ziel, "hand-scan-2.png"), join(ziel, "hand-foto-2.jpg"), 4, 1);
foto(join(ziel, "blanko-scan-1.png"), join(ziel, "blanko-foto-1.jpg"), -6, 2);
foto(join(ziel, "maschine-scan-1.png"), join(ziel, "maschine-foto-1.jpg"), 3, 3);
for (const breite of [1000, 1500, 2100, 3000]) {
  handyfoto(join(ziel, "uebung-scan-1.png"), join(ziel, `uebung-handy-${breite}.jpg`), breite, 4);
}
console.log("fertig:", ziel);
