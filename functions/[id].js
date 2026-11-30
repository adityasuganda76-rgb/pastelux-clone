export async function onRequestGet(context) {
  const { id } = context.params;

  // Abaikan jika request mengarah ke file statis atau endpoint api
  if (!id || id.includes('.') || id === 'api') {
    return context.next();
  }

  const row = await context.env.DB.prepare(
    'SELECT content, created_at FROM pastes WHERE id = ?'
  )
    .bind(id)
    .first();

  if (!row) {
    return new Response(renderNotFound(), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const escapedContent = escapeHtml(row.content);
  const linkedContent = escapedContent.replace(
    /(https?:\/\/[^\s<]+)/g,
    (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
  );

  // Buat deskripsi ringkas untuk Open Graph Facebook (maks 150 karakter, tanpa URL mentah agar aman dari filter)
  const lineCount = row.content.split(/\r?\n/).filter((l) => l.trim()).length;
  const ogTitle = `Shared Note #${escapeHtml(id)} — Pastelix`;
  const ogDescription = `Public text note containing ${lineCount} line${lineCount === 1 ? '' : 's'} of shared resources on Pastelix.`;
  const pageUrl = `https://pastelix.co/${encodeURIComponent(id)}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${ogTitle}</title>
  <meta name="description" content="${ogDescription}" />

  <!-- Open Graph / Facebook Crawler Tags -->
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Pastelix" />
  <meta property="og:title" content="${ogTitle}" />
  <meta property="og:description" content="${ogDescription}" />
  <meta property="og:url" content="${pageUrl}" />

  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body {
      background-color: #ffffff;
      color: #111827;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      padding: 3rem 1rem 2rem;
    }
    .container { width: 100%; max-width: 680px; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .brand { font-size: 1.25rem; font-weight: 700; text-decoration: none; color: #111827; }
    .actions { display: flex; gap: 0.5rem; }
    button {
      background: #f3f4f6;
      color: #111827;
      border: none;
      border-radius: 8px;
      padding: 0.45rem 0.9rem;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
    }
    button:hover { background: #e5e7eb; }
    .card {
      background: #ffffff;
      border: 1px solid #f3f4f6;
      border-radius: 16px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
      padding: 1.5rem;
    }
    .meta-bar {
      font-size: 0.78rem;
      color: #9ca3af;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #f3f4f6;
      display: flex;
      justify-content: space-between;
    }
    pre {
      white-space: pre-wrap;
      word-wrap: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.9rem;
      line-height: 1.75;
      color: #1f2937;
    }
    pre a {
      color: #111827;
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 3px;
      word-break: break-all;
    }
    pre a:hover { color: #4b5563; }
    footer { margin-top: 3rem; font-size: 0.75rem; color: #9ca3af; display: flex; gap: 1rem; }
    footer a { color: #9ca3af; text-decoration: none; }
    footer a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <a href="/" class="brand">Pastelix</a>
      <div class="actions">
        <button id="copyUrlBtn">Copy Link</button>
        <button id="copyTextBtn">Copy Text</button>
        <a href="/"><button>+ New</button></a>
      </div>
    </div>

    <div class="card">
      <div class="meta-bar">
        <span>Note #${escapeHtml(id)}</span>
        <span>${escapeHtml(row.created_at || '')} UTC</span>
      </div>
      <pre id="pasteContent">${linkedContent}</pre>
    </div>
  </div>

  <footer>
    <span>© 2026 Pastelix</span>
    <a href="/terms.html">Terms</a>
    <a href="/privacy.html">Privacy</a>
  </footer>

  <script>
    const pasteEl = document.getElementById('pasteContent');
    document.getElementById('copyUrlBtn').addEventListener('click', (e) => {
      navigator.clipboard.writeText(window.location.href);
      e.target.textContent = 'Copied!';
      setTimeout(() => e.target.textContent = 'Copy Link', 1500);
    });
    document.getElementById('copyTextBtn').addEventListener('click', (e) => {
      navigator.clipboard.writeText(pasteEl.innerText);
      e.target.textContent = 'Copied!';
      setTimeout(() => e.target.textContent = 'Copy Text', 1500);
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderNotFound() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Not Found — Pastelix</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; color: #111827; }
    .box { text-align: center; }
    a { color: #111827; font-weight: 600; }
  </style>
</head>
<body>
  <div class="box">
    <h2>Paste not found</h2>
    <p style="color:#6b7280; margin: 0.5rem 0 1rem;">This note may have expired or does not exist.</p>
    <a href="/">Back to Pastelix</a>
  </div>
</body>
</html>`;
}
