# 作業ログ: 共有トップの読み込みと現場時刻・日次離隔表

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-14 21:46 |
| 担当 | Codex |
| repo | ippatsu-share-pages |
| branch | cursor/forest-refresh-1214 |

## 変更ファイルと実施内容

- portal/index.html、scripts/generate_portal.py で共通配色の読み込み先に版を付け、旧版が残る端末での混在を防止。
- portal/shared-ledger/views.mjs、report-times.mjs、field-updates.css と空の portal/assets/field-times.json で、日別カードの時刻を任意表示。日付・管理番号・照合値が一致する一意の予定または確定時間だけを表示。開いたとき、再表示時、表示中は5分おきに再確認。メール取得・自動公開は行わない。
- portal/shared-ledger/ledger-view-render.mjs で、日次離隔表の数量履歴・結果・合計に表示上の差があるセルだけに色と下線を付与。指示書および印刷には適用しない。
- scripts/test_portal_refresh.py、scripts/test_report_times.mjs に読み込み先と時刻の回帰試験を追加。

## 守った制約と検査

公開用の時刻データは空。日報原本・業務値・認証設定・画面の行順・数量計算は変更しない。旧配色との混在を再現して修正を確認。PC・スマホで時刻なし、追加、訂正、重複、消去と変更セルを模擬入力で確認。既存の生成・台帳・運搬・寸法・オフライン検査を実行。

## 次に必要な作業

公開後の配信内容と表示を確認。日報の読み取りと対象ごとの反映は別途運用側で検証する。
