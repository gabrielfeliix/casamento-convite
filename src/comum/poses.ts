// Um roteiro de poses que se repete, com os quadros do meio entre uma e outra.
import { boneco, type Boneco, type Cena, type Roteiro } from '../boneco.ts';

export interface Poses { boneco: Boneco; el: HTMLElement; mostrar(pose: number, ms?: number): void; fim(): void }
/** Segue o roteiro [pose, milissegundos] sem parar, só com o desenho na tela. `mostrar` interrompe com outra pose e depois volta ao roteiro. */
export function emPoses(el: HTMLElement, cena: Cena, roteiro: Roteiro, fps = 24): Poses {
  const b = boneco(el, cena);
  let vez = 0;
  void b.roteiro(roteiro, Infinity, fps);
  return {
    boneco: b, el, fim: () => { vez++; b.fim(); },
    mostrar(pose, ms = 1400) { const minha = ++vez; void b.roteiro([[pose, ms]], 1, 28).then(() => { if (minha === vez) void b.roteiro(roteiro, Infinity, fps); }); },
  };
}
