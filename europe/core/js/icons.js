/* 自繪 SVG 圖示：民國步兵、坦克、砲兵、戰機、砲艦、資源、指令。全部為本作原創的簡單向量圖。 */
(function (TK) {
  'use strict';

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  // 步兵（民國）：大簷帽、灰綠軍服、上了刺刀的步槍、綁腿；臂章與帽徽為勢力色
  function soldier(color, opts) {
    opts = opts || {};
    const dark = shade(color, -0.25);
    const flip = opts.flip ? ' transform="translate(24 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 24 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <rect x="8" y="23" width="3" height="8" rx="1" fill="#8a8a6a"/><rect x="12.5" y="23" width="3" height="8" rx="1" fill="#8a8a6a"/>
      <rect x="7.6" y="29" width="4" height="2.4" rx="1" fill="#2a2018"/><rect x="12.2" y="29" width="4" height="2.4" rx="1" fill="#2a2018"/>
      <path d="M7 13 Q11.5 11 16 13 L16.5 24 L6.5 24 Z" fill="#6f7a5a" stroke="#4a523a" stroke-width=".8"/>
      <rect x="6.6" y="18.5" width="9.8" height="1.8" fill="#5a3a20"/>
      <rect x="7" y="14" width="2.6" height="3" fill="${color}"/>
      <line x1="10" y1="22" x2="21.5" y2="6" stroke="#5a3a20" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="21.5" y1="6" x2="23" y2="1.5" stroke="#cfd6da" stroke-width="1"/>
      <circle cx="15.5" cy="15.5" r="1.4" fill="#f1c99a"/><circle cx="12" cy="19" r="1.3" fill="#f1c99a"/>
      <circle cx="11.5" cy="8.5" r="3.5" fill="#f1c99a"/>
      <path d="M7.4 7.2 Q11.5 3.2 15.6 7.2 L15.8 8 L7.2 8 Z" fill="#6f7a5a" stroke="#4a523a" stroke-width=".6"/>
      <path d="M11 8 L17.4 8.4 L16 9.2 L11 9 Z" fill="#2a2018"/>
      <circle cx="11.5" cy="6" r="1" fill="${color}"/>
    </g></svg>`;
  }

  // 騎兵（民國）：軍馬、騎手背卡賓槍、手持馬刀；鞍布與帽徽為勢力色
  function cavalry(color, opts) {
    opts = opts || {};
    const dark = shade(color, -0.25);
    const flip = opts.flip ? ' transform="translate(40 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 40 36" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M6 22 Q8 15 18 15 L28 15 Q33 12 35 8 L38 10 Q37 15 33 18 L32 24 Q30 27 26 26 L12 26 Q7 27 6 22 Z" fill="#7a5233" stroke="#4a2e18" stroke-width=".8"/>
      <rect x="10" y="25" width="2.6" height="10" fill="#4a2e18"/><rect x="15" y="25" width="2.6" height="10" fill="#4a2e18"/>
      <rect x="24" y="25" width="2.6" height="10" fill="#4a2e18"/><rect x="29" y="24" width="2.6" height="11" fill="#4a2e18"/>
      <path d="M5 21 Q1 23 2 29" stroke="#2a1a0e" stroke-width="2" fill="none"/>
      <path d="M33 9 L35 4 L36.5 9" fill="#2a1a0e"/>
      <rect x="14" y="14" width="12" height="4" rx="1" fill="${color}" stroke="${dark}" stroke-width=".5"/>
      <path d="M16 15 L17 6.5 Q20 4.5 23 6.5 L24 15 Z" fill="#6f7a5a" stroke="#4a523a" stroke-width=".8"/>
      <line x1="15.5" y1="7" x2="22" y2="14" stroke="#3a2a1e" stroke-width="1.3"/>
      <circle cx="20" cy="4" r="2.8" fill="#f1c99a"/>
      <path d="M17 3.4 Q20 0.2 23 3.4 L23.2 4 L16.8 4 Z" fill="#6f7a5a"/><path d="M20 4 L25 4.3 L23.8 5 L20 4.8 Z" fill="#2a2018"/>
      <circle cx="20" cy="2.2" r=".8" fill="${color}"/>
      <path d="M24 9 Q30 4 34 -1" fill="none" stroke="#dfe6ea" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="24" cy="9.5" r="1.2" fill="#f1c99a"/>
    </g></svg>`;
  }

  // 炮兵（民國）：野戰炮（炮管、炮輪、護盾）與一名炮手；炮盾上的標記為勢力色
  function xbowman(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(24 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 24 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <line x1="2" y1="27" x2="10" y2="22" stroke="#4a4a3a" stroke-width="2" stroke-linecap="round"/>
      <rect x="11" y="15" width="12" height="2.6" rx="1" fill="#3e4636" transform="rotate(-14 11 16)"/>
      <path d="M9 13 L14 12 L14 23 L9 23 Z" fill="#56604a" stroke="#3a4030" stroke-width=".6"/>
      <circle cx="11.5" cy="17" r="1.4" fill="${color}"/>
      <circle cx="12" cy="25" r="5" fill="none" stroke="#3a2a1e" stroke-width="1.6"/>
      <line x1="12" y1="20" x2="12" y2="30" stroke="#3a2a1e" stroke-width=".8"/><line x1="7" y1="25" x2="17" y2="25" stroke="#3a2a1e" stroke-width=".8"/>
      <circle cx="12" cy="25" r="1.2" fill="#3a2a1e"/>
      <rect x="2.5" y="18" width="2.4" height="6" rx="1" fill="#8a8a6a"/>
      <path d="M1.5 11 Q4 9.5 6.5 11 L6.8 18.5 L1.2 18.5 Z" fill="#6f7a5a" stroke="#4a523a" stroke-width=".6"/>
      <circle cx="4" cy="7.5" r="2.6" fill="#f1c99a"/>
      <path d="M1.2 6.6 Q4 3.8 6.8 6.6 L6.9 7.2 L1.1 7.2 Z" fill="#6f7a5a"/><circle cx="4" cy="5.3" r=".7" fill="${color}"/>
      <line x1="6" y1="13" x2="9.5" y2="15" stroke="#f1c99a" stroke-width="1.4" stroke-linecap="round"/>
    </g></svg>`;
  }

  // 坦克：橄欖綠車身、履帶、砲塔與砲管；砲塔上的識別帶為勢力色
  function tank(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(40 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 40 26" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M3 17 Q3 13 7 13 L33 13 Q37 13 37 17 L37 20 Q37 24 33 24 L7 24 Q3 24 3 20 Z" fill="#3a3a30" stroke="#22221a" stroke-width=".8"/>
      <circle cx="8" cy="19.5" r="2.6" fill="#55554a"/><circle cx="14.5" cy="19.5" r="2.6" fill="#55554a"/><circle cx="21" cy="19.5" r="2.6" fill="#55554a"/>
      <circle cx="27.5" cy="19.5" r="2.6" fill="#55554a"/><circle cx="33" cy="19.5" r="2.4" fill="#55554a"/>
      <path d="M5 13 L8 9 L33 9 L36 13 Z" fill="#5f6b45" stroke="#3e4630" stroke-width=".8"/>
      <path d="M13 9 L15 4 L26 4 L28 9 Z" fill="#6b774f" stroke="#3e4630" stroke-width=".8"/>
      <rect x="26" y="5.2" width="13" height="2" rx=".8" fill="#3e4630"/>
      <rect x="15.5" y="5.6" width="9" height="2" fill="${color}"/>
      <rect x="19" y="2.2" width="3" height="2" rx=".6" fill="#3e4630"/>
    </g></svg>`;
  }

  // 雙翼戰機（1920 年代）：上下雙翼、螺旋槳；機翼上的圓標為勢力色
  function plane(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(40 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 40 22" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M4 11 Q4 8 9 8.5 L31 9.5 Q35 10 35 12 Q35 14 31 14 L9 14 Q6 14 4 11 Z" fill="#8a8466" stroke="#4e4a36" stroke-width=".8"/>
      <path d="M1 6 L5 6 L8 10 L4 11 Z" fill="#6f6a50"/>
      <rect x="13" y="3" width="13" height="2.4" rx="1" fill="#a49d78" stroke="#4e4a36" stroke-width=".6"/>
      <rect x="12" y="15" width="14" height="2.4" rx="1" fill="#a49d78" stroke="#4e4a36" stroke-width=".6"/>
      <line x1="15" y1="5.4" x2="15" y2="15" stroke="#4e4a36" stroke-width=".7"/><line x1="24" y1="5.4" x2="24" y2="15" stroke="#4e4a36" stroke-width=".7"/>
      <circle cx="19.5" cy="4.2" r="1.6" fill="${color}" stroke="#fff" stroke-width=".5"/>
      <circle cx="22" cy="8.4" r="1.6" fill="#5a4630"/>
      <rect x="35" y="11" width="2" height="2" fill="#3a3a30"/>
      <ellipse class="prop" cx="38" cy="12" rx="1" ry="5.5" fill="#cfd6da" opacity=".7"/>
    </g></svg>`;
  }

  // 砲艦：灰色艦身、艦橋、煙囪與前後主砲；桅杆上的旗為勢力色
  function ship(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(48 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 48 26" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M1 17 L47 17 L42 24 L5 24 Z" fill="#5d6670" stroke="#363d44" stroke-width=".8"/>
      <rect x="1" y="17" width="46" height="1.4" fill="#8a2c22"/>
      <rect x="17" y="11" width="12" height="6" fill="#7c8690" stroke="#363d44" stroke-width=".6"/>
      <rect x="19" y="7" width="7" height="4" fill="#8f99a2" stroke="#363d44" stroke-width=".6"/>
      <rect x="29.5" y="8" width="3.4" height="9" fill="#4a4f55"/><rect x="29.5" y="8" width="3.4" height="1.6" fill="#222"/>
      <rect x="35" y="13.5" width="5" height="3.5" rx="1" fill="#6a737c"/><rect x="39" y="14.4" width="8" height="1.2" fill="#363d44"/>
      <rect x="8" y="13.5" width="5" height="3.5" rx="1" fill="#6a737c"/><rect x="1" y="14.4" width="8" height="1.2" fill="#363d44"/>
      <line x1="22.5" y1="7" x2="22.5" y2="0.5" stroke="#363d44" stroke-width=".8"/>
      <path d="M22.5 0.8 L28 2 L22.5 3.4 Z" fill="${color}"/>
      <path d="M0 24.5 Q6 22.5 12 24.5 T24 24.5 T36 24.5 T48 24.5" fill="none" stroke="#9cc3d8" stroke-width="1"/>
    </g></svg>`;
  }

  // 風帆戰艦（1800 年代）：木造船身、兩排砲門、三桅橫帆；桅頂旗與船身飾帶為勢力色
  function sail(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(48 0) scale(-1 1)"' : '';
    const mast = (x, t, w) => `<line x1="${x}" y1="${t}" x2="${x}" y2="18" stroke="#4a2e18" stroke-width="1"/><path d="M${x - w} ${t + 5} Q${x + 2} ${t + 6} ${x + w} ${t + 5} L${x + w + 1} 10.6 Q${x + 2} 12 ${x - w - 1} 10.6 Z M${x - w - 1} 11.6 Q${x + 2} 12.8 ${x + w + 1} 11.6 L${x + w + 1.4} 16.6 Q${x + 3} 17.8 ${x - w - 1.4} 16.6 Z" fill="#f1e8d2" stroke="#a89878" stroke-width=".5"/>`;
    return `<svg viewBox="0 0 48 26" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M40 17.5 L47.5 12.5" stroke="#4a2e18" stroke-width="1"/><path d="M36 8 L46 13.4 L37 16 Z" fill="#f1e8d2" stroke="#a89878" stroke-width=".5"/>
      ${mast(12, 2.5, 4)}${mast(22, 0.8, 5)}${mast(32, 1.6, 4.4)}
      <path d="M4 15.5 L10 17.5 L42 17.5 L40 24 L8 24 Z" fill="#5a3a22" stroke="#2f1d10" stroke-width=".7"/>
      <path d="M7 19 L41.6 19 L41.2 20.6 L7.4 20.6 Z" fill="${color}"/>
      ${[11, 15, 19, 23, 27, 31, 35].map((x) => `<rect x="${x}" y="19.2" width="1.5" height="1.2" fill="#241509"/><rect x="${x}" y="21.6" width="1.5" height="1.2" fill="#241509"/>`).join('')}
      <path d="M22 .8 L28 1.8 L22 3 Z" fill="${color}"/>
      <path d="M0 24.8 Q6 22.8 12 24.8 T24 24.8 T36 24.8 T48 24.8" fill="none" stroke="#9cc3d8" stroke-width="1"/>
    </g></svg>`;
  }

  // 冷兵器時代（TH.ancient）：槍盾步兵、長矛騎兵（white 為白馬重騎），圖樣取自本系列三國
  function spearman(color, opts) {
    opts = opts || {};
    const dark = shade(color, -0.25), light = shade(color, 0.18);
    const flip = opts.flip ? ' transform="translate(24 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 24 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <line x1="19" y1="2" x2="19" y2="31" stroke="#7a4a22" stroke-width="1.6"/>
      <path d="M19 0 L21 5 L17 5 Z" fill="#dfe6ea" stroke="#5b6670" stroke-width=".5"/>
      <rect x="8" y="24" width="3" height="7" rx="1" fill="#3a2a1e"/>
      <rect x="12.5" y="24" width="3" height="7" rx="1" fill="#3a2a1e"/>
      <path d="M7 13 Q11.5 11 16 13 L16.5 25 L6.5 25 Z" fill="${color}" stroke="${dark}" stroke-width=".8"/>
      <rect x="6.6" y="19" width="9.8" height="2" fill="#e2b54a"/>
      <line x1="15.5" y1="15" x2="19" y2="17" stroke="#f1c99a" stroke-width="2" stroke-linecap="round"/>
      <circle cx="11.5" cy="8.5" r="3.6" fill="#f1c99a"/>
      <path d="M7.4 8.2 Q11.5 1.5 15.6 8.2 Z" fill="${light}" stroke="${dark}" stroke-width=".7"/>
      <path d="M11.5 3 Q12.5 0 14.5 0.6" fill="none" stroke="#d63a2a" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="6.5" cy="18" rx="4" ry="5.5" fill="${dark}" stroke="#e2b54a" stroke-width="1"/>
      <circle cx="6.5" cy="18" r="1.3" fill="#e2b54a"/>
    </g></svg>`;
  }

  function rider(color, opts) {
    opts = opts || {};
    const dark = shade(color, -0.25), light = shade(color, 0.18);
    const flip = opts.flip ? ' transform="translate(40 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 40 36" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M6 22 Q8 15 18 15 L28 15 Q33 12 35 8 L38 10 Q37 15 33 18 L32 24 Q30 27 26 26 L12 26 Q7 27 6 22 Z" fill="${opts.white ? '#e9e2d2' : '#8a5a33'}" stroke="#4a2e18" stroke-width=".8"/>
      <rect x="10" y="25" width="2.6" height="10" fill="#5e3b20"/><rect x="15" y="25" width="2.6" height="10" fill="#5e3b20"/>
      <rect x="24" y="25" width="2.6" height="10" fill="#5e3b20"/><rect x="29" y="24" width="2.6" height="11" fill="#5e3b20"/>
      <path d="M5 21 Q1 23 2 29" stroke="#3a2412" stroke-width="2" fill="none"/>
      <path d="M33 9 L35 4 L36.5 9" fill="#3a2412"/>
      <rect x="14" y="14" width="12" height="4" rx="1" fill="${color}"/>
      <path d="M16 15 L17 6 Q20 4 23 6 L24 15 Z" fill="${color}" stroke="${dark}" stroke-width=".8"/>
      <circle cx="20" cy="3.8" r="3" fill="#f1c99a"/>
      <path d="M16.8 3.6 Q20 -2 23.2 3.6 Z" fill="${light}" stroke="${dark}" stroke-width=".6"/>
      <line x1="25" y1="1" x2="31" y2="20" stroke="#7a4a22" stroke-width="1.4"/>
      <path d="M24.4 -1 L26.5 2.8 L23.6 2.6 Z" fill="#dfe6ea"/>
    </g></svg>`;
  }

  // 戰船（宋元）：平底木船、兩面撐條硬帆；船身飾帶與旗為勢力色
  function junk(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(48 0) scale(-1 1)"' : '';
    const mat = (x, t, w) => `<line x1="${x}" y1="${t - 1.5}" x2="${x}" y2="18" stroke="#4a2e18" stroke-width="1.1"/><path d="M${x - w} ${t + 1} L${x + w * 0.8} ${t} L${x + w} 15 L${x - w * 0.9} 15.6 Z" fill="#c98f52" stroke="#6d4320" stroke-width=".6"/>${[4, 7, 10].map((d) => `<line x1="${x - w}" y1="${t + d}" x2="${x + w}" y2="${t + d - 0.6}" stroke="#6d4320" stroke-width=".6"/>`).join('')}`;
    return `<svg viewBox="0 0 48 26" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      ${mat(17, 2.6, 6)}${mat(32, 4.4, 4.6)}
      <path d="M2 13.5 L9 17 L40 17 L46.5 14.5 L42 24 L8 24 Z" fill="#7a4e2a" stroke="#3a2310" stroke-width=".8"/>
      <path d="M5.4 19 L44 19 L43.2 20.8 L6.2 20.8 Z" fill="${color}"/><rect x="4" y="11.6" width="7" height="4.6" fill="#8f5f36" stroke="#3a2310" stroke-width=".5"/>
      <path d="M17 .6 L23 1.7 L17 2.9 Z" fill="${color}"/>
      <path d="M0 24.8 Q6 22.8 12 24.8 T24 24.8 T36 24.8 T48 24.8" fill="none" stroke="#9cc3d8" stroke-width="1"/>
    </g></svg>`;
  }

  // 投石機：木架、拋竿、配重箱與石彈；配重箱為勢力色
  function trebuchet(color, opts) {
    opts = opts || {};
    const flip = opts.flip ? ' transform="translate(24 0) scale(-1 1)"' : '';
    return `<svg viewBox="0 0 24 32" class="${opts.cls || ''}" aria-hidden="true"><g${flip}>
      <path d="M2 29.5 H22" stroke="#4a2e18" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M5 29 L12 14.5 L19 29 M8 23 H16" fill="none" stroke="#7a4e2a" stroke-width="2" stroke-linejoin="round"/>
      <line x1="18" y1="19.5" x2="4.5" y2="3.5" stroke="#8f5f36" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M4.5 3.5 Q0.6 8 3 13" fill="none" stroke="#5a4630" stroke-width=".8"/><circle cx="3" cy="13.6" r="2" fill="#8d8d86" stroke="#4d4d48" stroke-width=".6"/>
      <path d="M15.4 18.6 H21 L20.4 25 H16 Z" fill="${color}" stroke="#3a2310" stroke-width=".7"/>
      <circle cx="12" cy="14.6" r="1.4" fill="#3a2310"/>
      <circle cx="4.6" cy="28" r="1.6" fill="#8d8d86"/><circle cx="8" cy="28.6" r="1.4" fill="#a4a49c"/>
    </g></svg>`;
  }

  // 氈帳營地：草原戰場的守方背景（取代城牆）；門簾為勢力色
  function gers(color) {
    const ger = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="1" rx="47" ry="6" fill="#3a3a2255"/><path d="M-42 0 V-26 Q0 -36 42 -26 V0 Q0 8 -42 0 Z" fill="#efe6d0" stroke="#6b5234" stroke-width="2"/><path d="M-46 -25 Q-30 -48 -7 -54 H7 Q30 -48 46 -25 Q0 -37 -46 -25 Z" fill="#f8f1de" stroke="#6b5234" stroke-width="2"/><path d="M-7 -54 Q0 -60 7 -54 Q0 -50 -7 -54 Z" fill="#5a4630"/><path d="M-43 -17 Q0 -27 43 -17 M-43 -8 Q0 -17 43 -8" fill="none" stroke="#a8875a" stroke-width="1.6"/><path d="M-10 4 V-24 H10 V4 Z" fill="${color}" stroke="#5a3a1c" stroke-width="2"/><path d="M-6 -18 H6 M-6 -12 H6" stroke="#f3dfa4" stroke-width="1.4"/><path d="M-28 -34 L-31 -4 M28 -34 L31 -4" stroke="#a8875a" stroke-width="1.3"/></g>`;
    return `<svg viewBox="0 0 260 200" class="gers" aria-hidden="true">${ger(70, 92, 0.62)}${ger(196, 88, 0.7)}${ger(130, 122, 1)}${ger(214, 158, 1.12)}<g stroke="#6b4a28" stroke-width="4" stroke-linecap="round">${[8, 30, 52, 74, 96].map((x, i) => `<path d="M${x} ${188 - i} L${x + 16} ${160 - i} M${x + 16} ${188 - i} L${x} ${160 - i}"/>`).join('')}<path d="M2 175 H118"/></g></svg>`;
  }

  function unit(type, color, opts) {
    const TH = TK.THEME || {};
    if (TH.ancient && type === 'cav') return rider(color, opts);
    if (TH.ancient && type === 'guard') return rider(color, Object.assign({ white: true }, opts));
    if (TH.ancient && type === 'inf') return spearman(color, opts);
    if (type === 'cav' && TH.units && TH.units.cav) return cavalry(color, opts);
    if (type === 'navy' && TH.sail === 'junk') return junk(color, opts);
    if (type === 'navy' && TH.sail) return sail(color, opts);
    if (type === 'art' && TH.siegeIcon) return trebuchet(color, opts);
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

  TK.Icons = { soldier, cavalry, xbowman, tank, plane, ship, sail, junk, trebuchet, gers, unit, flag, icon, shade, ICONS };
})(globalThis.TK = globalThis.TK || {});
