/**
 * Webview panel that displays lesson content, guided code,
 * and validation results in a rich interactive view.
 */

import * as vscode from "vscode";
import { ILesson, IValidationResult } from "../domain/interfaces";

export class LessonWebviewPanel {
    private panel: vscode.WebviewPanel | undefined;
    private currentLesson: ILesson | undefined;
    private readonly onValidateRequestEmitter = new vscode.EventEmitter<string>();
    readonly onValidateRequest = this.onValidateRequestEmitter.event;

    constructor(private readonly extensionUri: vscode.Uri) { }

    show(lesson: ILesson): void {
        this.currentLesson = lesson;

        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.One);
        } else {
            this.panel = vscode.window.createWebviewPanel(
                "openglLesson",
                `OpenGL Learn: ${lesson.title}`,
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true,
                    localResourceRoots: [this.extensionUri],
                }
            );
            this.panel.onDidDispose(() => {
                this.panel = undefined;
            });
            this.panel.webview.onDidReceiveMessage((msg) => {
                if (msg.command === "validate") {
                    this.onValidateRequestEmitter.fire(msg.lessonId);
                } else if (msg.command === "copyCode") {
                    vscode.env.clipboard.writeText(msg.code);
                    vscode.window.showInformationMessage("Código copiado!");
                }
            });
        }

        this.panel.title = `📖 ${lesson.title}`;
        this.panel.webview.html = this.buildHtml(lesson);
    }

    showValidationResult(result: IValidationResult): void {
        if (this.panel) {
            this.panel.webview.postMessage({
                command: "validationResult",
                result,
            });
        }
    }

    private buildHtml(lesson: ILesson): string {
        const codeBlocks = lesson.guidedCode.files
            .map((file) => {
                const highlightedLines = file.highlights
                    .map(
                        (h) =>
                            `<div class="highlight-note" data-lines="${h.lineStart}-${h.lineEnd}">
                <span class="line-badge">L${h.lineStart}-${h.lineEnd}</span>
                ${this.escapeHtml(h.explanation)}
              </div>`
                    )
                    .join("");

                return `
          <div class="code-section">
            <div class="code-header">
              <span class="file-name">📄 ${this.escapeHtml(file.relativePath)}</span>
              <button class="copy-btn" onclick="copyCode('${this.escapeAttr(file.content)}')">📋 Copiar</button>
            </div>
            <pre class="code-block"><code>${this.escapeHtml(file.content)}</code></pre>
            <div class="highlights">${highlightedLines}</div>
          </div>`;
            })
            .join("");

        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
  <title>${this.escapeHtml(lesson.title)}</title>
  <style>
    :root {
      --bg: var(--vscode-editor-background);
      --fg: var(--vscode-editor-foreground);
      --border: var(--vscode-panel-border);
      --accent: var(--vscode-textLink-foreground);
      --success: #4ec9b0;
      --error: #f44747;
      --warning: #cca700;
      --code-bg: var(--vscode-textCodeBlock-background);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: var(--vscode-font-family, sans-serif); color: var(--fg); background: var(--bg); padding: 24px; line-height: 1.7; }
    h1 { font-size: 1.6em; margin-bottom: 8px; color: var(--accent); }
    h2 { font-size: 1.3em; margin: 20px 0 8px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
    h3 { font-size: 1.1em; margin: 16px 0 6px; }
    p, li { margin-bottom: 8px; }
    ul, ol { padding-left: 24px; }
    .purpose-box { background: var(--code-bg); border-left: 4px solid var(--accent); padding: 12px 16px; margin: 16px 0; border-radius: 4px; }
    .purpose-box strong { color: var(--accent); }
    code { background: var(--code-bg); padding: 2px 6px; border-radius: 3px; font-family: var(--vscode-editor-font-family, monospace); font-size: 0.9em; }
    .code-section { margin: 16px 0; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
    .code-header { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--code-bg); border-bottom: 1px solid var(--border); }
    .file-name { font-weight: bold; font-size: 0.9em; }
    .copy-btn { background: transparent; border: 1px solid var(--border); color: var(--fg); padding: 4px 10px; border-radius: 4px; cursor: pointer; font-size: 0.8em; }
    .copy-btn:hover { background: var(--accent); color: var(--bg); }
    .code-block { background: var(--code-bg); padding: 16px; overflow-x: auto; margin: 0; font-size: 0.85em; line-height: 1.5; }
    .highlights { padding: 12px; }
    .highlight-note { padding: 8px 12px; margin: 6px 0; background: rgba(78,201,176,0.08); border-left: 3px solid var(--success); border-radius: 0 4px 4px 0; font-size: 0.9em; }
    .line-badge { background: var(--accent); color: var(--bg); padding: 1px 6px; border-radius: 3px; font-size: 0.75em; font-weight: bold; margin-right: 8px; }
    .build-info { margin: 16px 0; padding: 12px; background: var(--code-bg); border-radius: 6px; }
    .build-info code { display: block; margin: 4px 0; }
    .validate-btn { display: inline-block; margin: 20px 0; padding: 10px 24px; background: var(--accent); color: var(--bg); border: none; border-radius: 6px; font-size: 1em; font-weight: bold; cursor: pointer; transition: opacity 0.2s; }
    .validate-btn:hover { opacity: 0.85; }
    #validation-result { margin: 16px 0; padding: 16px; border-radius: 6px; display: none; }
    #validation-result.success { display: block; background: rgba(78,201,176,0.15); border: 1px solid var(--success); }
    #validation-result.failure { display: block; background: rgba(244,71,71,0.1); border: 1px solid var(--error); }
    .error-item { padding: 6px 0; border-bottom: 1px solid var(--border); }
    .suggestion { color: var(--warning); font-style: italic; }
    .markdown-body h2 { font-size: 1.2em; }
    .markdown-body h3 { font-size: 1.05em; }
    .markdown-body pre { background: var(--code-bg); padding: 12px; border-radius: 4px; overflow-x: auto; }
    .markdown-body blockquote { border-left: 3px solid var(--accent); padding-left: 12px; color: var(--fg); opacity: 0.8; }
  </style>
</head>
<body>
  <h1>📖 ${this.escapeHtml(lesson.title)}</h1>

  <div class="purpose-box">
    <strong>🎯 Para que serve:</strong> ${this.escapeHtml(lesson.componentPurpose)}
  </div>

  <div class="markdown-body">
    ${this.simpleMarkdown(lesson.explanation)}
  </div>

  <h2>💻 Código Guiado</h2>
  ${codeBlocks}

  <div class="build-info">
    <strong>🔨 Build:</strong> <code>${this.escapeHtml(lesson.guidedCode.buildCommand)}</code>
    <strong>▶ Run:</strong> <code>${this.escapeHtml(lesson.guidedCode.runCommand)}</code>
  </div>

  <button class="validate-btn" onclick="validate()">✅ Validar Passo</button>

  <div id="validation-result"></div>

  <script>
    const vscode = acquireVsCodeApi();

    function validate() {
      vscode.postMessage({ command: 'validate', lessonId: '${lesson.id}' });
      document.getElementById('validation-result').innerHTML = '<em>Validando...</em>';
      document.getElementById('validation-result').className = '';
      document.getElementById('validation-result').style.display = 'block';
    }

    function copyCode(code) {
      vscode.postMessage({ command: 'copyCode', code: code });
    }

    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg.command === 'validationResult') {
        const el = document.getElementById('validation-result');
        if (msg.result.success) {
          el.className = 'success';
          el.innerHTML = '<strong>🎉 Parabéns!</strong> A validação passou com sucesso! Você pode avançar para a próxima lição.';
        } else {
          el.className = 'failure';
          let html = '<strong>❌ Validação falhou</strong><br>';
          msg.result.errors.forEach(e => {
            html += '<div class="error-item">';
            html += '<strong>' + (e.file ? e.file + ':' + e.line + ' — ' : '') + '</strong>';
            html += e.message;
            if (e.conceptHint) html += '<br><span class="suggestion">💡 ' + e.conceptHint + '</span>';
            html += '</div>';
          });
          if (msg.result.suggestions.length > 0) {
            html += '<br><strong>📝 Sugestões:</strong><ul>';
            msg.result.suggestions.forEach(s => html += '<li class="suggestion">' + s + '</li>');
            html += '</ul>';
          }
          el.innerHTML = html;
        }
      }
    });
  </script>
</body>
</html>`;
    }

    private simpleMarkdown(md: string): string {
        let html = this.escapeHtml(md);
        // Headers
        html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
        html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
        // Bold
        html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        // Italic
        html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
        // Inline code
        html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
        // Code blocks
        html = html.replace(
            /```(\w*)\n([\s\S]*?)```/g,
            '<pre><code class="language-$1">$2</code></pre>'
        );
        // Lists
        html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
        html = html.replace(/^(\d+)\. (.+)$/gm, "<li>$2</li>");
        // Paragraphs
        html = html.replace(/\n\n/g, "</p><p>");
        html = `<p>${html}</p>`;
        return html;
    }

    private escapeHtml(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private escapeAttr(text: string): string {
        return text
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "\\'")
            .replace(/\n/g, "\\n")
            .replace(/\r/g, "");
    }

    dispose(): void {
        this.panel?.dispose();
        this.onValidateRequestEmitter.dispose();
    }
}
