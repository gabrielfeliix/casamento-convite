// A lembrança: um cartão para guardar no celular, com o altar florido, os dois e o marcador de lugar com o nome escrito à pena e selado.
import type { Presenca } from '../nucleo/cliente/api.ts';
import { comoChamar } from '../nucleo/cliente/comum/nome.ts';
import { assinar, trazerPena } from '../nucleo/cliente/comum/pena.ts';
import { quadroSolto, quieto } from './boneco.ts';
import { fazerSelo } from './cera.ts';

const L = 1080, A = 1350, ARTE = '/arte/livro/';
const trazer = async (ir: string) => { const i = new Image(); i.src = ir; await i.decode(); return i; };
const comSombra = (x: CanvasRenderingContext2D, [cor, borrao, dx, dy]: [string, number, number, number], pintar: () => void) => { x.save(); x.shadowColor = cor; x.shadowBlur = borrao; x.shadowOffsetX = dx; x.shadowOffsetY = dy; pintar(); x.restore(); };
const juntar = (nomes: string[]) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`);

/** O quadro em que os dois acenam de frente. É o único lugar que escolhe a pose. */
const osDois = () => quadroSolto('acenar', 0);

export async function desenharLembranca({ nome, pessoas }: Pick<Presenca, 'nome' | 'pessoas'>): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = L; c.height = A;
  const [ceu, mar, chao, arco, frente, noivos, selo] = await Promise.all([trazer(`${ARTE}ceu.webp`), trazer(`${ARTE}mar.webp`), trazer(`${ARTE}chao.webp`), trazer(`${ARTE}arco.webp`), trazer(`${ARTE}frente.webp`), osDois(), fazerSelo(250),
    trazerPena(nome), document.fonts.load('italic 700 44px "Cormorant Infant"', '09 de outubro')]);
  x.imageSmoothingQuality = 'high';
  const sombra = 'rgba(66, 26, 22, .5)', linha = 905;
  x.drawImage(ceu, 0, -90, L, L * ceu.naturalHeight / ceu.naturalWidth);
  const ma = L * 1.12 * mar.naturalHeight / mar.naturalWidth;
  comSombra(x, [sombra, 14, 0, -3], () => x.drawImage(mar, -100, linha - ma, L * 1.12, ma));
  x.drawImage(chao, 0, linha, L, L * chao.naturalHeight / chao.naturalWidth);
  const g = x.createLinearGradient(0, linha, 0, linha + 200);
  g.addColorStop(0, 'rgba(94, 44, 30, .45)'); g.addColorStop(1, 'rgba(94, 44, 30, 0)'); x.fillStyle = g; x.fillRect(0, linha, L, 200);
  const aa = 800, al = aa * arco.naturalWidth / arco.naturalHeight, base = 1010;
  comSombra(x, [sombra, 22, 8, 12], () => x.drawImage(arco, (L - al) / 2, base - aa, al, aa));
  const m = noivos, na = 548, nl = na * m.l / m.a, pe = 1040;
  x.save(); x.translate(L / 2, pe - 4); x.scale(1, 0.13); const s = x.createRadialGradient(0, 0, 10, 0, 0, nl * 0.62); s.addColorStop(0, 'rgba(52, 20, 16, .62)'); s.addColorStop(1, 'rgba(52, 20, 16, 0)'); x.fillStyle = s; x.fillRect(-nl, -nl, nl * 2, nl * 2); x.restore();
  noivos.pintar(x, L / 2 - nl * m.x / m.l - 6, pe - na * m.y / m.a, nl, na);

  // o céu fica com os nomes e a data
  x.textAlign = 'center'; x.fillStyle = '#5a1b1d';
  x.font = '114px "Great Vibes"';
  comSombra(x, ['rgba(255, 246, 230, .9)', 22, 0, 0], () => x.fillText('Gabriel & Dayseanne', L / 2, 134));
  x.font = 'italic 700 42px "Cormorant Infant"';
  comSombra(x, ['rgba(255, 246, 230, .9)', 14, 0, 0], () => x.fillText('09 de outubro de 2027', L / 2, 200));

  // o marcador de lugar em primeiro plano
  const cl = 740, ca = 300, cy = 1168, fl = 430, fa = fl / (frente.naturalWidth / 2) * frente.naturalHeight, meia = frente.naturalWidth / 2;
  const flores = (lado: 0 | 1) => comSombra(x, [sombra, 18, 0, 8], () => x.drawImage(frente, lado * meia, 0, meia, frente.naturalHeight, lado ? L - fl + 26 : -26, A - fa + 10, fl, fa));
  flores(0); flores(1);
  x.save();
  x.translate(L / 2, cy); x.rotate(-0.022);
  const papel = x.createLinearGradient(0, -ca / 2, 0, ca / 2); papel.addColorStop(0, '#fffdf9'); papel.addColorStop(1, '#f5e9da');
  // a aba de trás do papel dobrado
  x.fillStyle = '#dcc9b0'; x.beginPath(); x.moveTo(-cl / 2 + 26, -ca / 2 - 20); x.lineTo(cl / 2 - 26, -ca / 2 - 20); x.lineTo(cl / 2, -ca / 2); x.lineTo(-cl / 2, -ca / 2); x.fill();
  comSombra(x, ['rgba(50, 16, 12, .55)', 38, 0, 18], () => { x.fillStyle = papel; x.beginPath(); x.roundRect(-cl / 2, -ca / 2, cl, ca, 6); x.fill(); });
  x.strokeStyle = 'rgba(122, 52, 50, .5)'; x.lineWidth = 2; x.setLineDash([11, 8]); x.strokeRect(-cl / 2 + 15, -ca / 2 + 15, cl - 30, ca - 30); x.setLineDash([]);
  const deQuem = pessoas.length > 1 ? `O lugar de ${juntar(pessoas.map((p) => comoChamar(p.nome)))}` : 'O seu lugar';
  x.fillStyle = '#5c2020';
  let corpo = 40;
  do x.font = `italic 700 ${corpo}px "Cormorant Infant"`; while (x.measureText(deQuem).width > cl - 110 && (corpo -= 2) > 18);
  x.fillText(deQuem, 0, -ca / 2 + 66);
  // o nome assinado à pena, com o selo do lado
  assinar(x, nome, { x: -70, y: 46, largura: cl * 0.63, maior: 132 });
  comSombra(x, ['rgba(40, 8, 8, .55)', 16, 4, 8], () => x.drawImage(selo, cl / 2 - 190, ca / 2 - 186, 206, 206));
  x.restore();
  return c;
}

export async function lembranca(palco: HTMLElement, presenca: Presenca) {
  const tela = await desenharLembranca(presenca);
  const foto = await new Promise<Blob>((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error('a foto não saiu'))), 'image/jpeg', 0.92));
  const arquivo = new File([foto], 'casamento-gabriel-e-dayseanne.jpg', { type: 'image/jpeg' }), url = URL.createObjectURL(foto);
  const figura = document.createElement('figure'), img = document.createElement('img'), b = document.createElement('button');
  figura.className = 'lembranca'; b.className = 'botao botao-claro'; b.type = 'button'; b.textContent = 'Guardar a lembrança';
  img.src = url; img.width = L; img.height = A; img.alt = `Lembrança do casamento com Gabriel e Dayseanne no altar florido e o marcador de lugar com o nome de ${presenca.nome} escrito à mão`;
  b.addEventListener('click', async () => {
    // no celular, o caminho até as fotos é o de compartilhar; no computador, baixar
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) { try { return await navigator.share({ files: [arquivo] }); } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    const a = document.createElement('a');
    a.href = url; a.download = arquivo.name; palco.append(a); a.click(); a.remove();
    b.textContent = 'Lembrança guardada'; setTimeout(() => { b.textContent = 'Guardar a lembrança'; }, 2600);
  });
  figura.append(img, b);
  palco.replaceChildren(figura);
  if (!quieto()) img.animate([{ transform: 'translateY(26px) rotate(3deg) scale(.94)', opacity: 0 }, { transform: 'translateY(-4px) rotate(-1.8deg) scale(1.01)', opacity: 1, offset: 0.6 }, { transform: 'rotate(-1deg)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' });
}
