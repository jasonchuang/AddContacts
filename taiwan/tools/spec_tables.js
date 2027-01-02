// 由 js/tuning.js 產生 SPEC.md「手感數值」一節的表格，數值永遠以 tuning.js 為準，文件不會跟程式對不上。
// 執行：node sangoku/tools/spec_tables.js          → 更新 SPEC.md
//       node sangoku/tools/spec_tables.js --check  → 只檢查（不一致或有數值沒寫說明時，結束碼為 1）
// build.js 每次打包都會自動執行更新；單元測試會執行檢查。
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SPEC = path.join(root, 'SPEC.md');
const START = '<!-- tuning:start（以下由 tools/spec_tables.js 依 js/tuning.js 產生，請改 tuning.js 或本工具的說明，不要直接改表格） -->';
const END = '<!-- tuning:end -->';

// 每一列：[數值名稱（可多個，用 / 相連）, 意義, 調大會怎樣（可省略）]
const DOCS = [
  { key: 'battle', title: '戰鬥', effect: true, rows: [
    [['lossRate'], '每回合基本傷害係數', '戰鬥更快結束、雙方損失更重'],
    [['wallPerDefense'], '守方戰力 ×(1＋城防/此值)；城防 999 約 ×1.4', '**調小**守城更強'],
    [['wallWearMin', 'wallWearMax'], '每回合城防損耗', '長期圍城更容易破城'],
    [['maxRounds'], '超過即「久攻不下」撤兵', '允許更長的攻城戰'],
    [['routDefender'], '守軍剩不到此比例且少於攻方一半就城破', '城更容易破'],
    [['routAttacker'], '攻方剩不到此比例且少於守方就敗退', '進攻方更早放棄'],
    [['retreatLoss'], '撤退時殿後損失', '撤退代價更高'],
    [['aiArmy'], '電腦一次出征最多帶幾名武將（玩家不限人數；守城時城中武將全部參與）', '電腦進攻更強、後方武將更少'],
    [['phaseRounds'], '手動指揮時，每下一次指令打幾回合', '下指令的次數變少'],
  ] },
  { key: 'orders', title: '戰鬥指令', rows: [
    [['assault.dealt', 'assault.taken'], '突擊：對敵傷害、我方損失倍率'],
    [['hold.dealt', 'hold.taken'], '穩守：對敵傷害、我方損失倍率'],
    [['schemeSuccess'], '主動計略成功時對敵傷害倍率'],
    [['schemeFail'], '主動計略失敗時我方損失倍率'],
    [['schemeMin', 'schemeMax'], '主動計略成功率上下限（智略越高越容易成功）'],
    [['passiveScheme'], '智略 75 以上自動用計，或守方識破反擊時的倍率'],
  ] },
  { key: 'units', title: '兵種', rows: [
    [['counter', 'countered'], '陸上相剋（刀牌兵剋砲兵、砲兵剋鳥銃兵、鳥銃兵剋刀牌兵）：剋制方、被剋方；水師不參加相剋'],
    [['apt'], '主將對該兵種的適性'],
    [['tankPower', 'artPower', 'airPower'], '鳥銃兵、砲兵的每兵戰力倍率（刀牌兵為 1）；airPower 本作未使用'],
    [['airWinter'], '本作未使用（引擎保留）'],
    [['airStrike'], '本作未使用（引擎保留）'],
    [['navyPort', 'navyInland'], '水師攻守港口城／內陸城的每兵戰力倍率'],
    [['navalGun'], '開戰船砲：敵方損失 ×(1＋水師比例×此值)，只限港口城'],
    [['infSturdy', 'airSturdy'], '刀牌兵比例減少的損失（airSturdy 本作未使用）'],
    [['tankIntoArt'], '鳥銃兵衝上砲兵陣地（守方砲兵 ≥ 35%）時我方損失倍率'],
    [['artWall'], '攻方砲兵比例 ×此值，每回合額外削減城防'],
  ] },
  { key: 'duel', title: '單挑', rows: [
    [['autoChance'], '電腦戰鬥中，雙方猛將（武力 ≥ 70 與 ≥ 50）自動單挑的機率'],
    [['moraleLoss'], '單挑落敗方的兵力損失'],
    [['hitBase', 'hitMin', 'hitMax'], '命中率＝基礎＋武力差/60，限制在上下限之間'],
    [['critBase', 'critMult'], '會心一擊機率（武力 85 以上再加）與傷害倍率'],
  ] },
  { key: 'economy', title: '經濟', rows: [
    [['commerceGold'], '每點商業的月收入（再乘民心；太守依政務加成）'],
    [['harvestPerFarm'], '七月秋收：每點農業的糧（再乘民心）'],
    [['upkeepPer'], '每多少兵每月付 1 金軍餉'],
    [['foodPer'], '每多少兵每月吃 1 糧'],
    [['troopCapPop', 'troopCapMin'], '一城可養兵力＝人口 × 此值（有最低值）'],
    [['desertUnpaid', 'desertStarve'], '欠餉、缺糧時的逃兵比例'],
  ] },
  { key: 'export', title: '通商（開港後的港口城）', rows: [
    [['perCommerce'], '每點商業換得的金', '通商收入更多'],
    [['perProduct'], '勢力每擁有一處物產（茶、糖、樟腦）加的金', '搶物產城更有價值'],
    [['polBonus'], '負責武將政務每高於 50 一點，收入增加的比例'],
  ] },
  { key: 'build', title: '近代化建設', rows: [
    [['railway', 'telegraph', 'machine'], '鐵路、電報、機器局的花費（金）', '建設更慢普及'],
    [['minCommerce'], '城市商業需達此值才能建設'],
    [['telegraphDefense'], '有電報的城，守方戰力倍率', '電報城更難攻'],
    [['machineDiscount'], '有機器局的城，鳥銃兵與砲兵徵兵花費倍率', '**調小**火器兵更便宜'],
  ] },
  { key: 'ban', title: '渡台禁令', rows: [
    [['maxTroops'], '受禁令的勢力，從閩南運兵到台澎一次的上限', '禁令影響變小'],
    [['popGrowth'], '禁令期間台澎人口成長倍率', '人口成長受影響變小'],
  ] },
  { key: 'terrain', title: '地形', rows: [
    [['mountainNative'], '原住民勢力在山區城（埔里、花蓮、卑南、恆春）守城的戰力倍率', '山區更難攻'],
  ] },
  { key: 'doctor', title: '醫者特性（馬偕）', rows: [
    [['order'], '所在城市每月民心增加'],
    [['pop'], '所在城市每月人口額外成長比例'],
  ] },
  { key: 'trade', title: '交易', rows: [
    [['minCommerce'], '商業達到此值的城才能交易'],
    [['buyPrice', 'sellPrice'], '每 100 糧的買價／賣價（金，基準）'],
    [['harvestMult', 'springMult'], '糧價季節倍率：秋收後（7～9 月）便宜、青黃不接（3～5 月）貴'],
    [['polBonus'], '負責武將政務每高於 50 一點，價格好多少'],
    [['maxPerCommerce'], '單次最多交易糧＝商業 × 此值'],
  ] },
  { key: 'gift', title: '外交送禮', rows: [
    [['relPer100'], '每送 100 金，友好度上升多少'],
    [['foodPerGold'], '送糧時幾糧折算 1 金'],
    [['relMax'], '送禮最多把友好度提到此值'],
    [['chaBonus'], '使者魅力每高於 50 一點，效果提高多少'],
  ] },
  { key: 'treasure', title: '寶物規則', rows: [
    [['searchBase', 'searchIntDiv'], '搜索時找到城中無主寶物的機率：基本值＋智略/此值'],
  ] },
  { key: 'recruit', title: '登用', rows: [
    [['freeBase', 'freeCha', 'freeMax'], '在野武將：成功率＝基礎＋魅力/100×係數，上限'],
    [['prisonerBase', 'prisonerCha', 'prisonerMax'], '俘虜（再扣忠誠）'],
    [['rulerExecute'], '電腦俘虜敵方君主時斬首的機率（否則釋放回國）；被俘君主不能關押或登用'],
  ] },
];

