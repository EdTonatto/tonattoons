// node motor/empacotar.mjs entrada.js saida.js  ->  junta o motor e as cenas em um arquivo só
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const [entrada, saida] = process.argv.slice(2);
const motor = fileURLToPath(new URL('./js/index.js', import.meta.url));
try {
  await build({ entryPoints: [entrada], outfile: saida, bundle: true, alias: { motor }, logLevel: 'error' });
} catch {
  process.exit(1); // o esbuild já mostrou o erro
}
