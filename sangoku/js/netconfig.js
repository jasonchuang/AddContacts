'use strict';
// ---------- 連線設定（Firebase） ----------
// 設為 null 時使用「本機測試模式」：資料只存在這個瀏覽器，開兩個分頁、用不同名字登入就能測試多人房間。
// 要上線時：
//   1. 到 Firebase 主控台建立專案，啟用 Authentication（Google 與「匿名」）與 Realtime Database。
//   2. 在「專案設定 → 一般 → 你的應用程式」新增網頁應用程式，把 firebaseConfig 的內容貼到下面。
//   3. 把 sangoku/firebase/database.rules.json 的內容貼到 Realtime Database 的「規則」。
//   4. Authentication → 設定 → 已授權網域，加入 jasonchuang.github.io。
// 這些值不是密碼（本來就會公開在網頁上），資料安全靠資料庫規則。
(function (TK) {
  TK.NET_CONFIG = {
    apiKey: 'AIzaSyBD750HrW_WsQeGwz33ZhBXWqz21HPp9ds',
    authDomain: 'sangoku-online.firebaseapp.com',
    databaseURL: 'https://sangoku-online-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'sangoku-online',
    storageBucket: 'sangoku-online.firebasestorage.app',
    messagingSenderId: '516136224014',
    appId: '1:516136224014:web:3aff7da3c5349e0c5b435f',
  };
  // 例：
  // TK.NET_CONFIG = {
  //   apiKey: 'AIza…', authDomain: 'xxx.firebaseapp.com', databaseURL: 'https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app',
  //   projectId: 'xxx', appId: '1:…',
  // };
})(globalThis.TK = globalThis.TK || {});
