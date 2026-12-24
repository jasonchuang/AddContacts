/* 事件台詞的人聲：使用瀏覽器內建的語音合成（Web Speech API），不需要網路或音檔。
 * 聲音品質取決於裝置（iPhone、Android、Windows、Mac 都內建中文語音）。
 * 依人物調整音高與語速：老將較低沉、年輕人較高、旁白平穩。
 * 選聲音的順序、音高與語速都和三國的 js/voice.js 相同；差別只有年齡依生年計算，以及系統選單多了「換語音」。 */
(function (TK) {
  'use strict';
  const synth = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
  let on = true, voice = null;
  try { on = localStorage.getItem('sengoku.voice') !== '0'; } catch (e) { /* 用預設值 */ }

  // 玩家在系統選單「換語音」選過的聲音；沒選過就和三國用同一個
  let prefer = null;
  try { prefer = localStorage.getItem('sengoku.voicePick'); } catch (e) { /* 用預設值 */ }
  const key = (v) => v.voiceURI || v.name; // 有些手機的語音名稱會重複
  const chinese = () => (synth ? synth.getVoices() || [] : []).filter((v) => /^(zh|cmn)/i.test(v.lang));

  // 優先使用台灣中文語音，其次香港、中國
  function pickVoice() {
    if (!synth) return null;
    const vs = synth.getVoices() || [];
    const by = (re) => vs.find((v) => re.test(v.lang));
    voice = vs.find((v) => key(v) === prefer) || by(/^zh[-_]TW/i) || by(/^zh[-_]HK/i) || by(/^cmn|^zh[-_]CN/i) || by(/^zh/i) || null;
    return voice;
  }
  if (synth) {
    pickVoice();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', pickVoice);
  }

  // 年齡層：依生年與現在的年份計算（同一人 1560 年是少年、1600 年是老將）。小傳沒寫生年的列在 BORN
  const BORN = { 北條氏政: 1538, 武田義信: 1538, 齋藤龍興: 1548, 三好義繼: 1549, 六角義治: 1545, 尼子義久: 1540, 織田信雄: 1558, 織田信孝: 1558, 北條氏直: 1562, 蘆名盛隆: 1561, 德川秀忠: 1579, 織田秀信: 1580, 堀秀治: 1576, 長宗我部盛親: 1575, 鬼庭良直: 1513, 安藤守就: 1503, 淺井久政: 1526 };
  function ageOf(g, year) {
    const life = ((TK.BIOS && TK.BIOS[g.name]) || {}).life || '';
    const born = BORN[g.name] || +(life.split('－')[0].match(/\d{4}/) || [])[0];
    if (!born || !year) return 'mid';
    return year - born >= 55 ? 'old' : year - born <= 25 ? 'young' : 'mid';
  }

  // 依武將特徵決定音高（0.6～1.4）與語速
  function tone(g, year) {
    if (!g) return { pitch: 1, rate: 0.95 };
    const t = { age: ageOf(g, year) };
    let pitch = 1, rate = 1.02;
    if (t.age === 'old') { pitch = 0.75; rate = 0.92; }
    else if (t.age === 'young') { pitch = 1.15; rate = 1.06; }
    if (g.war >= 90 && t.age !== 'young') pitch -= 0.1; // 猛將聲音粗一點
    if (g.int >= 90) rate -= 0.04;                     // 謀士說話慢一點
    return { pitch: Math.max(0.6, Math.min(1.4, pitch)), rate };
  }

  const V = {
    available: () => !!synth,
    isOn: () => on && !!synth,
    toggle() {
      on = !on;
      try { localStorage.setItem('sengoku.voice', on ? '1' : '0'); } catch (e) { /* 忽略 */ }
      if (!on) V.stop();
      return on;
    },
    tone,
    count: () => chinese().length,
    name: () => { const v = pickVoice(); return v ? v.name.replace(/\s*[（(].*$/, '').replace(/^Microsoft /, '').replace(/ Online$/, '') : '系統預設'; },
    // 換下一個中文語音，並念一句試聽
    next() {
      const vs = chinese(); if (!vs.length) return;
      prefer = key(vs[(vs.indexOf(pickVoice()) + 1) % vs.length]);
      try { localStorage.setItem('sengoku.voicePick', prefer); } catch (e) { /* 忽略 */ }
      pickVoice();
      V.speak('亂世不問出身，只問本事。', null);
    },
    // 朗讀一句；g 為武將（旁白傳 null）；year 為現在的年份；回傳朗讀結束的 Promise
    speak(text, g, year) {
      if (!V.isOn() || !text) return Promise.resolve();
      V.stop();
      const clean = text.replace(/[（(][^）)]*[）)]/g, '').replace(/[「」『』]/g, '');
      if (!clean.trim()) return Promise.resolve();
      return new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = (voice && voice.lang) || 'zh-TW';
        if (voice) u.voice = voice;
        const t = tone(g, year);
        u.pitch = t.pitch; u.rate = t.rate; u.volume = 1;
        if (TK.Music) TK.Music.duck(true);
        // 朗讀完 iPhone 會把 WebAudio 中斷，要叫回來，不然音效、音樂都會沒聲音
        const done = () => { if (TK.Audio) TK.Audio.get(); if (TK.Music) TK.Music.duck(false); resolve(); };
        u.onend = done; u.onerror = done;
        synth.speak(u);
      });
    },
    stop() { if (synth) synth.cancel(); if (TK.Music) TK.Music.duck(false); },
  };
  TK.Voice = V;
})(globalThis.TK = globalThis.TK || {});
