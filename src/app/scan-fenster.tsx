/**
 * Rahmen für „Papierbogen einlesen" (Foto oder Scan eines ausgefüllten Bogens
 * ohne lesbaren QR-Code) — der Teil, der im Startbündel steckt. Bildverarbeitung,
 * Texterkennung und die Felder zum Gegenlesen laden beim ersten Öffnen nach
 * (scan-ui.tsx).
 */
import { lazy, type ComponentProps } from "react";
import { Fenster } from "./personalstamm-fenster";

const ScanInhalt = lazy(() => import("./scan-ui").then((m) => ({ default: m.ScanInhalt })));

export function ScanFenster({ offen, onSchliessen, ...inhalt }: {
  offen: boolean;
  onSchliessen: () => void;
} & ComponentProps<typeof ScanInhalt>) {
  return (
    <Fenster offen={offen} titel="Papierbogen einlesen" klasse="stamm-dialog scan-dialog" onSchliessen={onSchliessen}>
      <ScanInhalt {...inhalt} />
    </Fenster>
  );
}
