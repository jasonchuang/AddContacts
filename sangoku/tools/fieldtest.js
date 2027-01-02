// 走動戰場（#76）平衡檢查：同一場仗分別用「原本的自動戰鬥」與「走動戰場、雙方都由電腦走」打，比較勝率、損失、回合數。
// 執行：node sangoku/tools/fieldtest.js [場數，預設 600] [每場印出來：show]
'use strict';
const path = require('path');
// GAME=ww2（或 chuhan、mongol…）：測其他款的預覽版，直接取 docs/<遊戲>/preview/index.html 裡不碰畫面的程式
global.TK = {};
const GAME = process.env.GAME;
if (GAME) {
  const html = require('fs').readFileSync(path.join(__dirname, '../../docs', GAME, 'preview/index.html'), 'utf8');
  const VIEW = /^(portraits|sprites|scenes|audio)\/|^js\/(icons|anime|sprite|flags|portraits|mapview|scenes|audio|sound|music|voice|warroom|duel3d|ui)\.js$|^走動戰場/;
  for (const m of html.matchAll(/<script>\s*\/\* ([^*]+?) \*\/([\s\S]*?)<\/script>/g)) if (!VIEW.test(m[1])) (0, eval)(m[2]);
  (0, eval)(require('../../games/field.cjs').logic(GAME));
} else for (const f of ['tuning', 'data', 'scenarios', 'engine', 'ai', 'diplomacy', 'events', 'hegemony', 'emperor', 'treasures', 'field']) require(path.join('..', 'js', f + '.js'));
if (process.env.SET) for (const kv of process.env.SET.split(',')) { const [k, v] = kv.split('='); TK.TUNING.field[k] = +v; } // 試數值：SET=siege=200,lossRate=0.3
const E = TK.Engine, Fd = TK.Field, N = +(process.argv[2] || 600);
const clone = (x) => JSON.parse(JSON.stringify(x));
const rnd = { seed: 20270101 }, R = () => E.rand(rnd);

function setup() {
  const sc = TK.SCENARIOS[Math.floor(R() * TK.SCENARIOS.length)];
  TK.SCENARIO = sc;
  const s = E.newGame((sc.factions.find((f) => f.id && !f.npc) || sc.factions[0]).id, 1 + Math.floor(R() * 1e6), 'free');
  const list = Object.values(s.cities).filter((c) => c.owner && E.neighbors(s, c.id).some((id) => s.cities[id].owner !== c.owner) && E.officers(s, c.id).length);
  if (!list.length) return null;
  const from = list[Math.floor(R() * list.length)];
  const to = E.neighbors(s, from.id).map((id) => s.cities[id]).filter((c) => c.owner !== from.owner && !c.sea);
  if (!to.length) return null;
  const t = to[Math.floor(R() * to.length)];
  const all = E.officers(s, from.id).sort((a, b) => b.lead + b.war - a.lead - a.war), gens = all.slice(0, 1 + Math.floor(R() * (GAME ? 3 : all.length))); // 三國出征不限人數（#79）
  const aid = E.reinforcePlan ? E.reinforcePlan(s, t, from.id).reduce((n, x) => n + x.troops, 0) : 0;
  const troops = Math.max(1500, Math.round((t.troops + aid) * (0.6 + R() * 2.2)));
  return { sc, s, from: from.id, to: t.id, gens: gens.map((g) => g.id), troops, units: E.scaleMix(E.mixOf(from), troops), train: from.train, fid: from.owner };
}
function start(x, s, opts) {
  return E.battleStart(s, { faction: x.fid, generals: x.gens.map((id) => s.generals[id]), troops: x.troops, units: clone(x.units), train: x.train, from: x.from }, x.to, opts);
}
const B = {};
let bad = 0;
for (let i = 0; i < N; i++) {
  const x = setup();
  if (!x) continue;
  TK.SCENARIO = x.sc;
  const s1 = clone(x.s), c1 = start(x, s1);
  while (!c1.result) E.battleRound(s1, c1, 'normal');
  const s2 = clone(x.s), c2 = start(x, s2, { interactive: true });
  const F = Fd.create(s2, c2);
  Fd.autoPlay(s2, F, c2);
  Fd.finish(s2, F, c2);
  if (![c2.A.troops, c2.D.troops, c2.city.defense].every((v) => Number.isInteger(v) && v >= 0) || c2.A.troops > c2.A0 || c2.D.troops > c2.D0) bad++;
  const ratio = (c1.A0 * c1.bonusA) / Math.max(1, c1.D0 * c1.bonusD * (1 + x.s.cities[x.to].defense / TK.TUNING.battle.wallPerDefense));
  const k = ratio < 0.7 ? '1 <0.7' : ratio < 1 ? '2 0.7-1' : ratio < 1.3 ? '3 1-1.3' : ratio < 1.7 ? '4 1.3-1.7' : ratio < 2.5 ? '5 1.7-2.5' : '6 >2.5';
  const b = B[k] || (B[k] = { n: 0, w1: 0, w2: 0, a1: 0, a2: 0, d1: 0, d2: 0, t: 0, to: 0 });
  b.n++; b.w1 += c1.result === 'win'; b.w2 += c2.result === 'win'; b.t += F.turn; b.to += !!F.timeout;
  b.a1 += 1 - c1.A.troops / c1.A0; b.a2 += 1 - c2.A.troops / c2.A0;
  if (c1.result !== 'win') { b.d1 += 1 - c1.D.troops / c1.D0; b.nl1 = (b.nl1 || 0) + 1; }
  if (c2.result !== 'win') { b.d2 += 1 - c2.D.troops / c2.D0; b.nl2 = (b.nl2 || 0) + 1; }
}
const pc = (v) => `${Math.round(v * 100)}%`;
console.table(Object.keys(B).sort().map((k) => { const b = B[k]; return { 戰力比: k.slice(2), 場數: b.n, 勝率_自動: pc(b.w1 / b.n), 勝率_走動: pc(b.w2 / b.n), 攻方損失_自動: pc(b.a1 / b.n), 攻方損失_走動: pc(b.a2 / b.n), 守方損失_自動敗: pc(b.d1 / (b.nl1 || 1)), 守方損失_走動敗: pc(b.d2 / (b.nl2 || 1)), 平均回合: (b.t / b.n).toFixed(1), 超時: pc(b.to / b.n) }; }));
if (bad) { console.log('數值異常', bad, '場'); process.exitCode = 1; } else console.log('沒有發現數值異常。');
