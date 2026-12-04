/**
 * Papierbogen einlesen, Teil 1: Foto oder Scan → entzerrtes Bild → Tabellen
 * und Zellen. Reine Rechnung auf Graustufen-Feldern, ohne DOM und ohne fremde
 * Bibliothek: läuft gleich im Browser (Canvas liefert die Pixel) und in Node
 * (Tests, scripts/scan-pruefen.mts).
 *
 * Der Ansatz kommt ohne Passermarken und ohne hinterlegte Koordinaten aus. Er
 * sucht das, was jeder Bogen mitbringt: die Tabellenlinien. Dadurch geht
 * derselbe Weg für den Blanko-Vordruck, für ausgefüllte Ausdrucke mit beliebig
 * vielen Personalzeilen und für ältere Auflagen.
 *
 *   1. blattFinden  — Tabellenzellen im verkleinerten Bild; ihre äußersten
 *                     Ecken ergeben das Viereck des Bogens.
 *   2. entzerren    — Homographie auf ein gerades Bild fester Breite.
 *   3. raster       — lange waagerechte/senkrechte Läufe = Tabellenlinien; die
 *                     weißen Flächen dazwischen sind die Zellen.
 *
 * Was die Zellen bedeuten, klärt scan-felder.ts; wie daraus ein Bogen wird,
 * scan-bogen.ts. Nur nachgeladen (scan-ui.tsx), nicht im Startbündel.
 */

export interface Grau {
  b: number;
  h: number;
  /** Zeilenweise, 0 = schwarz, 255 = weiß. */
  d: Uint8Array;
}

export interface Punkt {
  x: number;
  y: number;
}

/** Ecken in der Reihenfolge oben links, oben rechts, unten rechts, unten links. */
export type Viereck = [Punkt, Punkt, Punkt, Punkt];

export function grauAusRgba(rgba: ArrayLike<number>, b: number, h: number): Grau {
  const d = new Uint8Array(b * h);
  for (let i = 0, j = 0; i < d.length; i++, j += 4) {
    d[i] = (rgba[j]! * 77 + rgba[j + 1]! * 150 + rgba[j + 2]! * 29) >> 8;
  }
  return { b, h, d };
}

/** Verkleinert um einen ganzzahligen Faktor (Mittelwert je Block) — glättet nebenbei das Rauschen. */
export function verkleinert(g: Grau, f: number): Grau {
  if (f <= 1) return g;
  const b = Math.floor(g.b / f);
  const h = Math.floor(g.h / f);
  const d = new Uint8Array(b * h);
  const n = f * f;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      let s = 0;
      for (let dy = 0; dy < f; dy++) {
        const z = (y * f + dy) * g.b + x * f;
        for (let dx = 0; dx < f; dx++) s += g.d[z + dx]!;
      }
      d[y * b + x] = s / n;
    }
  }
  return { b, h, d };
}

/** Summenfeld mit einer Leerzeile/-spalte vorn: Summe über ein Rechteck in vier Zugriffen. */
function summenfeld(d: ArrayLike<number>, b: number, h: number): Uint32Array {
  const s = new Uint32Array((b + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let zeile = 0;
    for (let x = 0; x < b; x++) {
      zeile += d[y * b + x]!;
      s[(y + 1) * (b + 1) + x + 1] = s[y * (b + 1) + x + 1]! + zeile;
    }
  }
  return s;
}

function rechteckSumme(s: Uint32Array, b: number, x0: number, y0: number, x1: number, y1: number): number {
  const w = b + 1;
  return s[y1 * w + x1]! - s[y0 * w + x1]! - s[y1 * w + x0]! + s[y0 * w + x0]!;
}

/**
 * Tinte = deutlich dunkler als die Umgebung. Die Schwelle hängt am örtlichen
 * Mittelwert, nicht an einem festen Grauwert: ein Foto ist an einer Ecke hell
 * und an der anderen im Schatten.
 *
 * @param radius halbe Fensterbreite in Pixeln
 * @param k      wie viel dunkler als der Mittelwert (0,15 = 15 %)
 */
export function tinte(g: Grau, radius: number, k: number): Uint8Array {
  const { b, h, d } = g;
  const s = summenfeld(d, b, h);
  const aus = new Uint8Array(b * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < b; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(b, x + radius + 1);
      const mittel = rechteckSumme(s, b, x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0));
      if (d[y * b + x]! < mittel * (1 - k)) aus[y * b + x] = 1;
    }
  }
  return aus;
}

interface Komponente {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  flaeche: number;
  /** Koordinatensummen — geteilt durch die Fläche der Schwerpunkt. */
  sx: number;
  sy: number;
  /** Äußerste Punkte entlang der beiden Diagonalen — die Ecken eines schräg liegenden Rechtecks. */
  ol: Punkt;
  or: Punkt;
  ur: Punkt;
  ul: Punkt;
}

