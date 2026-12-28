// Quem foi convidado: vem no endereço (?para=Nome), escrito por quem mandou o convite. Entra sempre como texto, limpo e curto.
import { arrumarNome, comoChamar } from '../nucleo/cliente/comum/nome.ts';

const MAXIMO = 40;
export function lerConvidado(endereco = location.search): string {
  const cru = new URLSearchParams(endereco).get('para') ?? '';
  const limpo = cru.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s.,'’&-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!/\p{L}{2}/u.test(limpo)) return '';
  if (limpo.length <= MAXIMO) return arrumarNome(limpo);
  // corta numa palavra inteira
  const curto = limpo.slice(0, MAXIMO + 1).replace(/\s\S*$/, '');
  return arrumarNome(curto.slice(0, MAXIMO).trim());
}
/** O convite é para mais de uma pessoa: "Família Souza", "Ana e João", "Tios Pedro e Bia". */
export const saoVarios = (nome: string) => /^(fam[ií]lia|casal|turma|galera|equipe|os|as|tios|primos|amig[oa]s|av[óô]s|padrinhos)\s|\s(e|&)\s|,/iu.test(nome);
export const chamar = (nome: string) => (saoVarios(nome) ? nome : comoChamar(nome));
