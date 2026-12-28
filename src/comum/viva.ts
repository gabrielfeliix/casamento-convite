// Cena viva: por baixo fica sempre um desenho parado, por cima a tela animada. Quando o aparelho toma de volta a memória
// de vídeo, sobra o desenho; a tela volta sozinha assim que a pessoa para de rolar em cima dela.

export interface Cena { destruir(): void }

interface Opcoes<C extends Cena> {
  /** Bloco que tem o desenho e a tela; leva a classe `viva` enquanto a tela está no ar. */
  bloco: HTMLElement;
  /** Tela que já está na página; as seguintes são cópias dela, porque uma tela derrubada não desenha de novo. */
  tela: HTMLCanvasElement;
  montar(tela: HTMLCanvasElement, aoPerder: () => void): Promise<C | null>;
  /** A partir de que distância vale montar. */
  margem?: string;
  /** Só solta a tela de quem está longe se já houver o que mostrar no lugar. */
  podeSoltar?: () => boolean;
}

export function manterViva<C extends Cena>({ bloco, tela, montar, margem = '0px', podeSoltar = () => true }: Opcoes<C>, jaMontada: C | null = null) {
  const modelo = tela.cloneNode(false) as HTMLCanvasElement, vizinho = tela.previousElementSibling;
  modelo.classList.remove('acesa');
  let cena = jaMontada, montando = false, perto = false, tentativas = 0, espera = 0, partida = 0, firme = 0;

  const acender = () => { tela.classList.add('acesa'); bloco.classList.add('viva'); };
  const cair = () => {
    clearTimeout(firme);
    cena?.destruir();
    cena = null;
    bloco.classList.remove('viva');
    tela.remove();
    tentar();
  };
  async function voltar() {
    if (cena || montando || !perto || document.hidden || tentativas > 4) return;
    montando = true;
    tentativas++;
    let caiu = false;
    if (!tela.isConnected || tela.classList.contains('acesa')) {
      const nova = modelo.cloneNode(false) as HTMLCanvasElement;
      // no mesmo lugar da primeira: o que é escrito por cima continua por cima
      if (vizinho) vizinho.after(nova); else bloco.prepend(nova);
      tela = nova;
    }
    const desta = tela;
    const feita = await montar(desta, () => { caiu = true; if (cena && desta === tela) cair(); }).catch(() => null);
    montando = false;
    if (!feita || caiu) { feita?.destruir(); desta.remove(); return tentar(1500 * tentativas); }
    cena = feita;
    acender();
    // aguentou um tempo: as próximas quedas voltam a ter todas as tentativas
    firme = window.setTimeout(() => { tentativas = 0; }, 8000);
  }
  function tentar(quando = 280) {
    clearTimeout(espera);
    if (!cena) espera = window.setTimeout(voltar, quando);
  }

  new IntersectionObserver(([e]) => { perto = e.isIntersecting; if (perto) tentar(jaMontada || tentativas ? 280 : 0); }, { rootMargin: margem }).observe(bloco);
  // montar pesa um instante: espera a rolagem parar
  addEventListener('scroll', () => { if (!cena && perto) tentar(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tentar(); });
  // longe da vista a tela só gasta a memória que os presentes e os vídeos usam
  new IntersectionObserver(([e]) => {
    clearTimeout(partida);
    if (!e.isIntersecting) partida = window.setTimeout(() => { if (cena && podeSoltar()) { cair(); tentativas = 0; } }, 2500);
  }, { rootMargin: '220% 0px' }).observe(bloco);

  if (cena) acender();
  return { cair, get cena() { return cena; } };
}
