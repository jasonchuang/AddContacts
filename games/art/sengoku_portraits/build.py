#!/usr/bin/env python3
"""由 people.txt 與 done.txt 產生 prompts.json 與 prompts.md。改畫風只要改下面的 STYLE，再執行一次。"""
import collections, json, os
D = os.path.dirname(os.path.abspath(__file__))
STYLE = ("Hand-drawn Japanese anime-style cel-shaded character portrait for an original Sengoku-period Japan strategy game. "
         "Crisp dark brown ink contour lines, warm cel-shading with soft gouache and watercolor texture on subtle vintage paper grain, vibrant warm sunlit lighting. "
         "Vertical 4:5 composition, single person only, heroic chest-up bust from a slight low angle, face in three-quarter view, expressive anime features, face fully visible, "
         "centre of the face horizontally centred and about one third from the top, the head including helmet or headgear entirely inside the frame. "
         "Atmospheric painted background with Japanese Sengoku castle, clouds, mountains, or seasonal sky fitting the character. "
         "Historically grounded 16th-century Japanese clothing, kimono, and samurai armour, not Chinese or modern. "
         "Original character design: do not imitate any existing game or film. "
         "No text, no letters, no kanji, no name plate, no signature, no watermark, no border, no extra people.")
NOTE = {1: '試畫 6 位，用來決定畫風', 2: '主要人物', 3: '其餘人物'}
# 已經上線、不用再生的人；要重畫就把名字從 done.txt 拿掉
DONE = {l.strip() for l in open(os.path.join(D, 'done.txt'), encoding='utf-8') if l.strip() and not l.startswith('#')}
rows = []
for l in open(os.path.join(D, 'people.txt'), encoding='utf-8'):
    if l.strip() and not l.startswith('#'):
        b, n, r, d = l.rstrip('\n').split('|')
        rows.append({'batch': int(b), 'status': 'done' if n in DONE else 'todo', 'name_zh': n, 'romaji': r, 'file': n + '.png', 'prompt': f'{r}, {d}. {STYLE}'})
assert DONE <= {x['name_zh'] for x in rows}, 'done.txt 有名單外的人'
json.dump({'aspect_ratio': '4:5', 'style': STYLE, 'characters': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 日本戰國頭像提示詞', '', '由 `build.py` 產生，請勿手改。批次處理請用 `prompts.json`，步驟見 `README.md`。', '']
for b, t in NOTE.items():
    c = [x for x in rows if x['batch'] == b]
    md += [f'## 第 {b} 批：{t}（{len(c)} 位，待生 {sum(x['status'] == 'todo' for x in c)} 位）', '']
    for x in c: md += [f"### {x['name_zh']}{'（已完成，跳過）' if x['status'] == 'done' else ''}", '', f"存檔：`{x['file']}`", '', '```', x['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print({b: dict(collections.Counter(x['status'] for x in rows if x['batch'] == b)) for b in NOTE}, len(rows))
