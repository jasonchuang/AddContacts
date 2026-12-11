/* 自繪 SVG 圖示：刀牌兵、鳥銃兵、砲兵、戰船、資源、指令。全部為本作原創的簡單向量圖。 */
(function (TK) {
  'use strict';

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  // 刀牌兵：包頭巾、短褂、圓形藤牌與腰刀；藤牌中央的圓紋與頭巾為勢力色
  function soldier(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(24 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 24 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M8 27 L7 31 M15 27 L16 31" stroke="#3a2e22" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M7 14 Q11.5 12 16 14 L16.5 27 L6.5 27 Z" fill="#5a4a38" stroke="#3a2e22" stroke-width=".6"/>
      <line x1="15" y1="16" x2="22" y2="9" stroke="#c9ccd0" stroke-width="1.4" stroke-linecap="round"/>
      <line x1="14.4" y1="16.6" x2="16" y2="15" stroke="#5a3a1e" stroke-width="2"/>
      <circle cx="11.5" cy="9" r="3" fill="#f1c99a"/>
      <path d="M8.3 8.4 Q11.5 4.6 14.7 8.4 Z" fill="${color}"/>
      <circle cx="7" cy="20" r="6" fill="#c8a25a" stroke="#7a5a2a" stroke-width="1"/>
      <circle cx="7" cy="20" r="4" fill="none" stroke="#9a7838" stroke-width=".7"/>
      <circle cx="7" cy="20" r="1.8" fill="${color}"/>
    </g></svg>`;
  }

  // 騎兵（保留給其他劇本使用）：馬與騎手
  function cavalry(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(32 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 32 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M4 18 Q6 13 14 13 L24 13 Q28 12 29 9 L31 11 Q30 16 26 18 L25 26 L23 26 L22 20 L11 20 L9 26 L7 26 L7 20 Q4 20 4 18 Z" fill="#7a5a3a" stroke="#4a3420" stroke-width=".6"/>
      <path d="M13 13 Q14 6 17 6 Q20 6 20 13 Z" fill="#5a4a38"/><circle cx="17" cy="4" r="2.4" fill="#f1c99a"/>
      <rect x="12" y="13" width="8" height="3" fill="${color}"/>
    </g></svg>`;
  }

  // 砲兵：木製砲架上的黑色前膛砲與一名砲手；砲架上的布條為勢力色
  function xbowman(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(32 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 32 28" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M9 17 L27 12.5 Q29.5 12 29.8 13.6 Q30 15 28 15.6 L10 21 Z" fill="#2e2a26" stroke="#141210" stroke-width=".7"/>
      <circle cx="29.6" cy="13.9" r="1" fill="#111"/>
      <path d="M8 19 L22 17 L21 22 L9 23 Z" fill="#7a5530" stroke="#4a3018" stroke-width=".6"/>
      <rect x="11" y="18.6" width="6" height="1.6" fill="${color}"/>
      <circle cx="12" cy="23.5" r="3.6" fill="none" stroke="#4a3018" stroke-width="1.4"/><circle cx="12" cy="23.5" r="1" fill="#4a3018"/>
      <circle cx="20" cy="23" r="3.2" fill="none" stroke="#4a3018" stroke-width="1.4"/><circle cx="20" cy="23" r="1" fill="#4a3018"/>
      <path d="M2 14 Q4.5 12.5 7 14 L7.4 23 L1.6 23 Z" fill="#5a4a38"/>
      <circle cx="4.5" cy="10.5" r="2.5" fill="#f1c99a"/><path d="M2 10 Q4.5 7 7 10 Z" fill="#3a2e22"/>
      <line x1="6.5" y1="16" x2="10" y2="13" stroke="#8a6a3a" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="10.3" cy="12.6" r=".9" fill="#e8742a"/>
    </g></svg>`;
  }

  // 鳥銃兵：斗笠、長褂、肩上長管火繩槍、腰間火藥袋；斗笠的帶子與腰帶為勢力色
  function tank(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(28 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 28 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M9 27 L8 31 M15 27 L16 31" stroke="#3a2e22" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M8 14 Q12 12 16 14 L17 27 L7 27 Z" fill="#46506a" stroke="#2a3040" stroke-width=".6"/>
      <rect x="7.6" y="20" width="9" height="1.4" fill="${color}"/>
      <rect x="6" y="21.5" width="2.6" height="3.4" rx=".8" fill="#7a5530"/>
      <line x1="9" y1="19" x2="27" y2="13" stroke="#5a3a1e" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="17" y1="16.3" x2="27" y2="13" stroke="#2e2a26" stroke-width="1.1"/>
      <line x1="15" y1="16" x2="17.5" y2="17.5" stroke="#f1c99a" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="12" cy="9.5" r="2.8" fill="#f1c99a"/>
      <path d="M6 9 L12 4.5 L18 9 Z" fill="#c8a25a" stroke="#7a5a2a" stroke-width=".6"/>
      <line x1="9" y1="9" x2="10.5" y2="12" stroke="${color}" stroke-width=".8"/>
    </g></svg>`;
  }

  // 戰船：木造船身、竹篾硬帆與船尾樓；桅頂的旗為勢力色
  function ship(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(48 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 48 30" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M2 19 L46 19 Q44 23 40 26 L9 26 Q4 24 2 19 Z" fill="#7a5530" stroke="#4a3018" stroke-width=".8"/>
      <path d="M2 19 L2 15 L10 15 L10 19 Z" fill="#8a6238" stroke="#4a3018" stroke-width=".6"/>
      <rect x="2" y="20" width="44" height="1.2" fill="#a83a2a"/>
      <circle cx="18" cy="22.4" r=".9" fill="#222"/><circle cx="26" cy="22.4" r=".9" fill="#222"/><circle cx="34" cy="22.4" r=".9" fill="#222"/>
      <line x1="24" y1="19" x2="24" y2="1" stroke="#4a3018" stroke-width="1"/>
      <path d="M17 4 L31 4 L32 17 L16 17 Z" fill="#d8c08a" stroke="#7a5a2a" stroke-width=".6"/>
      <path d="M16.4 7.5 H31.3 M16.3 10.5 H31.6 M16.2 13.5 H31.8" stroke="#9a7838" stroke-width=".6"/>
      <line x1="38" y1="19" x2="38" y2="8" stroke="#4a3018" stroke-width=".8"/>
      <path d="M34 9 L42 9 L42.5 17 L33.5 17 Z" fill="#d8c08a" stroke="#7a5a2a" stroke-width=".5"/>
      <path d="M24 1.2 L30 2.4 L24 3.8 Z" fill="${color}"/>
      <path d="M0 27.5 Q6 25.5 12 27.5 T24 27.5 T36 27.5 T48 27.5" fill="none" stroke="#9cc3d8" stroke-width="1"/>
    </g></svg>`;
  }

  // 本作沒有空軍，保留函式名稱讓舊程式不出錯（畫成一面旗）
  function plane(color, opts) { return soldier(color, opts); }

  function unit(type, color, opts) {
    if (type === 'tank' || type === 'cav') return tank(color, opts);
    if (type === 'art' || type === 'xbow') return xbowman(color, opts);
    if (type === 'air') return plane(color, opts);
    if (type === 'navy') return ship(color, opts);
    return soldier(color, opts);
  }

  // 旗幟
  function flag(color, text) {
    return `<svg viewBox="0 0 28 36" aria-hidden="true">
      <line x1="3" y1="1" x2="3" y2="35" stroke="#5e3b20" stroke-width="2"/>
      <path d="M4 3 L26 3 L22 11 L26 19 L4 19 Z" fill="${color}" stroke="${shade(color, -0.3)}" stroke-width="1"/>
      <text x="14" y="15" font-size="11" text-anchor="middle" fill="#fff" font-weight="700">${text || ''}</text>
    </svg>`;
  }

  // 資源與指令圖示（每個都有自己的配色）
  const ICONS = {
    gold: `<svg viewBox="0 0 24 24"><ellipse cx="12" cy="17" rx="9" ry="4" fill="#b8860b"/><ellipse cx="12" cy="15" rx="9" ry="4" fill="#f2c94c" stroke="#b8860b"/><ellipse cx="12" cy="10" rx="7" ry="3.2" fill="#f7d76b" stroke="#b8860b"/><rect x="10" y="8.6" width="4" height="2.8" fill="#b8860b"/></svg>`,
    food: `<svg viewBox="0 0 24 24"><path d="M5 9 Q12 5 19 9 L20 20 Q12 23 4 20 Z" fill="#c9a26b" stroke="#7a5a2c"/><path d="M6 9 Q12 12 18 9" fill="none" stroke="#7a5a2c"/><path d="M12 9 Q10 3 12 1 Q14 3 12 9" fill="#e9c46a"/><path d="M12 9 Q7 5 6 2 Q10 3 12 9" fill="#f4d58d"/><path d="M12 9 Q17 5 18 2 Q14 3 12 9" fill="#f4d58d"/><text x="12" y="19" font-size="7" text-anchor="middle" fill="#5a3d16" font-weight="700">米</text></svg>`,
    troops: `<svg viewBox="0 0 24 24"><line x1="17" y1="1" x2="17" y2="23" stroke="#7a4a22" stroke-width="1.6"/><path d="M17 0 L19 4 L15 4 Z" fill="#dfe6ea"/><circle cx="10" cy="7" r="3.2" fill="#f1c99a"/><path d="M6.6 6.6 Q10 1 13.4 6.6 Z" fill="#c0392b"/><path d="M6 11 Q10 9.5 14 11 L14.5 20 L5.5 20 Z" fill="#c0392b"/><ellipse cx="5.5" cy="15" rx="3.2" ry="4.5" fill="#7b241c" stroke="#f2c94c"/></svg>`,
    city: `<svg viewBox="0 0 24 24"><path d="M2 21 V11 H4.5 V8 H7 V11 H9.5 V8 H14.5 V11 H17 V8 H19.5 V11 H22 V21 Z" fill="#9aa5b1" stroke="#4a5560"/><path d="M9.5 21 V16 a2.5 2.5 0 0 1 5 0 V21 Z" fill="#3a2a1e"/><path d="M7 8 L12 3 L17 8 Z" fill="#c0392b"/></svg>`,
    general: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#8e44ad" stroke="#f2c94c" stroke-width="1.5"/><text x="12" y="16.5" font-size="12" text-anchor="middle" fill="#fff" font-weight="700">將</text></svg>`,
    pop: `<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3.2" fill="#e0a96d"/><path d="M3 20 Q3 12 8 12 Q13 12 13 20 Z" fill="#2e86c1"/><circle cx="16" cy="9" r="3" fill="#f1c99a"/><path d="M11.5 20 Q11.5 13 16 13 Q20.5 13 20.5 20 Z" fill="#27ae60"/></svg>`,
    farm: `<svg viewBox="0 0 24 24"><rect x="1" y="15" width="22" height="7" rx="2" fill="#8d6e3f"/><path d="M4 15 V8 M8 15 V6 M12 15 V7 M16 15 V5 M20 15 V8" stroke="#2ecc71" stroke-width="2" stroke-linecap="round"/><circle cx="4" cy="7" r="1.6" fill="#f1c40f"/><circle cx="8" cy="5" r="1.6" fill="#f1c40f"/><circle cx="12" cy="6" r="1.6" fill="#f1c40f"/><circle cx="16" cy="4" r="1.6" fill="#f1c40f"/><circle cx="20" cy="7" r="1.6" fill="#f1c40f"/></svg>`,
    commerce: `<svg viewBox="0 0 24 24"><path d="M3 9 L5 3 H19 L21 9 Z" fill="#e74c3c"/><path d="M3 9 Q5 11 7 9 Q9 11 12 9 Q15 11 17 9 Q19 11 21 9" fill="#fff" stroke="#e74c3c"/><rect x="4" y="10" width="16" height="11" fill="#f5deb3" stroke="#8b5a2b"/><rect x="9" y="14" width="6" height="7" fill="#8b5a2b"/><circle cx="18" cy="17" r="3" fill="#f2c94c" stroke="#b8860b"/></svg>`,
    defense: `<svg viewBox="0 0 24 24"><path d="M2 22 V10 H5 V7 H8 V10 H10 V7 H14 V10 H16 V7 H19 V10 H22 V22 Z" fill="#95a5a6" stroke="#4d5656"/><path d="M2 14 H22 M2 18 H22 M7 10 V14 M12 14 V18 M17 10 V14 M7 18 V22 M17 18 V22" stroke="#4d5656" stroke-width=".8"/><path d="M12 1 L13 4 H11 Z" fill="#e67e22"/></svg>`,
    order: `<svg viewBox="0 0 24 24"><rect x="10.5" y="9" width="3" height="14" rx="1" fill="#8b5a2b"/><path d="M12 1 Q17 5 15 9 Q12 11 9 9 Q7 5 12 1 Z" fill="#e67e22"/><path d="M12 4 Q14.5 6.5 13.5 8.5 Q12 9.5 10.5 8.5 Q9.5 6.5 12 4 Z" fill="#f9e79f"/></svg>`,
    train: `<svg viewBox="0 0 24 24"><ellipse cx="12" cy="7" rx="9" ry="3.5" fill="#f5cba7" stroke="#8b4513"/><path d="M3 7 V17 Q12 22 21 17 V7" fill="#c0392b" stroke="#8b4513"/><path d="M3 11 L21 11 M7 8 L5 17 M17 8 L19 17 M12 10 V19" stroke="#f2c94c" stroke-width=".9"/><line x1="16" y1="1" x2="21" y2="5" stroke="#5e3b20" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    draft: `<svg viewBox="0 0 24 24"><path d="M3 21 V3" stroke="#5e3b20" stroke-width="2"/><path d="M4 3 H20 L17 8 L20 13 H4 Z" fill="#27ae60" stroke="#145a32"/><text x="11.5" y="11" font-size="7" text-anchor="middle" fill="#fff" font-weight="700">募</text><circle cx="15" cy="17" r="2" fill="#f1c99a"/><path d="M12 23 Q12 19 15 19 Q18 19 18 23 Z" fill="#2980b9"/></svg>`,
    search: `<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="#d6eaf8" stroke="#2c3e50" stroke-width="2"/><path d="M7 8 Q9 6 11 7" stroke="#fff" stroke-width="1.5" fill="none"/><line x1="15" y1="15" x2="22" y2="22" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/></svg>`,
    recruit: `<svg viewBox="0 0 24 24"><path d="M2 13 L7 9 L12 12 L17 9 L22 13 L15 19 Q12 21 9 19 Z" fill="#f1c99a" stroke="#a0522d"/><path d="M2 13 L6 9 L2 7 Z M22 13 L18 9 L22 7 Z" fill="#2980b9"/><circle cx="12" cy="4" r="3" fill="#f2c94c" stroke="#b8860b"/></svg>`,
    reward: `<svg viewBox="0 0 24 24"><rect x="3" y="10" width="18" height="12" rx="1" fill="#c0392b" stroke="#7b241c"/><rect x="2" y="7" width="20" height="4" rx="1" fill="#e74c3c" stroke="#7b241c"/><rect x="10.5" y="7" width="3" height="15" fill="#f2c94c"/><path d="M12 7 Q7 1 6 5 Q6 7 12 7 Q18 7 18 5 Q17 1 12 7" fill="#f2c94c" stroke="#b8860b"/></svg>`,
    move: `<svg viewBox="0 0 24 24"><path d="M2 15 Q5 9 11 10 L15 10 Q18 7 19 4 L21 5 Q21 9 18 12 L17 16 L5 16 Q2 17 2 15 Z" fill="#a0522d"/><rect x="5" y="15" width="2" height="7" fill="#6e3b1f"/><rect x="9" y="15" width="2" height="7" fill="#6e3b1f"/><rect x="13" y="15" width="2" height="7" fill="#6e3b1f"/><rect x="16" y="15" width="2" height="7" fill="#6e3b1f"/><path d="M8 9 L8 4 L13 4" stroke="#27ae60" stroke-width="2" fill="none"/><path d="M12 2 L15 4 L12 6 Z" fill="#27ae60"/></svg>`,
    attack: `<svg viewBox="0 0 24 24"><line x1="4" y1="4" x2="19" y2="19" stroke="#bdc3c7" stroke-width="2.6" stroke-linecap="round"/><line x1="20" y1="4" x2="5" y2="19" stroke="#bdc3c7" stroke-width="2.6" stroke-linecap="round"/><line x1="15" y1="18" x2="19" y2="14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><line x1="9" y1="18" x2="5" y2="14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#f2c94c"/></svg>`,
    prisoner: `<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="5" fill="none" stroke="#7f8c8d" stroke-width="2.4"/><circle cx="16" cy="12" r="5" fill="none" stroke="#95a5a6" stroke-width="2.4"/><circle cx="12" cy="4" r="2" fill="#f1c99a"/></svg>`,
    // 指令分類
    appoint: `<svg viewBox="0 0 24 24"><rect x="5" y="9" width="14" height="12" rx="1.5" fill="#c0392b" stroke="#7b241c"/><rect x="8" y="3" width="8" height="7" rx="1" fill="#d4a017" stroke="#8a6a10"/><text x="12" y="18.5" font-size="7.5" text-anchor="middle" fill="#fff" font-weight="700">官</text></svg>`,
    domestic: `<svg viewBox="0 0 24 24"><path d="M2 21 H22 V18 H2 Z" fill="#8d6e3f"/><path d="M4 18 V11 L12 5 L20 11 V18 Z" fill="#f5deb3" stroke="#8b5a2b"/><path d="M2.5 11.5 L12 3.5 L21.5 11.5" fill="none" stroke="#c0392b" stroke-width="2.2" stroke-linejoin="round"/><rect x="10" y="12" width="4" height="6" fill="#8b5a2b"/><path d="M5 18 V15 M7 18 V14 M17 18 V14 M19 18 V15" stroke="#2ecc71" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    diplo: `<svg viewBox="0 0 24 24"><path d="M1 11 L6 7 L9 9 L12 7 L15 9 L18 7 L23 11 L16 18 Q12 21 8 18 Z" fill="#f1c99a" stroke="#a0522d"/><path d="M1 11 L5 7 L1 5 Z" fill="#2980b9"/><path d="M23 11 L19 7 L23 5 Z" fill="#c0392b"/><path d="M8 13 L11 15 M10 11.5 L13 13.5 M12 10 L15 12" stroke="#a0522d" stroke-width=".9"/></svg>`,
    info: `<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="1.5" fill="#f5e6c4" stroke="#8b5a2b"/><rect x="2.5" y="2" width="19" height="3" rx="1.5" fill="#a0522d"/><rect x="2.5" y="19" width="19" height="3" rx="1.5" fill="#a0522d"/><path d="M8 8 H16 M8 11 H16 M8 14 H13" stroke="#5a3d16" stroke-width="1.3"/><circle cx="16" cy="15.5" r="2.2" fill="#c0392b"/></svg>`,
    system: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#95a5a6" stroke="#4d5656" stroke-width="1.4" stroke-dasharray="3.2 1.6"/><circle cx="12" cy="12" r="5" fill="#bdc3c7" stroke="#4d5656"/><circle cx="12" cy="12" r="2" fill="#4d5656"/></svg>`,
    endturn: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2c3e50"/><path d="M14 4 A8 8 0 1 0 20 15 A6.5 6.5 0 1 1 14 4 Z" fill="#f2c94c"/><circle cx="7" cy="7" r=".8" fill="#fff"/><circle cx="17" cy="18" r=".7" fill="#fff"/></svg>`,
    military: `<svg viewBox="0 0 24 24"><path d="M4 21 V3" stroke="#5e3b20" stroke-width="2"/><path d="M5 3 H20 L16.5 7.5 L20 12 H5 Z" fill="#c0392b" stroke="#7b241c"/><text x="12" y="10.3" font-size="6.5" text-anchor="middle" fill="#f2c94c" font-weight="700">兵</text><line x1="10" y1="22" x2="21" y2="13" stroke="#bdc3c7" stroke-width="2" stroke-linecap="round"/></svg>`,
    personnel: `<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3.3" fill="#f1c99a"/><path d="M2.5 20 Q2.5 12.5 8 12.5 Q13.5 12.5 13.5 20 Z" fill="#8e44ad"/><circle cx="16.5" cy="9" r="3" fill="#f1c99a"/><path d="M11.5 20 Q11.5 13.5 16.5 13.5 Q21.5 13.5 21.5 20 Z" fill="#27ae60"/><path d="M5 5.5 Q8 2 11 5.5 Z" fill="#2c3e50"/></svg>`,
  };

  function icon(name, cls) {
    return (ICONS[name] || '').replace('<svg ', `<svg class="ico ${cls || ''}" aria-hidden="true" `);
  }

  TK.Icons = { soldier, cavalry, xbowman, tank, plane, ship, unit, flag, icon, shade, ICONS };
})(globalThis.TK = globalThis.TK || {});
