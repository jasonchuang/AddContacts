// 歐洲共用引擎各款的打包：core/（引擎與介面）＋ <遊戲>/（主題、數值、人物、劇本、事件、圖片）。
// 執行：node europe/build.js <ww1|ww2|napoleon|usa|mongol|russia>
//   → <遊戲>/dist/<遊戲>.html（單檔版，圖片與字型內嵌、可離線）
//   → docs/<遊戲>/preview/（預覽版）；正式版用 node games/release.cjs <遊戲> 從預覽版升級
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const strategy = require('../games/strategy.cjs');
const { logicOf, fileOf } = require('./tools/load.js');
const game = process.argv[2];
const CORE = path.join(__dirname, 'core'), OWN = path.join(__dirname, game || '');
if (!game || !fs.existsSync(path.join(OWN, 'theme.js'))) throw new Error('用法：node europe/build.js <ww1|ww2|napoleon|usa|mongol|russia>');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const VIEW = ['icons', 'anime', 'sprite', 'flags', 'portraits', 'mapview', 'scenes', 'audio', 'sound', 'music', 'voice', 'warroom', 'ui'];
const TK = require('./tools/load.js').load(game), TH = TK.THEME;

// SPEC.md 的數值表依 tuning.js 重新產生
const spec = path.join(OWN, 'SPEC.md');
if (fs.existsSync(spec)) {
  const old = fs.readFileSync(spec, 'utf8'), rows = [];
  const walk = (o, p) => { for (const [k, v] of Object.entries(o)) (v && typeof v === 'object' && !Array.isArray(v) ? walk(v, p + k + '.') : rows.push(`| \`${p}${k}\` | ${JSON.stringify(v).replace(/"/g, '')} |`)); };
  walk(TK.TUNING, '');
  const next = old.replace(/<!-- tuning:start -->[\s\S]*<!-- tuning:end -->/, () => `<!-- tuning:start -->\n| 數值 | 目前 |\n|---|---|\n${rows.join('\n')}\n<!-- tuning:end -->`);
  if (next !== old) { fs.writeFileSync(spec, next); console.log('已依 tuning.js 更新 SPEC.md 的數值表'); }
}

// 素材：core 的共用圖加上各款自己的圖（同名時以各款為準）
function assets(dir, re) {
  const map = {};
  for (const root of [CORE, OWN]) {
    const d = path.join(root, dir);
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort()) if (re.test(f)) map[path.basename(f, path.extname(f))] = path.join(d, f);
  }
  return map;
}
const names = new Set(Object.keys(TK.PEOPLE.STATS));
const portraits = Object.fromEntries(Object.entries(assets('portraits', /\.(jpg|png|webp)$/)).filter(([k]) => /^(_|通用_)/.test(k) || names.has(k.replace(/_head$/, ''))));
const scenes = assets('scenes', /\.(jpg|png|webp)$/), audio = assets('audio', /\.(m4a|mp3)$/), fonts = assets('fonts', /\.woff2$/);
const spriteDir = fs.existsSync(path.join(OWN, 'sprites/sprites.json')) ? path.join(OWN, 'sprites') : path.join(CORE, 'sprites');
const spriteCfg = JSON.parse(fs.readFileSync(path.join(spriteDir, 'sprites.json'), 'utf8'));
delete spriteCfg._comment;
for (const k of Object.keys(spriteCfg)) if (!TH.units[k]) delete spriteCfg[k];
const hash = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const dataURI = (f) => `data:${MIME[path.extname(f)]};base64,${fs.readFileSync(f).toString('base64')}`;
const urlOf = (dir) => (f) => `${encodeURI(`${dir}/${path.basename(f)}`)}?v=${hash(f)}`;
const setTK = (key, val) => `(function (TK) { TK.${key} = ${JSON.stringify(val)}; })(globalThis.TK = globalThis.TK || {});`;
const mapVals = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));

const spriteFiles = new Set();
function sprites(resolve) {
  const cfg = JSON.parse(JSON.stringify(spriteCfg));
  for (const u of Object.values(cfg)) {
    const first = path.join(spriteDir, Object.values(u.poses)[0]), buf = fs.readFileSync(first);
    u.size = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    for (const set of [u.poses, u.masks || {}]) for (const k of Object.keys(set)) { const f = path.join(spriteDir, set[k]); spriteFiles.add(f); set[k] = resolve(f); }
  }
  return cfg;
}

