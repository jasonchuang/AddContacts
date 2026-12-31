// 西洋與蒙古各款還沒有專屬背景圖，大廳封面先用遊戲自己的地圖截圖。輸出 docs/games/covers/<遊戲>.jpg。
// 執行：node games/covers.cjs；背景圖到位後改用場景圖，就可以刪掉這支與 covers/。
'use strict';
const { chromium } = require('playwright'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const docs = path.resolve(__dirname, '../docs'), out = path.join(docs, 'games/covers');
// 劇本代號、勢力、畫面中央的城
const SHOT = { ww1: ['1914', 'germany', '柏林'], ww2: ['1940', 'britain', '巴黎'], napoleon: ['1805', 'france', '維也納'], usa: ['1866', 'usa', '芝加哥'], mongol: ['1189', 'mongol', '曲雕阿蘭'], russia: ['1700', 'russia', '諾夫哥羅德'] };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(Object.entries(SHOT).map(async ([game, [sc, fid, city]]) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await p.goto(pathToFileURL(path.join(docs, game, 'preview/index.html')).href); await p.waitForSelector('.title-menu li');
    const [i, nation] = await p.evaluate(([a, b]) => { const n = TK.SCENARIOS.findIndex((s) => s.id === a); return [n, TK.SCENARIOS[n].factions.find((f) => f.id === b).name]; }, [sc, fid]);
    await p.click('.title-menu li:has-text("新遊戲")'); await p.click(`.scard >> nth=${i}`); await p.click(`.fcard:has-text("${nation}")`);
    for (let k = 0; k < 200 && !(await p.$('#status .endturn:not([disabled])') && !(await p.$('.scene, .choice, .battle'))); k++) {
      const c = await p.$('.choice li, #layer button:has-text("開始")'); if (c) await c.click().catch(() => {}); else await p.keyboard.press(await p.$('.scene') ? 'Escape' : 'Enter'); await p.waitForTimeout(100);
    }
    await p.evaluate((x) => TK.UI.select(x), city); await p.waitForTimeout(900);
    const box = await (await p.$('#map')).boundingBox();
    await p.addStyleTag({ content: '.faction-key, .road-toggle, .zoom, [class*=zoom] { visibility: hidden !important; }' });
    const w = Math.min(box.width - 20, 800), h = Math.round(w * 0.42);
    await p.screenshot({ path: path.join(out, game + '.jpg'), type: 'jpeg', quality: 82, clip: { x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, width: w, height: h } });
    console.log('封面', game);
  }));
  await browser.close();
})();
