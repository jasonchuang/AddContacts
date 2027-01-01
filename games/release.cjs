// 三國以外的十三款發布正式版：把測過的預覽版（docs/<遊戲>/preview/）升級成正式版（docs/<遊戲>/）。
// 預覽版已包含各分支原始碼與系列共用功能（勢力圖、武將搜尋、戰場），直接升級才不會漏東西。
// 執行：node games/release.cjs [遊戲…]（不寫就 ALL 全部）；--check 只檢查正式版是不是最新，不寫檔。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { createHash } = require('node:crypto');
const docs = path.resolve(__dirname, '../docs');
const ALL = ['chuhan', 'zhanguo', 'mingmo', 'taiwan', 'minguo', 'kangzhan', 'sengoku', 'ww2', 'ww1', 'napoleon', 'usa', 'mongol', 'russia'];
const EARLY = []; // 還沒有正式版、大廳直接連預覽版的遊戲（大廳那一筆要加 early: true）
const args = process.argv.slice(2), check = args.includes('--check');
const games = args.filter(a => !a.startsWith('--'));
for (const g of games) if (!ALL.includes(g)) throw Error('沒有這款遊戲：' + g);

// 拿掉預覽版的標題字樣與左下角標籤，其他內容不動
function official(game) {
  let html = fs.readFileSync(path.join(docs, game, 'preview/index.html'), 'utf8');
  for (const re of [/【預覽】(?=[^<]*<\/title>)/, /<div style="position:fixed;left:6px;bottom:6px;[^>]*>[^<]*預覽版[^<]*<\/div>\n?/]) {
    if (!re.test(html)) throw Error(game + ' 找不到預覽版標記 ' + re);
    html = html.replace(re, '');
  }
  return html;
}
let stale = 0;
for (const game of games.length ? games : ALL) {
  const from = path.join(docs, game, 'preview'), to = path.join(docs, game), html = official(game);
  const live = path.join(to, 'index.html');
  const now = fs.existsSync(live) ? fs.readFileSync(live, 'utf8') : ''; // 新遊戲第一次發布時還沒有正式版
  if (check) {
    const ok = now === html;
    if (!ok) stale++;
    console.log((ok ? '最新　' : '落後　') + game);
    continue;
  }
  // 素材資料夾整個換成預覽版的（這些資料夾都是打包產物）
  for (const dir of ['audio', 'fonts', 'portraits', 'scenes', 'sprites']) {
    fs.rmSync(path.join(to, dir), { recursive: true, force: true });
    if (fs.existsSync(path.join(from, dir))) fs.cpSync(path.join(from, dir), path.join(to, dir), { recursive: true });
  }
  fs.writeFileSync(path.join(to, 'index.html'), html);
  console.log(`已發布正式版：docs/${game}/index.html（${(html.length / 1024).toFixed(0)} KB）`);
}
// 正式大廳的版本號跟著內容變，避免瀏覽器讀到舊版快取
if (!check) {
  const hub = path.join(docs, 'games/index.html');
  const ver = createHash('md5').update([...ALL, ...EARLY.map(g => g + '/preview')].map(g => fs.readFileSync(path.join(docs, g, 'index.html'))).join()).digest('hex').slice(0, 8);
  fs.writeFileSync(hub, fs.readFileSync(hub, 'utf8')
    .replace(/const VER = '[^']+'/, `const VER = '${ver}'`)
    // 封面圖換過時，網址的雜湊也要跟著換
    .replace(/cover: '([^'?]+)\?v=[^']*'/g, (_, f) => `cover: '${f}?v=${createHash('md5').update(fs.readFileSync(path.join(docs, 'games', f))).digest('hex').slice(0, 8)}'`));
}
process.exit(stale ? 1 : 0);
