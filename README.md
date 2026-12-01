# 魚行 race condition 模擬

以一款遊戲中偶發的 race condition 為例，用來理解與教學 race condition 的模擬與重播頁面。
敵人是「魚」，在一張 2×2 的地圖上入水、游動、出水、行走；玩家的「兵」字若剛好落在魚游動判定與
放下魚字之間的那 1 tick，魚就會留在一個沒有魚字的格子裡，從此卡住，並連帶影響之後的魚。

本專案為非商業用途。

## 使用

1. 從 [Releases](../../releases) 下載最新版的 `index.html`。
2. 直接用瀏覽器開啟，不需要伺服器或網路連線。

頁面預設載入一組五條魚的輸入，可以：

- **播放**：逐 tick 播放（每秒 30 tick），可暫停、前後推移 1 tick、拖曳時間軸或重設。
- **看地圖**：A、B、C 為水域，D 為陸地；格子旁標出目前的字（魚、兵、占），行走中的魚會畫出路線
  與目前位置。取消勾選「Y 已封」可以檢視 Y 沒有兵時的情形（A 中的魚會優先游向 Y，游到就算抵達）；
  這個開關只在頁面上，不存進 JSON，自動規劃一律以 Y 封住計算。
- **看事件**：右側列出入水、游動、出水、放兵、抽兵、抵達目的地、註解等事件；點選事件跳到該時間。
  時間以「秒:tick」表示，例如 `109:14` 是第 3285 tick。換算照遊戲的計時：第 10 秒有 31 tick，其餘每秒 30 tick。
- **編輯輸入**：在事件列表上修改、刪除、新增魚的進場、放兵、抽兵與註解，修改後立即重新模擬。
- **匯入／匯出**：把目前的輸入存成 JSON 檔，或讀入一份 JSON 檔重新模擬。

## 輸入檔格式

```json
{
  "version": 1,
  "fish": [{ "id": "F1", "enterTick": 3285 }],
  "placeSoldier": [{ "tick": 4000, "cell": "B" }],
  "removeSoldier": [{ "tick": 4010, "cell": "B" }],
  "notes": [{ "tick": 4000, "text": "說明文字" }]
}
```

| 欄位                                | 說明                                          |
| ----------------------------------- | --------------------------------------------- |
| `fish[].enterTick`                  | 魚踩上 C 格邊緣、判定是否入水的 tick          |
| `placeSoldier[]`、`removeSoldier[]` | 玩家下兵、抽兵的 tick 與格子（`A`、`B`、`C`） |
| `notes[]`                           | 註解，只顯示在事件列表，不影響模擬；可省略    |

所有時間都是整數 tick（大致 1 秒 = 30 tick；遊戲的第 10 秒是 31 tick）。

魚入水後每 120 tick 嘗試游動一次，但每次入水後的第 3 次嘗試間隔 121 tick（即入水完成後 120、240、361 tick，之後每 120 tick）。魚出水時原格的魚字立刻消失，但魚要在 D 的中央停 20 tick 才開始行走。這些與上面的長秒都是實測得到的遊戲行為。

## 開發

需要 Node.js 22 與 pnpm。

```sh
pnpm install
pnpm dev          # 開發伺服器
pnpm test         # 測試
pnpm lint         # ESLint（會自動修正）
pnpm format       # Prettier
pnpm type-check   # 型別檢查
pnpm build        # 建置成單一檔案 dist/index.html
```

技術：Vue 3、TypeScript、Vite（以 `vite-plugin-singlefile` 把 CSS 與 JS 內嵌成單一 HTML）、
Tailwind CSS、Vitest。

## 發布

每次合入 `main`，GitHub Actions 會執行 ESLint、型別檢查、測試與建置；全部通過後建立一個 Release
（tag 為 `r<執行編號>`），附上建置出的 `index.html`。指向 `main` 的 pull request 只執行驗證，不發布。
