// Xem nhanh một khung của cảnh chữ: node peek.mjs ten-canh giay
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { EXE } from "./recorder.mjs";
const [name, t] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(resolve("scenes.html")).href + "#" + name);
await p.evaluate(() => window.__ready);
await p.evaluate((x) => window.__seek(x), Number(t));
await p.screenshot({ path: `check/peek-${name}.png`, scale: "css" });
await b.close();
