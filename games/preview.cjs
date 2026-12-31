// 發行分支收錄七款分支遊戲的打包版本。每次同步後可重跑，僅更新預覽站。
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const crops = require('./art/raw/crops.json');
const frames = require('./art/photo-frames.json');
const arrangeField = require('./battle.cjs');
const strategy = require('./strategy.cjs');
const versions = {};
const docs = path.resolve(__dirname, '../docs');
const scenes = path.resolve(__dirname, '../sangoku/scenes');
const openings = {
  chuhan: ['shaqiu', 'jile'],
  zhanguo: ['shangdang', 'alliance'],
  minguo: ['wuchang', 'yuanshao_dies'],
  kangzhan: ['mukden', 'field_plain'],
  mingmo: ['busan', 'capital_move'],
  taiwan: ['luermen', 'sun_ce'],
  sengoku: ['yoshimoto', null], // 開場圖由遊戲自己的 tools/build_scenes.py 合成
};
const hash = buf => createHash('md5').update(buf).digest('hex').slice(0, 8);
const read = file => fs.readFileSync(file, 'utf8');
function replace(text, pattern, fn) {
  if (!pattern.test(text)) throw new Error('找不到預覽版樣板段落 ' + pattern);
  return text.replace(pattern, fn);
}

// 同一套肖像程式同時提供各分支及預覽站，嵌在人物資源清單之後。
function portraits(html, game) {
  const src = require('./portraits.cjs').source(game);
  const marker = '/* portraits/looks.js */';
  if (html.includes(marker)) {
    return replace(html, /\/\* portraits\/looks\.js \*\/[\s\S]*?(?=<\/script>)/, () => marker + '\n' + src);
  }
  html = html.replace(/\/\* 系列肖像 \*\/[\s\S]*?\/\* 肖像結束 \*\/\n/, '');
  return replace(html, /\/\* portraits\/manifest.js \*\/\n[^\n]+\n/, block =>
    block + '/* 系列肖像 */\n' + src + '/* 肖像結束 */\n');
}

// 西洋與蒙古各款由 europe/build.js 打包，這裡只取內容雜湊，讓大廳的版本號跟著變
for (const g of ['ww1', 'ww2', 'napoleon', 'usa', 'mongol', 'russia']) versions[g] = hash(fs.readFileSync(path.join(docs, g, 'preview/index.html')));

