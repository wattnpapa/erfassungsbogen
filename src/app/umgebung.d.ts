/** Build-Konstanten, ersetzt durch `define` in vite.config.ts. */
declare const __APP_VERSION__: string;

/**
 * Standardschrift-Metriken des pdfmake-Browser-Builds (@types/pdfmake kennt
 * diesen Pfad nicht). Liefert vfs-Einträge und die Font-Definition zum
 * Registrieren per pdfMake.addFontContainer — siehe src/app/pdf.ts.
 */
declare module "pdfmake/build/standard-fonts/Helvetica" {
  const fontContainer: {
    vfs?: Record<string, { data: string; encoding?: string }>;
    standardFonts?: unknown[];
    fonts: Record<string, unknown>;
  };
  export default fontContainer;
}

/** Vite-Umgebungsflags (nur die hier genutzte Teilmenge). */
interface ImportMeta {
  readonly env: { readonly DEV: boolean };
}

/** Sprachmodell der Texterkennung als Base64 (vite.config.ts, scanSprache). */
declare module "virtual:scan-sprache" {
  const daten: string;
  export default daten;
}

/** Rechenkern von pdf.js („Papierbogen einlesen" aus einer PDF, src/app/scan-pdf.ts); das Paket bringt für ihn keine Typen mit. */
declare module "pdfjs-dist/legacy/build/pdf.worker.mjs" {
  export const WorkerMessageHandler: unknown;
}
