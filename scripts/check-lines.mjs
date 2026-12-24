// Ley 1: ningún archivo de código puede superar MAX líneas.
// Ley 2: src/core no puede importar nada fuera de src/core (ni Svelte, ni DOM, ni stores).
// Ley 3: ningún componente fuera de components/layout puede importar otro componente (.svelte).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname, sep } from 'node:path';

const MAX = 150;
const WARN = 120;
const ROOTS = ['src', 'tests', 'scripts'];
const EXT = /\.(ts|js|mjs|svelte|css)$/;
const root = process.cwd();
const coreDir = resolve(root, 'src/core');
const compDir = resolve(root, 'src/components');
const layoutDir = resolve(root, 'src/components/layout');
// import x from 'a' | export * from 'a' | import 'a' | import('a')
const IMPORT_RE =
  /(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function walk(dir) {
  let out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out = out.concat(walk(full));
    else if (EXT.test(name)) out.push(full);
  }
  return out;
}

const files = ROOTS.flatMap((r) => {
  try { return walk(join(root, r)); } catch { return []; }
});

const errors = [];
const warnings = [];
const rows = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  const rel = relative(root, file);
  const abs = resolve(file);
  rows.push([lines, rel]);
  if (lines > MAX) errors.push(`${rel}: ${lines} líneas (máx ${MAX})`);
  else if (lines > WARN) warnings.push(`${rel}: ${lines} líneas (objetivo ≤ ${WARN})`);

  if (abs.startsWith(coreDir + sep)) {
    for (const m of text.matchAll(IMPORT_RE)) {
      const spec = m[1] ?? m[2] ?? m[3];
      const target = spec.startsWith('.') ? resolve(dirname(file), spec) : null;
      if (!target || !target.startsWith(coreDir)) {
        errors.push(`${rel}: el core importa "${spec}" (fuera de src/core)`);
      }
    }
  }

  if (abs.startsWith(compDir + sep) && !abs.startsWith(layoutDir + sep)) {
    for (const m of text.matchAll(IMPORT_RE)) {
      const spec = m[1] ?? m[2] ?? m[3];
      const target = spec.startsWith('.') ? resolve(dirname(file), spec) : null;
      if (target && target.startsWith(compDir + sep)) {
        errors.push(`${rel}: componente tonto importa otro componente "${spec}"`);
      }
    }
  }
}

rows.sort((a, b) => b[0] - a[0]);
console.log(`Archivos revisados: ${rows.length}`);
console.log('Más largos:');
for (const [n, f] of rows.slice(0, 8)) console.log(`  ${String(n).padStart(4)}  ${f}`);
for (const w of warnings) console.log(`⚠  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✖  ${e}`);
  process.exit(1);
}
console.log(`✔ Todos los archivos ≤ ${MAX} líneas, core puro y componentes desacoplados.`);
