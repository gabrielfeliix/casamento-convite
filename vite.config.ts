import { defineConfig } from 'vite';

// Na Vercel o endereço do site já vem pronto; fora dela dá para informar VITE_URL_SITE.
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;
process.env.VITE_URL_SITE ??= dominio ? `https://${dominio}` : '';

export default defineConfig({
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    rollupOptions: { input: { index: 'index.html', meu: 'meu.html', painel: 'painel.html' } },
  },
  // em desenvolvimento as funções de api/ vêm do servidor de testes (node nucleo/testes/servir.mjs)
  server: { proxy: { '/api': 'http://127.0.0.1:5310', '^/teste/': 'http://127.0.0.1:5310' } },
});
