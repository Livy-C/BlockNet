// Capture stills of every key screen, for docs and for checking the build.
// Usage: node scripts/shoot.mjs [outDir]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const electronPath = require("electron");
const root = process.cwd();
const outDir = path.resolve(process.argv[2] || "docs/screenshots");

// Reaching a populated chrome://history needs a few real navigations first; the
// host runs this snippet inside the renderer before it captures the frame.
const HISTORY_STEPS = `
    const api = window.__blocknet;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    api.actions.navigate('blr://blockrooms.database?record=level-11');
    await wait(900);
    api.actions.navigate('blr://blockrooms.forum');
    await wait(900);
    api.actions.navigate('chrome://settings');
    await wait(900);
    api.actions.navigate('chrome://history');
    await wait(900);
`;
const HISTORY_VISITS = `(async () => {${HISTORY_STEPS}})();`;
const HISTORY_SEARCH_SETUP = `(async () => {${HISTORY_STEPS}
    const input = document.querySelector('.history__search input');
    if (!input) return;
    const proto = window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, '论坛');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(350);
})();`;

const shots = [
  { name: "01-home", url: "http://blocknet.search", delay: 1600 },
  { name: "02-search", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4%E6%98%AF%E4%BB%80%E4%B9%88", delay: 6000 },
  { name: "03-database", url: "blr://blockrooms.database", delay: 2200 },
  { name: "04-database-record", url: "blr://blockrooms.database?record=level-11", delay: 2200 },
  { name: "05-error", url: "http://nowhere.invalid", delay: 1600 },
  { name: "06-blank", url: "about:blank", delay: 3200 },
  { name: "07-note", url: "file:///C:/Users/Public/Documents/README.txt", delay: 1600 },
  { name: "08-settings", url: "chrome://settings", delay: 1600 },
  { name: "09-database-director", url: "blr://blockrooms.database", delay: 2200, args: ["--director"] },
  { name: "11-mobile-home", url: "http://blocknet.search", delay: 1800, args: ["--size=390x844"] },
  { name: "13-search-bing", url: "http://blocknet.search/find?q=backrooms", delay: 6000 },
  { name: "17-search-many", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4", delay: 6500 },
  { name: "18-search-page2", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4&page=2", delay: 6500 },
  { name: "19-search-pager", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4&page=2", delay: 6500, scroll: true },
  { name: "20-search-mobile-pager", url: "http://blocknet.search/find?q=backrooms&page=2", delay: 6000, args: ["--size=390x844"], scroll: true },
  { name: "14-notfound", url: "http://wiki.backroomszh.org.blocknet/", delay: 1800 },
  { name: "15-search-bing-mobile", url: "http://blocknet.search/find?q=backrooms", delay: 6000, args: ["--size=390x844"] },
  { name: "12-mobile-database", url: "blr://blockrooms.database?record=level-5", delay: 2000, args: ["--size=390x844"] },
  // 200ms after boot the database navigation is still in flight: spinner, stop
  // button and the 正在加载 status bubble are all live.
  { name: "16-loading", url: "http://blocknet.search", delay: 200, args: ["--scene=database"] },
  { name: "21-forum-home", url: "blr://blockrooms.forum", delay: 2200 },
  { name: "22-forum-thread", url: "blr://blockrooms.forum/t/3441", delay: 2200 },
  { name: "23-forum-compose", url: "blr://blockrooms.forum/new?board=new-levels", delay: 2000 },
  { name: "24-forum-search", url: "blr://blockrooms.forum/search?q=" + encodeURIComponent("宁静小村"), delay: 2200 },
  { name: "25-forum-mobile", url: "blr://blockrooms.forum", delay: 2000, args: ["--size=390x844"] },
  { name: "26-forum-void", url: "blr://blockrooms.forum/t/0000", delay: 1800 },
  { name: "27-ie6-home", url: "http://blocknet.search", delay: 1800, args: ["--layout=ie6"] },
  { name: "28-ie6-database", url: "blr://blockrooms.database", delay: 2400, args: ["--layout=ie6"] },
  { name: "29-ie6-forum", url: "blr://blockrooms.forum", delay: 2200, args: ["--layout=ie6"] },
  { name: "30-ie6-mobile", url: "http://blocknet.search", delay: 1800, args: ["--layout=ie6", "--size=390x844"] },
  { name: "31-ie6-search", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4", delay: 6500, args: ["--layout=ie6"] },
  { name: "32-ie6-pager", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4&page=2", delay: 6500, args: ["--layout=ie6"], scroll: true },
  { name: "33-ie6-search-mobile", url: "http://blocknet.search/find?q=%E5%90%8E%E5%AE%A4", delay: 6500, args: ["--layout=ie6", "--size=390x844"] },
  { name: "34-history", url: "http://blocknet.search", delay: 1400, setup: HISTORY_VISITS },
  { name: "35-history-search", url: "http://blocknet.search", delay: 1400, setup: HISTORY_SEARCH_SETUP },
  { name: "36-history-mobile", url: "http://blocknet.search", delay: 1400, args: ["--size=390x844"], setup: HISTORY_VISITS },
];

fs.mkdirSync(outDir, { recursive: true });

function capture(shot) {
  return new Promise((resolve) => {
    const target = path.join(outDir, shot.name + ".png");
    const env = { ...process.env, BLOCKNET_SHOT: target, BLOCKNET_SHOT_DELAY: String(shot.delay) };
    if (shot.scroll) env.BLOCKNET_SHOT_SCROLL = "bottom";
    if (shot.setup) env.BLOCKNET_SHOT_SETUP = shot.setup;
    delete env.ELECTRON_RUN_AS_NODE;
    delete env.VITE_DEV_SERVER_URL;
    const args = [".", ...(shot.args || [])];
    if (shot.url) args.push("--url=" + shot.url);
    const child = spawn(electronPath, args, { cwd: root, stdio: "ignore", env });
    const timer = setTimeout(() => child.kill(), 20000);
    child.on("exit", (code) => {
      clearTimeout(timer);
      const ok = fs.existsSync(target) && fs.statSync(target).size > 2000;
      console.log((ok ? "[shot] " : "[shot] MISS ") + path.relative(root, target) + " (" + code + ")");
      resolve(ok);
    });
  });
}

let failed = 0;
for (const shot of shots) {
  if (!(await capture(shot))) failed += 1;
}
console.log(failed ? "\n" + failed + " shot(s) failed" : "\nall shots captured");
process.exit(failed ? 1 : 0);