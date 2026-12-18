// 把美術預覽版（games/preview.cjs 事後修補的內容）移植進各遊戲分支的原始碼。
// 用法：node games/port.cjs <分支工作目錄> <遊戲>
//   例：node games/port.cjs ../chuhan-worktree chuhan
// 可重複執行：每段都用標記包起來，重跑時先移除舊的再寫入。
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const looks = require('./art/looks.json');
const frames = require('./art/photo-frames.json');
const crops = require('./art/raw/crops.json');
const arrangeField = require('./battle.cjs');
const strategy = require('./strategy.cjs');

const [tree, game] = process.argv.slice(2);
if (!tree || !game) { console.error('用法：node games/port.cjs <分支工作目錄> <遊戲>'); process.exit(1); }
const root = path.resolve(tree, game);
const site = path.resolve(__dirname, '..');
const sgScenes = path.join(site, 'sangoku/scenes');
const openings = {
  chuhan: ['shaqiu', 'jile'], zhanguo: ['shangdang', 'alliance'], minguo: ['wuchang', 'yuanshao_dies'],
  kangzhan: ['mukden', 'field_plain'], mingmo: ['busan', 'capital_move'], taiwan: ['luermen', 'sun_ce'],
};
const focus = { chuhan: 77, minguo: 33, taiwan: 38 }[game];
const battle = ['mingmo', 'taiwan', 'minguo', 'kangzhan'].includes(game);
const modern = game === 'minguo' || game === 'kangzhan';
const read = (f) => fs.readFileSync(f, 'utf8');
const write = (f, s) => fs.writeFileSync(f, s);
function block(text, start, end, body) {
  const re = new RegExp(`\\n?${start.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}[\\s\\S]*?${end.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\n`);
  return text.replace(re, '\n') + (body ? `${start}\n${body}${end}\n` : '');
}

// 1) 開場事件背景
const [event, base] = openings[game];
const sceneOut = path.join(root, 'scenes', event + '.jpg');
if (event === 'mukden') {
  // 鐵路夜景是 SVG 疊在平原圖上；遊戲的背景清單只收 jpg/png，所以先轉成 jpg
  const plain = fs.readFileSync(path.join(sgScenes, base + '.jpg')).toString('base64');
  const svg = read(path.join(__dirname, 'art/railway.svg')).replace('PLAIN_URI', 'data:image/jpeg;base64,' + plain);
  const tmp = path.join(require('node:os').tmpdir(), 'mukden.svg');
  write(tmp, svg);
  execFileSync('node', ['-e', `
    const { chromium } = require('playwright');
    (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.goto('file://' + ${JSON.stringify(tmp)}); await p.screenshot({ path: ${JSON.stringify(sceneOut)}, type: 'jpeg', quality: 85 });
      await b.close(); })();`], { stdio: 'inherit' });
} else {
  fs.copyFileSync(path.join(sgScenes, base + '.jpg'), sceneOut);
}

// 2) 樣式：手機開場焦點、戰場
let css = read(path.join(root, 'style.css'));
css = block(css, '/* 系列美術：開場焦點 */', '/* 開場焦點結束 */', focus
  ? `/* 直式畫面優先保留燭火、城樓或帆船，避免畫面中央的柱子佔滿螢幕。 */\nbody.mobile .scene-bg[style*="scenes/${event}."] { background-position: ${focus}% center; }\n` : '');
css = block(css, '/* 系列美術：戰場 */', '/* 戰場結束 */', battle
  // 海面圖網址由程式依 TK.SCENE_FILES.coast 填入 --coast（單檔版沒有外部圖檔時只剩漸層）
  ? read(path.join(__dirname, 'art/battle.css')).replace('url("scenes/coast.jpg")', 'var(--coast, none)') : '');
write(path.join(root, 'style.css'), strategy.styleSource(css));

// 保留各款的地形與兵種，移植系列地圖控制及武將名冊。
for (const [file, transform] of [['mapview', strategy.mapSource], ['ui', strategy.uiSource]]) {
  const src = path.join(root, 'js', file + '.js');
  write(src, transform(read(src), game));
}

