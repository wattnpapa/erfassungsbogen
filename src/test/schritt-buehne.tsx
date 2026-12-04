/**
 * Kleine Bühne für die Schritt-Komponenten: hält den Bogen im Zustand, damit
 * ein Test einen Schritt so bedienen kann wie die App ihn einhängt
 * (`bogen` + `aendern`), ohne die ganze Anwendung zu rendern.
 */

import { useEffect, useState, type ComponentType } from "react";
import type { Erfassungsbogen } from "@bos/eeb-format/model";
import { neuerBogen } from "../app/hilfen";
import { Dialogschicht } from "../app/dialoge";
import type { SchrittProps } from "../app/schritte";

export function SchrittBuehne(props: {
  komponente: ComponentType<SchrittProps>;
  /** Abweichender Startbogen; ohne Angabe ein frischer (THW, leer). */
  bogen?: Erfassungsbogen;
  /** Sieht jeden Bogenstand nach einer Änderung — für Tests, die prüfen, WAS gespeichert wird. */
  beobachten?: (b: Erfassungsbogen) => void;
  /** Feld, zu dem ein Prüfpunkt gerade führt (wie `zielFeld` in der App). */
  zielFeld?: string;
}) {
  const { komponente: Schritt, beobachten } = props;
  const [bogen, setBogen] = useState<Erfassungsbogen>(() => props.bogen ?? neuerBogen());
  useEffect(() => {
    beobachten?.(bogen);
  }, [bogen, beobachten]);
  return (
    <>
      <Schritt bogen={bogen} aendern={(patch) => setBogen((b) => ({ ...b, ...patch }))} zielFeld={props.zielFeld} />
      {/* Wie in der App: Rückfragen brauchen die Dialogschicht, sonst wartet ein
          `await frageJaNein(...)` im Schritt für immer. */}
      <Dialogschicht />
    </>
  );
}
