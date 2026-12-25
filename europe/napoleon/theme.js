/* 拿破崙戰爭：名稱、兵種、陣營旗號與專屬規則（數字在 tuning.js） */
(function (TK) {
  'use strict';
  // 大陸封鎖：法國陣營控制的歐洲大陸港口越多，英國收入越低
  const isles = ['倫敦', '曼徹斯特', '愛丁堡', '都柏林', '普利茅斯', '直布羅陀', '馬爾他'];
  function portShare(s) {
    const E = TK.Engine, ports = Object.values(s.cities).filter((c) => c.port && !isles.includes(c.id));
    return ports.filter((c) => E.sideOf(s, c.owner) === 'B').length / ports.length;
  }
  TK.THEME = {
    id: 'napoleon', name: '拿破崙 鷹旗歲月', brand: '拿破崙鷹旗歲月', seal: ['鷹', '旗'], sub: '奧斯特里茨到滑鐵盧・歐洲戰火的十年', pick: '從 1805 年的秋天到 1815 年的夏天，選一個時刻登場',
    advisorHello: '閣下，請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: '歐洲的命運，將在這幾場會戰裡決定。諸位，各就各位！',
    generic: '通用_拿破崙時代',
    brick: false, sail: true, // 戰場用石砌堡壘；艦隊用風帆戰艦圖示
    land: ['inf', 'cav', 'art', 'guard'],
    counters: { inf: 'cav', cav: 'art', art: 'inf' },
    chargeFail: '撞上步兵方陣', breakText: '騎兵追擊，',
    facility: { arsenal: '軍械局' }, labels: { commerce: '商業' },
    words: { move: '行軍調動', depart: '縱隊已經上路' },
    devSpeech: {
      commerce: (n) => `市集與作坊重新熱鬧起來，商業上升了 ${n}。`,
      order: (n) => `我走訪了城裡的教堂與市集，民心上升了 ${n}。`,
      defense: (n) => `稜堡與砲台都加固了，工事上升了 ${n}。`,
    },
    // start：開局各城的兵種比例；needs：需要的城市設施
    units: {
      inf: { name: '步兵', short: '步', cost: 100, start: 0.62, desc: '戰列步兵，會戰的主體，耐打；結成方陣剋制騎兵' },
      cav: { name: '騎兵', short: '騎', cost: 220, start: 0.16, desc: '衝鋒與追擊：剋制砲兵；比例夠高時破城後可再行動一次。守軍步兵太多會結成方陣擋下衝鋒' },
      art: { name: '砲兵', short: '砲', cost: 200, start: 0.17, desc: '集中成大砲群，開戰齊射、削弱城防；剋制密集的步兵' },
      guard: { name: '近衛軍', short: '衛', cost: 380, needs: 'arsenal', desc: '百戰老兵，戰力最高，不受剋制關係影響。只有設軍械局的城能徵' },
      navy: { name: '艦隊', short: '艦', cost: 300, needs: 'port', start: 0.08, desc: '攻守港口時艦砲支援；渡海登陸必備。只有港口城能徵' },
    },
    beats: '步（方陣）剋騎・騎剋砲・砲剋步',
    idle: ['閣下，請下令。', '集中兵力，打在決定的地方。', '部隊靠肚子行軍，別忘了軍糧。', '盟友的動向，也要多留意。', '深入俄國之前，先想想冬天。'],
    cityNames: { 奧斯陸: '克里斯蒂安尼亞' },
    flags: {
      france: ['v', '#26408b', '#ffffff', '#d8303c'], britain: ['union'], austria: ['h', '#c8202c', '#ffffff', '#c8202c'], russia: ['h', '#ffffff', '#2456a6', '#d52b1e'], prussia: ['h', '#1c1c1c', '#ffffff', '#1c1c1c'],
      spain: ['h', '#c8202c', '#f6c93c', '#c8202c'], portugal: ['v', '#ffffff', '#2b56a8', '#ffffff'], holland: ['h', '#c8202c', '#ffffff', '#26408b'], rhine: ['v', '#ffffff', '#4d8fd0', '#ffffff'], warsaw: ['h', '#ffffff', '#ffffff', '#c8202c'],
      sweden: ['cross', '#2a5ca8', '#f6cf2c'], denmark: ['cross', '#c8202c', '#ffffff'], sicily: ['plain', '#ffffff', '#d8b04a'], naples: ['plain', '#7ab0dc', '#a83a5a'], ottoman: ['crescent', '#c8202c', '#ffffff'],
    },
    epilogue: '從 1803 年到 1815 年，戰爭奪走了數百萬名軍人與平民的性命。維也納會議重新畫出歐洲的疆界，而人們在這些年裡學到的「國民」與「憲法」，再也收不回去了。',
    scenes: {
      austerlitz: 'field_plain', ulm: 'field_river', trafalgar: 'sea', harbor: 'sea', jena: 'field_plain', winter: 'field_snow', berezina: 'field_snow', moscow: 'field_snow', borodino: 'field_plain', leipzig: 'field_plain', waterloo: 'field_plain',
      quatrebras: 'field_plain', guerrilla: 'field_mountain', golfe: 'sea', niemen: 'field_river', italy: 'field_mountain', elba: 'sea',
    },
    tense: ['austerlitz', 'trafalgar', 'jena', 'winter', 'berezina', 'moscow', 'borodino', 'leipzig', 'waterloo', 'quatrebras', 'guerrilla'],
    rules: {
      income(s, fid) {
        const W = TK.TUNING.war, E = TK.Engine, on = E.active(s.factions.britain);
        if (E.sideOf(s, fid) === 'B') return (on ? W.navalBlockade : 1) * (on && s.flags.blockade ? W.continentalCost : 1); // 皇家海軍封鎖；實施大陸封鎖的國家自己也有損失
        return fid === 'britain' && s.flags.blockade ? Math.max(W.continentalMin, 1 - portShare(s) * W.continental) : 1;
      },
      // 渡海登陸需要的艦隊比例：英國掌握海權；特拉法加之後，法國陣營更難渡海
      seaNavy(s, fid) {
        const W = TK.TUNING.war;
        if (fid === 'britain') return W.seaNavyBrit;
        return TK.Engine.sideOf(s, fid) === 'B' && TK.Engine.active(s.factions.britain) ? (s.flags.trafalgar ? W.seaNavyTrafalgar : W.seaNavyFoe) : W.seaNavy;
      },
      // 英國補助金：每月撥給對法作戰的盟國
      tick(s) {
        const E = TK.Engine, W = TK.TUNING.war;
        if (!E.active(s.factions.britain)) return;
        for (const f of Object.values(s.factions)) {
          if (f.id === 'britain' || !E.active(f) || f.side !== 'A') continue;
          const cap = TK.Events.capital(s, f.id);
          if (cap) cap.gold += f.major ? W.subsidy : Math.round(W.subsidy / 2);
        }
      },
      status(s) {
        const E = TK.Engine, W = TK.TUNING.war, out = [];
        if (E.active(s.factions.britain)) {
          out.push(['英國海權', `皇家海軍掌握海洋：法國陣營收入 ×${W.navalBlockade}，渡海登陸的艦隊要佔 ${Math.round((s.flags.trafalgar ? W.seaNavyTrafalgar : W.seaNavyFoe) * 100)}%；英國每月補助參戰盟國 ${W.subsidy} 金（小國減半）`]);
          if (s.flags.blockade) out.push([`大陸封鎖 −${Math.round((1 - this.income(s, 'britain')) * 100)}%`, `法國陣營控制的歐陸港口越多，英國收入越低；參加封鎖的國家收入也 ×${W.continentalCost}`]);
        }
        if ([11, 12, 1, 2, 3].includes(s.month)) out.push(['俄國寒冬', `進入俄國內地的外國軍隊：戰力 ×${W.coldPower}，每月凍餓折損 ${Math.round(W.coldLoss * 100)}%（其他月份 ${Math.round(W.supplyLoss * 100)}%）`]);
        return out;
      },
    },
  };
})(globalThis.TK = globalThis.TK || {});
