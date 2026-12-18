// gohah: indent score
// Scores YAML indentation: tabs are repaired, uneven steps are noted.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const VERSION = "0.3.6";

export type Status = "pass" | "note" | "repair";
export interface Finding { document: number; status: Status; text: string; score: number; fixed: string }

/** Split a stream on `---` lines; documents with no content are dropped. */
export function splitDocs(text: string): string[] {
  const docs: string[][] = [[]];
  for (const l of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (/^---(\s|$)/.test(l)) docs.push([]);
    else docs[docs.length - 1].push(l);
  }
  return docs.filter((d) => d.some((l) => l.trim() && !l.trim().startsWith("#"))).map((d) => d.join("\n").replace(/\n+$/, ""));
}

/** Score = percentage of indented lines whose indent is a multiple of the smallest indent. */
export function scoreDoc(doc: string): { score: number; unit: number; tabs: boolean } {
  const tabs = /^[ ]*\t/m.test(doc);
  const indents = doc.split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("#"))
    .map((l) => (l.match(/^[ \t]*/)![0].replace(/\t/g, "  ")).length)
    .filter((n) => n > 0);
  if (indents.length === 0) return { score: 100, unit: 0, tabs };
  const unit = Math.min(...indents);
  const good = indents.filter((n) => n % unit === 0).length;
  return { score: Math.round((100 * good) / indents.length), unit, tabs };
}

export function analyze(text: string, failFast = false): Finding[] {
  const out: Finding[] = [];
  for (const doc of splitDocs(text)) {
    const { score, tabs } = scoreDoc(doc);
    const status: Status = score < 100 ? "note" : tabs ? "repair" : "pass";
    const first = doc.split("\n").find((l) => l.trim() && !l.trim().startsWith("#")) ?? "";
    out.push({ document: out.length + 1, status, text: first.trim(), score, fixed: doc.replace(/^[ ]*\t+/gm, (w) => w.replace(/\t/g, "  ")) });
    if (failFast && status !== "pass") break;
  }
  return out;
}

export function run(argv: string[]): number {
  let stdin = false, failFast = false, write = false, ndjson = false;
  const paths: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-") stdin = true;
    else if (a === "--fail-fast") failFast = true;
    else if (a === "--write") write = true;
    else if (a === "--format") {
      if (argv[++i] !== "ndjson") { console.error("gohah: --format only supports ndjson"); return 2; }
      ndjson = true;
    } else if (a.startsWith("--")) { console.error("gohah: unknown flag " + a); return 2; }
    else paths.push(a);
  }
  if (!stdin && paths.length !== 1) { console.error("usage: gohah [--format ndjson] [--fail-fast] [--write] FILE|-"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : paths[0], "utf8"); }
  catch (e) { console.error("gohah: cannot read input: " + (e as Error).message); return 2; }
  const found = analyze(text, failFast);
  for (const f of found) {
    if (ndjson) console.log(JSON.stringify({ document: f.document, status: f.status, score: f.score, text: f.text }));
    else console.log(`gohah [${f.status}] document #${f.document}: ${f.text.slice(0, 70)} (score ${f.score})`);
  }
  if (write && !stdin) writeFileSync(paths[0] + ".fixed", found.map((f) => f.fixed).join("\n---\n") + "\n");
  return found.some((f) => f.status !== "pass") ? 1 : 0;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`expected ${String(b)}, got ${String(a)}`); };
  eq(scoreDoc("a:\n  b:\n    c: 1\n").score, 100);
  eq(scoreDoc("a:\n  b:\n   c: 1\n").score, 50);
  eq(scoreDoc("a: 1\n").unit, 0);
  eq(analyze("a:\n  b: 1\n")[0].status, "pass");
  eq(analyze("a:\n\tb: 1\n")[0].status, "repair");
  eq(analyze("a:\n\tb: 1\n")[0].fixed, "a:\n  b: 1");
  eq(analyze("a:\n  b:\n   c: 1\n")[0].status, "note");
  eq(analyze("a: 1\n---\n\n---\nb: 2\n").length, 2);
  eq(analyze("a:\n\tb: 1\n---\nc:\n   d: 1\n---\ne: 1\n", true).length, 1);
  eq(run([]), 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (process.argv.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exit(run(process.argv.slice(2)));
}
