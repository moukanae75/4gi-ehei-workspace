import { api, bindCopyButtons, escapeHtml, renderMarkdownSafe, showToast } from './api.js';

const TYPE_META = {
  mistake: { label: 'خطأ برمجي', icon: '❌', color: 'var(--danger)' },
  question: { label: 'سؤال وجواب', icon: '❓', color: 'var(--accent-primary)' },
  observation: { label: 'ملاحظة هندسية', icon: '💡', color: 'var(--warning)' },
};

export async function renderJournal(container, ctx) {
  let filterType = 'ALL';
  let filterModule = 'ALL';
  let searchQ = '';
  let showForm = false;
  let data = { entries: [], counts: { total: 0, mistake: 0, question: 0, observation: 0, resolved: 0 }, markdown_path: 'TP/JOURNAL_ERREURS_ET_QUESTIONS.md' };

  const moduleOptions = (ctx.modules || []).map((m) => ({
    id: m.id || m.module_id,
    label: m.title_ar || m.title_fr || m.id,
  }));

  const moduleLabel = (id) => {
    if (!id || id === 'general') return 'عام';
    return moduleOptions.find((m) => m.id === id)?.label || id;
  };

  async function loadData() {
    data = await api.journal({
      entry_type: filterType,
      module_id: filterModule,
      q: searchQ,
    });
  }

  function renderView() {
    const counts = data.counts || {};
    const entries = data.entries || [];

    container.innerHTML = `
      <div class="glass-card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
          <div>
            <h2 class="section-title" style="margin-bottom:6px;">🛡️ سجل أخطائي وأسئلتي وملاحظاتي</h2>
            <p class="section-subtitle">
              مرجعك الشخصي لعدم تكرار أي خطأ برمجي، مع القاعدة الذهبية لكل خطأ ومزامنة تلقائية في الملف:
              <code class="inline-code" dir="ltr">${escapeHtml(data.markdown_path || 'TP/JOURNAL_ERREURS_ET_QUESTIONS.md')}</code>
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="jr-preview-md" class="btn-glass" type="button">📄 معاينة ملف Markdown</button>
            <button id="jr-toggle-form" class="btn-primary" type="button">${showForm ? '✕ إغلاق النموذج' : '+ إضافة خطأ / سؤال / ملاحظة'}</button>
          </div>
        </div>

        <div class="stats-grid" style="margin-top:16px;">
          <div class="stat-card">
            <span class="stat-label">إجمالي السجل</span>
            <strong class="stat-value">${counts.total || 0}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">❌ أخطاء مصححة</span>
            <strong class="stat-value" style="color:var(--danger);">${counts.mistake || 0}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">❓ أسئلة وأجوبة</span>
            <strong class="stat-value" style="color:var(--accent-primary);">${counts.question || 0}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">💡 ملاحظات هندسية</span>
            <strong class="stat-value" style="color:var(--warning);">${counts.observation || 0}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">✅ تم إتقانها</span>
            <strong class="stat-value" style="color:var(--success);">${counts.resolved || 0}</strong>
          </div>
        </div>
      </div>

      ${
        showForm
          ? `
        <form id="jr-add-form" class="glass-card" style="margin-bottom:18px;border:1px solid var(--border-glow);">
          <h3 style="margin-bottom:12px;">إضافة عنصر جديد إلى سجل التعلم</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">
            <div>
              <label class="section-subtitle" style="display:block;margin-bottom:4px;">النوع</label>
              <select id="jr-f-type" class="input-field">
                <option value="mistake">❌ خطأ برمجي (Mistake)</option>
                <option value="question">❓ سؤال وجواب (Question)</option>
                <option value="observation">💡 ملاحظة هندسية (Observation)</option>
              </select>
            </div>
            <div>
              <label class="section-subtitle" style="display:block;margin-bottom:4px;">المادة</label>
              <select id="jr-f-module" class="input-field">
                <option value="general">عام</option>
                ${moduleOptions.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="section-subtitle" style="display:block;margin-bottom:4px;">اللغة / التقنية</label>
              <input id="jr-f-lang" class="input-field" type="text" placeholder="مثال: C# / Maven / Symfony" />
            </div>
          </div>

          <div style="margin-bottom:10px;">
            <label class="section-subtitle" style="display:block;margin-bottom:4px;">العنوان المختصر *</label>
            <input id="jr-f-title" class="input-field" type="text" required placeholder="مثال: نسيان سطر using Microsoft.AspNetCore.Mvc" />
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:10px;">
            <div>
              <label class="section-subtitle" style="display:block;margin-bottom:4px;">ما حدث / نص السؤال</label>
              <textarea id="jr-f-wrong" class="input-field" rows="3" placeholder="اكتب الخطأ الذي ظهر أو سؤالك..."></textarea>
            </div>
            <div>
              <label class="section-subtitle" style="display:block;margin-bottom:4px;">الحل الصحيح / الإجابة * (يدعم Markdown)</label>
              <textarea id="jr-f-fix" class="input-field" rows="3" required placeholder="اكتب الحل الصحيح أو الإجابة..."></textarea>
            </div>
          </div>

          <div style="margin-bottom:12px;">
            <label class="section-subtitle" style="display:block;margin-bottom:4px;">القاعدة الذهبية لمنع تكرار الخطأ</label>
            <input id="jr-f-rule" class="input-field" type="text" placeholder="مثال: تحقق دائماً من مطابقة اسم namespace مع المجلد..." />
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input id="jr-f-card" type="checkbox" checked />
              <span>تحويلها أيضاً إلى بطاقة ذكية (Flashcard) للمراجعة المتباعدة</span>
            </label>
            <button class="btn-primary" type="submit">💾 حفظ في السجل وملف Markdown</button>
          </div>
        </form>
      `
          : ''
      }

      <div class="glass-card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;" id="jr-type-pills">
            ${[
              ['ALL', 'الكل'],
              ['mistake', '❌ الأخطاء'],
              ['question', '❓ الأسئلة'],
              ['observation', '💡 الملاحظات'],
              ['unresolved', '📌 تحتاج مراجعة'],
            ]
              .map(
                ([val, label]) => `
                <button class="filter-pill ${filterType === val ? 'active' : ''}" data-type="${val}" type="button">${label}</button>
              `
              )
              .join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="jr-filter-mod" class="input-field" style="width:auto;min-width:170px;">
              <option value="ALL">كل المواد</option>
              <option value="general" ${filterModule === 'general' ? 'selected' : ''}>عام</option>
              ${moduleOptions
                .map(
                  (m) =>
                    `<option value="${escapeHtml(m.id)}" ${filterModule === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`
                )
                .join('')}
            </select>
            <input id="jr-search-input" class="input-field" style="width:220px;" type="search" value="${escapeHtml(searchQ)}" placeholder="ابحث داخل السجل..." />
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;">
        ${
          entries.length === 0
            ? `<div class="glass-card" style="text-align:center;padding:28px;">لا توجد عناصر مطابقة حالياً.</div>`
            : entries
                .map((e) => {
                  const meta = TYPE_META[e.entry_type] || TYPE_META.mistake;
                  return `
                  <article class="glass-card" style="border-right:4px solid ${e.resolved ? 'var(--success)' : meta.color};">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
                      <div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                          <span class="badge">${meta.icon} ${meta.label}</span>
                          <span class="badge">${escapeHtml(moduleLabel(e.module_id))}</span>
                          ${e.language_tag ? `<span class="badge" dir="ltr">${escapeHtml(e.language_tag)}</span>` : ''}
                          ${e.resolved ? `<span class="badge" style="background:var(--success-bg);color:var(--success);">✅ تم الإتقان (مراجعات: ${e.review_count || 0})</span>` : ''}
                        </div>
                        <h3 style="margin:0;">${escapeHtml(e.title)}</h3>
                      </div>
                      <div style="display:flex;gap:6px;">
                        <button class="${e.resolved ? 'btn-glass' : 'btn-primary'} btn-sm jr-toggle-btn" data-id="${e.id}" type="button">
                          ${e.resolved ? '↩ إعادة للمراجعة' : '✓ أتقنتها ولن أكررها'}
                        </button>
                        <button class="btn-danger-soft btn-sm jr-del-btn" data-id="${e.id}" type="button" title="حذف">🗑️</button>
                      </div>
                    </div>

                    ${
                      e.wrong_or_question
                        ? `<div class="slot-card" style="margin-bottom:8px;background:var(--bg-input);">
                            <strong style="font-size:0.85rem;color:var(--text-secondary);">${e.entry_type === 'question' ? 'السؤال:' : 'المشكل / الخطأ:'}</strong>
                            <div style="margin-top:4px;">${renderMarkdownSafe(e.wrong_or_question)}</div>
                          </div>`
                        : ''
                    }

                    <div class="slot-card" style="margin-bottom:8px;">
                      <strong style="font-size:0.85rem;color:var(--success);">${e.entry_type === 'question' ? 'الإجابة:' : 'الحل الصحيح:'}</strong>
                      <div style="margin-top:4px;">${renderMarkdownSafe(e.fix_or_answer)}</div>
                    </div>

                    ${
                      e.prevention_rule
                        ? `<div style="padding:10px 12px;border-radius:10px;background:var(--warning-bg);border:1px solid rgba(245,158,11,0.35);">
                            <strong>🛡️ القاعدة الذهبية:</strong> ${renderMarkdownSafe(e.prevention_rule)}
                          </div>`
                        : ''
                    }
                  </article>
                `;
                })
                .join('')
        }
      </div>
    `;

    bindCopyButtons(container);

    container.querySelector('#jr-preview-md')?.addEventListener('click', () => {
      ctx.onOpenPreviewModal?.(data.markdown_path || 'TP/JOURNAL_ERREURS_ET_QUESTIONS.md');
    });

    container.querySelector('#jr-toggle-form')?.addEventListener('click', () => {
      showForm = !showForm;
      renderView();
    });

    container.querySelectorAll('#jr-type-pills .filter-pill').forEach((btn) => {
      btn.addEventListener('click', async () => {
        filterType = btn.dataset.type || 'ALL';
        await loadData();
        renderView();
      });
    });

    container.querySelector('#jr-filter-mod')?.addEventListener('change', async (ev) => {
      filterModule = ev.target.value || 'ALL';
      await loadData();
      renderView();
    });

    let searchTimer = null;
    container.querySelector('#jr-search-input')?.addEventListener('input', (ev) => {
      searchQ = ev.target.value || '';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async () => {
        await loadData();
        renderView();
      }, 250);
    });

    container.querySelector('#jr-add-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        await api.createJournalEntry({
          entry_type: container.querySelector('#jr-f-type').value,
          module_id: container.querySelector('#jr-f-module').value,
          language_tag: container.querySelector('#jr-f-lang').value.trim(),
          title: container.querySelector('#jr-f-title').value.trim(),
          wrong_or_question: container.querySelector('#jr-f-wrong').value.trim(),
          fix_or_answer: container.querySelector('#jr-f-fix').value.trim(),
          prevention_rule: container.querySelector('#jr-f-rule').value.trim(),
          create_flashcard: container.querySelector('#jr-f-card').checked,
        });
        showForm = false;
        showToast('🛡️ تم الحفظ في السجل وملف Markdown!', 'success');
        await loadData();
        renderView();
      } catch (err) {
        showToast(`تعذر الحفظ: ${err.message}`, 'error');
      }
    });

    container.querySelectorAll('.jr-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.toggleJournalEntry(btn.dataset.id);
          await loadData();
          renderView();
        } catch (err) {
          showToast(`خطأ: ${err.message}`, 'error');
        }
      });
    });

    container.querySelectorAll('.jr-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.deleteJournalEntry(btn.dataset.id);
          showToast('تم حذف العنصر', 'info');
          await loadData();
          renderView();
        } catch (err) {
          showToast(`تعذر الحذف: ${err.message}`, 'error');
        }
      });
    });
  }

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جاري تحميل سجل الأخطاء والأسئلة...</p></div>`;
  try {
    await loadData();
    renderView();
  } catch (err) {
    container.innerHTML = `<div class="glass-card" style="color:var(--danger);">تعذر تحميل السجل: ${escapeHtml(err.message)}</div>`;
  }
}
