# 共有トップの直近2施工日の配車表示

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-22 08:37 |
| 担当 | codex |
| repo | ippatsu-share-pages |
| branch | cursor/fleet-two-261222 |

## 変更ファイル

portal/assets/field-shortcuts.js、portal/assets/today-fleet.mjs、scripts/portal_appearance.py、scripts/test_portal_appearance.py、scripts/today-fleet.test.mjs。生成物 portal/index.html は別コミット。

## 実施内容

ログイン状態に依存する配車取得を専用の公開読取りに切替。日付と共有先が一致する2日だけに右揃えで表示。TOPの読込版だけ変更。既存の共有先とほかの日付を維持。Node試験2件、Python試験5件、隔離Chromeで12テーマと5幅、日付切替、未登録、障害時、再読込を確認。

## 守った制約

乗員、欠勤、履歴、自由記入欄は公開応答に含めない。既存アシスタント、認証、DB、配車原票、日別予定は変更しない。

## 次に必要な作業

公開承認後、読取関数の応答を確認してからTOPを反映し、未ログイン端末で再検査する。