/** Zusammenhängende Flächen der Maske. `acht` zählt auch diagonale Nachbarn. */
function komponenten(
  maske: Uint8Array,
  b: number,
  h: number,
  acht: boolean,
): { marken: Int32Array; liste: Komponente[] } {
  const marken = new Int32Array(b * h).fill(-1);
  const liste: Komponente[] = [];
  const stapel = new Int32Array(b * h);
  for (let start = 0; start < maske.length; start++) {
    if (!maske[start] || marken[start] !== -1) continue;
    const nr = liste.length;
    const sx = start % b;
    const sy = (start - sx) / b;
    const k: Komponente = {
      x0: sx, y0: sy, x1: sx, y1: sy, flaeche: 0, sx: 0, sy: 0,
      ol: { x: sx, y: sy }, or: { x: sx, y: sy }, ur: { x: sx, y: sy }, ul: { x: sx, y: sy },
    };
    let n = 0;
    stapel[n++] = start;
    marken[start] = nr;
    while (n > 0) {
      const p = stapel[--n]!;
      const x = p % b;
      const y = (p - x) / b;
      k.flaeche++;
      k.sx += x;
      k.sy += y;
      if (x < k.x0) k.x0 = x;
      if (x > k.x1) k.x1 = x;
      if (y < k.y0) k.y0 = y;
      if (y > k.y1) k.y1 = y;
      if (x + y < k.ol.x + k.ol.y) k.ol = { x, y };
      if (x + y > k.ur.x + k.ur.y) k.ur = { x, y };
      if (x - y > k.or.x - k.or.y) k.or = { x, y };
      if (x - y < k.ul.x - k.ul.y) k.ul = { x, y };
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          if (!acht && dx && dy) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= b) continue;
          const q = ny * b + nx;
          if (maske[q] && marken[q] === -1) {
            marken[q] = nr;
            stapel[n++] = q;
          }
        }
      }
    }
    liste.push(k);
  }
  return { marken, liste };
}

/**
 * Die Maske ohne alles Dicke. „Kern" = Pixel, dessen 5×5-Umgebung ganz Tinte
 * ist; Linien haben keinen. Um den Kern herum 3 Pixel mit entfernen, sonst
 * bliebe von jeder dicken Fläche ihr Saum als vermeintliche Linie stehen. So
 * verschwinden die Blattkante gegen den Tisch (ein breites Band), harte
 * Schattenränder und der farbige Titelbalken des Bogens.
 */
function ohneDickes(m: Uint8Array, b: number, h: number): Uint8Array {
  const s = summenfeld(m, b, h);
  const kern = new Uint8Array(b * h);
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < b - 2; x++) {
      if (m[y * b + x] && rechteckSumme(s, b, x - 2, y - 2, x + 3, y + 3) === 25) kern[y * b + x] = 1;
    }
  }
  const dick = verdicken(kern, b, h, 3);
  const aus = new Uint8Array(b * h);
  for (let i = 0; i < m.length; i++) aus[i] = m[i]! && !dick[i] ? 1 : 0;
  return aus;
}

/**
 * Kurze Seite des Suchbilds für {@link blattFinden}: mindestens so viele Pixel,
 * höchstens knapp doppelt so viele. Bezugsgröße ist die kurze Seite, weil der
 * Bogen sie füllt — ein hochkant aufgenommenes Handyfoto ist doppelt so hoch
 * wie breit, und an der langen Seite gemessen blieben für die Blattbreite nur
 * rund 500 Pixel. Darunter reißen die Tabellenlinien ab.
 */
const SUCH_SEITE = 900;

/**
 * Sucht den Bogen im Foto: das Viereck um alles Tabellenwerk, Ecken auf den
 * äußeren Rahmenlinien. Erst die Zellen (drehfest, verträgt Schräglage und
 * Perspektive), dann die Feinarbeit an den Linien ({@link aufLinienwerkErweitern}).
 */
