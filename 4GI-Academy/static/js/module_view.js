import {
  api,
  bindCopyButtons,
  escapeHtml,
  renderCodeBlock,
  renderMarkdownSafe,
  showToast,
} from './api.js';
import { renderStepTutor } from './step_tutor.js';
import { renderMediaHub } from './media_hub.js';
import { renderExamSim } from './exam_sim.js';
import { renderFlashcards } from './flashcards.js';

const TABS = [
  { id: 'tutor', label: '1. التعلم خطوة بخطوة', icon: '🧭' },
  { id: 'resources', label: '2. الموارد (ملفات، صور، صوتيات)', icon: '🗂️' },
  { id: 'synthesis', label: '3. الملخص الشامل', icon: '📘' },
  { id: 'exam', label: '4. محاكي الامتحان', icon: '📝' },
  { id: 'flashcards', label: '5. البطاقات الذكية', icon: '🧠' },
  { id: 'report', label: '6. تقرير التقدم والملاحظات', icon: '📊' },
];

function buildProgressMap(progress) {
  const map = {};
  if (Array.isArray(progress)) {
    for (const p of progress) {
      if (p?.step_id) map[p.step_id] = p;
    }
  } else if (progress && typeof progress === 'object') {
    const source = progress.steps && typeof progress.steps === 'object' ? progress.steps : progress;
    Object.assign(map, source);
  }
  return map;
}

