/// <reference types="vite/client" />
/**
 * Papierbogen einlesen: Texterkennung für gedruckte Schrift (Tesseract als
 * WebAssembly), vollständig auf dem Gerät.
 *
 * Alle Teile kommen aus der App selbst: der Worker und der Rechenkern als
 * Dateien des Bundles, das Sprachmodell als Bytes von dieser Seite
 * (scan-sprache.ts, Begründung dort und in public/scan-ocr-worker.js). Nichts
 * wird im Browser abgelegt (`cacheMethod: "none"`), kein Bild verlässt den
 * Arbeitsspeicher.
 *
 * Handschrift liest Tesseract nicht brauchbar; dafür ist das Abtippen neben
 * dem Bildausschnitt da (scan-ui.tsx).
 */
import workerUrl from "tesseract.js/dist/worker.min.js?url";
import kernUrl from "tesseract.js-core/tesseract-core-lstm.wasm.js?url";
import kernSimdUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url";
import { fuerTexterkennung, texterkennungFaktor, type Grau } from "./scan-bild";

export interface Gelesen {
  text: string;
  /** Unter {@link SICHER_AB} Prozent Zutrauen soll ein Mensch genau hinsehen. */
  unsicher: boolean;
}

export interface Texterkennung {
  /** Ein Ausschnitt des entzerrten Bogens; `bildBreite` ist die Breite des ganzen Bogens (für die Vergrößerung). */
  lesen(zelle: Grau, bildBreite: number, einzeilig: boolean): Promise<Gelesen>;
  beenden(): void;
}

const SICHER_AB = 80;
/** So lange darf der Start höchstens dauern (Rechenkern auspacken, Sprachmodell laden). */
const START_FRIST_MS = 90_000;

/** Kleinstes WebAssembly-Modul mit einem SIMD-Befehl: Kann das Gerät die schnelle Fassung des Kerns? */
const SIMD_PROBE = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11,
]);

export function grauAufCanvas(g: Grau, canvas: HTMLCanvasElement = document.createElement("canvas")): HTMLCanvasElement {
  canvas.width = g.b;
  canvas.height = g.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const daten = ctx.createImageData(g.b, g.h);
  for (let i = 0, j = 0; i < g.d.length; i++, j += 4) {
    daten.data[j] = daten.data[j + 1] = daten.data[j + 2] = g.d[i]!;
    daten.data[j + 3] = 255;
  }
  ctx.putImageData(daten, 0, 0);
  return canvas;
}

export async function texterkennungStarten(): Promise<Texterkennung> {
  if (typeof Worker === "undefined" || typeof WebAssembly === "undefined") {
    throw new Error("Dieses Gerät kann die Texterkennung nicht ausführen.");
  }
  const [{ createWorker, PSM }, { sprachdaten }] = await Promise.all([import("tesseract.js"), import("./scan-sprache")]);
  const absolut = (u: string): string => new URL(u, document.baseURI).href;
  let simd = false;
  try {
    simd = WebAssembly.validate(SIMD_PROBE);
  } catch {
    // ohne SIMD weiter
  }

  // Tesseract gibt seinen Worker nicht heraus. Um ihm vor allen anderen
  // Nachrichten Sprachmodell und Adresse des eigentlichen Workers zu schicken
  // (public/scan-ocr-worker.js), wird der Konstruktor für die Dauer des (synchronen) Starts
  // umwickelt und gleich wieder zurückgestellt.
  const bytes = sprachdaten();
  const Echt = window.Worker;
  let arbeiter: Worker | undefined;
  window.Worker = class extends Echt {
    constructor(adresse: string | URL, optionen?: WorkerOptions) {
      super(adresse, optionen);
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      arbeiter = this;
      // Sofort, noch vor Tesseracts erster Nachricht: Die schickt es gleich nach dem Erzeugen.
      this.postMessage({ eebStart: { worker: absolut(workerUrl), sprache: bytes.buffer } }, [bytes.buffer]);
    }
  };
  let start: ReturnType<typeof createWorker>;
  try {
    start = createWorker("deu", 1, {
      workerPath: absolut("scan-ocr-worker.js"),
      corePath: absolut(simd ? kernSimdUrl : kernUrl),
      // Wird nie abgerufen: Der Rahmen-Worker beantwortet die Frage nach dem Sprachmodell selbst.
      langPath: absolut("."),
      workerBlobURL: false,
      cacheMethod: "none",
    });
  } finally {
    window.Worker = Echt;
  }
  const gestartet = arbeiter;
  if (!gestartet) throw new Error("Die Texterkennung ließ sich nicht starten.");

  let frist: ReturnType<typeof setTimeout> | undefined;
  const abbruch = new Promise<never>((_, nein) => {
    gestartet.addEventListener("error", () => nein(new Error("Die Texterkennung ließ sich nicht laden.")));
    frist = setTimeout(() => nein(new Error("Die Texterkennung hat nicht rechtzeitig geantwortet.")), START_FRIST_MS);
  });
  let worker: Awaited<typeof start>;
  try {
    worker = await Promise.race([start, abbruch]);
  } catch (e) {
    gestartet.terminate();
    throw e;
  } finally {
    clearTimeout(frist);
  }

  let modus: boolean | undefined;
  return {
    async lesen(zelle, bildBreite, einzeilig) {
      if (modus !== einzeilig) {
        await worker.setParameters({ tessedit_pageseg_mode: einzeilig ? PSM.SINGLE_LINE : PSM.SINGLE_BLOCK });
        modus = einzeilig;
      }
      const roh = grauAufCanvas(fuerTexterkennung(zelle, texterkennungFaktor(bildBreite)));
      // Weißer Rand ringsum: Tesseract liest Schrift, die am Bildrand klebt, schlecht.
      const mitRand = document.createElement("canvas");
      mitRand.width = roh.width + 40;
      mitRand.height = roh.height + 40;
      const ctx = mitRand.getContext("2d");
      if (!ctx) throw new Error("Dieses Gerät kann die Bildausschnitte nicht aufbereiten.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, mitRand.width, mitRand.height);
      ctx.drawImage(roh, 20, 20);
      const { data } = await worker.recognize(mitRand);
      return { text: data.text.trim().replace(/[ \t]+/g, " "), unsicher: data.confidence < SICHER_AB };
    },
    beenden() {
      void worker.terminate();
    },
  };
}
