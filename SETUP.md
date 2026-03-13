# GoBot VS Code Extension — Setup Guide

This is a **generic, reusable** VS Code extension for any GoBot instance. You can customize it to work with your own GoBot deployment without touching the code.

## Quick Start

### 1. Install Dependencies

```bash
cd extensions/gobot-vscode
npm install
```

### 2. Compile

```bash
npm run compile
```

Or use watch mode during development:

```bash
npm run watch
```

### 3. Install Locally (Development)

Open this folder in VS Code and press `F5` to launch the extension in a development window.

Or package and install:

```bash
# Build as VSIX package
bash build.sh

# Install manually
code --install-extension gobot-vscode-*.vsix
```

## Configuration

Once installed, configure in VS Code settings (`Cmd/Ctrl + ,`):

| Setting | Default | Purpose |
|---------|---------|---------|
| `gobot.botName` | `GoBot` | Display name in UI ("Ask {botName} anything...") |
| `gobot.botUrl` | `http://localhost:3001` | Local or VPS URL of your GoBot |
| `gobot.gatewaySecret` | empty | Bearer token for VPS deployments (if set in `.env`) |

### Example: Local Setup

```json
{
  "gobot.botName": "MyBot",
  "gobot.botUrl": "http://localhost:3001"
}
```

### Example: VPS Setup

```json
{
  "gobot.botName": "MyBot",
  "gobot.botUrl": "https://your-vps-ip:8080",
  "gobot.gatewaySecret": "your_gateway_secret_from_.env"
}
```

## Customization

### Change the Bot's Display Name

Edit `gobot.botName` setting to change:
- Placeholder text: "Ask **{botName}** anything..."
- Loading state: Uses generic "Thinking..."
- Error messages: "**{botName}** is offline..."

### Custom Icon

Replace `media/gobot-icon.svg` with your own SVG (must be an SVG, no raster).

### Custom Styling

Edit `media/style.css` to customize colors, fonts, spacing, etc.

All colors use VS Code theme variables (`--vscode-*`) so they auto-adapt to light/dark themes.

## Publishing to VS Code Marketplace

### 1. Create a Publisher Account

If you haven't already:

```bash
npm install -g @vscode/vsce
vsce create-publisher [publisher-name]
```

### 2. Login

```bash
vsce login [publisher-name]
```

### 3. Update package.json

Change `publisher` field:

```json
{
  "publisher": "your-publisher-name"
}
```

### 4. Publish

```bash
vsce publish
```

This automatically increments the patch version. For custom versioning:

```bash
vsce publish 1.2.3
```

### Future Updates

```bash
npm run compile
vsce publish
```

## File Structure

```
gobot-vscode/
  src/
    extension.ts              # Entry point, command handlers
    GoBotChatProvider.ts      # Webview provider, chat logic
  media/
    main.js                   # Frontend chat UI
    style.css                 # Styles (VS Code theme vars)
    gobot-icon.svg            # Sidebar icon
  package.json                # Metadata + config schema
  tsconfig.json               # TypeScript config
  README.md                   # User documentation
  SETUP.md                    # This file
  build.sh                    # Build script
```

## How It Works

1. **User sends message** in VS Code panel
2. **Extension POSTs** to `{botUrl}/chat` with message + context
3. **GoBot processes** and returns reply
4. **Extension renders** Markdown response
5. **Chat history** persists in VS Code state

## API Contract

Your GoBot's `/chat` endpoint must handle:

### Request

```json
{
  "message": "what does this do?",
  "context": {
    "filename": "app.ts",
    "language": "typescript",
    "selection": "const x = 5;",
    "workspaceName": "my-project"
  },
  "chatId": "vscode-gobot-my-project"
}
```

### Response (Success)

```json
{
  "reply": "This variable stores the number 5..."
}
```

### Response (Error)

```json
{
  "error": "Something went wrong"
}
```

## Troubleshooting

### Extension not installing

```bash
# Clear old build
rm -rf out/ node_modules/

# Reinstall and rebuild
npm install
npm run compile

# Try installing again
code --install-extension gobot-vscode-*.vsix
```

### Commands not showing up

- Reload VS Code: `Cmd/Ctrl+Shift+P` → **Developer: Reload Window**
- Check **Output** panel → **Extension Host** for errors

### Can't connect to bot

- Verify GoBot is running: `curl http://localhost:3001`
- Check `botUrl` setting matches your GoBot's address
- For VPS: ensure firewall allows traffic to port 8080 (or your configured port)

### Custom settings not applying

- Reload the extension: **Developer: Reload Window**
- Settings changes are instant, but may need panel refresh

## Publishing Checklist

- [ ] `package.json` — publisher name set
- [ ] `README.md` — instructions match your setup
- [ ] `media/gobot-icon.svg` — custom icon (if desired)
- [ ] Version bumped in `package.json`
- [ ] `.gitignore` includes `*.vsix`, `out/`, `node_modules/`

## Next Steps

- [ ] Customize `gobot.botName` for your brand
- [ ] Update the icon in `media/gobot-icon.svg`
- [ ] Test with your local GoBot (` bun run start`)
- [ ] Publish to Marketplace with `vsce publish`

Good luck! 🚀
