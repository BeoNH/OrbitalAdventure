import json, os, re, shutil
from PIL import Image

SRC = r"D:/BeoNH/NewGame/reference/orbitalAdventure"
PROJ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RES = os.path.join(PROJ, "assets", "resources")
TEX = os.path.join(RES, "textures")
for d in ("textures", "audio", "fonts"):
    os.makedirs(os.path.join(RES, d), exist_ok=True)

def sheet(n):
    return Image.open(f"{SRC}/images/shared-0-sheet{n}.png").convert("RGBA")

def crop(img, x, y, w, h, rot=False):
    if rot:
        c = img.crop((x, y, x + h, y + w))
        return c.rotate(90, expand=True)
    return img.crop((x, y, x + w, y + h))

def save(im, name):
    im.save(os.path.join(TEX, name + ".png"))
    print(name, im.size)

s0, s2, s3, s4 = sheet(0), sheet(2), sheet(3), sheet(4)
save(s0.crop((0, 0, 1500, 1062)), "galaxy")
save(crop(s3, 1, 1, 182, 144, True), "player")
for i, x in enumerate((147, 218, 289, 360)):
    save(crop(s3, x, 1, 162, 69, True), f"effect_player_{i}")
save(crop(s3, 431, 1, 66, 64, True), "enemy")
save(crop(s3, 449, 193, 60, 56, True), "effect_enemy")
for i, (x, y) in enumerate(((129, 257), (257, 257), (385, 257), (1, 385), (129, 385), (257, 385))):
    save(crop(s3, x, y, 100, 100), f"score_{i}")
save(crop(s2, 513, 1, 350, 350), "wall_0")
save(crop(s2, 513, 513, 350, 350), "wall_1")
save(crop(s2, 1, 60, 700, 368, True), "logo")
save(s4.crop((0, 0, 16, 16)), "particle")
save(Image.open(f"{SRC}/images/effectlose-sheet0.png").convert("RGBA"), "flash")

for f in os.listdir(f"{SRC}/media"):
    if f.endswith(".ogg"):
        shutil.copy(f"{SRC}/media/{f}", os.path.join(RES, "audio", f))

CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,;:?!-_~#\"'&()[]|`\\/@\u00b0+=*$\u00a3\u20ac<>%"
CELL_W, CELL_H, SHEET = 93, 98, 1024
PER_ROW = SHEET // CELL_W
ev = open(os.path.join(PROJ, "docs", "SOURCE_EVENTS.txt"), encoding="utf-8").read().split("\n")[77]
lit = re.search(r'JSONLoad\(\("(.*)"\)\)', ev).group(1)
lit = re.sub(r'\\(["\\])', r'\1', lit)
data = json.loads(lit)["data"]
widths = {}
for w, g in zip(data[0], data[1]):
    for ch in g[0]:
        widths[ch] = w[0]
sheet1 = sheet(1)
sheet1.save(os.path.join(RES, "fonts", "spritefont.png"))
lines = ['info face="spritefont" size=98 bold=0 italic=0 charset="" unicode=1 stretchH=100 smooth=1 aa=1 padding=0,0,0,0 spacing=0,0',
         f'common lineHeight={CELL_H} base={CELL_H} scaleW={SHEET} scaleH={SHEET} pages=1 packed=0',
         'page id=0 file="spritefont.png"',
         f'chars count={len(CHARS)+1}',
         f'char id=32 x=0 y={SHEET-CELL_H} width={widths[" "]} height={CELL_H} xoffset=0 yoffset=0 xadvance={widths[" "]} page=0 chnl=15']
for i, ch in enumerate(CHARS):
    x = (i % PER_ROW) * CELL_W
    y = (i // PER_ROW) * CELL_H
    w = max(1, widths.get(ch, 93))
    lines.append(f"char id={ord(ch)} x={x} y={y} width={w} height={CELL_H} xoffset=0 yoffset=0 xadvance={w} page=0 chnl=15")
open(os.path.join(RES, "fonts", "spritefont.fnt"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("font chars", len(CHARS), "custom widths", len(widths), "missing from table:", [c for c in CHARS if c not in widths])
