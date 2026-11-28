# 0014_20261129_shortcuts-undo

- **prev:** `0013_20261129_planned-marks.md`
- **author:** dernoson
- **skill:** plan-history v5
- **status:** done
- **issue:** https://github.com/dernoson/cc-5-fish-calc/issues/14

## 主題簡述

加上快捷鍵：空白鍵播放／暫停，右方向鍵或 W 下一 tick，左方向鍵或 A 上一 tick，Ctrl+Z 復原，Ctrl+Y 取消復原。
可復原的是事件列表的新增、刪除、修改，以及限制的新增、刪除。另外讓所有可點的按鈕顯示手指游標，不能按的
顯示禁止游標。

**本計畫的約束**

- 焦點在輸入框、下拉選單時，快捷鍵不作用，讓輸入照常進行（包含輸入框內原生的 Ctrl+Z）。
- 使用教學開啟時，播放與逐 tick 的快捷鍵不作用，避免與教學的方向鍵衝突。

## 規劃描述

1. **歷史紀錄**：`src/scenario/history.ts` 的 `History`（過去、現在、未來三段）：`commit` 記下一步並清空未來，
   `undo`、`redo` 移動，`reset` 換掉現在並清空前後。
2. **哪些操作記錄**：事件列表與限制的編輯用 `commit`；自動規劃、刪除規劃結果、匯入不在可復原清單內，用
   `reset`，所以復原不會跨過它們。
3. **快捷鍵**：播放與逐 tick 由 `TraceViewer` 處理（`PlaybackControls` 公開播放切換）；復原與取消復原由 `App`
   處理。Ctrl 與 Mac 的 Cmd 都接受。
4. **游標**：全域樣式讓未停用的按鈕、下拉選單、滑桿顯示手指游標，停用的顯示禁止游標。
5. 開發依 `test-driven-development`：介面 → 測試 → 實作。

## 觀察與推論

### O1 · 2026-11-29 01:11:44+08:00 — 開 plan

issue https://github.com/dernoson/cc-5-fish-calc/issues/14 配發本 plan 的號碼。

### O2 · 2026-11-29 01:12:10+08:00 — 使用者的要求

使用者的原文保存在 `docs/plan-history-observation/0014-shortcuts-undo.md`。

推論一：使用者指定「W：下一 tick、A：上一 tick」。依原文實作；若原意是 WASD 慣例的 D，再調整。

推論二：使用者列出的可復原操作不含自動規劃、刪除規劃結果與匯入。若讓復原跨過這些操作，復原一次可能
默默撤掉整份規劃，所以這些操作會清空歷史。

推論三：Tailwind v4 的基礎樣式把按鈕游標設為預設箭頭，所以需要全域樣式補上手指與禁止游標。

### O3 · 2026-11-29 01:15:04+08:00 — 快捷鍵、復原與游標落地

新增 `src/scenario/history.ts` 的 `History` 與 `src/trace/keys.ts` 的 `isTyping`。`App` 以 `edit` 記錄事件列表與限制的
編輯，以 `replace` 處理自動規劃、刪除規劃結果、匯入（清空歷史）；Ctrl／Cmd+Z、Ctrl／Cmd+Y 在教學開啟或焦點
在輸入框時不作用。`TraceViewer` 處理空白鍵、→／W、←／A（`PlaybackControls` 公開 `togglePlay`），焦點在按鈕上
按空白鍵時先讓按鈕失焦，避免同時觸發按鈕；`keyboard` 屬性在教學開啟時關閉。`style.css` 補上游標規則；使用
教學第 1、6 步加上快捷鍵說明。`pnpm test` 27 個測試檔、216 個測試全部通過；`pnpm lint`、`pnpm type-check` 無
問題；`pnpm build` 產出單一 `dist/index.html`，134.18 kB。以 `file://` 開啟：可用的按鈕、下拉選單、滑桿為
`pointer`，停用的「刪除規劃結果」「上一 tick」「新增限制」為 `not-allowed`；按 →、W、A 後時間為 109:16；空白鍵
切換播放與暫停；刪除一條限制後 Ctrl+Z 恢復、Ctrl+Y 再刪除。

### O4 · 2026-11-29 01:17:02+08:00 — 下一 tick 改為 D，加上 R 重設

- **更正:** O2

使用者的原文保存在觀察檔的「第一輪回饋」。下一 tick 的快捷鍵應為 D 而不是 W（O2 推論一記下的原文是誤植）；
重設鈕的快捷鍵為 R；使用教學要一併更新。

### O5 · 2026-11-29 01:18:33+08:00 — D 與 R 落地

`TraceViewer` 的下一 tick 改為 → 或 D（W 不再作用），新增 R 呼叫 `PlaybackControls` 公開的 `reset`；使用教學第 1 步
改為「→ 或 D 前進 1 tick，← 或 A 後退 1 tick，R 回到開頭」。`pnpm test` 27 個測試檔、218 個測試全部通過；
`pnpm lint`、`pnpm type-check` 無問題；`pnpm build` 產出單一 `dist/index.html`，134.25 kB。以 `file://` 開啟按 D、D、W
後為 109:17，再按 R 回到 109:15；教學第 1 步顯示新的快捷鍵說明。

## 待辦

### 1 寫出本 plan 的待辦

- **state:** 完成

把主題拆成待辦，寫進本節，完成後把本格標為完成。

**沿革**

- H1 · 2026-11-29 落地 —— 待辦 0014#2 至 0014#4 寫入 → O2

### 2 復原與取消復原

- **state:** 完成
- **basis:** → O3、O4

`History`；事件列表與限制的編輯可復原，自動規劃、刪除規劃結果、匯入清空歷史；Ctrl+Z、Ctrl+Y（含 Cmd）。

**沿革**

- H1 · 2026-11-29 落地 —— `History`，可復原與清空歷史的操作分開，Ctrl／Cmd+Z、Y → O3

### 3 播放與逐 tick 快捷鍵

- **state:** 完成
- **basis:** → O3、O4

空白鍵播放／暫停，右方向鍵或 D 下一 tick，左方向鍵或 A 上一 tick，R 重設；焦點在輸入框、下拉選單或教學開啟時不作用。

**沿革**

- H1 · 2026-11-29 落地 —— 空白鍵、→／W、←／A，輸入框與教學開啟時不作用 → O3
- H2 · 2026-11-29 修正 —— 下一 tick 由 W 改為 D（使用者更正）→ O4

### 4 按鈕游標

- **state:** 完成
- **basis:** → O3、O4

未停用的按鈕、下拉選單、滑桿顯示手指游標，停用的顯示禁止游標。

**沿革**

- H1 · 2026-11-29 落地 —— 全域游標樣式 → O3

### 5 D 下一 tick、R 重設

- **state:** 完成
- **basis:** → O4、O5

下一 tick 的快捷鍵由 W 改為 D；R 重設（停止播放並回到第一個 tick）；使用教學第 1 步的快捷鍵說明同步更新。

**沿革**

- H1 · 2026-11-29 落地 —— W 改 D、加上 R、教學更新 → O5