const covers = { sanguo: 'scenes/chibi_fire.jpg?v=' + hash(fs.readFileSync(path.join(docs, 'preview/scenes/chibi_fire.jpg'))) };
for (const [game, [event, base]] of Object.entries(openings)) {
  const dir = path.join(docs, game, 'preview');
  const index = path.join(dir, 'index.html');
  const original = read(index);
  let html = strategy.preview(original, game);
  // 已用 games/port.cjs 移植進原始碼的遊戲：預覽版本身就有新美術，只取封面，不再事後修補
  if (html.includes('/* portraits/looks.js */') || html.includes('/* 系列戰場 */')) {
    const m = html.match(/TK\.SCENE_FILES = (\{[^\n]*?\});/);
    const files = m ? JSON.parse(m[1]) : {};
    if (!files[event]) throw new Error(game + ' 的預覽版缺少開場圖 ' + event);
    html = portraits(html, game);
    covers[game] = files[event];
    versions[game] = hash(html);
    if (original !== html) fs.writeFileSync(index, html);
    continue;
  }
  html = html.replace(/>預覽版 \d{4}\/\d+\/\d+\s+\d+:\d+<\/div>/, '>美術預覽版</div>');
  // 直式畫面優先保留燭火、城樓或帆船，避免畫面中央的柱子佔滿螢幕。
  const focus = { chuhan: 77, minguo: 33, taiwan: 38 }[game];
  if (focus) {
    html = html.replace(/<style id="opening-focus">.*?<\/style>\n/, '');
    html = replace(html, /<\/head>/, () =>
      `<style id="opening-focus">body.mobile .scene-bg[style*="scenes/${event}."] { background-position: ${focus}% center; }</style>\n</head>`);
  }
  if (!html.includes("id: '" + event + "'")) throw new Error('找不到事件 ' + event);
  let art = fs.readFileSync(path.join(scenes, base + '.jpg'));
  const railway = event === 'mukden';
  if (railway) {
    art = read(path.join(__dirname, 'art/railway.svg')).replace('PLAIN_URI', 'data:image/jpeg;base64,' + art.toString('base64'));
  }
  const rel = 'scenes/' + event + (railway ? '.svg' : '.jpg');
  fs.writeFileSync(path.join(dir, rel), art);
  covers[game] = rel + '?v=' + hash(art);
  html = replace(html, /TK\.SCENE_FILES = (\{[^\n]*?\});/, (_, json) => {
    const files = JSON.parse(json);
    files[event] = covers[game];
    return 'TK.SCENE_FILES = ' + JSON.stringify(files) + ';';
  });
  html = portraits(html, game);
  if (game === 'minguo' || game === 'kangzhan') {
    html = replace(html, /TK\.PORTRAIT_FILES = (\{[^\n]*?\});/, (_, json) => {
      const files = JSON.parse(json);
      for (const name of Object.keys({...frames, ...crops})) {
        if (!files[name]) continue;
        for (const key of [name, name + '_head']) {
          const file = 'portraits/' + key + '.jpg';
          files[key] = encodeURI(file) + '?v=' + hash(fs.readFileSync(path.join(dir, file)));
        }
      }
      return 'TK.PORTRAIT_FILES = ' + JSON.stringify(files) + ';';
    });
  }
  if (['mingmo', 'taiwan', 'minguo', 'kangzhan'].includes(game)) {
    const modern = game === 'minguo' || game === 'kangzhan';
    // 海面圖：每款遊戲各自複製一份到自己的 scenes/，不跨資料夾讀三國的檔案
    const coast = fs.readFileSync(path.join(scenes, 'baima.jpg'));
    fs.writeFileSync(path.join(dir, 'scenes/coast.jpg'), coast);
    const css = read(path.join(__dirname, 'art/battle.css')).replace('url("scenes/coast.jpg")', `url("scenes/coast.jpg?v=${hash(coast)}")`);
    html = html.replace(/<style id="series-battle">[\s\S]*?<\/style>\n/, '')
      .replace(/\/\* 系列戰場 \*\/[\s\S]*?\/\* 戰場結束 \*\/\n/, '');
    html = replace(html, /<\/head>/, () => '<style id="series-battle">\n' + css + '</style>\n</head>');
    html = replace(html, /const field = h\('div', \{ class: 'battlefield'[^\n]+\n/, line =>
      line + '/* 系列戰場 */\n(' + arrangeField + ')(field, cityObj, ' + modern + ');\n/* 戰場結束 */\n');
  }
  versions[game] = hash(html);
  fs.writeFileSync(index, html);
}

// 預覽大廳繼承正式大廳的文案和存檔鍵，主要按鈕只進入預覽版。
const hub = path.join(docs, 'games');
const target = path.join(hub, 'preview');
fs.mkdirSync(target, { recursive: true });
let page = read(path.join(hub, 'index.html'))
  .replace('<title>', '<title>【預覽】')
  .replace('原創回合制策略遊戲。選一個時代開始，自動存檔各自保存。', '系列預覽版　｜　選擇時代，試用新地圖與武將搜尋。')
  .replace('「預覽版」是開發中的最新內容，可能還在調整。', '本頁為預覽版，遊戲與正式版共用自動存檔。')
  .replace('minmax(320px, 1fr)', 'minmax(min(100%, 320px), 1fr)')
  .replace(/const VER = '[^']+'/, "const VER = '" + hash(JSON.stringify([covers, versions])) + "'")
  .replace(/(id: '([a-z0-9]+)', name: '[^']+', path: ')([^']+)('.*?cover: ')[^']+'(, era:)/g,
    (all, prefix, game, url, mid, end) => {
      const path = '../' + url + 'preview/';
      // 西洋款的封面放在大廳自己的 covers/（地圖截圖），不在遊戲資料夾裡
      const own = all.match(/cover: '(covers\/[^']+)'/);
      if (own) return prefix + path + mid + '../' + own[1] + "'" + end;
      if (!covers[game]) throw new Error('缺少封面 ' + game);
      return prefix + path + mid + path + covers[game] + "'" + end;
    });
// 只有預覽版的遊戲（early）：路徑本來就指向預覽版，只要改成從 games/preview/ 出發
page = page.replace(/(early: true, name: '[^']+', path: ')([^']+)(', key: '[^']+', cover: ')([^']+)'/g, "$1../$2$3../$4'");
page = replace(page, /<div class="acts">.*<\/div>/, () =>
  '<div class="acts"><a class="play" href="${g.path}index.html?v=${VER}">${sv ? "繼續" : "開始"}預覽</a></div>');
fs.writeFileSync(path.join(target, 'index.html'), page);
