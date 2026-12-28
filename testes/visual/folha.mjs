// Junta imagens do site numa folha só, para olhar a arte de uma vez. Uso: node testes/visual/folha.mjs <saida.jpg> <largura> <altura de cada> arq1 arq2 ...
import sharp from 'sharp';
import path from 'node:path';
import { RAIZ } from './navegador.mjs';
const [saida, larg, alto, ...arqs] = process.argv.slice(2);
const L = +larg, H = +alto;
let y = 0;
const pecas = [];
for (const a of arqs) {
  const { data, info } = await sharp(path.resolve(RAIZ, 'public/arte', a)).resize({ width: L, height: H, fit: 'inside' }).toBuffer({ resolveWithObject: true });
  pecas.push({ input: data, left: 0, top: y }); y += info.height + 6;
}
await sharp({ create: { width: L, height: y, channels: 3, background: '#7a9a8a' } }).composite(pecas).jpeg({ quality: 86 }).toFile(saida);
process.exit(0);
