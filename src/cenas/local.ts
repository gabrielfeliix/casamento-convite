// O cartão do lugar: o fundo se ergue primeiro, o restaurante levanta da dobra logo atrás, e a sombra dele cresce no chão.
import { quieto } from '../boneco.ts';
import { mola } from '../comum/mola.ts';
import { limitar, seguir, suave } from '../comum/rolagem.ts';

export function ligarLocal(cartao: HTMLElement) {
  const fundo = cartao.querySelector<HTMLElement>('.cartao-fundo')!, casa = cartao.querySelector<HTMLElement>('.cartao-casa')!, sombra = cartao.querySelector<HTMLElement>('.cartao-sombra')!;
  const girar = (el: HTMLElement, v: number, longe: number) => { el.style.transform = `perspective(1000px) rotateX(${(-longe * (1 - v)).toFixed(2)}deg)`; el.style.opacity = String(limitar(v * 7 + 0.02)); };
  const verFundo = mola((v) => girar(fundo, v, 84), { forca: 110, atrito: 13 });
  const verCasa = mola((v) => {
    girar(casa, v, 87);
    // deitada, a casa quase encosta no chão e a sombra é comprida; em pé, ela se recolhe na base
    sombra.style.transform = `scale(${(0.9 + 0.1 * v).toFixed(3)}, ${(0.3 + 0.7 * limitar(v)).toFixed(3)})`;
    sombra.style.opacity = limitar(v * 1.4).toFixed(3);
  }, { forca: 74, atrito: 8.5 });
  if (quieto()) { verFundo(1); verCasa(1); return; }
  seguir(cartao, ({ topo, alto, tela }) => {
    const p = limitar((tela * 0.97 - topo) / Math.min(tela * 0.62, alto * 1.35));
    verFundo(suave(0.12, 0.62, p)); verCasa(suave(0.36, 0.98, p));
  });
}
