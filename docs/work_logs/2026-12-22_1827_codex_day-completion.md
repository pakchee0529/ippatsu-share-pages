# 日別の全件完了

2026-12-22 18:27　Codex　ippatsu-share-pages　cursor/day-completion-261222

## 変更ファイルと実施内容

- portal/shared-ledger の views.mjs から日別だけ day-completion.mjs と day-completion.css を使用。通常とテーマ付きでボタンを共用。
- ledger-view-render.mjs の明細描画を再利用。保存版・下書き・対象の照合、未完了理由、暗証番号、確認後の送信、受付照会を分離。受付番号を送信前に専用 IndexedDB に保存。
- scripts/apply_saved_ledger_views.py と test_ledger_screen_versions.py にモジュールとスタイルの版検査を追加。

## 検査と制約

ローカル Chrome 320、375、1366px。合成台帳と隔離した HTTP ハンドラで全完了と混在、入力不備、台帳更新、別タブ、失応答後の再照会、登録と公開終了の区別を検証。生成・テーマ6試験。既存11日分の再生成は従来版と一致。既存の実費区分を失う可能性があるため、機能配布のために過去のページを再生成しない。

## 次の手順

サーバー側の同名ブランチが先。実データ送信、公開、生成物の更新は実施していない。
