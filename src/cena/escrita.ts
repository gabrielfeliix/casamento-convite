// A caneta: diz em que instante cada ponto dos nomes é escrito, seguindo o traço das letras em vez de abrir a imagem aos pedaços.
import { LETRAS, PALAVRAS } from './letras.ts';

export interface Palavra {
  texto: string;
  /** Começo da linha de base e tamanho da letra, em pontos do mapa. */
  x: number;
  y: number;
  corpo: number;
}

/** O quanto a palavra seguinte começa antes de a anterior acabar, para a escrita nunca parar (em corpos de letra). */
const EMENDA = 0.8;
/** Até onde o instante de um traço vale em volta dele, para a borda macia e a sombra (em corpos de letra). */
const FOLGA = 0.085;

/** Instante de cada ponto, de 0 (a caneta encosta) a 1 (o último traço). */
export function mapaDaCaneta(w: number, h: number, palavras: readonly Palavra[]): Float32Array {
  const quando = new Float32Array(w * h), fora = new Float32Array(w * h).fill(1e9);
  let agora = 0, fim = 0;
  for (const { texto, x, y, corpo } of palavras) {
    const k = corpo / 1000, folga = Math.max(3, FOLGA * corpo);
    agora = Math.max(0, fim - EMENDA * corpo);
    for (const [letra, anda] of PALAVRAS[texto]) for (const q of LETRAS[letra]) {
      for (let i = 0; i + 5 < q.length; i += 3) {
        const x1 = (q[i] + anda) * k + x, y1 = q[i + 1] * k + y, r1 = Math.abs(q[i + 2]) * k;
        const dx = (q[i + 3] + anda) * k + x - x1, dy = q[i + 4] * k + y - y1, dr = Math.abs(q[i + 5]) * k - r1;
        const comprimento = Math.hypot(dx, dy), passos = Math.max(1, Math.ceil(comprimento / 1.5));
        const ritmo = q[i + 2] < 0 && q[i + 5] < 0 ? 0.5 : 1;
        for (let j = 0; j <= passos; j++) {
          const t = j / passos, cx = x1 + dx * t, cy = y1 + dy * t, r = r1 + dr * t, alcance = r + folga, instante = agora + comprimento * t * ritmo;
          const y0 = Math.max(0, Math.floor(cy - alcance)), y9 = Math.min(h - 1, Math.ceil(cy + alcance));
          const x0 = Math.max(0, Math.floor(cx - alcance)), x9 = Math.min(w - 1, Math.ceil(cx + alcance));
          for (let py = y0; py <= y9; py++) for (let px = x0; px <= x9; px++) {
            const d = Math.max(0, Math.hypot(px + 0.5 - cx, py + 0.5 - cy) - r), o = py * w + px;
            // vale o traço que cobre o ponto; se nenhum cobre, o mais próximo; no empate, o que passou primeiro
            if (d < fora[o] - 0.02 || (d <= fora[o] + 0.02 && instante < quando[o])) { fora[o] = d; quando[o] = instante; }
          }
        }
        agora += comprimento * ritmo;
      }
    }
    fim = Math.max(fim, agora);
  }
  for (let i = 0; i < quando.length; i++) quando[i] /= fim || 1;
  return quando;
}
