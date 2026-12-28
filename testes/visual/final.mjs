// Conferência do site montado, com os cabeçalhos da Vercel: abertura de verdade, rolagem, giro, sem movimento, sem gráficos, sem API, peso e quadros por segundo.
// Uso: node testes/visual/final.mjs <pasta das fotos> [parte ...]     (precisa de nucleo/testes/servir.mjs na 5310; URL troca o endereço)
import path from 'node:path';
import sharp from 'sharp';
import { conectar, vigiar } from './navegador.mjs';
const [pasta, ...quais] = process.argv.slice(2), URL_SITE = process.env.URL ?? 'http://127.0.0.1:5310/';
const nav = await conectar(), dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function juntar(nome, fotos, alt) {
  const p = await Promise.all(fotos.map((f) => sharp(f).resize({ height: alt }).jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true })));
  const l = p.reduce((s, q) => s + q.info.width + 8, 0); let x = 0;
  await sharp({ create: { width: l, height: alt, channels: 3, background: '#0a6' } }).composite(p.map((q) => { const o = { input: q.data, left: x, top: 0 }; x += q.info.width + 8; return o; })).jpeg({ quality: 88 }).toFile(path.join(pasta, `${nome}.jpg`));
}
async function novo(nome, L, A, op = {}, antes) {
  const ctx = await nav.newContext({ viewport: { width: L, height: A }, deviceScaleFactor: op.dpr ?? 1, hasTouch: L < 900, isMobile: L < 900, reducedMotion: op.parado ? 'reduce' : 'no-preference' });
  const pag = await ctx.newPage(), erros = vigiar(pag, (...t) => console.log(nome, ...t));
  await antes?.(ctx, pag);
  return { ctx, pag, erros, foto: () => pag.screenshot({ type: 'jpeg', quality: 92 }), lateral: () => pag.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]) };
}
const pronta = (pag) => pag.waitForSelector('#abertura.pronta', { timeout: 20000 });
const partes = {
  async abrir() {
    const r = await novo('abrir', 390, 844), f = [], t0 = Date.now();
    await r.pag.goto(`${URL_SITE}?para=Mariana%20Albuquerque`); await pronta(r.pag);
    console.log('abrir: pronta em', Date.now() - t0, 'ms; trava', await r.pag.evaluate(() => [document.documentElement.className, document.documentElement.scrollHeight]));
    await dormir(900); f.push(await r.foto()); await r.pag.click('.abrir');
    const ti = Date.now();
    for (const t of [500, 1100, 1700, 2600, 3600, 4800, 6500, 9000]) { await dormir(Math.max(0, ti + t - Date.now())); f.push(await r.foto()); }
    console.log('abrir:', await r.pag.evaluate(() => document.querySelector('#abertura').className), 'lateral', await r.lateral());
    await r.pag.reload(); await pronta(r.pag); await dormir(600); f.push(await r.foto());
    await juntar('abrir', f, 700); return r;
  },
  async rolar() {
    const r = await novo('rolar', 390, 844), f = [];
    await r.pag.goto(URL_SITE); await pronta(r.pag); await r.pag.keyboard.press('ArrowDown'); await dormir(2200);
    await r.pag.evaluate(async () => { const fim = document.documentElement.scrollHeight; for (let i = 0; i <= 24; i++) { scrollTo({ top: fim * i / 24, behavior: 'instant' }); await new Promise(requestAnimationFrame); } });
    await dormir(1200); f.push(await r.foto());
    await r.pag.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await dormir(200); f.push(await r.foto()); await dormir(1500); f.push(await r.foto());
    await r.pag.setViewportSize({ width: 844, height: 390 }); await dormir(1500); f.push(await r.foto()); console.log('giro lateral', await r.lateral());
    for (const id of ['convite', 'dia', 'local', 'presenca']) { await r.pag.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id); await dormir(1100); f.push(await r.foto()); }
    await r.pag.setViewportSize({ width: 390, height: 844 }); await r.pag.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await dormir(1600); f.push(await r.foto());
    await juntar('rolar', f, 500); return r;
  },
  async parado() {
    const r = await novo('parado', 390, 844, { parado: true }), f = [];
    await r.pag.goto(URL_SITE); await pronta(r.pag); await dormir(700);
    const passo = 844, alto = await r.pag.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < alto; y += passo) { await r.pag.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await dormir(350); f.push(await r.foto()); }
    console.log('parado: animações rodando', await r.pag.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length));
    await juntar('parado', f, 640); return r;
  },
  async semgl() {
    const f = [], tirar = (ctx) => ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    const c = await novo('semgl', 1440, 900, {}, tirar); await c.pag.goto(URL_SITE); await dormir(3500); f.push(await c.foto()); await c.ctx.close();
    const r = await novo('semgl', 390, 844, {}, tirar); await r.pag.goto(URL_SITE); await dormir(3000); f.push(await r.foto());
    await r.pag.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' })); await dormir(1500); f.push(await r.foto());
    await juntar('semgl', f, 600); return r;
  },
  async semapi() {
    const r = await novo('semapi', 390, 844, {}, (ctx) => ctx.route('**/api/**', (q) => q.fulfill({ status: 404, body: 'não' }))), f = [];
    await r.pag.goto(URL_SITE); await pronta(r.pag); await r.pag.click('.abrir'); await dormir(2500);
    for (const id of ['adesao', 'presenca']) { await r.pag.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id); await dormir(1600); f.push(await r.foto()); }
    await r.pag.getByRole('button', { name: 'Confirmar presença' }).first().click(); await dormir(2200); f.push(await r.foto());
    await juntar('semapi', f, 700); return r;
  },
  async peso() {
    const r = await novo('peso', 390, 844, { dpr: 3 }), s = await r.ctx.newCDPSession(r.pag), lista = new Map(); let total = 0;
    await s.send('Network.enable'); await s.send('Network.setCacheDisabled', { cacheDisabled: true });
    s.on('Network.responseReceived', (e) => lista.set(e.requestId, { u: e.response.url, b: 0 }));
    s.on('Network.loadingFinished', (e) => { const q = lista.get(e.requestId); if (q) { q.b = e.encodedDataLength; total += e.encodedDataLength; } });
    await r.pag.goto(URL_SITE); await r.pag.waitForSelector('canvas.acesa'); const livro = total; await pronta(r.pag); await dormir(400); const pronto = total;
    await dormir(4000);
    console.log('peso KB: livro na tela', livro / 1024 | 0, '| pronta para abrir', pronto / 1024 | 0, '| parada 4 s depois', total / 1024 | 0);
    for (const q of [...lista.values()].sort((a, b) => b.b - a.b).slice(0, 14)) console.log('  ', (q.b / 1024).toFixed(0).padStart(4), q.u.replace(URL_SITE, '/'));
    return r;
  },
  async fps() {
    const r = await novo('fps', 390, 844, { dpr: 2 }), s = await r.ctx.newCDPSession(r.pag);
    await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await r.pag.goto(URL_SITE); await pronta(r.pag); await dormir(800);
    const medir = (ms) => r.pag.evaluate((d) => new Promise((ok) => { const t = []; const q = (a) => { t.push(a); a - t[0] < d ? requestAnimationFrame(q) : ok({ fps: +((t.length - 1) / (a - t[0]) * 1000).toFixed(1), pior: Math.round(Math.max(...t.slice(1).map((v, i) => v - t[i]))), acima50: t.slice(1).filter((v, i) => v - t[i] > 50).length }); }; requestAnimationFrame(q); }), ms);
    console.log('fps 4x livro parado', await medir(2000)); r.pag.click('.abrir').catch(() => {}); console.log('fps 4x abrindo', await medir(6000)); console.log('fps 4x cena aberta', await medir(2000));
    const rola = r.pag.evaluate(async () => { const fim = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(); for (;;) { const p = (performance.now() - t0) / 9000; scrollTo({ top: fim * Math.min(1, p), behavior: 'instant' }); if (p >= 1) return; await new Promise(requestAnimationFrame); } });
    console.log('fps 4x rolando a página toda', await medir(8800)); await rola; return r;
  },
  async lados() {
    let ultimo;
    for (const [L, A] of [[360, 640], [390, 844], [430, 932], [768, 1024], [1440, 900], [1920, 1080]]) {
      const r = await novo(`lados ${L}`, L, A); await r.ctx.addInitScript(() => sessionStorage.setItem('abriu', 'sim'));
      await r.pag.goto(URL_SITE); await pronta(r.pag); await dormir(300);
      const [a, b] = await r.lateral(), fora = await r.pag.evaluate(() => [...document.querySelectorAll('a,button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && !e.closest('[hidden]') && (q.height < 43.5) && getComputedStyle(e).position !== 'fixed'; }).map((e) => `${e.textContent.trim().slice(0, 24)} ${Math.round(e.getBoundingClientRect().height)}`));
      console.log(`${L}x${A}: scrollWidth ${a} clientWidth ${b} erros ${r.erros()} alvos baixos: ${fora.join('; ') || 'nenhum'}`);
      if (ultimo) await ultimo.ctx.close(); ultimo = r;
    }
    return ultimo;
  },
};
for (const q of quais.length ? quais : Object.keys(partes)) {
  try { const r = await partes[q](); console.log(q, 'erros no console:', r.erros()); await r.ctx.close(); } catch (e) { console.log(q, 'FALHOU', e.message.slice(0, 500)); }
}
await nav.close();
process.exit(0);
