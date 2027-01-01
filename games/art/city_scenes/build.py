#!/usr/bin/env python3
"""城市風貌（#75）：由 <款>.txt 同時產生遊戲用的特色資料與給 agy 的提示詞。

用法：python3 games/art/city_scenes/build.py
輸出：prompts.json（每城一段提示詞）、各款的 citytraits.js。
改畫風只改 STYLE／ERA，再執行一次。已經交件並上線的城，會因為場景資料夾裡有圖而標成 done。
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
STYLE = ('Anime background art for a historical strategy game, cel-shaded with painterly detail, cinematic wide landscape, rich atmosphere. '
         'The main landmark sits in the middle band of the picture, because the game also shows it as a wide banner (centre strip). '
         'No people in the foreground (at most tiny distant silhouettes), no text, no letters, no characters on flags, no watermark, no UI, no violence. Landscape 3:2, 1536x1024.')
# 款別：（遊戲名, 年代描述, 場景資料夾, citytraits.js 位置）
GAMES = {
    'sangoku': ('三國 逐鹿中原', 'Late Han dynasty and Three Kingdoms China, about 190-230 AD; architecture of rammed earth, timber and grey tiles, no later Ming or Qing style buildings.', 'sangoku/scenes', 'sangoku/js/citytraits.js'),
}
KINDS = ('river', 'mountain', 'plain')

items = []
for game, (title, era, scenes, out) in GAMES.items():
    traits = {}
    for no, line in enumerate((HERE / f'{game}.txt').read_text(encoding='utf-8').splitlines(), 1):
        if not line.strip() or line.startswith('#'):
            continue
        cells = [c.strip() for c in line.split('|')]
        assert len(cells) == 5, f'{game}.txt 第 {no} 行欄位數不對'
        name, tag, desc, kind, scene = cells
        assert kind in KINDS and name not in traits, f'{game}.txt 第 {no} 行：{name} {kind}'
        assert len(desc) <= 30, f'{name} 的說明超過 30 字（{len(desc)}）'
        traits[name] = [tag, desc, kind]
        if scene:
            done = (ROOT / scenes / f'city_{name}.jpg').exists()
            items.append({'id': f'{game}/{name}', 'game': title, 'city': name, 'file': f'{game}/{name}.png', 'status': 'done' if done else 'todo',
                          'scene_zh': f'{tag}：{desc}', 'prompt': f'{scene[0].upper()}{scene[1:]}. {era} {STYLE}'})
    (ROOT / out).write_text(
        '/* 城市特色（#75）：由 games/art/city_scenes/build.py 產生，請改同資料夾的 txt，不要手動編輯這裡。\n'
        ' * 格式：城名 → [四字特色, 一句說明, 沒有專屬圖時用的共用圖] */\n'
        f'(function (TK) {{ TK.CITY_TRAITS = {json.dumps(traits, ensure_ascii=False, indent=1)}; }})(globalThis.TK = globalThis.TK || {{}});\n', encoding='utf-8')
    print(title, len(traits), '城')
(HERE / 'prompts.json').write_text(json.dumps({'說明': '每個城市一張背景圖；做法見 AGY_TASK.md', 'size': '1536x1024', 'cities': items}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('提示詞', len(items), '段；未交', sum(i['status'] == 'todo' for i in items))