// 3) 戰場：海岸船隊與近代廠房城防
if (battle) {
  fs.copyFileSync(path.join(sgScenes, 'baima.jpg'), path.join(root, 'scenes/coast.jpg'));
  const ui = path.join(root, 'js/ui.js');
  let code = read(ui).replace(/\/\* 系列戰場 \*\/[\s\S]*?\/\* 戰場結束 \*\/\n/, '');
  const line = /( *)const field = h\('div', \{ class: 'battlefield'[^\n]+\n/;
  if (!line.test(code)) throw new Error('ui.js 找不到戰場那一行');
  code = code.replace(line, (l, ind) => l
    + `${ind}/* 系列戰場 */\n`
    + `${ind}if (TK.SCENE_FILES && TK.SCENE_FILES.coast) field.style.setProperty('--coast', \`url("\${TK.SCENE_FILES.coast}")\`);\n`
    + `${ind}(${arrangeField.toString().split('\n').join('\n' + ind)})(field, cityObj, ${modern});\n`
    + `${ind}/* 戰場結束 */\n`);
  write(ui, code);
}

// 4) 向量肖像（沒有插畫的人物，用內建肖像繪製器配上各自的特徵）
if (looks[game]) {
  const draw = function drawProfiles(TK, profiles) {
    const files = TK.PORTRAIT_FILES = TK.PORTRAIT_FILES || {};
    if (!TK.Anime || !TK.Portrait) return;
    for (const [name, { color, ...traits }] of Object.entries(profiles)) {
      if (files[name]) continue; // 日後加入同名插畫時，以插畫優先
      const person = { name };
      const style = { ...TK.Portrait.traits(person), ...traits };
      // 讓內建肖像的冷灰底色接近遊戲的暖紙色
      const svg = TK.Anime.svg(person, color, 'full', style)
        .replace('#eef2f8', '#fff2d9').replace('#b9c6d8', '#c4ac8c');
      // 原本的小框會切到下巴，改從同一張半身像取較大的正方形
      const head = svg.replace('width="200" height="250" viewBox="0 0 200 250"',
        'width="148" height="148" viewBox="26 24 148 148"');
      const uri = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      files[name] = uri(svg);
      files[name + '_head'] = files[name + '_head'] || uri(head);
    }
  };
  const body = Object.entries(looks[game]).map(([n, v]) => `  ${JSON.stringify(n)}: ${JSON.stringify(v)},`).join('\n');
  write(path.join(root, 'portraits/looks.js'),
    '/* 系列肖像：沒有插畫的人物，以內建肖像繪製器加上各自的長相特徵（來源 games/art/looks.json）。 */\n'
    + `(${draw.toString()})(globalThis.TK = globalThis.TK || {}, {\n${body}\n});\n`);
  const idx = path.join(root, 'index.html');
  let html = read(idx);
  if (!html.includes('portraits/looks.js')) {
    html = html.replace(/( *)<script src="portraits\/manifest.js"><\/script>\n/, (l, ind) => l + `${ind}<script src="portraits/looks.js"></script>\n`);
    if (!html.includes('portraits/looks.js')) throw new Error('index.html 找不到 portraits/manifest.js');
    write(idx, html);
  }
}

// 5) 照片肖像：重新裁切過的頭像與半身像
if (modern) {
  const src = path.join(site, 'docs', game, 'preview', 'portraits');
  let n = 0;
  for (const name of Object.keys({ ...frames, ...crops })) {
    for (const key of [name, name + '_head']) {
      const f = path.join(src, key + '.jpg');
      const dst = path.join(root, 'portraits', key + '.jpg');
      if (fs.existsSync(f) && fs.existsSync(dst)) { fs.copyFileSync(f, dst); n++; }
    }
  }
  // 換過原圖的五位：原圖與裁切框一併放進分支的 art/raw/
  const rawDir = path.join(root, 'art/raw');
  const branchCrops = JSON.parse(read(path.join(rawDir, 'crops.json')));
  for (const f of fs.readdirSync(path.join(__dirname, 'art/raw'))) {
    const name = path.basename(f, path.extname(f));
    if (!crops[name] || !fs.existsSync(path.join(root, 'portraits', name + '.jpg'))) continue;
    for (const old of fs.readdirSync(rawDir)) if (path.basename(old, path.extname(old)) === name) fs.unlinkSync(path.join(rawDir, old));
    fs.copyFileSync(path.join(__dirname, 'art/raw', f), path.join(rawDir, f));
    branchCrops[name] = crops[name];
  }
  write(path.join(rawDir, 'crops.json'), JSON.stringify(branchCrops, null, 2) + '\n');
  // 頭像框（只重裁頭像的人物），供日後重新匯入時參考
  write(path.join(rawDir, 'head-frames.json'), JSON.stringify(frames, null, 2) + '\n');
  console.log(`已更新照片肖像 ${n} 張`);
}
console.log(`${game}：移植完成（開場 ${event}${focus ? '、手機焦點 ' + focus + '%' : ''}${battle ? '、戰場' : ''}${looks[game] ? '、向量肖像 ' + Object.keys(looks[game]).length + ' 位' : ''}）`);
