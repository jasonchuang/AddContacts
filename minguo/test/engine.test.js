// 民國 群雄並起：規則與劇本測試。執行：node minguo/test/engine.test.js
'use strict';
const assert = require('assert');
const path = require('path');
for (const f of ['tuning.js', 'data.js', 'qing.js', 'scenarios.js', 'engine.js', 'ai.js', 'diplomacy.js', 'events.js', 'bios.js', 'mod.js']) require(path.join(__dirname, '..', 'js', f));
const { Engine: E } = globalThis.TK;

let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('ok  -', name); } catch (e) { console.error('FAIL-', name); throw e; } }
const D = TK.Diplomacy, EV = TK.Events;

test('被俘的君主：不能登用；斬首後由繼承人接任，釋放則回到本國；月底一定會被處置', () => {
  const s = E.newGame(null, 31);
  const fids = Object.keys(s.factions).filter((id) => { const f = s.factions[id]; return f.alive && !f.npc && !f.dormant && f.side !== 'axis' && E.citiesOf(s, id).length; });
  const [a, b] = fids;
  s.player = a;
  const ruler = s.generals[s.factions[b].ruler];
  const capture = () => {
    const city = E.citiesOf(s, a)[0];
    Object.assign(ruler, { status: 'prisoner', formerFaction: b, faction: null, city: city.id });
    return city;
  };
  let city = capture();
  assert.deepStrictEqual(E.capturedRulers(s, a).map((g) => g.name), [ruler.name]);
  const rec = E.generalsIn(s, city.id, (g) => g.status === 'active' && g.faction === a)[0];
  if (rec) assert(!E.exec(s, a, { type: 'recruit', city: city.id, general: rec.id, target: ruler.id }).ok, '君主不能登用');
  assert(E.exec(s, a, { type: 'release', city: city.id, target: ruler.id }).ok);
  assert.strictEqual(ruler.status, 'active');
  assert.strictEqual(ruler.faction, b);
  assert.strictEqual(s.cities[ruler.city].owner, b, '釋放後回到本國的城');
  city = capture();
  assert(E.exec(s, a, { type: 'execute', city: city.id, target: ruler.id }).ok);
  assert.strictEqual(ruler.status, 'dead');
  assert.notStrictEqual(s.factions[b].ruler, ruler.name, '斬首後換人');
  const s2 = E.newGame(null, 32);
  const r2 = s2.generals[s2.factions[b].ruler];
  Object.assign(r2, { status: 'prisoner', formerFaction: b, faction: null, city: E.citiesOf(s2, a)[0].id });
  E.monthEnd(s2);
  assert.strictEqual(E.capturedRulers(s2, a).length, 0, '月底一定會被處置');
});

test('劇本：十一個劇本都能開局，每個勢力有首領與城，AI 跑五年不出錯', () => {
  assert.deepStrictEqual(TK.SCENARIOS.map((x) => x.id), ['1853', '1856', '1894', '1900', '1911', '1915', '1917', '1920', '1924', '1926', '1928']);
  for (const sc of TK.SCENARIOS) {
    TK.SCENARIO = sc;
    const s = E.newGame(null, 7);
    for (const f of Object.values(s.factions)) {
      assert(E.citiesOf(s, f.id).length > 0, `${sc.title} ${f.name}`);
      assert(s.generals[f.ruler].ruler);
    }
    for (let i = 0; i < 60 && !s.over; i++) E.endTurn(s);
    for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && c.troops >= 0);
  }
});

test('兵種：五種兵，陸軍相剋為步剋砲、砲剋坦克、坦克剋步；空軍海軍不參加相剋', () => {
  assert.deepStrictEqual(E.UNIT_KEYS.map((k) => E.UNITS[k].name), ['步兵', '坦克', '砲兵', '空軍', '海軍']);
  const C = TK.TUNING.units.counter;
  assert.strictEqual(E.matchup('inf', 'art'), C);
  assert.strictEqual(E.matchup('art', 'tank'), C);
  assert.strictEqual(E.matchup('tank', 'inf'), C);
  assert(E.matchup('inf', 'tank') < 1);
  for (const k of E.UNIT_KEYS) { assert.strictEqual(E.matchup('air', k), 1); assert.strictEqual(E.matchup(k, 'navy'), 1); }
});

