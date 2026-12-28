// Os desenhos do livro em GLSL. Mundo: x para a direita, y para cima, z para quem olha. O chão da página é y = 0.
// Cada camada é uma folha presa ao chão pela dobra: `fi` é o ângulo dela (0 deitada para trás, 90 graus em pé) e `k` o quanto o papel verga.

export const COMUM = /* glsl */ `
uniform float uTempo;
const float PI = 3.14159265359;
const vec3 SOL = vec3(-.30, .56, .77);
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float lum(vec3 c) { return dot(c, vec3(.30, .59, .11)); }
`;

/** A sombra que uma folha faz na outra, traçada de volta até a luz: vale em qualquer ângulo, enquanto elas se levantam. */
export const SOMBRAS = /* glsl */ `
uniform int uQuantas;
uniform vec4 uSA[6]; // x do meio, y e z da dobra, ângulo
uniform vec4 uSB[6]; // largura, altura, força, maciez
uniform vec4 uSR[6]; // recorte na imagem
uniform sampler2D uS0, uS1, uS2, uS3, uS4, uS5;
float sombraDe(sampler2D t, int i, vec3 p) {
  vec4 A = uSA[i], B = uSB[i], R = uSR[i];
  float c = cos(A.w), s = sin(A.w);
  vec3 b = p - A.xyz, n = vec3(0., c, s);
  float perto = dot(SOL, n);
  if (abs(perto) < .04) return 0.;
  float anda = -dot(b, n) / perto;
  if (anda < .0004) return 0.;
  vec3 q = b + anda * SOL;
  vec2 uv = vec2(q.x / B.x + .5, (q.y * s - q.z * c) / B.y);
  if (uv.x < -.1 || uv.x > 1.1 || uv.y < -.1 || uv.y > 1.1) return 0.;
  float m = .006 + anda * B.w * .5;
  float dentro = smoothstep(-m, m, uv.x) * smoothstep(-m, m, 1. - uv.x) * smoothstep(-m, m, 1. - uv.y) * step(-.02, uv.y);
  float pontos = float(textureSize(t, 0).y) * R.w / B.y;
  float a = textureLod(t, R.xy + clamp(vec2(uv.x, 1. - uv.y), .004, .996) * R.zw, log2(max(1., pontos * (.002 + anda * B.w)))).a;
  return a * B.z * dentro * exp(-anda * 1.1);
}
float sombras(vec3 p) {
  float l = 1.;
  if (uQuantas > 0) l *= 1. - sombraDe(uS0, 0, p);
  if (uQuantas > 1) l *= 1. - sombraDe(uS1, 1, p);
  if (uQuantas > 2) l *= 1. - sombraDe(uS2, 2, p);
  if (uQuantas > 3) l *= 1. - sombraDe(uS3, 3, p);
  if (uQuantas > 4) l *= 1. - sombraDe(uS4, 4, p);
  if (uQuantas > 5) l *= 1. - sombraDe(uS5, 5, p);
  return l;
}
// na sombra o papel não fica preto: a cor cai para o vinho
vec3 comSombra(vec3 c, float l) { return c * mix(vec3(.40, .235, .225), vec3(1.), l); }
`;

export const FOLHA_VS = /* glsl */ `
in vec2 aUv;
uniform mat4 uVP;
uniform vec4 uBase;  // x do meio, y e z da dobra, largura
uniform vec4 uForma; // altura, ângulo, o quanto verga, folga entre as folhas
out vec2 vUv; out vec3 vP; out vec3 vN;
void main() {
  float s = 1. - aUv.y, a = uForma.y, k = uForma.z, f = a + k * s;
  vec2 q = abs(k) < .003 ? vec2(sin(a), -cos(a)) * s : vec2(cos(a) - cos(f), sin(a) - sin(f)) / k;
  vP = vec3(uBase.x + (aUv.x - .5) * uBase.w, uBase.y + q.x * uForma.x, uBase.z + q.y * uForma.x);
  vN = vec3(0., cos(f), sin(f));
  vP += vN * uForma.w;
  vUv = aUv;
  gl_Position = uVP * vec4(vP, 1.);
}`;

