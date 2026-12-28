// O único lugar que liga o convite à confirmação do núcleo. O código dela só é baixado quando alguém vai confirmar.
import { lerMinhas } from '../nucleo/cliente/api.ts';
import { boneco, trazer } from './boneco.ts';
import { assentar, emPoses } from './comum/poses.ts';
import { chamar, saoVarios } from './convidado.ts';
import type { Reacao } from './gesto.ts';

/** A página voltou com a confirmação aberta, ou o endereço pede. Igual a deveRetomar() do núcleo, sem baixar o núcleo inteiro para saber. */
export const querConfirmar = () => (history.state as { folha?: unknown } | null)?.folha === 'presenca' || new URLSearchParams(location.search).has('confirmar');

let reagir: (r: Reacao) => void = () => {}, soltar = () => {};
/** Os dois na toalha. No celular só cabem na hora de assinar; na tela grande eles acompanham atrás dos marcadores. */
function porNaMesa(cena: HTMLElement, tira: 'caneta' | 'acenar' | 'brindar') {
  soltar();
  const eles = document.createElement('div'), sombra = document.createElement('span'), gente = document.createElement('div');
  eles.className = tira === 'caneta' ? 'eles' : `eles eles-fundo eles-${tira}`; sombra.className = 'pe'; gente.className = 'gente';
  eles.append(sombra, gente); cena.replaceChildren(eles);
  if (tira !== 'caneta') {
    if (!matchMedia('(min-width: 900px) and (min-height: 600px)').matches) return void cena.replaceChildren();
    const p = emPoses(gente, tira, tira === 'acenar' ? [[0, 420], [1, 260], [2, 260], [1, 260], [0, 2600], [3, 150]] : [[0, 2600], [1, 1500], [0, 1100], [2, 1900], [3, 2000]]);
    soltar = () => { p.fim(); cena.replaceChildren(); soltar = () => {}; };
    return;
  }
  const b = boneco(gente, 'caneta');
  let atual: Reacao = 0;
  reagir = (r) => { if (r === atual) return; atual = r; b.quadro(r); assentar(gente, r === 5 || r === 2 ? 2 : 1); };
  soltar = () => { b.fim(); cena.replaceChildren(); reagir = () => {}; soltar = () => {}; };
}

async function abrir(para: string) {
  const [{ abrirConfirmacao }, { gesto }, { lembranca }] = await Promise.all([import('../nucleo/cliente/confirmar.ts'), import('./gesto.ts'), import('./lembranca.ts')]);
  abrirConfirmacao({
    origem: 'convite', nome: para,
    gesto: (palco, quem, fim) => gesto(palco, quem, fim, (r) => reagir(r)),
    async lembranca(palco, presenca) { guardou(); await lembranca(palco, presenca); },
    aoPasso(passo, cena) { if (passo === 'pronto') soltar(); else porNaMesa(cena, passo === 'gesto' ? 'caneta' : passo === 'quem' ? 'acenar' : 'brindar'); },
    textos: { gesto: 'A sua assinatura', gestoNota: 'Ela guarda o seu lugar na mesa' },
  });
}

let para = '', selado = false;
const NBSP = '\u00a0';
/** Quem já confirmou neste aparelho vê o caminho para o próprio lugar. */
function atualizar() {
  const minha = lerMinhas()[0];
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-confirmar]')) { b.textContent = minha ? 'Ver a minha confirmação' : 'Confirmar presença'; b.dataset.codigo = minha?.codigo ?? ''; }
  document.querySelector<HTMLElement>('.presenca-outra')!.hidden = !minha;
  const quem = minha?.nome || para, varios = saoVarios(quem);
  document.querySelector('#titulo-presenca')!.textContent = minha ? `${chamar(quem)}, o${NBSP}seu lugar está${NBSP}guardado` : para ? `${chamar(para)}, a${NBSP}gente conta com${NBSP}${varios ? 'vocês' : 'você'}?` : 'O seu lugar está guardado?';
  document.querySelector('.presenca-porque')!.textContent = minha ? 'A gente espera por você no dia 09 de outubro de 2027, às 15h20.' : 'Cada lugar é contado e reservado no restaurante com o nome da pessoa. Por isso a gente pede a sua assinatura.';
  document.querySelector('.marcador-nome')!.textContent = quem || 'Seu nome';
  // o marcador de quem já confirmou aparece selado
  if (minha && !selado) { selado = true; void import('./cera.ts').then(({ fazerSelo }) => fazerSelo(150)).then((s) => { s.className = 'marcador-selo'; document.querySelector('.marcador-papel')!.append(s); }).catch(() => { selado = false; }); }
}
const guardou = () => { atualizar(); dispatchEvent(new Event('presenca-guardada')); };

export function ligarConfirmacao(nome: string) {
  para = nome;
  atualizar();
  const botoes = [...document.querySelectorAll<HTMLButtonElement>('[data-confirmar], [data-confirmar-outra]')];
  const tocar = async (b: HTMLButtonElement) => {
    if (b.dataset.codigo) { location.href = `/meu?c=${encodeURIComponent(b.dataset.codigo)}`; return; }
    if (b.getAttribute('aria-disabled')) return;
    const texto = b.textContent;
    b.setAttribute('aria-disabled', 'true');
    // só avisa que está chegando se demorar
    const demora = setTimeout(() => { b.textContent = 'Só um instante'; }, 400);
    try { await abrir(para); } catch (e) { console.warn('a confirmação não chegou', e); b.textContent = 'Sem conexão, toque de novo'; clearTimeout(demora); b.removeAttribute('aria-disabled'); return; }
    clearTimeout(demora); b.removeAttribute('aria-disabled'); b.textContent = texto; atualizar();
  };
  for (const b of botoes) {
    b.addEventListener('click', () => void tocar(b));
    b.addEventListener('pointerenter', adiantar, { once: true });
  }
  // fechou a janela: pode ter confirmado e deixado o acerto para depois
  document.addEventListener('close', atualizar, true);
  addEventListener('pageshow', (e) => { if (e.persisted) atualizar(); });
  if (querConfirmar()) void abrir(para).catch((e) => console.warn('a confirmação não chegou', e));

  // o botão que acompanha: depois do texto do convite, até o cardápio da adesão, que é para ler sem nada em cima e já dá no botão da presença
  const atalho = document.querySelector<HTMLElement>('.atalho')!, dia = document.querySelector('#dia')!, adesao = document.querySelector('#adesao')!, presenca = document.querySelector('#presenca')!, fim = document.querySelector('#fim')!;
  let pedido = 0;
  const ver = () => {
    pedido = 0;
    const t = innerHeight;
    atalho.classList.toggle('aparece', dia.getBoundingClientRect().top < t * 0.45 && !(adesao.getBoundingClientRect().top < t * 0.8 && presenca.getBoundingClientRect().bottom > 0) && fim.getBoundingClientRect().top > t && !document.documentElement.classList.contains('fechada'));
  };
  const agendar = () => { pedido ||= requestAnimationFrame(ver); };
  addEventListener('scroll', agendar, { passive: true }); addEventListener('resize', agendar, { passive: true });
  // perto da presença, a janela e os desenhos dela já vêm vindo
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); adiantar(); } }, { rootMargin: '60% 0px' }).observe(presenca);
}
let adiantou = false;
function adiantar() {
  if (adiantou) return;
  adiantou = true;
  void Promise.all([import('../nucleo/cliente/confirmar.ts'), import('./gesto.ts'), import('./lembranca.ts'), trazer('caneta')]).catch(() => { adiantou = false; });
}
