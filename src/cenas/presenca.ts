// Os dois apresentam a caneta. Chegar perto do botão já mexe com eles.
import { emPoses } from '../comum/poses.ts';

export function ligarPresenca(secao: HTMLElement) {
  const eles = emPoses(secao.querySelector<HTMLElement>('.gente')!, 'caneta', [[0, 2300], [1, 1200], [0, 1500], [3, 1700]]);
  const botao = secao.querySelector<HTMLElement>('[data-confirmar]')!;
  botao.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') eles.mostrar(2, 1800); });
  botao.addEventListener('focus', () => eles.mostrar(2, 1800));
  addEventListener('presenca-guardada', () => eles.mostrar(5, 4200));
}