/** Uma camada recortada: pintura, borda de papel, luz e a sombra das que estão na frente. */
export const FOLHA_FS = /* glsl */ `
${COMUM}
${SOMBRAS}
in vec2 vUv; in vec3 vP; in vec3 vN; out vec4 cor;
uniform sampler2D uTex;
uniform vec4 uRec;       // recorte na imagem: canto e tamanho
uniform vec2 uBorda;     // para onde a espessura do papel aparece, em UV
uniform float uAlfa, uMar, uAcende, uVento, uNoite;
void main() {
  vec2 q = vUv;
  if (uVento > 0.) {
    float solto = smoothstep(.0, .6, 1. - q.y) * uVento;
    q.x += (sin(uTempo * 1.1 + q.y * 7. + q.x * 9.) * .0022 + sin(uTempo * 2.3 + q.y * 17.) * .0008) * solto;
  }
  vec2 uv = uRec.xy + q * uRec.zw;
  if (uMar > 0.) {
    // a água anda devagar dentro da pintura; as dunas ficam
    float agua = smoothstep(.645, .70, q.y);
    uv += agua * vec2(sin(uTempo * .6 + q.y * 34. + ruido(q * vec2(9., 30.)) * 5.) * .0032, sin(uTempo * .9 + q.x * 26.) * .0060) * (.4 + q.y);
  }
  vec4 c = texture(uTex, uv);
  if (uMar > 0.) {
    float agua = smoothstep(.645, .70, q.y), brilho = smoothstep(.66, .95, ruido(q * vec2(150., 46.) + vec2(uTempo * .5, uTempo * .22)));
    c.rgb += vec3(1., .72, .44) * agua * brilho * .22 * (.35 + .65 * smoothstep(.45, .0, abs(q.x - .13)) + .3) * c.a;
  }
  if (uAcende >= 0.) {
    // o salão antes e depois de acender: só o que é luz na pintura responde
    float dentro = smoothstep(.40, .45, q.y) * (1. - smoothstep(.76, .84, q.y)) * smoothstep(.10, .16, q.x) * (1. - smoothstep(.84, .90, q.x));
    float ouro = smoothstep(.16, .5, c.r - c.b) * smoothstep(.55, .95, c.r + c.g * .4);
    c.rgb *= mix(1., mix(.40, 1.06, uAcende), dentro);
    float pisca = .86 + .14 * ruido(vec2(uTempo * 1.5, floor(q.x * 22.)));
    c.rgb += vec3(.52, .30, .07) * ouro * dentro * uAcende * pisca * c.a;
  }
  float aresta = max(texture(uTex, uv + uBorda).a, texture(uTex, uv + uBorda * .5).a);
  float luz = mix(sombras(vP), 1., 0.);
  float n = dot(normalize(vN), normalize(SOL));
  float claro = .80 + .235 * n;
  vec3 t = comSombra(c.rgb * claro, luz);
  vec3 papel = comSombra(vec3(.80, .665, .545) * (.86 + .12 * ruido(vP.xy * 700.)), mix(luz, 1., .35)) * aresta;
  float a = max(c.a, aresta);
  vec3 r = t + papel * (1. - c.a);
  r *= mix(vec3(1.), vec3(1.05, .93, .86), uNoite);
  cor = vec4(r, a) * uAlfa;
}`;

