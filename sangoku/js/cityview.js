/* 城市風貌（#75）：城市面板最上方的背景圖與一句特色，點一下看大圖。
 * 各款共用：只要面板裡有 .city-head 就能套用；特色文字在 citytraits.js，圖在 scenes/city_<城名>.jpg。
 * 還沒有專屬圖的城，依地形用戰場的共用圖；圖載入失敗時只剩深色底，照常操作。 */
(function (TK) {
  'use strict';
  const KINDS = ['river', 'mountain', 'plain'];
  const trait = (name) => (TK.CITY_TRAITS || {})[name] || null;

  // 沒有寫特色的城，用引擎的地形判斷
  function kindOf(c) {
    const t = trait(c.name);
    if (t) return t[2];
    const k = TK.Engine && TK.Engine.terrainOf ? TK.Engine.terrainOf(c.id) : 'plain';
    return KINDS.includes(k) ? k : 'plain';
  }
  // 圖片網址、是不是專屬圖、共用圖的取景位置（同一張圖在不同城取不同段，看起來不會都一樣）
  function art(c) {
    const F = TK.SCENE_FILES || {}, own = F['city_' + c.name];
    if (own) return { url: own, own: true, x: 50 };
    // 還沒有專屬圖：先用地區共用圖（其他款才有），再用戰場的共用圖
    const t = trait(c.name), area = t && F['area_' + t[3]];
    let n = 0;
    for (const ch of c.name) n = (n * 31 + ch.charCodeAt(0)) % 997;
    if (area) return { url: area, own: true, x: [30, 40, 50, 60, 70][n % 5] };
    return { url: F['field_' + kindOf(c)] || F.field_plain || '', own: false, x: [0, 25, 50, 75, 100][n % 5] };
  }

  const CSS = `
.city-head.cv { position: relative; flex: none; flex-wrap: wrap; align-content: flex-end; align-items: center; gap: 2px 10px; min-height: 84px; margin: 0 0 6px; padding: 6px 12px 5px;
  border-radius: 8px; overflow: hidden; background: #4a3b2c; cursor: pointer; border: 0; width: 100%; box-sizing: border-box; text-align: left; }
.city-head.cv::before { content: ''; position: absolute; inset: 0; background-image: var(--cv-img, none); background-size: cover; background-position: var(--cv-x, 50%) 45%; transition: opacity .25s; }
.city-head.cv::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(22, 14, 8, .86) 0%, rgba(22, 14, 8, .55) 55%, rgba(22, 14, 8, .12) 100%); }
.city-head.cv > * { position: relative; z-index: 1; }
.city-head.cv .name { color: #fff8e6; text-shadow: 0 1px 3px #000, 0 0 8px rgba(0, 0, 0, .6); line-height: 36px; }
.city-head.cv .gov, .city-head.cv .gov.dim { color: #f3e6c8; text-shadow: 0 1px 2px #000; }
.cv-trait { flex: 1 0 100%; font-size: 14px; line-height: 19px; color: #f8eed6; text-shadow: 0 1px 2px #000; }
.cv-trait b { font-family: Kai, Body, serif; font-size: 16px; font-weight: normal; color: #ffd98a; margin-right: 8px; }
.cv-big { position: fixed; inset: 0; z-index: 9000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(10, 7, 4, .82); cursor: pointer; }
.cv-big figure { margin: 0; max-width: min(1000px, 96vw); background: #1f1710; border: 1px solid #a98a55; border-radius: 10px; overflow: hidden; }
.cv-big .pic { width: min(1000px, 96vw); aspect-ratio: 16 / 9; max-height: 64vh; background: #4a3b2c center / cover no-repeat; }
.cv-big figcaption { padding: 12px 18px 14px; color: #f8eed6; font: 17px/26px Body, serif; }
.cv-big figcaption strong { font: 30px/38px Kai, Body, serif; color: #fff8e6; margin-right: 12px; }
.cv-big figcaption b { font: 20px/28px Kai, Body, serif; color: #ffd98a; }
.cv-big figcaption p { margin: 4px 0 0; }
.cv-big button { float: right; font: 16px/1 Body, serif; padding: 9px 16px; border-radius: 6px; border: 1px solid #a98a55; background: #873622; color: #fff9e6; cursor: pointer; }
body:not(.mobile) #city-win .cres-row, body:not(.mobile) #city-win .mixrow { margin-bottom: 4px; }
body:not(.mobile) #city-win .cres-row { gap: 1px 12px; }
body:not(.mobile) #city-win .cbars { gap: 1px; }
.cv-big .pic.wide { aspect-ratio: 5 / 2; }
body.mobile .city-head.cv { min-height: 104px; gap: 2px 8px; }
body.mobile .cv-big figcaption { font-size: 16px; }`;
  let styled = false;
  function style() {
    if (styled) return;
    styled = true;
    const el = document.createElement('style');
    el.textContent = CSS;
    document.head.append(el);
  }

  const cssUrl = (u) => `url("${u.replace(/"/g, '%22')}")`;

  // 看大圖：點畫面、按鈕、Esc 或 Enter 都會關
  function openBig(c) {
    style();
    const a = art(c), t = trait(c.name);
    const box = document.createElement('div');
    box.className = 'cv-big';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', `${c.name}的風貌`);
    const fig = document.createElement('figure'), pic = document.createElement('div'), cap = document.createElement('figcaption');
    pic.className = a.own ? 'pic' : 'pic wide'; // 共用圖是橫幅，用寬一點的框
    if (a.url) { pic.style.backgroundImage = cssUrl(a.url); pic.style.backgroundPosition = `${a.x}% ${a.own ? 50 : 20}%`; }
    const btn = document.createElement('button'), nm = document.createElement('strong');
    btn.type = 'button'; btn.textContent = '返回';
    nm.textContent = c.name;
    cap.append(btn, nm);
    if (t) {
      const b = document.createElement('b'), p = document.createElement('p');
      b.textContent = t[0]; p.textContent = t[1];
      cap.append(b, p);
    }
    fig.append(pic, cap);
    box.append(fig);
    const close = () => { box.remove(); removeEventListener('keydown', key, true); };
    // 開著時先攔下按鍵，不讓底下的面板或對話也跟著反應
    const key = (e) => { e.stopPropagation(); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); close(); } };
    addEventListener('keydown', key, true);
    box.addEventListener('click', (e) => { e.stopPropagation(); close(); });
    document.body.append(box);
    btn.focus({ preventScroll: true });
  }

  // 面板重畫後呼叫：替 .city-head 加上背景圖與特色
  function decorate(box, c) {
    const head = box && c && box.querySelector('.city-head');
    if (!head) return;
    style();
    const a = art(c), t = trait(c.name);
    head.classList.add('cv');
    head.setAttribute('title', '點一下看大圖');
    head.style.setProperty('--cv-x', a.x + '%');
    if (a.url) head.style.setProperty('--cv-img', cssUrl(a.url));
    if (t) {
      const line = document.createElement('span'), b = document.createElement('b');
      line.className = 'cv-trait';
      b.textContent = t[0];
      line.append(b, t[1]);
      head.append(line);
    }
    head.addEventListener('click', () => openBig(c));
  }

  TK.CityView = { trait, kindOf, art, decorate, openBig };
})(globalThis.TK = globalThis.TK || {});
