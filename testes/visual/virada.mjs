// Fotografa a folha que vira a cada poucos graus, numa folha só, e confere se a cor só troca pelo lado certo.
// Uso: node testes/visual/virada.mjs <saida.jpg> <largura>x<altura>[@dpr] <cardapio|livro> [de] [ate] [quantas]     (MOTOR=webkit para o motor do iPhone; COLUNAS; PORTA, uma para cada um que rodar junto)
import sharp from 'sharp';
import { abrirEstudio } from '../../nucleo/testes/visual/estudio.mjs';
import { abrirNavegador } from '../../nucleo/testes/visual/navegador.mjs';
import { medida, vigiar } from './navegador.mjs';
const [saida, tam, qual = 'cardapio', de = '0', ate = '1', quantas = '16'] = process.argv.slice(2), { L, A, D } = medida(tam);
const casa = await abrirEstudio(Number(process.env.PORTA ?? 5314)), nav = await abrirNavegador();
const ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: D });
try {
  const pag = await ctx.newPage(), erros = vigiar(pag);
  await ctx.addInitScript(() => sessionStorage.setItem('abriu', 'sim'));
  await pag.goto(`${casa.base}/`);
  await pag.waitForFunction(() => document.querySelector('.abertura.chama, .abertura.pronta'), null, { timeout: 40000 });
  const alvo = qual === 'livro' ? '.fecha-capa' : '.cardapio-capa';
  await pag.evaluate((s) => { const e = document.querySelector(s).parentElement, r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY - (innerHeight - r.height) / 2, behavior: 'instant' }); }, alvo);
  await pag.waitForSelector(`${alvo} canvas`, { state: 'attached', timeout: 20000 });
  await pag.waitForTimeout(3500);
  const fotos = [], N = +quantas;
  for (let i = 0; i < N; i++) {
    const v = +de + (+ate - +de) * i / Math.max(1, N - 1);
    await pag.evaluate(async ([s, v]) => { const { viradas } = await import('/src/comum/virada.ts'); viradas.get(document.querySelector(s))(v); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, [alvo, v]);
    fotos.push(await pag.screenshot({ type: 'jpeg', quality: 93 }));
  }
  const C = +(process.env.COLUNAS ?? 8), w = L * D, h = A * D, R = Math.ceil(N / C);
  await sharp({ create: { width: Math.min(C, N) * (w + 6), height: R * (h + 6), channels: 3, background: '#0a6' } })
    .composite(fotos.map((input, i) => ({ input, left: (i % C) * (w + 6), top: Math.floor(i / C) * (h + 6) }))).jpeg({ quality: 88 }).toFile(saida);
  console.log(qual, tam, process.env.MOTOR ?? 'chromium', 'erros', erros());
} finally { await ctx.close(); await nav.close(); await casa.fechar(); }
process.exit(0);
