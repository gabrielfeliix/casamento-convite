// O pouco de 3D que a cena precisa: uma câmera com perspectiva e lente deslocada, que mantém em pé o que está em pé.
export type V3 = readonly [number, number, number];

const menos = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vezes = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ponto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unir = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };

export interface Camera {
  olho: V3;
  alvo: V3;
  /** Distância em que uma unidade do mundo ocupa a altura toda da tela. */
  foco: number;
  /** Quanto a imagem sobe na tela, de -1 a 1: a lente desliza em vez de a câmera se inclinar. */
  desvio: number;
  proporcao: number;
}

export function matrizDaCamera({ olho, alvo, foco, desvio, proporcao }: Camera): Float32Array {
  const f = unir(menos(alvo, olho));
  const lado = unir(vezes(f, [0, 1, 0])), cima = vezes(lado, f);
  const k = 2 * foco, kx = k / proporcao;
  const t = [-ponto(lado, olho), -ponto(cima, olho), -ponto(f, olho)];
  // w é a distância à frente da câmera; a cena é desenhada do fundo para a frente e não usa profundidade
  return new Float32Array([
    lado[0] * kx, cima[0] * k + f[0] * desvio, 0, f[0],
    lado[1] * kx, cima[1] * k + f[1] * desvio, 0, f[1],
    lado[2] * kx, cima[2] * k + f[2] * desvio, 0, f[2],
    t[0] * kx, t[1] * k + t[2] * desvio, 0, t[2],
  ]);
}
