/**
 * Fußzeile — die Wege, die den Gerätespeicher unumkehrbar anfassen: „Alle Daten
 * löschen", „Sicherung einspielen" und „Geräteschlüssel neu erzeugen".
 *
 * Alle drei hängen an einer Zustimmung: einmal an einem Kontrollkästchen,
 * zweimal an einer Rückfrage. Geprüft wird darum nicht der Klick, sondern der
 * Speicher danach — und ausdrücklich auch, dass ohne Zustimmung nichts
 * passiert.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialogschicht } from "./dialoge";
import { Fusszeile, beispielboegenOeffnen } from "./fusszeile";
import { neuerBogen } from "./hilfen";
import { vorlageAnlegen, vorlagenLaden } from "./vorlagen";
import { sicherungErstellen } from "./sicherung";
import { geraeteSchluesselSicherstellen } from "./geraete-schluessel";
import { zuHex } from "@bos/eeb-format/signatur";
import { EinsatzArt, einsatzAnlegen, einsaetzeLaden, meldungHinzufuegen } from "@bos/meldekopf/einsaetze";

/**
 * Alle Wege starten am Ende die App neu. Das ist hier bewusst nicht geprüft:
 * `location.reload` lässt sich in jsdom nicht ersetzen, und der Neustart ist
 * nur die Aufräumhilfe für den laufenden React-Stand. Geprüft wird, was vor dem
 * Neustart passiert — der Speicher — und die Tests klicken den letzten Knopf
 * („Neu starten"/„Neu laden") darum nicht.
 */
function buehne() {
  render(
    <>
      <Fusszeile onBogenOeffnen={async () => true} />
      <Dialogschicht />
    </>,
  );
}

describe("Alle Daten löschen", () => {
  beforeEach(() => {
    localStorage.clear();
    vorlageAnlegen("Bergungsgruppe Standard", neuerBogen());
  });

  const loeschDialog = () =>
    document.querySelector<HTMLDialogElement>("dialog[aria-label='Alle lokalen Daten löschen']")!;

  it("löscht erst, wenn das Kästchen gesetzt ist — und dann wirklich", async () => {
    const nutzer = userEvent.setup();
    buehne();
    await nutzer.click(screen.getByRole("button", { name: "Alle Daten löschen" }));
    const dialog = loeschDialog();

    // Ohne Zustimmung ist der Knopf gesperrt: kein Weg zum Unfall.
    const loeschen = within(dialog).getByRole("button", { name: "Endgültig löschen" });
    expect(loeschen).toHaveProperty("disabled", true);
    expect(vorlagenLaden()).toHaveLength(1);

    await nutzer.click(within(dialog).getByLabelText(/Ja, alle lokalen Daten/));
    await nutzer.click(loeschen);

    expect(vorlagenLaden()).toHaveLength(0);
    expect(localStorage.length).toBe(0);
    // Die Bestätigung steht da — erst ihr Knopf startet die App neu.
    expect(await screen.findByRole("dialog", { name: "Alle lokalen Daten gelöscht" })).toBeDefined();
  });

  it("nennt den beiseitegelegten Sammlungstext mit Zahl (R9-D2)", async () => {
    const nutzer = userEvent.setup();
    localStorage.setItem(
      "eeb.unlesbar.v1",
      JSON.stringify({ am: Date.now(), sammlungen: [], meldungen: [], vorlagen: [], texte: [{ art: "sammlungen", text: '[{"id":"s1","name":"Hochwasser' }] }),
    );
    buehne();
    await nutzer.click(screen.getByRole("button", { name: "Alle Daten löschen" }));
    const text = loeschDialog().textContent!;
    expect(text).toMatch(/beiseitegelegte, nicht lesbare Daten.*1 Eintrag, \d+ Zeichen/);
    expect(text).toMatch(/Vorher Sicherung erstellen/);
  });

  it("lässt beim Schließen des Dialogs alles stehen", async () => {
    const nutzer = userEvent.setup();
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Alle Daten löschen" }));
    await nutzer.click(within(loeschDialog()).getByRole("button", { name: "Abbrechen" }));

    expect(vorlagenLaden()).toHaveLength(1);
  });
});