test('徵兵：坦克要兵工廠、空軍要機場、海軍要港口', () => {
  TK.SCENARIO = TK.scenarioById('1917');
  const s = E.newGame('zhi', 3);
  const nj = s.cities['南京'], bd = s.cities['保定'];
  nj.gold = bd.gold = 9000;
  const g1 = s.generals['李純'], g2 = s.generals['王承斌'];
  // 南京有兵工廠、機場、港口；保定都沒有
  for (const k of ['tank', 'air', 'navy']) {
    assert(E.maxDraft(s, nj, g1, k) > 0, '南京應可徵' + k);
    assert.strictEqual(E.maxDraft(s, bd, g2, k), 0, '保定不應可徵' + k);
  }
  const r = E.exec(s, 'zhi', { type: 'draft', city: '保定', general: '王承斌', unit: 'tank', amount: 1000 });
  assert(!r.ok && /兵工廠/.test(r.msg), JSON.stringify(r));
  const r2 = E.exec(s, 'zhi', { type: 'draft', city: '南京', general: '李純', unit: 'tank', amount: 1000 });
  assert(r2.ok, JSON.stringify(r2));
  assert(s.cities['南京'].mix.tank >= 1000);
});

test('海軍在港口城才有用、空軍冬季減半', () => {
  TK.SCENARIO = TK.scenarioById('1917');
  const s = E.newGame('zhi', 3);
  const gens = [s.generals['李純']];
  const atk = (units) => ({ faction: 'zhi', from: '南京', generals: gens, troops: E.unitsTotal(units), train: 50, units });
  const navy = Object.assign(E.emptyUnits(), { navy: 10000 });
  const port = E.battleStart(s, atk(navy), '上海');
  const inland = E.battleStart(s, atk(navy), '合肥');
  assert(port.bonusA > inland.bonusA * 3, `港口 ${port.bonusA} 內陸 ${inland.bonusA}`);
  const air = Object.assign(E.emptyUnits(), { air: 10000 });
  s.month = 6; const summer = E.battleStart(s, atk(air), '合肥').bonusA;
  s.month = 1; const winter = E.battleStart(s, atk(air), '合肥').bonusA;
  assert(winter < summer * 0.6, `夏 ${summer} 冬 ${winter}`);
});

test('護國戰爭：洪憲帝制、雲南起義、廣西響應，袁世凱病逝後北洋分裂為皖系與直系', () => {
  TK.SCENARIO = TK.scenarioById('1915');
  const s = E.newGame('dian', 5);
  for (const [y, m] of [[1915, 12], [1916, 1], [1916, 3], [1916, 6], [1916, 11]]) { s.year = y; s.month = m; EV.run(s); }
  assert.strictEqual(s.generals['袁世凱'].status, 'dead');
  assert.strictEqual(s.factions.duan.ruler, '段祺瑞');
  assert.strictEqual(s.factions.duan.name, '皖系');
  assert.strictEqual(s.factions.zhi.name, '直系');
  assert.strictEqual(s.generals['曹錕'].faction, 'zhi');
  assert.strictEqual(s.generals['蔡鍔'].status, 'dead');
  assert.strictEqual(s.generals['黃興'].status, 'dead');
  assert.strictEqual(D.stateOf(s, 'gui', 'dian'), 'alliance');
});

