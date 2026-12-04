import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { transform } from "esbuild";
import { sitemapErzeugen } from "./scripts/sitemap";
import { ZUSATZ_DATEI, vorratAufteilen } from "./scripts/precache-aufteilung";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// Footer-Version = Build-Version des Releases (Datums-Tag, z. B. 2026.07.11.20.30),
// im CI über APP_BUILD_VERSION gesetzt. Lokal Fallback auf package.json-Version.
const appVersion = process.env.APP_BUILD_VERSION || version;

/**
 * Setzt Version und Build-Datum in die strukturierten Daten der index.html ein
 * (%APP_VERSION% / %BUILD_DATE%). Suchmaschinen werten `dateModified` als
 * Frische-Signal — von Hand gepflegt wäre es nach dem nächsten Release falsch,
 * und ein falsches Datum ist schlechter als keines.
 */
function bauStempel() {
  return {
    name: "eeb-baustempel",
    transformIndexHtml(html: string) {
      return html
        .replaceAll("%APP_VERSION%", appVersion)
        .replaceAll("%BUILD_DATE%", new Date().toISOString().slice(0, 10));
    },
  };
}

/**
 * Legt die sitemap.xml ins Bundle (siehe scripts/sitemap.ts). Sie entsteht im
 * Build statt als Datei in public/ zu liegen, weil ihr <lastmod> aus der
 * Git-Historie kommt — von Hand gepflegt wäre es nach dem nächsten Release
 * falsch, und ein falsches Datum ist schlechter als keines.
 *
 * Nur im Build: der Dev-Server liefert public/ unverändert aus, und für die
 * Sitemap gibt es dort niemanden, der sie lesen wollte.
 */
/**
 * Sprachmodell der Texterkennung („Papierbogen einlesen", src/app/scan-sprache.ts)
 * als Base64-Text in einem eigenen JavaScript-Baustein. Als Datei ließe es sich
 * in der Desktop-App (file://) nicht nachladen, dort ist fetch gesperrt; ein
 * dynamischer Import geht überall.
 */
const SCAN_SPRACHE = "virtual:scan-sprache";
function scanSprache(): Plugin {
  return {
    name: "scan-sprache",
    resolveId: (id) => (id === SCAN_SPRACHE ? `\0${SCAN_SPRACHE}` : undefined),
    load(id) {
      if (id !== `\0${SCAN_SPRACHE}`) return undefined;
      const datei = fileURLToPath(new URL("./node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz", import.meta.url));
      return `export default ${JSON.stringify(readFileSync(datei).toString("base64"))};`;
    },
  };
}

/**
 * pdf.js („Papierbogen einlesen" aus einer PDF, src/app/scan-pdf.ts) lädt die
 * Entpacker für JBIG2 und JPEG 2000 erst, wenn eine Datei sie braucht, und
 * zwar unter festem Namen aus einem Ordner. Hier landen deshalb die beiden
 * JavaScript-Fassungen unverändert unter pdf/. Die WebAssembly-Fassungen
 * bleiben draußen: die Desktop-App (file://) könnte sie nicht holen.
 */
const PDF_ENTPACKER = ["jbig2_nowasm_fallback.js", "openjpeg_nowasm_fallback.js"];
function pdfEntpacker(): Plugin {
  const quelle = (name: string): string => fileURLToPath(new URL(`./node_modules/pdfjs-dist/wasm/${name}`, import.meta.url));
  return {
    name: "eeb-pdf-entpacker",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = /^\/pdf\/([^/?]+)/.exec(req.url ?? "")?.[1];
        if (!name || !PDF_ENTPACKER.includes(name)) return next();
        res.setHeader("Content-Type", "text/javascript");
        res.end(readFileSync(quelle(name)));
      });
    },
    generateBundle() {
      for (const name of PDF_ENTPACKER) this.emitFile({ type: "asset", fileName: `pdf/${name}`, source: readFileSync(quelle(name)) });
    },
  };
}

