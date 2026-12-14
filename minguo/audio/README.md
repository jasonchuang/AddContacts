# 背景音樂素材（audio/）

本目錄的背景音樂皆取自 [PeriTune](https://peritune.com/)，授權為 **CC BY 4.0**（免費可商用，需標註出處 `Music by PeriTune`，已寫在標題畫面下方）。從原檔（壓縮包內的 `.ogg`）用 `ffmpeg` 統一音量並轉成 96kbps M4A（AAC），保留原取樣率：

```sh
ffmpeg -i PerituneMaterial_X_loop.ogg -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 96k -movflags +faststart title.m4a
```

播放方式（`js/music.js`，與三國共用）：用到才下載；標題畫面閒置時先下載內政與戰鬥曲。解碼後很佔記憶體，只保留最近兩首。單檔離線版不附音檔，改用內建合成器。

| 檔名 | 用途 | 原曲名 | 來源 |
| :--- | :--- | :--- | :--- |
| `title.m4a` | 標題畫面 | TaishoRoman_Theme (loop) | https://peritune.com/loop/PerituneMaterial_TaishoRoman_Theme_loop.zip |
| `domestic.m4a` | 內政畫面 | RetroRoman_City (loop) | https://peritune.com/loop/PerituneMaterial_RetroRoman_City_loop.zip |
| `battle.m4a` | 戰鬥畫面 | TaishoRoman_Battle (loop) | https://peritune.com/loop/PerituneMaterial_TaishoRoman_Battle_loop.zip |
| `event.m4a` | 歷史事件 | TaishoRoman_Theme2 (loop) | https://peritune.com/loop/PerituneMaterial_TaishoRoman_Theme2_loop.zip |
| `tense.m4a` | 緊張場面 | Creep (loop) | https://peritune.com/loop/PerituneMaterial_Creep_loop.zip |
