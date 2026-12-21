# ComfyUI Custom Subgraph & Node Tooltips (Nodes 2.0 & Legacy Canvas Supported)

ComfyUIのサブグラフや各種ノードの入力スロット・出力スロット・ウィジェットに、独自のツールチップ（ホバーメモ）を追加・編集できるフロントエンド拡張機能です。**Nodes 2.0 UI と従来の LiteGraph Canvas UI（Nodes 2.0 オフ）の両方に対応**しています。

A frontend extension for ComfyUI that allows you to add, edit, and display custom hover tooltips (memos) for input slots, output slots, and widgets on Subgraphs and regular nodes. **Fully compatible with both Nodes 2.0 UI and the legacy LiteGraph Canvas UI (Nodes 2.0 off).**

---

## 🇯🇵 日本語ガイド

### 主な特徴
* **両方のUIモードに対応:** Nodes 2.0（オン）のDOMベースUIだけでなく、従来のCanvasベースUI（Nodes 2.0 オフ）でも入力ピン・出力ピン・ウィジェットのホバー表示に対応しています。
* **サブグラフ＆通常ノード対応:** サブグラフ（Blueprint）のフロントUIはもちろん、標準ノードやカスタムノードにも個別にメモを登録できます。
* **日英自動切り替え（i18n）:** ComfyUI 本体の言語設定（日本語 / 英語）に合わせてメニューや編集画面の表記が自動で切り替わります。
* **バックアップ＆共有機能:** JSON形式でのエクスポート／インポートに対応しています。

### インストール方法
1. `ComfyUI/custom_nodes/` フォルダ内に任意のフォルダ（例: `ComfyUI-Custom-Tooltips`）を作成します。
2. 以下のフォルダ構成になるようにファイルを配置します。
   ```text
   ComfyUI/custom_nodes/ComfyUI-Custom-Tooltips/
   ├── __init__.py
   ├── README.md
   └── web/
       └── tooltip_ext.js
   ```
   *(※ `ComfyUI/web/extensions/任意のフォルダ/tooltip_ext.js` に単体で配置しても動作します)*
3. ComfyUI を再起動（またはブラウザをスーパーリロード `Ctrl + Shift + R`）します。

### 基本的な使い方
1. メモを付けたいノード（またはサブグラフ）を右クリックし、**「📝 ツールチップ(メモ)を編集...」** を選択します。
2. 入力スロット・ウィジェット・出力スロットの各欄に説明文を入力し、**「保存して適用」** をクリックします。
3. ノード上の各項目（入力ピン・出力ピン・パラメータ欄）にマウスカーソルを合わせると、登録したメモが表示されます。

### エクスポートした JSON ファイルの扱い方（バックアップ・共有）
編集画面左下の **「📤 エクスポート」** ボタンを押すと、これまでに登録したすべてのノードのメモが `comfyui_custom_tooltips.json` としてダウンロードされます。

* **データの保存場所:** メモはブラウザの `localStorage` と、ワークフロー内の `node.properties` に保存されます。ブラウザのキャッシュ削除などで消えるのを防ぐため、定期的にエクスポートしてバックアップを取ることをおすすめします。
* **他人の環境・別PCへの共有:**
  1. 配布したい相手（または別PC）の環境にこの拡張機能を導入します。
  2. 任意のノードを右クリックして編集画面を開き、左下の **「📥 インポート」** ボタンから `comfyui_custom_tooltips.json` を読み込みます。
  3. インポートを実行すると、**既存のメモに新しいデータが統合（マージ）** されます（同じノード名のメモがある場合はインポートしたファイルの内容で上書きされます）。
* **ワークフロー（.json）ごとの配布:** メモを保存した状態でワークフロー自体を保存すれば、そのワークフローJSONの中にメモ情報が埋め込まれるため、個別のインポート作業なしでも相手がこの拡張機能を入れていればそのまま表示されます。

---

## 🇺🇸 English Guide

### Features
* **Dual UI Mode Support:** Works seamlessly in both **Nodes 2.0 (DOM-based)** and **Legacy LiteGraph Canvas (Nodes 2.0 off)** across input slots, output slots, and widgets.
* **Subgraphs & Regular Nodes:** Add custom hover notes to Subgraph front-facing interfaces as well as standard and custom nodes.
* **Auto Language Switching (i18n):** Automatically switches the extension UI between English and Japanese based on your ComfyUI locale setting.
* **Backup & Sharing:** Built-in JSON export and import functionality.

### Installation
1. Create a folder (e.g., `ComfyUI-Custom-Tooltips`) inside `ComfyUI/custom_nodes/`.
2. Place the files according to the following directory structure:
   ```text
   ComfyUI/custom_nodes/ComfyUI-Custom-Tooltips/
   ├── __init__.py
   ├── README.md
   └── web/
       └── tooltip_ext.js
   ```
   *(Alternatively, you can simply place `tooltip_ext.js` inside `ComfyUI/web/extensions/<your_folder>/`)*
3. Restart ComfyUI or perform a hard refresh (`Ctrl + Shift + R`) in your browser.

### Basic Usage
1. Right-click on any Subgraph or node and select **"📝 Edit Tooltips (Memo)..."**.
2. Enter your notes for input slots, widgets, or output slots, then click **"Save & Apply"**.
3. Hover your mouse cursor over any slot pin or widget on the node to view your custom tooltip.

### Handling Exported JSON Files (Backup & Sharing)
Clicking **"📤 Export JSON"** at the bottom-left of the editor downloads all your saved tooltips as `comfyui_custom_tooltips.json`.

* **Where data is stored:** Tooltips are saved in your browser's `localStorage` as well as inside the workflow's `node.properties`. Exporting a JSON file is recommended as a backup in case your browser cache/storage is cleared.
* **Sharing with others / Moving to another PC:**
  1. Ensure this extension is installed in the target ComfyUI environment.
  2. Open the tooltip editor on any node, click **"📥 Import JSON"**, and select `comfyui_custom_tooltips.json`.
  3. Importing **merges** the loaded tooltips with existing ones (matching node names will be updated with the imported definitions).
* **Sharing via Workflow (.json):** When you save a ComfyUI workflow after editing tooltips, the memos are embedded directly into that workflow file. Anyone with this extension installed will see your tooltips immediately upon loading the workflow, without needing to import the JSON separately.
