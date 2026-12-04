/*
 * Rahmen um den Worker der Texterkennung (Tesseract) für „Papierbogen einlesen".
 *
 * Tesseract holt sein Sprachmodell mit fetch(). Die Desktop-App läuft über
 * file://, und dort ist fetch gesperrt; außerdem soll die Texterkennung nie
 * von sich aus eine Adresse abrufen. Deshalb bekommt dieser Worker das
 * Sprachmodell als Bytes von der Seite (scan-texterkennung.ts) und reicht es
 * Tesseract, sobald es danach fragt.
 *
 * Die Seite schickt als Erstes { eebStart: { worker, sprache } }: die Adresse
 * des eigentlichen Tesseract-Workers (nur vom eigenen Ursprung) und die Bytes.
 * Er wird noch in derselben Nachricht geladen; so hört er schon zu, wenn die
 * nächste Nachricht (von Tesseract selbst) ankommt. Die Adresse steht bewusst
 * nicht in der eigenen (etwa hinter einem #): Liefert der Service Worker diese
 * Datei aus seinem Vorrat, geht alles hinter dem Dateinamen verloren.
 *
 * Klassisches Skript ohne Importe, weil Tesseract den Worker ohne
 * { type: "module" } startet.
 */
(function () {
  "use strict";
  var sprache = null;
  self.fetch = function (ziel) {
    var adresse = typeof ziel === "string" ? ziel : ziel && ziel.url;
    if (sprache && typeof adresse === "string" && /\/deu\.traineddata\.gz$/.test(adresse)) {
      return Promise.resolve(new Response(sprache, { status: 200 }));
    }
    // Alles andere bleibt aus: Die Texterkennung ruft keine Adressen ab.
    return Promise.reject(new TypeError("Die Texterkennung ruft keine Adressen ab: " + adresse));
  };
  self.addEventListener("message", function start(e) {
    var auftrag = e.data && e.data.eebStart;
    if (!auftrag) return;
    e.stopImmediatePropagation();
    self.removeEventListener("message", start);
    var hier = self.location;
    var kern = new URL(String(auftrag.worker), hier.href);
    if (kern.protocol !== hier.protocol || kern.host !== hier.host || kern.pathname === hier.pathname) {
      throw new Error("Texterkennung: Adresse abgelehnt.");
    }
    sprache = auftrag.sprache;
    importScripts(kern.href);
  });
})();
