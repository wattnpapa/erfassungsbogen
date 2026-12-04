/**
 * Inhalt des Fensters „Papierbogen einlesen" (Rahmen: scan-fenster.tsx).
 *
 * Ablauf: Foto, Scan oder PDF wählen (auch mehrere Seiten) → scan-bild.ts findet
 * den Bogen, richtet ihn gerade und zerlegt ihn in Felder → jedes beschriebene
 * Feld erscheint als Bildausschnitt über einem Eingabefeld. Gedruckte Schrift
 * liest die Texterkennung vor (scan-texterkennung.ts), Handschrift tippt der
 * Mensch ab. Nichts wird ungeprüft übernommen: Der Bogen entsteht erst mit
 * „In Bogen übernehmen" (scan-bogen.ts).
 *
 * Die Bilder leben nur im Arbeitsspeicher dieses Fensters: kein Upload, kein
 * localStorage, kein Cache. Mit dem Schließen sind sie weg.
 */
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { OrganisationsTyp } from "@bos/eeb-format/model";
import { frageJaNein } from "./dialoge";
import { ORG_OPTIONEN } from "./hilfen";
import { ausschnitt, bogenLesen, einzeilig, gedreht, grauAusRgba, zellBild, type Grau, type Raster, type Zelle } from "./scan-bild";
import { ScanFehler, bogenAusScan, type ScanEingaben, type ScanImport } from "./scan-bogen";
import { kopfZuordnen, seitenStruktur, type KopfFeld, type KopfZelle, type ScanZelle, type SeitenStruktur } from "./scan-felder";
import { istPdf, MAX_PDF_DATEI, MAX_PDF_SEITEN, pdfOeffnen, seitenAuswahl, type PdfDatei } from "./scan-pdf";
import { grauAufCanvas, texterkennungStarten, type Gelesen, type Texterkennung } from "./scan-texterkennung";

/** Längste Bildseite, mit der gerechnet wird — mehr bringt der Erkennung nichts und kostet nur Speicher. */
const MAX_KANTE = 4200;
/** Größere Dateien sind kein Foto und kein Scan einer Seite mehr; sie werden gar nicht erst geöffnet. */
const MAX_BILD_DATEI = 40 * 1024 * 1024;

type Schrift = "hand" | "druck";

interface Seite {
  id: number;
  name: string;
  /** Das Foto in Graustufen — für „Drehen". */
  foto: Grau;
  /** Der gerade gerichtete Bogen; fehlt, wenn im Foto keiner zu finden war. */
  bild?: Grau;
  raster?: Raster;
  struktur?: SeitenStruktur;
  fehler?: string;
}

interface Wert {
  text: string;
  unsicher?: boolean;
}

const zellSchluessel = (z: ScanZelle): string => `z:${z.seite}:${z.zelle.x}:${z.zelle.y}`;
const kopfSchluessel = (f: KopfFeld): string => `k:${f.seite}:${f.art}:${f.index}`;

function auswerten(id: number, name: string, foto: Grau): Seite {
  const erg = bogenLesen(foto);
  if (!erg) {
    return { id, name, foto, fehler: "Kein Bogen gefunden: Im Bild sind keine Tabellenlinien zu erkennen. Näher heran, heller, weniger schräg?" };
  }
  const struktur = seitenStruktur(id, erg.raster);
  const beschrieben = struktur.personal.length + struktur.qualifikationen.length + struktur.sonstiges.length + struktur.kopf.filter((k) => !k.zelle.leer).length;
  if (!beschrieben) {
    return { id, name, foto, fehler: "Bogen gefunden, aber keine Felder: Die Linien sind zu unscharf oder zu stark verzerrt. Steht das Bild auf der Seite? Dann drehen." };
  }
  return { id, name, foto, bild: erg.bild, raster: erg.raster, struktur };
}

