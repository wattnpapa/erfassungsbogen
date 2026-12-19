/**
 * Offline-Vorrat in zwei Stufen (Audit Runde 3, R3-O3).
 *
 * Bisher lud der Service Worker beim ersten Aufruf alles (552 Dateien,
 * 10,7 MB) und war erst danach aktiv — bei schwachem Mobilfunk über eine
 * Minute ohne jeden Fortschritt. Die Hälfte davon braucht der Bogen gar nicht:
 * rund 440 Beispielbögen (je eine JSON-Datei) und die Themen-/Länderseiten.
 *
 * - **Kern** (Workbox-Precache, Bedingung für „offline bereit"): App-Shell,
 *   alle JS-Bausteine (PDF, QR-Decoder, Landesvorlagen), Schrift, Bilder,
 *   Blanko-Vordruck und die Seiten, die die App selbst verlinkt (Anleitung,
 *   Vorlage, Datenschutz, Impressum).
 * - **Zusatz** (nach der Aktivierung von der Seite nachgeladen, Laufzeit-
 *   Cache `eeb-zusatz`): Beispielbögen, übrige Begleitseiten und deren Fotos
 *   (nur WebP, R5-O4). Die Liste
 *   schreibt der Build nach `offline-zusatz.json`; dort steht auch der Umfang
 *   des Kerns, damit die Startseite beim Laden einen Fortschritt zeigen kann.
 * - **Nur auf Abruf** (seit 2026-11-08): die Bögen aller THW-Ortsverbände
 *   (istNurAufAbruf) — weder Kern noch Zusatz. Ebenso seit 2026-11-17 der
 *   Worker der Sammel-PDF und der Rechenkern der Texterkennung ohne SIMD.
 * - Die Texterkennung für „Papierbogen einlesen" (seit 2026-12-04) liegt im
 *   Zusatz.
 */

export interface VorratEintrag {
  url: string;
  revision?: string | null;
  size: number;
}

/** Was die Startseite aus `offline-zusatz.json` liest. */
export interface OfflineUmfang {
  kern: { url: string; size: number }[];
  zusatz: { url: string; size: number }[];
}

export const ZUSATZ_DATEI = "offline-zusatz.json";
export const ZUSATZ_CACHE = "eeb-zusatz";

/** Seiten, die die App selbst verlinkt oder die offline zur Hand sein müssen. */
const KERN_SEITEN = new Set(["index.html", "anleitung.html", "vorlage.html", "datenschutz.html", "impressum.html", "dienstleistungen.html", "404.html"]);

/**
 * Gar nicht vorab laden: die rund 3.500 Bögen „alle Einheiten aller
 * Ortsverbände" (examples/thw/ortsverbaende/, Dateinamen „ov-…"). Zusammen gut
 * 9 MB — das lädt kein Gerät für eine Liste, aus der es ein paar Bögen braucht.
 * Ein Bogen kommt beim ersten Öffnen aus dem Netz und bleibt danach im
 * eigenen Laufzeit-Cache (`eeb-ov-beispiele`, CacheFirst, vite.config.ts) —
 * getrennt von `eeb-zusatz`, damit viele geöffnete OV-Bögen dort nichts
 * verdrängen (Prüfrunde Beispielbögen, BB-O2).
 */
export function istNurAufAbruf(url: string): boolean {
  if (/^assets\/ov-[^/]+\.json$/.test(url)) return true;
  // Ebenso die Bögen realer Wachen nach bos-fahrzeuge.info (examples/*/niedersachsen/
  // {ortsfeuerwehren,standorte}/, Dateinamen „wache-…", seit 2026-11-17).
  if (/^assets\/wache-[^/]+\.json$/.test(url)) return true;
  // Der Worker der Sammel-PDF (pdf-sammel-worker.ts, rund 1,8 MB: pdfmake ein
  // zweites Mal) dient nur dem Ausdruck vieler Übungsbögen. Fehlt er offline,
  // setzt die App die Sammel-PDF wie zuvor im Hauptthread.
  if (/^assets\/pdf-sammel-worker-[^/]+\.js$/.test(url)) return true;
  // Rechenkern der Texterkennung ohne SIMD (rund 4 MB): nur für alte Geräte.
  // Alle anderen bekommen die SIMD-Fassung mit der zweiten Stufe (istZusatz).
  return /^assets\/tesseract-core-lstm\.wasm-[^/]+\.js$/.test(url);
}

/** Gehört die Datei (Pfad wie im Precache-Manifest) in die zweite Stufe? */
export function istZusatz(url: string): boolean {
  // Beispielbögen: per Glob als URL eingebunden (examples/**/*.json).
  if (/^assets\/[^/]+\.json$/.test(url)) return true;
  // Themen- und Länderseiten im Wurzelverzeichnis.
  if (/^[^/]+\.html$/.test(url) && !KERN_SEITEN.has(url)) return true;
  // Fotos und Bildschirmfotos der Seiten (nur WebP, R5-O4): Ohne sie standen
  // die Themenseiten offline mit leeren Flächen da.
  if (/^(?:bilder|screenshots)\/.+\.webp$/.test(url)) return true;
  // Texterkennung für „Papierbogen einlesen" (Rechenkern mit SIMD, Worker,
  // Sprachmodell; zusammen rund 6 MB): selten gebraucht, aber dann meist ohne
  // Netz — also nicht im Kern, wohl aber im Vorrat.
  if (/^assets\/(?:tesseract-core-simd-lstm\.wasm-|worker\.min-|scan-sprache-)[^/]+\.js$/.test(url)) return true;
  // PDF als Eingabe für „Papierbogen einlesen": pdf.js (rund 1,7 MB) und seine
  // beiden Bild-Entpacker für Kopierer-Scans (JBIG2, JPEG 2000; zusammen knapp
  // 0,5 MB). Wie die Texterkennung: selten, aber dann meist ohne Netz.
  if (/^assets\/scan-pdfjs-[^/]+\.js$/.test(url) || /^pdf\/[^/]+\.js$/.test(url)) return true;
  return false;
}

export function vorratAufteilen(eintraege: VorratEintrag[]): { kern: VorratEintrag[]; umfang: OfflineUmfang } {
  const kern: VorratEintrag[] = [];
  const zusatz: VorratEintrag[] = [];
  for (const e of eintraege) {
    if (istNurAufAbruf(e.url)) continue;
    (istZusatz(e.url) ? zusatz : kern).push(e);
  }
  return {
    kern,
    umfang: {
      kern: kern.map((e) => ({ url: e.url, size: e.size })),
      zusatz: zusatz.map((e) => ({ url: e.url, size: e.size })),
    },
  };
}
