// O selo de cera: um relevo calculado ponto a ponto (a gota, a borda que transborda, o fundo prensado e o monograma em alto) e iluminado por uma vela.
let mono: Promise<HTMLImageElement> | null = null;
const trazerMono = () => (mono ??= (async () => { const i = new Image(); i.src = '/arte/monograma-m.webp'; await i.decode(); return i; })().catch((e) => { mono = null; throw e; }));

const suave = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A gota nunca é redonda: cada direção escorre um pouco. */
const contorno = (g: number) => 0.905 + 0.030 * Math.sin(g * 3 + 0.8) + 0.022 * Math.sin(g * 5 + 2.1) + 0.014 * Math.sin(g * 9 + 4.0) + 0.05 * Math.max(0, Math.cos(g - 2.0)) ** 6;

/** `carimbado` falso: a cera ainda mole, só uma gota brilhante. */
export async function fazerSelo(lado: number, carimbado = true): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'), n = Math.round(lado), x = c.getContext('2d', { willReadFrequently: true })!;
  c.width = c.height = n;
  let figura: Float32Array | null = null;
  if (carimbado) {
    const i = await trazerMono().catch(() => null);
    if (i) {
      const m = n * 0.60, l = m * i.naturalWidth / i.naturalHeight;
      x.filter = `blur(${(n / 260).toFixed(2)}px)`; x.drawImage(i, (n - l) / 2, (n - m) / 2, l, m); x.filter = 'none';
      const d = x.getImageData(0, 0, n, n).data;
      figura = new Float32Array(n * n);
      for (let k = 0; k < figura.length; k++) figura[k] = d[k * 4 + 3] / 255;
      x.clearRect(0, 0, n, n);
    }
  }
  const alto = new Float32Array(n * n), dentro = new Float32Array(n * n), m = n / 2;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const u = (px + 0.5 - m) / m, v = (py + 0.5 - m) / m, r = Math.hypot(u, v), borda = contorno(Math.atan2(v, u)), k = py * n + px;
    dentro[k] = suave(borda, borda - 2.2 / m, r);
    if (!dentro[k]) continue;
    const q = r / borda;
    // a barriga da gota até a beirada
    let h = Math.sqrt(Math.max(0, 1 - q ** 5)) * 0.30;
    if (carimbado) {
      const disco = suave(0.745, 0.695, r);
      h = h * (1 - disco) + 0.145 * disco;
      // um filete em volta do monograma, como todo sinete tem
      h += 0.030 * Math.exp(-(((r - 0.645) / 0.012) ** 2));
      h += 0.012 * Math.sin(Math.atan2(v, u) * 7 + 1) * suave(0.70, 0.86, r) * suave(1, 0.9, q);
      if (figura) h += 0.050 * figura[k];
    } else h += 0.035 * Math.exp(-((u + 0.12) ** 2 + (v + 0.1) ** 2) * 3);
    alto[k] = h;
  }
  const saida = x.createImageData(n, n), o = saida.data, A = (a: number, b: number) => alto[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))];
  // luz quente do alto à esquerda, a mesma do livro
  const L = [-0.50, -0.62, 0.60], H = [-0.29, -0.36, 0.885];
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const k = py * n + px, i = k * 4;
    if (!dentro[k]) continue;
    const dx = (A(px + 1, py) - A(px - 1, py)) * m * 0.5, dy = (A(px, py + 1) - A(px, py - 1)) * m * 0.5, q = 1 / Math.hypot(dx, dy, 1), N = [-dx * q, -dy * q, q];
    const luz = Math.max(0, N[0] * L[0] + N[1] * L[1] + N[2] * L[2]), h = Math.max(0, N[0] * H[0] + N[1] * H[1] + N[2] * H[2]), brilho = h ** 46 * (carimbado ? 0.42 : 0.75) + h ** 9 * 0.10, rebote = Math.max(0, N[1]) * 0.10;
    const f = 0.30 + luz * 0.92, topo = figura ? figura[k] * 0.10 : 0;
    o[i] = 255 * Math.min(1, 0.43 * f + brilho + rebote * 0.9 + topo); o[i + 1] = 255 * Math.min(1, 0.098 * f + brilho * 0.80 + rebote * 0.28 + topo * 0.45); o[i + 2] = 255 * Math.min(1, 0.105 * f + brilho * 0.72 + rebote * 0.24 + topo * 0.42);
    o[i + 3] = 255 * dentro[k];
  }
  x.putImageData(saida, 0, 0);
  return c;
}
