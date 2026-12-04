/**
 * PDF-Dateien für „Papierbogen einlesen": jede Seite wird zu einem Bild
 * gerechnet und läuft danach denselben Weg wie ein Foto.
 *
 * Gerechnet wird mit pdf.js (Mozilla), und zwar auf dem Gerät: die Datei
 * verlässt es nicht. pdf.js wird erst geladen, wenn jemand wirklich eine PDF
 * wählt. Es läuft im Fenster selbst statt in einem eigenen Worker — den
 * dürfte die Desktop-App (file://) nicht starten, und die Seiten eines
 * Bogens sind schnell gerechnet. Benutzt wird die „Legacy"-Fassung: die
 * andere setzt Browser aus dem Jahr 2026 voraus.
 */

import { grauAusRgba, type Grau } from "./scan-bild";

/** Größere Dateien werden nicht geöffnet: sie stehen beim Rechnen ganz im Arbeitsspeicher. */
export const MAX_PDF_DATEI = 150 * 1024 * 1024;
/** So viele Seiten werden in einem Zug eingelesen — ein Bogen hat zwei, mit Folgeseiten selten mehr als sechs. */
export const MAX_PDF_SEITEN = 8;
/** Längste Seite des gerechneten Bildes: A4 mit rund 280 Punkten je Zoll, wie ein ordentlicher Scan. */
const KANTE = 3300;

export interface PdfDatei {
  /** Zahl der Seiten. */
  readonly seiten: number;
  /** Seite `nr` (ab 1) als Graustufenbild. */
  seite(nr: number): Promise<Grau>;
  /** Gibt den Speicher der Datei frei. */
  schliessen(): void;
}

/** Ist das eine PDF? Manche Geräte nennen keinen Dateityp, dann zählt die Endung. */
export function istPdf(datei: { type: string; name: string }): boolean {
  return datei.type === "application/pdf" || (!datei.type.startsWith("image/") && /\.pdf$/i.test(datei.name));
}

/**
 * Liest eine Seitenangabe wie „3", „12-13" oder „1, 4-6". Zurück kommen die
 * Seitennummern in der genannten Reihenfolge ohne Doppelte — oder ein Satz,
 * der sagt, was an der Angabe nicht stimmt.
 */
export function seitenAuswahl(text: string, anzahl: number, hoechstens = MAX_PDF_SEITEN): number[] | string {
  const teile = text.replace(/\s*[-–]\s*/g, "-").split(/[,;\s]+/).filter(Boolean);
  if (!teile.length) return "Bitte die Seiten angeben, zum Beispiel 1-2.";
  const seiten: number[] = [];
  for (const teil of teile) {
    const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(teil);
    if (!m) return `„${teil}“ ist keine Seitenangabe. Erlaubt sind Zahlen und Bereiche, zum Beispiel 1-2 oder 3, 5.`;
    const von = Number(m[1]);
    const bis = m[2] ? Number(m[2]) : von;
    if (von < 1 || bis < von || bis > anzahl) return `Die Datei hat die Seiten 1 bis ${anzahl}; „${teil}“ passt nicht dazu.`;
    for (let n = von; n <= bis; n++) {
      if (!seiten.includes(n)) seiten.push(n);
      if (seiten.length > hoechstens) return `Bitte höchstens ${hoechstens} Seiten auf einmal: die Seiten eines Bogens. Weitere Bögen danach einzeln einlesen.`;
    }
  }
  return seiten;
}

/** Ordner der beiden Bild-Entpacker (JBIG2, JPEG 2000), die pdf.js erst bei Bedarf nachlädt — vite.config.ts legt sie dort ab. */
const entpackerOrdner = (): string => new URL("pdf/", document.baseURI).href;

/** Öffnet eine PDF. Wirft, wenn die Datei keine lesbare PDF ist oder ein Kennwort verlangt. */
export async function pdfOeffnen(daten: ArrayBuffer): Promise<PdfDatei> {
  const pdfjs = await import("./scan-pdfjs");
  // pdf.js rechnet im Fenster, sobald es seinen Rechenkern hier findet.
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker ??= pdfjs.kern;
  const auftrag = pdfjs.getDocument({
    data: new Uint8Array(daten),
    // Ohne Netz und unter file:// lässt sich nichts per fetch holen: die
    // Entpacker kommen als JavaScript, nicht als WebAssembly-Datei.
    useWasm: false,
    useWorkerFetch: false,
    wasmUrl: entpackerOrdner(),
    // Nichts aus der Datei ausführen und nichts nachladen.
    enableXfa: false,
    disableAutoFetch: true,
    disableStream: true,
    disableRange: true,
    verbosity: 0,
  });
  // Kennwortgeschützt: nicht nachfragen, sondern ablehnen.
  auftrag.onPassword = () => {
    void auftrag.destroy();
  };
  const dok = await auftrag.promise;
  return {
    seiten: dok.numPages,
    async seite(nr) {
      const seite = await dok.getPage(nr);
      try {
        const roh = seite.getViewport({ scale: 1 });
        const sicht = seite.getViewport({ scale: KANTE / Math.max(roh.width, roh.height) });
        const c = document.createElement("canvas");
        c.width = Math.round(sicht.width);
        c.height = Math.round(sicht.height);
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("kein Canvas");
        await seite.render({ canvas: c, canvasContext: ctx, viewport: sicht, background: "#ffffff" }).promise;
        return grauAusRgba(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      } finally {
        seite.cleanup();
      }
    },
    schliessen() {
      void auftrag.destroy();
    },
  };
}
