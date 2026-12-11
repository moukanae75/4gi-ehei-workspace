import { api, escapeHtml } from './api.js';

export async function renderGlossary(container) {
  container.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جاري تحميل قاموس الفرنسية التقنية...</p></div>`;

  let data;
  try {
    data = await api.glossary();
  } catch (err) {
    container.innerHTML = `<div class="glass-card">تعذر تحميل القاموس: ${escapeHtml(err.message)}</div>`;
    return;
  }

  const categories = data.categories || [];
  const drills = data.decoder_drills || [];

  let activeMode = 'glossary'; // 'glossary' | 'decoder'
  let activeCatId = 'ALL';
  let searchTerm = '';
  let drillIdx = 0;
  let revealDrill = false;

  const draw = () => {
    const flatEntries = [];
    for (const cat of categories) {
      if (activeCatId !== 'ALL' && cat.id !== activeCatId) continue;
      for (const e of cat.entries || []) {
        flatEntries.push({ ...e, categoryAr: cat.title_ar || cat.title_fr || cat.id });
      }
    }
    const filteredEntries = flatEntries.filter((e) => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        String(e.fr || '').toLowerCase().includes(q) ||
        String(e.ar || '').toLowerCase().includes(q) ||
        String(e.en || '').toLowerCase().includes(q) ||
        String(e.module || '').toLowerCase().includes(q)
      );
    });

    const drill = drills[drillIdx] || null;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🔤 مفكك الفرنسية التقنية والقاموس الهندسي</h2>
          <p class="section-subtitle">ترجمة المصطلحات الفرنسية/العربية/الإنجليزية + مدرّب تفكيك أسئلة الامتحانات (Verbe + Entité + Condition)</p>
        </div>
        <div class="pill-group" id="gl-mode-pills">
          <button class="pill-btn ${activeMode === 'glossary' ? 'active' : ''}" data-mode="glossary" type="button">📖 القاموس التقني</button>
          <button class="pill-btn ${activeMode === 'decoder' ? 'active' : ''}" data-mode="decoder" type="button">🎯 مدرّب تفكيك الأسئلة (${drills.length})</button>
        </div>
      </div>

      ${
        activeMode === 'glossary'
          ? `
            <div class="glass-card" style="margin-bottom:16px;">
              <div style="display:flex;flex-direction:column;gap:12px;">
                <input id="gl-search" type="search" value="${escapeHtml(searchTerm)}" placeholder="ابحث عن أي مصطلح بالفرنسية أو العربية أو الإنجليزية..." style="padding:10px 14px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" />
                <div class="pill-group" id="gl-cat-pills">
                  <button class="pill-btn ${activeCatId === 'ALL' ? 'active' : ''}" data-cat="ALL" type="button">الكل</button>
                  ${categories
                    .map(
                      (c) => `
                    <button class="pill-btn ${activeCatId === c.id ? 'active' : ''}" data-cat="${escapeHtml(c.id)}" type="button">
                      ${escapeHtml(c.title_ar || c.title_fr || c.id)} (${(c.entries || []).length})
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <div class="modules-grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));">
              ${
                filteredEntries.length === 0
                  ? `<div class="glass-card">لا توجد مصطلحات مطابقة لبحثك.</div>`
                  : filteredEntries
                      .slice(0, 120)
                      .map(
                        (e) => `
                      <article class="glass-card" style="padding:16px;display:flex;flex-direction:column;gap:6px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                          <strong dir="ltr" style="color:var(--accent-primary);font-size:1.02rem;">${escapeHtml(e.fr || '')}</strong>
                          <span class="res-badge">${escapeHtml(e.module || e.categoryAr || '')}</span>
                        </div>
                        <div style="font-weight:700;font-size:0.98rem;">${escapeHtml(e.ar || '')}</div>
                        ${e.en ? `<div class="section-subtitle" dir="ltr" style="text-align:right;">EN: ${escapeHtml(e.en)}</div>` : ''}
                        ${e.example_fr ? `<div class="fr-snippet" style="font-size:0.82rem;margin:4px 0 0;">${escapeHtml(e.example_fr)}</div>` : ''}
                        ${e.example_ar ? `<div class="section-subtitle" style="font-size:0.82rem;">${escapeHtml(e.example_ar)}</div>` : ''}
                      </article>
                    `
                      )
                      .join('')
              }
            </div>
          `
          : `
            <div class="glass-card" style="display:flex;flex-direction:column;gap:16px;max-width:850px;margin:0 auto;">
              ${
                !drill
                  ? `<div class="section-subtitle">لا توجد تمارين تفكيك متاحة حالياً.</div>`
                  : `
                    <div class="section-header" style="margin-bottom:0;">
                      <strong>تمرين ${drillIdx + 1} من ${drills.length}</strong>
                      <span class="sem-badge sem-s1">${escapeHtml(drill.module || '4GI')}</span>
                    </div>

                    <div>
                      <div class="section-subtitle" style="margin-bottom:6px;">اقرأ نص السؤال الفرنسي وحاول تحديد الفعل والكيان والشرط قبل الكشف:</div>
                      <div class="fr-snippet" style="font-size:1.05rem;font-weight:600;">${escapeHtml(drill.question_fr || '')}</div>
                    </div>

                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
                      <input type="text" placeholder="ما هو الفعل المطلوب (Verbe)؟" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" />
                      <input type="text" placeholder="ما هو الكيان المستهدف (Entité)؟" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" />
                      <input type="text" placeholder="ما هو الشرط / القيد (Condition)؟" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" />
                    </div>

                    <div>
                      <button id="gl-reveal-drill" class="btn-primary btn-sm" type="button">
                        ${revealDrill ? '🙈 إخفاء التفكيك' : '🔍 كشف التفكيك الدقيق والترجمة'}
                      </button>
                    </div>

                    ${
                      revealDrill
                        ? `<div class="slot-card" style="border-right-color:var(--success);gap:10px;">
                             <div style="display:flex;flex-wrap:wrap;gap:8px;">
                               <span class="decoder-pill dec-verbe">Verbe: ${escapeHtml(drill.verbe || '-')}</span>
                               <span class="decoder-pill dec-entite">Entité: ${escapeHtml(drill.entite || '-')}</span>
                               <span class="decoder-pill dec-condition">Condition: ${escapeHtml(drill.condition || '-')}</span>
                             </div>
                             <div><strong>الترجمة الدقيقة:</strong> ${escapeHtml(drill.translation_ar || '')}</div>
                             ${
                               drill.trap_warning_ar
                                 ? `<div class="remediation-box" style="margin-top:4px;">⚠️ <strong>تنبيه فخ شائع:</strong> ${escapeHtml(drill.trap_warning_ar)}</div>`
                                 : ''
                             }
                           </div>`
                        : ''
                    }

                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <button id="gl-prev-drill" class="btn-glass btn-sm" type="button">→ السابق</button>
                      <button id="gl-next-drill" class="btn-glass btn-sm" type="button">التالي ←</button>
                    </div>
                  `
              }
            </div>
          `
      }
    `;

    container.querySelectorAll('#gl-mode-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.mode;
        draw();
      });
    });

    const searchInput = container.querySelector('#gl-search');
    searchInput?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      searchTerm = e.target.value;
      draw();
      const refocused = container.querySelector('#gl-search');
      if (refocused) {
        refocused.focus();
        if (pos != null) refocused.setSelectionRange(pos, pos);
      }
    });

    container.querySelectorAll('#gl-cat-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCatId = btn.dataset.cat;
        draw();
      });
    });

    container.querySelector('#gl-reveal-drill')?.addEventListener('click', () => {
      revealDrill = !revealDrill;
      draw();
    });

    container.querySelector('#gl-prev-drill')?.addEventListener('click', () => {
      revealDrill = false;
      drillIdx = (drillIdx - 1 + drills.length) % drills.length;
      draw();
    });

    container.querySelector('#gl-next-drill')?.addEventListener('click', () => {
      revealDrill = false;
      drillIdx = (drillIdx + 1) % drills.length;
      draw();
    });
  };

  draw();
}