/**
 * Wie sicher liegt es hier, und wann gab es zuletzt eine Kopie? (Audit Runde 2,
 * R2-O6) — dauerhafter Speicher, letzte Sicherung, dezente Erinnerung.
 */
describe("Datensicherung: Speicherstatus und Erinnerung", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "storage");
  });

  function speicherVorspielen(dauerhaft: boolean) {
    const zustand = { dauerhaft };
    const persist = vi.fn(async () => {
      zustand.dauerhaft = true;
      return true;
    });
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: { persisted: async () => zustand.dauerhaft, persist },
    });
    return persist;
  }

  it("zeigt nicht dauerhaften Speicher an und bittet auf Knopfdruck darum", async () => {
    const persist = speicherVorspielen(false);
    const nutzer = userEvent.setup();
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Datensicherung" }));
    const dialog = document.querySelector<HTMLDialogElement>("dialog[aria-label='Datensicherung']")!;
    expect(await within(dialog).findByText(/Speicher ist nicht dauerhaft/)).toBeDefined();
    expect(within(dialog).getByText("Auf diesem Gerät wurde noch keine Sicherung erstellt.")).toBeDefined();

    await nutzer.click(within(dialog).getByRole("button", { name: "Dauerhaften Speicher anfragen" }));
    expect(persist).toHaveBeenCalled();
    expect(await within(dialog).findByText(/hält den Speicher dieser App dauerhaft vor/)).toBeDefined();
  });

  it("erinnert in der Fußzeile, wenn eine Sammlung mit Meldungen seit Tagen ungesichert ist", async () => {
    const s = einsatzAnlegen("Sturmflut", EinsatzArt.EINSATZ);
    meldungHinzufuegen(s.id, neuerBogen(), { quelle: "manuell" });
    localStorage.setItem("eeb.sicherung.zuletzt.v1", String(Date.now() - 5 * 86_400_000));
    buehne();

    expect(screen.getByText(/Letzte Sicherung vor 5 Tagen/)).toBeDefined();
    expect(screen.getByRole("button", { name: "Jetzt sichern…" })).toBeDefined();
  });

  it("schweigt ohne wertvolle Daten", () => {
    buehne();
    expect(screen.queryByRole("button", { name: "Jetzt sichern…" })).toBeNull();
  });
});

