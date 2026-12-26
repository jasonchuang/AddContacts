/* 一戰：名稱、兵種、陣營旗號與專屬規則（數字在 tuning.js） */
(function (TK) {
  'use strict';
  TK.THEME = {
    id: 'ww1', name: '一戰 壕溝歲月', brand: '一戰壕溝歲月', seal: ['一', '戰'], sub: '塞拉耶佛到停戰日・壕溝與鐵絲網的四年', pick: '從 1914 年的夏天到 1918 年的秋天，選一個時刻登場',
    advisorHello: '閣下，請在地圖上點選城市，再按右下的指令按鈕；將領卡片可以點開看詳細資料。',
    rulerHello: '國家興亡，在此一戰。諸位，各就各位！',
    generic: '通用_西洋近代',
    // start：開局各城的兵種比例；from：這個年月起才能徵；needs：需要的城市設施
    units: {
      inf: { name: '步兵', short: '步', cost: 100, start: 0.62, desc: '守壕主力，便宜耐打；剋制砲兵' },
      tank: { name: '坦克', short: '坦', cost: 450, needs: 'arsenal', from: [1916, 9], desc: '1916 年 9 月登場，壓過鐵絲網、突破戰壕；剋制步兵。只有兵工廠城能徵' },
      art: { name: '砲兵', short: '砲', cost: 200, start: 0.28, desc: '決定戰場的兵種：開戰齊射、削弱工事與戰壕；剋制坦克' },
      air: { name: '飛機', short: '空', cost: 550, needs: 'airfield', start: 0.03, desc: '偵察與轟炸，不受地面部隊剋制，冬季效果減半。只有機場城能徵' },
      navy: { name: '海軍', short: '海', cost: 300, needs: 'port', start: 0.1, desc: '攻守港口時艦砲支援；渡海登陸必備。只有港口城能徵' },
    },
    beats: '步剋砲・砲剋坦克・坦克剋步',
    idle: ['閣下，請下令。', '戰壕只會越挖越深，沒有足夠的砲兵，不要硬攻。', '後方的工廠和前線一樣重要。', '盟友的動向，也要多留意。'],
    // 旗幟：v 直條、h 橫條、cross 十字、union 米字、crescent 新月、x 自訂
    flags: {
      britain: ['union'], france: ['v', '#26408b', '#ffffff', '#d8303c'], russia: ['h', '#ffffff', '#2456a6', '#d52b1e'], belgium: ['v', '#1c1c1c', '#f6d33c', '#d8303c'],
      serbia: ['h', '#c6363c', '#0c4076', '#ffffff'], italy: ['v', '#2c8c4c', '#ffffff', '#ce2b37'], romania: ['v', '#1f3f8c', '#f6cf2c', '#c8203a'], greece: ['cross', '#2a5ca8', '#ffffff'],
      germany: ['h', '#1c1c1c', '#ffffff', '#c8202c'], austria: ['h', '#c8202c', '#ffffff', '#2f7d3c'], ottoman: ['crescent', '#c8202c', '#ffffff'], bulgaria: ['h', '#ffffff', '#2f7d4c', '#c8202c'],
    },
    epilogue: '這場戰爭奪走了一千多萬名軍人的性命，平民的死難同樣難以計數。人們稱它為「結束一切戰爭的戰爭」。',
    // 場景：沒有專屬照片時借用的背景；tense：播放緊張音樂的場景
    scenes: { trench: 'field_plain', verdun: 'field_plain', somme: 'field_plain', storm: 'field_plain', marne: 'field_river', eastfront: 'field_snow', christmas: 'field_snow', alps: 'field_mountain', naval: 'sea', uboat: 'sea', tank: 'field_plain', air: 'field_plain' },
    tense: ['trench', 'verdun', 'somme', 'storm', 'eastfront', 'uboat', 'naval', 'tank', 'revolution', 'alps'],
    rules: {
      // 海上封鎖：英國還在作戰時，同盟國的收入逐年下降；無限制潛艇戰則壓低英國收入
      income(s, fid) {
        const W = TK.TUNING.war, E = TK.Engine;
        if (E.sideOf(s, fid) === 'B' && E.active(s.factions.britain)) return Math.max(W.blockadeMin, 1 - Math.max(0, s.year + (s.month - 1) / 12 - W.blockadeYear) * W.blockadePerYear);
        return fid === 'britain' && s.flags.uboat ? W.uboat : 1;
      },
      // 美國參戰後，每月有遠征軍抵達法國
      tick(s) {
        const E = TK.Engine, W = TK.TUNING.war;
        if (!s.flags.usa) return;
        const to = ['布雷斯特', '波爾多', '巴黎', '馬賽'].map((id) => s.cities[id]).find((c) => E.sideOf(s, c.owner) === 'A');
        if (to) E.addUnits(to, E.scaleMix({ inf: 0.8, art: 0.2 }, W.usMonthly), 60);
      },
      status(s) {
        const E = TK.Engine, out = [];
        const b = Object.values(s.factions).find((f) => E.active(f) && f.side === 'B');
        const m = b && this.income(s, b.id);
        if (m && m < 1) out.push([`封鎖 −${Math.round((1 - m) * 100)}%`, '英國海上封鎖：同盟國各國的收入逐年下降；攻下倫敦才能解除']);
        if (s.flags.uboat) out.push(['潛艇戰', `無限制潛艇戰：英國收入 ×${TK.TUNING.war.uboat}`]);
        if (s.flags.usa) out.push(['美國參戰', `每月有 ${TK.TUNING.war.usMonthly} 名美軍抵達法國`]);
        return out;
      },
    },
  };
})(globalThis.TK = globalThis.TK || {});
