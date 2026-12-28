// Onde cada coisa fica. Uma unidade do mundo é a altura da tela no plano do arco (z = 0), então dá para montar a cena no papel antes de desenhar.
import camadas from '../camadas.json';
import quadros from '../quadros.json';
import type { V3 } from './matriz.ts';

/** Distância da câmera ao arco no fim da abertura. */
export const FOCO = 2;
/** Plano do céu: é também a dobra do fundo da página. */
export const FUNDO = -0.75;
/** O quanto cabe na tela, em altura, na distância z. */
export const cabe = (z: number) => (FOCO - z) / FOCO;

export type Recorte = readonly [number, number, number, number];
export type Imagem = 'mar' | 'restaurante' | 'arco' | 'corredor' | 'frente' | 'noivos';
export interface Peca {
  nome: string;
  imagem: Imagem;
  recorte: Recorte;
  x: number;
  z: number;
  l: number;
  a: number;
  /** Instante em que se levanta. */
  em: number;
  /** Rapidez da mola e o quanto o papel verga ao subir. */
  ritmo: number;
  verga: number;
}
const TUDO: Recorte = [0, 0, 1, 1];
/** Metade esquerda e direita do que tem dois lados com vazio no meio. */
const LADO = { corredor: [[0, 0, 0.362, 1], [0.592, 0, 0.408, 1]], frente: [[0.006, 0, 0.506, 0.985], [0.52, 0, 0.474, 0.985]] } as const;
const razao = (nome: keyof typeof camadas, r: Recorte = TUDO) => camadas[nome].l * r[2] / (camadas[nome].a * r[3]);

export function arranjo(W: number, H: number) {
  const prop = W / H, largo = W > H * 1.05;
  /** Altura dos olhos e onde fica, na tela, a linha dos olhos (0 em cima, 1 embaixo). */
  const olho = largo ? 0.62 : 0.70, horizonte = (largo ? 0.915 : 0.88) - olho;
  const meia = (z: number) => prop * cabe(z) / 2;
  // a página tem a medida da capa, que é a do céu; ele precisa sobrar um pouco dos lados para a câmera poder mexer
  const pl = largo ? prop * cabe(FUNDO) * 1.10 : Math.max(0.80, prop * cabe(FUNDO) * 1.13), pp = largo ? pl / 1.5 : pl * 1.5;

  const aArco = largo ? 0.64 : Math.min(0.56, prop * 0.98 * 1.512), lArco = aArco * razao('arco') * 1.05;
  const aRest = largo ? 0.52 : Math.min(0.40, meia(-0.36) * 2 * 1.12 / razao('restaurante'));
  const aCad = largo ? 0.225 : 0.175, aFlor = largo ? 0.40 : Math.min(0.275, meia(0.42) * 1.52);
  const lMar = largo ? meia(-0.58) * 2 * 1.10 : Math.max(0.98, meia(-0.58) * 2 * 1.12);

  const pecas: Peca[] = [
    { nome: 'mar', imagem: 'mar', recorte: TUDO, x: 0, z: -0.58, l: lMar, a: lMar / razao('mar'), em: 1.72, ritmo: 7.6, verga: 0.10 },
    { nome: 'restaurante', imagem: 'restaurante', recorte: TUDO, x: 0, z: -0.36, l: aRest * razao('restaurante'), a: aRest, em: 1.98, ritmo: 6.8, verga: 0.12 },
    { nome: 'arco', imagem: 'arco', recorte: TUDO, x: 0, z: 0, l: lArco, a: aArco, em: 2.28, ritmo: 6.4, verga: 0.13 },
  ];
  const fileira = (z: number, vao: number, quantas: number, em: number) => {
    for (const lado of [0, 1]) {
      const r = LADO.corredor[lado], l = aCad * razao('corredor', r);
      for (let i = 0; i < quantas; i++) pecas.push({ nome: `cadeiras${lado}${i}${em}`, imagem: 'corredor', recorte: r, x: (lado ? 1 : -1) * (vao + l * (0.5 + i * 0.93)), z, l, a: aCad, em: em + i * 0.06 + lado * 0.05, ritmo: 8.2, verga: 0.07 });
    }
  };
  if (largo) { fileira(0.09, 0.235, 2, 2.52); fileira(0.27, 0.235, Math.ceil((meia(0.27) - 0.235) / (aCad * 1.27)), 2.66); }
  else fileira(0.23, 0.118, 1, 2.62);
  for (const lado of [0, 1]) {
    const r = LADO.frente[lado], l = aFlor * razao('frente', r);
    pecas.push({ nome: `flores${lado}`, imagem: 'frente', recorte: r, x: (lado ? 1 : -1) * (meia(0.42) + (largo ? 0.012 : 0.02) - l / 2), z: 0.42, l, a: aFlor, em: 2.86 + lado * 0.08, ritmo: 7, verga: 0.12 });
  }

  /** Onde o arco começa na tela: os nomes e a data acabam antes. */
  const topoDoArco = horizonte + olho - aArco;

  const { l: ql, a: qa, y: qy } = quadros.acenar;
  const aNoivos = largo ? 0.385 : Math.min(0.335, aArco * 0.6);
  /** O casal: a altura é a do quadro inteiro, e o chão do desenho fica um pouco acima da borda dele. */
  const noivos = { z: 0.055, l: aNoivos * ql / qa, a: aNoivos, chao: aNoivos * (1 - qy / qa), em: 3.12 };

  /** Do ponto da tela (0 a 1) para o plano z do mundo, com a câmera no lugar final. */
  const noPlano = (fx: number, fy: number, z: number): V3 => [(fx - 0.5) * prop * cabe(z), olho - (fy - horizonte) * cabe(z), z];
  return { prop, largo, olho, horizonte, topoDoArco, pagina: { l: pl, p: pp }, pecas, noivos, noPlano,
    /** O céu desce um pouco atrás da página para a parte clara ficar na altura dos nomes. */
    ceu: { l: pl, a: pp, y: largo ? -pp * 0.085 : -pp * 0.02 } };
}
export type Arranjo = ReturnType<typeof arranjo>;
