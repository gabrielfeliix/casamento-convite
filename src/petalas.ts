// Pétalas de papel pintado: as que caem numa hora especial e as que ficaram no chão. São as mesmas da passadeira.
import { quieto } from './boneco.ts';

const TIPOS = 8;
function petala(tamanho: number, qual: number) {
  const p = document.createElement('i');
  p.className = 'petala';
  p.style.backgroundPosition = `${(qual % TIPOS) / (TIPOS - 1) * 100}% 0`;
  if (tamanho) p.style.width = `${tamanho.toFixed(1)}px`;
  return p;
}
const entre = (a: number, b: number) => a + Math.random() * (b - a);

/** Cai de cima do bloco até o chão dele, balançando como papel, e some. */
export function chuva(onde: HTMLElement, { n = 18, ondas = 1, atras = null as Element | null } = {}) {
  if (quieto() || !onde.animate) return;
  const { width: L, height: A } = onde.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    // cai sempre por dentro do bloco: no celular ele vai quase até a beira da tela, e pétala cortada ao meio parece defeito
    const t = entre(12, 24) * Math.min(1.25, L / 380 + 0.2), p = petala(t, i), lado = Math.random() < 0.5 ? -1 : 1, bal = entre(16, 44) * lado, x = entre(Math.abs(bal) + 4, L - Math.abs(bal) - t - 4), volta = entre(140, 320) * lado, ate = A * entre(0.86, 0.98) - t;
    p.style.left = '0'; p.style.top = '0';
    // quem está em cena fica na frente: nenhuma pétala passa no rosto
    onde.insertBefore(p, atras);
    // balança para um lado e para o outro, sempre um pouco mais embaixo; termina deitada no chão
    const passos = 5, quadros: Keyframe[] = [];
    for (let k = 0; k <= passos; k++) {
      const t = k / passos, y = -30 + (ate + 30) * t;
      quadros.push({ transform: `translate3d(${(x + bal * (k % 2 ? 1 : -1) * (k === passos ? 0.2 : 1)).toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(volta * t).toFixed(0)}deg) scale(1, ${k === passos ? 0.5 : (k % 2 ? 0.62 : 1)})`, opacity: k === 0 ? 0 : 1, easing: 'ease-in-out' });
    }
    quadros.push({ ...quadros[passos], opacity: 0, offset: undefined });
    p.animate(quadros, { duration: entre(2600, 4300), delay: entre(0, 700) + (i % ondas) * 900, fill: 'both' }).finished.catch(() => {}).finally(() => p.remove());
  }
}
/** As que já estão no chão, num oval em volta dos pés. Os lugares são sempre os mesmos: não mudam de uma visita para a outra. */
export function noChao(onde: HTMLElement, lugares: readonly (readonly [x: number, y: number, giro: number, tamanho: number])[]) {
  lugares.forEach(([x, y, giro, t], i) => {
    const p = petala(0, i * 3 + 1);
    Object.assign(p.style, { left: `${x}%`, bottom: `${y}%`, width: `${t}%`, transform: `rotate(${giro}deg) scale(1, .72)`, zIndex: y < -1 ? '1' : '0' });
    onde.prepend(p);
  });
}
export interface Punhado { canto: 'cima-e' | 'cima-d' | 'baixo-e' | 'baixo-d'; petalas: readonly (readonly [x: number, y: number, giro: number, tamanho: number, deitada?: number])[] }
/** Punhados caídos nos cantos da mesa, em pixels a partir do canto: sempre inteiros, a mesma distância da beira em qualquer tela. */
export function espalhar(onde: HTMLElement, punhados: readonly Punhado[]) {
  punhados.forEach(({ canto, petalas }, j) => {
    const [v, h] = canto.split('-'), monte = document.createElement('span');
    monte.className = `punhado punhado-${v} punhado-${h}`;
    petalas.forEach(([x, y, giro, t, deitada = 1], i) => {
      const p = petala(t, i * 3 + j * 2 + 1);
      Object.assign(p.style, { [h === 'e' ? 'left' : 'right']: `${x}px`, [v === 'cima' ? 'top' : 'bottom']: `${y}px`, transform: `rotate(${giro}deg) scale(1, ${deitada})` });
      monte.append(p);
    });
    onde.prepend(monte);
  });
}