function sitemap(): Plugin {
  // Die Wurzel liefert Vite; dort liegen public/ und die Git-Historie, aus der
  // das Skript die lastmod-Daten liest.
  let wurzel = process.cwd();
  return {
    name: "eeb-sitemap",
    apply: "build",
    configResolved(config) {
      wurzel = config.root;
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemapErzeugen(wurzel) });
    },
  };
}

/**
 * Setzt im Build eine Content-Security-Policy als <meta> in den Kopf der
 * index.html. Bewusst NUR im Build: der Vite-Dev-Server braucht den
 * HMR-WebSocket und Inline-Eval, die eine strenge Policy blockieren würde.
 *
 * Die App lädt außer dem GoatCounter-Zählpixel (src/app/statistik.ts) keine
 * Fremd-Herkunft, daher sind connect-/img-src auf 'self' + genau diesen Host
 * begrenzt — Ausleitung woandershin ist damit unterbunden. Das `file:`-Schema
 * deckt den Electron-Build ab (dist über file:// geladen); im Web ist es
 * wirkungslos, weil eine https-Seite keine file://-Ressourcen laden darf.
 * Capacitor (iOS/Android) läuft unter capacitor://localhost bzw.
 * https://localhost und fällt unter 'self'.
 *
 * script-src kommt OHNE 'unsafe-inline' aus: die drei Inline-Blöcke der
 * index.html (Boot-Skelett, zwei JSON-LD-Datenblöcke) werden hier beim Bauen
 * gehasht und einzeln freigegeben. Mit 'unsafe-inline' wäre die Policy gegen
 * XSS wirkungslos gewesen — ein eingeschleustes <script> hätte gleichberechtigt
 * neben den eigenen gestanden. Ein Hash gilt nur für genau diesen einen Text;
 * alles Fremde bleibt draußen, auch wenn irgendwann versehentlich Fremdeingabe
 * in den DOM gerät. Kosten: die Blöcke dürfen nach diesem Plugin nicht mehr
 * angefasst werden, sonst passt der Hash nicht — deshalb läuft es als letztes
 * (`enforce: "post"`, hinter fontCssInline) auf dem fertigen HTML.
 *
 * style-src behält 'unsafe-inline': React setzt style-Attribute an Elementen,
 * und die deckt ein Hash nicht ab (dafür bräuchte es 'unsafe-hashes' samt
 * Hash je Attributwert). Der Design-Token-Block und die eingebettete Woff2-
 * Schrift liegen ohnehin inline, daher zusätzlich font-src data:.
 *
 * Der weitere Härtungsgewinn: default-src 'self', object-src 'none',
 * base-uri 'none' und die auf einen Host begrenzte Netz-Ausleitung.
 */
