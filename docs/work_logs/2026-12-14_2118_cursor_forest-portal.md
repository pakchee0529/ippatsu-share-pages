# 作業ログ: 共有ポータル「森の当番」と日別の入口

| 項目 | 値 |
|------|----|
| 日時 | 2026-12-14 21:18 |
| 担当 | Codex |
| repo | ippatsu-share-pages |
| branch | cursor/forest-portal-1214 |

## 変更ファイル

- portal/assets/forest/ の共通画面スタイル、イラスト、見出し用フォントとライセンス
- portal/assets/field-shortcuts.{js,css}、portal/assets/portal-palette.css、portal/ojt/style.css
- portal/index.html、portal/shared-ledger/ledger-view-render.mjs、portal/shared-ledger/sw.js
- scripts/generate_portal.py、scripts/apply_saved_ledger_views.py、scripts/test_portal_refresh.py

## 実施内容

日付、地域、件数、リンク先を既存のカードから読み、予定と日別一覧を表示する。トップの再生成案内を削除した。日次離隔表では台帳入力への直通ボタンを外し、共有カードと指示書からの台帳入力を維持した。
同じ日の再生成では管理番号で既存の案件照合値を引き継ぐ。日や番号が変わった場合は転用しない。

## 守った制約と検証

- 業務データ、API、認証、印刷用の帳票、既存の生成範囲とバージョン検査を維持。
- 隔離コピーで両生成経路のトップ・共有・日次離隔表・指示書、処理順、数量、地図、照合値、リンクを確認。
- Edge で画面幅、メニュー、検索と戻る操作、地図、カレンダー、日次から指示書と入力画面への移動を確認。台帳保存と再読込は模擬応答で検査。
- 回帰試験は test_portal_refresh.py と test_ledger_screen_versions.py、既存の台帳・画面・オフライン用スクリプトで実施。

## 次に必要な作業

マージ後に配信ファイルを照合し、生成側の参照先を確認する。
