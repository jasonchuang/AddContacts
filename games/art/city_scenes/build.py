#!/usr/bin/env python3
"""城市風貌（#75）：由 <款>.txt 同時產生遊戲用的特色資料與給 agy 的提示詞。

用法：python3 games/art/city_scenes/build.py
輸出：prompts.json（每張圖一段提示詞）、cities.json（各款的特色資料，games/cities.cjs 用）、三國的 citytraits.js。
改畫風只改 STYLE 與 SETS 的年代描述，再執行一次。已經匯入的圖會標成 done。
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
STYLE = ('Anime background art for a historical strategy game, cel-shaded with painterly detail, cinematic wide landscape, rich atmosphere. '
         'The main landmark sits in the middle band of the picture, because the game also shows it as a wide banner (centre strip). '
         'No people in the foreground (at most tiny distant silhouettes), no text, no letters, no characters on flags, no watermark, no UI, no violence. Landscape 3:2, 1536x1024.')
# 專屬圖：每一份 <組>.txt 一個年代，年代相近的遊戲共用：（給 agy 看的名稱, 年代描述）
SETS = {
    'sangoku': ('三國', 'Late Han dynasty and Three Kingdoms China, about 190-230 AD; architecture of rammed earth, timber and grey tiles, no later Ming or Qing style buildings.'),
    'ancient': ('戰國、楚漢', 'Warring States to early Han China, 3rd century BC; rammed-earth walls and terraces, timber halls with simple straight roofs, no brick walls, no later Ming or Qing style buildings.'),
    'sengoku': ('日本戰國', 'Sengoku period Japan, 1550-1615; no modern buildings.'),
    'mingmo': ('明末', 'Late Ming and early Qing era, 1592-1673; historically plausible architecture of the named country.'),
    'taiwan': ('台灣', 'Taiwan and Fujian between the 17th and 19th centuries; traditional southern Fujian, Dutch or indigenous architecture, no cars, no modern buildings.'),
    'modern': ('民國、抗戰', 'China between 1900 and 1940; period-correct architecture, no skyscrapers, no flags with emblems, no battle damage.'),
    'west20': ('一戰、二戰', 'First half of the 20th century; period-correct architecture, no flags, no emblems, no battle damage.'),
    'west19': ('拿破崙', 'Napoleonic era, 1800-1815; sailing ships and horse carts only, no railways, no flags with emblems.'),
    'usa': ('美國統一', 'North America, 1775-1890; period-correct architecture, no cars, no flags with letters.'),
    'mongol': ('蒙古帝國', 'The Mongol era, 1180-1280; medieval architecture of the named region only.'),
    'russia': ('俄羅斯帝國', 'Russian Empire history, 1550-1905; period-correct architecture, no emblems.'),
}
# 各款用哪幾組（前面優先）；三國的圖放自己的 scenes，其餘放 images/，打包時由 games/cities.cjs 接進去
GAMES = {
    'sangoku': ['sangoku'], 'chuhan': ['ancient'], 'zhanguo': ['ancient'], 'sengoku': ['sengoku'], 'mingmo': ['mingmo'], 'taiwan': ['taiwan'],
    'minguo': ['modern'], 'kangzhan': ['modern'], 'ww1': ['west20'], 'ww2': ['west20', 'modern'], 'napoleon': ['west19'],
    'usa': ['usa', 'west19'], 'mongol': ['mongol'], 'russia': ['russia', 'west19'],
}
AREA_ERA = 'Timeless historical view that would fit any century from the 13th to the 19th; no vehicles, no machines, no modern buildings.'
KINDS = ('river', 'mountain', 'plain')


def lines(name):
    for no, line in enumerate((HERE / name).read_text(encoding='utf-8').splitlines(), 1):
        if line.strip() and not line.startswith('#'):
            yield f'{name} 第 {no} 行', line.strip()


def check(where, tag, desc, kind):
    assert len(tag) in (3, 4, 5), f'{where}：特色要四個字左右（{tag}）'
    assert len(desc) <= 30, f'{where}：說明超過 30 字（{len(desc)}）'
    assert kind in KINDS, f'{where}：{kind}'


def image(group, name):
    """圖檔位置：三國在自己的 scenes，其他在 images/<組>/"""
    return ROOT / 'sangoku/scenes' / f'city_{name}.jpg' if group == 'sangoku' else HERE / 'images' / group / f'{name}.jpg'


items, traits = [], {}


def add_item(group, label, name, tag, desc, scene, era):
    items.append({'id': f'{group}/{name}', 'game': label, 'city': name if group != 'area' else tag, 'file': f'{group}/{name}.png',
                  'status': 'done' if image(group, name).exists() else 'todo', 'scene_zh': f'{tag}：{desc}', 'prompt': f'{scene[0].upper()}{scene[1:]}. {era} {STYLE}'})


# 地區共用圖：一張可以給很多城用，排在最前面先畫
areas, area_of, cur = {}, {}, None
for where, line in lines('areas.txt'):
    m = re.match(r'\[(\w+)\] (.+)', line)
    if m:
        cur, cells = m[1], m[2].split('|')
        assert len(cells) == 4 and cur not in areas, f'{where}：{cur}'
        tag, desc, kind, scene = cells
        check(where, tag, desc, kind)
        areas[cur] = [tag, desc, kind]
        if scene != '=':
            add_item('area', '地區共用圖', cur, tag, desc, scene, AREA_ERA)
    else:
        for name in line.split('、'):
            assert name not in area_of, f'{where}：{name} 重複（已在 {area_of.get(name)}）'
            area_of[name] = cur

for group, (label, era) in SETS.items():
    t = traits[group] = {}
    for where, line in lines(f'{group}.txt'):
        cells = [c.strip() for c in line.split('|')]
        assert len(cells) == 5, f'{where}：欄位數不對'
        name, tag, desc, kind, scene = cells
        check(where, tag, desc, kind)
        assert name not in t, f'{where}：{name} 重複'
        # 「=城名」表示和那座城共用同一張圖（改名的城）
        t[name] = {'t': [tag, desc, kind], 'art': f'{group}/{scene[1:] if scene.startswith("=") else name}'}
        if not scene.startswith('='):
            add_item(group, label, name, tag, desc, scene, era)

sangoku = {k: v['t'] for k, v in traits['sangoku'].items()}
(ROOT / 'sangoku/js/citytraits.js').write_text(
    '/* 城市特色（#75）：由 games/art/city_scenes/build.py 產生，請改同資料夾的 txt，不要手動編輯這裡。\n'
    ' * 格式：城名 → [四字特色, 一句說明, 沒有專屬圖時用的共用圖] */\n'
    f'(function (TK) {{ TK.CITY_TRAITS = {json.dumps(sangoku, ensure_ascii=False, indent=1)}; }})(globalThis.TK = globalThis.TK || {{}});\n', encoding='utf-8')
# 其他款的資料，打包時由 games/cities.cjs 挑出每款需要的城
(HERE / 'cities.json').write_text(json.dumps({'games': {g: s for g, s in GAMES.items() if g != 'sangoku'}, 'sets': {k: v for k, v in traits.items() if k != 'sangoku'},
                                             'areas': areas, 'areaOf': area_of}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
(HERE / 'prompts.json').write_text(json.dumps({'說明': '每個城市或地區一張背景圖；做法見 AGY_TASK.md', 'size': '1536x1024', 'cities': items}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('地區共用圖', len(areas), '種、城', len(area_of), '座；專屬圖', {k: len(v) for k, v in traits.items()})
print('提示詞', len(items), '段；未交', sum(i['status'] == 'todo' for i in items))
