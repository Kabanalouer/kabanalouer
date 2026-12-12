// Résolution des alias « @/ » et des imports sans extension pour les essais unitaires (node --test, TypeScript natif).
import { existsSync, readFileSync, statSync } from "node:fs";
import ts from "typescript";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const isFile = (p) => existsSync(p) && statSync(p).isFile();

function find(base) {
  if (isFile(base)) return base;
  for (const e of [".ts", ".tsx", "/index.ts"]) if (isFile(base + e)) return base + e;
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  let base = null;
  if (specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
  else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  }
  // « next/server » n'a pas d'extension dans le paquet : Node natif exige « next/server.js ».
  if (!base && specifier.startsWith("next/") && !specifier.endsWith(".js")) {
    const nextFile = path.join(root, "node_modules", specifier + ".js");
    if (isFile(nextFile)) return nextResolve(pathToFileURL(nextFile).href, context);
  }
  const file = base && find(base);
  return nextResolve(file ? pathToFileURL(file).href : specifier, context);
}

// Les imports JSON du code (ex. lib/municipalities.json) n'ont pas d'attribut « type: json » : on l'ajoute ici.
export async function load(url, context, nextLoad) {
  // Composants .tsx (essais de rendu) : JSX transpilé par TypeScript, sans vérification de types.
  if (url.startsWith("file:") && new URL(url).pathname.endsWith(".tsx")) {
    const source = ts.transpileModule(readFileSync(fileURLToPath(new URL(url).href.split("?")[0]), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return { format: "module", source, shortCircuit: true };
  }
  if (url.endsWith(".json")) return nextLoad(url, { ...context, importAttributes: { type: "json" } });
  return nextLoad(url, context);
}
