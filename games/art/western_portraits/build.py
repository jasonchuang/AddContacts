#!/usr/bin/env python3
"""由 people*.txt（一款一份）與 done.txt 產生 prompts.json、prompts.md。改畫風只改下面的 STYLE／FACE／ERA，再執行一次。"""
import collections, glob, json, os
D = os.path.dirname(os.path.abspath(__file__))
# 最重要的一句：外國人要有外國人的臉（使用者指出目前都是東亞臉）
FACE = ("The person is {eth}: draw clearly {eth} facial features, bone structure, nose, eye shape, eye colour and natural skin tone; "
        "the person must not look East Asian and must not look like a Japanese or Chinese character in a foreign uniform.")
# 日本人物（太平洋劇本）：不套「不得像東亞人」那句
FACE_JP = "The person is Japanese: natural Japanese facial features and skin tone, realistic and dignified, not a stereotype."
# 原住民與女性、黑人人物（美國統一）：畫成有尊嚴的個人，不用刻板印象
FACE_NATIVE = ("The person is {eth}: a real, individual historical person with natural Indigenous facial features and skin tone, realistic and dignified, not a stereotype; "
               "no war paint, no large feathered war bonnet, no weapon, no fierce shouting expression, and clothing only as described.")
FACE_PLAIN = "The person is {eth}: natural {eth} facial features and skin tone, realistic, individual and dignified, not a stereotype."
NATIVE = ('Native American', 'Cherokee', 'Comanche', 'Indigenous Mexican')
PLAIN = ('African American', 'Native Hawaiian', 'Mestizo', 'Mongol', 'Khitan', 'Manchu', 'Siberian Tatar', 'Turkic')  # 蒙古、滿、契丹、突厥系人物本來就是亞洲人的臉
def face(eth):
    if eth == 'Japanese': return FACE_JP
    if any(k in eth for k in PLAIN): return FACE_PLAIN.format(eth=eth)
    if any(k in eth for k in NATIVE): return FACE_NATIVE.format(eth=eth)
    return FACE.format(eth=eth)
STYLE = ("Hand-drawn cel-shaded illustrated character portrait for an original historical strategy game. "
         "Crisp dark ink contour lines, warm cel shading, painted background, realistic adult proportions, dignified and human; "
         "not a monster, not a demon, no glowing eyes, not grotesque, not a caricature, not a photograph, no oversized anime eyes. "
         "Vertical 4:5 composition, single person only, chest-up bust, face in three-quarter view, face fully visible, "
         "centre of the face horizontally centred and about one third from the top, the whole head and headgear inside the frame. "
         "Original character design: do not imitate any existing game, comic or film. "
         "No flags, no political symbols, no text, no letters, no name plate, no signature, no watermark, no border, no extra people.")
ERA = {'ww1': 'Europe and the Near East between 1914 and 1918, period-accurate clothing of the nation described.',
       'ww2': 'Europe, North Africa and the Pacific between 1939 and 1945, period-accurate clothing of the nation described; every uniform is plain, with no emblems, no badges with symbols, no political insignia and no armband.',
       'napoleon': 'Europe between 1805 and 1815, period-accurate Napoleonic-era clothing of the nation described.',
       'minguo': 'China between 1856 and 1901: period-accurate Western clothing of the nation and decade described.',
       'usa': 'North America between 1775 and 1890: period-accurate clothing that matches the person and decade described; Civil War coats are plain, with no emblems.',
       'mongol': 'Eurasia between 1189 and 1276: period-accurate medieval clothing of the people described; no crowns with crosses, no religious symbols.',
       'russia': 'Russia and its neighbours between 1581 and 1855: the clothing must match the person and decade described.',
       'taiwan': 'Taiwan between 1624 and 1895: the clothing must match the person and decade described.'}
REF = 'docs/taiwan/portraits/_通用近代武將.jpg'
NOTE = {1: '全部通用圖（最先做）與一戰最重要的人物', 2: '一戰的主要將領、政治人物', 3: '一戰的其他將領', 4: '二戰（歐洲與太平洋）的主要人物', 5: '二戰的其他人物', 6: '拿破崙時代的主要人物', 7: '拿破崙時代的其他人物', 8: '美國統一的主要人物', 9: '美國統一的其他人物', 10: '台灣與民國遊戲的西洋人物（歐美四款做完再做）',
        11: '蒙古與俄羅斯的通用圖（這兩款的人物目前只有名字牌，優先做）', 12: '蒙古帝國的主要人物', 13: '俄羅斯帝國的主要人物'}
read = lambda f: [l.strip() for l in open(os.path.join(D, f), encoding='utf-8') if l.strip() and not l.startswith('#')]
DONE = set(read('done.txt'))
rows = []
for l in [l for f in ['people.txt', 'people_ww2.txt', 'people_pacific.txt', 'people_napoleon.txt', 'people_qing.txt', 'people_usa.txt', 'people_mongol.txt', 'people_russia.txt'] for l in read(f)]:
    b, game, n, eth, look, wear = l.split('|')
    rows.append({'batch': int(b), 'status': 'done' if n in DONE else 'todo', 'name_zh': n, 'games': [game], 'ethnicity': eth, 'file': n + '.png', 'reference': REF,
                 'prompt': f"{look[0].upper()}{look[1:]}. {face(eth)} Wearing {wear.replace('; ', '. Background: ', 1)}. {ERA[game]} {STYLE}"})
names = [x['name_zh'] for x in rows]
assert len(names) == len(set(names)), [n for n, c in collections.Counter(names).items() if c > 1]
assert DONE <= set(names), 'done.txt 有名單外的人'
rows.sort(key=lambda x: (x['batch'], x['name_zh'] != '通用_西洋近代武將', not x['name_zh'].startswith('通用_')))  # 第一張是之後的畫風參考圖，接著是其他通用圖
json.dump({'aspect_ratio': '4:5', 'characters': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 西洋人物頭像提示詞', '', '由 `build.py` 產生，請勿手改。批次處理用 `prompts.json`；要單張生圖就複製下面的整段文字。', '']
for b, t in NOTE.items():
    c = [x for x in rows if x['batch'] == b]
    md += [f"## 第 {b} 批：{t}（{len(c)} 張，待生 {sum(x['status'] == 'todo' for x in c)} 張）", '']
    for x in c:
        md += [f"### {x['name_zh']}{'（已完成，跳過）' if x['status'] == 'done' else ''}", '', f"存檔：`{x['file']}`", '', '```', x['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print({b: sum(x['batch'] == b for x in rows) for b in NOTE}, len(rows))