function bundle(inline) {
  let css = fs.readFileSync(path.join(CORE, 'style.css'), 'utf8');
  const preload = [];
  css = css.replace(/url\("fonts\/([\w-]+)\.woff2"\)/g, (_, n) => {
    if (!fonts[n]) throw new Error('缺字型，先執行 python3 europe/tools/build_font.py ' + game);
    if (inline) return `url("data:font/woff2;base64,${fs.readFileSync(fonts[n]).toString('base64')}")`;
    const u = urlOf('fonts')(fonts[n]);
    if (!preload.includes(u)) preload.push(u);
    return `url("${u}")`;
  });
  if (scenes.coast) css = css.replace(/url\("scenes\/coast\.jpg[^"]*"\)/g, () => (inline ? 'none' : `url("${urlOf('scenes')(scenes.coast)}")`));
  const parts = logicOf(game).map((f) => [`js/${f.replace('@', '')}.js`, fs.readFileSync(fileOf(game, f), 'utf8')]);
  parts.push(['portraits/manifest.js', setTK('PORTRAIT_FILES', mapVals(portraits, inline ? dataURI : urlOf('portraits')))]);
  const cfg = sprites(inline ? dataURI : urlOf('sprites'));
  parts.push(['sprites/manifest.js', setTK('SPRITES', cfg) + (inline ? '' : `\n(function (u) { if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(() => u.forEach((x) => { new Image().src = x; }), 4000)); })(${JSON.stringify([...spriteFiles].map(urlOf('sprites')))});`)]);
  parts.push(['scenes/manifest.js', setTK('SCENE_FILES', inline ? {} : mapVals(scenes, urlOf('scenes')))]);
  parts.push(['audio/manifest.js', setTK('MUSIC_FILES', inline ? {} : mapVals(audio, urlOf('audio')))]);
  for (const f of VIEW) parts.push([`js/${f}.js`, fs.readFileSync(path.join(CORE, 'js', f + '.js'), 'utf8')]);
  const code = parts.map(([n, src]) => `  <script>\n/* ${n} */\n${src.replace(/<\/script/gi, '<\\/script')}\n</script>`).join('\n');
  const html = fs.readFileSync(path.join(CORE, 'index.html'), 'utf8')
    .replace(/<link rel="stylesheet" href="style\.css">/, () => preload.map((u) => `<link rel="preload" href="${u}" as="font" type="font/woff2" crossorigin>\n`).join('') + `<style>\n${css}\n</style>`)
    .replace(/\{\{(\w+)\}\}/g, (_, k) => (k === 'scripts' ? code : k === 'seal' ? TH.seal.join('<br>') : TH[k]));
  return strategy.preview(html, game);
}
const size = (s) => `${(Buffer.byteLength(s) / 1048576).toFixed(1)} MB`;

const single = bundle(true);
fs.mkdirSync(path.join(OWN, 'dist'), { recursive: true });
fs.writeFileSync(path.join(OWN, 'dist', game + '.html'), single);
const site = path.join(__dirname, '../docs', game, 'preview');
fs.mkdirSync(site, { recursive: true });
const web = bundle(false).replace('<title>', '<title>【預覽】')
  .replace('</body>', '<div style="position:fixed;left:6px;bottom:6px;z-index:9999;padding:2px 8px;border-radius:4px;background:#b23a2c;color:#fff;font-size:12px;opacity:.85;pointer-events:none">系列預覽版</div>\n</body>');
for (const [dir, list] of [['portraits', Object.values(portraits)], ['scenes', Object.values(scenes)], ['audio', Object.values(audio)], ['fonts', Object.values(fonts)], ['sprites', [...spriteFiles]]]) {
  const to = path.join(site, dir);
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  for (const f of list) fs.copyFileSync(f, path.join(to, path.basename(f)));
}
for (const f of [CORE].flatMap((r) => (fs.existsSync(path.join(r, 'fonts')) ? fs.readdirSync(path.join(r, 'fonts')) : [])).concat(fs.existsSync(path.join(OWN, 'fonts')) ? fs.readdirSync(path.join(OWN, 'fonts')) : [])) if (f.endsWith('.txt')) fs.copyFileSync(fs.existsSync(path.join(OWN, 'fonts', f)) ? path.join(OWN, 'fonts', f) : path.join(CORE, 'fonts', f), path.join(site, 'fonts', f));
fs.writeFileSync(path.join(site, 'index.html'), web);
const lack = [...names].filter((n) => !portraits[n]);
console.log(`${TH.name}：預覽版 ${size(web)}、單檔版 ${size(single)}；人物 ${names.size} 位，專屬頭像 ${names.size - lack.length} 位；場景 ${Object.keys(scenes).length} 張`);
