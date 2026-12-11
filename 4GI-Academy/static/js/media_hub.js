import {
  api,
  bindCopyButtons,
  escapeHtml,
  formatSeconds,
  formatTimestamp,
  renderCodeBlock,
  resourceFileUrl,
  showToast,
} from './api.js';

function classifyFilter(resType, filter) {
  if (filter === 'ALL') return true;
  if (filter === 'code_data') {
    return resType === 'code' || resType === 'data' || resType === 'other';
  }
  return resType === filter;
}

function fileIcon(type) {
  switch (type) {
    case 'document':
      return '📄';
    case 'image':
      return '🖼️';
    case 'audio':
      return '🎧';
    case 'code':
      return '💻';
    case 'data':
      return '📊';
    default:
      return '📁';
  }
}

export function renderMediaHub(panel, detail, ctx) {
  const mod = detail.module || {};
  const modId = mod.id || mod.module_id;
  let resources = Array.isArray(detail.resources) ? detail.resources : [];
  let notes = Array.isArray(detail.notes) ? detail.notes : [];

  let typeFilter = 'ALL';
  let searchFilter = '';
  let selectedResource = resources[0] || null;
  let previewPageStart = 1;
  const PAGE_WINDOW = 25;

  // Voice Recorder state
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecording = false;
  let recordTimer = null;
  let recordSeconds = 0;

  const renderPreviewBody = async (viewerEl, res) => {
    if (!viewerEl || !res) return;
    const relPath = res.rel_path || res.path;
    const ext = String(res.ext || relPath.split('.').pop() || '').toLowerCase().replace(/^\./, '');
    const fileUrl = resourceFileUrl(relPath);

    if (res.type === 'image') {
      viewerEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;align-items:center;">
          <img src="${escapeHtml(fileUrl)}" alt="${escapeHtml(res.name || relPath)}" style="max-width:100%;max-height:420px;border-radius:12px;border:1px solid var(--border-color);cursor:zoom-in;" id="mh-img-preview" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="mh-open-lightbox" class="btn-primary btn-sm" type="button">🔍 تكبير وتدوير في المعرض</button>
            <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener" class="btn-glass btn-sm">فتح الصورة ↗</a>
          </div>
        </div>
      `;
      const openLb = () => {
        if (ctx.onOpenLightbox) ctx.onOpenLightbox(fileUrl, res.name || relPath);
      };
      viewerEl.querySelector('#mh-open-lightbox')?.addEventListener('click', openLb);
      viewerEl.querySelector('#mh-img-preview')?.addEventListener('click', openLb);
      return;
    }

    if (res.type === 'audio') {
      const resNotes = notes.filter((n) => n.resource_path === relPath);
      viewerEl.innerHTML = `
        <div class="audio-pro-card">
          <audio id="mh-audio-el" controls src="${escapeHtml(fileUrl)}" style="width:100%;"></audio>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div class="pill-group">
              <button class="btn-glass btn-sm mh-skip" data-delta="-10" type="button">⏪ -10ث</button>
              <button class="btn-glass btn-sm mh-skip" data-delta="10" type="button">+10ث ⏩</button>
            </div>
            <div class="pill-group">
              ${[0.75, 1, 1.25, 1.5, 2]
                .map(
                  (spd) =>
                    `<button class="pill-btn mh-speed ${spd === 1 ? 'active' : ''}" data-speed="${spd}" type="button" dir="ltr">${spd}x</button>`
                )
                .join('')}
            </div>
          </div>

          <form id="mh-audio-note-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
            <input id="mh-audio-note-input" type="text" placeholder="أضف علامة زمنية أو تلخيصاً عند اللحظة الحالية..." style="flex:1;min-width:200px;padding:8px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" required />
            <button class="btn-primary btn-sm" type="submit">📌 حفظ عند الوقت الحالي</button>
          </form>

          <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">
            <strong style="font-size:0.88rem;">🔖 العلامات الزمنية المحفوظة (${resNotes.length}):</strong>
            ${
              resNotes.length === 0
                ? `<span class="section-subtitle">لا توجد علامات زمنية لهذا الملف الصوتي بعد.</span>`
                : resNotes
                    .map(
                      (n) => `
                  <div class="resource-row" style="padding:8px 10px;">
                    <button class="btn-glass btn-sm mh-seek-note" data-sec="${Number(n.timestamp_sec || 0)}" type="button" dir="ltr">
                      ⏱️ ${formatSeconds(n.timestamp_sec || 0)}
                    </button>
                    <span style="flex:1;margin:0 8px;">${escapeHtml(n.content)}</span>
                    <button class="btn-danger-soft btn-sm mh-del-note" data-id="${escapeHtml(n.id)}" type="button">✕</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>

          <div id="mh-transcript-box" class="transcript-panel">
            <div class="section-subtitle">جاري التحقق من النص المفرّغ للحصة...</div>
          </div>
        </div>
      `;

      const audioEl = viewerEl.querySelector('#mh-audio-el');
      viewerEl.querySelectorAll('.mh-skip').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!audioEl) return;
          audioEl.currentTime = Math.max(0, audioEl.currentTime + Number(btn.dataset.delta));
        });
      });

      viewerEl.querySelectorAll('.mh-speed').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!audioEl) return;
          audioEl.playbackRate = Number(btn.dataset.speed);
          viewerEl.querySelectorAll('.mh-speed').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });

      viewerEl.querySelectorAll('.mh-seek-note').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!audioEl) return;
          audioEl.currentTime = Number(btn.dataset.sec || 0);
          audioEl.play().catch(() => {});
        });
      });

      viewerEl.querySelector('#mh-audio-note-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = viewerEl.querySelector('#mh-audio-note-input');
        const content = inp?.value.trim();
        if (!content) return;
        const ts = audioEl ? Math.floor(audioEl.currentTime || 0) : 0;
        try {
          const created = await api.createNote({
            module_id: modId,
            resource_path: relPath,
            timestamp_sec: ts,
            content,
          });
          notes.unshift(created.note || created);
          showToast(`تم حفظ العلامة عند ${formatSeconds(ts)} ✓`, 'success');
          renderPreviewBody(viewerEl, res);
        } catch (err) {
          showToast(`تعذر حفظ العلامة: ${err.message}`, 'error');
        }
      });

      viewerEl.querySelectorAll('.mh-del-note').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await api.deleteNote(btn.dataset.id);
            notes = notes.filter((n) => String(n.id) !== String(btn.dataset.id));
            renderPreviewBody(viewerEl, res);
          } catch (err) {
            showToast(`تعذر الحذف: ${err.message}`, 'error');
          }
        });
      });

      const transcriptBox = viewerEl.querySelector('#mh-transcript-box');
      if (transcriptBox) {
        (async () => {
          try {
            const tr = await api.transcript(relPath);
            // Ignore stale response if user switched to another resource
            const currentRel = selectedResource?.rel_path || selectedResource?.path;
            if (currentRel !== relPath) return;

            const segments = Array.isArray(tr?.segments) ? tr.segments : [];
            if (!tr?.available || segments.length === 0) {
              transcriptBox.innerHTML = `<span class="section-subtitle">لا يوجد نص مفرّغ لهذا التسجيل بعد</span>`;
              return;
            }

            let filterQ = '';
            let activeSegIdx = -1;

            const renderSegmentsList = () => {
              const listEl = transcriptBox.querySelector('#mh-transcript-list');
              if (!listEl) return;
              const needle = filterQ.trim().toLowerCase();
              const filtered = segments
                .map((seg, idx) => ({ seg, idx }))
                .filter(({ seg }) => !needle || String(seg.text || '').toLowerCase().includes(needle));

              const countEl = transcriptBox.querySelector('#mh-transcript-count');
              if (countEl) countEl.textContent = `${filtered.length} / ${segments.length}`;

              if (filtered.length === 0) {
                listEl.innerHTML = `<div class="section-subtitle" style="padding:10px;">لا توجد مقاطع مطابقة للبحث.</div>`;
                return;
              }

              listEl.innerHTML = filtered
                .map(({ seg, idx }) => {
                  const start = Number(seg.start || 0);
                  const end = Number(seg.end || start);
                  const isAct = idx === activeSegIdx;
                  return `
                    <button
                      class="transcript-seg ${isAct ? 'active' : ''}"
                      data-seg-idx="${idx}"
                      data-start="${start}"
                      data-end="${end}"
                      type="button"
                    >
                      <span class="transcript-ts" dir="ltr">[${formatTimestamp(start)}]</span>
                      <span class="transcript-text" dir="auto">${escapeHtml(seg.text || '')}</span>
                    </button>
                  `;
                })
                .join('');

              listEl.querySelectorAll('.transcript-seg').forEach((btn) => {
                btn.addEventListener('click', () => {
                  const targetSec = Number(btn.dataset.start || 0);
                  activeSegIdx = Number(btn.dataset.segIdx);
                  if (audioEl) {
                    audioEl.currentTime = targetSec;
                    audioEl.play().catch(() => {});
                  }
                  listEl.querySelectorAll('.transcript-seg').forEach((b) => {
                    b.classList.toggle('active', Number(b.dataset.segIdx) === activeSegIdx);
                  });
                });
              });
            };

            transcriptBox.innerHTML = `
              <div class="transcript-header">
                <strong style="font-size:0.92rem;">📝 النص المفرّغ للحصة (قابل للبحث والقفز الزمني)</strong>
                <div style="display:flex;gap:6px;align-items:center;">
                  <span id="mh-transcript-count" class="res-badge" dir="ltr">${segments.length} / ${segments.length}</span>
                  ${tr.model ? `<span class="res-badge" dir="ltr">${escapeHtml(tr.model)}</span>` : ''}
                </div>
              </div>
              <input
                id="mh-transcript-search"
                class="transcript-search"
                type="search"
                placeholder="ابحث داخل كلام الأستاذ..."
              />
              <div id="mh-transcript-list" class="transcript-list"></div>
            `;

            renderSegmentsList();

            transcriptBox.querySelector('#mh-transcript-search')?.addEventListener('input', (e) => {
              filterQ = e.target.value;
              renderSegmentsList();
            });

            if (audioEl) {
              audioEl.addEventListener('timeupdate', () => {
                const nowSec = audioEl.currentTime || 0;
                let foundIdx = -1;
                for (let i = 0; i < segments.length; i++) {
                  const st = Number(segments[i].start || 0);
                  const en = Number(segments[i].end || st);
                  if (nowSec >= st && nowSec <= en) {
                    foundIdx = i;
                    break;
                  }
                  if (nowSec >= st) {
                    foundIdx = i;
                  } else {
                    break;
                  }
                }
                if (foundIdx !== activeSegIdx) {
                  activeSegIdx = foundIdx;
                  const listEl = transcriptBox.querySelector('#mh-transcript-list');
                  if (!listEl) return;
                  let activeBtn = null;
                  listEl.querySelectorAll('.transcript-seg').forEach((b) => {
                    const match = Number(b.dataset.segIdx) === activeSegIdx;
                    b.classList.toggle('active', match);
                    if (match) activeBtn = b;
                  });
                  if (activeBtn) {
                    activeBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                  }
                }
              });
            }
          } catch {
            const currentRel = selectedResource?.rel_path || selectedResource?.path;
            if (currentRel === relPath) {
              transcriptBox.innerHTML = `<span class="section-subtitle">لا يوجد نص مفرّغ لهذا التسجيل بعد</span>`;
            }
          }
        })();
      }
      return;
    }

    if (ext === 'pdf') {
      viewerEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener" class="btn-glass btn-sm">فتح PDF في نافذة مستقلة ↗</a>
            <button id="mh-pdf-extract-btn" class="btn-primary btn-sm" type="button">📝 استخراج النص للقراءة السريعة</button>
          </div>
          <iframe class="viewer-frame" src="${escapeHtml(fileUrl)}" title="${escapeHtml(res.name || relPath)}"></iframe>
          <div id="mh-pdf-extracted"></div>
        </div>
      `;
      viewerEl.querySelector('#mh-pdf-extract-btn')?.addEventListener('click', async () => {
        const target = viewerEl.querySelector('#mh-pdf-extracted');
        if (!target) return;
        target.innerHTML = `<div class="section-subtitle">جاري استخراج النص...</div>`;
        try {
          const data = await api.previewResource(relPath, previewPageStart, previewPageStart + PAGE_WINDOW - 1);
          const pages = data.pages || [];
          target.innerHTML = pages.length
            ? pages
                .map(
                  (p, i) => `
                  <div class="slot-card" style="margin-top:8px;">
                    <span class="slot-time">صفحة ${p.page || previewPageStart + i}</span>
                    <pre style="white-space:pre-wrap;font-family:inherit;font-size:0.86rem;">${escapeHtml(p.text || p.content || '')}</pre>
                  </div>
                `
                )
                .join('')
            : `<pre style="white-space:pre-wrap;">${escapeHtml(data.text || 'لا يوجد نص مستخرج')}</pre>`;
        } catch (err) {
          target.innerHTML = `<div class="section-subtitle">تعذر الاستخراج: ${escapeHtml(err.message)}</div>`;
        }
      });
      return;
    }

    // Structured preview for PPTX, DOCX, IPYNB, MD, Code, CSV, JSON, TXT
    viewerEl.innerHTML = `<div class="loading-state" style="padding:30px;"><div class="spinner"></div><p>جاري قراءة محتوى الملف...</p></div>`;
    try {
      const data = await api.previewResource(relPath, previewPageStart, previewPageStart + PAGE_WINDOW - 1);
      const blocks = [];

      if (Array.isArray(data.slides) && data.slides.length > 0) {
        blocks.push(
          data.slides
            .map(
              (sl, idx) => `
              <div class="slot-card" style="margin-bottom:10px;border-right-color:var(--accent-primary);">
                <span class="slot-time">شريحة ${sl.slide || sl.number || idx + 1}</span>
                ${sl.title ? `<strong>${escapeHtml(sl.title)}</strong>` : ''}
                <pre style="white-space:pre-wrap;font-family:inherit;font-size:0.88rem;direction:ltr;text-align:left;">${escapeHtml(sl.text || (sl.bullets || []).join('\n') || '')}</pre>
              </div>
            `
            )
            .join('')
        );
      } else if (Array.isArray(data.pages) && data.pages.length > 0) {
        blocks.push(
          data.pages
            .map(
              (p, idx) => `
              <div class="slot-card" style="margin-bottom:10px;">
                <span class="slot-time">صفحة ${p.page || previewPageStart + idx}</span>
                <pre style="white-space:pre-wrap;font-family:inherit;font-size:0.86rem;direction:ltr;text-align:left;">${escapeHtml(p.text || p.content || '')}</pre>
              </div>
            `
            )
            .join('')
        );
      } else if (Array.isArray(data.paragraphs) && data.paragraphs.length > 0) {
        blocks.push(
          `<div class="slot-card" style="direction:ltr;text-align:left;">
             ${data.paragraphs.map((p) => `<p style="margin-bottom:6px;">${escapeHtml(typeof p === 'string' ? p : p.text || '')}</p>`).join('')}
           </div>`
        );
      } else if (Array.isArray(data.cells) && data.cells.length > 0) {
        blocks.push(
          data.cells
            .map((cell, idx) => {
              const ctype = cell.cell_type || cell.type || 'code';
              const src = Array.isArray(cell.source) ? cell.source.join('') : cell.source || cell.text || '';
              if (ctype === 'markdown') {
                return `<div class="slot-card" style="margin-bottom:8px;">${escapeHtml(src)}</div>`;
              }
              return renderCodeBlock(src, 'python', `خلية ${idx + 1}`);
            })
            .join('')
        );
      } else if (data.text) {
        blocks.push(renderCodeBlock(data.text, ext || 'text'));
      } else {
        blocks.push(`<p class="section-subtitle">لا يتوفر نص قابل للعرض، يمكنك فتح الملف مباشرة.</p>`);
      }

      const pageCount = Number(data.page_count || 0);
      const navHtml =
        pageCount > PAGE_WINDOW
          ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
               <button id="mh-prev-pages" class="btn-glass btn-sm" ${previewPageStart <= 1 ? 'disabled' : ''} type="button">السابق</button>
               <span class="section-subtitle" dir="ltr">Pages ${previewPageStart} - ${Math.min(pageCount, previewPageStart + PAGE_WINDOW - 1)} / ${pageCount}</span>
               <button id="mh-next-pages" class="btn-glass btn-sm" ${previewPageStart + PAGE_WINDOW > pageCount ? 'disabled' : ''} type="button">التالي</button>
             </div>`
          : '';

      viewerEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <strong dir="ltr">${escapeHtml(data.title || res.name || relPath)}</strong>
          <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener" class="btn-glass btn-sm">تحميل / فتح ↗</a>
        </div>
        ${navHtml}
        <div style="max-height:500px;overflow-y:auto;">${blocks.join('')}</div>
      `;

      bindCopyButtons(viewerEl);
      viewerEl.querySelector('#mh-prev-pages')?.addEventListener('click', () => {
        previewPageStart = Math.max(1, previewPageStart - PAGE_WINDOW);
        renderPreviewBody(viewerEl, res);
      });
      viewerEl.querySelector('#mh-next-pages')?.addEventListener('click', () => {
        previewPageStart += PAGE_WINDOW;
        renderPreviewBody(viewerEl, res);
      });
    } catch (err) {
      viewerEl.innerHTML = `
        <div class="slot-card" style="border-right-color:var(--warning);">
          <strong>تعذرت المعاينة النصية: ${escapeHtml(err.message)}</strong>
          <a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener" class="btn-glass btn-sm" style="margin-top:8px;align-self:flex-start;">فتح الملف الأصلي ↗</a>
        </div>
      `;
    }
  };

  const draw = () => {
    const filtered = resources.filter((r) => {
      if (!classifyFilter(r.type, typeFilter)) return false;
      if (searchFilter) {
        const hay = `${r.name || ''} ${r.rel_path || r.path || ''}`.toLowerCase();
        if (!hay.includes(searchFilter.toLowerCase())) return false;
      }
      return true;
    });

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:18px;">
        <!-- Upload & Voice Recorder Bar -->
        <div class="glass-card" style="display:grid;grid-template-columns:1.2fr 1fr;gap:16px;align-items:center;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <strong>📤 رفع ملفات جديدة (PDF، صور، صوت، كود)</strong>
              <select id="mh-upload-category" style="padding:5px 10px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-input);">
                <option value="cours">cours (الدروس)</option>
                <option value="TP">TP (الأشغال التطبيقية)</option>
                <option value="exam">exam (الامتحانات)</option>
                <option value="images">images (الصور)</option>
                <option value="audio">audio (الصوتيات)</option>
              </select>
            </div>
            <div id="mh-dropzone" class="dropzone" tabindex="0">
              <div>اسحب الملفات وأفلتها هنا، أو انقر للاختيار من جهازك</div>
              <input id="mh-file-input" type="file" class="hidden" />
            </div>
          </div>

          <div class="slot-card" style="border-right-color:var(--accent-secondary);gap:10px;">
            <strong>🎙️ مسجل الصوت المباشر (ملاحظات المحاضرات)</strong>
            <p class="section-subtitle">سجّل شرح الأستاذ أو ملخصك الصوتي وسيتم حفظه مباشرة في مجلد الصوتيات.</p>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <button id="mh-rec-toggle" class="${isRecording ? 'btn-danger-soft' : 'btn-primary'} btn-sm" type="button">
                ${isRecording ? `⏹️ إيقاف وحفظ (${formatSeconds(recordSeconds)})` : '🎙️ بدء التسجيل الصوتي'}
              </button>
            </div>
          </div>
        </div>

        <!-- Filter & Split Browser/Viewer -->
        <div class="media-grid">
          <div class="glass-card">
            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;">
              <div class="pill-group" id="mh-type-pills">
                <button class="pill-btn ${typeFilter === 'ALL' ? 'active' : ''}" data-type="ALL" type="button">الكل (${resources.length})</button>
                <button class="pill-btn ${typeFilter === 'document' ? 'active' : ''}" data-type="document" type="button">📄 مستندات</button>
                <button class="pill-btn ${typeFilter === 'image' ? 'active' : ''}" data-type="image" type="button">🖼️ صور</button>
                <button class="pill-btn ${typeFilter === 'audio' ? 'active' : ''}" data-type="audio" type="button">🎧 صوتيات</button>
                <button class="pill-btn ${typeFilter === 'code_data' ? 'active' : ''}" data-type="code_data" type="button">💻 كود وبيانات</button>
              </div>
              <input id="mh-filter-search" type="search" value="${escapeHtml(searchFilter)}" placeholder="تصفية الملفات بالاسم..." style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-input);" />
            </div>

            <div class="resource-list">
              ${
                filtered.length === 0
                  ? `<div class="section-subtitle" style="padding:18px;text-align:center;">لا توجد موارد مطابقة في هذا التصنيف.</div>`
                  : filtered
                      .map((r, i) => {
                        const rel = r.rel_path || r.path;
                        const isSel = selectedResource && (selectedResource.rel_path || selectedResource.path) === rel;
                        return `
                          <div class="resource-row ${isSel ? 'active' : ''}" data-res-idx="${i}">
                            <div style="min-width:0;">
                              <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                ${fileIcon(r.type)} ${escapeHtml(r.name || rel.split('/').pop())}
                              </div>
                              <div class="section-subtitle" dir="ltr" style="font-size:0.72rem;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                ${escapeHtml(rel)}
                              </div>
                            </div>
                            <span class="res-badge">${escapeHtml(r.category || r.type || '')}</span>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>

          <div class="glass-card" id="mh-viewer-panel">
            ${
              selectedResource
                ? `<div class="section-subtitle">جاري تجهيز المعاينة...</div>`
                : `<div class="section-subtitle" style="padding:40px;text-align:center;">اختر ملفاً من القائمة لعرضه أو الاستماع إليه.</div>`
            }
          </div>
        </div>
      </div>
    `;

    const viewerEl = panel.querySelector('#mh-viewer-panel');
    if (selectedResource && viewerEl) {
      renderPreviewBody(viewerEl, selectedResource);
    }

    panel.querySelectorAll('#mh-type-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        typeFilter = btn.dataset.type;
        draw();
      });
    });

    panel.querySelector('#mh-filter-search')?.addEventListener('input', (e) => {
      searchFilter = e.target.value;
      draw();
    });

    panel.querySelectorAll('.resource-row[data-res-idx]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedResource = filtered[Number(row.dataset.resIdx)];
        previewPageStart = 1;
        draw();
      });
    });

    const uploadFile = async (file) => {
      if (!file) return;
      const category = panel.querySelector('#mh-upload-category')?.value || 'cours';
      const fd = new FormData();
      fd.append('module_id', modId);
      fd.append('category', category);
      fd.append('file', file);
      try {
        const res = await api.uploadResource(fd);
        const saved = res.resource || res;
        resources.unshift(saved);
        selectedResource = saved;
        showToast(`تم رفع ${file.name} بنجاح ✓`, 'success');
        if (ctx.onReloadModule) await ctx.onReloadModule();
        else draw();
      } catch (err) {
        showToast(`فشل الرفع: ${err.message}`, 'error');
      }
    };

    const dropzone = panel.querySelector('#mh-dropzone');
    const fileInput = panel.querySelector('#mh-file-input');
    dropzone?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => {
      if (e.target.files?.[0]) uploadFile(e.target.files[0]);
    });
    dropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer?.files?.[0]) uploadFile(e.dataTransfer.files[0]);
    });

    panel.querySelector('#mh-rec-toggle')?.addEventListener('click', async () => {
      if (!isRecording) {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          showToast('المتصفح لا يدعم التسجيل الصوتي المباشر', 'error');
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          recordedChunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) recordedChunks.push(ev.data);
          };
          mediaRecorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());
            clearInterval(recordTimer);
            isRecording = false;
            const blob = new Blob(recordedChunks, { type: 'audio/webm' });
            const filename = `note_${Date.now()}.webm`;
            const file = new File([blob], filename, { type: 'audio/webm' });
            const fd = new FormData();
            fd.append('module_id', modId);
            fd.append('category', 'audio');
            fd.append('file', file);
            try {
              const saved = await api.uploadResource(fd);
              resources.unshift(saved.resource || saved);
              selectedResource = saved.resource || saved;
              showToast('تم حفظ التسجيل الصوتي بنجاح ✓', 'success');
              if (ctx.onReloadModule) await ctx.onReloadModule();
              else draw();
            } catch (err) {
              showToast(`تعذر رفع التسجيل: ${err.message}`, 'error');
              draw();
            }
          };
          mediaRecorder.start();
          isRecording = true;
          recordSeconds = 0;
          recordTimer = setInterval(() => {
            recordSeconds += 1;
            const btn = panel.querySelector('#mh-rec-toggle');
            if (btn) btn.textContent = `⏹️ إيقاف وحفظ (${formatSeconds(recordSeconds)})`;
          }, 1000);
          draw();
        } catch (err) {
          showToast(`تعذر الوصول للميكروفون: ${err.message}`, 'error');
        }
      } else {
        mediaRecorder?.stop();
      }
    });
  };

  draw();
}