async function fotoLaden(datei: Blob): Promise<Grau> {
  if (datei.size > MAX_BILD_DATEI) throw new Error("Datei zu groß");
  const bitmap = await createImageBitmap(datei, { imageOrientation: "from-image" });
  try {
    const f = Math.min(1, MAX_KANTE / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bitmap.width * f);
    c.height = Math.round(bitmap.height * f);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("kein Canvas");
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    return grauAusRgba(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  } finally {
    bitmap.close();
  }
}

/** Einen Augenblick abgeben, damit die Meldung erscheint, bevor gerechnet wird. */
const atemzug = (): Promise<void> => new Promise((r) => setTimeout(r, 30));

/** Bildausschnitt einer Zelle, mit etwas Umgebung: Handschrift hält sich nicht an Linien. Etwa so groß wie auf dem Papier. */
function Ausschnitt({ bild, zelle }: { bild: Grau; zelle: Zelle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    grauAufCanvas(ausschnitt(bild, zelle, Math.round(bild.b * 0.006)), c);
    c.style.width = `${Math.round(c.width * (1000 / bild.b))}px`;
  }, [bild, zelle]);
  return <canvas ref={ref} className="scan-ausschnitt" role="img" aria-label="Bildausschnitt vom Papier" />;
}

/** Der gerade gerichtete Bogen mit den gefundenen Feldern — zur Kontrolle, ob richtig erkannt wurde. */
function Vorschau({ bild, raster }: { bild: Grau; raster: Raster }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = grauAufCanvas(bild, c).getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#0a7a5c";
    for (const z of raster.tabellen.flatMap((t) => t.zeilen.flat())) {
      if (z.leer) continue;
      ctx.lineWidth = Math.max(3, bild.b / 400);
      ctx.strokeRect(z.x + 3, z.y + 3, z.b - 6, z.h - 6);
    }
  }, [bild, raster]);
  return <canvas ref={ref} className="scan-vorschau" role="img" aria-label="Gerade gerichteter Bogen, beschriebene Felder umrandet" />;
}

