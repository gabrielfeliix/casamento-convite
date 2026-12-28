// Os dois atravessam a faixa conforme a rolagem: quem empurra o passo é a distância andada, então o pé não escorrega.
import { boneco, quieto, type Cena } from '../boneco.ts';
import { limitar, seguir } from '../comum/rolagem.ts';

/** `volta`: quanto a figura anda numa volta inteira dos desenhos, em larguras dela. `de` e `ate`: em que pedaço da passagem pela tela ela cruza. */
export function atravessar(faixa: HTMLElement, { volta = 0.93, de = 0.06, ate = 0.94 } = {}) {
  const andar = faixa.querySelector<HTMLElement>('.andar')!, gente = andar.querySelector<HTMLElement>('.gente')!, b = boneco(gente, gente.dataset.cena as Cena);
  let antes = NaN;
  seguir(faixa, ({ topo, alto, tela }) => {
    const L = faixa.clientWidth, l = gente.offsetWidth;
    if (quieto()) { andar.style.transform = `translate3d(${((L - l) / 2).toFixed(1)}px, 0, 0)`; return b.quadro(0); }
    const p = limitar(((tela - topo) / (tela + alto) - de) / (ate - de)), x = -l * 1.08 + p * (L + l * 1.16);
    if (Math.abs(x - antes) < 0.2) return;
    antes = x;
    andar.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    b.quadro((x + l * 2) / (l * volta) * b.n);
  });
}
