import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sdkRoot = resolve(here, "..");
const serverCratesRoot = resolve(sdkRoot, "..", "server", "crates");
const outputFile = resolve(sdkRoot, "src", "types", "refusalCodes.ts");

const CODE_PATTERN = /"([A-Z][A-Z0-9_]*\.[A-Z][A-Z0-9_]*)"/g;
const COMPOSITE_DOMAIN_NAMES = new Set(["ACT_AS", "CHECKOUT", "SIGN_IN"]);

function collectCodes(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "target" || entry.name === "tests") continue;
      collectCodes(full, out);
    } else if (entry.isFile() && entry.name.endsWith(".rs") && !entry.name.endsWith("_test.rs")) {
      const source = readFileSync(full, "utf8");
      for (const match of source.matchAll(CODE_PATTERN)) {
        out.add(match[1]);
      }
    }
  }
}

function toPascal(family) {
  return family
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

const codes = new Set();
collectCodes(serverCratesRoot, codes);

const families = new Map();
for (const code of [...codes].sort()) {
  const [family] = code.split(".");
  if (!families.has(family)) families.set(family, []);
  families.get(family).push(code);
}

const lines = [
  "// Generated from server/crates/*/src/ by scripts/generate-refusal-codes.mjs.",
  "// Do not edit by hand.",
  "",
  "export const REFUSAL_CODES = {",
];

for (const family of [...families.keys()].sort()) {
  const list = families.get(family);
  lines.push(`  ${family}: [`);
  for (const code of list) {
    lines.push(`    ${JSON.stringify(code)},`);
  }
  lines.push("  ],");
}

lines.push(
  "} as const;",
  "",
  "export type RefusalCodeFamily = keyof typeof REFUSAL_CODES;",
  "",
  "export type RefusalCodeFor<Family extends RefusalCodeFamily> = (typeof REFUSAL_CODES)[Family][number];",
  "",
  "export type RefusalCode = RefusalCodeFor<RefusalCodeFamily>;",
  "",
);

for (const family of [...families.keys()].sort()) {
  if (COMPOSITE_DOMAIN_NAMES.has(family)) continue;
  lines.push(`export type ${toPascal(family)}RefusalCode = RefusalCodeFor<${JSON.stringify(family)}>;`);
}

lines.push("");

writeFileSync(outputFile, lines.join("\n"), "utf8");
console.log(`Generated ${codes.size} refusal codes across ${families.size} families in ${outputFile}`);
