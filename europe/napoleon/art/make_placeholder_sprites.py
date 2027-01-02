#!/usr/bin/env python3
"""拿破崙戰爭的「暫用」士兵圖：由系列既有插圖改色而成，等 agy 交了 games/art/unit_pack/（west19 組） 的正式圖就換掉。
執行（在 repo 根目錄）：python3 europe/napoleon/art/make_placeholder_sprites.py
步兵、近衛＝core 的步槍兵（軍服改灰，遮罩塗上各國軍服色）；騎兵＝sangoku 的騎兵；砲兵＝core 的野戰砲；艦隊沒有合適的圖，用 icons.js 的帆船圖示。
另外把系列城牆裁掉東方式城樓，留下石砌堡壘。"""
import colorsys, json, os
from PIL import Image
OUT = 'europe/napoleon/sprites/'
POSES = ('idle', 'attack', 'fall')

def cloth(im, dark):
    """卡其色軍服 → 灰階底圖＋遮罩（遮罩半透明，塗色後保留明暗）"""
    im = im.convert('RGBA'); mask = Image.new('RGBA', im.size, (0, 0, 0, 0)); a, b = im.load(), mask.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, bl, al = a[x, y]
            if al < 40: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, bl / 255)
            hat = 0.5 < h < 0.75 and s < 0.35 and v > 0.25          # 帽子與臂章的藍灰
            red = (h < 0.03 or h > 0.95) and s > 0.6 and v > 0.6     # 臂章上的紅色
            khaki = 0.09 < h < 0.2 and 0.12 < s < 0.62 and v < 0.72
            if not (hat or red or khaki): continue
            k = min(1, (0.55 if red else v) * (0.62 if dark else 1.25))
            a[x, y] = (int(255 * k),) * 3 + (al,)
            b[x, y] = (255, 255, 255, int(al * (0.45 if dark else 0.62) * (0.5 if hat else 1)))
    return im, mask

cfg = {}
def put(key, src, height, dark=None):
    cfg[key] = {'height': height, 'facing': 'right', 'poses': {}, 'masks': {}}
    for p in POSES:
        im, mk = Image.open(f'{src}_{p}.png'), Image.open(f'{src}_{p}_mask.png')
        if dark is not None: im, mk = cloth(im, dark)
        im.save(f'{OUT}{key}_{p}.png'); mk.save(f'{OUT}{key}_{p}_mask.png')
        cfg[key]['poses'][p], cfg[key]['masks'][p] = f'{key}_{p}.png', f'{key}_{p}_mask.png'
put('inf', 'europe/core/sprites/inf', 48, False)
put('guard', 'europe/core/sprites/inf', 53, True)
put('cav', 'sangoku/sprites/cav', 60)
put('art', 'europe/core/sprites/art', 46)
json.dump({'_comment': '暫用圖，見 README.md', **cfg}, open(OUT + 'sprites.json', 'w'), ensure_ascii=False, indent=1)
for n in ('wall', 'wall_damaged'):
    im = Image.open(f'europe/core/scenes/{n}.png').convert('RGBA')
    im.crop((0, int(im.height * 0.445), im.width, im.height)).save(f'europe/napoleon/scenes/{n}.png', optimize=True)