/** O céu é a folha grande do fundo: de um lado papel de algodão, do outro a pintura em relevo. */
export const CEU_FS = /* glsl */ `
${COMUM}
${SOMBRAS}
in vec2 vUv; in vec3 vP; in vec3 vN; out vec4 cor;
uniform sampler2D uTex, uMono;
uniform vec3 uOlho;
uniform vec2 uLado;   // largura e altura da folha
uniform vec2 uPasso;
uniform vec4 uClarao; // meio e raios da parte clara, em UV
uniform float uSol, uLuzBaixo;
void main() {
  vec3 n = normalize(vN);
  bool verso = dot(n, uOlho - vP) < 0.;
  vec2 m = vUv * uLado;
  if (verso) {
    // guarda do livro: algodão com um pesponto vinho e o monograma impresso de leve
    float fibra = ruido(m * vec2(260., 900.)) * .5 + ruido(m * vec2(1100., 420.)) * .5, mancha = ruido(m * 7.);
    float luz = .84 + .20 * dot(-n, normalize(SOL));
    vec3 c = vec3(.965, .925, .868) * (.955 + .055 * fibra + .03 * mancha);
    vec2 d = min(m, uLado - m);
    float beira = min(d.x, d.y);
    float linha = smoothstep(.0032, .0018, abs(beira - .047)) * step(.046, max(d.x, .046)) * step(.046, d.y + .0001);
    float corre = d.x < d.y ? m.y : m.x;
    linha *= smoothstep(.22, .30, abs(fract(corre * 34.) - .5) + .02) ;
    c = mix(c, vec3(.47, .17, .165), linha * .85);
    // a imagem é mais alta que larga
    vec2 g = (m - uLado * vec2(.5, .47)) / (min(uLado.x, uLado.y) * vec2(.30, .4116)) + .5;
    if (g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) c = mix(c, vec3(.66, .42, .36), texture(uMono, vec2(g.x, 1. - g.y)).a * .55);
    // a luz de dentro do livro atravessa o papel e vaza pela beirada
    float vaza = uLuzBaixo * (.30 + .70 * smoothstep(.16, 0., d.y)) ;
    c = c * luz + vec3(.42, .22, .07) * vaza * .55;
    cor = vec4(c, 1.);
    return;
  }
  float t1 = fract(uTempo * .035), t2 = fract(uTempo * .035 + .5);
  float nuvem = smoothstep(.0, .35, abs(vUv.x - .5)) * (1. - smoothstep(.74, .80, vUv.y));
  vec2 anda = vec2(.010, -.0015) * nuvem;
  vec3 c = mix(texture(uTex, vUv - anda * (t1 - .5)).rgb, texture(uTex, vUv - anda * (t2 - .5)).rgb, abs(t1 * 2. - 1.));
  float l0 = lum(c);
  vec2 g = clamp(vec2(l0 - lum(texture(uTex, vUv + vec2(uPasso.x, 0.)).rgb), l0 - lum(texture(uTex, vUv + vec2(0., uPasso.y)).rgb)) * 5., -1.2, 1.2);
  vec3 L = normalize(vec3(-.5 + .22 * sin(uTempo * .3), .5, .85));
  c *= 1. + (dot(normalize(vec3(g.x, -g.y, 1.)), L) - L.z) * .34;
  // o sol respira
  float sol = length((vUv - vec2(.5, .86)) * uLado) / uLado.y;
  c += vec3(1., .62, .26) * exp(-sol * 7.5) * uSol * (.32 + .05 * sin(uTempo * .8));
  float k = 1. - smoothstep(.2, 1., length((vUv - uClarao.xy) / uClarao.zw));
  c = mix(c, vec3(.975, .925, .855) * (.62 + l0 * .44), k * .62 * uSol);
  float luz = sombras(vP);
  c = comSombra(c * (.80 + .235 * dot(n, normalize(SOL))), luz);
  cor = vec4(c, 1.);
}`;

/** A página de baixo: areia, a passadeira e as sombras de tudo o que está em pé. */
export const CHAO_FS = /* glsl */ `
${COMUM}
${SOMBRAS}
in vec2 vUv; in vec3 vP; in vec3 vN; out vec4 cor;
uniform sampler2D uTex;
uniform vec4 uPagina;  // largura, profundidade, largura da imagem, comprimento da imagem
uniform float uCalor, uCoberta;
void main() {
  vec2 m = vUv * uPagina.xy;
  float x = (m.x - uPagina.x * .5) / uPagina.z, z = (m.y + .13) / uPagina.w;
  // a passadeira aparece uma vez só: dos lados a areia se repete espelhada
  float a = abs(x);
  if (a > .18) { float f = (a - .18) / .31; a = .18 + (1. - abs(mod(f, 2.) - 1.)) * .31; }
  // a emenda do comprimento cai debaixo dos pés dos dois
  z = (1. - abs(mod(z, 2.) - 1.)) * .92;
  vec3 c = texture(uTex, clamp(vec2(.5 + sign(x) * a, z), .002, .998)).rgb;
  // longe da passadeira, um segundo pedaço de areia entra em manchas e desfaz a repetição
  float outra = smoothstep(.42, .58, ruido(m * vec2(3.1, 4.3) + 7.)) * smoothstep(.20, .26, abs(x));
  vec2 o = vec2(.02 + abs(mod(m.x * .83 + .31, .56) - .28), .04 + (1. - abs(mod(m.y * 1.07 + .37, 2.) - 1.)) * .9);
  c = mix(c, texture(uTex, o).rgb, outra);
  float luz = sombras(vP);
  c = comSombra(c * .985, luz);
  // o calor do salão escorre pela areia
  float brasa = exp(-dot((vP - vec3(0., 0., -.36)).xz * vec2(1.7, 3.4), (vP - vec3(0., 0., -.36)).xz * vec2(1.7, 3.4)) * 2.2);
  c += vec3(.34, .16, .035) * brasa * uCalor;
  // com a folha do céu ainda por cima, a página está na penumbra e a luz sai lá do fundo
  c = mix(c, c * vec3(.62, .40, .30) + vec3(.42, .20, .05) * smoothstep(1., .1, vUv.y), uCoberta);
  vec2 d = min(m, uPagina.xy - m);
  c *= .80 + .20 * smoothstep(0., .035, min(d.x, d.y));
  cor = vec4(c, 1.);
}`;

