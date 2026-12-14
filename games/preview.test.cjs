// 測試離線預覽連結、首幕與人物圖，所有操作只使用臨時的瀏覽器工作階段。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const looks = require('./art/looks.json');
const fs = require('node:fs');
const frames = require('./art/photo-frames.json');
const crops = require('./art/raw/crops.json');
const hub = pathToFileURL(path.resolve(__dirname, '../docs/games/preview/index.html')).href;
const shots = path.resolve(__dirname, '../sangoku/test/e2e-shots');
// 首幕所在的劇本（沒列的用第一個劇本）
const scenario = { taiwan: '鄭成功攻台' };
const events = { sanguo:'locusts', chuhan:'shaqiu', zhanguo:'shangdang', minguo:'wuchang', kangzhan:'mukden', mingmo:'busan', taiwan:'luermen' };

async function checkBattle(p, game, shot) {
  const modern = ['kangzhan', 'minguo'].includes(game);
  for (let i = 0; i < 55; i++) {
    if (await p.locator('#status .endturn:enabled').count() && !await p.locator('.scene:visible, #layer .win:visible').count()) break;
    await p.keyboard.press(await p.locator('.scene:visible').count() ? 'Escape' : 'Enter');
    await p.waitForTimeout(300);
  }
  await p.locator('.scene:visible').waitFor({ state: 'hidden' });
  if (game === 'taiwan') {
    await p.locator('#cmd-win li:has-text("出征")').first().click();
    await p.locator('#layer tr:has(td):has-text("泉州")').first().click();
    for (let i = 0; i < 2; i++) await p.locator('.win-foot .act.primary').last().click();
  } else {
    // 以固定編制檢視靠港佈陣，無須建立或變動玩家存檔。
    await p.evaluate(() => {
      const S = TK.UI.state();
      const side = f => ({ faction:f.id, name:f.name, commander:f.ruler, generals:[f.ruler],
        troops:16000, units:{inf:8000, tank:2000, art:2000, navy:4000, air:0} });
      const [atk, def] = Object.values(S.factions).slice(0, 2).map(side);
      const city = Object.keys(S.cities).find(id => S.cities[id].port);
      if (!city) throw Error('找不到港口');
      void TK.UI.playBattle({ city, atk, def, lines:['港口戰場測試'], frames:[{a:16000,d:16000}] },
        { A0:16000, A:atk, D:def, round:0, canDuel:false });
    });
  }
  await p.locator('.orders:not(.hidden)').waitFor();
  await p.waitForTimeout(1200);
  await p.locator('.obtn.o-assault').click({ trial:true });
  await shot('battle');
  assert.equal(await p.locator('.bwall.factory').count(), +modern);
  assert.equal(await p.locator('.bwall > img:visible').count(), modern ? 0 : 1);
  assert.ok(await p.locator('.bwall .bflag').isVisible());
  await p.locator('.battlefield.coast').evaluate(async field => {
    const rect = el => el.getBoundingClientRect();
    const bounds = rect(field);
    const line = bounds.bottom - bounds.height * .30;
    const ships = field.querySelectorAll('.fleet .u-navy');
    if (!ships.length) throw Error('找不到船');
    for (const ship of ships) {
      const r = rect(ship);
      if (r.top < line - 3 || r.bottom > bounds.bottom + 2 || r.width < 1 || r.left < bounds.left || r.right > bounds.right) throw Error('船隻超出水面');
    }
    for (const unit of field.querySelectorAll('.units > .u:not(.leader)')) {
      if (rect(unit).bottom > line + 3) throw Error('陸軍進入水面');
    }
    if (rect(document.querySelector('.battle .orders')).top < bounds.bottom) throw Error('指令列遮住船隊');
    const img = new Image();
    img.src = getComputedStyle(field,'::before').backgroundImage.split('"')[1];
    await img.decode();
  });
  if (game === 'taiwan') {
    await p.locator('.obtn.o-assault').click();
    await p.waitForTimeout(1100);
    await shot('advance');
  }
}

async function laterRulers(p, shot) {
  const count = await p.locator('.scard').count();
  for (let i = count - 1; i > 0; i--) {
    await p.locator('.scard').nth(i).click();
    await p.locator('.fcard img.face').first().waitFor();
    const srcs = await p.locator('.fcard img.face').evaluateAll(els => Promise.all(els.map(async img => {
      await img.decode();
      return img.src;
    })));
    assert.equal(new Set(srcs).size, srcs.length, '同劇本有重複肖像');
    if (i === count - 1) await shot('later');
    await p.keyboard.press('Escape');
  }
}

