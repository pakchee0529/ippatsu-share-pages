# 離隔表の柴面積の減少表示

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-22 18:11 |
| 担当 | Codex |
| repo | ippatsu-share-pages |
| branch | cursor/bush-reduction-261222 |

## 変更ファイル

- portal/shared-ledger/ledger-view-model.mjs
- portal/shared-ledger/ledger-view-render.mjs
- portal/shared-ledger/read-model.mjs
- portal/shared-ledger/sw.js
- portal/shared-ledger/views.mjs
- scripts/apply_saved_ledger_views.py
- scripts/test_ledger_screen_versions.py
- scripts/test_sb_additional_dimensions.mjs
- scripts/test_sb_reductions.mjs

## 実施内容

柴を「無し」にしたときの内部のゼロ訂正を施工変更として扱い、実測で面積が減ったときも有効元数と保存後の面積を1件表示する。元数の修正や純追加と区別し、直接変更との重複を防ぐ。

日次の変更行をまとめても柴の区分を明示する。表示用モジュールの版とオフライン用参照を同期。Node 18件、Python 3件、Chrome 375px・1366pxで8条件を確認。

## 守った制約

数量計算、写真、保存済み台帳や過去の固定帳票は変更しない。試験データの本番保存は行わない。
