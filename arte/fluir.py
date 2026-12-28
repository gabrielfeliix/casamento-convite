# Junta as folhas de desenhos-chave e de intermediários numa animação fluida: iguala tamanho e cor, assenta no chão,
# e completa os quadros que faltam seguindo o movimento de cada pedaço do desenho (fluxo óptico nos dois sentidos).
import cv2, numpy as np
from PIL import Image

def ler(arq): return np.array(Image.open(arq).convert('RGBA'))
def separar(img, col, lin):
    """Cada desenho inteiro, mesmo quando passa um pouco da casa: a peça vai para a casa onde está o seu centro."""
    a = (img[..., 3] > 28).astype(np.uint8); h, w = a.shape
    n, rot, est, cen = cv2.connectedComponentsWithStats(a, connectivity=8); casas = [[] for _ in range(col * lin)]
    for k in range(1, n):
        if est[k, 4] >= 60: casas[min(lin - 1, int(cen[k][1] * lin / h)) * col + min(col - 1, int(cen[k][0] * col / w))].append(k)
    r = []
    for c in casas:
        q = img.copy(); q[cv2.dilate(np.isin(rot, c).astype(np.uint8), np.ones((5, 5), np.uint8)) == 0] = 0; r.append(q)
    return r
def caixa(q):
    ys, xs = np.where(q[..., 3] > 28); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def pre(q): f = q.astype(np.float32); f[..., :3] *= f[..., 3:4] / 255; return f
def cinza(f, fundo=150.0):
    c = f[..., :3] + fundo * (1 - f[..., 3:4] / 255); return cv2.cvtColor(np.clip(c, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)

_sift = cv2.SIFT_create(1500)
def parecido(a, b, faixa=(0, 1)):
    """Escala e deslocamento que levam b para cima de a, pelos detalhes desenhados na faixa pedida. None quando não há certeza."""
    def pontos(f):
        x0, y0, x1, y1 = caixa(f); m = np.zeros(f.shape[:2], np.uint8); m[int(y0 + (y1 - y0) * faixa[0]):int(y0 + (y1 - y0) * faixa[1])] = 255; m[f[..., 3] < 200] = 0
        return _sift.detectAndCompute(cinza(f), m)
    ka, da = pontos(a); kb, db = pontos(b)
    if da is None or db is None or len(ka) < 12 or len(kb) < 12: return None
    bons = [m for m, n in (p for p in cv2.BFMatcher().knnMatch(db, da, k=2) if len(p) == 2) if m.distance < 0.78 * n.distance]
    if len(bons) < 10: return None
    M, dentro = cv2.estimateAffinePartial2D(np.float32([kb[m.queryIdx].pt for m in bons]), np.float32([ka[m.trainIdx].pt for m in bons]), ransacReprojThreshold=3.5)
    if M is None or dentro.sum() < 9: return None
    return float(np.hypot(M[0, 0], M[1, 0])), M, int(dentro.sum())
def mover(f, k, dx, dy, tam): return np.clip(cv2.warpAffine(f, np.float32([[k, 0, dx], [0, k, dy]]), tam, flags=cv2.INTER_CUBIC), 0, 255)

_dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); _dis.setFinestScale(0); _dis.setPatchSize(12); _dis.setPatchStride(4); _dis.setVariationalRefinementIterations(8); _dis.setVariationalRefinementAlpha(28)
def fluxo(a, b): return _dis.calc(cinza(a), cinza(b), None)
def puxar(f, fx):
    h, w = fx.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); return cv2.remap(f, x + fx[..., 0], y + fx[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
def entre(a, b, t, ab=None, ba=None):
    """O quadro no tempo t entre a e b. Onde os dois lados discordam, vale o mais perto no tempo, sem fantasma."""
    ab = fluxo(a, b) if ab is None else ab; ba = fluxo(b, a) if ba is None else ba
    ta = -(1 - t) * t * ab + t * t * ba; tb = (1 - t) ** 2 * ab - t * (1 - t) * ba
    A, B = np.clip(puxar(a, ta), 0, 255), np.clip(puxar(b, tb), 0, 255)
    dif = cv2.GaussianBlur(np.abs(A - B).mean(2), (0, 0), 3); p = 1 / (1 + np.exp(np.clip(dif - 14, -40, 40) / 4))  # 1 onde combinam
    w = p * t + (1 - p) * (1.0 if t > 0.5 else 0.0); return A * (1 - w[..., None]) + B * w[..., None]
