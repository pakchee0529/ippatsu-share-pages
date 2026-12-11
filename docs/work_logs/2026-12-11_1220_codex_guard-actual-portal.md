# 作業ログ: ポータル台帳のガードマン実績入力

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-11 12:20 |
| 担当 | Codex |
| repo | ippatsu-share-pages |
| branch | cursor/futaku-interim-submission |

## 変更ファイル

- `portal/shared-ledger/input.html`
- `portal/shared-ledger/input.mjs`
- `portal/shared-ledger/guard-actual.mjs`
- `portal/shared-ledger/input-bootstrap.mjs`
- `portal/shared-ledger/sw.js`

## 実施内容

通常の台帳入力に施工日単位のガードマン実績欄を追加した。空欄は未確認、0は実績なしとして保存する。同日別径間から同じ実績を更新する場合は初回の計上先を維持する。保存版の競合を検出し、入力値を保持しながら保存済みの値を再確認できるようにした。

## 確認

ローカル Edge で、API を合成応答に差し替えて検証した。初期空欄、0の保存、競合時の入力保持と再確認、同日別径間からの計上先維持、空欄への更新、既存台帳保存ボタンの有効状態を確認した。PCと幅390pxで実画面を確認した。ライブ API と公開先での確認は未実施。