export function ScanInhalt({ organisation, onUebernehmen }: {
  /** Vorbelegung der Organisation (die zuletzt benutzte). */
  organisation?: OrganisationsTyp;
  /** Der Bogen ist fertig; `false` zurück heißt: Der Mensch hat abgebrochen, das Fenster bleibt offen. */
  onUebernehmen: (ergebnis: ScanImport) => Promise<boolean> | boolean;
}) {
  const [org, setOrg] = useState<OrganisationsTyp>(organisation ?? OrganisationsTyp.THW);
  const [schrift, setSchrift] = useState<Schrift>("hand");
  const [seiten, setSeiten] = useState<Seite[]>([]);
  const [werte, setWerte] = useState<Record<string, Wert>>({});
  /** undefined: noch nicht zugeordnet; null: Texterkennung nicht verfügbar. */
  const [kopf, setKopf] = useState<KopfFeld[] | null | undefined>(undefined);
  const [arbeit, setArbeit] = useState("");
  const [fehler, setFehler] = useState("");
  const [hinweis, setHinweis] = useState("");
  /** Eine PDF mit mehr Seiten, als auf einmal eingelesen werden: wartet auf die Seitenangabe. */
  const [pdfWahl, setPdfWahl] = useState<{ name: string; pdf: PdfDatei } | null>(null);
  const [pdfSeiten, setPdfSeiten] = useState("");
  const [pdfFehler, setPdfFehler] = useState("");
  const pdfOffen = useRef<PdfDatei | null>(null);
  useEffect(() => () => pdfOffen.current?.schliessen(), []);

  const naechsteId = useRef(1);
  const lauf = useRef(0);
  const werteRef = useRef(werte);
  const gelesen = useRef(new Map<string, Gelesen>());
  const ocr = useRef<Promise<Texterkennung> | null>(null);

  useEffect(
    () => () => {
      lauf.current = -1;
      void ocr.current?.then((t) => t.beenden()).catch(() => undefined);
    },
    [],
  );

  function setze(schluessel: string, wert: Wert): void {
    werteRef.current = { ...werteRef.current, [schluessel]: wert };
    setWerte(werteRef.current);
  }

  /**
   * Texterkennung über die Seiten: immer die Kopffelder (ihre gedruckten
   * Beschriftungen sagen, welches Feld was ist), bei Druckschrift auch alle
   * übrigen. Schon Eingetragenes bleibt unberührt.
   */
  async function lesen(liste: Seite[], art: Schrift): Promise<void> {
    const dieser = ++lauf.current;
    const aktuell = (): boolean => lauf.current === dieser;
    const gut = liste.filter((s) => s.bild && s.struktur);
    if (!gut.length) {
      setArbeit("");
      setKopf(undefined);
      return;
    }
    setFehler("");
    setArbeit("Texterkennung wird geladen …");
    try {
      ocr.current ??= texterkennungStarten();
      let t: Texterkennung;
      try {
        t = await ocr.current;
      } catch (e) {
        ocr.current = null;
        throw e;
      }
      const zelleLesen = async (s: Seite, z: Zelle, schluessel: string): Promise<Gelesen> => {
        const schon = gelesen.current.get(schluessel);
        if (schon) return schon;
        const erg = await t.lesen(zellBild(s.bild!, z), s.bild!.b, einzeilig(z, s.bild!.b));
        gelesen.current.set(schluessel, erg);
        return erg;
      };

      const kopfzellen: KopfZelle[] = [];
      const zuLesen = gut.flatMap((s) => s.struktur!.kopf.filter((k) => !k.zelle.leer).map((k) => ({ s, k })));
      let nr = 0;
      for (const { s, k } of zuLesen) {
        if (!aktuell()) return;
        setArbeit(`Kopf des Bogens wird gelesen: Feld ${++nr} von ${zuLesen.length} …`);
        const erg = await zelleLesen(s, k.zelle, zellSchluessel(k));
        kopfzellen.push({ ...k, text: erg.text });
      }
      if (!aktuell()) return;
      for (const s of gut) kopfzellen.push(...s.struktur!.kopf.filter((k) => k.zelle.leer));
      const felder = kopfZuordnen(kopfzellen);
      setKopf(felder);
      if (art === "hand") return;

      for (const f of felder) {
        const schluessel = kopfSchluessel(f);
        if (werteRef.current[schluessel]?.text) continue;
        setze(schluessel, { text: f.vorschlag, unsicher: gelesen.current.get(zellSchluessel(f))?.unsicher });
      }
      const rest = gut.flatMap((s) => {
        const st = s.struktur!;
        const zellen: (ScanZelle | null)[] = [
          ...st.personal.flatMap((p) => [p.funktion, p.rolle, p.name, p.erreichbarkeit]),
          ...st.qualifikationen.flatMap((q) => [q.name, q.qualifikation]),
          ...st.sonstiges,
        ];
        return zellen.filter((z): z is ScanZelle => z !== null).map((z) => ({ s, z }));
      });
      nr = 0;
      for (const { s, z } of rest) {
        if (!aktuell()) return;
        const schluessel = zellSchluessel(z);
        nr++;
        if (werteRef.current[schluessel]?.text) continue;
        setArbeit(`Gedruckte Schrift wird gelesen: Feld ${nr} von ${rest.length} …`);
        const erg = await zelleLesen(s, z.zelle, schluessel);
        if (!aktuell()) return;
        if (!werteRef.current[schluessel]?.text) setze(schluessel, { text: erg.text.replace(/\s*\n\s*/g, " "), unsicher: erg.unsicher });
      }
      if (aktuell()) setHinweis("Gedruckte Schrift gelesen. Bitte jedes Feld mit dem Bildausschnitt vergleichen, markierte Felder zuerst.");
    } catch {
      if (!aktuell()) return;
      setKopf((k) => k ?? null);
      setFehler(
        "Die Texterkennung steht auf diesem Gerät nicht zur Verfügung. Personal, Qualifikationen und Sonstiges lassen sich trotzdem abtippen; den Kopf des Bogens bitte anschließend im Bogen eintragen.",
      );
    } finally {
      if (aktuell()) setArbeit("");
    }
  }

  async function dateienGewaehlt(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const dateien = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!dateien.length) return;
    lauf.current++;
    setFehler("");
    setHinweis("");
    const neu: Seite[] = [];
    const nichtLesbar: string[] = [];
    const meldungen: string[] = [];
    for (const datei of dateien) {
      setArbeit(`„${datei.name}“ wird gelesen …`);
      await atemzug();
      if (istPdf(datei)) {
        let pdf: PdfDatei | undefined;
        try {
          if (datei.size > MAX_PDF_DATEI) throw new Error("Datei zu groß");
          pdf = await pdfOeffnen(await datei.arrayBuffer());
          if (pdf.seiten > MAX_PDF_SEITEN) {
            if (pdfOffen.current) {
              meldungen.push(`„${datei.name}“ hat ${pdf.seiten} Seiten und kommt nach der anderen PDF an die Reihe: bitte danach noch einmal wählen.`);
            } else {
              pdfOffen.current = pdf;
              setPdfWahl({ name: datei.name, pdf });
              setPdfSeiten("");
              setPdfFehler("");
              pdf = undefined;
            }
            continue;
          }
          neu.push(...(await pdfSeitenLesen(pdf, datei.name, Array.from({ length: pdf.seiten }, (_, i) => i + 1))));
        } catch {
          meldungen.push(
            `„${datei.name}“ lässt sich nicht als PDF öffnen: beschädigt, mit Kennwort geschützt oder größer als 150 MB. Dann die Seiten des Bogens einzeln als Bild speichern oder fotografieren.`,
          );
        } finally {
          pdf?.schliessen();
        }
        continue;
      }
      try {
        const foto = await fotoLaden(datei);
        setArbeit(`„${datei.name}“: Bogen wird gesucht …`);
        await atemzug();
        neu.push(auswerten(naechsteId.current++, datei.name, foto));
      } catch {
        nichtLesbar.push(datei.name);
      }
    }
    if (nichtLesbar.length) {
      meldungen.push(
        `${nichtLesbar.map((n) => `„${n}“`).join(", ")}: kein Bild, das dieses Gerät öffnen kann. Bitte ein Foto oder einen Scan als JPEG oder PNG mit höchstens 40 MB wählen, oder eine PDF.`,
      );
    }
    if (meldungen.length) setFehler(meldungen.join(" "));
    const alle = [...seiten, ...neu];
    setSeiten(alle);
    void lesen(alle, schrift);
  }

  /** Rechnet die genannten Seiten einer PDF zu Bildern und sucht darin den Bogen. */
  async function pdfSeitenLesen(pdf: PdfDatei, name: string, nummern: number[]): Promise<Seite[]> {
    const neu: Seite[] = [];
    for (const nr of nummern) {
      const titel = pdf.seiten > 1 ? `${name}, Seite ${nr}` : name;
      setArbeit(`„${titel}“ wird gelesen …`);
      await atemzug();
      const foto = await pdf.seite(nr);
      setArbeit(`„${titel}“: Bogen wird gesucht …`);
      await atemzug();
      neu.push(auswerten(naechsteId.current++, titel, foto));
    }
    return neu;
  }

  function pdfWahlSchliessen(): void {
    pdfOffen.current?.schliessen();
    pdfOffen.current = null;
    setPdfWahl(null);
    setPdfFehler("");
  }

  async function pdfWahlEinlesen(): Promise<void> {
    if (!pdfWahl) return;
    const nummern = seitenAuswahl(pdfSeiten, pdfWahl.pdf.seiten);
    if (typeof nummern === "string") {
      setPdfFehler(nummern);
      return;
    }
    lauf.current++;
    setPdfFehler("");
    setFehler("");
    setHinweis("");
    let neu: Seite[] = [];
    try {
      neu = await pdfSeitenLesen(pdfWahl.pdf, pdfWahl.name, nummern);
    } catch {
      setFehler(`Die Seiten aus „${pdfWahl.name}“ ließen sich nicht lesen. Dann die Seiten des Bogens einzeln als Bild speichern oder fotografieren.`);
    }
    pdfWahlSchliessen();
    const alle = [...seiten, ...neu];
    setSeiten(alle);
    void lesen(alle, schrift);
  }

  function drehen(s: Seite): void {
    lauf.current++;
    setArbeit(`„${s.name}“ wird gedreht …`);
    void atemzug().then(() => {
      // Neue Nummer: Felder und Eingaben der alten Lage gelten nicht mehr.
      const neu = auswerten(naechsteId.current++, s.name, gedreht(s.foto));
      const alle = seiten.map((x) => (x.id === s.id ? neu : x));
      setSeiten(alle);
      void lesen(alle, schrift);
    });
  }

  function entfernen(s: Seite): void {
    const alle = seiten.filter((x) => x.id !== s.id);
    setSeiten(alle);
    void lesen(alle, schrift);
  }

  function schriftWaehlen(art: Schrift): void {
    setSchrift(art);
    setHinweis("");
    if (seiten.length) void lesen(seiten, art);
  }

  const gut = seiten.filter((s) => s.bild && s.struktur);
  const bildVon = new Map(gut.map((s) => [s.id, s.bild!]));
  const text = (schluessel: string): string => werte[schluessel]?.text ?? "";
  const zellText = (z: ScanZelle | null): string => (z ? text(zellSchluessel(z)) : "");

  function eingaben(): ScanEingaben {
    const k = kopf ?? [];
    const wert = (art: KopfFeld["art"], index = 0): string =>
      k.filter((f) => f.art === art && f.index === index).map((f) => text(kopfSchluessel(f))).join(" ");
    const anzahl = (arten: KopfFeld["art"][]): number => k.filter((f) => arten.includes(f.art)).reduce((n, f) => Math.max(n, f.index + 1), 0);
    return {
      organisation: org,
      personal: gut.flatMap((s) =>
        s.struktur!.personal.map((p) => ({
          funktion: zellText(p.funktion),
          rolle: zellText(p.rolle),
          name: zellText(p.name),
          erreichbarkeit: zellText(p.erreichbarkeit),
        })),
      ),
      qualifikationen: gut.flatMap((s) => s.struktur!.qualifikationen.map((q) => ({ name: zellText(q.name), qualifikation: zellText(q.qualifikation) }))),
      sonstiges: gut.flatMap((s) => s.struktur!.sonstiges.map(zellText)),
      kopf:
        kopf == null
          ? null
          : {
              einheitstyp: wert("einheitstyp"),
              ebenen: Array.from({ length: anzahl(["ebeneName", "ebeneKontakt"]) }, (_, i) => ({
                bezeichnung: k.find((f) => f.art === "ebeneName" && f.index === i)?.ebene ?? "",
                name: wert("ebeneName", i),
                kontakt: wert("ebeneKontakt", i),
              })),
              zeitraum: wert("zeitraum"),
              ortAuftrag: wert("ortAuftrag"),
              einsatzbeginn: wert("einsatzbeginn"),
              einsatzende: wert("einsatzende"),
              fahrzeuge: Array.from({ length: anzahl(["fahrzeugTyp", "kennzeichen", "funkrufname", "aenderungen", "mobil"]) }, (_, i) => ({
                typ: wert("fahrzeugTyp", i),
                kennzeichen: wert("kennzeichen", i),
                funkrufname: wert("funkrufname", i),
                aenderungen: wert("aenderungen", i),
                mobil: wert("mobil", i),
              })),
              // Nur die THW-Vorlage hat diese Felder; ihr Fehlen heißt „anderer Bogen", nicht „leer".
              ...(k.some((f) => f.art === "staerke" || f.art === "ansprechperson")
                ? {
                    staerke: wert("staerke"),
                    ansprechperson: wert("ansprechperson"),
                    ansprechFunktion: k.find((f) => f.art === "ansprechperson")?.funktion ?? "",
                  }
                : {}),
            },
    };
  }

  /** Alle Schlüssel der sichtbaren Eingabefelder — für die Rückfrage vor dem Übernehmen. */
  function feldSchluessel(): string[] {
    const zellen = gut.flatMap((s) => {
      const st = s.struktur!;
      return [
        ...st.personal.flatMap((p) => [p.funktion, p.rolle, p.name, p.erreichbarkeit]),
        ...st.qualifikationen.flatMap((q) => [q.name, q.qualifikation]),
        ...st.sonstiges,
      ];
    });
    return [...(kopf ?? []).map(kopfSchluessel), ...zellen.filter((z): z is ScanZelle => z !== null).map(zellSchluessel)];
  }

  async function uebernehmen(): Promise<void> {
    setFehler("");
    const alle = feldSchluessel();
    const leer = alle.filter((s) => !text(s).trim()).length;
    const unsicher = alle.filter((s) => werte[s]?.unsicher).length;
    if (leer || unsicher) {
      const teile = [
        leer ? `${leer} beschriebene${leer === 1 ? "s Feld ist" : " Felder sind"} noch leer` : "",
        unsicher ? `${unsicher} ${unsicher === 1 ? "Feld ist" : "Felder sind"} als unsicher gelesen markiert` : "",
      ].filter(Boolean);
      const ja = await frageJaNein({
        titel: "Trotzdem übernehmen?",
        text: `${teile.join(" und ")}. Was leer bleibt, fehlt im Bogen; was falsch gelesen wurde, steht falsch darin.`,
        ok: "Trotzdem übernehmen",
        abbruch: "Zurück zu den Feldern",
        fokus: "abbruch",
      });
      if (!ja) return;
    }
    try {
      await onUebernehmen(bogenAusScan(eingaben()));
    } catch (e) {
      setFehler(e instanceof ScanFehler ? e.message : "Die Angaben ließen sich nicht in einen Bogen übernehmen.");
    }
  }

  // Als Funktion aufgerufen, nicht als Komponente: Sonst entstünde das Eingabefeld bei jedem Tastendruck neu und verlöre den Fokus.
  function Feld({ schluessel, titel, bild, zelle }: { schluessel: string; titel: string; bild: Grau | undefined; zelle: Zelle }) {
    const w = werte[schluessel];
    const gemeinsam = {
      value: w?.text ?? "",
      "aria-label": titel,
      autoComplete: "off",
      spellCheck: false,
      className: w?.unsicher ? "scan-unsicher" : undefined,
    };
    return (
      <div className="scan-feld" key={schluessel}>
        <span className="scan-titel">{titel}</span>
        {bild && <Ausschnitt bild={bild} zelle={zelle} />}
        {bild && !einzeilig(zelle, bild.b) ? (
          <textarea rows={2} {...gemeinsam} onChange={(e) => setze(schluessel, { text: e.target.value })} />
        ) : (
          <input type="text" {...gemeinsam} onChange={(e) => setze(schluessel, { text: e.target.value })} />
        )}
        {w?.unsicher && <span className="scan-marke">unsicher gelesen, bitte vergleichen</span>}
      </div>
    );
  }
  const zellFeld = (z: ScanZelle | null, titel: string) =>
    z ? Feld({ schluessel: zellSchluessel(z), titel, bild: bildVon.get(z.seite), zelle: z.zelle }) : null;

  const personal = gut.flatMap((s) => s.struktur!.personal);
  const qualifikationen = gut.flatMap((s) => s.struktur!.qualifikationen);
  const sonstiges = gut.flatMap((s) => s.struktur!.sonstiges);
  const hatFelder = personal.length + qualifikationen.length + sonstiges.length + (kopf?.length ?? 0) > 0;

  return (
    <div className="scan">
      {/* Zwei Bereiche wie bei „Wer ist dabei?": Die Felder rollen, der Knopf steht fest am Fuß. */}
      <div className="scan-rollt">
      <p className="hinweis">
        Für ausgefüllte Bögen auf Papier, deren QR-Code fehlt oder nicht lesbar ist. Das Foto bleibt auf diesem Gerät und wird mit dem Schließen
        des Fensters verworfen. Die App zeigt jedes beschriebene Feld als Bildausschnitt, daneben wird eingetragen, was dort steht.
      </p>
      <div className="scan-wahl">
        <label className="feld">
          Organisation des Bogens
          <select value={org} onChange={(e) => setOrg(Number(e.target.value) as OrganisationsTyp)}>
            {ORG_OPTIONEN.map((o) => (
              <option key={o.wert} value={o.wert}>{o.label}</option>
            ))}
          </select>
        </label>
        <fieldset className="scan-schrift">
          <legend>Ausgefüllt</legend>
          <label>
            <input type="radio" name="scan-schrift" checked={schrift === "hand"} onChange={() => schriftWaehlen("hand")} /> von Hand (ich tippe ab)
          </label>
          <label>
            <input type="radio" name="scan-schrift" checked={schrift === "druck"} onChange={() => schriftWaehlen("druck")} /> am Rechner, gedruckt
            (die App liest vor)
          </label>
        </fieldset>
      </div>
      <div className="stamm-knoepfe">
        <label className={`datei-knopf${seiten.length ? "" : " primaer"}`}>
          {seiten.length ? "Weitere Seite hinzufügen…" : "Foto, Scan oder PDF wählen…"}
          <input type="file" accept="image/*,application/pdf,.pdf" multiple onChange={(e) => void dateienGewaehlt(e)} className="nur-sr" />
        </label>
      </div>
      {!seiten.length && (
        <p className="hinweis">
          So gelingt das Foto: den ganzen Bogen aufrecht ins Bild, möglichst senkrecht von oben, bei gleichmäßigem Licht ohne harten Schatten. Je Seite
          ein Bild. Eine PDF vom Scanner oder Kopierer geht auch, mit allen Seiten des Bogens in einer Datei.
        </p>
      )}
      {pdfWahl && !arbeit && (
        <form
          className="scan-pdf-wahl"
          onSubmit={(e) => {
            e.preventDefault();
            void pdfWahlEinlesen();
          }}
        >
          <p>
            „{pdfWahl.name}“ hat {pdfWahl.pdf.seiten} Seiten. Eingelesen wird ein Bogen auf einmal: Auf welchen Seiten steht er?
          </p>
          <label className="feld">
            Seiten
            <input
              type="text"
              value={pdfSeiten}
              onChange={(e) => setPdfSeiten(e.target.value)}
              placeholder="z. B. 1-2"
              aria-describedby={pdfFehler ? "scan-pdf-fehler" : undefined}
              aria-invalid={pdfFehler ? true : undefined}
            />
          </label>
          <button type="submit" className="primaer">Seiten einlesen</button>
          <button type="button" onClick={pdfWahlSchliessen}>Abbrechen</button>
          {pdfFehler && <p className="fehler" id="scan-pdf-fehler" role="alert">{pdfFehler}</p>}
        </form>
      )}
      {arbeit && <p className="hinweis scan-arbeit" role="status">{arbeit}</p>}
      {fehler && <p className="fehler" role="alert">{fehler}</p>}
      {hinweis && !arbeit && <p className="hinweis" role="status">{hinweis}</p>}

      {seiten.length > 0 && (
        <ul className="scan-seiten">
          {seiten.map((s, i) => (
            <li key={s.id}>
              <div className="scan-seite-kopf">
                <strong>Seite {i + 1}</strong> <span className="scan-dateiname">{s.name}</span>
                <button type="button" onClick={() => drehen(s)}>Drehen</button>
                <button type="button" onClick={() => entfernen(s)}>Entfernen</button>
              </div>
              {s.fehler && <p className="fehler">{s.fehler}</p>}
              {s.bild && s.raster && (
                <details>
                  <summary>Erkannten Bogen ansehen</summary>
                  <Vorschau bild={s.bild} raster={s.raster} />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      {kopf && kopf.length > 0 && (
        <section>
          <h3>Einheit, Einsatz und Fahrzeuge</h3>
          <div className="scan-gitter">
            {kopf.map((f) =>
              Feld({ schluessel: kopfSchluessel(f), titel: f.titel, bild: bildVon.get(f.seite), zelle: f.zelle }),
            )}
          </div>
        </section>
      )}
      {personal.length > 0 && (
        <section>
          <h3>Personal ({personal.length} {personal.length === 1 ? "Zeile" : "Zeilen"})</h3>
          <ol className="scan-zeilen">
            {personal.map((p, i) => (
              <li key={i} className="scan-gitter">
                {zellFeld(p.funktion, `Person ${i + 1}: Funktion / Zusatzfunktionen`)}
                {zellFeld(p.rolle, `Person ${i + 1}: Rolle (F, UF oder M)`)}
                {zellFeld(p.name, `Person ${i + 1}: Name, Vorname`)}
                {zellFeld(p.erreichbarkeit, `Person ${i + 1}: Erreichbarkeit`)}
              </li>
            ))}
          </ol>
        </section>
      )}
      {qualifikationen.length > 0 && (
        <section>
          <h3>Weitere Qualifikationen</h3>
          <ol className="scan-zeilen">
            {qualifikationen.map((q, i) => (
              <li key={i} className="scan-gitter">
                {zellFeld(q.name, `Qualifikation ${i + 1}: Name, Vorname`)}
                {zellFeld(q.qualifikation, `Qualifikation ${i + 1}: Qualifikation`)}
              </li>
            ))}
          </ol>
        </section>
      )}
      {sonstiges.length > 0 && (
        <section>
          <h3>Sonstiges</h3>
          <div className="scan-zeilen">
            {sonstiges.map((z, i) => (
              <div key={i} className="scan-gitter">{zellFeld(z, `Sonstiges, Zeile ${i + 1}`)}</div>
            ))}
          </div>
        </section>
      )}

      </div>
      {hatFelder && (
        <div className="stamm-knoepfe scan-fuss">
          <button type="button" className="primaer" disabled={arbeit !== ""} onClick={() => void uebernehmen()}>
            In Bogen übernehmen
          </button>
        </div>
      )}
    </div>
  );
}
