import { api, escapeHtml, formatSeconds, renderMarkdownSafe, showToast } from './api.js';

export function renderExamSim(panel, detail, ctx) {
  const mod = detail.module || {};
  const modId = mod.id || mod.module_id;
  const exam = detail.curriculum?.mock_exam || {};
  const questions = exam.questions || [];

  if (questions.length === 0) {
    panel.innerHTML = `<div class="glass-card">لا يوجد امتحان تجريبي مبرمج لهذه المادة بعد.</div>`;
    return;
  }

  const totalSecInitial = Math.max(60, Number(exam.duration_minutes || 45) * 60);
  let remainingSec = totalSecInitial;
  let timerRunning = false;
  let timerHandle = null;
  let submitted = false;

  const mcqAnswers = {};
  const openDrafts = {};
  const openSelfScores = {};
  const decoderOpen = new Set();

  const stopTimer = () => {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
    timerRunning = false;
  };

  const computeTotalPoints = () => {
    const declared = Number(exam.total_points || 0);
    if (declared > 0) return declared;
    return questions.reduce((acc, q) => acc + Number(q.points || 2), 0);
  };

  const draw = () => {
    const totalPoints = computeTotalPoints();
    let earnedScore = 0;

    if (submitted) {
      for (const q of questions) {
        const pts = Number(q.points || 2);
        if (q.type === 'open_case') {
          earnedScore += Math.min(pts, Math.max(0, Number(openSelfScores[q.id] ?? 0)));
        } else if (mcqAnswers[q.id] === Number(q.correct_index)) {
          earnedScore += pts;
        }
      }
    }

    panel.innerHTML = `
      <div class="glass-card" style="display:flex;flex-direction:column;gap:18px;">
        <div class="section-header" style="margin-bottom:0;">
          <div>
            <h3 class="section-title">📝 ${escapeHtml(exam.title_ar || 'محاكي الامتحان الرسمي')}</h3>
            ${exam.title_fr ? `<p class="section-subtitle" dir="ltr" style="text-align:right;">${escapeHtml(exam.title_fr)}</p>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="pomodoro-widget">
              <span>⏱️</span>
              <span id="exam-timer-val" class="pomo-time" dir="ltr">${formatSeconds(remainingSec)}</span>
              <button id="exam-timer-toggle" class="pomo-btn" type="button">${timerRunning ? '⏸ إيقاف' : '▶ بدء المؤقت'}</button>
            </div>
            <span class="res-badge">العلامة الكاملة: ${totalPoints}</span>
          </div>
        </div>

        ${
          submitted
            ? `<div class="slot-card" style="border-right-color:var(--success);background:var(--success-bg);">
                 <strong style="font-size:1.1rem;">🏁 النتيجة النهائية: ${earnedScore} / ${totalPoints} (${Math.round((earnedScore / totalPoints) * 100)}%)</strong>
                 <span class="section-subtitle">تم حفظ النتيجة في سجل الامتحانات الخاص بك.</span>
               </div>`
            : ''
        }

        <div style="display:flex;flex-direction:column;gap:16px;">
          ${questions
            .map((q, idx) => {
              const pts = Number(q.points || 2);
              const isDecoderShown = decoderOpen.has(q.id);
              const isOpen = q.type === 'open_case';
              const userMcq = mcqAnswers[q.id];
              const isCorrectMcq = submitted && !isOpen && userMcq === Number(q.correct_index);

              return `
                <article class="glass-card" style="background:var(--bg-input);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                    <strong>سؤال ${idx + 1} (${pts} ن)</strong>
                    ${
                      q.decoder
                        ? `<button class="btn-glass btn-sm exam-decoder-btn" data-qid="${escapeHtml(q.id)}" type="button">
                             🔍 ${isDecoderShown ? 'إخفاء مفكك السؤال' : 'تفكيك السؤال الفرنسي'}
                           </button>`
                        : ''
                    }
                  </div>

                  ${
                    q.decoder && isDecoderShown
                      ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:10px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border-glow);">
                           <span class="decoder-pill dec-verbe">الفعل (Verbe): ${escapeHtml(q.decoder.verbe || '-')}</span>
                           <span class="decoder-pill dec-entite">الكيان (Entité): ${escapeHtml(q.decoder.entite || '-')}</span>
                           <span class="decoder-pill dec-condition">الشرط (Condition): ${escapeHtml(q.decoder.condition || '-')}</span>
                         </div>`
                      : ''
                  }

                  ${q.question_fr ? `<div class="fr-snippet">${escapeHtml(q.question_fr)}</div>` : ''}
                  ${q.question_ar ? `<p style="margin-bottom:12px;font-weight:600;">${escapeHtml(q.question_ar)}</p>` : ''}

                  ${
                    !isOpen
                      ? `<div>
                           ${(q.options || [])
                             .map((opt, optIdx) => {
                               let cls = 'mcq-option';
                               if (!submitted && userMcq === optIdx) {
                                 cls += ' active';
                               }
                               if (submitted) {
                                 if (optIdx === Number(q.correct_index)) cls += ' correct';
                                 else if (userMcq === optIdx) cls += ' wrong';
                               }
                               return `
                                 <button
                                   class="${cls} exam-mcq-opt"
                                   data-qid="${escapeHtml(q.id)}"
                                   data-opt="${optIdx}"
                                   style="${!submitted && userMcq === optIdx ? 'border-color:var(--accent-primary);background:rgba(99,102,241,0.18);' : ''}"
                                   ${submitted ? 'disabled' : ''}
                                   type="button"
                                 >
                                   <span style="font-family:'Fira Code',monospace;font-weight:700;">${String.fromCharCode(65 + optIdx)}.</span>
                                   <span>${escapeHtml(opt)}</span>
                                 </button>
                               `;
                             })
                             .join('')}
                         </div>`
                      : `<div style="display:flex;flex-direction:column;gap:10px;">
                           <textarea
                             class="code-editor exam-open-draft"
                             data-qid="${escapeHtml(q.id)}"
                             style="min-height:110px;direction:rtl;text-align:right;font-family:inherit;"
                             placeholder="اكتب تحليلك أو إجابتك هنا قبل مقارنة الحل النموذجي..."
                           >${escapeHtml(openDrafts[q.id] || '')}</textarea>
                           <details ${submitted ? 'open' : ''}>
                             <summary style="cursor:pointer;font-weight:700;color:var(--accent-primary);">📖 عرض سلم التنقيط والإجابة النموذجية</summary>
                             <div style="margin-top:10px;padding:12px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border-color);">
                               ${
                                 (q.rubric_ar || []).length
                                   ? `<div style="margin-bottom:8px;">
                                        <strong>سلم التنقيط:</strong>
                                        <ul style="padding-right:18px;margin-top:4px;">
                                          ${q.rubric_ar.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
                                        </ul>
                                      </div>`
                                   : ''
                               }
                               ${
                                 q.model_answer
                                   ? `<div><strong>الإجابة النموذجية:</strong><div style="margin-top:4px;">${renderMarkdownSafe(q.model_answer)}</div></div>`
                                   : ''
                               }
                             </div>
                           </details>
                           <label style="display:flex;align-items:center;gap:10px;font-size:0.88rem;">
                             <span>التقييم الذاتي (من ${pts}):</span>
                             <input
                               type="number"
                               min="0"
                               max="${pts}"
                               step="0.5"
                               value="${Number(openSelfScores[q.id] ?? 0)}"
                               class="exam-open-score"
                               data-qid="${escapeHtml(q.id)}"
                               style="width:80px;padding:5px 8px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);"
                               ${submitted ? 'disabled' : ''}
                             />
                           </label>
                         </div>`
                  }

                  ${
                    submitted && q.correction_ar
                      ? `<div class="slot-card" style="margin-top:10px;border-right-color:${isOpen || isCorrectMcq ? 'var(--success)' : 'var(--danger)'};">
                           <strong>التصحيح:</strong>
                           <div>${renderMarkdownSafe(q.correction_ar)}</div>
                         </div>`
                      : ''
                  }
                </article>
              `;
            })
            .join('')}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${
            !submitted
              ? `<button id="exam-submit-btn" class="btn-primary" type="button">✅ تسليم الامتحان وحساب النتيجة</button>`
              : `<button id="exam-retry-btn" class="btn-glass" type="button">🔄 إعادة المحاولة</button>`
          }
        </div>
      </div>
    `;

    panel.querySelector('#exam-timer-toggle')?.addEventListener('click', () => {
      if (timerRunning) {
        stopTimer();
        draw();
      } else {
        timerRunning = true;
        timerHandle = setInterval(() => {
          remainingSec = Math.max(0, remainingSec - 1);
          const el = panel.querySelector('#exam-timer-val');
          if (el) el.textContent = formatSeconds(remainingSec);
          if (remainingSec === 0) {
            stopTimer();
            showToast('⏰ انتهى وقت الامتحان!', 'info');
          }
        }, 1000);
        draw();
      }
    });

    panel.querySelectorAll('.exam-decoder-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        if (decoderOpen.has(qid)) decoderOpen.delete(qid);
        else decoderOpen.add(qid);
        draw();
      });
    });

    panel.querySelectorAll('.exam-mcq-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        mcqAnswers[btn.dataset.qid] = Number(btn.dataset.opt);
        draw();
      });
    });

    panel.querySelectorAll('.exam-open-draft').forEach((ta) => {
      ta.addEventListener('input', () => {
        openDrafts[ta.dataset.qid] = ta.value;
      });
    });

    panel.querySelectorAll('.exam-open-score').forEach((inp) => {
      inp.addEventListener('change', () => {
        openSelfScores[inp.dataset.qid] = Number(inp.value || 0);
      });
    });

    panel.querySelector('#exam-submit-btn')?.addEventListener('click', async () => {
      stopTimer();
      submitted = true;
      let score = 0;
      const details = {};
      for (const q of questions) {
        const pts = Number(q.points || 2);
        if (q.type === 'open_case') {
          const val = Math.min(pts, Math.max(0, Number(openSelfScores[q.id] ?? 0)));
          score += val;
          details[q.id] = { type: 'open_case', score: val };
        } else {
          const correct = mcqAnswers[q.id] === Number(q.correct_index);
          if (correct) score += pts;
          details[q.id] = { type: 'mcq', selected: mcqAnswers[q.id], correct };
        }
      }
      const durationSec = Math.max(1, totalSecInitial - remainingSec);
      try {
        await api.saveExamProgress({
          module_id: modId,
          score,
          total_points: totalPoints,
          duration_sec: durationSec,
          details,
        });
        showToast(`تم تسجيل نتيجتك: ${score} / ${totalPoints} ✓`, 'success');
        if (ctx.onExamSaved) await ctx.onExamSaved();
      } catch (err) {
        showToast(`تم التصحيح محلياً (تعذر الحفظ: ${err.message})`, 'error');
      }
      draw();
    });

    panel.querySelector('#exam-retry-btn')?.addEventListener('click', () => {
      submitted = false;
      remainingSec = totalSecInitial;
      Object.keys(mcqAnswers).forEach((k) => delete mcqAnswers[k]);
      draw();
    });
  };

  draw();
}