function get(obj, p) { return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function fmt(v) {
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${x}`).join('、');
  return String(v);
}
function leaves(obj, prefix) {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    // 適性表（S/A/B/C）當成一個數值
    if (v && typeof v === 'object' && !('S' in v)) out.push(...leaves(v, p)); else out.push(p);
  }
  return out;
}

function generate(T) {
  const lines = [START, ''];
  const documented = new Set();
  for (const sec of DOCS) {
    lines.push(`### ${sec.title} \`${sec.key}\``, '');
    lines.push(sec.effect ? '| 名稱 | 目前 | 意義 | 調大會怎樣 |' : '| 名稱 | 目前 | 意義 |');
    lines.push(sec.effect ? '|---|---|---|---|' : '|---|---|---|');
    for (const [paths, meaning, effect] of sec.rows) {
      paths.forEach((p) => documented.add(`${sec.key}.${p}`));
      const vals = paths.map((p) => {
        const v = get(T[sec.key], p);
        if (v === undefined) throw new Error(`tuning.js 沒有 ${sec.key}.${p}`);
        return fmt(v);
      });
      const cells = [paths.join(' / '), vals.join(' / '), meaning];
      if (sec.effect) cells.push(effect || '');
      lines.push(`| ${cells.join(' | ')} |`);
    }
    lines.push('');
  }
  // 難易度
  // 寶物（誰持有見 js/treasures.js）
  lines.push('### 寶物 `treasures`', '', '效果：duel 單挑武力加值、atk 出征戰力倍率、def 守城戰力倍率、escape 城破時必定突圍。一支部隊取倍率最高的一位。', '');
  lines.push('| 寶物 | 效果 |', '|---|---|');
  for (const [name, k] of Object.entries(T.treasures)) {
    Object.keys(k).forEach((f) => documented.add(`treasures.${name}.${f}`));
    lines.push(`| ${name} | ${fmt(k)} |`);
  }
  lines.push('');
  lines.push('### 難易度 `difficulty`', '');
  lines.push('| | 玩家收入 | 玩家戰力 | 電腦收入 | 電腦戰力 | 電腦出兵門檻 aiAggro | 登用加成 |', '|---|---|---|---|---|---|---|');
  for (const [k, d] of Object.entries(T.difficulty)) {
    ['label', 'playerIncome', 'playerPower', 'aiIncome', 'aiPower', 'aiAggro', 'recruit'].forEach((f) => documented.add(`difficulty.${k}.${f}`));
    const aggro = d.aiAggro > 1 ? '（較保守）' : d.aiAggro < 1 ? '（較積極）' : '';
    lines.push(`| ${d.label} | ×${d.playerIncome} | ×${d.playerPower} | ×${d.aiIncome} | ×${d.aiPower} | ${d.aiAggro}${aggro} | ${d.recruit ? `+${Math.round(d.recruit * 100)}%` : '0'} |`);
  }
  lines.push('', '難易度選單的說明文字由數值自動產生，改數值不用另外改說明。', '', END);
  // 沒寫說明的數值
  const missing = leaves(T).filter((p) => !documented.has(p));
  return { text: lines.join('\n'), missing };
}

