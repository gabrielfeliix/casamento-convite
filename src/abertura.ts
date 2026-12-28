// A primeira tela: o livro fechado sobre o linho. O toque abre a capa, e a página embaixo só existe depois disso.
import { manterViva } from './comum/viva.ts';
import type { Livro } from './cena/livro.ts';

const raiz = document.documentElement;
export const parada = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lembrar = (v?: string) => { try { if (v) sessionStorage.setItem('abriu', v); return sessionStorage.getItem('abriu') === 'sim'; } catch { return false; } };

/** Onde a pessoa estava quando a página recarrega ou volta: o Safari procura o lugar antes de o conteúdo aparecer e cairia no topo. */
let volta = 0;
try { if ((document as { wasDiscarded?: boolean }).wasDiscarded || performance.getEntriesByType('navigation').some((n) => ['reload', 'back_forward'].includes((n as PerformanceNavigationTiming).type))) volta = Number(sessionStorage.getItem('lugar')) || 0; } catch { /* sem armazenamento */ }
document.addEventListener('visibilitychange', () => { if (document.hidden) try { sessionStorage.setItem('lugar', String(Math.round(scrollY))); } catch { /* sem armazenamento */ } });

/** `direto`: há outra coisa para mostrar já (a confirmação aberta), então o convite começa aberto. */
export async function abertura({ para, direto, aoAbrir }: { para: string; direto: boolean; aoAbrir: () => void }) {
  const secao = document.querySelector<HTMLElement>('#abertura')!, tela = secao.querySelector('canvas')!;
  const foto = secao.querySelector<HTMLImageElement>('.abertura-foto')!, botao = secao.querySelector<HTMLButtonElement>('.abrir')!;
  const jaAbriu = parada || direto || lembrar() || location.hash.length > 1;
  let soltou = false;
  /** Até aqui a página era só o livro. Agora o resto passa a existir, e a rolagem com ele. */
  const soltar = () => {
    if (soltou) return;
    soltou = true;
    raiz.classList.remove('carregando', 'fechada');
    if (volta) scrollTo({ top: volta, behavior: 'instant' }); else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    aoAbrir();
  };
  const deitada = () => innerWidth > innerHeight * 1.05;
  let forma = deitada();
  /** Sem gráficos e sem foto da cena, entra a mesma cena desenhada de antemão, já com os nomes e a data. */
  const desenho = () => { if (!foto.hasAttribute('src')) foto.src = `/arte/abertura-${deitada() ? 'paisagem' : 'retrato'}.webp`; };
  const revelar = () => { secao.classList.add('revelada'); };
  const chamar = () => { secao.classList.add('chama'); botao.hidden = true; };
  const semCena = () => { desenho(); soltar(); revelar(); chamar(); };

  let cena: Livro | null = null, pediu = false, abriu = false, desistiu = false;
  const pedir = () => { if (abriu) cena?.apressar(); else if (secao.classList.contains('pronta')) abrir(); else { pediu = true; secao.classList.add('pediu'); } };
  const gestos: [string, EventListener][] = [
    ['wheel', () => { if (!abriu) pedir(); }],
    ['touchmove', () => { if (!abriu) pedir(); }],
    ['keydown', (e) => { if (!abriu && ['ArrowDown', 'PageDown', 'End', ' '].includes((e as KeyboardEvent).key) && document.activeElement !== botao) pedir(); }],
  ];
  const largar = () => { for (const [t, f] of gestos) removeEventListener(t, f); };
  if (jaAbriu) { botao.hidden = true; soltar(); } else {
    raiz.classList.add('fechada'); raiz.classList.remove('carregando');
    botao.addEventListener('click', pedir);
    document.querySelector('.pular')?.addEventListener('click', () => { soltar(); pedir(); });
    for (const [t, f] of gestos) addEventListener(t, f, { passive: true });
  }

  /** Guarda a cena pronta para o caso de o aparelho derrubar os gráficos. */
  const fotografar = async () => {
    if (foto.src.startsWith('blob:') && forma === deitada()) return;
    const imagem = await cena?.foto();
    if (!imagem) return;
    const antiga = foto.src;
    foto.src = URL.createObjectURL(imagem);
    forma = deitada();
    if (antiga.startsWith('blob:')) URL.revokeObjectURL(antiga);
    await foto.decode().catch(() => {});
  };
  // girou o celular: a foto guardada é da outra forma de tela
  addEventListener('resize', () => {
    if (!foto.hasAttribute('src') || forma === deitada()) return;
    if (secao.classList.contains('viva')) return void setTimeout(fotografar, 700);
    forma = deitada(); foto.removeAttribute('src'); desenho();
  });

  // a contagem começa antes do código da cena, que também pode demorar
  const espera = setTimeout(() => {
    largar();
    if (!tela.classList.contains('acesa')) { desistiu = true; return semCena(); }
    // o livro já está na mesa, mas o que tem dentro ainda não chegou: a página se solta mesmo assim
    soltar(); chamar(); secao.classList.add('pronta');
  }, 14000);
  const { montarLivro } = await import('./cena/livro.ts').catch(() => ({ montarLivro: null }));
  const montar = async (onde: HTMLCanvasElement, aoPerder: () => void, aberta: boolean) => {
    const nova = await montarLivro?.(onde, { para, aberta, parada, aoPerder, aoRevelar: revelar,
      aoTerminar() { chamar(); setTimeout(() => void fotografar(), 1200); },
      aoMostrar() { if (!aberta && !desistiu) { onde.classList.add('acesa'); secao.classList.add('visivel'); } } });
    if (!nova) return null;
    await nova.pronta;
    return (cena = nova);
  };
  let vida: ReturnType<typeof manterViva> | null = null;
  // caiu antes de abrir ou no meio da abertura: a pessoa segue pela cena pronta
  const perdeu = () => { largar(); semCena(); vida?.cair(); };
  const primeira = await montar(tela, perdeu, jaAbriu).catch(() => null);
  clearTimeout(espera);
  if (!primeira || desistiu) { primeira?.destruir(); largar(); semCena(); }
  vida = manterViva({
    bloco: secao, tela,
    montar: (nova, aoPerder) => montar(nova, () => { desenho(); aoPerder(); }, true),
    podeSoltar: () => foto.hasAttribute('src'),
  }, desistiu ? null : primeira);
  // só sai da página depois de o cuidador anotar o lugar dela, por cima da foto
  if (!primeira || desistiu) return tela.remove();
  // o livro já tem tudo: agora sim a página se monta por baixo, antes de alguém rolar até ela
  raiz.classList.add('adianta');
  secao.classList.add('pronta', 'visivel');
  secao.addEventListener('click', () => cena?.acenar());
  if (jaAbriu) { revelar(); return chamar(); }

  function abrir() {
    if (abriu) return;
    lembrar('sim');
    abriu = true;
    largar();
    secao.classList.add('abrindo');
    if (!cena) return semCena();
    cena.abrir();
    // a capa já saiu: quem rolar agora desce, e quem ficar vê o cenário subir
    setTimeout(soltar, 1500);
  }
  // quem tocou antes de a cena terminar de chegar não precisa tocar de novo
  if (pediu) abrir();
}
