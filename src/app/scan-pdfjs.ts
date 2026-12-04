/**
 * pdf.js samt Rechenkern als ein nachgeladener Baustein mit eigenem Namen
 * (assets/scan-pdfjs-….js) — danach richten sich Offline-Vorrat und
 * Größenprüfung. Benutzt wird er nur von scan-pdf.ts.
 */

export { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
export * as kern from "pdfjs-dist/legacy/build/pdf.worker.mjs";
