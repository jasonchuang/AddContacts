#!/usr/bin/env python3
"""城市背景圖驗收與匯入（#75）。

用法：python3 -I games/art/city_scenes/apply.py <inbox 資料夾> [--apply] [--skip sangoku/成都,…] [--sheet 對照圖.jpg]
不加 --apply 只檢查並產生對照圖；圖片裁成 3:2、縮成 1080×720 的 JPG。
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SIZE = (1080, 720)

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('inbox', type=Path)
ap.add_argument('--apply', action='store_true')
ap.add_argument('--skip', default='')
ap.add_argument('--sheet', type=Path, default=HERE / 'review.jpg')
a = ap.parse_args()
known = {c['file']: c for c in json.loads((HERE / 'prompts.json').read_text(encoding='utf-8'))['cities']}
skip = set(filter(None, a.skip.split(',')))
cells = []
for path in sorted(a.inbox.glob('*/*.png')):
    rel = f'{path.parent.name}/{path.name}'
    if rel not in known:
        print('不在名單，略過：', rel)
        continue
    if known[rel]['id'] in skip:
        print('依指示略過：', rel)
        continue
    im = Image.open(path).convert('RGB')
    if im.width < 1200 or im.width <= im.height:
        print('尺寸不合，略過：', rel, im.size)
        continue
    im = ImageOps.fit(im, SIZE, Image.LANCZOS)
    cells.append((known[rel]['city'], im.resize((360, 240))))
    if a.apply:
        # 三國放自己的 scenes，其他組放 images/（打包時由 games/cities.cjs 複製到各款）
        out = ROOT / 'sangoku/scenes' / f'city_{path.stem}.jpg' if path.parent.name == 'sangoku' else HERE / 'images' / path.parent.name / f'{path.stem}.jpg'
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, quality=80, optimize=True, progressive=True)
if not cells:
    raise SystemExit('沒有可用的圖')
font = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont_jp.otf', 24)
sheet = Image.new('RGB', (4 * 368, -(-len(cells) // 4) * 280), '#222')
draw = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(cells):
    x, y = i % 4 * 368 + 4, i // 4 * 280 + 4
    sheet.paste(im, (x, y))
    draw.rectangle((x, y + 80, x + 359, y + 160), outline='#ffd98a')  # 面板橫幅大約會露出的範圍
    draw.text((x + 4, y + 244), name, font=font, fill='white')
sheet.save(a.sheet, quality=88)
print('已匯入' if a.apply else '只驗收', len(cells), '張；對照圖', a.sheet)
