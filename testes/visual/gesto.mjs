// Assina com um traço de mão e fotografa cada momento do gesto, até a lembrança (precisa do estudio.mjs ligado).
// Uso: node testes/visual/gesto.mjs <saida.jpg> <largura>x<altura>[@dpr]     (env NOME; ESCREVER=1 usa o botão de escrever o nome)
import sharp from 'sharp';
import { conectar, medida, vigiar, VITE } from './navegador.mjs';
const [saida, tam] = process.argv.slice(2), { L, A, D } = medida(tam), nav = await conectar(), ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: D, hasTouch: L < 700 });
/** Uma assinatura inventada: laçada grande, letras miúdas e um floreio por baixo, em frações do cartão. */
export function tracejar(p) {
  if (p < 0.3) { const t = p / 0.3; return [0.20 + 0.10 * t + 0.07 * Math.sin(t * 9), 0.46 - 0.17 * Math.sin(t * 6.6) * (1 - t * 0.35)]; }
  if (p < 0.78) { const t = (p - 0.3) / 0.48; return [0.31 + 0.36 * t + 0.016 * Math.sin(t * 40), 0.56 - 0.065 * Math.sin(t * 40 + 1) - (t > 0.55 && t < 0.68 ? 0.15 * Math.sin((t - 0.55) / 0.13 * 3.14) : 0)]; }
  const t = (p - 0.78) / 0.22; return [0.67 - 0.44 * t + 0.1 * Math.sin(t * 3.14), 0.66 + 0.045 * Math.sin(t * 6.28)];
}
try {
  const pag = await ctx.newPage(), erros = vigiar(pag), fotos = [], foto = async () => fotos.push(await pag.screenshot({ type: 'jpeg', quality: 93 }));
  await pag.goto(`http://127.0.0.1:${VITE}/testes/gesto.html?nome=${encodeURIComponent(process.env.NOME ?? 'Mariana Albuquerque')}`);
  await pag.waitForSelector('.assina-cartao'); await pag.waitForTimeout(900); await foto();
  if (process.env.ESCREVER) { await pag.click('text=Escrever o meu nome'); await pag.waitForTimeout(1100); await foto(); await pag.waitForSelector('.assina-selar:not([disabled])'); await pag.waitForTimeout(500); } else {
    const c = await pag.locator('.assina-papel').boundingBox(), em = (p) => { const [x, y] = tracejar(p); return [c.x + x * c.width, c.y + y * c.height]; };
    await pag.mouse.move(...em(0)); await pag.mouse.down();
    for (let i = 1; i <= 170; i++) { await pag.mouse.move(...em(i / 170)); if (i % 3 === 0) await pag.waitForTimeout(6); if (i === 95) await foto(); }
    await foto(); await pag.mouse.up(); await pag.waitForTimeout(1500);
  }
  await foto();
  await pag.click('.assina-selar');
  for (const ms of [550, 480, 420, 350, 700]) { await pag.waitForTimeout(ms); await foto(); }
  await pag.waitForSelector('[data-pronto]', { timeout: 12000 }).catch(() => console.log('sem lembrança')); await pag.waitForTimeout(1100); await foto();
  const d = await pag.evaluate(() => document.documentElement.dataset.assinatura ?? '');
  console.log('assinatura', d.length, 'letras', /^M[ML\d., -]+$/.test(d), d.slice(0, 60), 'erros', erros());
  const w = L * D, h = A * D, C = +(process.env.COLUNAS ?? 5), R = Math.ceil(fotos.length / C);
  await sharp({ create: { width: C * (w + 8), height: R * (h + 8), channels: 3, background: '#0a6' } }).composite(fotos.map((q, i) => ({ input: q, left: (i % C) * (w + 8), top: Math.floor(i / C) * (h + 8) }))).jpeg({ quality: 90 }).toFile(saida);
} finally { await ctx.close(); await nav.close(); }
process.exit(0);
