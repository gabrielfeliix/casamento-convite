// O único lugar que liga o convite à confirmação do núcleo. O código dela só é baixado quando alguém vai confirmar.
import { lerMinhas } from '../nucleo/cliente/api.ts';
import { boneco, trazer, type Cena, type Roteiro } from './boneco.ts';
import { chamar } from './convidado.ts';
import type { Passo } from '../nucleo/cliente/passos.ts';

/** A página voltou com a confirmação aberta, ou o endereço pede. Igual a deveRetomar() do núcleo, sem baixar o núcleo inteiro para saber. */
export const querConfirmar = () => (history.state as { folha?: unknown } | null)?.folha === 'presenca' || new URLSearchParams(location.search).has('confirmar');

/** Quem acompanha a pessoa na toalha ao lado, na tela grande: a cena e o roteiro [pose, milissegundos]. */
const NA_MESA: Partial<Record<Cena, Roteiro>> = {
  acenar: [[0, 420], [1, 260], [2, 260], [1, 260], [0, 2600], [3, 150]],
  brindar: [[0, 2600], [1, 1500], [0, 1100], [2, 1900], [3, 2000]],
  dancar: [[0, 900], [1, 620], [0, 560], [4, 700], [1, 560], [0, 620], [2, 760], [3, 560], [2, 620], [4, 820], [5, 1700], [4, 640]],
};
const tiraDo = (passo: Passo): Cena => (passo === 'acerto' ? 'brindar' : passo === 'pronto' ? 'dancar' : 'acenar');
let soltar = () => {}, naMesa: Cena | null = null;
function porNaMesa(cena: HTMLElement, tira: Cena) {
  // de um passo para o outro a cena pode ser a mesma: ela continua de onde está
  if (naMesa === tira && cena.childElementCount) return;
  soltar();
  if (!matchMedia('(min-width: 900px) and (min-height: 600px)').matches) return;
  const eles = document.createElement('div'), sombra = document.createElement('span'), gente = document.createElement('div');
  eles.className = `eles eles-${tira}`; sombra.className = 'pe'; gente.className = 'gente';
  eles.append(sombra, gente); cena.replaceChildren(eles);
  const b = boneco(gente, tira);
  void b.roteiro(NA_MESA[tira]!);
  naMesa = tira;
  soltar = () => { b.fim(); cena.replaceChildren(); naMesa = null; soltar = () => {}; };
}

async function abrir(para: string) {
  const [{ abrirConfirmacao }, { lembranca }] = await Promise.all([import('../nucleo/cliente/confirmar.ts'), import('./lembranca.ts')]);
  soltar();
  abrirConfirmacao({
    origem: 'convite', nome: para,
    async lembranca(palco, presenca) { guardou(); await lembranca(palco, presenca); },
    aoPasso(passo, cena) { porNaMesa(cena, tiraDo(passo)); },
  });
}

let para = '', selado = false;
const NBSP = '\u00a0';
/** Quem já confirmou neste aparelho vê o caminho para o próprio lugar. */
function atualizar() {
  const minha = lerMinhas()[0];
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-confirmar]')) { b.textContent = minha ? 'Ver a minha confirmação' : 'Confirmar presença'; b.dataset.codigo = minha?.codigo ?? ''; }
  const outra = document.querySelector<HTMLElement>('.presenca-outra'), quem = minha?.nome || para;
  if (outra) outra.hidden = !minha;
  document.querySelector('#titulo-presenca')!.textContent = quem ? `${chamar(quem)}, o${NBSP}seu lugar está${NBSP}guardado` : `O${NBSP}seu lugar está${NBSP}guardado`;
  // o marcador de papel leva o nome, e o de quem já confirmou aparece selado
  const nome = document.querySelector('.marcador-nome'), papel = document.querySelector('.marcador-papel');
  if (nome) nome.textContent = quem || 'Seu nome';
  if (papel && minha && !selado) { selado = true; void import('./cera.ts').then(({ fazerSelo }) => fazerSelo(150)).then((s) => { s.className = 'marcador-selo'; papel.append(s); }).catch(() => { selado = false; }); }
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
  void Promise.all([import('../nucleo/cliente/confirmar.ts'), import('./lembranca.ts'), trazer('acenar')]).catch(() => { adiantou = false; });
}