/** Face reta qualquer: canto, um lado e outro lado. */
export const FACE_VS = /* glsl */ `
in vec2 aUv;
uniform mat4 uVP;
uniform vec3 uO, uU, uV;
out vec2 vUv; out vec3 vP;
void main() { vUv = aUv; vP = uO + uU * aUv.x + uV * aUv.y; gl_Position = uVP * vec4(vP, 1.); }`;

/** Mesa de linho com a sombra do livro. */
export const MESA_FS = /* glsl */ `
${COMUM}
in vec2 vUv; in vec3 vP; out vec4 cor;
uniform sampler2D uTex;
uniform vec4 uLivro;  // meio do livro (x, z) e metade dos lados
uniform vec4 uCapa;   // altura do miolo, ângulo da capa, onde fica a dobra (x), altura da dobra
uniform vec2 uLuz;
const vec3 LONGE = vec3(.44, .335, .275);
float caixa(vec2 q, vec2 meia, float m) {
  vec2 a = smoothstep(-m, m, q + meia) * smoothstep(-m, m, meia - q);
  return a.x * a.y;
}
void main() {
  vec3 c = texture(uTex, vP.xz * 2.1).rgb * vec3(1.03, .965, .885);
  // luz rasante: cada fio do linho tem um lado claro
  vec3 L = normalize(vec3(-.62 + uLuz.x * .25, .52, -.42 + uLuz.y * .2));
  vec2 e = vec2(.0016, 0.);
  float l0 = lum(c), gx = l0 - lum(texture(uTex, vP.xz * 2.1 + e.xy * 2.).rgb), gz = l0 - lum(texture(uTex, vP.xz * 2.1 + e.yx * 2.).rgb);
  c *= 1. + (gx * L.x + gz * L.z) * -1.5;
  float s = 0.;
  // três alturas do miolo, da sombra dura junto do livro até a macia mais longe
  for (int i = 0; i < 4; i++) {
    float h = uCapa.x * (.12 + float(i) * .30);
    vec2 q = vP.xz + L.xz / L.y * h * 1.15 - uLivro.xy;
    s = max(s, caixa(q, uLivro.zw, .006 + h * .55) * (.80 - float(i) * .10));
  }
  // a capa no ar: a sombra dela corre pela mesa e assenta com ela
  if (uCapa.y > .02) {
    vec3 n = vec3(-sin(uCapa.y), cos(uCapa.y), 0.), d = vec3(cos(uCapa.y), sin(uCapa.y), 0.);
    vec3 b = vP - vec3(uCapa.z, uCapa.w, uLivro.y);
    float den = dot(L, n);
    if (abs(den) > .03) {
      float anda = -dot(b, n) / den;
      if (anda > 0.) { vec3 q = b + L * anda; s = max(s, caixa(vec2(dot(q, d) - uLivro.z, q.z), uLivro.zw, .008 + anda * .16) * mix(.62, .26, clamp(anda, 0., 1.))); }
    }
  }
  float vinheta = length((vP.xz - uLivro.xy + vec2(.12, .10)) / (uLivro.zw * 2.9));
  c *= mix(1.03, .66, smoothstep(.25, 1.35, vinheta));
  c = c * mix(vec3(1.), vec3(.32, .175, .165), s);
  // o fim da mesa se perde no escuro quente da sala
  c = mix(c, LONGE, smoothstep(.9, 3.6, uLivro.y - uLivro.w - vP.z + abs(vP.x) * .4));
  cor = vec4(c, 1.);
}`;

