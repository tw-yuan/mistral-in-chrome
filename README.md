# Mistral in Chrome

An AI agent living in your browser's side panel — an open-source take on "Claude in Chrome", powered by the Mistral API. Works in Chrome and Brave (any Chromium browser with extension side-panel support).

## Features

- **Side panel chat** — click the toolbar icon to open; the panel stays visible while you browse.
- **Read pages** — extracts visible text, forms, and numbered interactive elements (`ref`s) from any tab.
- **Screenshots + vision** — captures the active tab and analyzes it with a Pixtral model.
- **Act on pages** — click, type, fill and submit forms, scroll, navigate.
- **Multi-tab management** — list, open, switch, and close tabs.
- **Tab groups** — create groups, add tabs, and read every tab in a group (e.g. "read only the tabs in the research group").
- **Approval flow** — by default every action is shown for your approval before it runs; enable "Auto-approve" to let it work continuously.
- **Safety rules** — never types passwords or payment details, never bypasses CAPTCHAs, treats page content as data (prompt-injection resistance), pauses before risky submissions.

## Install (developer mode)

1. Clone or download this repo.
2. Get a Mistral API key at [console.mistral.ai](https://console.mistral.ai/).
3. Open `chrome://extensions` (or `brave://extensions` in Brave).
4. Enable **Developer mode**, click **Load unpacked**, and select this folder.
5. Click the extension's toolbar icon to open the side panel, click ⚙, paste your API key, and pick a model.

For screenshot understanding, choose the **Pixtral** model in settings.

## How it works

- `sidepanel.js` — chat UI + agent loop. Sends the conversation to the Mistral Chat Completions API with a tool schema, executes returned tool calls, and loops until the task is done (max 25 steps).
- `content.js` — injected into tabs on demand. Builds a page snapshot (text, forms, interactive elements with stable refs) and performs click/type/scroll actions by ref.
- `background.js` — opens the side panel on toolbar click.
- Tools: `read_page`, `screenshot`, `click`, `type_text`, `scroll`, `navigate`, `list_tabs`, `open_tab`, `switch_tab`, `close_tab`, `add_to_group`, `read_group`.

## Usage examples

- 「幫我總結這個頁面」 / "Summarize this page"
- 「比較我這個 group 裡三個定價頁，整理成表格」 / "Compare the three pricing pages in my tab group in a table"
- 「在這個搜尋框輸入 X 然後搜尋」 / "Type X in the search box and search"

## Privacy

Your API key is stored locally via `chrome.storage` and sent only to `api.mistral.ai`. Page content is sent to Mistral only when you ask the agent to read or act on that page. Use auto-approve carefully on sensitive sites.

## Status

Early prototype (v0.1.0). Not affiliated with Mistral AI or Anthropic.
