# 0004 · 模擬輸入的 JSON 檔

## 原文

使用者的要求，原文保留，作為 `0004#O2` 的出處。

```
開新的 plan：匯入匯出 json 檔。
json 中包含每一條魚的入場時間 tick、玩家的下兵行為、玩家的抽兵行為。
```

## 格式草案（v1）

作為 `0004#O3` 的出處。以目前的範例 trace 為例：

```json
{
  "version": 1,
  "fish": [
    { "id": "F1", "enterTick": 0 },
    { "id": "F2", "enterTick": 150 },
    { "id": "F3", "enterTick": 420 },
    { "id": "F4", "enterTick": 520 }
  ],
  "placeSoldier": [
    { "tick": 128, "cell": "B" },
    { "tick": 480, "cell": "B" }
  ],
  "removeSoldier": [{ "tick": 135, "cell": "B" }]
}
```

| 欄位                                          | 型別                | 限制                    |
| --------------------------------------------- | ------------------- | ----------------------- |
| `version`                                     | 整數                | 目前為 1                |
| `fish[].id`                                   | 字串                | 不可重複                |
| `fish[].enterTick`                            | 非負整數            | 踩上 C 邊緣的 tick      |
| `placeSoldier[].tick`、`removeSoldier[].tick` | 非負整數            | —                       |
| `placeSoldier[].cell`、`removeSoldier[].cell` | `"A"`、`"B"`、`"C"` | 玩家只能在 A、B、C 放兵 |

## 第一輪回答（2026-11-28）

使用者以選項回答 0004#2、0004#3，作為 `0004#O3` 的出處。

- 0004#2「匯入之後頁面要做什麼」：一併實作模擬器。
- 0004#3「同一 tick 內玩家行為與魚的先後」：魚先，玩家後。
