// O gesto do convite: assinar o próprio marcador de lugar com a caneta-tinteiro e selar com cera. Interface de nucleo/cliente/confirmar.ts.
import { arrumarNome } from '../nucleo/cliente/comum/nome.ts';
import { quieto } from './boneco.ts';
import { fazerSelo } from './cera.ts';
import { chuva } from './petalas.ts';
import { guardarTracos, LARGURA, riscar, TINTA, type Ponto, type Traco } from './tinta.ts';

/** 0 apresentam, 1 espiam, 2 se espantam, 3 se curvam para ler, 4 se emocionam, 5 comemoram. */
export type Reacao = 0 | 1 | 2 | 3 | 4 | 5;
export interface Quem { nome: string }

const CANETA = '<svg viewBox="0 0 120 300" aria-hidden="true"><defs><linearGradient id="corpo-c" x1="0" x2="1"><stop stop-color="#3a0d10"/><stop offset=".26" stop-color="#a04a44"/><stop offset=".42" stop-color="#6a2020"/><stop offset=".8" stop-color="#481214"/><stop offset="1" stop-color="#2a080a"/></linearGradient><linearGradient id="ouro-c" x1="0" x2="1"><stop stop-color="#8b6026"/><stop offset=".3" stop-color="#f8e3a8"/><stop offset=".55" stop-color="#cf9c48"/><stop offset="1" stop-color="#7d5420"/></linearGradient></defs><path fill="url(#ouro-c)" d="M60 299c-5-16-15-34-17-52l5-11h24l5 11c-2 18-12 36-17 52Z"/><path d="M60 297v-34" stroke="#6b431a" stroke-width="1.5"/><circle cx="60" cy="261" r="2.8" fill="#6b431a"/><path fill="url(#corpo-c)" d="M46 237l-4-38h36l-4 38Z"/><path fill="url(#ouro-c)" d="M41 193h38v7H41z"/><path fill="url(#corpo-c)" d="M41 193 39 92h42l-2 101Z"/><path fill="url(#ouro-c)" d="M38 82h44v10H38z"/><path fill="url(#corpo-c)" d="M39 82 43 14q17-14 34 0l4 68Z"/><path fill="url(#ouro-c)" d="M47 9q13-10 26 0l1 7H46Z"/></svg>';
const SINETE = '<svg viewBox="0 0 120 210" aria-hidden="true"><defs><linearGradient id="pau-s" x1="0" x2="1"><stop stop-color="#2f0c0d"/><stop offset=".3" stop-color="#9a4740"/><stop offset=".5" stop-color="#6b2422"/><stop offset="1" stop-color="#2b090a"/></linearGradient><linearGradient id="ouro-s" x1="0" x2="1"><stop stop-color="#7d5420"/><stop offset=".28" stop-color="#fae8b4"/><stop offset=".55" stop-color="#cc9743"/><stop offset="1" stop-color="#6f4919"/></linearGradient></defs><path fill="url(#pau-s)" d="M60 4c17 0 28 11 28 27 0 14-10 21-13 34-3 15 2 34 5 53H40c3-19 8-38 5-53-3-13-13-20-13-34C32 15 43 4 60 4Z"/><path fill="url(#ouro-s)" d="M38 116h44l3 12H35zM24 134q36-13 72 0l12 46H12Z"/><path fill="url(#ouro-s)" d="M8 180h104v14q-52 15-104 0Z"/></svg>';

const el = (classe: string, html = '') => { const e = document.createElement('div'); e.className = classe; e.innerHTML = html; return e; };
const botao = (texto: string, classe: string) => { const b = document.createElement('button'); b.type = 'button'; b.className = classe; b.textContent = texto; return b; };
const esperar = (ms: number, fim: AbortSignal) => new Promise<void>((ok) => { const r = setTimeout(ok, quieto() ? 0 : ms); fim.addEventListener('abort', () => { clearTimeout(r); ok(); }, { once: true }); });

