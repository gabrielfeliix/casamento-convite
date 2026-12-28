// Papel não para de uma vez: passa um pouco do ponto e volta. A mola persegue o valor pedido e só gasta quadros enquanto se mexe.
import { quieto } from '../boneco.ts';

export function mola(mostrar: (v: number) => void, { forca = 90, atrito = 11, de = 0 } = {}) {
  let v = de, vel = 0, alvo = de, antes = 0, pedido = 0;
  const passo = (t: number) => {
    const dt = Math.min(0.032, (t - antes) / 1000 || 0.016);
    antes = t;
    // em dois meios passos: com o celular lento o papel balança igual
    for (let i = 0; i < 2; i++) { vel += ((alvo - v) * forca - vel * atrito) * dt / 2; v += vel * dt / 2; }
    if (Math.abs(alvo - v) < 0.0008 && Math.abs(vel) < 0.004) { v = alvo; vel = 0; pedido = 0; return mostrar(v); }
    mostrar(v);
    pedido = requestAnimationFrame(passo);
  };
  mostrar(v);
  return (novo: number) => {
    if (novo === alvo && (pedido || v === novo)) return;
    alvo = novo;
    if (quieto()) { v = alvo; return mostrar(v); }
    if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(passo); }
  };
}
