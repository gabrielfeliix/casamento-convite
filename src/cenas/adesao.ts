// O cardápio que se abre e o valor que vem do servidor. Sem resposta, fica o combinado de hoje.
import { buscarCasamento, type Casamento } from '../../nucleo/cliente/api.ts';
import { deCentavos } from '../../nucleo/cliente/comum/dinheiro.ts';
import { quieto } from '../boneco.ts';
import { emPoses } from '../comum/poses.ts';
import { levantar } from '../comum/rolagem.ts';
import { VALOR_PADRAO } from '../constantes.ts';

function comoAcertar({ agora, depois, dia }: Casamento['formas']) {
  if (agora) return depois ? 'Você confirma agora e escolhe: paga já ou passa o valor depois.' : dia ? 'Você confirma agora e escolhe: paga já ou acerta no dia.' : 'Você confirma agora e já acerta o seu rodízio.';
  return depois ? 'Você confirma agora e passa o valor depois.' : dia ? 'Você confirma agora e acerta no dia.' : 'Você confirma agora e a gente combina o acerto com você.';
}
export function ligarAdesao(secao: HTMLElement) {
  const cardapio = secao.querySelector<HTMLElement>('.cardapio')!;
  if (quieto()) cardapio.classList.add('visto'); else levantar([cardapio], { margem: '0px 0px -30% 0px', minimo: 0.05 });
  emPoses(secao.querySelector<HTMLElement>('.gente')!, 'brindar', [[0, 2600], [1, 1500], [0, 1100], [2, 1900], [3, 2000]]);
  const valor = secao.querySelector<HTMLElement>('#valor')!;
  valor.textContent = deCentavos(VALOR_PADRAO);
  // perto da hora: a abertura não divide a internet com esta pergunta
  const olho = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    olho.disconnect();
    buscarCasamento().then((c) => {
      if (c.valor > 0) valor.textContent = deCentavos(c.valor);
      if (c.formas) secao.querySelector('#formas')!.textContent = comoAcertar(c.formas);
    }).catch(() => { /* fica o que já está escrito */ });
  }, { rootMargin: '150% 0px' });
  olho.observe(secao);
}
