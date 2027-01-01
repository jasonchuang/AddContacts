// 城市風貌（#75）：把 games/art/city_scenes/cities.json 的特色與圖片、sangoku/js/cityview.js 接到其他各款的打包網頁。
// 由 strategy.cjs 的 preview 呼叫，可重複執行。圖片放在 games/art/city_scenes/images/<組>/，有圖的才會複製與登記。
'use strict';
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const art = path.join(__dirname, 'art/city_scenes'), docs = path.join(__dirname, '../docs');
const DATA = JSON.parse(fs.readFileSync(path.join(art, 'cities.json'), 'utf8'));

// 某款某城的特色：[四字特色, 一句說明, 戰場圖種類, 地區代號]，專屬圖路徑（沒有就是 null）
function lookup(game, name) {
  const area = DATA.areaOf[`${game}:${name}`] || DATA.areaOf[name] || null;
  for (const set of DATA.games[game]) {
    const hit = DATA.sets[set][name];
    if (hit) return { trait: [...hit.t, area], art: hit.art };
  }
  return area ? { trait: [...DATA.areas[area], area], art: null } : null;
}
// 網頁裡出現過的城名才放進去
function traits(game, html) {
  const names = new Set([...DATA.games[game].flatMap((s) => Object.keys(DATA.sets[s])), ...Object.keys(DATA.areaOf).filter((n) => !n.includes(':') || n.startsWith(game + ':')).map((n) => n.split(':').pop())]);
  const out = {};
  for (const n of names) if (html.includes(`'${n}'`) || html.includes(`"${n}"`) || html.includes(`${n}: {`)) out[n] = lookup(game, n);
  return out;
}

function apply(html, game) {
  if (!DATA.games[game]) return html;
  html = html.replace(/  <script>\n\/\* 城市風貌 \*\/[\s\S]*?<\/script>\n/, '');
  const list = traits(game, html), files = {}, keep = new Set(), dir = path.join(docs, game, 'preview/scenes');
  const add = (key, src) => {
    if (!fs.existsSync(src)) return;
    const buf = fs.readFileSync(src);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, key + '.jpg'), buf);
    files[key] = `scenes/${key}.jpg?v=${createHash('md5').update(buf).digest('hex').slice(0, 8)}`;
    keep.add(key + '.jpg');
  };
  for (const [name, { trait, art: own }] of Object.entries(list)) {
    if (own) add('city_' + name, path.join(art, 'images', own + '.jpg'));
    if (trait[3]) add('area_' + trait[3], path.join(art, 'images/area', trait[3] + '.jpg'));
  }
  const at = html.search(/ *<script>\s*\/\* js\/ui\.js \*\//);
  if (at < 0) throw Error(game + ' 找不到 ui.js 的段落');
  const T = Object.fromEntries(Object.entries(list).map(([n, v]) => [n, v.trait]));
  const js = `(function (TK) { TK.CITY_TRAITS = ${JSON.stringify(T)}; TK.SCENE_FILES = Object.assign(TK.SCENE_FILES || {}, ${JSON.stringify(files)}); })(globalThis.TK = globalThis.TK || {});\n`
    + fs.readFileSync(path.join(__dirname, '../sangoku/js/cityview.js'), 'utf8');
  return html.slice(0, at) + `  <script>\n/* 城市風貌 */\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>\n` + html.slice(at);
}

// 城市面板重畫後套用背景圖
function ui(src, game) {
  const call = '    if (TK.CityView) TK.CityView.decorate(box, c); // 城市風貌（#75）\n';
  if (!DATA.games[game] || src.includes(call)) return src;
  const from = src.indexOf('  function renderCity() {'), end = src.indexOf('\n  }\n', from);
  if (from < 0 || end < 0) throw Error(game + ' 找不到 renderCity');
  return src.slice(0, end + 1) + call + src.slice(end + 1);
}
module.exports = { DATA, lookup, traits, apply, ui };
