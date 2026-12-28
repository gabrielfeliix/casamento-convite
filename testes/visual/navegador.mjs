// Abre o Chromium do Playwright sem janela, com a placa de vídeo ligada: a abertura é desenhada nela.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
export const VITE = 5311, CDP = 9343;
export function abrirNavegador(...mais) {
  const pasta = path.join(homedir(), 'AppData/Local/ms-playwright');
  const exe = existsSync(pasta) ? readdirSync(pasta).filter((p) => /^chromium-\d+$/.test(p)).map((p) => path.join(pasta, p, 'chrome-win64/chrome.exe')).filter(existsSync).pop() : undefined;
  return chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...mais] });
}
export const conectar = () => chromium.connectOverCDP(`http://127.0.0.1:${CDP}`);
/** Tamanho escrito como 390x844 ou 390x844@2. */
export function medida(t) {
  const [, l, a, , d] = t.match(/(\d+)x(\d+)(@([\d.]+))?/);
  return { L: +l, A: +a, D: +(d ?? 1) };
}
export function vigiar(pag, avisar = console.log) {
  let erros = 0;
  pag.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|was preloaded using link preload/.test(m.text())) { erros++; avisar(m.type(), m.text().slice(0, 700)); } });
  pag.on('pageerror', (e) => { erros++; avisar('pageerror', e.message.slice(0, 700)); });
  return () => erros;
}
