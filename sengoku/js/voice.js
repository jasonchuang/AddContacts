/* 事件台詞的人聲：使用瀏覽器內建的語音合成（Web Speech API），不需要網路或音檔。
 * 聲音品質取決於裝置（iPhone、Android、Windows、Mac 都內建中文語音）。
 * 選聲音的順序和三國的 js/voice.js 相同；所有台詞同一種音高與語速，系統選單可「換語音」。 */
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

  // 所有台詞（旁白與人物）用同一種音高與語速，數值和三國的旁白相同；不依人物變聲
  const TONE = { pitch: 1, rate: 0.95 };

  const V = {
    available: () => !!synth,
    isOn: () => on && !!synth,
    toggle() {
      on = !on;
      try { localStorage.setItem('sengoku.voice', on ? '1' : '0'); } catch (e) { /* 忽略 */ }
      if (!on) V.stop();
      return on;
    },
    count: () => chinese().length,
    name: () => { const v = pickVoice(); return v ? v.name.replace(/\s*[（(].*$/, '').replace(/^Microsoft /, '').replace(/ Online$/, '') : '系統預設'; },
    // 換下一個中文語音，並念一句試聽
    next() {
      const vs = chinese(); if (!vs.length) return;
      prefer = key(vs[(vs.indexOf(pickVoice()) + 1) % vs.length]);
      try { localStorage.setItem('sengoku.voicePick', prefer); } catch (e) { /* 忽略 */ }
      pickVoice();
      V.speak('亂世不問出身，只問本事。');
    },
    // 朗讀一句；回傳朗讀結束的 Promise
    speak(text) {
      if (!V.isOn() || !text) return Promise.resolve();
      V.stop();
      const clean = text.replace(/[（(][^）)]*[）)]/g, '').replace(/[「」『』]/g, '');
      if (!clean.trim()) return Promise.resolve();
      return new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = (voice && voice.lang) || 'zh-TW';
        if (voice) u.voice = voice;
        u.pitch = TONE.pitch; u.rate = TONE.rate; u.volume = 1;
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
