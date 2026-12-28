import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const fixtureDirectory = new URL("./fixtures/", import.meta.url);
const fixturePaths = readdirSync(fixtureDirectory)
  .filter((name) => name.endsWith(".ts") || name.endsWith(".mjs"))
  .sort()
  .map((name) => fileURLToPath(new URL(name, fixtureDirectory)));

const exampleDirectory = new URL("../examples/", import.meta.url);
const examplePaths = readdirSync(exampleDirectory)
  .filter((name) => name.endsWith(".ts"))
  .sort()
  .map((name) => fileURLToPath(new URL(name, exampleDirectory)));

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const readmeBlocks = [...readme.matchAll(/```(?:typescript|tsx)\n([\s\S]*?)```/g)].map((match) => match[1]);

const readmeNames = `
import type { ArkyClient, ArkyStore, PostalAddress } from "arky-sdk";

declare global {
  const store: ArkyStore;
  const arky: ArkyClient;
  const process: { env: Record<string, string | undefined> };
  const spaceId: string;
  const indexId: string;
  const salesChannelId: string;
  const marketId: string;
  const textsCollectionId: string;
  const addressesCollectionId: string;
  const productFieldId: string;
  const nameFieldId: string;
  const location_id: string;
  const collection_id: string;
  const variant_id: string;
  const price_id: string;
  const orderId: string;
  const address: PostalAddress;
}

export {};
`;

const compilerOptions = {
  allowJs: true,
  checkJs: true,
  allowImportingTsExtensions: true,
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  noEmit: true,
  skipLibCheck: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
};

const directory = fileURLToPath(new URL("./", import.meta.url));
const virtualFiles = new Map(
  readmeBlocks.map((block, index) => [`${directory}readme-block-${index + 1}.tsx`, `${block}\nexport {};\n`]),
);
virtualFiles.set(`${directory}readme-names.d.ts`, readmeNames);

const host = ts.createCompilerHost(compilerOptions);
const fileExists = host.fileExists.bind(host);
const readFile = host.readFile.bind(host);
const getSourceFile = host.getSourceFile.bind(host);
host.fileExists = (name) => virtualFiles.has(name) || fileExists(name);
host.readFile = (name) => virtualFiles.get(name) ?? readFile(name);
host.getSourceFile = (name, languageVersion, onError, shouldCreate) =>
  virtualFiles.has(name)
    ? ts.createSourceFile(name, virtualFiles.get(name), languageVersion, true)
    : getSourceFile(name, languageVersion, onError, shouldCreate);

const program = ts.createProgram({
  rootNames: [...fixturePaths, ...examplePaths, ...virtualFiles.keys()],
  options: compilerOptions,
  host,
});

function diagnosticsFor(files) {
  const allowed = new Set(files);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((diagnostic) => !diagnostic.file || allowed.has(diagnostic.file.fileName))
    .map((diagnostic) => {
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
      if (!diagnostic.file || diagnostic.start === undefined) return message;
      const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
      return `${diagnostic.file.fileName}:${position.line + 1}:${position.character + 1} ${message}`;
    });
}

test("public client contracts satisfy every compile-time fixture", () => {
  assert.deepEqual(diagnosticsFor(fixturePaths), []);
});

test("the walkthrough examples cover every storefront flow and compile against the built SDK", () => {
  assert.deepEqual(
    examplePaths.map((path) => path.split("/").at(-1)),
    ["booking.ts", "cart.ts", "checkout.ts", "errors.ts", "order-page.ts", "plain-client.ts", "products.ts", "records.ts", "setup.ts", "sign-in.ts"],
  );
  assert.deepEqual(diagnosticsFor(examplePaths), []);
});

test("every TypeScript block in the README compiles against the built SDK", () => {
  assert.ok(readmeBlocks.length >= 5, `the README has ${readmeBlocks.length} TypeScript blocks`);
  assert.deepEqual(diagnosticsFor(virtualFiles.keys()), []);
});
