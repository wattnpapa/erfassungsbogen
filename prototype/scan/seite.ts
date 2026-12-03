/**
 * Scan-Prototyp, Oberfläche: Bild laden → bild.ts → Vorschau und je Feld der
 * Bildausschnitt über einem Eingabefeld. Die Texterkennung (Tesseract, als
 * WebAssembly vom eigenen Ursprung) füllt auf Knopfdruck vor, was gedruckt ist.
 *
 * Das Bild lebt nur im Arbeitsspeicher dieser Seite: kein Upload, kein
 * localStorage, kein Cache.
 */
import {
  ausschnitt,
  bogenLesen,
  einzeilig,
  fuerTexterkennung,
  grauAusRgba,
  texterkennungFaktor,
  type Grau,
  type Tabelle,
  type TabellenArt,
  type Viereck,
  type Zelle,
} from "./bild";

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const status = $("status");
const ergebnis = $("ergebnis");
const felder = $("felder");
const json = $<HTMLTextAreaElement>("json");
const ocrKnopf = $<HTMLButtonElement>("ocr");
const drehKnopf = $<HTMLButtonElement>("drehen");

/** Längste Bildseite, mit der gerechnet wird — mehr bringt der Erkennung nichts und kostet nur Speicher. */
const MAX_KANTE = 4200;

const FARBE: Record<TabellenArt, string> = { personal: "#0a7", qualifikation: "#07c", freitext: "#a50", kopf: "#888" };
const TITEL: Record<TabellenArt, string> = {
  personal: "Personal",
  qualifikation: "Weitere Qualifikationen",
  freitext: "Sonstiges",
  kopf: "Kopf, Fahrzeuge, Sofortbedarf",
};

interface Feld {
  zelle: Zelle;
  eingabe: HTMLInputElement | HTMLTextAreaElement;
}
/** Tabelle → Zeilen → Felder (null = leere Zelle), für Texterkennung und Ausgabe. */
let stand: { bild: Grau; tabellen: { tabelle: Tabelle; zeilen: (Feld | null)[][] }[] } | null = null;

function melden(text: string, fehler = false): void {
  status.textContent = text;
  status.classList.toggle("fehler", fehler);
}

function grauAufCanvas(g: Grau, canvas = document.createElement("canvas")): HTMLCanvasElement {
  canvas.width = g.b;
  canvas.height = g.h;
  const ctx = canvas.getContext("2d")!;
  const daten = ctx.createImageData(g.b, g.h);
  for (let i = 0, j = 0; i < g.d.length; i++, j += 4) {
    daten.data[j] = daten.data[j + 1] = daten.data[j + 2] = g.d[i]!;
    daten.data[j + 3] = 255;
  }
  ctx.putImageData(daten, 0, 0);
  return canvas;
}

function vorschau(quelle: ImageBitmap | HTMLCanvasElement, v: Viereck, bild: Grau, tabellen: Tabelle[]): void {
  const foto = $<HTMLCanvasElement>("foto");
  foto.width = quelle.width;
  foto.height = quelle.height;
  const f = foto.getContext("2d")!;
  f.drawImage(quelle, 0, 0);
  f.strokeStyle = "#ff2d55";
  f.lineWidth = Math.max(4, quelle.width / 200);
  f.beginPath();
  v.forEach((p, i) => (i ? f.lineTo(p.x, p.y) : f.moveTo(p.x, p.y)));
  f.closePath();
  f.stroke();

  const g = grauAufCanvas(bild, $<HTMLCanvasElement>("gerade")).getContext("2d")!;
  for (const t of tabellen) {
    g.strokeStyle = FARBE[t.art];
    for (const z of t.zeilen.flat()) {
      g.lineWidth = z.leer ? 2 : 6;
      g.strokeRect(z.x + 4, z.y + 4, z.b - 8, z.h - 8);
    }
  }
}

/** Eingabefeld mit dem Bildausschnitt der Zelle darüber. */
function feldBauen(bild: Grau, z: Zelle, td: HTMLTableCellElement): Feld {
  td.append(grauAufCanvasBreit(bild, z));
  const eingabe = einzeilig(z, bild.b) ? document.createElement("input") : document.createElement("textarea");
  if (eingabe instanceof HTMLTextAreaElement) eingabe.rows = 2;
  eingabe.autocomplete = "off";
  eingabe.spellcheck = false;
  eingabe.addEventListener("input", () => {
    eingabe.classList.remove("unsicher");
    ausgeben();
  });
  td.append(eingabe);
  return { zelle: z, eingabe };
}

