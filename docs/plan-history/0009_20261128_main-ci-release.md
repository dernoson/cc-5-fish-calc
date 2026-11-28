# 0009_20261128_main-ci-release

- **prev:** `0008_20261128_walk-speed-and-time-format.md`
- **author:** dernoson
- **skill:** plan-history v5
- **status:** done
- **issue:** https://github.com/dernoson/cc-5-fish-calc/issues/9

## 主題簡述

每次合入 main 之後，自動驗證並把建置出的單一 HTML 發布成一個 GitHub Release。另外補上 README.md，
說明這個專案是什麼、怎麼使用頁面、輸入檔格式與開發方式。

**本計畫的約束**

- 只用 GitHub Actions 與 GitHub 內建的 `gh`，不引入第三方發布工具。
- 不在本計畫中把任何分支合入 main；合入由使用者進行。

## 規劃描述

1. **工作流程**：`.github/workflows/ci.yml`。對 main 的 push 與指向 main 的 pull request 都執行驗證
   （安裝、ESLint、型別檢查、測試、建置）；只有 push 到 main 時，在驗證通過後建立 Release，附上
   `dist/index.html`。
2. **README.md**：專案簡介、頁面用法、JSON 輸入格式、開發指令、發布方式。
3. **本機驗證**：依工作流程的指令在本機跑一次。

## 觀察與推論

### O1 · 2026-11-28 22:43:43+08:00 — 開 plan

issue https://github.com/dernoson/cc-5-fish-calc/issues/9 配發本 plan 的號碼。

### O2 · 2026-11-28 22:44:23+08:00 — 使用者的要求與現況

使用者的原文保存在 `docs/plan-history-observation/0009-ci-release.md`。要點：合入 main 後自動驗證，
通過後 release 一版 dist；另外要有 README.md。

現況：倉庫為公開，預設分支是 main；main 停在 `33d5a28`（加入 ESLint），計畫 0001–0008 都只合入
`dev/dernoson`。本機 Node 為 v22.14.0，`packageManager` 為 `pnpm@10.7.1`。`pnpm lint` 是
`eslint . --fix`，在 CI 中會自動修正而不會失敗，所以 CI 直接執行 `eslint .`。

推論一：Release 的 tag 需要一個不重複且遞增的名字。本計畫用 `r<執行編號>`（GitHub Actions 的
`run_number`），標題附上 commit 的短 SHA。

推論二：使用者先前表示不需要格式檢查的 script，所以 CI 不執行 `prettier --check`。

推論三：工作流程只有在 main 上才會因 push 觸發，而本計畫不合入 main，所以發布的部分要等使用者
合入 main 後才會實際執行。對 main 開 pull request 時會先跑驗證，可以在合入前看到結果。

### O3 · 2026-11-28 22:46:17+08:00 — 工作流程與 README 落地

新增 `.github/workflows/ci.yml`：`verify` 工作在 push 到 main 與指向 main 的 PR 時執行（checkout、
`pnpm/action-setup`、Node 22 與 pnpm 快取、`pnpm install --frozen-lockfile`、`eslint .`、`pnpm type-check`、
`pnpm test`、`pnpm build`，上傳 `dist/index.html`）；`release` 工作只在 push 到 main 時、`verify` 通過後
執行，以 `gh release create r<run_number>` 建立 Release 並附上 `index.html`，只有這個工作有
`contents: write`。新增 `README.md`：專案簡介、頁面用法、輸入檔格式、開發指令與發布方式。

在本機依工作流程的順序執行：`pnpm install --frozen-lockfile` 完成；`pnpm exec eslint .` 無錯誤；
`pnpm type-check` 無問題；`pnpm test` 151 個測試全部通過；`pnpm build` 只產出 `dist/index.html`，
105.52 kB。

推論：工作流程檔本身尚未經 GitHub 驗證。本機沒有 YAML 解析器可檢查語法，而且依本計畫的約束不合入
main。第一次驗證會發生在使用者對 main 開 PR（只跑 `verify`）或合入 main（`verify` 加 `release`）時。

## 待辦

### 1 寫出本 plan 的待辦

- **state:** 完成

把主題拆成待辦，寫進本節，完成後把本格標為完成。

**沿革**

- H1 · 2026-11-28 落地 —— 待辦 0009#2、0009#3 寫入 → O2

### 2 CI/CD 工作流程

- **state:** 完成
- **basis:** → O2、O3

`.github/workflows/ci.yml`：push 到 main 與指向 main 的 PR 執行驗證；push 到 main 時驗證通過後以
`gh release create` 建立 `r<run_number>` 的 Release，附上 `dist/index.html`。

**沿革**

- H1 · 2026-11-28 落地 —— `.github/workflows/ci.yml`，本機依序執行通過 → O3

### 3 README.md

- **state:** 完成
- **basis:** → O2、O3

專案簡介、頁面用法、JSON 輸入格式、開發指令、發布方式。不寫入任何個人資訊。

**沿革**

- H1 · 2026-11-28 落地 —— `README.md` → O3
