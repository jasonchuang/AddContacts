// 把 3D 一騎討接進遊戲分支的原始碼：node games/duel3d.cjs <分支工作目錄> <遊戲>
// 可重複執行：已接過的只更新 js/duel3d.js 與樣式。
'use strict';
const fs = require('node:fs'), path = require('node:path');
const [dir, game] = process.argv.slice(2);
if (!dir || !game) throw Error('用法：node games/duel3d.cjs <分支工作目錄> <遊戲>');
const root = path.join(dir, game), file = (f) => path.join(root, f);
const edit = (f, reps) => {
  let s = fs.readFileSync(file(f), 'utf8');
  for (const [a, b] of reps) {
    if (s.split(a).length !== 2) throw Error(`${f} 找不到（或不只一處）：${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(file(f), s);
};
fs.copyFileSync(path.join(__dirname, 'duel3d.js'), file('js/duel3d.js'));
// 樣式（標記之間整段更新）
const css = '/* 3D 一騎討 開始 */\n' + fs.readFileSync(path.join(__dirname, 'art/duel3d.css'), 'utf8') + '/* 3D 一騎討 結束 */\n';
let style = fs.readFileSync(file('style.css'), 'utf8').replace(/\n?\/\* 3D 一騎討 開始 \*\/[\s\S]*?\/\* 3D 一騎討 結束 \*\/\n/, '');
fs.writeFileSync(file('style.css'), style.replace(/\n*$/, '\n\n') + css);
if (fs.readFileSync(file('index.html'), 'utf8').includes('js/duel3d.js')) { console.log(game + '：已接過，只更新模組與樣式'); process.exit(0); }

edit('index.html', [['  <script src="js/ui.js"></script>', '  <script src="js/duel3d.js"></script>\n  <script src="js/ui.js"></script>']]);
edit('js/engine.js', [
  ['  function doDuel(s, ctx) {\n', '  // 單挑武力：武力＋特技＋寶物\n  function duelPower(g) { return g.war + skillsOf([g]).reduce((t, k) => t + (k.duel || 0), 0) + (TK.Treasures ? TK.Treasures.duelBonus(g) : 0); }\n  function doDuel(s, ctx) {\n'],
  ["    const duelBonus = (g) => skillsOf([g]).reduce((t, k) => t + (k.duel || 0), 0) + (TK.Treasures ? TK.Treasures.duelBonus(g) : 0);\n    const d = duel(s, Object.assign({}, ahero, { war: ahero.war + duelBonus(ahero) }), Object.assign({}, dhero, { war: dhero.war + duelBonus(dhero) }));",
    "    // 親自出戰（3D）：勝負由玩家打出來（duelForce），不擲骰\n    const d = ctx.duelForce ? { winner: ctx.duelForce.winner === 'a' ? 'a' : 'd', bouts: [], manual: true }\n      : duel(s, Object.assign({}, ahero, { war: duelPower(ahero) }), Object.assign({}, dhero, { war: duelPower(dhero) }));\n    ctx.duelForce = null;"],
  ['，${d.bouts.length}回合後${winner.name}擊退了${loser.name}`', "，${d.manual ? '' : d.bouts.length + '回合後'}${winner.name}擊退了${loser.name}`"],
  ['winner: d.winner, bouts: d.bouts }', 'winner: d.winner, bouts: d.bouts, manual: !!d.manual }'],
  ['    duel,\n', '    duel, duelPower,\n'],
]);
edit('js/ui.js', [
  ['  // ---------- 一騎討動畫：', `  const D3 = TK.Duel3D ? TK.Duel3D(h, store, '${game}') : null; // 3D 一騎討（js/duel3d.js）\n\n  // ---------- 一騎討動畫：`],
  ["      let i = 1, done = false, timer = null, awaiting = false;\n", `      let i = 1, done = false, timer = null, awaiting = false, skip3d = false;
      // 3D 一騎討：雙方姓名、勢力色、城名
      const hex = (g) => (/^#([0-9a-f]{6})$/i.exec(color(g.faction)) || [])[1] || '';
      const duelInfo = (a, b) => ({ a: a.name, b: b.name, ca: hex(a), cb: hex(b), place: r.city || '' });
      // 親自出戰：玩家這一方是攻方 a 或守方 d；不能單挑或不能用 3D 時是 null
      const mySide = () => {
        if (!D3 || !live || live.round !== 0 || !live.canDuel || !D3.playable()) return null;
        return live.ahero.faction === S.player ? 'a' : live.dhero.faction === S.player ? 'd' : null;
      };
      // 打出的勝負算進戰局；中途離開或載入失敗就交給電腦決定
      const playDuelLive = (mine) => {
        awaiting = false;
        orderBar.classList.add('hidden');
        SND.ok();
        const me = mine === 'a' ? live.ahero : live.dhero, foe = mine === 'a' ? live.dhero : live.ahero, keep = battleKey;
        const q = new URLSearchParams({ ...duelInfo(me, foe), play: '1', wa: E.duelPower(me), wb: E.duelPower(foe) });
        D3.open(q, (k) => { battleKey = k || keep; }, true).then((res) => {
          if (done) return;
          if (res.ok && res.result) live.duelForce = { winner: (res.result.winner === 'a') === (mine === 'a') ? 'a' : 'd' };
          else skip3d = true;
          runPhase('duel');
        });
      };
`],
  [`          h('div', { class: 'obtns' }, ...opts.map((k) => h('button', {
            class: 'obtn o-' + k, title: E.ORDERS[k].desc,
            onclick: (e) => { e.stopPropagation(); runPhase(k); },
          }, h('b', {}, k === 'duel' ? \`\${E.ORDERS[k].label}（\${live.ahero.name}）\` : E.ORDERS[k].label), h('small', {}, E.ORDERS[k].desc)))),
`, `          h('div', { class: 'obtns' }, ...opts.map((k) => {
            const mine = k === 'duel' ? mySide() : null; // 能用 3D 時，單挑直接自己操作
            const who = mine === 'd' ? live.dhero : live.ahero;
            return h('button', {
              class: 'obtn o-' + k + (mine ? ' o-duel3d' : ''), title: mine ? '用 3D 親自操作武將單挑，打出的勝負算進戰局' : E.ORDERS[k].desc,
              onclick: (e) => { e.stopPropagation(); if (mine) playDuelLive(mine); else runPhase(k); },
            }, h('b', {}, k === 'duel' ? \`\${E.ORDERS[k].label}（\${who.name}）\${mine ? '3D' : ''}\` : E.ORDERS[k].label), h('small', {}, mine ? '親自操作，勝負算進戰局' : E.ORDERS[k].desc));
          })),
          ...(D3 && live.round === 0 && live.canDuel ? [h('div', { class: 'o3d' },
            ...(mySide() ? [h('button', { class: 'o-duel-auto', title: '由電腦決定勝負並演出', onclick: (e) => { e.stopPropagation(); runPhase('duel'); } }, '單挑交給電腦')] : []),
            D3.toggle(() => { if (awaiting) showOrders(); }) || '')] : []),
`],
  ["          delay = playDuel(duelEl, f, duelTimers) + 300;\n", `          if (f.manual) { flashEv(f.ev); delay = 1400; } // 剛在 3D 打完，不再重播
          else if (!skip3d && D3 && D3.watchable()) {
            // 桌機：3D 觀戰，演完再接著打；載入失敗改回平面單挑
            const keep = battleKey;
            i++;
            D3.watch(f, duelInfo(S.generals[f.duel[0]], S.generals[f.duel[1]]), (k) => { battleKey = k || keep; }).then((ok) => {
              if (!done) timer = setTimeout(step, ok ? 200 : playDuel(duelEl, f, duelTimers) + 300);
            });
            return;
          } else { skip3d = false; delay = playDuel(duelEl, f, duelTimers) + 300; }
`],
  ["{ runPhase(keys[e.key]); return true; }", "{ if (keys[e.key] === 'duel' && mySide()) playDuelLive(mySide()); else runPhase(keys[e.key]); return true; }"],
]);
console.log(game + '：已接上 3D 一騎討');
