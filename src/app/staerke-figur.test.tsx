/** @vitest-environment jsdom */
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OrganisationsTyp } from "@bos/eeb-format/model";
import { kontrast, orgAkzentPalette } from "./org-farben";
import { StaerkeFigur } from "./staerke-figur";

afterEach(cleanup);
const css = readFileSync("index.html", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const buehne = css.slice(css.indexOf("--buehne-licht:"));

describe("Stärke-Figur", () => {
  it("behält die Schreibweise des Meldewegs und wird als Ganzes vorgelesen", () => {
    render(<StaerkeFigur s={{ fuehrer: 12, unterfuehrer: 34, mannschaft: 156, gesamt: 202 }} />);
    const figur = screen.getByRole("img", { name: /^Stärke: / });
    expect(figur.textContent).toBe("12 / 34 / 156 // 202");
    // Die Ziffernzahl steuert den Schriftgrad, damit große Einheiten nicht aus dem Bild laufen.
    expect(figur.style.getPropertyValue("--ziffern")).toBe("10");
  });
});

describe("Bühne", () => {
  it("Weiß trägt auf der hellsten Stelle des Lichts und auf dem Grund, bei jeder Organisation", () => {
    for (const org of Object.values(OrganisationsTyp).filter((v): v is OrganisationsTyp => typeof v === "number")) {
      const p = orgAkzentPalette(org);
      expect(kontrast("#ffffff", p.hell), `Licht, Organisation ${org}`).toBeGreaterThanOrEqual(4.5);
      expect(kontrast("#ffffff", p.akzent), `Grund, Organisation ${org}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("lässt Marken mit eigenem Grund ihre Schriftfarbe (Übungsmarke war weiß auf hellgelb)", () => {
    const rollen = /\.buehne > \* \{([^}]*)\}/.exec(buehne)![1]!;
    expect(rollen).not.toMatch(/--warn-text:/);
    expect(buehne).toMatch(/\.buehne :is\([^)]*\.hinweis[^)]*\.warnung-text[^)]*\) \{ color: var\(--buehne-text\)/);
  });

  it("färbt Knöpfe auch in der iOS- und Android-Fassung aus der Bühne", () => {
    const vor = ":is(.platform-ios, .platform-android) .buehne button";
    expect(buehne).toContain(`${vor}:not(:disabled) { background-color: transparent; color: var(--buehne-text);`);
    expect(buehne).toContain(`${vor}.primaer:not(:disabled) { background-color: var(--buehne-knopf); color: var(--buehne-knopf-text);`);
  });

  it("ist in Feld und Nacht flach: kein Verlauf, kein Glas", () => {
    for (const modus of ["feld-modus", "nacht-modus"]) {
      const block = new RegExp(`\\.${modus} \\{([^}]*)\\}`).exec(buehne)![1]!;
      expect(block).toMatch(/--buehne-bild: none/);
      expect(block).toMatch(/--glas-filter: none/);
      expect(block).toMatch(/--glas-leiste: var\(--flaeche\)/);
    }
  });
});
