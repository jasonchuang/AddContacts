// 一騎討場打包：把 duel3d/ 的網頁檔複製到 docs/duel3d/preview/（網址加上內容雜湊，避免瀏覽器用到舊檔）
// 執行：node duel3d/build.cjs [--release]（--release 輸出到 docs/duel3d/ 正式版）
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const src = __dirname;
const out = path.join(src, '..', 'docs', 'duel3d', process.argv.includes('--release') ? '' : 'preview');
const hash = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(src, f))).digest('hex').slice(0, 8);
fs.rmSync(path.join(out, 'assets'), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
// js、css 加上 ?v=雜湊
html = html.replace(/(src|href)="([\w.-]+\.(?:js|css))"/g, (_, attr, f) => { fs.copyFileSync(path.join(src, f), path.join(out, f)); return `${attr}="${f}?v=${hash(f)}"`; });
// 線上對戰用三國的連線模組（js/netconfig.js、js/net.js）：複製過來，放在 duel.js 前面
{
  const js = path.join(src, '..', 'sangoku', 'js');
  const tags = ['netconfig.js', 'net.js'].map((f) => {
    const buf = fs.readFileSync(path.join(js, f));
    fs.writeFileSync(path.join(out, f), buf);
    return `<script src="${f}?v=${crypto.createHash('md5').update(buf).digest('hex').slice(0, 8)}"></script>`;
  }).join('');
  html = html.replace(/<script src="duel\.js/, tags + '<script src="duel.js');
}
// 素材：材質與立繪的網址也加上雜湊
const assets = fs.readdirSync(path.join(src, 'assets'));
for (const f of assets) fs.copyFileSync(path.join(src, 'assets', f), path.join(out, 'assets', f));
const ver = crypto.createHash('md5').update(assets.map((f) => f + hash('assets/' + f)).join()).digest('hex').slice(0, 8);
html = html.replace("'assets/'+k+'.webp'", `'assets/'+k+'.webp?v=${ver}'`);
fs.writeFileSync(path.join(out, 'index.html'), html);
const size = fs.readdirSync(out).concat(assets.map((f) => 'assets/' + f)).filter((f) => fs.statSync(path.join(out, f)).isFile()).reduce((t, f) => t + fs.statSync(path.join(out, f)).size, 0);
console.log(`已輸出 ${path.relative(path.join(src, '..'), out)}/（${(size / 1048576).toFixed(1)} MB）`);
