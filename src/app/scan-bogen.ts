/**
 * Papierbogen einlesen, Teil 3: Die gegengelesenen Felder → Erfassungsbogen.
 *
 * Eingang sind schlichte Texte, so wie sie in den Eingabefeldern des
 * Einlese-Fensters stehen (abgetippt oder von der Texterkennung vorgeschlagen
 * und geprüft). Die Abbildung folgt dem Word-Import (word-bogen.ts) und teilt
 * sich dessen Helfer: Funktionen und Fahrzeugtypen über das Vokabular der
 * Organisation, „Kf CE" als Fahrerlaubnis, Namen am Komma getrennt.
 *
 * Was sich nicht zuordnen lässt, landet in „Sonstiges", damit nichts
 * stillschweigend verloren geht; die Quittung sagt, was übernommen wurde und
 * was im Bogen nachzutragen ist.
 *
 * Reine Funktion ohne Datei und ohne DOM. Nur nachgeladen (scan-ui.tsx).
 */

import {
  KontaktArt,
  MINUTEN_JE_TAG,
  OrganisationsTyp,
  PersonalErfassung,
  StaerkeRolle,
  type Erfassungsbogen,
  type Fahrzeug,
  type HierarchieEbene,
  type Kontakt,
  type Person,
  type Staerke,
  type VokabularWert,
} from "@bos/eeb-format/model";
import { alsBeruf } from "./beruf";
import { ersteEbene, neuePerson, neuerBogen, orgLabel, vokabularFuer } from "./hilfen";
import { kontaktAusNummer, rolleAusFunktion } from "./personal-schnell";
import { KOPF_NICHT_GELESEN, KOPF_NICHT_GELESEN_THW } from "./scan-felder";
import {
  einheitstypLangform,
  funkrufnameLesen,
  grundfunktion,
  imVokabular,
  nameTeilen,
  rufnummer,
  zeitpunktLesen,
  zeitraumLesen,
  zusatzfunktionen,
} from "./word-bogen";

/** Meldung in einem Satz für den Menschen am Gerät — nie Parser-Text. */
export class ScanFehler extends Error {
  constructor(text: string) {
    super(text);
    this.name = "ScanFehler";
  }
}

export interface ScanPerson {
  funktion: string;
  rolle: string;
  name: string;
  /** Spalte „D = dienstlich / P = privat" des Vordrucks; im Ausdruck steht die Erreichbarkeit hinter dem Namen. */
  erreichbarkeit: string;
}

export interface ScanEbene {
  /** Gedruckte Bezeichnung („OV", „Einheit / Standort"); leer = nach Reihenfolge. */
  bezeichnung: string;
  name: string;
  /** Telefon und E-Mail in einem Feld, wie in der Zelle des Bogens. */
  kontakt: string;
}

export interface ScanFahrzeug {
  typ: string;
  kennzeichen: string;
  funkrufname: string;
  aenderungen: string;
  /** Nur die THW-Vorlage: „Mobil:" im Fahrzeugblock. */
  mobil?: string;
}

export interface ScanEingaben {
  organisation: OrganisationsTyp;
  personal: ScanPerson[];
  qualifikationen: { name: string; qualifikation: string }[];
  sonstiges: string[];
  /** `null`: Der Kopf ließ sich nicht zuordnen (keine Texterkennung) — er wird im Bogen von Hand ausgefüllt. */
  kopf: {
    einheitstyp: string;
    ebenen: ScanEbene[];
    zeitraum: string;
    ortAuftrag: string;
    einsatzbeginn: string;
    einsatzende: string;
    fahrzeuge: ScanFahrzeug[];
    /** Nur die THW-Vorlage: Stärke im Kopf („0 / 1 / 4 / 5") und die Führungskraft daneben. */
    staerke?: string;
    ansprechperson?: string;
    /** Gedruckte Funktion der Führungskraft („Gruppenführer", „Leiter MHP"). */
    ansprechFunktion?: string;
  } | null;
}

export interface ScanImport {
  bogen: Erfassungsbogen;
  /** Sätze: was übernommen wurde, was unter „Sonstiges" steht, was nachzutragen ist. */
  quittung: string[];
}

function anzahlText(n: number, eins: string, viele: string): string {
  return `${n} ${n === 1 ? eins : viele}`;
}

const sauber = (text: string): string => text.replace(/\s+/g, " ").trim();

