// O que está pintado em cada lado das capas que viram: o linho vinho com o ouro por fora, o papel de guarda por dentro.
const trazer = async (ir: string) => { const i = new Image(); i.src = ir; await i.decode(); return i; };
type X = CanvasRenderingContext2D;

function ouro(x: X, l: number, a: number) {
  const g = x.createLinearGradient(0, 0, l, a * 0.4);
  for (const [q, cor] of [[0.04, '#8d6426'], [0.26, '#d9ac5c'], [0.42, '#f7e2a6'], [0.58, '#c08f41'], [0.78, '#e9c77e'], [1, '#97702f']] as const) g.addColorStop(q, cor);
  return g;
}
const faixa = (x: X, de: [number, number], ate: [number, number], cores: [number, string][]) => { const g = x.createLinearGradient(...de, ...ate); for (const c of cores) g.addColorStop(...c); return g; };
/** Recorta a folha com os cantos de fora redondos: a lombada fica à esquerda na frente e à direita no verso. */
function recortar(x: X, L: number, A: number, lombada: 'esquerda' | 'direita') {
  const p = new Path2D();
  p.roundRect(0, 0, L, A, lombada === 'esquerda' ? [4, 9, 9, 4] : [9, 4, 4, 9]);
  x.clip(p);
}
async function linho(x: X, L: number, A: number, tamanho: number) {
  const i = await trazer('/arte/linho-vinho.webp'), p = x.createPattern(i, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(tamanho / i.naturalWidth));
  x.fillStyle = p; x.fillRect(0, 0, L, A);
}
async function monograma(x: X, cx: number, cy: number, l: number) {
  const i = await trazer('/arte/monograma-m.webp'), a = l * i.naturalHeight / i.naturalWidth, c = document.createElement('canvas'), k = 3, m = c.getContext('2d')!;
  c.width = Math.round(l * k); c.height = Math.round(a * k);
  m.imageSmoothingQuality = 'high'; m.drawImage(i, 0, 0, c.width, c.height);
  m.globalCompositeOperation = 'source-in'; m.fillStyle = ouro(m, c.width, c.height); m.fillRect(0, 0, c.width, c.height);
  x.save(); x.imageSmoothingQuality = 'high'; x.shadowColor = 'rgba(24, 4, 4, .7)'; x.shadowBlur = 2; x.shadowOffsetY = 2;
  x.drawImage(c, cx - l / 2, cy - a / 2, l, a); x.restore();
}
/** O vinco fundo da lombada e o tecido virando a quina do outro lado. */
function volume(x: X, L: number, A: number) {
  x.fillStyle = faixa(x, [0, 0], [L, 0], [[0, 'rgba(26, 4, 5, .58)'], [0.035, 'rgba(26, 4, 5, .12)'], [0.06, 'rgba(255, 205, 175, .16)'], [0.085, 'rgba(26, 4, 5, .26)'], [0.13, 'rgba(26, 4, 5, 0)'], [0.975, 'rgba(26, 4, 5, 0)'], [1, 'rgba(26, 4, 5, .3)']]); x.fillRect(0, 0, L, A);
  x.fillStyle = 'rgba(255, 222, 194, .34)'; x.fillRect(0, 0, L, 1);
}

export async function capaDoCardapio(x: X, L: number, A: number) {
  await Promise.all([document.fonts.load('48px "Great Vibes"', 'Cardápio'), trazer('/arte/monograma-m.webp')]);
  recortar(x, L, A, 'esquerda');
  await linho(x, L, A, 380);
  x.fillStyle = faixa(x, [L * 0.2, 0], [L * 0.8, A], [[0, 'rgba(170, 80, 68, .3)'], [1, 'rgba(60, 14, 15, .3)']]); x.fillRect(0, 0, L, A);
  volume(x, L, A);
  x.strokeStyle = '#cda258'; x.globalAlpha = 0.85; x.lineWidth = 1.5; x.strokeRect(L * 0.1, 14, L * 0.9 - 14, A - 28);
  x.globalAlpha = 0.5; x.lineWidth = 1; x.strokeRect(L * 0.1 + 4.5, 18.5, L * 0.9 - 23, A - 37); x.globalAlpha = 1;
  const meio = L * 0.53;
  await monograma(x, meio, A * 0.43, 132);
  x.font = '400 52px "Great Vibes"'; x.textAlign = 'center'; x.fillStyle = '#edc983'; x.shadowColor = 'rgba(24, 4, 4, .75)'; x.shadowBlur = 2; x.shadowOffsetY = 2;
  x.fillText('Cardápio', meio, A * 0.43 + 148);
}
export async function capaDoLivro(x: X, L: number, A: number) {
  recortar(x, L, A, 'esquerda');
  await linho(x, L, A, 300);
  x.fillStyle = faixa(x, [L * 0.1, 0], [L * 0.9, A], [[0, 'rgba(190, 96, 80, .3)'], [1, 'rgba(50, 10, 12, .3)']]); x.fillRect(0, 0, L, A);
  volume(x, L, A);
  x.strokeStyle = '#c89c50'; x.globalAlpha = 0.85; x.lineWidth = 1.5; x.setLineDash([5, 3.5]); x.beginPath(); x.roundRect(L * 0.12, A * 0.045, L * 0.82, A * 0.91, 4); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
  await monograma(x, L * 0.53, A / 2, L * 0.46);
}
/** O lado de dentro: papel de guarda colado na capa, com o linho vinho virado na beirada. */
export async function guarda(x: X, L: number, A: number) {
  recortar(x, L, A, 'direita');
  await linho(x, L, A, 340);
  const b = 7;
  x.save(); x.shadowColor = 'rgba(24, 4, 4, .6)'; x.shadowBlur = 3; x.fillStyle = faixa(x, [0, 0], [0, A], [[0, '#fbf4e9'], [1, '#f1e4d2']]); x.beginPath(); x.roundRect(b, b, L - b, A - b * 2, 3); x.fill(); x.restore();
  x.fillStyle = faixa(x, [L, 0], [L * 0.84, 0], [[0, 'rgba(94, 44, 30, .5)'], [0.3, 'rgba(94, 44, 30, .16)'], [1, 'rgba(94, 44, 30, 0)']]); x.fillRect(L * 0.84, b, L * 0.16, A - b * 2);
  x.strokeStyle = 'rgba(122, 52, 50, .42)'; x.lineWidth = 1.5; x.setLineDash([5, 3.5]); x.beginPath(); x.roundRect(b + 15, b + 15, L * 0.9 - b - 15, A - (b + 15) * 2, 3); x.stroke(); x.setLineDash([]);
}