test('辛亥革命：各省獨立、孫中山就任、清帝退位改為北洋政府，宋教仁遇刺後二次革命', () => {
  TK.SCENARIO = TK.scenarioById('1911');
  const s = E.newGame('kmt', 5);
  const at = (y, m) => { s.year = y; s.month = m; return EV.run(s); };
  at(1911, 10);
  assert.strictEqual(s.cities['長沙'].owner, 'kmt');
  assert.strictEqual(s.generals['焦達峰'].faction, 'kmt');
  at(1911, 11);
  assert.strictEqual(s.generals['袁世凱'].faction, 'qing', '電腦清廷依史實起用袁世凱');
  assert.strictEqual(s.generals['吳祿貞'].status, 'dead');
  for (const c of ['太原', '昆明', '上海', '廣州', '南寧']) assert.strictEqual(s.cities[c].owner, 'kmt', c);
  assert.strictEqual(s.generals['蔡鍔'].faction, 'kmt');
  assert.strictEqual(s.generals['焦達峰'].status, 'dead');
  assert.strictEqual(s.generals['譚延闓'].faction, 'kmt');
  at(1911, 12);
  assert.strictEqual(s.cities['南京'].owner, 'kmt');
  assert.strictEqual(s.cities['成都'].owner, 'kmt');
  assert.strictEqual(s.factions.qing.ruler, '袁世凱');
  assert(!s.generals['載灃'].ruler && s.generals['載灃'].status === 'active');
  at(1912, 1);
  assert.strictEqual(s.factions.kmt.ruler, '孫中山');
  assert.strictEqual(s.factions.kmt.name, '南京臨時政府');
  assert(s.events_done.luhaodong !== undefined, '陸皓東的回憶');
  assert.strictEqual(s.generals['良弼'].status, 'dead');
  at(1912, 2);
  assert.strictEqual(s.factions.qing.name, '北洋政府');
  assert.strictEqual(D.stateOf(s, 'qing', 'kmt'), 'truce');
  assert.strictEqual(s.generals['載灃'].status, 'free');
  at(1913, 3);
  assert.strictEqual(s.generals['宋教仁'].status, 'dead');
  at(1913, 7);
  assert.strictEqual(D.stateOf(s, 'qing', 'kmt'), 'war');
  assert.strictEqual(s.factions.kmt.name, '討袁軍');
});

test('辛亥革命：玩家清廷不用袁世凱，北洋將領人心浮動，退位事件不會發生', () => {
  TK.SCENARIO = TK.scenarioById('1911');
  const s = E.newGame('qing', 5);
  const at = (y, m) => { s.year = y; s.month = m; return EV.run(s); };
  at(1911, 10); at(1911, 11);
  assert(s.choices.includes('yuan_recalled'));
  EV.choose(s, 'yuan_recalled', 1);
  assert.strictEqual(s.generals['袁世凱'].status, 'free');
  assert.strictEqual(s.generals['段祺瑞'].loyalty, 50);
  at(1911, 12); at(1912, 1); at(1912, 2);
  assert.strictEqual(s.factions.qing.ruler, '載灃');
  assert(s.events_done.abdication === undefined);
  assert.strictEqual(s.factions.qing.name, '清廷');
});

test('地方事件：五四運動只在 1919 年 5～6 月發生，晚開局的劇本不會補發', () => {
  TK.SCENARIO = TK.scenarioById('1917');
  const s = E.newGame('duan', 5);
  s.year = 1919; s.month = 5;
  const o = s.cities['北京'].order;
  assert(EV.run(s).some((e) => e.id === 'may4'));
  assert(s.cities['北京'].order < o);
  TK.SCENARIO = TK.scenarioById('1920');
  const s2 = E.newGame('duan', 5);
  assert(!EV.run(s2).some((e) => e.id === 'may4'));
  assert(TK.SCENARIOS.every((sc) => sc.events.some((e) => e.id === 'wushe')));
});

test('自訂劇本：匯出再匯入可以開局；格式錯誤會用中文說明；範例劇本可以玩', () => {
  const M = TK.Mod;
  const d = JSON.parse(JSON.stringify(M.exportScenario(TK.scenarioById('1924'))));
  d.id = 'test'; d.title = '測試劇本';
  d.generals.find((g) => g.name === '吳佩孚').war = 99;
  const sc = M.register(M.importScenario(d));
  TK.SCENARIO = TK.scenarioById('mod:test');
  assert.strictEqual(TK.SCENARIO, sc);
  const s = E.newGame('zhi', 3);
  assert.strictEqual(s.generals['吳佩孚'].war, 99);
  for (let i = 0; i < 24 && !s.over; i++) E.endTurn(s);
  const bad = JSON.parse(JSON.stringify(d));
  bad.generals[0].city = '火星';
  bad.factions[0].ruler = '無名氏';
  assert.throws(() => M.importScenario(bad), (e) => /火星/.test(e.message) && /無名氏/.test(e.message));
  const sample = M.register(M.importScenario(M.sample()));
  TK.SCENARIO = sample;
  const s2 = E.newGame('dian', 4);
  assert.strictEqual(s2.generals['蔡鍔'].faction, 'dian');
  for (let i = 0; i < 24 && !s2.over; i++) E.endTurn(s2);
  M.remove('mod:test'); M.remove(sample.id);
  assert(!TK.SCENARIOS.some((x) => x.mod));
});

