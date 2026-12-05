// Smoke-test preload: replaces the Electron search:web bridge with a fixed Bing
// page so the merge/interleave logic can be asserted without touching the network.
const { contextBridge } = require("electron");

function page(count, offset) {
  const blocks = Array.from({ length: count }, (_, index) => {
    const n = offset + index + 1;
    return (
      '  <li class="b_algo"><h2><a href="https://outside-' +
      n +
      '.example/wiki/houshi">后室 外部资料 ' +
      n +
      '</a></h2><div class="b_caption"><p>外部索引结果 ' +
      n +
      "，用于验证交错排序与结果上限。</p></div></li>"
    );
  });
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>Bing</title></head><body>\n<ol id="b_results">\n' +
    blocks.join("\n") +
    "\n</ol>\n</body></html>"
  );
}
// Two pages: 24 original hits + 10 related-query hits. The renderer keeps every
// hit and paginates the merged list ten rows at a time.
const PAGE_ONE = page(24, 0);
const PAGE_TWO = page(10, 24);

let lastQuery = "";

contextBridge.exposeInMainWorld("blockroomsBridge", {
  isDesktop: true,
  platform: "win32",
  runtime: "smoke",
  windowControls: { minimize() {}, toggleMaximize() {}, close() {} },
  onDeepLink() {
    return () => {};
  },
  lastSearchQuery() {
    return lastQuery;
  },
  async searchWeb(query) {
    lastQuery = query;
    return {
      ok: true,
      pages: [
        { html: PAGE_ONE, query },
        { html: PAGE_TWO, query: query + " 相关" },
      ],
    };
  },
});
