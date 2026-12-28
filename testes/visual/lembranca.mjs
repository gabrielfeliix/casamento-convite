// Salva a lembrança em tamanho real. Uso: node testes/visual/lembranca.mjs <saida.jpg> [nome] [traço]
import { writeFileSync } from 'node:fs';
import { conectar, vigiar, VITE } from './navegador.mjs';
const [saida, nome = 'Mariana Albuquerque', traco = ''] = process.argv.slice(2), nav = await conectar(), ctx = await nav.newContext({ viewport: { width: 900, height: 900 } });
try {
  const pag = await ctx.newPage(); vigiar(pag);
  await pag.goto(`http://127.0.0.1:${VITE}/testes/gesto.html?lembranca&nome=${encodeURIComponent(nome)}&traco=${encodeURIComponent(traco)}`);
  await pag.waitForSelector('[data-pronto]', { timeout: 20000 });
  writeFileSync(saida, Buffer.from(await pag.evaluate(async () => { const b = await (await fetch(document.querySelector('.lembranca img').src)).arrayBuffer(); let s = ''; for (const v of new Uint8Array(b)) s += String.fromCharCode(v); return btoa(s); }), 'base64'));
} finally { await ctx.close(); await nav.close(); }
process.exit(0);
