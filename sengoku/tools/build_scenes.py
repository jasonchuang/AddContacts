#!/usr/bin/env python3
"""合成事件背景：暴雨（桶狹間）、濃霧（川中島）、雪暮（三方原）、硝煙（長篠）、火光（本能寺）、晨霧（關原）等。
底圖用《三國 逐鹿中原》既有的荒野圖，再疊上雨絲、霧氣與日本戰國的長旗（全部用程式畫）。
執行：python3 sengoku/tools/build_scenes.py <三國 scenes 資料夾>"""
import math, random, sys, os
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'scenes')
W, H = 1280, 800
R = random.Random(1560)

def nobori(d, x, y, h, col, lean=0):
    """長旗：直桿、上緣橫桿、細長旗面"""
    w = h * .2
    top = (x + lean, y - h)
    d.line([(x, y), top], fill=(38, 28, 24, 255), width=max(2, int(h / 60)))
    d.line([top, (top[0] + w, top[1] + 1)], fill=(38, 28, 24, 255), width=max(2, int(h / 70)))
    d.polygon([top, (top[0] + w, top[1] + 1), (top[0] + w * .92 + lean * .1, top[1] + h * .66), (top[0] - lean * .5, top[1] + h * .64)], fill=col)
    d.ellipse([top[0] + w * .28, top[1] + h * .08, top[0] + w * .72, top[1] + h * .08 + w * .44], fill=(30, 26, 26, 210))

def crowd(im, x0, x1, y0, y1, n, hmin, hmax, cols, lean=0):
    """一群行軍的長旗：遠小近大，前後交疊"""
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    for y in sorted(R.uniform(0, 1) for _ in range(n)):
        c = R.choice(cols)
        k = R.uniform(.82, 1.05)
        nobori(d, x0 + R.uniform(0, 1) * (x1 - x0), y0 + (y1 - y0) * y, hmin + (hmax - hmin) * y, tuple(int(v * k) for v in c) + (255,), lean)
    im.alpha_composite(lay)

def host(im, x0, x1, y0, y1, n, hmin, hmax, cols, lean=0, dark=(26, 24, 30), light=1.0):
    """一隊人馬：陣笠士兵的剪影、長槍，以及有皺褶明暗的長旗（遠小近大）"""
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    items = sorted([(R.random(), 0) for _ in range(n)] + [(R.random(), 1) for _ in range(n * 5)])
    for t, kind in items:
        x, y, h = x0 + R.random() * (x1 - x0), y0 + (y1 - y0) * t, hmin + (hmax - hmin) * t
        m = h * .3                                   # 士兵身高
        if kind:
            q = R.uniform(.8, 1.5); c = tuple(int(v * q) for v in dark) + (255,)
            if R.random() < .5: d.line([(x + m * .3, y), (x + m * .3 + lean * .3, y - m * 2.1)], fill=c, width=max(1, int(m * .05)))
            d.polygon([(x - m * .26, y), (x - m * .24, y - m * .6), (x - m * .1, y - m * .74), (x + m * .1, y - m * .74), (x + m * .24, y - m * .6), (x + m * .26, y)], fill=c)
            d.ellipse([x - m * .11, y - m * .9, x + m * .11, y - m * .66], fill=c)
            d.polygon([(x - m * .27, y - m * .8), (x, y - m * 1.04), (x + m * .27, y - m * .8)], fill=tuple(min(255, int(v * 1.5)) for v in c[:3]) + (255,))
            continue
        col = R.choice(cols); w = h * .17; tx, ty = x + lean, y - h; k = light * R.uniform(.85, 1.05)
        d.line([(x, y), (tx, ty - h * .02)], fill=dark + (255,), width=max(1, int(h / 60)))
        d.line([(tx, ty), (tx + w, ty)], fill=dark + (255,), width=max(1, int(h / 70)))
        ph, amp = R.uniform(0, 6.28), w * .07
        N = 7                                        # 橫向切條：每條明暗不同，做出布的皺褶；下緣跟著飄
        for i in range(N):
            a, b = i / N, (i + 1) / N; q = k * (.84 + .2 * math.sin(ph + i * 1.5))
            f = lambda u, v: (tx + w * u - lean * .6 * v + amp * math.sin(ph + v * 5) * v, ty + h * .6 * v + amp * math.sin(ph + u * 4) * v)
            pts = [f(a, v / 5) for v in range(6)] + [f(b + .02, v / 5) for v in range(5, -1, -1)]
            d.polygon(pts, fill=tuple(min(255, int(v * q)) for v in col) + (255,))
        e = f(.5, .2); g = w * .24; dk = tuple(int(v * .28) for v in col) + (235,)
        d.ellipse([e[0] - g, e[1] - g, e[0] + g, e[1] + g], outline=dk, width=max(1, int(g * .45)))
    im.alpha_composite(lay)

