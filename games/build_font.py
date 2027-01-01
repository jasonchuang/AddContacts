#!/usr/bin/env python3
"""七款分支遊戲的預覽版字型：依打包好的網頁裡實際出現的字重新抽字（走動戰場等共用功能的字，分支自己的字型沒有）。

執行：python3 games/build_font.py <chuhan|zhanguo|…>（先跑 node games/preview.cjs；從分支同步新的預覽版後也要重跑）
輸出：docs/<遊戲>/preview/fonts/body.woff2、kai.woff2，並更新網頁裡的版本號
"""
import hashlib
import importlib.util
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
game = sys.argv[1]
site = os.path.join(ROOT, 'docs', game, 'preview')
page = os.path.join(site, 'index.html')
spec = importlib.util.spec_from_file_location('font', os.path.join(ROOT, 'europe/tools/build_font.py'))
font = importlib.util.module_from_spec(spec)
spec.loader.exec_module(font)
font.OUT = os.path.join(site, 'fonts')
with open(page, encoding='utf-8') as f:
    html = f.read()
chars = {c for c in html + font.EXTRA if ord(c) >= 0x20 and not 0xD800 <= ord(c) <= 0xDFFF}
bad = [src['out'] for src in font.SOURCES if font.build(src, chars)]
for src in font.SOURCES:
    with open(os.path.join(font.OUT, src['out']), 'rb') as f:
        v = hashlib.md5(f.read()).hexdigest()[:8]
    html = re.sub(re.escape('fonts/' + src['out']) + r'\?v=[0-9a-f]+', f'fonts/{src["out"]}?v={v}', html)
with open(page, 'w', encoding='utf-8') as f:
    f.write(html)
sys.exit(1 if bad else 0)