export function blattFinden(g: Grau): Viereck | null {
  const f = Math.max(1, Math.floor(Math.min(g.b, g.h) / SUCH_SEITE));
  const klein = verkleinert(g, f);
  const { b, h } = klein;
  const m = tinte(klein, Math.round(Math.max(b, h) / 40), 0.12);
  // Linien, die ein Schwarz-Weiß-Scan in Punkte aufgelöst hat, wieder schließen —
  // sonst ist keine Zelle umschlossen und es gibt nichts zu finden.
  const es = Math.min(b, h) / 900;
  const punkte = punktLinien(m, b, h, Math.round(28 * es), Math.round(28 * es), Math.round(5 * es), Math.round(2 * es) + 1);
  for (let i = 0; i < m.length; i++) if (punkte[i]) m[i] = 1;
  // Im verkleinerten Bild ist eine Linie oft nur ein Pixel stark und reißt im
  // Rauschen stellenweise ab. Ein Pixel Verdickung schließt diese Lücken —
  // sonst liefe die Zelle dahinter in den Blattrand aus.
  const duenn = verdicken(ohneDickes(m, b, h), b, h, 1);
  const alles = verdicken(m, b, h, 1);

  // Eine Tabelle erkennt man an dem, was sie einschließt: ihre Zellen. Eine
  // Zelle ist eine weiße Fläche, die
  //  – ringsum von Tinte umschlossen ist (berührt den Bildrand nicht),
  //  – ihr eigenes Eckenviereck weitgehend füllt (der Blattrand um die
  //    Tabellen herum tut das nicht: aus ihm sind die Tabellen ausgespart),
  //  – und überwiegend an dünne Tinte grenzt (die Blattkante gegen den Tisch
  //    ist ein dickes Band).
  const weiss = new Uint8Array(b * h);
  for (let i = 0; i < weiss.length; i++) weiss[i] = alles[i] ? 0 : 1;
  const flaechen = komponenten(weiss, b, h, false);
  const anDuenn = new Uint32Array(flaechen.liste.length);
  const anDick = new Uint32Array(flaechen.liste.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < b - 1; x++) {
      const p = y * b + x;
      if (!alles[p]) continue;
      for (const q of [p - 1, p + 1, p - b, p + b]) {
        if (!weiss[q]) continue;
        if (duenn[p]) anDuenn[flaechen.marken[q]!]!++;
        else anDick[flaechen.marken[q]!]!++;
      }
    }
  }
  const eckenFlaeche = (k: Komponente): number => {
    const e = [k.ol, k.or, k.ur, k.ul];
    let a = 0;
    for (let i = 0; i < 4; i++) a += e[i]!.x * e[(i + 1) % 4]!.y - e[(i + 1) % 4]!.x * e[i]!.y;
    return Math.abs(a) / 2;
  };

  const kandidaten = flaechen.liste.filter((k, nr) => {
    if (k.x0 === 0 || k.y0 === 0 || k.x1 === b - 1 || k.y1 === h - 1) return false;
    if (k.flaeche < b * h * 0.0003) return false;
    if (k.flaeche < 0.3 * eckenFlaeche(k)) return false;
    return anDuenn[nr]! >= anDick[nr]!;
  });
  // Der Blattrand kann durch dieses Sieb rutschen (schwacher Kontrast zum
  // Tisch = dünne Blattkante). Er verrät sich dadurch, dass in seinem
  // Eckenviereck die anderen Zellen liegen.
  const imViereck = (k: Komponente, p: Punkt): boolean => {
    const e = [k.ol, k.or, k.ur, k.ul];
    for (let i = 0; i < 4; i++) {
      const u = e[i]!, v = e[(i + 1) % 4]!;
      if ((v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x) < 0) return false;
    }
    return true;
  };
  const zellen = kandidaten.filter((k) => {
    let fremd = 0;
    for (const a of kandidaten) {
      if (a !== k && imViereck(k, { x: a.sx / a.flaeche, y: a.sy / a.flaeche })) fremd += a.flaeche;
    }
    return fremd < 0.5 * k.flaeche;
  });

  let ol: Punkt | null = null, or: Punkt | null = null, ur: Punkt | null = null, ul: Punkt | null = null;
  for (const k of zellen) {
    if (!ol || k.ol.x + k.ol.y < ol.x + ol.y) ol = k.ol;
    if (!ur || k.ur.x + k.ur.y > ur.x + ur.y) ur = k.ur;
    if (!or || k.or.x - k.or.y > or.x - or.y) or = k.or;
    if (!ul || k.ul.x - k.ul.y < ul.x - ul.y) ul = k.ul;
  }
  const voll = (p: Punkt): Punkt => ({ x: (p.x + 0.5) * f, y: (p.y + 0.5) * f });
  let fein: Viereck | null = null;
  if (ol && or && ur && ul) {
    const grob: Viereck = [ol, or, ur, ul];
    fein = aufLinienwerkErweitern(klein, grob) ?? grob;
  }
  // Fehlen an den Ecken Zellen (Linien zu lückenhaft, Ecke abgeschnitten), wird
  // das Viereck aus den Zellen windschief. Ein Bogen ist aber ein Rechteck, und
  // selbst schräg fotografiert bleiben seine Ecken nahe 90°. Ist das Viereck
  // davon weit weg, zählen stattdessen die Ecken des Linienwerks selbst.
  if (!fein || schiefe(fein) > 12) {
    const ausLinien = linienViereck(m, b, h);
    if (ausLinien) {
      const nach = aufLinienwerkErweitern(klein, ausLinien) ?? ausLinien;
      const besser = schiefe(nach) <= schiefe(ausLinien) ? nach : ausLinien;
      if (!fein || schiefe(besser) < schiefe(fein)) fein = besser;
    }
  }
  if (!fein) return null;
  return [voll(fein[0]), voll(fein[1]), voll(fein[2]), voll(fein[3])];
}

/** Größte Abweichung der vier Eckwinkel von 90°, in Grad. */
function schiefe(v: Viereck): number {
  let max = 0;
  for (let i = 0; i < 4; i++) {
    const p = v[i]!, a = v[(i + 3) % 4]!, c = v[(i + 1) % 4]!;
    const w = Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(c.y - p.y, c.x - p.x);
    const grad = Math.abs((((w * 180) / Math.PI) % 360 + 360) % 360);
    max = Math.max(max, Math.abs((grad > 180 ? 360 - grad : grad) - 90));
  }
  return max;
}

/**
 * Das Viereck um alles Linienwerk, unmittelbar aus den Linien: die äußersten
 * Punkte der langen, dünnen Läufe entlang der Diagonalen. Gröber als der Weg
 * über die Zellen (ein langer Strich außerhalb des Bogens zählt mit), aber
 * unabhängig davon, ob die Zellen geschlossen sind.
 */
function linienViereck(m: Uint8Array, b: number, h: number): Viereck | null {
  const kurz = Math.min(b, h);
  const es = kurz / 900;
  const lang = laeufe(ohneDickes(m, b, h), b, h, Math.round(kurz * 0.08), Math.round(kurz * 0.08));
  const punkte = punktLinien(m, b, h, Math.round(kurz * 0.08), Math.round(kurz * 0.08), Math.round(5 * es), Math.round(2 * es) + 1);
  for (let i = 0; i < lang.length; i++) if (punkte[i]) lang[i] = 1;
  let ol: Punkt | null = null, or: Punkt | null = null, ur: Punkt | null = null, ul: Punkt | null = null;
  for (const k of komponenten(verdicken(lang, b, h, 1), b, h, true).liste) {
    if (k.x1 - k.x0 < kurz * 0.3 || k.y1 - k.y0 < kurz * 0.1) continue;
    if (!ol || k.ol.x + k.ol.y < ol.x + ol.y) ol = k.ol;
    if (!ur || k.ur.x + k.ur.y > ur.x + ur.y) ur = k.ur;
    if (!or || k.or.x - k.or.y > or.x - or.y) or = k.or;
    if (!ul || k.ul.x - k.ul.y < ul.x - ul.y) ul = k.ul;
  }
  return ol && or && ur && ul ? [ol, or, ur, ul] : null;
}

