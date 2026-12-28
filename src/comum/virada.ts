// Uma folha de verdade que vira na lombada: capa de tecido de um lado, papel do outro, com grossura, curva, luz e sombra.
// O eixo é vertical, então cada coluna da tela enxerga um ponto só da folha. A conta diz, coluna por coluna, qual ponto é e qual dos
// dois lados está virado para o olho: a cor nunca troca antes da hora, não há emenda, e o desenho é o mesmo em qualquer navegador.
import { mola } from './mola.ts';

type Pintar = (x: CanvasRenderingContext2D, largura: number, altura: number) => Promise<void>;
interface Opcoes {
  frente: Pintar; verso: Pintar;
  /** Cor do corte da capa e grossura dela, em pixels. */
  corte?: string; grossura?: number;
  /** Até onde abre e quanto a ponta vai na frente da lombada no meio do caminho, em graus. */
  aberta?: number; curva?: number;
  /** Distância do olho, em larguras da folha. */
  olho?: number;
  /** Quanto o livro anda para a direita durante a virada, em pixels: a tela cresce isso para a esquerda. */
  folga?: () => number;
  /** Avisa em que ponto a folha está, para quem a acompanha. */
  aoVirar?: (v: number) => void;
  forca?: number; atrito?: number;
  de?: number;
}
const GOMOS = 72, BORDA = 2, RAD = Math.PI / 180, LUZ = [-0.42, 0.91], limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** A luz que bate num lado da folha, com 1 para ela deitada. `nx` e `nz` são para onde esse lado aponta. */
const claridade = (nx: number, nz: number) => (0.5 + 0.55 * Math.max(0, nx * LUZ[0] + nz * LUZ[1])) / (0.5 + 0.55 * LUZ[1]);

/** Quem fotografa para a folha num ponto exato por aqui (testes/visual/virada.mjs). */
export const viradas = new Map<Element, (v: number) => void>();

