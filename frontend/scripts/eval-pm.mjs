#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.resolve(__dirname, "../src/lib/pm-eval.ts");
const source = await readFile(sourcePath, "utf8");

const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ES2022,
    target: ts.ScriptTarget.ES2022,
    isolatedModules: true,
  },
  fileName: sourcePath,
  reportDiagnostics: true,
});

const diagnostics = transpiled.diagnostics?.filter(
  (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
);

if (diagnostics && diagnostics.length > 0) {
  const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: (fileName) => fileName,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n",
  });
  console.error(message);
  process.exit(1);
}

const moduleUrl = `data:text/javascript;base64,${Buffer.from(transpiled.outputText).toString(
  "base64",
)}`;
const { formatPMEvaluationReport, runPMEvaluation } = await import(moduleUrl);
const result = runPMEvaluation();

console.log(formatPMEvaluationReport(result));
process.exitCode = result.passed ? 0 : 1;
