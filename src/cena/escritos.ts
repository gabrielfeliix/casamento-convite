// O que é escrito dentro da cena: os nomes e a data no céu, e o bordado dourado da capa.
import { FUNDO, type Arranjo, type Recorte } from './arranjo.ts';
import { mapaDaCaneta } from './escrita.ts';
import { textura, texturaDeNumeros } from './gl.ts';
import type { V3 } from './matriz.ts';

export interface Escrito {
  /** Meio, altura e largura do bloco dos nomes, em frações da tela. */
  meio: number;
  alto: number;
  largura: number;
  folhas: { data: boolean; imagem: WebGLTexture; quando: WebGLTexture; canto: V3; lado: [number, number]; w: number; h: number }[];
  soltar(): void;
}
interface Texto { texto: string; x: number; y: number; corpo: number }

export function escreverNomes(gl: WebGL2RenderingContext, W: number, H: number, lugar: Arranjo): Escrito {
  const { largo } = lugar, lapis = document.createElement('canvas').getContext('2d')!;
  const provar = (t: string, s: number) => { lapis.font = `${s}px "Great Vibes"`; return lapis.measureText(t); };
  const palavras: Texto[] = [], corpoData = largo ? Math.min(H * 0.044, 46) : Math.min(W * 0.066, H * 0.034);
  let pe: number;
  if (largo) {
    // o último limite deixa a data respirar acima das flores do arco, também em janela baixa
    const corpo = Math.min(H * 0.178, W * 0.62 / (provar('Gabriel & Dayseanne', 100).width / 100), (H * (lugar.topoDoArco - 0.045) - corpoData * 1.6) / 1.16);
    let x = (W - provar('Gabriel & Dayseanne', corpo).width) / 2;
    const y = H * 0.045 + corpo * 0.80;
    for (const texto of ['Gabriel', '&', 'Dayseanne']) { palavras.push({ texto, x, y, corpo }); x += provar(`${texto} `, corpo).width; }
    pe = y + corpo * 0.36;
  } else {
    // duas linhas em diagonal: o primeiro nome entra pela esquerda, o "&" fecha a linha e o segundo ocupa a largura
    const corpo = Math.min(W * 0.855 / (provar('Dayseanne', 100).width / 100), (H * (lugar.topoDoArco - 0.034 - 0.004) - corpoData * 1.22) / 2.16), l2 = provar('Dayseanne', corpo).width, x0 = (W - l2) / 2;
    const y1 = H * 0.034 + corpo * 0.80, y2 = y1 + corpo * 1.0, g = provar('Gabriel', corpo).width, e = corpo * 0.74, le = provar('&', e).width, vao = corpo * 0.20;
    const x1 = (W - g - vao - le) / 2;
    palavras.push({ texto: 'Gabriel', x: x1, y: y1, corpo }, { texto: '&', x: x1 + g + vao, y: y1 - corpo * 0.02, corpo: e }, { texto: 'Dayseanne', x: x0, y: y2, corpo });
    pe = y2 + corpo * 0.36;
  }
  const folhas: Escrito['folhas'] = [], z = FUNDO + 0.012;
  const folha = (textos: Texto[], fonte: (corpo: number) => string, data: boolean) => {
    const medidas = textos.map((t) => { lapis.font = fonte(t.corpo); return lapis.measureText(t.texto); }), sobra = 12;
    const x0 = Math.min(...textos.map((t, i) => t.x - medidas[i].actualBoundingBoxLeft)) - sobra, x1 = Math.max(...textos.map((t, i) => t.x + medidas[i].actualBoundingBoxRight)) + sobra;
    const y0 = Math.min(...textos.map((t, i) => t.y - medidas[i].actualBoundingBoxAscent)) - sobra, y1 = Math.max(...textos.map((t, i) => t.y + medidas[i].actualBoundingBoxDescent)) + sobra;
    const k = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d')!;
    c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((y1 - y0) * k);
    const w = c.width / k, h = c.height / k;
    x.scale(k, k); x.fillStyle = '#fff';
    for (const t of textos) { x.font = fonte(t.corpo); x.fillText(t.texto, t.x - x0, t.y - y0); }
    let quando: WebGLTexture;
    if (data) quando = texturaDeNumeros(gl, 64, 1, Float32Array.from({ length: 64 }, (_, i) => i / 63));
    else {
      const q = Math.min(1.5, k), mw = Math.ceil(w * q), mh = Math.ceil(h * q);
      quando = texturaDeNumeros(gl, mw, mh, mapaDaCaneta(mw, mh, textos.map((t) => ({ texto: t.texto, corpo: t.corpo * mw / w, x: (t.x - x0) * mw / w, y: (t.y - y0) * mh / h }))));
    }
    const a = lugar.noPlano(x0 / W, y0 / H, z), b = lugar.noPlano((x0 + w) / W, (y0 + h) / H, z);
    folhas.push({ data, imagem: textura(gl, c), quando, canto: a, lado: [b[0] - a[0], a[1] - b[1]], w, h });
    return { x0, x1, y0, y1 };
  };
  const n = folha(palavras, (s) => `${s}px "Great Vibes"`, false);
  const italico = (s: number) => `italic 700 ${s}px "Cormorant Infant", Georgia, serif`;
  lapis.font = italico(corpoData);
  const frase = '09 de outubro de 2027';
  const d = folha([{ texto: frase, x: (W - lapis.measureText(frase).width) / 2, y: pe + corpoData * 0.98, corpo: corpoData }], italico, true);
  return { meio: (n.y0 + d.y1) / 2 / H, alto: (d.y1 - n.y0) / H, largura: (n.x1 - n.x0) / W, folhas, soltar() { for (const f of folhas) { gl.deleteTexture(f.imagem); gl.deleteTexture(f.quando); } } };
}

