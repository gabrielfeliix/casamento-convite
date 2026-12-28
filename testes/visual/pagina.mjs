// Fotografa a página em passos de meia tela, numa folha só (precisa do estudio.mjs ligado).
// Uso: node testes/visual/pagina.mjs <saida.jpg> <largura>x<altura>[@dpr] [de] [ate]   (de e ate em telas; env ALVO=#id para começar numa parte, PASSO, COLUNAS, URL, PARA)
import sharp from 'sharp';
import { conectar, medida, vigiar, VITE } from './navegador.mjs';
const [saida, tam, de = '0', ate = '99'] = process.argv.slice(2), { L, A, D } = medida(tam), passo = +(process.env.PASSO ?? 0.5);
const nav = await conectar(), ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: D });
try {
  const pag = await ctx.newPage(), erros = vigiar(pag);
  await ctx.addInitScript(() => sessionStorage.setItem('abriu', 'sim'));
  await pag.goto(`${process.env.URL ?? `http://127.0.0.1:${VITE}/`}${process.env.PARA === '' ? '' : `?para=${encodeURIComponent(process.env.PARA ?? 'Família Souza')}`}`);
  await pag.waitForFunction(() => document.querySelector('.abertura.chama'), null, { timeout: 25000 });
  await pag.waitForTimeout(500);
  const base = process.env.ALVO ? await pag.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, process.env.ALVO) : 0;
  const fotos = [], total = await pag.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let p = +de; p <= +ate; p += passo) {
    const y = Math.round(base + p * A);
    // anda aos poucos, como um dedo: as cenas presas à rolagem precisam passar pelo caminho
    await pag.evaluate(async (y) => { const a = scrollY; for (let i = 1; i <= 6; i++) { scrollTo({ top: a + (y - a) * i / 6, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); } }, y);
    await pag.waitForTimeout(+(process.env.ESPERA ?? 1100));
    fotos.push(await pag.screenshot({ type: 'jpeg', quality: 92 }));
    if (y >= total) break;
  }
  console.log('altura em telas', (total / A).toFixed(1), 'lateral', await pag.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]), 'erros', erros());
  const C = +(process.env.COLUNAS ?? 6), w = L * D, h = A * D, R = Math.ceil(fotos.length / C);
  await sharp({ create: { width: Math.min(C, fotos.length) * (w + 8), height: R * (h + 8), channels: 3, background: '#0a6' } })
    .composite(fotos.map((q, i) => ({ input: q, left: (i % C) * (w + 8), top: Math.floor(i / C) * (h + 8) }))).jpeg({ quality: 88 }).toFile(saida);
} finally { await ctx.close(); await nav.close(); }
process.exit(0);