def fogbank(im, y0, spread, strength, col=(232, 238, 240)):
    fog = Image.new('L', (W, H), 0); f = ImageDraw.Draw(fog)
    for _ in range(30):
        x, y = R.randint(-300, W), y0 + R.randint(-spread, spread)
        f.ellipse([x, y, x + R.randint(300, 640), y + R.randint(30, 90)], fill=R.randint(strength // 2, strength))
    im.paste(Image.new('RGBA', (W, H), col + (255,)), (0, 0), fog.filter(ImageFilter.GaussianBlur(28)))

def storm():
    im = Image.open(os.path.join(src, 'field_mountain.jpg')).convert('RGB').resize((W, H))
    im = ImageEnhance.Color(im).enhance(.5)
    im = ImageEnhance.Brightness(im).enhance(.62)
    im = Image.blend(im, Image.new('RGB', (W, H), (26, 38, 58)), .5).convert('RGBA')
    # 烏雲
    fogbank(im, 60, 90, 200, (28, 34, 48)); fogbank(im, 150, 60, 150, (52, 60, 76))
    crowd(im, 20, 480, 400, 520, 34, 46, 120, [(178, 146, 58), (170, 138, 52), (128, 48, 42)], 8)
    crowd(im, 840, 1250, 392, 450, 26, 34, 70, [(112, 92, 134), (150, 146, 138)], 4)
    fogbank(im, 410, 26, 70, (120, 134, 148))
    # 閃電
    bolt = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(bolt)
    x, y = 850, 0; pts = [(x, y)]
    while y < 330: x += R.randint(-34, 26); y += R.randint(24, 52); pts.append((x, y))
    d.line(pts, fill=(214, 228, 255, 210), width=14); glow = bolt.filter(ImageFilter.GaussianBlur(14))
    im.alpha_composite(glow); im.alpha_composite(glow); ImageDraw.Draw(im).line(pts, fill=(246, 250, 255, 255), width=4)
    for n, a, l in ((520, 60, 40), (320, 110, 74)):
        lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
        for _ in range(n):
            x, y = R.randint(-20, W + 200), R.randint(-60, H)
            d.line([(x, y), (x - l * .45, y + l)], fill=(206, 222, 236, a), width=2)
        im.alpha_composite(lay)
    return im

def mist():
    im = Image.open(os.path.join(src, 'field_river.jpg')).convert('RGB').resize((W, H))
    im = ImageEnhance.Color(im).enhance(.35)
    im = Image.blend(im, Image.new('RGB', (W, H), (132, 148, 166)), .45).convert('RGBA')
    fogbank(im, 190, 90, 190); fogbank(im, 300, 60, 240)
    crowd(im, -20, W, 372, 410, 60, 40, 60, [(150, 162, 178), (160, 170, 184)])
    fogbank(im, 380, 34, 190)
    crowd(im, -20, W, 440, 490, 44, 76, 110, [(104, 120, 146), (122, 132, 152)])
    fogbank(im, 470, 34, 190)
    crowd(im, -20, 420, 540, 610, 13, 140, 190, [(54, 68, 98), (62, 74, 100)])
    crowd(im, 860, 1270, 540, 610, 13, 140, 190, [(54, 68, 98), (62, 74, 100)])
    fogbank(im, 610, 40, 200)
    return im

def march():
    im = Image.open(os.path.join(src, 'field_plain.jpg')).convert('RGB').resize((W, H))
    im = Image.blend(im, Image.new('RGB', (W, H), (236, 190, 140)), .16).convert('RGBA')
    purple, pale = [(96, 58, 128), (110, 70, 140), (84, 50, 112)], [(232, 222, 200)]
    # 隊伍從遠方的地平線一路蜿蜒到眼前
    fogbank(im, 380, 20, 90, (246, 226, 200))
    for i in range(16):
        t = i / 15
        x = 1010 - 760 * t ** 1.4 + 150 * (1 - t) * (1 if i % 2 else -1) * .4
        y = 408 + 250 * t ** 1.5
        crowd(im, x - 70 - 190 * t, x + 70 + 190 * t, y - 6, y + 14 + 30 * t, 9, 24 + 150 * t, 30 + 180 * t, purple * 2 + pale, 2)
        if i in (5, 10): fogbank(im, int(y) - 10, 14, 80, (240, 214, 180))
    return im

def tone(name, color=.6, bright=.6, col=(20, 26, 48), mix=.4, box=None):
    """讀底圖並調成夜色、雪暮等色調"""
    im = Image.open(os.path.join(src, name + '.jpg')).convert('RGB')
    if box: im = im.crop(tuple(int(v * (im.width if i % 2 == 0 else im.height)) for i, v in enumerate(box)))
    im = im.resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(color)).enhance(bright)
    return Image.blend(im, Image.new('RGB', (W, H), col), mix).convert('RGBA')

def torches(im, pts, size):
    """火把：光暈＋火心"""
    glow = Image.new('RGBA', (W, H)); g = ImageDraw.Draw(glow); core = Image.new('RGBA', (W, H)); c = ImageDraw.Draw(core)
    for x, y, k in pts:
        r = size * k
        g.ellipse([x - r * 4, y - r * 4, x + r * 4, y + r * 4], fill=(255, 140, 40, 110))
        c.line([(x, y), (x, y + r * 6)], fill=(40, 26, 18, 255), width=max(1, int(r * .6)))
        c.polygon([(x - r, y + r * .6), (x, y - r * 2.4), (x + r, y + r * .6)], fill=(255, 176, 60, 255)); c.ellipse([x - r * .5, y - r * .6, x + r * .5, y + r * .6], fill=(255, 240, 190, 255))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(size * 2.2))); im.alpha_composite(core)