/** O desenho do fio dourado: o monograma e, embaixo, para quem é o convite. */
export function bordarCapa(gl: WebGL2RenderingContext, mono: HTMLImageElement, para: string, { pagina, largo }: Arranjo): { textura: WebGLTexture; area: Recorte } {
  const area: Recorte = largo ? [0.17, 0.13, 0.66, 0.76] : [0.115, 0.205, 0.80, 0.60];
  const L = largo ? 1100 : 820, A = Math.round(L * (area[3] * pagina.p) / (area[2] * pagina.l));
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = L; c.height = A;
  x.fillStyle = '#fff'; x.textAlign = 'center';
  const linhas = para ? quebrar(x, para, L * 0.9) : { corpo: 0, textos: ['Você está convidado'] };
  const letra = (s: number) => { x.font = `${s}px "Great Vibes"`; };
  const cabeTexto = L * (largo ? 0.72 : 0.77);
  const teto = A * (largo ? 0.165 : 0.118);
  letra(100);
  const maior = Math.max(...linhas.textos.map((t) => x.measureText(t).width)), corpo = Math.min(teto, cabeTexto / maior * 100);
  const passo = corpo * 1.02, bloco = passo * linhas.textos.length;
  const ma = Math.min(A - bloco - corpo * 0.55, A * (largo ? 0.72 : 0.68)), ml = ma * mono.naturalWidth / mono.naturalHeight;
  const sobra = (A - ma - corpo * 0.40 - bloco) / 2;
  x.drawImage(mono, (L - ml) / 2, sobra, ml, ma);
  letra(corpo);
  // engrossa um tiquinho: linha fina demais some no linho
  x.strokeStyle = '#fff'; x.lineWidth = corpo * 0.018; x.lineJoin = 'round';
  linhas.textos.forEach((t, i) => { const y = sobra + ma + corpo * 0.40 + passo * (i + 0.78); x.fillText(t, L / 2, y); x.strokeText(t, L / 2, y); });
  return { textura: textura(gl, c), area };
}
/** Nome comprido vai em duas linhas, quebrado perto do meio. */
function quebrar(x: CanvasRenderingContext2D, nome: string, cabe: number) {
  const inteiro = `Para ${nome}`;
  x.font = '100px "Great Vibes"';
  if (x.measureText(inteiro).width < cabe * 1.02 || !nome.includes(' ')) return { corpo: 0, textos: nome.includes(' ') || inteiro.length < 18 ? [inteiro] : ['Para', nome] };
  const p = inteiro.split(' ');
  let melhor = [inteiro], menor = Infinity;
  for (let i = 1; i < p.length; i++) {
    const par = [p.slice(0, i).join(' '), p.slice(i).join(' ')], l = Math.max(...par.map((t) => x.measureText(t).width));
    if (l < menor) { menor = l; melhor = par; }
  }
  return { corpo: 0, textos: melhor };
}