async function check(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 } });
  const home = await ctx.newPage();
  await home.goto(hub);
  const links = await home.locator('a.play').evaluateAll(as => as.map(a => a.href));
  assert.equal(links.length, 7);
  assert.equal(await home.evaluate(() => document.documentElement.scrollWidth), width);
  const covers = await home.locator('.cover').evaluateAll(nodes => Promise.all(nodes.map(async node => {
    const image = new Image();
    image.src = getComputedStyle(node).backgroundImage.split('"')[1];
    await image.decode();
    return image.src;
  })));
  assert.equal(new Set(covers).size, 7);
  await home.screenshot({ path: path.join(shots, 'hub-' + width + '.jpg'), fullPage: true });
  for (const [game, event] of Object.entries(events)) {
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const url = links.find(u => u.includes('/docs/' + (game === 'sanguo' ? '' : game + '/') + 'preview/index.html'));
    assert.ok(url, game);
    const shot = name => p.screenshot({ path: path.join(shots, game + '-' + name + '-' + width + '.jpg'), quality: 89 });
    try {
      await p.goto(url);
      if (game === 'sanguo') {
        await p.locator('.title-menu li:has-text("更多遊戲")').click();
        await p.waitForURL(hub);
        await p.goto(url);
      }
      await p.locator('.title-menu li:has-text("新遊戲")').click();
      if (looks[game]) await laterRulers(p, shot);
      await (scenario[game] ? p.locator('.scard', { hasText: scenario[game] }) : p.locator('.scard')).first().click();
      await p.locator('.fcard').first().waitFor();
      const faces = await p.locator('.fcard img.face').evaluateAll(nodes => Promise.all(nodes.map(async img => {
        await img.decode();
        return img.src;
      })));
      if (looks[game]) {
        assert.ok(faces.length >= 3);
        assert.equal(new Set(faces).size, faces.length, game + ' 君主重複');
      }
      const names = Object.keys(looks[game] || {});
      if (game === 'kangzhan' || game === 'minguo') {
        names.push(...Object.keys({...crops,...frames}).filter(n =>
          fs.existsSync(path.resolve(__dirname, '../docs',game,'preview/portraits', n + '.jpg'))));
        assert.equal(names.length, game === 'kangzhan' ? 84 : 28);
      }
      await p.evaluate(async names => {
        for (const n of names) for (const key of [n, n + '_head']) {
          const img = new Image();
          img.src = globalThis.TK.PORTRAIT_FILES[key];
          await img.decode();
          if (key.endsWith('_head') && img.naturalWidth !== img.naturalHeight) throw Error(key + ' 非正方形');
        }
      }, names);
      await shot('rulers');
      await p.locator('.fcard').first().click();
      await p.locator('.setup-win .start').click();
      const scene = p.locator('.scene-bg').first();
      await scene.waitFor();
      const src = await scene.evaluate(async el => {
        const img = new Image();
        img.src = el.style.backgroundImage.split('"')[1];
        await img.decode();
        return img.src;
      });
      assert.ok(src.includes('/scenes/' + event + '.'), game + ' 首幕錯誤');
      assert.ok(covers.includes(src) || game === 'sanguo');
      if (width === 390) {
        assert.ok(await p.locator('body.mobile').count());
        const focus = { chuhan: 77, minguo: 33, taiwan: 38 }[game];
        if (focus) assert.equal(await scene.evaluate(el => getComputedStyle(el).backgroundPositionX), focus + '%');
      }
      await p.waitForTimeout(1600);
      await shot('opening');
      if (['mingmo','taiwan','kangzhan','minguo'].includes(game)) await checkBattle(p, game, shot);
      assert.deepEqual(errors, []);
      console.log('通過', game, width, faces.length, '個君主', names.length, '套人物圖');
    } catch (e) {
      await shot('error');
      console.error(game, width, errors, e.message.slice(0, 300));
      process.exitCode = 1;
    } finally {
      await p.close();
    }
  }
  await ctx.close();
}
(async () => {
  fs.mkdirSync(shots, {recursive:true});
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL, args: ['--mute-audio'] });
  try {
    await Promise.all([1280, 390].map(width => check(browser, width)));
  } finally {
    await browser.close();
  }
})();
