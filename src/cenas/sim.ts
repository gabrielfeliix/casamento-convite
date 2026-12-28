// O altar em miniatura: as folhas se levantam quando ele chega, e a rolagem vira os quadros, das mãos dadas até a festa.
import { boneco, quieto } from '../boneco.ts';
import { limitar, seguir, suave } from '../comum/rolagem.ts';
import { chuva, espalhar } from '../petalas.ts';

const BEIJO = 4, LEGENDA = [0, 1, 1, 2, 2, 2];
export function ligarSim(secao: HTMLElement) {
  const palco = secao.querySelector<HTMLElement>('.palco')!, livro = palco.querySelector<HTMLElement>('.palco-livro')!, gente = palco.querySelector<HTMLElement>('.gente')!;
  const legendas = [...secao.querySelectorAll<HTMLElement>('.sim-legenda span')], b = boneco(gente, 'altar');
  // cada pose tem um pedaço da rolagem para ser vista; entre elas, a rolagem passa os quadros do meio
  const POSES = 5, Q = b.n - 1, alvoDe = (p: number) => { const x = p * POSES, i = Math.min(POSES - 1, Math.floor(x)); return (i + suave(0.22, 0.78, x - i)) * Q / POSES; };
  let alvo = 0, onde = 0, pose = -1;
  const contar = (q: number) => {
    const antes = pose; pose = Math.round(q * POSES / Q);
    if (pose === antes) return;
    legendas.forEach((l, i) => l.classList.toggle('agora', i === LEGENDA[pose]));
    livro.classList.toggle('beijo', pose >= BEIJO);
    if (pose === BEIJO && antes < BEIJO && antes >= 0) chuva(livro, { n: innerWidth < 700 ? 22 : 30, atras: livro.querySelector('.palco-gente') });
  };
  const mostrar = (q: number) => { onde = q; b.quadro(Math.round(q)); contar(q); };
  // quem rola depressa ainda vê o movimento inteiro: ele corre atrás da rolagem sem pular quadro
  let pedido = 0, ultimo = 0;
  const alcancar = (t: number) => {
    pedido = 0;
    const dt = ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0.016, falta = alvo - onde; ultimo = t;
    const passo = Math.min(Math.abs(falta), Math.max(6, Math.min(30, Math.abs(falta) * 7)) * dt);
    mostrar(onde + Math.sign(falta) * passo);
    if (Math.abs(alvo - onde) > 0.05) pedido = requestAnimationFrame(alcancar); else ultimo = 0;
  };
  // as que escaparam do livro e ficaram na mesa: um punhado em cada canto, longe da beira e da legenda
  espalhar(secao, [
    { canto: 'cima-e', petalas: [[8, 22, 24, 27], [40, 6, 150, 19, 0.7], [50, 40, 250, 22, 0.8], [86, 20, 70, 15]] },
    { canto: 'cima-d', petalas: [[14, 10, 200, 25], [46, 34, 80, 20, 0.75], [4, 46, 320, 17], [78, 8, 20, 16, 0.8]] },
    { canto: 'baixo-e', petalas: [[6, 12, 330, 26], [38, 30, 40, 19, 0.75], [44, 2, 190, 22], [80, 14, 110, 15, 0.8]] },
    { canto: 'baixo-d', petalas: [[10, 4, 120, 24, 0.85], [42, 18, 215, 28], [6, 36, 15, 18], [84, 4, 300, 16, 0.7]] },
  ]);
  mostrar(quieto() ? BEIJO * Q / POSES : 0);
  if (quieto()) { palco.classList.add('visto'); return; }
  seguir(palco, ({ topo, alto, tela }) => {
    palco.classList.toggle('visto', topo < tela * 0.86 && topo + alto > 0);
    // começa com o palco quase inteiro na tela e chega à festa antes de ele encostar no alto
    const de = Math.min(tela * 0.62, tela - alto * 0.8), ate = Math.min(tela * 0.05, tela - alto - 150);
    alvo = alvoDe(limitar((de - topo) / (de - ate)));
    if (Math.abs(alvo - onde) > 0.05) pedido ||= requestAnimationFrame(alcancar);
  });
}
