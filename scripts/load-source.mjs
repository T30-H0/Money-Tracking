import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import ts from 'typescript';
const requireModule = createRequire(import.meta.url);
const compiled = new Map();
export function loadSource(relative) {
  const base = path.resolve('src', relative);
  const file = [base, `${base}.ts`, `${base}.tsx`].find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!file) throw new Error(`Source not found: ${relative}`);
  if (compiled.has(file)) return compiled.get(file).exports;
  const compiledModule = new Module(file);
  compiled.set(file, compiledModule);
  compiledModule.require = (id) => id.startsWith('@/') ? loadSource(id.slice(2)) : requireModule(id);
  compiledModule._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, file);
  return compiledModule.exports;
}
