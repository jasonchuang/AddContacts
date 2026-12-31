// 在 Node 中載入某一款（不碰 DOM 的部分）：單元測試、電腦代打、數值表共用
'use strict';
const fs = require('fs'), path = require('path');
const LOGIC = ['@tuning', '@theme', 'geo', 'world', '@people', '@scenarios', '@events', '@briefings', '@reviews', '@pacific_geo', '@pacific', '@geo_usa', '@geo_mongol', '@geo_russia', '@maps', 'scenario', 'engine', 'ai', 'diplomacy', 'events', 'aftermath', '@frontier', '@khan', '@tsar'];
const fileOf = (game, f) => path.join(__dirname, '..', f[0] === '@' ? game : 'core/js', f.replace('@', '') + '.js');
// 有些檔案只有某一款才有（例：二戰的太平洋地圖、美國統一的北美地圖與拓荒規則、蒙古的 khan.js）
const OPTIONAL = ['@briefings', '@reviews', '@pacific_geo', '@pacific', '@geo_usa', '@geo_mongol', '@geo_russia', '@maps', '@frontier', '@khan', '@tsar'];
const logicOf = (game) => LOGIC.filter((f) => !OPTIONAL.includes(f) || fs.existsSync(fileOf(game, f)));
function load(game) {
  global.TK = {};
  for (const f of logicOf(game)) { const p = fileOf(game, f); delete require.cache[p]; require(p); }
  return global.TK;
}
module.exports = { load, logicOf, fileOf };
