// A tinta da caneta: grossa devagar, fina depressa, brilhante enquanto está molhada. A medida é sempre a largura do cartão valendo 1000.
export type Ponto = [x: number, y: number, grossura: number];
export type Traco = Ponto[];
export const LARGURA = 1000;
export const TINTA = '#3c1016';

/** Desenha do ponto `de` em diante, passando pelo meio de cada par: a mão nunca faz quina. */
export function riscar(x: CanvasRenderingContext2D, t: Traco, escala: number, de = 0, cor = TINTA) {
  x.strokeStyle = x.fillStyle = cor; x.lineCap = 'round'; x.lineJoin = 'round';
  if (t.length === 1) { x.beginPath(); x.arc(t[0][0] * escala, t[0][1] * escala, t[0][2] * escala * 0.62, 0, 7); x.fill(); return; }
  for (let i = Math.max(1, de); i < t.length; i++) {
    const a = t[Math.max(0, i - 2)], b = t[i - 1], c = t[i], de0 = i === 1 ? b : meio(a, b), ate = i === t.length - 1 ? c : meio(b, c);
    const n = Math.max(2, Math.ceil(Math.hypot(ate[0] - de0[0], ate[1] - de0[1]) * escala / 2.2));
    let px = de0[0], py = de0[1];
    for (let k = 1; k <= n; k++) {
      const s = k / n, r = 1 - s, nx = r * r * de0[0] + 2 * r * s * b[0] + s * s * ate[0], ny = r * r * de0[1] + 2 * r * s * b[1] + s * s * ate[1];
      x.lineWidth = Math.max(0.6, (de0[2] + (ate[2] - de0[2]) * s) * escala);
      x.beginPath(); x.moveTo(px * escala, py * escala); x.lineTo(nx * escala, ny * escala); x.stroke();
      px = nx; py = ny;
    }
  }
}
const meio = (a: Ponto, b: Ponto): Ponto => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Tira os pontos que não mudam o desenho. */
function enxugar(t: Traco, folga: number): Traco {
  if (t.length < 3) return t;
  const fica = new Uint8Array(t.length), pilha: [number, number][] = [[0, t.length - 1]];
  fica[0] = fica[t.length - 1] = 1;
  while (pilha.length) {
    const [a, b] = pilha.pop()!, [ax, ay] = t[a], dx = t[b][0] - ax, dy = t[b][1] - ay, l = Math.hypot(dx, dy) || 1;
    let maior = 0, qual = 0;
    for (let i = a + 1; i < b; i++) { const d = l > 1.5 ? Math.abs((t[i][0] - ax) * dy - (t[i][1] - ay) * dx) / l : Math.hypot(t[i][0] - ax, t[i][1] - ay); if (d > maior) { maior = d; qual = i; } }
    if (maior > folga) { fica[qual] = 1; pilha.push([a, qual], [qual, b]); }
  }
  return t.filter((_, i) => fica[i]);
}
/** O traço guardado: só M, L, números, vírgula e espaço. Se passar do que o servidor aceita, enxuga mais. */
export function guardarTracos(tracos: Traco[], maximo = 22_000): string {
  for (let folga = 0.9; ; folga *= 1.7) {
    const d = tracos.map((t) => { const p = enxugar(t, folga); return (p.length === 1 ? [p[0], [p[0][0] + 2, p[0][1], 0] as Ponto] : p).map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x)},${Math.round(y)}`).join(''); }).join('');
    if (d.length <= maximo || folga > 60) return d.slice(0, maximo).replace(/[ML]?[\d,.-]*$/, (r) => (d.length > maximo ? '' : r));
  }
}
/** Refaz a tinta a partir do que foi guardado. A grossura vem da direção, como numa pena de verdade: desce grossa, sobe fina. */
export function lerTracos(d: string): Traco[] {
  return (d.match(/M[^M]+/g) ?? []).map((parte) => {
    const n = (parte.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number), pontos: Traco = [];
    for (let i = 0; i + 1 < n.length; i += 2) {
      const antes = pontos.at(-1), g = antes ? 3.4 + 5.2 * Math.abs(Math.sin(Math.atan2(n[i + 1] - antes[1], n[i] - antes[0]) - 0.5)) : 5;
      pontos.push([n[i], n[i + 1], antes ? antes[2] * 0.55 + g * 0.45 : g]);
    }
    return pontos;
  }).filter((t) => t.length > 0);
}
export function limites(tracos: Traco[]) {
  const xs = tracos.flatMap((t) => t.map((p) => p[0])), ys = tracos.flatMap((t) => t.map((p) => p[1]));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const x of xs) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  for (const y of ys) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0, y: y0, l: x1 - x0, a: y1 - y0 };
}
