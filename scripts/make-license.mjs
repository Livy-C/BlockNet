// NSIS license page reads its file as ANSI unless it starts with a UTF-16LE
// BOM (the Unicode installer understands that). Keep build/license.txt as plain
// UTF-8 so it stays editable in git, and generate build/license.nsis.txt from it.
//
// Wired into scripts/pack-win.mjs so "pnpm pack:win" / "pnpm dist" always
// regenerate the NSIS copy before electron-builder runs.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const source = path.join(root, "build", "license.txt");
const target = path.join(root, "build", "license.nsis.txt");

const text = readFileSync(source, "utf8");
const bom = Buffer.alloc(2);
bom.writeUInt16LE(0xfeff, 0);
const body = Buffer.from(text, "utf16le");

if (!text.trim()) {
  console.error("[license] " + source + " is empty");
  process.exit(1);
}

writeFileSync(target, Buffer.concat([bom, body]));
console.log("[license] wrote " + path.relative(root, target) + " (" + (bom.length + body.length) + " bytes, UTF-16LE)");
