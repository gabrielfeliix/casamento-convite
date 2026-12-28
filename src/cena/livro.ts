// A abertura: um livro pop-up. A capa gira na lombada, a câmera desce do alto e o cenário do casamento se levanta do papel, camada por camada.
import { caminho, casa, medidas } from '../comum/caminho.ts';
import { arranjo, cabe, FOCO, FUNDO, type Peca, type Recorte } from './arranjo.ts';
import { bordarCapa, escreverNomes, type Escrito } from './escritos.ts';
import { abrirGL, grade, imagem, limitar, misturar, programas, soltarGL, suave, textura, usar, type Malha, type Uniformes } from './gl.ts';
import { matrizDaCamera, ponto, type Camera, type V3 } from './matriz.ts';
import * as P from './papel.ts';

export interface OpcoesLivro {
  /** Nome de quem foi convidado, já limpo. */
  para?: string;
  /** Já começa com o cenário de pé (quem volta à página ou prefere menos movimento). */
  aberta?: boolean;
  parada?: boolean;
  /** O livro fechado já está desenhado. */
  aoMostrar?: () => void;
  /** Os nomes estão quase prontos. */
  aoRevelar?: () => void;
  aoTerminar?: () => void;
  /** O aparelho tomou de volta a memória de vídeo; esta cena não desenha mais. */
  aoPerder?: () => void;
}

/** Quando a pena encosta no céu e quanto ela demora. */
const NOMES_EM = 3.35, NOMES_DURAM = 2.0;
export const DURACAO = NOMES_EM + NOMES_DURAM + 0.45;
/** Instante de quem já encontra a cena pronta. */
const PRONTA = 100;
const GRAUS = Math.PI / 180;
/** Miolo, papelão da capa e o quanto ela passa das folhas. */
const MIOLO = 0.062, PAPELAO = 0.013, ABA = 0.017;

/** Mola de papel: passa um pouco do ponto e assenta com atrito. Devolve onde está e a velocidade. */
function mola(t: number, ritmo: number, atrito = 0.6) {
  if (t <= 0) return [0, 0] as const;
  const d = ritmo * Math.sqrt(1 - atrito * atrito), e = Math.exp(-atrito * ritmo * t);
  return [1 - e * (Math.cos(d * t) + atrito * ritmo / d * Math.sin(d * t)), ritmo * ritmo / d * e * Math.sin(d * t)] as const;
}
const macio = (x: number) => { const t = limitar(x); return t * t * t * (t * (t * 6 - 15) + 10); };
/** A capa: custa a sair, passa do meio e cai com o próprio peso. */
function giroDaCapa(t: number) {
  const x = limitar(t / 1.28), g = x < 0.52 ? 0.5 * (x / 0.52) ** 2.5 : 1 - 0.5 * ((1 - x) / 0.48) ** 1.75;
  const quica = t > 1.28 ? Math.abs(Math.sin((t - 1.28) * 11)) * Math.exp(-(t - 1.28) * 7.5) * 0.035 : 0;
  return g - quica;
}
/** Os noivos dão adeus com pausas: as poses e quantos quadros cada uma fica, a 24 por segundo. */
const ADEUS = (() => {
  const m = medidas.acenar, quadros = [m.pose[0]];
  for (const [pose, fica] of [[1, 2], [0, 2], [1, 2], [0, 0], [1, 0], [2, 30], [3, 3], [2, 0], [1, 2], [0, 0], [5, 22], [4, 3], [5, 34], [0, 0], [1, 2], [0, 2], [1, 40], [2, 8], [3, 3], [2, 44]] as const) {
    quadros.push(...caminho(m, quadros[quadros.length - 1], pose).slice(1));
    for (let i = 0; i < fica; i++) quadros.push(m.pose[pose]);
  }
  return quadros;
})();