/** Die Texterkennung setzt in Adressen gern ein Leerzeichen hinter den Punkt („Poststelle. OV@thw.de"). */
const mailGeflickt = (text: string): string => text.replace(/([\w-]+\.)\s+(?=[^\s@]+@)/g, "$1");

/** Vergleichsform eines Namens: Kleinbuchstaben ohne alles andere, Reihenfolge der Wörter egal. */
function namensform(text: string): string {
  return text
    .toLowerCase()
    .split(/[^a-zäöüßéèáàñ-]+/)
    .filter(Boolean)
    .sort()
    .join(" ");
}

/** „F", „UF", „M" (auch „Uf", „U F") → Zählrolle; sonst undefined. */
export function rolleLesen(text: string): StaerkeRolle | undefined {
  const t = text.toUpperCase().replace(/[^A-ZÄÖÜ]/g, "");
  if (t === "F") return StaerkeRolle.FUEHRER;
  if (t === "UF" || t === "U") return StaerkeRolle.UNTERFUEHRER;
  if (t === "M") return StaerkeRolle.MANNSCHAFT;
  return undefined;
}

const KONTAKT_WORT = "(?:Mobil|Telefon|Tel\\.?|eMail|E-Mail|Mail|Funk|OV|Dienststelle)";
const KONTAKT_ANFANG = new RegExp(`\\s+(?=${KONTAKT_WORT}\\s*:)`, "i");

/** „(D)" / „D" / „dienstlich" → true, „(P)" / „P" / „privat" → false; ohne Angabe dienstlich. */
function dienstlich(text: string): boolean {
  if (/\(\s*P\s*\)|\bprivat\b|(?:^|[\s:/])P(?:$|[\s:/])/i.test(text)) return false;
  return true;
}

/**
 * Erreichbarkeit einer Person lesen — sowohl die gedruckte Form des Ausdrucks
 * („Mobil: 0171 … (D) · eMail: … (P)") als auch die freie des Vordrucks
 * („D 0171 5550", „P", „0171 5550 priv.").
 */
export function erreichbarkeitLesen(text: string): { kontakte: Kontakt[]; dienststelle?: string } {
  const kontakte: Kontakt[] = [];
  let dienststelle: string | undefined;
  const t = mailGeflickt(sauber(text));
  if (!t) return { kontakte };
  const teile = t.split(/\s*·\s*/).flatMap((s) => s.split(KONTAKT_ANFANG));
  for (const teil of teile) {
    const m = new RegExp(`^(${KONTAKT_WORT})\\s*:\\s*(.*)$`, "i").exec(teil);
    const art = m ? m[1]!.toLowerCase().replace(/[^a-z]/g, "") : "";
    const rest = m ? m[2]! : teil;
    if (art === "ov" || art === "dienststelle") {
      if (rest) dienststelle = rest;
      continue;
    }
    if (art === "funk") {
      if (rest) kontakte.push({ art: KontaktArt.FUNK, dienstlich: true, wert: rest });
      continue;
    }
    const mail = /[^\s()]+@[^\s()]+\.[^\s()]+/.exec(rest)?.[0];
    if (mail) {
      kontakte.push({ art: KontaktArt.EMAIL, dienstlich: dienstlich(rest.replace(mail, "")), wert: mail });
      continue;
    }
    // Die Marke D/P und Klammern heraus, dann bleibt die Nummer.
    const nummer = rest.replace(/\(\s*[DP]\s*\)/gi, " ").replace(/(?:^|\s)[DP](?=$|[\s:/])[:/]?/gi, " ");
    const k = kontaktAusNummer(nummer);
    // „Mobil:" ist gedruckt und gilt; sonst entscheidet die Nummer.
    if (k) kontakte.push({ ...k, ...(art === "mobil" ? { art: KontaktArt.MOBIL } : {}), wert: rufnummer(k.wert ?? ""), dienstlich: dienstlich(rest) });
  }
  return { kontakte, ...(dienststelle ? { dienststelle } : {}) };
}

/** Name und, im Ausdruck dahinter, die Erreichbarkeit trennen. */
function nameUndKontakt(text: string): { name: string; kontakt: string } {
  const t = sauber(text);
  const m = new RegExp(`^(.*?)\\s+(${KONTAKT_WORT}\\s*:.*)$`, "i").exec(t);
  return m ? { name: m[1]!, kontakt: m[2]! } : { name: t, kontakt: "" };
}

/**
 * Stärke im Kopf der THW-Vorlage: „0 / 1 / 4 / 5", auch „0/1/4" (dann ist die
 * Summe die Gesamtstärke). Eine von Hand geschriebene Null liest sich oft als
 * „O". Passt die vierte Zahl nicht zur Summe, gilt die Summe.
 */