function felderBauen(bild: Grau, tabellen: Tabelle[]): void {
  felder.replaceChildren();
  stand = { bild, tabellen: [] };
  for (const t of tabellen) {
    // Gleichmäßige Tabellen: die erste Zeile ist der gedruckte Spaltenkopf.
    const kopfzeile = t.art === "kopf" ? null : t.zeilen[0]!;
    const zeilen = (kopfzeile ? t.zeilen.slice(1) : t.zeilen).filter((z) => z.some((c) => !c.leer));
    if (!zeilen.length) continue;

    const h2 = document.createElement("h2");
    h2.textContent = `${TITEL[t.art]} (${zeilen.length} ${zeilen.length === 1 ? "Zeile" : "Zeilen"} beschrieben)`;
    h2.style.borderLeft = `12px solid ${FARBE[t.art]}`;
    h2.style.paddingLeft = "8px";
    const tabelle = document.createElement("table");
    if (kopfzeile) {
      const tr = tabelle.insertRow();
      tr.insertCell().className = "nr";
      for (const c of kopfzeile) tr.insertCell().append(grauAufCanvasBreit(bild, c));
    }
    const eintrag: (Feld | null)[][] = [];
    zeilen.forEach((zeile, i) => {
      const tr = tabelle.insertRow();
      const nr = tr.insertCell();
      nr.className = "nr";
      nr.textContent = String(i + 1);
      eintrag.push(
        zeile.map((c) => {
          const td = tr.insertCell();
          if (c.leer) {
            td.className = "leer";
            return null;
          }
          return feldBauen(bild, c, td);
        }),
      );
    });
    stand.tabellen.push({ tabelle: t, zeilen: eintrag });

    if (t.art === "kopf") {
      // Der Kopf ist unregelmäßig und zum Abtippen lang — eingeklappt, bis er gebraucht wird.
      const d = document.createElement("details");
      const s = document.createElement("summary");
      s.textContent = h2.textContent;
      d.append(s, tabelle);
      felder.append(d);
    } else {
      felder.append(h2, tabelle);
    }
  }
  ausgeben();
}

/**
 * Bildausschnitt einer Zelle für die Anzeige — mit etwas Umgebung, denn
 * Handschrift hält sich nicht an Linien: Unterlängen ragen in die Zeile
 * darunter. Auf dem Bildschirm etwa so groß wie auf dem Papier.
 */
function grauAufCanvasBreit(bild: Grau, z: Zelle): HTMLCanvasElement {
  const c = grauAufCanvas(ausschnitt(bild, z, Math.round(bild.b * 0.006)));
  c.style.width = `${Math.round(c.width * (1000 / bild.b))}px`;
  return c;
}

function ausgeben(): void {
  if (!stand) return;
  const aus: Record<string, string[][]> = {};
  for (const { tabelle, zeilen } of stand.tabellen) {
    const name = tabelle.art;
    (aus[name] ??= []).push(...zeilen.map((z) => z.map((f) => f?.eingabe.value.trim() ?? "")));
  }
  json.value = JSON.stringify(aus, null, 2);
}

async function laden(blob: Blob): Promise<void> {
  ergebnis.hidden = true;
  melden("Bild wird gelesen …");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    melden("Diese Datei ist kein Bild, das der Browser öffnen kann (JPEG, PNG, WebP).", true);
    return;
  }
  const f = Math.min(1, MAX_KANTE / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * f);
  c.height = Math.round(bitmap.height * f);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  await auswerten(c);
}

/** Das zuletzt geladene Bild — für „Bild drehen". Nur im Arbeitsspeicher. */
let vorlage: HTMLCanvasElement | null = null;

async function auswerten(c: HTMLCanvasElement): Promise<void> {
  vorlage = c;
  drehKnopf.hidden = false;
  ergebnis.hidden = true;
  melden("Bogen wird gesucht …");
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const grau = grauAusRgba(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);

  // Einen Augenblick abgeben, damit die Meldung erscheint, bevor gerechnet wird.
  await new Promise((r) => setTimeout(r, 30));
  const start = performance.now();
  const erg = bogenLesen(grau);
  if (!erg) {
    melden("Kein Bogen gefunden: Im Bild sind keine Tabellenlinien zu erkennen. Näher heran, heller, weniger schräg?", true);
    return;
  }
  const { tabellen } = erg.raster;
  const zellen = tabellen.reduce((n, t) => n + t.zeilen.flat().length, 0);
  if (!zellen) {
    melden("Bogen gefunden, aber keine Felder: Die Linien sind zu unscharf oder zu stark verzerrt.", true);
    return;
  }
  vorschau(c, erg.viereck, erg.bild, tabellen);
  felderBauen(erg.bild, tabellen);
  ergebnis.hidden = false;
  const beschrieben = tabellen.reduce((n, t) => n + t.zeilen.flat().filter((z) => !z.leer).length, 0);
  melden(
    `${tabellen.length} ${tabellen.length === 1 ? "Tabelle" : "Tabellen"}, ${zellen} Felder, davon ${beschrieben} beschrieben ` +
      `(${Math.round(performance.now() - start)} ms).`,
  );
}

