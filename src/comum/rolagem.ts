// O que anda com a rolagem. Ninguém prende a página: cada cena olha onde está na tela e se desenha dali. Fora da vista, não gasta nada.

type Fazer = (onde: { topo: number; alto: number; tela: number }) => void;
interface Item { el: Element; fazer: Fazer; perto: boolean }
const itens: Item[] = [];
let pedido = 0;

function rodar() {
  pedido = 0;
  const tela = innerHeight, vez = itens.filter((i) => i.perto).map((i) => ({ i, r: i.el.getBoundingClientRect() }));
  // mede tudo antes de mexer em qualquer coisa
  for (const { i, r } of vez) i.fazer({ topo: r.top, alto: r.height, tela });
}
const agendar = () => { pedido ||= requestAnimationFrame(rodar); };
const olho = new IntersectionObserver((es) => {
  for (const e of es) for (const i of itens) if (i.el === e.target) i.perto = e.isIntersecting;
  agendar();
}, { rootMargin: '35% 0px' });

export function seguir(el: Element, fazer: Fazer) {
  if (!itens.length) { addEventListener('scroll', agendar, { passive: true }); addEventListener('resize', agendar, { passive: true }); }
  itens.push({ el, fazer, perto: false });
  olho.observe(el);
}
export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (a: number, b: number, v: number) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Marca o que está na tela com .visto e desmarca quando a pessoa volta para cima dele: a página se dobra de novo. */
export function levantar(els: Iterable<Element>, { margem = '0px 0px -16% 0px', volta = true, minimo = 0.12 } = {}) {
  const vista = new IntersectionObserver((es) => {
    for (const e of es) {
      if (e.isIntersecting) { e.target.classList.add('visto'); if (!volta) vista.unobserve(e.target); }
      else if (volta && e.boundingClientRect.top > innerHeight * 0.6) e.target.classList.remove('visto');
    }
  }, { rootMargin: margem, threshold: [0, minimo] });
  for (const el of els) vista.observe(el);
}
