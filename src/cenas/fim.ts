// A dança a passo lento e o livro que se fecha com os últimos centímetros da página.
import { quieto } from '../boneco.ts';
import { mola } from '../comum/mola.ts';
import { emPoses } from '../comum/poses.ts';
import { limitar, seguir, suave } from '../comum/rolagem.ts';
import { noChao } from '../petalas.ts';

export function ligarFim(fim: HTMLElement) {
  const danca = fim.querySelector<HTMLElement>('.danca')!, capa = fim.querySelector<HTMLElement>('.fecha-capa')!;
  emPoses(danca.querySelector<HTMLElement>('.gente')!, 'dancar', [[0, 900], [1, 620], [0, 560], [4, 700], [1, 560], [0, 620], [2, 760], [3, 560], [2, 620], [4, 820], [5, 1700], [4, 640]]);
  noChao(danca, [[-7, 6, 20, 8], [3, -5, 70, 9.5], [13, -10, -40, 6], [24, -4.5, 160, 7], [39, -11, 12, 10], [55, -6.5, 96, 6.5], [61, -13, 215, 7.5], [78, -8, -14, 11], [96, -2, 48, 8], [103, 8, 130, 6.5], [87, 5, 150, 6], [9, 3.5, 200, 5.5]]);
  const virar = mola((v) => { const g = -158 * (1 - v); capa.style.transform = `rotateY(${g.toFixed(2)}deg)`; capa.classList.toggle('virada', g < -90); }, { forca: 60, atrito: 11 });
  if (quieto()) return virar(1);
  // conta pelo que falta da página: em qualquer tela, no fim da rolagem o livro está fechado
  seguir(fim, ({ topo, alto, tela }) => virar(suave(0, 1, limitar(1 - (topo + alto - tela - tela * 0.05) / (tela * 0.42)))));
}
