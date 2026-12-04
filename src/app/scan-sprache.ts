/**
 * Das deutsche Sprachmodell der Texterkennung (Tesseract „best_int", gzip,
 * rund 1,3 MB) als eigener, nachgeladener Baustein.
 *
 * Es steckt als Base64 im JavaScript (vite.config.ts, scanSprache) statt als eigene Datei, weil die
 * Desktop-App über file:// läuft und dort nichts mit fetch nachladen kann —
 * ein dynamischer Import geht überall.
 */
import daten from "virtual:scan-sprache";

export function sprachdaten(): Uint8Array {
  const roh = atob(daten);
  const bytes = new Uint8Array(roh.length);
  for (let i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i);
  return bytes;
}