test('直奉大戰：北京政變，馮玉祥倒戈，國民軍佔領北京', () => {
  TK.SCENARIO = TK.scenarioById('1924');
  const s = E.newGame('feng', 30);
  EV.run(s);
  s.year = 1924; s.month = 10;
  EV.run(s);
  assert.strictEqual(s.generals['馮玉祥'].faction, 'guomin');
  assert.strictEqual(s.cities['北京'].owner, 'guomin');
  assert.strictEqual(D.stateOf(s, 'guomin', 'zhi'), 'war');
});

test('東北易幟：電腦控制奉系時易幟歸順；玩家扮演奉系可以選擇', () => {
  TK.SCENARIO = TK.scenarioById('1928');
  const s = E.newGame('kmt', 40);
  EV.run(s);
  s.year = 1928; s.month = 6; EV.run(s);
  assert.strictEqual(s.generals['張作霖'].status, 'dead');
  s.year = 1928; s.month = 12; EV.run(s);
  assert(!s.factions.feng.alive, '奉系應已易幟');
  assert.strictEqual(s.cities['瀋陽'].owner, 'kmt');
  const p = E.newGame('feng', 41);
  EV.run(p); p.year = 1928; p.month = 6; EV.run(p); p.year = 1928; p.month = 12; EV.run(p);
  assert(p.choices.includes('yizhi'));
  EV.choose(p, 'yizhi', 1);
  assert(p.factions.feng.alive);
});

// ---------- 清末劇本 ----------
const run = (id, fid, seed, months, bot) => { // 讓電腦照策略代打 months 個月，回傳局面
  TK.SCENARIO = TK.scenarioById(id);
  const s = E.newGame(fid, seed);
  EV.run(s);
  for (let i = 0; i < months && !s.over; i++) {
    for (const x of (s.choices || []).slice()) EV.choose(s, x, EV.findEvent(s, x).aiChoice || 0);
    if (bot !== false) TK.AI.run(s, fid);
    E.endTurn(s);
  }
  return s;
};

test('清末兵種：步騎砲水，相剋為步剋騎、騎剋砲、砲剋步；沒有空軍；民國劇本不受影響', () => {
  TK.SCENARIO = TK.scenarioById('1853');
  assert.deepStrictEqual(E.unitKeys(), ['inf', 'tank', 'art', 'navy']);
  assert.strictEqual(E.UNITS.tank.name, '騎兵');
  assert.strictEqual(E.UNITS.navy.name, '水師');
  const C = TK.TUNING.units.counter;
  assert.strictEqual(E.matchup('inf', 'tank'), C);
  assert.strictEqual(E.matchup('tank', 'art'), C);
  assert.strictEqual(E.matchup('art', 'inf'), C);
  const s = E.newGame('qing', 3);
  const bj = s.cities['北京']; bj.gold = 9000;
  assert(E.maxDraft(s, bj, s.generals['僧格林沁'], 'tank') > 0, '騎兵不需要兵工廠');
  assert.strictEqual(E.maxDraft(s, bj, s.generals['僧格林沁'], 'air'), 0);
  for (const c of Object.values(s.cities)) assert.strictEqual(c.mix.air, 0, c.id);
  TK.SCENARIO = TK.scenarioById('1917');
  assert.strictEqual(E.UNITS.tank.name, '坦克');
  assert.strictEqual(E.unitKeys().length, 5);
  assert.strictEqual(E.matchup('inf', 'art'), C);
});

test('清末才有的城只在清末劇本出現', () => {
  for (const sc of TK.SCENARIOS) {
    const ids = sc.cities.map((c) => c.id);
    for (const c of ['大沽', '旅順', '威海衛', '平壤', '安慶', '亳州', '日本艦隊']) if (sc.era !== 'qing') assert(!ids.includes(c), `${sc.id} ${c}`);
  }
  assert(TK.scenarioById('1894').cities.some((c) => c.id === '平壤'));
});

