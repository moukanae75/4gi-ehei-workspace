import {
  api,
  bindCopyButtons,
  escapeHtml,
  renderCodeBlock,
  renderMarkdownSafe,
  showToast,
} from './api.js';

function getProgressMap(progress) {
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

function isStepMastered(entry) {
  if (!entry) return false;
  return entry.status === 'mastered' || entry.status === 'completed';
}

export function renderStepTutor(panel, detail, ctx) {
  const mod = detail.module || {};
  const modId = mod.id || mod.module_id;
  const chapters = detail.curriculum?.chapters || [];
  let progressMap = getProgressMap(detail.progress);

  const flatSteps = [];
  for (const ch of chapters) {
    for (const st of ch.steps || []) {
      flatSteps.push({ chapter: ch, step: st });
    }
  }

  if (flatSteps.length === 0) {
    panel.innerHTML = `<div class="glass-card">لا توجد دروس متدرجة مسجلة لهذه المادة حالياً.</div>`;
    return;
  }

  let freeReviewMode = false;
  let activeStepId =
    ctx.initialStepId && flatSteps.some((x) => x.step.id === ctx.initialStepId)
      ? ctx.initialStepId
      : (flatSteps.find((x) => !isStepMastered(progressMap[x.step.id])) || flatSteps[0]).step.id;

  // Per-step interactive state
  const stepExerciseState = {};

  const getUnlockedSet = () => {
    const unlocked = new Set();
    for (let i = 0; i < flatSteps.length; i++) {
      const sId = flatSteps[i].step.id;
      if (freeReviewMode || i === 0 || isStepMastered(progressMap[flatSteps[i - 1].step.id])) {
        unlocked.add(sId);
      } else {
        break;
      }
    }
    return unlocked;
  };

  const draw = () => {
    const unlocked = getUnlockedSet();
    if (!unlocked.has(activeStepId)) {
      activeStepId = flatSteps[0].step.id;
    }

    const currentIdx = flatSteps.findIndex((x) => x.step.id === activeStepId);
    const currentItem = flatSteps[currentIdx] || flatSteps[0];
    const ch = currentItem.chapter;
    const step = currentItem.step;
    const exercises = step.exercises || [];
    const stepDone = isStepMastered(progressMap[step.id]);

    if (!stepExerciseState[step.id]) {
      stepExerciseState[step.id] = {
        attempts: Number(progressMap[step.id]?.attempts || 0),
        usedRemediation: Boolean(progressMap[step.id]?.used_remediation),
        passedExercises: new Set(),
        activeRemediation: {}, // exId -> { failedOnce, passedRem, selectedOpt }
        mainFeedback: {}, // exId -> { selectedIdx, isCorrect }
      };
    }
    const stState = stepExerciseState[step.id];

    panel.innerHTML = `
      <div class="tutor-layout">
        <!-- Chapter Tree Sidebar -->
        <aside class="glass-card" style="padding:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
            <strong style="font-size:0.95rem;">🌳 مسار الدروس</strong>
            <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;cursor:pointer;">
              <input id="tutor-free-mode" type="checkbox" ${freeReviewMode ? 'checked' : ''} />
              <span>وضع المراجعة الحرة</span>
            </label>
          </div>
          <div class="chapter-tree">
            ${chapters
              .map(
                (c) => `
              <div class="chapter-box">
                <div class="chapter-title">${escapeHtml(c.title_ar || c.title_fr || c.id)}</div>
                ${(c.steps || [])
                  .map((s) => {
                    const isMastered = isStepMastered(progressMap[s.id]);
                    const isUnlocked = unlocked.has(s.id) || isMastered;
                    const isActive = s.id === step.id;
                    const icon = isMastered ? '✅' : isUnlocked ? '🔓' : '🔒';
                    return `
                      <button
                        class="step-node ${isActive ? 'active' : ''}"
                        data-step-id="${escapeHtml(s.id)}"
                        ${isUnlocked ? '' : 'disabled'}
                        type="button"
                      >
                        <span>${escapeHtml(s.title_ar || s.title_fr || s.id)}</span>
                        <span>${icon}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            `
              )
              .join('')}
          </div>
        </aside>

        <!-- Step Learning & Adaptive Remediation Area -->
        <div class="glass-card" style="display:flex;flex-direction:column;gap:16px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--border-color);padding-bottom:12px;">
            <div>
              <div class="section-subtitle">${escapeHtml(ch.title_ar || '')} · الخطوة ${currentIdx + 1} من ${flatSteps.length}</div>
              <h3 style="font-size:1.3rem;font-weight:800;">${escapeHtml(step.title_ar || step.title_fr || '')}</h3>
              ${step.title_fr ? `<div class="section-subtitle" dir="ltr" style="text-align:right;">${escapeHtml(step.title_fr)}</div>` : ''}
            </div>
            <span class="sem-badge" style="background:${stepDone ? 'var(--success-bg)' : 'var(--info-bg)'};color:${stepDone ? 'var(--success)' : 'var(--info)'};">
              ${stepDone ? '✅ متقنة' : '📖 قيد التعلم'}
            </span>
          </div>

          ${
            (ch.source_files || []).length > 0
              ? `<div>
                   <div class="section-subtitle" style="margin-bottom:6px;">📎 المصادر المرجعية لهذا المحور (انقر للمعاينة السريعة):</div>
                   <div class="pill-group">
                     ${ch.source_files
                       .map(
                         (sf) =>
                           `<button class="pill-btn tutor-preview-chip" data-path="${escapeHtml(sf)}" type="button" dir="ltr">${escapeHtml(sf.split('/').pop() || sf)}</button>`
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }

          ${
            (step.key_terms || []).length > 0
              ? `<div>
                   <div class="section-subtitle" style="margin-bottom:6px;">🔤 المصطلحات المفتاحية (FR / AR / EN):</div>
                   <div class="terms-strip">
                     ${step.key_terms
                       .map(
                         (t) => `
                       <div class="term-chip">
                         <strong dir="ltr" style="color:var(--accent-primary);">${escapeHtml(t.fr || '')}</strong>
                         <span>${escapeHtml(t.ar || '')}</span>
                         ${t.en ? `<span class="section-subtitle" dir="ltr" style="font-size:0.72rem;">${escapeHtml(t.en)}</span>` : ''}
                       </div>
                     `
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }

          <!-- Safe Markdown Explanation -->
          <div class="step-explanation" style="font-size:0.97rem;line-height:1.8;">
            ${renderMarkdownSafe(step.explanation_ar || '')}
          </div>

          <!-- Code Example -->
          ${
            step.code_example && step.code_example.code
              ? renderCodeBlock(
                  step.code_example.code,
                  step.code_example.language || 'text',
                  step.code_example.caption_ar || ''
                )
              : ''
          }

          <!-- Key Takeaways -->
          ${
            (step.key_takeaways_ar || []).length > 0
              ? `<div class="slot-card" style="border-right-color:var(--success);">
                   <strong>📌 خلاصة سريعة للحفظ:</strong>
                   <ul style="padding-right:20px;margin-top:6px;">
                     ${step.key_takeaways_ar.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}
                   </ul>
                 </div>`
              : ''
          }

          <!-- Exercises & Adaptive Remediation Loop -->
          <div style="border-top:1px solid var(--border-color);padding-top:16px;">
            <h4 style="font-size:1.05rem;font-weight:800;margin-bottom:12px;">🎯 تحقق من فهمك لفتح الخطوة التالية</h4>
            ${
              exercises.length === 0
                ? `<button id="tutor-mark-done-btn" class="btn-primary" type="button">✅ تأكيد إتقان هذه الخطوة</button>`
                : exercises
                    .map((ex, exIdx) => {
                      const exId = ex.id || `ex-${exIdx}`;
                      const fb = stState.mainFeedback[exId];
                      const remState = stState.activeRemediation[exId];
                      const isExPassed = stState.passedExercises.has(exId);
                      const rem = ex.remediation || null;
                      const remBlocked = rem && remState?.needsRemediation && !remState?.passedRemediation;

                      return `
                        <div class="glass-card" style="margin-bottom:14px;background:var(--bg-input);" data-ex-id="${escapeHtml(exId)}">
                          <div style="font-weight:800;margin-bottom:6px;">تمرين ${exIdx + 1}:</div>
                          ${ex.question_fr ? `<div class="fr-snippet">${escapeHtml(ex.question_fr)}</div>` : ''}
                          ${ex.question_ar ? `<p style="margin-bottom:10px;font-weight:600;">${escapeHtml(ex.question_ar)}</p>` : ''}

                          <div>
                            ${(ex.options || [])
                              .map((opt, optIdx) => {
                                let cls = 'mcq-option';
                                if (fb && fb.selectedIdx === optIdx) {
                                  cls += fb.isCorrect ? ' correct' : ' wrong';
                                }
                                return `
                                  <button
                                    class="${cls} tutor-ex-opt"
                                    data-ex-id="${escapeHtml(exId)}"
                                    data-opt-idx="${optIdx}"
                                    ${remBlocked || isExPassed ? 'disabled' : ''}
                                    type="button"
                                  >
                                    <span style="font-family:'Fira Code',monospace;font-weight:700;">${String.fromCharCode(65 + optIdx)}.</span>
                                    <span>${escapeHtml(opt)}</span>
                                  </button>
                                `;
                              })
                              .join('')}
                          </div>

                          ${
                            fb && !fb.isCorrect
                              ? `<div class="remediation-box">
                                   <div style="font-weight:800;margin-bottom:6px;">💡 تلميح توجيهي (بدون كشف الجواب النهائي):</div>
                                   <p style="margin-bottom:10px;">${escapeHtml(ex.hint_ar || 'أعد قراءة الشرح والمصطلحات ثم ركّز على الشرط في السؤال.')}</p>
                                   ${
                                     rem && remState?.needsRemediation
                                       ? `<div style="border-top:1px solid var(--warning-border);padding-top:10px;margin-top:8px;">
                                            <div style="font-weight:800;color:var(--text-primary);margin-bottom:6px;">🩺 تمرين علاجي سريع قبل إعادة المحاولة:</div>
                                            <div style="margin-bottom:8px;">${renderMarkdownSafe(rem.explanation_ar || '')}</div>
                                            ${rem.question_ar ? `<p style="font-weight:700;margin-bottom:8px;">${escapeHtml(rem.question_ar)}</p>` : ''}
                                            ${(rem.options || [])
                                              .map((ropt, rIdx) => {
                                                let rCls = 'mcq-option';
                                                if (remState.selectedRemIdx === rIdx) {
                                                  rCls += remState.passedRemediation ? ' correct' : ' wrong';
                                                }
                                                return `
                                                  <button
                                                    class="${rCls} tutor-rem-opt"
                                                    data-ex-id="${escapeHtml(exId)}"
                                                    data-rem-idx="${rIdx}"
                                                    ${remState.passedRemediation ? 'disabled' : ''}
                                                    type="button"
                                                  >
                                                    <span>• ${escapeHtml(ropt)}</span>
                                                  </button>
                                                `;
                                              })
                                              .join('')}
                                            ${
                                              remState.passedRemediation
                                                ? `<div style="color:var(--success);font-weight:700;margin-top:6px;">✓ أحسنت في التمرين العلاجي! يمكنك الآن إعادة اختيار الإجابة الصحيحة للسؤال الرئيسي أعلاه.</div>`
                                                : remState.selectedRemIdx !== undefined
                                                  ? `<div style="color:var(--danger);font-size:0.86rem;margin-top:6px;">حاول مرة أخرى في التمرين العلاجي لفهم الفكرة الأساسية.</div>`
                                                  : ''
                                            }
                                          </div>`
                                       : ''
                                   }
                                 </div>`
                              : ''
                          }

                          ${
                            isExPassed
                              ? `<div class="slot-card" style="border-right-color:var(--success);margin-top:10px;background:var(--success-bg);">
                                   <strong style="color:var(--success);">✅ إجابة صحيحة!</strong>
                                   <div>${renderMarkdownSafe(ex.explanation_ar || 'ممتاز!')}</div>
                                 </div>`
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          <!-- Next Step CTA -->
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <button id="tutor-prev-step" class="btn-glass btn-sm" ${currentIdx === 0 ? 'disabled' : ''} type="button">→ الخطوة السابقة</button>
            ${
              currentIdx < flatSteps.length - 1
                ? `<button id="tutor-next-step" class="btn-primary btn-sm" ${unlocked.has(flatSteps[currentIdx + 1].step.id) ? '' : 'disabled'} type="button">الخطوة التالية ←</button>`
                : `<span class="sem-badge" style="background:var(--success-bg);color:var(--success);">🎓 وصلت إلى آخر خطوة في المادة!</span>`
            }
          </div>
        </div>
      </div>
    `;

    bindCopyButtons(panel);

    panel.querySelector('#tutor-free-mode')?.addEventListener('change', (e) => {
      freeReviewMode = e.target.checked;
      draw();
    });

    panel.querySelectorAll('.step-node[data-step-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStepId = btn.dataset.stepId;
        draw();
      });
    });

    panel.querySelectorAll('.tutor-preview-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (ctx.onOpenPreviewModal) {
          ctx.onOpenPreviewModal(chip.dataset.path);
        }
      });
    });

    const persistStepMastery = async () => {
      try {
        const attemptsCount = Math.max(1, stState.attempts);
        const score = stState.usedRemediation ? 80 : 100;
        await api.saveStepProgress({
          module_id: modId,
          step_id: step.id,
          status: 'mastered',
          score,
          attempts: attemptsCount,
          used_remediation: stState.usedRemediation,
        });
        progressMap[step.id] = {
          step_id: step.id,
          status: 'mastered',
          score,
          attempts: attemptsCount,
          used_remediation: stState.usedRemediation,
        };
        showToast('🎉 تم إتقان الخطوة وفتح الخطوة التالية!', 'success');
        if (ctx.onProgressSaved) await ctx.onProgressSaved();
        draw();
      } catch (err) {
        showToast(`تعذر حفظ التقدم: ${err.message}`, 'error');
      }
    };

    panel.querySelector('#tutor-mark-done-btn')?.addEventListener('click', persistStepMastery);

    panel.querySelectorAll('.tutor-ex-opt').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const exId = btn.dataset.exId;
        const optIdx = Number(btn.dataset.optIdx);
        const ex = exercises.find((item, i) => (item.id || `ex-${i}`) === exId);
        if (!ex) return;

        stState.attempts += 1;
        const isCorrect = optIdx === Number(ex.correct_index);
        stState.mainFeedback[exId] = { selectedIdx: optIdx, isCorrect };

        if (isCorrect) {
          stState.passedExercises.add(exId);
          if (stState.passedExercises.size >= exercises.length) {
            await persistStepMastery();
            return;
          }
        } else {
          stState.usedRemediation = true;
          if (ex.remediation) {
            stState.activeRemediation[exId] = {
              needsRemediation: true,
              passedRemediation: false,
            };
          }
        }
        draw();
      });
    });

    panel.querySelectorAll('.tutor-rem-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exId = btn.dataset.exId;
        const rIdx = Number(btn.dataset.remIdx);
        const ex = exercises.find((item, i) => (item.id || `ex-${i}`) === exId);
        if (!ex || !ex.remediation) return;

        const passed = rIdx === Number(ex.remediation.correct_index);
        stState.activeRemediation[exId] = {
          needsRemediation: !passed,
          passedRemediation: passed,
          selectedRemIdx: rIdx,
        };
        if (passed) {
          // Clear wrong feedback so student can re-attempt the main question
          delete stState.mainFeedback[exId];
          showToast('أحسنت! أعد الآن محاولة السؤال الرئيسي.', 'success');
        }
        draw();
      });
    });

    panel.querySelector('#tutor-prev-step')?.addEventListener('click', () => {
      if (currentIdx > 0) {
        activeStepId = flatSteps[currentIdx - 1].step.id;
        draw();
      }
    });

    panel.querySelector('#tutor-next-step')?.addEventListener('click', () => {
      if (currentIdx < flatSteps.length - 1) {
        activeStepId = flatSteps[currentIdx + 1].step.id;
        draw();
      }
    });
  };

  draw();
}
