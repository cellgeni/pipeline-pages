// For the homepage card of one page: its small logo (motifGlyph() in scenes.js), printed as JSON {motif, errors}.
// Usage: node framework/tools/page-art.mjs framework/src/lib.js pages/<id>
// lib.js and scenes.js are run in an empty context: their top level only defines data and functions.
import fs from "fs";
import path from "path";
import vm from "vm";
const [lib, dir] = process.argv.slice(2);
const read = f => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
const out = {};
const ctx = {console: {log() {}, warn() {}}};
vm.createContext(ctx);
const run = (code, what) => { try { vm.runInContext(code, ctx); return true; } catch (e) { out.errors = [...(out.errors || []), `${what}: ${e.message}`]; return false; } };
if (run(`${read(lib)}\n${read(path.join(dir, "scenes.js"))}`, "scenes.js")) {
  run(`globalThis.__m = typeof motifGlyph === "function" ? motifGlyph() : ""`, "motifGlyph");
  out.motif = ctx.__m || "";
}
process.stdout.write(JSON.stringify(out));
