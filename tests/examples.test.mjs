import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const exampleDirectory = new URL("../examples/", import.meta.url);
const examplePaths = readdirSync(exampleDirectory)
  .filter((name) => name.endsWith(".ts"))
  .sort()
  .map((name) => fileURLToPath(new URL(name, exampleDirectory)));

const compilerOptions = {
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  noEmit: true,
  skipLibCheck: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
};

function messages(program) {
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
    if (!diagnostic.file || diagnostic.start === undefined) return message;
    const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
    return `${diagnostic.file.fileName}:${position.line + 1}:${position.character + 1} ${message}`;
  });
}

test("the walkthrough examples cover every storefront flow and compile against the built SDK", () => {
  assert.deepEqual(
    examplePaths.map((path) => path.split("/").at(-1)),
    ["booking.ts", "cart.ts", "checkout.ts", "errors.ts", "order-page.ts", "plain-client.ts", "products.ts", "records.ts", "setup.ts", "sign-in.ts"],
  );
  assert.deepEqual(messages(ts.createProgram({ rootNames: examplePaths, options: compilerOptions })), []);
});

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

test("every TypeScript block in the README compiles against the built SDK", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const blocks = [...readme.matchAll(/```(?:typescript|tsx)\n([\s\S]*?)```/g)].map((match) => match[1]);
  assert.ok(blocks.length >= 5, `the README has ${blocks.length} TypeScript blocks`);
  const directory = fileURLToPath(new URL("./", import.meta.url));
  const files = new Map(blocks.map((block, index) => [`${directory}readme-block-${index + 1}.tsx`, `${block}\nexport {};\n`]));
  files.set(`${directory}readme-names.d.ts`, readmeNames);
  const host = ts.createCompilerHost(compilerOptions);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.readFile = (name) => files.get(name) ?? readFile(name);
  host.getSourceFile = (name, languageVersion, onError, shouldCreate) =>
    files.has(name)
      ? ts.createSourceFile(name, files.get(name), languageVersion, true)
      : getSourceFile(name, languageVersion, onError, shouldCreate);
  const program = ts.createProgram({ rootNames: [...files.keys()], options: { ...compilerOptions, jsx: ts.JsxEmit.ReactJSX }, host });
  assert.deepEqual(messages(program), []);
});
