import * as vscode from 'vscode';
import { GoBotChatProvider } from './GoBotChatProvider';

export function activate(context: vscode.ExtensionContext) {
  const provider = new GoBotChatProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('gobot.chatView', provider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('gobot.sendSelection', () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      const selection = editor.document.getText(editor.selection);
      const filename = editor.document.fileName.split('/').pop() || '';
      const language = editor.document.languageId;
      provider.sendFromEditor(selection, filename, language);
      vscode.commands.executeCommand('gobot.chatView.focus');
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('gobot.openChat', () => {
      vscode.commands.executeCommand('gobot.chatView.focus');
    })
  );
}

export function deactivate() {}