export function gesto(palco: HTMLElement, quem: Quem, fim: AbortSignal, reagir: (r: Reacao) => void = () => {}): Promise<{ assinatura?: string }> {
  const nome = arrumarNome(quem.nome);
  const raiz = el('assina'), cartao = el('assina-cartao'), dica = el('assina-dica', '<span>Assine com o dedo</span>'), impresso = el('assina-nome'), linha = el('assina-linha'), selo = el('assina-selo'), sinete = el('assina-sinete', SINETE), caneta = el('assina-caneta', CANETA);
  const seca = document.createElement('canvas'), molhada = document.createElement('canvas'), xs = seca.getContext('2d')!, xm = molhada.getContext('2d')!;
  const selar = botao('Selar', 'botao assina-selar'), deNovo = botao('Assinar de novo', 'ligacao'), escrever = botao('Escrever o meu nome', 'ligacao');
  const botoes = el('assina-botoes'), outros = el('assina-outros');
  impresso.textContent = nome;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) dica.firstElementChild!.textContent = 'Assine aqui com o mouse';
  seca.className = 'assina-papel'; molhada.className = 'assina-molhada';
  seca.setAttribute('role', 'img'); seca.setAttribute('aria-label', 'Espaço para a sua assinatura. Quem não consegue desenhar pode usar o botão Escrever o meu nome.');
  for (const c of [caneta, sinete, molhada, linha]) c.setAttribute('aria-hidden', 'true');
  outros.append(escrever, deNovo); botoes.append(selar, outros);
  cartao.append(impresso, linha, dica, seca, molhada, selo, caneta, sinete); raiz.append(cartao, botoes);
  palco.replaceChildren(raiz);

  let tracos: Traco[] = [], atual: Traco | null = null, escala = 1, L = 0, A = 0, escrito = false, fechado = false, comprimento = 0, quadro = 0, ultimo = 0;
  /** Pedaços ainda molhados: de onde até onde, e quando a pena passou. */
  let pocas: { t: Traco; i: number; quando: number }[] = [];
  const SECA_EM = 1300;

  function medir() {
    const r = cartao.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    // o cartão pode estar inclinado pela entrada: vale a medida sem transformação
    const l = cartao.clientWidth, a = cartao.clientHeight;
    if (!r.width || (l === L && a === A)) return;
    const antes = A / (L || 1);
    L = l; A = a; escala = L / LARGURA;
    for (const c of [seca, molhada]) { c.width = Math.round(L * k); c.height = Math.round(A * k); c.getContext('2d')!.setTransform(k, 0, 0, k, 0, 0); }
    // mudou de forma (girou o celular): o desenho volta centrado na altura nova
    if (tracos.length && antes) { const d = (A / L - antes) * LARGURA / 2; if (Math.abs(d) > 1) tracos = tracos.map((t) => t.map(([x, y, g]) => [x, y + d, g] as Ponto)); }
    pocas = [];
    if (escrito) void escreverNome(true); else for (const t of tracos) riscar(xs, t, escala);
    if (!tracos.length && !escrito) pousar();
  }
  const moverCaneta = (x: number, y: number, giro = 32) => { caneta.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${giro.toFixed(1)}deg)`; };
  /** A caneta descansa no começo da linha, convidando. */
  const pousar = () => moverCaneta(L * 0.16, linha.offsetTop - 4, 34);

  function secar(agora: number) {
    quadro = 0;
    xm.clearRect(0, 0, L, A);
    pocas = pocas.filter((p) => agora - p.quando < SECA_EM);
    for (const p of pocas) {
      const v = 1 - (agora - p.quando) / SECA_EM, a = p.t[Math.max(0, p.i - 1)], b = p.t[p.i];
      const traco = (dx: number, dy: number, g: number, cor: string) => { xm.strokeStyle = cor; xm.lineCap = 'round'; xm.lineWidth = Math.max(0.5, (a[2] + b[2]) / 2 * escala * g); xm.beginPath(); xm.moveTo(a[0] * escala + dx, a[1] * escala + dy); xm.lineTo(b[0] * escala + dx, b[1] * escala + dy); xm.stroke(); };
      // tinta molhada é mais escura, um fio mais alta e tem um risco de luz
      traco(0, 0, 1.12, `rgba(30, 4, 9, ${(0.75 * v).toFixed(3)})`);
      traco(-0.5, -0.7, 0.26, `rgba(255, 226, 214, ${(0.72 * v * v).toFixed(3)})`);
    }
    if (pocas.length) quadro = requestAnimationFrame(secar);
  }
  const pocar = (t: Traco) => { if (quieto()) return; pocas.push({ t, i: t.length - 1, quando: performance.now() }); quadro ||= requestAnimationFrame(secar); };

  const lugar = (e: PointerEvent) => { const r = seca.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LARGURA, (e.clientY - r.top) / r.height * (A / escala)] as const; };
  function ponto(e: PointerEvent) {
    const [x, y] = lugar(e), t = atual!, a = t.at(-1);
    if (!a) { t.push([x, y, 6.2]); ultimo = e.timeStamp; return; }
    const d = Math.hypot(x - a[0], y - a[1]);
    if (d < 2.2) return;
    const veloz = d / Math.max(4, e.timeStamp - ultimo), alvo = e.pointerType === 'pen' && e.pressure > 0 ? 2.6 + e.pressure * 11 : 3.1 + 7.4 / (1 + veloz * 1.15);
    ultimo = e.timeStamp;
    t.push([x, y, a[2] + (alvo - a[2]) * 0.34]);
    comprimento += d;
    // o último pedaço é refeito quando chega o próximo ponto, então só ele muda
    riscar(xs, t, escala, t.length - 1); pocar(t);
  }
  const temTinta = () => escrito || comprimento > 130;
  const arrumar = () => { cartao.classList.toggle('com-tinta', tracos.length > 0 || escrito); selar.disabled = !temTinta() || fechado; botoes.classList.toggle('pode', temTinta()); deNovo.hidden = !(tracos.length || escrito); escrever.hidden = escrito; };

  seca.addEventListener('pointerdown', (e) => {
    if (fechado || !e.isPrimary || e.button) return;
    if (escrito) limpar();
    e.preventDefault();
    try { seca.setPointerCapture(e.pointerId); } catch { /* o toque já acabou */ }
    atual = []; tracos.push(atual); ponto(e); riscar(xs, atual, escala);
    const [x, y] = lugar(e); caneta.classList.add('escrevendo'); moverCaneta(x * escala, y * escala);
    reagir(1); arrumar();
  }, { signal: fim });
  seca.addEventListener('pointermove', (e) => {
    if (!atual) return;
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) ponto(p);
    const [x, y] = lugar(e); moverCaneta(x * escala, y * escala, 32 + Math.sin(x / 60) * 3);
    if (comprimento > 1500) reagir(2);
  }, { signal: fim });
  const soltar = () => { if (!atual) return; atual = null; caneta.classList.remove('escrevendo'); arrumar(); if (temTinta()) reagir(3); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) seca.addEventListener(t, soltar, { signal: fim });

  function limpar() {
    tracos = []; atual = null; escrito = false; comprimento = 0; pocas = []; caminho++;
    xs.clearRect(0, 0, L, A); xm.clearRect(0, 0, L, A);
    pousar(); arrumar();
  }
  let caminho = 0;
  /** O nome sai em letra de mão, com a caneta correndo por cima dele. */
  async function escreverNome(pronto = false) {
    const minha = ++caminho;
    await document.fonts?.load('80px "Great Vibes"', nome).catch(() => {});
    if (minha !== caminho || fim.aborted) return;
    xs.font = '100px "Great Vibes"';
    const m = xs.measureText(nome), corpo = Math.min(A * 0.42, L * 0.80 / m.width * 100), l = m.width * corpo / 100, x0 = (L - l) / 2, y = linha.offsetTop - corpo * 0.10;
    const pintar = (ate: number) => { xs.clearRect(0, 0, L, A); xs.save(); xs.beginPath(); xs.rect(0, 0, x0 - corpo * 0.3 + (l + corpo * 0.7) * ate, A); xs.clip(); xs.font = `${corpo}px "Great Vibes"`; xs.fillStyle = TINTA; xs.fillText(nome, x0, y); xs.restore(); };
    if (pronto || quieto()) return pintar(1);
    const dura = Math.min(2600, 700 + nome.length * 90), comeco = performance.now();
    caneta.classList.add('escrevendo');
    await new Promise<void>((ok) => { const passo = (t: number) => { if (minha !== caminho || fim.aborted) return ok(); const p = Math.min(1, (t - comeco) / dura); pintar(p); moverCaneta(x0 + l * p, y - corpo * (0.22 + 0.24 * Math.sin(p * nome.length * 2.6)), 32); if (p < 1) requestAnimationFrame(passo); else ok(); }; requestAnimationFrame(passo); });
    caneta.classList.remove('escrevendo');
  }
  escrever.addEventListener('click', async () => { if (fechado) return; limpar(); escrito = true; arrumar(); reagir(1); selar.disabled = true; await escreverNome(); if (!fim.aborted && escrito) { arrumar(); reagir(3); selar.focus({ preventScroll: true }); } }, { signal: fim });
  deNovo.addEventListener('click', () => { if (!fechado) { limpar(); reagir(0); } }, { signal: fim });

  const olho = new ResizeObserver(medir);
  olho.observe(cartao); medir(); arrumar(); reagir(0);
  // a cera leva um instante para calcular: fica pronta enquanto a pessoa assina
  const ladoDoSelo = () => Math.round(Math.min(cartao.clientWidth * 0.27, cartao.clientHeight * 0.46) * Math.min(2, devicePixelRatio || 1));
  let mole: Promise<HTMLCanvasElement>, dura: Promise<HTMLCanvasElement>;
  const derreter = () => { mole = fazerSelo(ladoDoSelo(), false); dura = fazerSelo(ladoDoSelo(), true); mole.catch(() => {}); dura.catch(() => {}); };
  const relogio = setTimeout(derreter, 500);

  return new Promise((ok, erro) => {
    fim.addEventListener('abort', () => { clearTimeout(relogio); cancelAnimationFrame(quadro); caminho++; olho.disconnect(); erro(new DOMException('A pessoa voltou', 'AbortError')); }, { once: true });
    selar.addEventListener('click', async () => {
      if (fechado || !temTinta()) return;
      fechado = true; caminho++;
      if (escrito) void escreverNome(true);
      arrumar(); cartao.classList.add('selando'); botoes.classList.add('acabou');
      reagir(4);
      clearTimeout(relogio);
      mole! ?? derreter();
      const [gota, marca] = await Promise.all([mole!, dura!]);
      if (fim.aborted) return;
      selo.append(gota); selo.classList.add('pingando');
      await esperar(1050, fim);
      sinete.classList.add('desce');
      await esperar(430, fim);
      if (fim.aborted) return;
      // o carimbo encosta: a cera espalha, o papel sente e o celular dá um toque curto
      selo.replaceChildren(marca); selo.classList.replace('pingando', 'prensado'); cartao.classList.add('bateu');
      try { navigator.vibrate?.(22); } catch { /* aparelho sem vibração */ }
      await esperar(520, fim);
      sinete.classList.replace('desce', 'sobe');
      await esperar(260, fim);
      if (fim.aborted) return;
      reagir(5); chuva(raiz, { n: 16 });
      await esperar(1500, fim);
      if (fim.aborted) return;
      ok(escrito ? {} : { assinatura: guardarTracos(tracos) });
    }, { signal: fim });
  });
}
