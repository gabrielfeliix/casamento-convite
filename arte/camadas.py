# As camadas do livro pop-up no tamanho de uso. Guarda a caixa de cada recorte em camadas.json.
import os, json
from PIL import Image
aqui = os.path.dirname(os.path.abspath(__file__)); saida = os.path.join(aqui, '..', 'public', 'arte', 'livro'); medidas = {}
for nome, corta, larg in [('ceu', 0, 1024), ('ceularga', 0, 1536), ('mar', 1, 1536), ('restaurante', 1, 1536), ('arco', 1, 1024), ('corredor', 1, 1536), ('frente', 1, 1536), ('chao', 0, 1024), ('capa', 0, 1024), ('capalarga', 0, 1536)]:
    i = Image.open(os.path.join(aqui, 'bruto', nome + '.png')); i = i.convert('RGBA' if corta else 'RGB'); c = i.getbbox() if corta else (0, 0, *i.size)
    if corta:
        a = i.getchannel('A').point(lambda v: 255 if v > 12 else 0); c = a.getbbox(); i = i.crop(c)
    if i.width > larg: i = i.resize((larg, round(i.height * larg / i.width)), Image.LANCZOS)
    i.save(os.path.join(saida, nome + '.webp'), quality=82, method=6); p = i.copy(); p.thumbnail((900, 1000), Image.LANCZOS); p.save(os.path.join(saida, nome + '-m.webp'), quality=78, method=6)
    medidas[nome] = {'l': i.width, 'a': i.height}; print(nome, i.size, os.path.getsize(os.path.join(saida, nome + '.webp')) // 1024, os.path.getsize(os.path.join(saida, nome + '-m.webp')) // 1024, 'KB')
json.dump(medidas, open(os.path.join(aqui, '..', 'src', 'camadas.json'), 'w'), indent=1)