/**
 * Zweite Stufe der Blattsuche. Das Viereck aus den Zellen sitzt zu knapp, wo
 * eine Randzelle nicht als Zelle durchging (dicht bedruckter Meldekopf-Kasten,
 * Zeile mit dem Titelbalken). Deshalb das Suchbild mit diesem Viereck grob
 * gerade ziehen — danach laufen die Tabellenlinien waagerecht und senkrecht
 * und lassen sich als lange Läufe greifen — und das Viereck auf alles
 * Linienwerk ausdehnen, das in der Breite zu den Zellen passt.
 */
function aufLinienwerkErweitern(klein: Grau, grob: Viereck): Viereck | null {
  const breite = Math.round((abstand(grob[0], grob[1]) + abstand(grob[3], grob[2])) / 2);
  if (breite < 100) return null;
  const rand = Math.round(breite * 0.25);
  const { bild, zurueck } = entzerrung(klein, grob, breite, rand);
  const { b, h } = bild;
  const roh = tinte(bild, Math.round(Math.max(b, h) / 40), 0.12);
  const m = verdicken(ohneDickes(roh, b, h), b, h, 1);
  const lang = laeufe(m, b, h, Math.round(breite * 0.08), Math.round(breite * 0.04));
  // Auch hier: gepunktete Linien zählen mit (siehe punktLinien).
  const ee = breite / 900;
  const punkte = punktLinien(roh, b, h, Math.round(breite * 0.08), Math.round(breite * 0.04), Math.round(5 * ee), Math.round(2 * ee) + 1);
  for (let i = 0; i < lang.length; i++) if (punkte[i]) lang[i] = 1;
  const spiel = breite * 0.04;
  // Die vier Ecken des Linienwerks, nicht sein umschließendes Rechteck: Das
  // grobe Viereck kann verzogen sein (fehlt im Kasten „Meldekopf" links eine
  // Zelle, sitzt die linke obere Ecke eine Zeile tiefer als die rechte). Ein
  // Rechteck im verzogenen Bild bliebe verzogen; die Ecken der Linien selbst
  // sind es nicht.
  let ol: Punkt | null = null, or: Punkt | null = null, ur: Punkt | null = null, ul: Punkt | null = null;
  for (const k of komponenten(lang, b, h, true).liste) {
    if (k.x1 - k.x0 < breite * 0.2) continue;
    if (k.x0 < rand - spiel || k.x1 > rand + breite + spiel) continue;
    if (!ol || k.ol.x + k.ol.y < ol.x + ol.y) ol = k.ol;
    if (!ur || k.ur.x + k.ur.y > ur.x + ur.y) ur = k.ur;
    if (!or || k.or.x - k.or.y > or.x - or.y) or = k.or;
    if (!ul || k.ul.x - k.ul.y < ul.x - ul.y) ul = k.ul;
  }
  if (!ol || !or || !ur || !ul) return null;
  return [abbilden(zurueck, ol), abbilden(zurueck, or), abbilden(zurueck, ur), abbilden(zurueck, ul)];
}

function loesen(a: number[][], r: number[]): number[] {
  const n = r.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(a[j]![i]!) > Math.abs(a[p]![i]!)) p = j;
    [a[i], a[p]] = [a[p]!, a[i]!];
    [r[i], r[p]] = [r[p]!, r[i]!];
    for (let j = i + 1; j < n; j++) {
      const q = a[j]![i]! / a[i]![i]!;
      for (let k = i; k < n; k++) a[j]![k]! -= q * a[i]![k]!;
      r[j]! -= q * r[i]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = r[i]!;
    for (let k = i + 1; k < n; k++) sum -= a[i]![k]! * x[k]!;
    x[i] = sum / a[i]![i]!;
  }
  return x;
}

/** Homographie, die `von[i]` auf `nach[i]` abbildet (3×3, letztes Element 1). */
function homographie(von: Viereck, nach: Viereck): number[] {
  const a: number[][] = [];
  const r: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = von[i]!;
    const { x: u, y: v } = nach[i]!;
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    r.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    r.push(v);
  }
  return [...loesen(a, r), 1];
}

const abstand = (p: Punkt, q: Punkt): number => Math.hypot(p.x - q.x, p.y - q.y);

/** Wendet eine Homographie auf einen Punkt an. */
function abbilden(m: number[], p: Punkt): Punkt {
  const w = m[6]! * p.x + m[7]! * p.y + 1;
  return { x: (m[0]! * p.x + m[1]! * p.y + m[2]!) / w, y: (m[3]! * p.x + m[4]! * p.y + m[5]!) / w };
}

