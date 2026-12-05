// Captures the bookmark bar / manager shots for the README. Loads the built
// renderer, seeds a few bookmarks through the real engine, then screenshots.
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "docs", "screenshots", "bm");
const profile = path.join(os.tmpdir(), "blocknet-bookmark-shots");

if (fs.existsSync(profile)) fs.rmSync(profile, { recursive: true, force: true });
app.setPath("userData", profile);

// Without this, destroying the first captured window quits the app and every
// later loadFile() fails with ERR_FAILED.
app.on("window-all-closed", () => {});

const SHOTS = [
  { name: "01-bar-desktop", width: 1008, height: 655, url: "http://blocknet.search/" },
  { name: "02-bar-mobile", width: 390, height: 844, url: "http://blocknet.search/" },
  { name: "03-manager", width: 1024, height: 720, url: "chrome://bookmarks/" },
];

const SEED = [
  ["http://blocknet.search/", "BlockNet"],
  ["http://blocknet.search/about", "关于 BlockNet"],
  ["blockrooms://level/1", "第一层：接待室"],
  ["http://localhost:3000/", "本地站点"],
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function capture(shot) {
  const win = new BrowserWindow({
    width: shot.width,
    height: shot.height,
    useContentSize: true,
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  await win.loadFile(path.join(root, "dist", "index.html"), { query: { url: shot.url } });
  await wait(700);
  await win.webContents.executeJavaScript(`
    (() => {
      const api = window.__blocknet;
      if (!api) return "no-api";
      const seed = ${JSON.stringify(SEED)};
      for (const [url, title] of seed) {
        const has = api.getState().bookmarks.some((b) => b.url === url);
        if (!has) api.actions.toggleBookmark(url, title);
      }
      api.actions.navigate(${JSON.stringify(shot.url)});
      return api.getState().bookmarks.length;
    })()
  `);
  await wait(1400);
  const image = await win.webContents.capturePage();
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, shot.name + ".png"), image.toPNG());
  console.log("[bm-shot] " + shot.name + " " + shot.width + "x" + shot.height);
  win.destroy();
}

app.whenReady().then(async () => {
  try {
    for (const shot of SHOTS) await capture(shot);
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
