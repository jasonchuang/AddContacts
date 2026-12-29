/* 二戰（歐洲）：名稱、兵種、陣營旗號與專屬規則（數字在 tuning.js）。
 * 德國旗用灰底鐵十字（當時軍隊的識別標誌），不使用納粹標誌；遊戲不提供任何針對平民的指令。 */
(function (TK) {
  'use strict';
  const W = () => TK.TUNING.war, E = () => TK.Engine;
  const now = (s) => s.year * 12 + s.month, at = (a) => a[0] * 12 + a[1];
  // 制空權：同一陣營的空軍佔全部空軍的比例（0～1，都沒有飛機時算各半）
  function airShare(s, side) {
    let a = 0, b = 0;
    for (const c of Object.values(s.cities)) {
      const x = E().sideOf(s, c.owner);
      if (!x) continue;
      const n = E().mixOf(c).air || 0;
      if (x === 'A') a += n; else b += n;
    }
    const p = a + b ? a / (a + b) : 0.5;
    return side === 'A' ? p : 1 - p;
  }
  // 羅馬尼亞的油田（布加勒斯特）落入同盟國手中，德國的戰車與飛機就缺油
  const noOil = (s) => !!s.cities['布加勒斯特'] && E().sideOf(s, s.cities['布加勒斯特'].owner) === 'A';
  // 美軍每月抵達人數：登陸歐洲的準備完成後加倍
  // 合成油廠遭轟炸：英美都在作戰時，德軍戰力從 fuelFrom 起逐月下降
  const fuel = (s) => (s.flags.usa && E().active(s.factions.britain) ? Math.max(W().fuelMin, 1 - Math.max(0, now(s) - at(W().fuelFrom)) * W().fuelPerMonth) : 1);
  const usArmy = (s) => Math.round(W().usMonthly * (now(s) >= at(W().usSurge) ? W().usSurgeMult : 1));
  // 日本將領沒有專屬圖時，用系列原本的東亞臉通用圖
  const JAPAN = '南雲忠一 山口多聞 小澤治三郎 井上成美 今村均 栗林忠道 近藤信竹 古賀峯一 栗田健男 小磯國昭 鈴木貫太郎 豐田副武 八原博通 島田叡'.split(' ');
  TK.THEME = {
    id: 'ww2', name: '二戰 燃燒大陸', brand: '二戰燃燒大陸', seal: ['二', '戰'], sub: '布拉格到柏林・鋼鐵與冰雪的七年', pick: '從 1938 年的秋天到 1945 年的廢墟，選一個時刻登場',
    advisorHello: '閣下，請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: '局勢瞬息萬變。諸位，各就各位！',
    generic: '通用_西洋近代',
    genericOf: (n) => (JAPAN.includes(n) ? '_通用近代武將' : ''),
    // 二戰時期的城名（建立地圖時換掉，座標不變）
    cityNames: { 察里津: '史達林格勒', 聖彼得堡: '列寧格勒', 里爾: '敦克爾克', 君士坦丁堡: '伊斯坦堡' },
    units: {
      inf: { name: '步兵', short: '步', cost: 100, start: 0.62, desc: '守城主力，便宜耐打，巷戰不可少；剋制砲兵' },
      tank: { name: '裝甲', short: '甲', cost: 420, needs: 'arsenal', start: 0.06, desc: '突破的矛頭：出陣兵力兩成以上是裝甲，打下城後本月還能再行動一次；剋制步兵。只有兵工廠城能徵' },
      art: { name: '砲兵', short: '砲', cost: 200, start: 0.22, desc: '含反戰車砲。開戰齊射、削弱工事；剋制裝甲' },
      air: { name: '空軍', short: '空', cost: 500, needs: 'airfield', start: 0.07, desc: '轟炸與掩護，不受地面部隊剋制，冬季效果減半。陣營的空軍越多，制空權越大。只有機場城能徵' },
      navy: { name: '海軍', short: '海', cost: 300, needs: 'port', start: 0.1, desc: '攻守港口時艦砲支援；渡海登陸必備。只有港口城能徵' },
    },
    beats: '步剋砲・砲剋裝甲・裝甲剋步',
    idle: ['閣下，請下令。', '裝甲部隊跑得快，但油料和步兵要跟得上。', '抬頭看看：天空是誰的，戰場就是誰的。', '冬天的東線，兩邊的敵人都是嚴寒。', '後方的工廠和前線一樣重要。'],
    flags: {
      poland: ['h2', '#ffffff', '#d2233c'], czech: ['wedge', '#ffffff', '#d2233c', '#1f4d92'],
      britain: ['union'], usa: ['stars'], france: ['v', '#26408b', '#ffffff', '#d8303c'], vichy: ['v', '#5a6c9c', '#efe9da', '#b8606a'], soviet: ['redstar'],
      belgium: ['v', '#1c1c1c', '#f6d33c', '#d8303c'], netherlands: ['h', '#b8283a', '#ffffff', '#26468b'], yugoslavia: ['h', '#26468b', '#ffffff', '#c6363c'], greece: ['cross', '#2a5ca8', '#ffffff'],
      germany: ['iron', '#9a9d9a'], italy: ['v', '#2c8c4c', '#ffffff', '#ce2b37'], finland: ['cross', '#ffffff', '#2a5490'], hungary: ['h', '#c8202c', '#ffffff', '#2f7d3c'], romania: ['v', '#1f3f8c', '#f6cf2c', '#c8203a'], bulgaria: ['h', '#ffffff', '#2f7d4c', '#c8202c'],
    },
    epilogue: '這場戰爭在歐洲奪走了四千萬以上的生命，平民比士兵還多，其中六百萬猶太人死於納粹德國的大屠殺。人們在廢墟上建立聯合國，希望不要再有下一次。',
    scenes: { dunkirk: 'sea', naval: 'sea', uboat: 'sea', landing: 'sea', eastfront: 'field_plain', winter: 'field_snow', stalingrad: 'field_snow', tank: 'field_plain', air: 'field_plain', desert: 'field_plain', bridge: 'field_river', balkan: 'field_mountain', ardennes: 'field_snow' },
    tense: ['dunkirk', 'naval', 'uboat', 'landing', 'eastfront', 'winter', 'stalingrad', 'tank', 'air', 'ruins', 'ardennes', 'bridge'],
    rules: {
      airShare,
      // 收入：大西洋潛艇戰壓低英國；租借法案補助英國與蘇聯；1943 年起戰略轟炸壓低德國
      income(s, fid) {
        const w = W();
        if (fid === 'britain') return (s.flags.atlantic || E().calm(s, fid) ? 1 : w.uboat) * (s.flags.lendlease ? w.lendLease : 1);
        if (fid === 'soviet') return s.flags.lendlease ? w.lendLease : 1;
        if (fid === 'germany' && E().active(s.factions.britain)) return Math.max(w.bombingMin, 1 - Math.max(0, (now(s) - at(w.bombingFrom)) / 12) * w.bombingPerYear);
        return 1;
      },
      // 制空權：空軍多的一方戰力提高，少的一方下降
      power(s, fid) {
        const side = E().sideOf(s, fid);
        return side ? (1 + (airShare(s, side) - 0.5) * 2 * W().airEdge) * (fid === 'germany' ? (noOil(s) ? W().noOil : 1) * fuel(s) : 1) : 1;
      },
      // 每月：蘇聯東遷工廠的補充、美國參戰後的援軍
      tick(s) {
        const e = E(), w = W();
        if (e.active(s.factions.soviet) && s.flags.ural) {
          const to = ['莫斯科', '察里津', '第比利斯', '聖彼得堡'].map((id) => s.cities[id]).find((c) => c.owner === 'soviet');
          if (to) { e.addUnits(to, e.scaleMix({ inf: 0.66, tank: 0.12, art: 0.16, air: 0.06 }, w.uralMonthly), 55); to.gold += w.uralGold; to.food += w.uralFood; }
        }
        if (s.flags.usa) {
          // 有歐洲大陸的港口就直接上岸，否則先到英國
          const owner = e.active(s.factions.usa) ? 'usa' : 'britain';
          const to = ['布雷斯特', '康城', '馬賽', '普利茅斯', '曼徹斯特', '倫敦'].map((id) => s.cities[id]).find((c) => c.owner === owner);
          if (to) {
            e.addUnits(to, e.scaleMix({ inf: 0.45, tank: 0.14, art: 0.13, air: 0.08, navy: 0.2 }, usArmy(s)), 60);
            // 橫越大西洋的補給：軍糧隨軍抵達
            to.food += Math.round(usArmy(s) * w.usSupply);
          }
        }
      },
      status(s) {
        const w = W(), out = [], side = s.player && E().sideOf(s, s.player);
        if (side && E().calm(s, s.player)) out.push(['和平時期', '還沒有參戰：可以徵兵、訓練、發展內政與調動部隊，不能進攻。局勢由歷史事件推進']);
        else if (side) {
          const p = airShare(s, side);
          out.push([`制空 ${Math.round(p * 100)}%`, `我方陣營的空軍佔全戰場的 ${Math.round(p * 100)}%：戰力 ×${(1 + (p - 0.5) * 2 * w.airEdge).toFixed(2)}`]);
        }
        const g = this.income(s, 'germany');
        if (E().active(s.factions.germany) && g < 1) out.push([`轟炸 −${Math.round((1 - g) * 100)}%`, '英美戰略轟炸：德國的收入逐年下降']);
        if (E().active(s.factions.britain) && !E().calm(s, 'britain') && !s.flags.atlantic) out.push(['潛艇戰', `大西洋之戰：英國收入 ×${w.uboat}`]);
        if (E().active(s.factions.germany) && noOil(s)) out.push(['油料短缺', `布加勒斯特的油田落入同盟國手中：德國戰力 ×${w.noOil}`]);
        if (E().active(s.factions.germany) && fuel(s) < 1) out.push([`缺油 −${Math.round((1 - fuel(s)) * 100)}%`, '合成油廠遭到轟炸：德國戰力逐月下降']);
        if (s.flags.lendlease) out.push(['租借法案', `美國援助：英國與蘇聯收入 ×${w.lendLease}`]);
        if (s.flags.usa) out.push(['美國參戰', `每月有 ${usArmy(s)} 名美軍抵達西線`]);
        if (s.flags.ural && E().active(s.factions.soviet)) out.push(['烏拉爾工廠', `東遷的工廠全力生產：蘇聯每月補充 ${w.uralMonthly} 兵`]);
        return out;
      },
    },
  };
})(globalThis.TK = globalThis.TK || {});
