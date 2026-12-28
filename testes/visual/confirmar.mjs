// Confirma a presença do começo ao fim com a API de mentira do núcleo e fotografa cada passo.
// Uso: node testes/visual/confirmar.mjs <saida.jpg> <largura>x<altura>[@dpr]     (env URL, padrão http://127.0.0.1:5312/ ; ligue com PORTA=5312 node nucleo/testes/visual/estudio.mjs)
import sharp from 'sharp';
import { conectar, medida, vigiar } from './navegador.mjs';
const [saida, tam] = process.argv.slice(2), { L, A, D } = medida(tam), base = process.env.URL ?? 'http://127.0.0.1:5312/', nav = await conectar();
const ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: D, hasTouch: L < 700, extraHTTPHeaders: { 'x-casa': `convite-${tam}-${Date.now()}` } });
try {
  await ctx.addInitScript(() => sessionStorage.setItem('abriu', 'sim'));
  const pag = await ctx.newPage(), erros = vigiar(pag), fotos = [], foto = async (ms = 900) => { await pag.waitForTimeout(ms); fotos.push(await pag.screenshot({ type: 'jpeg', quality: 92 })); };
  await pag.goto(`${base}?para=${encodeURIComponent('Mariana Albuquerque')}`);
  await pag.waitForFunction(() => document.querySelector('.abertura.chama'), null, { timeout: 25000 });
  await pag.evaluate(() => document.querySelector('#presenca').scrollIntoView({ behavior: 'instant', block: 'center' })); await foto(1500);
  await pag.click('#presenca [data-confirmar]'); await pag.waitForSelector('[data-tela="nome"], [data-tela="quem"], .tela'); await foto();
  for (let i = 0; i < 6 && !(await pag.$('.assina-papel')); i++) {
    const tel = await pag.$('.tela:not(.tela-saindo) input[type="tel"]');
    if (tel) await tel.fill('(84) 99999-0000');
    await pag.locator('.tela:not(.tela-saindo) .tela-pe .botao').first().click(); await foto(700);
  }
  const c = await pag.locator('.assina-papel').boundingBox();
  await pag.waitForTimeout(500);
  const em = (p) => [c.x + c.width * (0.2 + 0.52 * p), c.y + c.height * (0.55 - 0.13 * Math.sin(p * 30) * (1 - p * 0.6))];
  await pag.mouse.move(...em(0)); await pag.mouse.down(); for (let i = 1; i <= 90; i++) { await pag.mouse.move(...em(i / 90)); if (i % 4 === 0) await pag.waitForTimeout(8); } await pag.mouse.up(); await foto();
  await pag.click('.assina-selar'); await foto(3000);
  await pag.waitForFunction(() => !document.querySelector('[data-tela="gesto"].tela:not(.tela-saindo)'), null, { timeout: 12000 }); await foto(1000);
  for (let i = 0; i < 5 && !(await pag.$('.lembranca')); i++) {
    const dep = pag.locator('.tela:not(.tela-saindo) .escolha', { hasText: /depois/i }), outra = pag.locator('.tela:not(.tela-saindo) :is(.escolha, .mes, .tela-meio button, .tela-pe .botao):visible');
    if (await pag.locator('.mes input:checked').count()) await pag.locator('.tela:not(.tela-saindo) .tela-pe .botao').first().click(); else if (await dep.count()) await dep.first().click(); else if (await outra.count()) await outra.first().click();
    await foto(1300);
  }
  await pag.waitForSelector('.lembranca img', { timeout: 5000 }).catch(async () => console.log('não chegou à lembrança', await pag.evaluate(() => document.querySelector('.tela:not(.tela-saindo)')?.outerHTML.slice(0, 900)))); await foto(1400);
  await pag.click('.fluxo-fechar'); await foto(1200);
  console.log('telas', fotos.length, 'erros', erros(), await pag.evaluate(() => document.querySelector('#presenca [data-confirmar]').textContent));
  const w = L * D, h = A * D, C = +(process.env.COLUNAS ?? 6), R = Math.ceil(fotos.length / C);
  await sharp({ create: { width: C * (w + 8), height: R * (h + 8), channels: 3, background: '#0a6' } }).composite(fotos.map((q, i) => ({ input: q, left: (i % C) * (w + 8), top: Math.floor(i / C) * (h + 8) }))).jpeg({ quality: 88 }).toFile(saida);
} finally { await ctx.close(); await nav.close(); }
process.exit(0);