describe("Sicherung einspielen", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /** Sicherungsdatei aus einem Stand mit genau einer Vorlage. */
  function sicherungsdatei(): File {
    vorlageAnlegen("Aus der Sicherung", neuerBogen());
    const inhalt = sicherungErstellen();
    localStorage.clear();
    return new File([inhalt], "eeb-sicherung.json", { type: "application/json" });
  }

  const dateiFeld = () => document.querySelector<HTMLInputElement>('input[type="file"][accept*="json"]')!;

  it("ersetzt die Daten des Geräts, wenn die Rückfrage bejaht wird", async () => {
    const nutzer = userEvent.setup();
    const datei = sicherungsdatei();
    vorlageAnlegen("Vorher auf dem Gerät", neuerBogen());
    buehne();

    await nutzer.upload(dateiFeld(), datei);
    const dialog = await screen.findByRole("dialog", { name: "Sicherung einspielen?" });
    // Auf dem Gerät liegt eine Vorlage: ohne Haken kein Ersetzen (R4-D2).
    expect(within(dialog).getByRole("button", { name: "Einspielen und ersetzen" })).toHaveProperty("disabled", true);
    await nutzer.click(within(dialog).getByLabelText(/Ja, die Daten dieses Geräts/));
    await nutzer.click(within(dialog).getByRole("button", { name: "Einspielen und ersetzen" }));

    // Der eigene Stand ist weg, der Stand aus der Datei steht da.
    expect(await screen.findByRole("dialog", { name: "Sicherung eingespielt" })).toBeDefined();
    expect(vorlagenLaden().map((v) => v.name)).toEqual(["Aus der Sicherung"]);
  });

  it("lässt bei „Abbrechen“ den Stand des Geräts unberührt", async () => {
    const nutzer = userEvent.setup();
    const datei = sicherungsdatei();
    vorlageAnlegen("Vorher auf dem Gerät", neuerBogen());
    buehne();

    await nutzer.upload(dateiFeld(), datei);
    const dialog = await screen.findByRole("dialog", { name: "Sicherung einspielen?" });
    await nutzer.click(within(dialog).getByRole("button", { name: "Abbrechen" }));

    expect(vorlagenLaden().map((v) => v.name)).toEqual(["Vorher auf dem Gerät"]);
  });

  it("nennt laufende Sammlungen und den Datei-Inhalt, bietet die Sicherung vorher an und verlangt den Haken (R2-D3)", async () => {
    const nutzer = userEvent.setup();
    const datei = sicherungsdatei();
    const s = einsatzAnlegen("Heute Nacht Starkregen", EinsatzArt.EINSATZ);
    meldungHinzufuegen(s.id, neuerBogen(), { quelle: "manuell" });
    buehne();

    await nutzer.upload(dateiFeld(), datei);
    const dialog = await screen.findByRole("dialog", { name: "Sicherung einspielen?" });

    expect(within(dialog).getByText(/Sammlung „Heute Nacht Starkregen“ mit 1 Meldung/)).toBeDefined();
    expect(within(dialog).getByText(/In der Datei „eeb-sicherung.json“/)).toBeDefined();
    expect(within(dialog).getByText("1 Vorlage")).toBeDefined(); // aus der Datei
    expect(within(dialog).getByText(/Anders als „Einsatz importieren…“ in der Meldekopf-App wird nichts ergänzt/)).toBeDefined();
    expect(within(dialog).getByRole("button", { name: "Vorher Sicherung erstellen…" })).toBeDefined();

    const ersetzen = within(dialog).getByRole("button", { name: "Einspielen und ersetzen" });
    expect(ersetzen).toHaveProperty("disabled", true);
    await nutzer.click(within(dialog).getByLabelText(/Ja, die Daten dieses Geräts/));
    await nutzer.click(ersetzen);

    expect(await screen.findByRole("dialog", { name: "Sicherung eingespielt" })).toBeDefined();
    expect(einsaetzeLaden()).toHaveLength(0);
  });

  /**
   * Audit Runde 4, R4-D2: Leerer Arbeitsplatz, belegter Rückholplatz und
   * Absenderkarte — die Liste sagte „kein angefangener Bogen", verlangte
   * keinen Haken und löschte beides.
   */
  it("nennt Rückholplatz, Absenderkarte und Geräteschlüssel mit Kurzform und verlangt dann den Haken (R4-D2)", async () => {
    const nutzer = userEvent.setup();
    const datei = sicherungsdatei();
    const b = neuerBogen();
    b.einheit.hierarchie[0]!.name = "Crailsheim";
    localStorage.setItem("eeb.entwurf.ersetzt.v1", JSON.stringify({ gespeichert: Date.now(), bogen: b }));
    localStorage.setItem("eeb.absenderkarte.v1", JSON.stringify({ name: "Zugtrupp Albstadt" }));
    await geraeteSchluesselSicherstellen();
    buehne();

    await nutzer.upload(dateiFeld(), datei);
    const dialog = await screen.findByRole("dialog", { name: "Sicherung einspielen?" });
    expect(within(dialog).getByText(/der zuletzt geschlossene Bogen „THW Crailsheim“/)).toBeDefined();
    expect(within(dialog).getByText("die hinterlegte Absenderkarte")).toBeDefined();
    expect(within(dialog).getByText(/der Signatur-Geräteschlüssel \(Kurzform [0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}\)/)).toBeDefined();
    expect(within(dialog).getByRole("button", { name: "Einspielen und ersetzen" })).toHaveProperty("disabled", true);
  });

  /**
   * Audit Runde 9, R9-D2: Die Karte „Nicht lesbar“ verspricht „nichts gelöscht“ — das Einspielen vernichtete
   * den beiseitegelegten Text und den beschädigten Entwurf, ohne dass die Rückfrage sie nannte oder einen
   * Haken verlangte.
   */
  it("nennt Beiseitegelegtes mit Zahl, verlangt dafür einen eigenen Haken und bietet die Sicherung vorher an (R9-D2)", async () => {
    const nutzer = userEvent.setup();
    const datei = sicherungsdatei();
    localStorage.setItem(
      "eeb.unlesbar.v1",
      JSON.stringify({ am: Date.now(), sammlungen: [], meldungen: [], vorlagen: [], texte: [{ art: "sammlungen", text: '[{"id":"s1","name":"Hochwasser' }] }),
    );
    localStorage.setItem("eeb.entwurf.beschaedigt.v1", JSON.stringify({ text: "{", ursache: "abgeschnitten", am: Date.now() }));
    buehne();

    await nutzer.upload(dateiFeld(), datei);
    const dialog = await screen.findByRole("dialog", { name: "Sicherung einspielen?" });
    expect(dialog.textContent).toMatch(/beiseitegelegt: 1 nicht lesbarer Eintrag \(Sammlungen oder Vorlagen, \d+ Zeichen\) — ohne Sicherung weg/);
    expect(dialog.textContent).toMatch(/beiseitegelegt: ein beschädigter, nicht lesbarer Bogen \(Entwurf\) — ohne Sicherung weg/);
    expect(within(dialog).getByRole("button", { name: "Vorher Sicherung erstellen…" })).toBeDefined();
    const ersetzen = within(dialog).getByRole("button", { name: "Einspielen und ersetzen" });
    await nutzer.click(within(dialog).getByLabelText(/Ja, die Daten dieses Geräts/));
    // Der Haken fürs Gerät genügt nicht: Beiseitegelegtes verlangt seinen eigenen.
    expect(ersetzen).toHaveProperty("disabled", true);
    await nutzer.click(within(dialog).getByLabelText(/Beiseitegelegtes geht verloren/));
    expect(ersetzen).toHaveProperty("disabled", false);
  });

  it("erklärt eine abgeschnittene Sicherung ohne Programmtext und fragt gar nicht erst (R2-E5)", async () => {
    const nutzer = userEvent.setup();
    const inhalt = await sicherungsdatei().text();
    vorlageAnlegen("Vorher auf dem Gerät", neuerBogen());
    buehne();

    await nutzer.upload(dateiFeld(), new File([inhalt.slice(0, 40)], "eeb-sicherung.json", { type: "application/json" }));

    const meldung = await screen.findByText(/beschädigt oder unvollständig/);
    expect(meldung.getAttribute("role")).toBe("alert");
    expect(meldung.textContent).toMatch(/Daten auf diesem Gerät sind unverändert/);
    expect(meldung.textContent).not.toMatch(/JSON|Unexpected/);
    expect(screen.queryByRole("dialog", { name: "Sicherung einspielen?" })).toBeNull();
    expect(vorlagenLaden().map((v) => v.name)).toEqual(["Vorher auf dem Gerät"]);
  });
});

