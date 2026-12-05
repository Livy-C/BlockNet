// Preload: the ONLY bridge between the shell UI and the desktop host.
// Keep it tiny. Nothing here may evaluate remote strings or expose Node APIs.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("blockroomsBridge", {
  isDesktop: true,
  platform: process.platform,
  runtime: "electron " + process.versions.electron,
  /** Bing results HTML for a query only; the host refuses arbitrary URLs. */
  searchWeb: (query) => ipcRenderer.invoke("search:web", query),
  onDeepLink(callback) {
    const handler = (_event, url) => callback(url);
    ipcRenderer.on("deep-link", handler);
    return () => ipcRenderer.removeListener("deep-link", handler);
  },
  windowControls: {
    minimize: () => ipcRenderer.send("window:minimize"),
    toggleMaximize: () => ipcRenderer.send("window:toggle-maximize"),
    close: () => ipcRenderer.send("window:close"),
  },
});