/** Capa, miolo e verso do livro. */
export const LIVRO_FS = /* glsl */ `
${COMUM}
in vec2 vUv; in vec3 vP; out vec4 cor;
uniform sampler2D uTex, uFio;
uniform int uMat;       // 0 capa, 1 linho vinho, 2 folhas do miolo, 3 verso de papel
uniform vec3 uN, uOlho;
uniform vec2 uLado;     // tamanho da face, no mundo
uniform vec2 uLuz;
uniform vec4 uArea;     // onde o bordado dourado fica na capa, em UV
uniform float uFolhas, uNitido;
void main() {
  vec3 n = normalize(uN), V = normalize(uOlho - vP);
  vec3 L = normalize(vec3(-.55 + uLuz.x * .9, .95, -.35 + uLuz.y * .8));
  float d = max(dot(n, L), 0.);
  if (uMat == 2) {
    float f = vUv.y * uFolhas;
    float risco = ruido(vec2(floor(f) * 7.3, vUv.x * uLado.x * 9.)) * .6 + h21(vec2(floor(f), 3.)) * .4;
    vec3 c = mix(vec3(.90, .72, .56), vec3(1.06, .97, .86), .30 + risco * .70) * mix(.72, 1., smoothstep(.02, .40, abs(fract(f) - .5) * 2.));
    cor = vec4(c * (.70 + .42 * d) * mix(.62, 1., smoothstep(0., .35, 1. - vUv.y)), 1.);
    return;
  }
  if (uMat == 3) {
    vec2 m = vUv * uLado, b = min(m, uLado - m);
    float borda = min(b.x, b.y);
    float fibra = ruido(m * vec2(260., 900.)) * .5 + ruido(m * vec2(1100., 420.)) * .5;
    vec3 papel = vec3(.955, .912, .852) * (.95 + .06 * fibra);
    vec3 pano = texture(uTex, m * 1.3).rgb;
    // o linho da capa dobra para dentro e a guarda de papel é colada por cima
    float dentro = smoothstep(.0290, .0305, borda);
    vec3 c = mix(pano * mix(1., .55, smoothstep(.022, .030, borda)), papel, dentro);
    float linha = smoothstep(.0030, .0016, abs(borda - .060)) * step(.0599, min(b.x, b.y) + .003);
    linha *= smoothstep(.22, .30, abs(fract((b.x < b.y ? m.y : m.x) * 34.) - .5) + .02);
    c = mix(c, vec3(.47, .17, .165), linha * .8);
    // perto da lombada o papel recebe menos luz
    c *= mix(.80, 1.03, smoothstep(0., .16, vUv.x));
    cor = vec4(c * mix(vec3(.90, .80, .71), vec3(1.05), smoothstep(-.2, .8, dot(n, L))), 1.);
    return;
  }
  vec3 c = texture(uTex, uMat == 0 ? vUv : vUv * uLado * 1.3).rgb;
  float brilho = 0.;
  if (uMat == 0) {
    float l0 = lum(c), e = 1.2 / float(textureSize(uTex, 0).x);
    vec2 g = vec2(l0 - lum(texture(uTex, vUv + vec2(e, 0.)).rgb), l0 - lum(texture(uTex, vUv + vec2(0., e)).rgb)) * 2.6;
    // o bordado da pintura também responde à luz
    vec3 nn = normalize(vec3(g.x, 1., g.y));
    float claro = smoothstep(.22, .75, l0);
    c *= .80 + .46 * max(dot(nn, L), 0.);
    c += vec3(1., .88, .72) * pow(max(dot(nn, normalize(L + V)), 0.), 34.) * (.05 + .26 * claro);
    vec2 uv = (vUv - uArea.xy) / uArea.zw;
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
      vec2 px = uNitido / vec2(textureSize(uFio, 0));
      float a = texture(uFio, uv).a;
      float gx = textureLod(uFio, uv - vec2(px.x, 0.) * 1.6, 1.2).a - textureLod(uFio, uv + vec2(px.x, 0.) * 1.6, 1.2).a;
      float gy = textureLod(uFio, uv - vec2(0., px.y) * 1.6, 1.2).a - textureLod(uFio, uv + vec2(0., px.y) * 1.6, 1.2).a;
      // ponto cheio: o fio atravessa a letra em diagonal
      vec2 m = vUv * uLado;
      float ponto = sin((m.x * .62 + m.y) * 760.);
      vec3 no = normalize(vec3(-gx * 1.5 + ponto * .20, 1., -gy * 1.5 + ponto * .26));
      vec3 H = normalize(L + V);
      float dif = max(dot(no, L), 0.), nh = max(dot(no, H), 0.);
      vec3 ouro = mix(vec3(.42, .22, .075), vec3(.90, .655, .31), smoothstep(.15, .95, dif)) * (1. + ponto * .10);
      // a faixa de luz que passeia pela capa
      float faixa = exp(-pow((m.x - uLado.x * .5) * .8 + (m.y - uLado.y * .5) * .55 - uLuz.x * .55 - uLuz.y * .25, 2.) * 26.);
      ouro += vec3(1., .84, .52) * (pow(nh, 14.) * .42 + pow(nh, 70.) * .9) * (.35 + .95 * faixa);
      float so = textureLod(uFio, uv - vec2(1.4, 2.6) * px * 1.5, 2.4).a;
      c *= 1. - so * .55 * (1. - a);
      c = mix(c, ouro, a);
    }
    // a canaleta da lombada e a beirada
    float beira = min(min(vUv.x * uLado.x, (1. - vUv.x) * uLado.x), min(vUv.y * uLado.y, (1. - vUv.y) * uLado.y));
    c *= mix(.62, 1., smoothstep(0., .010, beira));
  } else c *= .55 + .62 * d;
  vec2 longe = (vUv - vec2(.36 + uLuz.x * .16, .30 + uLuz.y * .14)) * vec2(1., .9);
  c *= uMat == 0 ? mix(1.22, .66, smoothstep(.05, .95, length(longe))) : 1.;
  cor = vec4(c, 1.);
}`;

