// 測試離線預覽連結、首幕與人物圖，所有操作只使用臨時的瀏覽器工作階段。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const older = ['chuhan','zhanguo','mingmo','taiwan','sengoku']; // 古代的五款，另外檢查後期劇本
const fs = require('node:fs');
const frames = require('./art/photo-frames.json');
const crops = require('./art/raw/crops.json');
// OFFICIAL=1：改測正式版（大廳與七款遊戲）；GAMES=chuhan,zhanguo 只測部分；WIDTH=390 只測一種寬度
const OFFICIAL = !!process.env.OFFICIAL;
const hub = pathToFileURL(path.resolve(__dirname, OFFICIAL ? '../docs/games/index.html' : '../docs/games/preview/index.html')).href;
const shots = path.resolve(__dirname, '../sangoku/test/e2e-shots');
// 首幕所在的劇本（沒列的用第一個劇本）
const scenario = { minguo: '辛亥革命', taiwan: '鄭成功攻台' };
const events = { sanguo:'locusts', chuhan:'shaqiu', zhanguo:'shangdang', minguo:'wuchang', kangzhan:'mukden', mingmo:'busan', taiwan:'luermen', sengoku:'yoshimoto' };

// 逐款按姓名去重，使用遊戲的實際取圖函式。頭像只能是照片或插畫檔，不可以是程式畫的 SVG（#52）。
async function checkPortraits(p, game) {
  const totals = await p.evaluate(async () => {
    const people = new Map(TK.SCENARIOS.flatMap(sc => sc.generals.map(g => [g.name,g])));
    const seen = new Set(), images = new Set();
    let own = 0;
    for (const g of people.values()) {
      const full = TK.Portrait.art(g,'full'), head = TK.Portrait.art(g,'head');
      if (!full || !head) throw Error(g.name + ' 沒有頭像，會退回程式畫的版本');
      if ([full,head].some(s => s.startsWith('data:image/svg'))) throw Error(g.name + ' 還在用程式畫的頭像');
      if (!decodeURIComponent(head).includes('_通用')) {
        if (seen.has(head)) throw Error(g.name + ' 重複頭像');
        seen.add(head); own++;
      }
      images.add(full).add(head);
    }
    const all = [...images];
    for (let i=0; i<all.length; i+=12) await Promise.all(all.slice(i,i+12).map(async src => {
      const image = new Image();
      image.src = src;
      try { await image.decode(); } catch { throw Error('肖像解碼失敗 ' + src); }
    }));
    return { total: people.size, own, generic: people.size - own };
  });
  assert.ok(totals.total > 0);
  const least = { kangzhan: 107, minguo: 72, sengoku: 28, mingmo: 3 }[game] || 0;
  assert.ok(totals.own >= least, game + ' 專屬圖變少了');
  console.log(game, '內建人物', totals);
}

async function finishOpening(p) {
  for (let i = 0; i < 55; i++) {
    if (await p.locator('#status .endturn:enabled').count() && !await p.locator('.scene:visible, #layer .win:visible').count()) break;
    await p.keyboard.press(await p.locator('.scene:visible').count() ? 'Escape' : 'Enter');
    await p.waitForTimeout(300);
  }
  await p.locator('.scene:visible').waitFor({ state: 'hidden' });
}