/** `lugar` é o retângulo da folha fechada. Devolve quem vira: 0 fechada, 1 aberta para a esquerda. */
export function folhaQueVira(lugar: HTMLElement, { frente, verso, corte = '#6d2a2a', grossura = 4, aberta = 175, curva = 34, olho = 4, folga, aoVirar, forca = 60, atrito = 11, de = 0 }: Opcoes) {
  const tela = document.createElement('canvas'), chao = document.createElement('canvas'), x = tela.getContext('2d')!, s = chao.getContext('2d')!;
  const lados = [document.createElement('canvas'), document.createElement('canvas')], tira = document.createElement('canvas');
  let L = 0, A = 0, D = 1, esq = 0, alto = 0, atual = de, pronta = false, vez = 0, capricho = 0;
  // o que cada coluna enxerga: o lado (0 nada, 1 frente, 2 verso, 3 corte), o ponto da folha, o tamanho, a luz e a distância
  let lado = new Uint8Array(0), ponto = new Float32Array(0), passo = new Float32Array(0), escala = new Float32Array(0), luz = new Float32Array(0), perto = new Float32Array(0);

  function medir() {
    L = lugar.clientWidth; A = lugar.clientHeight; D = Math.min(2, devicePixelRatio || 1);
    // só o pedaço que cabe na página: a capa aberta sai pela esquerda do celular
    esq = Math.ceil(Math.min(L * 1.1, Math.max(0, lugar.getBoundingClientRect().left) + 24 + (folga?.() ?? 0)));
    alto = Math.ceil(A * (olho / (olho - 1) - 1) / 2) + 12;
    const l = esq + Math.ceil(L * 1.1), a = A + alto * 2;
    tela.width = Math.round(l * D); tela.height = Math.round(a * D); chao.width = Math.ceil(l / 2); chao.height = Math.ceil(a / 2);
    for (const c of [tela, chao]) Object.assign(c.style, { left: `${-esq}px`, top: `${-alto}px`, width: `${l}px`, height: `${a}px` });
    const n = tela.width;
    lado = new Uint8Array(n); ponto = new Float32Array(n); passo = new Float32Array(n); escala = new Float32Array(n); luz = new Float32Array(n); perto = new Float32Array(n);
  }
  async function preparar() {
    const minha = ++vez;
    if (!lugar.clientWidth) return;
    medir();
    for (const [i, c] of lados.entries()) {
      // uma beirada vazia em cima e embaixo: inclinada, a borda da folha sai lisa e não em degraus
      const a = Math.round(A * D);
      c.width = Math.round(L * D); c.height = a + BORDA * 2;
      const p = c.getContext('2d')!;
      p.translate(0, BORDA); p.scale(c.width / L, a / A);
      await (i ? verso : frente)(p, L, A);
      if (minha !== vez) return;
    }
    // uma coluna de sombra com as duas pontas macias, esticada em cada lugar
    tira.width = 1; tira.height = 128;
    const t = tira.getContext('2d')!, g = t.createLinearGradient(0, 0, 0, 128);
    for (const [q, v] of [[0, 0], [0.03, 0.12], [0.07, 0.6], [0.11, 1], [0.89, 1], [0.93, 0.6], [0.97, 0.12], [1, 0]]) g.addColorStop(q, `rgb(38 10 9 / ${v})`);
    t.fillStyle = g; t.fillRect(0, 0, 1, 128);
    pronta = true;
    mostrar(atual, true);
    if (!tela.isConnected) lugar.append(chao, tela);
  }

  /** Em movimento, colunas de dois pontos do aparelho, que o olho não separa; quando ela para, desenha de novo ponto a ponto. */
  function mostrar(v: number, fina = false) {
    atual = v;
    if (!pronta) return;
    clearTimeout(capricho);
    if (!fina && D > 1.5) capricho = window.setTimeout(mostrar, 110, v, true);
    // a mesa não deixa passar do ponto: o que sobrar do embalo volta como um quique curto
    const p = v > 1 ? 1 - (v - 1) * 0.7 : Math.abs(v);
    x.clearRect(0, 0, tela.width, tela.height); s.clearRect(0, 0, chao.width, chao.height);
    aoVirar?.(p);
    if (p < 0.0004) { x.drawImage(lados[0], esq * D, alto * D - BORDA); return; }
    const base = aberta * RAD * p, ponta = curva * RAD * Math.sin(Math.PI * p), olhoZ = olho * L, meio = L / 2, w = L / GOMOS, n = tela.width;
    lado.fill(0); perto.fill(-1e9);
    const naTela = (px: number, pz: number) => { const k = olhoZ / (olhoZ - pz); return [(meio + (px - meio) * k + esq) * D, k] as const; };
    const riscar = (a: number, b: number, ka: number, kb: number, za: number, zb: number, qual: number, u: number, du: number, l: number) => {
      const de0 = Math.max(0, Math.ceil(Math.min(a, b) - 0.5)), ate = Math.min(n, Math.ceil(Math.max(a, b) - 0.5));
      for (let c = de0; c < ate; c++) {
        const t = limitar((c + 0.5 - a) / (b - a)), z = za + (zb - za) * t;
        if (z < perto[c]) continue;
        perto[c] = z; lado[c] = qual; ponto[c] = u + du * t; passo[c] = Math.abs(du / (b - a)); escala[c] = ka + (kb - ka) * t; luz[c] = l;
      }
    };
    const g = grossura / 2;
    let X = 0, Z = -g, ang = base, sombraDe = 0, sombraAte = 0, zDe = 0, zAte = 0;
    for (let i = 0; i < GOMOS; i++) {
      const a0 = base + ponta * i / GOMOS, a1 = base + ponta * (i + 1) / GOMOS;
      ang = (a0 + a1) / 2;
      const X1 = X + Math.cos(ang) * w, Z1 = Z + Math.sin(ang) * w;
      // a frente aponta para (-sen, cos); o verso, para o outro lado
      const [fa, fka] = naTela(X - Math.sin(a0) * g, Z + Math.cos(a0) * g), [fb, fkb] = naTela(X1 - Math.sin(a1) * g, Z1 + Math.cos(a1) * g);
      const [va, vka] = naTela(X + Math.sin(a0) * g, Z - Math.cos(a0) * g), [vb, vkb] = naTela(X1 + Math.sin(a1) * g, Z1 - Math.cos(a1) * g);
      // da esquerda para a direita, quem olha está do lado da frente; da direita para a esquerda, do lado do verso
      if (fb > fa) riscar(fa, fb, fka, fkb, Z, Z1, 1, i / GOMOS, 1 / GOMOS, claridade(-Math.sin(ang), Math.cos(ang)));
      if (vb < va) riscar(va, vb, vka, vkb, Z, Z1, 2, i / GOMOS, 1 / GOMOS, claridade(Math.sin(ang), -Math.cos(ang)));
      X = X1; Z = Z1;
      const sx = X + (Z + g) * 0.34;
      if (sx < sombraDe) { sombraDe = sx; zDe = Z + g; } if (sx > sombraAte) { sombraAte = sx; zAte = Z + g; }
    }
    // o corte da ponta só aparece quando está virado para quem olha
    const a1 = base + ponta;
    if ((meio - X) * Math.cos(a1) + (olhoZ - Z) * Math.sin(a1) > 0) {
      const [ca, ka] = naTela(X - Math.sin(a1) * g, Z + Math.cos(a1) * g), [cb, kb] = naTela(X + Math.sin(a1) * g, Z - Math.cos(a1) * g);
      riscar(ca, cb, ka, kb, Z + 0.5, Z + 0.5, 3, 0, 1, claridade(Math.cos(a1), Math.sin(a1)));
    }
    sombrear(sombraDe, sombraAte, zDe, zAte, limitar(p * 14));
    const T = lados[0].width, TA = lados[0].height, centro = (alto + A / 2) * D, inteira = A * D, cheia = inteira + BORDA * 2;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = corte;
    for (let c = 0, junto = 1; c < n; c += junto) {
      junto = 1;
      if (!lado[c]) continue;
      const h = inteira * escala[c];
      if (lado[c] === 3) { x.fillRect(c, centro - h / 2 + 8 * D, 1, h - 16 * D); continue; }
      if (!fina && D > 1.5 && lado[c + 1] === lado[c]) junto = 2;
      const meia = (junto - 1) / 2, k = escala[c] + (escala[c + junto - 1] - escala[c]) * meia, onde = ponto[c] + (ponto[c + junto - 1] - ponto[c]) * meia;
      const largo = Math.max(1, passo[c] * junto * T), u = (lado[c] === 1 ? onde : 1 - onde) * T;
      x.drawImage(lados[lado[c] - 1], limitar(u - largo / 2, 0, T - largo), 0, largo, TA, c, centro - k * cheia / 2, junto, k * cheia);
    }
    // a luz por cima do que já foi pintado, sem vazar pelos cantos redondos
    x.globalCompositeOperation = 'source-atop';
    for (let c = 0, ate = 0; c < n; c = ate) {
      // cada gomo tem uma luz só: vai de uma vez
      for (ate = c + 1; ate < n && lado[ate] === lado[c] && luz[ate] === luz[c];) ate++;
      if (!lado[c]) continue;
      const claro = luz[c] > 1, papel = lado[c] === 2, q = claro ? (luz[c] - 1) * 1.1 : (1 - luz[c]) * (papel ? 0.44 : 0.92);
      if (q < 0.008) continue;
      x.fillStyle = claro ? '#fff1dc' : papel ? '#74401f' : '#220807'; x.globalAlpha = Math.min(0.8, q);
      x.fillRect(c, 0, ate - c, tela.height);
    }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  }
  /** A sombra da folha no que está embaixo: escura e certa onde encosta, larga e clara onde está longe. */
  function sombrear(de0: number, ate: number, zDe: number, zAte: number, forcaDaSombra: number) {
    const mDe = 5 + zDe * 0.3, mAte = 5 + zAte * 0.3;
    for (let c = 0; c < chao.width; c++) {
      const px = c * 2 + 1 - esq;
      if (px < de0 - mDe || px > ate + mAte) continue;
      const z = px < 0 ? zDe * limitar(px / (de0 || -1)) : zAte * limitar(px / (ate || 1)), margem = 7 + z * 0.2, queda = 5 + z * 0.07;
      const q = limitar((px - de0 + mDe) / (mDe * 2)) * limitar((ate + mAte - px) / (mAte * 2));
      s.globalAlpha = 0.62 * forcaDaSombra * q * q * (3 - 2 * q) / (1 + z / L * 2.2);
      const a = A + margem * 2;
      s.drawImage(tira, c, (alto + queda - margem) / 2, 1, a / 2);
    }
    s.globalAlpha = 1;
  }

  let presa = false;
  viradas.set(lugar, (v) => { presa = true; mostrar(v, true); });
  const virar = mola((v) => { if (!presa) mostrar(v); }, { forca, atrito, de });
  // perto da hora: pinta os dois lados; se a página mudar de largura, pinta de novo
  const olheiro = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    olheiro.disconnect();
    let l = 0, a = 0;
    new ResizeObserver(() => {
      if (lugar.clientWidth === l && lugar.clientHeight === a) return;
      l = lugar.clientWidth; a = lugar.clientHeight;
      void preparar().catch((erro) => console.warn('a folha não foi pintada', erro));
    }).observe(lugar);
  }, { rootMargin: '900px 0px' });
  olheiro.observe(lugar);
  // o iPhone às vezes esvazia a tela de quem ficou para trás
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mostrar(atual, true); });
  return virar;
}
