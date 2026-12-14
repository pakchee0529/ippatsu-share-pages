# いっぱつちゃんの会話・砂場・API使用率

|項目|内容|
|---|---|
|日時|2026-12-14 22:09 JST|
|担当|Codex|
|リポジトリ|ippatsu-share-pages|
|ブランチ|cursor/assistant-sandbox-261214|

### 変更ファイル

- `portal/assistant/chat.mjs`
- `portal/assistant/credit-meter.css`
- `portal/assistant/credit-meter.mjs`
- `portal/assistant/draft-route.mjs`
- `portal/assistant/index.html`
- `portal/assistant/sandbox-tools.mjs`
- `scripts/test_assistant_astra.mjs`

### 変更点

- アシスタントの利用率はタップで内訳を開く。取得失敗・期限切れ・古い値と使用量ゼロを区別し、狭い端末ではヘッダーの表示を調整。
- 現調リスト作成とリスト内の追記で径間名・管理番号の照合を共用。別の道具の依頼に直前の現調用資料を流用せず、部分編集、検査と一つ前への復帰を維持。
- 画面資材の参照を更新。共有トップ、個別の日次ページ、帳票、生成スクリプトは対象外。

### 検査と範囲

- `node --test scripts/test_assistant_astra.mjs scripts/test_survey_child_management_pair.mjs` 5件合格。
- ローカル画面と模擬APIで320px・360pxの使用率表示、内訳、現調の番号表示、別の道具の下書き、見出し変更と復帰を確認。部品のCSSはHallmarkの静的検査に合格。画面全体の既存スタイルは変更していない。
- 本番配信と実際の費用集計の接続確認は別工程。業務データの登録や砂場ページの掲載は行っていない。