export async function montarLivro(tela: HTMLCanvasElement, op: OpcoesLivro = {}) {
  const contexto = abrirGL(tela, false);
  if (!contexto) return null;
  const gl = contexto;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let viva = true, pedido = 0;
  const fim = new AbortController(), ouvir = { signal: fim.signal, passive: true } as const, vigias: { disconnect(): void }[] = [];
  const encerrar = () => {
    if (!viva) return false;
    viva = false; fim.abort();
    for (const v of vigias) v.disconnect();
    cancelAnimationFrame(pedido);
    return true;
  };
  tela.addEventListener('webglcontextlost', () => { if (encerrar()) op.aoPerder?.(); });

  const malha: Record<string, Malha> = { face: grade(gl, 1, 1), folha: grade(gl, 1, 18) };
  const tex: Record<string, WebGLTexture> = {}, altura: Record<string, number> = {};
  const url = (n: string) => `${import.meta.env?.BASE_URL ?? '/'}arte/${n}`;
  const carregar = async (nome: string, arquivo: string, { urgente = false, repetir = false } = {}) => {
    const im = (await imagem(url(arquivo), urgente)) as HTMLImageElement;
    if (!viva) return;
    tex[nome] = textura(gl, im, { repetir });
    altura[nome] = im.naturalHeight;
  };
  const deitada = () => tela.clientWidth > tela.clientHeight * 1.05;
  const m = Math.max(tela.clientWidth, tela.clientHeight * 0.62) * Math.min(1.5, devicePixelRatio || 1) < 1000 ? '-m' : '';
  /** O céu e a capa têm um desenho para a tela em pé e outro para a deitada. */
  const daForma = async (largo: boolean, capa: boolean) => {
    const f = largo ? 'larga' : '';
    if (capa && !tex[`capa${f}`]) await carregar(`capa${f}`, `livro/capa${f}${m}.webp`, { urgente: true });
    if (!capa && !tex[`ceu${f}`]) await carregar(`ceu${f}`, `livro/ceu${f}${m}.webp`);
  };
  const letra = Promise.all([document.fonts.load('80px "Great Vibes"', 'Gabriel & Dayseanne Para'), document.fonts.load('italic 700 30px "Cormorant Infant"', '09 de outubro')]).catch(() => {});
  const mono = imagem(url(`monograma${m}.webp`), true) as Promise<HTMLImageElement>;
  const primeiras = Promise.all([letra, mono, ...(op.aberta ? [] : [daForma(deitada(), true), carregar('linho', 'linho.webp', { urgente: true, repetir: true }), carregar('pano', 'linho-vinho.webp', { urgente: true, repetir: true })])]);
  primeiras.catch(() => {});

  const prog = await programas(gl, {
    folha: [P.FOLHA_VS, P.FOLHA_FS],
    ceu: [P.FOLHA_VS, P.CEU_FS],
    chao: [P.FOLHA_VS, P.CHAO_FS],
    mesa: [P.FACE_VS, P.MESA_FS],
    livro: [P.FACE_VS, P.LIVRO_FS],
    nomes: [P.FACE_VS, P.NOMES_FS],
    luz: [P.LUZ_VS, P.LUZ_FS],
    petala: [P.PETALA_VS, P.PETALA_FS],
  });
  const nada = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return textura(gl, c); })();

  // ---------- medidas ----------
  let W = 1, H = 1, dpr = 1, qualidade = 1, lugar = arranjo(1, 2);
  let nomes: Escrito | null = null, bordado: { textura: WebGLTexture; area: Recorte } | null = null, bordadoEm = '';
  function medir() {
    const r = tela.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(1.5, devicePixelRatio || 1) * qualidade;
    const lw = Math.round(W * dpr), lh = Math.round(H * dpr);
    if (tela.width !== lw || tela.height !== lh) { tela.width = lw; tela.height = lh; }
    lugar = arranjo(W, H);
  }
  function escrever() {
    if (!viva) return;
    nomes?.soltar();
    nomes = escreverNomes(gl, W, H, lugar);
  }
  async function bordar() {
    const forma = lugar.largo ? 'larga' : '';
    if (!viva || op.aberta || bordadoEm === forma + 'x') return;
    const im = await mono;
    if (!viva) return;
    if (bordado) gl.deleteTexture(bordado.textura);
    bordado = bordarCapa(gl, im, op.para ?? '', lugar);
    bordadoEm = forma + 'x';
  }

  // ---------- estado ----------
  let toque = op.aberta ? -PRONTA : NaN, tempo = 0, pressa = 1;
  let congelado = false, visivel = true, revelou = !!op.aberta, terminou = false, pronta = false, rolagem = 0;
  /** Quando os dois acenaram e quando caíram pétalas pela última vez. */
  let adeus = 0, chuva = op.aberta ? -PRONTA : NaN;
  const luz = { x: -0.25, y: -0.2, ax: -0.25, ay: -0.2 }, mira = { x: 0, y: 0, ax: 0, ay: 0 };

  function camera(t: number): Camera {
    const { olho, horizonte, pagina, largo, prop } = lugar, meio = pagina.p / 2 + FUNDO;
    // o livro fechado ocupa quase a largura toda no celular e boa parte da altura no computador
    const cabeLivro = largo ? Math.max(pagina.p / 0.70, pagina.l / prop / 0.82) : Math.max(pagina.l / prop / 0.835, pagina.p / 0.74);
    const desce = macio((t - 0.62) / 2.55), chega = macio((t - 0.85) / 2.75), puxa = 1 - macio((t - 2.3) / 2.2);
    const recua = Math.sin(limitar(t / 2.2) * Math.PI) * 0.10;
    const respira = t < 0 && !op.parada ? Math.sin(tempo * 0.8) * 0.006 : 0;
    const alto = misturar(77 * GRAUS, 0, desce), volta = misturar(-0.075, 0, macio(t / 1.8)) + mira.x * (t < 0.5 ? 0.02 : 0);
    const alvo: V3 = [0, misturar(0, olho, chega), misturar(meio + (largo ? 0.035 : 0.05) * pagina.p, 0, chega)];
    const d = misturar(cabeLivro * FOCO * (1 + recua + respira), FOCO * (1 + 0.055 * puxa), chega);
    const passeio = largo ? 0.055 : 0.04, solto = macio((t - 2.4) / 1.4);
    return {
      olho: [alvo[0] + Math.sin(volta) * Math.cos(alto) * d + mira.x * passeio * solto, alvo[1] + Math.sin(alto) * d - (mira.y * 0.025 + rolagem * -0.10) * solto, alvo[2] + Math.cos(volta) * Math.cos(alto) * d],
      alvo: [alvo[0], alvo[1] + rolagem * 0.05 * solto, alvo[2]],
      foco: FOCO, desvio: misturar(0, 1 - 2 * horizonte, chega), proporcao: prop,
    };
  }

  /** Uma folha de pé (ou a caminho): onde está a dobra, o ângulo, o quanto verga e o que mostra. */
  interface Folha { imagem: WebGLTexture; recorte: Recorte; x: number; y: number; z: number; l: number; a: number; fi: number; k: number }
  function dePe(p: Peca, t: number, i: number): Folha {
    const [onde, corre] = mola(t - p.em, p.ritmo), deita = 2.2 + i * 0.25;
    // deitada, a folha cabe na página; a que é mais larga cresce enquanto sobe
    const cresce = misturar(Math.min(1, lugar.pagina.l * 0.965 / (p.l + 2 * Math.abs(p.x))), 1, suave(0, 0.9, onde));
    const treme = op.parada ? 0 : Math.sin(tempo * 0.7 + i * 1.9) * 0.22;
    return { imagem: tex[p.imagem] ?? nada, recorte: p.recorte, x: p.x * cresce, y: 0.0012 * i, z: p.z, l: p.l * cresce, a: p.a * cresce,
      fi: (misturar(deita, 90, onde) + (treme - rolagem * 7) * limitar(onde)) * GRAUS, k: -corre * p.verga * 0.42 };
  }
  function osNoivos(t: number): Folha | null {
    const n = lugar.noivos, x = t - n.em;
    if (x <= 0 || !tex.noivos) return null;
    // saem de uma fenda no chão, passam do ponto, caem e amassam um tiquinho
    const sobe = limitar(x / 0.24), voo = limitar((x - 0.16) / 0.42), pulo = 0.075 * 4 * voo * (1 - voo);
    const [assenta] = mola(x - 0.58, 17, 0.36), amassa = x < 0.58 ? 1 + 0.045 * Math.sin(voo * Math.PI) : 1 - 0.07 * (1 - assenta);
    const m = medidas.acenar, [coluna, linha] = casa(m, quadroDoAdeus()), linhas = Math.ceil(m.n / m.col), sai = 1 - (1 - sobe) ** 2;
    return { imagem: tex.noivos, recorte: [coluna / m.col, linha / linhas, 1 / m.col, sai / linhas], x: 0, y: (sai >= 1 ? -n.chao : 0) + pulo, z: n.z, l: n.l * (2 - amassa), a: n.a * sai * amassa, fi: 90 * GRAUS, k: 0 };
  }
  const quadroDoAdeus = () => (op.parada ? medidas.acenar.pose[2] : ADEUS[Math.min(ADEUS.length - 1, Math.max(0, Math.floor((tempo - adeus) * 24)))]);

  /** O que uma folha recebe das que estão na frente dela. */
  function sombras(quem: (Folha | null | undefined)[], forca: number, macia: number): Uniformes {
    const v = quem.filter((f): f is Folha => !!f).slice(0, 6), A = new Float32Array(24), B = new Float32Array(24), R = new Float32Array(24);
    const u: Uniformes = { uQuantas: v.length, uSA: A, uSB: B, uSR: R };
    for (let i = 0; i < 6; i++) {
      const f = v[i];
      u[`uS${i}`] = f?.imagem ?? nada;
      if (f) { A.set([f.x, f.y, f.z, f.fi], i * 4); B.set([f.l, f.a, forca, macia], i * 4); R.set(f.recorte as unknown as number[], i * 4); }
    }
    return u;
  }

  function quadro(alvo: WebGLFramebuffer | null = null, instante?: number) {
    const g = gl, t = instante ?? (Number.isNaN(toque) ? -1 : tempo - toque), { largo, pagina, pecas, olho } = lugar;
    const cam = camera(t), uVP = matrizDaCamera(cam), comum = { uTempo: op.parada ? 2 : tempo, uVP, uOlho: cam.olho as unknown as number[] };
    g.bindFramebuffer(g.FRAMEBUFFER, alvo);
    g.viewport(0, 0, tela.width, tela.height);
    g.clearColor(0.44, 0.335, 0.275, 1);
    g.clear(g.COLOR_BUFFER_BIT);

    const forma = largo ? 'larga' : '', zb = FUNDO, zf = FUNDO + pagina.p, meioZ = (zb + zf) / 2;
    const abre = t < 0 ? 0 : giroDaCapa(t - 0.10) * (Math.PI + 0.075), noChao = t > 3.7;
    const face = (O: V3, U: V3, V: V3, n: V3, mais: Uniformes) => {
      // só as faces viradas para a câmera
      if (ponto(n, [cam.olho[0] - O[0], cam.olho[1] - O[1], cam.olho[2] - O[2]]) <= 0) return;
      usar(g, prog.livro, { ...comum, uO: O as any, uU: U as any, uV: V as any, uN: n as any, uLado: [Math.hypot(...U), Math.hypot(...V)], uLuz: [luz.x, luz.y], uFio: nada, uFolhas: 11, uArea: [2, 2, 1, 1], uNitido: 1, ...mais });
      malha.face.desenhar();
    };

    // ---------- a mesa e o livro ----------
    const cl = pagina.l + ABA, cp = pagina.p + ABA * 2, base = -MIOLO - PAPELAO;
    if (!noChao && tex.linho && tex.pano) {
      usar(g, prog.mesa, { ...comum, uO: [-14, base, -14], uU: [28, 0, 0], uV: [0, 0, 28], uTex: tex.linho, uLivro: [ABA / 2, meioZ, cl / 2, cp / 2], uCapa: [MIOLO + PAPELAO * (abre > 0.5 ? 1 : 2), abre, -pagina.l / 2, MIOLO], uLuz: [luz.x, luz.y] });
      malha.face.desenhar();
      const pano = { uTex: tex.pano, uMat: 1 }, x0 = -pagina.l / 2, x1 = x0 + cl, b0 = zb - ABA, b1 = zf + ABA;
      // contracapa, com a beirada aparecendo em volta das folhas
      face([x0, -MIOLO, b0], [cl, 0, 0], [0, 0, cp], [0, 1, 0], pano);
      face([x0, -MIOLO, b1], [cl, 0, 0], [0, -PAPELAO, 0], [0, 0, 1], pano);
      face([x1, -MIOLO, b1], [0, 0, -cp], [0, -PAPELAO, 0], [1, 0, 0], pano);
      const folhas = { uTex: nada, uMat: 2 };
      face([x0, 0, zf], [pagina.l, 0, 0], [0, -MIOLO, 0], [0, 0, 1], folhas);
      face([pagina.l / 2, 0, zf], [0, 0, -pagina.p], [0, -MIOLO, 0], [1, 0, 0], folhas);
      face([x0, 0, zb], [0, 0, pagina.p], [0, -MIOLO, 0], [-1, 0, 0], folhas);
    }

    // ---------- o que se levanta ----------
    const desenharCapa = () => {
      const capa = tex[`capa${forma}`];
      if (noChao || !capa || !tex.pano) return;
      const c = Math.cos(abre), s = Math.sin(abre), d: V3 = [c * cl, s * cl, 0], n: V3 = [-s, c, 0], h: V3 = [-pagina.l / 2, 0.004, zb - ABA], e: V3 = [n[0] * PAPELAO, n[1] * PAPELAO, 0];
      const pano = { uTex: tex.pano, uMat: 1 };
      face([h[0] + d[0], h[1] + d[1], h[2] + cp], [0, 0, -cp], e, [c, s, 0], pano);
      face([h[0], h[1], h[2] + cp], d, e, [0, 0, 1], pano);
      face([h[0], h[1], h[2]], [0, 0, cp], e, [-c, -s, 0], pano);
      face(h, d, [0, 0, cp], [-n[0], -n[1], 0], { uTex: tex.pano, uMat: 3 });
      const nitido = Math.max(1, (altura[`capa${forma}`] ?? 1000) / 700);
      face([h[0] + e[0], h[1] + e[1], h[2]], d, [0, 0, cp], n, { uTex: capa, uMat: 0, uFio: bordado?.textura ?? nada, uArea: bordado?.area ?? [2, 2, 1, 1], uNitido: nitido });
    };
    const capaNaFrente = abre < Math.PI * 0.55;
    if (t >= 0.1 && pronta) {
      const v: Record<string, Folha> = {};
      pecas.forEach((p, i) => { v[p.nome] = dePe(p, t, i); });
      const lista = pecas.map((p) => ({ p, f: v[p.nome] })), noivos = osNoivos(t);
      const [subiu, corre] = mola(t - 1.12, 5.6, 0.68), ceu: Folha = { imagem: tex[`ceu${forma}`] ?? nada, recorte: [0, 0, 1, 1], x: 0, y: misturar(0.007, lugar.ceu.y, limitar(subiu)), z: FUNDO + 0.002, l: lugar.ceu.l, a: lugar.ceu.a, fi: misturar(180, 90, subiu) * GRAUS, k: corre * 0.085 };
      const acende = suave(3.0, 3.75, t), chegou = suave(3.2, 4.6, t);
      // de que lado do céu a câmera está: enquanto vê o verso, ele cobre tudo
      const nCeu: V3 = [0, Math.cos(ceu.fi + ceu.k), Math.sin(ceu.fi + ceu.k)], topo: V3 = [0, Math.sin(ceu.fi + ceu.k * 0.5) * ceu.a, ceu.z - Math.cos(ceu.fi + ceu.k * 0.5) * ceu.a];
      const verso = ponto(nCeu, [cam.olho[0] - topo[0], cam.olho[1] - topo[1], cam.olho[2] - topo[2]]) < 0;
      const cadeiras = lista.filter((x) => x.p.imagem === 'corredor').map((x) => x.f), flores = lista.filter((x) => x.p.imagem === 'frente').map((x) => x.f);

      const pintarCeu = () => {
        usar(g, prog.ceu, {
          ...comum, ...sombras([v.mar, v.restaurante, v.arco], 0.42, 0.16), uTex: ceu.imagem, uMono: tex.mono ?? nada, uBase: [ceu.x, ceu.y, ceu.z, ceu.l], uForma: [ceu.a, ceu.fi, ceu.k, 0],
          uLado: [ceu.l, ceu.a], uPasso: [1.4 / (altura[`ceu${forma}`] ?? 1000) * ceu.a / ceu.l, 1.4 / (altura[`ceu${forma}`] ?? 1000)],
          uClarao: nomes ? [0.5, 1 - (olho - (nomes.meio - lugar.horizonte) * cabe(FUNDO) - lugar.ceu.y) / ceu.a, nomes.largura * lugar.prop * cabe(FUNDO) / ceu.l * 0.66, nomes.alto * cabe(FUNDO) / ceu.a * 0.92] : [0.5, 0.3, 0.4, 0.2],
          uSol: suave(1.7, 3.6, t), uLuzBaixo: suave(1.05, 1.5, t) * (1 - suave(2.0, 2.6, t)),
        });
        malha.folha.desenhar();
      };
      const pintar = (f: Folha, mais: Uniformes, sobra: Uniformes) => {
        const centro: V3 = [f.x, f.y + Math.sin(f.fi) * f.a * 0.6, f.z - Math.cos(f.fi) * f.a * 0.6], e: V3 = [cam.olho[0] - centro[0], cam.olho[1] - centro[1], cam.olho[2] - centro[2]];
        const en = Math.max(0.15, Math.cos(f.fi) * e[1] + Math.sin(f.fi) * e[2]), grosso = 0.0052;
        const bx = limitar(grosso * e[0] / en, -0.012, 0.012) / f.l * f.recorte[2], by = limitar(grosso * (Math.sin(f.fi) * e[1] - Math.cos(f.fi) * e[2]) / en, -0.012, 0.012) / f.a * f.recorte[3];
        usar(g, prog.folha, { ...comum, ...sobra, uTex: f.imagem, uBase: [f.x, f.y, f.z, f.l], uForma: [f.a, f.fi, f.k, 0], uRec: f.recorte as any, uBorda: [-bx, by], uAlfa: 1, uMar: 0, uAcende: -1, uVento: 0, uNoite: 0, ...mais });
        malha.folha.desenhar();
      };
      const brilho = (f: Folha, u: number, w: number, raio: number, cor: V3, forca: number) => {
        if (forca <= 0.003) return;
        const s = (1 - w) * f.a;
        usar(g, prog.luz, { ...comum, uPonto: [f.x + (u - 0.5) * f.l, f.y + Math.sin(f.fi) * s, f.z - Math.cos(f.fi) * s + 0.004, raio], uCor: [...cor, forca] });
        malha.face.desenhar();
      };
      const petalas = (grupo: number, tamanho: number, z0: number, z1: number, topo: number) => {
        if (Number.isNaN(chuva) || op.parada) return;
        usar(g, prog.petala, { ...comum, uDesde: tempo - chuva, uGrupo: grupo, uCampo: [lugar.prop * cabe((z0 + z1) / 2) * 0.54, topo, z0, z1], uSempre: 3, uTamanho: tamanho });
        malha.face.desenhar(largo ? 34 : 22);
      };

      if (!verso) pintarCeu();
      if (!verso && nomes && t > NOMES_EM) {
        const escrita = 1 - (1 - limitar((t - NOMES_EM) / NOMES_DURAM)) ** 1.25;
        for (const e of nomes.folhas) {
          const p = e.data ? suave(NOMES_EM + NOMES_DURAM - 0.25, NOMES_EM + NOMES_DURAM + 0.75, t) : escrita;
          if (p <= 0) continue;
          usar(g, prog.nomes, { ...comum, uO: e.canto as any, uU: [e.lado[0], 0, 0], uV: [0, -e.lado[1], 0], uTex: e.imagem, uQuando: e.quando, uCaixa: [e.w, e.h], uProg: p, uPonto: H / 844 });
          malha.face.desenhar();
        }
      }
      if (ceu.fi < 178 * GRAUS) {
        usar(g, prog.chao, { ...comum, ...sombras([noivos, v.arco, v.restaurante, ...cadeiras.slice(0, largo ? 0 : 2), ...flores.slice(0, 2), v.mar], 0.72, 0.10), uTex: tex.chao ?? nada, uBase: [0, 0, zf, pagina.l], uForma: [pagina.p, 0, 0, 0], uPagina: [pagina.l, pagina.p, 0.98, 0.92], uCalor: acende, uCoberta: suave(118, 178, ceu.fi / GRAUS) });
        malha.face.desenhar();
        const frio = 1 - chegou;
        pintar(v.mar, { uMar: 1, uNoite: 0 }, sombras([v.restaurante, v.arco], 0.5, 0.12));
        pintar(v.restaurante, { uAcende: acende, uVento: op.parada ? 0 : 0.7, uNoite: frio * 0.3 }, sombras([v.arco, noivos], 0.62, 0.085));
        const vela = acende * (0.88 + 0.12 * Math.sin(tempo * 7.3) * Math.sin(tempo * 3.1));
        const rr = v.restaurante.a;
        for (const [u, w] of [[0.258, 0.53], [0.501, 0.513], [0.746, 0.53]]) brilho(v.restaurante, u, w, rr * 0.30, [1, 0.62, 0.24], acende * 0.30);
        brilho(v.restaurante, 0.5, 0.60, rr * 0.95, [1, 0.55, 0.20], acende * 0.13);
        pintar(v.arco, { uVento: op.parada ? 0 : 1 }, sombras([noivos, ...flores], 0.5, 0.09));
        for (const u of [0.131, 0.862]) brilho(v.arco, u, 0.89, v.arco.a * 0.15, [1, 0.66, 0.28], vela * 0.42);
        petalas(0, 0.021, -0.30, 0.02, 1.02);
        if (noivos) pintar(noivos, {}, sombras([], 0, 0));
        for (const { p, f } of lista) if (p.imagem === 'corredor') pintar(f, {}, sombras(flores, 0.55, 0.10));
        for (const f of flores) pintar(f, { uVento: op.parada ? 0 : 1.2 }, sombras([], 0, 0));
        petalas(1, 0.027, 0.44, 0.80, 0.92);
      }
      if (!capaNaFrente) desenharCapa();
      if (verso) pintarCeu();
    }
    if (capaNaFrente || !pronta) desenharCapa();

    if (alvo || instante !== undefined) return;
    if (Number.isNaN(chuva) && t > 3.35) chuva = tempo;
    if (!adeus && t > lugar.noivos.em + 0.35) adeus = tempo;
    if (adeus && tempo - adeus > 11) adeus = tempo;
    if (!revelou && t > DURACAO - 0.6) { revelou = true; op.aoRevelar?.(); }
    if (!terminou && pronta && t > DURACAO + 0.3) {
      terminou = true;
      // a capa e a mesa não voltam: a memória delas fica para o resto da página
      if (!congelado) for (const n of ['capa', 'capalarga', 'linho', 'pano']) if (tex[n]) { gl.deleteTexture(tex[n]); delete tex[n]; }
      op.aoTerminar?.();
    }
  }

  /** Desenha fora da tela o que a abertura usa, porque o primeiro uso de cada peça é o que engasga, e mede o aparelho:
   *  a nitidez é escolhida com o livro fechado e não muda no meio da cena. */
  function aquecer() {
    if (!viva) return;
    const cor = gl.createTexture()!, f = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, cor);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, tela.width, tela.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cor, 0);
    const um = new Uint8Array(4), pesar = (t: number) => { const a = performance.now(); quadro(f, t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, um); return performance.now() - a; };
    let peso = Infinity;
    const antes = pronta;
    pronta = true;
    if (op.aberta) peso = pesar(PRONTA); else for (const t of [0.7, 1.7, 3.6]) peso = pesar(t);
    if (peso > 90) peso = 60; else for (let i = 0; i < 3; i++) peso = Math.min(peso, pesar(3.6));
    pronta = antes;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f); gl.deleteTexture(cor);
    const folga = Math.sqrt(12 / (peso * 1.25));
    if (folga < 0.94) { qualidade = Math.max(0.65, folga); medir(); quadro(); }
  }

  // ---------- laço de quadros ----------
  let anterior = 0, medias = 0, contagem = 0;
  function rodar(agora: number) {
    pedido = 0;
    const dt = Math.min(0.05, (agora - anterior) / 1000 || 0.016);
    // só com a cena já pronta: mudar a nitidez durante a abertura daria um tranco
    if (anterior && !congelado && terminou) {
      const bruto = agora - anterior;
      if (bruto < 200) { medias += bruto; contagem++; }
      if (contagem === 45) {
        const media = medias / contagem;
        medias = contagem = 0;
        // acima de 40 ms: o iPhone economizando bateria desenha 30 vezes por segundo de propósito, e isso não é aparelho fraco
        if (media > 40 && qualidade > 0.55) { qualidade = Math.max(0.5, qualidade * 0.85); medir(); }
      }
    }
    anterior = agora;
    if (!congelado) tempo += dt * (terminou ? 1 : pressa);
    const k = 1 - Math.exp(-dt * 3.4);
    luz.x += (luz.ax - luz.x) * k; luz.y += (luz.ay - luz.y) * k;
    mira.x += (mira.ax - mira.x) * k; mira.y += (mira.ay - mira.y) * k;
    if (!op.parada && !tocou) { luz.ax = Math.sin(tempo * 0.55) * 0.75; luz.ay = Math.cos(tempo * 0.43) * 0.35 - 0.1; }
    quadro();
    if (visivel && !congelado && !(op.parada && terminou && tempo > 1)) agendar();
  }
  const agendar = () => { if (!pedido && viva) pedido = requestAnimationFrame(rodar); };

  let tocou = false;
  const apontar = (x: number, y: number) => { tocou = true; luz.ax = x * 1.6; luz.ay = y * 1.2; mira.ax = x * 2; mira.ay = y * 2; };
  addEventListener('pointermove', (e) => { if (op.parada) return; const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; if (e.pointerType === 'touch') { luz.ax = x * 1.6; luz.ay = y * 1.2; tocou = true; } else apontar(x, y); }, ouvir);
  // só nos aparelhos que contam a inclinação sem pedir licença
  if (!op.parada && matchMedia('(pointer: coarse)').matches && !('requestPermission' in (window.DeviceOrientationEvent ?? {}))) {
    let zero: [number, number] | null = null;
    addEventListener('deviceorientation', (e) => {
      if (e.gamma === null || e.beta === null) return;
      zero ??= [e.gamma, e.beta];
      // o ponto de descanso acompanha a mão devagar
      zero[0] += (e.gamma - zero[0]) * 0.01; zero[1] += (e.beta - zero[1]) * 0.01;
      apontar(limitar((e.gamma - zero[0]) / 44, -0.5, 0.5), limitar((e.beta - zero[1]) / 44, -0.5, 0.5));
    }, ouvir);
  }
  const rolar = () => { rolagem = limitar(scrollY / H, 0, 1.2); };
  rolar();
  addEventListener('scroll', rolar, ouvir);
  let larguraAntes = W;
  const refazer = () => {
    const antes = [tela.width, tela.height].join();
    medir();
    if (antes === [tela.width, tela.height].join()) return;
    const mudou = Math.abs(W - larguraAntes) > 1;
    larguraAntes = W;
    if (mudou) {
      // girou o aparelho: o céu e a capa são outros
      void Promise.all([daForma(lugar.largo, false), terminou ? null : daForma(lugar.largo, true)]).then(() => { if (terminou) return; return bordar(); }).then(() => agendar(), () => {});
    }
    if (pronta && (mudou || W > 700)) escrever();
    // redesenha já: trocar o tamanho apaga a tela
    quadro(); agendar();
  };
  medir(); larguraAntes = W;
  const tamanho = new ResizeObserver(refazer);
  const olheiro = new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting; anterior = 0;
    // quem desce antes do fim encontra a cena pronta quando voltar
    if (!visivel && tempo - toque > 1 && !terminou) { toque = tempo - PRONTA; quadro(); }
    if (visivel) agendar();
  });
  document.addEventListener('visibilitychange', () => { anterior = 0; if (!document.hidden) agendar(); }, ouvir);

  await primeiras;
  await bordar();
  tex.mono = textura(gl, await mono);
  tamanho.observe(tela); olheiro.observe(tela); vigias.push(tamanho, olheiro);
  tempo += 0.001;
  if (!op.aberta) { quadro(); op.aoMostrar?.(); }
  agendar();
  const completa = Promise.all([
    daForma(lugar.largo, false), carregar('mar', `livro/mar${m}.webp`), carregar('restaurante', `livro/restaurante${m}.webp`), carregar('arco', `livro/arco${m}.webp`),
    carregar('corredor', `livro/corredor${m}.webp`), carregar('frente', `livro/frente${m}.webp`), carregar('chao', `livro/chao${m}.webp`), carregar('noivos', 'noivos/acenar.avif').catch(() => carregar('noivos', 'noivos/acenar.webp')),
  ]).then(() => { escrever(); aquecer(); }).then(() => {
    if (!viva) throw new Error('contexto perdido');
    pronta = true;
    if (op.aberta) { quadro(); op.aoMostrar?.(); }
    agendar();
  });
  completa.catch(() => {});

  return {
    pronta: completa,
    abrir() { if (Number.isNaN(toque)) completa.then(() => { toque = tempo; agendar(); }, () => {}); },
    /** Tocou de novo: o resto da abertura corre. */
    apressar() { if (!Number.isNaN(toque) && !terminou) pressa = 3.2; },
    /** Um carinho na cena pronta: eles acenam e caem pétalas. */
    acenar() { if (!terminou) return; adeus = tempo; if (tempo - chuva > 5) chuva = tempo; agendar(); },
    get acabou() { return terminou; },
    /** A cena como ela está, vista do topo da página: fica no lugar da tela quando o aparelho derruba os gráficos. */
    foto(): Promise<Blob | null> {
      if (!viva || gl.isContextLost()) return Promise.resolve(null);
      const r = rolagem;
      rolagem = 0; quadro(null, Math.max(PRONTA, tempo - toque));
      const imagem = new Promise<Blob | null>((certo) => tela.toBlob((b) => certo(gl.isContextLost() ? null : b), 'image/jpeg', 0.88));
      rolagem = r; quadro();
      return imagem;
    },
    destruir() { if (encerrar()) soltarGL(gl); },
    /** Só para teste: desenha a cena parada em um instante. */
    congelar(seg: number, relogio = 3) {
      congelado = true;
      tempo = relogio + Math.max(0, seg);
      toque = seg < 0 ? NaN : relogio;
      chuva = seg > 3.35 ? relogio + 3.35 : NaN; adeus = relogio + lugar.noivos.em + 0.35;
      luz.x = luz.ax = -0.2; luz.y = luz.ay = -0.1;
      medir(); quadro();
    },
  };
}
export type Livro = NonNullable<Awaited<ReturnType<typeof montarLivro>>>;