function load() {
  global.TK = global.TK || {};
  delete require.cache[require.resolve(path.join(root, 'js', 'tuning.js'))];
  require(path.join(root, 'js', 'tuning.js'));
  return global.TK.TUNING;
}

// 回傳 { ok, changed, missing, text }
function run(check) {
  const { text, missing } = generate(load());
  const spec = fs.readFileSync(SPEC, 'utf8');
  const a = spec.indexOf(START), b = spec.indexOf(END);
  if (a < 0 || b < 0) throw new Error('SPEC.md 找不到 tuning:start / tuning:end 標記');
  const next = spec.slice(0, a) + text + spec.slice(b + END.length);
  const changed = next !== spec;
  if (!check && changed) fs.writeFileSync(SPEC, next);
  return { ok: !missing.length && (!check || !changed), changed, missing };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const r = run(check);
  if (r.missing.length) console.log('以下數值在 tools/spec_tables.js 沒有說明：' + r.missing.join('、'));
  if (check) console.log(r.changed ? 'SPEC.md 的數值表與 tuning.js 不一致，請執行 node sangoku/tools/spec_tables.js' : 'SPEC.md 與 tuning.js 一致');
  else console.log(r.changed ? '已更新 SPEC.md 的數值表' : 'SPEC.md 數值表已是最新');
  process.exit(r.ok ? 0 : 1);
}
module.exports = { run };
