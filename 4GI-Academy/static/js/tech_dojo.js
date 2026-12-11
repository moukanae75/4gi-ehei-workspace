import { api, bindCopyButtons, escapeHtml, renderCodeBlock, showToast } from './api.js';

export async function renderTechDojo(container) {
  container.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جاري تحميل مختبر تطوير اللغات...</p></div>`;

  let dojoData;
  try {
    dojoData = await api.dojo();
  } catch (err) {
    container.innerHTML = `<div class="glass-card">تعذر تحميل مختبر الكود: ${escapeHtml(err.message)}</div>`;
    return;
  }

  const tracks = dojoData.tracks || [];
  const rawCompleted = dojoData.completed_labs || dojoData.completed || {};
  const completedIds = Array.isArray(rawCompleted)
    ? rawCompleted
    : Object.keys(rawCompleted).filter((k) => rawCompleted[k]?.completed);
  const completedSet = new Set(completedIds);
  if (tracks.length === 0) {
    container.innerHTML = `<div class="glass-card">لا توجد مسارات تدريبية متاحة حالياً.</div>`;
    return;
  }

  let activeTrackId = tracks[0].id;
  let levelFilter = 'ALL';
  let activeLabId = tracks[0].labs?.[0]?.id || null;
  let revealedHints = 0;
  let showSolution = false;
  let runResult = null;
  const codeDrafts = {};

  const draw = () => {
    const track = tracks.find((t) => t.id === activeTrackId) || tracks[0];
    const filteredLabs = (track.labs || []).filter(
      (lab) => levelFilter === 'ALL' || String(lab.level || '').toLowerCase() === levelFilter
    );
    if (!filteredLabs.some((l) => l.id === activeLabId)) {
      activeLabId = filteredLabs[0]?.id || null;
      revealedHints = 0;
      showSolution = false;
      runResult = null;
    }
    const lab = filteredLabs.find((l) => l.id === activeLabId) || null;
    const currentCode = lab ? (codeDrafts[lab.id] ?? lab.starter_code ?? '') : '';
    const runnableLang = track.runnable_lang && track.runnable_lang !== 'none' ? track.runnable_lang : null;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">💻 مختبر تطوير اللغات والتقنيات (Tech Dojo)</h2>
          <p class="section-subtitle">8 مسارات تطبيقية تغطي .NET، Java Spring، Python AI، SQL3/MongoDB، Symfony، DevOps، AWS، والشبكات</p>
        </div>
        <span class="res-badge">✅ المنجز: ${completedSet.size} تمرين</span>
      </div>

      <!-- 8 Track Pills -->
      <div class="pill-group" style="margin-bottom:16px;" id="dojo-track-pills">
        ${tracks
          .map(
            (t) => `
          <button class="pill-btn ${t.id === track.id ? 'active' : ''}" data-track-id="${escapeHtml(t.id)}" type="button">
            ${escapeHtml(t.name_ar || t.name_fr || t.id)} (${(t.labs || []).length})
          </button>
        `
          )
          .join('')}
      </div>

      <div class="dojo-layout">
        <!-- Labs List -->
        <aside class="glass-card" style="padding:14px;">
          <div style="margin-bottom:10px;">
            <strong style="display:block;margin-bottom:8px;">تصفية المستوى:</strong>
            <div class="pill-group" id="dojo-level-pills">
              ${['ALL', 'beginner', 'intermediate', 'advanced', 'exam']
                .map((lvl) => {
                  const labels = {
                    ALL: 'الكل',
                    beginner: 'مبتدئ',
                    intermediate: 'متوسط',
                    advanced: 'متقدم',
                    exam: 'امتحان',
                  };
                  return `<button class="pill-btn ${levelFilter === lvl ? 'active' : ''}" data-lvl="${lvl}" style="padding:4px 10px;font-size:0.76rem;" type="button">${labels[lvl]}</button>`;
                })
                .join('')}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${
              filteredLabs.length === 0
                ? `<div class="section-subtitle">لا توجد تمارين في هذا المستوى.</div>`
                : filteredLabs
                    .map((l) => {
                      const done = completedSet.has(l.id);
                      return `
                        <button class="step-node ${l.id === activeLabId ? 'active' : ''}" data-lab-id="${escapeHtml(l.id)}" type="button" style="border:1px solid var(--border-color);">
                          <div>
                            <div style="font-weight:700;">${escapeHtml(l.title_ar || l.title_fr || l.id)}</div>
                            <span class="section-subtitle" style="font-size:0.72rem;" dir="ltr">${escapeHtml(l.level || '')}</span>
                          </div>
                          <span>${done ? '✅' : '⚡'}</span>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
        </aside>

        <!-- Active Lab Workspace -->
        <div class="glass-card" style="display:flex;flex-direction:column;gap:14px;">
          ${
            !lab
              ? `<div class="section-subtitle">اختر تمريناً من القائمة للبدء.</div>`
              : `
                <div class="section-header" style="margin-bottom:0;">
                  <div>
                    <h3 class="section-title">${escapeHtml(lab.title_ar || '')}</h3>
                    ${lab.title_fr ? `<p class="section-subtitle" dir="ltr" style="text-align:right;">${escapeHtml(lab.title_fr)}</p>` : ''}
                  </div>
                  <span class="sem-badge sem-s1" dir="ltr">${escapeHtml(lab.level || 'lab')}</span>
                </div>

                <div class="slot-card" style="border-right-color:var(--info);">
                  <strong>🎯 الهدف المطلوب:</strong>
                  <span>${escapeHtml(lab.objective_ar || '')}</span>
                </div>

                ${
                  (lab.checklist_ar || []).length
                    ? `<div>
                         <strong style="font-size:0.88rem;">📋 معايير التحقق:</strong>
                         <ul style="padding-right:20px;margin-top:4px;font-size:0.86rem;">
                           ${lab.checklist_ar.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                         </ul>
                       </div>`
                    : ''
                }

                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px;">
                    <strong>✍️ محرر الكود:</strong>
                    <div class="pill-group">
                      <button id="dojo-reset-code" class="btn-glass btn-sm" type="button">↺ إعادة الكود الأولي</button>
                      ${
                        runnableLang
                          ? `<button id="dojo-run-btn" class="btn-primary btn-sm" type="button">▶ تشغيل (${escapeHtml(runnableLang)})</button>`
                          : `<button id="dojo-run-js-btn" class="btn-glass btn-sm" type="button">▶ تشغيل كـ JS تجريبي</button>`
                      }
                      <button id="dojo-complete-btn" class="btn-success-soft btn-sm" type="button">✅ تأكيد الإنجاز</button>
                    </div>
                  </div>
                  <textarea id="dojo-editor" class="code-editor">${escapeHtml(currentCode)}</textarea>
                </div>

                ${
                  !runnableLang
                    ? `<div class="section-subtitle">ملاحظة: هذا المسار (${escapeHtml(track.name_fr || track.id)}) للممارسة البنيوية ومقارنة الحل النموذجي (التشغيل المباشر في الخادم متاح لـ Python و JavaScript).</div>`
                    : ''
                }

                ${
                  runResult
                    ? `<div>
                         <strong>🖥️ مخرجات التنفيذ:</strong>
                         <div class="terminal-output">${escapeHtml(
                           [
                             runResult.stdout ? `STDOUT:\n${runResult.stdout}` : '',
                             runResult.stderr ? `STDERR:\n${runResult.stderr}` : '',
                             `Exit Code: ${runResult.exit_code ?? 0}${runResult.timed_out ? ' (TIMEOUT)' : ''}`,
                           ]
                             .filter(Boolean)
                             .join('\n\n')
                         )}</div>
                       </div>`
                    : ''
                }

                ${
                  lab.expected_output
                    ? `<div>
                         <strong style="font-size:0.88rem;">المخرجات المتوقعة:</strong>
                         ${renderCodeBlock(lab.expected_output, 'output')}
                       </div>`
                    : ''
                }

                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                  ${
                    (lab.hints_ar || []).length > 0
                      ? `<button id="dojo-hint-btn" class="btn-warning-soft btn-sm" type="button">
                           💡 تلميح (${revealedHints} / ${lab.hints_ar.length})
                         </button>`
                      : ''
                  }
                  <button id="dojo-solution-btn" class="btn-glass btn-sm" type="button">
                    ${showSolution ? '🙈 إخفاء الحل النموذجي' : '🔓 عرض الحل النموذجي'}
                  </button>
                </div>

                ${
                  revealedHints > 0
                    ? `<div class="remediation-box" style="margin-top:0;">
                         ${lab.hints_ar
                           .slice(0, revealedHints)
                           .map((h, i) => `<div><strong>تلميح ${i + 1}:</strong> ${escapeHtml(h)}</div>`)
                           .join('')}
                       </div>`
                    : ''
                }

                ${
                  showSolution
                    ? `<div class="slot-card" style="border-right-color:var(--success);">
                         <strong>✨ الحل النموذجي:</strong>
                         ${renderCodeBlock(lab.solution_code || '', runnableLang || 'code')}
                         ${lab.explanation_ar ? `<p style="margin-top:6px;">${escapeHtml(lab.explanation_ar)}</p>` : ''}
                       </div>`
                    : ''
                }
              `
          }
        </div>
      </div>
    `;

    bindCopyButtons(container);

    container.querySelectorAll('#dojo-track-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTrackId = btn.dataset.trackId;
        revealedHints = 0;
        showSolution = false;
        runResult = null;
        draw();
      });
    });

    container.querySelectorAll('#dojo-level-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        levelFilter = btn.dataset.lvl;
        draw();
      });
    });

    container.querySelectorAll('.step-node[data-lab-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLabId = btn.dataset.labId;
        revealedHints = 0;
        showSolution = false;
        runResult = null;
        draw();
      });
    });

    const editor = container.querySelector('#dojo-editor');
    editor?.addEventListener('input', () => {
      if (lab) codeDrafts[lab.id] = editor.value;
    });

    container.querySelector('#dojo-reset-code')?.addEventListener('click', () => {
      if (!lab) return;
      codeDrafts[lab.id] = lab.starter_code || '';
      runResult = null;
      draw();
    });

    const executeCode = async (lang) => {
      const code = editor?.value || currentCode;
      try {
        runResult = await api.dojoRun(lang, code);
        draw();
      } catch (err) {
        showToast(`تعذر التشغيل: ${err.message}`, 'error');
      }
    };

    container.querySelector('#dojo-run-btn')?.addEventListener('click', () => {
      executeCode(runnableLang || 'python');
    });

    container.querySelector('#dojo-run-js-btn')?.addEventListener('click', () => {
      executeCode('javascript');
    });

    container.querySelector('#dojo-complete-btn')?.addEventListener('click', async () => {
      if (!lab) return;
      try {
        await api.dojoComplete(lab.id, editor?.value || currentCode);
        completedSet.add(lab.id);
        showToast('🎉 تم تسجيل إتمام التمرين!', 'success');
        draw();
      } catch (err) {
        showToast(`تعذر الحفظ: ${err.message}`, 'error');
      }
    });

    container.querySelector('#dojo-hint-btn')?.addEventListener('click', () => {
      if (!lab) return;
      revealedHints = Math.min((lab.hints_ar || []).length, revealedHints + 1);
      draw();
    });

    container.querySelector('#dojo-solution-btn')?.addEventListener('click', () => {
      showSolution = !showSolution;
      draw();
    });
  };

  draw();
}
