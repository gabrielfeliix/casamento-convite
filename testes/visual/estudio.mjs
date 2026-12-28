// Deixa o Vite e um Chromium sem janela ligados para fotografar rápido (cena.mjs e pagina.mjs conectam neles).
import { createServer } from 'vite';
import { abrirNavegador, CDP, RAIZ, VITE } from './navegador.mjs';
const servidor = await createServer({ root: RAIZ, logLevel: 'error', server: { port: VITE, strictPort: true, host: '127.0.0.1', hmr: false } });
await servidor.listen();
const nav = await abrirNavegador(`--remote-debugging-port=${CDP}`);
console.log('estudio pronto', process.pid);
const fechar = async () => { await nav.close().catch(() => {}); await servidor.close().catch(() => {}); process.exit(0); };
process.on('SIGINT', fechar); process.on('SIGTERM', fechar);
nav.on('disconnected', () => process.exit(0));