ocrKnopf.addEventListener("click", async () => {
  if (!stand) return;
  ocrKnopf.disabled = true;
  try {
    melden("Texterkennung wird geladen …");
    const { createWorker, PSM } = await import("tesseract.js");
    const basis = new URL("./tess/", location.href).href;
    const worker = await createWorker("deu", 1, {
      workerPath: basis + "worker.min.js",
      corePath: basis + "kern",
      langPath: basis + "sprache",
      workerBlobURL: false,
      cacheMethod: "none", // nichts im Browser ablegen
    });
    const alle = stand.tabellen.flatMap((t) => t.zeilen.flat()).filter((f): f is Feld => f !== null);
    const faktor = texterkennungFaktor(stand.bild.b);
    let nr = 0;
    for (const feld of alle) {
      melden(`Texterkennung: Feld ${++nr} von ${alle.length} …`);
      const z = feld.zelle;
      await worker.setParameters({
        tessedit_pageseg_mode: einzeilig(z, stand.bild.b) ? PSM.SINGLE_LINE : PSM.SINGLE_BLOCK,
      });
      // Weißer Rand ringsum: Tesseract liest Schrift, die am Bildrand klebt, schlecht.
      const roh = grauAufCanvas(fuerTexterkennung(ausschnitt(stand.bild, z, -4), faktor));
      const mitRand = document.createElement("canvas");
      mitRand.width = roh.width + 40;
      mitRand.height = roh.height + 40;
      const ctx = mitRand.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, mitRand.width, mitRand.height);
      ctx.drawImage(roh, 20, 20);
      const { data } = await worker.recognize(mitRand);
      feld.eingabe.value = data.text.trim().replace(/[ \t]+/g, " ");
      // Unter 80 % Zutrauen: markieren, damit ein Mensch genau hinsieht.
      feld.eingabe.classList.toggle("unsicher", data.confidence < 80);
    }
    await worker.terminate();
    ausgeben();
    const unsicher = alle.filter((f) => f.eingabe.classList.contains("unsicher")).length;
    melden(
      `Texterkennung fertig: ${alle.length} Felder gelesen` +
        (unsicher ? `, ${unsicher} davon unsicher (gelb) — bitte mit dem Bildausschnitt vergleichen.` : ".") +
        " Auch die übrigen Felder gegenlesen.",
    );
  } catch (e) {
    melden(`Texterkennung nicht verfügbar: ${e instanceof Error ? e.message : String(e)}`, true);
  } finally {
    ocrKnopf.disabled = false;
  }
});

drehKnopf.addEventListener("click", () => {
  if (!vorlage) return;
  const c = document.createElement("canvas");
  c.width = vorlage.height;
  c.height = vorlage.width;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(c.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(vorlage, 0, 0);
  void auswerten(c);
});

$<HTMLInputElement>("datei").addEventListener("change", (e) => {
  const datei = (e.target as HTMLInputElement).files?.[0];
  if (datei) void laden(datei);
});

// Nachgestellte Fotos aus „npm run testbilder", falls vorhanden.
const TESTBILDER: [string, string][] = [
  ["hand-foto-2.jpg", "Testbild: Vordruck, von Hand"],
  ["maschine-foto-1.jpg", "Testbild: maschinell ausgefüllt"],
  ["blanko-foto-1.jpg", "Testbild: Vordruck leer"],
];
for (const [datei, titel] of TESTBILDER) {
  const url = `./testbilder/${datei}`;
  void fetch(url, { method: "HEAD" }).then((r) => {
    if (!r.ok || !r.headers.get("content-type")?.startsWith("image/")) return;
    const knopf = document.createElement("button");
    knopf.textContent = titel;
    knopf.addEventListener("click", async () => laden(await (await fetch(url)).blob()));
    $("testbilder").append(knopf, " ");
  });
}