/** Wie {@link entzerren}, gibt aber auch die Abbildung Ergebnis → Vorlage heraus. */
function entzerrung(g: Grau, v: Viereck, breite: number, rand: number): { bild: Grau; zurueck: number[] } {
  const oben = abstand(v[0], v[1]);
  const unten = abstand(v[3], v[2]);
  const links = abstand(v[0], v[3]);
  const rechts = abstand(v[1], v[2]);
  const hoehe = Math.round((breite * (links + rechts)) / (oben + unten));
  const b = breite + 2 * rand;
  const h = hoehe + 2 * rand;
  const ziel: Viereck = [
    { x: rand, y: rand },
    { x: rand + breite, y: rand },
    { x: rand + breite, y: rand + hoehe },
    { x: rand, y: rand + hoehe },
  ];
  const m = homographie(ziel, v);
  const d = new Uint8Array(b * h).fill(255);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      const w = m[6]! * x + m[7]! * y + 1;
      const sx = (m[0]! * x + m[1]! * y + m[2]!) / w;
      const sy = (m[3]! * x + m[4]! * y + m[5]!) / w;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      if (x0 < 0 || y0 < 0 || x0 >= g.b - 1 || y0 >= g.h - 1) continue;
      const fx = sx - x0;
      const fy = sy - y0;
      const i = y0 * g.b + x0;
      d[y * b + x] =
        (g.d[i]! * (1 - fx) + g.d[i + 1]! * fx) * (1 - fy) +
        (g.d[i + g.b]! * (1 - fx) + g.d[i + g.b + 1]! * fx) * fy;
    }
  }
  return { bild: { b, h, d }, zurueck: m };
}

/**
 * Zieht das Viereck auf ein gerades Bild. `breite` ist die Breite des
 * Vierecks im Ergebnis; ringsum bleibt `rand` Pixel Luft, damit die äußeren
 * Rahmenlinien nicht am Bildrand kleben. Flächen außerhalb der Vorlage werden
 * weiß.
 */
export function entzerren(g: Grau, v: Viereck, breite: number, rand: number): Grau {
  return entzerrung(g, v, breite, rand).bild;
}

export interface Zelle {
  x: number;
  y: number;
  b: number;
  h: number;
  /** Tinten-Pixel im Inneren (ohne die Linien). */
  tinte: number;
  /** Praktisch keine Tinte: hier steht nichts. */
  leer: boolean;
  /** Dunkler Balken mit heller Schrift (Titelzeile). Für die Texterkennung umzukehren, siehe {@link zellBild}. */
  dunkel?: true;
}

/**
 * Wofür eine Tabelle vermutlich steht — allein aus ihrer Form geschlossen:
 * `personal` = gleichmäßige Zeilen mit drei oder mehr Spalten, `qualifikation`
 * = zwei Spalten, `freitext` = eine Spalte, mehrere Zeilen (Sonstiges). Alles
 * Unregelmäßige (Kopf des Bogens, Fahrzeugblöcke, Sofortbedarf) ist `kopf`.
 */
export type TabellenArt = "personal" | "qualifikation" | "freitext" | "kopf";

export interface Tabelle {
  x: number;
  y: number;
  b: number;
  h: number;
  art: TabellenArt;
  /** Zellen zeilenweise, je Zeile von links nach rechts. */
  zeilen: Zelle[][];
}

export interface Raster {
  tabellen: Tabelle[];
  /** Tinten-Maske des entzerrten Bilds (1 = Tinte) — für die Vorschau. */
  maske: Uint8Array;
}

/** Füllt jede Lücke bis `r` Pixel um gesetzte Pixel (Quadrat), in zwei Durchgängen. */
function verdicken(m: Uint8Array, b: number, h: number, r: number): Uint8Array {
  const t = new Uint8Array(b * h);
  for (let y = 0; y < h; y++) {
    let frei = r + 1;
    for (let x = 0; x < b; x++) {
      frei = m[y * b + x] ? 0 : frei + 1;
      if (frei <= r) t[y * b + x] = 1;
    }
    frei = r + 1;
    for (let x = b - 1; x >= 0; x--) {
      frei = m[y * b + x] ? 0 : frei + 1;
      if (frei <= r) t[y * b + x] = 1;
    }
  }
  const aus = new Uint8Array(b * h);
  for (let x = 0; x < b; x++) {
    let frei = r + 1;
    for (let y = 0; y < h; y++) {
      frei = t[y * b + x] ? 0 : frei + 1;
      if (frei <= r) aus[y * b + x] = 1;
    }
    frei = r + 1;
    for (let y = h - 1; y >= 0; y--) {
      frei = t[y * b + x] ? 0 : frei + 1;
      if (frei <= r) aus[y * b + x] = 1;
    }
  }
  return aus;
}

/**
 * Lange gerade Läufe der Maske. Ein Lauf darf um ein Pixel quer wandern (eine
 * Linie liegt nach dem Entzerren selten exakt in einer Pixelzeile).
 */
function laeufe(m: Uint8Array, b: number, h: number, minWaagerecht: number, minSenkrecht: number): Uint8Array {
  const aus = new Uint8Array(b * h);
  const an = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < b && y < h && m[y * b + x] === 1;
  for (let y = 0; y < h; y++) {
    let start = -1;
    for (let x = 0; x <= b; x++) {
      const tinte = x < b && (an(x, y) || an(x, y - 1) || an(x, y + 1));
      if (tinte && start < 0) start = x;
      if (!tinte && start >= 0) {
        if (x - start >= minWaagerecht) for (let i = start; i < x; i++) if (m[y * b + i]) aus[y * b + i] = 1;
        start = -1;
      }
    }
  }
  for (let x = 0; x < b; x++) {
    let start = -1;
    for (let y = 0; y <= h; y++) {
      const tinte = y < h && (an(x, y) || an(x - 1, y) || an(x + 1, y));
      if (tinte && start < 0) start = y;
      if (!tinte && start >= 0) {
        if (y - start >= minSenkrecht) for (let i = start; i < y; i++) if (m[i * b + x]) aus[i * b + x] = 1;
        start = -1;
      }
    }
  }
  return aus;
}

