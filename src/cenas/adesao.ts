// O cardápio que se abre e o valor que vem do servidor. Sem resposta, fica o combinado de hoje.
import { buscarCasamento, type Casamento } from '../../nucleo/cliente/api.ts';
import { deCentavos } from '../../nucleo/cliente/comum/dinheiro.ts';
import { quieto } from '../boneco.ts';
import { capaDoCardapio, guarda } from '../capas.ts';
import { emPoses } from '../comum/poses.ts';
import { seguir, suave } from '../comum/rolagem.ts';
import { folhaQueVira } from '../comum/virada.ts';
import { VALOR_PADRAO } from '../constantes.ts';

/** Só as formas ligadas no servidor entram na frase. */
function comoAcertar({ agora, depois, dia }: Casamento['formas']) {
  const ha = [agora && 'pagar agora', depois && 'pagar depois', dia && 'pagar no dia'].filter((f): f is string => !!f);
  if (ha.length > 1) return `Você confirma agora e escolhe se quer ${ha.slice(0, -1).join(', ')} ou ${ha.at(-1)}`;
  return agora ? 'Você confirma agora e já paga o seu rodízio' : depois ? 'Você confirma agora e paga depois' : dia ? 'Você confirma agora e paga no dia' : 'Você confirma agora e combina o pagamento com a gente';
}
export function ligarAdesao(secao: HTMLElement) {
  const cardapio = secao.querySelector<HTMLElement>('.cardapio')!;
  // onde não há lugar à esquerda, o olhar acompanha a capa: o cardápio chega para o lado, mostra o papel de dentro e volta para ser lido
  const chegar = () => Math.max(0, cardapio.offsetWidth * 0.5 - cardapio.offsetLeft);
  const abrir = folhaQueVira(cardapio.querySelector<HTMLElement>('.cardapio-capa')!, { frente: capaDoCardapio, verso: guarda, forca: 4.6, atrito: 3.2, folga: chegar,
    aoVirar: (v) => { cardapio.style.transform = `translate3d(${(chegar() * suave(0.12, 0.55, v) * (1 - suave(0.6, 1, v))).toFixed(1)}px, 0, 0)`; } });
  // abre com o cardápio quase inteiro na tela, para ninguém perder a virada, e fecha de novo se a pessoa voltar para cima dele
  if (quieto()) abrir(1); else seguir(cardapio, ({ topo, alto, tela }) => {
    const de = Math.max(tela * 0.42, tela - alto * 0.86);
    if (topo < de) abrir(1); else if (topo > de + tela * 0.26) abrir(0);
  });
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