/**
 * Geräteschlüssel neu erzeugen (Maßnahme M3 im Informationssicherheitskonzept):
 * Der Weg hat keinen eigenen Dialog, sondern hängt an der Rückfrage. Geprüft
 * wird darum auch hier der Speicher — und vor allem, dass der neue Schlüssel
 * ein anderer ist als der alte. Ein Weg, der nur löscht und nichts Neues setzt,
 * fiele beim Klick nicht auf.
 */
describe("Geräteschlüssel neu erzeugen", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const schluessel = () => localStorage.getItem("eeb.geraeteschluessel.v1");

  it("ersetzt den Schlüssel, wenn die Rückfrage bejaht wird", async () => {
    const nutzer = userEvent.setup();
    const alt = zuHex(await geraeteSchluesselSicherstellen());
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Geräteschlüssel neu erzeugen" }));
    const dialog = await screen.findByRole("dialog", { name: "Geräteschlüssel neu erzeugen?" });
    await nutzer.click(within(dialog).getByRole("button", { name: "Neu erzeugen" }));

    // Die Bestätigung steht da — erst ihr Knopf lädt die App neu.
    expect(await screen.findByRole("dialog", { name: "Geräteschlüssel neu erzeugt" })).toBeDefined();
    expect(schluessel()).not.toBeNull();
    expect(schluessel()).not.toBe(alt);
  });

  // Audit Runde 7, R7-D6: wie bei „Alle Daten löschen" ein Weg zur Sicherung, und der Text passt zum Bestand.
  it("bietet bei vorhandenem Schlüssel „Vorher Sicherung erstellen…“ an und fragt danach erneut (R7-D6)", async () => {
    const nutzer = userEvent.setup();
    // jsdom kennt keine Blob-Adressen: der Download der Sicherungsdatei wird nachgebildet.
    const urlAlt = { c: URL.createObjectURL, r: URL.revokeObjectURL };
    const erzeugt: Blob[] = [];
    URL.createObjectURL = ((b: Blob) => (erzeugt.push(b), "blob:test")) as typeof URL.createObjectURL;
    URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
    const klick = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    try {
    const alt = zuHex(await geraeteSchluesselSicherstellen());
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Geräteschlüssel neu erzeugen" }));
    const dialog = await screen.findByRole("dialog", { name: "Geräteschlüssel neu erzeugen?" });
    expect(dialog.textContent).toContain("wird gelöscht und durch ein neues Paar ersetzt");
    // R18-D4: Die Folge steht vor der Erläuterung, damit die feste Knopfleiste sie nicht verdeckt.
    expect(dialog.textContent!.indexOf("Empfänger müssen die Kurzform danach neu abgleichen")).toBeLessThan(dialog.textContent!.indexOf("wird gelöscht und durch ein neues Paar ersetzt"));
    await nutzer.click(within(dialog).getByRole("button", { name: "Vorher Sicherung erstellen…" }));

    // Die Sicherung ist erzeugt; der Schlüssel steht noch, die Rückfrage kommt wieder.
    const wieder = await screen.findByRole("dialog", { name: "Geräteschlüssel neu erzeugen?" });
    expect(schluessel()).toBe(alt);
    expect(erzeugt).toHaveLength(1); // eine Sicherungsdatei, die den Schlüssel enthält
    expect(await erzeugt[0]!.text()).toContain(alt);
    await nutzer.click(within(wieder).getByRole("button", { name: "Abbrechen" }));
    expect(schluessel()).toBe(alt);
    } finally {
      URL.createObjectURL = urlAlt.c;
      URL.revokeObjectURL = urlAlt.r;
      klick.mockRestore();
    }
  });

  it("sagt ohne vorhandenen Schlüssel, dass nichts gelöscht wird, und bietet keine Sicherung an (R7-D6)", async () => {
    const nutzer = userEvent.setup();
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Geräteschlüssel neu erzeugen" }));
    // Ohne Schlüssel (R12-D3): neutraler Titel und Knopf, keine Warnung vor einem „alten" Schlüssel, kein Gefahrenknopf.
    const dialog = await screen.findByRole("dialog", { name: "Geräteschlüssel erzeugen?" });
    expect(dialog.textContent).toContain("noch kein Signaturschlüssel");
    expect(dialog.textContent).not.toContain("wird gelöscht");
    expect(dialog.textContent).not.toContain("alten öffentlichen Schlüssel");
    expect(dialog.textContent).not.toContain("Kurzform");
    expect(within(dialog).queryByRole("button", { name: "Vorher Sicherung erstellen…" })).toBeNull();
    expect(within(dialog).getByRole("button", { name: "Schlüssel jetzt erzeugen" }).className).not.toMatch(/gefahr/);
    await nutzer.click(within(dialog).getByRole("button", { name: "Abbrechen" }));
  });

  it("lässt bei „Abbrechen“ den bisherigen Schlüssel stehen", async () => {
    const nutzer = userEvent.setup();
    const alt = zuHex(await geraeteSchluesselSicherstellen());
    buehne();

    await nutzer.click(screen.getByRole("button", { name: "Geräteschlüssel neu erzeugen" }));
    const dialog = await screen.findByRole("dialog", { name: "Geräteschlüssel neu erzeugen?" });
    await nutzer.click(within(dialog).getByRole("button", { name: "Abbrechen" }));

    expect(schluessel()).toBe(alt);
  });
});

