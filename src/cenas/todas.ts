// Liga cada parte da página, na ordem em que a pessoa encontra.
import { quieto } from '../boneco.ts';
import { limitar, seguir, suave } from '../comum/rolagem.ts';
import { ligarAdesao } from './adesao.ts';
import { atravessar } from './andar.ts';
import { ligarFim } from './fim.ts';
import { ligarLocal } from './local.ts';
import { ligarPresenca } from './presenca.ts';
import { ligarSim } from './sim.ts';

const achar = (s: string) => document.querySelector<HTMLElement>(s)!;

/** Entre uma folha e outra há sempre uma dobra: a sombra é funda quando a folha chega e abre conforme ela sobe. */
function dobrar() {
  for (const p of document.querySelectorAll<HTMLElement>('.pagina, .fim')) {
    const sombra = document.createElement('i'), quina = document.createElement('i');
    sombra.className = 'dobra'; quina.className = 'quina';
    for (const i of [sombra, quina]) i.setAttribute('aria-hidden', 'true');
    p.prepend(sombra);
    if (p.classList.contains('pagina')) p.append(quina);
    if (!quieto()) seguir(p, ({ topo, tela }) => { sombra.style.opacity = (0.34 + 0.66 * suave(0, tela, topo)).toFixed(3); });
  }
}
/** As flores dos cantos crescem de fora para dentro enquanto o texto acaba. */
function florir() {
  const canteiro = achar('.canteiro'), [e, d] = canteiro.querySelectorAll<HTMLElement>('.canto');
  if (quieto()) return;
  seguir(achar('.convite'), ({ topo, alto, tela }) => {
    const p = suave(0, 1, limitar((tela * 1.02 - (topo + alto)) / (tela * 0.5) + 0.42)), k = 1 - p;
    e.style.transform = `translate3d(${(-26 * k).toFixed(1)}%, ${(58 * k).toFixed(1)}%, 0) rotate(${(-12 * k).toFixed(2)}deg)`;
    d.style.transform = `translate3d(${(26 * k).toFixed(1)}%, ${(58 * k).toFixed(1)}%, 0) rotate(${(12 * k).toFixed(2)}deg)`;
  });
}
export function ligarCenas() {
  dobrar();
  florir();
  atravessar(achar('.passeio'));
  ligarSim(achar('.sim'));
  ligarLocal(achar('.cartao'));
  ligarAdesao(achar('.adesao'));
  ligarPresenca(achar('.presenca'));
  atravessar(achar('.fita'), { passo: 0.17, de: 0.1, ate: 0.8 });
  ligarFim(achar('.fim'));
}