/**
 * Dünne Linien, auch wenn sie nur noch aus Punkten bestehen. Ein Kopierer oder
 * ein Scanner im Schwarz-Weiß-Modus löst feine und graue Linien in Punktreihen
 * auf; als zusammenhängender Lauf ({@link laeufe}) sind sie dann nicht mehr zu
 * greifen. Hier darf ein Lauf Lücken bis `luecke` Pixel haben, solange er
 * insgesamt zu mindestens `DICHTE` aus Tinte besteht — die Lücken werden im
 * Ergebnis geschlossen.
 *
 * Damit Schrift nicht als Linie durchgeht (eine Textzeile ist auch eine Reihe
 * von Tinte mit kleinen Lücken), zählt nur dünne Tinte: quer zur Laufrichtung
 * höchstens `dicke` Pixel stark. Das nimmt die senkrechten Striche der
 * Buchstaben aus der Suche nach waagerechten Linien und umgekehrt.
 */
function punktLinien(
  m: Uint8Array, b: number, h: number,
  minWaagerecht: number, minSenkrecht: number, luecke: number, dicke: number,
): Uint8Array {
  const DICHTE = 0.3;
  const aus = new Uint8Array(b * h);
  // Stärke der Tinte quer zur Laufrichtung, je Pixel.
  const duennW = new Uint8Array(b * h); // dünn in der Senkrechten → Kandidat für waagerechte Linie
  const duennS = new Uint8Array(b * h);
  for (let x = 0; x < b; x++) {
    let start = -1;
    for (let y = 0; y <= h; y++) {
      const an = y < h && m[y * b + x] === 1;
      if (an && start < 0) start = y;
      if (!an && start >= 0) {
        if (y - start <= dicke) for (let i = start; i < y; i++) duennW[i * b + x] = 1;
        start = -1;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    let start = -1;
    for (let x = 0; x <= b; x++) {
      const an = x < b && m[y * b + x] === 1;
      if (an && start < 0) start = x;
      if (!an && start >= 0) {
        if (x - start <= dicke) for (let i = start; i < x; i++) duennS[y * b + i] = 1;
        start = -1;
      }
    }
  }
  // Ein Durchgang je Richtung: `n` Stellen entlang des Laufs, `quer` Nachbarreihen.
  const durchgang = (
    d: Uint8Array, laenge: number, reihen: number, min: number,
    ort: (reihe: number, stelle: number) => number,
  ): void => {
    for (let r = 0; r < reihen; r++) {
      let start = -1, letzte = -1, menge = 0;
      const schliessen = (): void => {
        const n = letzte - start + 1;
        if (start >= 0 && n >= min && menge >= n * DICHTE) {
          for (let i = start; i <= letzte; i++) {
            const p = ort(r, i);
            const nachbar = (r > 0 && d[ort(r - 1, i)]) || (r < reihen - 1 && d[ort(r + 1, i)]);
            if (d[p] || !nachbar) aus[p] = 1;
          }
        }
        start = -1;
        menge = 0;
      };
      for (let i = 0; i < laenge; i++) {
        const tinte = d[ort(r, i)] || (r > 0 && d[ort(r - 1, i)]) || (r < reihen - 1 && d[ort(r + 1, i)]);
        if (!tinte) continue;
        if (start >= 0 && i - letzte - 1 > luecke) schliessen();
        if (start < 0) start = i;
        letzte = i;
        menge++;
      }
      schliessen();
    }
  };
  durchgang(duennW, b, h, minWaagerecht, (y, x) => y * b + x);
  durchgang(duennS, h, b, minSenkrecht, (x, y) => y * b + x);
  return aus;
}

/**
 * Zerlegt ein entzerrtes Bild in Tabellen und Zellen.
 *
 * Alle Längen hängen an `e` = Bildbreite / 1000, damit dieselben Regeln für
 * jede Auflösung gelten.
 */
export function raster(g: Grau): Raster {
  const { b, h } = g;
  const e = b / 1000;
  const maske = tinte(g, Math.round(14 * e), 0.15);

  // 1. Linien: lange Läufe, die zu einem breiten Geflecht gehören. Das wirft
  //    Ausfüllstriche („____"), Kästchen und Handschrift wieder hinaus.
  const lang = laeufe(maske, b, h, Math.round(30 * e), Math.round(22 * e));
  // Dazu Linien, die der Scanner in Punkte aufgelöst hat.
  const punkte = punktLinien(maske, b, h, Math.round(30 * e), Math.round(22 * e), Math.round(5 * e), Math.round(3 * e) + 1);
  for (let i = 0; i < lang.length; i++) if (punkte[i]) lang[i] = 1;
  const geflecht = komponenten(lang, b, h, true);
  const istTabelle = geflecht.liste.map((k) => k.x1 - k.x0 >= b * 0.2);
  const linien = new Uint8Array(b * h);
  for (let i = 0; i < linien.length; i++) {
    const nr = geflecht.marken[i]!;
    if (nr >= 0 && istTabelle[nr]) linien[i] = 1;
  }
  const wand = verdicken(linien, b, h, Math.max(1, Math.round(e)));

  // 2. Zellen: weiße Flächen, die ganz von Linien umschlossen sind.
  const frei = new Uint8Array(b * h);
  for (let i = 0; i < frei.length; i++) frei[i] = wand[i] ? 0 : 1;
  const flaechen = komponenten(frei, b, h, false);
  // Tinte, die nicht Linie ist. Gezählt wird je Pixel, nicht als Differenz
  // zweier Summen: Die Wand ist dicker als die Linie, und bei einer leicht
  // schiefen Zeile ragt sie in das Rechteck der Zelle. Die Differenz zog dann
  // mehr ab, als Tinte da war, und eine breite, beschriebene Zelle galt als leer.
  const schrift = new Uint8Array(b * h);
  for (let i = 0; i < schrift.length; i++) schrift[i] = maske[i] && !wand[i] ? 1 : 0;
  const schriftSumme = summenfeld(schrift, b, h);
  const innen = Math.round(2 * e);

  const tabellen: (Tabelle & { zellen: Zelle[] })[] = [];
  geflecht.liste.forEach((k, nr) => {
    if (!istTabelle[nr]) return;
    tabellen.push({ x: k.x0, y: k.y0, b: k.x1 - k.x0 + 1, h: k.y1 - k.y0 + 1, art: "kopf", zeilen: [], zellen: [] });
  });

  for (const f of flaechen.liste) {
    if (f.x0 === 0 || f.y0 === 0 || f.x1 === b - 1 || f.y1 === h - 1) continue; // Umgebung des Bogens
    const fb = f.x1 - f.x0 + 1;
    const fh = f.y1 - f.y0 + 1;
    if (fb < 10 * e || fh < 7 * e) continue;
    if (f.flaeche < 0.6 * fb * fh) continue;
    const mx = f.x0 + fb / 2;
    const my = f.y0 + fh / 2;
    const tabelle = tabellen.find((t) => mx >= t.x && mx <= t.x + t.b && my >= t.y && my <= t.y + t.h);
    if (!tabelle) continue;
    const x0 = f.x0 + innen, y0 = f.y0 + innen, x1 = f.x1 + 1 - innen, y1 = f.y1 + 1 - innen;
    const menge = rechteckSumme(schriftSumme, b, x0, y0, x1, y1);
    tabelle.zellen.push({ x: f.x0, y: f.y0, b: fb, h: fh, tinte: menge, leer: menge < 20 * e * e });
  }

  // 2b. Dunkle Balken mit heller Schrift (die Titelzeile „Erfassungsbogen …").
  //     Für die Zellensuche sind sie Wand; als Zelle zählen sie trotzdem, weil
  //     in der THW-Vorlage dort der Typ der Einheit steht.
  //     Gemessen an einem weiten Umfeld: Im Fenster der Tintenmaske oben ist
  //     das Innere einer großen dunklen Fläche nicht dunkler als ihre Umgebung.
  const rk = Math.max(2, Math.round(3 * e));
  const dunkelMaske = tinte(g, Math.round(150 * e), 0.4);
  const maskenSumme = summenfeld(dunkelMaske, b, h);
  const kern = new Uint8Array(b * h);
  const voll = (2 * rk + 1) * (2 * rk + 1);
  for (let y = rk; y < h - rk; y++) {
    for (let x = rk; x < b - rk; x++) {
      if (dunkelMaske[y * b + x] && rechteckSumme(maskenSumme, b, x - rk, y - rk, x + rk + 1, y + rk + 1) === voll) kern[y * b + x] = 1;
    }
  }
  for (const k of komponenten(kern, b, h, false).liste) {
    const kb = k.x1 - k.x0 + 1 + 2 * rk;
    const kh = k.y1 - k.y0 + 1 + 2 * rk;
    if (kb < 150 * e || kh < 14 * e || kh > 80 * e || k.flaeche < 0.35 * kb * kh) continue;
    const x0 = k.x0 - rk, y0 = k.y0 - rk;
    const tabelle = tabellen.find((t) => x0 + kb / 2 >= t.x && x0 + kb / 2 <= t.x + t.b && y0 + kh / 2 >= t.y && y0 + kh / 2 <= t.y + t.h);
    if (!tabelle) continue;
    const hell = kb * kh - rechteckSumme(maskenSumme, b, x0, y0, x0 + kb, y0 + kh);
    // Die Innenflächen der hellen Buchstaben („o", „e") sind keine Zellen.
    tabelle.zellen = tabelle.zellen.filter((z) => {
      const mx = z.x + z.b / 2, my = z.y + z.h / 2;
      return z.dunkel || mx < x0 || mx > x0 + kb || my < y0 || my > y0 + kh;
    });
    tabelle.zellen.push({ x: x0, y: y0, b: kb, h: kh, tinte: hell, leer: hell < 20 * e * e, dunkel: true });
  }

  // 3. Zeilen bilden und die Form der Tabelle benennen.
  const aus: Tabelle[] = [];
  for (const t of tabellen.sort((p, q) => p.y - q.y)) {
    if (!t.zellen.length) continue;
    const zeilen: Zelle[][] = [];
    for (const z of t.zellen.sort((p, q) => p.y - q.y || p.x - q.x)) {
      const letzte = zeilen[zeilen.length - 1];
      const mitte = z.y + z.h / 2;
      if (letzte && mitte > letzte[0]!.y && mitte < letzte[0]!.y + letzte[0]!.h) letzte.push(z);
      else zeilen.push([z]);
    }
    zeilen.forEach((z) => z.sort((p, q) => p.x - q.x));
    // Maßgeblich ist die zweite Zeile, nicht die erste: Die erste ist bei den
    // gleichmäßigen Tabellen der gedruckte Spaltenkopf. Er wird nicht gelesen,
    // und in kleinen Fotos verschmelzen dort Zellen, weil fette Schrift an
    // einer Trennlinie klebt. Die Datenzeilen darunter müssen alle passen.
    const muster = zeilen[1] ?? zeilen[0]!;
    const spalten = muster.length;
    const gleichmaessig =
      zeilen.length >= 2 &&
      zeilen[0]!.length <= spalten &&
      zeilen.slice(1).every((z) => z.length === spalten && z.every((c, i) => Math.abs(c.x - muster[i]!.x) < 6 * e));
    let art: TabellenArt = "kopf";
    if (gleichmaessig) art = spalten >= 3 ? "personal" : spalten === 2 ? "qualifikation" : "freitext";
    aus.push({ x: t.x, y: t.y, b: t.b, h: t.h, art, zeilen });
  }
  return { tabellen: aus, maske };
}

/** Bildausschnitt einer Zelle (für die Texterkennung und die Anzeige neben dem Eingabefeld). */
export function ausschnitt(g: Grau, z: { x: number; y: number; b: number; h: number }, rand = 0): Grau {
  const x0 = Math.max(0, z.x - rand);
  const y0 = Math.max(0, z.y - rand);
  const b = Math.min(g.b, z.x + z.b + rand) - x0;
  const h = Math.min(g.h, z.y + z.h + rand) - y0;
  const d = new Uint8Array(b * h);
  for (let y = 0; y < h; y++) d.set(g.d.subarray((y0 + y) * g.b + x0, (y0 + y) * g.b + x0 + b), y * b);
  return { b, h, d };
}

/** Ausschnitt einer Zelle für die Texterkennung: knapp innerhalb der Linien, dunkle Balken umgekehrt (helle Schrift → dunkle). */
export function zellBild(g: Grau, z: Zelle): Grau {
  const a = ausschnitt(g, z, -4);
  if (z.dunkel) for (let i = 0; i < a.d.length; i++) a.d[i] = 255 - a.d[i]!;
  return a;
}

/**
 * Bereitet einen Ausschnitt für die Texterkennung auf: Beleuchtung ausgleichen
 * (jeder Pixel im Verhältnis zum hellsten Grau seiner Umgebung, damit ein
 * Schatten nicht als Tinte zählt), Kontrast spreizen und auf `faktor`
 * vergrößern. Tesseract liest Schrift am sichersten, wenn Großbuchstaben etwa
 * 30 Pixel hoch sind; im entzerrten Foto sind es oft nur 12 bis 20.
 */
export function fuerTexterkennung(g: Grau, faktor: number): Grau {
  const { b, h, d } = g;
  // Papierton: örtlicher Mittelwert in einem Fenster, das größer ist als ein Buchstabe.
  const r = Math.max(8, Math.round(Math.min(b, h) / 2));
  const s = summenfeld(d, b, h);
  const flach = new Float32Array(b * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < b; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(b, x + r + 1);
      const mittel = rechteckSumme(s, b, x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0));
      // 0,55 = sicher Tinte, 0,95 = sicher Papier
      flach[y * b + x] = Math.min(1, Math.max(0, (d[y * b + x]! / mittel - 0.55) / 0.4));
    }
  }
  const zb = Math.round(b * faktor), zh = Math.round(h * faktor);
  const aus = new Uint8Array(zb * zh);
  for (let y = 0; y < zh; y++) {
    const sy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / faktor - 0.5));
    const y0 = Math.floor(sy), fy = sy - y0;
    for (let x = 0; x < zb; x++) {
      const sx = Math.min(b - 1.001, Math.max(0, (x + 0.5) / faktor - 0.5));
      const x0 = Math.floor(sx), fx = sx - x0;
      const i = y0 * b + x0;
      aus[y * zb + x] =
        255 *
        ((flach[i]! * (1 - fx) + flach[i + 1]! * fx) * (1 - fy) +
          (flach[i + b]! * (1 - fx) + flach[i + b + 1]! * fx) * fy);
    }
  }
  return { b: zb, h: zh, d: aus };
}

