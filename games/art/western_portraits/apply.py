#!/usr/bin/env python3
"""把 agy 交件的西洋頭像裁切後放進各款遊戲（使用者看過對照圖、同意之後才執行）。

用法：python3 -I games/art/western_portraits/apply.py <inbox 資料夾> [--skip 威廉二世,…]
原圖很大，留在 art/western-portraits 分支，這裡只存裁好的 480×600 半身像與 256×256 頭像。
臉部位置預設在上方約三分之一；不合的寫進 crops.json（x、y、size 都是比例）。
台灣與民國的圖要放到各自的來源分支，這支不處理，只列出來。
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / 'sangoku' / 'tools'))
import import_portraits as tool  # noqa: E402

GAMES = ('ww1', 'ww2', 'napoleon', 'usa', 'mongol', 'russia')
# 通用圖：西洋近代放共用資料夾；拿破崙時代的三張，美國統一與俄羅斯也要用
SHARED = {'通用_西洋近代': ['core'], '通用_拿破崙時代': ['napoleon', 'usa', 'russia']}
FACE = {'x': 0.5, 'y': 0.32, 'size': 0.55}

args = sys.argv[1:]
skip = set(args[args.index('--skip') + 1].split(',')) if '--skip' in args else set()
crops = json.loads((HERE / 'crops.json').read_text(encoding='utf-8'))
people = {c['name_zh']: c for c in json.loads((HERE / 'prompts.json').read_text(encoding='utf-8'))['characters']}
for src in sorted(Path(args[0]).glob('*.png')):
    name = src.stem
    if name in skip:
        print('略過', name)
        continue
    if name not in people:
        sys.exit(f'{name} 不在名單上')
    where = next((v for k, v in SHARED.items() if name.startswith(k)), None) or [g for g in people[name]['games'] if g in GAMES]
    if not where:
        print('要另外放到來源分支：', name, people[name]['games'])
    for g in where:
        out = ROOT / 'europe' / g / 'portraits'
        out.mkdir(parents=True, exist_ok=True)
        tool.OUT = str(out)
        tool.process(str(src), {**FACE, **crops.get(name, {})})
        for tail in ('', '_head'):  # 檔名去掉款別結尾，遊戲裡用人物本名
            f = out / f'{name}{tail}.jpg'
            f.replace(out / f'{name.removesuffix("_" + g)}{tail}.jpg')
        print('已放入', g, name)