function renderSynthesisTab(panel, detail) {
  const cur = detail.curriculum || {};
  const syn = cur.synthesis || {};
  const defs = syn.definitions || [];
  const rules = syn.rules_and_formulas || [];
  const traps = syn.common_exam_traps_ar || [];
  const cheat = syn.cheatsheet_code || null;

  panel.innerHTML = `
    <div class="glass-card" style="display:flex;flex-direction:column;gap:20px;">
      <div class="section-header" style="margin-bottom:0;">
        <div>
          <h3 class="section-title">📘 الملخص الشامل للمراجعة السريعة</h3>
          <p class="section-subtitle">أهم التعريفات، القواعد، فخاخ الامتحانات، وورقة الأكواد المركزة</p>
        </div>
        <button id="syn-print-btn" class="btn-primary btn-sm no-print" type="button">🖨️ طباعة / تصدير PDF</button>
      </div>

      <div>
        <h4 style="margin-bottom:10px;color:var(--accent-primary);">🔑 التعريفات الأساسية</h4>
        ${
          defs.length === 0
            ? `<p class="section-subtitle">لا توجد تعريفات مسجلة بعد لهذا الموديل.</p>`
            : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
                ${defs
                  .map(
                    (d) => `
                  <div class="slot-card" style="border-right-color:var(--accent-primary);">
                    <strong dir="ltr" style="text-align:right;color:var(--accent-primary);">${escapeHtml(d.term_fr || '')}</strong>
                    <strong>${escapeHtml(d.term_ar || '')}</strong>
                    <div style="font-size:0.88rem;color:var(--text-secondary);">${renderMarkdownSafe(d.definition_ar || '')}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>

      ${
        rules.length > 0
          ? `<div>
              <h4 style="margin-bottom:10px;color:var(--success);">📐 القواعد والمعادلات الذهبية</h4>
              <ul style="padding-right:20px;display:flex;flex-direction:column;gap:6px;">
                ${rules.map((r) => `<li>${renderMarkdownSafe(r)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      ${
        traps.length > 0
          ? `<div class="remediation-box" style="margin-top:0;">
              <h4 style="margin-bottom:8px;">⚠️ فخاخ الامتحانات الشائعة</h4>
              <ul style="padding-right:20px;display:flex;flex-direction:column;gap:6px;">
                ${traps.map((t) => `<li>${renderMarkdownSafe(t)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      ${
        cheat && cheat.code
          ? `<div>
              <h4 style="margin-bottom:8px;">⚡ ورقة الأكواد (Cheatsheet)</h4>
              ${renderCodeBlock(cheat.code, cheat.language || 'text')}
            </div>`
          : ''
      }
    </div>
  `;

  bindCopyButtons(panel);
  panel.querySelector('#syn-print-btn')?.addEventListener('click', () => window.print());
}

function renderReportTab(panel, detail, ctx, onJumpToStep, onRefresh) {
  const mod = detail.module || {};
  const modId = mod.id || mod.module_id;
  const cur = detail.curriculum || {};
  const chapters = cur.chapters || [];
  const progressMap = buildProgressMap(detail.progress);
  const attempts = detail.exam_attempts || [];
  const notes = detail.notes || [];

  const allSteps = [];
  for (const ch of chapters) {
    for (const st of ch.steps || []) {
      const p = progressMap[st.id] || {};
      allSteps.push({
        chapterTitle: ch.title_ar || ch.title_fr || ch.id,
        id: st.id,
        title: st.title_ar || st.title_fr || st.id,
        status: p.status || 'pending',
        score: Number(p.score ?? 0),
        attempts: Number(p.attempts ?? 0),
        usedRemediation: Boolean(p.used_remediation),
      });
    }
  }

  const masteredCount = allSteps.filter((s) => s.status === 'mastered' || s.status === 'completed').length;
  const remediationSteps = allSteps.filter((s) => s.usedRemediation || (s.attempts > 1 && s.status !== 'mastered'));
  const successRate = allSteps.length > 0 ? Math.round((masteredCount / allSteps.length) * 100) : 0;

  panel.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <div class="stats-grid" style="margin-bottom:0;">
        <div class="glass-card stat-card">
          <span class="section-subtitle">نسبة الإتقان</span>
          <div class="stat-value">${successRate}%</div>
          <span class="section-subtitle">${masteredCount} من ${allSteps.length} خطوة</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">تحتاج مراجعة مركزة</span>
          <div class="stat-value">${remediationSteps.length}</div>
          <span class="section-subtitle">خطوات تضمنت مساعدة تصحيحية</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">محاولات الامتحان</span>
          <div class="stat-value">${attempts.length}</div>
          <span class="section-subtitle">اختبار مسجل في القاعدة</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">الملاحظات المحفوظة</span>
          <div class="stat-value">${notes.length}</div>
          <span class="section-subtitle">ملاحظة وعلامة زمنية</span>
        </div>
      </div>

      ${
        remediationSteps.length > 0
          ? `<div class="remediation-box" style="margin-top:0;">
              <strong>🎯 توصيات شخصية للتحسين:</strong>
              <p class="section-subtitle" style="margin-top:4px;">الخطوات التالية تطلبت محاولات إضافية أو تمارين علاجية؛ يُنصح بمراجعتها قبل الامتحان:</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
                ${remediationSteps
                  .map(
                    (s) =>
                      `<button class="btn-warning-soft btn-sm rep-jump-step" data-step-id="${escapeHtml(s.id)}" type="button">${escapeHtml(s.title)}</button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div class="glass-card">
        <h3 style="margin-bottom:12px;">📋 جدول تتبع خطوات المادة</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>المحور</th>
                <th>الخطوة</th>
                <th>الحالة</th>
                <th>المحاولات</th>
                <th>مسار علاجي</th>
                <th>إجراء</th>
              </tr>
            </thead>
            <tbody>
              ${
                allSteps.length === 0
                  ? `<tr><td colspan="6" class="section-subtitle">لا توجد خطوات مسجلة بعد.</td></tr>`
                  : allSteps
                      .map((s) => {
                        const isDone = s.status === 'mastered' || s.status === 'completed';
                        return `
                          <tr>
                            <td>${escapeHtml(s.chapterTitle)}</td>
                            <td><strong>${escapeHtml(s.title)}</strong></td>
                            <td>
                              <span class="sem-badge" style="background:${isDone ? 'var(--success-bg)' : 'var(--warning-bg)'};color:${isDone ? 'var(--success)' : 'var(--warning)'};">
                                ${isDone ? '✓ متقنة' : 'قيد الدراسة'}
                              </span>
                            </td>
                            <td dir="ltr">${s.attempts}</td>
                            <td>${s.usedRemediation ? 'نعم (تحتاج تثبيت)' : 'لا'}</td>
                            <td><button class="btn-glass btn-sm rep-jump-step" data-step-id="${escapeHtml(s.id)}" type="button">فتح</button></td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      ${
        attempts.length > 0
          ? `<div class="glass-card">
              <h3 style="margin-bottom:12px;">📝 سجل محاولات الامتحان التجريبي</h3>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>النتيجة</th>
                    <th>المدة</th>
                  </tr>
                </thead>
                <tbody>
                  ${attempts
                    .map(
                      (a) => `
                    <tr>
                      <td dir="ltr">${escapeHtml(a.created_at || a.timestamp || '-')}</td>
                      <td dir="ltr"><strong>${escapeHtml(a.score)} / ${escapeHtml(a.total_points)}</strong></td>
                      <td dir="ltr">${Math.round(Number(a.duration_sec || 0) / 60)} min</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : ''
      }

      <div class="glass-card">
        <h3 style="margin-bottom:10px;">🗒️ ملاحظاتي الشخصية لهذه المادة</h3>
        <form id="report-note-form" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="report-note-input" type="text" placeholder="أضف ملاحظة سريعة، قاعدة مهمة، أو تلخيصاً شخصياً..." style="flex:1;min-width:240px;padding:10px 14px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" required />
          <button class="btn-primary btn-sm" type="submit">+ حفظ الملاحظة</button>
        </form>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${
            notes.length === 0
              ? `<p class="section-subtitle">لا توجد ملاحظات مسجلة لهذه المادة بعد.</p>`
              : notes
                  .map(
                    (n) => `
                  <div class="resource-row">
                    <div>
                      <div>${escapeHtml(n.content)}</div>
                      <div class="section-subtitle" style="font-size:0.75rem;">
                        ${n.resource_path ? `📎 ${escapeHtml(n.resource_path)}` : 'ملاحظة عامة'}
                        ${n.timestamp_sec != null && n.timestamp_sec !== '' ? ` · ⏱️ ${Math.floor(n.timestamp_sec)}s` : ''}
                      </div>
                    </div>
                    <button class="btn-danger-soft btn-sm rep-del-note" data-note-id="${escapeHtml(n.id)}" type="button">حذف</button>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;

  panel.querySelectorAll('.rep-jump-step').forEach((btn) => {
    btn.addEventListener('click', () => onJumpToStep(btn.dataset.stepId));
  });

  panel.querySelector('#report-note-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = panel.querySelector('#report-note-input');
    const content = input?.value.trim();
    if (!content) return;
    try {
      await api.createNote({ module_id: modId, resource_path: '', timestamp_sec: null, content });
      showToast('تم حفظ الملاحظة ✓', 'success');
      await onRefresh();
    } catch (err) {
      showToast(`خطأ في حفظ الملاحظة: ${err.message}`, 'error');
    }
  });

  panel.querySelectorAll('.rep-del-note').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.deleteNote(btn.dataset.noteId);
        showToast('تم حذف الملاحظة', 'info');
        await onRefresh();
      } catch (err) {
        showToast(`تعذر الحذف: ${err.message}`, 'error');
      }
    });
  });
}

export async function renderModuleView(container, ctx) {
  const { modules = [], activeModuleId, activeTab = 'tutor', onOpenModule, onTabChange } = ctx;
  const targetId = activeModuleId || (modules[0] && (modules[0].id || modules[0].module_id));

  if (!targetId) {
    container.innerHTML = `<div class="glass-card">لا توجد مواد متاحة حالياً.</div>`;
    return;
  }

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جاري تحميل فضاء المادة...</p></div>`;

  let detail;
  try {
    detail = await api.moduleDetail(targetId);
  } catch (err) {
    container.innerHTML = `<div class="glass-card">تعذر تحميل بيانات المادة: ${escapeHtml(err.message)}</div>`;
    return;
  }

  let currentTab = activeTab || 'tutor';
  let jumpStepId = ctx.initialStepId || null;

  const reloadDetail = async () => {
    detail = await api.moduleDetail(targetId);
    if (ctx.refreshModules) await ctx.refreshModules();
    renderWorkspace();
  };

  const reloadDetailQuietly = async () => {
    detail = await api.moduleDetail(targetId);
    const updatedReadiness = Math.min(
      100,
      Math.max(0, Math.round(Number(detail.module?.readiness_pct ?? detail.module?.readiness ?? 0)))
    );
    const badge = container.querySelector('#mod-readiness-badge');
    if (badge) badge.textContent = `🎯 الجاهزية: ${updatedReadiness}%`;
    if (ctx.refreshModules) await ctx.refreshModules();
  };

  const renderWorkspace = () => {
    const mod = detail.module || {};
    const cur = detail.curriculum || {};
    const sem = String(mod.semester || 'S1').toUpperCase();
    const titleAr = mod.title_ar || mod.name_ar || mod.title_fr || targetId;
    const titleFr = mod.title_fr || mod.name_fr || '';
    const readiness = Math.min(100, Math.max(0, Math.round(Number(mod.readiness_pct ?? mod.readiness ?? 0))));
    const instructor = mod.instructor || mod.professor || '';

    container.innerHTML = `
      <div class="glass-card" style="margin-bottom:18px;">
        <div class="section-header" style="margin-bottom:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="sem-badge ${sem === 'S2' ? 'sem-s2' : 'sem-s1'}">${escapeHtml(sem)}</span>
              ${instructor ? `<span class="res-badge">👨‍🏫 ${escapeHtml(instructor)}</span>` : ''}
              ${cur.estimated_hours ? `<span class="res-badge">⏳ ${escapeHtml(cur.estimated_hours)} ساعات</span>` : ''}
              <span id="mod-readiness-badge" class="res-badge">🎯 الجاهزية: ${readiness}%</span>
            </div>
            <h2 class="section-title">${escapeHtml(titleAr)}</h2>
            ${titleFr ? `<p class="section-subtitle" dir="ltr" style="text-align:right;">${escapeHtml(titleFr)}</p>` : ''}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="mod-switcher-select" aria-label="تبديل المادة" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);">
              ${modules
                .map((m) => {
                  const id = m.id || m.module_id;
                  return `<option value="${escapeHtml(id)}" ${id === targetId ? 'selected' : ''}>[${escapeHtml(m.semester || 'S1')}] ${escapeHtml(m.title_ar || m.title_fr || id)}</option>`;
                })
                .join('')}
            </select>
          </div>
        </div>

        ${cur.overview_ar ? `<p style="font-size:0.93rem;color:var(--text-secondary);margin-bottom:8px;">${escapeHtml(cur.overview_ar)}</p>` : ''}
        ${
          cur.exam_strategy_ar
            ? `<div class="slot-card" style="border-right-color:var(--info);margin-top:8px;">
                 <strong style="font-size:0.86rem;">💡 استراتيجية التفوق في الامتحان:</strong>
                 <span style="font-size:0.86rem;">${escapeHtml(cur.exam_strategy_ar)}</span>
               </div>`
            : ''
        }
      </div>

      <div class="module-tabs no-print" role="tablist">
        ${TABS.map(
          (t) => `
          <button class="tab-btn ${currentTab === t.id ? 'active' : ''}" data-tab="${t.id}" type="button" role="tab">
            ${t.icon} ${t.label}
          </button>
        `
        ).join('')}
      </div>

      <div id="module-tab-panel"></div>
    `;

    container.querySelector('#mod-switcher-select')?.addEventListener('change', (e) => {
      onOpenModule(e.target.value, currentTab);
    });

    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.tab;
        if (onTabChange) onTabChange(currentTab);
        renderWorkspace();
      });
    });

    const panel = container.querySelector('#module-tab-panel');
    if (!panel) return;

    if (currentTab === 'tutor') {
      renderStepTutor(panel, detail, {
        ...ctx,
        initialStepId: jumpStepId,
        onProgressSaved: reloadDetailQuietly,
      });
      jumpStepId = null;
    } else if (currentTab === 'resources') {
      renderMediaHub(panel, detail, {
        ...ctx,
        onReloadModule: reloadDetail,
      });
    } else if (currentTab === 'synthesis') {
      renderSynthesisTab(panel, detail);
    } else if (currentTab === 'exam') {
      renderExamSim(panel, detail, {
        ...ctx,
        onExamSaved: reloadDetailQuietly,
      });
    } else if (currentTab === 'flashcards') {
      renderFlashcards(panel, detail, {
        ...ctx,
        onCardsChanged: reloadDetailQuietly,
      });
    } else if (currentTab === 'report') {
      renderReportTab(
        panel,
        detail,
        ctx,
        (stepId) => {
          jumpStepId = stepId;
          currentTab = 'tutor';
          if (onTabChange) onTabChange('tutor');
          renderWorkspace();
        },
        reloadDetail
      );
    }
  };

  renderWorkspace();
}
