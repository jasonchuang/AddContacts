/* 事件台詞的人聲：使用瀏覽器內建的語音合成（Web Speech API），不需要網路或音檔。
 * 聲音品質取決於裝置（iPhone、Android、Windows、Mac 都內建中文語音）。
 * 依人物調整音高與語速：老將較低沉、年輕人較高、旁白平穩。 */
(function (TK) {
  'use strict';
  const synth = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;
  let on = true, voice = null;
  try { on = localStorage.getItem('sengoku.voice') !== '0'; } catch (e) { /* 用預設值 */ }

  // 玩家自己選的語音（系統選單「換語音」），沒選就自動挑最自然的
  let prefer = null;
  try { prefer = localStorage.getItem('sengoku.voiceName'); } catch (e) { /* 用預設值 */ }
  // iPhone／Mac 會把機器音（Eloquence：Eddy、Flo、Grandma…）排在清單前面，聽起來很怪，一律排到最後
  const ROBOT = /eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b|espeak/i;
  const score = (v) => {
    const id = `${v.name} ${v.voiceURI}`;
    let n = /^zh[-_](Hant[-_])?TW/i.test(v.lang) ? 40 : /^zh[-_](Hans[-_])?CN|^cmn/i.test(v.lang) ? 20 : /^zh[-_](Hant[-_])?HK|^yue/i.test(v.lang) ? -40 : 10; // 香港語音念的是粵語，最後才用
    if (/natural|neural|premium|siri/i.test(id)) n += 30;
    else if (/enhanced|online|google/i.test(id)) n += 20;
    if (/meijia|mei-jia|美佳/i.test(id)) n += 10;
    if (ROBOT.test(id)) n -= 100;
    return n;
  };
  const key = (v) => v.voiceURI || v.name; // 有些手機的語音名稱會重複，用 voiceURI 辨認
  const chinese = () => (synth ? synth.getVoices() || [] : []).filter((v) => /^(zh|cmn|yue)/i.test(v.lang)).sort((a, b) => score(b) - score(a));
  function pickVoice() {
    const vs = chinese();
    voice = vs.find((v) => key(v) === prefer) || vs[0] || null;
    return voice;
  }
  if (synth) {
    pickVoice();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', pickVoice);
  }

  // 依武將特徵微調音高與語速。只動一點點：調太多會失真、像機器人
  function tone(g) {
    if (!g) return { pitch: 1, rate: 0.96 };
    const t = TK.Portrait && TK.Portrait.traits ? TK.Portrait.traits(g) : {};
    let pitch = 1, rate = 1;
    if (t.age === 'old') { pitch = 0.92; rate = 0.94; }
    else if (t.age === 'young') pitch = 1.05;
    if (g.war >= 90 && t.age !== 'young') pitch -= 0.04; // 猛將聲音粗一點
    if (g.int >= 90) rate -= 0.03;                       // 謀士說話慢一點
    return { pitch, rate };
  }
  // 念出來的文字：去掉括號裡的動作說明；刪節號、破折號改成停頓，有些語音會把符號念出來或卡住
  const clean = (text) => text.replace(/[（(][^）)]*[）)]/g, '').replace(/[「」『』【】]/g, '').replace(/[—…]+/g, '，').replace(/，+(?=[，。！？、；])/g, '').replace(/([。！？、；])，+/g, '$1').replace(/^[，、\s]+|[，、\s]+$/g, '').replace(/・/g, '');

  const V = {
    available: () => !!synth,
    isOn: () => on && !!synth,
    toggle() {
      on = !on;
      try { localStorage.setItem('sengoku.voice', on ? '1' : '0'); } catch (e) { /* 忽略 */ }
      if (!on) V.stop();
      return on;
    },
    clean, score,
    name: () => { const v = pickVoice(); return v ? v.name.replace(/\s*[（(].*$/, '').replace(/^Microsoft /, '').replace(/ Online$/, '') : '系統預設'; },
    count: () => chinese().length,
    // 換下一個中文語音，並念一句試聽
    next() {
      const vs = chinese(); if (!vs.length) return;
      const cur = pickVoice(); prefer = key(vs[(vs.indexOf(cur) + 1) % vs.length]);
      try { localStorage.setItem('sengoku.voiceName', prefer); } catch (e) { /* 忽略 */ }
      V.speak('人間五十年，與天地相比，如夢似幻。', null);
    },
    // 朗讀一句；g 為武將（旁白傳 null）；回傳朗讀結束的 Promise
    speak(text, g) {
      if (!V.isOn() || !text) return Promise.resolve();
      V.stop();
      const line = clean(text);
      if (!/[\u4e00-\u9fff]/.test(line)) return Promise.resolve();
      pickVoice(); // 語音清單可能比較晚才載入完，每次念之前再確認一次
      return new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance(line);
        u.lang = (voice && voice.lang) || 'zh-TW';
        if (voice) u.voice = voice;
        const t = tone(g);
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
