# 🏁 LIVE RACE

レースで決める、白熱のオンライン抽選ツール。
Zoomなどの定例会議・ウェビナーで主催者が画面共有しながら使う想定です。

**公開URL**: <a href="https://kk-vc.github.io/live-race/" target="_blank" rel="noopener noreferrer">https://kk-vc.github.io/live-race/</a>

## 使い方

1. 参加者名を1行1名で入力(スプレッドシートからの貼り付けOK)
2. レース時間を選んで「レース開始!」
3. Zoomの「画面の共有」で共有。**「音声を共有」にチェック**を入れるとBGMも参加者に届きます
4. レース1着が当選者。景品が複数あるときは「当選者を除いて再レース」

入力した名前は外部に送信されません(ブラウザ内で完結)。

## 抽選の公平性について

当選者はレース開始時に `crypto.getRandomValues`(暗号論的乱数)で確定します。
全員の当選確率は完全に均等です。レース中の順位の入れ替わりや接戦は、
確定済みの結果から逆算して生成される「演出」であり、結果には影響しません。

## レース内容

🏇 競馬専用です。閉じたオーバルコース(斜め俯瞰)を、直線→カーブ→直線→カーブ→直線と走ってゴールします。
カメラは常に先頭を追いかけます。

- **最大100名**まで(人数が増えるほどキャラクターが小型化)
- レース時間は「一瞬(15秒)〜長い(60秒)」の4段階(初期値は30秒)
- ゴール前は必ずデッドヒート(上位3頭が横並びで先頭が入れ替わり、最後は写真判定)。これも演出で、当選者は開始時に確定済みです
- **💬 実況字幕**(初期ON): 画面下の実況テロップの表示/非表示を切り替え
- **🎙️ AI実況ボイス**(任意ON): ブラウザ内蔵の音声合成(Web Speech API)で実況テロップと当選発表を読み上げ。無料・外部送信なし。声質は端末/ブラウザに依存(macやEdgeは比較的自然)

## BGM

効果音はWeb Audio APIで合成しているため音源ファイル不要です。
BGMは `public/bgm/keiba.mp3` を置くとそれが再生され、
無ければチップチューン風の自動生成BGMにフォールバックします。
音源を同梱する場合は利用規約を確認し、CREDITS.md に出典を記録してください。

## 開発

```bash
npm install
npm run dev      # 開発サーバー (http://localhost:5173/live-race/)
npm run build    # 型チェック + ビルド
node e2e/smoke.mjs      # 通し動作確認(要: dev起動中 + Google Chrome)
node e2e/crowd100.mjs   # 100名ケースの確認
```

mainブランチへのpushでGitHub Actionsが自動的にGitHub Pagesへデプロイします
(リポジトリ設定 → Pages → Source を「GitHub Actions」にしておくこと)。

設計・要件の詳細は <a href="REQUIREMENTS.md" target="_blank" rel="noopener noreferrer">REQUIREMENTS.md</a> を参照。
