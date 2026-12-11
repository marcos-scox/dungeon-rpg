// Verifica os módulos do jogo sem instalar nada (Node.js 18+):
//   node tools/check-modules.mjs
// • cada import aponta para um arquivo que existe (com a mesma grafia de maiúsculas e minúsculas, como no GitHub Pages);
// • cada nome importado é exportado pelo módulo de origem;
// • não há dependências circulares entre os módulos.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsDir = path.join(root, 'js');
const files = [];
(function scan(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) scan(p); else if (e.name.endsWith('.js')) files.push(p); } })(jsDir);

const problems = [], graph = {};
const existsExact = p => { const dir = path.dirname(p); return fs.existsSync(dir) && fs.readdirSync(dir).includes(path.basename(p)); };
const exportsOf = {};
const getExports = f => exportsOf[f] || (exportsOf[f] = new Set([...fs.readFileSync(f, 'utf8').matchAll(/^export\s+(?:const|let|var|function\*?|class|async\s+function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1])));
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8'), rel = path.relative(root, f);
  graph[f] = [];
  for (const m of src.matchAll(/^import\s+(?:\{([^}]*)\}\s+from\s+)?['"]([^'"]+)['"]/gm)) {
    const spec = m[2];
    if (!spec.startsWith('.')) { problems.push(`${rel}: import "${spec}" não é relativo (use ./ ou ../)`); continue; }
    const target = path.resolve(path.dirname(f), spec);
    if (!existsExact(target)) { problems.push(`${rel}: arquivo não encontrado "${spec}"`); continue; }
    graph[f].push(target);
    for (const name of (m[1] || '').split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean))
      if (!getExports(target).has(name)) problems.push(`${rel}: "${name}" não é exportado por ${path.relative(root, target)}`);
  }
}
const state = {}, cycles = new Set();
const visit = (v, stack) => { state[v] = 1; stack.push(v); for (const w of graph[v]) { if (state[w] === 1) cycles.add(stack.slice(stack.indexOf(w)).concat(w).map(x => path.relative(jsDir, x)).join(' → ')); else if (!state[w]) visit(w, stack); } stack.pop(); state[v] = 2; };
for (const f of files) if (!state[f]) visit(f, []);
for (const c of cycles) problems.push('dependência circular: ' + c);

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) if (!existsExact(path.join(root, m[1]))) problems.push(`index.html: recurso não encontrado "${m[1]}"`);

console.log(`${files.length} módulos verificados.`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('Tudo certo: imports válidos, nomes exportados e nenhuma dependência circular.');