/**
 * „Link" in der Übungsbogen-Zeile: Ohne Share-Sheet (jsdom hat keins) geht der
 * Link in die Zwischenablage. Geprüft wird, dass dort wirklich ein App-Link mit
 * Nutzlast landet — nicht die Beispiel-JSON-URL, aus der er entsteht. Die
 * Zwischenablage stellt userEvent selbst, gelesen wird sie darum über ihre
 * eigene API.
 */
describe("Übungsbogen-Link kopieren", () => {
  it("legt den Bogen-Link in die Zwischenablage", async () => {
    const bogenJson = JSON.stringify({ ...neuerBogen(), uebung: true });
    const echtesFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(bogenJson, { headers: { "content-type": "application/json" } });
    const nutzer = userEvent.setup();
    try {
      buehne();
      // Geöffnet wird der Dialog von der Startseite aus (app.tsx); die
      // Fußzeile hat dafür keinen Link mehr.
      expect(screen.queryByRole("button", { name: "Übungsbögen" })).toBeNull();
      await act(async () => beispielboegenOeffnen());
      const dialog = await screen.findByRole("dialog", { name: "Übungsbögen" }, { timeout: 15000 });
      await nutzer.click(within(dialog).getByRole("button", { name: /^THW/ }));
      const knoepfe = await within(dialog).findAllByRole("button", { name: "Link" }, { timeout: 15000 });
      await nutzer.click(knoepfe[0]!);

      await screen.findByRole("button", { name: "Kopiert" }, { timeout: 15000 });
      const kopiert = await navigator.clipboard.readText();
      expect(kopiert.startsWith("https://erfassungsbogen.app/#")).toBe(true);
      expect(kopiert.length).toBeGreaterThan("https://erfassungsbogen.app/#".length + 20);
    } finally {
      globalThis.fetch = echtesFetch;
    }
  }, 20000);

  /**
   * Firefox lehnt das Kopieren ab, wenn zwischen Tippen und Kopieren zu viel
   * Zeit liegt, und gibt als Grund nur `undefined` (Rückmeldung 11/2026: „Link
   * konnte nicht erzeugt werden: undefined"). Dann steht der Link zum Markieren
   * im Hinweis.
   */
  it("zeigt den Link zum Markieren, wenn der Browser das Kopieren ablehnt", async () => {
    const bogenJson = JSON.stringify({ ...neuerBogen(), uebung: true });
    const echtesFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(bogenJson, { headers: { "content-type": "application/json" } });
    const nutzer = userEvent.setup();
    const schreiben = vi.spyOn(navigator.clipboard, "writeText").mockImplementation(() => Promise.reject(undefined));
    try {
      buehne();
      await act(async () => beispielboegenOeffnen());
      const dialog = await screen.findByRole("dialog", { name: "Übungsbögen" }, { timeout: 15000 });
      await nutzer.click(within(dialog).getByRole("button", { name: /^THW/ }));
      const knoepfe = await within(dialog).findAllByRole("button", { name: "Link" }, { timeout: 15000 });
      await nutzer.click(knoepfe[0]!);

      const hinweis = await screen.findByRole("dialog", { name: "Bogen-Link" }, { timeout: 15000 });
      const feld = within(hinweis).getByRole("textbox") as HTMLTextAreaElement;
      expect(feld.value.startsWith("https://erfassungsbogen.app/#")).toBe(true);
      expect(within(dialog).queryByText(/undefined/)).toBeNull();
    } finally {
      schreiben.mockRestore();
      globalThis.fetch = echtesFetch;
    }
  }, 20000);
});

