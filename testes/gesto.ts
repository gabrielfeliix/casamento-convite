// Página de prova: o gesto e a lembrança sozinhos, sem o núcleo. ?nome= troca o nome; ?lembranca mostra direto a lembrança.
import '../src/estilo.css';
import './gesto.css';
import { boneco } from '../src/boneco.ts';
import { gesto } from '../src/gesto.ts';
import { lembranca } from '../src/lembranca.ts';

const pedido = new URLSearchParams(location.search), nome = pedido.get('nome') ?? 'Mariana Albuquerque', prova = document.querySelector<HTMLElement>('#prova')!;
const por = (classe: string) => { const d = document.createElement('div'); d.className = classe; return d; };
async function mostrar(assinatura = '') {
  const l = por('prova-lembranca');
  prova.replaceChildren(l);
  await lembranca(l, { nome, pessoas: nome.split(' e ').map((n) => ({ nome: n, crianca: false })), assinatura } as never);
  document.documentElement.dataset.pronto = 'lembranca';
}
if (pedido.has('lembranca')) void mostrar(pedido.get('traco') ?? '');
else {
  const mesa = por('prova-mesa mesa-cena'), eles = por('eles'), gente = por('gente'), palco = por('prova-palco'), fim = new AbortController();
  eles.append(gente); mesa.append(eles);
  prova.append(mesa, palco);
  const b = boneco(gente, 'caneta');
  void gesto(palco, { nome }, fim.signal, (r) => { b.quadro(r); document.documentElement.dataset.reacao = String(r); }).then((r) => { (window as { feito?: unknown }).feito = r; document.documentElement.dataset.assinatura = r.assinatura ?? ''; void mostrar(r.assinatura); });
}
