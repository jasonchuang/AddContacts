#!/usr/bin/env python3
"""產生 prompts.json、prompts.md（各地的戰場背景與攻城對象，#80）。改完再執行一次。"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
LEAD = 'Soft hand-painted watercolor animation style background art for a historical strategy game, warm natural palette, thin delicate linework, painterly brush-stroke sky with visible paper texture, gentle lighting. '
NO = ' No people, no soldiers, no animals, no vehicles, no flags, no text, no letters, no watermark, no border. Original design, not copied from any existing game or film.'
FIELD = (' Ultra-wide panoramic battlefield landscape, aspect ratio 3:1, 1800x600. The horizon is about one third from the top; all landmarks stay small and far away on the horizon line. '
         'The lower two thirds is one wide, flat, open stretch of ground with soft even texture and no objects, no trees, no rocks, no buildings, no puddles and no path, because small soldier figures will stand on it. Keep the far right 15 percent simple.')
WALL = (' One single structure seen at a slight angle, its front turned toward the LEFT, standing upright and complete inside the picture with a small margin. Isolated on a plain pure white background: no ground, no shadow, no sky, no smoke, no fire. '
        'Nothing on the structure is pure white; the lightest parts are light grey or cream.')
SAME = 'The same structure as in the attached picture, same position, same size and same drawing style, now '
F = {  # 組 → (中文, 用在哪幾款, 年代與地方, {地形: (批次, 中文, 描述)})
  'europe': ('歐洲', 'napoleon,ww1,ww2,russia,mongol', 'Central and Western Europe, a view that fits any year from 1240 to 1945.', {
    'plain': (1, '平原', 'golden stubble field, low rolling hills, a distant village with a small church steeple and rows of poplar trees'),
    'river': (1, '河邊', 'short green meadow, a broad calm river along the horizon with willows and a faraway stone bridge'),
    'mountain': (1, '山地', 'flat alpine meadow, steep grey limestone peaks with patches of snow and dark fir forests in the distance'),
    'snow': (1, '冬季', 'flat snowy field, bare oak trees and a small snow-covered village with a steeple far away, pale grey sky')}),
  'japan': ('日本', 'sengoku', 'Japan in the 16th century.', {
    'plain': (1, '平原', 'dry harvested rice fields, low wooded hills, a few thatched farmhouses and pine trees far away'),
    'river': (1, '河邊', 'pale gravel and short grass river bank, a clear shallow river along the horizon, green hills and bamboo beyond'),
    'mountain': (1, '山地', 'flat grassy basin surrounded by steep cedar-covered mountains with drifting mist'),
    'snow': (1, '冬季', 'flat snowy field, snow-covered pines and a distant white mountain range, light snowfall')}),
  'america': ('北美', 'usa', 'North America between 1775 and 1890.', {
    'plain': (1, '平原', 'wide golden-green prairie grass, a split-rail fence and a lone wooden barn very far away, big open sky'),
    'river': (1, '河邊', 'short green river meadow, a very wide brown river along the horizon with cottonwood trees'),
    'mountain': (2, '山地', 'flat dry high plain with pale grass, jagged blue Rocky Mountains far away'),
    'snow': (2, '冬季', 'flat snowy field, leafless maple wood and a small log cabin far away, cold clear sky')}),
  'pacific': ('太平洋島嶼', 'ww2,kangzhan', 'A tropical Pacific island in the 1940s.', {
    'beach': (1, '海灘', 'broad pale sand flat, turquoise lagoon and a line of surf along the horizon, a few leaning coconut palms far at the edges'),
    'jungle': (1, '叢林', 'flat trampled clearing of short grass and brown earth, dense dark green jungle wall and a hazy volcanic ridge far away')}),
  'steppe': ('草原', 'mongol,russia', 'The Eurasian steppe, a view that fits any year from 1200 to 1850.', {
    'plain': (1, '平原', 'endless short green-gold grassland, very low soft hills on the horizon, enormous sky with streaked clouds'),
    'river': (2, '河邊', 'short grass river flat, a silver winding river and low willows along the horizon'),
    'mountain': (2, '山地', 'flat grassy valley, long bare blue mountain range with snowy tops far away'),
    'snow': (2, '冬季', 'flat windswept snow with faint yellow grass tips, pale empty horizon, cold blue light')}),
  'desert': ('沙漠與中東', 'mongol,ww1,ww2,russia', 'Central Asia, the Near East or North Africa, a view that fits any year from 1220 to 1945.', {
    'plain': (2, '平原', 'flat pale stony desert, distant low dunes and a faint line of date palms'),
    'river': (2, '河邊', 'flat dry river bank, a broad green-brown river lined with reeds and palms along the horizon'),
    'mountain': (2, '山地', 'flat dusty valley floor, bare reddish-brown rocky mountains far away under a hazy sky')}),
  'taiwan': ('台灣', 'taiwan', 'Taiwan between 1620 and 1900.', {
    'plain': (1, '平原', 'dry sugar-cane and rice stubble fields, a bamboo windbreak and a few red-tiled farmhouses far away, high green central mountains behind'),
    'coast': (2, '海岸', 'flat sandy coast with short beach grass, a bright blue strait and salt pans along the horizon'),
    'river': (2, '河邊', 'flat grey pebble and short grass river bed, a shallow braided river and low green hills beyond'),
    'mountain': (2, '山地', 'flat grassy terrace surrounded by steep misty subtropical forest mountains')}),
  'modern': ('近代戰線', 'ww1,ww2', '', {
    'mud': (2, '一戰泥濘前線', 'Western Front around 1917: flat brown churned mud with soft even texture, broken tree stumps and tangled wire only as a thin dark line on the far horizon, heavy grey sky'),
    'ruins': (2, '二戰廢墟城市', 'Europe around 1943: flat dusty open square of pale broken paving, roofless brick houses and factory chimneys far away on the horizon, hazy orange-grey sky')}),
}
W = {  # 攻城對象：(批次, 中文, 用在哪幾款, 完好, 損壞)
  'bunker': (1, '碉堡防線', 'ww1,ww2,kangzhan', 'A low wide concrete bunker of the 20th century with a dark horizontal firing slit, rows of stacked sandbags in front and a few posts of barbed wire. Landscape 4:3, 1200x900.', 'heavily damaged: a large hole blown in the front, cracked concrete with bent steel rods, scattered torn sandbags, no people.'),
  'japan_castle': (1, '日式城門', 'sengoku', 'A tall tapering grey stone castle base with a wooden and plaster gate tower and dark tiled roofs on top, a closed heavy wooden gate at the bottom left, 16th-century Japan. Vertical 2:3, 800x1200.', 'heavily damaged: broken roof tiles, collapsed upper storey, scorched beams, the gate smashed open.'),
  'starfort': (1, '歐美要塞', 'napoleon,usa,russia', 'A section of a low thick stone and brick bastion fort wall of the 18th century with cannon openings along the top and a closed oak gate under a round arch. Square 1:1, 1024x1024.', 'heavily damaged: a wide breach in the wall with fallen brick rubble, cracked arch, the oak gate broken open.'),
  'mudbrick': (2, '西域城牆', 'mongol', 'A tall section of a 13th-century Central Asian mud-brick city wall with rounded towers, pointed battlements and a closed wooden gate inside a tall pointed arch. Vertical 2:3, 800x1200.', 'heavily damaged: a collapsed tower, deep cracks, fallen bricks, the gate smashed open.'),
  'palisade': (2, '木寨', 'mongol,russia,usa', 'A section of a wooden fort wall made of tall sharpened logs with a square log watchtower and a closed plank gate. Vertical 2:3, 800x1200.', 'heavily damaged: several logs broken and leaning, scorched timber, the watchtower roof gone, the plank gate torn off.'),
  'redbrick': (2, '台灣磚城', 'taiwan', 'A section of a red-brown brick and coral-stone fortress wall of 17th to 19th century Taiwan with simple battlements, a small guard house with a curved tiled roof and a closed wooden gate under a round arch. Vertical 2:3, 800x1200.', 'heavily damaged: cracked and missing bricks, a broken guard house roof, scorch marks, the gate smashed open.'),
  'gers': (2, '氈帳營地', 'mongol', 'A cluster of three round felt tents with wooden doors and rope bands, surrounded by a low fence of carts and woven hurdles, 13th-century steppe. Landscape 4:3, 1200x900.', 'after a raid: one tent collapsed, torn felt, the carts overturned, the fence broken, no people.'),
}
DONE = {l.strip() for l in open(os.path.join(D, 'done.txt'), encoding='utf-8') if l.strip() and not l.startswith('#')}
rows = []
def add(b, name, zh, games, ref, aspect, prompt): rows.append({'batch': b, 'status': 'done' if name in DONE else 'todo', 'id': name, 'name_zh': zh, 'games': games.split(','), 'file': name + '.png', 'aspect_ratio': aspect, 'reference': ref, 'prompt': prompt})
for s, (zh, games, when, kinds) in F.items():
    for k, (b, name, look) in kinds.items(): add(b, f'field_{s}_{k}', f'{zh}・{name}', games, 'sangoku/scenes/field_plain.jpg', '3:1', f"{LEAD}{when + ' ' if when else ''}{look[0].upper()}{look[1:]}.{FIELD}{NO}")
for k, (b, zh, games, good, bad) in W.items():
    look, size = good.rsplit('. ', 1); asp = '4:3' if '4:3' in size else '1:1' if '1:1' in size else '2:3'
    add(b, f'wall_{k}', f'{zh}・完好', games, 'sangoku/scenes/wall.png', asp, f'{LEAD}{look}. Solid and well maintained. {size}{WALL}{NO}')
    add(b, f'wall_{k}_damaged', f'{zh}・損壞', games, f'games/art/field_pack/inbox/wall_{k}.png', asp, f'{LEAD}{SAME}{bad} {size}{WALL}{NO}')
ids = [r['id'] for r in rows]; assert len(ids) == len(set(ids)) and DONE <= set(ids)
rows.sort(key=lambda r: r['batch'])
json.dump({'images': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
md = ['# 戰場背景與攻城對象提示詞', '', '由 `build.py` 產生，請勿手改。批次處理用 `prompts.json`；要單張生圖就複製下面的整段文字。', '']
for b in (1, 2):
    c = [r for r in rows if r['batch'] == b]; md += [f'## 第 {b} 批（{len(c)} 張）', '']
    for r in c: md += [f"### {r['name_zh']}", '', f"存檔：`{r['file']}`　比例：{r['aspect_ratio']}　參考圖：`{r['reference']}`", '', '```', r['prompt'], '```', '']
open(os.path.join(D, 'prompts.md'), 'w', encoding='utf-8').write('\n'.join(md))
print({b: sum(r['batch'] == b for r in rows) for b in (1, 2)}, len(rows))
