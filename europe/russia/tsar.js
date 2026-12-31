/* 俄羅斯帝國的專屬規則：改革、出海口、哥薩克襲擾補給線、軍隊素質、戰意。數字在 tuning.js；劇本用哪些規則寫在下面的 scenarioRules。 */
(function (TK) {
  'use strict';
  const T = TK.TUNING, TH = TK.THEME, E = () => TK.Engine;
  const ok = (msg, more) => Object.assign({ ok: true, msg }, more), no = (msg) => ({ ok: false, msg });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (s) => E().rulesOf(s);

  // ---------- 改革 ----------
  const INFO = {
    1700: {
      army: ['新式陸軍', '徵農民當終身兵，照歐洲的辦法操練，軍官要從小兵做起。', '這些人去年還在種田，今年已經會列隊齊射了。'],
      factory: ['烏拉爾鐵廠', '在烏拉爾山建鐵廠與砲廠，不再向外國買砲。', '第一爐鐵水流出來了，比瑞典的不差。'],
      office: ['行政改革', '設參政院與各省，稅由專人收，官員照能力升遷。', '名冊重造了，漏掉的稅也找回來了。'],
      fleet: ['波羅的海艦隊', '要先有一座不封凍的港口。造划槳戰船與戰列艦，開放海上貿易。', '龍骨鋪好了。陛下親手敲進了第一根釘子。'],
    },
  };
  const levels = (s, fid) => (s.reform && s.reform[fid]) || {}, plansOf = (s) => T.reform[s.scenario] || {};
  const reformer = (s, fid) => (R(s).reformers || []).includes(fid);
  function reformBlock(s, fid, c, k) {
    const p = plansOf(s)[k], lv = levels(s, fid)[k] || 0;
    if (!p) return '沒有這項改革。';
    if (lv >= p.cost.length) return '已經全部完成。';
    if (k === 'fleet' && !outlets(s, fid).length) return '還沒有不封凍的出海口。';
    if (c.gold < p.cost[lv]) return `金不足（需 ${p.cost[lv]}）。`;
    return '';
  }
  const effectText = (p) => [p.power ? `全軍戰力 +${Math.round(p.power * 100)}%` : '', p.income ? `收入 +${Math.round(p.income * 100)}%` : '', p.art ? `得到砲兵 ${p.art}` : '', p.navy ? `得到艦隊 ${p.navy}` : '', `全國民心 -${p.order}`].filter(Boolean).join('、');
  function doReform(s, fid, c, g, k) {
    const why = reformBlock(s, fid, c, k); if (why) return no(why);
    const p = plansOf(s)[k], lv = levels(s, fid)[k] || 0;
    c.gold -= p.cost[lv]; g.acted = true;
    s.reform = s.reform || {}; s.reform[fid] = Object.assign({}, levels(s, fid), { [k]: lv + 1 });
    for (const x of E().citiesOf(s, fid)) x.order = Math.max(5, x.order - p.order);
    if (p.art) E().addUnits(c, E().scaleMix({ art: 1 }, p.art), 60);
    if (p.navy) E().addUnits(outlets(s, fid)[0], E().scaleMix({ navy: 1 }, p.navy), 60);
    const name = INFO[s.scenario][k][0];
    E().addLog(s, `${E().factionName(s, fid)}推行改革：${name}（第 ${lv + 1} 級）。`, 'info', [fid]);
    return ok(`${name}推進到第 ${lv + 1} 級：${effectText(p)}`);
  }
  const sumOf = (s, fid, key) => Object.entries(levels(s, fid)).reduce((a, [k, n]) => a + ((plansOf(s)[k] || {})[key] || 0) * n, 0);

  // ---------- 出海口 ----------
  const outlets = (s, fid) => E().citiesOf(s, fid).filter((c) => c.port && !c.cold);
  const trade = (s, fid) => (reformer(s, fid) ? Math.min(T.outlet.max, outlets(s, fid).length * T.outlet.per) : 0);

  // ---------- 哥薩克襲擾補給線 ----------
  const W = T.raid;
  const raiders = (s, fid) => (R(s).raiders || []).includes(fid);
  const cavOf = (c) => Math.round(E().mixOf(c).cav || 0);
  const raidTargets = (s, c) => E().neighbors(s, c.id).map((id) => s.cities[id]).filter((t) => E().enemies(s, c.owner, t.owner) && !E().isSea(s, c.id, t.id));
  const raidChance = (g) => clamp(W.base + ((g ? g.war : 60) - 40) * W.war, 0.1, W.max);
  const tired = (s, t) => (t.raided !== undefined && E().ymOf(s) - t.raided < W.again * E().stepOf(s) ? W.againCut : 1);
  function raid(s, fid, c, g, t) {
    c.food -= W.cost; g.acted = true;
    if (E().rand(s) >= raidChance(g)) {
      const n = Math.round(cavOf(c) * W.mine); E().takeUnits(c, { cav: n });
      return ok(`${g.name}的騎兵在${t.name}外被發現，折損 ${n} 騎後撤回`, { success: false });
    }
    const k = tired(s, t), food = Math.round(t.food * W.food * k), n = Math.round(t.troops * W.troops * k);
    t.food -= food; E().takeUnits(t, E().scaleMix(E().mixOf(t), n)); c.food += Math.round(food / 2); t.raided = E().ymOf(s);
    E().addLog(s, `${g.name}的騎兵截斷了${t.name}守軍的補給線。`, 'info', [fid, t.owner]);
    return ok(`${g.name}截住了運往${t.name}的車隊：敵軍失去軍糧 ${food}、兵力 ${n}，我方帶回一半糧食`, { success: true });
  }

  TH.commands = {
    reform: {
      icon: 'domestic', label: () => '改革', none: '', hint: (S) => `已推行 ${Object.values(levels(S, S.player)).reduce((a, b) => a + b, 0)} 級`,
      show: (S, c) => c.owner === S.player && reformer(S, S.player),
      menu: (S, c) => Object.entries(plansOf(S)).map(([k, p]) => {
        const [name, desc, say] = INFO[S.scenario][k], lv = levels(S, S.player)[k] || 0, why = reformBlock(S, S.player, c, k);
        return { label: `${name}　${'●'.repeat(lv)}${'○'.repeat(p.cost.length - lv)}`, hint: lv >= p.cost.length ? '完成' : `金${p.cost[lv]}`, stat: 'pol', title: `${name}：選擇負責的人`, off: !!why, why, cmd: { plan: k }, speech: () => say, info: () => `${desc}每級：${effectText(p)}。` };
      }),
      exec: (s, fid, c, g, cmd) => (reformer(s, fid) ? doReform(s, fid, c, g, cmd.plan) : no('現在不能推行改革')),
    },
    raid: {
      icon: 'move', label: () => '襲擾', none: '附近沒有敵軍可以襲擾。', hint: (S, c) => (cavOf(c) < W.minCav ? '騎兵不足' : `${raidTargets(S, c).length} 處`),
      show: (S, c) => c.owner === S.player && raiders(S, S.player),
      menu: (S, c) => raidTargets(S, c).map((t) => ({
        label: `襲擾${t.name}的補給線`, hint: `糧${W.cost}`, stat: 'war', title: `襲擾${t.name}：選擇帶隊的人（勇武越高越容易成功）`, off: cavOf(c) < W.minCav || c.food < W.cost, why: cavOf(c) < W.minCav ? `騎兵不足（需 ${W.minCav}）。` : `軍糧不足（需 ${W.cost}）。`, cmd: { target: t.id }, speech: () => '繞到後面去，專找他們的車隊。',
        info: (r) => `成功時${t.name}的守軍失去約 ${Math.round(W.food * tired(S, t) * 100)}% 軍糧與 ${Math.round(W.troops * tired(S, t) * 100)}% 兵力。${r ? `派${r.g.name}去，成功率約 ${Math.round(raidChance(r.g) * 100)}%。` : ''}失敗會折損一些騎兵；短期內再襲擾同一處，效果減半。`,
      })),
      exec(s, fid, c, g, cmd) {
        const t = s.cities[cmd.target];
        if (!raiders(s, fid) || !t || !raidTargets(s, c).includes(t)) return no('不能襲擾那裡');
        if (E().calm(s, fid)) return no('還沒有開戰');
        if (cavOf(c) < W.minCav) return no(`騎兵不足（需 ${W.minCav}）`);
        if (c.food < W.cost) return no(`軍糧不足（需 ${W.cost}）`);
        return raid(s, fid, c, g, t);
      },
    },
  };

  // 電腦：錢多而且民心夠就改革（每回合一項），有好手就襲擾
  function ai(s, fid) {
    const Eng = E(), idle = (c, k) => Eng.officers(s, c.id).filter((g) => !g.acted).sort((a, b) => b[k] - a[k])[0];
    if (reformer(s, fid)) {
      const list = Eng.citiesOf(s, fid), mood = list.reduce((a, c) => a + c.order, 0) / Math.max(1, list.length);
      if (mood > T.reform.ai.minOrder) for (const c of list.sort((a, b) => b.gold - a.gold).slice(0, 3)) {
        const k = Object.keys(plansOf(s)).find((x) => !reformBlock(s, fid, c, x) && c.gold - plansOf(s)[x].cost[levels(s, fid)[x] || 0] >= T.reform.ai.reserve), g = idle(c, 'pol');
        if (k && g) { Eng.exec(s, fid, { type: 'reform', city: c.id, general: g.id, plan: k }); break; }
      }
    }
    if (raiders(s, fid) && !Eng.calm(s, fid)) for (const c of Eng.citiesOf(s, fid)) {
      const g = idle(c, 'war'), t = raidTargets(s, c).filter((x) => tired(s, x) === 1).sort((a, b) => b.troops - a.troops)[0];
      if (g && t && c.food > 6000 && cavOf(c) >= W.minCav * 2 && raidChance(g) >= W.aiMin) { Eng.exec(s, fid, { type: 'raid', city: c.id, general: g.id, target: t.id }); break; }
    }
  }

  // ---------- 戰意 ----------
  const willOf = (s, fid) => ((T.will || {})[s.scenario] || {})[fid];
  function willTick(s) {
    for (const [fid, w] of Object.entries((T.will || {})[s.scenario] || {})) {
      const f = s.factions[fid];
      if (!E().active(f) || f.calm) continue;
      s.will = s.will || {};
      const now = E().citiesOf(s, fid).length, last = s.will[fid + '_n'] === undefined ? now : s.will[fid + '_n'];
      let v = (s.will[fid] === undefined ? w.start : s.will[fid]) - w.month;
      if (now < last) v -= (last - now) * w.lose; else v += (now - last) * w.gain;
      s.will[fid] = clamp(Math.round(v * 10) / 10, 0, 100); s.will[fid + '_n'] = now;
      if (s.will[fid] <= 0) E().leaveWar(s, fid, w.quit);
    }
  }
  function willAdd(s, e) { const w = willOf(s, e.faction); if (!w) return; s.will = s.will || {}; s.will[e.faction] = clamp((s.will[e.faction] === undefined ? w.start : s.will[e.faction]) + e.amount, 0, 100); }
  const willChips = (s) => Object.entries((T.will || {})[s.scenario] || {}).filter(([fid]) => E().active(s.factions[fid])).map(([fid, w]) => [`${w.label} ${Math.round((s.will || {})[fid] === undefined ? w.start : s.will[fid])}`, w.title]);

  // ---------- 各劇本 ----------
  const common = (o) => ({
    ai, tick: (s) => { willTick(s); if (o.tick) o.tick(s); }, willAdd, reformers: o.reformers || [], raiders: o.raiders || [],
    income: (s, fid) => (1 + sumOf(s, fid, 'income')) * (1 + trade(s, fid)) * (o.income ? o.income(s, fid) : 1),
    power: (s, fid) => (o.power ? o.power(s, fid) : 1) + sumOf(s, fid, 'power'),
    status(s) {
      const out = willChips(s), n = outlets(s, s.player).length;
      if (reformer(s, s.player)) out.push([n ? `出海口 ${n}　收入 +${Math.round(trade(s, s.player) * 100)}%` : '沒有出海口', '握有不封凍的港口，海上貿易就會增加收入，也能建造艦隊。阿爾漢格爾斯克半年封凍，不算在內']);
      return out.concat(o.status ? o.status(s) : []);
    },
    cityTags: (s, c) => (c.cold ? [['嚴冬', '俄國內地：外國軍隊在冬天戰力下降，每回合都有人凍餓而死']] : []),
    goal: (s, fid) => (E().sideOf(s, fid) === 'A' ? o.goalA : E().sideOf(s, fid) === 'B' ? o.goalB : o.goalN || '先看清楚局勢，再決定站在哪一邊') + `。${s.limit[0]} 年 ${s.limit[1]} 月結算`,
    ending(s, r) {
      const f = s.factions[s.player], a = f.side === 'A';
      if (r.result === 'lose') return [`${f.name}退出戰爭`, `${s.year}年，${f.name}再也打不下去了。${o.real}`];
      if (r.result === 'win') return [`${a ? o.winA : o.winB}・${r.rank}`, `${s.year}年${s.month}月，${a ? o.wonA : o.wonB}${o.real}`];
      return [`${o.end}・${r.rank}`, `${s.year}年，各國坐上談判桌。${f.name}握有 ${r.cities} 城（開局 ${r.start} 城），評等 ${r.rank}（${r.score} 分）。${o.real}`];
    },
  });
  const M = (s) => T.might[s.scenario] || {};
  TH.scenarioRules = {
    1700: Object.assign(common({
      reformers: ['russia'], raiders: ['russia', 'hetman'],
      power: (s, fid) => (fid === 'russia' ? M(s).russia : fid === 'sweden' ? (s.flags.poltava ? M(s).swedenAfter : M(s).sweden) : 1),
      goalA: '打通波羅的海的出海口，迫使瑞典議和', goalB: '守住波羅的海沿岸，一個一個擊敗對手',
      winA: '通向歐洲的窗', winB: '北方雄獅', end: '尼斯塔德和約', wonA: '瑞典放下了武器，波羅的海的東岸換了主人。', wonB: '反瑞典同盟瓦解，波羅的海仍是瑞典的內湖。',
      real: '史實中，1709 年的波爾塔瓦會戰扭轉了局勢，1721 年的尼斯塔德和約讓俄國得到英格利亞、愛沙尼亞、利夫蘭與維堡，彼得接受了「皇帝」的頭銜。代價是二十一年的戰爭、數十萬名士兵，以及數不清的、被徵去蓋城市與造船的農民；瑞典與芬蘭則失去了一整代的男人。',
    }), {
      seaNavy: (s, fid) => (fid === 'sweden' ? T.war.seaNavySweden : T.war.seaNavy),
      // 建城：涅瓦河口的堡壘改名聖彼得堡，成為新的根據地
      found(s) { const c = s.cities['尼恩尚茨']; Object.assign(c, { name: '聖彼得堡', arsenal: true, look: 'kremlin', defense: Math.max(c.defense, 620), commerce: c.commerce + 260, pop: c.pop + 40000 }); if (!s.factions.russia.core.includes(c.id)) s.factions.russia.core.push(c.id); },
      // 1709 年的大霜凍：在嚴冬地區的瑞典軍損失慘重
      frost(s) { for (const c of E().citiesOf(s, 'sweden')) if (c.cold || ['巴圖林', '波爾塔瓦', '基輔', '薩波羅熱', '莫吉廖夫', '明斯克'].includes(c.id)) { const u = E().scaleMix(E().mixOf(c), Math.round(c.troops * M(s).frost)); E().takeUnits(c, u); } },
    }),
  };
  TK.TSAR = { outlets, trade, levels, reformBlock, raidChance, raidTargets, sumOf };
})(globalThis.TK = globalThis.TK || {});
