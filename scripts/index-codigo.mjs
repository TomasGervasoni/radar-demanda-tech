// Genera docs/INDEX.md: cada archivo de código con la primera línea de su comentario principal.
// Sirve para ubicar código sin abrir archivos. Uso: node scripts/index-codigo.mjs
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["packages/shared/src", "apps/api/src", "apps/web/src", "apps/mobile/src", "services/classifier/app", "db/migrations", "scripts"];
const EXT = /\.(ts|tsx|py|sql|ps1|sh|mjs)$/;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" || e.name.startsWith(".") ? [] : walk(p);
    return EXT.test(e.name) && !e.name.endsWith(".d.ts") ? [p] : [];
  });
}

function summary(file) {
  const text = fs.readFileSync(file, "utf8");
  const m = text.match(/\/\*\*\s*\n?\s*\*?\s*(.+)/) ?? text.match(/^\s*(?:\/\/|--|#)\s*(.+)$/m) ?? text.match(/"""\s*(.+)/);
  const first = m?.[1]?.replace(/\*\/$/, "").trim() ?? "";
  const exports = [...text.matchAll(/export (?:async )?(?:function|const|class|interface|type) (\w+)/g)].map((x) => x[1]);
  const shown = exports.slice(0, 8).join(", ") + (exports.length > 8 ? ", …" : "");
  return [first, shown ? `\`${shown}\`` : ""].filter(Boolean).join(" · ");
}

let out = "# Índice del código\n\nGenerado con `node scripts/index-codigo.mjs`. Leé esto antes de abrir archivos.\n";
for (const root of ROOTS) {
  const files = walk(root).sort();
  if (files.length === 0) continue;
  out += `\n## ${root}\n\n`;
  for (const f of files) out += `- \`${path.relative(root, f).replaceAll("\\", "/")}\` ${summary(f)}\n`;
}
fs.writeFileSync("docs/INDEX.md", out);
console.log(`docs/INDEX.md: ${out.split("\n").length} líneas`);