async function checkStrategy(p, game, shot) {
  const roads = p.locator('.road-toggle');
  await shot('map');
  await p.click('.faction-key summary');
  const entries = p.locator('.faction-list button');
  assert.equal(await entries.count(), await p.evaluate(() => Object.values(TK.UI.state().factions).filter(f => f.alive).length + 1));
  await entries.nth(1).click();
  assert.match(await p.textContent('.faction-key summary'), /城/);
  if (game === 'kangzhan') await shot('focus');
  await p.click('.faction-key summary');
  await entries.first().click();

  // 取實際繪製的城名座標，確認縮放後的名牌也能選城，不假設各作有相同的世界座標。
  const names = await p.evaluate(() => {
    const map = document.getElementById('map'), ctx = map.getContext('2d');
    const r = map.getBoundingClientRect(), draw = ctx.fillText, labels = [];
    const cities = Object.values(TK.UI.state().cities);
    ctx.fillText = function (name, x, y, ...rest) {
      if (cities.some(c => c.name === name)) {
        const pt = new DOMPoint(x, y).matrixTransform(ctx.getTransform());
        labels.push([name, r.left + pt.x * r.width / map.width, r.top + pt.y * r.height / map.height]);
      }
      draw.call(ctx, name, x, y, ...rest);
    };
    try { document.querySelector('.road-toggle').click(); } finally { ctx.fillText = draw; }
    return labels.filter(([,x,y]) => document.elementFromPoint(x,y) === map);
  });
  assert.equal(await roads.textContent(), '顯示道路');
  assert.equal(await p.evaluate(g => localStorage.getItem(g + '.roads'), game), '0');
  await roads.click();
  const city = p.locator('#city-win .city-head .name');
  const start = await city.textContent();
  const dest = names.find(([name]) => name !== start);
  const home = names.find(([name]) => name === start);
  assert.ok(home && dest, game + ' 找不到城名 ' + start);
  for (const [name,x,y] of [dest, home]) {
    await p.mouse.click(x,y);
    assert.equal(await city.textContent(), name);
    assert.ok(await p.evaluate(() => ['#status', '#city-win .mixrow'].every(sel => {
      const el = document.querySelector(sel);
      return el.scrollWidth <= el.clientWidth + 1;
    })), game + ' 狀態列或兵種超出邊界');
  }
  await p.click('#cmd-win li:has-text("情報")');
  await p.click('#layer li:has-text("我方武將")');
  const input = p.locator('.roster-tools input');
  const first = await p.locator('.roster td .gname').first().textContent();
  const who = first.replace('★', '').trim();
  await input.fill('不存在的姓名');
  assert.ok(await p.locator('.roster .empty-list').isVisible());
  await input.fill(start);
  await p.selectOption('.roster-tools select', { label: '未行動' });
  await p.locator('.roster th').nth(1).click();
  const expected = await p.evaluate(name => {
    const s = TK.UI.state();
    return Object.values(s.generals).filter(g => g.faction === s.player && g.status === 'active' && !g.acted
      && [g.city, g.name, g.skill].some(v => v && v.includes(name))).map(g => g.lead).sort((a,b) => b-a);
  }, start);
  const leads = await p.locator('.roster td:nth-child(2) b').allTextContents();
  assert.deepEqual(leads.map(Number), expected);
  await shot('roster');
  await p.click('.roster-tools button');
  await input.fill(who);
  await input.press('Enter');
  await p.waitForSelector('.detail');
  assert.ok((await p.locator('#layer .win.pop').last().innerText()).includes(who));
  for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  await p.click('#status button:has-text("存檔")');
  await p.click('#layer li:has-text("存檔 1")');
  assert.ok(await p.evaluate(g => JSON.parse(localStorage.getItem(g + '.slot1.v1')).player === TK.UI.state().player, game));
  const oldState = await p.evaluateHandle(() => TK.UI.state());
  await p.click('#status button:has-text("讀檔")');
  await p.click('#layer li:has-text("存檔 1")');
  await p.waitForSelector('#status .endturn:enabled');
  // 讀檔時會選取君主駐地，開場事件可能已讓君主移往別城（例如鄭成功到澎湖）。
  assert.ok(await p.evaluate(old => {
    const s = TK.UI.state();
    return old !== s && s.player === old.player && s.year === old.year && s.month === old.month
      && JSON.stringify(s.cities) === JSON.stringify(old.cities);
  }, oldState));
  await oldState.dispose();
  await p.mouse.click(home[1], home[2]);
  assert.equal(await city.textContent(), start);
}

async function checkBattle(p, game, shot) {
  const modern = ['kangzhan', 'minguo'].includes(game); // 這裡測「逐段下令」；走動戰場由 field.test.cjs 測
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

// 讀檔續玩（#67）：抉擇做到一半關掉網頁，讀檔後要補問；做完就存檔；很久以前漏掉的略過
async function checkResume(p, game) {
  const key = (game === 'sanguo' ? 'qunxiong' : game) + '.auto.v1';
  const ids = await p.evaluate(key => {
    const S = TK.UI.state(), now = S.year * 12 + S.month - 1;
    const all = TK.Events.EVENTS.concat(TK.scenarioById(S.scenario).events || []).filter(e => e.choices);
    const ev = all.find(e => e.chooser === S.player) || all[0], old = all.find(e => e !== ev);
    const save = JSON.parse(JSON.stringify(S));
    save.choices = [old, ev].filter(Boolean).map(e => e.id);
    save.events_done = Object.assign({}, save.events_done, old && { [old.id]: now - 30 }, { [ev.id]: now });
    localStorage.setItem(key, JSON.stringify(save));
    return [ev.id, ev.title];
  }, key);
  const go = async () => {
    await p.reload();
    await p.locator('.title-menu li:has-text("繼續遊戲")').click();
  };
  const settle = async stop => {
    for (let i = 0; i < 120 && !await stop(); i++) {
      if (await p.locator('.scene:visible').count()) await p.keyboard.press('Escape');
      await p.waitForTimeout(150);
    }
    assert.ok(await stop(), game + ' 讀檔後沒有接上抉擇 ' + ids[0]);
  };
  const choice = p.locator('#layer .choice:visible');
  await p.reload();
  // #68：抉擇一出現就按下的 Enter 不能算數（玩家連按 Enter 看劇情時的情況）
  await p.evaluate(() => {
    window.quickEnter = 0;
    new MutationObserver((_, o) => {
      if (!document.querySelector('#layer .choice')) return;
      o.disconnect(); window.quickEnter = 1;
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }).observe(document.body, { childList: true, subtree: true });
  });
  await p.locator('.title-menu li:has-text("繼續遊戲")').click();
  await settle(() => p.evaluate(() => window.quickEnter));
  await p.waitForTimeout(700);
  assert.equal(await choice.count(), 1, game + ' 剛跳出來的抉擇被連按的 Enter 選走了');
  assert.ok((await choice.textContent()).includes(ids[1]), game + ' 補問的抉擇不對');
  await choice.locator('li').first().click();
  await settle(() => p.locator('#status .endturn:enabled').count());
  assert.deepEqual(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).choices, key), [], game + ' 抉擇做完沒有存檔');
  await go();
  await p.locator('#status .endturn:enabled').waitFor();
  await p.waitForTimeout(400);
  assert.equal(await choice.count(), 0, game + ' 做過的抉擇又問一次');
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
    assert.ok(!srcs.some(s => s.startsWith('data:image/svg')), '還有程式畫的頭像');
    if (i === count - 1) await shot('later');
    await p.keyboard.press('Escape');
  }
}

