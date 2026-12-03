/**
 * Unterstützer-Badge „Buy me a coffee“ — die EINE Quelle für Ziel und Text.
 *
 * Zwei Fassungen entstehen daraus:
 *   - die React-Fassung in der App-Fußzeile (`KaffeeBadge` in fusszeile.tsx),
 *   - der statische Block `<!-- KAFFEE:START -->` … `<!-- KAFFEE:END -->`
 *     vor der Werkzeugzeile jeder Fußzeile unter `public/`
 *     (scripts/content-nav.mts).
 *
 * Bewusst kein Bild von buymeacoffee.com oder shields.io: Die CSP der App
 * erlaubt keine fremden Bildquellen, und ein Fremdbild würde schon beim
 * Anzeigen der Fußzeile eine Verbindung aufbauen. Der Badge ist aus CSS und
 * einer Inline-SVG-Tasse gezeichnet; erst der Klick verlässt die Seite.
 */

export const KAFFEE_URL = "https://buymeacoffee.com/wattnpapa";
export const KAFFEE_TEXT = "Buy me a coffee";

/** Pfade der Tasse (24er-Raster, Strich in currentColor). */
export const KAFFEE_TASSE = [
  "M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z",
  "M17 10h1.5a2.5 2.5 0 0 1 0 5H17",
  "M8 2.5v3M11.5 2.5v3",
] as const;

/** Statisches Markup für die Seiten unter public/ (ohne Laufzeit-Skript). */
export function kaffeeHtml(): string {
  const pfade = KAFFEE_TASSE.map((d) => `<path d="${d}" />`).join("");
  return `<!-- KAFFEE:START -->
      <p class="kaffee"><a class="kaffee-badge" href="${KAFFEE_URL}" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${pfade}</svg>${KAFFEE_TEXT}</a></p>
      <!-- KAFFEE:END -->`;
}
