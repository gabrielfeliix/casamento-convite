// Página de prova: a lembrança sozinha, sem o núcleo. ?nome= troca o nome; vários nomes separados por " e " viram várias pessoas.
import '../src/estilo.css';
import { lembranca } from '../src/lembranca.ts';

const nomes = (new URLSearchParams(location.search).get('nome') ?? 'Mariana Albuquerque').split(' e '), prova = document.querySelector<HTMLElement>('#prova')!;
Object.assign(prova.style, { maxWidth: '460px', margin: '0 auto', padding: '24px' });
await lembranca(prova, { nome: nomes[0], pessoas: nomes.map((nome) => ({ nome, crianca: false })) } as never);
document.documentElement.dataset.pronto = 'lembranca';
