// Copia o núcleo do convite, que é a fonte, para o Save the Date: nucleo/, api/, meu.html e painel.html.
// Uso: npm run nucleo                    copia o que falta e o que mudou, e só mostra o que sobra lá
//      npm run nucleo -- --ver           não copia nada, só conta as diferenças
//      npm run nucleo -- --limpar        também apaga de lá o que já não existe aqui
// A variável VIZINHO troca a pasta de destino.
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { comparar, nomeDe, RAIZ, VIZINHO } from '../nucleo/testes/copias.mjs';

const pediu = (/** @type {string} */ o) => process.argv.includes(o), parar = (/** @type {string} */ t) => { console.error(t); process.exit(1); };
if (!existsSync(VIZINHO)) parar(`Não achei o outro site em ${VIZINHO}`);
if (VIZINHO === RAIZ || nomeDe(VIZINHO) === nomeDe(RAIZ)) parar(`${VIZINHO} é este mesmo site`);
const { faltam, mudaram, sobram } = comparar(RAIZ, VIZINHO), dizer = (/** @type {string} */ titulo, /** @type {string[]} */ l) => { if (l.length) console.log(`${titulo} (${l.length})\n${l.map((f) => `  ${f}`).join('\n')}`); };

console.log(`de ${RAIZ}\npara ${VIZINHO}`);
dizer('novos', faltam); dizer('mudaram', mudaram); dizer('sobram lá', sobram);
if (pediu('--ver')) process.exit(faltam.length + mudaram.length + sobram.length ? 1 : 0);
for (const f of [...faltam, ...mudaram]) { mkdirSync(path.dirname(path.join(VIZINHO, f)), { recursive: true }); copyFileSync(path.join(RAIZ, f), path.join(VIZINHO, f)); }
if (pediu('--limpar')) for (const f of sobram) rmSync(path.join(VIZINHO, f));
else if (sobram.length) parar('Copiado, mas ainda sobra arquivo lá. Se não for para existir: npm run nucleo -- --limpar');
console.log('Os dois estão iguais');