function contentSecurityPolicy(): Plugin {
  /** Inline-<script>-Blöcke (ohne src) — genau die brauchen einen Hash. */
  const INLINE_SKRIPT = /<script(?![^>]*\ssrc[\s=])[^>]*>([\s\S]*?)<\/script>/g;

  function policyMit(hashes: string[]): string {
    return [
      "default-src 'self' file:",
      "base-uri 'none'",
      "object-src 'none'",
      "form-action 'none'",
      // 'wasm-unsafe-eval' erlaubt NUR das Kompilieren von WebAssembly (kein
      // eval, kein Inline-Skript): der QR-Decoder ZXing liegt als .wasm im
      // Bundle und fiel ohne diese Freigabe im Build still auf jsQR zurück.
      `script-src 'self' file: 'wasm-unsafe-eval'${hashes.map((h) => ` '${h}'`).join("")}`,
      "style-src 'self' file: 'unsafe-inline'",
      "img-src 'self' file: data: blob: https://erfassungsbogen.goatcounter.com",
      "font-src 'self' file: data:",
      // Die PDF-Vorschau in der Übersicht rahmt eine im Browser erzeugte
      // Blob-URL ein; ohne frame-src greift default-src und der Rahmen bliebe leer.
      "frame-src 'self' file: blob:",
      "connect-src 'self' file: https://erfassungsbogen.goatcounter.com",
    ].join("; ");
  }

  return {
    name: "eeb-csp",
    apply: "build",
    enforce: "post",
    generateBundle(_optionen, bundle) {
      const html = bundle["index.html"];
      if (!html || html.type !== "asset") return;
      const quelle = String(html.source);

      // Der Browser hasht den Textinhalt des Elements, unverändert und ohne
      // die Tags — also genau die Gruppe aus dem Treffer.
      const hashes = [...new Set([...quelle.matchAll(INLINE_SKRIPT)].map((t) => `sha256-${createHash("sha256").update(t[1]!, "utf8").digest("base64")}`))];
      if (!hashes.length) {
        // Kein Treffer heißt: das Muster passt nicht mehr zum HTML. Eine
        // Policy ohne Hashes würde das Boot-Skript blockieren und die Seite
        // im Dunkelmodus-Flackern hängen lassen — lieber hier abbrechen.
        this.error("eeb-csp: keine Inline-Skripte in index.html gefunden — Muster prüfen, sonst geht der Build ohne funktionierende CSP raus.");
      }

      const meta = `<meta http-equiv="Content-Security-Policy" content="${policyMit(hashes)}" />`;
      // Möglichst früh im <head>, damit die Policy alle folgenden Ressourcen deckt.
      html.source = quelle.replace("<head>", `<head>\n${meta}`);
    },
  };
}

/**
 * Minifiziert den Inline-<style>-Block der index.html im Build. Das Design-Token-
 * CSS liegt bewusst inline (kein zweiter Request vor dem ersten Rendern), aber
 * Vite fasst Inline-CSS nicht an — unminifiziert gingen ~10 KB Kommentare und
 * Einrückung mit jedem Seitenaufruf über die Leitung.
 */
function inlineCssMinify(): Plugin {
  return {
    name: "eeb-inline-css-minify",
    apply: "build",
    async transformIndexHtml(html: string) {
      const teile = html.split(/(<style>[\s\S]*?<\/style>)/);
      for (let i = 0; i < teile.length; i++) {
        const css = teile[i].match(/^<style>([\s\S]*)<\/style>$/);
        if (!css) continue;
        const { code } = await transform(css[1], { loader: "css", minify: true });
        teile[i] = `<style>${code.trim()}</style>`;
      }
      return teile.join("");
    },
  };
}

/**
 * Zieht das gebaute Stylesheet (nur die @font-face-Regeln von Archivo, ~1 KB)
 * in die index.html hinein und bettet die Woff2 dabei als Base64 mit ein.
 * Als externe Dateien wären das zwei Requests vor der fertigen Schrift — und
 * der font-display:swap-Repaint des Intro-Absatzes zählt als neuer
 * LCP-Kandidat: auf langsamen Leitungen hing das LCP an der Schriftdatei,
 * weil sie sich die Bandbreite mit dem Haupt-Bundle teilt. Eingebettet ist
 * die Schrift beim ersten Malen da (kein Umspringen mehr); die ~42 KB
 * zahlt nur der Kaltbesuch, App-Nutzer haben die index.html im SW-Precache.
 */