def palisade(im, y, h, x0=0, x1=W, col=(74, 52, 34)):
    """馬防柵：直木與三道橫木"""
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay); w = h * .09
    for k in (.25, .52, .8): d.line([(x0, y - h * k), (x1, y - h * k + 4)], fill=col + (255,), width=max(2, int(w * .8)))
    x = x0
    while x < x1:
        t = h * R.uniform(.92, 1.08); c = tuple(int(v * R.uniform(.8, 1.2)) for v in col)
        d.polygon([(x - w / 2, y), (x - w / 2, y - t), (x, y - t - w * 1.4), (x + w / 2, y - t), (x + w / 2, y)], fill=c + (255,)); x += h * .34
    im.alpha_composite(lay)

def snowfall(im, n=700):
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y, r = R.randint(0, W), R.randint(0, H), 1 + 2.6 * R.random() ** 3
        d.ellipse([x - r, y - r, x + r, y + r], fill=(246, 250, 255, R.randint(110, 230)))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.1)))

RED, WHITE = [(166, 34, 28), (148, 28, 26), (182, 44, 32)], [(226, 222, 210), (206, 204, 196)]

def rearguard():   # 金崎殿後：月夜山間的火把長龍
    im = tone('wuchao_raid', .8, .85, (14, 20, 46), .15)
    pts = [(1180 - 1000 * t + 40 * R.uniform(-1, 1), 372 + 190 * t ** 1.4 + R.uniform(-8, 8), .5 + 1.5 * t) for t in [i / 40 for i in range(41)]]
    host(im, 60, 520, 500, 560, 16, 70, 120, [(196, 160, 60), (176, 142, 54)], 5)
    torches(im, pts, 5)
    return im

def hiei():        # 火燒比叡山
    im = tone('lianying', 1.05, 1, (60, 16, 10), .08)
    host(im, 30, 1250, 690, 780, 26, 80, 130, [(120, 96, 40), (104, 84, 36)], 3)
    return im

def snowdusk():    # 三方原：雪暮中的紅旗
    im = tone('field_snow', .8, .72, (58, 52, 92), .34)
    fogbank(im, 330, 30, 110, (150, 150, 190))
    for i in range(7):   # 魚鱗陣：由遠到近層層疊上
        t = i / 6
        host(im, 640 - 180 - 420 * t, 640 + 180 + 420 * t, 384 + 150 * t, 396 + 165 * t, 14 + 2 * i, 30 + 84 * t, 38 + 100 * t, RED * 3 + [(44, 38, 40)], 4)
        if i in (2, 4): fogbank(im, 390 + int(150 * t), 12, 80, (190, 190, 216))
    snowfall(im)
    return im

