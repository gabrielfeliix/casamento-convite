// Desenho de poucos quadros: cada pose fica o tempo de ser lida, e o papel assenta um tantinho quando troca.
import { boneco, quieto, type Boneco, type Cena } from '../boneco.ts';

export function assentar(el: HTMLElement, forca = 1) {
  if (quieto() || !el.animate) return;
  el.style.transformOrigin = 'var(--ancora, 50%) var(--chao, 100%)';
  el.animate([{ transform: `scale(${1 + 0.008 * forca}, ${1 - 0.02 * forca})` }, { transform: `scale(${1 - 0.004 * forca}, ${1 + 0.009 * forca})`, offset: 0.45 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
}

export interface Poses { boneco: Boneco; el: HTMLElement; mostrar(quadro: number, ms?: number): void; fim(): void }
/** Segue o roteiro [quadro, milissegundos] sem parar, só com o desenho na tela. `mostrar` interrompe com outra pose e depois volta. */
export function emPoses(el: HTMLElement, cena: Cena, roteiro: readonly (readonly [number, number])[]): Poses {
  const b = boneco(el, cena);
  let i = 0, relogio = 0, vendo = false, atual = -1, preso = 0, morto = false;
  const por = (q: number, forca = 1) => { if (q !== atual) { if (atual >= 0) assentar(el, forca); atual = q; b.quadro(q); } };
  const seguir = () => {
    clearTimeout(relogio);
    if (morto || !vendo || document.hidden || quieto()) return;
    const falta = preso - performance.now();
    if (falta > 0) { relogio = window.setTimeout(seguir, falta); return; }
    const [q, ms] = roteiro[i++ % roteiro.length];
    por(q);
    relogio = window.setTimeout(seguir, ms);
  };
  por(roteiro[0][0]);
  const olho = new IntersectionObserver(([e]) => { vendo = e.isIntersecting; seguir(); });
  olho.observe(el);
  const acordar = () => seguir();
  document.addEventListener('visibilitychange', acordar);
  return { boneco: b, el, mostrar(q, ms = 1400) { preso = performance.now() + ms; por(q, 1.6); seguir(); }, fim() { morto = true; clearTimeout(relogio); olho.disconnect(); document.removeEventListener('visibilitychange', acordar); b.fim(); } };
}
