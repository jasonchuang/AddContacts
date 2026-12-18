// 將既有的《烽火三國》橫幅立繪打包為額外一套遊戲資源，不覆蓋原圖。
// 用法：node sangoku/tools/fenghuo.js /path/to/無雙/assets
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const layout = require('../art/fenghuo.json');
if (!process.argv[2]) throw new Error('請指定《烽火三國》的 assets 路徑');
const out = path.join(__dirname, '..', 'portraits');
const packed = new Map();
for (const [name, [key, cx, cy, size]] of Object.entries(layout)) {
  const input = path.resolve(process.argv[2], 'cel-' + key + '.png');
  const bytes = fs.readFileSync(input);
  if (bytes.toString('ascii', 1, 4) !== 'PNG') throw new Error(input);
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  if (!(cx > 0 && cx < 1 && cy > 0 && cy < 1 && size > 0 && size <= 1 && w >= h))
    throw new Error('構圖參數或原圖比例有誤：' + name);
  const even = n => 2 * Math.floor(n / 2);
  for (const head of [false, true]) {
    const width = even(head ? h * size : h * .8);
    const height = head ? width : even(h);
    const x = even(Math.max(0, Math.min(w - width, cx * w - width / 2)));
    const y = even(Math.max(0, Math.min(h - height, cy * h - height / 2)));
    const args = ['-quiet', '-q', head ? 88 : 86, '-m', 6, '-sharp_yuv',
      '-crop', x, y, width, height, '-resize', head ? 256 : 480, head ? 256 : 600, input, '-o', '-'];
    const buf = execFileSync('cwebp', args.map(String));
    if (buf.toString('ascii', 8, 12) !== 'WEBP') throw new Error('編碼失敗：' + name);
    packed.set('烽火_' + name + (head ? '_head' : '') + '.webp', buf);
  }
}
// 所有檔案都可讀再寫出，避免缺圖時只更新部分人物。
for (const [name, buf] of packed) fs.writeFileSync(path.join(out, name), buf);
console.log('已打包 ' + packed.size + ' 張遊戲用肖像');
