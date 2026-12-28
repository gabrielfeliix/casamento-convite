import './estilo.css';
import { abertura } from './abertura.ts';
import { baixarAgenda } from './agenda.ts';
import { ligarCenas } from './cenas/todas.ts';
import { levantar } from './comum/rolagem.ts';
import { ligarConfirmacao, querConfirmar } from './confirmacao.ts';
import { AGENDA_GOOGLE, LISTA, MAPS, WAZE } from './constantes.ts';
import { lerConvidado } from './convidado.ts';

const raiz = document.documentElement, para = lerConvidado();
raiz.classList.add('js');

const ir = (id: string, onde: string) => { document.querySelector<HTMLAnchorElement>(id)!.href = onde; };
ir('#agenda-google', AGENDA_GOOGLE); ir('#ir-maps', MAPS); ir('#ir-waze', WAZE); ir('#ir-lista', LISTA);
document.querySelector('#agenda-arquivo')!.addEventListener('click', baixarAgenda);

if (para) document.querySelector('#abrir-nome')!.textContent = `Abrir o convite para ${para}`;

/** O aviso de rolar só existe no topo: some no primeiro movimento. */
const ver = () => { raiz.classList.toggle('rolou', scrollY > 8); };
addEventListener('scroll', ver, { passive: true }); ver();
new IntersectionObserver(([e]) => { raiz.classList.toggle('no-fim', e.isIntersecting); }).observe(document.querySelector('.fim-data')!);

ligarConfirmacao(para);
let ligou = false;
void abertura({ para, direto: querConfirmar(), aoAbrir() {
  if (ligou) return;
  ligou = true;
  levantar(document.querySelectorAll('.surge, .linha-convite'), { volta: false, margem: '0px 0px -7% 0px' });
  ligarCenas();
} });