/** Audit Runde 5, R5-D5: keine doppelte Verneinung in der Löschrückfrage. */
describe("Alle Daten löschen — Wortlaut (R5-D5)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("sagt „kein Export, kein Lageblatt und keine Weitergabe“, nicht „… oder keine“", async () => {
    const { EinsatzArt, einsatzAnlegen, meldungHinzufuegen, speicherhuelleSetzen } = await import("@bos/meldekopf/einsaetze");
    speicherhuelleSetzen(localStorage);
    const s = einsatzAnlegen("Hochwasser Donau", EinsatzArt.EINSATZ);
    meldungHinzufuegen(s.id, neuerBogen());
    const nutzer = userEvent.setup();
    buehne();
    await nutzer.click(screen.getByRole("button", { name: "Alle Daten löschen" }));
    const text = document.querySelector<HTMLDialogElement>("dialog[aria-label='Alle lokalen Daten löschen']")!.textContent!;
    expect(text).toContain("noch kein Export, kein Lageblatt und keine Weitergabe von:");
    expect(text).not.toMatch(/Lageblatt oder keine/);
  });
});

/** Wunsch aus der Erprobung (OV Chemnitz, 11/2026): ein aufrufbarer Änderungsverlauf. */
describe("Was ist neu", () => {
  it("zeigt zuerst den neuesten Monat mit Zusammenfassung und blättert monatsweise zurück", async () => {
    const nutzer = userEvent.setup();
    const { AENDERUNGEN, MONATE } = await import("./aenderungen");
    render(<Fusszeile onBogenOeffnen={async () => true} />);
    await nutzer.click(screen.getByRole("button", { name: "Was ist neu" }));
    const dialog = await screen.findByRole("dialog", { name: "Was ist neu" });
    const monat = () => dialog.querySelector(".aenderungen-monat")!.textContent;
    const tage = () => [...dialog.querySelectorAll(".aenderung h4")].map((h) => h.textContent);
    // Neuester Monat und Tag aus den Daten, nicht fest: sonst bricht der Test mit jedem neuen Monat im Verlauf.
    const [jahr, mm] = AENDERUNGEN[0]!.datum.split("-");
    const monatsname = (j: string, m: string) =>
      new Date(Number(j), Number(m) - 1, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
    expect(monat()).toBe(monatsname(jahr!, mm!));
    expect(dialog.querySelector(".aenderungen-kurz")!.textContent).toContain(MONATE[`${jahr}-${mm}`]!.slice(0, 30));
    expect(tage()[0]).toBe(AENDERUNGEN[0]!.datum.split("-").reverse().join("."));
    expect(tage().every((t) => t!.endsWith(`.${mm}.${jahr}`))).toBe(true);
    const neuer = within(dialog).getByRole("button", { name: "← Neuer" }) as HTMLButtonElement;
    expect(neuer.disabled).toBe(true);
    const aelter = within(dialog).getByRole("button", { name: "Älter →" }) as HTMLButtonElement;
    // Feste Stichprobe aus einem abgeschlossenen Monat.
    while (monat() !== "November 2026") await nutzer.click(aelter);
    expect(dialog.querySelector(".aenderungen-kurz")!.textContent).toContain("0 / 2 / 9 // 11");
    await nutzer.click(aelter);
    expect(monat()).toBe("Oktober 2026");
    // Bis zum ersten Monat blättern: dort ist „Älter“ gesperrt und der erste Tag steht da.
    while (!aelter.disabled) await nutzer.click(aelter);
    expect(monat()).toBe("Juli 2026");
    expect(tage()[tage().length - 1]).toBe("11.07.2026");
    expect(new Set(AENDERUNGEN.map((a) => a.datum.slice(0, 7))).size).toBe(Number(within(dialog).getByText(/^\d+ von \d+$/).textContent!.split(" von ")[1]));
  });

  it("ist auch in der schmalen Zeile des Assistenten über die Versionsnummer erreichbar", async () => {
    const nutzer = userEvent.setup();
    const { AENDERUNGEN } = await import("./aenderungen");
    render(<Fusszeile kompakt onBogenOeffnen={async () => true} />);
    await nutzer.click(screen.getByRole("button", { name: /Was ist neu/ }));
    expect((await screen.findByRole("dialog", { name: "Was ist neu" })).querySelectorAll("li").length).toBe(AENDERUNGEN.filter((a) => a.datum.startsWith(AENDERUNGEN[0]!.datum.slice(0, 7))).flatMap((a) => a.punkte).length);
  });
});

describe("AENDERUNGEN", () => {
  it("steht nach Datum absteigend, ohne doppelte Tage, und jeder Monat hat seine Zusammenfassung", async () => {
    const { AENDERUNGEN, MONATE } = await import("./aenderungen");
    const tage = AENDERUNGEN.map((a) => a.datum);
    expect(tage).toEqual([...tage].sort().reverse());
    expect(new Set(tage).size).toBe(tage.length);
    for (const t of tage) expect(t).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const monate = [...new Set(tage.map((t) => t.slice(0, 7)))];
    expect(Object.keys(MONATE).sort()).toEqual([...monate].sort());
    expect(tage[tage.length - 1]).toBe("2026-07-11"); // Verlauf seit der ersten Fassung
  });
});
