// Fotografa a abertura em instantes escolhidos, numa folha só (precisa do estudio.mjs ligado).
// Uso: node testes/visual/cena.mjs <saida.jpg> <largura>x<altura>[@dpr] t1 t2 ...   (t negativo: livro fechado)
import sharp from 'sharp';
import { conectar, medida, vigiar, VITE } from './navegador.mjs';
const [saida, tam, ...tempos] = process.argv.slice(2), { L, A, D } = medida(tam);
const nav = await conectar();
const ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: D });
try {
  const pag = await ctx.newPage();
  vigiar(pag);
  await pag.goto(`http://127.0.0.1:${VITE}/testes/visual/cena.html?para=${encodeURIComponent(process.env.PARA ?? 'Família Souza')}`);
  await pag.waitForFunction(() => window.cena !== undefined, null, { timeout: 25000 });
  if (!(await pag.evaluate(() => !!window.cena))) throw new Error('a cena não montou');
  const fotos = [];
  for (const t of tempos) { await pag.evaluate((v) => window.cena.congelar(v), +t); fotos.push(await pag.screenshot({ type: 'jpeg', quality: 93 })); }
  const C = +(process.env.COLUNAS ?? 6), w = L * D, h = A * D, R = Math.ceil(fotos.length / C);
  await sharp({ create: { width: Math.min(C, fotos.length) * (w + 8), height: R * (h + 8), channels: 3, background: '#0a6' } })
    .composite(fotos.map((q, i) => ({ input: q, left: (i % C) * (w + 8), top: Math.floor(i / C) * (h + 8) }))).jpeg({ quality: 90 }).toFile(saida);
} finally { await ctx.close(); await nav.close(); }
process.exit(0);
