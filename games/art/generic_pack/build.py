#!/usr/bin/env python3
"""產生 prompts.json、prompts.md（通用頭像的變化版，#80）。改畫風改 LEAD／STYLE，改人物改 people.txt，再執行一次。"""
import collections, json, os
D = os.path.dirname(os.path.abspath(__file__))
LEAD = 'Semi-realistic hand-inked comic portrait, fine dark outlines, soft watercolour shading, muted natural colours, painted period background. '
STYLE = ("Ordinary, calm, dignified human being with natural proportions and natural skin; not a monster, not a demon, no glowing eyes, no fierce shouting, no scars, not a caricature, not a photograph, no oversized anime eyes. "
         "Vertical 4:5 composition, single person only, chest-up bust, face fully visible, head {angle}, centre of the face horizontally centred and about one third from the top, the whole head and headgear inside the frame. "
         "An anonymous invented person, not a portrait of any real person; original design, do not imitate any existing game, comic or film. "
         "No flags, no political symbols, no badges with symbols, no text, no letters, no Chinese characters, no name plate, no signature, no watermark, no border, no extra people.")
WEST = ("The person is {eth}: clearly {eth} facial features, nose, eye shape and natural skin tone; must not look East Asian.")
PLAIN = ("The person is {eth}: natural {eth} facial features and skin tone, realistic, individual and dignified, not a stereotype.")
ASIAN = {'Chinese', 'Japanese', 'Mongol', 'Manchu', 'Indigenous Taiwanese', 'Native American', 'Korean'}
ERA = {'sangoku': 'China around AD 200, late Han period clothing and lamellar armour.', 'qin': 'China around 250 to 200 BC, Warring States to early Han clothing and laced lamellar armour.',
       'mingqing': 'China between 1590 and 1690, period-accurate clothing.', 'taiwan': 'Taiwan in the 18th and 19th centuries, period-accurate clothing.',
       'republic': 'China in the 1910s and 1920s, period-accurate clothing.', 'lateqing': 'China between 1853 and 1900, period-accurate clothing.', 'sengoku': 'Japan in the 16th century, period-accurate clothing; no face mask.',
       'mongol': 'Eurasia between 1200 and 1280, period-accurate clothing.', 'ww1': 'Europe between 1914 and 1918, plain uniforms without any emblem.', 'napoleon': 'Europe between 1805 and 1815, period-accurate clothing.',
       'usa': 'North America, period-accurate clothing of the decade described, plain and without emblems.', 'russia': 'Russia and its neighbours, period-accurate clothing of the decade described.'}
ANGLE = ['facing the viewer almost straight on', 'turned slightly to the left', 'turned slightly to the right', 'in three-quarter view to the left', 'in three-quarter view to the right']
read = lambda f: [l.strip() for l in open(os.path.join(D, f), encoding='utf-8') if l.strip() and not l.startswith('#')]
DONE, rows = set(read('done.txt')), []
for i, l in enumerate(read('people.txt')):
    b, games, era, base, n, eth, look, wear = l.split('|')
    face = (PLAIN if eth in ASIAN else WEST).format(eth=eth)
    rows.append({'batch': int(b), 'status': 'done' if n in DONE else 'todo', 'name_zh': n, 'games': games.split(','), 'base': base, 'ethnicity': eth, 'file': n + '.png',
                 'prompt': f"{LEAD}{look[0].upper()}{look[1:]}. {face} Wearing {wear.replace('; ', '. Background: ', 1)}. {ERA[era]} {STYLE.format(angle=ANGLE[i % len(ANGLE)])}"})
names = [r['name_zh'] for r in rows]
assert len(names) == len(set(names)), [n for n, c in collections.Counter(names).items() if c > 1]
assert DONE <= set(names), 'done.txt 有名單外的圖'
looks = [l.split('|')[6] for l in read('people.txt')]
assert len(looks) == len(set(looks)), '有兩張長相描述相同'
json.dump({'aspect_ratio': '4:5', 'characters': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 通用頭像變化版提示詞', '', '由 `build.py` 產生，請勿手改。批次處理用 `prompts.json`；要單張生圖就複製下面的整段文字。', '']
for b in sorted({r['batch'] for r in rows}):
    c = [r for r in rows if r['batch'] == b]
    md += [f'## 第 {b} 批（{len(c)} 張）', '']
    for r in c: md += [f"### {r['name_zh']}", '', f"存檔：`{r['file']}`", '', '```', r['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print(dict(collections.Counter(r['batch'] for r in rows)), len(rows))
