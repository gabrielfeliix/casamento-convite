// Fotografa a própria cena para fazer as imagens que entram quando o aparelho não tem WebGL2, e a do link no WhatsApp.
// Rode de novo quando a arte dos dois mudar: node testes/visual/prontas.mjs   (precisa do estudio.mjs ligado)
import path from 'node:path';
import sharp from 'sharp';
import { conectar, RAIZ, vigiar, VITE } from './navegador.mjs';
const nav = await conectar(), onde = (n) => path.join(RAIZ, 'public/arte', n);
async function foto(width, height, deviceScaleFactor) {
  const ctx = await nav.newContext({ viewport: { width, height }, deviceScaleFactor }), pag = await ctx.newPage();
  vigiar(pag);
  await pag.goto(`http://127.0.0.1:${VITE}/testes/visual/cena.html`);
  await pag.waitForFunction(() => window.cena !== undefined, null, { timeout: 25000 });
  await pag.evaluate(() => window.cena.congelar(100));
  const f = await pag.screenshot({ type: 'png' });
  await ctx.close();
  return f;
}
const [r, p, og] = await Promise.all([foto(430, 860, 2), foto(1440, 860, 1.25), foto(1200, 630, 1)]);
console.log((await sharp(r).webp({ quality: 80 }).toFile(onde('abertura-retrato.webp'))).size, (await sharp(p).webp({ quality: 80 }).toFile(onde('abertura-paisagem.webp'))).size, (await sharp(og).jpeg({ quality: 84, mozjpeg: true }).toFile(onde('og.jpg'))).size);
await nav.close();
process.exit(0);