/** Uma luz macia solta no ar. */
export const LUZ_VS = /* glsl */ `
in vec2 aUv;
uniform mat4 uVP;
uniform vec4 uPonto; // lugar no mundo e raio
out vec2 vUv;
void main() { vUv = aUv * 2. - 1.; gl_Position = uVP * vec4(uPonto.xyz + vec3(vUv.x, -vUv.y, 0.) * uPonto.w, 1.); }`;
export const LUZ_FS = /* glsl */ `
in vec2 vUv; out vec4 cor;
uniform vec4 uCor;
void main() { float r = length(vUv), a = max(0., 1. - r); cor = vec4(uCor.rgb * (a * a * .75 + pow(a, 7.) * 1.4) * uCor.a, 0.); }`;

/** Pétalas: caem girando, uma por cópia, com a conta toda feita na placa de vídeo. */
export const PETALA_VS = /* glsl */ `
${COMUM}
in vec2 aUv;
uniform mat4 uVP;
uniform float uDesde;   // segundos desde que começaram a cair
uniform float uGrupo;   // 0 atrás das cadeiras, 1 na frente de tudo
uniform vec4 uCampo;    // meia largura, altura, de onde e até onde em z
uniform float uSempre;  // quantas continuam caindo depois da chuva
uniform float uTamanho;
out vec2 vUv; out vec3 vCor; out float vLuz; out float vA;
void main() {
  float i = float(gl_InstanceID) * 2. + uGrupo, a = h21(vec2(i, 1.7)), b = h21(vec2(i, 5.1)), c = h21(vec2(i, 9.3)), d = h21(vec2(i, 13.9));
  float dura = mix(4.6, 7.4, a), t = uDesde - b * 1.5, volta = floor(t / dura), f = fract(t / dura);
  bool cai = t > 0. && (volta < 1. || i < uSempre * 2.);
  if (volta > 0.) { a = fract(a + volta * .37); c = fract(c + volta * .61); }
  float y = mix(uCampo.y, -.05, f);
  // na frente deles as pétalas caem mais pelos lados, para não passar no rosto
  float lado = c * 2. - 1.;
  if (uGrupo > .5) lado = sign(lado) * mix(.44, 1., abs(lado));
  float x = lado * uCampo.x + sin(f * 9. + d * 6.28) * .035 + (f - .5) * .05;
  float z = mix(uCampo.z, uCampo.w, d);
  float g1 = f * mix(9., 17., d) + b * 6.28, g2 = f * mix(6., 13., b) + a * 6.28;
  vec2 q = (aUv - .5) * uTamanho * mix(.7, 1.25, a);
  // a pétala é uma concha: as pontas ficam mais altas que o meio
  vec3 p = vec3(q, dot(q, q) * 9. / max(uTamanho, .001) * .5);
  p = vec3(p.x * cos(g1) - p.y * sin(g1), p.x * sin(g1) + p.y * cos(g1), p.z);
  // balança como folha seca, sem nunca ficar de perfil: de lado ela viraria um risco
  float tomba = 1.02 * sin(g2), vira = .85 * sin(g2 * .63 + g1);
  p = vec3(p.x, p.y * cos(tomba) - p.z * sin(tomba), p.y * sin(tomba) + p.z * cos(tomba));
  p = vec3(p.x * cos(vira) + p.z * sin(vira), p.y, p.z * cos(vira) - p.x * sin(vira));
  vLuz = .80 + .26 * cos(tomba + vira * .5);
  vUv = aUv * 2. - 1.;
  vCor = b < .46 ? vec3(.50, .115, .135) : b < .78 ? vec3(.78, .46, .43) : vec3(.97, .90, .81);
  vA = cai ? smoothstep(0., .06, f) * (1. - smoothstep(.93, 1., f)) : 0.;
  gl_Position = uVP * vec4(vec3(x, y, z) + (cai ? p : vec3(0.)), 1.);
}`;
export const PETALA_FS = /* glsl */ `
in vec2 vUv; in vec3 vCor; in float vLuz; in float vA; out vec4 cor;
void main() {
  // gota larga com um recorte na ponta
  vec2 p = vUv; float larga = mix(.42, .86, smoothstep(-.95, .45, p.y));
  float r = length(vec2(p.x / larga, p.y * .98)) + .16 * smoothstep(.25, 0., abs(p.x)) * smoothstep(.5, 1., p.y);
  float a = smoothstep(.98, .86, r) * vA;
  float veia = .5 + .5 * sin(p.x * 21. + p.y * 3.);
  vec3 c = vCor * vLuz * (.80 + .26 * smoothstep(-1., .8, p.y)) * (.96 + .05 * veia) + vec3(.16, .10, .05) * smoothstep(.72, .93, r);
  cor = vec4(c * a, a);
}`;

