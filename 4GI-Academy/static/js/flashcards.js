import { api, escapeHtml, renderMarkdownSafe, showToast } from './api.js';

export async function renderFlashcards(panel, detail, ctx) {
  const mod = detail.module || {};
  const modId = mod.id || mod.module_id;

  let cards = Array.isArray(detail.flashcards) && detail.flashcards.length > 0
    ? detail.flashcards
    : (detail.curriculum?.flashcards || []).map((c, i) => ({ ...c, id: c.id || null, _idx: i }));

  // Also try live /api/flashcards if detail didn't return DB IDs
  try {
    const dbCards = await api.flashcards(modId);
    if (Array.isArray(dbCards) && dbCards.length > 0) {
      cards = dbCards;
    } else if (dbCards && Array.isArray(dbCards.flashcards) && dbCards.flashcards.length > 0) {
      cards = dbCards.flashcards;
    }
  } catch {
    // Fallback to detail flashcards silently
  }

  let currentIndex = 0;
  let flipped = false;
  let showAddForm = false;

  const draw = () => {
    if (cards.length === 0) {
      panel.innerHTML = `<div class="glass-card">لا توجد بطاقات ذكية لهذه المادة بعد.</div>`;
      return;
    }
    if (currentIndex >= cards.length) currentIndex = 0;
    const card = cards[currentIndex];

    panel.innerHTML = `
      <div class="glass-card" style="display:flex;flex-direction:column;gap:18px;">
        <div class="section-header" style="margin-bottom:0;">
          <div>
            <h3 class="section-title">🧠 البطاقات الذكية (التكرار المتباعد SM-2)</h3>
            <p class="section-subtitle">البطاقة ${currentIndex + 1} من ${cards.length} · انقر على البطاقة لقلبها ثم قيّم تذكرك</p>
          </div>
          <button id="fc-toggle-add" class="btn-glass btn-sm" type="button">+ إضافة بطاقة جديدة</button>
        </div>

        ${
          showAddForm
            ? `<form id="fc-add-form" class="slot-card" style="gap:10px;border-right-color:var(--accent-primary);">
                 <input id="fc-front-fr" type="text" dir="ltr" placeholder="المصطلح أو السؤال بالفرنسية (Front FR)" style="padding:8px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);" required />
                 <input id="fc-front-ar" type="text" placeholder="السؤال بالعربية (Front AR)" style="padding:8px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);" required />
                 <textarea id="fc-back-ar" placeholder="الإجابة والشرح (Back AR)" style="padding:8px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);min-height:70px;" required></textarea>
                 <div style="display:flex;gap:8px;">
                   <input id="fc-tag" type="text" placeholder="التصنيف (Tag)" style="padding:8px 12px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-card);" />
                   <button class="btn-primary btn-sm" type="submit">حفظ البطاقة</button>
                 </div>
               </form>`
            : ''
        }

        <div class="flashcard-stage">
          <div id="fc-card-inner" class="flashcard-inner ${flipped ? 'flipped' : ''}" tabindex="0" role="button" aria-label="اقلب البطاقة">
            <div class="flashcard-face">
              ${card.tag ? `<span class="sem-badge sem-s1">${escapeHtml(card.tag)}</span>` : ''}
              ${card.front_fr ? `<div dir="ltr" style="font-size:1.2rem;font-weight:800;color:var(--accent-primary);">${escapeHtml(card.front_fr)}</div>` : ''}
              ${card.front_ar ? `<div style="font-size:1.1rem;font-weight:700;">${escapeHtml(card.front_ar)}</div>` : ''}
              <span class="section-subtitle" style="margin-top:8px;">👆 انقر لقلب البطاقة وإظهار الإجابة</span>
            </div>
            <div class="flashcard-face flashcard-back">
              <span class="sem-badge" style="background:var(--success-bg);color:var(--success);">الإجابة</span>
              <div style="font-size:1.05rem;line-height:1.7;">${renderMarkdownSafe(card.back_ar || '')}</div>
            </div>
          </div>
        </div>

        <!-- SM-2 Quality Buttons -->
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button class="btn-danger-soft fc-rate-btn" data-q="1" type="button">😓 صعب (1)</button>
          <button class="btn-warning-soft fc-rate-btn" data-q="3" type="button">🤔 متوسط (3)</button>
          <button class="btn-glass fc-rate-btn" data-q="4" type="button">👍 جيد (4)</button>
          <button class="btn-success-soft fc-rate-btn" data-q="5" type="button">🚀 سهل (5)</button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button id="fc-prev" class="btn-glass btn-sm" type="button">→ السابقة</button>
          <button id="fc-flip-btn" class="btn-primary btn-sm" type="button">🔄 قلب البطاقة</button>
          <button id="fc-next" class="btn-glass btn-sm" type="button">التالية ←</button>
        </div>
      </div>
    `;

    const toggleFlip = () => {
      flipped = !flipped;
      panel.querySelector('#fc-card-inner')?.classList.toggle('flipped', flipped);
    };

    panel.querySelector('#fc-card-inner')?.addEventListener('click', toggleFlip);
    panel.querySelector('#fc-flip-btn')?.addEventListener('click', toggleFlip);

    panel.querySelector('#fc-toggle-add')?.addEventListener('click', () => {
      showAddForm = !showAddForm;
      draw();
    });

    panel.querySelector('#fc-add-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const created = await api.createFlashcard({
          module_id: modId,
          front_fr: panel.querySelector('#fc-front-fr').value.trim(),
          front_ar: panel.querySelector('#fc-front-ar').value.trim(),
          back_ar: panel.querySelector('#fc-back-ar').value.trim(),
          tag: panel.querySelector('#fc-tag').value.trim() || 'custom',
        });
        cards.unshift(created.flashcard || created);
        currentIndex = 0;
        flipped = false;
        showAddForm = false;
        showToast('تمت إضافة البطاقة بنجاح ✓', 'success');
        draw();
      } catch (err) {
        showToast(`تعذر إضافة البطاقة: ${err.message}`, 'error');
      }
    });

    panel.querySelectorAll('.fc-rate-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const quality = Number(btn.dataset.q);
        if (card.id) {
          try {
            const res = await api.reviewFlashcard(card.id, quality);
            const interval = res?.interval_days ?? res?.flashcard?.interval_days;
            showToast(
              interval ? `تمت الجدولة بعد ${interval} يوم ✓` : 'تم تسجيل تقييم المراجعة ✓',
              'success'
            );
          } catch (err) {
            showToast(`تعذر حفظ التقييم: ${err.message}`, 'error');
          }
        } else {
          showToast('تم تقييم البطاقة ✓', 'success');
        }
        flipped = false;
        currentIndex = (currentIndex + 1) % cards.length;
        draw();
      });
    });

    panel.querySelector('#fc-prev')?.addEventListener('click', () => {
      flipped = false;
      currentIndex = (currentIndex - 1 + cards.length) % cards.length;
      draw();
    });

    panel.querySelector('#fc-next')?.addEventListener('click', () => {
      flipped = false;
      currentIndex = (currentIndex + 1) % cards.length;
      draw();
    });
  };

  draw();
}
