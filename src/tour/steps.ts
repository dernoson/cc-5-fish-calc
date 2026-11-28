/** The guided tour: which part of the page each step frames, and what it says about it. */

export interface TourStep {
  /** The `data-tour` value of the part this step frames. */
  target: string
  title: string
  /** One short paragraph per entry. */
  body: string[]
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: 'playback',
    title: '1. 播放列',
    body: [
      '按 ▶ 從頭播放，一秒走 30 tick；再按一次暫停。',
      '旁邊的按鈕可以一次前進或後退 1 tick、回到開頭，也可以直接拖曳時間軸。',
      '快捷鍵：空白鍵播放／暫停，→ 或 D 前進 1 tick，← 或 A 後退 1 tick，R 回到開頭。',
    ],
  },
  {
    target: 'time',
    title: '2. 目前時間',
    body: ['時間寫成「秒:tick」，例如 109:15 是第 109 秒又 15 tick，也就是第 3285 tick。'],
  },
  {
    target: 'map',
    title: '3. 地圖',
    body: [
      'A、B、C 是水域，D 是陸地。魚從 C 的右邊進場，目標是 A 上方的出口；走到那裡就算失敗。',
      '格子旁的字：魚＝有魚在這格入水，兵＝玩家放的兵，占＝魚正在入水。水中的魚每 120 tick 嘗試游動一次，所在格要有魚字才能游。',
      '行走中的魚會畫出虛線路線與紅點。',
    ],
  },
  {
    target: 'fish',
    title: '4. 每條魚的狀態',
    body: [
      '列出每條魚現在在哪一格、在做什麼。「水中（52/120）」表示距離上一次嘗試已過 52 tick，數到 120 時再嘗試一次。',
    ],
  },
  {
    target: 'events',
    title: '5. 事件列表',
    body: [
      '依時間列出入水、游動、出水、放兵、抽兵、抵達出口等事件；目前時間的事件會標黃，之後的會變淡。',
      '點任一列就跳到那個時間。連續的「嘗試游動失敗」會摺疊起來，點開可以看細節。',
      '重要事件有各自的顏色：進場藍、放兵靛藍、抽兵琥珀，抵達出口是失敗，用紅色。游動成功但目的格上是兵的那一列，會標上綠色「卡魚」。',
    ],
  },
  {
    target: 'add',
    title: '6. 編輯輸入',
    body: [
      '在這裡新增魚的進場、放兵、抽兵或註解，時間可以填「秒:tick」或 tick 數。',
      '把滑鼠移到事件列表中的進場、放兵、抽兵或註解上，會出現「修改」「刪除」。每次修改都會立刻重新模擬；按 Ctrl+Z 復原、Ctrl+Y 取消復原。',
      '捕捉技巧：在魚游動到下一格的同一個 tick（事件列表上「游動成功」的那一刻），於牠要去的格子放下兵，魚到了卻放不下魚字，就會卡在那一格。',
    ],
  },
  {
    target: 'limits',
    title: '7. 限制',
    body: ['設定哪些時間不能下兵、不能抽兵。這些限制只給「自動規劃」參考，不會自動重新規劃。'],
  },
  {
    target: 'plan',
    title: '8. 自動規劃',
    body: [
      '按下後，會在限制之外自動加上最少的放兵與抽兵，讓所有魚都走不到出口，並顯示加了幾次。',
      '加上的操作會在事件列表上標示「規劃」；再按一次自動規劃會取代它們，按「刪除規劃結果」可以一次全部拿掉。',
      '修改過的規劃操作會變成你自己的操作，之後不會被取代。',
    ],
  },
  {
    target: 'io',
    title: '9. 匯入與匯出',
    body: ['把目前的輸入（魚、放兵、抽兵、註解、限制）存成 JSON，或讀入一份 JSON 重新模擬。'],
  },
]