export function staerkeLesen(text: string): Staerke | undefined {
  const zahlen = text.replace(/[Oo]/g, "0").match(/\d+/g)?.map(Number);
  if (!zahlen || zahlen.length < 3 || zahlen.length > 4) return undefined;
  const [fuehrer, unterfuehrer, mannschaft] = zahlen as [number, number, number];
  if (fuehrer > 99 || unterfuehrer > 99 || mannschaft > 999) return undefined;
  return { fuehrer, unterfuehrer, mannschaft, gesamt: fuehrer + unterfuehrer + mannschaft };
}

/** Funktion der Führungskraft aus dem gedruckten Wort im Kopf der THW-Vorlage. */
const FUEHRUNG_THW: [RegExp, string, StaerkeRolle][] = [
  [/^zug(führer|fü)|^zfü/i, "ZFü", StaerkeRolle.FUEHRER],
  [/^gruppenf|^grfü|^gfü/i, "GrFü", StaerkeRolle.UNTERFUEHRER],
  [/^truppf|^trfü/i, "TrFü", StaerkeRolle.UNTERFUEHRER],
];

/**
 * Gegengelesene Felder → Bogen und Quittung. Wirft ScanFehler, wenn nichts
 * eingetragen ist.
 */
export function bogenAusScan(e: ScanEingaben): ScanImport {
  const org = e.organisation;
  const bogen = neuerBogen();
  const heute = Math.floor(bogen.stand / MINUTEN_JE_TAG);
  const sonstiges: string[] = [];
  const sonstigesArten: string[] = [];
  const hinweise: string[] = [];
  const uebernommen: string[] = [];

  const funktionen = vokabularFuer(org, "funktion");
  const ebenenVokabular = vokabularFuer(org, "ebene");

  // --- Einheit und Ebenen
  bogen.einheit = { organisation: org, einheitsTyp: {}, hierarchie: [ersteEbene(org)] };
  const kopf = e.kopf;
  if (kopf) {
    const typText = sauber(kopf.einheitstyp);
    if (typText) {
      const liste = vokabularFuer(org, "einheitstyp");
      const typ = imVokabular(typText, liste) ?? imVokabular(einheitstypLangform(typText), liste);
      bogen.einheit.einheitsTyp = typ ? { code: typ.code } : { freitext: typText };
      uebernommen.push("Einheitstyp");
    }
    const hierarchie: HierarchieEbene[] = [];
    kopf.ebenen.forEach((roh, i) => {
      const name = sauber(roh.name);
      const kontakt = mailGeflickt(sauber(roh.kontakt));
      if (!name && !kontakt) return;
      const mail = /[^\s]+@[^\s]+\.[^\s]+/.exec(kontakt)?.[0];
      const tel = rufnummer(mail ? kontakt.replace(mail, " ") : kontakt);
      const imVok = imVokabular(sauber(roh.bezeichnung), ebenenVokabular) ?? ebenenVokabular[i];
      hierarchie.push({
        bezeichnung: imVok ? { code: imVok.code } : sauber(roh.bezeichnung) ? { freitext: sauber(roh.bezeichnung) } : {},
        name,
        ...(tel.length >= 5 ? { telefon: tel } : {}),
        ...(mail ? { email: mail } : {}),
      });
    });
    if (hierarchie.length) {
      bogen.einheit.hierarchie = hierarchie;
      uebernommen.push(anzahlText(hierarchie.length, "Ebene der Einheit", "Ebenen der Einheit"));
    }

    // --- Einsatz
    const zeitraumText = sauber(kopf.zeitraum);
    const zeitraum = zeitraumText ? zeitraumLesen(zeitraumText, heute) : undefined;
    bogen.einsatz = {
      zeitraumVon: zeitraum?.von ?? heute,
      zeitraumBis: zeitraum?.bis ?? heute,
      ortAuftrag: sauber(kopf.ortAuftrag),
    };
    if (zeitraum) uebernommen.push("Einsatzzeitraum");
    else if (zeitraumText) {
      sonstiges.push(`Einsatzzeitraum laut Papier: ${zeitraumText}`);
      sonstigesArten.push("Einsatzzeitraum (nicht lesbar)");
    }
    if (bogen.einsatz.ortAuftrag) uebernommen.push("Einsatzort / Auftrag");
    for (const [titel, ziel, roh] of [
      ["Einsatzbeginn", "einsatzbeginn", kopf.einsatzbeginn],
      ["Einsatzende", "einsatzende", kopf.einsatzende],
    ] as const) {
      const t = sauber(roh);
      if (!t) continue;
      const bezug = ziel === "einsatzbeginn" ? bogen.einsatz.zeitraumVon : Math.floor((bogen.einsatz.einsatzbeginn ?? bogen.einsatz.zeitraumVon * MINUTEN_JE_TAG) / MINUTEN_JE_TAG);
      const z = zeitpunktLesen(t, bezug, heute);
      if (!z) {
        sonstiges.push(`${titel} laut Papier: ${t}`);
        sonstigesArten.push(titel);
        continue;
      }
      let zp = z.zeitpunkt;
      // Ende ohne Datum vor dem Beginn: über Mitternacht, also am Folgetag.
      if (ziel === "einsatzende" && !z.mitDatum && bogen.einsatz.einsatzbeginn != null && zp < bogen.einsatz.einsatzbeginn) zp += MINUTEN_JE_TAG;
      bogen.einsatz[ziel] = zp;
      uebernommen.push(titel);
    }
  }
  if (!kopf?.zeitraum.trim()) hinweise.push("Der Einsatzzeitraum ist vorläufig auf heute gesetzt, bitte prüfen.");
  const ersterName = bogen.einheit.hierarchie[0]?.name ?? "";

  // --- Personal
  const personal: Person[] = [];
  const namen: string[] = [];
  let ohneKomma = 0;
  e.personal.forEach((roh, i) => {
    const { name, kontakt } = nameUndKontakt(roh.name);
    const funktion = sauber(roh.funktion);
    const erreichbar = sauber([kontakt, roh.erreichbarkeit].filter(Boolean).join(" · "));
    if (!name) {
      if (funktion || erreichbar) {
        sonstiges.push(`Personalzeile ${i + 1} ohne Namen: ${[funktion, sauber(roh.rolle), erreichbar].filter(Boolean).join(", ")}`);
        sonstigesArten.push("Personalzeilen ohne Namen");
      }
      return;
    }
    const p = neuePerson();
    if (name.includes(",")) Object.assign(p, nameTeilen(name));
    else {
      // Die Spalte heißt „Name, Vorname": ohne Komma gilt das erste Wort als Nachname.
      const woerter = name.split(" ");
      p.nachname = woerter[0]!;
      p.vorname = woerter.slice(1).join(" ");
      if (woerter.length > 1) ohneKomma++;
    }
    // „GrFü / Kf CE, SanHe": vor dem ersten Schrägstrich die Funktion, dahinter die Zusatzfunktionen.
    const schraeg = funktion.indexOf("/");
    const grundText = sauber(schraeg < 0 ? funktion : funktion.slice(0, schraeg));
    const zusatzText = schraeg < 0 ? "" : funktion.slice(schraeg + 1);
    const werte: VokabularWert[] = [];
    let rolleAusGrund: StaerkeRolle | undefined;
    if (grundText) {
      if (org === OrganisationsTyp.THW) {
        const g = grundfunktion(grundText);
        if (g.wert) werte.push(g.wert);
        rolleAusGrund = g.rolle;
      } else {
        const v = imVokabular(grundText, funktionen);
        werte.push(v ? { code: v.code } : { freitext: grundText });
      }
      rolleAusGrund ??= rolleAusFunktion(grundText);
    }
    const zf = zusatzfunktionen(zusatzText, funktionen);
    p.funktionen = [...werte, ...zf.funktionen];
    p.fahrerlaubnis = zf.fahrerlaubnis;
    p.staerkeRolle = rolleLesen(roh.rolle) ?? rolleAusGrund ?? StaerkeRolle.MANNSCHAFT;
    const er = erreichbarkeitLesen(erreichbar);
    p.kontakte = er.kontakte;
    if (er.dienststelle) p.dienststelle = er.dienststelle;
    personal.push(p);
    namen.push(namensform(name));
  });
  bogen.personal = personal;
  if (personal.length) uebernommen.push(anzahlText(personal.length, "Person", "Personen"));

  // --- THW-Vorlage: Stärke und Führungskraft aus dem Kopf. Liegt die Seite mit
  //     den Personalzeilen nicht vor, wird daraus ein Bogen „nur Stärke".
  const staerkeText = sauber(kopf?.staerke ?? "");
  const kopfStaerke = staerkeText ? staerkeLesen(staerkeText) : undefined;
  const fuehrungName = sauber(kopf?.ansprechperson ?? "");
  const mobilNummern = (kopf?.fahrzeuge ?? []).map((f) => sauber(f.mobil ?? "")).filter(Boolean);
  let mobilVergeben = false;
  if (fuehrungName && !namen.includes(namensform(fuehrungName))) {
    const p = neuePerson();
    if (fuehrungName.includes(",")) Object.assign(p, nameTeilen(fuehrungName));
    else {
      // Im Kopf steht der Name frei: „Vorname Nachname".
      const woerter = fuehrungName.split(" ");
      p.nachname = woerter.pop()!;
      p.vorname = woerter.join(" ");
    }
    const gedruckt = sauber(kopf?.ansprechFunktion ?? "");
    const bekannt = FUEHRUNG_THW.find(([muster]) => muster.test(gedruckt));
    if (bekannt && org === OrganisationsTyp.THW) {
      const g = grundfunktion(bekannt[1]);
      if (g.wert) p.funktionen = [g.wert];
    } else if (gedruckt) p.funktionen = [{ freitext: gedruckt }];
    p.staerkeRolle = bekannt?.[2] ?? StaerkeRolle.UNTERFUEHRER;
    // Die Mobilnummer am ersten Fahrzeug ist die der Führungskraft, wenn es nur eine gibt.
    if (mobilNummern.length === 1) {
      const k = kontaktAusNummer(mobilNummern[0]!);
      if (k) {
        p.kontakte = [{ ...k, art: KontaktArt.MOBIL, wert: rufnummer(k.wert ?? ""), dienstlich: true }];
        mobilVergeben = true;
      }
    }
    personal.unshift(p);
    namen.unshift(namensform(fuehrungName));
    uebernommen.push("Führungskraft aus dem Kopf");
  }
  if (!mobilVergeben) {
    (kopf?.fahrzeuge ?? []).forEach((f, i) => {
      const nummer = sauber(f.mobil ?? "");
      if (!nummer) return;
      sonstiges.push(`Mobil ${sauber(f.typ) || `Fahrzeug ${i + 1}`}: ${nummer}`);
      sonstigesArten.push("Mobilnummern an Fahrzeugen");
    });
  }
  if (kopfStaerke) {
    const nurKopf = e.personal.every((p) => !sauber(p.name));
    if (nurKopf) {
      bogen.personalErfassung = PersonalErfassung.NUR_STAERKE;
      bogen.staerkeManuell = kopfStaerke;
      uebernommen.push(`Stärke ${kopfStaerke.fuehrer}/${kopfStaerke.unterfuehrer}/${kopfStaerke.mannschaft}/${kopfStaerke.gesamt}`);
      hinweise.push("Personalzeilen lagen nicht vor: Der Bogen führt nur die Stärke aus dem Kopf. Die Personen lassen sich in Schritt 3 nachtragen.");
    } else {
      const f = personal.filter((p) => p.staerkeRolle === StaerkeRolle.FUEHRER).length;
      const uf = personal.filter((p) => p.staerkeRolle === StaerkeRolle.UNTERFUEHRER).length;
      const m = personal.length - f - uf;
      if (f !== kopfStaerke.fuehrer || uf !== kopfStaerke.unterfuehrer || m !== kopfStaerke.mannschaft) {
        hinweise.push(`Die Stärke im Kopf (${kopfStaerke.fuehrer}/${kopfStaerke.unterfuehrer}/${kopfStaerke.mannschaft}) weicht von den Personalzeilen ab (${f}/${uf}/${m}), bitte prüfen.`);
      }
    }
  } else if (staerkeText) {
    sonstiges.push(`Stärke laut Papier: ${staerkeText}`);
    sonstigesArten.push("Stärke (nicht lesbar)");
  }
  if (ohneKomma) {
    hinweise.push(
      `Bei ${anzahlText(ohneKomma, "Namen", "Namen")} fehlt das Komma: Das erste Wort steht als Nachname, bitte Vor- und Nachnamen prüfen.`,
    );
  }

  // --- Qualifikationen: der Person zuordnen, deren Name in der Zeile steht
  let qualiZugeordnet = 0;
  for (const roh of e.qualifikationen) {
    const name = sauber(roh.name);
    const text = sauber(roh.qualifikation);
    if (!text) continue;
    const form = namensform(name);
    let stelle = form ? namen.indexOf(form) : -1;
    if (stelle < 0 && form) {
      // Nur der Nachname steht da: gilt, wenn er eindeutig ist.
      const treffer = personal.map((p, i) => (namensform(p.nachname) === form ? i : -1)).filter((i) => i >= 0);
      if (treffer.length === 1) stelle = treffer[0]!;
    }
    const person = stelle >= 0 ? personal[stelle] : undefined;
    if (!person) {
      sonstiges.push(`Qualifikation${name ? ` ${name}` : ""}: ${text}`);
      sonstigesArten.push("Qualifikationen ohne passende Person");
      continue;
    }
    const [vorBeruf, nachBeruf] = text.split(/\bBeruf\s*:\s*/i);
    const qualis = (vorBeruf ?? "").split(/[,;]/).map(sauber).filter(Boolean);
    const berufe = (nachBeruf ?? "").split(/[,;]/).map(sauber).filter(Boolean);
    person.zusatzqualifikationen.push(...qualis.map((freitext) => ({ freitext })), ...berufe.map(alsBeruf));
    qualiZugeordnet++;
  }
  if (qualiZugeordnet) uebernommen.push(anzahlText(qualiZugeordnet, "Qualifikationszeile", "Qualifikationszeilen"));

  // --- Fahrzeuge
  const fahrzeuge: Fahrzeug[] = [];
  const fahrzeugVokabular = vokabularFuer(org, "fahrzeug");
  for (const roh of kopf?.fahrzeuge ?? []) {
    const typ = sauber(roh.typ);
    const kennzeichen = sauber(roh.kennzeichen);
    const furn = sauber(roh.funkrufname);
    const aenderungen = sauber(roh.aenderungen);
    if (!typ && !kennzeichen && !furn && !aenderungen) continue;
    const imVok = imVokabular(typ, fahrzeugVokabular);
    const f: Fahrzeug = { typ: imVok ? { code: imVok.code } : typ ? { freitext: typ } : {} };
    if (kennzeichen) f.kennzeichen = kennzeichen;
    if (furn) {
      // THW-Vorlage: Oft stehen nur die Zahlen da („22/51") — gemeint ist „Heros <Ortsverband> 22/51".
      const voll = org === OrganisationsTyp.THW && ersterName && /^\d+(\s*\/\s*\d+)+$/.test(furn) ? `Heros ${ersterName} ${furn}` : furn;
      const fr = funkrufnameLesen(voll, ersterName);
      if (fr) f.funkrufname = fr;
      else {
        sonstiges.push(`Funkrufname ${typ || `Fahrzeug ${fahrzeuge.length + 1}`}: ${furn}`);
        sonstigesArten.push("Funkrufnamen (nicht lesbar)");
      }
    }
    if (aenderungen) f.aenderungen = aenderungen;
    fahrzeuge.push(f);
  }
  bogen.fahrzeuge = fahrzeuge;
  if (fahrzeuge.length) uebernommen.push(anzahlText(fahrzeuge.length, "Fahrzeug", "Fahrzeuge"));

  // --- Sonstiges
  const frei = e.sonstiges.map(sauber).filter(Boolean);
  if (frei.length) uebernommen.push("Sonstiges");
  const sonstigesText = [...frei, ...sonstiges].join("\n");
  if (sonstigesText) bogen.sonstiges = sonstigesText;

  if (personal.length === 0 && fahrzeuge.length === 0 && !ersterName && !bogen.einsatz.ortAuftrag && !sonstigesText) {
    throw new ScanFehler("In den Feldern steht noch nichts. Bitte die Angaben neben den Bildausschnitten eintragen oder die gedruckte Schrift einlesen.");
  }

  const quittung = [`Vom Papierbogen übernommen (${orgLabel(org)}): ${uebernommen.join(", ")}.`];
  const arten = [...new Set(sonstigesArten)];
  if (arten.length) quittung.push(`Unter „Sonstiges“ eingetragen: ${arten.join(", ")}.`);
  quittung.push(
    kopf
      ? `Nicht vom Papier gelesen werden ${kopf.staerke != null ? KOPF_NICHT_GELESEN_THW : KOPF_NICHT_GELESEN} — bitte im Bogen prüfen und nachtragen.`
      : "Der Kopf des Bogens (Einheit, Zeitraum, Auftrag, Fahrzeuge, Sofortbedarf) ließ sich nicht zuordnen — bitte im Bogen von Hand eintragen.",
  );
  if (kopf && !sauber(kopf.einheitstyp)) hinweise.push("Der Einheitstyp ist offen, bitte in Schritt 1 auswählen.");
  quittung.push(...hinweise);
  return { bogen, quittung };
}