function fontCssInline(): Plugin {
  let eingebettetesCss: string | undefined;
  return {
    name: "eeb-font-css-inline",
    apply: "build",
    enforce: "post",
    generateBundle(_optionen, bundle) {
      const html = bundle["index.html"];
      // Die Stilvorlage des Einstiegs (index-*.css), nicht die eines nachgeladenen Chunks (lagemonitor-ui-*.css): Mit dem
      // ersten Treffer auf „.css“ lief die Einbettung ins Leere, sobald ein nachgeladener Chunk eigene Stile trug.
      const cssName = Object.keys(bundle).find((n) => /(^|\/)index-[^/]*\.css$/.test(n)) ?? Object.keys(bundle).find((n) => n.endsWith(".css"));
      if (!html || html.type !== "asset" || !cssName) return;
      const css = bundle[cssName];
      if (css.type !== "asset") return;
      let regeln = String(css.source).trim();
      // Nur das Latin-Subset einbetten — es deckt Deutsch ab, alles andere
      // (latin-ext, vietnamese) lädt der Browser dank unicode-range ohnehin
      // nur bei Bedarf und darf extern bleiben. Die eingebettete Datei aus
      // dem Bundle nehmen (sonst läge sie ungenutzt im Precache).
      regeln = regeln.replace(/url\(\.\/(archivo-latin-wght-[^)]+\.woff2)\)/g, (treffer, datei) => {
        const name = Object.keys(bundle).find((n) => n.endsWith(`/${datei}`) || n === datei);
        const asset = name && bundle[name];
        if (!asset || asset.type !== "asset") return treffer.replace("url(./", "url(./assets/");
        const base64 = Buffer.from(asset.source).toString("base64");
        delete bundle[name];
        return `url(data:font/woff2;base64,${base64})`;
      });
      // Übrige Pfade sind relativ zum assets/-Ordner; im HTML an der
      // Seitenwurzel muss der Ordner mit in den Pfad.
      regeln = regeln.replaceAll("url(./", "url(./assets/");
      const link = new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${cssName.split("/").pop()}"[^>]*>`);
      if (!link.test(String(html.source))) return;
      html.source = String(html.source).replace(link, `<style>${regeln}</style>`);
      delete bundle[cssName];
      // Nachgeladene Chunks (Einsatzansicht, Zeichensammlung) führen die Stilvorlage des Einstiegs in ihrer Vorladeliste.
      // Die Datei gibt es nach dem Einbetten nicht mehr: Die Vorladung scheiterte mit „Unable to preload CSS“, die
      // Einsatzansicht ließ sich ohne Netz nicht öffnen (R21-O1). Die Liste entsteht erst nach diesem Hook; ersetzt wird
      // deshalb in writeBundle, noch bevor der Service Worker seine Prüfsummen bildet.
      eingebettetesCss = cssName.split("/").pop()!;
    },
    writeBundle(optionen) {
      if (!eingebettetesCss || !optionen.dir) return;
      const ordner = join(optionen.dir, "assets");
      const helfer = readdirSync(ordner).find((n) => /^preload-helper-[^/]+\.js$/.test(n));
      if (!helfer) return;
      const muster = new RegExp(`"([^"]*/)?${eingebettetesCss.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "g");
      for (const name of readdirSync(ordner)) {
        if (!name.endsWith(".js")) continue;
        const datei = join(ordner, name);
        const inhalt = readFileSync(datei, "utf8");
        if (!inhalt.includes(eingebettetesCss)) continue;
        writeFileSync(datei, inhalt.replace(muster, (_t, vor: string | undefined) => `"${vor ?? ""}${helfer}"`));
      }
    },
  };
}

// base "./": relative Pfade, damit der Build direkt auf GitHub Pages
// (Unterpfad /<repo>/) funktioniert.
/** Pfad relativ zur Projektwurzel, absolut aufgelöst. */
function pfad(teil: string): string {
  return fileURLToPath(new URL(teil, import.meta.url));
}

export default defineConfig({
  base: "./",
  // Die vier Kern-Bausteine hängen als git-Submodul unter vendor/ und sind über
  // `file:`-Abhängigkeiten in node_modules verlinkt (ADR-003). Gebündelt wird
  // ihre QUELLE, nicht ihr dist/: Vite übersetzt TypeScript ohnehin, die
  // Bausteine müssen dafür nicht vorgebaut werden, das Tree-Shaking arbeitet
  // auf dem Original, und die Bundle-Messung sieht, was wirklich hineingeht.
  // Das gebaute dist/ bleibt für das Schwesterprodukt bestehen, das es über
  // `exports` konsumiert.
  resolve: {
    // Modulgenau, nicht über den Sammel-Einstieg: `@bos/vokabulare` insgesamt
    // zöge die großen Tabellen (Berufe, Ortsverbände) in jedes Bündel, das
    // irgendein Vokabular anfasst — und damit ins Startbündel. Der Sammel-
    // Einstieg bleibt für Konsumenten ohne Bündler bestehen.
    alias: [
      { find: /^@bos\/eeb-format\/(.*)$/, replacement: pfad("vendor/eeb-format/src/$1.ts") },
      { find: /^@bos\/eeb-format$/, replacement: pfad("vendor/eeb-format/src/index.ts") },
      { find: /^@bos\/meldekopf\/(.*)$/, replacement: pfad("vendor/bos-meldekopf/src/$1.ts") },
      { find: /^@bos\/meldekopf$/, replacement: pfad("vendor/bos-meldekopf/src/index.ts") },
      { find: /^@bos\/vokabulare\/(.*)$/, replacement: pfad("vendor/bos-vokabulare/src/$1.ts") },
      { find: /^@bos\/vokabulare$/, replacement: pfad("vendor/bos-vokabulare/src/index.ts") },
      { find: /^@bos\/taktische-zeichen\/(.*)$/, replacement: pfad("vendor/bos-taktische-zeichen/src/$1.ts") },
      { find: /^@bos\/taktische-zeichen$/, replacement: pfad("vendor/bos-taktische-zeichen/src/index.ts") },
    ],
  },
  plugins: [
    react(),
    bauStempel(),
    scanSprache(),
    pdfEntpacker(),
    sitemap(),
    inlineCssMinify(),
    fontCssInline(),
    // Zuletzt: hasht die Inline-Skripte des FERTIGEN HTML (siehe dort).
    contentSecurityPolicy(),
    // Service Worker nur für die im Browser aufgerufene Web-App (erfassungsbogen.app):
    // cached die App-Shell (HTML/JS/CSS, Icons, manifest, das eingebaute THW-OV-
    // Verzeichnis steckt im JS-Bundle), damit die Seite auch offline startet.
    // In der Capacitor-/Electron-App wird der SW bewusst NICHT registriert
    // (siehe src/app/aktualisierung.tsx); die Datei liegt dort nur ungenutzt.
    VitePWA({
      // "prompt": neue Version im Hintergrund laden, aber erst nach Nutzer-Klick
      // aktivieren. Kein Auto-Reload — ein Bogen wird evtl. gerade ausgefüllt.
      registerType: "prompt",
      // Wir registrieren selbst und nur im Web (native Guard), kein Auto-Inject.
      injectRegister: false,
      // Eigenes public/manifest.webmanifest behalten, nicht überschreiben.
      manifest: false,
      workbox: {
        // App-Shell + statische Assets precachen (Dateien mit Hash im Namen).
        // woff2 gehört zwingend dazu: die Oberflächenschrift liegt im Bundle
        // (kein CDN), fehlte sie im Precache, fiele die App offline auf die
        // Systemschrift zurück.
        // wasm ebenso: der QR-Decoder (ZXing) liegt als WebAssembly-Datei im
        // Bundle — fehlte sie offline, fiele der Scanner auf jsQR mit
        // kleinerer Reichweite zurück.
        globPatterns: [
          "**/*.{js,css,html,svg,png,webmanifest,woff2,wasm,json}",
          "downloads/*.pdf",
          // Fotos und Bildschirmfotos der Themenseiten und der Anleitung: nur die
          // WebP-Fassung (die JPG/PNG-Rückfälle braucht kein heutiger Browser) und
          // nur in der zweiten Stufe (precache-aufteilung.ts) — der Kern bleibt
          // so groß wie er war (Audit Runde 5, R5-O4).
          "bilder/**/*.webp",
          "screenshots/**/*.webp",
        ],
        // downloads/*.pdf: der Blanko-Vordruck ist die Papier-Rückfallebene —
        // gebraucht genau dann, wenn Gerät oder Netz ausfallen. Offline gab
        // der direkte Aufruf ERR_INTERNET_DISCONNECTED (Audit Runde 2, R2-O7).
        // json: die Beispielbögen (examples/**/*.json, ~450 kleine Dateien)
        // werden erst beim Anklicken geladen — ohne Vorrat reagierte der
        // Beispiele-Dialog offline gar nicht (Audit „Offline und Speicher", O2).
        // Sie gehören seit R3-O3 zur zweiten Stufe (manifestTransforms unten).
        // Die Manifest-Screenshots (PNG) braucht nur der Installationsdialog des
        // Browsers, nicht die laufende App — sie gehören nicht in den
        // Offline-Vorrat, den jedes Gerät beim ersten Aufruf mitlädt. Ihre
        // WebP-Fassungen stehen auf den Themenseiten und kommen mit der zweiten
        // Stufe (R5-O4).
        globIgnores: ["screenshots/**/*.png"],
        // Zwei Stufen (Audit Runde 3, R3-O3): Beispielbögen und Themen-/
        // Länderseiten bleiben aus dem Precache, damit der Service Worker nach
        // dem Kern (Bogen, PDF, QR, Empfang) aktiv wird. Die Startseite lädt
        // sie danach nach (src/app/offline-vorrat.ts) — Liste und Umfang des
        // Kerns stehen in offline-zusatz.json (scripts/precache-aufteilung.ts).
        manifestTransforms: [
          async (eintraege) => {
            const { kern, umfang } = vorratAufteilen(eintraege);
            writeFileSync(fileURLToPath(new URL(`./dist/${ZUSATZ_DATEI}`, import.meta.url)), JSON.stringify(umfang));
            return { manifest: kern, warnings: [] };
          },
        ],
        // Die zweite Stufe: Beispielbögen tragen einen Hash im Namen (ändern
        // sich nie) → aus dem Cache; Seiten und die Liste selbst → erst Netz,
        // ohne Netz aus dem Cache.
        runtimeCaching: [
          {
            // Bögen der THW-Ortsverbände (nur auf Abruf, istNurAufAbruf): eigener
            // Cache mit eigener Grenze. Im gemeinsamen `eeb-zusatz` (1500
            // Einträge) verdrängten ab rund 950 geöffneten OV-Bögen still alle
            // übrigen Beispielbögen und Fotos (Prüfrunde Beispielbögen, BB-O2).
            // Muss vor der allgemeinen JSON-Regel stehen: die erste passende gilt.
            // Ebenso die Bögen realer Wachen nach bos-fahrzeuge.info („wache-…", seit 2026-11-17).
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/(?:ov|wache)-[^/]+\.json$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "eeb-ov-beispiele", expiration: { maxEntries: 4000 } },
          },
          {
            // Texterkennung für „Papierbogen einlesen": Rechenkern, Worker und
            // Sprachmodell (zusammen rund 6 MB) gehören zur zweiten Stufe bzw.
            // kommen auf Abruf (precache-aufteilung.ts). Hash im Namen → aus dem Cache.
            // ignoreVary: Der Vorrat holt die Dateien mit fetch, gebraucht werden sie
            // als Skript (import, importScripts). Schickt der Server „Vary: Origin",
            // fände der Cache sie sonst offline nicht wieder.
            // Ebenso pdf.js für PDF-Dateien (scan-pdfjs-…).
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/(?:tesseract-core-|worker\.min-|scan-sprache-|scan-pdfjs-)[^/]+\.js$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "eeb-zusatz", expiration: { maxEntries: 1500 }, matchOptions: { ignoreVary: true } },
          },
          {
            // Bild-Entpacker von pdf.js (pdfEntpacker oben): fester Name ohne
            // Hash, darum im Hintergrund auffrischen.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/pdf\/[^/]+\.js$/.test(url.pathname),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "eeb-zusatz", expiration: { maxEntries: 1500 }, matchOptions: { ignoreVary: true } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/[^/]+\.json$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "eeb-zusatz", expiration: { maxEntries: 1500 } },
          },
          {
            // Fotos der Themenseiten: ohne Hash im Namen, darum im Hintergrund
            // auffrischen statt für immer aus dem Cache (R5-O4).
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/(?:bilder|screenshots)\/[^/]+\.(?:webp|jpg|png)$/.test(url.pathname),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "eeb-zusatz", expiration: { maxEntries: 1500 } },
          },
          {
            // R7-O6: Themenseiten im Vorrat kommen sofort aus dem Gerät und werden im Hintergrund
            // aufgefrischt. Vorher wartete NetworkFirst im Funkloch mit Balken 1,3 s (R6-O3: 5 s)
            // auf das Netz. Nicht im Vorrat: ohne Cache-Treffer geht die Anfrage wie sonst ins Netz.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\.html$/.test(url.pathname),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "eeb-zusatz" },
          },
          {
            // Die Liste des Vorrats selbst bleibt netzzuerst: Sie sagt, was nachzuladen ist.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.endsWith("/offline-zusatz.json"),
            handler: "NetworkFirst",
            options: { cacheName: "eeb-zusatz", networkTimeoutSeconds: 1 }, // R6-O3: im Funkloch nach 1 s aus dem Gerät, nicht nach 5 s
          },
        ],
        // Das Haupt-Bundle (React, pdfmake, THW-OV-Verzeichnis …) ist ~3 MB und
        // damit größer als Workbox' 2-MiB-Standard. Es IST die App-Shell und muss
        // für den Offline-Start precacht werden – Limit entsprechend anheben.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // SPA nutzt Hash-Routing; index.html als Fallback für Navigationen.
        navigateFallback: "index.html",
        // .well-known (Universal-/App-Links), statische Extra-Seiten wie
        // datenschutz.html und Datei-Downloads (Beispiel-PDFs) NICHT auf die
        // App-Shell umbiegen — Klicks auf <a download> sind Navigations-Requests,
        // ohne Ausnahme würde der SW statt des PDFs die index.html ausliefern.
        navigateFallbackDenylist: [/^\/\.well-known\//, /\/[^/]+\.(?:html|json|txt|xml|pdf)$/],
        // Alte Precaches beim Versionswechsel entsorgen (kein Aggressiv-Cache).
        cleanupOutdatedCaches: true,
        // Der frisch installierte SW übernimmt sofort die Seite, aus der heraus
        // er installiert wurde. Ohne das bleibt der erste Besuch unkontrolliert:
        // Die App-Shell liegt zwar schon im Precache, aber die nachgeladenen
        // Bausteine (PDF, QR-Decoder, Landesvorlagen) holt die laufende Seite
        // weiter aus dem Netz — bricht die Verbindung vorher weg, scheitert der
        // erste PDF-Klick mit „error loading dynamically imported module",
        // obwohl die Datei im Cache liegt. Genau der Fall im Einsatz: einmal
        // aufrufen, dann ins Funkloch. Kein Widerspruch zu registerType
        // "prompt" — claim greift beim Aktivieren, und eine NEUE Version
        // aktiviert weiterhin erst auf Klick im Update-Banner.
        clientsClaim: true,
      },
    }),
  ],
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  build: {
    // Die Beispielbögen (examples/**/*.json) werden per Glob als URL eingebunden
    // und erst beim Anklicken geladen. Ohne diese Ausnahme würde Vite alle
    // Bögen unter 4 KB als data:-URL ins Haupt-Bundle inlinen — sie lägen dann
    // bei jedem App-Start im Speicher, statt nur bei Bedarf geladen zu werden.
    assetsInlineLimit: (datei) => (/examples\/.*\.json$/.test(datei) ? false : undefined),
  },
  // PORT kommt vom Claude-Code-Preview (autoPort); Fallback ist Vite-Standard 5173.
  server: { port: Number(process.env.PORT) || 5173 },
});
