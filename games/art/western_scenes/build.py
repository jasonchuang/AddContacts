#!/usr/bin/env python3
"""由 scenes_*.txt 產生 prompts.json（歐洲各款與美國統一的事件背景）。已完成的寫進 done.txt（格式：遊戲/檔名）。"""
import glob, json, os
D = os.path.dirname(os.path.abspath(__file__))
STYLE = ("Painted background art for an original historical strategy game, cel-shaded with painterly detail, period-accurate {place} setting, cinematic wide landscape composition, rich atmosphere and lighting. "
         "No people in the foreground (at most tiny distant silhouettes), no gore, no flags, no political symbols, no text, no letters, no watermark, no user interface. "
         "Keep the lower third calm and slightly darker (a dialogue box will cover it) and leave the left and right edges uncluttered (character portraits will stand there). "
         "Do not imitate any existing game or film. Landscape 3:2, at least 1536x1024.")
PLACE = {'usa': 'North American'}
done = os.path.join(D, 'done.txt')
DONE = {l.strip() for l in open(done, encoding='utf-8') if l.strip() and l[0] != '#'} if os.path.exists(done) else set()
out = []
for f in sorted(glob.glob(os.path.join(D, 'scenes_*.txt'))):
    game = os.path.basename(f)[7:-4]
    for l in open(f, encoding='utf-8'):
        if l.strip() and l[0] != '#':
            k, use, d = l.strip().split('|')
            out.append({'status': 'done' if f'{game}/{k}' in DONE else 'todo', 'game': game, 'file': f'{game}/{k}.png', 'use': use, 'prompt': f'{d[0].upper()}{d[1:]}. ' + STYLE.replace('{place}', PLACE.get(game, 'European'))})
assert len({x['file'] for x in out}) == len(out)
json.dump({'aspect_ratio': '3:2', 'scenes': out}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), '張')
