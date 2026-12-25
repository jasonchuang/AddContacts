"""沿用專案裁切工具，同步更新近代人物的預覽版大圖和頭像。"""
import json
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'sangoku' / 'tools'))
import import_portraits
sys.path.insert(0, str(ROOT / 'games'))

art = ROOT / 'games' / 'art'
raw = art / 'raw'
crops = json.loads((raw / 'crops.json').read_text(encoding='utf-8'))
frames = json.loads((art / 'photo-frames.json').read_text(encoding='utf-8'))
destinations = [ROOT / 'docs' / g / 'preview' / 'portraits' for g in ('kangzhan', 'minguo')]

# 原始檔有完整構圖時，同步處理半身照。舊版照片從現有半身照取景，只換頭像。
with TemporaryDirectory() as tmp:
    import_portraits.OUT = tmp
    for name, crop in crops.items():
        source, = raw.glob(name + '.*')
        import_portraits.process(source, crop)
    for name, (x, y, side) in frames.items():
        # 取景表使用寬 90 的縮圖座標，原圖為 480 × 600。抵銷匯入工具的留邊與垂直偏移。
        assert 0 < side <= 90 and 0 <= x <= 90 and 0 <= y <= 112.5, name
        size = side / 90 / 1.2
        crop = {'x': x / 90, 'y': (y - side * 0.08 / 1.2) / 112.5, 'size': size}
        import_portraits.process(destinations[0] / (name + '.jpg'), crop)
    for target in destinations:
        for name in [*crops, *frames]:
            if not (target / (name + '.jpg')).exists():
                continue
            for suffix in (('.jpg', '_head.jpg') if name in crops else ('_head.jpg',)):
                shutil.copyfile(Path(tmp) / (name + suffix), target / (name + suffix))

# 裁完再統一色調（抗戰老照片、民國插畫暖色；處理過的圖會自動略過）
import tone
for g, target in zip(('kangzhan', 'minguo'), destinations):
    tone.run(g, target)