def volley():      # 長篠：柵欄前的硝煙
    im = tone('field_plain', .8, .92, (210, 190, 150), .2)
    host(im, 120, 1160, 396, 446, 60, 40, 74, RED * 2 + [(40, 36, 36)], 6)
    fogbank(im, 440, 26, 170, (236, 232, 222))
    host(im, 0, W, 566, 590, 22, 120, 160, [(196, 158, 52), (180, 144, 46), (222, 216, 200)], 2)
    palisade(im, 640, 120)
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    for i in range(17):  # 槍口的火光
        x, y = 40 + i * 74 + R.randint(-10, 10), 556 + R.randint(-6, 6)
        d.polygon([(x - 9, y), (x - 3, y - 40), (x + 3, y - 14), (x + 12, y - 34), (x + 9, y)], fill=(255, 214, 110, 255))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(12))); im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(4)))
    fogbank(im, 500, 22, 190, (242, 238, 230))
    return im

def temple():      # 本能寺：火光中的水色長旗
    im = tone('wuchao', 1, .96, (50, 10, 14), .08)
    blue = [(108, 156, 190), (92, 140, 178), (126, 172, 200)]
    blue = [(int(c[0] * .62), int(c[1] * .56), int(c[2] * .58)) for c in blue]
    host(im, -10, 520, 500, 560, 16, 110, 160, blue, 3); host(im, 900, W, 500, 560, 13, 110, 160, blue, -3)
    host(im, -20, W, 690, 790, 22, 190, 250, [tuple(int(v * .42) for v in c) for c in blue], 2)
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    for _ in range(260):
        x, y, r = R.randint(0, W), R.randint(0, 620), .8 + 2 * R.random() ** 3; d.ellipse([x - r, y - r, x + r, y + r], fill=(255, R.randint(150, 220), 80, 220))
    im.alpha_composite(lay)
    return im

def drowned():     # 水淹高松：雨中的孤城
    im = tone('flood', .8, .95, (40, 56, 74), .12, (0, 0, .5, .75))
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    for n in range(240):
        x, y = R.randint(-20, W + 200), R.randint(-60, H); d.line([(x, y), (x - 26, y + 58)], fill=(206, 222, 236, 70), width=2)
    im.alpha_composite(lay)
    return im

def sekigahara():  # 關原：晨霧中各家不同顏色的旗
    im = tone('field_mountain', .5, .92, (168, 178, 190), .42)
    east = [(226, 190, 70), (176, 40, 34), (232, 228, 216), (60, 74, 120)]; west = [(120, 60, 130), (52, 110, 84), (214, 118, 48), (226, 224, 214), (36, 40, 52)]
    fogbank(im, 330, 60, 220)
    host(im, -20, W, 384, 410, 70, 34, 52, [tuple((v + 190) // 2 for v in c) for c in east + west])
    fogbank(im, 400, 30, 200)
    host(im, -20, 600, 450, 500, 30, 76, 112, west, 4); host(im, 690, W, 450, 500, 28, 76, 112, east, -4)
    fogbank(im, 480, 30, 190)
    host(im, -30, 460, 570, 640, 15, 150, 206, west, 5); host(im, 830, W, 570, 640, 15, 150, 206, east, -5)
    fogbank(im, 630, 40, 190)
    return im

def redfort():     # 真田丸：冬夜出丸上的赤旗
    im = tone('field_snow', .6, .5, (16, 20, 50), .5)
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay)
    d.polygon([(120, 640), (250, 470), (1030, 470), (1160, 640)], fill=(44, 42, 54, 255)); d.polygon([(120, 640), (250, 470), (300, 470), (190, 640)], fill=(58, 56, 72, 255))
    d.rectangle([0, 638, W, 672], fill=(20, 20, 32, 255))
    im.alpha_composite(lay)
    host(im, 260, 1000, 462, 474, 34, 110, 160, RED, 3)
    palisade(im, 486, 62, 250, 1032, (92, 66, 44))
    torches(im, [(280 + i * 104, 414 + R.randint(-4, 4), 1.4) for i in range(8)], 6)
    fogbank(im, 660, 20, 70, (120, 126, 160)); snowfall(im, 420)
    return im

ALL = {'okehazama': storm, 'kawanakajima': mist, 'yoshimoto': march, 'kanegasaki': rearguard, 'hieizan': hiei, 'mikatagahara': snowdusk, 'nagashino': volley,
       'takamatsu': drowned, 'honnoji': temple, 'sekigahara': sekigahara, 'sanadamaru': redfort}
for name in sys.argv[2:] or ALL:   # 後面可以加圖名，只重畫那幾張
    R.seed(1560 + len(name) * 7)
    ALL[name]().convert('RGB').save(os.path.join(out, name + '.jpg'), quality=84)
    print('已產生', name + '.jpg')
