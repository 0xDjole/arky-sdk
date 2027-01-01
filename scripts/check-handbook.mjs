import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sdkRoot = resolve(here, "..");
const handbookCheck = resolve(sdkRoot, "..", "handbook", "check.mjs");

if (!existsSync(handbookCheck)) {
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log("Skipping ../handbook/check.mjs on standalone GitHub Actions checkout.");
    process.exit(0);
  }
  console.error(`Missing ${handbookCheck}. Run SDK publish from the monorepo checkout so handbook/check.mjs can run.`);
  process.exit(1);
}

execFileSync(process.execPath, [handbookCheck], { stdio: "inherit" });
