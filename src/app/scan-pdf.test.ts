import { describe, expect, it } from "vitest";
import { istPdf, MAX_PDF_SEITEN, seitenAuswahl } from "./scan-pdf";

describe("PDF als Eingabe für „Papierbogen einlesen“", () => {
  it("erkennt eine PDF am Dateityp, ohne Dateityp an der Endung", () => {
    expect(istPdf({ type: "application/pdf", name: "scan" })).toBe(true);
    expect(istPdf({ type: "", name: "Scan_0001.PDF" })).toBe(true);
    expect(istPdf({ type: "application/octet-stream", name: "bogen.pdf" })).toBe(true);
    expect(istPdf({ type: "image/jpeg", name: "foto.pdf.jpg" })).toBe(false);
    expect(istPdf({ type: "image/png", name: "bogen.pdf" })).toBe(false);
    expect(istPdf({ type: "", name: "bogen.png" })).toBe(false);
  });

  it("liest einzelne Seiten, Bereiche und Aufzählungen in der genannten Reihenfolge", () => {
    expect(seitenAuswahl("3", 185)).toEqual([3]);
    expect(seitenAuswahl("12-13", 185)).toEqual([12, 13]);
    expect(seitenAuswahl(" 20, 41 – 43 ", 185)).toEqual([20, 41, 42, 43]);
    expect(seitenAuswahl("5;4 5", 185)).toEqual([5, 4]);
    expect(seitenAuswahl("1–8", 9)).toHaveLength(MAX_PDF_SEITEN);
  });

  it("sagt, was an einer Angabe nicht stimmt, statt etwas zu raten", () => {
    expect(seitenAuswahl("", 185)).toMatch(/Seiten angeben/);
    expect(seitenAuswahl("erste", 185)).toMatch(/keine Seitenangabe/);
    expect(seitenAuswahl("0-3", 185)).toMatch(/1 bis 185/);
    expect(seitenAuswahl("184-186", 185)).toMatch(/1 bis 185/);
    expect(seitenAuswahl("7-5", 185)).toMatch(/1 bis 185/);
    expect(seitenAuswahl("1-20", 185)).toMatch(/höchstens 8 Seiten/);
    expect(seitenAuswahl("1-4, 10-14", 185)).toMatch(/höchstens 8 Seiten/);
  });
});