/** Vergrößerung für {@link fuerTexterkennung}, bezogen auf die Breite des entzerrten Bilds. */
export const texterkennungFaktor = (bildBreite: number): number => Math.max(1, 3400 / bildBreite);

/** Eine Zelle mit nur einer Textzeile? (Dann liest Tesseract im Zeilenmodus deutlich sicherer.) */
export const einzeilig = (z: { h: number }, bildBreite: number): boolean => z.h < bildBreite * 0.05;

/** Breite des Linienwerks im entzerrten Bild. 2000 px reichen, um 8-pt-Schrift sicher zu lesen. */
export const ENTZERRT_BREITE = 2000;
export const ENTZERRT_RAND = 24;

/** Der ganze Weg: Foto → entzerrtes Bild + Raster. `null`, wenn kein Bogen zu finden ist. */
export function bogenLesen(foto: Grau): { viereck: Viereck; bild: Grau; raster: Raster } | null {
  const viereck = blattFinden(foto);
  if (!viereck) return null;
  // Nicht über die Auflösung der Vorlage hinaus vergrößern — das erfindet nur Unschärfe.
  const vorhanden = Math.max(abstand(viereck[0], viereck[1]), abstand(viereck[3], viereck[2]));
  const breite = Math.round(Math.min(ENTZERRT_BREITE, Math.max(800, vorhanden)));
  const bild = entzerren(foto, viereck, breite, ENTZERRT_RAND);
  return { viereck, bild, raster: raster(bild) };
}

/** Bild um 90° im Uhrzeigersinn drehen — für Fotos, die quer oder auf dem Kopf aufgenommen wurden. */
export function gedreht(g: Grau): Grau {
  const d = new Uint8Array(g.d.length);
  const b = g.h;
  for (let y = 0; y < g.h; y++) {
    const ziel = b - 1 - y;
    for (let x = 0; x < g.b; x++) d[x * b + ziel] = g.d[y * g.b + x]!;
  }
  return { b, h: g.b, d };
}