test('太平天國：天京事變由玩家抉擇，忍讓東王可保住兵力；曾國藩練成湘軍', () => {
  TK.SCENARIO = TK.scenarioById('1853');
  const s = E.newGame('taiping', 5);
  const at = (y, m) => { s.year = y; s.month = m; return EV.run(s); };
  const before = s.cities['長沙'].troops;
  at(1853, 9);
  assert(s.cities['長沙'].troops > before + 10000);
  assert.strictEqual(s.generals['彭玉麟'].faction, 'qing');
  at(1856, 9);
  assert(s.choices.includes('tp_infight'));
  EV.choose(s, 'tp_infight', 1);
  assert.strictEqual(s.generals['楊秀清'].status, 'active');
  at(1857, 6);
  assert(s.events_done.tp_shi_leaves === undefined, '沒有內訌，石達開就不會出走');
  const q = E.newGame('qing', 5);
  q.year = 1856; q.month = 9; EV.run(q);
  assert.strictEqual(q.generals['楊秀清'].status, 'dead');
  q.year = 1861; q.month = 11; EV.run(q);
  assert.strictEqual(q.factions.qing.ruler, '慈禧太后');
});

test('聯軍：可借道盟友的城進攻，不能互打；海上艦隊不能被攻打、不能發展', () => {
  TK.SCENARIO = TK.scenarioById('1900');
  const s = E.newGame('it', 5);
  s.year = 1900; s.month = 6; EV.run(s);
  assert.strictEqual(D.stateOf(s, 'it', 'qing'), 'war');
  assert(E.reach(s, '義國艦隊').includes('大沽'));
  assert(!E.reach(s, '義國艦隊').includes('天津'));
  s.cities['大沽'].owner = 'jp';
  assert(E.reach(s, '義國艦隊').includes('天津'), '日軍拿下大沽後，義軍可以借道');
  assert(!D.canAttack(s, 'it', 'jp'));
  const r = E.exec(s, 'it', { type: 'farm', city: '義國艦隊', general: '加里奧尼' });
  assert(!r.ok && /基地/.test(r.msg), JSON.stringify(r));
  assert.strictEqual(E.maxDraft(s, s.cities['義國艦隊'], s.generals['加里奧尼'], 'inf'), 0);
  assert(!D.exec(s, 'it', { type: 'diplo', act: 'truce', target: 'qing', general: '加里奧尼' }).ok, '和戰由事件決定');
});

test('期限與評等：聯軍拿下北京就勝利並評等，清廷丟了北京就失敗，守到期限評甲等', () => {
  TK.SCENARIO = TK.scenarioById('1900');
  const win = E.newGame('jp', 5);
  for (const [c, f] of [['大沽', 'gb'], ['天津', 'ru'], ['北京', 'jp']]) win.cities[c].owner = f;
  E.judge(win);
  assert.strictEqual(win.over.result + win.over.rank, 'win甲等');
  const part = E.newGame('it', 5);
  for (const [c, f] of [['大沽', 'gb'], ['天津', 'it'], ['北京', 'jp']]) part.cities[c].owner = f;
  E.judge(part);
  assert.strictEqual(part.over.rank, '乙等');
  const lose = E.newGame('qing', 5);
  lose.cities['北京'].owner = 'jp';
  E.judge(lose);
  assert.strictEqual(lose.over.result + lose.over.rank, 'lose丁等');
  const hold = E.newGame('qing', 5);
  E.judge(hold); assert(!hold.over);
  hold.year = 1901; hold.month = 10;
  E.judge(hold);
  assert.strictEqual(hold.over.result + hold.over.rank, 'win甲等');
  const mid = E.newGame('qing', 5);
  mid.cities['大沽'].owner = 'jp';
  E.judge(mid, true); // 提前議和
  assert.strictEqual(mid.over.result + mid.over.rank, 'end乙等');
});

test('東南督撫：互保後不參戰，五城民心決定評等；北京陷落後聯軍依約撤出', () => {
  TK.SCENARIO = TK.scenarioById('1900');
  const s = E.newGame('dongnan', 5);
  s.year = 1900; s.month = 6; EV.run(s);
  assert(s.choices.includes('gz_mutual'));
  EV.choose(s, 'gz_mutual', 0);
  assert.strictEqual(D.stateOf(s, 'dongnan', 'jp'), 'truce');
  for (const c of ['大沽', '天津', '北京']) s.cities[c].owner = 'jp';
  s.month = 9; EV.run(s);
  assert.strictEqual(s.cities['北京'].owner, 'qing');
  assert.strictEqual(D.stateOf(s, 'jp', 'qing'), 'truce');
  for (const c of ['南京', '武漢', '上海', '廣州', '濟南']) s.cities[c].order = 90;
  s.year = 1901; s.month = 10; E.judge(s);
  assert.strictEqual(s.over.rank, '甲等');
});

