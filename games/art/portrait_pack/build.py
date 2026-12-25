#!/usr/bin/env python3
"""由 people.txt 與 done.txt 產生 prompts.json、prompts.md。改畫風只改下面的 STYLE／ERA，再執行一次。"""
import collections, json, os
D = os.path.dirname(os.path.abspath(__file__))
STYLE = ("Hand-drawn anime-style cel-shaded character portrait for an original historical strategy game. "
         "Crisp dark ink contour lines, warm cel shading, painted background, natural human proportions and natural skin tones, dignified and human; "
         "not a monster, not a demon, no glowing eyes, not grotesque, not a caricature, not a photograph. "
         "Vertical 4:5 composition, single person only, chest-up bust, face in three-quarter view, face fully visible, "
         "centre of the face horizontally centred and about one third from the top, the whole head and headgear inside the frame. "
         "Original character design: do not imitate any existing game, comic or film. "
         "No text, no letters, no Chinese characters, no name plate, no signature, no watermark, no border, no extra people.")
ERA = {
    'zhanguo': 'Clothing and armour of the late Warring States period of China, around 250 BC.',
    'chuhan': 'Clothing and armour of the late Qin and early Han period of China, around 206 BC.',
    'mingmo': 'East Asia around 1592 to 1680: the costume must match the nation described (Ming, Manchu, Joseon Korean, Mongol or Japanese); no Three Kingdoms or Han-dynasty clothing.',
    'taiwan': 'Taiwan between 1626 and 1930: the costume must match the person and decade described; no Three Kingdoms or Han-dynasty clothing.',
    'qing': 'China and Japan between 1853 and 1901, period-accurate clothing; Qing officials have a shaved forehead and a queue, Taiping people have long unshaven hair; no Three Kingdoms or Han-dynasty clothing.',
    'minguo': 'China in the 1910s and 1920s, period-accurate clothing.',
    'kangzhan': 'China in the 1930s and 1940s, period-accurate clothing, no flags and no political symbols.',
    'sengoku': 'Japan in the 16th century, period-accurate clothing.',
}
REF = {'old': 'sangoku/art/raw/曹操.png', 'new': 'docs/minguo/portraits/孫中山.jpg'}
NOTE = {1: '最重要的人物', 2: '各時代的通用圖', 3: '其他君主與常見人物', 4: '民國遊戲的清末劇本'}
read = lambda f: [l.strip() for l in open(os.path.join(D, f), encoding='utf-8') if l.strip() and not l.startswith('#')]
DONE = set(read('done.txt'))
rows = []
for l in read('people.txt'):
    b, games, n, en, d = l.split('|')
    games = games.split(',')
    rows.append({'batch': int(b), 'status': 'done' if n in DONE else 'todo', 'name_zh': n, 'games': ['minguo' if g == 'qing' else g for g in games], 'file': n + '.png',
                 'reference': REF['new' if games[0] in ('minguo', 'kangzhan', 'qing') else 'old'],
                 'prompt': f"{(en + ', ') if en else ''}{d}. {ERA[games[0]]} {STYLE}"})
names = [x['name_zh'] for x in rows]
assert len(names) == len(set(names)), [n for n, c in collections.Counter(names).items() if c > 1]
assert DONE <= set(names), 'done.txt 有名單外的人'
json.dump({'aspect_ratio': '4:5', 'characters': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 頭像提示詞', '', '由 `build.py` 產生，請勿手改。批次處理用 `prompts.json`；要單張生圖就複製下面的整段文字。', '']
for b, t in NOTE.items():
    c = [x for x in rows if x['batch'] == b]
    md += [f"## 第 {b} 批：{t}（{len(c)} 張，待生 {sum(x['status'] == 'todo' for x in c)} 張）", '']
    for x in c:
        md += [f"### {x['name_zh']}{'（已完成，跳過）' if x['status'] == 'done' else ''}", '', f"存檔：`{x['file']}`", '', '```', x['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print({b: sum(x['batch'] == b for x in rows) for b in NOTE}, len(rows))
