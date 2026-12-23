#!/usr/bin/env python3
"""合成三張事件背景：暴雨（桶狹間）、濃霧（川中島）與晨光中的大軍（東海道大軍）。
底圖用《三國 逐鹿中原》既有的荒野圖，再疊上雨絲、霧氣與日本戰國的長旗（全部用程式畫）。
執行：python3 sengoku/tools/build_scenes.py <三國 scenes 資料夾>"""
import random, sys, os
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

for name, fn in (('okehazama', storm), ('kawanakajima', mist), ('yoshimoto', march)):
    fn().convert('RGB').save(os.path.join(out, name + '.jpg'), quality=84)
    print('已產生', name + '.jpg')
