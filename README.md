# GoBot VS Code Extension

Generic, reusable VS Code extension for chatting with any GoBot instance.

## Features

- 💬 Chat with your GoBot AI assistant directly from VS Code
- 🔗 Send code context with a right-click
- 📝 Markdown rendering in chat messages
- 💾 Message history preserved across sessions
- 🔌 Works with local or remote (VPS) GoBot instances

## Installation

```bash
npm install
npm run compile
code --install-extension gobot-vscode-0.1.0.vsix
```

Or build and install:

```bash
npm install
npm run compile
vsce package
code --install-extension gobot-vscode-0.1.0.vsix
```

## Configuration

Open VS Code Settings and configure:

- **gobot.botName** (default: `GoBot`) — Display name shown in UI messages
- **gobot.botUrl** (default: `http://localhost:3001`) — URL of your GoBot instance
- **gobot.gatewaySecret** (default: empty) — Optional Bearer token for VPS deployments

Example `.vscode/settings.json`:

```json
{
  "gobot.botName": "MyBot",
  "gobot.botUrl": "http://localhost:3001",
  "gobot.gatewaySecret": ""
}
```

## Usage

### Chat View

Open the GoBot chat panel from the sidebar activity bar. Type a message and press Enter or click Send.

### Send Selection

Right-click on selected code → **Ask GoBot about this**. The selection will be attached as context.

### Commands

- **GoBot: Open Chat** — Focus the chat panel
- **GoBot: Send Selection** — Attach code context (triggered via right-click)

## How It Works

1. You send a message in the VS Code panel
2. The extension POSTs to `/chat` endpoint on your GoBot instance
3. GoBot processes the request and returns a reply
4. Messages are rendered with Markdown support
5. Chat history is preserved in VS Code state

## Customization

### Change Bot Name

Edit `gobot.botName` in settings to change how the bot refers to itself:

- UI placeholder text: "Ask {botName} anything..."
- Loading state: "Thinking..."
- Error message: "{botName} is offline..."

### Custom Icon

Replace `media/gobot-icon.svg` with your own SVG icon. The icon must be an SVG (no raster images).

### Styling

Edit `media/style.css` to customize colors and layout. All colors use VS Code theme variables for automatic dark/light mode support.

## API Contract

The extension calls your GoBot's `/chat` endpoint with:

```json
{
  "message": "user message",
  "context": {
    "filename": "app.ts",
    "language": "typescript",
    "selection": "selected code",
    "workspaceName": "my-project"
  },
  "chatId": "vscode-gobot-my-project"
}
```

Expected response:

```json
{
  "reply": "assistant response"
}
```

Or on error:

```json
{
  "error": "error message"
}
```

## Development

### Build

```bash
npm run compile
```

### Watch Mode

```bash
npm run watch
```

### Testing Locally

1. Open this folder in VS Code
2. Press `F5` to launch a development instance
3. The extension loads in a new VS Code window

## Troubleshooting

### "GoBot is offline" error

- Verify your GoBot is running at the configured `botUrl`
- Check that the `/chat` endpoint is accessible
- For VPS: ensure `gatewaySecret` is set correctly if required

### Messages not sending

- Check VS Code output: **View → Output → Extension Host**
- Verify network connectivity to your GoBot
- Try reloading the extension: **Cmd/Ctrl+Shift+P** → **Developer: Reload Window**

### History not persisting

- Clear VS Code state by clicking the activity bar X to close the panel, then reopen it
- History is stored per workspace folder

## Publishing

To publish to VS Code Marketplace:

```bash
npm install -g @vscode/vsce
vsce login [your-publisher-name]
vsce package
vsce publish
```

[Learn more](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## License

MIT
