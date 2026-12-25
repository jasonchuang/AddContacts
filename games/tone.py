"""抗戰、民國的肖像統一色調，讓照片、插畫、手繪放在一起像同一套。

- 抗戰以老照片為主：全部肖像走同一條色階（深藍黑 → 褐 → 米白）。
- 民國以彩色插畫為主：只把照片轉成插畫的暖色調，彩色插畫不動。
手繪向量肖像的色調寫在 games/portraits.cjs。

用法：python3 -B games/tone.py <kangzhan|minguo> <portraits 資料夾> [--out 資料夾]
處理過的圖會在 JPEG 註解留記號，重跑會略過；原圖保留在各分支的 art/raw/。
"""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

MARK = b'series-tone-1'
ART = Path(__file__).resolve().parent / 'art'
# 色階：亮度 → 顏色
PHOTO = [(0, (14, 15, 24)), (.486, (118, 103, 82)), (1, (224, 208, 178))]
WARM = [(0, (38, 28, 34)), (.22, (74, 52, 54)), (.42, (140, 88, 60)), (.62, (212, 146, 96)), (.8, (243, 196, 145)), (1, (250, 232, 204))]


def ramp(stops, c):
    out = []
    for i in range(256):
        v = i / 255
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if v <= b:
                out.append(round(ca[c] + (cb[c] - ca[c]) * (v - a) / (b - a)))
                break
    return out


def tone(im, stops, head):
    g = ImageOps.autocontrast(im.convert('L'), cutoff=(1, .5))
    w, h = g.size
    # 明暗以臉為準：臉部中間調拉向固定值，只補一部分，保留原照片的光影
    l, t, r, b = (.25, .22, .75, .8) if head else (.32, .16, .68, .48)
    hist, run, mid = g.crop((int(w * l), int(h * t), int(w * r), int(h * b))).histogram(), 0, 128
    for i, n in enumerate(hist):
        run += n
        if run * 2 >= sum(hist):
            mid = max(24, min(230, i))
            break
    k = 1 + (math.log(152 / 255) / math.log(mid / 255) - 1) * .75
    k = max(.55, min(1.5, k))
    g = g.point([round(255 * (i / 255) ** k) for i in range(256)])
    if stops is WARM:
        # 去掉網點雜訊，略為平塗，靠近插畫的筆觸
        g = g.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.UnsharpMask(3, 60, 2))
        g = Image.blend(g, g.point([round(round(i / 255 * 7) / 7 * 255) for i in range(256)]), .3)
    return Image.merge('RGB', [g.point(ramp(stops, c)) for c in range(3)])


def run(game, folder, out=None):
    photos = {**json.loads((ART / 'raw/crops.json').read_text('utf-8')), **json.loads((ART / 'photo-frames.json').read_text('utf-8'))}
    n = 0
    for f in sorted(Path(folder).glob('*.jpg')):
        head = f.stem.endswith('_head')
        name = f.stem.removesuffix('_head')
        if game == 'minguo' and (name not in photos or name == '張宗昌'):  # 張宗昌用的是彩色插畫
            continue
        im = Image.open(f)
        if im.info.get('comment') == MARK:
            continue
        done = tone(im, WARM if game == 'minguo' else PHOTO, head)
        done.save(Path(out or folder) / f.name, quality=88, optimize=True, progressive=not head, comment=MARK)
        n += 1
    print(f'{game}：轉換 {n} 張')


if __name__ == '__main__':
    a = sys.argv[1:]
    out = a.pop(a.index('--out') + 1) if '--out' in a else None
    a = [x for x in a if x != '--out']
    if len(a) != 2 or a[0] not in ('kangzhan', 'minguo'):
        sys.exit(__doc__)
    run(*a, out)
