import { describe, expect, it } from "vitest";
import { istNurAufAbruf, istZusatz, vorratAufteilen } from "./precache-aufteilung";
import { relativerPfad } from "../src/app/offline-vorrat";

describe("Offline-Vorrat in zwei Stufen (R3-O3)", () => {
  it("lässt Bogen, PDF, QR und die verlinkten Seiten im Kern", () => {
    for (const u of [
      "index.html",
      "anleitung.html",
      "vorlage.html",
      "datenschutz.html",
      "impressum.html",
      "assets/index-abc.js",
      "assets/pdf-abc.js",
      "assets/zxing_reader-abc.wasm",
      "assets/archivo-abc.woff2",
      "downloads/einheiten-erfassungsbogen-blanko.pdf",
      "manifest.webmanifest",
      "bilder/thw-logo.svg",
    ]) {
      expect(istZusatz(u), u).toBe(false);
    }
  });

  it("legt Beispielbögen und Themenseiten in die zweite Stufe", () => {
    for (const u of ["assets/grossbogen-verstaerkter-bergungszug-abc.json", "thw.html", "katastrophenschutz-bayern.html", "uebersicht.html"]) {
      expect(istZusatz(u), u).toBe(true);
    }
  });

  it("legt die WebP-Fotos der Seiten in die zweite Stufe, JPG/PNG und Logos nicht (R5-O4)", () => {
    for (const u of ["bilder/thw-gkw-radolfzell.webp", "screenshots/start-breit.webp", "screenshots/thw-erfassungsbogen.webp"]) {
      expect(istZusatz(u), u).toBe(true);
    }
    for (const u of ["bilder/thw-logo.svg", "bilder/handscanner/datalogic-belegung-deutschland.svg", "icons/icon-192.png"]) {
      expect(istZusatz(u), u).toBe(false);
    }
  });

  it("teilt das Manifest und nennt beide Umfänge", () => {
    const { kern, umfang } = vorratAufteilen([
      { url: "index.html", revision: "1", size: 10 },
      { url: "assets/x-1.json", revision: null, size: 5 },
      { url: "thw.html", revision: "2", size: 7 },
    ]);
    expect(kern.map((e) => e.url)).toEqual(["index.html"]);
    expect(umfang.kern).toEqual([{ url: "index.html", size: 10 }]);
    expect(umfang.zusatz.map((e) => e.url)).toEqual(["assets/x-1.json", "thw.html"]);
  });

  it("lädt die Bögen aller Ortsverbände nur auf Abruf, nicht vorab", () => {
    expect(istNurAufAbruf("assets/ov-stralsund-12-2-tz-b-abc123.json")).toBe(true);
    expect(istNurAufAbruf("assets/grossbogen-verstaerkter-bergungszug-abc.json")).toBe(false);
    // Ebenso die Bögen realer Wachen nach bos-fahrzeuge.info.
    expect(istNurAufAbruf("assets/wache-ff-zetel-of-neuenburg-AbC12.json")).toBe(true);
    // Der Worker der Sammel-PDF ebenso; ohne ihn rechnet die Seite selbst.
    expect(istNurAufAbruf("assets/pdf-sammel-worker-D5EEqS8G.js")).toBe(true);
    expect(istNurAufAbruf("assets/pdf-Bb_75UQ7.js")).toBe(false);
    // Texterkennung („Papierbogen einlesen"): SIMD-Kern, Worker und Sprachmodell
    // in der zweiten Stufe, der Kern ohne SIMD nur auf Abruf, das Fenster im Kern.
    expect(istZusatz("assets/tesseract-core-simd-lstm.wasm-CiDsZTsk.js")).toBe(true);
    expect(istZusatz("assets/worker.min-B9Bty8gg.js")).toBe(true);
    expect(istZusatz("assets/scan-sprache-kBK2Yk-s.js")).toBe(true);
    expect(istNurAufAbruf("assets/tesseract-core-lstm.wasm-C0FQbkn0.js")).toBe(true);
    expect(istNurAufAbruf("assets/tesseract-core-simd-lstm.wasm-CiDsZTsk.js")).toBe(false);
    expect(istZusatz("assets/scan-ui-5OQQAlGK.js")).toBe(false);
    // PDF als Eingabe: pdf.js und seine Bild-Entpacker ebenfalls in der zweiten Stufe.
    expect(istZusatz("assets/scan-pdfjs-DC5GhHpL.js")).toBe(true);
    expect(istZusatz("pdf/jbig2_nowasm_fallback.js")).toBe(true);
    expect(istZusatz("assets/pdf-BKUD-2vy.js")).toBe(false);
    expect(istZusatz("scan-ocr-worker.js")).toBe(false);
    const { kern, umfang } = vorratAufteilen([
      { url: "index.html", revision: "1", size: 10 },
      { url: "assets/ov-aachen-01-1-tz-ztr-tz-1.json", revision: null, size: 3 },
      { url: "assets/x-1.json", revision: null, size: 5 },
    ]);
    expect(kern.map((e) => e.url)).toEqual(["index.html"]);
    expect(umfang.zusatz.map((e) => e.url)).toEqual(["assets/x-1.json"]);
  });

  it("liest Cache-Adressen als Manifest-Pfade", () => {
    expect(relativerPfad("https://x.app/assets/a.js", "https://x.app/")).toBe("assets/a.js");
    expect(relativerPfad("https://x.app/index.html?__WB_REVISION__=abc", "https://x.app/index.html")).toBe("index.html");
  });
});