test('英法聯軍：1858 年北上航線開通；天津條約後退出大沽並停戰；大沽之戰後戰爭重啟', () => {
  TK.SCENARIO = TK.scenarioById('1856');
  const s = E.newGame('taiping', 5);
  const at = (y, m) => { s.year = y; s.month = m; return EV.run(s); };
  assert(!E.neighbors(s, '香港').includes('大沽'));
  at(1857, 10);
  assert.strictEqual(s.factions.gb.ruler, '額爾金');
  assert.strictEqual(D.stateOf(s, 'qing', 'fr'), 'war');
  at(1858, 4);
  assert(E.neighbors(s, '香港').includes('大沽'));
  s.cities['大沽'].owner = 'gb';
  const hk = s.cities['香港'].troops;
  at(1858, 6);
  assert.strictEqual(s.cities['大沽'].owner, 'qing');
  assert(s.cities['香港'].troops > hk);
  assert.strictEqual(D.stateOf(s, 'qing', 'gb'), 'truce');
  at(1859, 6);
  assert.strictEqual(D.stateOf(s, 'qing', 'gb'), 'war');
});

test('甲午戰爭：黃海海戰後日軍才能登陸旅順、威海衛；避戰保船則水師無損', () => {
  TK.SCENARIO = TK.scenarioById('1894');
  const s = E.newGame('qing', 5);
  const at = (y, m) => { s.year = y; s.month = m; return EV.run(s); };
  assert(!E.neighbors(s, '日本艦隊').includes('旅順'));
  assert(s.cities['南京'].locked && E.ownerName(s, s.cities['南京']) === '各省觀望');
  at(1894, 8); EV.choose(s, 'jw_policy', 0);
  at(1894, 9);
  const navy = s.cities['威海衛'].mix.navy;
  EV.choose(s, 'jw_yellow', 1);
  assert.strictEqual(s.cities['威海衛'].mix.navy, navy);
  assert.strictEqual(s.generals['鄧世昌'].status, 'active');
  assert(E.neighbors(s, '日本艦隊').includes('旅順'));
});

test('清末四個劇本：每個勢力由電腦代打到結束，不出錯且期限劇本一定有結果', () => {
  for (const id of ['1856', '1894', '1900']) {
    for (const f of TK.scenarioById(id).factions) {
      const s = run(id, f.id, 11, 60);
      assert(s.over && s.over.rank, `${id} ${f.name} 沒有結果：${s.year}/${s.month}`);
      for (const c of Object.values(s.cities)) assert(Number.isFinite(c.troops) && c.troops >= 0, `${id} ${c.name}`);
    }
  }
  const s = run('1853', 'nian', 11, 48);
  for (const c of Object.values(s.cities)) assert(Number.isFinite(c.gold) && c.troops >= 0);
});

test('清末劇本匯出再匯入，規則與航線都保留', () => {
  const M = TK.Mod;
  const d = JSON.parse(JSON.stringify(M.exportScenario(TK.scenarioById('1894'))));
  d.id = 'qingtest';
  const sc = M.register(M.importScenario(d));
  assert.strictEqual(sc.era, 'qing');
  assert(sc.rules.goals.jp && sc.roads.some((r) => r[2] === 'sea'));
  M.remove(sc.id);
});

test('列傳：每一篇都對應到劇本中的武將，且欄位完整', () => {
  const names = new Set();
  for (const sc of TK.SCENARIOS) for (const g of sc.generals || []) names.add(g.name);
  for (const n of Object.keys(TK.QING_STATS)) names.add(n); // 清末人物有些由事件登場
  for (const [n, b] of Object.entries(TK.BIOS)) {
    assert(names.has(n), `列傳 ${n} 不在任何劇本`);
    assert(b.bio && b.bio.length > 20 && b.life !== undefined && b.home, `列傳 ${n} 欄位不完整`);
  }
});

test('SPEC.md 的數值表與 tuning.js 一致，且每個數值都有說明', () => {
  const r = require('../tools/spec_tables.js').run(true);
  assert(!r.missing.length, `沒有說明的數值：${r.missing.join('、')}`);
  assert(!r.changed, 'SPEC.md 數值表過期，請執行 node sangoku/tools/spec_tables.js');
});

console.log(`\n${passed} tests passed`);
