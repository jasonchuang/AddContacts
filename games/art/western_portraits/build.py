#!/usr/bin/env python3
"""由 people.txt 與 done.txt 產生 prompts.json、prompts.md。改畫風只改下面的 STYLE／FACE／ERA，再執行一次。"""
import collections, json, os
D = os.path.dirname(os.path.abspath(__file__))
# 最重要的一句：外國人要有外國人的臉（使用者指出目前都是東亞臉）
FACE = ("The person is {eth}: draw clearly {eth} facial features, bone structure, nose, eye shape, eye colour and natural skin tone; "
        "he must not look East Asian and must not look like a Japanese or Chinese character in a foreign uniform.")
STYLE = ("Hand-drawn cel-shaded illustrated character portrait for an original historical strategy game. "
         "Crisp dark ink contour lines, warm cel shading, painted background, realistic adult proportions, dignified and human; "
         "not a monster, not a demon, no glowing eyes, not grotesque, not a caricature, not a photograph, no oversized anime eyes. "
         "Vertical 4:5 composition, single person only, chest-up bust, face in three-quarter view, face fully visible, "
         "centre of the face horizontally centred and about one third from the top, the whole head and headgear inside the frame. "
         "Original character design: do not imitate any existing game, comic or film. "
         "No flags, no political symbols, no text, no letters, no name plate, no signature, no watermark, no border, no extra people.")
ERA = {'ww1': 'Europe and the Near East between 1914 and 1918, period-accurate clothing of the nation described.',
       'taiwan': 'Taiwan between 1624 and 1895: the clothing must match the person and decade described.'}
REF = 'docs/taiwan/portraits/_通用近代武將.jpg'
NOTE = {1: '通用圖與最重要的人物', 2: '各國主要將領、政治人物，與台灣遊戲的西洋人物', 3: '其他將領'}
read = lambda f: [l.strip() for l in open(os.path.join(D, f), encoding='utf-8') if l.strip() and not l.startswith('#')]
DONE = set(read('done.txt'))
rows = []
for l in read('people.txt'):
    b, game, n, eth, look, wear = l.split('|')
    rows.append({'batch': int(b), 'status': 'done' if n in DONE else 'todo', 'name_zh': n, 'games': [game], 'ethnicity': eth, 'file': n + '.png', 'reference': REF,
                 'prompt': f"{look[0].upper()}{look[1:]}. {FACE.format(eth=eth)} Wearing {wear.replace('; ', '. Background: ', 1)}. {ERA[game]} {STYLE}"})
names = [x['name_zh'] for x in rows]
assert len(names) == len(set(names)), [n for n, c in collections.Counter(names).items() if c > 1]
assert DONE <= set(names), 'done.txt 有名單外的人'
json.dump({'aspect_ratio': '4:5', 'characters': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 西洋人物頭像提示詞', '', '由 `build.py` 產生，請勿手改。批次處理用 `prompts.json`；要單張生圖就複製下面的整段文字。', '']
for b, t in NOTE.items():
    c = [x for x in rows if x['batch'] == b]
    md += [f"## 第 {b} 批：{t}（{len(c)} 張，待生 {sum(x['status'] == 'todo' for x in c)} 張）", '']
    for x in c:
        md += [f"### {x['name_zh']}{'（已完成，跳過）' if x['status'] == 'done' else ''}", '', f"存檔：`{x['file']}`", '', '```', x['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print({b: sum(x['batch'] == b for x in rows) for b in NOTE}, len(rows))
