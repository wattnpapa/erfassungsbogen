/**
 * Die Stärke als Figur auf der Bühne (Übersicht und „Weitermachen"): vier Zahlen
 * mit ihrem Namen darunter, die Gesamtzahl am kräftigsten. Der Text bleibt
 * „0 / 2 / 7 // 9" wie im Meldeweg; die Namen kommen aus `data-name`
 * (index.html, .staerke-figur), damit Kopieren und Vorlesen die Schreibweise
 * nicht zerlegen.
 */

import type { CSSProperties } from "react";
import { STAERKE_LEGENDE, staerkeVorlesen } from "./schritte/bausteine";

export function StaerkeFigur({ s }: { s: { fuehrer: number; unterfuehrer: number; mannschaft: number; gesamt: number } }) {
  const ziffern = `${s.fuehrer}${s.unterfuehrer}${s.mannschaft}${s.gesamt}`.length;
  return (
    <strong className="staerke-figur" style={{ "--ziffern": ziffern } as CSSProperties} role="img" title={STAERKE_LEGENDE} aria-label={`Stärke: ${staerkeVorlesen(s)}`}>
      <span data-name="Führer">{s.fuehrer}</span>
      <i> / </i>
      <span data-name="Unterführer">{s.unterfuehrer}</span>
      <i> / </i>
      <span data-name="Mannschaft">{s.mannschaft}</span>
      <i> // </i>
      <span data-name="Gesamt" className="gesamt">{s.gesamt}</span>
    </strong>
  );
}
