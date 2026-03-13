// @ts-check
/// <reference lib="dom" />

(function () {
  const vscode = acquireVsCodeApi();

  // ---- State ----
  let currentContext = null;
  let isWaiting = false;
  let loadingEl = null;

  // Restore saved messages
  const savedState = vscode.getState() || { messages: [] };
  const messages = savedState.messages || [];

  // ---- DOM refs ----
  const messagesEl = document.getElementById('messages');
  const inputEl = document.getElementById('input');
  const sendBtn = document.getElementById('send');
  const contextBanner = document.getElementById('context-banner');
  const contextLabel = document.getElementById('context-label');
  const clearContextBtn = document.getElementById('clear-context');

  // ---- Restore history ----
  for (const msg of messages) {
    renderMessage(msg.role, msg.text, false);
  }
  scrollToBottom();

  // ---- Simple Markdown Renderer ----
  function renderMarkdown(text) {
    // Escape HTML first (except we'll re-insert code blocks)
    function escapeHtml(str) {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    // Extract and protect fenced code blocks
    const codeBlocks = [];
    let processed = text.replace(/```(\w*)\n?([\s\S]*?)```/g, function (_, lang, code) {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\x00CODE${idx}\x00`;
    });

    // Extract and protect inline code
    const inlineCodes = [];
    processed = processed.replace(/`([^`]+)`/g, function (_, code) {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
      return `\x00INLINE${idx}\x00`;
    });

    // Escape remaining HTML
    processed = escapeHtml(processed);

    // Bold **text**
    processed = processed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Italic *text* (not adjacent to other asterisks)
    processed = processed.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

    // Line breaks
    processed = processed.replace(/\n/g, '<br>');

    // Restore inline codes
    processed = processed.replace(/\x00INLINE(\d+)\x00/g, function (_, idx) {
      return inlineCodes[parseInt(idx)];
    });

    // Restore code blocks (replace <br> inside pre tags is not needed since we replaced before)
    processed = processed.replace(/\x00CODE(\d+)\x00/g, function (_, idx) {
      return codeBlocks[parseInt(idx)];
    });

    return processed;
  }

  // ---- Render a message bubble ----
  function renderMessage(role, text, save) {
    const div = document.createElement('div');
    div.className = `message ${role}`;

    if (role === 'assistant') {
      div.innerHTML = renderMarkdown(text);
    } else {
      // User messages: just escape HTML and preserve newlines
      div.textContent = text;
    }

    messagesEl.appendChild(div);

    if (save !== false) {
      messages.push({ role, text });
      vscode.setState({ messages });
    }

    return div;
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // ---- Send message ----
  function sendMessage() {
    const text = inputEl.value.trim();
    if (!text || isWaiting) return;

    renderMessage('user', text);

    // Loading bubble
    loadingEl = document.createElement('div');
    loadingEl.className = 'message assistant loading';
    loadingEl.textContent = 'Thinking...';
    messagesEl.appendChild(loadingEl);
    scrollToBottom();

    isWaiting = true;
    sendBtn.disabled = true;

    // Post to extension host
    vscode.postMessage({
      type: 'sendMessage',
      message: text,
      filename: currentContext ? currentContext.filename : undefined,
      language: currentContext ? currentContext.language : undefined,
      selection: currentContext ? currentContext.selection : undefined,
    });

    // Clear input and context
    inputEl.value = '';
    clearContext();
  }

  // ---- Context banner ----
  function setContext(ctx) {
    currentContext = ctx;
    if (ctx && ctx.filename) {
      const label = ctx.selection
        ? `${ctx.filename} — selection attached`
        : ctx.filename;
      contextLabel.textContent = label;
      contextBanner.style.display = 'flex';
    }
  }

  function clearContext() {
    currentContext = null;
    contextBanner.style.display = 'none';
    contextLabel.textContent = '';
  }

  clearContextBtn.addEventListener('click', clearContext);

  // ---- Event listeners ----
  sendBtn.addEventListener('click', sendMessage);

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // ---- Messages from extension host ----
  window.addEventListener('message', function (event) {
    const data = event.data;

    if (data.type === 'reply') {
      // Replace loading bubble with real response
      if (loadingEl && loadingEl.parentNode) {
        loadingEl.remove();
      }
      loadingEl = null;
      isWaiting = false;
      sendBtn.disabled = false;

      renderMessage('assistant', data.message);
      scrollToBottom();
    }

    if (data.type === 'error') {
      if (loadingEl && loadingEl.parentNode) {
        loadingEl.remove();
      }
      loadingEl = null;
      isWaiting = false;
      sendBtn.disabled = false;

      const div = document.createElement('div');
      div.className = 'message error';
      div.textContent = data.message || 'An error occurred.';
      messagesEl.appendChild(div);
      scrollToBottom();
    }

    if (data.type === 'prefill') {
      // User right-clicked a selection — set textarea hint and context
      inputEl.value = 'About this code: ';
      inputEl.focus();
      // Move cursor to end
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);

      setContext({
        filename: data.filename,
        language: data.language,
        selection: data.selection,
      });
    }
  });
})();
