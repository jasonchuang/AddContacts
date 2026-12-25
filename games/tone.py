"""抗戰、民國的真人照片統一成同一種老照片色調，並把明暗拉齊。彩色卡通插畫一律不動。

用法：python3 -B games/tone.py <portraits 資料夾…>
處理過的圖會在 JPEG 註解留記號，重跑會略過；原圖保留在各分支的 art/raw/。
"""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageOps

MARK = b'series-tone-1'
ART = Path(__file__).resolve().parent / 'art'
# 色階：亮度 → 顏色
PHOTO = [(0, (14, 15, 24)), (.486, (118, 103, 82)), (1, (224, 208, 178))]
# 這幾位另外從史料加入，不在取景表裡；張宗昌用的是插畫
EXTRA = {'毛澤東', '周恩來', '劉少奇', '彭德懷', '宋美齡', '麥克阿瑟'}
DRAWN = {'張宗昌'}


def ramp(stops, c):
    out = []
    for i in range(256):
        v = i / 255
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if v <= b:
                out.append(round(ca[c] + (cb[c] - ca[c]) * (v - a) / (b - a)))
                break
    return out


def tone(im, head):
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
    return Image.merge('RGB', [g.point(ramp(PHOTO, c)) for c in range(3)])


def run(folder):
    photos = EXTRA.union(json.loads((ART / 'photo-frames.json').read_text('utf-8')), json.loads((ART / 'raw/crops.json').read_text('utf-8'))) - DRAWN
    n = 0
    for f in sorted(Path(folder).glob('*.jpg')):
        head = f.stem.endswith('_head')
        if f.stem.removesuffix('_head') not in photos:
            continue
        im = Image.open(f)
        if im.info.get('comment') == MARK:
            continue
        tone(im, head).save(f, quality=88, optimize=True, progressive=not head, comment=MARK)
        n += 1
    print(f'{folder}：轉換 {n} 張照片')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for d in sys.argv[1:]:
        run(d)
