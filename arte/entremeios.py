# Prepara as folhas para pedir os desenhos intermediários e lê o que voltou.
# uso: python arte/entremeios.py <pasta arte do site> <1|2|final> [cenas...]
#   1: monta os pares de poses e o lote da primeira rodada   2: o meio dos meios   final: tiras prontas para o site
import sys, os, re, json
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fluir import *
cv2.setNumThreads(2)
base, etapa = sys.argv[1].rstrip('/\\') + '/', sys.argv[2]; conf = json.load(open(base + 'cenas.json', encoding='utf8')); so = sys.argv[3:] or list(conf)
IVORY = np.array([243, 233, 222], np.float32)
PASSO = "The man keeps exactly the head of the two images: adult, compact, never a round balloon. IMAGE 1 and IMAGE 2 are two sprite sheets of the same cartoon, with the same grid of {c} columns by {l} rows. Cell by cell, IMAGE 2 shows the same two characters a moment AFTER IMAGE 1. You are the in-between animator of a classic hand drawn film. Draw a third sheet with the same grid: each cell is the exact HALFWAY drawing between the same cell of IMAGE 1 and of IMAGE 2. Every limb, hand, foot, head, eyelid, prop, fold of cloth and lock of hair sits midway along the natural arc of the movement between its two positions; whatever does not change between the two images stays exactly where it is. Hands that travel have a clear single position, never doubled, never blurred, never transparent. Each person has exactly two arms and two legs. {extra}Both characters keep exactly the same size, faces, hair, glasses, clothes, colours, line and grain, and the same place inside the cell, same baseline. Wide empty margins, nothing touches a neighbouring cell. No grid lines, no ground, no cast shadow, no motion lines, no text. "

