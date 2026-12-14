# 背景音樂素材（audio/）

本目錄的背景音樂皆取自 [PeriTune](https://peritune.com/)，授權為 **CC BY 4.0**（免費可商用，需標註出處 `Music by PeriTune`），從原檔（壓縮包內音質最好的 `.ogg`）用 `ffmpeg` 統一音量並轉成 96kbps M4A（AAC），**保留原取樣率**（44.1／48 kHz；不要升到 96 kHz，同樣位元率音質反而變差）：

```sh
ffmpeg -i PerituneMaterial_Wuxia3_loop.ogg -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 96k -movflags +faststart title.m4a
```

播放方式（`js/music.js`）：用到才下載；標題畫面閒置時先下載內政與戰鬥曲（只下載不解碼）。解碼後每首約 25～55 MB，所以只保留最近兩首，其他換回來時再從已下載的壓縮檔重新解碼。

| 檔名 | 用途 | 原曲名 | 來源 |
| :--- | :--- | :--- | :--- |
| `title.m4a` | 標題畫面 | Wuxia3 (loop) | https://peritune.com/loop/PerituneMaterial_Wuxia3_loop.zip |
| `domestic.m4a` | 內政畫面 | Taohua (loop) | https://peritune.com/loop/PerituneMaterial_Taohua_loop.zip |
| `battle.m4a` | 戰鬥畫面 | EpicBattle_J (loop) | https://peritune.com/loop/PerituneMaterial_EpicBattle_J_loop.zip |
| `event.m4a` | 歷史事件 | Shenxian (loop) | https://peritune.com/loop/PerituneMaterial_Shenxian_loop.zip |
| `tense.m4a` | 緊張場面（火攻、夜襲等） | Creep (loop) | https://peritune.com/loop/PerituneMaterial_Creep_loop.zip |
