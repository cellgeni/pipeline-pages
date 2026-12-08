#!/usr/bin/env node
/* Open a built page in headless Chrome, report runtime errors, run checks/check.js (pdCheck) and take screenshots.
   No dependencies: Node 22+ (built-in WebSocket) and a local Chrome.

     node framework/checks/render.mjs dist/nf-scautoqc.html                 # errors + pdCheck in light and dark
     node framework/checks/render.mjs dist/nf-scautoqc.html --shot out      # also out-light.png, out-dark.png (1440 × 900, full page)
     node framework/checks/render.mjs dist/x.html --eval "tourFrames().length"
     node framework/checks/render.mjs dist/x.html --width 390 --height 844 --eval "goStep(2)" --shot out --viewport   # a phone screen, as left by --eval

   Exit code 1 when the page throws, logs an error, or pdCheck() is not ok. */
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {readFile, writeFile, mkdtemp, rm} from "node:fs/promises";
import {existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join, resolve, basename, extname} from "node:path";
import {fileURLToPath} from "node:url";

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const page = args.find(a => !a.startsWith("--") && !["--shot", "--eval", "--width", "--height"].includes(args[args.indexOf(a) - 1]));
if (!page) { console.error("usage: render.mjs <page.html> [--shot prefix] [--eval expr] [--width 1440] [--height 900] [--no-check] [--viewport]"); process.exit(2); }
const W = +(opt("--width") || 1440), H = +(opt("--height") || 900);
const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME || ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(existsSync);
if (!CHROME) { console.error("no Chrome found: set CHROME=/path/to/chrome"); process.exit(2); }

// serve the page's folder over http (check.js is fetched from the same origin)
const root = dirname(resolve(page));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png"};
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  const file = p === "/__check.js" ? join(HERE, "check.js") : join(root, p);
  let body; try { body = await readFile(file); } catch { res.writeHead(404); return res.end(); }   // read first: a missing file is a clean 404
  res.writeHead(200, {"content-type": TYPES[extname(file)] || "application/octet-stream"}); res.end(body);
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/${basename(page)}`;

const prof = await mkdtemp(join(tmpdir(), "pd-chrome-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "--no-first-run", "--hide-scrollbars", `--window-size=${W},${H}`, "about:blank"], {stdio: ["ignore", "ignore", "pipe"]});
const wsUrl = await new Promise((ok, no) => {
  let buf = ""; chrome.stderr.on("data", d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) ok(m[1]); });
  setTimeout(() => no(new Error("Chrome did not start")), 15000);
});
const ver = await (await fetch(wsUrl.replace("ws://", "http://").replace(/\/devtools.*/, "/json/version"))).json();
const targets = await (await fetch(wsUrl.replace("ws://", "http://").replace(/\/devtools.*/, "/json/list"))).json();
const ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
await new Promise(ok => ws.onopen = ok);
let id = 0; const pending = new Map(), problems = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === "Runtime.exceptionThrown") problems.push("exception: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === "Runtime.consoleAPICalled" && ["error", "assert"].includes(m.params.type)) problems.push("console.error: " + m.params.args.map(a => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) problems.push("log: " + m.params.entry.text + " " + (m.params.entry.url || ""));
};
const send = (method, params = {}) => new Promise(ok => { const i = ++id; pending.set(i, ok); ws.send(JSON.stringify({id: i, method, params})); });
const evaluate = async expr => {
  const r = await send("Runtime.evaluate", {expression: expr, awaitPromise: true, returnByValue: true});
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result.result.value;
};
await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {width: W, height: H, deviceScaleFactor: 1, mobile: false});

let failed = false;
for (const theme of ["light", "dark"]) {
  await send("Emulation.setEmulatedMedia", {features: [{name: "prefers-color-scheme", value: theme}, {name: "prefers-reduced-motion", value: "reduce"}]});
  await send("Page.navigate", {url});
  await new Promise(ok => setTimeout(ok, 1500));
  await evaluate("document.fonts && document.fonts.ready.then(() => true)").catch(() => {});
  const out = {theme, chrome: ver.Browser};
  if (opt("--eval")) out.eval = await evaluate(opt("--eval")).catch(e => "error: " + e.message);
  if (!args.includes("--no-check")) {
    try {
      await evaluate(`fetch("/__check.js").then(r => r.text()).then(t => { (0, eval)(t); return true; })`);
      const r = await evaluate(`pdCheck().then(r => JSON.parse(JSON.stringify(r)))`);
      out.check = r;
      if (!r || r.ok !== true) failed = true;
    } catch (e) { out.check = "error: " + e.message; failed = true; }
  }
  if (opt("--shot") && args.includes("--viewport")) {        // only what is on screen, where --eval left it (sticky bars, dialogs)
    await new Promise(ok => setTimeout(ok, 700));
    const shot = await send("Page.captureScreenshot", {format: "png"});
    await writeFile(`${opt("--shot")}-${theme}.png`, Buffer.from(shot.result.data, "base64"));
    out.shot = `${opt("--shot")}-${theme}.png`;
  } else if (opt("--shot")) {
    await evaluate("window.scrollTo(0, 0)");
    const {result} = await send("Runtime.evaluate", {expression: "document.documentElement.scrollHeight", returnByValue: true});
    const full = Math.min(result.value, 16000);
    await send("Emulation.setDeviceMetricsOverride", {width: W, height: full, deviceScaleFactor: 1, mobile: false});
    await new Promise(ok => setTimeout(ok, 400));
    const shot = await send("Page.captureScreenshot", {format: "png", captureBeyondViewport: true});
    await writeFile(`${opt("--shot")}-${theme}.png`, Buffer.from(shot.result.data, "base64"));
    out.shot = `${opt("--shot")}-${theme}.png`;
    await send("Emulation.setDeviceMetricsOverride", {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  }
  console.log(JSON.stringify(out, null, 1));
}
if (problems.length) { failed = true; console.log("problems:\n  " + [...new Set(problems)].join("\n  ")); }
ws.close(); chrome.kill(); server.close(); await rm(prof, {recursive: true, force: true}).catch(() => {});
process.exit(failed ? 1 : 0);
