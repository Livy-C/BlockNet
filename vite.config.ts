import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" keeps asset URLs relative so the same build works from
// file:// (Electron), https://appassets.androidplatform.net (Android) and a web server.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    // Android 10 ships an older WebView; keep the bundle conservative.
    target: "chrome87",
    sourcemap: false,
    assetsInlineLimit: 8192,
  },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
});
