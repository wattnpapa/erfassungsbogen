/**
 * Runde 19, Block Schnellerfassung und Karte: Verhalten (Texte, Zustände, Reihenfolge) und die Stilregeln in index.html.
 * Die Maße (y-Lage des ersten Felds, Kartenhöhe, Tippziele, Lücken) stammen aus Messungen im Produktionsbuild mit
 * Playwright (Chromium, Touch); jsdom rechnet kein Layout.
 */
import { readFileSync } from "node:fs";
import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { PersonalErfassung } from "@bos/eeb-format/model";
import { neuerBogen } from "./hilfen";
import { telefonTippen } from "./telefon-eingabe";
import { SchrittEinheit } from "./schritte/einheit";
import { TelefonFeld } from "./schritte/telefon-feld";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const html = readFileSync(`${process.cwd()}/index.html`, "utf8");
const abschnitt = (() => {
  const von = html.indexOf("/* ===== Runde 19 (Schnellerfassung und Karte) ===== */");
  expect(von).toBeGreaterThan(0);
  const bis = html.indexOf("/* ===== Ende Runde 19 (Schnellerfassung und Karte) ===== */", von);
  expect(bis).toBeGreaterThan(von);
  return html.slice(von, bis).replace(/\/\*[\s\S]*?\*\//g, "");
})();

describe("Schnellerfassung, Schritt Einheit (E3, E4, G11, M7, S2, O7)", () => {
  it("zeigt den Ort als erstes Feld und alles Übrige hinter einem Aufklapper", () => {
    const b = neuerBogen();
    render(<SchrittEinheit bogen={{ ...b, personalErfassung: PersonalErfassung.NUR_STAERKE }} aendern={() => {}} />);
    const karte = document.querySelector("section.schnell-einheit")!;
    expect(karte.querySelector("input")!.id).toBe("feld-einheit-name");
    const mehr = karte.querySelector<HTMLDetailsElement>("details.schnell-mehr")!;
    expect(mehr.open).toBe(false);
    expect(mehr.compareDocumentPosition(karte.querySelector("#feld-einheit-name")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it("bleibt auf einem frischen Bogen still und nennt den fehlenden Ort erst, wenn etwas eingetragen ist", () => {
    const b = neuerBogen();
    const { unmount } = render(<SchrittEinheit bogen={b} aendern={() => {}} />);
    expect(screen.queryByText(/Ort der Einheit .* fehlt/)).toBeNull();
    unmount();
    render(<SchrittEinheit bogen={{ ...b, einheit: { ...b.einheit, einheitsTyp: { freitext: "Bergungsgruppe" } } }} aendern={() => {}} />);
    expect(screen.getByText(/Ort der Einheit .* fehlt/)).toBeDefined();
  });
});

describe("Telefonfeld (E12) und Dauer (K11)", () => {
  function Feld() {
    const [w, setW] = useState<string | undefined>("");
    return <TelefonFeld aria-label="Telefon" wert={w} setzen={setW} />;
  }

  it("sammelt zeichenweise getippte Buchstaben zu einem Satz statt je Zeichen einen neuen zu schreiben", async () => {
    const nutzer = userEvent.setup();
    render(<Feld />);
    await nutzer.type(screen.getByLabelText("Telefon"), "12abc34");
    expect(document.body.textContent).toMatch(/Nur Ziffern übernommen \(„abc" entfernt\)\./);
  });

  it("meldet Entferntes nur, wenn etwas entfernt wurde", () => {
    expect(telefonTippen("", "0441", undefined).entfernt).toBeUndefined();
    expect(telefonTippen("", "04x", undefined).entfernt).toEqual(["x"]);
  });
});

describe("Stilregeln des Blocks in index.html", () => {
  it("legt die Kartenknöpfe in zwei Spalten mit mindestens 8 px Abstand", () => {
    expect(abschnitt).toMatch(/\.einheit-zeile \.vorlage-aktionen \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); gap: 8px; \}/);
  });

  it("stellt die Startseite am Telefon enger: Überschriften kleiner, Kacheln in voller Breite", () => {
    expect(abschnitt).toMatch(/\.start-titel \{ font-size: var\(--t-l\); margin: var\(--r-4\) 0 var\(--r-1\); \}/);
    expect(abschnitt).toMatch(/\.start-kacheln > button, \.start-kacheln > \.datei-knopf \{ flex-basis: 100%; \}/);
  });

});
