// API Client, HTML Escaping, Safe Markdown Renderer & Global Helpers

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCodeBlock(code, language = 'text', captionAr = '') {
  const safeLang = escapeHtml(language || 'text');
  const safeCode = escapeHtml(code || '');
  const captionHtml = captionAr
    ? `<div class="section-subtitle" style="margin-top:6px;">${escapeHtml(captionAr)}</div>`
    : '';
  return `
    <div class="code-block" dir="ltr">
      <div class="code-header">
        <span>${safeLang}</span>
        <button class="copy-code-btn" type="button">نسخ / Copy</button>
      </div>
      <pre><code>${safeCode}</code></pre>
    </div>
    ${captionHtml}
  `;
}

export function renderMarkdownSafe(markdown) {
  if (!markdown) return '';
  const text = String(markdown).replace(/\r\n/g, '\n');

  // Extract fenced code blocks before escaping text
  const blocks = [];
  const withPlaceholders = text.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = blocks.length;
    blocks.push(renderCodeBlock(code.replace(/\n$/, ''), lang || 'code'));
    return `\n@@CODEBLOCK_${idx}@@\n`;
  });

  const formatInline = (raw) => {
    let safe = escapeHtml(raw);
    safe = safe.replace(/`([^`]+)`/g, (_, c) => `<code class="inline-code" dir="ltr">${c}</code>`);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return safe;
  };

  const lines = withPlaceholders.split('\n');
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const blockMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
    if (blockMatch) {
      closeList();
      out.push(blocks[Number(blockMatch[1])] || '');
      continue;
    }
    if (!trimmed) {
      closeList();
      continue;
    }
    if (trimmed.startsWith('### ')) {
      closeList();
      out.push(`<h4 style="margin:12px 0 6px;color:var(--accent-primary);">${formatInline(trimmed.slice(4))}</h4>`);
    } else if (trimmed.startsWith('## ')) {
      closeList();
      out.push(`<h3 style="margin:14px 0 6px;">${formatInline(trimmed.slice(3))}</h3>`);
    } else if (trimmed.startsWith('# ')) {
      closeList();
      out.push(`<h2 style="margin:16px 0 8px;">${formatInline(trimmed.slice(2))}</h2>`);
    } else if (trimmed.startsWith('> ')) {
      closeList();
      out.push(
        `<blockquote style="border-right:3px solid var(--accent-primary);padding:6px 12px;margin:8px 0;background:var(--bg-input);border-radius:6px;">${formatInline(trimmed.slice(2))}</blockquote>`
      );
    } else if (/^[-*•]\s+/.test(trimmed)) {
      if (!inList) {
        out.push('<ul style="padding-right:20px;margin:8px 0;display:flex;flex-direction:column;gap:4px;">');
        inList = true;
      }
      out.push(`<li>${formatInline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (!inList) {
        out.push('<ul style="padding-right:20px;margin:8px 0;display:flex;flex-direction:column;gap:4px;">');
        inList = true;
      }
      out.push(`<li>${formatInline(trimmed)}</li>`);
    } else {
      closeList();
      out.push(`<p style="margin:6px 0;">${formatInline(trimmed)}</p>`);
    }
  }
  closeList();
  return out.join('\n');
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

export function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatTimestamp(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function bindCopyButtons(root = document) {
  root.querySelectorAll('.copy-code-btn').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async () => {
      const codeEl = btn.closest('.code-block')?.querySelector('code');
      if (!codeEl) return;
      try {
        await navigator.clipboard.writeText(codeEl.textContent || '');
        const old = btn.textContent;
        btn.textContent = 'تم النسخ ✓';
        setTimeout(() => {
          btn.textContent = old;
        }, 1400);
      } catch {
        showToast('تعذر النسخ التلقائي', 'error');
      }
    });
  });
}

async function requestJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text };
  }
  if (!res.ok) {
    throw new Error(data?.detail || data?.message || `HTTP ${res.status}`);
  }
  return data;
}

export function apiGet(path) {
  return requestJson(path, { method: 'GET' });
}

export function apiPost(path, body) {
  return requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function apiDelete(path) {
  return requestJson(path, { method: 'DELETE' });
}

export function apiUpload(path, formData) {
  return requestJson(path, {
    method: 'POST',
    body: formData,
  });
}

export function resourceFileUrl(relPath) {
  return `/api/resources/file?path=${encodeURIComponent(relPath || '')}`;
}

export const api = {
  health: () => apiGet('/api/health'),
  bootstrap: () => apiGet('/api/bootstrap'),
  timetable: () => apiGet('/api/timetable'),
  modules: () => apiGet('/api/modules'),
  moduleDetail: (id) => apiGet(`/api/modules/${encodeURIComponent(id)}`),
  resources: ({ module_id = '', type = '', q = '' } = {}) => {
    const p = new URLSearchParams();
    if (module_id) p.set('module_id', module_id);
    if (type) p.set('type', type);
    if (q) p.set('q', q);
    return apiGet(`/api/resources?${p.toString()}`);
  },
  previewResource: (relPath, pageStart = 1, pageEnd = 25) =>
    apiGet(
      `/api/resources/preview?path=${encodeURIComponent(relPath)}&page_start=${pageStart}&page_end=${pageEnd}`
    ),
  transcript: (relPath) =>
    apiGet(`/api/resources/transcript?path=${encodeURIComponent(relPath)}`),
  uploadResource: (formData) => apiUpload('/api/resources/upload', formData),
  search: (q) => apiGet(`/api/search?q=${encodeURIComponent(q)}`),
  saveStepProgress: (payload) => apiPost('/api/progress/step', payload),
  saveExamProgress: (payload) => apiPost('/api/progress/exam', payload),
  notes: (moduleId = '', resourcePath = '') => {
    const p = new URLSearchParams();
    if (moduleId) p.set('module_id', moduleId);
    if (resourcePath) p.set('resource_path', resourcePath);
    return apiGet(`/api/notes?${p.toString()}`);
  },
  createNote: (payload) => apiPost('/api/notes', payload),
  deleteNote: (id) => apiDelete(`/api/notes/${encodeURIComponent(id)}`),
  flashcards: (moduleId = '') =>
    apiGet(moduleId ? `/api/flashcards?module_id=${encodeURIComponent(moduleId)}` : '/api/flashcards'),
  createFlashcard: (payload) => apiPost('/api/flashcards', payload),
  reviewFlashcard: (id, quality) => apiPost(`/api/flashcards/${encodeURIComponent(id)}/review`, { quality }),
  dojo: () => apiGet('/api/dojo'),
  dojoComplete: (labId, code) => apiPost('/api/dojo/complete', { lab_id: labId, code }),
  dojoRun: (language, code) => apiPost('/api/dojo/run', { language, code }),
  glossary: () => apiGet('/api/glossary'),
  journal: ({ entry_type = '', module_id = '', q = '' } = {}) => {
    const p = new URLSearchParams();
    if (entry_type) p.set('entry_type', entry_type);
    if (module_id) p.set('module_id', module_id);
    if (q) p.set('q', q);
    const qs = p.toString();
    return apiGet(qs ? `/api/journal?${qs}` : '/api/journal');
  },
  createJournalEntry: (payload) => apiPost('/api/journal', payload),
  toggleJournalEntry: (id) => apiPost(`/api/journal/${encodeURIComponent(id)}/toggle`, {}),
  deleteJournalEntry: (id) => apiDelete(`/api/journal/${encodeURIComponent(id)}`),
  pomodoroLog: (moduleId, minutes) => apiPost('/api/pomodoro/log', { module_id: moduleId || 'general', minutes }),
};
