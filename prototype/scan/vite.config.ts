import { defineConfig } from "vite";

// Eigene, kleine Konfiguration: der Prototyp teilt sich mit der App nur die
// Werkzeuge (vite, tsx aus dem node_modules der Repo-Wurzel), nicht den Build.
export default defineConfig({
  root: import.meta.dirname,
  publicDir: "public",
  server: { port: 5199, strictPort: true },
  optimizeDeps: { include: ["tesseract.js"] },
});
