// O altar em miniatura: as folhas se levantam quando ele chega, e a rolagem vira os quadros, das mãos dadas até a festa.
import { boneco, quieto } from '../boneco.ts';
import { assentar } from '../comum/poses.ts';
import { limitar, seguir } from '../comum/rolagem.ts';
import { chuva, espalhar } from '../petalas.ts';

const BEIJO = 4, LEGENDA = [0, 1, 1, 2, 2, 2];
export function ligarSim(secao: HTMLElement) {
  const palco = secao.querySelector<HTMLElement>('.palco')!, livro = palco.querySelector<HTMLElement>('.palco-livro')!, gente = palco.querySelector<HTMLElement>('.gente')!;
  const legendas = [...secao.querySelectorAll<HTMLElement>('.sim-legenda span')], b = boneco(gente, 'altar');
  let atual = -1, pedido = 0, relogio = 0;
  const mostrar = (q: number) => {
    const antes = atual;
    atual = q;
    b.quadro(q);
    if (antes >= 0) assentar(gente, q === 5 ? 2 : 0.8);
    legendas.forEach((l, i) => l.classList.toggle('agora', i === LEGENDA[q]));
    livro.classList.toggle('beijo', q >= BEIJO);
    if (q === BEIJO && antes < BEIJO && antes >= 0) chuva(livro, { n: innerWidth < 700 ? 22 : 30, atras: livro.querySelector('.palco-gente') });
  };
  // quem rola depressa ainda vê todos os quadros, um depois do outro
  const alcancar = () => {
    relogio = 0;
    if (pedido === atual) return;
    mostrar(atual + Math.sign(pedido - atual));
    if (pedido !== atual) relogio = window.setTimeout(alcancar, atual === BEIJO ? 620 : 210);
  };
  // as que escaparam do livro e ficaram na mesa
  espalhar(secao, [[4, 12, 30, 24], [15, 30, 140, 17], [7, 55, 250, 27], [20, 74, 60, 19], [3, 88, 10, 22], [94, 9, 200, 21], [84, 26, 80, 26], [96, 47, 330, 18], [81, 66, 170, 23], [92, 84, 110, 27]]);
  mostrar(quieto() ? BEIJO : 0);
  if (quieto()) { palco.classList.add('visto'); return; }
  seguir(palco, ({ topo, alto, tela }) => {
    palco.classList.toggle('visto', topo < tela * 0.86 && topo + alto > 0);
    // começa com o palco quase inteiro na tela e chega à festa antes de ele encostar no alto
    const de = Math.min(tela * 0.62, tela - alto * 0.8), ate = Math.min(tela * 0.05, tela - alto - 150);
    pedido = Math.min(5, Math.floor(limitar((de - topo) / (de - ate)) * 6));
    if (pedido !== atual && !relogio) relogio = window.setTimeout(alcancar, 40);
  });
}
