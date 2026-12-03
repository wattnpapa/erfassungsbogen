// Legt die Texterkennung (Tesseract: Worker, WebAssembly-Kern, deutsches
// Sprachmodell) unter public/tess/ ab, damit die Seite sie vom eigenen Ursprung
// lädt. Ohne das holte tesseract.js alles von einem CDN — genau das soll der
// Prototyp nicht: er muss ohne Netz laufen.
import { cpSync, mkdirSync, readdirSync } from "node:fs";

const ziel = new URL("./public/tess/", import.meta.url);
const nm = new URL("./node_modules/", import.meta.url);
mkdirSync(new URL("kern/", ziel), { recursive: true });
mkdirSync(new URL("sprache/", ziel), { recursive: true });
cpSync(new URL("tesseract.js/dist/worker.min.js", nm), new URL("worker.min.js", ziel));
for (const datei of readdirSync(new URL("tesseract.js-core/", nm))) {
  // Nur die LSTM-Kerne (mit und ohne SIMD); die alten Erkenner braucht niemand.
  if (/^tesseract-core(-simd)?-lstm\.wasm(\.js)?$/.test(datei)) {
    cpSync(new URL(`tesseract.js-core/${datei}`, nm), new URL(`kern/${datei}`, ziel));
  }
}
cpSync(
  new URL("@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz", nm),
  new URL("sprache/deu.traineddata.gz", ziel),
);