async function check(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 } });
  const home = await ctx.newPage();
  await home.goto(hub);
  const links = await home.locator('a.play').evaluateAll(as => as.map(a => a.href));
  assert.equal(links.length, 14);
  // 西洋與蒙古各款：二戰有正式版，其他只有預覽版。連結、版名都要標清楚，點進去能看到標題選單
  for (const game of ['ww1', 'ww2', 'napoleon', 'usa', 'mongol', 'russia']) {
    const early = game !== 'ww2', live = OFFICIAL && !early;
    const card = home.locator('.game', { has: home.locator(`a.play[href*="/${game}/${live ? '?' : 'preview/'}"]`) });
    assert.equal(/預覽版/.test(await card.locator('.era').textContent()), early, game);
    assert.equal(await card.locator('.acts a').count(), live ? 2 : 1, game);
    const p = await ctx.newPage();
    await p.goto((await card.locator('a.play').getAttribute('href').then(h => new URL(h, home.url()).href)).replace('/?', '/index.html?'));
    await p.locator('.title-menu li:has-text("新遊戲")').waitFor();
    assert.equal(await p.evaluate(() => TK.THEME.id), game);
    assert.equal(/預覽/.test(await p.title()), !live, game);
    await p.close();
  }
  assert.equal(await home.evaluate(() => document.documentElement.scrollWidth), width);
  const covers = await home.locator('.cover').evaluateAll(nodes => Promise.all(nodes.map(async node => {
    const image = new Image();
    image.src = getComputedStyle(node).backgroundImage.split('"')[1];
    await image.decode();
    return image.src;
  })));
  assert.equal(new Set(covers).size, links.length);
  await home.screenshot({ path: path.join(shots, 'hub-' + width + '.jpg'), fullPage: true });
  for (const [game, event] of Object.entries(events)) {
    if (process.env.GAMES && !process.env.GAMES.split(',').includes(game)) continue;
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const url = links.find(u => u.includes('/docs/' + (game === 'sanguo' ? '' : game + '/') + (OFFICIAL ? '?' : 'preview/index.html')))?.replace('/?', '/index.html?');
    assert.ok(url, game);
    const shot = name => p.screenshot({ path: path.join(shots, game + '-' + name + '-' + width + '.jpg'), quality: 89 });
    try {
      await p.goto(url);
      // 開頁後再設定：用 addInitScript 寫的話，file:// 的網頁重新整理後存檔會不見
      await p.evaluate(g => localStorage.setItem(g + '.battleMode', 'orders'), game);
      await p.reload();
      // 正式版的「更多遊戲」連到網站網址，離線測試不點
      if (!OFFICIAL) {
        await p.locator('.title-menu li:has-text("更多遊戲")').click();
        await p.waitForURL(hub);
        await p.goto(url);
      }
      if (game !== 'sanguo' && width === 1280) await checkPortraits(p, game);
      await p.locator('.title-menu li:has-text("新遊戲")').click();
      if (older.includes(game)) await laterRulers(p, shot);
      await (scenario[game] ? p.locator('.scard', { hasText: scenario[game] }) : p.locator('.scard')).first().click();
      await p.locator('.fcard').first().waitFor();
      const faces = await p.locator('.fcard img.face').evaluateAll(nodes => Promise.all(nodes.map(async img => {
        await img.decode();
        return img.src;
      })));
      if (older.includes(game)) assert.ok(faces.length >= 3);
      assert.ok(!faces.some(s => s.startsWith('data:image/svg')), game + ' 君主還在用程式畫的頭像');
      const names = [];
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
      if (game !== 'sanguo') {
        await finishOpening(p);
        if (width === 1280) await checkStrategy(p, game, shot);
        if (['mingmo','taiwan','kangzhan','minguo'].includes(game)) await checkBattle(p, game, shot);
      }
      if (width === 1280) { if (game === 'sanguo') await finishOpening(p); await checkResume(p, game); }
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
    await Promise.all([1280, 390].filter(w => !process.env.WIDTH || w === +process.env.WIDTH).map(width => check(browser, width)));
  } finally {
    await browser.close();
  }
})();
