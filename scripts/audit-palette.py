"""Auditoría de color de las capturas de referencia del mapa (fase 0 del mapa 3D).

Uso:  python -I scripts/audit-palette.py docs/referencias
Imprime, por captura, (1) la paleta dominante (cuantización median-cut, 18 colores, con % de
píxeles) y (2) la mediana de color de zonas muestreadas a mano (rectángulos de 7×7 px) cuya
semántica está anotada abajo. Los resultados se copian a docs/paleta-mapa.md.
Solo lee las imágenes: no escribe nada.
"""
import sys
from pathlib import Path
from statistics import median

from PIL import Image

# (archivo, etiqueta, x, y): centro de una zona de 7×7 px
SAMPLES = [
    ("05-mapa-vista-general.png", "agua profunda (este)", 660, 300),
    ("05-mapa-vista-general.png", "agua profunda (sureste)", 600, 560),
    ("05-mapa-vista-general.png", "agua somera (bahía oeste)", 40, 150),
    ("05-mapa-vista-general.png", "agua somera (canal muelles)", 205, 160),
    ("05-mapa-vista-general.png", "tierra / acera", 470, 210),
    ("05-mapa-vista-general.png", "calle", 250, 420),
    ("05-mapa-vista-general.png", "autovía (relleno)", 355, 100),
    ("05-mapa-vista-general.png", "parque", 560, 40),
    ("05-mapa-vista-general.png", "techo edificio", 448, 167),
    ("05-mapa-vista-general.png", "círculo destino (exterior)", 250, 400),
    ("05-mapa-vista-general.png", "círculo destino (interior)", 320, 405),
    ("05-mapa-vista-general.png", "ruta cian", 358, 215),
    ("05-mapa-vista-general.png", "pin misión rosa", 280, 296),
    ("06-mapa-zoom-medio.png", "calle", 150, 365),
    ("06-mapa-zoom-medio.png", "calle (vertical)", 400, 470),
    ("06-mapa-zoom-medio.png", "manzana", 280, 470),
    ("06-mapa-zoom-medio.png", "manzana 2", 180, 250),
    ("06-mapa-zoom-medio.png", "techo edificio", 465, 225),
    ("06-mapa-zoom-medio.png", "techo edificio 2", 155, 450),
    ("06-mapa-zoom-medio.png", "lateral edificio", 455, 252),
    ("06-mapa-zoom-medio.png", "autovía (relleno)", 760, 520),
    ("06-mapa-zoom-medio.png", "autovía (marca)", 790, 480),
    ("06-mapa-zoom-medio.png", "autovía (borde)", 735, 560),
    ("06-mapa-zoom-medio.png", "agua somera", 90, 150),
    ("06-mapa-zoom-medio.png", "tooltip fondo", 780, 340),
    ("06-mapa-zoom-medio.png", "barra superior", 900, 25),
    ("06-mapa-zoom-medio.png", "raíl izquierdo", 33, 240),
    ("06-mapa-zoom-medio.png", "pestaña activa (texto)", 545, 31),
    ("06-mapa-zoom-medio.png", "rombo novedad", 47, 170),
    ("06-mapa-zoom-medio.png", "pin blanco", 371, 153),
    ("07-mapa-zoom-cercano.png", "techo grande (centro comercial)", 300, 220),
    ("07-mapa-zoom-cercano.png", "lateral grande", 350, 400),
    ("07-mapa-zoom-cercano.png", "agua profunda (oeste)", 40, 150),
    ("07-mapa-zoom-cercano.png", "agua somera (orilla)", 110, 520),
    ("07-mapa-zoom-cercano.png", "círculo destino", 520, 420),
    ("07-mapa-zoom-cercano.png", "calle", 700, 455),
    ("07-mapa-zoom-cercano.png", "manzana", 220, 520),
    ("07-mapa-zoom-cercano.png", "tejado casa", 1000, 90),
    ("07-mapa-zoom-cercano.png", "edificio industrial (techo)", 985, 470),
]


def hexcolor(rgb):
    return "#{:02x}{:02x}{:02x}".format(*rgb)


def patch_median(img, x, y, r=3):
    px = [img.getpixel((i, j)) for i in range(x - r, x + r + 1) for j in range(y - r, y + r + 1)]
    return tuple(int(median(c[k] for c in px)) for k in range(3))


def main(folder):
    folder = Path(folder)
    names = sorted({s[0] for s in SAMPLES})
    for name in names:
        img = Image.open(folder / name).convert("RGB")
        w, h = img.size
        print(f"\n## {name} ({w}x{h})")
        q = img.quantize(colors=18, method=Image.Quantize.MEDIANCUT)
        pal = q.getpalette()
        counts = sorted(q.getcolors(), reverse=True)
        total = w * h
        print("paleta dominante:")
        for count, idx in counts:
            rgb = tuple(pal[idx * 3 : idx * 3 + 3])
            print(f"  {hexcolor(rgb)}  {count / total * 100:5.1f} %")
        print("muestras:")
        for file, label, x, y in SAMPLES:
            if file == name:
                print(f"  {label:34s} ({x:4d},{y:4d})  {hexcolor(patch_median(img, x, y))}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "docs/referencias")
