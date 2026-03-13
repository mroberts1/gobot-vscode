import * as vscode from 'vscode';

export class GoBotChatProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView;
  private readonly _extensionUri: vscode.Uri;

  constructor(extensionUri: vscode.Uri) {
    this._extensionUri = extensionUri;
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this._extensionUri, 'media')],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (data) => {
      if (data.type === 'sendMessage') {
        await this._handleSendMessage(data);
      }
    });
  }

  /**
   * Called from the extension command when user right-clicks a selection.
   * Posts a prefill message to the WebView so the user can review before sending.
   */
  public sendFromEditor(selection: string, filename: string, language: string) {
    if (this._view) {
      this._view.webview.postMessage({
        type: 'prefill',
        selection,
        filename,
        language,
      });
    }
  }

  private async _handleSendMessage(data: {
    type: string;
    message: string;
    filename?: string;
    language?: string;
    selection?: string;
  }) {
    if (!this._view) return;

    const config = vscode.workspace.getConfiguration('gobot');
    const botName = config.get<string>('botName') || 'GoBot';
    const botUrl = (config.get<string>('botUrl') || 'http://localhost:3001').replace(/\/$/, '');
    const gatewaySecret = config.get<string>('gatewaySecret') || '';

    // Build context from current editor if not explicitly passed
    let filename = data.filename;
    let language = data.language;
    let selection = data.selection;

    if (!filename) {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        filename = editor.document.fileName.split('/').pop() || '';
        language = editor.document.languageId;
        if (!editor.selection.isEmpty) {
          selection = editor.document.getText(editor.selection);
        }
      }
    }

    const workspaceName = vscode.workspace.workspaceFolders?.[0]?.name || '';
    const chatId = `vscode-gobot-${workspaceName || 'default'}`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (gatewaySecret) {
      headers['Authorization'] = `Bearer ${gatewaySecret}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5 * 60 * 1000); // 5 minute timeout

    try {
      const response = await fetch(`${botUrl}/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: data.message,
          context: { filename, language, selection, workspaceName },
          chatId,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => `HTTP ${response.status}`);
        this._view.webview.postMessage({ type: 'error', message: `Error ${response.status}: ${errorText}` });
        return;
      }

      const json = (await response.json()) as { reply?: string; error?: string };
      if (json.reply) {
        this._view.webview.postMessage({ type: 'reply', message: json.reply });
      } else {
        this._view.webview.postMessage({ type: 'error', message: json.error || 'No reply received.' });
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        this._view.webview.postMessage({ type: 'error', message: 'Request timed out after 5 minutes.' });
      } else if (err.code === 'ECONNREFUSED' || err.message?.includes('ECONNREFUSED') || err.message?.includes('fetch failed')) {
        this._view.webview.postMessage({
          type: 'error',
          message: `${botName} is offline. Make sure it's running at ${botUrl}.`,
        });
      } else {
        this._view.webview.postMessage({ type: 'error', message: err.message || 'Unknown error.' });
      }
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const config = vscode.workspace.getConfiguration('gobot');
    const botName = config.get<string>('botName') || 'GoBot';

    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'media', 'style.css')
    );
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'media', 'main.js')
    );

    // Use a nonce for script security
    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link href="${styleUri}" rel="stylesheet">
  <title>${botName}</title>
</head>
<body>
  <div id="chat-container">
    <div id="context-banner" style="display:none;">
      <span id="context-label"></span>
      <button id="clear-context" title="Clear context">×</button>
    </div>
    <div id="messages"></div>
    <div id="input-area">
      <textarea id="input" rows="3" placeholder="Ask ${botName} anything..."></textarea>
      <button id="send">Send</button>
    </div>
  </div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
