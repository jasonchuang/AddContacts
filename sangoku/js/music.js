/* 背景音樂：優先懶載入外部音檔（TK.MUSIC_FILES，由 build.js 產生）做無縫循環與淡入淡出；
 * 單檔離線版或音檔載入失敗時，自動降級回內建 WebAudio 五聲音階合成器。
 * 曲目：title 標題、domestic 內政、battle 戰鬥、event 事件、tense 緊張（火攻、夜襲、暴雨等場面）。 */
(function (TK) {
  'use strict';
  let ctx = null, master = null, on = true, current = null, ducked = false;
  let timer = null;          // 內建合成器排程器
  let activeSource = null;   // 目前播放中的 AudioBufferSourceNode
  let playToken = 0;         // 防止非同步下載完成時切錯曲目
  // 解碼後的音樂很佔記憶體（每首 25～55 MB），只保留最近用到的 KEEP 首；
  // 壓縮檔（每首約 1 MB）則全部留著，換回來時只要重新解碼、不必再下載。
  const KEEP = 2;
  const bufferCache = {};    // url -> AudioBuffer（或 false 代表載入失敗）
  const recent = [];         // 解碼快取的使用順序（最新的在最後）
  const rawCache = {};       // url -> Promise<ArrayBuffer | null>（壓縮檔）
  const loadingMap = {};     // url -> Promise<AudioBuffer | null>

  try { on = localStorage.getItem('qunxiong.music') !== '0'; } catch (e) { /* 用預設值 */ }
  let landscape = true;
  try { landscape = localStorage.getItem('qunxiong.mapMusic') !== 'original'; } catch (e) { /* 用預設值 */ }

  const targetGain = () => (ducked ? 0.18 : 0.55);

  // 取得共用的 AudioContext（js/audio.js）；換了新的 context 就重接輸出節點
  function ac() {
    const c = TK.Audio && TK.Audio.get();
    if (!c) return null; // 使用者還沒點過畫面
    if (c !== ctx) {
      ctx = c;
      master = ctx.createGain();
      master.gain.value = targetGain();
      master.connect(ctx.destination);
    }
    return ctx;
  }

  // ---------- 外部音檔載入與播放 ----------
  function trackUrl(name) {
    return (TK.MUSIC_FILES && TK.MUSIC_FILES[name]) || '';
  }

  // 記下最近使用；超過 KEEP 首就釋放最舊的解碼資料（載入失敗的標記不算）
  function touch(url) {
    const i = recent.indexOf(url);
    if (i >= 0) recent.splice(i, 1);
    recent.push(url);
    while (recent.length > KEEP) delete bufferCache[recent.shift()];
  }

  // 只下載壓縮檔，不解碼（不需要 AudioContext，可在使用者點擊前先抓）
  function fetchRaw(url) {
    if (!url || typeof fetch !== 'function') return Promise.resolve(null);
    if (!rawCache[url]) {
      rawCache[url] = fetch(url)
        .then((res) => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.arrayBuffer(); })
        .catch(() => { delete rawCache[url]; return null; });
    }
    return rawCache[url];
  }

  function loadBuffer(url) {
    if (!url || typeof fetch !== 'function') return Promise.resolve(null);
    if (bufferCache[url] !== undefined) { if (bufferCache[url]) touch(url); return Promise.resolve(bufferCache[url] || null); }
    if (loadingMap[url]) return loadingMap[url];

    const c = ac();
    if (!c) return Promise.resolve(null);

    loadingMap[url] = fetchRaw(url)
      .then((arr) => {
        if (!arr) throw new Error('下載失敗');
        const curCtx = ac();
        if (!curCtx) return null;
        // decodeAudioData 會清空傳入的資料，所以傳副本，壓縮檔留著下次用
        return curCtx.decodeAudioData(arr.slice(0));
      })
      .then((buf) => {
        bufferCache[url] = buf || false;
        if (buf) touch(url);
        delete loadingMap[url];
        return buf || null;
      })
      .catch(() => {
        bufferCache[url] = false;
        delete loadingMap[url];
        return null;
      });

    return loadingMap[url];
  }

  function playBuffer(buf) {
    const c = ac();
    if (!c || !master) return false;
    try {
      const src = c.createBufferSource();
      const g = c.createGain();
      const t = c.currentTime;
      src.buffer = buf;
      src.loop = true;
      // 0.6 秒淡入，切曲時聽感較自然
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(1.0, t + 0.6);
      src.connect(g).connect(master);
      src.start(t);
      activeSource = src;
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- 內建合成器（離線或無音檔時自動降級使用） ----------
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const PENTA = [0, 2, 4, 7, 9]; // 宮商角徵羽
  function scaleNote(root, deg) { const o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5; return root + o * 12 + PENTA[i]; }
  function rng(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // 撥弦（似古箏）：三角波＋快速衰減，略帶泛音
  function pluck(t, note, dur, vol) {
    const c = ctx, f = midi(note);
    for (const [mult, v] of [[1, 1], [2, 0.25], [3, 0.08]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = mult === 1 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f * mult, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.25, dur * 1.6));
      o.connect(g).connect(master);
      o.start(t); o.stop(t + dur * 1.7 + 0.05);
    }
  }
  // 笛：正弦波＋顫音，緩起緩收
  function flute(t, note, dur, vol) {
    const c = ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(midi(note), t);
    lfo.frequency.value = 5.2; lg.gain.value = midi(note) * 0.008;
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.3));
    g.gain.setValueAtTime(vol, t + dur * 0.75);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  // 低音持續音
  function drone(t, note, dur, vol) {
    const c = ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(midi(note), t);
    f.type = 'lowpass'; f.frequency.value = 380;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.4);
    g.gain.setValueAtTime(vol, t + dur - 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // 戰鼓：低頻正弦掃頻＋短雜訊
  let noiseBuf = null;
  function drum(t, vol, low) {
    const c = ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(low ? 90 : 150, t);
    o.frequency.exponentialRampToValueAtTime(low ? 40 : 70, t + 0.25);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.4);
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    }
    const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = noiseBuf; nf.type = 'lowpass'; nf.frequency.value = 1200; ng.gain.value = vol * 0.35;
    n.connect(nf).connect(ng).connect(master);
    n.start(t);
  }
  // 鑼：金屬感的持續音
  function gong(t, vol) {
    const c = ctx;
    for (const [f, v] of [[110, 1], [163, 0.6], [247, 0.35], [331, 0.2]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.97, t + 2.5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 3.1);
    }
  }

  // 《江山入畫》：每行四小節，空小節留給撥弦。旋律以 MIDI 音高、拍數交替記譜，0 休止。
  const MELODY = [
    [], [], [69, 1.5, 71, .5, 74, 2], [76, 1, 74, 2, 71, 1],
    [69, 3, 66, 1], [64, 1.5, 66, .5, 69, 1], [66, 3], [],
    [0, 1, 66, 1, 69, 1, 71, 1], [74, 2.5, 76, .5, 78, 1], [76, 2, 74, 1, 71, 1], [69, 3],
    [71, 1.5, 74, .5, 71, 1, 69, 1], [66, 2, 64, 1], [62, 3.5], [],
    [], [69, 1, 71, 1, 74, 2], [78, 3, 76, 1], [74, 1, 71, 1, 69, 1.5],
    [66, 1, 69, 1, 71, 2], [76, 2.5, 74, .5, 71, 1], [69, 3], [],
    [74, 2, 71, 1, 69, 1], [66, 1.5, 69, .5, 71, 2], [69, 1, 66, 1, 64, 2], [],
    [0, 1, 62, 1, 64, 1, 66, 1], [69, 2, 66, 1, 64, 1], [62, 3.5], [],
  ];
  const CHORDS = {
    D: [38, 45, 54, 57, 64], B: [35, 42, 50, 54, 57],
    G: [31, 38, 47, 50, 57], A: [33, 40, 52, 57, 59],
  };
  const HARMONY = 'DGBADAGD' + 'BDGABGDD' + 'GBDABGAA' + 'GBDAGADD';
  function startLandscape() {
    const c = ctx, beat = 60 / 72;
    const strings = c.createGain(), wind = c.createGain();
    // 近處的琴和稍遠的笛聲各居一側，單次回聲保留尾韻。
    for (const [bus, pan] of [[strings, -.23], [wind, .17]]) {
      const stereo = c.createStereoPanner(), echo = c.createDelay(), level = c.createGain();
      // 兩個聲部一起提高約 9.5 dB，讓地圖與網頁版其他曲目的音量接近。
      bus.gain.value = 3;
      stereo.pan.value = pan; echo.delayTime.value = beat * .75; level.gain.value = .16;
      bus.connect(stereo).connect(master);
      bus.connect(echo).connect(level).connect(master);
    }
    const wave = harmonics => c.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
    const silk = wave([0, 1, .45, .22, .09, .05, .02]), bamboo = wave([0, 1, .12, .055, .019]);
    function note(t, pitch, dur, volume, bus) {
      const o = c.createOscillator(), gain = c.createGain(), f = midi(pitch);
      const breath = bus === wind;
      o.setPeriodicWave(breath ? bamboo : silk);
      o.frequency.setValueAtTime(breath ? f * .985 : f, t);
      o.frequency.linearRampToValueAtTime(f, t + .09);
      const a = gain.gain;
      a.setValueAtTime(0, t);
      a.linearRampToValueAtTime(volume, t + (breath ? .14 : .012));
      if (breath) {
        const lfo = c.createOscillator(), depth = c.createGain();
        lfo.frequency.value = 4.7; depth.gain.value = f * .003;
        lfo.connect(depth).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
        a.linearRampToValueAtTime(volume * .74, t + dur * .7);
        a.linearRampToValueAtTime(0, t + dur);
      } else {
        a.exponentialRampToValueAtTime(.0001, t + dur);
      }
      o.connect(gain).connect(bus); o.start(t); o.stop(t + dur);
    }
    let next = c.currentTime + .06, bar = 0;
    function schedule() {
      // 分頁恢復時跳過已經錯過的小節，避免一次補播。
      if (next < c.currentTime) next = c.currentTime + .06;
      if (next > c.currentTime + .6) return;
      const chord = CHORDS[HARMONY[bar]], melody = MELODY[bar];
      const pattern = bar % 2 ? [0, 2, 3, 1, 2] : [0, 1, 2, 4, 3];
      pattern.forEach((index, i) => {
        note(next + [0, .75, 1.5, 2, 3][i] * beat, chord[index], i ? 2.5 : 4, i ? .085 : .14, strings);
      });
      if (!melody.length) {
        [3, 4, 2].forEach((index, i) => note(next + (2.5 + i * .5) * beat, chord[index] + 12, 2.2, .065, strings));
      }
      let t = next;
      for (let i = 0; i < melody.length; i += 2) {
        const dur = melody[i + 1] * beat;
        if (melody[i]) note(t, melody[i], dur * .97, .082, wind);
        t += dur;
      }
      next += 4 * beat; bar = (bar + 1) % MELODY.length;
    }
    schedule();
    timer = setInterval(schedule, 150);
  }

  // 每首曲：速度（每拍秒數）、調（MIDI 根音）、每小節拍數、主奏樂器、伴奏型態
  const TRACKS = {
    title: { beat: 0.42, root: 62, seed: 11, lead: 'flute', bars: 8, drone: true, pluck: 'arp', drum: 'slow', gongEvery: 8 },
    domestic: { beat: 0.38, root: 67, seed: 23, lead: 'pluck', bars: 8, drone: true, pluck: 'none', drum: 'none', rest: 0.35 },
    battle: { beat: 0.22, root: 57, seed: 37, lead: 'flute', bars: 4, drone: true, pluck: 'ostinato', drum: 'march', gongEvery: 4 },
    event: { beat: 0.5, root: 64, seed: 41, lead: 'flute', bars: 4, drone: true, pluck: 'arp', drum: 'none', rest: 0.25 },
    tense: { beat: 0.3, root: 56, seed: 53, lead: 'pluck', bars: 4, drone: true, pluck: 'ostinato', drum: 'heart', rest: 0.2 },
  };

  function compose(tr) {
    const r = rng(tr.seed);
    const phrase = [];
    let deg = 5 + Math.floor(r() * 3);
    for (let bar = 0; bar < tr.bars; bar++) {
      let left = 4;
      while (left > 0) {
        const len = Math.min(left, [0.5, 1, 1, 1, 2, 1.5][Math.floor(r() * 6)]);
        if (r() < (tr.rest || 0.12)) phrase.push([null, len]);
        else {
          deg += [-2, -1, -1, 0, 1, 1, 2, 3][Math.floor(r() * 8)];
          deg = Math.max(2, Math.min(11, deg));
          if (left === len && bar % 2 === 1) deg = r() < 0.5 ? 5 : 8;
          phrase.push([deg, len]);
        }
        left -= len;
      }
    }
    return phrase;
  }

  function startSynth(name) {
    const tr = TRACKS[name];
    if (!tr || !ac()) return;
    clearInterval(timer);
    const phrase = compose(tr);
    const barLen = tr.beat * 4;
    let nextBar = ctx.currentTime + 0.15, barIdx = 0, noteIdx = 0, noteTime = nextBar;
    const leadVol = tr.lead === 'flute' ? 0.09 : 0.14;
    timer = setInterval(() => {
      if (!ctx) return;
      const ahead = ctx.currentTime + 0.3;
      while (nextBar < ahead) {
        const t = nextBar, b = barIdx;
        if (tr.drone && b % 2 === 0) drone(t, tr.root - 12, barLen * 2, 0.035);
        if (tr.pluck === 'arp') [0, 2, 4, 2].forEach((d, k) => pluck(t + k * tr.beat, scaleNote(tr.root - 12, d + (b % 4 === 3 ? 1 : 0)), tr.beat, 0.06));
        if (tr.pluck === 'ostinato') for (let k = 0; k < 8; k++) pluck(t + k * tr.beat / 2, scaleNote(tr.root - 12, [0, 0, 3, 0, 0, 4, 3, 1][k]), tr.beat / 2, 0.05);
        if (tr.drum === 'march') [0, 1, 2, 2.5, 3].forEach((k, i) => drum(t + k * tr.beat, i === 0 ? 0.32 : 0.18, i === 0));
        if (tr.drum === 'slow' && b % 2 === 0) drum(t, 0.18, true);
        if (tr.drum === 'heart') { drum(t, 0.2, true); drum(t + tr.beat * 0.6, 0.12, true); drum(t + tr.beat * 2, 0.2, true); drum(t + tr.beat * 2.6, 0.12, true); }
        if (tr.gongEvery && b % tr.gongEvery === 0) gong(t, 0.05);
        nextBar += barLen; barIdx++;
      }
      while (noteTime < ahead) {
        const [deg, len] = phrase[noteIdx];
        const dur = len * tr.beat;
        if (deg !== null) {
          const n = scaleNote(tr.root, deg);
          if (tr.lead === 'flute') flute(noteTime, n, dur * 0.95, leadVol);
          else pluck(noteTime, n, dur, leadVol);
        }
        noteTime += dur;
        noteIdx = (noteIdx + 1) % phrase.length;
      }
    }, 50);
  }

  // ---------- 播放與停止 ----------
  function start(name) {
    if (!TRACKS[name] || !ac()) return;
    const token = ++playToken;
    if (name === 'domestic' && landscape) {
      startLandscape();
      return;
    }
    const url = trackUrl(name);

    if (!url || bufferCache[url] === false) {
      startSynth(name);
      return;
    }

    if (bufferCache[url]) {
      touch(url);
      if (!playBuffer(bufferCache[url])) startSynth(name);
      return;
    }

    loadBuffer(url).then((buf) => {
      if (token !== playToken || !on || current !== name) return;
      if (buf && playBuffer(buf)) return;
      startSynth(name);
    });
  }

  function stop() {
    playToken++;
    clearInterval(timer); timer = null;
    const oldSrc = activeSource;
    activeSource = null;

    if (master && ctx && ctx.state !== 'closed') {
      try {
        // 淡出後換新的輸出節點，避免已排程的音符或舊曲繼續響
        const old = master, t = ctx.currentTime;
        old.gain.cancelScheduledValues(t);
        old.gain.setValueAtTime(Math.max(0.0001, old.gain.value), t);
        old.gain.linearRampToValueAtTime(0.0001, t + 0.45);
        setTimeout(() => {
          try { if (oldSrc) oldSrc.stop(); } catch (e) { /* 已停止 */ }
          try { old.disconnect(); } catch (e) { /* 已斷開 */ }
        }, 500);
        master = ctx.createGain();
        master.gain.value = targetGain();
        master.connect(ctx.destination);
      } catch (e) { /* 舊的 context 已失效，下次 ac() 會重接 */ }
    } else if (oldSrc) {
      try { oldSrc.stop(); } catch (e) { /* 已停止 */ }
    }
  }

  const isPlaying = () => !!(timer || activeSource);

  const M = {
    TRACKS: Object.keys(TRACKS),
    play(name) {
      if (current === name && isPlaying()) return;
      current = name;
      stop();
      if (on) start(name);
    },
    // 說話時壓低音樂
    duck(down) {
      ducked = !!down;
      if (master && ctx) master.gain.setTargetAtTime(targetGain(), ctx.currentTime, 0.15);
    },
    // 預先下載（不解碼）之後可能用到的曲子，例如標題畫面時先抓內政與戰鬥曲
    prefetch(names) {
      const go = () => { for (const n of names) fetchRaw(trackUrl(n)); };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 4000 });
      else setTimeout(go, 1500);
    },
    // 目前的播放方式：'file' 音檔、'synth' 內建合成器、null 沒有播放（聲音診斷與測試用）
    mode: () => (activeSource ? 'file' : timer ? 'synth' : null),
    current: () => current,
    mapTheme: () => landscape ? '江山入畫' : '原版',
    switchMapTheme() {
      landscape = !landscape;
      try { localStorage.setItem('qunxiong.mapMusic', landscape ? 'landscape' : 'original'); } catch (e) { /* 僅本次有效 */ }
      if (current === 'domestic') { stop(); if (on) start(current); }
    },
    isOn: () => on,
    toggle() {
      on = !on;
      try { localStorage.setItem('qunxiong.music', on ? '1' : '0'); } catch (e) { /* 忽略 */ }
      if (on && current) { const c = current; current = null; M.play(c); } else stop();
      return on;
    },
    // 手機瀏覽器要在使用者點擊後才能發聲
    unlock() { if (on && current && !isPlaying()) { const c = current; current = null; M.play(c); } else ac(); },
  };
  // 使用者第一次點畫面（或音訊被中斷後重建）時，開始播放目前該播的曲子
  if (TK.Audio) {
    TK.Audio.onReady(() => {
      if (on && current) {
        stop();
        const c = current; current = null; M.play(c);
      }
    });
  }
  TK.Music = M;
})(globalThis.TK = globalThis.TK || {});