/** Os nomes escritos no céu, à tinta: molhada na ponta da pena, depois seca. */
export const NOMES_FS = /* glsl */ `
${COMUM}
in vec2 vUv; in vec3 vP; out vec4 cor;
uniform sampler2D uTex, uQuando;
uniform vec2 uCaixa; // tamanho em pontos da tela
uniform float uProg, uPonto;
const float PONTA = .016;
float al(vec2 d, float lod) { return textureLod(uTex, vUv + d / uCaixa, lod).a; }
float escrito(vec2 uv, float p) { return 1. - smoothstep(p - PONTA, p, texture(uQuando, uv).r); }
void main() {
  float p = uProg * (1. + PONTA), e = uPonto;
  float m = texture(uTex, vUv).a, a = m * escrito(vUv, p);
  float quando = texture(uQuando, vUv).r;
  // a tinta acabou de sair: fica alta e brilha
  float molhada = smoothstep(.12, .0, p - quando) * step(uProg, .999);
  vec2 g = vec2(al(-vec2(1.2, 0.) * e, 1.4) - al(vec2(1.2, 0.) * e, 1.4), al(-vec2(0., 1.2) * e, 1.4) - al(vec2(0., 1.2) * e, 1.4));
  vec3 n = normalize(vec3(g * 2.4, 1.)), L = normalize(vec3(-.5, -.6, .62));
  float dif = max(dot(n, L), 0.), nh = max(dot(n, normalize(L + vec3(0., 0., 1.))), 0.);
  // a tinta junta na beirada do traço
  float miolo = smoothstep(.35, 1., al(vec2(0.), 2.4));
  vec3 c = mix(vec3(.265, .050, .062), vec3(.400, .105, .115), miolo) * (.70 + .50 * dif);
  c += vec3(1., .80, .70) * (pow(nh, 26.) * (.16 + .75 * molhada));
  float so = al(-vec2(.9, 1.7) * e, 2.) * escrito(vUv - vec2(.9, 1.7) * e / uCaixa, p) * .30 * (1. - a);
  cor = vec4(c * a + vec3(.45, .22, .17) * so, a + so);
}`;