def tela(c): return (768, 512) if c['grade'] == [2, 2] else (512, 512)
def chaves(nome, c):
    """As poses no quadro delas, assentadas no chão e com a parte que não anda sempre no mesmo lugar."""
    img = ler(base + f'bruto/nova-{nome}.png'); col, lin = c.get('folha', c['grade']); qs = [pre(q) for q in separar(img, col, lin)]; H, W = img.shape[:2]; cx = [caixa(q) for q in qs]; voa = c.get('voa', [])
    L, A = tela(c); itens = []
    for i, q in enumerate(qs):
        x0, y0, x1, y1 = cx[i]; f0, f1 = c.get('prende', [0.86, 1]); al = q[int(y0 + (y1 - y0) * f0):int(y0 + (y1 - y0) * f1), :, 3]
        meio = (al.sum(0) * np.arange(W)).sum() / al.sum() if c.get('eixo', 'peso') == 'peso' else (np.where(al.sum(0) > 0)[0].min() + np.where(al.sum(0) > 0)[0].max()) / 2
        baixo = np.median([cx[k][3] for k in range(i // col * col, i // col * col + col) if k not in voa]) if i in voa else y1; itens.append([q, meio, baixo, x0, y0, x1, y1])
    if c.get('fino'):  # encaixa a parte parada de cada pose na da primeira
        for p in itens[1:]:
            r = parecido(itens[0][0], p[0], (1 - c['fino'][1], 1 - c['fino'][0]))
            if r and abs(r[0] - 1) < .05:
                M = r[1]; y = p[2] - 40; novo = M[0, 0] * p[1] + M[0, 1] * y + M[0, 2]
                if abs(itens[0][1] - novo) < 45: p[1] += itens[0][1] - novo
    esq = max(p[1] - p[3] for p in itens); dir_ = max(p[5] - p[1] for p in itens); cima = max(p[2] - p[4] for p in itens); k = min(1, (L - 24) / (esq + dir_), (A - 26) / cima); ox = (L - (esq + dir_) * k) / 2 + esq * k
    return [mover(p[0], k, ox - p[1] * k, A - 14 - p[2] * k, (L, A)) for p in itens]
def folha(qs, c, arq):
    L, A = tela(c); col, lin = c['grade']; f = np.zeros((A * lin, L * col, 4), np.float32)
    for i, q in enumerate(qs): y, x = i // col * A, i % col * L; f[y:y + A, x:x + L] = q
    Image.fromarray(np.clip(f[..., :3] + IVORY * (1 - f[..., 3:4] / 255), 0, 255).astype(np.uint8)).save(arq, quality=95)
def voltou(arq, As, Bs, c):
    """Os desenhos que voltaram, no tamanho, no lugar e na cor dos vizinhos."""
    img = ler(arq); L, A = tela(c); col, lin = c['grade']; H, W = img.shape[:2]
    if (W, H) != (L * col, A * lin): img = np.array(Image.fromarray(img).resize((L * col, A * lin), Image.LANCZOS))
    r = []; avisos = []
    for i, q in enumerate(separar(img, col, lin)[:len(As)]):
        y, x = i // col * A, i % col * L; m = 60; g = np.zeros((A + 2 * m, L + 2 * m, 4), np.float32); y0, x0 = max(0, y - m), max(0, x - m); r0 = pre(q)[y0:y + A + m, x0:x + L + m]; g[y0 - y + m:y0 - y + m + r0.shape[0], x0 - x + m:x0 - x + m + r0.shape[1]] = r0
        if (g[..., 3] > 28).sum() < 2000: avisos.append(f'{i} vazio'); r.append(None); continue
        ps = [parecido(np.pad(v, ((m, m), (m, m), (0, 0))), g) for v in (As[i], Bs[i])]; ps = [p for p in ps if p and p[2] >= 14 and .9 < p[0] < 1.1]
        k = float(np.mean([p[0] for p in ps])) if ps else 1.0; cx, cy = L / 2 + m, A * .55 + m; dx = dy = 0.0
        if ps:
            dx = float(np.mean([p[1][0, 0] * cx + p[1][0, 1] * cy + p[1][0, 2] - k * cx for p in ps])); dy = float(np.mean([p[1][1, 0] * cx + p[1][1, 1] * cy + p[1][1, 2] - k * cy for p in ps]))
            if abs(dx - (1 - k) * cx) > 30 or abs(dy - (1 - k) * cy) > 30: avisos.append(f'{i} longe {dx - (1 - k) * cx:.0f},{dy - (1 - k) * cy:.0f}'); dx, dy = (1 - k) * cx, (1 - k) * cy
        else: avisos.append(f'{i} sem par')
        g = mover(g, k, dx, dy, (L + 2 * m, A + 2 * m))[m:m + A, m:m + L]
        # quem tem os pés no chão fica no chão
        ca, cb, cg = caixa(As[i]), caixa(Bs[i]), caixa(g); alvo = (ca[3] + cb[3]) / 2
        if abs(cg[3] - alvo) < 14: g = mover(g, 1, 0, alvo - cg[3], (L, A))
        ref = [v[..., :3][v[..., 3] > 250].mean(0) for v in (As[i], Bs[i])]; cor = g[..., :3][g[..., 3] > 250].mean(0); g[..., :3] = np.clip(g[..., :3] * np.clip((ref[0] + ref[1]) / 2 / cor, .93, 1.07), 0, g[..., 3:4]); r.append(g)
    return r, avisos
def guardar(nome, d): os.makedirs(base + 'bruto/fluir', exist_ok=True); np.savez(base + f'bruto/fluir/{nome}.npz', **{k: np.clip(v, 0, 255).astype(np.uint8) for k, v in d.items()})
def abrir(nome): z = np.load(base + f'bruto/fluir/{nome}.npz'); return {k: z[k].astype(np.float32) for k in z.files}

def rodada1(nome):
    c = conf[nome]; K = chaves(nome, c); d = {f'k{i}': q for i, q in enumerate(K)}; guardar(nome + '-0', d); P = c['pares']; os.makedirs(base + 'refs/ent', exist_ok=True)
    for z, w in ((0, 'a'), (1, 'b')): folha([K[p[z]] for p in P], c, base + f'refs/ent/{nome}-1{w}.jpg')
    return [(nome, '1', c.get('dica', ''))]
def geral(c):
    """Da dica, só o que vale para a cena inteira: o meio de cada casa já foi desenhado."""
    return ' '.join(f for f in re.split(r'(?<=\.) +', c.get('dica', '')) if not re.search(r'cell \d', f))
def rodada2(nome):
    c = conf[nome]; d = abrir(nome + '-0'); P = c['pares']; A = [d[f'k{a}'] for a, b in P]; B = [d[f'k{b}'] for a, b in P]; M, av = voltou(base + f'bruto/ent-{nome}-1.png', A, B, c)
    if av: print(nome, 'rodada 1', av)
    M = [m if m is not None else a for m, a in zip(M, A)]; guardar(nome + '-1', {f'm{i}': m for i, m in enumerate(M)})
    for t, (x, y) in {'2': (A, M), '3': (M, B)}.items(): folha(x, c, base + f'refs/ent/{nome}-{t}a.jpg'); folha(y, c, base + f'refs/ent/{nome}-{t}b.jpg')
    return [(nome, t, 'The two images are already very close to each other, so the changes are small: respect them precisely. ' + geral(c)) for t in '23']
if __name__ == '__main__' and etapa in '12':
    with ProcessPoolExecutor(6) as ex: r = [x for l in ex.map(rodada1 if etapa == '1' else rodada2, so) for x in l]
    json.dump({"paleta": "Keep every colour of the attached images.", "estilos": {}, "pecas": [{"nome": f"ent-{n}-{t}", "tamanho": "landscape 1536x1024, 3:2", "transparente": True, "refs": [f"refs/ent/{n}-{t}a.jpg", f"refs/ent/{n}-{t}b.jpg"],
        "prompt": PASSO.format(c=conf[n]['grade'][0], l=conf[n]['grade'][1], extra=(x + ' ') if x else '')} for n, t, x in r]}, open(base + f'lote-ent-{etapa}.json', 'w', encoding='utf8'), indent=1)
    print('pronto', len(r))

# ---------- a montagem ----------
FUNDO = {'casamento-convite': 'noivos', 'casamento-save-the-date': 'casal'}
def discorda(a, b, ab, ba):
    """Quanto os dois lados brigam no meio do caminho: alto quer dizer que o fluxo não entendeu o movimento."""
    A, B = puxar(a, -.25 * ab + .25 * ba), puxar(b, .25 * ab - .25 * ba); d = cv2.GaussianBlur(np.abs(A - B).mean(2), (0, 0), 3); return float((d > 26).sum() / max(1, (a[..., 3] > 28).sum()))
def montar(nome):
    """Todos os quadros da cena, em ordem: pose, um quarto, meio, três quartos, e entre cada dois mais um pelo fluxo."""
    c = conf[nome]; K = abrir(nome + '-0'); M = abrir(nome + '-1'); P = c['pares']; A = [K[f'k{a}'] for a, b in P]; B = [K[f'k{b}'] for a, b in P]; m = [M[f'm{i}'] for i in range(len(P))]; av = []
    Q = {}
    for t, (x, y) in {'2': (A, m), '3': (m, B)}.items():
        arq = base + f'bruto/ent-{nome}-{t}.png'; Q[t], a = voltou(arq, x, y, c) if os.path.exists(arq) else ([entre(p, q, .5) for p, q in zip(x, y)], ['sem folha']); av += [t + ': ' + z for z in a]
        Q[t] = [q if q is not None else entre(p, r, .5) for q, p, r in zip(Q[t], x, y)]
    qs = []; ruins = []
    for i in range(len(P)):
        des = [A[i], Q['2'][i], m[i], Q['3'][i], B[i]]
        for z in range(4):
            qs.append(des[z])
            if c.get('dobra', True):
                ab, ba = fluxo(des[z], des[z + 1]), fluxo(des[z + 1], des[z]); d = discorda(des[z], des[z + 1], ab, ba)
                if d > .10: ruins.append(f'{i}.{z}={d:.2f}'); qs.append(des[z])
                else: qs.append(entre(des[z], des[z + 1], .5, ab, ba))
    passos = 8 if c.get('dobra', True) else 4; pose = {}
    for i, (a, b) in enumerate(P): pose.setdefault(a, i * passos)
    for a, b in P:
        if b not in pose: pose[b] = len(qs); qs.append(K[f'k{b}'])
    return qs, passos, [pose[i] for i in range(len(pose))], av, ruins
def final(nome):
    c = conf[nome]; qs, passos, pose, av, ruins = montar(nome); cs = [caixa(q) for q in qs]; x0, y0 = min(k[0] for k in cs) - 3, min(k[1] for k in cs) - 3; x1, y1 = max(k[2] for k in cs) + 3, max(k[3] for k in cs) + 3
    alto = c.get('alto', 440); k = alto / (y1 - y0); l = round((x1 - x0) * k); L, H = tela(c); d = np.load(base + f'bruto/fluir/{nome}-0.npz')['k0']; f0, f1 = c.get('prende', [.86, 1]); by = caixa(d)
    al = d[int(by[1] + (by[3] - by[1]) * f0):int(by[1] + (by[3] - by[1]) * f1), :, 3].astype(float); eixo = (al.sum(0) * np.arange(L)).sum() / al.sum() if c.get('eixo', 'peso') == 'peso' else (np.where(al.sum(0) > 0)[0].min() + np.where(al.sum(0) > 0)[0].max()) / 2
    n = len(qs); col = max(1, min(4096 // l, round((n * alto / l) ** .5))); lin = -(-n // col); folha_ = np.zeros((lin * alto, col * l, 4), np.uint8); dest = base + f'../public/arte/{FUNDO[os.path.basename(os.path.abspath(base + ".."))]}/'
    for i, q in enumerate(qs):
        p = cv2.resize(q[max(0, y0):y1, max(0, x0):x1], (l, alto), interpolation=cv2.INTER_AREA); a = p[..., 3:4]; rgb = np.where(a > 0, p[..., :3] * 255 / np.maximum(a, 1), 0); a = np.where(a < 9, 0, a)
        folha_[i // col * alto:(i // col + 1) * alto, i % col * l:(i % col + 1) * l] = np.clip(np.concatenate([np.where(a > 0, rgb, 0), a], 2), 0, 255)
    im = Image.fromarray(folha_); im.save(dest + nome + '.avif', quality=c.get('q', 50), speed=7); im.save(dest + nome + '.webp', quality=52, alpha_quality=70, method=3)
    return nome, dict(l=l, a=alto, x=round((eixo - x0) * k), y=round((H - 14 - y0) * k), n=n, col=col, passos=passos, pose=pose, pares=c['pares']), av, ruins, os.path.getsize(dest + nome + '.avif') // 1024, os.path.getsize(dest + nome + '.webp') // 1024
if __name__ == '__main__' and etapa == 'final':
    q = base + '../src/quadros.json'; med = json.load(open(q, encoding='utf8'))
    with ProcessPoolExecutor(6) as ex:
        for nome, m, av, ruins, ka, kw in ex.map(final, so): med[nome] = m; print(f'{nome}: {m["n"]} quadros {m["l"]}x{m["a"]}, {ka} KB avif, {kw} KB webp', av or '', 'sem dobra: ' + ' '.join(ruins) if ruins else '')
    open(q, 'w', encoding='utf8').write('{\n' + ',\n'.join(f' "{k}": {json.dumps(v)}' for k, v in med.items()) + '\n}\n')
